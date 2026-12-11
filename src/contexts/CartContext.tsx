import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useAuth } from "@/contexts/AuthContext";

type ServiceCartRow = Pick<Database["public"]["Tables"]["services"]["Row"], "id" | "name" | "price" | "duration" | "category">;

export interface CartItem {
  id: string;
  name: string;
  price: number;
  duration: number;
  category?: string;
  /** Jumlah item. Data lama tanpa qty dianggap 1. */
  qty?: number;
  /** Jenis item keranjang. Default "service". */
  kind?: "service" | "product";
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  totalQty: number;
  total: number;
  totalDuration: number;
  has: (id: string) => boolean;
  addItem: (item: CartItem) => void;
  removeItem: (id: string) => void;
  toggleItem: (item: CartItem) => void;
  setItems: (items: CartItem[]) => void;
  setQty: (id: string, qty: number) => void;
  increment: (id: string) => void;
  decrement: (id: string) => void;
  clear: () => void;
}

const STORAGE_KEY = "stroban_service_cart_v1";
const CartContext = createContext<CartContextValue | null>(null);

const normalize = (item: CartItem): CartItem => ({
  ...item,
  qty: Math.max(1, Math.floor(item.qty ?? 1)),
  kind: item.kind ?? "service",
});

const readStorage = (): CartItem[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x): x is CartItem => x && typeof x.id === "string")
      .map(normalize);
  } catch {
    return [];
  }
};

