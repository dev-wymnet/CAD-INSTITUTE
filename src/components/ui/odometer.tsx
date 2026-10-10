import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { inView } from "@/lib/reveal";

/**
 * Slot-machine counter. Each digit is a column 0–9 followed by 0–d; when the
 * element scrolls into view (RevealObserver sets data-inview) the column spins
 * through a full cycle and lands on d. Columns start 0.3s apart.
 */
export function Odometer({ value, className }: { value: string | number; className?: string }) {
  const text = String(value);
  let digitIndex = 0;

  return (
    <span className={cn("inline-flex", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="odo tabular-nums" {...inView}>
        {Array.from(text).map((ch, i) => {
          if (!/\d/.test(ch)) return <span key={i}>{ch}</span>;
          const d = Number(ch);
          const cells = [...Array.from({ length: 10 }, (_, k) => k), ...Array.from({ length: d + 1 }, (_, k) => k)];
          return (
            <span key={i} className="odo-col" style={{ "--i": digitIndex++, "--steps": 10 + d } as CSSProperties}>
              {cells.map((n, k) => (
                <span key={k}>{n}</span>
              ))}
            </span>
          );
        })}
      </span>
    </span>
  );
}
