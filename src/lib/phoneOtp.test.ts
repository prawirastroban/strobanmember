import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

import { ensureLocalPhoneOtpRedirect } from "./phoneOtp";

describe("ensureLocalPhoneOtpRedirect", () => {
  const actionLink =
    "https://yrwttzxrnomaiqxyjrqn.supabase.co/auth/v1/verify?token=example&type=magiclink&redirect_to=https%3A%2F%2Fwww.bengkelstroban.com%2Fauth%2Fcallback";

  it("uses the current local callback and keeps the Supabase verification link", () => {
    const result = new URL(ensureLocalPhoneOtpRedirect(actionLink, "http://127.0.0.1:8080"));

    expect(result.origin).toBe("https://yrwttzxrnomaiqxyjrqn.supabase.co");
    expect(result.searchParams.get("token")).toBe("example");
    expect(result.searchParams.get("redirect_to")).toBe("http://127.0.0.1:8080/auth/callback");
  });

  it("normalizes localhost to the configured loopback address", () => {
    const result = new URL(ensureLocalPhoneOtpRedirect(actionLink, "http://localhost:8081"));

    expect(result.searchParams.get("redirect_to")).toBe("http://127.0.0.1:8081/auth/callback");
  });

  it("leaves non-local redirects unchanged", () => {
    expect(ensureLocalPhoneOtpRedirect(actionLink, "https://www.bengkelstroban.com")).toBe(actionLink);
  });
});
