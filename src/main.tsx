import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import AppErrorBoundary from "@/components/AppErrorBoundary";
import "./index.css";
import "./pwa/registerSW";
import { installVersionHeaders } from "@/lib/httpVersionHeaders";
import { isAndroid, isNative } from "@/lib/platform";
// Phase 5.9 — AutomationEngine bootstrap (side-effect import wires runtime
// signal handlers before any SPK Canvas/WorkQueue mounts).
import "@/runtime/spk/AutomationBootstrap";

// Phase 6 — inject X-App-Version headers and catch HTTP 426 upgrade responses.
installVersionHeaders();

// App Android: mode ringan (tanpa blur kaca) + latar di belakang tombol sistem; lihat html.native-android di index.css.
if (isNative() && isAndroid()) document.documentElement.classList.add("native-android");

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
}
