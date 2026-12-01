import { motion, useReducedMotion, type Variants } from 'framer-motion';
import type { ReactNode } from 'react';

const slide: Variants = {
  initial: { y: '-100vh', opacity: 0 },
  animate: { y: '0vh', opacity: 1, transition: { duration: 0.8, ease: 'easeOut' } },
  exit: { y: '100vh', opacity: 0, transition: { duration: 0.5 } },
};

const fade: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
};

/** Use inside <AnimatePresence mode="wait"> keyed by the route. */
export function PageTransition({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <motion.div initial="initial" animate="animate" exit="exit" variants={reduced ? fade : slide} className="absolute w-full">
      {children}
    </motion.div>
  );
}
