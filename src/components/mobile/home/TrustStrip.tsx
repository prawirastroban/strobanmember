import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Disc3, Droplet, Wrench, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { catalogProductPath } from "@/lib/catalogProductUrl";

type Item = { id: string; brand: string; title: string; price?: number | null; image?: string | null; to: string; kind: "ban" | "oli" | "servis" };

const rp = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");
const pretty = (s: string) =>
  s === "Semua" ? s : (s || "").replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const TrustStrip = () => {
  const navigate = useNavigate();
  const [list, setList] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);
    const load = async () => {
      try {
        const { data, error } = await supabase.from("services")
          .select("id,name,category,price,image_url,thumbnail_url,media_urls")
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .limit(5);
        if (error) throw error;
        const items = (data ?? []).map((s): Item => {
          const mediaImage = Array.isArray(s.media_urls) ? s.media_urls.find((media) =>
            media && typeof media === "object" && !Array.isArray(media) &&
            typeof media.url === "string" && media.type !== "video" &&
            !/\.(mp4|webm|mov|m4v|ogv)(\?|$)/i.test(media.url)
          ) : undefined;
          const mediaUrl = mediaImage && typeof mediaImage === "object" && !Array.isArray(mediaImage) && typeof mediaImage.url === "string" ? mediaImage.url : null;
          return { id: s.id, brand: s.category, title: s.name, price: s.price, image: s.thumbnail_url || mediaUrl || s.image_url, kind: /oli|oil|pelumas/i.test(`${s.category} ${s.name}`) ? "oli" : "servis", to: catalogProductPath(s.id, s.name) };
        });
        if (!cancelled) setList(items);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [attempt]);

  return (
    <section className="lg:hidden mt-5 mb-5 px-4" aria-labelledby="reco-title">
      <h2 id="reco-title" className="text-[0.875rem] font-semibold text-foreground">Rekomendasi untuk kendaraanmu</h2>

      <div role="region" aria-label="Pilihan rekomendasi" tabIndex={0}
        className="-mx-4 mt-2 flex snap-x snap-mandatory items-start gap-3 overflow-x-auto px-4 pb-3 pt-1 [scrollbar-width:none] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {loading ? (
          [0, 1, 2, 3, 4].map((i) => <Card key={i} aria-hidden="true" className="w-[284px] max-w-[calc(100vw-48px)] shrink-0 snap-start rounded-xl p-3">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <div className="h-3 w-20 animate-pulse rounded bg-muted/50" />
                <div className="mt-1 h-8 animate-pulse rounded bg-muted/50" />
                <div className="mt-1 flex items-center gap-2">
                  <div className="h-3 min-w-0 flex-1 animate-pulse rounded bg-muted/50" />
                  <div className="h-11 w-11 shrink-0 animate-pulse rounded-lg bg-muted/50" />
                </div>
              </div>
              <div className="h-20 w-20 shrink-0 animate-pulse rounded-lg bg-muted/50" />
            </div>
          </Card>)
        ) : error ? (
          <div className="w-full py-3 text-center">
            <p role="alert" className="text-sm text-muted-foreground">Rekomendasi gagal dimuat.</p>
            <Button variant="outline" className="mt-2 min-h-11" onClick={() => setAttempt((value) => value + 1)}>Coba lagi</Button>
          </div>
        ) : list.length === 0 ? (
          <p className="w-full py-5 text-center text-[13px] text-muted-foreground">Belum ada rekomendasi.</p>
        ) : (
          list.map((it) => {
            const ItemIcon = it.kind === "ban" ? Disc3 : it.kind === "oli" ? Droplet : Wrench;
            return (
            <Card key={it.id} className="inline-flex w-fit max-w-[calc(100vw-48px)] shrink-0 snap-start items-end gap-3 overflow-hidden rounded-xl p-3">
                <div className="inline-flex w-fit min-w-0 flex-col items-stretch">
                  <p className="truncate text-[12px] font-medium text-primary">{pretty(it.brand)}</p>
                  <h3 className="relative -top-[2px] mt-1 break-words text-[13px] font-semibold leading-snug text-foreground">{it.title}</h3>
                  <div className="flex w-full items-center justify-between gap-3">
                    {it.price != null && <p className="whitespace-nowrap text-[12px] font-bold tabular-nums text-primary">{rp(it.price)}</p>}
                    <Button size="icon" onClick={() => navigate(it.to)} aria-label={`Buka ${it.title}`}
                      className="recommendation-open ml-auto h-9 w-9 shrink-0 rounded-lg">
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
                <div className="recommendation-media flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg">
                  {it.image ? <img src={it.image} alt={it.title} loading="lazy" className="h-full w-full object-contain" /> : <ItemIcon className="h-8 w-8 text-muted-foreground" />}
                </div>
            </Card>
          ); })
        )}
      </div>

    </section>
  );
};

export default TrustStrip;
