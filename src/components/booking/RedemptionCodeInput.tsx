import { useEffect, useMemo, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, Tag, Loader2, X, Percent, DollarSign, Ticket, BadgePercent, ArrowRight, AlertTriangle, RefreshCcw } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/i18n/LanguageContext";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import {
  isPromoEligible,
  checkMinPurchase,
  formatIDRShort,
  type SelectedServiceItem,
} from "@/lib/promoEligibility";

interface RedemptionData {
  id: string;
  redemption_code: string;
  discount_type: string;
  discount_value: number;
  /** Batas maksimal potongan (Rp) untuk diskon persentase. */
  max_discount_amount?: number | null;
  reward_name: string;
  expires_at: string;
  applicable_categories?: string[] | null;
  applicable_service_ids?: string[] | null;
  source?: "reward" | "promo" | "referral" | "referral_code";
  /** Mode reward untuk voucher promo: 'discount' (default) atau 'cashback'. */
  reward_mode?: "discount" | "cashback";
  /** Persentase cashback (jika reward_mode='cashback' & discount_type='percentage'). */
  cashback_max_amount?: number | null;
  cashback_validity_days?: number | null;
  /** Minimal transaksi (khusus voucher promo). */
  min_purchase?: number | null;
}

interface RedemptionCodeInputProps {
  userId: string | undefined;
  onRedemptionApplied: (redemption: RedemptionData | null) => void;
  appliedRedemption: RedemptionData | null;
  /** Kategori layanan yang dipilih user. */
  selectedServiceCategories?: string[];
  /** ID layanan spesifik yang dipilih user. */
  selectedServiceIds?: string[];
  /** Rincian layanan terpilih (id, kategori, harga, qty) untuk cek minimal transaksi. */
  selectedServiceItems?: SelectedServiceItem[];
}

/**
 * Voucher eligible jika tidak ada batasan sama sekali (kategori & layanan
 * spesifik kosong = "Semua Layanan"), atau jika minimal satu batasan cocok
 * dengan pilihan user. Jika user belum memilih apa-apa, anggap eligible
 * (final check terjadi saat apply).
 */
const isVoucherEligible = isPromoEligible;

/** Item signature untuk dependency effect. */
const itemsSig = (items: SelectedServiceItem[]) =>
  items
    .map((i) => `${i.id}:${i.qty ?? 1}:${i.price}`)
    .sort()
    .join("|");

