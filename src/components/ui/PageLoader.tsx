/**
 * Penanda halaman lazy yang belum siap (fallback Suspense). Sengaja tanpa tampilan:
 * layar loading Stroban (#il) yang menutupinya, lihat SplashController.
 */
export function PageLoader() {
  return <div data-page-loading="" aria-hidden="true" className="min-h-[50vh] w-full" />;
}
