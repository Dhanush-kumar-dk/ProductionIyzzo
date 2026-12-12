import { motion, useReducedMotion } from "framer-motion";
import type { Variants } from "framer-motion";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

interface PageTransitionProps {
  children: ReactNode;
  className?: string;
}

const EASE = [0.22, 1, 0.36, 1] as const; // easeOutQuint

const pageVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28, ease: EASE } },
  exit: { opacity: 0, y: -6, transition: { duration: 0.18, ease: EASE } },
};

const fadeOnly: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.15 } },
  exit: { opacity: 0, transition: { duration: 0.1 } },
};

/**
 * 2px progress line on route change, and scroll-to-top for new pages.
 * Runs on pathname changes only: query-string changes (e.g. ?category=audio on
 * the home page) used to jump the page back to the top.
 */
export function TopProgressBar() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const [isNavigating, setIsNavigating] = useState(false);

  useEffect(() => {
    setIsNavigating(true);
    // Back/forward (POP) keeps the browser's restored scroll position, e.g. returning to the grid.
    if (navigationType !== "POP") window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
    const timer = setTimeout(() => setIsNavigating(false), 320);
    return () => clearTimeout(timer);
  }, [pathname, navigationType]);

  if (!isNavigating) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2.5px] overflow-hidden">
      <motion.div
        initial={{ x: "-100%" }}
        animate={{ x: "0%" }}
        transition={{ duration: 0.32, ease: "easeInOut" }}
        className="h-full w-full bg-gradient-to-r from-brand-500 via-fuchsia-500 to-amber-400"
      />
    </div>
  );
}

/** Route wrapper with a short fade/slide; respects "reduce motion". */
export default function PageTransition({ children, className = "" }: PageTransitionProps) {
  const reduce = useReducedMotion();
  return (
    <motion.div variants={reduce ? fadeOnly : pageVariants} initial="initial" animate="animate" exit="exit" className={`min-h-screen w-full ${className}`}>
      {children}
    </motion.div>
  );
}
