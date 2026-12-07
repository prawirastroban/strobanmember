import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { isNative } from "@/lib/platform";

// Halaman yang tetap bisa dibuka tanpa login di app Android
// (link dari WhatsApp: lacak SPK, ulasan, klaim akun, dokumen legal).
const PUBLIC_PREFIXES = [
  "/auth",
  "/~oauth",
  "/reset-password",
  "/legal",
  "/review/",
  "/t/",
  "/claim/",
];
const PUBLIC_PATTERNS = [/^\/spk\/[^/]+\/track\/?$/];

/**
 * App Android wajib masuk dulu (keputusan Pram, 6 Des 2026).
 * Web tidak terpengaruh: komponen ini tidak melakukan apa-apa di browser.
 */
export default function NativeLoginGate() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isNative() || loading || user) return;
    const path = location.pathname;
    if (PUBLIC_PREFIXES.some((p) => path.startsWith(p))) return;
    if (PUBLIC_PATTERNS.some((r) => r.test(path))) return;
    const target = path + location.search;
    navigate(target === "/" ? "/auth" : `/auth?redirect=${encodeURIComponent(target)}`, { replace: true });
  }, [user, loading, location.pathname, location.search, navigate]);

  return null;
}
