import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LayoutGrid } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useServiceCategories } from "@/hooks/useServiceCategories";

type ServiceRow = { category: string };

const ServiceCategoryGrid = () => {
  const navigate = useNavigate();
  const { categories } = useServiceCategories();
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError(false);
    const { data, error: serviceError } = await supabase
      .from("services")
      .select("category")
      .eq("is_active", true);
    if (serviceError) {
      setError(true);
    } else {
      setServices((data as ServiceRow[]) ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => { void loadServices(); }, [loadServices]);

  const tiles = useMemo(
    () => categories
      .map((category) => ({
        ...category,
        count: services.filter((service) => service.category === category.value).length,
      }))
      .filter((category) => loading || category.count > 0),
    [categories, loading, services],
  );

  if (!loading && !error && services.length === 0) return null;

  return (
    <section className="mt-7 lg:hidden" aria-label="Kategori layanan">
      <div className="mb-3 flex items-end justify-between px-5">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#85857F]">Jelajahi</span>
          <h2 className="mt-0.5 text-[1.15rem] font-bold tracking-[-0.03em] text-[#191A1D]">Layanan bengkel</h2>
        </div>
        <button type="button" onClick={() => navigate("/katalog")} className="min-h-10 text-[11px] font-bold text-[#C90000]">Lihat semua</button>
      </div>
      {error ? (
        <div className="mx-5 rounded-[18px] bg-white p-4 text-center">
          <p className="text-[0.875rem] text-[#4B515C]">Kategori belum dapat dimuat.</p>
          <button type="button" onClick={() => void loadServices()} className="mt-2 min-h-11 px-4 text-[0.875rem] font-semibold text-[#1A1D23]">
            Coba lagi
          </button>
        </div>
      ) : (
      <div className="flex gap-2.5 overflow-x-auto px-5 pb-2 scrollbar-hide">
        <button
          type="button"
          onClick={() => navigate("/katalog")}
          className="flex h-[76px] w-[156px] shrink-0 items-center gap-3 rounded-[20px] bg-[#191A1D] px-3.5 text-left text-white shadow-[0_8px_20px_rgba(20,20,20,0.12)]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/25">
            <LayoutGrid className="h-5 w-5" strokeWidth={2} />
          </span>
          <span className="min-w-0">
            <span className="block text-[0.875rem] font-bold">Semua</span>
            {loading ? (
              <span className="mt-1 block h-3 w-16 animate-pulse rounded bg-white/20" aria-label="Memuat jumlah layanan" />
            ) : (
              <span className="block whitespace-nowrap text-[12px] text-white/70">{services.length} layanan</span>
            )}
          </span>
        </button>

        {tiles.map((category) => (
          <button
            type="button"
            key={category.value}
            onClick={() => navigate(`/katalog?category=${encodeURIComponent(category.value)}`)}
            className="h-[76px] w-[142px] shrink-0 rounded-[20px] border border-black/[0.05] bg-white px-3.5 text-left shadow-[0_3px_12px_rgba(26,29,35,0.04)] transition-transform active:scale-[0.97]"
          >
            <span className="block whitespace-nowrap text-[0.875rem] font-bold text-[#1A1D23]">{category.label}</span>
            <span className="mt-1 block whitespace-nowrap text-[12px] text-[#5C6370]">{category.count} layanan</span>
          </button>
        ))}
      </div>
      )}
    </section>
  );
};

export default ServiceCategoryGrid;
