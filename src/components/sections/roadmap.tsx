import type { CSSProperties } from "react";
import { inView, reveal } from "@/lib/reveal";

export type Milestone = { title: string; text: string };

/**
 * Dark staggered timeline (the reference's "ambition" section): four
 * milestones placed right / left / right / centre along a faint curve; each
 * lights up as it scrolls into view.
 */
export function Roadmap({ sub, title, milestones }: { sub: string; title: string; milestones: Milestone[] }) {
  return (
    <section className="roadmap">
      <div className="roadmap__glow" aria-hidden="true" />
      <div className="container-site">
        <div className="roadmap__top">
          <span className="roadmap__dot" {...reveal()} />
          <p className="roadmap__sub" {...reveal(80)}>
            {sub}
          </p>
          <h2 className="roadmap__title" {...reveal(160)}>
            {title}
          </h2>
        </div>

        <div className="roadmap__wrap">
          <svg className="roadmap__path" viewBox="0 0 1360 1100" preserveAspectRatio="none" aria-hidden="true">
            <path
              d="M1180 60 C 1240 260, 300 200, 260 420 S 1100 520, 1020 760 S 640 900, 680 1080"
              fill="none"
              stroke="color-mix(in oklab, var(--c-accent) 55%, transparent)"
              strokeWidth="1.5"
              strokeDasharray="6 10"
            />
          </svg>
          <div className="roadmap__all">
            {milestones.slice(0, 4).map((m, i) => (
              <div key={m.title} className={`milestone milestone--${i + 1}`} {...inView}>
                <div className="milestone__inner" style={{ "--i": i } as CSSProperties}>
                  <span className="milestone__dot" aria-hidden="true" />
                  <div className="milestone__body">
                    <h3 className="milestone__title">{m.title}</h3>
                    <p className="milestone__text">{m.text}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
