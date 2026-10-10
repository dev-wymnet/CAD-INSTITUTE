import type { Metadata } from "next";
import Link from "next/link";
import { LightNav } from "@/components/sections/inner-hero";
import { ButtonLink } from "@/components/ui/button";
import { CtaRibbons } from "@/components/home/cta-ribbons";
import { reveal } from "@/lib/reveal";

export const metadata: Metadata = {
  title: "Page Not Found",
};

const links = [
  { label: "Programmes", href: "/programmes" },
  { label: "Bootcamps", href: "/bootcamps" },
  { label: "Corporate Training", href: "/corporate-training" },
  { label: "Digital Hub & Tech Boutique", href: "/digital-hub" },
  { label: "Admissions", href: "/admissions" },
  { label: "Contact", href: "/contact" },
];

/** Custom 404 (reference "._404"): faint giant numerals behind the message. */
export default function NotFound() {
  return (
    <>
      <LightNav />
      <section className="e404">
        <svg className="e404__bg" viewBox="0 0 886 376" aria-hidden="true">
          <defs>
            <linearGradient id="e404-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#e3e3e3" />
              <stop offset="1" stopColor="#ffffff" />
            </linearGradient>
          </defs>
          <text
            x="443"
            y="338"
            textAnchor="middle"
            textLength="880"
            lengthAdjust="spacingAndGlyphs"
            fontSize="460"
            fontWeight="600"
            letterSpacing="-20"
            fill="url(#e404-fill)"
          >
            404
          </text>
        </svg>
        <div className="container-site">
          <div className="e404__wrap">
            <h1 className="e404__title h2-size" {...reveal()}>
              Page Not Found
            </h1>
            <p className="e404__text" {...reveal(100)}>
              The page you&apos;re looking for has moved or doesn&apos;t exist yet. Let&apos;s get you back on track.
            </p>
            <div {...reveal(200)}>
              <ButtonLink href="/">Back to Home</ButtonLink>
            </div>
            <nav className="e404__links" aria-label="Popular pages" {...reveal(300)}>
              {links.map((l) => (
                <Link key={l.href} href={l.href}>
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </section>
      <CtaRibbons />
    </>
  );
}
