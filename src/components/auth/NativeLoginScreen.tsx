import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Loader2, MessageCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { callPhoneOtp, toPhone62 } from "@/lib/phoneOtp";

interface Props {
  logo?: string;
  brandName?: string;
  googleLoading: boolean;
  onGoogle: () => void;
  onEmail: () => void;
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
 */
export default function NativeLoginScreen({ logo, brandName, googleLoading, onGoogle, onEmail }: Props) {
  const { toast } = useToast();
  const [step, setStep] = useState<"phone" | "code" | "other">("phone");
  const [phoneInput, setPhoneInput] = useState("");
  const [code, setCode] = useState("");
  const [masked, setMasked] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [agree, setAgree] = useState(true);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setInterval(() => setCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [cooldown]);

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
    window.location.href = res.action_link;
  };

  const googleButton = (
    <button
      type="button"
      onClick={onGoogle}
      disabled={googleLoading}
      className="h-14 w-full rounded-full border border-[#DADDE2] bg-white text-[16px] font-semibold text-[#1A1D23] shadow-[0_4px_12px_rgba(26,29,35,0.06)] flex items-center justify-center gap-2.5 active:scale-[0.99] disabled:opacity-60"
    >
      {googleLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <GoogleIcon />}
      Lanjut dengan Google
    </button>
  );

  return (
    <div className="min-h-[100dvh] bg-white text-[#1A1D23] relative overflow-hidden">
      <div className="relative bg-[#E9EBEE] px-6" style={{ paddingTop: "calc(1.5rem + env(safe-area-inset-top, 0px))", height: "calc(400px + env(safe-area-inset-top, 0px))" }}>
        {logo ? (
          <img src={logo} alt={brandName || "Stroban"} className="h-6 object-contain" />
        ) : (
          <span className="text-[18px] font-extrabold tracking-[0.1em]">STROBAN</span>
        )}
        <h1 className="mt-8 text-[36px] leading-[1.08] font-extrabold tracking-tight">
          Masuk ke
          <br />
          akun <span className="text-[#E01B1B]">Stroban</span>
        </h1>
        <p className="mt-3 max-w-[260px] text-[15px] leading-relaxed text-[#4B515C]">
          Booking servis, pantau mobil di bengkel, kumpulkan poin.
        </p>
      </div>

      <div
        className="absolute inset-x-0 bottom-0 rounded-t-[28px] bg-white/95 px-6 pt-6 overflow-y-auto shadow-[0_-10px_30px_rgba(26,29,35,0.06)] flex flex-col gap-3.5"
        style={{ top: "calc(320px + env(safe-area-inset-top, 0px))", paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom, 0px))" }}
      >
        {step === "phone" && (
          <form onSubmit={sendCode} className="flex flex-col gap-3.5">
            <label className="flex h-14 items-center gap-3 rounded-2xl bg-[#F4F5F7] px-3.5">
              <MessageCircle className="h-5 w-5 text-[#5C6370]" aria-hidden="true" />
              <span className="text-[16px] font-semibold">+62</span>
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                aria-label="Nomor WhatsApp"
                placeholder="812 3456 7890"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, ""))}
                maxLength={14}
                className="min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-[#8A9099]"
              />
            </label>
            <label className="flex items-start gap-2.5 text-[13px] leading-snug text-[#4B515C]">
              <input
                type="checkbox"
                checked={agree}
                onChange={(e) => setAgree(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-[#E01B1B]"
              />
              <span>
                Saya setuju dengan{" "}
                <Link to="/legal/terms" className="font-semibold text-[#1A1D23] underline-offset-2 hover:underline">Syarat &amp; Ketentuan</Link>{" "}
                dan{" "}
                <Link to="/legal/privacy" className="font-semibold text-[#1A1D23] underline-offset-2 hover:underline">Kebijakan Privasi</Link>{" "}
                Stroban.
              </span>
            </label>
            <button
              type="submit"
              disabled={loading}
              className="relative h-[60px] w-full rounded-full bg-[#E01B1B] text-[16px] font-bold text-white shadow-[0_10px_24px_rgba(224,27,27,0.3)] active:scale-[0.99] disabled:opacity-70"
            >
              {loading ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : "Kirim kode WhatsApp"}
              <span className="absolute right-1.5 top-1.5 flex h-12 w-12 items-center justify-center rounded-full bg-white/20" aria-hidden="true">
                <ArrowRight className="h-5 w-5" />
              </span>
            </button>
            <div className="mt-1 flex items-center gap-3 text-[12px] text-[#5C6370]">
              <span className="h-px flex-1 bg-[#E4E7EC]" />ATAU<span className="h-px flex-1 bg-[#E4E7EC]" />
            </div>
            {googleButton}
            <p className="text-center text-[12px] leading-relaxed text-[#5C6370]">
              Pakai Google? Nomor WhatsApp tetap diverifikasi sesudah masuk.
            </p>
            <button type="button" onClick={onEmail} className="mx-auto py-1 text-[13px] text-[#5C6370] underline underline-offset-2">
              Masuk pakai email
            </button>
          </form>
        )}

        {step === "code" && (
          <form onSubmit={verify} className="flex flex-col gap-3.5">
            <div>
              <h2 className="text-[22px] font-extrabold tracking-tight">Masukkan kode</h2>
              <p className="mt-1 text-[14px] text-[#4B515C]">Kode 6 angka dikirim ke WhatsApp {masked}.</p>
            </div>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              aria-label="Kode OTP"
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="h-14 w-full rounded-2xl bg-[#F4F5F7] text-center text-[24px] font-bold tracking-[0.5em] outline-none"
            />
            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="h-[60px] w-full rounded-full bg-[#E01B1B] text-[16px] font-bold text-white shadow-[0_10px_24px_rgba(224,27,27,0.3)] disabled:opacity-60"
            >
              {loading ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : "Masuk"}
            </button>
            <div className="flex justify-between text-[13px]">
              <button type="button" onClick={() => setStep("phone")} className="py-1 text-[#5C6370] underline underline-offset-2">
                Ganti nomor
              </button>
              <button
                type="button"
                onClick={() => sendCode()}
                disabled={cooldown > 0 || loading}
                className="py-1 font-semibold text-[#1A1D23] disabled:font-normal disabled:text-[#8A9099]"
              >
                {cooldown > 0 ? `Kirim ulang (${cooldown})` : "Kirim ulang kode"}
              </button>
            </div>
          </form>
        )}

        {step === "other" && (
          <div className="flex flex-col gap-3.5" role="status">
            <div>
              <h2 className="text-[22px] font-extrabold tracking-tight">Akun Anda sudah ada</h2>
              <p className="mt-1 text-[14px] leading-relaxed text-[#4B515C]">
                Nomor ini terhubung ke akun {maskedEmail ? <b className="text-[#1A1D23]">{maskedEmail}</b> : "lain"}.
                Masuk lewat Google atau email supaya riwayat servis dan poin Anda tetap ada.
              </p>
            </div>
            {googleButton}
            <button
              type="button"
              onClick={onEmail}
              className="h-14 w-full rounded-full border border-[#DADDE2] bg-white text-[16px] font-semibold"
            >
              Masuk pakai email
            </button>
            <button type="button" onClick={() => setStep("phone")} className="mx-auto py-1 text-[13px] text-[#5C6370] underline underline-offset-2">
              Pakai nomor lain
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
