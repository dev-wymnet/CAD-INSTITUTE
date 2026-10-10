import Link from "next/link";
import { Building, GraduationCap, Store, Timer, type LucideIcon } from "lucide-react";
import { ArrowIcon, BlocksIcon } from "@/components/ui/icons";
import { reveal } from "@/lib/reveal";

// Brief §21 visitor journeys, presented as the reference's stacked feedback cards.
const journeys: { who: string; area: string; text: string; cta: string; href: string; Icon: LucideIcon }[] = [
  {
    who: "Prospective Student",
    area: "Skills programmes",
    text: "Explore our technology programmes, choose your area, then enquire or apply for the next intake.",
    cta: "Explore Programmes",
    href: "/programmes",
    Icon: GraduationCap,
  },
  {
    who: "Short-Course Learner",
    area: "CAD Tech Bootcamps",
    text: "Find a bootcamp that fits your schedule, check the next cohort and register in a few minutes.",
    cta: "Find a Bootcamp",
    href: "/bootcamps",
    Icon: Timer,
  },
  {
    who: "Company or Government",
    area: "Corporate training",
    text: "Tell us what your team needs to learn and we will propose customised training around your goals.",
    cta: "Request a Proposal",
    href: "/corporate-training#request",
    Icon: Building,
  },
  {
    who: "Walk-in Customer",
    area: "Digital Hub & Tech Boutique",
    text: "Visit the Digital Hub & Tech Boutique for printing, online services, accessories and learning kits.",
    cta: "View Services",
    href: "/digital-hub",
    Icon: Store,
  },
];

export function Journeys() {
  return (
    <section className="paths">
      <div className="container-site">
        <div className="head-center paths__head">
          <h2 className="paths__title" {...reveal()}>
            Find Your Path at CAD Institute
          </h2>
          <p className="paths__details" {...reveal(100)}>
            Starting a career, upskilling, training a team or just printing a document: here&apos;s where to begin.
          </p>
        </div>

        <div className="paths__list">
          {journeys.map(({ who, area, text, cta, href, Icon }, i) => (
            <article key={who} className={`path-card path-card--${i + 1}`}>
              <BlocksIcon className="path-card__icon" />
              <p className="path-card__text">{text}</p>
              <div className="path-card__foot">
                <div className="path-card__who">
                  <span className="path-card__avatar">
                    <Icon aria-hidden="true" strokeWidth={1.6} />
                  </span>
                  <span>
                    <span className="path-card__name block">{who}</span>
                    <span className="path-card__role block">{area}</span>
                  </span>
                </div>
                <Link href={href} className="link-line">
                  <span className="link-line__row">
                    {cta}
                    <ArrowIcon />
                  </span>
                  <span className="link-line__line" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
