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
  synced: boolean;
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
  const { user, loading } = useAuth();
  const [items, setItemsState] = useState<CartItem[]>(() => readStorage());
  const [synced, setSynced] = useState(false);
  const itemsRef = useRef(items);
  const pendingMutations = useRef<Array<() => void>>([]);
  const writes = useRef<Promise<void>>(Promise.resolve());
  const replaceState = useCallback((next: CartItem[]) => {
    itemsRef.current = next;
    setItemsState(next);
  }, []);
  const ready = !loading && (!user || synced);
  const mutate = useCallback((action: () => void) => {
    if (!ready) pendingMutations.current.push(action);
    else action();
  }, [ready]);
  useEffect(() => {
    if (!ready) return;
    pendingMutations.current.splice(0).forEach((action) => action());
  }, [ready]);
  const persist = useCallback((action: () => PromiseLike<{ error: unknown }>) => {
    writes.current = writes.current.then(async () => {
      const { error } = await action();
      if (error) console.error("Failed to save cart:", error);
    }).catch((error: unknown) => console.error("Failed to save cart:", error));
  }, []);

  // Guest persistence: only write to localStorage when not logged in.
  useEffect(() => {
    if (user || loading) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* ignore */
    }
  }, [items, user, loading]);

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
      replaceState(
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
      replaceState(readStorage());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [user]);

  const toRow = (item: CartItem, userId: string) => ({
    user_id: userId,
    item_id: item.id,
    item_kind: item.kind ?? "service",
    qty: item.qty ?? 1,
  });
  const saveItem = useCallback((item: CartItem) => {
    if (!user) return;
    const row = toRow(normalize(item), user.id);
    persist(() => supabase.from("customer_cart_items").upsert([row], {
      onConflict: "user_id,item_kind,item_id",
    }));
  }, [user, persist]);
  const deleteItem = useCallback((id: string) => {
    if (!user) return;
    persist(() => supabase.from("customer_cart_items").delete().eq("user_id", user.id).eq("item_id", id));
  }, [user, persist]);
  const has = useCallback((id: string) => items.some((i) => i.id === id), [items]);
  const addItem = useCallback((item: CartItem) => mutate(() => {
    const current = itemsRef.current.find((i) => i.id === item.id);
    const next = normalize(current
      ? { ...current, qty: (current.qty ?? 1) + (item.qty ?? 1) }
      : item);
    replaceState(current
      ? itemsRef.current.map((i) => i.id === item.id ? next : i)
      : [...itemsRef.current, next]);
    saveItem(next);
  }), [mutate, replaceState, saveItem]);
  const removeItem = useCallback((id: string) => mutate(() => {
    replaceState(itemsRef.current.filter((i) => i.id !== id));
    deleteItem(id);
  }), [mutate, replaceState, deleteItem]);
  const toggleItem = useCallback((item: CartItem) => mutate(() => {
    if (itemsRef.current.some((i) => i.id === item.id)) {
      replaceState(itemsRef.current.filter((i) => i.id !== item.id));
      deleteItem(item.id);
    } else {
      const next = normalize(item);
      replaceState([...itemsRef.current, next]);
      saveItem(next);
    }
  }), [mutate, replaceState, deleteItem, saveItem]);
  const setItems = useCallback((next: CartItem[]) => mutate(() => {
    const normalized = next.map(normalize);
    replaceState(normalized);
    if (!user) return;
    persist(async () => {
      const result = await supabase.from("customer_cart_items").delete().eq("user_id", user.id);
      if (result.error || !normalized.length) return result;
      return await supabase.from("customer_cart_items").upsert(
        normalized.map((item) => toRow(item, user.id)),
        { onConflict: "user_id,item_kind,item_id" },
      );
    });
  }), [mutate, replaceState, user, persist]);
  const changeQty = useCallback((id: string, resolve: (qty: number) => number) => mutate(() => {
    const current = itemsRef.current.find((i) => i.id === id);
    if (!current) return;
    const qty = Math.floor(resolve(current.qty ?? 1));
    if (qty <= 0) {
      replaceState(itemsRef.current.filter((i) => i.id !== id));
      deleteItem(id);
    } else {
      const next = normalize({ ...current, qty });
      replaceState(itemsRef.current.map((i) => i.id === id ? next : i));
      saveItem(next);
    }
  }), [mutate, replaceState, deleteItem, saveItem]);
  const setQty = useCallback((id: string, qty: number) => changeQty(id, () => qty), [changeQty]);
  const increment = useCallback((id: string) => changeQty(id, (qty) => qty + 1), [changeQty]);
  const decrement = useCallback((id: string) => changeQty(id, (qty) => qty - 1), [changeQty]);
  const clear = useCallback(() => setItems([]), [setItems]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      synced: ready,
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
    [items, ready, has, addItem, removeItem, toggleItem, setItems, setQty, increment, decrement, clear]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = (): CartContextValue => {
  const ctx = useContext(CartContext);
  if (!ctx) {
    // Safe fallback so components don't crash if rendered outside provider.
    return {
      items: [],
      synced: false,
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
