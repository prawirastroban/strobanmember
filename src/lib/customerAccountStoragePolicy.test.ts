import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync("drizzle/migrations/0028_create_customer_favorites_and_cart_items.sql", "utf8");
const statements = sql.split(";").map((value) => value.replace(/\s+/g, " ").trim()).filter(Boolean);
const tables = ["customer_favorites", "customer_cart_items"];

describe("account favorites and cart rules", () => {
  it("restricts favorites to services or tires", () => {
    const table = statements.find((value) => value.startsWith("CREATE TABLE public.customer_favorites"));
    expect(table).toContain("CHECK (item_kind IN ('service', 'tire'))");
  });

  it("restricts cart items to services or products", () => {
    const table = statements.find((value) => value.startsWith("CREATE TABLE public.customer_cart_items"));
    expect(table).toContain("CHECK (item_kind IN ('service', 'product'))");
  });

  it("limits cart quantities to 1 through 99 with a default of 1", () => {
    expect(sql).toContain("qty integer NOT NULL DEFAULT 1 CHECK (qty BETWEEN 1 AND 99)");
  });

  it("stores only one matching item per account in each table", () => {
    for (const table of tables) {
      expect(statements.find((value) => value.startsWith(`CREATE TABLE public.${table}`)))
        .toContain("UNIQUE (user_id, item_kind, item_id)");
    }
  });

  it("enables RLS and revokes anonymous access to both tables", () => {
    for (const table of tables) {
      expect(statements).toContain(`REVOKE ALL ON TABLE public.${table} FROM anon, PUBLIC`);
      expect(statements).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY`);
    }
    expect(statements.filter((value) => value.startsWith("GRANT ") && / TO (anon|PUBLIC)\b/i.test(value))).toHaveLength(0);
  });

  it("limits writes to the owner and lets admin and staff read without extra write access", () => {
    const policies = statements.filter((value) => value.startsWith("CREATE POLICY "));
    expect(policies).toHaveLength(7);
    for (const table of tables) {
      const select = policies.find((value) => value.startsWith(`CREATE POLICY ${table}_select `));
      expect(select).toContain("FOR SELECT TO authenticated");
      expect(select).toContain("user_id = (SELECT auth.uid())");
      expect(select).toContain("'admin'::public.app_role");
      expect(select).toContain("'staff'::public.app_role");
      expect(policies.find((value) => value.startsWith(`CREATE POLICY ${table}_insert `)))
        .toContain("FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()))");
      expect(policies.find((value) => value.startsWith(`CREATE POLICY ${table}_delete `)))
        .toContain("FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()))");
    }
    const writes = policies.filter((value) => !value.includes("FOR SELECT"));
    expect(writes.every((value) => !value.includes("has_role"))).toBe(true);
    expect(policies.some((value) => value.startsWith("CREATE POLICY customer_favorites_update "))).toBe(false);
    expect(policies.find((value) => value.startsWith("CREATE POLICY customer_cart_items_update ")))
      .toContain("FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()))");
  });
});