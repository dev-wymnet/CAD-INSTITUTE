"use client";

// MagicBento: adapted from React Bits (https://reactbits.dev), MIT + Commons Clause, see ./NOTICE.md
// Local changes: cards come from props (label, title, text, icon, optional
// photo); styles live in effects.css under .bento (the original injected
// global .card/.particle rules); the spotlight stays inside the grid; every
// listener is removed on unmount (one path in the original leaked them); and
// all motion is off for touch screens and reduced-motion users.

import Image from "next/image";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { gsap } from "gsap";
import { cn } from "@/lib/utils";

export type BentoItem = { label: string; title: string; text: string; icon?: ReactNode; image?: string };

export default function MagicBento({
  items,
  glowColor = "45, 212, 191",
  particleCount = 10,
  spotlightRadius = 320,
}: {
  items: BentoItem[];
  /** "r, g, b" */
  glowColor?: string;
  particleCount?: number;
  spotlightRadius?: number;
}) {
  const gridRef = useRef<HTMLDivElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const grid = gridRef.current;
    const spot = spotRef.current;
    if (!grid || !spot) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const cards = [...grid.querySelectorAll<HTMLElement>(".bento__card")];
    const proximity = spotlightRadius * 0.5;
    const fade = spotlightRadius * 0.75;

    const onMove = (e: PointerEvent) => {
      const r = grid.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) {
        gsap.to(spot, { opacity: 0, duration: 0.3, ease: "power2.out" });
        cards.forEach((c) => c.style.setProperty("--glow-intensity", "0"));
        return;
      }
      let nearest = Infinity;
      for (const card of cards) {
        const cr = card.getBoundingClientRect();
        const d = Math.max(0, Math.hypot(e.clientX - (cr.left + cr.width / 2), e.clientY - (cr.top + cr.height / 2)) - Math.max(cr.width, cr.height) / 2);
        nearest = Math.min(nearest, d);
        const glow = d <= proximity ? 1 : d <= fade ? (fade - d) / (fade - proximity) : 0;
        card.style.setProperty("--glow-x", `${((e.clientX - cr.left) / cr.width) * 100}%`);
        card.style.setProperty("--glow-y", `${((e.clientY - cr.top) / cr.height) * 100}%`);
        card.style.setProperty("--glow-intensity", String(glow));
      }
      gsap.to(spot, { left: e.clientX - r.left, top: e.clientY - r.top, duration: 0.1, ease: "power2.out" });
      const target = nearest <= proximity ? 0.8 : nearest <= fade ? ((fade - nearest) / (fade - proximity)) * 0.8 : 0;
      gsap.to(spot, { opacity: target, duration: target > 0 ? 0.2 : 0.5, ease: "power2.out" });
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const cleanups = cards.map((card) => {
      let particles: HTMLElement[] = [];
      let timers: number[] = [];

      const enter = () => {
        const { width, height } = card.getBoundingClientRect();
        for (let i = 0; i < particleCount; i++) {
          timers.push(
            window.setTimeout(() => {
              const p = document.createElement("span");
              p.className = "bento__particle";
              p.style.left = `${Math.random() * width}px`;
              p.style.top = `${Math.random() * height}px`;
              card.appendChild(p);
              particles.push(p);
              gsap.fromTo(p, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: "back.out(1.7)" });
              gsap.to(p, { x: (Math.random() - 0.5) * 100, y: (Math.random() - 0.5) * 100, rotation: Math.random() * 360, duration: 2 + Math.random() * 2, ease: "none", repeat: -1, yoyo: true });
              gsap.to(p, { opacity: 0.3, duration: 1.5, ease: "power2.inOut", repeat: -1, yoyo: true });
            }, i * 90),
          );
        }
      };
      const leave = () => {
        timers.forEach(clearTimeout);
        timers = [];
        particles.forEach((p) => {
          gsap.killTweensOf(p);
          gsap.to(p, { scale: 0, opacity: 0, duration: 0.3, ease: "back.in(1.7)", onComplete: () => p.remove() });
        });
        particles = [];
        gsap.to(card, { x: 0, y: 0, duration: 0.3, ease: "power2.out" });
      };
      const move = (e: PointerEvent) => {
        const r = card.getBoundingClientRect();
        gsap.to(card, { x: (e.clientX - r.left - r.width / 2) * 0.04, y: (e.clientY - r.top - r.height / 2) * 0.04, duration: 0.3, ease: "power2.out" });
      };
      const click = (e: MouseEvent) => {
        const r = card.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        const reach = Math.max(Math.hypot(x, y), Math.hypot(x - r.width, y), Math.hypot(x, y - r.height), Math.hypot(x - r.width, y - r.height));
        const ripple = document.createElement("span");
        ripple.className = "bento__ripple";
        Object.assign(ripple.style, { width: `${reach * 2}px`, height: `${reach * 2}px`, left: `${x - reach}px`, top: `${y - reach}px` });
        card.appendChild(ripple);
        gsap.fromTo(ripple, { scale: 0, opacity: 1 }, { scale: 1, opacity: 0, duration: 0.8, ease: "power2.out", onComplete: () => ripple.remove() });
      };

      card.addEventListener("pointerenter", enter);
      card.addEventListener("pointerleave", leave);
      card.addEventListener("pointermove", move);
      card.addEventListener("click", click);
      return () => {
        card.removeEventListener("pointerenter", enter);
        card.removeEventListener("pointerleave", leave);
        card.removeEventListener("pointermove", move);
        card.removeEventListener("click", click);
        timers.forEach(clearTimeout);
        particles.forEach((p) => {
          gsap.killTweensOf(p);
          p.remove();
        });
        gsap.killTweensOf(card);
      };
    });

    return () => {
      window.removeEventListener("pointermove", onMove);
      cleanups.forEach((fn) => fn());
      gsap.killTweensOf(spot);
    };
  }, [particleCount, spotlightRadius]);

  return (
    <div ref={gridRef} className="bento" style={{ "--glow-color": glowColor, "--glow-radius": `${spotlightRadius}px` } as CSSProperties}>
      <div ref={spotRef} className="bento__spot" aria-hidden="true" />
      {items.map((it) => (
        <article key={it.title} className={cn("bento__card", it.image && "bento__card--image")}>
          {it.image && (
            <>
              <Image src={it.image} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="bento__photo photo" />
              <span className="bento__scrim" aria-hidden="true" />
            </>
          )}
          <div className="bento__head">
            <span className="bento__label">{it.label}</span>
            {it.icon && <span className="bento__icon">{it.icon}</span>}
          </div>
          <div className="bento__content">
            <h3 className="bento__title">{it.title}</h3>
            <p className="bento__text">{it.text}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
