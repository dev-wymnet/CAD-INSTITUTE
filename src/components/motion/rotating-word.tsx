"use client";

import { useReducedMotion } from "motion/react";
import RotatingText from "@/components/reactbits/RotatingText";

/**
 * A word in a heading that cycles through alternatives (React Bits
 * RotatingText). Stays on the first word for reduced-motion visitors.
 */
export function RotatingWord({ words, className = "" }: { words: string[]; className?: string }) {
  const reduced = useReducedMotion();
  return (
    <RotatingText
      texts={words}
      auto={reduced === false}
      mainClassName={`rword justify-center ${className}`.trim()}
      splitLevelClassName="rword__split"
      staggerFrom="last"
      staggerDuration={0.025}
      rotationInterval={2600}
      initial={{ y: "100%", opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: "-110%", opacity: 0 }}
      transition={{ type: "spring", damping: 30, stiffness: 400 }}
    />
  );
}
