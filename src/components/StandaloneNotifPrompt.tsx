import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { useAuth } from "@/contexts/AuthContext";
import { registerWebPushNow } from "@/hooks/useWebPush";
import { getBrowserLocation } from "@/lib/geoUtils";

const REGISTERED_KEY = "pwa_notif_registered_v1";
const ASKED_KEY = "device_perm_asked_v1";

/**
 * After sign-in, ask the device's own permission prompts (notification and
 * location) directly — no custom in-app dialog. Runs once per device/user.
 */
export default function StandaloneNotifPrompt() {
  const { user } = useAuth();

  useEffect(() => {
    if (Capacitor.isNativePlatform() || !user) return;
    const t = setTimeout(async () => {
      try {
        if (typeof Notification !== "undefined" && Notification.permission !== "denied") {
          if (Notification.permission === "granted" && localStorage.getItem(REGISTERED_KEY) === "1") {
            // already registered
          } else {
            const r = await registerWebPushNow();
            if (r.ok) localStorage.setItem(REGISTERED_KEY, "1");
          }
        }
      } catch {}
      try {
        if (localStorage.getItem(ASKED_KEY) !== user.id) {
          localStorage.setItem(ASKED_KEY, user.id);
          await getBrowserLocation().catch(() => {});
        }
      } catch {}
    }, 1500);
    return () => clearTimeout(t);
  }, [user]);

  return null;
}
