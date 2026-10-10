"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Puts a loading placeholder's pulse in step with every other placeholder, so
 * when one is swapped for the next (as the page's data arrives) nothing flickers.
 */
export function PulseInStep() {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    for (const animation of ref.current?.parentElement?.getAnimations() ?? []) animation.startTime = 0;
  }, []);
  return <span ref={ref} hidden />;
}
