import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Endless horizontal ticker: two identical tracks slide left in a loop. */
export function Marquee({
  children,
  duration = 30,
  reverse = false,
  className,
  trackClassName,
}: {
  children: ReactNode;
  duration?: number;
  reverse?: boolean;
  className?: string;
  trackClassName?: string;
}) {
  return (
    <div
      className={cn("marquee", className)}
      data-reverse={reverse || undefined}
      style={{ "--marquee-duration": `${duration}s` } as CSSProperties}
    >
      <div className={cn("marquee-track", trackClassName)}>{children}</div>
      <div className={cn("marquee-track", trackClassName)} aria-hidden="true">
        {children}
      </div>
    </div>
  );
}
