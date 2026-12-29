import { describe, expect, it } from "vitest";
import { shouldSendToPlayStore } from "./playStore";

const ANDROID = "Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148";

describe("shouldSendToPlayStore", () => {
  it("mengarahkan browser Android di halaman pelanggan", () => {
    expect(shouldSendToPlayStore("/", ANDROID, false)).toBe(true);
    expect(shouldSendToPlayStore("/katalog", ANDROID, false)).toBe(true);
    expect(shouldSendToPlayStore("/auth", ANDROID, false)).toBe(true);
  });
  it("tidak mengarahkan di dalam app, iPhone, atau desktop", () => {
    expect(shouldSendToPlayStore("/", ANDROID, true)).toBe(false);
    expect(shouldSendToPlayStore("/", IPHONE, false)).toBe(false);
    expect(shouldSendToPlayStore("/", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)", false)).toBe(false);
  });
  it("membiarkan link publik, jembatan login, dan dashboard tetap di browser", () => {
    for (const p of ["/auth/native-callback", "/auth/callback", "/review/abc", "/spk/1/approve", "/invoice/9", "/dashboard/spk/all", "/t/x"]) {
      expect(shouldSendToPlayStore(p, ANDROID, false)).toBe(false);
    }
  });
});
