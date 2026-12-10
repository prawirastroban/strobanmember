import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { useHomeBanners } from "@/hooks/useHomeBanners";

type Slide = {
  image: string;
  alt: string;
  title: string | null;
  subtitle: string | null;
  showText: boolean;
  to: string;
};

const PromoCarousel = () => {
  const navigate = useNavigate();
  const { banners, settings, loading } = useHomeBanners();
  const SLIDES: Slide[] = banners.map((b) => ({
    image: b.image_url,
    alt: b.title ?? "Promo Stroban",
    title: b.title,
    subtitle: b.subtitle,
    showText: b.show_text,
    to: b.link_url ?? "",
  }));
  const [idx, setIdx] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!settings.autoplay || SLIDES.length < 2) return;
    const t = setInterval(() => {
      const el = ref.current;
      if (!el) return;
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % SLIDES.length;
      el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
    }, settings.interval_ms);
    return () => clearInterval(t);
  }, [settings.autoplay, settings.interval_ms, SLIDES.length]);

  const onScroll = () => {
    const el = ref.current;
    if (el) setIdx(Math.round(el.scrollLeft / el.clientWidth));
  };

  if (loading) {
    return <div className="lg:hidden mx-5 mt-5 h-[196px] animate-pulse rounded-[24px] bg-[#F1F2F4]" />;
  }
  if (SLIDES.length === 0) return null;

  return (
    <section id="promo" aria-label="Promo" className="lg:hidden relative mt-5 px-5">
      <div className="relative mb-3 flex items-center justify-between">
        <h2 className="text-[1.25rem] font-extrabold text-[#1A1D23]">Promo spesial</h2>
        <button type="button" onClick={() => navigate("/promo")} className="min-h-11 px-1 text-[0.875rem] font-semibold text-[#4B515C]">Lihat semua</button>
      </div>
      <div ref={ref} onScroll={onScroll} className="relative flex overflow-x-auto snap-x snap-mandatory scrollbar-none rounded-[24px] promo-track">
        {SLIDES.map((s, i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              if (!s.to) { navigate("/promo"); return; }
              if (/^https?:\/\//i.test(s.to)) window.open(s.to, "_blank", "noopener,noreferrer");
              else navigate(s.to);
            }}
            aria-label={s.alt}
            className="relative h-[196px] w-full shrink-0 snap-center overflow-hidden rounded-[24px] bg-[#1F2328] text-left text-white active:scale-[0.99] transition-transform"
          >
            <img src={s.image} alt="" loading={i === 0 ? "eager" : "lazy"} className="absolute inset-y-0 right-0 h-full w-[58%] object-cover" />
            <span aria-hidden className="absolute inset-0 bg-gradient-to-r from-[#1F2328] via-[#1F2328]/95 to-transparent" />
            {s.showText && (
              <span className="absolute inset-y-0 left-0 flex w-[68%] flex-col items-start justify-center p-4 text-left">
                <span className="text-[10px] font-semibold tracking-[0.1em] text-white/75">PROMO SPESIAL</span>
                <span className="mt-2 line-clamp-2 text-[1.375rem] font-extrabold leading-tight">{s.title || "Promo Stroban"}</span>
                {s.subtitle && <span className="mt-1 line-clamp-2 text-[0.8125rem] text-white/75">{s.subtitle}</span>}
                <span className="mt-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#1A1D23]" aria-hidden>
                  <ChevronRight className="h-4 w-4" />
                </span>
              </span>
            )}
          </button>
        ))}
      </div>
      {SLIDES.length > 1 && <div className="relative flex justify-center" aria-label="Pilih slide promo">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Promo ${i + 1} dari ${SLIDES.length}`}
            aria-current={i === idx ? "true" : undefined}
            onClick={() => { const el = ref.current; if (el) el.scrollTo({ left: el.clientWidth * i, behavior: "smooth" }); }}
            className="h-8 min-w-8 px-1 flex items-center justify-center"
          >
            <span className={`h-1.5 rounded-full transition-all ${i === idx ? "w-5 bg-primary" : "w-1.5 bg-muted-foreground/30"}`} />
          </button>
        ))}
      </div>}
    </section>
  );
};

export default PromoCarousel;
