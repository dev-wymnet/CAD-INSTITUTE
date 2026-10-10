"use client";

import { useRef, type ReactNode } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

/** Scroll track for ProcessCards: scrubs each ".pcard--rise" card up into the row (≥992px). */
export function ProcessTrack({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const mm = gsap.matchMedia();
      mm.add("(min-width: 992px) and (prefers-reduced-motion: no-preference)", () => {
        const rising = gsap.utils.toArray<HTMLElement>(".pcard--rise", root);
        const tl = gsap.timeline({
          scrollTrigger: { trigger: root, start: "top top", end: "bottom bottom", scrub: 0.6 },
          defaults: { ease: "none" },
        });
        rising.forEach((card, i) => {
          tl.fromTo(card, { yPercent: 210 }, { yPercent: 0, duration: 1 }, i);
        });
        tl.to({}, { duration: 0.4 });
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className="process__height">
      {children}
    </div>
  );
}
