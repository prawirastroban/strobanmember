import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { isContentLoading, waitForContent } from "@/lib/contentReady";

/** Lama animasi buka (il-open di index.html). Layar tidak menutup sebelum animasi buka selesai. */
const OPEN_MS = 650;
/** Lama animasi tutup (il-close di index.html). */
const CLOSE_MS = 450;
/** Batas aman: layar loading pasti menutup setelah ini. */
const APP_CAP_MS = 8000;
const ROUTE_CAP_MS = 6000;
/**
 * Pindah halaman: layar Stroban baru muncul kalau halaman masih memuat lebih lama dari ini.
 * Halaman yang cepat tidak ditutupi, jadi animasi masuk halamannya kelihatan.
 */
const ROUTE_SPLASH_DELAY_MS = 600;
/**
 * Setelah pindah halaman, berapa lama dicek apakah halaman baru menampilkan loading.
 * Cukup panjang karena halaman lazy baru tampil setelah file-nya selesai diunduh (startTransition).
 */
const ROUTE_WATCH_MS = 2500;

type SplashWindow = Window & { __ilStart?: number };

/** Tampilkan lagi layar loading Stroban (buka dari tengah). */
export function showSplash() {
  if (document.getElementById("il")) return;
  const loader = document.createElement("div");
  loader.id = "il";
  loader.setAttribute("role", "status");
  loader.setAttribute("aria-label", "Memuat Stroban");
  const art = document.createElement("div");
  art.className = "il-art";
  loader.appendChild(art);
  (window as SplashWindow).__ilStart = performance.now();
  document.documentElement.classList.add("splash-active");
  document.body.appendChild(loader);
}

/** true selama layar loading Stroban masih menutupi. */
function splashActive() {
  return document.documentElement.classList.contains("splash-active");
}

/** true selama layar loading menutupi ATAU halaman masih disembunyikan PageTransition (konten belum lengkap). */
function pageNotShown() {
  return splashActive() || document.querySelector("[data-page-hidden]") !== null;
}

function useBecomesFalse(check: () => boolean): boolean {
  const [done, setDone] = useState(() => typeof document === "undefined" || !check());
  useEffect(() => {
    if (done) return;
    if (!check()) {
      setDone(true);
      return;
    }
    const obs = new MutationObserver(() => {
      if (!check()) setDone(true);
    });
    obs.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ["class", "data-page-hidden"] });
    return () => obs.disconnect();
  }, [done, check]);
  return done;
}

/** Layar loading menutupi penuh (belum mulai menutup ke tengah). */
function splashCovering() {
  return splashActive() && document.querySelector("#il.il-close") === null;
}

/** Jadi true saat layar loading mulai menutup / sudah hilang (dipakai PageTransition: halaman terlihat di balik lingkaran yang mengecil). */
export function useSplashGone(): boolean {
  return useBecomesFalse(splashCovering);
}

/** Jadi true setelah halaman benar-benar terlihat: layar loading hilang dan konten halaman sudah lengkap. */
export function useSplashDone(): boolean {
  return useBecomesFalse(pageNotShown);
}

/** Tutup layar loading Stroban (kembali ke tengah), setelah animasi buka selesai. */
export function hideSplash() {
  const loader = document.getElementById("il");
  if (!loader) return;
  if (loader.dataset.hiding === "1") return;
  loader.dataset.hiding = "1";

  const start = (window as SplashWindow).__ilStart ?? 0;
  const wait = Math.max(0, OPEN_MS - (performance.now() - start));
  window.setTimeout(() => {
    loader.classList.add("il-close");
    window.setTimeout(() => {
      try {
        loader.remove();
      } catch (e) {}
      // Animasi masuk halaman (yang ditahan) baru jalan setelah layar benar-benar hilang, supaya kelihatan utuh.
      document.documentElement.classList.remove("splash-active");
    }, CLOSE_MS + 30);
  }, wait);
}

export function SplashController() {
  const { loading } = useAuth();
  const { pathname } = useLocation();
  const firstPath = useRef(pathname);
  const appReady = useRef(false);

  // Buka app: tutup setelah auth selesai DAN konten di layar tidak memuat lagi.
  useEffect(() => {
    if (loading) return;
    return waitForContent(() => {
      appReady.current = true;
      hideSplash();
    }, Math.max(0, APP_CAP_MS - performance.now()));
  }, [loading]);

  // Pindah halaman: kalau halaman baru menampilkan loading, tutupi dengan layar Stroban sampai lengkap.
  useEffect(() => {
    if (pathname === firstPath.current && !appReady.current) return;
    firstPath.current = "";
    let stopWait: (() => void) | null = null;
    const started = Date.now();
    let loadingSince = 0;
    let timer = 0;
    const watch = () => {
      const open = document.getElementById("il");
      if (open && open.dataset.hiding !== "1") {
        // Layar masih terbuka (mis. pindah halaman lagi saat loading): tutup setelah halaman ini lengkap.
        stopWait = waitForContent(hideSplash, ROUTE_CAP_MS);
        return;
      }
      if (!open && isContentLoading()) {
        if (loadingSince === 0) loadingSince = Date.now();
        if (Date.now() - loadingSince >= ROUTE_SPLASH_DELAY_MS) {
          showSplash();
          stopWait = waitForContent(hideSplash, ROUTE_CAP_MS);
          return;
        }
      } else {
        loadingSince = 0;
      }
      if (Date.now() - started < ROUTE_WATCH_MS || loadingSince !== 0) timer = window.setTimeout(watch, 40);
    };
    timer = window.setTimeout(watch, 0);
    return () => {
      window.clearTimeout(timer);
      stopWait?.();
    };
  }, [pathname]);

  return null;
}
