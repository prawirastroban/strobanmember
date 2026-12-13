import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Ticket, Star, ChevronRight, Car, Medal, Gem, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useLoginDialog } from "@/contexts/LoginDialogContext";
import { useLoyaltyTier } from "@/hooks/useLoyaltyTier";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

type Vehicle = { id: string; brand: string; model: string; year: number | null; license_plate: string };
type SpkRow = { id: string; created_at: string };

const VEHICLE_KEY = "stroban_reco_vehicle";
const TIER_ICON = { silver: Medal, gold: Medal, diamond: Gem } as const;
const TIER_ICON_COLOR = { silver: "text-muted-foreground", gold: "text-warning", diamond: "text-foreground" } as const;

/** Ringkasan akun, loyalti, kendaraan, dan riwayat SPK di Beranda HP. */
const MobileHomeHeader = () => {
  const { user } = useAuth();
  const { openLoginDialog } = useLoginDialog();
  const navigate = useNavigate();
  const { data: loyalty, error: loyaltyError, retry } = useLoyaltyTier();
  const [vouchers, setVouchers] = useState<number | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [spkRows, setSpkRows] = useState<SpkRow[]>([]);
  const [vehicleId, setVehicleId] = useState<string | null>(() => localStorage.getItem(VEHICLE_KEY));
  const [vehicleLoading, setVehicleLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [sheet, setSheet] = useState(false);

  useEffect(() => {
    setVouchers(null);
    setVehicles([]);
    setSpkRows([]);
    setLoadError(false);
    if (!user) return;
    let alive = true;
    setVehicleLoading(true);
    const now = new Date().toISOString();
    Promise.all([
      supabase.from("promo_claims").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("used_at", null).gt("expires_at", now),
      supabase.from("reward_redemptions").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("used_at", null).gt("expires_at", now),
      supabase.from("vehicles").select("id,brand,model,year,license_plate").eq("user_id", user.id).order("is_default", { ascending: false }).order("created_at"),
      supabase.from("spk_orders").select("id,created_at").eq("customer_id", user.id).is("deleted_at", null).order("created_at", { ascending: true }).limit(200),
    ]).then(([promo, reward, vehicleResult, spkResult]) => {
      if (!alive) return;
      setVouchers(promo.error || reward.error ? null : (promo.count ?? 0) + (reward.count ?? 0));
      setVehicles(vehicleResult.data ?? []);
      setSpkRows((spkResult.data as SpkRow[] | null) ?? []);
      setLoadError(Boolean(promo.error || reward.error || vehicleResult.error || spkResult.error));
      setVehicleLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [user, attempt]);

  const name = (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0] || "Tamu";
  const vehicle = vehicles.find((item) => item.id === vehicleId) ?? vehicles[0] ?? null;
  const tier = loyalty?.tier;
  const openAuthAware = (path: string) => user ? navigate(path) : openLoginDialog(path);
  const chart = useMemo(() => {
    const formatter = new Intl.DateTimeFormat("id-ID", { month: "short" });
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date();
      date.setDate(1);
      date.setMonth(date.getMonth() - (5 - index));
      return {
        key: `${date.getFullYear()}-${date.getMonth()}`,
        label: formatter.format(date).replace(".", ""),
        count: 0,
      };
    });
    spkRows.forEach((row) => {
      const date = new Date(row.created_at);
      const point = months.find((month) => month.key === `${date.getFullYear()}-${date.getMonth()}`);
      if (point) point.count += 1;
    });
    const max = Math.max(1, ...months.map((month) => month.count));
    const points = months.map((month, index) => ({
      ...month,
      x: 6 + index * 17.6,
      y: 42 - (month.count / max) * 32,
    }));
    return { points, polyline: points.map((point) => `${point.x},${point.y}`).join(" ") };
  }, [spkRows]);

  return (
    <section className="relative" aria-label="Informasi akun">
      <div className="relative z-30 px-4 pt-3">
        <div className="home-solid relative grid grid-cols-[minmax(0,.9fr)_minmax(0,1.25fr)] overflow-hidden rounded-[18px] border border-border/60 bg-card shadow-[0_3px_14px_rgba(26,29,35,0.07)]">
          <div className="min-w-0 p-3">
            <p className="text-[10px] leading-none text-muted-foreground">Selamat datang</p>
            {user ? (
              <p className="mt-1.5 flex items-center justify-between gap-1 text-[15px] font-semibold leading-snug text-foreground">
                <span className="min-w-0 truncate">{name}</span>
                {tier && (() => {
                  const Icon = TIER_ICON[tier.tier];
                  return (
                    <span aria-label={`Tier ${tier.tierName}`} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-1.5 py-1 text-[8px] font-semibold text-muted-foreground">
                      <Icon aria-hidden className={`h-[11px] w-[11px] ${TIER_ICON_COLOR[tier.tier]}`} />
                      {tier.tierName}
                    </span>
                  );
                })()}
              </p>
            ) : (
              <Button variant="ghost" onClick={() => openLoginDialog()} className="h-auto min-h-[44px] px-0 text-[14px] text-primary">
                Masuk / Daftar <ChevronRight />
              </Button>
            )}

            <div className="mt-2.5 grid grid-cols-2 gap-2 border-b border-border/70 pb-2.5">
              <Button variant="ghost" onClick={() => openAuthAware("/loyalty")} aria-label="Poin saya" className="h-auto min-h-[40px] flex-col items-start gap-0.5 rounded-none px-0 py-0 font-normal">
                <span className="flex items-center gap-1 text-[13px] font-semibold tabular-nums">
                  <Star className="h-[12px] w-[12px] fill-current text-warning" />
                  {user ? loyalty?.balance.toLocaleString("id-ID") ?? "–" : 0}
                </span>
                <span className="text-[9px] text-muted-foreground">Poin</span>
              </Button>
              <Button variant="ghost" onClick={() => openAuthAware("/loyalty?tab=vouchers")} aria-label="Voucher saya" className="h-auto min-h-[40px] flex-col items-start gap-0.5 rounded-none border-l border-border py-0 pl-2 pr-0 font-normal">
                <span className="flex items-center gap-1 text-[13px] font-semibold tabular-nums">
                  <Ticket className="h-[12px] w-[12px] text-primary" />
                  {user ? vouchers ?? "–" : 0}
                </span>
                <span className="text-[9px] text-muted-foreground">Voucher</span>
              </Button>
            </div>

            {tier && (
              <div className="mt-2.5">
                <div className="mb-1.5 flex items-center justify-between gap-1 text-[9px] text-muted-foreground">
                  <span>{tier.nextTierName ? `Menuju ${tier.nextTierName}` : "Tier tertinggi"}</span>
                  {tier.nextTierName && tier.pointsToNext != null && (
                    <span className="shrink-0 font-medium tabular-nums">{tier.pointsToNext.toLocaleString("id-ID")} poin lagi</span>
                  )}
                </div>
                <Progress value={tier.progressPercent} aria-label="Progres tier loyalti" aria-valuenow={tier.progressPercent} className="h-[5px] border-0 bg-muted" />
              </div>
            )}
          </div>

          <div className="min-w-0 border-l border-border">
            <div className="flex min-h-[62px] items-start gap-2 px-3 py-2.5">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-muted">
                <Car aria-hidden className="h-[14px] w-[14px] text-foreground" />
              </span>
              <div className="min-w-0 flex-1 text-[10px] leading-snug">
                {vehicle ? (
                  <>
                    <p className="truncate font-semibold text-foreground">{vehicle.brand} {vehicle.model} {vehicle.year}</p>
                    <p className="mt-0.5 truncate text-muted-foreground">{vehicle.license_plate}</p>
                  </>
                ) : (
                  <p className="text-muted-foreground">{vehicleLoading ? "Memuat…" : loadError ? "Gagal dimuat" : "Belum ada kendaraan"}</p>
                )}
              </div>
              <Button
                variant="ghost"
                disabled={vehicleLoading}
                onClick={() => user ? vehicles.length ? setSheet(true) : navigate("/my-vehicles") : openLoginDialog("/my-vehicles")}
                className="h-7 min-h-7 shrink-0 px-1.5 text-[9px] font-semibold text-primary"
              >
                {vehicle ? "Ganti" : "Tambah"}
              </Button>
            </div>

            <button
              type="button"
              onClick={() => openAuthAware("/pesanan?tab=riwayat")}
              className="block w-full border-t border-border px-3 pb-2.5 pt-2 text-left transition-colors active:bg-muted/60"
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-[9px] font-semibold text-foreground">Riwayat servis SPK</span>
                <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[8px] font-bold tabular-nums text-primary">{spkRows.length} SPK</span>
              </span>
              <svg viewBox="0 0 100 53" className="mt-1 h-[54px] w-full overflow-visible" role="img" aria-label="Grafik riwayat servis enam bulan terakhir">
                {[10, 26, 42].map((y) => <line key={y} x1="6" x2="94" y1={y} y2={y} stroke="currentColor" strokeOpacity=".08" strokeWidth=".6" />)}
                <polyline points={chart.polyline} fill="none" stroke="hsl(var(--primary))" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                {chart.points.map((point) => (
                  <g key={point.key}>
                    <circle cx={point.x} cy={point.y} r="1.8" fill="hsl(var(--card))" stroke="hsl(var(--primary))" strokeWidth="1.2" />
                    <text x={point.x} y="51" textAnchor="middle" fontSize="5.5" fill="currentColor" opacity=".52">{point.label}</text>
                  </g>
                ))}
              </svg>
              <span className="flex items-center justify-end gap-0.5 text-[8px] font-semibold text-primary">
                Lihat riwayat <ChevronRight className="h-2.5 w-2.5" />
              </span>
            </button>
          </div>

          {(loyaltyError || loadError) && (
            <Button variant="ghost" onClick={() => { retry(); setAttempt((value) => value + 1); }} className="col-span-2 h-9 min-h-9 rounded-none border-t border-border px-3 text-[10px] text-primary">
              Data belum lengkap · Coba lagi
            </Button>
          )}
        </div>
      </div>

      <Sheet open={sheet} onOpenChange={setSheet}>
        <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto pb-[max(24px,env(safe-area-inset-bottom))]">
          <SheetHeader><SheetTitle>Pilih kendaraan</SheetTitle></SheetHeader>
          <div className="mt-4 space-y-2">
            {vehicles.map((item) => (
              <Button
                key={item.id}
                variant="ghost"
                aria-pressed={vehicle?.id === item.id}
                onClick={() => {
                  setVehicleId(item.id);
                  localStorage.setItem(VEHICLE_KEY, item.id);
                  setSheet(false);
                }}
                className="h-auto w-full justify-start whitespace-normal py-3 text-left"
              >
                <Car />
                <span className="min-w-0 flex-1 break-words">
                  {item.brand} {item.model} {item.year}
                  <span className="block text-sm font-normal text-muted-foreground">{item.license_plate}</span>
                </span>
                {vehicle?.id === item.id && <Check className="text-primary" />}
              </Button>
            ))}
            <Button variant="ghost" onClick={() => { setSheet(false); navigate("/my-vehicles"); }} className="w-full text-primary">
              Tambah kendaraan
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </section>
  );
};

export default MobileHomeHeader;
