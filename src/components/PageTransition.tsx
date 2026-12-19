import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useLocation, useNavigationType } from "react-router-dom";

interface PageTransitionProps {
  children: React.ReactNode;
}

const PageTransition = ({ children }: PageTransitionProps) => {
  const location = useLocation();
  const navType = useNavigationType();
  const shouldReduceMotion = useReducedMotion();

  // shortcut: simplified transition, avoids complex variants for layout-only components
  const isBack = navType === "POP";
  const duration = shouldReduceMotion ? 0.12 : 0.18;
  const xOffset = isBack ? -16 : 16;

  if (shouldReduceMotion) {
    return (
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration, ease: "linear" }}
        style={{ position: "relative" }}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      key={location.pathname}
      initial={{ opacity: 0, x: xOffset }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0 }}
      transition={{
        duration,
        ease: [0.2, 0.8, 0.2, 1],
      }}
      style={{
        position: "relative",
        willChange: "transform, opacity",
      }}
    >
      {children}
    </motion.div>
  );
};

export default PageTransition;
