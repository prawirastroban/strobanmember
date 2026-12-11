import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useHomeBanners } from "@/hooks/useHomeBanners";

type Slide = {
  image: string;
  alt: string;
  to: string;
};

const PromoCarousel = () => {
  const navigate = useNavigate();
  const { banners, settings, loading } = useHomeBanners();
  const SLIDES: Slide[] = banners.map((b) => ({
    image: b.image_url,
    alt: b.title ?? "Promo Stroban",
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
            <img src={s.image} alt="" loading={i === 0 ? "eager" : "lazy"} className="absolute inset-0 h-full w-full object-cover" />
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
