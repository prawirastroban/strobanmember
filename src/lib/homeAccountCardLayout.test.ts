import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync("src/components/mobile/home/MobileHomeHeader.tsx", "utf8");

describe("Kartu akun Beranda HP (compact)", () => {
  it("tidak menampilkan blok info tier (progress bar & daftar nama tier)", () => {
    expect(source).not.toContain("Progress");
    expect(source).not.toContain("Poin lagi menuju");
    expect(source).not.toContain("Tier tertinggi");
    expect(source).not.toContain("Black Diamond");
  });

  it("tidak menampilkan label kendaraan", () => {
    expect(source).not.toContain("Informasi Kendaraan");
    expect(source).not.toContain("Kendaraan Aktif");
  });

  it("ikon tier tampil sebagai simbol saja di baris nama", () => {
    expect(source).toContain("TIER_ICON");
    expect(source).toContain('aria-label={`Tier ${tier.tierName}`}');
    expect(source).toContain("<Icon aria-hidden");
  });
});
