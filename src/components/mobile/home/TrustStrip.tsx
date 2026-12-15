import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Disc3, Droplet, Wrench, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { rankRecommendations } from "@/lib/recommendationRanking";
import { catalogProductPath } from "@/lib/catalogProductUrl";

type Item = { id: string; brand: string; title: string; price?: number | null; image?: string | null; to: string; kind: "ban" | "oli" | "servis"; clickCount?: number | null };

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
        const [t, s] = await Promise.all([
      supabase.from("tires").select("id,brand,type,size,image_url,click_count").eq("is_active", true).order("click_count", { ascending: false }).limit(200),
      supabase.from("services").select("id,name,category,price,image_url").eq("is_active", true).limit(200),
        ]);
        if (t.error || s.error) throw t.error ?? s.error;
        const items: Item[] = [
          ...(t.data ?? []).map((t): Item => ({ id: t.id, brand: t.brand, title: `${t.type} ${t.size}`, image: t.image_url, clickCount: t.click_count, kind: "ban", to: catalogProductPath(t.id, `Ban ${t.brand} ${t.type} ${t.size}`) })),
          ...(s.data ?? []).map((s): Item => ({ id: s.id, brand: s.category, title: s.name, price: s.price, image: s.image_url, kind: /oli|oil|pelumas/i.test(`${s.category} ${s.name}`) ? "oli" : "servis", to: catalogProductPath(s.id, s.name) })),
        ];
        if (!cancelled) setList(rankRecommendations(items).slice(0, 3));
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
          [0, 1, 2].map((i) => <Card key={i} aria-hidden="true" className="w-[284px] max-w-[calc(100vw-48px)] shrink-0 snap-start rounded-xl p-3">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <div className="h-3 w-20 animate-pulse rounded bg-muted/50" />
                <div className="mt-1 h-8 animate-pulse rounded bg-muted/50" />
                <div className="mt-1 h-7 w-16 animate-pulse rounded-lg bg-muted/50" />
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
            <Card key={it.id} className="flex w-[284px] max-w-[calc(100vw-48px)] shrink-0 snap-start flex-col overflow-hidden rounded-xl">
              <div className="flex items-start gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-medium text-primary">{pretty(it.brand)}</p>
                  <h3 className="relative -top-1 mt-1 break-words text-[13px] font-semibold leading-snug text-foreground">{it.title}</h3>
                  {it.price != null && <p className="mt-1 text-[12px] font-medium tabular-nums text-foreground">{rp(it.price)}</p>}
                  <Button variant="ghost" size="sm" onClick={() => navigate(it.to)} aria-label={`Buka ${it.title}`}
                    className="recommendation-open stroban-box mt-1 min-h-7 gap-1 rounded-lg px-2 py-1 text-[12px] [&_svg]:size-3">
                    Buka <ArrowRight className="h-3 w-3" />
                  </Button>
                </div>
                <div className="recommendation-media flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg">
                  {it.image ? <img src={it.image} alt={it.title} loading="lazy" className="h-full w-full object-contain" /> : <ItemIcon className="h-8 w-8 text-muted-foreground" />}
                </div>
              </div>
            </Card>
          ); })
        )}
      </div>

      <Button variant="ghost" onClick={() => navigate("/katalog")}
        className="stroban-box mt-1 flex min-h-[44px] w-full items-center justify-center gap-1 rounded-xl border border-border text-[13px] font-medium">
        Lihat semua katalog <ArrowRight className="h-3.5 w-3.5" />
      </Button>

    </section>
  );
};

export default TrustStrip;
