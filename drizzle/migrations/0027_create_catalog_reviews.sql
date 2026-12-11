CREATE TABLE public.catalog_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  service_id uuid NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  reviewer_name text,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text text CHECK (review_text IS NULL OR char_length(review_text) <= 1000),
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (booking_id, service_id)
);

GRANT SELECT ON public.catalog_reviews TO anon;
GRANT SELECT, UPDATE, DELETE ON public.catalog_reviews TO authenticated;
GRANT ALL ON public.catalog_reviews TO service_role;

ALTER TABLE public.catalog_reviews ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_catalog_reviews_service_published ON public.catalog_reviews (service_id, created_at DESC) WHERE is_published;
CREATE INDEX idx_catalog_reviews_user ON public.catalog_reviews (user_id, created_at DESC);

CREATE POLICY "Public view published catalog reviews" ON public.catalog_reviews
  FOR SELECT TO anon USING (is_published = true);

CREATE POLICY "Members view catalog reviews" ON public.catalog_reviews
  FOR SELECT TO authenticated USING (
    is_published = true
    OR user_id = (select auth.uid())
    OR (select public.has_role((select auth.uid()), 'admin'::app_role))
    OR (select public.has_role((select auth.uid()), 'staff'::app_role))
  );

CREATE POLICY "Staff update catalog reviews" ON public.catalog_reviews
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::app_role)) OR (select public.has_role((select auth.uid()), 'staff'::app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::app_role)) OR (select public.has_role((select auth.uid()), 'staff'::app_role)));

CREATE POLICY "Staff delete catalog reviews" ON public.catalog_reviews
  FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::app_role)) OR (select public.has_role((select auth.uid()), 'staff'::app_role)));

CREATE TRIGGER trg_catalog_reviews_updated_at
  BEFORE UPDATE ON public.catalog_reviews
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Hide user_id from anonymous readers
REVOKE SELECT ON public.catalog_reviews FROM anon;
GRANT SELECT (id, service_id, reviewer_name, rating, review_text, is_published, created_at) ON public.catalog_reviews TO anon;

CREATE OR REPLACE FUNCTION public.submit_catalog_review(
  _booking_id uuid,
  _service_id uuid,
  _rating integer,
  _review_text text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _b record;
  _text text;
  _id uuid;
BEGIN
  IF _uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_authenticated');
  END IF;
  IF _rating IS NULL OR _rating < 1 OR _rating > 5 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_rating');
  END IF;
  _text := NULLIF(left(trim(coalesce(_review_text, '')), 1000), '');

  SELECT id, user_id, customer_name, service_status, service_ids
    INTO _b FROM public.bookings WHERE id = _booking_id;
  IF _b.id IS NULL OR _b.user_id <> _uid THEN
    RETURN jsonb_build_object('ok', false, 'error', 'booking_not_found');
  END IF;
  IF _b.service_status <> 'completed' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'booking_not_completed');
  END IF;
  IF NOT (_service_id = ANY(coalesce(_b.service_ids, '{}'::uuid[]))) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'service_not_in_booking');
  END IF;
  IF EXISTS (SELECT 1 FROM public.catalog_reviews WHERE booking_id = _booking_id AND service_id = _service_id) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'already_submitted');
  END IF;

  INSERT INTO public.catalog_reviews (booking_id, service_id, user_id, reviewer_name, rating, review_text)
  VALUES (_booking_id, _service_id, _uid, split_part(coalesce(_b.customer_name, ''), ' ', 1), _rating, _text)
  RETURNING id INTO _id;

  RETURN jsonb_build_object('ok', true, 'id', _id);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.submit_catalog_review(uuid, uuid, integer, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.submit_catalog_review(uuid, uuid, integer, text) TO authenticated, service_role;