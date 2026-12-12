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
  const tier = loyalty?.tier;
  const openLoyalty = (path: string) => user ? navigate(path) : openLoginDialog(path);

  return (
    <section className="relative" aria-label="Informasi akun">
      <div className="home-red-bg relative z-10 -mt-px rounded-b-[32px] px-4 pt-1 pb-12" aria-hidden />
      <div className="px-4 -mt-9 relative z-30">
        <div className="home-solid relative overflow-hidden rounded-2xl border border-border/60 bg-card px-3 py-3 shadow-sm">
          <p className="text-[12px] leading-none text-muted-foreground">Selamat datang</p>
          <div className="mt-1.5 grid grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] gap-3">
            <div className="min-w-0">
              {user ? (
                <p className="flex items-center gap-1.5 text-[15px] font-semibold leading-snug text-foreground">
                  <span className="min-w-0 truncate">{name}</span>
                  {tier && (() => { const Icon = TIER_ICON[tier.tier]; return (
                    <span aria-label={`Tier ${tier.tierName}`} className="inline-flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-full bg-muted">
                      <Icon aria-hidden className={`h-[12px] w-[12px] ${TIER_ICON_COLOR[tier.tier]}`} />
                    </span>
                  ); })()}
                </p>
              ) : (
                <Button variant="ghost" onClick={() => openLoginDialog()} className="h-auto min-h-[44px] px-0 text-[14px] text-primary">
                  Masuk / Daftar <ChevronRight />
                </Button>
              )}
              {tier && (
                <div className="mt-2">
                  <Progress value={tier.progressPercent} aria-label="Progres tier loyalti" aria-valuenow={tier.progressPercent} className="h-[5px] border-0 bg-muted" />
                  <p className="mt-1 text-[11px] leading-none text-muted-foreground">
                    {tier.nextTierName && tier.pointsToNext != null
                      ? `${tier.pointsToNext.toLocaleString("id-ID")} Poin lagi menuju ${tier.nextTierName}`
                      : `Tier ${tier.tierName} tercapai`}
                  </p>
                </div>
              )}
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Button variant="ghost" onClick={() => openLoyalty("/loyalty")} aria-label="Poin saya" className="h-auto min-h-[44px] flex-col items-start gap-0.5 rounded-none px-0 py-0 font-normal">
                  <span className="text-[11px] text-muted-foreground">Poin</span>
                  <span className="flex items-center gap-1 text-[14px] font-semibold tabular-nums"><Star className="h-[13px] w-[13px] fill-current text-warning" />{user ? loyalty?.balance.toLocaleString("id-ID") ?? "–" : 0}</span>
                </Button>
                <Button variant="ghost" onClick={() => openLoyalty("/loyalty?tab=vouchers")} aria-label="Voucher saya" className="h-auto min-h-[44px] flex-col items-start gap-0.5 rounded-none border-l border-border pl-2 pr-0 py-0 font-normal">
                  <span className="text-[11px] text-muted-foreground">Voucher</span>
                  <span className="flex items-center gap-1 text-[14px] font-semibold tabular-nums"><Ticket className="h-[13px] w-[13px] text-primary" />{user ? vouchers ?? "–" : 0}</span>
                </Button>
              </div>
            </div>
            <div className="flex min-w-0 flex-col justify-between border-l border-border pl-3">
              <div className="flex items-start gap-1.5">
                <Car aria-hidden className="mt-0.5 h-[16px] w-[16px] shrink-0 text-muted-foreground" />
                <div className="min-w-0 text-[12px] leading-snug">
                  {vehicle ? <><p className="break-words font-medium text-foreground">{vehicle.brand} {vehicle.model} {vehicle.year}</p><p className="mt-0.5 break-words text-muted-foreground">{vehicle.license_plate}</p></> : <p className="text-muted-foreground">{vehicleLoading ? "Memuat…" : loadError ? "Gagal dimuat" : "Belum ada kendaraan"}</p>}
                </div>
              </div>
              <Button variant="ghost" disabled={vehicleLoading} onClick={() => user ? vehicles.length ? setSheet(true) : navigate("/my-vehicles") : openLoginDialog("/my-vehicles")} className="h-auto min-h-[44px] gap-1 self-start px-0 text-[12px] font-normal"><Pencil className="h-[12px] w-[12px]" />{vehicle ? "Ganti" : "Tambah"}</Button>
            </div>
          </div>
          {(loyaltyError || loadError) && <Button variant="ghost" onClick={() => { retry(); setAttempt((a) => a + 1); }} className="mt-1 h-auto min-h-[44px] px-0 text-[12px] text-primary">Coba lagi</Button>}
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