const RedemptionCodeInput = ({
  userId,
  onRedemptionApplied,
  appliedRedemption,
  selectedServiceCategories = [],
  selectedServiceIds = [],
  selectedServiceItems = [],
}: RedemptionCodeInputProps) => {
  const [code, setCode] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [availableCodes, setAvailableCodes] = useState<RedemptionData[]>([]);
  const [ineligibleCodes, setIneligibleCodes] = useState<RedemptionData[]>([]);
  const [loadingCodes, setLoadingCodes] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [showManualInput, setShowManualInput] = useState(false);
  const [autoLoaded, setAutoLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const autoAppliedIdRef = useRef<string | null>(null);
  const { t } = useLanguage();

  const fetchAllCodes = async (): Promise<{ codes: RedemptionData[]; errors: string[] }> => {
    if (!userId) return { codes: [], errors: [] };
    const errors: string[] = [];

    // Fetch 3 sources in parallel — independent so one failure doesn't kill the others.
    const [rwdRes, pcRes, refRes] = await Promise.allSettled([
      supabase
        .from("reward_redemptions")
        .select("id, redemption_code, expires_at, status, reward_id")
        .eq("user_id", userId)
        .eq("status", "active")
        .gt("expires_at", new Date().toISOString())
        .order("expires_at", { ascending: true }),
      supabase
        .from("promo_claims")
        .select("id, voucher_code, expires_at, status, promo_id, claimed_at")
        .eq("user_id", userId)
        .eq("status", "active")
        .order("claimed_at", { ascending: false }),
      supabase
        .from("referral_vouchers")
        .select("id, code, amount, expires_at, status")
        .eq("user_id", userId)
        .eq("status", "active")
        .gt("expires_at", new Date().toISOString())
        .order("expires_at", { ascending: true }),
    ]);

    // --- Rewards ---
    let rewardCodes: RedemptionData[] = [];
    if (rwdRes.status === "fulfilled" && !rwdRes.value.error) {
      const rows = (rwdRes.value.data as any[]) || [];
      const ids = Array.from(new Set(rows.map((r) => r.reward_id).filter(Boolean)));
      let rewardsMap = new Map<string, any>();
      if (ids.length > 0) {
        const { data: rData, error: rErr } = await supabase
          .from("rewards")
          .select("id, name, discount_type, discount_value, applicable_categories, applicable_service_ids")
          .in("id", ids);
        if (rErr) errors.push(`rewards: ${rErr.message}`);
        (rData || []).forEach((p: any) => rewardsMap.set(p.id, p));
      }
      rewardCodes = rows.map((r) => {
        const rw = rewardsMap.get(r.reward_id) ?? {};
        return {
          id: r.id,
          redemption_code: r.redemption_code,
          discount_type: rw.discount_type ?? "percentage",
          discount_value: rw.discount_value ?? 0,
          reward_name: rw.name ?? "Reward",
          expires_at: r.expires_at,
          applicable_categories: rw.applicable_categories ?? [],
          applicable_service_ids: rw.applicable_service_ids ?? [],
          source: "reward" as const,
        };
      });
    } else if (rwdRes.status === "fulfilled") {
      errors.push(`reward_redemptions: ${rwdRes.value.error?.message}`);
    } else {
      errors.push(`reward_redemptions: ${(rwdRes.reason as Error)?.message}`);
    }

    // --- Promo claims (fetch promos separately to avoid nested-join RLS pitfalls) ---
    let promoCodes: RedemptionData[] = [];
    if (pcRes.status === "fulfilled" && !pcRes.value.error) {
      const rows = ((pcRes.value.data as any[]) || []).filter(
        (r) => !r.expires_at || new Date(r.expires_at) > new Date(),
      );
      const ids = Array.from(new Set(rows.map((r) => r.promo_id).filter(Boolean)));
      let promosMap = new Map<string, any>();
      if (ids.length > 0) {
        const { data: pData, error: pErr } = await supabase
          .from("promos")
          .select("id, title, discount_type, discount_value, applicable_categories, applicable_service_ids, reward_mode, cashback_max_amount, cashback_validity_days, min_purchase, is_active")
          .in("id", ids);
        if (pErr) errors.push(`promos: ${pErr.message}`);
        (pData || []).forEach((p: any) => promosMap.set(p.id, p));
      }
      promoCodes = rows
        .map((r) => {
          const p = promosMap.get(r.promo_id);
          if (!p) return null;
          return {
            id: r.id,
            redemption_code: r.voucher_code,
            discount_type: p.discount_type ?? "percentage",
            discount_value: p.discount_value ?? 0,
            reward_name: p.title ?? "Voucher",
            expires_at: r.expires_at ?? new Date(Date.now() + 365 * 86400000).toISOString(),
            applicable_categories: p.applicable_categories ?? [],
            applicable_service_ids: p.applicable_service_ids ?? [],
            source: "promo" as const,
            reward_mode: (p.reward_mode ?? "discount") as "discount" | "cashback",
            cashback_max_amount: p.cashback_max_amount ?? null,
            cashback_validity_days: p.cashback_validity_days ?? null,
            min_purchase: Number(p.min_purchase || 0),
          } as RedemptionData;
        })
        .filter(Boolean) as RedemptionData[];

      if (rows.length > 0 && promoCodes.length === 0) {
        console.warn(
          `[RedemptionCodeInput] ${rows.length} promo_claims found but 0 mapped to visible promos — RLS may be hiding promos`,
        );
      }
    } else if (pcRes.status === "fulfilled") {
      errors.push(`promo_claims: ${pcRes.value.error?.message}`);
    } else {
      errors.push(`promo_claims: ${(pcRes.reason as Error)?.message}`);
    }

    // --- Referral vouchers ---
    let referralCodes: RedemptionData[] = [];
    if (refRes.status === "fulfilled" && !refRes.value.error) {
      referralCodes = ((refRes.value.data as any[]) || []).map((r: any) => ({
        id: r.id,
        redemption_code: r.code,
        discount_type: "fixed",
        discount_value: Number(r.amount) || 0,
        reward_name: "Voucher Referral",
        expires_at: r.expires_at,
        applicable_categories: [],
        applicable_service_ids: [],
        source: "referral" as const,
      }));
    } else if (refRes.status === "fulfilled") {
      errors.push(`referral_vouchers: ${refRes.value.error?.message}`);
    } else {
      errors.push(`referral_vouchers: ${(refRes.reason as Error)?.message}`);
    }

    return { codes: [...rewardCodes, ...promoCodes, ...referralCodes], errors };
  };

  const loadAvailableCodes = async () => {
    if (!userId) { toast.error(t.booking.signInForCodes); return; }
    setLoadingCodes(true);
    setLoadError(null);
    try {
      const { codes, errors } = await fetchAllCodes();
      if (errors.length > 0) {
        console.error("[RedemptionCodeInput] partial load errors:", errors);
        setLoadError(errors.join("; "));
      }
      const eligible = codes.filter((c) => passesAll(c));
      const ineligible = codes.filter(
        (c) => !eligible.some((e) => e.id === c.id),
      );
      setAvailableCodes(eligible);
      setIneligibleCodes(ineligible);
      setHasLoadedOnce(true);
    } catch (err) {
      console.error("Load codes error:", err);
      setLoadError(String((err as Error)?.message || err));
      toast.error(t.booking.failedValidate);
    } finally {
      setLoadingCodes(false);
    }
  };

  // Stable signature for the selected service deps
  const selSig = useMemo(
    () =>
      `${[...selectedServiceCategories].sort().join(",")}|${[...selectedServiceIds].sort().join(",")}|${itemsSig(selectedServiceItems)}`,
    [selectedServiceCategories, selectedServiceIds, selectedServiceItems],
  );

  /** Cek minimal transaksi terhadap layanan yang tercakup promo. */
  const minCheck = (v: RedemptionData) =>
    checkMinPurchase(
      v.min_purchase,
      v.applicable_categories,
      v.applicable_service_ids,
      selectedServiceItems,
    );

  /** Scope + minimal transaksi harus lolos keduanya. */
  const passesAll = (v: RedemptionData) =>
    isVoucherEligible(
      v.applicable_categories,
      v.applicable_service_ids,
      selectedServiceCategories,
      selectedServiceIds,
    ) && minCheck(v).ok;

  /** Alasan singkat kenapa voucher belum bisa dipakai. */
  const ineligibleReason = (v: RedemptionData) => {
    const mc = minCheck(v);
    if (!mc.ok) {
      return `Minimal transaksi ${formatIDRShort(mc.min)} — kurang ${formatIDRShort(mc.shortfall)}`;
    }
    const cats = v.applicable_categories ?? [];
    const svcs = v.applicable_service_ids ?? [];
    if (svcs.length > 0) return `Hanya berlaku untuk ${svcs.length} layanan tertentu`;
    if (cats.length > 0) return `Berlaku: ${cats.join(", ")}`;
    return "Tidak berlaku untuk layanan ini";
  };

  // Score voucher: prefer specific-service match > category match > generic; tie-break by larger value
  const scoreVoucher = (v: RedemptionData) => {
    const svcs = v.applicable_service_ids ?? [];
    const cats = v.applicable_categories ?? [];
    const specificMatch = svcs.length > 0 && selectedServiceIds.some((id) => svcs.includes(id));
    // Kategori hanya dipakai bila promo TIDAK dibatasi per layanan.
    const catMatch =
      svcs.length === 0 && cats.length > 0 && selectedServiceCategories.some((c) => cats.includes(c));
    let base = 0;
    if (specificMatch) base = 300;
    else if (catMatch) base = 200;
    else if (svcs.length === 0 && cats.length === 0) base = 100;
    // Normalize discount weight
    const dv = v.discount_type === "percentage" ? v.discount_value : v.discount_value / 1000;
    return base + dv;
  };

  // Auto-load eligible vouchers and auto-apply best one when service selection changes
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (!userId) return;
      try {
        const { codes, errors } = await fetchAllCodes();
        if (cancelled) return;
        if (errors.length > 0) {
          console.warn("[RedemptionCodeInput] partial auto-load errors:", errors);
          setLoadError(errors.join("; "));
        } else {
          setLoadError(null);
        }
        const eligible = codes.filter((c) => passesAll(c));
        const ineligible = codes.filter(
          (c) => !eligible.some((e) => e.id === c.id),
        );
        setAvailableCodes(eligible);
        setIneligibleCodes(ineligible);
        setAutoLoaded(true);
        setHasLoadedOnce(true);

        // If an applied voucher is no longer eligible (scope / minimal transaksi), drop it
        if (appliedRedemption && !passesAll(appliedRedemption)) {
          const mc = minCheck(appliedRedemption);
          onRedemptionApplied(null);
          autoAppliedIdRef.current = null;
          toast.info(
            mc.ok
              ? "Voucher dilepas: tidak berlaku untuk layanan yang dipilih."
              : `Voucher dilepas: minimal transaksi ${formatIDRShort(mc.min)} belum terpenuhi.`,
          );
        }

        // Auto-apply best voucher if:
        // - nothing applied yet, OR
        // - the currently applied voucher was auto-applied (so we can switch to a better one)
        const canAutoSwitch = !appliedRedemption || autoAppliedIdRef.current === appliedRedemption.id;
        if (canAutoSwitch && eligible.length > 0) {
          // If user hasn't selected services yet, only auto-apply generic vouchers
          // (no category/service restriction) to avoid premature mismatch.
          const hasSelection =
            selectedServiceIds.length > 0 || selectedServiceCategories.length > 0;
          const pool = hasSelection
            ? eligible
            : eligible.filter(
                (v) =>
                  (v.applicable_categories ?? []).length === 0 &&
                  (v.applicable_service_ids ?? []).length === 0,
              );
          if (pool.length > 0) {
            const best = [...pool].sort((a, b) => scoreVoucher(b) - scoreVoucher(a))[0];
            if (best && best.id !== appliedRedemption?.id) {
              onRedemptionApplied(best);
              autoAppliedIdRef.current = best.id;
            }
          }
        }
      } catch (err) {
        console.error("Auto load codes error:", err);
      }
    };
    run();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, selSig]);

  // Realtime: refresh vouchers when promo_claims / reward_redemptions change
  useEffect(() => {
    if (!userId) return;
    const ch = supabase
      .channel(`vouchers-${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "promo_claims", filter: `user_id=eq.${userId}` },
        () => loadAvailableCodes(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "reward_redemptions", filter: `user_id=eq.${userId}` },
        () => loadAvailableCodes(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const applyFromList = (r: RedemptionData) => {
    if (!isVoucherEligible(r.applicable_categories, r.applicable_service_ids, selectedServiceCategories, selectedServiceIds)) {
      toast.error("Voucher ini tidak berlaku untuk layanan yang dipilih.");
      return;
    }
    const mc = minCheck(r);
    if (!mc.ok) {
      toast.error(
        `Minimal transaksi ${formatIDRShort(mc.min)} — kurang ${formatIDRShort(mc.shortfall)}.`,
      );
      return;
    }
    setCode(r.redemption_code);
    onRedemptionApplied(r);
    setPopoverOpen(false);
    toast.success(`${t.booking.codeApplied}: ${r.reward_name}`);
  };

  /** Subtotal layanan terpilih (untuk cek minimal transaksi kode undangan). */
  const selectedSubtotal = useMemo(
    () => selectedServiceItems.reduce((sum, i) => sum + (i.price || 0) * (i.qty ?? 1), 0),
    [selectedServiceItems],
  );

  const REFERRAL_ERRORS: Record<string, string> = {
    not_found: "Kode undangan tidak ditemukan.",
    own_code: "Anda tidak bisa memakai kode undangan sendiri.",
    already_referred: "Akun Anda sudah pernah memakai kode undangan.",
    program_inactive: "Program referral sedang tidak aktif.",
    referee_discount_disabled: "Diskon kode undangan sedang tidak tersedia.",
    referrer_inactive: "Kode undangan ini sedang tidak berlaku.",
    not_authenticated: "Silakan masuk terlebih dahulu.",
  };

  /**
   * Coba kode sebagai kode undangan (referral code milik user lain).
   * Return true bila kode dikenali (berhasil atau ditolak dengan pesan jelas).
   */
  const tryReferralCode = async (upper: string): Promise<boolean> => {
    const { data, error } = await supabase.rpc("validate_referral_code_for_checkout", {
      _code: upper,
      _subtotal: selectedSubtotal,
    });
    if (error) {
      console.error("Referral code validation error:", error);
      return false;
    }
    const r = (data ?? {}) as {
      valid?: boolean;
      error?: string;
      discount_type?: string;
      discount_value?: number;
      discount_amount?: number;
      min_purchase?: number;
    };
    if (!r.valid) {
      if (r.error === "min_purchase") {
        toast.error(`Minimal transaksi ${formatIDRShort(Number(r.min_purchase) || 0)} untuk memakai kode undangan ini.`);
        return true;
      }
      if (r.error === "not_found") return false;
      toast.error(REFERRAL_ERRORS[r.error ?? ""] ?? "Kode undangan tidak bisa dipakai.");
      return true;
    }
    onRedemptionApplied({
      id: `referral_code:${upper}`,
      redemption_code: upper,
      discount_type: r.discount_type === "fixed" ? "fixed" : "percentage",
      discount_value: Number(r.discount_value) || 0,
      max_discount_amount: (() => {
        if (r.discount_type === "fixed") return null;
        const raw = Math.round((selectedSubtotal * (Number(r.discount_value) || 0)) / 100);
        const amt = Number(r.discount_amount) || 0;
        return amt > 0 && amt < raw ? amt : null;
      })(),
      reward_name: "Diskon Kode Undangan",
      expires_at: new Date(Date.now() + 365 * 86400000).toISOString(),
      applicable_categories: [],
      applicable_service_ids: [],
      source: "referral_code",
    });
    toast.success(`${t.booking.codeApplied}: Diskon Kode Undangan`);
    return true;
  };

  const validateCode = async () => {
    if (!code.trim()) { toast.error(t.booking.enterCode); return; }
    if (!userId) { toast.error(t.booking.signInForCodes); return; }

    setIsValidating(true);

    try {
      const upper = code.trim().toUpperCase();

      // Try reward_redemptions first
      const { data: redemption, error } = await supabase
        .from("reward_redemptions")
        .select(`id, redemption_code, expires_at, status, user_id, rewards (name, discount_type, discount_value, applicable_categories, applicable_service_ids)`)
        .eq("redemption_code", upper)
        .eq("user_id", userId)
        .eq("status", "active")
        .maybeSingle();

      if (error) { console.error("Redemption lookup error:", error); toast.error(t.booking.failedValidate); return; }

      if (redemption) {
        if (new Date(redemption.expires_at) < new Date()) { toast.error(t.booking.expiredCode); return; }
        const reward = redemption.rewards as { name: string; discount_type: string; discount_value: number; applicable_categories?: string[]; applicable_service_ids?: string[] } | null;
        if (!reward) { toast.error(t.booking.rewardNotFound); return; }
        if (!isVoucherEligible(reward.applicable_categories, reward.applicable_service_ids, selectedServiceCategories, selectedServiceIds)) {
          toast.error("Voucher hanya berlaku untuk layanan kategori tertentu yang tidak Anda pilih.");
          return;
        }
        onRedemptionApplied({
          id: redemption.id,
          redemption_code: redemption.redemption_code,
          discount_type: reward.discount_type,
          discount_value: reward.discount_value,
          reward_name: reward.name,
          expires_at: redemption.expires_at,
          applicable_categories: reward.applicable_categories ?? [],
          applicable_service_ids: reward.applicable_service_ids ?? [],
          source: "reward",
        });
        toast.success(`${t.booking.codeApplied}: ${reward.name}`);
        return;
      }

      // Fallback: try promo_claims voucher code
      const { data: claim, error: cErr } = await supabase
        .from("promo_claims")
        .select(`id, voucher_code, expires_at, status, promos (title, discount_type, discount_value, applicable_categories, applicable_service_ids, reward_mode, cashback_max_amount, cashback_validity_days, min_purchase)`)
        .eq("voucher_code", upper)
        .eq("user_id", userId)
        .eq("status", "active")
        .maybeSingle();

      if (cErr) { console.error("Promo claim lookup error:", cErr); toast.error(t.booking.failedValidate); return; }
      if (!claim) {
        // Fallback ke voucher referral (REFV-...)
        const { data: refV, error: refVErr } = await supabase
          .from("referral_vouchers")
          .select("id, code, amount, expires_at, status")
          .eq("code", upper)
          .eq("user_id", userId)
          .eq("status", "active")
          .maybeSingle();
        if (refVErr) { console.error("Referral voucher lookup error:", refVErr); toast.error(t.booking.failedValidate); return; }
        if (!refV) {
          // Fallback terakhir: kode undangan (referral code) milik user lain.
          const handled = await tryReferralCode(upper);
          if (!handled) toast.error(t.booking.invalidCode);
          return;
        }
        if (refV.expires_at && new Date(refV.expires_at) < new Date()) { toast.error(t.booking.expiredCode); return; }
        onRedemptionApplied({
          id: refV.id,
          redemption_code: refV.code,
          discount_type: "fixed",
          discount_value: Number(refV.amount) || 0,
          reward_name: "Voucher Referral",
          expires_at: refV.expires_at,
          applicable_categories: [],
          applicable_service_ids: [],
          source: "referral",
        });
        toast.success(`${t.booking.codeApplied}: Voucher Referral`);
        return;
      }
      if (claim.expires_at && new Date(claim.expires_at) < new Date()) { toast.error(t.booking.expiredCode); return; }
      const promo = claim.promos as { title: string; discount_type: string; discount_value: number; applicable_categories?: string[]; applicable_service_ids?: string[]; reward_mode?: string; cashback_max_amount?: number | null; cashback_validity_days?: number | null; min_purchase?: number | null } | null;
      if (!promo) { toast.error(t.booking.rewardNotFound); return; }
      if (!isVoucherEligible(promo.applicable_categories, promo.applicable_service_ids, selectedServiceCategories, selectedServiceIds)) {
        toast.error("Voucher ini tidak berlaku untuk layanan yang dipilih.");
        return;
      }
      {
        const mc = checkMinPurchase(
          (promo as any).min_purchase,
          promo.applicable_categories,
          promo.applicable_service_ids,
          selectedServiceItems,
        );
        if (!mc.ok) {
          toast.error(
            `Minimal transaksi ${formatIDRShort(mc.min)} — kurang ${formatIDRShort(mc.shortfall)}.`,
          );
          return;
        }
      }
      onRedemptionApplied({
        id: claim.id,
        redemption_code: claim.voucher_code,
        discount_type: promo.discount_type,
        discount_value: promo.discount_value,
        reward_name: promo.title,
        expires_at: claim.expires_at ?? new Date(Date.now() + 365 * 86400000).toISOString(),
        applicable_categories: promo.applicable_categories ?? [],
        applicable_service_ids: promo.applicable_service_ids ?? [],
        source: "promo",
        reward_mode: (promo.reward_mode ?? "discount") as "discount" | "cashback",
        min_purchase: Number((promo as any).min_purchase || 0),
        cashback_max_amount: promo.cashback_max_amount ?? null,
        cashback_validity_days: promo.cashback_validity_days ?? null,
      });
      toast.success(`${t.booking.codeApplied}: ${promo.title}`);
    } catch (err) {
      console.error("Validation error:", err);
      toast.error(t.booking.failedValidate);
    } finally {
      setIsValidating(false);
    }
  };

  const removeCode = () => {
    setCode("");
    autoAppliedIdRef.current = null;
    onRedemptionApplied(null);
    toast.info(t.booking.codeRemoved);
  };

  const bestRecommendation = useMemo(() => {
    if (availableCodes.length === 0) return null;
    return [...availableCodes].sort((a, b) => scoreVoucher(b) - scoreVoucher(a))[0];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availableCodes, selSig]);

  const formatDiscount = (r: RedemptionData) =>
    r.discount_type === "percentage"
      ? `${r.discount_value}% potongan`
      : `Potongan Rp ${r.discount_value.toLocaleString("id-ID")}`;

  return (
    <Card className="shadow-lg">
      <CardContent className="pt-4">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-medium">{t.booking.redemptionCode}</p>
          {appliedRedemption && (
            <Badge variant="default" className="bg-accent text-primary-foreground">
              <Check className="h-3 w-3 mr-1" /> {t.common.applied}
            </Badge>
          )}
        </div>
        {appliedRedemption ? (
          <div className="p-4 bg-accent/10 rounded-lg border border-accent/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-accent/20">
                  {appliedRedemption.discount_type === "percentage" ? <Percent className="h-5 w-5 text-accent" /> : <DollarSign className="h-5 w-5 text-accent" />}
                </div>
                <div>
                  <p className="font-semibold text-accent inline-flex items-center gap-1.5">
                    {appliedRedemption.reward_name}
                    {appliedRedemption.reward_mode === "cashback" && (
                      <Badge variant="secondary" className="text-caption">Cashback</Badge>
                    )}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Kode: {appliedRedemption.redemption_code} •{" "}
                    {appliedRedemption.discount_type === "percentage"
                      ? appliedRedemption.reward_mode === "cashback"
                        ? ` Cashback ${appliedRedemption.discount_value}% ke saldo`
                        : ` ${appliedRedemption.discount_value}% potongan`
                      : appliedRedemption.reward_mode === "cashback"
                        ? ` Cashback Rp ${Number(appliedRedemption.discount_value).toLocaleString("id-ID")} ke saldo`
                        : ` Potongan Rp ${Number(appliedRedemption.discount_value).toLocaleString("id-ID")}`}
                  </p>
                  {appliedRedemption.reward_mode === "cashback" && (
                    <p className="text-small text-muted-foreground mt-0.5">
                      Tidak memotong harga sekarang — masuk ke Saldo Cashback setelah servis selesai.
                    </p>
                  )}
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={removeCode}><X className="h-4 w-4" /></Button>
            </div>
          </div>
        ) : bestRecommendation && !showManualInput ? (
          <div className="space-y-2">
            <div className="flex items-center gap-3 p-4 rounded-2xl border border-border bg-background shadow-sm">
              <div className="h-11 w-11 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <BadgePercent className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm leading-snug truncate">{bestRecommendation.reward_name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">Promo terbaik untukmu</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full px-5"
                onClick={() => {
                  onRedemptionApplied(bestRecommendation);
                  autoAppliedIdRef.current = bestRecommendation.id;
                  toast.success(`${t.booking.codeApplied}: ${bestRecommendation.reward_name}`);
                }}
              >
                Pakai
              </Button>
            </div>
            <button
              type="button"
              onClick={() => { setPopoverOpen(true); setShowManualInput(true); }}
              className="w-full flex items-center justify-between p-3 rounded-xl text-sm font-semibold text-primary hover:bg-primary/5 transition-colors"
            >
              <span>Cek promo lainnya</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Always-visible "Voucher Saya" CTA */}
            <Popover open={popoverOpen} onOpenChange={(o) => { setPopoverOpen(o); if (o) loadAvailableCodes(); }}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="w-full flex items-center justify-between p-3 rounded-xl border border-border bg-background hover:border-primary/40 hover:bg-primary/5 transition-colors"
                >
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <Ticket className="h-4 w-4 text-primary" />
                    Voucher Saya
                    <Badge variant="secondary" className="text-caption tabular-nums">
                      {availableCodes.length + ineligibleCodes.length}
                    </Badge>
                  </span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-80 p-0">
                <div className="p-3 border-b border-border">
                  <p className="text-sm font-semibold flex items-center gap-2">
                    <Ticket className="h-4 w-4 text-primary" /> Voucher Tersedia
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">Klik untuk langsung pakai</p>
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {loadingCodes ? (
                    <div className="p-6 flex justify-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
                  ) : availableCodes.length === 0 && ineligibleCodes.length === 0 ? (
                    <div className="p-6 text-center text-xs text-muted-foreground space-y-2">
                      <p>Belum ada voucher aktif.</p>
                      <Link
                        to="/promo"
                        className="inline-flex items-center gap-1 text-primary font-semibold hover:underline"
                        onClick={() => setPopoverOpen(false)}
                      >
                        Lihat promo aktif <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  ) : (
                    <ul className="divide-y divide-border">
                      {availableCodes.map((r) => (
                        <li key={r.id}>
                          <button
                            type="button"
                            onClick={() => applyFromList(r)}
                            className="w-full text-left p-3 hover:bg-accent/50 transition-colors flex items-center gap-3"
                          >
                            <div className="p-2 rounded-full bg-primary/10 shrink-0">
                              {r.discount_type === "percentage"
                                ? <Percent className="h-4 w-4 text-primary" />
                                : <DollarSign className="h-4 w-4 text-primary" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold truncate inline-flex items-center gap-1.5">
                                {r.reward_name}
                                {r.reward_mode === "cashback" && (
                                  <Badge variant="secondary" className="text-caption">Cashback</Badge>
                                )}
                              </p>
                              <p className="text-small text-muted-foreground font-mono truncate">{r.redemption_code}</p>
                              <p className="text-caption text-muted-foreground">
                                {formatDiscount(r)}
                                {" • exp "}{new Date(r.expires_at).toLocaleDateString("id-ID", { day: "2-digit", month: "short" })}
                              </p>
                            </div>
                            <Check className="h-4 w-4 text-primary opacity-60" />
                          </button>
                        </li>
                      ))}
                      {ineligibleCodes.length > 0 && (
                        <li className="px-3 pt-2 pb-1 text-caption uppercase tracking-wider text-muted-foreground">
                          Belum memenuhi syarat
                        </li>
                      )}
                      {ineligibleCodes.map((r) => (
                        <li key={r.id} className="opacity-60">
                          <div className="w-full text-left p-3 flex items-center gap-3">
                            <div className="p-2 rounded-full bg-muted shrink-0">
                              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{r.reward_name}</p>
                              <p className="text-small text-muted-foreground font-mono truncate">{r.redemption_code}</p>
                              <p className="text-caption text-muted-foreground">
                                {ineligibleReason(r)}
                              </p>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </PopoverContent>
            </Popover>

            {loadError && (
              <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-destructive/5 border border-destructive/20 text-small text-destructive">
                <span className="flex items-center gap-1.5 truncate">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  Gagal memuat voucher
                </span>
                <button
                  type="button"
                  onClick={loadAvailableCodes}
                  className="inline-flex items-center gap-1 font-semibold hover:underline shrink-0"
                >
                  <RefreshCcw className="h-3 w-3" /> Coba lagi
                </button>
              </div>
            )}

            <div className="flex gap-2">
            <div className="flex-1">
              <Label htmlFor="redemptionCode" className="sr-only">{t.booking.redemptionCode}</Label>
              <div className="relative">
                <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="redemptionCode"
                  placeholder="Masukkan kode"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className="pl-9 uppercase"
                  maxLength={20}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); validateCode(); } }}
                />
              </div>
            </div>
              <Button onClick={validateCode} disabled={isValidating || !code.trim()}>
                {isValidating ? (<><Loader2 className="h-4 w-4 mr-2 animate-spin" />{t.booking.validating}</>) : t.common.apply}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default RedemptionCodeInput;
