import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import TrustStrip from "./TrustStrip";

const { navigate, from, order, eq, limit } = vi.hoisted(() => ({
  navigate: vi.fn(), from: vi.fn(), order: vi.fn(), eq: vi.fn(), limit: vi.fn(),
}));
vi.mock("react-router-dom", () => ({ useNavigate: () => navigate }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: (table: string) => {
    from(table);
    const query = {
      select: () => query,
      eq: (...args: unknown[]) => { eq(...args); return query; },
      order: (...args: unknown[]) => { order(...args); return query; },
      limit: (count: number) => { limit(count); return Promise.resolve({ error: null, data: [
        { id: "22222222-2222-2222-2222-222222222222", name: "Paket Oli", category: "oli", price: 150000 },
        { id: "33333333-3333-3333-3333-333333333333", name: "Spooring", category: "maintenance", price: 100000 },
        ...[4, 5, 6].map((n) => ({ id: String(n), name: `Servis ${n}`, category: "maintenance", price: 100000 })),
        { id: "7", name: "Servis 7", category: "maintenance", price: 200000 },
      ].slice(0, count) }); },
    };
    return query;
  } },
}));

afterEach(() => { cleanup(); vi.clearAllMocks(); });
describe("recommendation product navigation", () => {
  it("shows the top five catalog products without category filtering", async () => {
    render(<TrustStrip />);
    await screen.findByRole("button", { name: "Buka Servis 6" });
    expect(from).toHaveBeenCalledWith("services");
    expect(from).not.toHaveBeenCalledWith("tires");
    expect(eq).toHaveBeenCalledWith("is_active", true);
    expect(eq).toHaveBeenCalledTimes(1);
    expect(order).toHaveBeenCalledWith("sort_order", { ascending: true });
    expect(limit).toHaveBeenCalledWith(5);
    expect(screen.getAllByRole("button", { name: /^Buka / })).toHaveLength(5);
    expect(screen.queryByRole("button", { name: "Buka Servis 7" })).toBeNull();
  });
  it("preserves the original catalog prices", async () => {
    render(<TrustStrip />);
    await screen.findByRole("button", { name: "Buka Paket Oli" });
    expect(screen.getByText("Rp 150.000")).toBeTruthy();
    expect(screen.getAllByText("Rp 100.000")).toHaveLength(4);
  });
  it.each([
    ["Paket Oli", "/katalog/paket-oli-22222222-2222-2222-2222-222222222222"],
    ["Spooring", "/katalog/spooring-33333333-3333-3333-3333-333333333333"],
  ])("opens the exact product for %s", async (title, path) => {
    render(<TrustStrip />);
    fireEvent.click(await screen.findByRole("button", { name: `Buka ${title}` }));
    expect(navigate).toHaveBeenCalledWith(path);
  });
});