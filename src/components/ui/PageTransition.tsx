import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { motion } from "framer-motion";

/**
 * Page transition between client-side routes.
 *
 * Forward navigation: slide in from +16px (right).
 * Back/POP navigation: slide in from -16px (left).
 * Exit: fade out to opacity 0.
 * respects prefers-reduced-motion (fade only, 120ms).
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navType = useNavigationType();
  const [reduced, setReduced] = useState(false);
  const [isBack, setIsBack] = useState(false);
  const prevPath = useRef<string | null>(null);

  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mql.matches);
    const handler = () => setReduced(mql.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);

  // Detect back (POP) vs forward navigation by comparing current path with previous.
  useEffect(() => {
    const isPop = navType === "POP";
    setIsBack(isPop);
    prevPath.current = location.pathname;
  }, [location, navType]);

  const direction = isBack ? -16 : 16;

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
      style={{ willChange: "transform, opacity" }}
    >
      {children}
    </motion.div>
  );
}
