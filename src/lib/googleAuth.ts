import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { Browser } from "@capacitor/browser";
import { isNative } from "@/lib/platform";
import { saveIntendedRoute } from "@/lib/lastRoute";

// Browsers cannot reliably redirect from Google/Supabase to a custom scheme,
// so the native flow returns to an HTTPS bridge page on the published origin.
// That page either auto-opens the app via verified App Links or falls back to
// an `intent://` redirect handled by NativeAuthBridge.
export const NATIVE_AUTH_CALLBACK_URL =
  "https://www.bengkelstroban.com/auth/native-callback";

/**
 * Sign in with Google.
 * - Android (Capacitor): Supabase OAuth with native deep link callback.
 * - Web/PWA/Desktop: Lovable Cloud Managed OAuth (popup or redirect).
 */
export async function signInWithGoogle(opts?: { redirectPath?: string | null }): Promise<{
  redirected: boolean;
  error?: Error;
}> {
  // Always remember where the user wanted to go so AuthContext can resume.
  saveIntendedRoute(opts?.redirectPath ?? null);

  if (isNative()) {
    // Buka Google di Custom Tab (lembar di atas app), bukan pindah ke Chrome; NativeAuthBridge menutupnya.
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: NATIVE_AUTH_CALLBACK_URL,
        queryParams: { native: "1" },
        skipBrowserRedirect: true,
      },
    });
    if (error || !data?.url) {
      return { redirected: false, error: (error ?? new Error("Gagal membuka login Google")) as Error };
    }
    await Browser.open({ url: data.url });
    return { redirected: true };
  }

  // Paksa pakai Supabase Auth langsung di semua environment pengembangan/lokal.
  // Jangan gunakan lovable.auth karena ia sering melempar ke domain public.
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/auth/callback` },
  });
  return error ? { redirected: false, error: error as Error } : { redirected: true };
}
