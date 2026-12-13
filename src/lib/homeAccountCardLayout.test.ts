import { describe, expect, it } from "vitest";
import { homeSpkHistory } from "./homeSpkHistory";

describe("Riwayat SPK kartu akun", () => {
  it("mengelompokkan SPK asli ke enam bulan terakhir tanpa data contoh", () => {
    const result = homeSpkHistory([{ created_at: "2026-01-10T10:00:00" }, { created_at: "2026-06-01T10:00:00" }, { created_at: "2026-06-02T10:00:00" }, { created_at: "2025-12-31T10:00:00" }], new Date(2026, 5, 15));
    expect(result.map((m) => m.count)).toEqual([1, 0, 0, 0, 0, 2]);
  });
  it("mempertahankan enam bulan saat berganti tahun", () => {
    expect(homeSpkHistory([], new Date(2027, 0, 15)).map((m) => m.key)).toEqual(["2026-7", "2026-8", "2026-9", "2026-10", "2026-11", "2027-0"]);
  });
});
