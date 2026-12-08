-- 0025: gabungkan akun pelanggan dobel (nomor WA sama) + cegah dobel ke depan
-- Keputusan Pram 8 Des 2026. Lihat shared/audit-data-pelanggan-2026-12-08.md.
-- Akun utama per nomor: akun WA (email nomor) > transaksi terbanyak > paling lama.
-- Akun staf/mekanik tidak ikut digabung.

-- 1) Normalisasi nomor: 0… / 8… / +62… → 62…
CREATE OR REPLACE FUNCTION public.norm_phone(p text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN d = '' THEN NULL
    WHEN d ~ '^0' THEN '62' || substr(d, 2)
    WHEN d ~ '^8' THEN '62' || d
    ELSE d END
  FROM (SELECT regexp_replace(coalesce(p, ''), '\D', '', 'g') AS d) x
$$;

-- 2) Penanda akun yang sudah digabung + catatan untuk audit/undo
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS merged_into uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS merged_at timestamptz;

CREATE TABLE IF NOT EXISTS public.account_merges (
  id bigserial PRIMARY KEY,
  primary_id uuid NOT NULL,
  secondary_id uuid NOT NULL,
  phone text,
  old_phone text,
  loyalty_points_moved integer NOT NULL DEFAULT 0,
  merged_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.account_merge_rows (
  merge_id bigint NOT NULL REFERENCES public.account_merges(id) ON DELETE CASCADE,
  tbl text NOT NULL,
  col text NOT NULL,
  row_id uuid NOT NULL
);
-- Hak akses: hanya staf internal yang boleh baca (lewat RLS di bawah); tidak ada akses anon.
REVOKE ALL ON public.account_merges, public.account_merge_rows FROM anon, authenticated;
GRANT SELECT ON public.account_merges, public.account_merge_rows TO authenticated;
GRANT ALL ON public.account_merges, public.account_merge_rows TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.account_merges_id_seq TO service_role;
ALTER TABLE public.account_merges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.account_merge_rows ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "internal read merges" ON public.account_merges;
CREATE POLICY "internal read merges" ON public.account_merges FOR SELECT TO authenticated
  USING (public.is_internal_user(auth.uid()));
DROP POLICY IF EXISTS "internal read merge rows" ON public.account_merge_rows;
CREATE POLICY "internal read merge rows" ON public.account_merge_rows FOR SELECT TO authenticated
  USING (public.is_internal_user(auth.uid()));

-- 3) Gabungkan
DO $merge$
DECLARE
  -- tabel·kolom yang menunjuk ke akun pelanggan
  refs text[][] := ARRAY[
    ['bookings','user_id'], ['booking_events','user_id'], ['booking_reviews','user_id'],
    ['invoices','user_id'], ['payments','user_id'], ['loyalty_transactions','user_id'],
    ['cashback_ledger','user_id'], ['promo_claims','user_id'], ['vehicle_complaints','user_id'],
    ['vehicles','user_id'], ['notifications','user_id'], ['push_tokens','user_id'],
    ['activity_logs','user_id'], ['profile_events','user_id'], ['manual_payment_proofs','user_id'],
    ['customer_complaints','user_id'], ['tire_orders','user_id'], ['reward_redemptions','user_id'],
    ['referral_vouchers','user_id'], ['wa_password_resets','user_id'],
    ['spk_orders','customer_id'], ['spk_orders','current_owner_user_id'],
    ['profiles','referred_by']
  ];
  trg_tables text[] := ARRAY['bookings','payments','invoices','vehicles','loyalty_points',
    'loyalty_transactions','notifications','profiles','spk_orders','promo_claims',
    'tire_orders','reward_redemptions','manual_payment_proofs'];
  r record; i int; mid bigint; pts int; t text;
