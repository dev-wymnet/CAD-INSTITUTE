import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Crosshair, Gauge, PencilRuler, Presentation, Wrench } from "lucide-react";
import { getBootcamps, getProductCategories, getProgramme, getProgrammes, getSiteSettings } from "@/lib/data";
import { accreditationLabel, awardingFact, isQualification, publicQualificationFocus, qualificationLabel } from "@/lib/accreditation";
import type { Programme } from "@/lib/types";
import type { FaqItem } from "@/components/sections/faq";
import { imagesForTrack } from "@/content/pages";
import { whatsappLink } from "@/content/site";
import { SplitHead } from "@/components/sections/blocks";
import { DarkBand } from "@/components/sections/rich";
import { ProgrammeCards, StageTimeline, TopicList, type Stage } from "@/components/sections/programme-detail";
import { ScrollCharReveal } from "@/components/motion/scroll-char-reveal";
import FlowingMenu from "@/components/reactbits/FlowingMenu";
import ScrollExpand from "@/components/reactbits/ScrollExpand";
import BorderGlow from "@/components/reactbits/BorderGlow";
import { FaqSection } from "@/components/sections/faq-section";
import { ButtonLink } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/social-icons";
import { CtaRibbons } from "@/components/home/cta-ribbons";
import { reveal } from "@/lib/reveal";
import { JsonLd, courseJsonLd } from "@/components/seo/json-ld";

// Every slug is prerendered by generateStaticParams. The page reads params at
// the top level (not inside <Suspense>) so an unknown slug can still return a
// real 404 status; that makes navigations into it blocking, which is fine here.
export const instant = false;

