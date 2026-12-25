import { useEffect, useState } from "react";
import { MapPin, Phone, MessageCircle, Navigation, Clock } from "lucide-react";
import Navbar from "@/components/Navbar";
import { PageLoader } from "@/components/ui/PageLoader";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import branchBandung from "@/assets/branch-bandung.jpg";
import branchTasikmalaya from "@/assets/branch-tasikmalaya.jpg";
import branchCirebon from "@/assets/branch-cirebon.jpg";
import branchYogyakarta from "@/assets/branch-yogyakarta.jpg";
import { buildWhatsAppUrl, handleWhatsAppNavigation } from "@/lib/whatsapp";

interface Branch {
  id: string;
  slug: string;
  name: string;
  address: string;
  phone: string;
  whatsapp: string;
  hours: string;
  image_url: string | null;
  directions_url: string | null;
}

const fallbackImage: Record<string, string> = {
  bandung: branchBandung,
  tasikmalaya: branchTasikmalaya,
  cirebon: branchCirebon,
  yogyakarta: branchYogyakarta,
};

const Cabang = () => {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await (supabase as any)
        .from("branches")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      setBranches((data as Branch[]) || []);
      setLoading(false);
    })();
  }, []);

  return (
    <div className="min-h-screen bg-background pb-24 home-canvas app-glass-page web-glass">
      <Navbar
        redHeader
        mobileSearchSlot={
          <h1 className="flex h-[40px] items-center truncate text-title font-semibold tracking-tight text-foreground">
            Cabang
          </h1>
        }
      />

      <div className="container mx-auto px-4 pt-3 lg:pt-10 max-w-5xl">
        <section className="mb-4 lg:mb-8">
          {/* Judul layar besar; di mobile judul sudah ada di header. */}
          <h1 className="mb-1 hidden text-xl font-semibold text-foreground lg:block">Cabang</h1>
          <p className="text-sm text-muted-foreground">
            {loading ? "Memuat cabang…" : `${branches.length} cabang siap melayani — pilih yang terdekat dengan Anda.`}
          </p>
        </section>

        {loading ? (
          <PageLoader />
        ) : branches.length === 0 ? (
          <p className="rounded-lg border border-border/60 bg-card px-4 py-5 text-center text-sm text-muted-foreground">Belum ada cabang aktif</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {branches.map((b, bi) => {
              const image = b.image_url || fallbackImage[b.slug] || branchBandung;
              return (
                <article
                  key={b.id}
                  style={{ "--i": Math.min(bi, 8) } as React.CSSProperties}
                  className="list-item-in after-splash overflow-hidden rounded-lg border border-border bg-card"
                >
                  <div className="aspect-[2/1] overflow-hidden bg-muted">
                    <img
                      src={image}
                      alt={b.name}
                      loading="lazy"
                      className="branch-img-in after-splash h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-3">
                    <h3 className="font-bold text-base flex items-center gap-1.5 mb-1">
                      <MapPin className="h-4 w-4 text-primary shrink-0" />
                      {b.name}
                    </h3>
                    <p className="text-xs text-muted-foreground mb-2">{b.address}</p>
                    <div className="flex items-center gap-1.5 text-small text-muted-foreground mb-3">
                      <Clock className="h-3 w-3" />
                      <span>{b.hours}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {b.phone && (
                        <Button asChild variant="ghost" className="h-auto min-h-11 flex-col gap-1 rounded-lg bg-muted px-1 py-2 text-small font-medium text-foreground hover:bg-accent active:scale-100">
                        <a
                          href={`tel:${b.phone}`}
                          aria-label={`Telepon ${b.name}`}
                        >
                          <Phone className="h-4 w-4 text-primary" />
                          Telepon
                        </a>
                        </Button>
                      )}
                      {b.whatsapp && (
                        <Button asChild variant="ghost" className="h-auto min-h-11 flex-col gap-1 rounded-lg bg-muted px-1 py-2 text-small font-medium text-foreground hover:bg-accent active:scale-100">
                        <a
                          href={buildWhatsAppUrl({ phone: b.whatsapp, text: `Halo ${b.name}` })}
                          onClick={(event) => handleWhatsAppNavigation(event, { phone: b.whatsapp, text: `Halo ${b.name}` })}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`WhatsApp ${b.name}`}
                        >
                          <MessageCircle className="h-4 w-4 text-primary" />
                          WhatsApp
                        </a>
                        </Button>
                      )}
                      {b.directions_url && (
                        <Button asChild variant="ghost" className="h-auto min-h-11 flex-col gap-1 rounded-lg bg-muted px-1 py-2 text-small font-medium text-foreground hover:bg-accent active:scale-100">
                        <a
                          href={b.directions_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Petunjuk arah ke ${b.name}`}
                        >
                          <Navigation className="h-4 w-4 text-primary" />
                          Arah
                        </a>
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Cabang;
