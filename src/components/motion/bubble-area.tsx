"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Area where a round label ("Explore") follows the pointer, scaling in on
 * hover. Only the position is set from JS; CSS handles the easing.
 */
export function BubbleArea({
  children,
  label = "Explore",
  className,
}: {
  children: ReactNode;
  label?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--bx", `${e.clientX - r.left}px`);
    el.style.setProperty("--by", `${e.clientY - r.top}px`);
  };

  return (
    <div ref={ref} onPointerMove={move} onPointerEnter={move} className={cn("bubble-area", className)}>
      {children}
      <span aria-hidden="true" className="bubble">
        {label}
      </span>
    </div>
  );
}
