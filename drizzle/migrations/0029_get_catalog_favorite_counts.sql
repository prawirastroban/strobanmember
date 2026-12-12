CREATE OR REPLACE FUNCTION public.get_catalog_favorite_counts()
RETURNS TABLE(item_id uuid, favorite_count bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT f.item_id, count(*)::bigint
  FROM public.customer_favorites f
  GROUP BY f.item_id
$$;
REVOKE EXECUTE ON FUNCTION public.get_catalog_favorite_counts() FROM public;
GRANT EXECUTE ON FUNCTION public.get_catalog_favorite_counts() TO anon, authenticated, service_role;