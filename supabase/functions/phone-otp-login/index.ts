import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const FONNTE_URL = "https://api.fonnte.com/send";
const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_ATTEMPTS = 5;
const MAX_REQUESTS_PER_PHONE_15M = 4;
const PHONE_EMAIL_DOMAIN = "phone.bengkelstroban.com";
const LEGACY_DOMAIN = "phone.local";

function normalizePhone(raw: string): string | null {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return null;
  let p = digits;
  if (p.startsWith("0")) p = "62" + p.slice(1);
  else if (p.startsWith("8")) p = "62" + p;
  if (!p.startsWith("62")) return null;
  if (p.length < 10 || p.length > 15) return null;
  return p;
}

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function randomDigits(n: number): string {
  const arr = new Uint32Array(n);
  crypto.getRandomValues(arr);
  return Array.from(arr).map((v) => (v % 10).toString()).join("");
}

function maskPhone(p: string): string {
  if (p.length < 6) return p;
  return p.slice(0, 4) + "***" + p.slice(-3);
}

async function sendWa(phone: string, message: string) {
  const token = Deno.env.get("FONNTE_TOKEN");
  if (!token) return { ok: false, reason: "no_token" };
  const fd = new FormData();
  fd.append("target", phone);
  fd.append("message", message);
  fd.append("countryCode", "62");
  try {
    const res = await fetch(FONNTE_URL, {
      method: "POST",
      headers: { Authorization: token },
      body: fd,
    });
    return { ok: res.ok, status: res.status };
  } catch (e) {
    return { ok: false, reason: (e as Error)?.message };
  }
}

function phoneVariants(phone: string): string[] {
  return [phone, `+${phone}`, `0${phone.slice(2)}`, phone.slice(2)];
}

const isPhoneEmail = (email: string | undefined | null) => {
  const e = (email || "").toLowerCase();
  return e.endsWith(`@${PHONE_EMAIL_DOMAIN}`) || e.endsWith(`@${LEGACY_DOMAIN}`);
};

function maskEmail(email: string): string {
  const [name, domain] = email.split("@");
  if (!domain) return email;
  return name.slice(0, 2) + "***@" + domain;
}

