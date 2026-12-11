-- Ulasan katalog: hanya dari akun yang booking-nya sudah selesai untuk layanan tsb.
-- 1 ulasan per booking (booking_id UNIQUE); display_name = nama depan saja (aman publik).

CREATE TABLE IF NOT EXISTS public.catalog_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id uuid NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  booking_id uuid NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text text,
  display_name text NOT NULL DEFAULT 'Pelanggan',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_catalog_reviews_service
  ON public.catalog_reviews (service_id, created_at DESC);

ALTER TABLE public.catalog_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read catalog reviews" ON public.catalog_reviews;
CREATE POLICY "Public read catalog reviews" ON public.catalog_reviews
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Staff manage catalog reviews" ON public.catalog_reviews;
CREATE POLICY "Staff manage catalog reviews" ON public.catalog_reviews
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'staff'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'staff'::app_role));

-- Insert hanya lewat RPC: verifikasi booking milik user, completed, memuat layanan tsb.
CREATE OR REPLACE FUNCTION public.submit_catalog_review(
  _service_id uuid,
  _booking_id uuid,
  _rating int,
  _review_text text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _booking record;
  _first_name text;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_authenticated');
  END IF;
  IF _rating IS NULL OR _rating < 1 OR _rating > 5 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_rating');
  END IF;

  SELECT id, customer_name, service_ids, service_status, status
  INTO _booking
  FROM public.bookings
  WHERE id = _booking_id AND user_id = auth.uid()
  LIMIT 1;

  IF _booking.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'booking_not_found');
  END IF;

  IF NOT (COALESCE(_booking.service_status, '') = 'completed' OR COALESCE(_booking.status, '') = 'completed') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'booking_not_completed');
  END IF;

  IF NOT (_service_id::text = ANY (COALESCE(_booking.service_ids, '{}'::text[]))) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'service_not_in_booking');
  END IF;

  IF EXISTS (SELECT 1 FROM public.catalog_reviews WHERE booking_id = _booking_id) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'already_submitted');
  END IF;

  _first_name := COALESCE(NULLIF(split_part(trim(COALESCE(_booking.customer_name, '')), ' ', 1), ''), 'Pelanggan');

  INSERT INTO public.catalog_reviews (service_id, user_id, booking_id, rating, review_text, display_name)
  VALUES (_service_id, auth.uid(), _booking_id, _rating, NULLIF(trim(COALESCE(_review_text, '')), ''), _first_name);

  RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.submit_catalog_review(uuid, uuid, int, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_catalog_review(uuid, uuid, int, text) TO authenticated;
