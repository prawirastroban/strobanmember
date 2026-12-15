import { Zap } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useContentSync } from "@/hooks/useContentSync";
import { Link, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import HomeCatalogSearch from "@/components/mobile/home/HomeCatalogSearch";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ScrollHintRow } from "@/components/ui/scroll-hint-row";
import { Search, Clock, ShoppingCart, Car, ShieldCheck, Check, Heart, Share2 } from "lucide-react";
import ServiceMediaSlideshow, {
  type MediaItem,
} from "@/components/catalog/ServiceMediaSlideshow";
import ServiceThumbnail from "@/components/catalog/ServiceThumbnail";
import TireSmartSearch from "@/components/catalog/TireSmartSearch";
import TireResultCard, { type CatalogTire } from "@/components/catalog/TireResultCard";
import { matchTire, parseTireQuery, parseTireSize } from "@/lib/tireSearch";
import { useCart } from "@/contexts/CartContext";
import { useFavorite, type FavoriteItem } from "@/contexts/FavoriteContext";
import { useCartDialog } from "@/contexts/CartDialogContext";
import { toast } from "sonner";
import { useServiceCategories } from "@/hooks/useServiceCategories";
import { catalogProductPath } from "@/lib/catalogProductUrl";
import { shareProduct } from "@/lib/share";

interface ServiceRow {
  id: string;
  name: string;
  description: string | null;
  category: string;
  price: number;
  duration: number;
  rating: number;
  reviews: number;
  badge: string | null;
  icon: string;
  is_active: boolean;
  sort_order: number;
  booking_service_id: string | null;
  image_url: string | null;
  media_urls: MediaItem[] | null;
  thumbnail_url?: string | null;
  thumbnail_fit?: string | null;
  thumbnail_position?: string | null;
  thumbnail_zoom?: number | null;
  thumbnail_ratio?: string | null;
  thumbnail_bg?: string | null;
  vehicle_criteria: string | null;
  warranty_info: string | null;
}

const CATEGORY_LABELS: Record<string, string> = {
  all: "Semua",
  maintenance: "Servis",
  tires: "Ban",
  electrical: "Kelistrikan",
  ac: "AC",
  body: "Bodi",
  engine: "Mesin",
  detailing: "Perawatan bodi",
  "paket-ganti-oli": "Oli",
  "promo-spesial": "Promo",
  "tune-up": "Tune Up",
  spooring: "Spooring",
  pengecekan: "Pengecekan",
  "ban-luar": "Ban Luar",
};

const formatIDR = (n: number) => {
  if (!n || n <= 0) return "FREE";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
};
const formatServiceBadge = (badge: string) =>
  ({
    "most value": "Paling hemat",
    "best value": "Paling hemat",
    "best seller": "Terlaris",
    "flash sale": "Promo",
  })[badge.toLowerCase()] ?? badge;

