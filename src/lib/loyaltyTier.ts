import type { Json } from "@/integrations/supabase/types";

export const LOYALTY_TIER_SETTING_KEY = "loyalty_tier_config";

export const LOYALTY_TIER_CODES = ["silver", "gold", "diamond"] as const;

export type LoyaltyTierCode = (typeof LOYALTY_TIER_CODES)[number];

export const LOYALTY_TIER_COLORS = ["#8A9099", "#B8892B", "#2563EB"] as const;

export interface LoyaltyTierConfigEntry {
  code: LoyaltyTierCode;
  minPoints: number;
  color: string;
  benefits: string[];
}

export interface LoyaltyTierConfig {
  tiers: LoyaltyTierConfigEntry[];
  /** Saldo poin yang membuat bar kartu akun Beranda terisi penuh. */
  balanceBarTarget: number;
}

export const DEFAULT_BALANCE_BAR_TARGET = 1000;
export const MAX_BALANCE_BAR_TARGET = 999999999;

export const isValidBalanceBarTarget = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= MAX_BALANCE_BAR_TARGET;

/** Persentase isi bar: saldo poin dibagi target, dibatasi 0–100 dengan satu desimal. */
export function pointsBarPercent(balance: number, target: number): number {
  if (!Number.isFinite(balance) || !isValidBalanceBarTarget(target)) return 0;
  return Math.round(Math.max(0, Math.min(100, (balance / target) * 100)) * 10) / 10;
}

export function parsePointsBarPercent(value: unknown): number | null {
  if (!isRecord(value) || typeof value.percent !== "number" || !Number.isFinite(value.percent)) return null;
  return Math.max(0, Math.min(100, value.percent));
}

export interface LoyaltyTierSummary {
  tier: LoyaltyTierCode;
  tierName: string;
  color: string;
  benefits: string[];
  earnedPoints12m: number;
  nextTierName: string | null;
  pointsToNext: number | null;
  progressPercent: number;
}

export const DEFAULT_LOYALTY_TIER_CONFIG: LoyaltyTierConfig = {
  tiers: [
    { code: "silver", minPoints: 0, color: "#8A9099", benefits: [] },
    { code: "gold", minPoints: 500, color: "#B8892B", benefits: [] },
    { code: "diamond", minPoints: 2000, color: "#2563EB", benefits: [] },
  ],
  balanceBarTarget: DEFAULT_BALANCE_BAR_TARGET,
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isTierCode = (value: unknown): value is LoyaltyTierCode =>
  LOYALTY_TIER_CODES.some((code) => code === value);

const isTierColor = (value: unknown): value is (typeof LOYALTY_TIER_COLORS)[number] =>
  LOYALTY_TIER_COLORS.some((color) => color === value);

export function parseLoyaltyTierConfig(value: unknown): LoyaltyTierConfig | null {
  if (!isRecord(value) || !Array.isArray(value.tiers) || value.tiers.length !== LOYALTY_TIER_CODES.length) {
    return null;
  }

  const tiers: LoyaltyTierConfigEntry[] = [];
  for (const [index, rawTier] of value.tiers.entries()) {
    if (!isRecord(rawTier)) return null;
    const code = LOYALTY_TIER_CODES[index];
    const minPoints = rawTier.min_points;
    const benefits = rawTier.benefits;
    if (
      rawTier.code !== code ||
      typeof minPoints !== "number" ||
      !Number.isInteger(minPoints) ||
      minPoints < 0 ||
      !isTierColor(rawTier.color) ||
      !Array.isArray(benefits) ||
      benefits.some((benefit) => typeof benefit !== "string")
    ) {
      return null;
    }
    tiers.push({
      code,
      minPoints,
      color: rawTier.color,
      benefits: benefits.filter((benefit): benefit is string => typeof benefit === "string"),
    });
  }

  if (tiers[0].minPoints !== 0 || tiers[1].minPoints < 1 || tiers[2].minPoints <= tiers[1].minPoints) {
    return null;
  }

  const rawTarget = value.balance_bar_target;
  if (rawTarget === undefined) return { tiers, balanceBarTarget: DEFAULT_BALANCE_BAR_TARGET };
  if (!isValidBalanceBarTarget(rawTarget)) return null;

  return { tiers, balanceBarTarget: rawTarget };
}

export function serializeLoyaltyTierConfig(config: LoyaltyTierConfig): Json {
  return {
    tiers: config.tiers.map(({ code, minPoints, color, benefits }) => ({
      code,
      min_points: minPoints,
      color,
      benefits,
    })),
    balance_bar_target: config.balanceBarTarget,
  };
}

export function parseLoyaltyTierSummary(value: unknown): LoyaltyTierSummary | null {
  if (!isRecord(value)) return null;
  const tier = value.tier;
  const tierName = value.tier_name;
  const color = value.color;
  const benefits = value.benefits;
  const earnedPoints12m = value.earned_points_12m;
  const nextTierName = value.next_tier_name;
  const pointsToNext = value.points_to_next;
  const progressPercent = value.progress_percent;

  if (
    !isTierCode(tier) ||
    typeof tierName !== "string" ||
    !isTierColor(color) ||
    !Array.isArray(benefits) ||
    benefits.some((benefit) => typeof benefit !== "string") ||
    typeof earnedPoints12m !== "number" ||
    !Number.isFinite(earnedPoints12m) ||
    (nextTierName !== null && typeof nextTierName !== "string") ||
    (pointsToNext !== null && typeof pointsToNext !== "number") ||
    typeof progressPercent !== "number" ||
    !Number.isFinite(progressPercent)
  ) {
    return null;
  }

  return {
    tier,
    tierName,
    color,
    benefits: benefits.filter((benefit): benefit is string => typeof benefit === "string"),
    earnedPoints12m: typeof earnedPoints12m === "number" && Number.isFinite(earnedPoints12m) ? earnedPoints12m : 0,
    nextTierName: nextTierName !== null && typeof nextTierName === "string" ? nextTierName : null,
    pointsToNext: typeof pointsToNext === "number" && Number.isFinite(pointsToNext) ? pointsToNext : null,
    progressPercent: typeof progressPercent === "number" && Number.isFinite(progressPercent) ? Math.max(0, Math.min(100, progressPercent)) : 0,
  };
}
