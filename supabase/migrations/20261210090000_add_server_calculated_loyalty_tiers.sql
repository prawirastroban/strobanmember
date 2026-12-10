CREATE TABLE public.loyalty_tier_status (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  current_tier text NOT NULL DEFAULT 'silver'
    CHECK (current_tier IN ('silver', 'gold', 'diamond')),
  last_downgrade_evaluated_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.loyalty_tier_status ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own loyalty tier"
  ON public.loyalty_tier_status FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Staff can view loyalty tiers"
  ON public.loyalty_tier_status FOR SELECT
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'staff'));

REVOKE ALL ON TABLE public.loyalty_tier_status FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.loyalty_tier_status TO authenticated;

CREATE INDEX IF NOT EXISTS idx_loyalty_transactions_tier_earned
  ON public.loyalty_transactions (user_id, created_at)
  WHERE points > 0;

INSERT INTO public.app_settings (key, value)
VALUES (
  'loyalty_tier_config',
  '{
    "tiers": [
      {"code": "silver", "min_points": 0, "color": "#8A9099", "benefits": []},
      {"code": "gold", "min_points": 500, "color": "#B8892B", "benefits": []},
      {"code": "diamond", "min_points": 2000, "color": "#2563EB", "benefits": []}
    ]
  }'::jsonb
)
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.get_my_loyalty_tier()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_now timestamptz := now();
  v_config jsonb;
  v_tiers jsonb;
  v_gold_min integer := 500;
  v_diamond_min integer := 2000;
  v_gold_raw text;
  v_diamond_raw text;
  v_earned_points bigint := 0;
  v_current_tier text;
  v_current_rank integer;
  v_target_tier text;
  v_target_rank integer;
  v_last_evaluated_at timestamptz;
  v_month_due boolean;
  v_tier_index integer;
  v_current_min integer;
  v_next_min integer;
  v_next_tier text;
  v_color text;
  v_benefits jsonb;
  v_progress numeric := 100;
  v_points_to_next bigint;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT value INTO v_config
  FROM public.app_settings
  WHERE key = 'loyalty_tier_config';

  v_tiers := v_config -> 'tiers';
  IF jsonb_typeof(v_tiers) IS DISTINCT FROM 'array' THEN
    v_tiers := NULL;
  ELSIF jsonb_array_length(v_tiers) <> 3 THEN
    v_tiers := NULL;
  ELSIF (v_tiers #>> '{0,code}') IS DISTINCT FROM 'silver'
     OR (v_tiers #>> '{1,code}') IS DISTINCT FROM 'gold'
     OR (v_tiers #>> '{2,code}') IS DISTINCT FROM 'diamond' THEN
    v_tiers := NULL;
  END IF;
  IF v_tiers IS NULL THEN
    v_tiers := '[
      {"code":"silver","min_points":0,"color":"#8A9099","benefits":[]},
      {"code":"gold","min_points":500,"color":"#B8892B","benefits":[]},
      {"code":"diamond","min_points":2000,"color":"#2563EB","benefits":[]}
    ]'::jsonb;
  END IF;

  v_gold_raw := v_tiers #>> '{1,min_points}';
  IF v_gold_raw ~ '^[0-9]{1,9}$' THEN
    IF v_gold_raw::integer > 0 THEN
      v_gold_min := v_gold_raw::integer;
    END IF;
  END IF;

  v_diamond_min := GREATEST(2000, v_gold_min + 1);
  v_diamond_raw := v_tiers #>> '{2,min_points}';
  IF v_diamond_raw ~ '^[0-9]{1,9}$' THEN
    IF v_diamond_raw::integer > v_gold_min THEN
      v_diamond_min := v_diamond_raw::integer;
    END IF;
  END IF;

  SELECT COALESCE(SUM(points), 0)::bigint
  INTO v_earned_points
  FROM public.loyalty_transactions
  WHERE user_id = v_user_id
    AND created_at >= v_now - interval '12 months'
    AND created_at <= v_now
    AND points > 0
    AND transaction_type IN ('add', 'service', 'referral', 'earn', 'earned');

  INSERT INTO public.loyalty_tier_status (user_id)
  VALUES (v_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT current_tier, last_downgrade_evaluated_at
  INTO v_current_tier, v_last_evaluated_at
  FROM public.loyalty_tier_status
  WHERE user_id = v_user_id
  FOR UPDATE;

  v_target_tier := CASE
    WHEN v_earned_points >= v_diamond_min THEN 'diamond'
    WHEN v_earned_points >= v_gold_min THEN 'gold'
    ELSE 'silver'
  END;

  v_current_rank := CASE v_current_tier
    WHEN 'diamond' THEN 3
    WHEN 'gold' THEN 2
    ELSE 1
  END;
  v_target_rank := CASE v_target_tier
    WHEN 'diamond' THEN 3
    WHEN 'gold' THEN 2
    ELSE 1
  END;
  v_month_due := date_trunc('month', v_last_evaluated_at)
    < date_trunc('month', v_now);

  IF v_target_rank > v_current_rank THEN
    v_current_tier := v_target_tier;
    v_last_evaluated_at := v_now;
  ELSIF v_month_due THEN
    IF v_target_rank < v_current_rank THEN
      v_current_tier := v_target_tier;
    END IF;
    v_last_evaluated_at := v_now;
  END IF;

  UPDATE public.loyalty_tier_status
  SET current_tier = v_current_tier,
      last_downgrade_evaluated_at = v_last_evaluated_at,
      updated_at = v_now
  WHERE user_id = v_user_id;

  v_tier_index := CASE v_current_tier
    WHEN 'gold' THEN 1
    WHEN 'diamond' THEN 2
    ELSE 0
  END;
  v_current_min := CASE v_current_tier
    WHEN 'gold' THEN v_gold_min
    WHEN 'diamond' THEN v_diamond_min
    ELSE 0
  END;
  v_next_min := CASE v_current_tier
    WHEN 'silver' THEN v_gold_min
    WHEN 'gold' THEN v_diamond_min
    ELSE NULL
  END;
  v_next_tier := CASE v_current_tier
    WHEN 'silver' THEN 'Gold'
    WHEN 'gold' THEN 'Diamond'
    ELSE NULL
  END;

  v_color := v_tiers #>> ARRAY[v_tier_index::text, 'color'];
  IF v_color IS NULL OR v_color NOT IN ('#8A9099', '#B8892B', '#2563EB') THEN
    v_color := CASE v_current_tier
      WHEN 'gold' THEN '#B8892B'
      WHEN 'diamond' THEN '#2563EB'
      ELSE '#8A9099'
    END;
  END IF;

  v_benefits := v_tiers #> ARRAY[v_tier_index::text, 'benefits'];
  IF jsonb_typeof(v_benefits) IS DISTINCT FROM 'array' THEN
    v_benefits := '[]'::jsonb;
  ELSE
    SELECT COALESCE(jsonb_agg(to_jsonb(trimmed_benefit)), '[]'::jsonb)
    INTO v_benefits
    FROM (
      SELECT btrim(benefit.value) AS trimmed_benefit
      FROM jsonb_array_elements_text(v_benefits) AS benefit(value)
    ) benefits
    WHERE trimmed_benefit <> '';
  END IF;

  IF v_next_min IS NOT NULL THEN
    v_points_to_next := GREATEST(0, v_next_min::bigint - v_earned_points);
    v_progress := LEAST(
      100,
      GREATEST(
        0,
        ((v_earned_points - v_current_min)::numeric
          / NULLIF((v_next_min - v_current_min), 0)) * 100
      )
    );
  ELSE
    v_points_to_next := NULL;
  END IF;

  RETURN jsonb_build_object(
    'tier', v_current_tier,
    'tier_name', initcap(v_current_tier),
    'color', v_color,
    'benefits', v_benefits,
    'earned_points_12m', v_earned_points,
    'next_tier_name', v_next_tier,
    'points_to_next', v_points_to_next,
    'progress_percent', round(v_progress)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_loyalty_tier() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_loyalty_tier() TO authenticated;
