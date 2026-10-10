import type { Metadata } from "next";
import { createElement } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBootcamp, getBootcampCategories, getBootcamps, getSiteSettings } from "@/lib/data";
import { formatDate, formatFee } from "@/lib/utils";
import { audienceForTrack, focusForTrack, imagesForTrack } from "@/content/pages";
import { whatsappLink } from "@/content/site";
import { LightNav } from "@/components/sections/inner-hero";
import { DarkBand } from "@/components/sections/rich";
import FlowingMenu from "@/components/reactbits/FlowingMenu";
import BorderGlow from "@/components/reactbits/BorderGlow";
import { FaqSection } from "@/components/sections/faq-section";
import { formatLabel, iconForTrack } from "@/components/home/bootcamps-section";
import { ButtonLink } from "@/components/ui/button";
import { CheckCircleIcon } from "@/components/ui/icons";
import { WhatsAppIcon } from "@/components/ui/social-icons";
import { CtaRibbons } from "@/components/home/cta-ribbons";
import { reveal } from "@/lib/reveal";
import { JsonLd, courseJsonLd } from "@/components/seo/json-ld";

// Every slug is prerendered by generateStaticParams. The page reads params at
// the top level (not inside <Suspense>) so an unknown slug can still return a
// real 404 status; that makes navigations into it blocking, which is fine here.
export const instant = false;

export async function generateStaticParams() {
  return (await getBootcamps()).map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const b = await getBootcamp((await params).slug);
  if (!b) return {};
  // "IoT Project Bootcamp" already ends with the word
  const title = /bootcamp$/i.test(b.title) ? b.title : `${b.title} Bootcamp`;
  return { title, description: b.summary };
}

export default async function BootcampPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = await getBootcamp(slug);
  if (!b) notFound();

  const [categories, all, settings] = await Promise.all([getBootcampCategories(), getBootcamps(), getSiteSettings()]);
  const cat = categories.find((c) => c.slug === b.category)!;
  const tba = "To be announced";
  const seats =
    b.nextCohort?.seatsLeft != null && b.nextCohort?.seatsTotal != null
      ? b.nextCohort.seatsLeft === 0
        ? "Fully booked"
        : `${b.nextCohort.seatsLeft} of ${b.nextCohort.seatsTotal} left`
      : tba;

  const rows: [string, string][] = [
    ["Next cohort", b.nextCohort?.startDate ? formatDate(b.nextCohort.startDate) : (b.nextCohort?.name ?? tba)],
    ["Schedule", b.nextCohort?.schedule ?? tba],
    ["Duration", b.duration ?? tba],
    ["Format", b.format ? formatLabel[b.format] : "To be confirmed"],
    ["Instructor", b.instructor ?? tba],
    ["Seats", seats],
  ];

  return (
    <>
      <JsonLd data={courseJsonLd({ name: b.title, description: b.summary, path: `/bootcamps/${b.slug}`, feeNaira: b.feeNaira })} />
      <LightNav />
      <section className="ptop pb-[var(--g-6xl)]">
        <div className="container-site">
          <div className="psingle">
            <div className="psingle__top">
              <Link href={`/bootcamps#${cat.slug}`} className="kicker" {...reveal()}>
                {cat.title}
              </Link>
              <h1 className="h2-size max-w-[820px]" {...reveal(80)}>
                {b.title}
              </h1>
              <p className="max-w-[560px] text-[length:var(--p-l)] text-slate" {...reveal(160)}>
                {b.summary}
              </p>
            </div>

            <div className="psingle__body">
              <div className="psingle__left" {...reveal()}>
                <div className="psingle__head">
                  <span className="psingle__icon">
                    {createElement(iconForTrack(b.category), { "aria-hidden": true, strokeWidth: 1.5 })}
                  </span>
                  <p className="psingle__name">{cat.shortTitle} Track</p>
                </div>

                <div className="psingle__block">
                  <h2 className="psingle__h">Who it&apos;s for</h2>
                  <p className="text-[length:var(--p-l)] text-slate">{b.audience ?? audienceForTrack(b.category)}</p>
                </div>

                <div className="psingle__block">
                  <h2 className="psingle__h">Learning outcomes</h2>
                  <ul className="check-list">
                    {(b.outcomes?.length ? b.outcomes : focusForTrack(b.category)).map((o) => (
                      <li key={o}>
                        <CheckCircleIcon />
                        {o}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="psingle__block">
                  <h2 className="psingle__h">Good to know</h2>
                  <p className="text-[length:var(--p-l)] text-slate">
                    This is a CAD Institute short course, not an NSQ qualification. Our team confirms assessment and
                    certificate details when you register.
                  </p>
                </div>
              </div>

              <div className="price-sticky" {...reveal(120)}>
                <BorderGlow
                  backgroundColor="#111616"
                  borderRadius={20}
                  glowColor="190 100 62"
                  colors={["#3ddcff", "#7970ff", "#3ddcff"]}
                  glowRadius={36}
                  edgeSensitivity={26}
                >
                  <aside className="price-card" aria-label="Fee and registration">
                    <p className="price-card__label">Course fee</p>
                    <p className="price-card__price">{b.feeNaira == null ? "To be announced" : formatFee(b.feeNaira)}</p>
                    <div className="price-card__rows">
                      {rows.map(([k, v]) => (
                        <div key={k} className="price-card__row">
                          <span>{k}</span>
                          <span>{v}</span>
                        </div>
                      ))}
                    </div>
                    <div className="price-card__actions">
                      <ButtonLink href={`/register?bootcamp=${b.slug}`} block>
                        {b.nextCohort?.open ? "Register Now" : "Register Interest"}
                      </ButtonLink>
                      <a
                        href={whatsappLink(`Hello CAD Institute, I'd like to know more about the ${b.title} bootcamp.`, settings.contact.whatsapp)}
                        className="wa-btn"
                    >
                        <WhatsAppIcon />
                        Enquire on WhatsApp
                      </a>
                    </div>
                  </aside>
                </BorderGlow>
              </div>
            </div>
          </div>
        </div>
      </section>

      <DarkBand kicker={`${cat.shortTitle} Track`} title={`More in ${cat.shortTitle}`} text={cat.summary}>
        <FlowingMenu
          items={all
            .filter((o) => o.category === b.category && o.slug !== b.slug)
            .map((o, i) => ({
              title: o.title,
              meta: o.feeNaira == null ? "Fee to be announced" : formatFee(o.feeNaira),
              href: `/bootcamps/${o.slug}`,
              image: imagesForTrack(b.category)[i % imagesForTrack(b.category).length],
            }))}
        />
      </DarkBand>

      <FaqSection topic="bootcamps" />
      <CtaRibbons />
    </>
  );
}
