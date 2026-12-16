import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import Feedback from "./Feedback";

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock("react-router-dom", () => ({ useNavigate: () => navigate }));
vi.mock("@/components/Navbar", () => ({ default: ({ headerActions }: { headerActions: ReactNode }) => headerActions }));
vi.mock("@/components/Footer", () => ({ default: () => null }));
vi.mock("@/components/feedback/PublicFeedbackForm", () => ({ default: () => null }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it("returns directly to the account page from feedback", () => {
  render(<Feedback />);
  fireEvent.click(screen.getByRole("button", { name: "Kembali ke akun" }));
  expect(navigate).toHaveBeenCalledWith("/profile");
  expect(navigate).toHaveBeenCalledTimes(1);
});