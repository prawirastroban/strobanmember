import { Zap } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useContentSync } from "@/hooks/useContentSync";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useLoginDialog } from "@/contexts/LoginDialogContext";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { ScrollHintRow, ScrollHintColumn } from "@/components/ui/scroll-hint-row";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Search, Clock, ArrowRight, Info, Star, Tag, ShoppingCart, Car, ShieldCheck, MessageCircle } from "lucide-react";
import { Plus, Check } from "lucide-react";
import ServiceMediaSlideshow, {
  type MediaItem,
} from "@/components/catalog/ServiceMediaSlideshow";
import ServiceThumbnail from "@/components/catalog/ServiceThumbnail";
import { ratioToNumber } from "@/lib/serviceThumbnail";
import TireSmartSearch from "@/components/catalog/TireSmartSearch";
import TireResultCard, { type CatalogTire } from "@/components/catalog/TireResultCard";
import { matchTire, parseTireQuery, parseTireSize } from "@/lib/tireSearch";
import { openWhatsApp } from "@/lib/whatsapp";
import { useCart } from "@/contexts/CartContext";
import { useCartDialog } from "@/contexts/CartDialogContext";
import { toast } from "sonner";
import { useServiceCategories } from "@/hooks/useServiceCategories";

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
  body: "Body",
  engine: "Mesin",
  detailing: "Detailing",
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

