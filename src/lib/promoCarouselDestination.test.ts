import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { promoSlideHref } from "@/components/mobile/PromoCarousel";

const carousel = readFileSync("src/components/mobile/PromoCarousel.tsx", "utf8");

describe("Arah klik banner promo", () => {
  it("tautan kosong dan /promo dibuka sebagai tab Promo di katalog", () => {
    expect(promoSlideHref("")).toBe("/katalog?category=promo-spesial");
    expect(promoSlideHref("/promo")).toBe("/katalog?category=promo-spesial");
    expect(promoSlideHref(null)).toBe("/katalog?category=promo-spesial");
  });

  it("tautan lain dipertahankan apa adanya", () => {
    expect(promoSlideHref("/booking")).toBe("/booking");
    expect(promoSlideHref("/katalog?category=tires")).toBe("/katalog?category=tires");
    expect(promoSlideHref("https://bengkelstroban.com/promo")).toBe("https://bengkelstroban.com/promo");
  });

  it("judul 'Promo Spesial' dan tombol 'Lihat semua' sudah dihapus dari carousel", () => {
    expect(carousel).not.toContain("Promo Spesial");
    expect(carousel).not.toContain("Lihat semua");
  });
});