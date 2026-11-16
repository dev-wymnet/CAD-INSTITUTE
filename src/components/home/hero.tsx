import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Cpu, GraduationCap, MessageCircle } from "lucide-react";
import { ENQUIRE_HREF, site } from "@/content/site";
import { ButtonLink } from "@/components/ui/button";
import { Odometer } from "@/components/ui/odometer";
import { Marquee } from "@/components/ui/marquee";
import { ArrowIcon } from "@/components/ui/icons";
import { Backdrop } from "@/components/sections/backdrop";
import { CircuitSignals } from "@/components/motion/circuit-signals";
import { Eyebrow } from "@/components/sections/inner-hero";
import { inView, reveal } from "@/lib/reveal";
import { cn } from "@/lib/utils";

type HeroStats = { bootcamps: number; areas: number };

export function Hero({ stats }: { stats: HeroStats }) {
  return (
    <section className="hero">
      <Backdrop variant="home" />
      <CircuitSignals className="hero__circuit" />

      <div className="container-site hero__inner">
        <div className="hero__top">
          <Eyebrow tag="CAD" text={site.tagline} href="/about" />

          <h1 className="hero__title h2-size" {...reveal(100)}>
            {site.headline}
          </h1>

          <p className="hero__details" {...reveal(200)}>
            {site.areas.join(" • ")}
          </p>

          <div className="hero__buttons" {...reveal(300)}>
            <ButtonLink href="/programmes">Explore Programmes</ButtonLink>
            <Link href={ENQUIRE_HREF} className="btn-ghost">
              <MessageCircle aria-hidden="true" strokeWidth={1.8} />
              Enquire Now
            </Link>
            <Link href="/apply" className="btn-ghost">
              <GraduationCap aria-hidden="true" strokeWidth={1.8} />
              Apply Now
            </Link>
          </div>

          <Link href="/digital-hub" className="hero__hub" {...reveal(350)}>
            Visit the CAD Digital Hub &amp; Tech Boutique
            <ArrowIcon />
          </Link>
        </div>

        <div className="hero__cards">
          <div className="hero__row hero__row--desktop">
            {cards(stats, true)}
          </div>
        </div>
      </div>

      <div className="hero__row--loop" {...reveal(400)}>
        <Marquee duration={50} trackClassName="hero__loop-track">
          {cards(stats, false)}
        </Marquee>
      </div>
    </section>
  );
}

function cards(stats: HeroStats, eager: boolean): ReactNode[] {
  const r = (i: number) => (eager ? reveal(400 + i * 90) : {});
  return [
    <div key="photo" className="hc hc--wide hc-photo" {...r(0)}>
      <Image
        src="/images/placeholder/young-man-laptop.jpg"
        alt="A learner working on a laptop"
        fill
        sizes="325px"
        className="photo"
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : "auto"}
      />
    </div>,

    <div key="partner" className="hc hc-partner" {...r(1)}>
      <Odometer value={stats.bootcamps} className="hc-odo" />
      <p className="hc-partner__text">Bootcamps and short courses</p>
    </div>,

    <div key="trust" className="hc hc-glass hc-trust" {...r(2)}>
      <p className="hc-glass__text">Learn by Building Real Systems</p>
      <Cpu aria-hidden="true" className="hc-trust__art" strokeWidth={0.9} />
    </div>,

    <div key="chart" className="hc hc-glass hc-chart" {...r(3)}>
      <p className="hc-glass__text">From Code to Secure Systems</p>
      <div className="hc-chart__bars" {...inView}>
        {[38, 22, 100, 46].map((h, i) => (
          <span
            key={i}
            className={cn("hc-chart__bar", i === 2 && "hc-chart__bar--accent")}
            style={{ "--h": `${h}%`, "--i": i } as CSSProperties}
          />
        ))}
      </div>
    </div>,

    <div key="areas" className="hc hc--wide hc-location" {...r(4)}>
      <Odometer value={stats.areas} className="hc-odo" />
      <p className="hc-location__text">Qualifications and programmes, one practical institute</p>
      <ul className="mark-list hc-location__tags">
        {["Computer Science", "AI", "Cybersecurity"].map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <div className="hc-location__art" aria-hidden="true">
        <Image src="/images/placeholder/raspberry-pi-board.jpg" alt="" fill sizes="280px" className="photo" />
      </div>
    </div>,
  ];
}
