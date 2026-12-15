import { describe, expect, it } from "vitest";
import { rankRecommendations } from "./recommendationRanking";

describe("global recommendation ranking", () => {
  it("places the most-clicked item first regardless of its category", () => {
    const items = [
      { id: "ban", clickCount: 3 },
      { id: "oli", clickCount: 20 },
      { id: "servis", clickCount: 8 },
    ];
    expect(rankRecommendations(items).map((item) => item.id)).toEqual(["oli", "servis", "ban"]);
    expect(items.map((item) => item.id)).toEqual(["ban", "oli", "servis"]);
  });
  it("does not invent popularity for items without a recorded counter", () => {
    expect(rankRecommendations([
      { id: "untracked" }, { id: "clicked", clickCount: 1 }, { id: "zero", clickCount: 0 },
    ]).map((item) => item.id)).toEqual(["clicked", "untracked", "zero"]);
  });
});