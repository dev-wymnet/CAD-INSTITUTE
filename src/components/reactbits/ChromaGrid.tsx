"use client";

// ChromaGrid: adapted from React Bits (https://reactbits.dev), MIT + Commons Clause, see ./NOTICE.md
// Local changes: responsive grid instead of fixed 320px columns, cards hold
// any footer content (prices, a real link) instead of opening new tabs on
// click, next/image, no demo data, and keyboard focus reveals colour too.

import Image from "next/image";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { gsap } from "gsap";

export type ChromaItem = {
  image: string;
  title: string;
  subtitle?: string;
  /** accent used for the card border and tint */
  color?: string;
  footer?: ReactNode;
};

type Setter = (v: number | string) => void;

export default function ChromaGrid({
  items,
  radius = 320,
  damping = 0.45,
  fadeOut = 0.6,
  ease = "power3.out",
  className = "",
}: {
  items: ChromaItem[];
  radius?: number;
  damping?: number;
  fadeOut?: number;
  ease?: string;
  className?: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const fadeRef = useRef<HTMLDivElement>(null);
  const setX = useRef<Setter | null>(null);
  const setY = useRef<Setter | null>(null);
  const pos = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    setX.current = gsap.quickSetter(el, "--x", "px") as Setter;
    setY.current = gsap.quickSetter(el, "--y", "px") as Setter;
    const { width, height } = el.getBoundingClientRect();
    pos.current = { x: width / 2, y: height / 2 };
    setX.current(pos.current.x);
    setY.current(pos.current.y);
  }, []);

  const moveTo = (x: number, y: number) => {
    gsap.to(pos.current, {
      x,
      y,
      duration: damping,
      ease,
      overwrite: true,
      onUpdate: () => {
        setX.current?.(pos.current.x);
        setY.current?.(pos.current.y);
      },
    });
    gsap.to(fadeRef.current, { opacity: 0, duration: 0.25, overwrite: true });
  };

  const leave = () => gsap.to(fadeRef.current, { opacity: 1, duration: fadeOut, overwrite: true });

  const reveal = (clientX: number, clientY: number) => {
    const r = rootRef.current?.getBoundingClientRect();
    if (r) moveTo(clientX - r.left, clientY - r.top);
  };

  return (
    <div
      ref={rootRef}
      className={`chroma ${className}`.trim()}
      style={{ "--r": `${radius}px` } as CSSProperties}
      onPointerMove={(e) => reveal(e.clientX, e.clientY)}
      onPointerLeave={leave}
      onFocusCapture={(e) => {
        const b = (e.target as HTMLElement).getBoundingClientRect();
        reveal(b.left + b.width / 2, b.top + b.height / 2);
      }}
      onBlurCapture={leave}
    >
      {items.map((c) => (
        <article
          key={c.title}
          className="chroma__card"
          style={{ "--card-color": c.color ?? "var(--c-accent)" } as CSSProperties}
          onMouseMove={(e) => {
            const card = e.currentTarget;
            const rect = card.getBoundingClientRect();
            card.style.setProperty("--mouse-x", `${e.clientX - rect.left}px`);
            card.style.setProperty("--mouse-y", `${e.clientY - rect.top}px`);
          }}
        >
          <span className="chroma__spot" aria-hidden="true" />
          <div className="chroma__img">
            <Image src={c.image} alt="" fill sizes="(min-width: 992px) 30vw, (min-width: 640px) 45vw, 100vw" />
          </div>
          <div className="chroma__body">
            <h3 className="chroma__title">{c.title}</h3>
            {c.subtitle && <p className="chroma__sub">{c.subtitle}</p>}
            {c.footer}
          </div>
        </article>
      ))}
      <div className="chroma__mask" aria-hidden="true" />
      <div ref={fadeRef} className="chroma__fade" aria-hidden="true" />
    </div>
  );
}
