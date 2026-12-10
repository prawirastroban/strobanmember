import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOYALTY_TIER_CONFIG,
  parseLoyaltyTierConfig,
  parseLoyaltyTierSummary,
  serializeLoyaltyTierConfig,
} from "./loyaltyTier";

describe("loyalty tier data", () => {
  it("round-trips the editable tier settings", () => {
    const config = parseLoyaltyTierConfig(serializeLoyaltyTierConfig(DEFAULT_LOYALTY_TIER_CONFIG));

    expect(config).toEqual(DEFAULT_LOYALTY_TIER_CONFIG);
  });

  it("rejects thresholds that overlap or colors outside the tier palette", () => {
    const invalidThresholds = serializeLoyaltyTierConfig({
      tiers: [
        DEFAULT_LOYALTY_TIER_CONFIG.tiers[0],
        { ...DEFAULT_LOYALTY_TIER_CONFIG.tiers[1], minPoints: 2000 },
        { ...DEFAULT_LOYALTY_TIER_CONFIG.tiers[2], minPoints: 2000 },
      ],
    });
    const invalidColor = serializeLoyaltyTierConfig({
      tiers: [
        { ...DEFAULT_LOYALTY_TIER_CONFIG.tiers[0], color: "#FFFFFF" },
        DEFAULT_LOYALTY_TIER_CONFIG.tiers[1],
        DEFAULT_LOYALTY_TIER_CONFIG.tiers[2],
      ],
    });

    expect(parseLoyaltyTierConfig(invalidThresholds)).toBeNull();
    expect(parseLoyaltyTierConfig(invalidColor)).toBeNull();
  });

  it("rejects malformed server responses and clamps progress", () => {
    expect(parseLoyaltyTierSummary({ tier: "basic" })).toBeNull();
    expect(
      parseLoyaltyTierSummary({
        tier: "gold",
        tier_name: "Gold",
        color: "#B8892B",
        benefits: [],
        earned_points_12m: 600,
        next_tier_name: "Diamond",
        points_to_next: 1400,
        progress_percent: 135,
      })?.progressPercent,
    ).toBe(100);
  });
});
