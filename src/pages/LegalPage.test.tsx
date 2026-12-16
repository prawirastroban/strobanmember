import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import LegalPage, { LEGAL_SLUGS } from "./LegalPage";

const { navigate, params } = vi.hoisted(() => ({ navigate: vi.fn(), params: { slug: "privacy" } }));
vi.mock("react-router-dom", () => ({
  useNavigate: () => navigate,
  useParams: () => params,
  Link: ({ children }: { children: ReactNode }) => children,
  Navigate: () => null,
}));
vi.mock("@/components/Navbar", () => ({ default: ({ headerActions }: { headerActions: ReactNode }) => headerActions }));
vi.mock("@/components/Footer", () => ({ default: () => null }));
vi.mock("@/pages/legal/ContactComplaintForm", () => ({ default: () => null }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: () => ({ maybeSingle: () => Promise.resolve({ data: null }) }) },
}));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it.each(LEGAL_SLUGS)("returns directly to the account from legal page %s", async (slug) => {
  params.slug = slug;
  render(<LegalPage />);
  await screen.findByRole("heading", { level: 1 });
  fireEvent.click(screen.getByRole("button", { name: "Kembali ke akun" }));
  expect(navigate).toHaveBeenCalledWith("/profile");
  expect(navigate).toHaveBeenCalledTimes(1);
});