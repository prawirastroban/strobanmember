-- P0-3b: kompatibilitas aplikasi Android versi lama untuk voucher promo.
--
-- Data produksi: 38 booking promo sampai 21 Sep 2026 dikirim tanpa promo_claim_id
-- (aplikasi lama hanya mengirim kode voucher). Versi Play Store 3.0.6 sudah mengirim
-- promo_claim_id, tapi versi lama tidak dipaksa update. Tanpa perbaikan ini, booking
-- promo dari aplikasi lama ditolak oleh migration 0019.
--
-- Perbaikan: kalau promo_claim_id kosong, cari klaim lewat voucher_code milik pelanggan
-- itu sendiri, lalu isi promo_claim_id. Validasi, pemakaian voucher, dan pemberian
-- cashback saat selesai tetap lewat jalur yang sama.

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

  -- Aplikasi Android versi lama (sebelum Sep 2026) tidak mengirim promo_claim_id,
  -- hanya kode voucher. Cari klaimnya lewat kode milik pelanggan ini.
  IF NEW.discount_source = 'promo' AND NEW.promo_claim_id IS NULL AND NEW.discount_code IS NOT NULL THEN
    SELECT pc.id INTO NEW.promo_claim_id
      FROM public.promo_claims pc
     WHERE pc.voucher_code = NEW.discount_code
       AND pc.user_id = v_uid
     ORDER BY (pc.status = 'active') DESC, pc.claimed_at DESC
     LIMIT 1;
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