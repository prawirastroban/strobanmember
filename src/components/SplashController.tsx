import { useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";

export function hideSplash() {
  const loader = document.getElementById("il");
  if (!loader) return;
  if (loader.dataset.hiding === "1") return;
  loader.dataset.hiding = "1";

  requestAnimationFrame(() => {
    loader.style.transition = "opacity 200ms ease-out";
    loader.style.opacity = "0";
    window.setTimeout(() => {
      try {
        loader.remove();
      } catch (e) {}
    }, 200);
  });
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
