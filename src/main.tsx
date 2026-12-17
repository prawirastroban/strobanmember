import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import AppErrorBoundary from "@/components/AppErrorBoundary";
import "./index.css";
import "./pwa/registerSW";
import { installVersionHeaders } from "@/lib/httpVersionHeaders";
import "@/runtime/spk/AutomationBootstrap";
import { supabase } from "@/integrations/supabase/client";

// Phase 5.9 — AutomationEngine bootstrap (side-effect import wires runtime
// signal handlers before any SPK Canvas/WorkQueue mounts).
import "@/runtime/spk/AutomationBootstrap";

// Phase 6 — inject X-App-Version headers and catch HTTP 426 upgrade responses.
installVersionHeaders();

// Native plugin init (StatusBar edge-to-edge) now runs after first paint from
// <NativeBootstrap /> in App.tsx so it never blocks rendering or touch input.

const rootEl = document.getElementById("root");
if (rootEl) {
  if (typeof window !== "undefined") {
    (window as Window & { __appMounted?: boolean }).__appMounted = true;
  }

  createRoot(rootEl).render(
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  );

  let hideCalled = false;

  // Fade-out 200ms lalu hapus elemen loader #il. Dipanggil paling banyak sekali.
  const hideSplash = () => {
    if (hideCalled) return;
    hideCalled = true;
    const loader = document.getElementById("il");
    if (loader) {
      requestAnimationFrame(() => {
        loader.style.transition = "opacity .2s";
        loader.style.opacity = "0";
        window.setTimeout(() => loader.remove(), 200);
      });
    }
  };

  // Ekspos untuk App/SplashGate: dipanggil saat auth selesai dicek DAN
  // halaman pertama sudah render data utamanya.
  (window as Window & { __hideSplash?: () => void }).__hideSplash = hideSplash;

  // Batas aman: paksa hilang setelah 6 detik sehingga layar tidak pernah macet,
  // misalnya saat offline dan auth tidak pernah selesai dicek.
  setTimeout(() => hideSplash(), 6000);
}
