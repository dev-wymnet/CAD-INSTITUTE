import type { Metadata } from "next";
import Link from "next/link";
import { Briefcase, CalendarDays, FlaskConical, FolderKanban, Hammer, Lightbulb, ScanSearch, ShieldCheck, SlidersHorizontal, Wrench } from "lucide-react";
import { getProgrammes } from "@/lib/data";
import { accreditationLabel } from "@/lib/accreditation";
import { futureAreas } from "@/content/programmes";
import { InnerHero } from "@/components/sections/inner-hero";
import { DarkBand, SpotlightGrid } from "@/components/sections/rich";
import { RotatingWord } from "@/components/motion/rotating-word";
import { ServiceRows } from "@/components/sections/service-rows";
import { ProcessCards } from "@/components/sections/process-cards";
import { FaqSection } from "@/components/sections/faq-section";
import { CenterHead } from "@/components/sections/blocks";
import { ButtonLink } from "@/components/ui/button";
import { Marquee } from "@/components/ui/marquee";
import { CtaRibbons } from "@/components/home/cta-ribbons";
import { reveal } from "@/lib/reveal";

export const metadata: Metadata = {
  title: "Technology Programmes",
  description:
    "Practical skills programmes in Smart Infrastructure & IoT, Telecommunications & Network Infrastructure, and Robotics & Embedded Systems at CAD Institute of Technology.",
};

export default async function ProgrammesPage() {
  const programmes = await getProgrammes();

  return (
    <>
      <InnerHero
        background="rays"
        eyebrow={{ tag: "CAD", text: "Skills Programmes", href: "/admissions" }}
        title={
          <>
            Technology Programmes Built on{" "}
            <span className="block">
              <RotatingWord words={["Practice", "Projects", "Real Equipment"]} />
            </span>
          </>
        }
        details="Smart infrastructure, telecommunications and robotics, taught through practical, lab-based training."
        actions={
          <>
            <ButtonLink href="/apply">Apply Now</ButtonLink>
            <Link href="/bootcamps" className="btn-ghost">
              <CalendarDays aria-hidden="true" strokeWidth={1.8} />
              View Bootcamps
            </Link>
          </>
        }
      />

      <section className="pt-[var(--g-5xl)] pb-[var(--g-6xl)]">
        <div className="container-site">
          <CenterHead
            title="Choose Your Technology Area"
            details="Three practical programme areas, each built around equipment, projects and the skills employers ask for."
          />
        </div>
        <ServiceRows
          rows={programmes.map((p) => ({
            title: p.title,
            sub: accreditationLabel(p) ?? "Programme area",
            href: `/programmes/${p.slug}`,
            action: "View Programme",
            image: p.image,
            figure: { value: String(p.topics.length), label: "/practical topics" },
            text: p.summary,
          }))}
        />
      </section>

      <ProcessCards
        title="How You'll Learn at CAD"
        details="Every programme moves from understanding to hands-on practice to a finished, tested project."
        steps={[
          { title: "Learn the Fundamentals", text: "Clear, practical teaching on how each technology works and where it is used.", Icon: Lightbulb },
          { title: "Practise in the Lab", text: "Install, configure and troubleshoot real equipment under instructor guidance.", Icon: FlaskConical },
          { title: "Build a Real Project", text: "Design, build and test a working project that shows what you can do.", Icon: Hammer },
        ]}
      />

      <DarkBand
        className="dband--flush"
        kicker="Inside Every Programme"
        title="What Every Programme Includes"
        text="Practical training that builds the skills, habits and evidence employers look for."
      >
        <SpotlightGrid
          items={[
            { title: "Lab-Based Practicals", text: "Hands-on sessions on real equipment in our training labs.", icon: <Wrench aria-hidden="true" strokeWidth={1.7} /> },
            { title: "Installation & Configuration", text: "Set up, configure and test systems the way technicians do on site.", icon: <SlidersHorizontal aria-hidden="true" strokeWidth={1.7} /> },
            { title: "Troubleshooting", text: "Find and fix faults methodically, with instructor guidance.", icon: <ScanSearch aria-hidden="true" strokeWidth={1.7} /> },
            { title: "Safe Working Practice", text: "Workplace safety built into every practical session.", icon: <ShieldCheck aria-hidden="true" strokeWidth={1.7} /> },
            { title: "Project Portfolio", text: "Finish with documented builds you can show and explain.", icon: <FolderKanban aria-hidden="true" strokeWidth={1.7} /> },
            { title: "Career Support", text: "CV, interview and enterprise guidance alongside your training.", icon: <Briefcase aria-hidden="true" strokeWidth={1.7} /> },
          ]}
        />
      </DarkBand>

      <section className="tech" id="future" aria-label="Coming next at CAD Institute">
        <div className="container-site">
          <p className="dot-title" {...reveal()}>
            Coming Next at CAD Institute
          </p>
          <div className="tech__marquee pb-[var(--g-4xl)]" {...reveal(100)}>
            <Marquee duration={26}>
              {futureAreas.map((a) => (
                <span key={a} className="tech__item">
                  {a}
                </span>
              ))}
            </Marquee>
          </div>
        </div>
      </section>

      <FaqSection topic="programmes" />
      <CtaRibbons />
    </>
  );
}
