import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Loader2, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { callPhoneOtp, toPhone62 } from "@/lib/phoneOtp";
import heroMasuk from "@/assets/hero-masuk.webp";
import LegalSheet, { type LegalSheetSlug } from "./LegalSheet";

interface Props {
  logo?: string;
  brandName?: string;
  googleLoading: boolean;
  onGoogle: () => void;
  /** Tidak dipakai lagi: login email dihapus dari layar ini (8 Des 2026). */
  onEmail?: () => void;
}

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8Z" />
      <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.9A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7H2.1a11 11 0 0 0 0 10l3.7-2.9Z" />
      <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7l3.7 2.9C6.7 7.3 9.1 5.4 12 5.4Z" />
    </svg>
  );
}

/**
 * Halaman Masuk khusus app Android (gaya referensi Pinterest, mockup "C · Masuk").
 * Pilihan utama: OTP WhatsApp dan Google. Email + password hanya link kecil.
 * Tampilan: mockup "Masuk · Montserrat (final)" (8 Des 2026), aturan di shared/aturan-desain-ui.md.
 */
export default function NativeLoginScreen({ logo, brandName, googleLoading, onGoogle }: Props) {
  const { toast } = useToast();
  const [step, setStep] = useState<"phone" | "code" | "other">("phone");
  const [phoneInput, setPhoneInput] = useState("");
  const [code, setCode] = useState("");
  const [masked, setMasked] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [agree, setAgree] = useState(true);
  const [legal, setLegal] = useState<LegalSheetSlug | null>(null);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setInterval(() => setCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [cooldown]);

  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    const previous = meta?.getAttribute("content");
    const surface = getComputedStyle(document.documentElement).getPropertyValue("--login-paper").trim();
    if (surface) meta?.setAttribute("content", surface);
    return () => {
      if (previous != null) meta?.setAttribute("content", previous);
    };
  }, []);

  const phone = toPhone62(phoneInput);

  const sendCode = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!phone) {
      toast({ variant: "destructive", title: "Nomor tidak valid", description: "Masukkan nomor WhatsApp aktif." });
      return;
    }
    if (!agree) {
      toast({ variant: "destructive", title: "Setujui syarat dulu", description: "Centang persetujuan Syarat & Ketentuan." });
      return;
    }
    setLoading(true);
    const res = await callPhoneOtp({ action: "request", phone });
    setLoading(false);
    if (res.error) {
      toast({ variant: "destructive", title: "Gagal mengirim kode", description: res.error });
      return;
    }
    setMasked(res.masked || phone);
    setCode("");
    setStep("code");
    setCooldown(60);
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) return;
    setLoading(true);
    const res = await callPhoneOtp({ action: "verify", phone, code });
    if (res.code === "USE_OTHER_LOGIN") {
      setLoading(false);
      setMaskedEmail(res.masked_email || "");
      setStep("other");
      return;
    }
    if (res.error || !res.action_link) {
      setLoading(false);
      toast({ variant: "destructive", title: "Verifikasi gagal", description: res.error || "Tidak dapat membuat sesi." });
      return;
    }
    // Server versi lama belum kirim token_hash; token di action_link adalah hash yang sama.
    let tokenHash = res.token_hash;
    try { tokenHash ||= new URL(res.action_link).searchParams.get("token") || undefined; } catch { /* link tidak valid */ }
    if (!tokenHash) {
      setLoading(false);
      toast({ variant: "destructive", title: "Verifikasi gagal", description: "Tidak ada token sesi untuk aplikasi. Coba masuk ulang." });
      return;
    }
    setLoading(true);
    const { error: otpError } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: "magiclink",
    });
    if (otpError) {
      setLoading(false);
      toast({ variant: "destructive", title: "Verifikasi gagal", description: otpError.message || "Tidak dapat membuat sesi." });
      return;
    }
    setLoading(false);
    window.location.href = "/";
  };

  const otherLogins = (
    <div className="flex justify-center gap-4">
      <Button variant="ghost" type="button" onClick={onGoogle} disabled={googleLoading} aria-label="Masuk dengan Google" className="login-google">
        {googleLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <GoogleIcon />}
      </Button>
    </div>
  );

  const redButton = "login-submit relative h-[50px] w-full rounded-full text-body-lg font-semibold";
  const linkBtn = "login-link py-1 text-body font-medium underline underline-offset-[3px]";
  const title = "text-title-lg font-bold";

  return (
    <div className="login-screen">
      <img src={heroMasuk} alt="" className="login-background" width={780} height={1386} />
      <h1 className="sr-only">Mari buat akun {brandName || "Stroban"} sekarang</h1>
      <div className="login-scroll" data-login-scroll>
      <div className="login-form-gradient" aria-hidden="true" />
      <div className="login-form-content relative flex flex-col px-5">
        {step === "phone" && (
          <form onSubmit={sendCode} className="flex flex-col">
            <label className="login-agree login-enter login-enter-1 mb-3 flex items-start gap-2 px-1 text-body leading-[1.5]">
              <input
                type="checkbox"
                checked={agree}
                onChange={(e) => setAgree(e.target.checked)}
                className="mt-px h-[18px] w-[18px] shrink-0 accent-primary"
              />
              <span>
                Saya setuju dengan{" "}
                <Button variant="ghost" type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setLegal("terms"); }} className="login-legal-link font-semibold text-[color:var(--login-ink)] underline decoration-current underline-offset-2">Syarat &amp; Ketentuan</Button>{" "}
                dan{" "}
                <Button variant="ghost" type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setLegal("privacy"); }} className="login-legal-link font-semibold text-[color:var(--login-ink)] underline decoration-current underline-offset-2">Kebijakan Privasi</Button>{" "}
                Stroban.
              </span>
            </label>
            <div className="login-phone-row login-enter login-enter-2">
            <label className="login-phone field-wrap flex h-[50px] min-w-0 flex-1 items-center gap-2 rounded-full px-4">
              <MessageCircle className="h-5 w-5 text-[color:var(--login-muted)]" aria-hidden="true" />
              <span className="text-body-lg font-semibold">+62</span>
              <span className="h-[22px] w-px bg-[var(--login-border)]" aria-hidden="true" />
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                aria-label="Nomor WhatsApp"
                placeholder="812 3456 7890"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, ""))}
                maxLength={14}
                className="input-plain min-w-0 flex-1 bg-transparent text-body-lg font-medium outline-none placeholder:text-[color:var(--login-placeholder)]"
              />
            </label>
            <Button variant="ghost" type="submit" disabled={loading} aria-label="Kirim kode WhatsApp" aria-busy={loading} className="login-submit login-send-arrow">
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ArrowRight className="h-5 w-5" strokeWidth={2.4} />}
            </Button>
            </div>
            <div className="login-enter login-enter-3 mt-5 flex flex-col gap-3">
              <div className="flex items-center gap-3 text-body font-medium text-[color:var(--login-muted)]">
                <span className="h-px flex-1 bg-[var(--login-border)]" />atau masuk dengan<span className="h-px flex-1 bg-[var(--login-border)]" />
              </div>
              {otherLogins}
            </div>
          </form>
        )}

        {step === "code" && (
          <form onSubmit={verify} className="login-panel login-step-in flex flex-col gap-3 rounded-lg p-4">
            <div>
              <p className={title}>Masukkan kode</p>
              <p className="mt-1 text-body leading-snug text-[color:var(--login-muted)]">Kode 6 angka dikirim ke WhatsApp <b className="font-semibold text-[color:var(--login-ink)]">{masked}</b>.</p>
            </div>
            {/* 6 kotak angka; satu input transparan di atasnya supaya tempel/isi otomatis SMS tetap jalan. */}
            <div className="relative rounded-2xl">
              <div className="grid grid-cols-6 gap-2" aria-hidden="true">
                {Array.from({ length: 6 }).map((_, i) => (
                  <span
                    key={i}
                    className={`flex h-[2.75rem] items-center justify-center rounded-xl text-title-xl font-bold leading-none transition-colors ${
                      i === Math.min(code.length, 5) ? "bg-[var(--login-border)]" : "bg-[var(--login-soft)]"
                    }`}
                  >
                    {code[i] ?? ""}
                  </span>
                ))}
              </div>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                aria-label="Kode OTP 6 angka"
                autoFocus
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                maxLength={6}
                className="input-plain absolute inset-0 h-full w-full cursor-text bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
              />
            </div>
            <Button variant="ghost" type="submit" disabled={loading || code.length !== 6} className={redButton}>
              {loading ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : "Masuk"}
            </Button>
            <div className="flex items-center justify-between">
              <Button variant="ghost" type="button" onClick={() => setStep("phone")} className={linkBtn}>
                Ganti nomor
              </Button>
              <Button variant="ghost"
                type="button"
                onClick={() => sendCode()}
                disabled={cooldown > 0 || loading}
                className="py-1 text-body font-semibold text-[color:var(--login-ink)] disabled:font-medium disabled:text-[color:var(--login-placeholder)]"
              >
                {cooldown > 0 ? `Kirim ulang (${cooldown})` : "Kirim ulang kode"}
              </Button>
            </div>
          </form>
        )}

        {step === "other" && (
          <div className="login-panel login-step-in flex flex-col gap-3 rounded-lg p-4" role="status">
            <p className={title}>Akun Anda sudah ada</p>
            <p className="text-body leading-relaxed text-[color:var(--login-muted)]">
              Nomor ini terhubung ke akun {maskedEmail ? <b className="font-semibold text-[color:var(--login-ink)]">{maskedEmail}</b> : "lain"}.
              Masuk lewat Google supaya riwayat servis dan poin Anda tetap ada.
            </p>
            <div className="mt-1">{otherLogins}</div>
            <Button variant="ghost" type="button" onClick={() => setStep("phone")} className={`self-center ${linkBtn}`}>
              Pakai nomor lain
            </Button>
          </div>
        )}
      </div>
      </div>
      <LegalSheet slug={legal} onClose={() => setLegal(null)} onAgree={() => setAgree(true)} />
    </div>
  );
}
