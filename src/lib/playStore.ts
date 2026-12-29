export const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.bengkelstroban.app&pcampaignid=web_share";

/** Halaman yang tetap dibuka di browser: link WA untuk orang tanpa app, jembatan login, dan dashboard staf. */
const WEB_ALLOWED_PREFIXES = [
  "/auth/",
  "/~oauth",
  "/reset-password",
  "/review/",
  "/t/",
  "/claim/",
  "/spk/",
  "/invoice/",
  "/legal/",
  "/dashboard",
  "/staff-setting",
];

/** Pengunjung web di HP Android diarahkan ke Play Store, kecuali halaman di atas. */
export function shouldSendToPlayStore(pathname: string, userAgent: string, native: boolean): boolean {
  if (native || !/Android/i.test(userAgent)) return false;
  return !WEB_ALLOWED_PREFIXES.some((p) => pathname.startsWith(p));
}
