import { describe, expect, it } from "vitest";
import { loyaltyTabFromUrl } from "./loyaltyTab";

describe("loyalty tab navigation", () => {
  it("opens vouchers from the home query link", () => {
    expect(loyaltyTabFromUrl("?tab=vouchers", "")).toBe("vouchers");
  });
  it("keeps legacy voucher hash links working", () => {
    expect(loyaltyTabFromUrl("", "#vouchers")).toBe("vouchers");
  });
  it("returns to points when navigating without a tab", () => {
    expect(loyaltyTabFromUrl("", "")).toBe("loyalty");
  });
  it("uses the selected query tab instead of a stale hash", () => {
    expect(loyaltyTabFromUrl("?tab=cashback", "#vouchers")).toBe("cashback");
  });
  it("falls back to points for an unknown tab", () => {
    expect(loyaltyTabFromUrl("?tab=unknown", "#unknown")).toBe("loyalty");
  });
});