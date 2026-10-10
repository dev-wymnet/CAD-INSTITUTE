"use client";

import { useRef, type ReactNode } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

/**
 * Card inside a sticky, perspective wrapper. Scroll progress across the
 * wrapper drives the reference's keyframes: rotateX -30° / scale .9 at 0%,
 * -10° / 1 at 40%, flat at 46%, then .95 from 50% while it stays pinned and the
 * next card slides over it.
 */
export function TiltOnScroll({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      const trigger = el?.parentElement;
      if (!el || !trigger) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap
          .timeline({
            scrollTrigger: { trigger, start: "top bottom", end: "bottom top", scrub: true },
            defaults: { ease: "none" },
          })
          .fromTo(el, { rotationX: -30, scale: 0.9 }, { rotationX: -10, scale: 1, duration: 40 })
          .to(el, { rotationX: 0, duration: 6 })
          .to(el, { scale: 0.95, duration: 4 })
          .to(el, { duration: 50 });
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
