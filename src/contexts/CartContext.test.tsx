import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CartProvider, useCart } from "./CartContext";

const mock = vi.hoisted(() => ({
  rows: [] as Array<{ item_id: string; item_kind: string; qty: number }>,
  delay: null as Promise<void> | null,
  writes: [] as Array<{ item_id: string; item_kind: string; qty: number }>,
}));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "test-user" }, loading: false }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  from: (table: string) => {
    let operation = "select";
    let payload: typeof mock.rows = [];
    const query = {
      select: () => query, eq: () => query, in: () => query,
      delete: () => { operation = "delete"; return query; },
      upsert: (rows: typeof mock.rows) => { operation = "upsert"; payload = rows; return query; },
      then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
        (async () => {
          if (operation === "select" && mock.delay) await mock.delay;
          if (operation === "upsert") {
            payload.forEach((row) => {
              mock.writes.push({ ...row });
              const existing = mock.rows.find((r) => r.item_id === row.item_id);
              if (existing) Object.assign(existing, row);
              else mock.rows.push({ ...row });
            });
          }
          if (operation === "delete") mock.rows = [];
          return { error: null, data: table === "services"
            ? [{ id: "s1", name: "Servis", price: 150000, duration: 30, category: "maintenance" }]
            : mock.rows.map((r) => ({ ...r })) };
        })().then(resolve, reject),
    };
    return query;
  },
} }));
const item = { id: "s1", name: "Servis", price: 150000, duration: 30 };
beforeEach(() => { localStorage.clear(); mock.rows = [{ item_id: "s1", item_kind: "service", qty: 3 }]; mock.writes = []; mock.delay = null; });
afterEach(cleanup);
const mount = () => renderHook(useCart, { wrapper: CartProvider });

describe("persisted cart quantities", () => {
  it("adds to the stored quantity instead of overwriting it with 1", async () => {
    const { result } = mount();
    await waitFor(() => expect(result.current.synced).toBe(true));
    act(() => result.current.addItem(item));
    expect(result.current.items[0].qty).toBe(4);
    await waitFor(() => expect(mock.rows[0].qty).toBe(4));
    expect(mock.writes[0].item_kind).toBe("service");
  });
  it("keeps consecutive increments and decrements after remounting", async () => {
    const first = mount();
    await waitFor(() => expect(first.result.current.synced).toBe(true));
    act(() => { first.result.current.increment("s1"); first.result.current.increment("s1"); first.result.current.decrement("s1"); });
    expect(first.result.current.items[0].qty).toBe(4);
    await waitFor(() => expect(mock.writes.map((row) => row.qty)).toEqual([4, 5, 4]));
    first.unmount();
    const second = mount();
    await waitFor(() => expect(second.result.current.synced).toBe(true));
    expect(second.result.current.items[0].qty).toBe(4);
    expect(second.result.current.total).toBe(600000);
  });
  it("waits for hydration before applying an early addition", async () => {
    let release: (() => void) | undefined;
    mock.delay = new Promise<void>((resolve) => { release = resolve; });
    const { result } = mount();
    act(() => result.current.addItem(item));
    expect(mock.writes).toHaveLength(0);
    await act(async () => { release?.(); });
    await waitFor(() => expect(mock.rows[0].qty).toBe(4));
    expect(result.current.items[0].qty).toBe(4);
  });
});
