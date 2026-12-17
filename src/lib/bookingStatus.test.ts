import { describe, expect, it } from "vitest";
import { stageIndex } from "./bookingStatus";

describe("stageIndex", () => {
  it("returns correct stage indices", () => {
    // Mapping matches Pesanan.tsx stageOf logic:
    // completed (step 4) -> 3, ready (step 3) -> 2,
    // checked_in/in_progress/finishing (step 3) -> 1,
    // others (step 0, 1) -> 0
    expect(stageIndex("pending")).toBe(0);
    expect(stageIndex("confirmed")).toBe(0);
    expect(stageIndex("in_progress")).toBe(1);
    expect(stageIndex("completed")).toBe(3);
    expect(stageIndex("cancelled")).toBe(-1);
  });
});
