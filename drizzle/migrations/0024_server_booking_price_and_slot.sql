-- P0-2: customer booking price, pickup fee and slot capacity are decided by the server.
--
-- Before: Booking.tsx computed service_price / original_service_price / pickup fees
-- on the phone and the database stored them as sent. Slot capacity was only checked
-- on the phone, and customers could not even see other customers' bookings (RLS),
-- so a slot never looked full to them.
--
-- 1. bookings.service_quantities (new, optional): qty per service_ids entry.
-- 2. Trigger a00b_apply_customer_booking_price (BEFORE INSERT, customers only):
--    - services come from service_ids (fallback: ids in service_type, used by app
--      builds before 18 Oct 2026); every id must be an active service;
--    - service subtotal = sum(price x qty). Without quantities (older apps) the
--      subtotal may not be lower than sum(price);
--    - pickup fee recalculated from app_settings.pickup_service;
--    - booking date may not be in the past; slot must be open and not full
--      (serialized with an advisory lock).
--    Runs after a00_guard_customer_booking_write and before
--    a01_apply_customer_booking_voucher, which applies vouchers on top.
-- 3. get_slot_booked_counts(): booked count per time slot (no personal data).
-- 4. get_booking_queue_position(): real queue position for the booking owner.

ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS service_quantities integer[];

