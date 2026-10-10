import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { Programme } from "@/lib/types";
import { accreditationLabel } from "@/lib/accreditation";
import { futureAreas } from "@/content/programmes";
import { ButtonLink } from "@/components/ui/button";
import { ArrowIcon } from "@/components/ui/icons";
import { TiltOnScroll } from "@/components/motion/tilt-on-scroll";
import { BubbleArea } from "@/components/motion/bubble-area";
import { inView, reveal } from "@/lib/reveal";

const titleImages = [
  "/images/placeholder/smart-lock-app.jpg",
  "/images/placeholder/fibre-strands-blue.jpg",
  "/images/placeholder/arduino-uno-closeup.jpg",
  "/images/placeholder/breadboard-jumpers.jpg",
];

export function TechAreas({ programmes }: { programmes: Programme[] }) {
  return (
    <section className="areas" id="programmes">
      <div className="container-site">
        <h2 className="areas__top areas__title" aria-label="Our tech areas">
          <span className="block" aria-hidden="true" {...reveal()}>
            Our Tech
          </span>
          <span className="areas__title-row" aria-hidden="true" {...reveal(100)}>
            <span>Are</span>
            <span className="areas__media" {...inView}>
              {titleImages.map((src, i) => (
                <Image
                  key={src}
                  src={src}
                  alt=""
                  fill
                  sizes="360px"
                  className="areas__media-img"
                  style={{ "--i": i } as CSSProperties}
                />
              ))}
              <span className="areas__media-mark" />
            </span>
            <span>as</span>
          </span>
        </h2>

        <div className="areas__list">
          {programmes.map((p) => {
            const label = accreditationLabel(p);
            const href = `/programmes/${p.slug}`;
            return (
              <div key={p.slug} className="areas__item">
                <TiltOnScroll className="area-card">
                  <BubbleArea label="Explore" className="area-card__media">
                    <Link href={href} aria-label={`Explore ${p.title}`} className="absolute inset-0">
                      <Image src={p.image} alt="" fill sizes="(min-width: 1390px) 1360px, 100vw" className="photo" />
                    </Link>
                  </BubbleArea>
                  <div className="area-card__meta">
                    <div className="area-card__left">
                      <Link href={href} className="area-card__name">
                        {p.shortTitle}
                      </Link>
                      <span className="area-card__sub">{p.highlights.join(" · ")}</span>
                      {label && <span className="area-card__label">{label}</span>}
                    </div>
                    <Link href={href} className="link-line">
                      <span className="link-line__row">
                        Explore Programme
                        <ArrowIcon />
                      </span>
                      <span className="link-line__line" />
                    </Link>
                  </div>
                </TiltOnScroll>
              </div>
            );
          })}

          <div className="areas__item">
            <TiltOnScroll className="area-card area-card--next">
              <div>
                <p className="text-[18px] font-semibold">Coming next at CAD</p>
                <p className="h2-size mt-4 max-w-[640px]">The Next Frontier of Technology Skills</p>
              </div>
              <ul className="mark-list">
                {futureAreas.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </TiltOnScroll>
          </div>
        </div>

        <div className="areas__more" {...reveal()}>
          <ButtonLink href="/programmes">View All Programmes</ButtonLink>
        </div>
      </div>
    </section>
  );
}
