import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { isAndroid, isNative } from "@/lib/platform";
import { PLAY_STORE_URL, shouldSendToPlayStore } from "@/lib/playStore";

type Mode = "none" | "download" | "update";

/**
 * Android saja:
 * - Browser (web/PWA) → layar "unduh di Play Store" + dialihkan otomatis sekali per sesi.
 * - App versi lama → cek Play Store (In-App Updates), wajib update kalau ada versi baru.
 */
export default function PlayStoreGate() {
  const { pathname } = useLocation();
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const native = isNative();
  const sendToStore = shouldSendToPlayStore(pathname, navigator.userAgent, native);

  useEffect(() => {
    if (!sendToStore) return;
    try {
      if (sessionStorage.getItem("playstore-redirected")) return;
      sessionStorage.setItem("playstore-redirected", "1");
    } catch { /* storage diblok: tetap alihkan */ }
    window.location.href = PLAY_STORE_URL;
  }, [sendToStore]);

  useEffect(() => {
    if (!native || !isAndroid()) return;
    let cancelled = false;
    (async () => {
      try {
        const { AppUpdate, AppUpdateAvailability } = await import("@capawesome/capacitor-app-update");
        const info = await AppUpdate.getAppUpdateInfo();
        if (!cancelled && info.updateAvailability === AppUpdateAvailability.UPDATE_AVAILABLE) setUpdateAvailable(true);
      } catch {
        // Build debug / bukan dari Play Store: info update tidak tersedia, jangan blokir.
      }
    })();
    return () => { cancelled = true; };
  }, [native]);

  const mode: Mode = sendToStore ? "download" : updateAvailable ? "update" : "none";
  if (mode === "none") return null;

  const openStore = async () => {
    if (mode === "update") {
      try {
        const { AppUpdate } = await import("@capawesome/capacitor-app-update");
        const info = await AppUpdate.getAppUpdateInfo();
        if (info.immediateUpdateAllowed) {
          await AppUpdate.performImmediateUpdate();
          return;
        }
        await AppUpdate.openAppStore();
        return;
      } catch { /* jatuh ke link biasa */ }
    }
    window.location.href = PLAY_STORE_URL;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="playstore-title"
      className="fixed inset-0 z-[9000] flex items-center justify-center bg-background px-6 text-center"
    >
      <div className="max-w-sm">
        <img src="/stroban-logo.png" alt="" className="mx-auto mb-6 h-14 w-auto" />
        <h1 id="playstore-title" className="mb-2 text-xl font-bold">
          {mode === "update" ? "Update aplikasi Stroban" : "Pakai aplikasi Stroban"}
        </h1>
        <p className="mb-6 text-sm text-muted-foreground">
          {mode === "update"
            ? "Versi baru sudah tersedia di Play Store. Update dulu untuk melanjutkan."
            : "Booking servis, cek status, dan poin loyalty lebih cepat lewat aplikasi Stroban di Play Store."}
        </p>
        <button
          type="button"
          onClick={openStore}
          className="h-12 w-full rounded-full bg-primary px-6 font-semibold text-primary-foreground active:scale-[0.98]"
        >
          {mode === "update" ? "Update di Play Store" : "Download di Play Store"}
        </button>
      </div>
    </div>
  );
}
