import { describe, expect, it } from "vitest";
import { tabDirection } from "./tabOrder";

describe("tabDirection", () => {
  it("ke tab kanan = 1, ke tab kiri = -1", () => {
    expect(tabDirection("/", "/katalog")).toBe(1);
    expect(tabDirection("/profile", "/katalog")).toBe(-1);
  });
  it("bukan tab utama atau tab yang sama = 0", () => {
    expect(tabDirection("/katalog", "/katalog/oli")).toBe(0);
    expect(tabDirection(null, "/")).toBe(0);
    expect(tabDirection("/", "/")).toBe(0);
  });
});
