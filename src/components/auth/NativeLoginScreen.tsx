import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Loader2, MessageCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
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

/** Tampilan nomor: digit dikelompokkan 3-4-4 agar 11-12 digit mengisi penuh kotak. */
function formatPhoneDisplay(digits: string): string {
  const d = digits.replace(/\D/g, "").slice(0, 13);
  if (d.length <= 3) return d;
  if (d.length <= 7) return `${d.slice(0, 3)} ${d.slice(3)}`;
  if (d.length <= 11) return `${d.slice(0, 3)} ${d.slice(3, 7)} ${d.slice(7)}`;
  return `${d.slice(0, 3)} ${d.slice(3, 7)} ${d.slice(7, 11)} ${d.slice(11)}`;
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

  // Tombol masuk lain: squircle putih, hanya Google (login email dihapus, keputusan Pram 8 Des).
  const squircle =
    "flex h-[3.125rem] w-[3.125rem] items-center justify-center rounded-2xl border border-[#EEF0F2] bg-white text-[#1A1D23] shadow-[0_6px_16px_rgba(26,29,35,0.08)] transition-transform active:scale-95 disabled:opacity-60";
  const otherLogins = (
    <div className="flex justify-center gap-4">
      <button type="button" onClick={onGoogle} disabled={googleLoading} aria-label="Masuk dengan Google" className={squircle}>
        {googleLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <GoogleIcon />}
      </button>
    </div>
  );

  const redButton =
    "relative h-[3.125rem] w-full rounded-full bg-[#D60000] text-[1rem] font-semibold text-white shadow-[0_12px_24px_rgba(214,0,0,0.28)] transition-colors hover:bg-[#B80000] active:scale-[0.99] disabled:opacity-60";
  const linkBtn = "py-1 text-[13px] font-medium text-[#4B515C] underline underline-offset-[3px]";
  const title = "text-[1.25rem] font-bold tracking-[-0.01em]";

  return (
    <div className="relative mx-auto min-h-[100dvh] max-w-md overflow-hidden bg-white text-[#1A1D23]">
      {/* Foto hero dari Pram tampil utuh (judul, subjudul, mobil); bawahnya sudah pudar ke putih. */}
      <img src={heroMasuk} alt="" className="absolute inset-x-0 top-0 w-full" style={{ aspectRatio: "780 / 1386" }} />
      <span
        className="pointer-events-none absolute inset-x-0"
        style={{
          top: "calc(min(100vw, 28rem) * 1.54)",
          height: "calc(min(100vw, 28rem) * 0.24)",
          background: "linear-gradient(180deg, rgba(255,255,255,0) 0%, #FFFFFF 100%)",
        }}
      />
      <h1 className="sr-only">Mari buat akun {brandName || "Stroban"} sekarang</h1>

      {/* Form mulai tepat di bawah mobil (540/390 lebar gambar). */}
      <div
        className="relative flex flex-col px-5"
        style={{ marginTop: "calc(min(100vw, 28rem) * 1.385)", paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))" }}
      >
        {step === "phone" && (
          <form onSubmit={sendCode} className="flex flex-col">
            <label className="field-wrap flex h-[3.125rem] w-full items-center gap-2 rounded-full border border-black/[0.08] bg-white/85 px-4 shadow-[0_8px_24px_rgba(26,29,35,0.08)] backdrop-blur-md">
              <MessageCircle className="h-5 w-5 text-[#5C6370]" aria-hidden="true" />
              <span className="text-[1rem] font-semibold">+62</span>
              <span className="h-[22px] w-px bg-[#D5D8DD]" aria-hidden="true" />
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                aria-label="Nomor WhatsApp"
                placeholder="812 3456 7890"
                value={formatPhoneDisplay(phoneInput)}
                onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, ""))}
                maxLength={17}
                className="input-plain min-w-0 flex-1 bg-transparent text-[1rem] font-medium tabular-nums outline-none placeholder:text-[#8A9099]"
              />
            </label>
            <label className="mt-3 flex items-start gap-2 px-1 text-[12.5px] leading-[1.5] text-[#4B515C]">
              <input
                type="checkbox"
                checked={agree}
                onChange={(e) => setAgree(e.target.checked)}
                className="mt-px h-[18px] w-[18px] shrink-0 accent-[#D60000]"
              />
              <span>
                Saya setuju dengan{" "}
                <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setLegal("terms"); }} className="font-semibold text-[#1A1D23] underline decoration-[#1A1D23]/25 underline-offset-2">Syarat &amp; Ketentuan</button>{" "}
                dan{" "}
                <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setLegal("privacy"); }} className="font-semibold text-[#1A1D23] underline decoration-[#1A1D23]/25 underline-offset-2">Kebijakan Privasi</button>{" "}
                Stroban.
              </span>
            </label>
            <button type="submit" disabled={loading} className={`mt-4 ${redButton}`}>
              {loading ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : "Kirim kode WhatsApp"}
              <span className="absolute right-1 top-1 flex h-[2.625rem] w-[2.625rem] items-center justify-center rounded-full bg-white/20" aria-hidden="true">
                <ArrowRight className="h-5 w-5" strokeWidth={2.4} />
              </span>
            </button>
            <div className="mt-5 flex flex-col gap-3">
              <div className="flex items-center gap-3 text-[12px] font-medium text-[#6B7280]">
                <span className="h-px flex-1 bg-[#E5E7EB]" />atau masuk dengan<span className="h-px flex-1 bg-[#E5E7EB]" />
              </div>
              {otherLogins}
            </div>
          </form>
        )}

        {step === "code" && (
          <form onSubmit={verify} className="flex flex-col gap-3 rounded-3xl border border-black/[0.06] bg-white/90 p-4 shadow-[0_8px_24px_rgba(26,29,35,0.08)] backdrop-blur-md">
            <div>
              <p className={title}>Masukkan kode</p>
              <p className="mt-1 text-[0.875rem] leading-snug text-[#4B515C]">Kode 6 angka dikirim ke WhatsApp <b className="font-semibold text-[#1A1D23]">{masked}</b>.</p>
            </div>
            {/* 6 kotak angka; satu input transparan di atasnya supaya tempel/isi otomatis SMS tetap jalan. */}
            <div className="relative rounded-2xl">
              <div className="grid grid-cols-6 gap-2" aria-hidden="true">
                {Array.from({ length: 6 }).map((_, i) => (
                  <span
                    key={i}
                    className={`flex h-[2.75rem] items-center justify-center rounded-xl text-[1.25rem] font-bold leading-none transition-colors ${
                      i === Math.min(code.length, 5) ? "bg-[#E3E5E9]" : "bg-[#F1F2F4]"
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
            <button type="submit" disabled={loading || code.length !== 6} className={redButton}>
              {loading ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : "Masuk"}
            </button>
            <div className="flex items-center justify-between">
              <button type="button" onClick={() => setStep("phone")} className={linkBtn}>
                Ganti nomor
              </button>
              <button
                type="button"
                onClick={() => sendCode()}
                disabled={cooldown > 0 || loading}
                className="py-1 text-[13px] font-semibold text-[#1A1D23] disabled:font-medium disabled:text-[#8A9099]"
              >
                {cooldown > 0 ? `Kirim ulang (${cooldown})` : "Kirim ulang kode"}
              </button>
            </div>
          </form>
        )}

        {step === "other" && (
          <div className="flex flex-col gap-3 rounded-3xl border border-black/[0.06] bg-white/90 p-4 shadow-[0_8px_24px_rgba(26,29,35,0.08)] backdrop-blur-md" role="status">
            <p className={title}>Akun Anda sudah ada</p>
            <p className="text-[0.875rem] leading-relaxed text-[#4B515C]">
              Nomor ini terhubung ke akun {maskedEmail ? <b className="font-semibold text-[#1A1D23]">{maskedEmail}</b> : "lain"}.
              Masuk lewat Google supaya riwayat servis dan poin Anda tetap ada.
            </p>
            <div className="mt-1">{otherLogins}</div>
            <button type="button" onClick={() => setStep("phone")} className={`self-center ${linkBtn}`}>
              Pakai nomor lain
            </button>
          </div>
        )}
      </div>
      <LegalSheet slug={legal} onClose={() => setLegal(null)} onAgree={() => setAgree(true)} />
    </div>
  );
}
