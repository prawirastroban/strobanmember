import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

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
      .filter((x): x is FavoriteItem => x && typeof x.id === "string")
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
  const [favorites, setFavoritesState] = useState<FavoriteItem[]>(() => readStorage());

  // Persist to localStorage
  useEffect(() => {
    writeStorage(favorites);
  }, [favorites]);

  // Cross-tab sync
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      setFavoritesState(readStorage());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const has = useCallback((id: string) => favorites.some((f) => f.id === id), [favorites]);

  const add = useCallback((item: FavoriteItem) => {
    setFavoritesState((prev) => {
      if (has(item.id)) return prev;
      return [...prev, item];
    });
  }, [has]);

  const remove = useCallback((id: string) => {
    setFavoritesState((prev) => prev.filter((f) => f.id !== id));
  }, []);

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