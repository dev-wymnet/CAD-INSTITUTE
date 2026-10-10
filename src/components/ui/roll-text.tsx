import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * Two stacked copies of the text, split into characters. Hovering the closest
 * `.roll-host` slides every character up one line with a 30ms stagger; leaving
 * plays it back in reverse order (the reference's IX3 link interaction).
 */
export function RollText({ text, className }: { text: string; className?: string }) {
  const chars = Array.from(text);
  const line = (copy: string) =>
    chars.map((ch, i) => (
      <span key={`${copy}-${i}`} className="roll-char" style={{ "--i": i, "--n": chars.length - 1 } as CSSProperties}>
        {ch === " " ? " " : ch}
      </span>
    ));

  return (
    <span className={cn("roll", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="block">
        <span className="roll-line">{line("a")}</span>
        <span className="roll-line">{line("b")}</span>
      </span>
    </span>
  );
}
