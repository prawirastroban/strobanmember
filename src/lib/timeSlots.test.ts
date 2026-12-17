import { describe, expect, it } from "vitest";
import { slotToMinutes } from "./timeSlots";

describe("slotToMinutes", () => {
  it("parses 24-hour colon format", () => {
    expect(slotToMinutes("09:00")).toBe(540);
  });
  it("parses dot format", () => {
    expect(slotToMinutes("09.00")).toBe(540);
  });
  it("parses AM/PM format", () => {
    expect(slotToMinutes("09:00 AM")).toBe(540);
    expect(slotToMinutes("01:00 PM")).toBe(780);
  });
});
