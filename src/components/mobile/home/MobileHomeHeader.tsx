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
const tierLabel = (name: string) => name.toLowerCase() === "diamond" ? "Black Diamond" : name;

/** Kartu akun, loyalti dan kendaraan di Beranda HP. */
const MobileHomeHeader = () => {
  const { user } = useAuth();
  const { openLoginDialog } = useLoginDialog();
  const navigate = useNavigate();
  const { data: loyalty, loading: loyaltyLoading, error: loyaltyError, retry } = useLoyaltyTier();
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
        <div className="home-solid relative overflow-hidden rounded-2xl border border-border/60 bg-card px-4 py-4 shadow-sm">
          <p className="text-[14px] text-muted-foreground leading-snug">Selamat datang</p>
          {user ? (
            <p className="text-[18px] font-semibold text-foreground truncate leading-snug">{name}</p>
          ) : (
            <Button variant="ghost" onClick={() => openLoginDialog()} className="px-0 text-primary">
              Masuk / Daftar <ChevronRight />
            </Button>
          )}
          <div className="mt-5 grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-3">
            <div className="min-w-0">
              <div className="grid grid-cols-2 gap-2">
                <Button variant="ghost" onClick={() => openLoyalty("/loyalty")} aria-label="Poin saya" className="h-auto min-h-[52px] flex-col items-start gap-1 rounded-none px-0 py-0 font-normal">
                  <span className="text-[14px] text-muted-foreground">Poin</span>
                  <span className="flex items-center gap-1 text-[16px] font-semibold tabular-nums"><Star className="text-warning fill-current" />{user ? loyalty?.balance.toLocaleString("id-ID") ?? "–" : 0}</span>
                </Button>
                <Button variant="ghost" onClick={() => openLoyalty("/loyalty?tab=vouchers")} aria-label="Voucher saya" className="h-auto min-h-[52px] flex-col items-start gap-1 rounded-none border-l border-border pl-2 pr-0 py-0 font-normal">
                  <span className="text-[14px] text-muted-foreground">Voucher</span>
                  <span className="flex items-center gap-1 text-[16px] font-semibold tabular-nums"><Ticket className="text-primary" />{user ? vouchers ?? "–" : 0}</span>
                </Button>
              </div>
              <div className="mt-3 min-h-[48px]" aria-busy={loyaltyLoading}>
                {tier ? <>
                  <Progress value={tier.progressPercent} aria-label={tier.nextTierName ? `Progres menuju ${tierLabel(tier.nextTierName)}` : "Tier tertinggi"} className="h-[6px] border-0" />
                  <p className="mt-2 text-[14px] leading-snug text-muted-foreground">{tier.nextTierName ? `${(tier.pointsToNext ?? 0).toLocaleString("id-ID")} Poin lagi menuju ${tierLabel(tier.nextTierName)}` : "Tier tertinggi tercapai"}</p>
                </> : <p className="text-[14px] text-muted-foreground">{loyaltyLoading ? "Memuat poin…" : loyaltyError ? "Poin gagal dimuat" : "Masuk untuk melihat tier"}</p>}
              </div>
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-2 text-[14px] leading-snug">
                {([ ["silver", "Silver", Medal, "text-muted-foreground"], ["gold", "Gold", Medal, "text-warning"], ["diamond", "Black Diamond", Gem, "text-foreground"] ] as const).map(([code, label, Icon, color]) => (
                  <span key={code} aria-label={`${label}${tier?.tier === code ? ", tier aktif" : ""}`} className={`inline-flex items-center gap-1 ${tier?.tier === code ? "font-semibold text-foreground" : "text-muted-foreground"}`}><Icon aria-hidden className={`h-[18px] w-[18px] shrink-0 ${color}`} />{label}{tier?.tier === code && <Check aria-hidden className="h-3 w-3 text-primary" />}</span>
                ))}
              </div>
            </div>
            <div className="min-w-0 border-l border-border pl-3">
              <p className="text-[14px] leading-snug text-muted-foreground">Informasi Kendaraan</p>
              <div className="mt-3 flex items-start gap-2">
                <Car aria-hidden className="mt-0.5 h-[18px] w-[18px] shrink-0 text-muted-foreground" />
                <div className="min-w-0 text-[14px] leading-snug">
                  <p className="text-muted-foreground">Kendaraan Aktif</p>
                  {vehicle ? <><p className="mt-1 break-words font-medium text-foreground">{vehicle.brand} {vehicle.model} {vehicle.year}</p><p className="mt-1 break-words text-foreground">{vehicle.license_plate}</p></> : <p className="mt-1 text-muted-foreground">{vehicleLoading ? "Memuat…" : loadError ? "Gagal dimuat" : "Belum ada kendaraan"}</p>}
                </div>
              </div>
              <Button variant="ghost" disabled={vehicleLoading} onClick={() => user ? vehicles.length ? setSheet(true) : navigate("/my-vehicles") : openLoginDialog("/my-vehicles")} className="mt-1 min-h-[44px] gap-2 px-0 text-[14px] font-normal"><Pencil />{vehicle ? "Ganti" : "Tambah"}</Button>
            </div>
          </div>
          {(loyaltyError || loadError) && <Button variant="ghost" onClick={() => { retry(); setAttempt((a) => a + 1); }} className="mt-2 px-0 text-primary">Coba lagi</Button>}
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
