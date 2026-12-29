import { supabase } from "@/integrations/supabase/client";

export type PhoneOtpResult = {
  ok?: boolean;
  error?: string;
  code?: string;
  masked?: string;
  masked_email?: string;
  action_link?: string;
  token_hash?: string;
  phone?: string;
};

/**
 * Panggil edge function `phone-otp-login` dan selalu kembalikan isi JSON-nya,
 * termasuk saat status 4xx (mis. 409 USE_OTHER_LOGIN / PHONE_TAKEN).
 */
export async function callPhoneOtp(body: Record<string, unknown>): Promise<PhoneOtpResult> {
  const { data, error } = await supabase.functions.invoke("phone-otp-login", {
    body: { ...body, origin: window.location.origin },
  });
  if (!error) return (data ?? {}) as PhoneOtpResult;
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
