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
        { id: "22222222-2222-2222-2222-222222222222", name: "Paket Oli", category: "oli", price: 150000, thumbnail_url: "/thumb-oli.png", image_url: null, media_urls: [{ url: "/media-oli.png", type: "image" }] },
        { id: "33333333-3333-3333-3333-333333333333", name: "Spooring", category: "maintenance", price: 100000, image_url: null, media_urls: [{ url: "/intro.mp4", type: "video" }, { url: "/spooring.png", type: "image" }] },
        ...[4, 5, 6].map((n) => ({ id: String(n), name: `Servis ${n}`, category: "maintenance", price: 100000 })),
        { id: "7", name: "Servis 7", category: "maintenance", price: 200000 },
      ].slice(0, count) }); },
    };
    return query;
  } },
}));

afterEach(() => { cleanup(); vi.clearAllMocks(); });
describe("recommendation product navigation", () => {
  it("uses catalog thumbnails and image media when image_url is missing", async () => {
    render(<TrustStrip />);
    expect((await screen.findByRole("img", { name: "Paket Oli" })).getAttribute("src")).toBe("/thumb-oli.png");
    expect(screen.getByRole("img", { name: "Spooring" }).getAttribute("src")).toBe("/spooring.png");
  });
  it("shows the top five catalog products without category filtering", async () => {
    render(<TrustStrip />);
    await screen.findByRole("link", { name: "Buka Servis 6" });
    expect(from).toHaveBeenCalledWith("services");
    expect(from).not.toHaveBeenCalledWith("tires");
    expect(eq).toHaveBeenCalledWith("is_active", true);
    expect(eq).toHaveBeenCalledTimes(1);
    expect(order).toHaveBeenCalledWith("sort_order", { ascending: true });
    expect(limit).toHaveBeenCalledWith(5);
    expect(screen.getAllByRole("link", { name: /^Buka / })).toHaveLength(5);
    expect(screen.queryByRole("link", { name: "Buka Servis 7" })).toBeNull();
  });
  it("preserves the original catalog prices", async () => {
    render(<TrustStrip />);
    await screen.findByRole("link", { name: "Buka Paket Oli" });
    expect(screen.getByText("Rp 150.000")).toBeTruthy();
    expect(screen.getAllByText("Rp 100.000")).toHaveLength(4);
  });
  it.each([
    ["Paket Oli", "/katalog/paket-oli-22222222-2222-2222-2222-222222222222"],
    ["Spooring", "/katalog/spooring-33333333-3333-3333-3333-333333333333"],
  ])("opens the exact product for %s", async (title, path) => {
    render(<TrustStrip />);
    fireEvent.click(await screen.findByRole("link", { name: `Buka ${title}` }));
    expect(navigate).toHaveBeenCalledWith(path);
  });
  it.each(["Enter", " "])("opens the product from the card using %s", async (key) => {
    render(<TrustStrip />);
    fireEvent.keyDown(await screen.findByRole("link", { name: "Buka Paket Oli" }), { key });
    expect(navigate).toHaveBeenCalledWith("/katalog/paket-oli-22222222-2222-2222-2222-222222222222");
  });
});