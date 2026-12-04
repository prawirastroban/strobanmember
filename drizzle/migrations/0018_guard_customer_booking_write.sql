-- P0-1: Batasi perubahan tabel bookings yang dilakukan langsung oleh pelanggan.
--
-- Celah: policy "Users can update own bookings" tidak membatasi kolom, dan
-- validate_booking_status_transition masih mengizinkan non-staf memajukan status
-- sampai completed. Pelanggan bisa mengubah harga, menandai lunas, lalu selesai,
-- sehingga trigger poin/cashback/komisi ikut jalan.
--
-- Perbaikan: trigger BEFORE INSERT/UPDATE yang hanya aktif untuk request langsung
-- dari aplikasi (role authenticated/anon) oleh user yang bukan staf.
-- Fungsi SECURITY DEFINER (apply_cashback_to_booking, confirm_manual_payment, dll),
-- edge function (service_role), dan staf/admin/mekanik tidak terpengaruh.
--
-- Yang tetap boleh dilakukan pelanggan (sesuai pemakaian di aplikasi):
--   - pilih/ubah metode bayar: payment_method + payment_status ke unpaid/pending/pay_later/awaiting_confirmation
--   - reschedule booking_date/booking_time saat status pending/waiting_confirmation
--   - batalkan booking (status -> cancelled) saat status pending/waiting_confirmation
--   - isi next_service_date
-- Saat membuat booking: status harus pending/waiting_confirmation, payment_status
-- unpaid/pending/pay_later, dan kolom cashback harus kosong.

CREATE OR REPLACE FUNCTION public.guard_customer_booking_write()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_allowed text[] := ARRAY[
    'payment_method', 'payment_status', 'booking_date', 'booking_time',
    'next_service_date', 'status', 'updated_at'
  ];
  v_changed text;
BEGIN
  -- Fungsi ini sengaja SECURITY INVOKER: di dalam fungsi SECURITY DEFINER,
  -- current_user = pemilik fungsi, sehingga jalur server yang sah lolos.
  IF current_user NOT IN ('authenticated', 'anon') OR v_uid IS NULL THEN
    RETURN NEW;
  END IF;

  IF public.is_internal_user(v_uid)
     OR public.has_role(v_uid, 'mekanik')
     OR public.has_role(v_uid, 'head_mekanik') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status NOT IN ('pending', 'waiting_confirmation') THEN
      RAISE EXCEPTION 'BOOKING_GUARD: status awal booking tidak valid (%)', NEW.status
        USING ERRCODE = '42501';
    END IF;
    IF NEW.payment_status NOT IN ('unpaid', 'pending', 'pay_later') THEN
      RAISE EXCEPTION 'BOOKING_GUARD: status pembayaran awal tidak valid (%)', NEW.payment_status
        USING ERRCODE = '42501';
    END IF;
    IF COALESCE(NEW.cashback_used, 0) <> 0
       OR COALESCE(NEW.cashback_credited, false)
       OR COALESCE(NEW.cashback_credit_amount, 0) <> 0 THEN
      RAISE EXCEPTION 'BOOKING_GUARD: kolom cashback tidak boleh diisi dari aplikasi'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  -- UPDATE: kolom di luar daftar v_allowed tidak boleh berubah.
  SELECT string_agg(n.key, ', ')
    INTO v_changed
    FROM jsonb_each(to_jsonb(NEW) - v_allowed) AS n
   WHERE n.value IS DISTINCT FROM (to_jsonb(OLD) - v_allowed) -> n.key;
  IF v_changed IS NOT NULL THEN
    RAISE EXCEPTION 'BOOKING_GUARD: kolom ini hanya bisa diubah staf: %', v_changed
      USING ERRCODE = '42501';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NOT (NEW.status = 'cancelled' AND OLD.status IN ('pending', 'waiting_confirmation')) THEN
      RAISE EXCEPTION 'BOOKING_GUARD: pelanggan tidak boleh mengubah status % -> %', OLD.status, NEW.status
        USING ERRCODE = '42501';
    END IF;
  END IF;

  IF (NEW.booking_date, NEW.booking_time) IS DISTINCT FROM (OLD.booking_date, OLD.booking_time)
     AND OLD.status NOT IN ('pending', 'waiting_confirmation') THEN
    RAISE EXCEPTION 'BOOKING_GUARD: jadwal hanya bisa diubah sebelum booking dikonfirmasi'
      USING ERRCODE = '42501';
  END IF;

  IF (NEW.payment_status, NEW.payment_method) IS DISTINCT FROM (OLD.payment_status, OLD.payment_method) THEN
    IF OLD.payment_status IN ('paid', 'success', 'refunded') THEN
      RAISE EXCEPTION 'BOOKING_GUARD: pembayaran sudah diproses (%)', OLD.payment_status
        USING ERRCODE = '42501';
    END IF;
    IF NEW.payment_status NOT IN ('unpaid', 'pending', 'pay_later', 'awaiting_confirmation') THEN
      RAISE EXCEPTION 'BOOKING_GUARD: status pembayaran % hanya bisa diisi staf', NEW.payment_status
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Nama diawali "a00_" supaya jalan paling awal di antara trigger BEFORE pada bookings
-- (Postgres menjalankan trigger dengan timing sama berurutan menurut nama).
DROP TRIGGER IF EXISTS a00_guard_customer_booking_write ON public.bookings;
CREATE TRIGGER a00_guard_customer_booking_write
  BEFORE INSERT OR UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.guard_customer_booking_write();