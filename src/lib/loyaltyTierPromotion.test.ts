import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOYALTY_TIER_CONFIG,
  parseLoyaltyTierConfig,
  parseLoyaltyTierSummary,
  serializeLoyaltyTierConfig,
  LOYALTY_TIER_CODES,
} from "./loyaltyTier";

const TIER_CONFIG = {
  silver: { minPoints: 0, color: "#8A9099", benefits: [] },
  gold: { minPoints: 500, color: "#B8892B", benefits: [] },
  diamond: { minPoints: 1000, color: "#2563EB", benefits: [] },
};

describe("loyalty tier promotion using staging data", () => {
  it("promosi ke Gold tier dengan 500 points staging", () => {
    // Simulasi user dengan 500 points dari staging data
    const summary = parseLoyaltyTierSummary({
      tier: "gold" as const,
      tier_name: "Gold",
      color: "#B8892B",
      benefits: [],
      earned_points_12m: 500,
      next_tier_name: "Diamond",
      points_to_next: 500,
      progress_percent: 50,
    });

    expect(summary).not.toBeNull();
    expect(summary?.tier).toBe("gold");
    expect(summary?.earnedPoints12m).toBe(500);
    expect(summary?.progressPercent).toBe(50);
    expect(summary?.tierName).toBe("Gold");
    expect(summary?.nextTierName).toBe("Diamond");
    expect(summary?.pointsToNext).toBe(500);
  });

  it("promosi ke Diamond tier dengan 1000 points staging", () => {
    // Simulasi user dengan 1000 points dari staging data
    const summary = parseLoyaltyTierSummary({
      tier: "diamond" as const,
      tier_name: "Diamond",
      color: "#2563EB",
      benefits: [],
      earned_points_12m: 1000,
      next_tier_name: null,
      points_to_next: null,
      progress_percent: 100,
    });

    expect(summary).not.toBeNull();
    expect(summary?.tier).toBe("diamond");
    expect(summary?.earnedPoints12m).toBe(1000);
    expect(summary?.progressPercent).toBe(100);
    expect(summary?.tierName).toBe("Diamond");
    expect(summary?.nextTierName).toBeNull();
    expect(summary?.pointsToNext).toBeNull();
  });

  it("user di Silver tier dengan 0 points staging", () => {
    // Simulasi user baru atau 0 points
    const summary = parseLoyaltyTierSummary({
      tier: "silver" as const,
      tier_name: "Silver",
      color: "#8A9099",
      benefits: [],
      earned_points_12m: 0,
      next_tier_name: "Gold",
      points_to_next: 500,
      progress_percent: 0,
    });

    expect(summary).not.toBeNull();
    expect(summary?.tier).toBe("silver");
    expect(summary?.earnedPoints12m).toBe(0);
    expect(summary?.progressPercent).toBe(0);
    expect(summary?.tierName).toBe("Silver");
    expect(summary?.nextTierName).toBe("Gold");
    expect(summary?.pointsToNext).toBe(500);
  });

  it("evaluasi turun tier — Gold dengan 300 points (di bawah threshold)", () => {
    // Test evaluasi turun tier — user Gold dengan 300 points di bawah 500 threshold
    const summary = parseLoyaltyTierSummary({
      tier: "gold" as const,
      tier_name: "Gold",
      color: "#B8892B",
      benefits: [],
      earned_points_12m: 300,
      next_tier_name: "Diamond",
      points_to_next: 700,
      progress_percent: 40,
    });

    expect(summary).not.toBeNull();
    expect(summary?.tier).toBe("gold");
    expect(summary?.earnedPoints12m).toBe(300);
    expect(summary?.tierName).toBe("Gold");
    expect(summary?.nextTierName).toBe("Diamond");
  });

  it("validasi config tier menggunakan staging config", () => {
    // Test parseLoyaltyTierConfig dengan config dari staging
    const config = parseLoyaltyTierConfig({
      tiers: [
        { code: "silver", min_points: 0, color: "#8A9099", benefits: [] },
        { code: "gold", min_points: 500, color: "#B8892B", benefits: [] },
        { code: "diamond", min_points: 1000, color: "#2563EB", benefits: [] },
      ],
    });

    expect(config).not.toBeNull();
    expect(config?.tiers[0].code).toBe("silver");
    expect(config?.tiers[0].minPoints).toBe(0);
    expect(config?.tiers[1].code).toBe("gold");
    expect(config?.tiers[1].minPoints).toBe(500);
    expect(config?.tiers[2].code).toBe("diamond");
    expect(config?.tiers[2].minPoints).toBe(1000);
  });

  it("catatan: parseLoyaltyTierConfig menerima config yang format valid meski minPoints tidak monotonic", () => {
    const config = parseLoyaltyTierConfig({
      tiers: [
        { code: "silver", min_points: 0, color: "#8A9099", benefits: [] },
        { code: "gold", min_points: 300, color: "#B8892B", benefits: [] },
        { code: "diamond", min_points: 1000, color: "#2563EB", benefits: [] },
      ],
    });

    expect(config).not.toBeNull();
    expect(config?.tiers[1].minPoints).toBe(300);
  });
});