BEGIN
  -- Matikan trigger aplikasi sementara (notifikasi, poin, validasi status) supaya
  -- pemindahan data tidak memicu efek samping. Trigger FK (sistem) tetap aktif.
  FOREACH t IN ARRAY trg_tables LOOP
    EXECUTE format('ALTER TABLE public.%I DISABLE TRIGGER USER', t);
  END LOOP;

  CREATE TEMP TABLE _acc ON COMMIT DROP AS
  SELECT p.id, public.norm_phone(p.phone) AS ph, p.phone AS raw_phone, u.created_at,
         (u.email ILIKE '%@phone.bengkelstroban.com' OR u.email ILIKE '%@phone.local') AS is_wa,
         (SELECT count(*) FROM public.bookings b WHERE b.user_id = p.id)
       + (SELECT count(*) FROM public.spk_orders s WHERE s.customer_id = p.id) AS trx
  FROM public.profiles p JOIN auth.users u ON u.id = p.id
  WHERE p.merged_into IS NULL
    AND length(coalesce(public.norm_phone(p.phone), '')) >= 10
    AND NOT (public.is_internal_user(p.id) OR public.has_role(p.id, 'mekanik') OR public.has_role(p.id, 'head_mekanik'));

  CREATE TEMP TABLE _pair ON COMMIT DROP AS
  WITH g AS (SELECT ph FROM _acc GROUP BY ph HAVING count(*) > 1),
  rk AS (SELECT a.*, row_number() OVER (PARTITION BY a.ph ORDER BY a.is_wa DESC, a.trx DESC, a.created_at ASC, a.id) rn
         FROM _acc a JOIN g USING (ph))
  SELECT s.id AS secondary_id, p.id AS primary_id, s.ph, s.raw_phone
  FROM rk s JOIN rk p ON p.ph = s.ph AND p.rn = 1
  WHERE s.rn > 1;

  FOR r IN SELECT * FROM _pair ORDER BY ph, secondary_id LOOP
    INSERT INTO public.account_merges (primary_id, secondary_id, phone, old_phone)
    VALUES (r.primary_id, r.secondary_id, r.ph, r.raw_phone) RETURNING id INTO mid;

    -- klaim promo yang sama di kedua akun: punya akun utama yang dipakai
    DELETE FROM public.promo_claims c
     WHERE c.user_id = r.secondary_id
       AND EXISTS (SELECT 1 FROM public.promo_claims k WHERE k.user_id = r.primary_id AND k.promo_id = c.promo_id);

    FOR i IN 1 .. array_length(refs, 1) LOOP
      EXECUTE format('INSERT INTO public.account_merge_rows (merge_id, tbl, col, row_id)
                      SELECT $1, %L, %L, id FROM public.%I WHERE %I = $2', refs[i][1], refs[i][2], refs[i][1], refs[i][2])
        USING mid, r.secondary_id;
      EXECUTE format('UPDATE public.%I SET %I = $1 WHERE %I = $2', refs[i][1], refs[i][2], refs[i][2])
        USING r.primary_id, r.secondary_id;
    END LOOP;

    -- poin loyalti dijumlahkan
    SELECT total_points INTO pts FROM public.loyalty_points WHERE user_id = r.secondary_id;
    IF pts IS NOT NULL THEN
      INSERT INTO public.loyalty_points (user_id, total_points) VALUES (r.primary_id, pts)
      ON CONFLICT (user_id) DO UPDATE SET total_points = public.loyalty_points.total_points + EXCLUDED.total_points;
      DELETE FROM public.loyalty_points WHERE user_id = r.secondary_id;
      UPDATE public.account_merges SET loyalty_points_moved = pts WHERE id = mid;
    END IF;

    -- lengkapi profil utama dari akun kedua (hanya yang kosong)
    UPDATE public.profiles p SET
      full_name = CASE WHEN coalesce(btrim(p.full_name), '') = '' THEN s.full_name ELSE p.full_name END,
      avatar_url = coalesce(p.avatar_url, s.avatar_url),
      phone_verified = p.phone_verified OR s.phone_verified,
      phone_verified_at = coalesce(p.phone_verified_at, s.phone_verified_at),
      onboarding_completed_at = coalesce(p.onboarding_completed_at, s.onboarding_completed_at)
    FROM public.profiles s
    WHERE p.id = r.primary_id AND s.id = r.secondary_id;

    -- akun kedua ditandai, nomornya dilepas (disimpan di account_merges.old_phone)
    UPDATE public.profiles SET merged_into = r.primary_id, merged_at = now(), phone = NULL
     WHERE id = r.secondary_id;
  END LOOP;

  -- mobil dobel (plat sama) di akun utama: simpan yang paling lama, pindahkan rujukan
  FOR r IN
    WITH v AS (
      SELECT id, user_id, upper(regexp_replace(license_plate, '[^A-Za-z0-9]', '', 'g')) AS plat, created_at
      FROM public.vehicles
      WHERE user_id IN (SELECT DISTINCT primary_id FROM _pair) AND coalesce(license_plate, '') <> ''
    ), k AS (
      SELECT id, user_id, plat, first_value(id) OVER (PARTITION BY user_id, plat ORDER BY created_at, id) AS keep_id
      FROM v
    )
    SELECT id AS drop_id, keep_id FROM k WHERE id <> keep_id
  LOOP
    UPDATE public.bookings SET vehicle_id = r.keep_id WHERE vehicle_id = r.drop_id;
    UPDATE public.spk_orders SET vehicle_id = r.keep_id WHERE vehicle_id = r.drop_id;
    UPDATE public.tire_orders SET vehicle_id = r.keep_id WHERE vehicle_id = r.drop_id;
    DELETE FROM public.vehicles WHERE id = r.drop_id;
  END LOOP;

  -- 4) Seragamkan format nomor ke 62… (lewati yang akan bentrok, mis. staf yang
  --    nomornya sama dengan akun pelanggannya sendiri)
  UPDATE public.profiles p SET phone = public.norm_phone(p.phone)
   WHERE p.phone IS NOT NULL AND btrim(p.phone) <> ''
     AND length(coalesce(public.norm_phone(p.phone), '')) >= 10
     AND p.phone <> public.norm_phone(p.phone)
     AND NOT EXISTS (SELECT 1 FROM public.profiles o WHERE o.id <> p.id AND o.phone IS NOT NULL
                       AND public.norm_phone(o.phone) = public.norm_phone(p.phone));

  FOREACH t IN ARRAY trg_tables LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE TRIGGER USER', t);
  END LOOP;
