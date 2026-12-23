import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Ticket, Star, ChevronRight, Car, Pencil, Medal, Gem, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useLoginDialog } from "@/contexts/LoginDialogContext";
import { useLoyaltyTier } from "@/hooks/useLoyaltyTier";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

import { Bar, ComposedChart, Line, ResponsiveContainer, XAxis, Tooltip } from "recharts";
import { homeSpkHistory } from "@/lib/homeSpkHistory";

type Vehicle = { id: string; brand: string; model: string; year: number | null; license_plate: string };
const VEHICLE_KEY = "stroban_reco_vehicle";
const TIER_ICON = { silver: Medal, gold: Medal, diamond: Gem } as const;
const TIER_ICON_COLOR = { silver: "text-muted-foreground", gold: "text-warning", diamond: "text-foreground" } as const;

/** Kartu akun, loyalti dan kendaraan di Beranda HP. */
const MobileHomeHeader = () => {
  const { user } = useAuth();
  const { openLoginDialog } = useLoginDialog();
  const navigate = useNavigate();
  const { data: loyalty, error: loyaltyError, retry } = useLoyaltyTier();
  const [vouchers, setVouchers] = useState<number | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehicleId, setVehicleId] = useState<string | null>(() => localStorage.getItem(VEHICLE_KEY));
  const [vehicleLoading, setVehicleLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [sheet, setSheet] = useState(false);

  useEffect(() => {
    setVouchers(null);
    setVehicles([]);
    setLoadError(false);
    if (!user) return;
    let alive = true;
    setVehicleLoading(true);
    const now = new Date().toISOString();
    Promise.all([
      supabase.from("promo_claims").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("used_at", null).gt("expires_at", now),
      supabase.from("reward_redemptions").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("used_at", null).gt("expires_at", now),
      supabase.from("vehicles").select("id,brand,model,year,license_plate").eq("user_id", user.id).order("is_default", { ascending: false }).order("created_at"),
    ]).then(([a, b, v]) => {
      if (!alive) return;
      setVouchers(a.error || b.error ? null : (a.count ?? 0) + (b.count ?? 0));
      setVehicles(v.data ?? []);
      setLoadError(Boolean(a.error || b.error || v.error));
      setVehicleLoading(false);
    });
    return () => { alive = false; };
  }, [user, attempt]);

  const name = (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0] || "Tamu";
  const vehicle = vehicles.find((v) => v.id === vehicleId) ?? vehicles[0] ?? null;
  const [spkRows, setSpkRows] = useState<{ created_at: string }[]>([]);
  const [spkCount, setSpkCount] = useState<number | null>(null);
  const [spkError, setSpkError] = useState(false);
  const [spkLoading, setSpkLoading] = useState(false);
  useEffect(() => {
    setSpkRows([]);
    setSpkCount(null);
    setSpkError(false);
    if (!user || !vehicle) return;
    let alive = true;
    setSpkLoading(true);
    const start = new Date();
    start.setMonth(start.getMonth() - 5, 1);
    start.setHours(0, 0, 0, 0);
    Promise.all([
      supabase.from("spk_orders").select("id", { count: "exact", head: true }).eq("customer_id", user.id).eq("vehicle_id", vehicle.id).is("deleted_at", null).neq("status", "cancelled").abortSignal(AbortSignal.timeout(10000)),
      supabase.from("spk_orders").select("created_at").eq("customer_id", user.id).eq("vehicle_id", vehicle.id).is("deleted_at", null).neq("status", "cancelled").gte("created_at", start.toISOString()).order("created_at").limit(1000).abortSignal(AbortSignal.timeout(10000)),
    ]).then(([total, history]) => {
      if (!alive) return;
      setSpkError(Boolean(total.error || history.error));
      setSpkCount(total.error ? null : total.count ?? 0);
      setSpkRows(history.data ?? []);
      setSpkLoading(false);
    }).catch(() => { if (alive) { setSpkError(true); setSpkLoading(false); } });
    return () => { alive = false; };
  }, [user?.id, vehicle?.id, attempt]);
  const chartData = homeSpkHistory(spkRows);
  const tier = loyalty?.tier;
  const barPercent = loyalty?.pointsBarPercent ?? null;
  const openLoyalty = (path: string) => user ? navigate(path) : openLoginDialog(path);
  const poinLabel = user ? loyalty?.balance.toLocaleString("id-ID") ?? "–" : "0";
  const voucherLabel = user ? vouchers ?? "–" : "0";
  const poinAktif = (loyalty?.balance ?? 0) > 0;
  const voucherAktif = (vouchers ?? 0) > 0;

  return (
    <section className="relative" aria-label="Informasi akun">
      <div className="px-4 pt-[calc(0.5rem+8px)] relative z-30">
        <div className="home-account-card relative overflow-hidden rounded-[20px] border border-border/60 bg-card/60 p-md backdrop-blur-2xl shadow-[0_20px_50px_-20px_hsl(var(--foreground)/0.18),inset_0_1px_2px_hsl(var(--background)/0.6)]">
          <div className="grid grid-cols-2 gap-0">
            {/* Kolom kiri: akun, tier, tombol poin & voucher */}
            <div className="flex min-w-0 flex-col justify-between gap-2 pr-md">
              <div className="relative min-w-0 translate-y-[4px]">
              <p className="translate-y-1 pr-9 text-caption leading-snug text-muted-foreground">Selamat datang</p>
              {user ? (
                <p className="mt-1.5 flex translate-y-1 items-center pr-9 text-body-lg font-semibold leading-snug text-foreground">
                  <span className="min-w-0 truncate">{name}</span>
                </p>
              ) : (
                <Button variant="ghost" onClick={() => openLoginDialog()} className="h-auto min-h-[44px] px-0 text-body-lg text-primary">Masuk / Daftar <ChevronRight /></Button>
              )}
              {user && tier && (() => { const Icon = TIER_ICON[tier.tier]; return (
                <span aria-label={`Tier ${tier.tierName}`} className="absolute right-0 top-1 inline-flex h-7 w-7 items-center justify-center rounded-full bg-muted">
                  <Icon aria-hidden className={`h-5 w-5 ${TIER_ICON_COLOR[tier.tier]}`} />
                </span>
              ); })()}
              </div>
              {/* Info tier + bar menempel 8 px di atas tombol Poin & Voucher */}
              <div className="flex min-w-0 flex-col">
              {tier && (
                <div className="mb-px">
                  {tier.nextTierName && tier.pointsToNext != null ? (
                    <p className="text-caption leading-snug text-muted-foreground">{tier.pointsToNext.toLocaleString("id-ID")} Poin lagi menuju {tier.nextTierName}</p>
                  ) : (
                    <span className="flex w-fit max-w-full items-center gap-1 rounded-md bg-success/10 px-1.5 py-1 text-caption font-medium leading-snug text-success">
                      <span className="inline-flex h-3 w-3 shrink-0 items-center justify-center rounded-full bg-success text-success-foreground"><Check aria-hidden className="h-2 w-2" /></span>
                      <span className="min-w-0">Tier {tier.tierName} · Level Maks</span>
                    </span>
                  )}
                  {barPercent != null && <Progress value={barPercent} aria-label="Saldo poin terhadap target" aria-valuenow={barPercent} className="mt-2 h-[5px] border-0 bg-muted-foreground/20 dark:bg-muted-foreground/25" />}
                </div>
              )}
              {/* Poin & voucher: label dan angka di tengah masing-masing kolom */}
              <div className="relative grid grid-cols-2 gap-2 border-t border-transparent pt-1.5 home-loyalty-split">
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => openLoyalty("/loyalty")}
                  aria-label={`Poin saya: ${poinLabel}`}
                  className="home-account-action home-account-stat h-auto min-h-[44px] w-fit max-w-full min-w-0 justify-self-center flex-col items-center justify-center gap-0 rounded-full px-2 py-1.5 text-center active:opacity-70"
                >
                  <span className="flex items-center gap-1 text-caption leading-none text-muted-foreground"><Star aria-hidden className="h-[10px] w-[10px] fill-current text-warning" />Poin</span>
                  <span className={`mt-1 text-body font-semibold leading-none tabular-nums ${poinAktif ? "text-foreground" : "text-muted-foreground"}`}>{poinLabel}</span>
                </Button>
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => openLoyalty("/loyalty?tab=vouchers")}
                  aria-label={`Voucher saya: ${voucherLabel}`}
                  className="home-account-action home-account-stat h-auto min-h-[44px] w-fit max-w-full min-w-0 justify-self-center flex-col items-center justify-center gap-0 rounded-full px-2 py-1.5 text-center active:opacity-70"
                >
                  <span className="flex items-center gap-1 text-caption leading-none text-muted-foreground"><Ticket aria-hidden className="h-[10px] w-[10px] text-primary" />Voucher</span>
                  <span className={`mt-1 text-body font-semibold leading-none tabular-nums ${voucherAktif ? "text-foreground" : "text-muted-foreground"}`}>{voucherLabel}</span>
                </Button>
              </div>
              </div>
            </div>

            {/* Kolom kanan: kendaraan terpilih & riwayat SPK */}
            <div className="flex min-w-0 flex-col justify-between gap-2 border-l border-transparent pl-md">
              {/* Baris kanan mengikuti baris kiri: nama mobil = "Selamat datang", pelat + Ganti = baris nama akun */}
              <div className="flex min-w-0 flex-col text-small leading-snug">
                {vehicle ? (
                  <>
                    <p className="flex min-w-0 translate-y-[calc(0.25rem+4px)] items-center gap-1 font-medium text-foreground">
                      <Car aria-hidden className="h-[14px] w-[14px] shrink-0 text-muted-foreground" />
                      <span className="min-w-0 truncate">{vehicle.brand} {vehicle.model} {vehicle.year}</span>
                    </p>
                    <div className="mb-[3px] mt-1.5 flex h-[calc(15px*1.375)] min-w-0 translate-y-[calc(0.25rem+4px)] items-center justify-between gap-1.5">
                      <span className="min-w-0 truncate text-muted-foreground">{vehicle.license_plate}</span>
                      <Button
                        variant="outline"
                        size="sm"
                        aria-label="Ganti kendaraan"
                        disabled={vehicleLoading}
                        onClick={() => setSheet(true)}
                        className="home-account-action home-account-stat h-[24px] min-h-0 w-fit shrink-0 gap-0.5 rounded-full px-2 py-0 text-[11px] font-normal text-primary"
                      >
                        <Pencil className="!h-[9px] !w-[9px]" />Ganti
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-muted-foreground">{vehicleLoading ? "Memuat…" : loadError ? "Gagal dimuat" : "Belum ada kendaraan"}</p>
                    <Button variant="ghost" onClick={() => user ? navigate("/my-vehicles") : openLoginDialog("/my-vehicles")} className="mt-0.5 h-[22px] min-h-0 px-2 text-small">Tambah</Button>
                  </>
                )}
              </div>

              <div className="flex min-w-0 flex-col border-t border-transparent pt-1" aria-label="Riwayat servis SPK">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-small font-medium leading-snug">Riwayat servis SPK</span>
                  <span className="shrink-0 text-caption font-medium tabular-nums text-primary">{spkCount ?? "–"} SPK</span>
                </div>
                <div className="mt-1.5 h-[48px] w-full min-w-0 translate-y-0.5 shrink-0">
                  {spkLoading ? <p role="status" className="text-caption text-muted-foreground">Memuat…</p> : spkError ? <Button variant="ghost" onClick={() => setAttempt((a) => a + 1)} className="h-[40px] min-h-0 px-0 text-caption text-primary">Coba lagi</Button> : !spkRows.length ? <p className="pt-2 text-caption text-muted-foreground">Belum ada SPK dalam 6 bulan terakhir</p> : <div className="h-full" role="img" aria-label={chartData.map((m) => `${m.month}: ${m.count} SPK`).join(", ")}><ResponsiveContainer width="100%" height="100%"><ComposedChart data={chartData} margin={{ top: 2, right: 5, bottom: 2, left: 5 }}><XAxis dataKey="month" axisLine={false} tickLine={false} interval={0} tickMargin={2} tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} height={22} /><Tooltip formatter={(value) => [value, "SPK"]} /><Bar dataKey="count" fill="hsl(var(--primary))" fillOpacity={0.16} barSize={10} isAnimationActive={false} /><Line type="linear" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={1.5} dot={{ r: 2 }} isAnimationActive={false} /></ComposedChart></ResponsiveContainer></div>}
                </div>
                <Button variant="outline" size="sm" onClick={() => openLoyalty("/pesanan?tab=riwayat")} className="home-account-action home-account-stat mt-auto h-[24px] min-h-0 w-fit max-w-full shrink-0 self-end gap-1 rounded-full px-2 py-0 text-[11px] font-normal text-primary">Lihat riwayat <ChevronRight className="!h-[10px] !w-[10px]" /></Button>
              </div>
            </div>
          </div>
          {(loyaltyError || loadError) && <Button variant="ghost" onClick={() => { retry(); setAttempt((a) => a + 1); }} className="mt-1 h-auto min-h-[44px] px-0 text-small text-primary">Coba lagi</Button>}
        </div>
      </div>
      <Sheet open={sheet} onOpenChange={setSheet}>
        <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto pb-[max(24px,env(safe-area-inset-bottom))]">
          <SheetHeader><SheetTitle>Pilih kendaraan</SheetTitle></SheetHeader>
          <div className="mt-4 space-y-2">
            {vehicles.map((v) => <Button key={v.id} variant="ghost" aria-pressed={vehicle?.id === v.id} onClick={() => { setVehicleId(v.id); localStorage.setItem(VEHICLE_KEY, v.id); setSheet(false); }} className="h-auto w-full justify-start whitespace-normal py-3 text-left"><Car /><span className="min-w-0 flex-1 break-words">{v.brand} {v.model} {v.year}<span className="block text-sm font-normal text-muted-foreground">{v.license_plate}</span></span>{vehicle?.id === v.id && <Check className="text-primary" />}</Button>)}
            <Button variant="ghost" onClick={() => { setSheet(false); navigate("/my-vehicles"); }} className="w-full text-primary">Tambah kendaraan</Button>
          </div>
        </SheetContent>
      </Sheet>
    </section>
  );
};

export default MobileHomeHeader;
