import { useEffect, useState } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { motion } from "framer-motion";
import { tabDirection } from "@/lib/tabOrder";

/** Path halaman sebelumnya; diperbarui setelah halaman baru tampil. */
let lastPath: string | null = null;

/**
 * Page transition between client-side routes.
 *
 * Antar tab menu bawah: masuk dari kanan kalau tab tujuan ada di kanan, dari kiri kalau di kiri.
 * Halaman lain: maju dari kanan (+16px), kembali/POP dari kiri (-16px).
 * Exit: fade out. Respects prefers-reduced-motion (fade only, 120ms).
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navType = useNavigationType();
  const [reduced, setReduced] = useState(false);
  // Arah dihitung sekali saat halaman ini dipasang (bukan di effect), supaya animasi pertama sudah benar.
  const [direction] = useState(() => {
    const tab = tabDirection(lastPath, location.pathname);
    if (tab !== 0) return tab * 16;
    return navType === "POP" ? -16 : 16;
  });

  useEffect(() => {
    lastPath = location.pathname;
  }, [location.pathname]);

  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mql.matches);
    const handler = () => setReduced(mql.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);

  if (reduced) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.12 }}
        className="relative"
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: direction }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 0 }}
      transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }}
      className="relative"
    >
      {children}
    </motion.div>
  );
}
