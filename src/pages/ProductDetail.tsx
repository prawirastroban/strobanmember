import { useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Car, Clock, MessageCircle, ShieldCheck, ShoppingCart } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useLoginDialog } from "@/contexts/LoginDialogContext";
import { useCart } from "@/contexts/CartContext";
import { useCartDialog } from "@/contexts/CartDialogContext";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import ServiceMediaSlideshow, { type MediaItem } from "@/components/catalog/ServiceMediaSlideshow";
import { catalogProductId, catalogProductPath } from "@/lib/catalogProductUrl";
import { openWhatsApp } from "@/lib/whatsapp";

const SITE = "https://www.bengkelstroban.com";
const money = (value: number) => value > 0 ? `Rp ${new Intl.NumberFormat("id-ID").format(value)}` : "FREE";

const ProductDetail = () => {
  const { slug = "" } = useParams();
  const id = catalogProductId(slug);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { openLoginDialog } = useLoginDialog();
  const cart = useCart();
  const { openCart } = useCartDialog();
  const query = useQuery({
    queryKey: ["catalog-product", id],
    enabled: Boolean(id),
    retry: 1,
    queryFn: async () => {
      if (!id) return null;
      const service = await supabase.from("services").select("*").eq("id", id).eq("is_active", true).abortSignal(AbortSignal.timeout(15000)).maybeSingle();
      if (service.error) throw service.error;
      if (service.data) return { kind: "service" as const, service: service.data, tire: null };
      const tire = await supabase.from("tires").select("id,brand,type,size,category,description,image_url,oem_compatibility").eq("id", id).eq("is_active", true).abortSignal(AbortSignal.timeout(15000)).maybeSingle();
      if (tire.error) throw tire.error;
      return tire.data ? { kind: "tire" as const, service: null, tire: tire.data } : null;
    },
  });
  const service = query.data?.service;
  const tire = query.data?.tire;
  const name = service?.name ?? (tire ? `Ban ${tire.brand} ${tire.type} ${tire.size}` : "Produk");
  const path = id && query.data ? catalogProductPath(id, name) : `/katalog/${slug}`;
  const description = (service?.description ?? tire?.description ?? `Lihat ${name} dan pesan di Sahabat Stroban Service.`).replace(/\s+/g, " ").slice(0, 160);
  const title = query.isError ? "Produk belum dapat dimuat" : !id || (!query.isPending && !query.data) ? "Produk tidak ditemukan" : query.data ? name : "Memuat produk";

  useEffect(() => {
    if (query.data && path !== `/katalog/${slug}`) navigate(path, { replace: true });
  }, [query.data, path, slug, navigate]);

  const add = () => {
    if (!service) return;
    cart.addItem({ id: service.id, name: service.name, price: service.price, duration: service.duration, category: service.category });
  };
  const book = () => {
    if (!service) return;
    add();
    const destination = `/booking?service=${encodeURIComponent(service.id)}&cart=1`;
    if (!user) openLoginDialog(destination);
    else navigate(destination);
  };

  return (
    <div className="min-h-screen bg-background pb-32 home-canvas app-glass-page web-glass">
      <Helmet>
        <title>{title} | Sahabat Stroban Service</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={`${SITE}${path}`} />
        <meta property="og:title" content={`${title} | Sahabat Stroban Service`} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={`${SITE}${path}`} />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content={`${title} | Sahabat Stroban Service`} />
        <meta name="twitter:description" content={description} />
        {(!query.data) && <meta name="robots" content="noindex, follow" />}
        {query.data && <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org", "@type": service ? "Service" : "Product",
          name, description: service?.description ?? tire?.description ?? description,
          url: `${SITE}${path}`, ...(service ? { provider: { "@type": "AutoRepair", name: "Sahabat Stroban Service", url: SITE } } : { brand: { "@type": "Brand", name: tire?.brand } }),
        }).replace(/</g, "\\u003c")}</script>}
      </Helmet>
      <Navbar redHeader />
      <main id="main" className="mx-auto max-w-6xl px-4 pt-5 lg:pt-10">
        <Button asChild variant="ghost" className="mb-4 min-h-11 gap-2">
          <Link to="/katalog"><ArrowLeft className="h-4 w-4" /> Katalog</Link>
        </Button>
        {id && query.isPending ? (
          <div aria-busy="true" aria-label="Memuat produk" className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="aspect-[4/3] w-full rounded-2xl" />
            <div className="space-y-4"><h1 className="text-xl font-semibold">Memuat produk…</h1><Skeleton className="h-8 w-3/4" /><Skeleton className="h-32 w-full" /></div>
          </div>
        ) : query.isError || !query.data ? (
          <section className="py-12 space-y-4">
            <h1 className="text-2xl font-semibold">{title}</h1>
            <p className="text-muted-foreground">{query.isError ? "Silakan coba lagi." : "Produk mungkin sudah tidak tersedia."}</p>
            {query.isError && <Button variant="outline" onClick={() => void query.refetch()} disabled={query.isFetching}>Coba lagi</Button>}
          </section>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-10">
            <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-card">
              <ServiceMediaSlideshow media={Array.isArray(service?.media_urls) ? service.media_urls as unknown as MediaItem[] : []} fallbackImage={service?.image_url ?? tire?.image_url} alt={name} autoPlay={false} />
            </div>
            <div className="min-w-0 space-y-5">
              <div className="space-y-2">
                {service?.badge && <Badge variant="secondary">{service.badge}</Badge>}
                <h1 className="break-words text-2xl font-semibold leading-snug lg:text-3xl">{name}</h1>
                {service && <p className="text-2xl font-semibold tabular-nums text-primary">{money(service.price)}</p>}
                {service && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Clock className="h-4 w-4" />{service.duration} menit</p>}
              </div>
              {(service?.description || tire?.description) && <section className="space-y-2 border-t border-border pt-4"><h2 className="font-semibold">Deskripsi</h2><p className="whitespace-pre-line break-words text-base leading-relaxed">{service?.description ?? tire?.description}</p></section>}
              {service?.vehicle_criteria && <section className="space-y-2"><h2 className="flex items-center gap-2 font-semibold"><Car className="h-4 w-4 text-primary" />Kriteria kendaraan</h2><p className="break-words text-sm">{service.vehicle_criteria}</p></section>}
              {service?.warranty_info && <section className="space-y-2"><h2 className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4 text-primary" />Garansi</h2><p className="break-words text-sm">{service.warranty_info}</p></section>}
              <div className="space-y-3 border-t border-border pt-5">
                {service && <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" className="glass-chip min-h-11 h-auto py-3 gap-2" onClick={() => { add(); openCart(); }}><ShoppingCart className="h-4 w-4 shrink-0" /><span className="break-words">{cart.has(service.id) ? "Lihat keranjang" : "Tambah"}</span></Button>
                  <Button className="min-h-11 h-auto py-3 gap-2" onClick={book}>Booking<ArrowRight className="h-4 w-4 shrink-0" /></Button>
                </div>}
                <Button variant="outline" className="glass-chip min-h-11 w-full gap-2" onClick={() => openWhatsApp({ phone: "+628973700800", text: `Halo, saya ingin konsultasi ${name}. ${SITE}${path}` })}><MessageCircle className="h-4 w-4" />{tire ? "Tanya stok & harga" : "Konsultasi WhatsApp"}</Button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default ProductDetail;