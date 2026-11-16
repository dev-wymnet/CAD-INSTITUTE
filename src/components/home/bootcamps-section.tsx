import Link from "next/link";
import { Bot, BrainCircuit, GraduationCap, Network, Presentation, Wifi, type LucideIcon } from "lucide-react";
import type { Bootcamp, BootcampCategory, BootcampCategorySlug, DeliveryFormat } from "@/lib/types";
import { formatDate, formatFee } from "@/lib/utils";
import { ArrowIcon, CheckCircleIcon } from "@/components/ui/icons";
import { ButtonLink } from "@/components/ui/button";
import { reveal } from "@/lib/reveal";
import { cn } from "@/lib/utils";
import { BootcampTabs } from "./bootcamp-tabs";

export const categoryIcons: Record<BootcampCategorySlug, LucideIcon> = {
  "ai-automation": BrainCircuit,
  "robotics-electronics": Bot,
  "iot-smart-technology": Wifi,
  "telecom-network": Network,
  "digital-business": Presentation,
};

/** Track icon, with a general one for tracks added later in the dashboard. */
export const iconForTrack = (slug: string): LucideIcon => categoryIcons[slug as BootcampCategorySlug] ?? GraduationCap;

export const formatLabel: Record<DeliveryFormat, string> = { physical: "In person", online: "Online", hybrid: "Hybrid" };

type Mode = "featured" | "all";

/**
 * Brief §9: the next cohorts by start date. Until management sets dates, one
 * featured course per track fills the slots so the section is never empty.
 */
export function upcomingBootcamps(bootcamps: Bootcamp[], categories: BootcampCategory[], count = 3) {
  const picked = bootcamps
    .filter((b) => b.nextCohort?.startDate)
    .sort((a, b) => a.nextCohort!.startDate!.localeCompare(b.nextCohort!.startDate!))
    .slice(0, count);
  for (const cat of categories) {
    if (picked.length >= count) break;
    const next = bootcamps.find((b) => b.category === cat.slug && b.featured && !picked.includes(b));
    if (next) picked.push(next);
  }
  return picked;
}

/**
 * Track tabs with pricing-style cards; "featured" shows 3 per track (homepage)
 * and, given `upcoming`, opens on an "Upcoming" tab first.
 */
export function BootcampTracks({
  categories,
  bootcamps,
  upcoming,
  mode = "featured",
  syncHash = false,
}: {
  categories: BootcampCategory[];
  bootcamps: Bootcamp[];
  upcoming?: Bootcamp[];
  mode?: Mode;
  syncHash?: boolean;
}) {
  const cta = mode === "featured" ? "register" : "view";
  const upcomingTab = upcoming?.length
    ? [
        {
          id: "upcoming",
          label: "Upcoming",
          panel: (
            <div className="camps__grid">
              {upcoming.map((b, i) => (
                <BootcampCard key={b.slug} bootcamp={b} Icon={iconForTrack(b.category)} featured={i % 3 === 1} cta={cta} />
              ))}
            </div>
          ),
        },
      ]
    : [];
  const trackTabs = categories.map((cat) => {
    const inTrack = bootcamps.filter((b) => b.category === cat.slug);
    const items = mode === "featured" ? inTrack.filter((b) => b.featured).slice(0, 3) : inTrack;
    return {
      id: cat.slug,
      label: cat.shortTitle,
      panel: (
        <div className="camps__grid">
          {items.map((b, i) => (
            <BootcampCard key={b.slug} bootcamp={b} Icon={iconForTrack(cat.slug)} featured={i % 3 === 1} cta={cta} />
          ))}
        </div>
      ),
    };
  });
  return <BootcampTabs tabs={[...upcomingTab, ...trackTabs]} syncHash={syncHash} />;
}