const writeStorage = (items: CartItem[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    /* ignore */
  }
};

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [items, setItemsState] = useState<CartItem[]>(() => readStorage());
  const [synced, setSynced] = useState(false);
  const isHydrated = useRef(true);

  // Guest persistence: only write to localStorage when not logged in.
  useEffect(() => {
    if (user) return;
    if (!isHydrated.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* ignore */
    }
  }, [items, user]);

  // On login: merge localStorage into Supabase (qty takes the max on conflict),
  // then clear localStorage and switch to Supabase.
  useEffect(() => {
    if (!user || synced) return;
    let cancelled = false;
    void (async () => {
      const local = readStorage();
      if (local.length) {
        // Read existing DB rows so we can keep the max qty on conflict.
        const { data: existing } = await supabase
          .from("customer_cart_items")
          .select("item_id, item_kind, qty")
          .eq("user_id", user.id);
        if (cancelled) return;
        const byKey = new Map<string, number>();
        (existing ?? []).forEach((r) => {
          const key = `${r.item_kind}|${r.item_id}`;
          const prev = byKey.get(key) ?? 0;
          byKey.set(key, Math.max(prev, r.qty));
        });
        await supabase
          .from("customer_cart_items")
          .upsert(
            local.map((i) => {
              const key = `${i.kind}|${i.id}`;
              const dbQty = byKey.get(key) ?? 0;
              return {
                user_id: user.id,
                item_id: i.id,
                item_kind: i.kind,
                qty: Math.max(i.qty ?? 1, dbQty),
              };
            }),
            { onConflict: "user_id,item_kind,item_id" },
          );
        if (cancelled) return;
        writeStorage([]);
      }
      const { data: cartRows } = await supabase
        .from("customer_cart_items")
        .select("item_id, item_kind, qty")
        .eq("user_id", user.id);
      if (cancelled) return;

      const ids = [...new Set((cartRows ?? []).map((row) => row.item_id))];
      const { data: services } = ids.length
        ? await supabase
            .from("services")
            .select("id, name, price, duration, category")
            .in("id", ids)
            .eq("is_active", true)
        : { data: [] };
      if (cancelled) return;

      const servicesById = new Map<string, ServiceCartRow>();
      for (const service of services ?? []) servicesById.set(service.id, service);
      setItemsState(
        (cartRows ?? []).flatMap((row) => {
          const service = servicesById.get(row.item_id);
          if (!service) return [];
          return [
            normalize({
              id: service.id,
              name: service.name,
              price: Number(service.price),
              duration: service.duration,
              category: service.category,
              qty: row.qty,
              kind: row.item_kind as CartItem["kind"],
            }),
          ];
        }),
      );
      setSynced(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [user, synced]);

  // Reset sync flag on logout so a later login re-syncs.
  useEffect(() => {
    if (!user) setSynced(false);
  }, [user]);

  // Cross-tab sync (guests only)
  useEffect(() => {
    if (user) return;
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      setItemsState(readStorage());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [user]);

  const toSupabase = (item: CartItem) => ({
    user_id: user!.id,
    item_id: item.id,
    item_kind: item.kind ?? "service",
    qty: item.qty ?? 1,
  });

  const has = useCallback((id: string) => items.some((i) => i.id === id), [items]);

  const addItem = useCallback((item: CartItem) => {
    setItemsState((prev) =>
      prev.some((i) => i.id === item.id) ? prev : [...prev, normalize(item)]
    );
    if (user) {
      void supabase
        .from("customer_cart_items")
        .upsert([toSupabase(item)], { onConflict: "user_id,item_kind,item_id" });
    }
  }, [items, user]);

  const removeItem = useCallback((id: string) => {
    setItemsState((prev) => prev.filter((i) => i.id !== id));
    if (user) {
      void supabase.from("customer_cart_items").delete().eq("user_id", user.id).eq("item_id", id);
    }
  }, [user]);

  const toggleItem = useCallback((item: CartItem) => {
    setItemsState((prev) =>
      prev.some((i) => i.id === item.id)
        ? prev.filter((i) => i.id !== item.id)
        : [...prev, normalize(item)]
    );
    if (user) {
      const exists = items.some((i) => i.id === item.id);
      if (exists) {
        void supabase.from("customer_cart_items").delete().eq("user_id", user.id).eq("item_id", item.id);
      } else {
        void supabase.from("customer_cart_items").upsert([toSupabase(item)], { onConflict: "user_id,item_kind,item_id" });
      }
    }
  }, [items, user]);

  const setItems = useCallback((next: CartItem[]) => {
    setItemsState(next.map(normalize));
    if (user) {
      void (async () => {
        const { error: deleteError } = await supabase
          .from("customer_cart_items")
          .delete()
          .eq("user_id", user.id);
        if (deleteError) {
          console.error("Failed to replace cart items:", deleteError);
          return;
        }
        if (next.length) {
          const { error: upsertError } = await supabase
            .from("customer_cart_items")
            .upsert(next.map((item) => toSupabase(normalize(item))), {
              onConflict: "user_id,item_kind,item_id",
            });
          if (upsertError) console.error("Failed to replace cart items:", upsertError);
        }
      })();
    }
  }, [user]);

  const setQty = useCallback((id: string, qty: number) => {
    setItemsState((prev) =>
      qty <= 0
        ? prev.filter((i) => i.id !== id)
        : prev.map((i) => (i.id === id ? { ...i, qty: Math.floor(qty) } : i))
    );
    if (user) {
      if (qty <= 0) {
        void supabase.from("customer_cart_items").delete().eq("user_id", user.id).eq("item_id", id);
      } else {
        const kind = items.find((i) => i.id === id)?.kind ?? "service";
        void supabase
          .from("customer_cart_items")
          .upsert([{ user_id: user.id, item_id: id, item_kind: kind, qty: Math.floor(qty) }],
            { onConflict: "user_id,item_kind,item_id" });
      }
    }
  }, [items, user]);

  const increment = useCallback((id: string) => {
    setItemsState((prev) =>
      prev.map((i) => (i.id === id ? { ...i, qty: (i.qty ?? 1) + 1 } : i))
    );
    if (user) {
      const cur = items.find((i) => i.id === id);
      if (cur) {
        void supabase
          .from("customer_cart_items")
          .upsert([{ user_id: user.id, item_id: id, item_kind: cur.kind, qty: (cur.qty ?? 1) + 1 }],
            { onConflict: "user_id,item_kind,item_id" });
      }
    }
  }, [items, user]);

  const decrement = useCallback((id: string) => {
    setItemsState((prev) =>
      prev.flatMap((i) => {
        if (i.id !== id) return [i];
        const next = (i.qty ?? 1) - 1;
        return next <= 0 ? [] : [{ ...i, qty: next }];
      })
    );
    if (user) {
      const cur = items.find((i) => i.id === id);
      if (cur) {
        const next = (cur.qty ?? 1) - 1;
        if (next <= 0) {
          void supabase.from("customer_cart_items").delete().eq("user_id", user.id).eq("item_id", id);
        } else {
          void supabase
            .from("customer_cart_items")
            .upsert([{ user_id: user.id, item_id: id, item_kind: cur.kind, qty: next }],
              { onConflict: "user_id,item_kind,item_id" });
        }
      }
    }
  }, [items, user]);

  const clear = useCallback(() => {
    setItemsState([]);
    if (user) {
      void supabase.from("customer_cart_items").delete().eq("user_id", user.id);
    }
  }, [user]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.length,
      totalQty: items.reduce((s, i) => s + (i.qty ?? 1), 0),
      total: items.reduce((s, i) => s + (i.price || 0) * (i.qty ?? 1), 0),
      totalDuration: items.reduce((s, i) => s + (i.duration || 0) * (i.qty ?? 1), 0),
      has,
      addItem,
      removeItem,
      toggleItem,
      setItems,
      setQty,
      increment,
      decrement,
      clear,
    }),
    [items, has, addItem, removeItem, toggleItem, setItems, setQty, increment, decrement, clear]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = (): CartContextValue => {
  const ctx = useContext(CartContext);
  if (!ctx) {
    // Safe fallback so components don't crash if rendered outside provider.
    return {
      items: [],
      count: 0,
      totalQty: 0,
      total: 0,
      totalDuration: 0,
      has: () => false,
      addItem: () => {},
      removeItem: () => {},
      toggleItem: () => {},
      setItems: () => {},
      setQty: () => {},
      increment: () => {},
      decrement: () => {},
      clear: () => {},
    };
  }
  return ctx;
};
