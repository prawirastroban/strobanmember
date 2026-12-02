import { describe, expect, it } from "vitest";
import { loyaltyAdjustmentPayload, loyaltyAdjustmentSchema } from "./loyaltyAdjustment";

describe("penyesuaian poin loyalitas", () => {
  it("menambah poin ke pelanggan yang dipilih dengan alasan dan pelaku", () => {
    const input = loyaltyAdjustmentSchema.parse({ type: "add", amount: "150", description: " Bonus loyalitas " });
    expect(loyaltyAdjustmentPayload(input, "customer-1", "staff-1")).toEqual({
      _user_id: "customer-1", _points: 150, _transaction_type: "add",
      _description: "Bonus loyalitas", _created_by: "staff-1",
    });
  });
  it("mengirim pengurangan sebagai poin negatif", () => {
    const input = loyaltyAdjustmentSchema.parse({ type: "deduct", amount: 50, description: "Koreksi poin" });
    expect(loyaltyAdjustmentPayload(input, "customer-2", "admin-1")._points).toBe(-50);
  });
  it("menolak poin pecahan, nol, negatif dan alasan kosong", () => {
    for (const amount of [0, -1, 1.5, "abc", 2147483648]) {
      expect(loyaltyAdjustmentSchema.safeParse({ type: "add", amount, description: "Koreksi" }).success).toBe(false);
    }
    expect(loyaltyAdjustmentSchema.safeParse({ type: "add", amount: 10, description: " " }).success).toBe(false);
  });
});