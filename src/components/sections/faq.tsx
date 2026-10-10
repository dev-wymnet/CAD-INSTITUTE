"use client";

import { useId, useState } from "react";
import { reveal } from "@/lib/reveal";

export type FaqItem = { q: string; a: string };

/** "Frequently asked questions" accordion (light-grey items, +/− icon). */
export function Faq({ items, title = "Frequently Asked Questions" }: { items: FaqItem[]; title?: string }) {
  const [open, setOpen] = useState<number | null>(0);
  const base = useId();

  return (
    <section className="faq">
      <div className="container-site">
        <div className="faq__top">
          <span className="kicker" {...reveal()}>
            FAQ
          </span>
          <h2 className="faq__title" {...reveal(100)}>
            {title}
          </h2>
        </div>
        <div className="faq__list">
          {items.map((item, i) => {
            const isOpen = open === i;
            return (
              <div key={item.q} className="faq__item" data-open={isOpen} {...reveal(Math.min(i, 4) * 70)}>
                <button
                  type="button"
                  className="faq__q"
                  aria-expanded={isOpen}
                  aria-controls={`${base}-${i}`}
                  onClick={() => setOpen(isOpen ? null : i)}
                >
                  <span>{item.q}</span>
                  <span className="faq__icon" aria-hidden="true" />
                </button>
                <div id={`${base}-${i}`} className="faq__a" role="region">
                  <div>
                    <p>{item.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