export function BootcampsSection({ categories, bootcamps }: { categories: BootcampCategory[]; bootcamps: Bootcamp[] }) {
  const upcoming = upcomingBootcamps(bootcamps, categories);
  return (
    <section className="camps" id="bootcamps">
      <Watermark text="BOOTCAMPS" />
      <div className="container-site camps__inner">
        <div className="head-center">
          <span className="kicker kicker--accent" {...reveal()}>
            CAD Tech Bootcamps
          </span>
          <h2 className="camps__title" {...reveal(100)}>
            Upcoming Bootcamps
          </h2>
          <p className="camps__details" {...reveal(200)}>
            Practical, career-focused courses in AI, robotics, IoT, networking and digital business, in person, online
            or hybrid.
          </p>
        </div>

        <div {...reveal(300)}>
          <BootcampTracks categories={categories} bootcamps={bootcamps} upcoming={upcoming} />
        </div>

        <div className="camps__more" {...reveal()}>
          <ButtonLink href="/bootcamps">View All {bootcamps.length} Bootcamps</ButtonLink>
        </div>

        <p className="camps__note">
          Bootcamps are CAD Institute short courses. They are not NSQ qualifications.
        </p>
      </div>
    </section>
  );
}

export function BootcampCard({
  bootcamp: b,
  Icon,
  featured,
  cta = "register",
}: {
  bootcamp: Bootcamp;
  Icon: LucideIcon;
  featured: boolean;
  cta?: "register" | "view";
}) {
  const openCohort = Boolean(b.nextCohort?.open);
  const details = [
    `Next cohort: ${b.nextCohort?.startDate ? formatDate(b.nextCohort.startDate) : (b.nextCohort?.name ?? "To be announced")}`,
    `Duration: ${b.duration ?? "To be announced"}`,
    `Format: ${b.format ? formatLabel[b.format] : "To be confirmed"}`,
    "Practical, hands-on sessions",
  ];
  const href = cta === "view" ? `/bootcamps/${b.slug}` : `/register?bootcamp=${b.slug}`;
  const label = cta === "view" ? "View Bootcamp" : openCohort ? "Register Now" : "Register Interest";

  return (
    <article className={cn("camp-card", featured && "camp-card--featured")}>
      <div className="camp-card__top">
        <span className="camp-card__icon">
          <Icon aria-hidden="true" strokeWidth={1.5} />
        </span>
        <p className="camp-card__price">
          <span className="camp-card__amount">{b.feeNaira == null ? "TBA" : formatFee(b.feeNaira)}</span>
          <span className="camp-card__per">/per person</span>
        </p>
      </div>
      <h3 className="camp-card__title">
        <Link href={`/bootcamps/${b.slug}`} className="hover:text-accent">
          {b.title}
        </Link>
      </h3>
      <p className="camp-card__text">{b.summary}</p>
      <div className="camp-card__btn">
        <Link href={href} className={cn("btn-fill", featured && "btn-fill--accent")}>
          <span>{label}</span>
          <ArrowIcon />
        </Link>
      </div>
      <p className="camp-card__features">Course details</p>
      <ul className="check-list">
        {details.map((d) => (
          <li key={d}>
            <CheckCircleIcon />
            {d}
          </li>
        ))}
      </ul>
    </article>
  );
}

/** Giant faded word behind a section heading (white→transparent at 6%). */
export function Watermark({ text }: { text: string }) {
  return (
    <svg className="camps__watermark" viewBox="0 0 1440 300" aria-hidden="true" preserveAspectRatio="xMidYMin meet">
      <defs>
        <linearGradient id={`wm-${text}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#06122a" stopOpacity="0" />
        </linearGradient>
      </defs>
      <text
        x="720"
        y="262"
        textAnchor="middle"
        textLength="1400"
        lengthAdjust="spacingAndGlyphs"
        fontSize="320"
        fontWeight="700"
        fill={`url(#wm-${text})`}
        fillOpacity="0.06"
        style={{ fontFamily: "var(--font-inter)" }}
      >
        {text}
      </text>
    </svg>
  );
}
