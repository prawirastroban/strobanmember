-- P0-3: Voucher divalidasi dan dipakai di server saat booking dibuat.
--
-- Celah: aplikasi menandai voucher promo/reward "used" dari HP, tapi pelanggan
-- tidak punya izin UPDATE di promo_claims/reward_redemptions, jadi update itu
-- gagal diam-diam. Voucher tetap aktif dan bisa dipakai di booking berikutnya.
-- Diskon juga diisi dari HP tanpa dicek server. Voucher referral dan kode undangan
-- baru dipakai SETELAH booking tersimpan, jadi kalau gagal diskonnya tetap menempel.
--
-- Perbaikan:
--   1. Saat pelanggan membuat booking (jalur aplikasi, bukan staf), server:
--      - menolak diskon tanpa voucher,
--      - mengecek voucher milik pelanggan itu, masih aktif, belum kedaluwarsa,
--        dan memenuhi minimal belanja,
--      - menghitung ulang diskon dari aturan voucher dan menimpa angka dari HP,
--      - langsung menandai voucher terpakai (dikunci FOR UPDATE, aman dari klik ganda).
--   2. Kalau booking dibatalkan (oleh siapa pun), voucher yang dipakai booking itu
--      dikembalikan aktif selama belum kedaluwarsa.
--   3. redeem_referral_code dibuat idempoten, supaya aplikasi versi lama yang
--      memanggilnya setelah booking tidak menampilkan peringatan palsu.
--
-- Cocok dengan aplikasi versi lama: langkah "tandai voucher terpakai" dari HP
-- tetap boleh jalan; hasilnya tidak berpengaruh karena server sudah memprosesnya.

