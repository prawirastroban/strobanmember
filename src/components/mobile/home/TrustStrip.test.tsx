import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import TrustStrip from "./TrustStrip";

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock("react-router-dom", () => ({ useNavigate: () => navigate }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: (table: string) => {
    const query = {
      select: () => query, eq: () => query, order: () => query,
      limit: () => Promise.resolve({ error: null, data: table === "tires" ? [
        { id: "11111111-1111-1111-1111-111111111111", brand: "Dunlop", type: "SP", size: "R15", click_count: 12 },
      ] : [
        { id: "22222222-2222-2222-2222-222222222222", name: "Paket Oli", category: "oli", price: 150000 },
        { id: "33333333-3333-3333-3333-333333333333", name: "Spooring", category: "maintenance", price: 100000 },
        ...[4, 5, 6].map((n) => ({ id: String(n), name: `Servis ${n}`, category: "maintenance", price: 100000 })),
      ] }),
    };
    return query;
  } },
}));

afterEach(() => { cleanup(); navigate.mockClear(); });
describe("recommendation product navigation", () => {
  it("shows the top five catalog products without category filtering", async () => {
    render(<TrustStrip />);
    await screen.findByRole("button", { name: "Buka Servis 5" });
    expect(screen.getAllByRole("button", { name: /^Buka / })).toHaveLength(5);
    expect(screen.queryByRole("button", { name: "Buka Servis 6" })).toBeNull();
  });
  it.each([
    ["SP R15", "/katalog/ban-dunlop-sp-r15-11111111-1111-1111-1111-111111111111"],
    ["Paket Oli", "/katalog/paket-oli-22222222-2222-2222-2222-222222222222"],
    ["Spooring", "/katalog/spooring-33333333-3333-3333-3333-333333333333"],
  ])("opens the exact product for %s", async (title, path) => {
    render(<TrustStrip />);
    fireEvent.click(await screen.findByRole("button", { name: `Buka ${title}` }));
    expect(navigate).toHaveBeenCalledWith(path);
  });
});