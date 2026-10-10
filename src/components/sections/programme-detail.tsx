import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowIcon } from "@/components/ui/icons";
import { reveal } from "@/lib/reveal";

/* Sections of the programme pages (/programmes/[slug]). */

/**
 * Dark split: heading and photo stay pinned on one side while the topic list
 * scrolls past on the other. Each topic lights up as it reaches the middle of
 * the screen (CSS scroll-driven animation, so no script and no cost on
 * browsers without it; they show every row lit).
 */
export function TopicList({
  kicker,
  title,
  text,
  image,
  topics,
}: {
  kicker: string;
  title: ReactNode;
  text: ReactNode;
  image: string;
  topics: string[];
}) {
  return (
    <section className="ptopics">
      <div className="container-site ptopics__grid">
        <div className="ptopics__aside">
          <span className="kicker kicker--accent" {...reveal()}>
            {kicker}
          </span>
          <h2 className="ptopics__title" {...reveal(80)}>
            {title}
          </h2>
          <p className="ptopics__text" {...reveal(160)}>
            {text}
          </p>
          <div className="ptopics__media" {...reveal(220)}>
            <Image src={image} alt="" fill sizes="(min-width: 992px) 480px, 100vw" className="photo" />
          </div>
        </div>
        <ul className="ptopics__list">
          {topics.map((t) => (
            <li key={t} className="ptopics__row">
              <span className="ptopics__mark" aria-hidden="true" />
              {t}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export type Stage = { title: string; text: string; icon: ReactNode };

/** Stages joined by a line that fills as the visitor scrolls past (vertical on phones). */
export function StageTimeline({ stages }: { stages: Stage[] }) {
  return (
    <div className="stages">
      <span className="stages__track" aria-hidden="true">
        <span className="stages__fill" />
      </span>
      <ol className="stages__list">
        {stages.map((s, i) => (
          <li key={s.title} className="stages__item" {...reveal(i * 90)}>
            <span className="stages__icon">{s.icon}</span>
            <div>
              <h3 className="stages__title">{s.title}</h3>
              <p className="stages__text">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export type ProgrammeCard = { href: string; image: string; tag: string; title: string; text: string };

/** Large photo cards for the other programme areas. */
export function ProgrammeCards({ cards }: { cards: ProgrammeCard[] }) {
  return (
    <div className="pmore">
      {cards.map((c, i) => (
        <article key={c.href} className="hub-card" {...reveal(i * 120)}>
          <Link href={c.href} className="hub-card__media pmore__media" tabIndex={-1} aria-hidden="true">
            <Image src={c.image} alt="" fill sizes="(min-width: 992px) 670px, 100vw" className="photo" />
          </Link>
          <span className="kicker hub-card__tag">{c.tag}</span>
          <Link href={c.href} className="hub-card__title">
            {c.title}
          </Link>
          <p className="hub-card__text">{c.text}</p>
          <Link href={c.href} className="link-line" aria-label={`View ${c.title}`}>
            <span className="link-line__row">
              View Programme
              <ArrowIcon />
            </span>
            <span className="link-line__line" />
          </Link>
        </article>
      ))}
    </div>
  );
}
