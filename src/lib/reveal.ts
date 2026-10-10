import type { CSSProperties } from "react";

type Kind = "up" | "grow" | "left" | "fade";

/**
 * Props that make an element animate in when it scrolls into view
 * (RevealObserver adds data-inview). `delay` staggers siblings.
 *
 * The observer can mark an element before React finishes hydrating it, so
 * the extra attribute is expected; suppressHydrationWarning keeps that quiet.
 */
export function reveal(delay = 0, kind: Kind = "up") {
  return {
    "data-reveal": kind === "up" ? "" : kind,
    style: { "--reveal-delay": `${delay}ms` } as CSSProperties,
    suppressHydrationWarning: true,
  };
}

/** Same idea for elements whose CSS animation keys off data-inview directly. */
export const inView = { "data-io": "", suppressHydrationWarning: true } as const;
