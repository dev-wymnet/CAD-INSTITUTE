import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { CheckCircleIcon } from "@/components/ui/icons";
import { Marquee } from "@/components/ui/marquee";
import { reveal } from "@/lib/reveal";
import { cn } from "@/lib/utils";

/* Building blocks that mirror the reference's inner-page sections. */

/** Title left / text + button right (".future-top-wrap"). */
export function SplitHead({
  title,
  text,
  action,
  dark = false,
  narrow = false,
}: {
  title: ReactNode;
  text?: ReactNode;
  action?: { href: string; label: string };
  dark?: boolean;
  narrow?: boolean;
}) {
  return (
    <div className="head-split head-split--stack-md">
      <div className={narrow ? "head-split__title--narrow" : "head-split__title"} {...reveal()}>
        <h2 className={dark ? "text-white" : undefined}>{title}</h2>
      </div>
      {(text || action) && (
        <div className="head-split__aside" {...reveal(100)}>
          {text && <p className={dark ? "text-mist" : "text-slate"}>{text}</p>}
          {action && <ButtonLink href={action.href}>{action.label}</ButtonLink>}
        </div>
      )}
    </div>
  );
}

/** Centered label + title + details (".plan-top-wrap" / ".contact-top-wrap"). */
export function CenterHead({
  kicker,
  title,
  details,
  maxWidth = 687,
}: {
  kicker?: string;
  title: ReactNode;
  details?: ReactNode;
  maxWidth?: number;
}) {
  const titleReveal = reveal(100);
  return (
    <div className="head-center">
      {kicker && (
        <span className="kicker" {...reveal()}>
          {kicker}
        </span>
      )}
      <h2
        className={kicker ? "mt-[10px] mb-[10px]" : "mb-[10px]"}
        {...titleReveal}
        style={{ ...titleReveal.style, maxWidth }}
      >
        {title}
      </h2>
      {details && (
        <p className="max-w-[460px] text-[length:var(--p-l)] text-slate" {...reveal(200)}>
          {details}
        </p>
      )}
    </div>
  );
}

/** Small label left, large statement right (".about-top-wrap"). */
export function Statement({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="about__flex">
      <p className="about__label" {...reveal()}>
        {label}
      </p>
      <h2 className="about__statement" {...reveal(100)}>
        {children}
      </h2>
    </div>
  );
}

/** Three-column values grid (".value-grid-wrap"). */
export function ValuesGrid({ items }: { items: { title: string; text: string }[] }) {
  return (
    <div className="values">
      {items.map((it, i) => (
        <div key={it.title} className="value" {...reveal((i % 3) * 90)}>
          <h3 className="value__title">{it.title}</h3>
          <p className="value__text">{it.text}</p>
          <div className="value__line" />
        </div>
      ))}
    </div>
  );
}

