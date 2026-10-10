import type { CSSProperties, ReactNode } from "react";
import SpotlightCard from "@/components/reactbits/SpotlightCard";
import { LiveBackground, type LiveBackgroundVariant } from "@/components/motion/live-background";
import { reveal } from "@/lib/reveal";
import { cn } from "@/lib/utils";

/* Richer inner-page sections built on React Bits components. */

/** Full-width dark band with an optional live background and a centred head. */
export function DarkBand({
  id,
  kicker,
  title,
  text,
  background,
  className,
  children,
}: {
  id?: string;
  kicker?: string;
  title?: ReactNode;
  text?: ReactNode;
  background?: LiveBackgroundVariant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={cn("dband", className)}>
      {background && <LiveBackground variant={background} className="dband__live" />}
      <div className="container-site dband__inner">
        {(kicker || title || text) && (
          <div className="dband__head">
            {kicker && (
              <span className="kicker kicker--accent" {...reveal()}>
                {kicker}
              </span>
            )}
            {title && (
              <h2 className="dband__title" {...reveal(100)}>
                {title}
              </h2>
            )}
            {text && (
              <p className="dband__text" {...reveal(200)}>
                {text}
              </p>
            )}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}

export type SpotlightItem = { title: string; text?: string; icon?: ReactNode };

/** Cards lit by a spotlight that follows the pointer (React Bits SpotlightCard). */
export function SpotlightGrid({ items, columns = 3 }: { items: SpotlightItem[]; columns?: 2 | 3 | 4 }) {
  return (
    <div className={cn("sgrid", `sgrid--${columns}`)}>
      {items.map((it, i) => (
        <div key={it.title} className="sgrid__cell" {...reveal((i % columns) * 90)}>
          <SpotlightCard
            className="sgrid__card"
            spotlightColor="#3ddcff"
            intensity={0.22}
            spotlightSize={260}
            proximity={120}
            style={{ "--spotlight-card-surface": "var(--c-dark-field)" } as CSSProperties}
          >
            {it.icon && <span className="sgrid__icon">{it.icon}</span>}
            <h3 className="sgrid__title">{it.title}</h3>
            {it.text && <p className="sgrid__text">{it.text}</p>}
          </SpotlightCard>
        </div>
      ))}
    </div>
  );
}