// Cek kode OTP terbaru untuk nomor ini. Kalau benar, kode ditandai terpakai.
async function checkOtp(
  supabase: any,
  phone: string,
  code: string,
): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  const { data: row } = await supabase
    .from("phone_otp_codes")
    .select("*")
    .eq("phone", phone)
    .is("consumed_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!row) return { ok: false, error: "Kode tidak ditemukan atau sudah dipakai", status: 400 };
  if (new Date(row.expires_at).getTime() < Date.now()) {
    return { ok: false, error: "Kode sudah kedaluwarsa. Minta kode baru.", status: 400 };
  }
  if ((row.attempts ?? 0) >= MAX_ATTEMPTS) {
    return { ok: false, error: "Terlalu banyak percobaan. Minta kode baru.", status: 429 };
  }
  const candidate = await sha256Hex(code + ":" + phone);
  if (candidate !== row.code_hash) {
    await supabase
      .from("phone_otp_codes")
      .update({ attempts: (row.attempts ?? 0) + 1 })
      .eq("id", row.id);
    return { ok: false, error: "Kode OTP salah", status: 400 };
  }
  await supabase
    .from("phone_otp_codes")
    .update({ consumed_at: new Date().toISOString() })
    .eq("id", row.id);
  return { ok: true };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );

  const json = (data: any, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  let body: any;
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  const action = String(body?.action || "");
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";

  try {
    // -------- REQUEST OTP --------
    if (action === "request") {
      const phone = normalizePhone(String(body?.phone || ""));
      if (!phone) return json({ error: "Nomor WhatsApp tidak valid" }, 400);

      // Rate limit per phone (last 15 min)
      const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
      const { count } = await supabase
        .from("phone_otp_codes")
        .select("id", { count: "exact", head: true })
        .eq("phone", phone)
        .gte("created_at", since);
      if ((count ?? 0) >= MAX_REQUESTS_PER_PHONE_15M) {
        return json({ ok: true, masked: maskPhone(phone) });
      }

      const otp = randomDigits(6);
      const hash = await sha256Hex(otp + ":" + phone);
      const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();

      await supabase.from("phone_otp_codes").insert({
        phone,
        code_hash: hash,
        expires_at: expiresAt,
        ip,
      });

      const message =
        `Kode login *Bengkel Mobil Stroban Service*: *${otp}*\n` +
        `Berlaku 5 menit. JANGAN bagikan kode ini ke siapa pun.`;
      await sendWa(phone, message);

      return json({ ok: true, masked: maskPhone(phone) });
    }

    // -------- VERIFY OTP --------
    if (action === "verify") {
      const phone = normalizePhone(String(body?.phone || ""));
      const code = String(body?.code || "").replace(/\D/g, "");
      if (!phone || code.length !== 6) return json({ error: "Input tidak valid" }, 400);

      const otp = await checkOtp(supabase, phone, code);
      if (!otp.ok) return json({ error: otp.error }, otp.status);

      // Find or create user
      const newEmail = `${phone}@${PHONE_EMAIL_DOMAIN}`;
      const legacyEmail = `${phone}@${LEGACY_DOMAIN}`;
      const matches = (u: any) => {
        const e = (u?.email || "").toLowerCase();
        return e === newEmail || e === legacyEmail;
      };
      // Targeted lookup: profile by phone → auth user by id.
      const findUser = async (): Promise<any | null> => {
        const { data: profs } = await supabase.from("profiles").select("id").in("phone", phoneVariants(phone)).limit(10);
        for (const p of profs || []) {
          const { data } = await supabase.auth.admin.getUserById(p.id);
          if (data?.user && matches(data.user)) return data.user;
        }
        // Fallback: page through all users (no 1000-user cap).
        for (let page = 1; page <= 100; page++) {
          const { data: list, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
          if (error) break;
          const found = list?.users?.find(matches);
          if (found) return found;
          if (!list?.users || list.users.length < 1000) break;
        }
        return null;
      };
      let user: any = await findUser();

      if (!user) {
        // Nomor ini tersimpan di akun yang masuk lewat Google/email (nomornya
        // dulu diketik tanpa OTP). Jangan bikin akun dobel dan jangan langsung
        // masuk ke akun itu: arahkan user masuk lewat Google/email.
        const { data: others } = await supabase
          .from("profiles")
          .select("id")
          .in("phone", phoneVariants(phone))
          .limit(10);
        let emailAccount: any = null;
        for (const p of others || []) {
          const { data } = await supabase.auth.admin.getUserById(p.id);
          const u = data?.user;
          if (!u?.email || isPhoneEmail(u.email)) continue;
          const providers: string[] = (u.app_metadata as any)?.providers ?? [];
          if (providers.includes("google")) {
            // Akun Google: arahkan masuk lewat Google (jangan bikin akun dobel).
            return json({
              error: "Nomor ini sudah terhubung ke akun Google. Silakan masuk lewat Google.",
              code: "USE_OTHER_LOGIN",
              masked_email: maskEmail(u.email),
            }, 409);
          }
          emailAccount ??= u;
        }
        // Akun lama email + kata sandi: login email sudah dihapus dari app
        // (keputusan Pram 8 Des), jadi OTP WA yang benar masuk ke akun itu.
        if (emailAccount) user = emailAccount;
      }

      if (!user) {
        const tempPassword = crypto.randomUUID().replace(/-/g, "") + "Aa1!";
        const { data: created, error: createErr } = await supabase.auth.admin.createUser({
          email: newEmail,
          password: tempPassword,
          email_confirm: true,
          user_metadata: { phone, full_name: "", created_via: "phone_otp" },
        });
        if (createErr) {
          // Duplicate email → account already exists; sign that account in.
          const existing = await findUser();
          if (!existing) return json({ error: "Gagal masuk, silakan coba lagi" }, 400);
          user = existing;
        } else {
          user = created.user!;
        // Ensure profile
        await supabase.from("profiles").upsert({
          id: user.id,
          phone,
          full_name: "",
          is_verified: false,
          acquisition_source: "phone_otp",
        }, { onConflict: "id" });
        await supabase.from("user_roles").upsert(
          { user_id: user.id, role: "customer" },
          { onConflict: "user_id,role" },
        );
        }
      }

      // Login OTP berhasil = nomor terbukti milik user ini.
      await supabase
        .from("profiles")
        .update({ phone_verified: true, phone_verified_at: new Date().toISOString() })
        .eq("id", user.id)
        .eq("phone_verified", false);

      // Generate magic link for session bootstrap
      const siteUrl = Deno.env.get("SITE_URL") || "https://www.bengkelstroban.com";
      const { data: linkData, error: linkErr } = await supabase.auth.admin.generateLink({
        type: "magiclink",
        email: user.email!,
        options: { redirectTo: `${siteUrl}/auth/callback` },
      });
      if (linkErr || !linkData?.properties?.action_link) {
        return json({ error: linkErr?.message || "Gagal membuat sesi" }, 500);
      }

      return json({ ok: true, action_link: linkData.properties.action_link });
    }

    // -------- LINK: verifikasi nomor untuk user yang sudah login (mis. Google) --------
    if (action === "link") {
      const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
      const { data: authData } = await supabase.auth.getUser(token);
      const me = authData?.user;
      if (!me) return json({ error: "Sesi tidak valid. Silakan masuk lagi." }, 401);

      const phone = normalizePhone(String(body?.phone || ""));
      const code = String(body?.code || "").replace(/\D/g, "");
      if (!phone || code.length !== 6) return json({ error: "Input tidak valid" }, 400);

      const otp = await checkOtp(supabase, phone, code);
      if (!otp.ok) return json({ error: otp.error }, otp.status);

      // Nomor sudah dipakai akun lain → jangan dobel, arahkan masuk lewat WA.
      const { data: taken } = await supabase
        .from("profiles")
        .select("id")
        .in("phone", phoneVariants(phone))
        .neq("id", me.id)
        .limit(1);
      if (taken && taken.length > 0) {
        return json({
          error: "Nomor ini sudah dipakai akun lain. Keluar lalu masuk lewat WhatsApp dengan nomor ini.",
          code: "PHONE_TAKEN",
        }, 409);
      }

      const { error: upErr } = await supabase
        .from("profiles")
        .update({
          phone,
          phone_verified: true,
          phone_verified_at: new Date().toISOString(),
        })
        .eq("id", me.id);
      if (upErr) return json({ error: "Gagal menyimpan nomor. Coba lagi." }, 500);

      return json({ ok: true, phone });
    }

    return json({ error: "Action tidak dikenal" }, 400);
  } catch (e) {
    console.error("phone-otp-login error", e);
    return json({ error: (e as Error)?.message || "Server error" }, 500);
  }
});