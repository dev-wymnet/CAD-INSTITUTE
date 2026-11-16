"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { gsap, SplitText, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

/**
 * Statement text whose characters darken one by one while scrolling, matching
 * the reference's IX3 timeline: start "top bottom", end "60 top", scrub 2,
 * duration 2 with a 1-step stagger per character.
 */
export function ScrollCharReveal({
  children,
  className,
  from = "rgb(0 0 0 / 0.3)",
  to = "#0a1730",
  as: Tag = "h3",
}: {
  children: ReactNode;
  className?: string;
  from?: string;
  to?: string;
  as?: "h2" | "h3" | "p";
}) {
  const ref = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const split = SplitText.create(el, { type: "words,chars" });
        gsap.fromTo(
          split.chars,
          { color: from },
          {
            color: to,
            duration: 2,
            ease: "none",
            stagger: 1,
            scrollTrigger: { trigger: el, start: "top bottom", end: "60 top", scrub: 2 },
          },
        );
        return () => split.revert();
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <Tag ref={ref} data-char-reveal="" className={cn(className)} style={{ "--cr-from": from } as CSSProperties}>
      {children}
    </Tag>
  );
}
