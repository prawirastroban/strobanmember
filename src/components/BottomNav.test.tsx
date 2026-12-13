// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import BottomNav from "./BottomNav";

const state = vi.hoisted(() => ({
  navigate: vi.fn(),
  login: vi.fn(),
  user: null as { id: string } | null,
}));
vi.mock("react-router-dom", () => ({
  useNavigate: () => state.navigate,
  useLocation: () => ({ pathname: "/" }),
}));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: state.user }) }));
vi.mock("@/contexts/LoginDialogContext", () => ({ useLoginDialog: () => ({ openLoginDialog: state.login }) }));

beforeEach(() => {
  state.user = null;
  vi.clearAllMocks();
  vi.stubGlobal("requestAnimationFrame", vi.fn());
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("Navigasi bawah", () => {
  it("Beranda mengembalikan guliran konten mobile ke posisi nol", () => {
    vi.stubGlobal("innerWidth", 393);
    const scroller = document.createElement("main");
    scroller.setAttribute("data-home-scroll", "");
    scroller.scrollTop = 650;
    scroller.scrollTo = vi.fn();
    document.body.appendChild(scroller);
    render(<BottomNav />);
    fireEvent.click(screen.getByRole("button", { name: "Beranda" }));
    expect(scroller.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
    expect(state.navigate).not.toHaveBeenCalled();
    scroller.remove();
  });
  it("membuka Cabang melalui tombol yang dikembalikan", () => {
    render(<BottomNav />);
    fireEvent.click(screen.getByRole("button", { name: "Cabang" }));
    expect(state.navigate).toHaveBeenCalledWith("/cabang");
  });
  it("tombol plus membuka booking bagi akun yang sudah masuk", () => {
    state.user = { id: "test-user" };
    render(<BottomNav />);
    fireEvent.click(screen.getByRole("button", { name: "Booking" }));
    expect(state.navigate).toHaveBeenCalledWith("/booking");
    expect(state.login).not.toHaveBeenCalled();
  });
  it("tombol plus tetap meminta masuk bagi tamu", () => {
    render(<BottomNav />);
    fireEvent.click(screen.getByRole("button", { name: "Booking" }));
    expect(state.login).toHaveBeenCalledWith("/booking");
    expect(state.navigate).not.toHaveBeenCalled();
  });
});