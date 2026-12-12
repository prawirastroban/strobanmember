import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Car, Check, Plus, Wrench } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { catalogProductPath } from "@/lib/catalogProductUrl";

type SortMode = "recommended" | "price-low" | "price-high";
type Vehicle = {
  id: string;
  brand: string;
  model: string;
  year: number | null;
  license_plate: string;
  is_default: boolean;
  tire_size: string | null;
};
type Recommendation = {
  id: string;
  name: string;
  category: string;
  price: number;
  duration: number;
  image_url: string | null;
  badge: string | null;
  sort_order: number;
};

const VEHICLE_KEY = "stroban_reco_vehicle";
const SORT_OPTIONS: { key: SortMode; label: string }[] = [
  { key: "recommended", label: "Pilihan" },
  { key: "price-low", label: "Harga rendah" },
  { key: "price-high", label: "Harga tinggi" },
];

const formatIDR = (price: number) =>
  price <= 0 ? "Gratis" : `Rp ${Math.round(price).toLocaleString("id-ID")}`;

const formatCategory = (category: string) =>
  category.replace(/[-_]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

const HomeRecommendations = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [sortMode, setSortMode] = useState<SortMode>("recommended");
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehicleId, setVehicleId] = useState<string | null>(null);
  const [vehicleSheetOpen, setVehicleSheetOpen] = useState(false);
  const [services, setServices] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError(false);
    const { data, error: serviceError } = await supabase
      .from("services")
      .select("id,name,category,price,duration,image_url,badge,sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .limit(40);

    if (serviceError) {
      setError(true);
      setServices([]);
    } else {
      setServices((data ?? []) as Recommendation[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadServices();
  }, [loadServices]);

  useEffect(() => {
    if (!user) {
      setVehicles([]);
      setVehicleId(null);
      return;
    }

    let active = true;
    void supabase
      .from("vehicles")
      .select("id,brand,model,year,license_plate,is_default,tire_size,created_at")
      .eq("user_id", user.id)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (!active) return;
        const nextVehicles = (data ?? []) as Vehicle[];
        setVehicles(nextVehicles);
        const savedId = localStorage.getItem(`${VEHICLE_KEY}:${user.id}`);
        setVehicleId(nextVehicles.some((vehicle) => vehicle.id === savedId) ? savedId : nextVehicles[0]?.id ?? null);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const vehicle = vehicles.find((item) => item.id === vehicleId) ?? vehicles[0] ?? null;
  const sortedServices = useMemo(() => {
    const sorted = [...services];
    if (sortMode === "price-low") sorted.sort((a, b) => a.price - b.price);
    if (sortMode === "price-high") sorted.sort((a, b) => b.price - a.price);
    return sorted.slice(0, 10);
  }, [services, sortMode]);

  if (!loading && !error && services.length === 0) return null;

  const title = vehicle?.model ? `Pilihan untuk ${vehicle.model}` : "Pilihan servis";

  return (
    <section className="mb-5 mt-5 px-5 lg:hidden" aria-labelledby="home-recommendations-title">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Rekomendasi</span>
          <h2 id="home-recommendations-title" className="mt-0.5 block min-w-0 text-[1.15rem] font-bold tracking-[-0.03em] text-foreground">
            {title}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => navigate("/katalog")}
          className="min-h-11 shrink-0 px-1 text-[0.875rem] font-semibold text-[#4B515C]"
        >
          Lihat semua
        </button>
      </div>

      <div className="mt-3 flex gap-2 overflow-x-auto pb-1 scrollbar-hide" aria-label="Urutkan rekomendasi">
        {SORT_OPTIONS.map((option) => (
          <button
            type="button"
            key={option.key}
            aria-pressed={sortMode === option.key}
            onClick={() => setSortMode(option.key)}
            className={`min-h-10 shrink-0 rounded-full px-4 text-[0.875rem] font-semibold ${
              sortMode === option.key
                ? "bg-[#1A1D23] text-white"
                : "bg-[#F1F2F4] text-[#5C6370]"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {user && (
        <div className="mt-3 flex min-h-11 items-center gap-2">
          <Car className="h-5 w-5 shrink-0 text-[#5C6370]" aria-hidden />
          <p className="min-w-0 flex-1 truncate text-[0.875rem] font-medium text-[#5C6370]">
            {vehicle ? `${vehicle.brand} ${vehicle.model}${vehicle.year ? ` ${vehicle.year}` : ""}` : "Kendaraan belum dipilih"}
          </p>
          <button
            type="button"
            onClick={() => vehicle ? setVehicleSheetOpen(true) : navigate("/my-vehicles")}
            className="min-h-11 shrink-0 px-2 text-[0.875rem] font-semibold text-[#1A1D23]"
          >
            {vehicle ? "Ganti" : "Tambah"}
          </button>
        </div>
      )}

      {loading ? (
        <div className="-mx-5 mt-3 flex gap-3 overflow-hidden px-5">
          {[0, 1].map((item) => (
            <div key={item} className="h-[260px] w-[240px] shrink-0 animate-pulse rounded-[24px] bg-[#F1F2F4]" />
          ))}
        </div>
      ) : error ? (
        <div className="mt-3 rounded-[18px] bg-white p-4 text-center shadow-[0_2px_8px_rgba(26,29,35,0.06)]">
          <p className="text-[0.875rem] text-[#4B515C]">Rekomendasi belum dapat dimuat.</p>
          <button type="button" onClick={() => void loadServices()} className="mt-2 min-h-11 px-4 text-[0.875rem] font-semibold text-[#1A1D23]">
            Coba lagi
          </button>
        </div>
      ) : (
        <div className="-mx-5 mt-3 flex gap-3 overflow-x-auto px-5 pb-2 scrollbar-hide">
          {sortedServices.map((service) => (
            <button
              type="button"
              key={service.id}
              onClick={() => navigate(catalogProductPath(service.id, service.name))}
              className="w-[240px] shrink-0 overflow-hidden rounded-[24px] bg-white text-left shadow-[0_2px_8px_rgba(26,29,35,0.06)]"
            >
              <span className="relative block h-[136px] overflow-hidden bg-[#F1F2F4]">
                {service.image_url ? (
                  <img src={service.image_url} alt="" loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center">
                    <Wrench className="h-8 w-8 text-[#8A9099]" aria-hidden />
                  </span>
                )}
                {service.badge && (
                  <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-[12px] font-semibold text-[#D60000]">
                    {service.badge}
                  </span>
                )}
              </span>
              <span className="flex min-h-[112px] items-center gap-3 p-4">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.9375rem] font-bold text-[#1A1D23]">{service.name}</span>
                  <span className="mt-1 block truncate text-[0.8125rem] text-[#4B515C]">
                    {formatCategory(service.category)}{service.duration > 0 ? ` · ${service.duration} menit` : ""}
                  </span>
                  <span className="mt-2 block text-[0.875rem] font-bold text-[#1A1D23]">{formatIDR(service.price)}</span>
                </span>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1A1D23] text-white" aria-hidden>
                  <ArrowRight className="h-4 w-4" />
                </span>
              </span>
            </button>
          ))}
        </div>
      )}

      <Sheet open={vehicleSheetOpen} onOpenChange={setVehicleSheetOpen}>
        <SheetContent side="bottom" className="max-h-[85dvh] rounded-t-[28px] pb-[calc(env(safe-area-inset-bottom)+16px)]">
          <SheetHeader><SheetTitle>Pilih kendaraan</SheetTitle></SheetHeader>
          <div className="mt-3 space-y-2 overflow-y-auto">
            {vehicles.map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => {
                  setVehicleId(item.id);
                  localStorage.setItem(`${VEHICLE_KEY}:${user?.id ?? "guest"}`, item.id);
                  setVehicleSheetOpen(false);
                }}
                className="flex min-h-[52px] w-full items-center gap-3 rounded-2xl bg-[#F1F2F4] p-3 text-left"
              >
                <Car className="h-5 w-5 text-[#4B515C]" />
                <span className="min-w-0 flex-1 truncate text-[0.875rem] font-semibold text-[#1A1D23]">
                  {item.brand} {item.model}{item.year ? ` ${item.year}` : ""} · {item.license_plate}
                </span>
                {vehicle?.id === item.id && <Check className="h-4 w-4 text-[#1A1D23]" />}
              </button>
            ))}
            <button
              type="button"
              onClick={() => { setVehicleSheetOpen(false); navigate("/my-vehicles"); }}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-dashed border-[#DADDE2] text-[0.875rem] font-semibold text-[#4B515C]"
            >
              <Plus className="h-4 w-4" /> Tambah kendaraan
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </section>
  );
};

export default HomeRecommendations;
