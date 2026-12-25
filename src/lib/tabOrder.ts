/** Urutan tab menu bawah, kiri ke kanan. Dipakai BottomNav dan arah transisi halaman. */
export const TAB_ORDER = ["/", "/katalog", "/pesanan", "/cabang", "/profile"] as const;

/** 1 = tab tujuan di kanan, -1 = di kiri, 0 = salah satunya bukan tab utama. */
export function tabDirection(from: string | null, to: string): -1 | 0 | 1 {
  const a = from == null ? -1 : TAB_ORDER.indexOf(from as (typeof TAB_ORDER)[number]);
  const b = TAB_ORDER.indexOf(to as (typeof TAB_ORDER)[number]);
  if (a < 0 || b < 0 || a === b) return 0;
  return b > a ? 1 : -1;
}
