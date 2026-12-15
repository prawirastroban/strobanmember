import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Disc3, Droplet, Wrench, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type Tab = "ban" | "oli" | "servis";
const TABS: { key: Tab; label: string }[] = [
  { key: "ban", label: "Ban" },
  { key: "oli", label: "Oli" },
  { key: "servis", label: "Servis Lainnya" },
];
const CLICK_KEY = "stroban_reco_tab_clicks";
const VEH_KEY = "stroban_reco_vehicle";

type Vehicle = { id: string; brand: string; model: string; year: number | null; license_plate: string; is_default: boolean; tire_size: string | null };
type Item = { id: string; brand: string; title: string; price?: number | null; image?: string | null; to: string };

const readClicks = (): Record<Tab, number> => {
  try { return { ban: 0, oli: 0, servis: 0, ...JSON.parse(localStorage.getItem(CLICK_KEY) || "{}") }; }
  catch { return { ban: 0, oli: 0, servis: 0 }; }
};
const topTab = (c: Record<Tab, number>): Tab =>
  (Object.keys(c) as Tab[]).reduce((a, b) => (c[b] > c[a] ? b : a), "ban");

const rp = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");
const pretty = (s: string) =>
  s === "Semua" ? s : (s || "").replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const TrustStrip = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [clicks, setClicks] = useState(readClicks);
  const [tab, setTab] = useState<Tab>(() => topTab(readClicks()));
  const [brand, setBrand] = useState("Semua");
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehId] = useState<string | null>(() => localStorage.getItem(VEH_KEY));
  const [tires, setTires] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { setVehicles([]); return; }
    supabase.from("vehicles").select("id,brand,model,year,license_plate,is_default,tire_size")
      .eq("user_id", user.id).order("is_default", { ascending: false }).order("created_at")
      .then(({ data }) => setVehicles((data as Vehicle[]) ?? []));
  }, [user]);

  useEffect(() => {
    Promise.all([
      supabase.from("tires").select("id,brand,type,size,image_url,click_count").eq("is_active", true).order("click_count", { ascending: false }).limit(200),
      supabase.from("services").select("id,name,category,price,image_url").eq("is_active", true).limit(200),
    ]).then(([t, s]) => { setTires(t.data ?? []); setServices(s.data ?? []); setLoading(false); });
  }, []);

  const vehicle = vehicles.find((v) => v.id === vehId) ?? vehicles[0] ?? null;

  const pool: Item[] = useMemo(() => {
    if (tab === "ban") {
      const size = vehicle?.tire_size?.replace(/\s/g, "").toLowerCase();
      const sorted = size
        ? [...tires].sort((a, b) => Number(b.size?.replace(/\s/g, "").toLowerCase() === size) - Number(a.size?.replace(/\s/g, "").toLowerCase() === size))
        : tires;
      return sorted.map((t) => ({ id: t.id, brand: t.brand, title: `${t.type} ${t.size}`, image: t.image_url, to: "/katalog?tab=ban" }));
    }
    const isOli = (c: string, n: string) => /oli|oil|pelumas/i.test(`${c} ${n}`);
    return services
      .filter((s) => (tab === "oli" ? isOli(s.category, s.name) : !isOli(s.category, s.name)))
      .map((s) => ({ id: s.id, brand: s.category, title: s.name, price: s.price, image: s.image_url, to: "/katalog" }));
  }, [tab, tires, services, vehicle]);

  const brands = useMemo(() => ["Semua", ...Array.from(new Set(pool.map((p) => p.brand).filter(Boolean))).slice(0, 8)], [pool]);
  const list = (brand === "Semua" ? pool : pool.filter((p) => p.brand === brand)).slice(0, 3);

  const pickTab = (k: Tab) => {
    const next = { ...clicks, [k]: clicks[k] + 1 };
    setClicks(next);
    localStorage.setItem(CLICK_KEY, JSON.stringify(next));
    setTab(k);
    setBrand("Semua");
  };
  const TabIcon = tab === "ban" ? Disc3 : tab === "oli" ? Droplet : Wrench;

  return (
    <section className="lg:hidden mt-5 mb-5 px-4" aria-labelledby="reco-title">
      <h2 id="reco-title" className="text-[0.875rem] font-semibold text-foreground">Rekomendasi untuk kendaraanmu</h2>

      <div className="mt-2.5 flex gap-5 border-b border-border/40" role="tablist">
        {TABS.map((t) => (
          <Button variant="ghost" key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => pickTab(t.key)}
            className={`-mb-px min-h-[40px] rounded-none border-b-2 px-0.5 py-0 text-[13px] transition-colors duration-200 ${tab === t.key ? "border-primary font-semibold text-foreground" : "border-transparent font-medium text-muted-foreground"}`}>
            {t.label}
          </Button>
        ))}
      </div>

      <div className="-mx-4 mt-2.5 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {brands.map((b) => (
          <Button variant="ghost" key={b} aria-pressed={brand === b} onClick={() => setBrand(b)}
            className={`min-h-[32px] shrink-0 rounded-full border px-3 py-0 text-[12px] font-medium transition-colors duration-200 ${brand === b ? "border-primary/40 bg-primary/10 text-primary" : "border-border/40 bg-card/60 text-muted-foreground backdrop-blur-xl"}`}>
            {pretty(b)}
          </Button>
        ))}
      </div>

      <div role="region" aria-label="Pilihan rekomendasi" tabIndex={0}
        className="-mx-4 mt-2 flex snap-x snap-mandatory items-stretch gap-3 overflow-x-auto px-4 pb-3 pt-1 [scrollbar-width:none] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {loading ? (
          [0, 1, 2].map((i) => <Card key={i} aria-hidden="true" className="h-[168px] w-[284px] max-w-[calc(100vw-48px)] shrink-0 snap-start rounded-xl p-3">
            <div className="h-3 w-20 animate-pulse rounded bg-muted/50" />
            <div className="mt-3 flex gap-3"><div className="h-16 flex-1 animate-pulse rounded bg-muted/50" /><div className="h-16 w-16 animate-pulse rounded bg-muted/50" /></div>
            <div className="mt-3 h-8 animate-pulse rounded bg-muted/50" />
          </Card>)
        ) : list.length === 0 ? (
          <p className="w-full py-5 text-center text-[13px] text-muted-foreground">Belum ada rekomendasi.</p>
        ) : (
          list.map((it) => (
            <Card key={it.id} className="flex w-[284px] max-w-[calc(100vw-48px)] shrink-0 snap-start flex-col overflow-hidden rounded-xl">
              <div className="flex flex-1 items-start gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-semibold text-primary">{pretty(it.brand)}</p>
                  <h3 className="mt-1 break-words text-[13px] font-bold leading-snug text-foreground">{it.title}</h3>
                </div>
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg">
                  {it.image ? <img src={it.image} alt={it.title} loading="lazy" className="h-full w-full object-contain" /> : <TabIcon className="h-8 w-8 text-muted-foreground" />}
                </div>
              </div>
              <div className="flex min-h-[52px] items-center justify-between gap-2 border-t border-border px-3 py-2">
                <p className="flex min-w-0 items-center gap-1.5 text-[12px] font-medium tabular-nums text-foreground">
                  <TabIcon className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span>{it.price ? rp(it.price) : TABS.find((t) => t.key === tab)?.label}</span>
                </p>
                <Button size="sm" onClick={() => navigate(it.to)} aria-label={`Buka ${it.title}`}
                  className="min-h-8 shrink-0 rounded-lg bg-primary px-3 py-1 text-[12px] text-primary-foreground hover:bg-primary/90">
                  Buka <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          ))
        )}
      </div>

      <Button variant="outline" onClick={() => navigate(tab === "ban" ? "/katalog?tab=ban" : "/katalog")}
        className="mt-1 flex min-h-[44px] w-full items-center justify-center gap-1 text-[13px] font-medium">
        Lihat semua {TABS.find((t) => t.key === tab)?.label} <ArrowRight className="h-3.5 w-3.5" />
      </Button>

    </section>
  );
};

export default TrustStrip;
