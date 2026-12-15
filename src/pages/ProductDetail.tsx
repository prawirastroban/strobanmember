import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Car,
  Check,
  ChevronRight,
  Clock,
  MessageCircle,
  Play,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Wrench,
  Heart,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useLoginDialog } from "@/contexts/LoginDialogContext";
import { useCart } from "@/contexts/CartContext";
import { useFavorite, type FavoriteItem } from "@/contexts/FavoriteContext";
import { useCartDialog } from "@/contexts/CartDialogContext";
import Navbar from "@/components/Navbar";
import { type MediaItem } from "@/components/catalog/ServiceMediaSlideshow";
import { Button } from "@/components/ui/button";
import { catalogProductId, catalogProductPath } from "@/lib/catalogProductUrl";
import { openWhatsApp } from "@/lib/whatsapp";
import { shareProduct } from "@/lib/share";
import CatalogReviews from "@/components/catalog/CatalogReviews";

const SITE = "https://www.bengkelstroban.com";
const VEHICLE_KEY = "stroban_reco_vehicle";
const SERVICE_CATEGORIES: Record<string, string> = {
  maintenance: "Servis",
  tires: "Ban",
  electrical: "Kelistrikan",
  ac: "AC",
  body: "Bodi",
  engine: "Mesin",
  detailing: "Perawatan bodi",
  "paket-ganti-oli": "Ganti oli",
  "promo-spesial": "Promo",
  "tune-up": "Tune up",
  spooring: "Spooring",
  pengecekan: "Pengecekan",
  "ban-luar": "Ban luar",
};
const SERVICE_BADGES: Record<string, string> = {
  "most value": "Paling hemat",
  "best value": "Paling hemat",
  "best seller": "Terlaris",
  "flash sale": "Promo",
  "all in one service": "Layanan lengkap",
};
const money = (value: number) =>
  value > 0 ? `Rp ${new Intl.NumberFormat("id-ID").format(value)}` : "Gratis";
