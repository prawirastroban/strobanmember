import { afterEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { openWhatsApp } from "@/lib/whatsapp";
import { shareProduct, shareProductViaEmail } from "./share";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/whatsapp", () => ({ openWhatsApp: vi.fn() }));

const path = "/katalog/paket-servis-bronze-70835bdc-3f65-40ec-8860-d89f48fb8059";
const url = `https://www.bengkelstroban.com${path}`;
const opts = { path, name: "Paket Servis Bronze" };
afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });

describe("clean catalog share links", () => {
  it("copies the product address without tracking parameters", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    await shareProduct(opts);
    expect(writeText).toHaveBeenCalledWith(url);
  });
  it("shares the same clean address through native share", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { share });
    await shareProduct(opts);
    expect(share).toHaveBeenCalledWith({ title: opts.name, text: opts.name, url });
  });
  it("keeps the WhatsApp action using the clean address", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
    await shareProduct(opts);
    const action = vi.mocked(toast.success).mock.calls[0]?.[1]?.action;
    if (!action || typeof action !== "object" || !("onClick" in action)) throw new Error("Missing WhatsApp action");
    action.onClick({} as never);
    expect(openWhatsApp).toHaveBeenCalledWith({ text: `${opts.name}\n${url}` });
  });
  it("includes the clean address in an email", () => {
    const location = { href: "" };
    vi.stubGlobal("window", { location });
    shareProductViaEmail(opts);
    expect(new URL(location.href).searchParams.get("body")).toBe(`${opts.name}\n\n${url}`);
  });
});