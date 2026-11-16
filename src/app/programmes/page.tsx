import type { Metadata } from "next";
import Link from "next/link";
import { AppWindow, Briefcase, FlaskConical, FolderKanban, Hammer, Lightbulb, MessageCircle, ScanSearch, ShieldCheck, Wrench } from "lucide-react";
import { getProgrammes } from "@/lib/data";
import { accreditationLabel, awardingFact, isQualification, qualificationLabel } from "@/lib/accreditation";
import type { Programme } from "@/lib/types";
import { futureAreas } from "@/content/programmes";
import { ENQUIRE_HREF } from "@/content/site";
import { LearningPathway } from "@/components/sections/learning-pathway";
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
  title: "Qualifications & Programmes",
  description:
    "The National Diploma (ND) in Computer Science, professional certificates in Cybersecurity and Artificial Intelligence, and practical skills programmes in Smart Infrastructure & IoT, Telecommunications and Robotics at CAD Institute of Technology.",
};

/** The card line under each title: the qualification type first, so the ND and the certificates never blur together. */
function rowSub(p: Programme) {
  const label = accreditationLabel(p);
  if (!isQualification(p)) return label ?? "Skills programme";
  const awarding = awardingFact(p);
  return [qualificationLabel[p.qualificationType ?? "skills"], label, awarding && `${awarding[0]} ${awarding[1].replace(/^Our/, "our")}`]
    .filter(Boolean)
    .join(" · ");
}

export default async function ProgrammesPage() {
  const all = await getProgrammes();
  // The ND, then the certificates, then the skills programmes.
  const rank = (p: Programme) => (p.qualificationType === "nd" ? 0 : p.qualificationType === "professional_certificate" ? 1 : 2);
  const programmes = [...all].sort((a, b) => rank(a) - rank(b));

  return (
    <>
      <InnerHero
        background="rays"
        eyebrow={{ tag: "CAD", text: "Qualifications & Programmes", href: "/admissions" }}
        title={
          <>
            Qualifications and Programmes Built on{" "}
            <span className="block">
              <RotatingWord words={["Practice", "Projects", "Real Skills"]} />
            </span>
          </>
        }
        details="The National Diploma in Computer Science, professional certificates in AI and Cybersecurity, and practical technology skills programmes."
        actions={
          <>
            <ButtonLink href="/apply">Apply Now</ButtonLink>
            <Link href={ENQUIRE_HREF} className="btn-ghost">
              <MessageCircle aria-hidden="true" strokeWidth={1.8} />
              Enquire Now
            </Link>
          </>
        }
      />

      <section className="pt-[var(--g-5xl)] pb-[var(--g-6xl)]">
        <div className="container-site">
          <CenterHead
            title="Choose Your Qualification or Programme"
            details="Each one is labelled with the qualification it leads to, so you always know exactly what you are studying for."
          />
        </div>
        <ServiceRows
          rows={programmes.map((p) => ({
            title: p.title,
            sub: rowSub(p),
            href: `/programmes/${p.slug}`,
            action: isQualification(p) ? "View Details" : "View Programme",
            image: p.image,
            figure: { value: String(p.topics.length), label: isQualification(p) ? "/topics" : "/practical topics" },
            text: p.summary,
          }))}
        />
      </section>

      <LearningPathway programmes={programmes} />

      <ProcessCards
        title="How You'll Learn at CAD"
        details="Every programme moves from understanding to hands-on practice to a finished, tested project."
        steps={[
          { title: "Learn the Fundamentals", text: "Clear, practical teaching on how each technology works and where it is used.", Icon: Lightbulb },
          { title: "Practise in the Lab", text: "Write code, configure systems and work with real equipment under instructor guidance.", Icon: FlaskConical },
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
            { title: "Lab-Based Practicals", text: "Hands-on sessions in our computer and technology labs.", icon: <Wrench aria-hidden="true" strokeWidth={1.7} /> },
            { title: "Building Applications", text: "Write code and build working applications and systems.", icon: <AppWindow aria-hidden="true" strokeWidth={1.7} /> },
            { title: "Troubleshooting", text: "Find and fix faults and weaknesses methodically, with instructor guidance.", icon: <ScanSearch aria-hidden="true" strokeWidth={1.7} /> },
            { title: "Safe & Ethical Practice", text: "Safety, security and ethics built into every practical session.", icon: <ShieldCheck aria-hidden="true" strokeWidth={1.7} /> },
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
