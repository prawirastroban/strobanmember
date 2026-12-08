import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import { Check, Loader2, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import { useToast } from "@/hooks/use-toast";
import { isNative } from "@/lib/platform";
import { isPhoneEmail } from "@/lib/phoneEmail";
import { callPhoneOtp, toPhone62 } from "@/lib/phoneOtp";
import { friendlyDbError } from "@/lib/supabaseErrorMessage";

const SKIP_PREFIXES = ["/auth", "/~oauth", "/reset-password", "/legal", "/review/", "/t/", "/claim/"];
const STAFF_ROLES = ["admin", "staff", "admin_cabang", "mekanik", "head_mekanik"];

type Status = { name: string; phone: string; phoneOk: boolean; vehicles: number };

const inputCls =
  "mt-1 h-12 w-full rounded-2xl bg-[#F4F5F7] px-4 text-[1rem] text-[#1A1D23] outline-none placeholder:text-[#8A9099] input-plain focus:bg-white focus:ring-1 focus:ring-black/15";
const labelCls = "block text-[13px] font-semibold text-[#4B515C]";

/**
 * App Android: data wajib sebelum pakai aplikasi (keputusan Pram, 6 Des 2026):
 * nama + nomor WhatsApp terverifikasi OTP + 1 kendaraan. Tidak bisa dilewati.
 * Web tidak terpengaruh (OnboardingWizard yang lama tetap dipakai di web).
 */
export default function NativeCompleteProfile() {
  const { user, signOut } = useAuth();
  const { roles, isLoading: rolesLoading } = useUserRole();
  const location = useLocation();
  const { toast } = useToast();

  const [status, setStatus] = useState<Status | null>(null);
  const [name, setName] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [vehicle, setVehicle] = useState({ brand: "", model: "", license_plate: "", year: "" });
  const [busy, setBusy] = useState<"" | "send" | "link" | "save">("");
  const [error, setError] = useState<string | null>(null);

  const active = isNative() && !!user;
  const isCustomerOnly = !rolesLoading && !roles.some((r) => STAFF_ROLES.includes(r as string));

  const load = useCallback(async () => {
    if (!user) return;
    const [{ data: p }, { count }] = await Promise.all([
      supabase.from("profiles").select("full_name, phone, phone_verified").eq("id", user.id).maybeSingle(),
      supabase.from("vehicles").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    ]);
    const phone = (p?.phone as string | null)?.trim() || "";
    // Akun dengan email nomor HP hanya bisa dibuat/dimasuki lewat OTP WA, jadi nomornya sudah terbukti.
    const phoneOk = phone.length >= 8 && (!!p?.phone_verified || isPhoneEmail(user.email));
    const next = { name: (p?.full_name as string | null)?.trim() || "", phone, phoneOk, vehicles: count ?? 0 };
    setStatus(next);
    setName((v) => v || next.name);
    setPhoneInput((v) => v || phone.replace(/^\+?62/, "").replace(/^0/, ""));
  }, [user]);

  useEffect(() => {
    if (active && isCustomerOnly) void load();
  }, [active, isCustomerOnly, load]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setInterval(() => setCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [cooldown]);

  const skip = SKIP_PREFIXES.some((p) => location.pathname.startsWith(p));
  const missing =
    !!status && (status.name.length < 2 || !status.phoneOk || status.vehicles === 0);
  if (!active || !isCustomerOnly || skip || !missing || !status) return null;

  const needVehicle = status.vehicles === 0;
  const phone = toPhone62(phoneInput);

  const sendCode = async () => {
    setError(null);
    if (!phone) return setError("Masukkan nomor WhatsApp aktif.");
    setBusy("send");
    const res = await callPhoneOtp({ action: "request", phone });
    setBusy("");
    if (res.error) return setError(res.error);
    setCodeSent(true);
    setCode("");
    setCooldown(60);
  };

  const linkPhone = async () => {
    setError(null);
    if (code.length !== 6) return setError("Masukkan 6 angka kode dari WhatsApp.");
    setBusy("link");
    const res = await callPhoneOtp({ action: "link", phone, code });
    setBusy("");
    if (res.error) return setError(res.error);
    setCodeSent(false);
    toast({ title: "Nomor WhatsApp terverifikasi" });
    await load();
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const fullName = name.trim();
    if (fullName.length < 2) return setError("Nama wajib diisi.");
    if (!status.phoneOk) return setError("Verifikasi nomor WhatsApp dulu.");
    const v = {
      brand: vehicle.brand.trim(),
      model: vehicle.model.trim(),
      license_plate: vehicle.license_plate.trim().toUpperCase(),
      year: vehicle.year.trim(),
    };
    if (needVehicle) {
      if (v.brand.length < 2) return setError("Merek mobil wajib diisi.");
      if (!v.model) return setError("Model mobil wajib diisi.");
      if (v.license_plate.length < 3) return setError("Nomor polisi wajib diisi.");
      if (v.year && !/^(19|20)\d{2}$/.test(v.year)) return setError("Tahun tidak valid.");
    }

    setBusy("save");
    if (fullName !== status.name) {
      const { error: e1 } = await supabase.from("profiles").update({ full_name: fullName }).eq("id", user!.id);
      if (e1) {
        setBusy("");
        return setError(friendlyDbError(e1));
      }
    }
    if (needVehicle) {
      const { error: e2 } = await supabase.from("vehicles").insert({
        user_id: user!.id,
        brand: v.brand,
        model: v.model,
        year: v.year ? Number(v.year) : null,
        license_plate: v.license_plate,
        is_default: true,
      });
      if (e2) {
        setBusy("");
        return setError(friendlyDbError(e2));
      }
    }
    // Wizard lama tidak perlu muncul lagi sesudah data wajib terisi.
    await supabase
      .from("profiles")
      .update({ onboarding_completed_at: new Date().toISOString(), onboarding_step: 4 })
      .eq("id", user!.id)
      .is("onboarding_completed_at", null);
    setBusy("");
    toast({ title: "Data tersimpan. Selamat datang!" });
    await load();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lengkapi-title"
      className="fixed inset-0 z-[80] overflow-y-auto bg-white text-[#1A1D23]"
      style={{
        paddingTop: "calc(1.5rem + env(safe-area-inset-top, 0px))",
        paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom, 0px))",
      }}
    >
      <form onSubmit={save} className="mx-auto flex max-w-md flex-col gap-4 px-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 id="lengkapi-title" className="text-[1.875rem] font-extrabold leading-tight tracking-tight">
              Lengkapi data kamu
            </h1>
            <p className="mt-1.5 text-[0.875rem] leading-relaxed text-[#4B515C]">
              Sekali isi, dipakai untuk booking, SPK, dan rekomendasi servis.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            aria-label="Keluar"
            className="mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F4F5F7] text-[#5C6370]"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>

        <label className={labelCls}>
          Nama lengkap
          <input
            className={inputCls}
            placeholder="Sesuai KTP/STNK"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
          />
        </label>

        <div>
          <span className={labelCls}>Nomor WhatsApp</span>
          {status.phoneOk ? (
            <div className="mt-1 flex h-12 items-center justify-between rounded-2xl bg-[#F4F5F7] px-4">
              <span className="text-[1rem]">{status.phone}</span>
              <span className="flex items-center gap-1 rounded-full bg-[#E6F4EA] px-2.5 py-1 text-[12px] font-semibold text-[#1E6B34]">
                <Check className="h-3.5 w-3.5" aria-hidden="true" /> Terverifikasi
              </span>
            </div>
          ) : (
            <div className="mt-1 flex flex-col gap-2">
              <div className="flex gap-2">
                <label className="field-wrap flex h-12 min-w-0 flex-1 items-center gap-2 rounded-2xl border border-transparent bg-[#F4F5F7] px-4">
                  <span className="text-[1rem] font-semibold">+62</span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    aria-label="Nomor WhatsApp"
                    placeholder="812 3456 7890"
                    value={phoneInput}
                    onChange={(e) => {
                      setPhoneInput(e.target.value.replace(/\D/g, ""));
                      setCodeSent(false);
                    }}
                    maxLength={14}
                    className="input-plain min-w-0 flex-1 bg-transparent text-[1rem] outline-none"
                  />
                </label>
                <button
                  type="button"
                  onClick={sendCode}
                  disabled={busy !== "" || cooldown > 0}
                  className="h-12 shrink-0 rounded-2xl bg-[#1A1D23] px-4 text-[0.875rem] font-semibold text-white disabled:opacity-50"
                >
                  {busy === "send" ? <Loader2 className="h-4 w-4 animate-spin" /> : cooldown > 0 ? `${cooldown}s` : codeSent ? "Kirim ulang" : "Kirim kode"}
                </button>
              </div>
              {codeSent && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    aria-label="Kode OTP WhatsApp"
                    placeholder="Kode 6 angka"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="input-plain h-12 min-w-0 flex-1 rounded-2xl bg-[#F4F5F7] px-4 text-center text-[1.125rem] font-semibold tracking-[0.3em] outline-none"
                  />
                  <button
                    type="button"
                    onClick={linkPhone}
                    disabled={busy !== "" || code.length !== 6}
                    className="h-12 shrink-0 rounded-2xl bg-[#D60000] px-4 text-[0.875rem] font-semibold text-white disabled:opacity-50"
                  >
                    {busy === "link" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verifikasi"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {needVehicle && (
          <>
            <p className="mt-1 text-[1.125rem] font-extrabold">Mobil kamu</p>
            <div className="grid grid-cols-2 gap-3">
              <label className={labelCls}>
                Merek
                <input className={inputCls} placeholder="Toyota" value={vehicle.brand} maxLength={40}
                  onChange={(e) => setVehicle({ ...vehicle, brand: e.target.value })} />
              </label>
              <label className={labelCls}>
                Model
                <input className={inputCls} placeholder="Avanza" value={vehicle.model} maxLength={40}
                  onChange={(e) => setVehicle({ ...vehicle, model: e.target.value })} />
              </label>
              <label className={labelCls}>
                Nomor polisi
                <input className={inputCls} placeholder="Z 1234 AB" value={vehicle.license_plate} maxLength={15}
                  onChange={(e) => setVehicle({ ...vehicle, license_plate: e.target.value })} />
              </label>
              <label className={labelCls}>
                Tahun <span className="font-normal text-[#8A9099]">(opsional)</span>
                <input className={inputCls} inputMode="numeric" placeholder="2020" value={vehicle.year} maxLength={4}
                  onChange={(e) => setVehicle({ ...vehicle, year: e.target.value.replace(/\D/g, "") })} />
              </label>
            </div>
          </>
        )}

        {error && (
          <div role="alert" className="rounded-2xl border border-[#D60000]/30 bg-[#FDECEC] px-4 py-2.5 text-[13px] text-[#B80000]">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={busy !== ""}
          className="mt-1 h-[3.125rem] w-full rounded-full bg-[#D60000] text-[1rem] font-bold text-white shadow-[0_10px_24px_rgba(214,0,0,0.3)] disabled:opacity-60"
        >
          {busy === "save" ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : "Simpan & mulai"}
        </button>
      </form>
    </div>
  );
}
