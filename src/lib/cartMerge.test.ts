import { describe, expect, it } from "vitest";

/** Logika gabung saat login: qty pada conflict item_kind/item_id ambil yang terbesar. */
const mergeCartQty = (
  db: Array<{ item_id: string; qty: number }>,
  local: Array<{ item_id: string; qty: number }>,
) => {
  const byKey = new Map<string, number>();
  for (const r of db) byKey.set(r.item_id, Math.max(byKey.get(r.item_id) ?? 0, r.qty));
  for (const i of local) byKey.set(i.item_id, Math.max(byKey.get(i.item_id) ?? 0, i.qty));
  return [...byKey.entries()].map(([item_id, qty]) => ({ item_id, qty }));
};

describe("cart merge on login", () => {
  it("takes the max qty on item conflict and keeps items from both sides", () => {
    const db = [{ item_id: "s1", qty: 2 }, { item_id: "s2", qty: 1 }];
    const local = [{ item_id: "s1", qty: 5 }, { item_id: "s3", qty: 3 }];
    const merged = mergeCartQty(db, local);

    expect(merged.find((x) => x.item_id === "s1")?.qty).toBe(5);
    expect(merged.find((x) => x.item_id === "s2")?.qty).toBe(1);
    expect(merged.find((x) => x.item_id === "s3")?.qty).toBe(3);
    expect(merged).toHaveLength(3);
  });
});
