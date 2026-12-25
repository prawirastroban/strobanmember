/**
 * Animasi "kartu mengembang": gambar kartu katalog yang diklik membesar menjadi gambar utama halaman detail.
 * Katalog menyimpan posisi kartu (rememberHero), halaman detail memutar animasi dari posisi itu (playHero).
 */
type Saved = { path: string; rect: { left: number; top: number; width: number; height: number }; at: number };
let saved: Saved | null = null;

/** Dibuang kalau halaman detail tidak terbuka dalam waktu ini (mis. batal, atau layar loading lama). */
const MAX_AGE_MS = 8000;

export function rememberHero(path: string, el: Element | null) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  saved = { path, rect: { left: r.left, top: r.top, width: r.width, height: r.height }, at: Date.now() };
}

/** Ambil sekali posisi kartu untuk path ini (null kalau tidak ada / kedaluwarsa). */
export function takeHero(path: string): Saved["rect"] | null {
  const s = saved;
  saved = null;
  if (!s || s.path !== path || Date.now() - s.at > MAX_AGE_MS) return null;
  return s.rect;
}

/** Mainkan animasi dari posisi kartu ke posisi akhir elemen. */
export function playHero(el: HTMLElement, from: Saved["rect"], toRadius = "0 0 28px 28px"): Animation | null {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  const to = el.getBoundingClientRect();
  if (!to.width || !to.height) return null;
  const sx = from.width / to.width;
  const sy = from.height / to.height;
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  return el.animate(
    [
      { transformOrigin: "0 0", transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, borderRadius: "12px" },
      { transformOrigin: "0 0", transform: "none", borderRadius: toRadius },
    ],
    { duration: 480, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
  );
}
