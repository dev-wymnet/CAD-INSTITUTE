"use client";

// FlowingMenu: adapted from React Bits (https://reactbits.dev), MIT + Commons Clause, see ./NOTICE.md
// Local changes: the marquee only runs while a row is hovered or focused (the
// original animated every row forever), rows carry a meta line and use
// next/link, images are rounded rectangles, and the marquee is aria-hidden.

import Link from "next/link";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ArrowIcon } from "@/components/ui/icons";

export type FlowItem = { href: string; title: string; meta?: string; image: string };

export default function FlowingMenu({ items, speed = 14 }: { items: FlowItem[]; speed?: number }) {
  return (
    <div className="flow">
      {items.map((item) => (
        <FlowRow key={item.href + item.title} {...item} speed={speed} />
      ))}
    </div>
  );
}

const closestEdge = (y: number, height: number) => (y < height / 2 ? "top" : "bottom");

function FlowRow({ href, title, meta, image, speed }: FlowItem & { speed: number }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const marqueeRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const loopRef = useRef<gsap.core.Tween | null>(null);

  useEffect(() => () => void loopRef.current?.kill(), []);

  const enter = (clientY?: number) => {
    const row = rowRef.current;
    const marquee = marqueeRef.current;
    const inner = innerRef.current;
    if (!row || !marquee || !inner) return;
    const rect = row.getBoundingClientRect();
    const edge = clientY === undefined ? "bottom" : closestEdge(clientY - rect.top, rect.height);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!loopRef.current && !reduce) {
      const part = inner.querySelector<HTMLElement>(".flow__part");
      if (part) loopRef.current = gsap.to(inner, { x: -part.offsetWidth, duration: speed, ease: "none", repeat: -1, paused: true });
    }
    loopRef.current?.play();
    gsap
      .timeline({ defaults: { duration: reduce ? 0 : 0.6, ease: "expo" } })
      .set(marquee, { y: edge === "top" ? "-101%" : "101%" }, 0)
      .set(inner, { y: edge === "top" ? "101%" : "-101%" }, 0)
      .to([marquee, inner], { y: "0%" }, 0);
  };

  const leave = (clientY?: number) => {
    const row = rowRef.current;
    const marquee = marqueeRef.current;
    const inner = innerRef.current;
    if (!row || !marquee || !inner) return;
    const rect = row.getBoundingClientRect();
    const edge = clientY === undefined ? "bottom" : closestEdge(clientY - rect.top, rect.height);
    gsap
      .timeline({ defaults: { duration: 0.6, ease: "expo" }, onComplete: () => void loopRef.current?.pause() })
      .to(marquee, { y: edge === "top" ? "-101%" : "101%" }, 0)
      .to(inner, { y: edge === "top" ? "101%" : "-101%" }, 0);
  };

  return (
    <div ref={rowRef} className="flow__row">
      <Link
        href={href}
        className="flow__link"
        onMouseEnter={(e) => enter(e.clientY)}
        onMouseLeave={(e) => leave(e.clientY)}
        onFocus={() => enter()}
        onBlur={() => leave()}
      >
        <span className="flow__title">{title}</span>
        {meta && <span className="flow__meta">{meta}</span>}
        <ArrowIcon className="flow__arrow" />
      </Link>
      <div ref={marqueeRef} className="flow__marquee" aria-hidden="true">
        <div ref={innerRef} className="flow__inner">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flow__part">
              <span className="flow__mtext">{title}</span>
              <span className="flow__img" style={{ backgroundImage: `url(${image})` }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
