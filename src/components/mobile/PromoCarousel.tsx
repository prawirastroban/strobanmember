import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import promoStormber from "@/assets/promo-stormber.png";
import { useHomeBanners } from "@/hooks/useHomeBanners";

type Slide = { image?: string; alt: string; title?: string; subtitle?: string; badge?: string; to: string };

/** Arah klik banner: tautan kosong / halaman promo diarahkan ke tab Promo di katalog. */
export const promoSlideHref = (link: string | null | undefined): string => {
  const raw = (link ?? "").trim();
  if (!raw || raw === "/promo" || raw === "/promo/") return "/katalog?category=promo-spesial";
  return raw;
};

const FALLBACK: Slide[] = [
  { image: promoStormber, alt: "Promo Stormber: paket servis, cuci AC, tune up injector, promo ban", to: "/katalog?category=promo-spesial" },
  { alt: "Servis kurang dari 1 jam", badge: "HEMAT WAKTU", title: "Servis < 1 Jam", subtitle: "Tanpa antri, langsung jalan", to: "/booking" },
  { alt: "Diskon ganti ban", badge: "PROMO", title: "Diskon Ganti Ban", subtitle: "Hingga 20% untuk member", to: "/katalog?category=tires" },
];

const PromoCarousel = () => {
  const navigate = useNavigate();
  const { banners, settings, loading } = useHomeBanners();
  const SLIDES: Slide[] = banners.length
    ? banners.map((b) => ({ image: b.image_url, alt: b.title ?? "Promo Stroban", to: promoSlideHref(b.link_url) }))
    : loading ? [] : FALLBACK;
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

  return (
    <section id="promo" aria-label="Promo" className="lg:hidden relative mt-0 px-3 pt-4 pb-2">
      <div ref={ref} onScroll={onScroll} className="relative flex overflow-x-auto snap-x snap-mandatory scrollbar-none rounded-2xl promo-track">
        {SLIDES.map((s, i) => (
          <button
            key={i}
            type="button"
            onClick={() => { if (!s.to) return; if (/^https?:\/\//i.test(s.to)) window.open(s.to, "_blank", "noopener,noreferrer"); else navigate(s.to); }}
            aria-label={s.alt}
            className="relative shrink-0 w-full snap-center overflow-hidden text-left aspect-[288/157] active:scale-[0.99] transition-transform"
          >
            {s.image ? (
              <img src={s.image} alt="" loading="eager" className="block h-full w-full object-cover" />
            ) : (
              <div className="home-red-bg flex h-full w-full flex-col justify-center p-5 text-primary-foreground">
                <span className="self-start text-[10px] font-bold tracking-widest bg-primary-foreground/20 px-2 py-0.5 rounded mb-2">{s.badge}</span>
                <span className="text-[1.125rem] font-bold leading-tight">{s.title}</span>
                <span className="text-[12px] opacity-90 mt-1">{s.subtitle}</span>
              </div>
            )}
          </button>
        ))}
      </div>
      {loading && SLIDES.length === 0 && <div className="aspect-[288/157] w-full animate-pulse rounded-2xl bg-muted" />}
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
