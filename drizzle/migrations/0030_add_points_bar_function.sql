CREATE OR REPLACE FUNCTION public.get_my_points_bar()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_raw text;
  v_target integer := 1000;
  v_balance bigint := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT value ->> 'balance_bar_target' INTO v_raw
  FROM public.app_settings
  WHERE key = 'loyalty_tier_config';

  IF v_raw ~ '^[0-9]{1,9}$' THEN
    IF v_raw::integer > 0 THEN
      v_target := v_raw::integer;
    END IF;
  END IF;

  SELECT COALESCE(total_points, 0) INTO v_balance
  FROM public.loyalty_points
  WHERE user_id = v_user_id;

  v_balance := COALESCE(v_balance, 0);

  RETURN jsonb_build_object(
    'balance', v_balance,
    'target', v_target,
    'percent', round(LEAST(100, GREATEST(0, (v_balance::numeric / v_target) * 100)), 1)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_points_bar() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_points_bar() TO authenticated, service_role;