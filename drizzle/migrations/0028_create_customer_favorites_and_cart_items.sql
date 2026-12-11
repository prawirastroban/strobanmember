CREATE TABLE public.customer_favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  item_kind text NOT NULL CHECK (item_kind IN ('service', 'tire')),
  item_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, item_kind, item_id)
);
REVOKE ALL ON TABLE public.customer_favorites FROM anon, PUBLIC;
GRANT SELECT, INSERT, DELETE ON TABLE public.customer_favorites TO authenticated;
GRANT ALL ON TABLE public.customer_favorites TO service_role;
ALTER TABLE public.customer_favorites ENABLE ROW LEVEL SECURITY;
CREATE POLICY customer_favorites_select ON public.customer_favorites
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
    OR (SELECT public.has_role((SELECT auth.uid()), 'staff'::public.app_role)));
CREATE POLICY customer_favorites_insert ON public.customer_favorites
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY customer_favorites_delete ON public.customer_favorites
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE INDEX customer_favorites_user_created_idx ON public.customer_favorites (user_id, created_at DESC);
CREATE INDEX customer_favorites_item_idx ON public.customer_favorites (item_kind, item_id);

CREATE TABLE public.customer_cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  item_kind text NOT NULL CHECK (item_kind IN ('service', 'product')),
  item_id uuid NOT NULL,
  qty integer NOT NULL DEFAULT 1 CHECK (qty BETWEEN 1 AND 99),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, item_kind, item_id)
);
REVOKE ALL ON TABLE public.customer_cart_items FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.customer_cart_items TO authenticated;
GRANT ALL ON TABLE public.customer_cart_items TO service_role;
ALTER TABLE public.customer_cart_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY customer_cart_items_select ON public.customer_cart_items
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
    OR (SELECT public.has_role((SELECT auth.uid()), 'staff'::public.app_role)));
CREATE POLICY customer_cart_items_insert ON public.customer_cart_items
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY customer_cart_items_update ON public.customer_cart_items
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY customer_cart_items_delete ON public.customer_cart_items
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE INDEX customer_cart_items_user_idx ON public.customer_cart_items (user_id);
CREATE TRIGGER customer_cart_items_updated_at
  BEFORE UPDATE ON public.customer_cart_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();