/** Rows with title + meta, a short description and an action (".current-single-wrap"). */
export function ActionRows({
  rows,
}: {
  rows: { title: string; meta: string; text: string; href: string; action: string }[];
}) {
  return (
    <div className="orows">
      {rows.map((r, i) => (
        <div key={r.title} className="orow" {...reveal(Math.min(i, 4) * 60, "fade")}>
          <div className="orow__titles">
            <h3 className="orow__title">{r.title}</h3>
            <p className="orow__meta">{r.meta}</p>
          </div>
          <div className="orow__right">
            <p className="orow__text">{r.text}</p>
            <Link href={r.href} className="orow__btn">
              {r.action}
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}

export type Tile = { title: string; text: string; Icon?: LucideIcon; tone?: "grey" | "blue" | "accent" };

/** Large image beside a 2×2 grid of tiles (".next-grid-wrap" / ".choice"). */
export function ImageTiles({ image, alt, tiles }: { image: string; alt: string; tiles: Tile[] }) {
  return (
    <div className="tiles">
      <div className="tiles__img" {...reveal()}>
        <Image src={image} alt={alt} fill sizes="(min-width: 992px) 50vw, 100vw" className="photo" />
      </div>
      <div className="tiles__grid">
        {tiles.map(({ title, text, Icon, tone = "grey" }, i) => (
          <div key={title} className={cn("tile", tone === "blue" && "tile--blue", tone === "accent" && "tile--accent")} {...reveal(i * 80)}>
            {Icon ? <Icon aria-hidden="true" className="tile__icon" strokeWidth={1.6} /> : <span aria-hidden="true" />}
            <div className="tile__bottom">
              <h3 className="tile__title">{title}</h3>
              <p className="tile__text">{text}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Three tall feature cards: accent-tint, photo, blue (".future-item-wrap"). */
export function FeatureCards({
  cards,
}: {
  cards: { title: string; text: string; Icon: LucideIcon; image?: string; href?: string }[];
}) {
  return (
    <div className="fcards">
      {cards.map(({ title, text, Icon, image, href }, i) => {
        const tone = i === 1 ? "fcard--image" : i === 2 ? "fcard--blue" : "";
        const body = (
          <>
            {i === 1 && image && <Image src={image} alt="" fill sizes="(min-width: 992px) 33vw, 100vw" className="photo" />}
            <Icon aria-hidden="true" className="fcard__icon" strokeWidth={1.4} />
            <div>
              <h3 className="fcard__title">{title}</h3>
              <p className="fcard__text">{text}</p>
            </div>
          </>
        );
        return href ? (
          <Link key={title} href={href} className={cn("fcard", tone)} {...reveal(i * 100)}>
            {body}
          </Link>
        ) : (
          <div key={title} className={cn("fcard", tone)} {...reveal(i * 100)}>
            {body}
          </div>
        );
      })}
    </div>
  );
}

/** Rows with a dark rule and a hover image (".awards-item-wrap"). */
export function ImageRows({
  label,
  title,
  rows,
}: {
  label: string;
  title: ReactNode;
  rows: { title: string; sub: string; tag?: string; image: string }[];
}) {
  return (
    <>
      <div className="awards__top">
        <p className="awards__label" {...reveal()}>
          {label}
        </p>
        <h2 className="awards__title" {...reveal(100)}>
          {title}
        </h2>
      </div>
      <div className="awards__list">
        {rows.map((r, i) => (
          <div key={r.title} className="award" {...reveal(Math.min(i, 4) * 60, "fade")}>
            <Image src={r.image} alt="" width={230} height={266} className="award__img photo" />
            <div className="award__content">
              <div className="award__right">
                <div>
                  <h3 className="award__title">{r.title}</h3>
                  <p className="award__sub">{r.sub}</p>
                </div>
                {r.tag && <span className="award__tag">{r.tag}</span>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/** Feature comparison: labels on the left, three columns (".section.predicate"). */
export function CompareTable({
  columns,
  rows,
}: {
  columns: string[];
  rows: { label: string; values: boolean[] }[];
}) {
  const yes = (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
  const no = (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M7 7l10 10M17 7 7 17" />
    </svg>
  );
  return (
    <>
      {/* phones: one card per column instead of a table to swipe sideways */}
      <div className="compare__cards">
        {columns.map((col, c) => (
          <div key={col} className={cn("compare__card", c === columns.length - 1 && "compare__card--accent")} {...reveal(c * 90)}>
            <p className="compare__col-title">{col}</p>
            <ul className="compare__card-list">
              {rows.map((r) => (
                <li key={r.label} className={r.values[c] ? undefined : "is-off"}>
                  <span className={cn("compare__mark", r.values[c] ? "compare__mark--yes" : "compare__mark--no")}>
                    {r.values[c] ? yes : no}
                  </span>
                  {r.label}
                  {!r.values[c] && <span className="sr-only"> (not included)</span>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <CompareGrid columns={columns} rows={rows} yes={yes} no={no} />
    </>
  );
}

function CompareGrid({
  columns,
  rows,
  yes,
  no,
}: {
  columns: string[];
  rows: { label: string; values: boolean[] }[];
  yes: ReactNode;
  no: ReactNode;
}) {
  return (
    <div className="compare__scroll" {...reveal()}>
      <div className="compare__flex">
        <div className="compare__left">
          <p className="compare__label">What&apos;s included</p>
          {rows.map((r) => (
            <p key={r.label} className="compare__feature">
              {r.label}
            </p>
          ))}
        </div>
        <div className="compare__cols">
          {columns.map((col, c) => (
            <div key={col} className={cn("compare__col", c === columns.length - 1 && "compare__col--accent")}>
              <p className="compare__col-title">{col}</p>
              {rows.map((r) => (
                <span
                  key={r.label}
                  className={cn("compare__mark", r.values[c] ? "compare__mark--yes" : "compare__mark--no")}
                  aria-label={r.values[c] ? "Included" : "Not included"}
                >
                  {r.values[c] ? yes : no}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Scrolling strip of rounded photos (".career-flex-wrap"). */
export function ImageStrip({ images }: { images: string[] }) {
  return (
    <div className="strip" {...reveal()}>
      <Marquee duration={30}>
        {images.map((src) => (
          <Image key={src} src={src} alt="" width={382} height={260} className="strip__img photo" />
        ))}
      </Marquee>
    </div>
  );
}

/** Check-mark list in the light-page style (".marketing-list-wrap"). */
export function Ticks({ items, columns = 1 }: { items: string[]; columns?: 1 | 2 }) {
  return (
    <ul className={cn("ticks", columns === 2 && "ticks--2")}>
      {items.map((t) => (
        <li key={t}>
          <CheckCircleIcon />
          {t}
        </li>
      ))}
    </ul>
  );
}
