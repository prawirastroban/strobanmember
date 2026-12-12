import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface FavoriteItem {
  id: string;
  name: string;
  kind: "service" | "tire";
}

interface FavoriteContextValue {
  favorites: FavoriteItem[];
  has: (id: string) => boolean;
  add: (item: FavoriteItem) => void;
  remove: (id: string) => void;
  toggle: (item: FavoriteItem) => void;
  setFavorites: (favorites: FavoriteItem[]) => void;
  syncWithURL: (urlFavorites: string[]) => void;
}

const FavoriteContext = createContext<FavoriteContextValue | null>(null);

const STORAGE_KEY = "stroban_favorites_v1";

const readStorage = (): FavoriteItem[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x): x is FavoriteItem => x && typeof x.id === "string" && typeof x.name === "string")
      .map((x) => ({ id: x.id, name: x.name, kind: x.kind }));
  } catch {
    return [];
  }
};

const writeStorage = (favorites: FavoriteItem[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
  } catch {
    /* ignore */
  }
};

export const FavoriteProvider = ({ children }: { children: ReactNode }) => {
  const { user: authUser, loading: authLoading } = useAuth();
  const user = authUser;
  const userId = authUser?.id ?? null;
  const [favorites, setFavoritesState] = useState<FavoriteItem[]>(() => readStorage());
  const [synced, setSynced] = useState(false);

  // Guest persistence: only write to localStorage when not logged in.
  useEffect(() => {
    if (userId) return;
    writeStorage(favorites);
  }, [favorites, userId]);

  // On login: merge localStorage into Supabase, then switch to Supabase.
  // Runs once per login session.
  useEffect(() => {
    if (authLoading || !userId || synced) return;
    let cancelled = false;
    void (async () => {
      const local = readStorage();
      if (local.length) {
        await supabase
          .from("customer_favorites")
          .upsert(
            local.map((f) => ({ user_id: userId, item_id: f.id, item_kind: f.kind })),
            { onConflict: "user_id,item_kind,item_id" },
          );
        writeStorage([]);
      }
      const { data } = await supabase
        .from("customer_favorites")
        .select("item_id, item_kind")
        .eq("user_id", userId);
      if (cancelled) return;
      if (data) {
        setFavoritesState(
          data.map((d) => ({ id: d.item_id, name: "", kind: d.item_kind as FavoriteItem["kind"] })),
        );
      }
      setSynced(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, authLoading, synced]);

  // Reset sync flag on logout so a later login re-syncs.
  useEffect(() => {
    if (!authLoading && !userId) setSynced(false);
  }, [userId, authLoading]);

  // Cross-tab sync (guests only)
  useEffect(() => {
    if (user) return;
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      setFavoritesState(readStorage());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [user]);

  const has = useCallback((id: string) => favorites.some((f) => f.id === id), [favorites]);

  const add = useCallback((item: FavoriteItem) => {
    if (has(item.id)) return;
    setFavoritesState((prev) => (prev.some((f) => f.id === item.id) ? prev : [...prev, item]));
    if (userId) {
      // Query builders are lazy: .then() is required to send the request.
      void supabase
        .from("customer_favorites")
        .upsert(
          [{ user_id: userId, item_id: item.id, item_kind: item.kind }],
          { onConflict: "user_id,item_kind,item_id" },
        )
        .then(({ error }) => { if (error) console.error("favorite add failed", error); });
    }
  }, [has, userId]);

  const remove = useCallback((id: string) => {
    setFavoritesState((prev) => prev.filter((f) => f.id !== id));
    if (userId) {
      void supabase
        .from("customer_favorites")
        .delete()
        .eq("user_id", userId)
        .eq("item_id", id)
        .then(({ error }) => { if (error) console.error("favorite remove failed", error); });
    }
  }, [userId]);

  const toggle = useCallback((item: FavoriteItem) => {
    if (has(item.id)) {
      remove(item.id);
    } else {
      add(item);
    }
  }, [has, add, remove]);

  const syncWithURL = useCallback((urlFavorites: string[]) => {
    if (urlFavorites.length > 0) {
      const parsed = urlFavorites.map((id: string) => ({
        id,
        name: "",
        kind: "service" as const,
      }));
      setFavoritesState(parsed);
    }
  }, []);

  const value = useMemo<FavoriteContextValue>(
    () => ({
      favorites,
      has,
      add,
      remove,
      toggle,
      setFavorites: setFavoritesState,
      syncWithURL,
    }),
    [favorites, has, add, remove, toggle, syncWithURL]
  );

  // Sync with URL state on mount
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const urlFavorites = searchParams.get("fav")?.split(",") || [];
    if (urlFavorites.length > 0) {
      const parsed = urlFavorites.map((id: string) => ({
        id,
        name: "",
        kind: "service" as const,
      }));
      setFavoritesState(parsed);
    }
  }, []);

  return <FavoriteContext.Provider value={value}>{children}</FavoriteContext.Provider>;
};

export const useFavorite = (): FavoriteContextValue => {
  const ctx = useContext(FavoriteContext);
  if (!ctx) {
    return {
      favorites: [],
      has: () => false,
      add: () => {},
      remove: () => {},
      toggle: () => {},
      setFavorites: () => {},
      syncWithURL: () => {},
    };
  }
  return ctx;
};

export default FavoriteContext;
