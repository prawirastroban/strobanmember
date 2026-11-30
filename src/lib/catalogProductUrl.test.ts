import { describe, expect, it } from "vitest";
import { catalogProductId, catalogProductPath } from "./catalogProductUrl";

const id = "12345678-1234-1234-1234-123456789abc";
describe("catalog product addresses", () => {
  it("resolves a named link and the stable ID fallback", () => {
    expect(catalogProductPath(id, "Paket Oli / Mesin")).toBe(`/katalog/paket-oli-mesin-${id}`);
    expect(catalogProductId(`paket-oli-mesin-${id}`)).toBe(id);
    expect(catalogProductId(id)).toBe(id);
  });
  it("rejects malformed addresses instead of sending invalid IDs", () => {
    expect(catalogProductId("paket-oli")).toBeNull();
    expect(catalogProductId(`invalid${id}`)).toBeNull();
  });
});