export async function generateStaticParams() {
  return (await getProgrammes()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getProgramme((await params).slug);
  if (!p) return {};
  return { title: p.title, description: p.summary };
}

const iconProps = { "aria-hidden": true, strokeWidth: 1.6 } as const;

// The same five stages every CAD project follows (see /projects).
const stages: Stage[] = [
  { title: "Problem", text: "Start with a real need: a task to automate, a fault to detect, a space to make smarter.", icon: <Crosshair {...iconProps} /> },
  { title: "Design", text: "Sketch the system, choose components and plan how they connect.", icon: <PencilRuler {...iconProps} /> },
  { title: "Build", text: "Write the code, wire the hardware or configure the system, then put it together.", icon: <Wrench {...iconProps} /> },
  { title: "Test", text: "Measure, troubleshoot and improve until it works reliably.", icon: <Gauge {...iconProps} /> },
  { title: "Final Project", text: "Present the working build with photos, video and documentation.", icon: <Presentation {...iconProps} /> },
];

/** "a", "a and b", "a, b and c" */
function listSentence(items: string[]) {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/**
 * Go-live brief §10: entry requirements, duration, delivery format, fees,
 * application steps and the awarding institution, answered only from details
 * management has confirmed in the dashboard (empty ones are left out).
 */
function programmeFaqs(p: Programme): FaqItem[] {
  const name = p.shortTitle;
  const awarding = awardingFact(p);
  const items: (FaqItem | null)[] = [
    p.admissionRequirements ? { q: `What are the entry requirements for the ${name}?`, a: p.admissionRequirements } : null,
    p.duration ? { q: `How long does the ${name} take?`, a: p.duration } : null,
    p.deliveryFormat ? { q: `How is the ${name} delivered?`, a: p.deliveryFormat } : null,
    p.fees ? { q: `How much does the ${name} cost?`, a: p.fees } : null,
    awarding?.[0] === "Awarded by" ? { q: `Who awards the ${name}?`, a: `${awarding[1]}.` } : null,
    {
      q: `How do I apply for the ${name}?`,
      a: "Complete the online application on this page, or request programme details first. Our admissions team will contact you by phone, WhatsApp or email, answer your questions and confirm the next intake and how to enrol.",
    },
  ];
  return items.filter((f): f is FaqItem => f !== null);
}

export default async function ProgrammePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getProgramme(slug);
  if (!p) notFound();

  const label = accreditationLabel(p);
  const focus = publicQualificationFocus(p);
  const [all, bootcamps, productCategories, settings] = await Promise.all([
    getProgrammes(),
    getBootcamps(),
    getProductCategories(),
    getSiteSettings(),
  ]);
  const related = bootcamps.filter((b) => b.category === p.bootcampTrack);
  const kits = productCategories.filter((c) => c.supports === p.slug);
  const trackPhotos = imagesForTrack(p.bootcampTrack);

  // Only confirmed facts get a row; the rest are named once instead of a column of "to be confirmed".
  const qualification = isQualification(p);
  const awarding = awardingFact(p);
  const facts: [string, string | null | undefined][] = [
    ...(qualification ? ([["Qualification", qualificationLabel[p.qualificationType ?? "skills"]]] as [string, string][]) : []),
    ...(awarding ? [awarding] : []),
    [qualification ? "Accreditation" : "Status", label],
    ...(qualification ? [] : ([["Qualification", focus]] as [string, string | null][])),
    ["Duration", p.duration],
    ["Delivery format", p.deliveryFormat],
    ["Fees", p.fees],
    ["Entry requirements", p.admissionRequirements],
    ["Assessment", p.assessment],
    ["Certification", p.certification],
  ];
  const known = facts.filter((f): f is [string, string] => Boolean(f[1]));
  const optional = new Set(["Status", "Qualification", "Accreditation"]);
  const pending = facts.filter(([k, v]) => !v && !optional.has(k)).map(([k]) => k.toLowerCase());

  return (
    <>
      <JsonLd data={courseJsonLd({ name: p.title, description: p.summary, path: `/programmes/${p.slug}` })} />
      <ScrollExpand
        src={p.image}
        alt=""
        eager
        className="xbanner"
        title={<h1 className="xbanner__title">{p.shortTitle}</h1>}
        scrollHint="Scroll to explore"
        useWindowScroll
        scrollDistance={0.9}
        holdDistance={0.15}
        startWidth={46}
        startHeight={56}
        narrowStartWidth={86}
        narrowStartHeight={46}
        overlayScrim={0.55}
      >
        <p className="xbanner__text">{p.summary}</p>
      </ScrollExpand>

      <section className="about pov">
        <div className="container-site">
          <div className="about__flex">
            <p className="about__label" {...reveal()}>
              Programme Overview
            </p>
            <div {...reveal(100)}>
              <ScrollCharReveal className="about__statement" as="p">
                {p.overview ?? p.summary}
              </ScrollCharReveal>
              <ul className="pov__focus" aria-label="Focus areas">
                {p.highlights.map((h) => (
                  <li key={h}>
                    <span className="ptopics__mark" aria-hidden="true" />
                    {h}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <TopicList
        kicker="What You'll Learn"
        title={`${p.topics.length} Practical Topics`}
        text="Each topic pairs clear teaching with hands-on practice and comes together in a finished, tested project."
        image={p.secondImage ?? p.image}
        topics={p.topics}
      />

      <section className="pstages">
        <div className="container-site">
          <SplitHead title="Project-Led, Start to Finish" text={p.approach ?? "Every topic is taught through practice and finishes with a tested, working project."} />
          <StageTimeline stages={stages} />
        </div>
      </section>

      <section className="papply" id="apply">
        <div className="container-site papply__grid">
          <div className="papply__head">
            <span className="kicker" {...reveal()}>
              Programme Details
            </span>
            <h2 className="papply__title" {...reveal(80)}>
              Ready to Build These Skills?
            </h2>
            <p className="papply__text" {...reveal(160)}>
              Apply now and our admissions team will contact you about the next intake, entry requirements and how to
              enrol.
            </p>
            <div {...reveal(220)}>
              <ButtonLink href={`/contact?programme=${p.slug}#message`} variant="light">
                Request Programme Details
              </ButtonLink>
            </div>
          </div>

          <div className="price-sticky papply__card" {...reveal(120)}>
            <BorderGlow
              backgroundColor="#12233f"
              borderRadius={20}
              glowColor="172 66 50"
              colors={["#2dd4bf", "#4f8cff", "#2dd4bf"]}
              glowRadius={36}
              edgeSensitivity={26}
            >
              <aside className="price-card" aria-label="Programme details and application">
                <p className="price-card__label">Next intake</p>
                <p className="price-card__price">{p.nextIntake ?? "To be announced"}</p>
                <div className="price-card__rows">
                  <div className="price-card__row">
                    <span>Practical topics</span>
                    <span>{p.topics.length}</span>
                  </div>
                  <div className="price-card__row">
                    <span>Learning style</span>
                    <span>Hands-on, project-led</span>
                  </div>
                  {known.map(([k, v]) => (
                    <div key={k} className="price-card__row">
                      <span>{k}</span>
                      <span>{v}</span>
                    </div>
                  ))}
                </div>
                {pending.length > 0 && (
                  <p className="price-card__note">
                    {listSentence(pending).replace(/^./, (c) => c.toUpperCase())} will be confirmed by our admissions
                    team.
                  </p>
                )}
                <div className="price-card__actions">
                  <ButtonLink href={`/apply?programme=${p.slug}`} block>
                    Apply for This Programme
                  </ButtonLink>
                  <a
                    href={whatsappLink(`Hello CAD Institute, I'd like to know more about the ${p.title} programme.`, settings.contact.whatsapp)}
                    className="wa-btn"
                  >
                    <WhatsAppIcon />
                    Enquire on WhatsApp
                  </a>
                </div>
              </aside>
            </BorderGlow>
          </div>

          {kits.length > 0 && (
            <div className="papply__kits" {...reveal()}>
              <p className="papply__sub">Kits for This Programme</p>
              <div className="kit-row">
                {kits.map((k) => (
                  <Link key={k.slug} href="/digital-hub#kits" className="kit-card">
                    <span className="kit-card__media">
                      {k.image && (
                        <Image src={k.image} alt="" fill sizes="(min-width: 768px) 260px, 50vw" className="photo" />
                      )}
                    </span>
                    <span className="kit-card__title">{k.title}</span>
                    <span className="kit-card__sub">CAD Tech Boutique</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {related.length > 0 && (
        <DarkBand
          kicker="CAD Tech Bootcamps"
          title="Start with a Bootcamp"
          text="Short courses in the same area are a quick way to build skills before or alongside the programme."
        >
          <FlowingMenu
            items={related.slice(0, 5).map((b, i) => ({
              title: b.title,
              meta: "Short course",
              href: `/bootcamps/${b.slug}`,
              image: trackPhotos[i % trackPhotos.length],
            }))}
          />
        </DarkBand>
      )}

      <section className="pt-[var(--g-6xl)]">
        <div className="container-site">
          <SplitHead
            title="Explore More Programmes"
            text="Qualifications and practical programmes, one hands-on way of learning."
            action={{ href: "/programmes", label: "All Programmes" }}
          />
          <ProgrammeCards
            cards={all
              .filter((o) => o.slug !== p.slug)
              // the ND and its certificates first on their pages, other skills areas on theirs
              .sort((a, b) => Number(isQualification(b) === qualification) - Number(isQualification(a) === qualification))
              .slice(0, 2)
              .map((o) => ({
                href: `/programmes/${o.slug}`,
                image: o.image,
                tag: isQualification(o)
                  ? qualificationLabel[o.qualificationType ?? "skills"]
                  : (accreditationLabel(o) ?? `${o.topics.length} practical topics`),
                title: o.title,
                text: o.summary,
              }))}
          />
        </div>
      </section>

      <FaqSection topic="programmes" first={programmeFaqs(p)} />
      <CtaRibbons />
    </>
  );
}