CREATE OR REPLACE FUNCTION public.slot_has_room(_branch text, _date date, _time text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_max int;
  v_status text;
  v_count int;
BEGIN
  -- One booking at a time per slot, so two customers cannot take the last seat together.
  PERFORM pg_advisory_xact_lock(hashtext('slot:' || coalesce(_branch, '') || ':' || _date::text || ':' || _time));

  SELECT max_capacity, status INTO v_max, v_status
    FROM public.booking_slots
   WHERE branch = _branch AND slot_date = _date AND slot_time = _time;
  IF v_status = 'closed' THEN
    RETURN false;
  END IF;

  SELECT count(*) INTO v_count
    FROM public.bookings
   WHERE branch = _branch AND booking_date = _date AND booking_time = _time
     AND status NOT IN ('cancelled');

  RETURN v_count < COALESCE(v_max, 3);
END;
$$;
REVOKE ALL ON FUNCTION public.slot_has_room(text, date, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.slot_has_room(text, date, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.apply_customer_booking_price()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ids text[];
  v_n int;
  v_found int;
  v_min numeric;
  v_exact numeric;
  v_duration int;
  v_client numeric;
  v_subtotal numeric;
  v_settings jsonb;
  v_pickup numeric := 0;
  v_return numeric := 0;
  v_km numeric;
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') OR v_uid IS NULL THEN
    RETURN NEW;
  END IF;
  IF public.is_internal_user(v_uid)
     OR public.has_role(v_uid, 'mekanik')
     OR public.has_role(v_uid, 'head_mekanik') THEN
    RETURN NEW;
  END IF;

  -- Services
  v_ids := NEW.service_ids;
  IF v_ids IS NULL OR cardinality(v_ids) = 0 THEN
    v_ids := ARRAY(
      SELECT btrim(x) FROM unnest(string_to_array(COALESCE(NEW.service_type, ''), ',')) x
       WHERE btrim(x) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    );
    NEW.service_ids := v_ids;
  END IF;
  v_n := COALESCE(cardinality(v_ids), 0);
  IF v_n = 0 OR v_n > 30 THEN
    RAISE EXCEPTION 'PRICE: layanan tidak valid, silakan pilih ulang layanan' USING ERRCODE = '22023';
  END IF;

  IF NEW.service_quantities IS NOT NULL THEN
    IF cardinality(NEW.service_quantities) <> v_n
       OR EXISTS (SELECT 1 FROM unnest(NEW.service_quantities) q WHERE q IS NULL OR q < 1 OR q > 20) THEN
      RAISE EXCEPTION 'PRICE: jumlah layanan tidak valid' USING ERRCODE = '22023';
    END IF;
  END IF;

  SELECT count(s.id),
         COALESCE(sum(s.price), 0),
         COALESCE(sum(s.price * COALESCE(NEW.service_quantities[i.ord], 1)), 0),
         COALESCE(sum(s.duration * COALESCE(NEW.service_quantities[i.ord], 1)), 0)
    INTO v_found, v_min, v_exact, v_duration
    FROM unnest(v_ids) WITH ORDINALITY AS i(sid, ord)
    LEFT JOIN public.services s
      ON s.id::text = i.sid AND s.is_active;
  IF v_found <> v_n THEN
    RAISE EXCEPTION 'PRICE: ada layanan yang sudah tidak tersedia, silakan pilih ulang' USING ERRCODE = '22023';
  END IF;

  -- Pickup fee (same formula as src/lib/pickupSettings.ts calcPickupFees)
  IF NEW.service_location = 'pickup' THEN
    SELECT value INTO v_settings FROM public.app_settings WHERE key = 'pickup_service';
    v_settings := jsonb_build_object(
      'enabled', true, 'max_distance_km', 15, 'base_fee', 75000, 'return_fee', 50000,
      'fee_mode', 'flat', 'pickup_per_km_fee', 0, 'return_per_km_fee', 0,
      'min_pickup_fee', 0, 'min_return_fee', 0
    ) || COALESCE(v_settings, '{}'::jsonb);
    v_km := GREATEST(COALESCE(NEW.pickup_distance_km, 0), 0);
    IF NOT COALESCE((v_settings->>'enabled')::boolean, true) THEN
      RAISE EXCEPTION 'PRICE: layanan antar-jemput sedang tidak tersedia' USING ERRCODE = '22023';
    END IF;
    IF v_km > COALESCE((v_settings->>'max_distance_km')::numeric, 15) THEN
      RAISE EXCEPTION 'PRICE: alamat di luar jangkauan antar-jemput' USING ERRCODE = '22023';
    END IF;
    IF v_settings->>'fee_mode' = 'per_km' THEN
      v_pickup := GREATEST(COALESCE((v_settings->>'min_pickup_fee')::numeric, 0),
                           round(v_km * COALESCE((v_settings->>'pickup_per_km_fee')::numeric, 0)));
      v_return := CASE WHEN NEW.pickup_return THEN
                    GREATEST(COALESCE((v_settings->>'min_return_fee')::numeric, 0),
                             round(v_km * COALESCE((v_settings->>'return_per_km_fee')::numeric, 0)))
                  ELSE 0 END;
    ELSE
      v_pickup := COALESCE((v_settings->>'base_fee')::numeric, 0);
      v_return := CASE WHEN NEW.pickup_return THEN COALESCE((v_settings->>'return_fee')::numeric, 0) ELSE 0 END;
    END IF;
  END IF;

  -- Service subtotal
  v_client := COALESCE(NEW.original_service_price, NEW.service_price + COALESCE(NEW.discount_amount, 0), 0)
              - COALESCE(NEW.pickup_fee, 0) - COALESCE(NEW.pickup_return_fee, 0);
  IF NEW.service_quantities IS NOT NULL THEN
    v_subtotal := v_exact;
    NEW.service_duration := GREATEST(v_duration, 1);
  ELSE
    v_subtotal := GREATEST(v_client, v_min);
    NEW.service_duration := GREATEST(COALESCE(NEW.service_duration, 0), v_duration, 1);
  END IF;

  NEW.pickup_fee := v_pickup;
  NEW.pickup_return_fee := v_return;
  NEW.original_service_price := v_subtotal + v_pickup + v_return;
  -- Vouchers are applied afterwards by a01_apply_customer_booking_voucher.
  NEW.service_price := NEW.original_service_price - COALESCE(NEW.discount_amount, 0);

  -- Schedule
  IF NEW.booking_date < (now() AT TIME ZONE 'Asia/Jakarta')::date THEN
    RAISE EXCEPTION 'SLOT: tanggal booking sudah lewat' USING ERRCODE = '22023';
  END IF;
  IF NOT public.slot_has_room(NEW.branch, NEW.booking_date, NEW.booking_time) THEN
    RAISE EXCEPTION 'SLOT: jam ini sudah penuh atau ditutup, silakan pilih jam lain' USING ERRCODE = '22023';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS a00b_apply_customer_booking_price ON public.bookings;
CREATE TRIGGER a00b_apply_customer_booking_price
BEFORE INSERT ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.apply_customer_booking_price();

CREATE OR REPLACE FUNCTION public.get_slot_booked_counts(_branch text, _date date)
RETURNS TABLE (booking_time text, booked integer)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT b.booking_time, count(*)::int
    FROM public.bookings b
   WHERE b.branch = _branch AND b.booking_date = _date AND b.status NOT IN ('cancelled')
   GROUP BY b.booking_time
$$;
GRANT EXECUTE ON FUNCTION public.get_slot_booked_counts(text, date) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_booking_queue_position(_booking_id uuid)
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  b record;
  v_pos int;
BEGIN
  SELECT id, user_id, branch, booking_date, created_at INTO b
    FROM public.bookings WHERE id = _booking_id;
  IF b.id IS NULL OR (b.user_id <> auth.uid() AND NOT public.is_internal_user(auth.uid())) THEN
    RETURN NULL;
  END IF;
  SELECT count(*) + 1 INTO v_pos
    FROM public.bookings x
   WHERE x.booking_date = b.booking_date
     AND x.branch IS NOT DISTINCT FROM b.branch
     AND x.status IN ('pending', 'waiting_confirmation')
     AND x.created_at < b.created_at;
  RETURN v_pos;
END;
$$;
REVOKE ALL ON FUNCTION public.get_booking_queue_position(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_booking_queue_position(uuid) TO authenticated;
