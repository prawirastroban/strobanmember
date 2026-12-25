import { useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";

/** Lama animasi buka (il-open di index.html). Layar tidak menutup sebelum animasi buka selesai. */
const OPEN_MS = 650;
/** Lama animasi tutup (il-close di index.html). */
const CLOSE_MS = 450;

export function hideSplash() {
  const loader = document.getElementById("il");
  if (!loader) return;
  if (loader.dataset.hiding === "1") return;
  loader.dataset.hiding = "1";

  const start = (window as Window & { __ilStart?: number }).__ilStart ?? 0;
  const wait = Math.max(0, OPEN_MS - (performance.now() - start));
  window.setTimeout(() => {
    loader.classList.add("il-close");
    window.setTimeout(() => {
      try {
        loader.remove();
      } catch (e) {}
    }, CLOSE_MS + 30);
  }, wait);
}

let safetyTimer: any = null;

export function SplashController() {
  const { loading } = useAuth();

  useEffect(() => {
    // Safety timer: paksa hilang setelah 6 detik supaya tidak pernah macet
    if (!safetyTimer) {
      safetyTimer = window.setTimeout(() => {
        hideSplash();
      }, 6000);
    }

    if (!loading) {
      // Auth sudah selesai dicek (AuthContext tidak loading).
      // Tunggu render halaman pertama selesai (next microtask / rAF)
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          hideSplash();
        });
      });
    }
  }, [loading]);

  return null;
}
