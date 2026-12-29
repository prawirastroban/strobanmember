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

      // Cari akun: semua profil aktif (belum digabung) yang nomornya sama,
      // apa pun cara daftarnya (WA, Google, email lama). Pilih yang datanya
      // paling banyak (booking + SPK + kendaraan); kalau seri, akun non-WA
      // (Google/email) lalu yang paling lama. Keputusan Pram 8 Des: OTP WA
      // yang benar langsung masuk ke akun Google yang nomornya sama.
      const newEmail = `${phone}@${PHONE_EMAIL_DOMAIN}`;
      const legacyEmail = `${phone}@${LEGACY_DOMAIN}`;
      const matches = (u: any) => {
        const e = (u?.email || "").toLowerCase();
        return e === newEmail || e === legacyEmail;
      };
      const countRows = async (table: string, col: string, id: string) => {
        const { count } = await supabase.from(table).select("id", { count: "exact", head: true }).eq(col, id);
        return count ?? 0;
      };
      const findUser = async (): Promise<any | null> => {
        const { data: profs } = await supabase
          .from("profiles")
          .select("id, created_at")
          .in("phone", phoneVariants(phone))
          .is("merged_into", null)
          .limit(10);
        const cands: { user: any; score: number; created: string; phoneAcct: boolean }[] = [];
        for (const p of profs || []) {
          const { data } = await supabase.auth.admin.getUserById(p.id);
          const u = data?.user;
          if (!u?.email) continue;
          const score = (await countRows("bookings", "user_id", u.id))
            + (await countRows("spk_orders", "customer_id", u.id))
            + (await countRows("vehicles", "user_id", u.id));
          cands.push({ user: u, score, created: String(p.created_at ?? ""), phoneAcct: isPhoneEmail(u.email) });
        }
        if (cands.length) {
          cands.sort((a, b) =>
            b.score - a.score
            || Number(a.phoneAcct) - Number(b.phoneAcct)
            || a.created.localeCompare(b.created));
          const best = cands[0];
          // Akun WA kosong (tanpa data) yang kalah = akun dobel buatan alur lama:
          // tandai digabung ke akun terpilih supaya tidak muncul lagi.
          for (const c of cands.slice(1)) {
            if (!c.phoneAcct || c.score > 0) continue;
            const { data: lost } = await supabase.from("profiles").select("phone").eq("id", c.user.id).maybeSingle();
            await supabase.from("account_merges").insert({
              primary_id: best.user.id, secondary_id: c.user.id, phone, old_phone: lost?.phone ?? null,
            });
            await supabase.from("profiles")
              .update({ merged_into: best.user.id, merged_at: new Date().toISOString() })
              .eq("id", c.user.id);
          }
          return best.user;
        }
        // Cadangan: akun WA yang profilnya belum punya nomor.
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
      // Kembali ke origin pemanggil hanya bila cocok persis dengan allowlist; selain itu ke SITE_URL.
      const reqOrigin = String(body?.origin || req.headers.get("origin") || "");
      const ALLOWED_ORIGINS = new Set([
        "https://bengkelstroban.com",
        "https://www.bengkelstroban.com",
        "https://strobanmember.lovable.app",
        "http://127.0.0.1:8081",
        "http://localhost:8081",
      ]);
      const LOVABLE_PREVIEW = /^https:\/\/(id-preview[a-z0-9-]*--b619a7db-c469-4218-9af2-5982392d5c82\.lovable\.app|b619a7db-c469-4218-9af2-5982392d5c82\.lovableproject\.com)$/;
      const baseUrl = ALLOWED_ORIGINS.has(reqOrigin) || LOVABLE_PREVIEW.test(reqOrigin) ? reqOrigin : siteUrl;
      const { data: linkData, error: linkErr } = await supabase.auth.admin.generateLink({
        type: "magiclink",
        email: user.email!,
        options: { redirectTo: `${baseUrl}/auth/callback` },
      });
      if (linkErr || !linkData?.properties?.action_link) {
        return json({ error: linkErr?.message || "Gagal membuat sesi" }, 500);
      }

      return json({
        ok: true,
        action_link: linkData.properties.action_link,
        token_hash: linkData.properties.hashed_token,
      });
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

      // Nomor sudah dipakai akun lain (belum digabung)?
      // - akun WA kosong (tanpa booking/SPK/kendaraan) → gabungkan ke akun ini.
      // - akun yang punya data → tolak, biar CS yang menggabungkan.
      const { data: holders } = await supabase
        .from("profiles")
        .select("id, phone")
        .in("phone", phoneVariants(phone))
        .is("merged_into", null)
        .neq("id", me.id)
        .limit(10);
      for (const h of holders || []) {
        const { data: hu } = await supabase.auth.admin.getUserById(h.id);
        const cnt = async (t: string, c: string) =>
          (await supabase.from(t).select("id", { count: "exact", head: true }).eq(c, h.id)).count ?? 0;
        const score = (await cnt("bookings", "user_id")) + (await cnt("spk_orders", "customer_id")) + (await cnt("vehicles", "user_id"));
        if (!isPhoneEmail(hu?.user?.email || "") || score > 0) {
          return json({
            error: "Nomor ini sudah dipakai akun lain yang punya data. Hubungi CS untuk menggabungkan akun.",
            code: "PHONE_TAKEN",
          }, 409);
        }
      }
      for (const h of holders || []) {
        await supabase.from("account_merges").insert({ primary_id: me.id, secondary_id: h.id, phone, old_phone: h.phone ?? null });
        await supabase.from("profiles")
          .update({ merged_into: me.id, merged_at: new Date().toISOString() })
          .eq("id", h.id);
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