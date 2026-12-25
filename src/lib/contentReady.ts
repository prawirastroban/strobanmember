/**
 * Apakah layar yang terlihat masih menampilkan tanda "sedang memuat"?
 * Dipakai layar loading Stroban supaya baru menutup setelah konten di layar lengkap.
 */
const PULSE = "[data-page-loading], [data-loading], .animate-pulse";
const SPIN = "svg.animate-spin, .animate-spin";
/** Spinner/skeleton di tempat ini bukan loading halaman (tombol simpan, dialog, toast). */
const IGNORE = "button, [role='button'], [role='dialog'], [role='alertdialog'], [data-sonner-toaster], #il";

function onScreen(el: Element, minW: number, minH: number): boolean {
  const r = el.getBoundingClientRect();
  if (r.width < minW || r.height < minH) return false;
  return r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
}

export function isContentLoading(root: ParentNode | null = document.getElementById("root")): boolean {
  if (!root) return true;
  if (document.fonts && document.fonts.status !== "loaded") return true;
  for (const el of root.querySelectorAll(PULSE)) {
    if (el.closest(IGNORE)) continue;
    if (el.hasAttribute("data-page-loading")) return true;
    // .animate-pulse mentah dihitung hanya kalau berupa kotak kosong (skeleton), bukan ikon/cahaya dekorasi.
    const decor = el.closest("[data-decor]") || /\bblur/.test(String((el as HTMLElement).className)) ||
      (!el.hasAttribute("data-loading") && (el.childElementCount > 0 || (el.textContent ?? "").trim() !== ""));
    if (!decor && onScreen(el, 24, 10)) return true; // titik kecil dekoratif dilewati
  }
  for (const el of root.querySelectorAll(SPIN)) {
    if (!el.closest(IGNORE) && onScreen(el, 1, 1)) return true;
  }
  for (const img of root.querySelectorAll("img")) {
    if (!img.complete && !img.closest(IGNORE) && onScreen(img, 40, 40)) return true;
  }
  return false;
}

/**
 * Panggil onReady setelah layar 2x berturut-turut (jarak 100 ms) tidak memuat apa pun,
 * atau setelah capMs (batas aman). Mengembalikan fungsi pembatal.
 */
export function waitForContent(onReady: () => void, capMs: number): () => void {
  let calm = 0;
  let done = false;
  const started = Date.now();
  // setTimeout (bukan requestAnimationFrame) supaya tetap jalan walau tab di belakang.
  const tick = () => {
    if (done) return;
    calm = isContentLoading() ? 0 : calm + 1;
    if (calm >= 2 || Date.now() - started >= capMs) {
      done = true;
      onReady();
      return;
    }
    timer = window.setTimeout(tick, 100);
  };
  let timer = window.setTimeout(tick, 0);
  return () => {
    done = true;
    window.clearTimeout(timer);
  };
}