const Katalog = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { openLoginDialog } = useLoginDialog();
  const cart = useCart();
  const { openCart } = useCartDialog();

  const [services, setServices] = useState<ServiceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("all");
  const urlQuery = searchParams.get("q") ?? "";
  const [search, setSearch] = useState(urlQuery);
  useEffect(() => {
    setSearch(urlQuery);
  }, [urlQuery]);
  const [infoService, setInfoService] = useState<ServiceRow | null>(null);

  // Mode ban: pencarian pintar merk / ukuran / rim
  const isTireMode = activeCategory === "tires";
  const [tires, setTires] = useState<CatalogTire[]>([]);
  const [tiresLoading, setTiresLoading] = useState(false);
  const [tireBrand, setTireBrand] = useState<string | null>(null);
  const [tireRim, setTireRim] = useState<number | null>(null);
  const [tireDetail, setTireDetail] = useState<CatalogTire | null>(null);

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
    if (!param) {
      if (activeCategory !== "all") setActiveCategory("all");
      return;
    }
    if (param === activeCategory) return;
    if (param === "all" || param === "tires" || categories.includes(param)) {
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

  const handleBook = (s: ServiceRow) => {
    // Selalu pakai PK `services.id` agar cocok dengan lookup di form booking
    // (useBookingServices). `booking_service_id` adalah alias internal dan tidak
    // selalu sama dengan `id` di hook tersebut.
    // Tambahkan ke cart juga agar layanan ini ikut tersinkron.
    cart.addItem({
      id: s.id,
      name: s.name,
      price: s.price,
      duration: s.duration,
      category: s.category,
    });
    const path = `/booking?service=${encodeURIComponent(s.id)}&cart=1`;
    if (!user) {
      openLoginDialog(path);
      return;
    }
    navigate(path);
  };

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

  return (
    <div className="min-h-screen bg-background pb-24 home-canvas app-glass-page web-glass">
      <Navbar redHeader />

      <main className="max-w-6xl mx-auto px-4 pt-6 lg:pt-10 max-lg:pt-0">
        {/* Header */}
        <section className="-mx-4 mb-5 lg:mx-0">
        <header className="home-red-bg relative z-20 -mt-px rounded-b-[28px] px-4 pb-5 pt-2 lg:rounded-none lg:bg-none lg:p-0">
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
          wrapperClassName="-mx-4 mb-4"
          className="px-4 overflow-x-auto scrollbar-hide"
          aria-label="Kategori layanan"
        >
          <div className="flex gap-2 min-w-max">
            {categories.map((c) => {
              const active = activeCategory === c;
              const isFlash = c.toLowerCase().includes("flash");
              return (
                <button
                  key={c}
                  onClick={() => handleCategoryChange(c)}
                  data-active={active}
                  className={`${isFlash ? "" : "katalog-pill "}shrink-0 px-3.5 py-1.5 rounded-full text-[13px] font-normal transition-colors duration-200 ${
                    isFlash
                      ? "katalog-pill-flash inline-flex items-center gap-1 font-semibold"
                      : active
                      ? "bg-primary text-primary-foreground shadow-[inset_0_1px_2px_hsl(0_0%_100%/0.5)]"
                      : "bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/40"
                  }`}
                >
                  {isFlash && <Zap className="h-3.5 w-3.5" fill="currentColor" />}
                  {CATEGORY_LABELS[c] ??
                    categoryLabelFor(c) ??
                    c.charAt(0).toUpperCase() + c.slice(1)}
                </button>
              );
            })}
          </div>
        </ScrollHintRow>

        {/* Service grid — slideshow card style */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-2xl" />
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 animate-fade-in">
            {visibleServices.map((s, i) => {
              const inCart = cart.has(s.id);
              return (
                <article
                  key={s.id}
                  style={{
                    animationDelay: `${Math.min(i * 40, 400)}ms`,
                    minHeight: `${Math.max(
                      96,
                      Math.round(
                        92 /
                          (s.thumbnail_url
                            ? ratioToNumber(s.thumbnail_ratio) || 1
                            : 1)
                      )
                    )}px`,
                  }}
                  className="group relative flex items-stretch bg-card border rounded-2xl overflow-hidden shadow-sm transition-transform duration-200 active:scale-[0.99] cursor-pointer"
                  onClick={() => setInfoService(s)}
                >
                  {/* Media block */}
                  <div
                    className="relative w-[92px] sm:w-28 shrink-0 self-stretch overflow-hidden bg-primary"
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
                      <span className="absolute top-1.5 left-1.5 z-10 rounded-full bg-primary text-primary-foreground text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 shadow-sm">
                        {s.badge}
                      </span>
                    )}
                    <div className="pointer-events-none absolute inset-y-0 right-0 w-4 bg-gradient-to-l from-card/80 to-transparent" />
                  </div>

                  {/* Body */}
                  <div className="flex-1 min-w-0 flex flex-col px-3 py-2">
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-[0.875rem] font-semibold tracking-tight text-foreground leading-snug line-clamp-2">
                          {s.name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setInfoService(s);
                        }}
                        aria-label={`Info lebih lengkap untuk ${s.name}`}
                        className="shrink-0 inline-flex items-center justify-center h-7 w-7 rounded-full border border-border text-primary hover:bg-primary hover:text-primary-foreground transition-colors"
                      >
                        <Info className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* Kriteria kendaraan & garansi */}
                    {(s.vehicle_criteria || s.warranty_info) && (
                      <div className="mt-1.5 flex gap-1.5 overflow-hidden">
                        {s.vehicle_criteria && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-muted text-muted-foreground text-[11px] font-medium px-2 py-0.5 max-w-full">
                            <Car className="h-3 w-3 shrink-0" />
                            <span className="truncate">{s.vehicle_criteria}</span>
                          </span>
                        )}
                        {s.warranty_info && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary text-[11px] font-medium px-2 py-0.5 max-w-full">
                            <ShieldCheck className="h-3 w-3 shrink-0" />
                            <span className="truncate">{s.warranty_info}</span>
                          </span>
                        )}
                      </div>
                    )}

                    <div className="mt-auto pt-2 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[0.9375rem] font-semibold text-primary leading-none truncate tabular-nums">
                          {formatIDR(s.price)}
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {s.duration} Menit
                          </span>
                          {s.description && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setInfoService(s);
                              }}
                              className="inline-flex items-center gap-0.5 text-[11px] font-normal text-primary hover:underline"
                              aria-label={`Lihat deskripsi ${s.name}`}
                            >
                              Desc <ArrowRight className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      <button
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
                        className={`shrink-0 h-9 w-9 rounded-xl inline-flex items-center justify-center shadow-sm active:scale-95 transition-all ${
                          inCart
                            ? "bg-emerald-600 text-white"
                            : "bg-primary text-primary-foreground hover:brightness-110"
                        }`}
                      >
                        {inCart ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <ShoppingCart className="h-4 w-4" />
                        )}
                      </button>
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
                  <TireResultCard key={t.id} tire={t} onOpen={setTireDetail} />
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

      {/* Detail sheet — bottom sheet with rounded top */}
      <Sheet open={!!infoService} onOpenChange={(o) => !o && setInfoService(null)}>
        <SheetContent hideClose side="bottom" className="glass-sheet w-full sm:max-w-md sm:left-1/2 sm:-translate-x-1/2 p-0 overflow-hidden gap-0 rounded-t-3xl border-0">
          {infoService && (
            <div className="flex min-h-0 max-h-[85dvh] flex-col overflow-hidden">
              <div className="min-h-0 flex-1 overflow-y-auto" data-sheet-scroll>
              {/* Media slideshow header */}
              <div className="relative w-full aspect-[16/10] bg-transparent">
                <ServiceMediaSlideshow
                  media={(infoService.media_urls as MediaItem[]) || []}
                  fallbackImage={infoService.image_url}
                  alt={infoService.name}
                  rounded=""
                  intervalMs={4000}
                />
                {infoService.badge && (
                  <Badge className="absolute top-3 left-3 z-20 bg-primary text-primary-foreground text-[11px] uppercase tracking-wide shadow-md">
                    {infoService.badge}
                  </Badge>
                )}
              </div>

              <div className="glass-detail-body">
              <SheetHeader className="px-4 pt-3 pb-2 text-left space-y-0.5">
                <SheetTitle className="text-base font-semibold tracking-tight text-foreground">
                  {infoService.name}
                </SheetTitle>
                <SheetDescription className="text-xs text-muted-foreground capitalize">
                  Kategori{" "}
                  {CATEGORY_LABELS[infoService.category] ?? infoService.category}
                </SheetDescription>
              </SheetHeader>

              {/* Stats row */}
              <div className="px-4 pb-2 grid grid-cols-3 gap-1.5">
                <div className="glass-chip rounded-xl px-1.5 py-1.5 text-center">
                  <Tag className="h-3.5 w-3.5 text-primary mx-auto mb-0.5" />
                  <p className="text-[10px] text-muted-foreground">Harga</p>
                  <p className="text-xs font-medium text-primary">
                    {formatIDR(infoService.price)}
                  </p>
                </div>
                <div className="glass-chip rounded-xl px-1.5 py-1.5 text-center">
                  <Clock className="h-3.5 w-3.5 text-primary mx-auto mb-0.5" />
                  <p className="text-[10px] text-muted-foreground">Durasi</p>
                  <p className="text-xs font-medium text-foreground">
                    {infoService.duration} mnt
                  </p>
                </div>
                <div className="glass-chip rounded-xl px-1.5 py-1.5 text-center">
                  <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500 mx-auto mb-0.5" />
                  <p className="text-[10px] text-muted-foreground">Rating</p>
                  <p className="text-xs font-medium text-foreground">
                    {infoService.rating.toFixed(1)}
                    {infoService.reviews > 0 && (
                      <span className="text-[11px] text-muted-foreground font-normal">
                        {" "}
                        ({infoService.reviews})
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {/* Kriteria & garansi */}
              {(infoService.vehicle_criteria || infoService.warranty_info) && (
                <div className="px-4 pb-2 flex flex-wrap gap-1.5">
                  {infoService.vehicle_criteria && (
                    <div className="glass-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 max-w-full">
                      <Car className="h-4 w-4 text-primary shrink-0" />
                      <div className="min-w-0">
                        
                        <p className="text-[11px] text-foreground truncate">
                          {infoService.vehicle_criteria}
                        </p>
                      </div>
                    </div>
                  )}
                  {infoService.warranty_info && (
                    <div className="glass-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 max-w-full">
                      <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                      <div className="min-w-0">
                        
                        <p className="text-[11px] text-foreground truncate">
                          {infoService.warranty_info}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Description */}
              {infoService.description && (
                <div className="px-4 pb-4">
                  <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground mb-1.5">
                    Deskripsi Layanan
                  </h4>
                  <ScrollHintColumn
                    className="max-h-[180px] overflow-y-auto pr-1"
                    wrapperClassName="rounded-lg"
                  >
                    <p className="text-[13px] text-foreground/85 leading-relaxed whitespace-pre-line">
                      {infoService.description}
                    </p>
                  </ScrollHintColumn>
                </div>
              )}
              </div>
              </div>

              {/* Sticky footer */}
              <div className="grid flex-shrink-0 grid-cols-2 gap-2 glass-detail-body px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <Button
                  variant="outline"
                  onClick={() => {
                    const svc = infoService;
                    handleAddToCart(svc);
                    setInfoService(null);
                  }}
                  disabled={cart.has(infoService.id)}
                  className="glass-chip h-10 w-full min-w-0 gap-1.5 rounded-full px-2 text-xs font-medium"
                >
                  {cart.has(infoService.id) ? (
                    <>
                      <Check className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">Ditambahkan</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">Tambah</span>
                    </>
                  )}
                </Button>
                <Button
                  onClick={() => {
                    const svc = infoService;
                    setInfoService(null);
                    handleBook(svc);
                  }}
                  className="h-10 w-full min-w-0 gap-1.5 rounded-full px-2 text-xs font-semibold"
                >
                  <span className="truncate">Booking</span> <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Detail ban */}
      <Sheet open={!!tireDetail} onOpenChange={(o) => !o && setTireDetail(null)}>
        <SheetContent hideClose side="bottom" className="glass-sheet w-full sm:max-w-md sm:left-1/2 sm:-translate-x-1/2 p-0 overflow-hidden gap-0 rounded-t-3xl border-0">
          {tireDetail && (
            <div className="flex min-h-0 max-h-[85dvh] flex-col overflow-hidden">
              <div className="min-h-0 flex-1 overflow-y-auto" data-sheet-scroll>
              <div className="relative w-full aspect-[16/10] bg-muted">
                <img
                  src={tireDetail.image_url || "/placeholder.svg"}
                  alt={`Ban ${tireDetail.brand} ${tireDetail.type} ${tireDetail.size}`}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "/placeholder.svg";
                  }}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="glass-detail-body">
              <SheetHeader className="px-4 pt-3 pb-2 text-left space-y-0.5">
                <SheetTitle className="text-base font-semibold tracking-tight text-foreground">
                  {tireDetail.brand} — {tireDetail.type}
                </SheetTitle>
                <SheetDescription className="text-xs text-muted-foreground">
                  Detail ban, ukuran, dan kompatibilitas kendaraan.
                </SheetDescription>
              </SheetHeader>

              <div className="px-4 pb-3 flex flex-wrap gap-2">
                <Badge className="bg-primary/10 text-primary border-primary/20">
                  {tireDetail.brand}
                </Badge>
                <Badge variant="secondary">{tireDetail.category}</Badge>
                <Badge variant="outline" className="font-mono border-primary/30 text-primary">
                  {tireDetail.size}
                </Badge>
              </div>

              {tireDetail.description && (
                <div className="px-4 pb-3">
                  <ScrollHintColumn
                    className="max-h-[160px] overflow-y-auto pr-1"
                    wrapperClassName="rounded-lg"
                  >
                    <p className="text-[13px] text-foreground/85 leading-relaxed whitespace-pre-line">
                      {tireDetail.description}
                    </p>
                  </ScrollHintColumn>
                </div>
              )}

              {tireDetail.oem_compatibility.length > 0 && (
                <div className="px-4 pb-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5 flex items-center gap-1.5">
                    <Car className="h-3.5 w-3.5 text-primary" /> Kompatibilitas OEM
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {tireDetail.oem_compatibility.map((car, i) => (
                      <Badge key={i} variant="outline" className="text-[11px] border-border/60">
                        {car}
                      </Badge>
                    ))}
                  </div>
              </div>
              )}
              </div>
              </div>

              <div className="glass-detail-body flex-shrink-0 px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <Button
                  className="h-10 w-full gap-2 rounded-full text-xs font-semibold"
                  onClick={() =>
                    openWhatsApp({
                      phone: "628973700800",
                      text: `Halo, saya mau tanya stok ban ${tireDetail.brand} ${tireDetail.type} ukuran ${tireDetail.size}.`,
                    })
                  }
                >
                  <MessageCircle className="h-4 w-4" /> Konsultasi & Cek Stok
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default Katalog;