-- 1a. Helper SECURITY DEFINER: validasi + pakai voucher, kembalikan nominal diskon.
--     Hanya memproses voucher milik auth.uid(); paling jauh pelanggan "memakai"
--     vouchernya sendiri, jadi aman walau bisa dipanggil langsung.
CREATE OR REPLACE FUNCTION public.consume_booking_voucher(
  _source text,
  _code text,
  _promo_claim_id uuid,
  _base numeric,
  _booking_id uuid
)
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_base numeric := GREATEST(COALESCE(_base, 0), 0);
  v_discount numeric := 0;
  v_type text;
  v_value numeric;
  v_mode text;
  v_min numeric;
  v_id uuid;
  v_amount numeric;
  v_check json;
  v_res json;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'VOUCHER: harus login' USING ERRCODE = '42501';
  END IF;

  IF _source = 'promo' THEN
    SELECT pc.id, p.discount_type, p.discount_value, COALESCE(p.reward_mode, 'discount'), COALESCE(p.min_purchase, 0)
      INTO v_id, v_type, v_value, v_mode, v_min
      FROM public.promo_claims pc
      JOIN public.promos p ON p.id = pc.promo_id
     WHERE pc.id = _promo_claim_id
       AND pc.user_id = v_user
       AND pc.status = 'active'
       AND (pc.expires_at IS NULL OR pc.expires_at > now())
     FOR UPDATE OF pc;
    IF v_id IS NULL THEN
      RAISE EXCEPTION 'VOUCHER: voucher promo tidak berlaku atau sudah dipakai' USING ERRCODE = '42501';
    END IF;
    IF v_base < v_min THEN
      RAISE EXCEPTION 'VOUCHER: minimal belanja Rp% belum terpenuhi', v_min USING ERRCODE = '42501';
    END IF;
    IF v_mode <> 'cashback' THEN
      IF v_type = 'percentage' THEN
        v_discount := ROUND(v_base * v_value / 100);
      ELSE
        v_discount := LEAST(v_value, v_base);
      END IF;
    END IF;
    UPDATE public.promo_claims SET status = 'used', used_at = now() WHERE id = v_id;

  ELSIF _source = 'reward' THEN
    SELECT rr.id, COALESCE(rw.discount_type, 'percentage'), COALESCE(rw.discount_value, 0)
      INTO v_id, v_type, v_value
      FROM public.reward_redemptions rr
      LEFT JOIN public.rewards rw ON rw.id = rr.reward_id
     WHERE rr.redemption_code = _code
       AND rr.user_id = v_user
       AND rr.status = 'active'
       AND rr.expires_at > now()
     FOR UPDATE OF rr;
    IF v_id IS NULL THEN
      RAISE EXCEPTION 'VOUCHER: voucher reward tidak berlaku atau sudah dipakai' USING ERRCODE = '42501';
    END IF;
    IF v_type = 'percentage' THEN
      v_discount := ROUND(v_base * v_value / 100);
    ELSE
      v_discount := LEAST(v_value, v_base);
    END IF;
    UPDATE public.reward_redemptions SET status = 'used', used_at = now() WHERE id = v_id;

  ELSIF _source = 'referral' THEN
    SELECT id, amount INTO v_id, v_amount
      FROM public.referral_vouchers
     WHERE code = upper(btrim(_code))
       AND user_id = v_user
       AND status = 'active'
       AND expires_at > now()
     FOR UPDATE;
    IF v_id IS NULL THEN
      RAISE EXCEPTION 'VOUCHER: voucher referral tidak berlaku atau sudah dipakai' USING ERRCODE = '42501';
    END IF;
    v_discount := LEAST(COALESCE(v_amount, 0), v_base);
    UPDATE public.referral_vouchers
       SET status = 'used', used_at = now(), used_by = v_user, used_booking_id = _booking_id
     WHERE id = v_id;

  ELSIF _source = 'referral_code' THEN
    v_check := public.validate_referral_code_for_checkout(_code, v_base);
    IF NOT COALESCE((v_check->>'valid')::boolean, false) THEN
      RAISE EXCEPTION 'VOUCHER: kode undangan tidak berlaku (%)', COALESCE(v_check->>'error', 'unknown')
        USING ERRCODE = '42501';
    END IF;
    v_discount := COALESCE((v_check->>'discount_amount')::numeric, 0);
    v_res := public.redeem_referral_code(_code, _booking_id);
    IF NOT COALESCE((v_res->>'success')::boolean, false) THEN
      RAISE EXCEPTION 'VOUCHER: kode undangan gagal dipakai (%)', COALESCE(v_res->>'error', 'unknown')
        USING ERRCODE = '42501';
    END IF;

  ELSE
    RAISE EXCEPTION 'VOUCHER: jenis voucher tidak dikenal (%)', _source USING ERRCODE = '42501';
  END IF;

  RETURN GREATEST(0, LEAST(v_discount, v_base));
END;
$$;

-- 1b. Trigger BEFORE INSERT (SECURITY INVOKER): hanya untuk pelanggan lewat aplikasi.
CREATE OR REPLACE FUNCTION public.apply_customer_booking_voucher()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_pickup numeric := COALESCE(NEW.pickup_fee, 0) + COALESCE(NEW.pickup_return_fee, 0);
  v_original numeric;
  v_discount numeric;
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') OR v_uid IS NULL THEN
    RETURN NEW;
  END IF;
  IF public.is_internal_user(v_uid)
     OR public.has_role(v_uid, 'mekanik')
     OR public.has_role(v_uid, 'head_mekanik') THEN
    RETURN NEW;
  END IF;

  IF NEW.discount_source IS NULL THEN
    IF COALESCE(NEW.discount_amount, 0) <> 0 THEN
      RAISE EXCEPTION 'VOUCHER: diskon tanpa voucher tidak diizinkan' USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  -- original_service_price dari aplikasi = harga layanan + ongkos jemput/antar.
  v_original := COALESCE(NEW.original_service_price, NEW.service_price + COALESCE(NEW.discount_amount, 0));
  v_discount := public.consume_booking_voucher(
    NEW.discount_source,
    NEW.discount_code,
    NEW.promo_claim_id,
    v_original - v_pickup,
    NEW.id
  );

  NEW.original_service_price := v_original;
  NEW.discount_amount := v_discount;
  NEW.service_price := GREATEST(0, v_original - v_discount);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS a01_apply_customer_booking_voucher ON public.bookings;