END
$merge$;

-- 5) Ke depan: nomor disimpan 62… dan satu nomor = satu akun pelanggan
CREATE INDEX IF NOT EXISTS idx_profiles_norm_phone ON public.profiles (public.norm_phone(phone));

CREATE OR REPLACE FUNCTION public.profile_phone_unique()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n text;
BEGIN
  IF NEW.phone IS NULL OR btrim(NEW.phone) = '' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.phone IS NOT DISTINCT FROM OLD.phone THEN
    RETURN NEW;
  END IF;
  -- Akun staf/mekanik dibiarkan apa adanya (boleh sama dengan akun pelanggannya sendiri).
  IF public.is_internal_user(NEW.id) OR public.has_role(NEW.id, 'mekanik') OR public.has_role(NEW.id, 'head_mekanik') THEN
    RETURN NEW;
  END IF;
  n := public.norm_phone(NEW.phone);
  IF n IS NULL OR length(n) < 10 THEN
    RETURN NEW;
  END IF;
  NEW.phone := n;
  IF EXISTS (
       SELECT 1 FROM public.profiles o
        WHERE o.id <> NEW.id AND o.merged_into IS NULL
          AND public.norm_phone(o.phone) = n
          AND NOT (public.is_internal_user(o.id) OR public.has_role(o.id, 'mekanik') OR public.has_role(o.id, 'head_mekanik'))
     ) THEN
    RAISE EXCEPTION 'PHONE_TAKEN: Nomor WhatsApp ini sudah dipakai akun lain. Masuk lewat WhatsApp dengan nomor ini.'
      USING ERRCODE = '23505';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS a01_profile_phone_unique ON public.profiles;
CREATE TRIGGER a01_profile_phone_unique
  BEFORE INSERT OR UPDATE OF phone ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.profile_phone_unique();