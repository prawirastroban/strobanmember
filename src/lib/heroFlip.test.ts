import { describe, expect, it, vi } from "vitest";
import { rememberHero, takeHero } from "./heroFlip";

const el = { getBoundingClientRect: () => ({ left: 10, top: 20, width: 100, height: 100 }) } as unknown as Element;

describe("heroFlip", () => {
  it("posisi kartu hanya dipakai sekali dan hanya untuk path yang sama", () => {
    rememberHero("/katalog/a", el);
    expect(takeHero("/katalog/b")).toBeNull();
    rememberHero("/katalog/a", el);
    expect(takeHero("/katalog/a")).toEqual({ left: 10, top: 20, width: 100, height: 100 });
    expect(takeHero("/katalog/a")).toBeNull();
  });
  it("kedaluwarsa setelah 8 detik", () => {
    vi.useFakeTimers();
    rememberHero("/katalog/a", el);
    vi.advanceTimersByTime(9000);
    expect(takeHero("/katalog/a")).toBeNull();
    vi.useRealTimers();
  });
});