CREATE TRIGGER a01_apply_customer_booking_voucher
  BEFORE INSERT ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.apply_customer_booking_voucher();

-- 2. Kembalikan voucher kalau booking dibatalkan.
CREATE OR REPLACE FUNCTION public.restore_voucher_on_booking_cancel()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status <> 'cancelled' OR OLD.status = 'cancelled' OR NEW.discount_source IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.discount_source = 'promo' AND NEW.promo_claim_id IS NOT NULL THEN
    UPDATE public.promo_claims
       SET status = 'active', used_at = NULL
     WHERE id = NEW.promo_claim_id
       AND user_id = NEW.user_id
       AND status = 'used'
       AND (expires_at IS NULL OR expires_at > now());
  ELSIF NEW.discount_source = 'reward' AND NEW.discount_code IS NOT NULL THEN
    UPDATE public.reward_redemptions
       SET status = 'active', used_at = NULL
     WHERE redemption_code = NEW.discount_code
       AND user_id = NEW.user_id
       AND status = 'used'
       AND expires_at > now();
  ELSIF NEW.discount_source = 'referral' THEN
    UPDATE public.referral_vouchers
       SET status = 'active', used_at = NULL, used_by = NULL, used_booking_id = NULL
     WHERE used_booking_id = NEW.id
       AND status = 'used'
       AND expires_at > now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_restore_voucher_on_booking_cancel ON public.bookings;
CREATE TRIGGER trg_restore_voucher_on_booking_cancel
  AFTER UPDATE OF status ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.restore_voucher_on_booking_cancel();

-- 3. redeem_referral_code idempoten: kalau kode ini sudah tercatat untuk user,
--    kembalikan sukses tanpa notifikasi ganda. Sisanya sama dengan versi 0001.
CREATE OR REPLACE FUNCTION public.redeem_referral_code(_code TEXT, _booking_id UUID)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user UUID := auth.uid();
  v_code TEXT := upper(btrim(COALESCE(_code, '')));
  v_check json;
  v_referrer UUID;
  v_rows INT;
BEGIN
  IF v_user IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'not_authenticated');
  END IF;

  SELECT id INTO v_referrer FROM public.profiles WHERE upper(referral_code) = v_code;
  IF v_referrer IS NOT NULL
     AND v_referrer IS NOT DISTINCT FROM (SELECT referred_by FROM public.profiles WHERE id = v_user) THEN
    RETURN json_build_object('success', true, 'referrer_id', v_referrer, 'already_applied', true);
  END IF;

  v_check := public.validate_referral_code_for_checkout(v_code, 0);
  IF NOT COALESCE((v_check->>'valid')::boolean, false)
     AND COALESCE(v_check->>'error', '') <> 'min_purchase' THEN
    RETURN json_build_object('success', false, 'error', v_check->>'error');
  END IF;

  IF v_referrer IS NULL OR v_referrer = v_user THEN
    RETURN json_build_object('success', false, 'error', 'not_found');
  END IF;

  UPDATE public.profiles
     SET referred_by = v_referrer,
         updated_at = now()
   WHERE id = v_user AND referred_by IS NULL;
  GET DIAGNOSTICS v_rows = ROW_COUNT;

  IF v_rows = 0 THEN
    RETURN json_build_object('success', false, 'error', 'already_referred');
  END IF;

  INSERT INTO public.notifications(user_id, title, message, type, metadata)
  VALUES (
    v_referrer,
    'Kode Referral Dipakai 🎉',
    'Seseorang memakai kode undangan Anda saat booking servis.',
    'referral',
    jsonb_build_object('booking_id', _booking_id, 'referee_id', v_user)
  );

  RETURN json_build_object('success', true, 'referrer_id', v_referrer);
END;
$$;