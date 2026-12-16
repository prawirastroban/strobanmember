import { supabase } from "@/integrations/supabase/client";

export type PhoneOtpResult = {
  ok?: boolean;
  error?: string;
  code?: string;
  masked?: string;
  masked_email?: string;
  action_link?: string;
  phone?: string;
};

export function ensureLocalPhoneOtpRedirect(actionLink: string, origin: string): string {
  const appUrl = new URL(origin);
  if (appUrl.protocol !== "http:" || !["localhost", "127.0.0.1"].includes(appUrl.hostname)) {
    return actionLink;
  }

  const actionUrl = new URL(actionLink);
  const callbackUrl = new URL("/auth/callback", appUrl.origin);
  if (callbackUrl.hostname === "localhost") callbackUrl.hostname = "127.0.0.1";
  actionUrl.searchParams.set("redirect_to", callbackUrl.toString());
  return actionUrl.toString();
}

/**
 * Panggil edge function `phone-otp-login` dan selalu kembalikan isi JSON-nya,
 * termasuk saat status 4xx (mis. 409 USE_OTHER_LOGIN / PHONE_TAKEN).
 */
export async function callPhoneOtp(body: Record<string, unknown>): Promise<PhoneOtpResult> {
  const { data, error } = await supabase.functions.invoke("phone-otp-login", {
    body: { ...body, origin: window.location.origin },
  });
  if (!error) {
    const result = (data ?? {}) as PhoneOtpResult;
    return result.action_link
      ? {
          ...result,
          action_link: ensureLocalPhoneOtpRedirect(result.action_link, window.location.origin),
        }
      : result;
  }
  const ctx = (error as { context?: Response }).context;
  if (ctx && typeof ctx.json === "function") {
    try {
      return (await ctx.json()) as PhoneOtpResult;
    } catch {
      /* body bukan JSON */
    }
  }
  return { error: error.message || "Gagal menghubungi server. Coba lagi." };
}

/** "0812…", "812…", "62812…" → "62812…" (kosong kalau tidak valid). */
export function toPhone62(raw: string): string {
  const digits = raw.replace(/\D/g, "").replace(/^0+/, "").replace(/^62/, "");
  return digits.length >= 8 && digits.length <= 13 ? `62${digits}` : "";
}
