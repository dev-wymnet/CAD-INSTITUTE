import Link from "next/link";
import { Marquee } from "@/components/ui/marquee";
import { AsteriskIcon } from "@/components/ui/icons";
import { reveal } from "@/lib/reveal";

const phrases = ["Apply Now", "Build Your Foundation", "Develop Your Skills", "Shape Your Future"];

function Items() {
  return (
    <>
      {phrases.map((p) => (
        <span key={p} className="cta__item">
          <span className="cta__title">{p}</span>
          <AsteriskIcon className="cta__icon" />
        </span>
      ))}
    </>
  );
}

/** Two crossing ribbons scrolling in opposite directions (reference CTA, 30s loop). */
export function CtaRibbons() {
  return (
    <section className="cta">
      <Link href="/apply" aria-label="Apply now" className="block" {...reveal()}>
        <div className="cta__ribbon cta__ribbon--1">
          <Marquee duration={30}>
            <Items />
          </Marquee>
        </div>
        <div className="cta__ribbon cta__ribbon--2">
          <Marquee duration={30} reverse>
            <Items />
          </Marquee>
        </div>
      </Link>
    </section>
  );
}
