import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync("src/components/mobile/home/MobileHomeHeader.tsx", "utf8");

describe("Kartu akun Beranda HP (compact + progres tier)", () => {
  it("menampilkan bar progres menuju tier berikutnya", () => {
    expect(source).toContain("<Progress");
    expect(source).toContain("tier.progressPercent");
    expect(source).toContain("Poin lagi menuju");
  });

  it("nama tier tidak dihardcode dan label kendaraan tetap hilang", () => {
    expect(source).not.toContain("Black Diamond");
    expect(source).not.toContain("Informasi Kendaraan");
    expect(source).not.toContain("Kendaraan Aktif");
  });

  it("info kendaraan sejajar baris nama akun dalam satu grid dua kolom", () => {
    const gridIndex = source.indexOf("grid grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]");
    expect(gridIndex).toBeGreaterThan(-1);
    expect(source.indexOf("min-w-0 truncate")).toBeGreaterThan(gridIndex);
    expect(source.indexOf("vehicle.license_plate")).toBeGreaterThan(gridIndex);
  });

  it("ukuran tulisan compact", () => {
    expect(source).not.toContain("text-[18px]");
    expect(source).not.toContain("min-h-[52px]");
    expect(source).toContain("text-[15px]");
    expect(source).toContain("text-[12px]");
  });

  it("ikon tier tampil sebagai simbol saja di baris nama", () => {
    expect(source).toContain("TIER_ICON");
    expect(source).toContain('aria-label={`Tier ${tier.tierName}`}');
    expect(source).toContain("<Icon aria-hidden");
  });
});
