import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

/** Compact arrow used in buttons and text links (24px box, 1.5 stroke). */
export function ArrowIcon(props: P) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="M8 12h9m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Outlined circle with a check mark (feature lists). */
export function CheckCircleIcon(props: P) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
      <path d="m7.75 12 2.83 2.83 5.67-5.66" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Six-point asterisk separating ribbon phrases. */
export function AsteriskIcon(props: P) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M6.6 0h2.8l-.2 5.6 4.8-3 1.4 2.4-5 2.5 5 2.5-1.4 2.4-4.8-3 .2 5.6H6.6l.2-5.6-4.8 3L.6 10.1l5-2.5-5-2.5L2 2.6l4.8 3L6.6 0Z" />
    </svg>
  );
}

/** Small chevron for dropdown toggles (11×7). */
export function ChevronIcon(props: P) {
  return (
    <svg viewBox="0 0 11 7" fill="none" aria-hidden="true" {...props}>
      <path d="m.5.5 5 5 5-5" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

/** Four-point sparkle used in the hero backdrop. */
export function SparkleIcon(props: P) {
  return (
    <svg viewBox="0 0 90 90" fill="none" aria-hidden="true" {...props}>
      <path d="M45 0v90M0 45h90" stroke="currentColor" strokeWidth="0.75" opacity="0.6" />
      <path d="M45 18 47 43 72 45 47 47 45 72 43 47 18 45 43 43Z" fill="currentColor" />
    </svg>
  );
}

/** Block-built quote marks, in the spirit of the reference's pixel quote. */
export function BlocksIcon(props: P) {
  return (
    <svg viewBox="0 0 46 38" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M0 0h9.2v9.5H0zM9.2 0h9.2v9.5H9.2zM9.2 9.5h9.2V19H9.2zM9.2 19h9.2v9.5H9.2zM0 19h9.2v9.5H0zM27.6 0h9.2v9.5h-9.2zM36.8 0H46v9.5h-9.2zM36.8 9.5H46V19h-9.2zM36.8 19H46v9.5h-9.2zM27.6 28.5h9.2V38h-9.2z" />
    </svg>
  );
}
