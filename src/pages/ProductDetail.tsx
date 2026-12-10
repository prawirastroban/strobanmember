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
  Star,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useLoginDialog } from "@/contexts/LoginDialogContext";
import { useCart } from "@/contexts/CartContext";
import { useCartDialog } from "@/contexts/CartDialogContext";
import Navbar from "@/components/Navbar";
import ServiceMediaSlideshow, { type MediaItem } from "@/components/catalog/ServiceMediaSlideshow";
import { catalogProductId, catalogProductPath } from "@/lib/catalogProductUrl";
import { openWhatsApp } from "@/lib/whatsapp";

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

  const share = async () => {
    const nativeUrl = new URL(path, SITE);
    nativeUrl.searchParams.set("utm_source", "share");
    nativeUrl.searchParams.set("utm_medium", "native");
    const whatsappUrl = new URL(path, SITE);
    whatsappUrl.searchParams.set("utm_source", "share");
    whatsappUrl.searchParams.set("utm_medium", "whatsapp");
    const shareOnWhatsApp = () => openWhatsApp({ text: `${name}\n${whatsappUrl.toString()}` });

    if (navigator.share) {
      try {
        await navigator.share({ title: name, text: description, url: nativeUrl.toString() });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    const copyUrl = new URL(path, SITE);
    copyUrl.searchParams.set("utm_source", "share");
    copyUrl.searchParams.set("utm_medium", "copy");
    try {
      await navigator.clipboard.writeText(copyUrl.toString());
      toast.success("Link produk disalin", {
        action: { label: "Bagikan WA", onClick: shareOnWhatsApp },
      });
    } catch {
      toast.error("Link produk belum bisa disalin", {
        action: { label: "Bagikan WA", onClick: shareOnWhatsApp },
      });
    }
  };

  const pageUrl = `${SITE}${path}`;
  const image = service?.image_url ?? tire?.image_url ?? `${SITE}/og-image.png`;

  return (
    <div className="min-h-screen bg-[#F1F2F4] pb-[calc(8rem+env(safe-area-inset-bottom,0px))]">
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
            <div className="h-[55svh] min-h-[360px] max-h-[500px] animate-pulse bg-[#E3E5E9] lg:rounded-[32px]" />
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
              <div className="relative h-[55svh] min-h-[360px] max-h-[500px] overflow-hidden rounded-b-[32px] bg-[#E3E5E9] lg:rounded-[32px]">
                {selectedMedia ? (
                  <ServiceMediaSlideshow
                    key={selectedMedia.url}
                    media={[selectedMedia]}
                    alt={name}
                    autoPlay={false}
                    rounded="rounded-none"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <Wrench className="h-12 w-12 text-[#8A9099]" aria-hidden />
                  </div>
                )}
                <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/60 via-black/10 to-black/65" />
                <div
                  className="absolute left-4 right-4 z-10 flex items-center justify-between"
                  style={{ top: "max(16px, calc(env(safe-area-inset-top, 0px) + 12px))" }}
                >
                  <button
                    type="button"
                    onClick={() => navigate("/katalog")}
                    aria-label="Kembali ke katalog"
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#1A1D23] backdrop-blur"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void share()}
                    aria-label="Bagikan produk"
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#1A1D23] backdrop-blur"
                  >
                    <Share2 className="h-5 w-5" />
                  </button>
                </div>
                <div
                  className="absolute left-5 right-5 z-10 text-white"
                  style={{ top: "max(76px, calc(env(safe-area-inset-top, 0px) + 72px))" }}
                >
                  <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-white/80">
                    {service ? formatCategory(service.category) : "Ban"}
                  </p>
                  <h1 className="mt-2 max-w-[14ch] break-words text-[2.25rem] font-extrabold leading-none tracking-[-0.03em]">
                    {name}
                  </h1>
                  {(vehicleName || service?.vehicle_criteria) && (
                    <p className="mt-2 line-clamp-2 text-[0.875rem] text-white/85">
                      {vehicleName ? `Mobil Anda: ${vehicleName}` : service?.vehicle_criteria}
                    </p>
                  )}
                  {user && vehicleQuery.isError && (
                    <p className="mt-2 text-[12px] text-white/85">
                      Kendaraan belum dimuat.{" "}
                      <button type="button" onClick={() => void vehicleQuery.refetch()} className="font-semibold underline">
                        Coba lagi
                      </button>
                    </p>
                  )}
                  {tire && (
                    <p className="mt-2 text-[0.875rem] text-white/85">
                      Ukuran {tire.size}
                    </p>
                  )}
                </div>
                <div className="absolute inset-x-5 bottom-5 z-10 flex items-end justify-between gap-3 text-white">
                  {service && service.reviews > 0 ? (
                    <span className="inline-flex min-h-8 items-center gap-1.5 text-[0.875rem] font-semibold">
                      <Star className="h-4 w-4 fill-[#B8892B] text-[#B8892B]" />
                      {service.rating.toFixed(1)}
                      <span className="font-normal text-white/75">({service.reviews} ulasan)</span>
                    </span>
                  ) : <span />}
                  {service && service.duration > 0 && (
                    <span className="inline-flex min-h-8 items-center gap-2 rounded-full bg-[#1A1D23] px-3 text-[0.875rem] font-semibold">
                      <Clock className="h-4 w-4" /> ± {service.duration} menit
                    </span>
                  )}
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
              {service?.badge && (
                <span className="inline-flex min-h-6 items-center rounded-full bg-white px-3 text-[12px] font-semibold text-[#D60000]">
                  {formatBadge(service.badge)}
                </span>
              )}

              {service?.warranty_info && (
                <section className="flex items-start gap-3 rounded-[18px] bg-white p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6F4EA] text-[#25834A]">
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[0.9375rem] font-bold text-[#1A1D23]">Garansi servis Stroban</h2>
                    <p className="mt-1 whitespace-pre-line text-[0.8125rem] text-[#4B515C]">{service.warranty_info}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#E6F4EA] px-3 py-1 text-[12px] font-semibold text-[#25834A]">
                    Bergaransi
                  </span>
                </section>
              )}

              {(service?.description || detailItems.length > 0) && (
                <section id="rincian" className="scroll-mt-6">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <h2 className="text-[1.25rem] font-extrabold text-[#1A1D23]">
                      {service ? "Yang dikerjakan" : "Spesifikasi"}
                    </h2>
                    <a href="#rincian-grid" className="inline-flex min-h-11 items-center gap-1 text-[0.875rem] font-semibold text-[#4B515C]">
                      Rincian <ChevronRight className="h-4 w-4" />
                    </a>
                  </div>
                  {detailItems.length > 0 && (
                    <div id="rincian-grid" className="scroll-mt-6 grid grid-cols-3 gap-2">
                      {detailItems.map((item, index) => (
                        <div key={item.label} className="min-h-[92px] rounded-2xl bg-white p-3">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FDECEC] text-[12px] font-bold text-[#D60000]">
                            {index + 1}
                          </span>
                          <p className="mt-2 text-[12px] text-[#4B515C]">{item.label}</p>
                          <p className="line-clamp-2 text-[0.875rem] font-bold text-[#1A1D23]">{item.value}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  {localizedServiceDescription && (
                    <p className="mt-3 whitespace-pre-line rounded-[18px] bg-white p-4 text-[0.875rem] leading-relaxed text-[#4B515C]">
                      {localizedServiceDescription}
                    </p>
                  )}
                </section>
              )}

              {tire?.oem_compatibility?.length ? (
                <section className="rounded-[18px] bg-white p-4">
                  <h2 className="flex items-center gap-2 text-[0.9375rem] font-bold text-[#1A1D23]">
                    <Car className="h-5 w-5 text-[#4B515C]" /> Kompatibilitas kendaraan
                  </h2>
                  <p className="mt-2 text-[0.875rem] text-[#4B515C]">{tire.oem_compatibility.join(", ")}</p>
                </section>
              ) : null}

              {service && (
                <button
                  type="button"
                  onClick={() => openWhatsApp({ phone: "+628973700800", text: `Halo, saya ingin konsultasi ${name}. ${pageUrl}` })}
                  className="flex min-h-[3.125rem] w-full items-center justify-center gap-2 rounded-full border border-[#DADDE2] bg-white px-4 text-[0.9375rem] font-semibold text-[#1A1D23]"
                >
                  <MessageCircle className="h-5 w-5" /> Konsultasi WhatsApp
                </button>
              )}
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