const Katalog = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const cart = useCart();
  const { openCart } = useCartDialog();
  const { favorites, has: favHas, toggle } = useFavorite();
  const [loveCounts, setLoveCounts] = useState<Record<string, number>>({});
  useEffect(() => {
    let alive = true;
    void supabase.rpc("get_catalog_favorite_counts").then(({ data }) => {
      if (!alive || !data) return;
      const map: Record<string, number> = {};
      for (const r of data as { item_id: string; favorite_count: number }[]) map[r.item_id] = Number(r.favorite_count);
      setLoveCounts(map);
    });
    return () => { alive = false; };
  }, []);

  const [services, setServices] = useState<ServiceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("all");
  const urlQuery = searchParams.get("q") ?? "";
  const [search, setSearch] = useState(urlQuery);
  useEffect(() => {
    setSearch(urlQuery);
  }, [urlQuery]);
  // Mode ban: pencarian pintar merk / ukuran / rim
  const isTireMode = activeCategory === "tires";
  const [tires, setTires] = useState<CatalogTire[]>([]);
  const [tiresLoading, setTiresLoading] = useState(false);
  const [tireBrand, setTireBrand] = useState<string | null>(null);
  const [tireRim, setTireRim] = useState<number | null>(null);

  useEffect(() => {
    const meta =
      document.querySelector('meta[name="description"]') ||
      (() => {
        const m = document.createElement("meta");
        m.setAttribute("name", "description");
        document.head.appendChild(m);
        return m;
      })();
    meta.setAttribute(
      "content",
      "Katalog layanan bengkel: telusuri, lihat foto & video paket layanan, dan booking dengan satu ketukan."
    );
  }, []);

  const fetchServices = useCallback(async () => {
    const { data, error } = await supabase
      .from("services")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    if (!error) setServices((data as unknown as ServiceRow[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchServices();
  }, [fetchServices]);

  // Perubahan katalog dari dashboard langsung tercermin di aplikasi.
  useContentSync(["services", "service_icons", "app_settings"], () => {
    void fetchServices();
  });

  // Lazy-load data ban hanya saat kategori Ban aktif
  useEffect(() => {
    if (!isTireMode || tires.length > 0 || tiresLoading) return;
    const fetchTires = async () => {
      setTiresLoading(true);
      const { data, error } = await supabase
        .from("tires")
        .select(
          "id, brand, type, size, category, description, oem_compatibility, image_url, logo_url, click_count"
        )
        .eq("is_active", true)
        .order("click_count", { ascending: false })
        .order("brand", { ascending: true });
      if (!error && data) {
        setTires(
          data.map((row) => ({
            id: row.id,
            brand: row.brand ?? "Unknown",
            type: row.type ?? "Tire",
            size: row.size ?? "-",
            category: row.category ?? "Passenger",
            description: row.description ?? null,
            oem_compatibility: Array.isArray(row.oem_compatibility)
              ? (row.oem_compatibility as string[]).filter(Boolean)
              : [],
            image_url: row.image_url ?? null,
            logo_url: row.logo_url ?? null,
          }))
        );
      }
      setTiresLoading(false);
    };
    fetchTires();
  }, [isTireMode, tires.length, tiresLoading]);

  const { categories: categoryOrder, labelFor: categoryLabelFor } = useServiceCategories();
  const categories = useMemo(() => {
    const set = new Set<string>();
    services.forEach((s) => s.category && set.add(s.category));
    const rank = new Map(categoryOrder.map((c, i) => [c.value, i]));
    const sorted = Array.from(set).sort(
      (a, b) => (rank.get(a) ?? 9999) - (rank.get(b) ?? 9999)
    );
    return ["all", ...sorted];
  }, [services, categoryOrder]);

  // Sinkron filter kategori dengan URL (?category=...).
  // Dipakai oleh deep-link dari tile Layanan di home.
  useEffect(() => {
    const rawParam = searchParams.get("category") || (searchParams.get("tab") === "ban" ? "ban" : null);
    const param = rawParam && ["ban", "tire", "tyre"].includes(rawParam.toLowerCase()) ? "tires" : rawParam;
    // Alias: "promo" membuka tab Promo (slug aslinya promo-spesial).
    const promoAlias = ["promo", "promo-spesial", "promo spesial"].includes(String(param ?? "").toLowerCase());
    const promoCategory = categories.includes("promo-spesial") ? "promo-spesial" : "all";
    if (!param) {
      if (activeCategory !== "all") setActiveCategory("all");
      return;
    }
    if (param === activeCategory) return;
    if (promoAlias) {
      setActiveCategory(promoCategory);
    } else if (param === "all" || param === "tires" || categories.includes(param)) {
      setActiveCategory(param);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, categories]);

  const handleCategoryChange = (c: string) => {
    setActiveCategory(c);
    if (c !== "tires") {
      setTireBrand(null);
      setTireRim(null);
    }
    const next = new URLSearchParams(searchParams);
    if (c === "all") next.delete("category");
    else next.set("category", c);
    setSearchParams(next, { replace: true });
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      const matchCat = activeCategory === "all" || s.category === activeCategory;
      const matchSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.description?.toLowerCase().includes(q) ?? false);
      return matchCat && matchSearch;
    });
  }, [services, activeCategory, search]);

  // Hasil produk ban dengan parsing ukuran + chip merk/rim
  const tireResults = useMemo(() => {
    if (!isTireMode) return [];
    const parsed = parseTireQuery(search);
    return tires.filter((t) => {
      if (tireBrand && t.brand !== tireBrand) return false;
      if (tireRim !== null && parseTireSize(t.size).rim !== tireRim) return false;
      return matchTire(t, parsed);
    });
  }, [isTireMode, tires, search, tireBrand, tireRim]);

  // Di mode ban, layanan juga dicocokkan lewat kata kunci hasil parsing
  const tireServices = useMemo(() => {
    if (!isTireMode) return filtered;
    const parsed = parseTireQuery(search);
    if (parsed.terms.length === 0 && !parsed.rim && !parsed.width) return filtered;
    return services.filter((s) => {
      if (s.category !== "tires") return false;
      const hay = `${s.name} ${s.description ?? ""}`.toLowerCase();
      const termOk =
        parsed.terms.length === 0 || parsed.terms.some((t) => hay.includes(t));
      const sizeOk =
        (parsed.rim === null || hay.includes(String(parsed.rim))) &&
        (parsed.width === null || hay.includes(String(parsed.width)));
      return termOk && sizeOk;
    });
  }, [isTireMode, filtered, services, search]);

  const visibleServices = isTireMode ? tireServices : filtered;

  const handleAddToCart = (s: ServiceRow) => {
    if (!cart.has(s.id)) {
      cart.addItem({
        id: s.id,
        name: s.name,
        price: s.price,
        duration: s.duration,
        category: s.category,
      });
    }
    // Alur: pilih layanan → popup keranjang → booking/checkout
    openCart();
  };

  const handleToggleFavorite = (s: ServiceRow) => {
    toggle({ id: s.id, name: s.name, kind: "service" });
  };

  const handleShare = (s: ServiceRow) => {
    void shareProduct({ path: catalogProductPath(s.id, s.name), name: s.name, description: s.description });
  };

  return (
    <div className="min-h-screen bg-background pb-24 home-canvas app-glass-page web-glass">
      <Navbar redHeader mobileSearchSlot={<HomeCatalogSearch />} />

      <main className="max-w-6xl mx-auto px-4 pt-6 lg:pt-10 max-lg:pt-0">
        {/* Header */}
        <section className={`-mx-4 lg:mx-0 ${isTireMode ? "mb-4" : "mb-3.5 lg:mb-5"}`}>
        <header className={`relative z-20 px-4 pt-2 lg:p-0 ${isTireMode ? "" : "max-lg:hidden"}`}>
          {/* Search bar — adaptif: mode ban punya perilaku pintar */}
          {isTireMode ? (
            <TireSmartSearch
              value={search}
              onChange={setSearch}
              tires={tires}
              activeBrand={tireBrand}
              onBrandToggle={(b) => setTireBrand((prev) => (prev === b ? null : b))}
              activeRim={tireRim}
              onRimToggle={(r) => setTireRim((prev) => (prev === r ? null : r))}
            />
          ) : (
            <label className="relative z-50 home-solid flex h-9 items-center gap-2 rounded-full border-0 bg-card px-3.5">
              <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari layanan..."
                className="min-w-0 flex-1 bg-transparent text-[1rem] scale-[0.8125] origin-left w-[123%] text-foreground placeholder:text-muted-foreground border-0 outline-none ring-0 focus:!shadow-none focus-visible:!outline-none"
                aria-label="Cari layanan"
                enterKeyHint="search"
              />
            </label>
          )}
        </header>
        </section>

        {/* Category filter */}
        <ScrollHintRow
          wrapperClassName="-mx-4 mb-3.5 flow-root"
          className="-mt-3 pt-3 px-4 overflow-x-auto scrollbar-hide"
          aria-label="Kategori layanan"
        >
          <div className="flex gap-4 min-w-max">
            {categories.map((c) => {
              const active = activeCategory === c;
              const isFlash = c.toLowerCase().includes("flash");
              return (
                <button
                  key={c}
                  onClick={() => handleCategoryChange(c)}
                  data-active={active}
                  className={`relative shrink-0 px-1 py-1.5 text-[13px] transition-colors duration-200 ${
                    isFlash ? "inline-flex items-center gap-1" : ""
                  } ${
                    active
                      ? "font-semibold text-foreground"
                      : "font-normal text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      data-category-indicator
                      className={`pointer-events-none absolute left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-primary ${isTireMode ? "-top-1.5" : "-top-[5px] lg:-top-2"}`}
                    />
                  )}
                  {isFlash && <Zap className="h-3.5 w-3.5" fill="currentColor" />}
                  {CATEGORY_LABELS[c] ??
                    categoryLabelFor(c) ??
                    c.charAt(0).toUpperCase() + c.slice(1)}
                </button>
              );
            })}
          </div>
        </ScrollHintRow>

        {/* Service grid — vertical product cards */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-lg border border-border bg-card">
                <Skeleton className="aspect-square w-full rounded-none" />
                <div className="space-y-2 p-2.5">
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-9 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : visibleServices.length === 0 && tireResults.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground text-sm">
            {isTireMode
              ? "Tidak ada ban atau layanan yang cocok. Coba merk atau ukuran lain."
              : "Tidak ada layanan yang cocok."}
          </div>
        ) : (
          <>
          {visibleServices.length > 0 && (
          <>
          {isTireMode && (
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
              Layanan Ban
            </h2>
          )}
          <div className="columns-2 sm:columns-3 lg:columns-4 xl:columns-5 gap-2">
            {visibleServices.map((s) => {
              const inCart = cart.has(s.id);
              return (
                <article
                  key={s.id}
                  className="group relative mb-2 flex w-full min-w-0 break-inside-avoid flex-col bg-card border border-border rounded-lg overflow-hidden shadow-sm transition-transform duration-200 active:scale-[0.99] motion-reduce:transition-none"
                >
                  {/* Media block */}
                  <div
                    className="relative aspect-square w-full shrink-0 overflow-hidden bg-muted"
                  >
                    <div className="absolute inset-0">
                    {s.thumbnail_url ? (
                      <ServiceThumbnail
                        alt={s.name}
                        thumbnail_url={s.thumbnail_url}
                        thumbnail_fit={s.thumbnail_fit}
                        thumbnail_position={s.thumbnail_position}
                        thumbnail_zoom={s.thumbnail_zoom}
                        thumbnail_ratio={s.thumbnail_ratio}
                        thumbnail_bg={s.thumbnail_bg}
                      />
                    ) : (
                      <ServiceMediaSlideshow
                        media={(s.media_urls as MediaItem[]) || []}
                        fallbackImage={s.image_url}
                        alt={s.name}
                        rounded=""
                      />
                    )}
                    </div>
                    {s.badge && (
                      <span className="catalog-badge-glass absolute bottom-1.5 right-1.5 z-10 max-w-[calc(100%-0.75rem)] truncate rounded-full border border-white/25 bg-black/55 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-md">
                        {formatServiceBadge(s.badge)}
                      </span>
                    )}
                  </div>

                  {/* Body */}
                  <div className="flex-1 min-w-0 flex flex-col p-2">
                    <h3 className="text-[13px] font-medium text-foreground leading-[18px] line-clamp-2 break-words">
                      <Link
                        to={catalogProductPath(s.id, s.name)}
                        className="after:absolute after:inset-0 after:content-['']"
                      >
                        {s.name}
                      </Link>
                    </h3>

                    {/* Kriteria kendaraan & garansi */}
                    {(s.vehicle_criteria || s.warranty_info) && (
                      <div className="mt-1 flex flex-col items-start gap-0.5 overflow-hidden">
                        {s.vehicle_criteria && (
                          <span className="inline-flex items-center gap-1 rounded bg-muted text-muted-foreground text-[10px] font-medium px-1.5 py-0.5 max-w-full">
                            <Car className="h-3 w-3 shrink-0" />
                            <span className="truncate">{s.vehicle_criteria}</span>
                          </span>
                        )}
                        {s.warranty_info && (
                          <span className="inline-flex items-center gap-1 rounded bg-primary/10 text-primary text-[10px] font-medium px-1.5 py-0.5 max-w-full">
                            <ShieldCheck className="h-3 w-3 shrink-0" />
                            <span className="truncate">{s.warranty_info}</span>
                          </span>
                        )}
                      </div>
                    )}

                    <div className="pt-1.5">
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold text-primary leading-5 break-words tabular-nums">
                          {formatIDR(s.price)}
                        </p>
                        {s.duration > 0 && (
                          <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {s.duration} mnt
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setLoveCounts((m) => ({ ...m, [s.id]: Math.max(0, (m[s.id] ?? 0) + (favHas(s.id) ? -1 : 1)) }));
                            handleToggleFavorite(s);
                          }}
                          aria-label={
                            favHas(s.id)
                              ? `${s.name} sudah di favorit`
                            : `Tambahkan ${s.name} ke favorit`
                          }
                          aria-pressed={favHas(s.id)}
                          className={`relative z-10 h-9 w-auto min-w-9 px-1.5 gap-1 rounded-md bg-transparent ${
                            favHas(s.id) ? "text-primary" : "text-muted-foreground"
                          }`}
                        >
                          <Heart className={`h-4 w-4 ${favHas(s.id) ? "fill-current" : ""}`} />
                          {(loveCounts[s.id] ?? 0) > 0 && (
                            <span className="text-[11px] font-semibold tabular-nums">{loveCounts[s.id]}</span>
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddToCart(s);
                          }}
                          aria-label={
                            inCart
                              ? `${s.name} sudah di pesanan`
                              : `Tambahkan ${s.name} ke pesanan`
                          }
                          className="relative z-10 h-9 w-9 shrink-0 rounded-md bg-transparent text-foreground"
                        >
                          {inCart ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <ShoppingCart className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleShare(s);
                          }}
                          aria-label={`Bagikan ${s.name}`}
                          className="relative z-10 h-9 w-9 shrink-0 rounded-md bg-transparent text-muted-foreground"
                        >
                          <Share2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          </>
          )}

          {isTireMode && tireResults.length > 0 && (
            <section className="mt-6">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                Produk Ban ({tireResults.length})
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 animate-fade-in">
                {tireResults.map((t) => (
                  <TireResultCard
                    key={t.id}
                    tire={t}
                    href={catalogProductPath(t.id, `Ban ${t.brand} ${t.type} ${t.size}`)}
                  />
                ))}
              </div>
            </section>
          )}

          {isTireMode && tiresLoading && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mt-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-32 rounded-2xl" />
              ))}
            </div>
          )}
          </>
        )}
      </main>

    </div>
  );
};

export default Katalog;