const formatCategory = (category: string) =>
  SERVICE_CATEGORIES[category.toLowerCase()] ??
  category.replace(/[-_]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
const formatBadge = (badge: string) => SERVICE_BADGES[badge.toLowerCase()] ?? badge;
const localizeServiceDescription = (text: string) =>
  text
    .replace(/\bTune[- ]?Up Medium\b/gi, "Perawatan mesin tingkat menengah")
    .replace(/\bTune[- ]?Up\b/gi, "Perawatan mesin")
    .replace(/\b(?:Throttle|Throtlle) Body\b/gi, "bodi katup gas")
    .replace(/\bThrottle\b/gi, "katup gas")
    .replace(/\bThrotlle\b/gi, "katup gas")
    .replace(/\bUltimate\b/gi, "menyeluruh")
    .replace(/\bSafety Check\b/gi, "Pemeriksaan keamanan")
    .replace(/\bEngine Scan\b/gi, "Pemindaian mesin")
    .replace(/\bCatalityc\b|\bCatalytic\b/gi, "katalis")
    .replace(/\bFuel tank injector\b/gi, "injektor tangki bahan bakar")
    .replace(/\bInjector\b/gi, "injektor")
    .replace(/\bValve\b/gi, "katup");

const ProductDetail = () => {
  const { slug = "" } = useParams();
  const id = catalogProductId(slug);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { openLoginDialog } = useLoginDialog();
  const cart = useCart();
  const { openCart } = useCartDialog();
  const { favorites, has: favHas, toggle } = useFavorite();
  const [selectedMediaIndex, setSelectedMediaIndex] = useState(0);
  const [showAllMedia, setShowAllMedia] = useState(false);
  const query = useQuery({
    queryKey: ["catalog-product", id],
    enabled: Boolean(id),
    retry: 1,
    queryFn: async () => {
      if (!id) return null;
      const service = await supabase
        .from("services")
        .select("*")
        .eq("id", id)
        .eq("is_active", true)
        .abortSignal(AbortSignal.timeout(15000))
        .maybeSingle();
      if (service.error) throw service.error;
      if (service.data) return { kind: "service" as const, service: service.data, tire: null };
      const tire = await supabase
        .from("tires")
        .select("id,brand,type,size,category,image_url,oem_compatibility")
        .eq("id", id)
        .eq("is_active", true)
        .abortSignal(AbortSignal.timeout(15000))
        .maybeSingle();
      if (tire.error) throw tire.error;
      return tire.data ? { kind: "tire" as const, service: null, tire: tire.data } : null;
    },
  });
  const vehicleQuery = useQuery({
    queryKey: ["catalog-product-vehicles", user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from("vehicles")
        .select("id,brand,model,year,is_default,created_at")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(20)
        .abortSignal(AbortSignal.timeout(10000));
      if (error) throw error;
      return data ?? [];
    },
  });
  const service = query.data?.service;
  const tire = query.data?.tire;
  const preferredVehicleId = user?.id ? localStorage.getItem(`${VEHICLE_KEY}:${user.id}`) : null;
  const vehicle = vehicleQuery.data?.find((item) => item.id === preferredVehicleId) ?? vehicleQuery.data?.[0];
  const vehicleName = vehicle
    ? `${vehicle.brand} ${vehicle.model}${vehicle.year ? ` ${vehicle.year}` : ""}`
    : null;
  const name = service?.name ?? (tire ? `Ban ${tire.brand} ${tire.type} ${tire.size}` : "Produk");
  const path = id && query.data ? catalogProductPath(id, name) : `/katalog/${slug}`;
  const localizedServiceDescription = service?.description
    ? localizeServiceDescription(service.description)
    : null;
  const description = (localizedServiceDescription ?? (tire
    ? `Detail ban ${name}, ukuran ${tire.size}. Tanyakan stok dan harga melalui WhatsApp.`
    : `Lihat ${name} dan pesan di Sahabat Stroban Service.`))
    .replace(/\s+/g, " ")
    .slice(0, 160);
  const title = query.isError
    ? "Produk belum dapat dimuat"
    : !id || (!query.isPending && !query.data)
      ? "Produk tidak ditemukan"
      : query.data
        ? name
        : "Memuat produk";

  const mediaItems = useMemo(() => {
    const stored = service?.media_urls;
    const items: MediaItem[] = Array.isArray(stored)
      ? stored.flatMap((item) => {
          if (!item || typeof item !== "object" || Array.isArray(item)) return [];
          const value = item as Record<string, unknown>;
          if (typeof value.url !== "string" || !value.url) return [];
          return [{
            url: value.url,
            type: value.type === "video" ? "video" as const : "image" as const,
          }];
        })
      : [];
    const fallback = service?.image_url ?? tire?.image_url;
    if (fallback && !items.some((item) => item.url === fallback)) items.unshift({ url: fallback, type: "image" });
    return items;
  }, [service, tire]);

  const selectedMedia = mediaItems[selectedMediaIndex] ?? mediaItems[0];
  const detailItems = service
    ? [
        { label: "Layanan", value: formatCategory(service.category) },
        { label: "Durasi", value: `${service.duration} menit` },
        ...(service.vehicle_criteria
          ? [{ label: "Kendaraan", value: service.vehicle_criteria }]
          : vehicleName
            ? [{ label: "Kendaraan", value: vehicleName }]
            : service.warranty_info
            ? [{ label: "Garansi", value: service.warranty_info }]
            : []),
      ]
    : tire
      ? [
          { label: "Ukuran", value: tire.size },
          { label: "Kategori", value: tire.category },
          ...(tire.oem_compatibility?.length ? [{ label: "Kompatibilitas", value: tire.oem_compatibility.join(", ") }] : []),
        ]
      : [];

  useEffect(() => {
    setSelectedMediaIndex(0);
    setShowAllMedia(false);
  }, [id]);

  useEffect(() => {
    if (query.data && path !== `/katalog/${slug}`) navigate(path, { replace: true });
  }, [query.data, path, slug, navigate]);

  const add = () => {
    if (!service) return;
    cart.addItem({
      id: service.id,
      name: service.name,
      price: service.price,
      duration: service.duration,
      category: service.category,
    });
  };

  const book = () => {
    if (!service) return;
    add();
    const destination = `/booking?service=${encodeURIComponent(service.id)}&cart=1`;
    if (!user) openLoginDialog(destination);
    else navigate(destination);
  };

  const share = () => shareProduct({ path, name, description });

  const pageUrl = `${SITE}${path}`;
  const image = service?.image_url ?? tire?.image_url ?? `${SITE}/og-image.png`;

  return (
    <div className="min-h-screen bg-muted dark:bg-background pb-[calc(8rem+env(safe-area-inset-bottom,0px))]">
      <Helmet>
        <title>{title} | Sahabat Stroban Service</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={pageUrl} />
        <meta property="og:title" content={`${title} | Sahabat Stroban Service`} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={pageUrl} />
        <meta property="og:type" content="product" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${title} | Sahabat Stroban Service`} />
        <meta name="twitter:description" content={description} />
        <meta property="og:image" content={image} />
        {service && <meta property="product:price:amount" content={String(service.price)} />}
        {service && <meta property="product:price:currency" content="IDR" />}
        {!query.data && <meta name="robots" content="noindex, follow" />}
        {query.data && (
          <script type="application/ld+json">
            {JSON.stringify({
              "@context": "https://schema.org",
              "@type": service ? "Service" : "Product",
              name,
              description: service?.description ?? description,
              url: pageUrl,
              ...(service
                ? { provider: { "@type": "AutoRepair", name: "Sahabat Stroban Service", url: SITE } }
                : { brand: { "@type": "Brand", name: tire?.brand } }),
            }).replace(/</g, "\\u003c")}
          </script>
        )}
      </Helmet>
      <Navbar redHeader hideMobileHeader />
      <main id="main">
        {id && query.isPending ? (
          <div aria-busy="true" aria-label="Memuat produk" className="lg:mx-auto lg:grid lg:max-w-6xl lg:grid-cols-2 lg:gap-8 lg:px-6 lg:pt-8">
            <div className="aspect-square w-full animate-pulse rounded-b-[28px] bg-muted lg:rounded-[32px]" />
            <div className="space-y-4 px-5 pt-6 lg:px-0">
              <p className="text-[0.875rem] font-semibold text-[#4B515C]">Memuat produk…</p>
              <div className="h-8 w-3/4 animate-pulse rounded bg-[#E3E5E9]" />
              <div className="h-32 w-full animate-pulse rounded-[18px] bg-[#E3E5E9]" />
            </div>
          </div>
        ) : query.isError || !query.data ? (
          <section className="mx-auto max-w-xl px-5 py-16 text-center">
            <h1 className="text-[1.5rem] font-bold text-[#1A1D23]">{title}</h1>
            <p className="mt-2 text-[0.875rem] text-[#4B515C]">
              {query.isError ? "Periksa koneksi lalu coba lagi." : "Produk mungkin sudah tidak tersedia."}
            </p>
            <div className="mt-5 flex justify-center gap-3">
              {query.isError && (
                <button
                  type="button"
                  onClick={() => void query.refetch()}
                  disabled={query.isFetching}
                  className="min-h-[3.125rem] rounded-full bg-[#D60000] px-5 text-[0.9375rem] font-semibold text-white disabled:opacity-60"
                >
                  Coba lagi
                </button>
              )}
              <Link to="/katalog" className="inline-flex min-h-[3.125rem] items-center rounded-full border border-[#DADDE2] bg-white px-5 text-[0.9375rem] font-semibold text-[#1A1D23]">
                Kembali ke katalog
              </Link>
            </div>
          </section>
        ) : (
          <article className="lg:mx-auto lg:grid lg:max-w-6xl lg:grid-cols-2 lg:items-start lg:gap-8 lg:px-6 lg:pt-8">
            <section aria-label={`Foto ${name}`}>
              <div className="relative overflow-hidden rounded-b-[28px] border-0 bg-transparent shadow-none lg:rounded-[32px]">
                {selectedMedia ? (
                  selectedMedia.type === "video" ? (
                    <video
                      key={selectedMedia.url}
                      src={selectedMedia.url}
                      aria-label={name}
                      className="block h-auto w-full object-contain [clip-path:inset(0_0_1px)]"
                      autoPlay
                      muted
                      playsInline
                      loop
                    />
                  ) : (
                    <img
                      key={selectedMedia.url}
                      src={selectedMedia.url}
                      alt={name}
                      fetchPriority="high"
                      className="block h-auto w-full object-contain [clip-path:inset(0_0_1px)]"
                    />
                  )
                ) : (
                  <div className="flex aspect-square items-center justify-center">
                    <Wrench className="h-12 w-12 text-muted-foreground" aria-hidden />
                  </div>
                )}
                <div
                  className="absolute left-4 right-4 z-10 flex items-center justify-between"
                  style={{ top: "calc(env(safe-area-inset-top, 0px) + 12px)" }}
                >
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => navigate("/katalog")}
                    aria-label="Kembali ke katalog"
                    title="Kembali ke katalog"
                    className="glass-detail-body h-[44px] w-[44px] rounded-full text-foreground transform-gpu [&_svg]:size-5"
                  >
                    <ArrowLeft />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={share}
                    aria-label="Bagikan produk"
                    title="Bagikan produk"
                    className="glass-detail-body h-[44px] w-[44px] rounded-full text-foreground transform-gpu [&_svg]:size-5"
                  >
                    <Share2 />
                  </Button>
                </div>
              </div>

              {mediaItems.length > 1 && (
                <div className="mt-4 flex flex-wrap gap-2 px-5 lg:px-0">
                  {(showAllMedia || mediaItems.length <= 4 ? mediaItems : mediaItems.slice(0, 4)).map((item, index) => {
                    const hasMore = !showAllMedia && mediaItems.length > 4 && index === 3;
                    return (
                    <button
                      type="button"
                      key={`${item.url}-${index}`}
                      onClick={() => {
                        setSelectedMediaIndex(index);
                        if (hasMore) setShowAllMedia(true);
                      }}
                      aria-label={hasMore ? `Tampilkan ${mediaItems.length - 3} foto dan video lainnya` : `Tampilkan ${item.type === "video" ? "video" : "foto"} ${index + 1}`}
                      aria-pressed={selectedMediaIndex === index}
                      className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-[14px] bg-[#E3E5E9] ${
                        selectedMediaIndex === index ? "ring-2 ring-[#D60000]" : ""
                      }`}
                    >
                      {item.type === "video" ? (
                        <span className="flex h-full items-center justify-center bg-[#1A1D23] text-white">
                          <Play className="h-5 w-5 fill-current" />
                        </span>
                      ) : (
                        <img src={item.url} alt="" loading="lazy" className="h-full w-full object-cover" />
                      )}
                      {hasMore && (
                        <span className="absolute inset-0 flex items-center justify-center bg-[#1A1D23]/75 text-[0.875rem] font-bold text-white">
                          +{mediaItems.length - 3}
                        </span>
                      )}
                    </button>
                    );
                  })}
                </div>
              )}
            </section>

            <div className="space-y-5 px-5 pt-5 lg:px-0 lg:pt-0">
              <header className="min-w-0 space-y-2 rounded-[20px] border border-border/60 bg-card p-4">
                <p className="text-sm font-medium text-muted-foreground">
                  {service ? formatCategory(service.category) : "Ban"}
                </p>
                <h1 className="break-words text-2xl font-bold leading-tight text-foreground">{name}</h1>
                {(vehicleName || service?.vehicle_criteria) && (
                  <p className="text-sm text-muted-foreground">
                    {vehicleName ? `Mobil Anda: ${vehicleName}` : service?.vehicle_criteria}
                  </p>
                )}
                {user && vehicleQuery.isError && (
                  <p className="text-sm text-muted-foreground">
                    Kendaraan belum dimuat.{" "}
                    <Button variant="link" onClick={() => void vehicleQuery.refetch()}>Coba lagi</Button>
                  </p>
                )}
                {tire && <p className="text-sm text-muted-foreground">Ukuran {tire.size}</p>}
                {service && service.duration > 0 && (
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" aria-hidden /> ± {service.duration} menit
                  </p>
                )}
              </header>
              {service?.badge && (
                <span className="inline-flex min-h-6 items-center rounded-full bg-white px-3 text-[12px] font-semibold text-[#D60000]">
                  {formatBadge(service.badge)}
                </span>
              )}

              {service?.warranty_info && (
                <section className="flex flex-wrap items-start gap-3 rounded-[18px] border border-border/60 bg-card p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[0.9375rem] font-bold text-foreground">Garansi servis Stroban</h2>
                    <p className="mt-1 whitespace-pre-line text-[0.8125rem] text-muted-foreground">{service.warranty_info}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-success/10 px-3 py-1 text-[12px] font-semibold text-success">
                    Bergaransi
                  </span>
                </section>
              )}

              {(service?.description || detailItems.length > 0) && (
                <section id="rincian" className="scroll-mt-6">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <h2 className="text-[1.25rem] font-extrabold text-foreground">
                      {service ? "Yang dikerjakan" : "Spesifikasi"}
                    </h2>
                    <a href="#rincian-grid" className="inline-flex min-h-11 items-center gap-1 text-[0.875rem] font-semibold text-muted-foreground">
                      Rincian <ChevronRight className="h-4 w-4" />
                    </a>
                  </div>
                  {detailItems.length > 0 && (
                    <div id="rincian-grid" className="scroll-mt-6 grid grid-cols-3 gap-2">
                      {detailItems.map((item, index) => (
                        <div key={item.label} className="min-h-[92px] min-w-0 rounded-2xl border border-border/60 bg-card p-3">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-[12px] font-bold text-primary">
                            {index + 1}
                          </span>
                          <p className="mt-2 text-[12px] text-muted-foreground">{item.label}</p>
                          <p className="break-words text-[0.875rem] font-bold text-foreground">{item.value}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  {localizedServiceDescription && (
                    <p className="mt-3 whitespace-pre-line rounded-[18px] border border-border/60 bg-card p-4 text-[0.875rem] leading-relaxed text-muted-foreground">
                      {localizedServiceDescription}
                    </p>
                  )}
                </section>
              )}

              {tire?.oem_compatibility?.length ? (
                <section className="rounded-[18px] border border-border/60 bg-card p-4">
                  <h2 className="flex items-center gap-2 text-[0.9375rem] font-bold text-foreground">
                    <Car className="h-5 w-5 text-[#4B515C]" /> Kompatibilitas kendaraan
                  </h2>
                  <p className="mt-2 text-[0.875rem] text-[#4B515C]">{tire.oem_compatibility.join(", ")}</p>
                </section>
              ) : null}

              {service && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openWhatsApp({ phone: "+628973700800", text: `Halo, saya ingin konsultasi ${name}. ${pageUrl}` })}
                    className="flex min-h-[3.125rem] flex-1 items-center justify-center gap-2 rounded-full border border-[#DADDE2] bg-white px-4 text-[0.9375rem] font-semibold text-[#1A1D23]"
                  >
                    <MessageCircle className="h-5 w-5" /> Konsultasi WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={() => toggle({ id: service.id, name: service.name, kind: "service" })}
                    aria-pressed={favHas(service.id)}
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#DADDE2] transition-colors ${
                      favHas(service.id) ? "bg-[#D60000] text-white border-[#D60000]" : "bg-white border-[#D60000] text-[#1A1D23]"
                    }`}
                    aria-label={favHas(service.id) ? "Hapus dari favorit" : "Tambahkan ke favorit"}
                  >
                    <Heart className="h-5 w-5 fill-current" />
                  </button>
                </div>
              )}

              {service && <CatalogReviews serviceId={service.id} serviceName={service.name} />}
            </div>
          </article>
        )}
      </main>

      {query.data && (
        <div
          style={{ bottom: "calc(20px + env(safe-area-inset-bottom, 0px))" }}
          className="fixed left-4 right-4 z-40 min-h-[84px] max-w-[640px] rounded-[24px] bg-white px-4 py-4 shadow-[0_12px_30px_rgba(26,29,35,0.12)] lg:left-1/2 lg:right-auto lg:w-[min(640px,calc(100%-32px))] lg:-translate-x-1/2"
        >
          <div className="mx-auto flex min-h-[52px] max-w-6xl items-center gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-[12px] text-[#4B515C]">{service ? "Harga" : "Ukuran"}</p>
              <p className="truncate text-[1.125rem] font-extrabold leading-tight text-[#1A1D23] sm:text-[1.5rem]">
                {service ? money(service.price) : tire?.size}
              </p>
            </div>
            <span aria-hidden className="h-10 w-px shrink-0 bg-[#E5E7EB]" />
            {service ? (
              <>
                <button
                  type="button"
                  onClick={() => { if (cart.has(service.id)) openCart(); else { add(); openCart(); } }}
                  aria-label={cart.has(service.id) ? "Lihat keranjang" : "Tambah ke keranjang"}
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#DADDE2] bg-white text-[#1A1D23]"
                >
                  {cart.has(service.id) ? <Check className="h-5 w-5" /> : <ShoppingCart className="h-5 w-5" />}
                </button>
                <button
                  type="button"
                  onClick={book}
                  className="flex h-[3.125rem] shrink-0 items-center justify-center gap-1 rounded-full bg-[#D60000] px-3 text-[0.875rem] font-bold text-white active:bg-[#B80000] sm:gap-2 sm:px-5 sm:text-[0.9375rem]"
                >
                  Booking <ArrowRight className="h-4 w-4" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => openWhatsApp({ phone: "+628973700800", text: `Halo, saya ingin tanya stok dan harga ${name} ukuran ${tire?.size}. ${pageUrl}` })}
                className="flex h-[3.125rem] shrink-0 items-center justify-center gap-1 rounded-full bg-[#D60000] px-3 text-[0.875rem] font-bold text-white active:bg-[#B80000] sm:gap-2 sm:px-5 sm:text-[0.9375rem]"
              >
                Tanya stok <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductDetail;
