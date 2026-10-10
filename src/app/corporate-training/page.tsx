import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Building2, ClipboardList, HeartHandshake, Landmark, PenTool, Presentation, School, Store, Users } from "lucide-react";
import { corporateSectors, corporateTopics } from "@/content/offerings";
import { whatsappLink } from "@/content/site";
import { getSiteSettings } from "@/lib/data";
import { InnerHero } from "@/components/sections/inner-hero";
import { ServiceRows } from "@/components/sections/service-rows";
import { ProcessCards } from "@/components/sections/process-cards";
import { CenterHead } from "@/components/sections/blocks";
import { DarkBand, SpotlightGrid } from "@/components/sections/rich";
import { FaqSection } from "@/components/sections/faq-section";
import { CorporateForm } from "@/components/forms/lead-forms";
import { ButtonLink } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/social-icons";
import { CtaRibbons } from "@/components/home/cta-ribbons";
import { reveal } from "@/lib/reveal";

export const metadata: Metadata = {
  title: "Corporate & Institutional Training",
  description:
    "Customised technology training for government ministries and agencies, SMEs, NGOs, schools, private companies and professional organisations.",
};

const areas = [
  {
    title: "AI Adoption & Automation",
    lead: "Ministries & agencies · SMEs · NGOs",
    text: "Practical workshops that help teams use AI tools and workflow automation safely and productively in everyday work.",
    image: "/images/placeholder/workshop-laptops.jpg",
  },
  {
    title: "Digital Transformation & Workplace Technology",
    lead: "Government agencies · Professional bodies",
    text: "Move processes, records and services online, with the workplace technology skills to keep them running.",
    image: "/images/placeholder/office-training.jpg",
  },
  {
    title: "Telecommunications & IoT",
    lead: "Private companies · Facilities teams",
    text: "Hands-on training in networks, telecom equipment, smart devices and connected building systems.",
    image: "/images/placeholder/telecom-tower.jpg",
  },
  {
    title: "Robotics & Automation",
    lead: "Schools · Manufacturers · Innovation hubs",
    text: "Robotics, microcontrollers and automation for teams building practical, project-based capability.",
    image: "/images/placeholder/industrial-robot-blue.jpg",
  },
  {
    title: "Digital Productivity",
    lead: "SMEs · NGOs · Public sector teams",
    text: "Excel, Power BI, documents and everyday tools so staff work faster with the systems they already have.",
    image: "/images/placeholder/dashboard-laptop.jpg",
  },
  {
    title: "Customised Technical Training",
    lead: "Any organisation with a specific skills gap",
    text: "Tell us the outcome you need and we will design training around your equipment, people and schedule.",
    image: "/images/placeholder/solar-install.jpg",
  },
];

const sectorIcons: Record<string, ReactNode> = {
  "Government ministries & agencies": <Landmark aria-hidden="true" strokeWidth={1.7} />,
  SMEs: <Store aria-hidden="true" strokeWidth={1.7} />,
  NGOs: <HeartHandshake aria-hidden="true" strokeWidth={1.7} />,
  Schools: <School aria-hidden="true" strokeWidth={1.7} />,
  "Private companies": <Building2 aria-hidden="true" strokeWidth={1.7} />,
  "Professional organisations": <Users aria-hidden="true" strokeWidth={1.7} />,
};

const sectorText: Record<string, string> = {
  "Government ministries & agencies": "Digital skills, AI adoption and technical training for public sector teams.",
  SMEs: "Practical, affordable upskilling that fits around running a business.",
  NGOs: "Technology and productivity training that helps programmes reach further.",
  Schools: "Robotics, IoT and digital skills for teachers and students.",
  "Private companies": "Role-specific technical and workplace technology training for staff.",
  "Professional organisations": "Continuing development sessions for members on emerging technology.",
};

export default async function CorporateTrainingPage() {
  const settings = await getSiteSettings();
  return (
    <>
      <InnerHero
        background="aurora"
        eyebrow={{ tag: "Teams", text: "Customised Training", href: "#request" }}
        title="Training for Teams & Institutions"
        details="Customised technology training for your organisation, at our facility, at your premises or online."
        actions={
          <>
            <ButtonLink href="#request">Request Training</ButtonLink>
            <a href={whatsappLink("Hello CAD Institute, I'd like to discuss corporate training.", settings.contact.whatsapp)} className="btn-ghost">
              <WhatsAppIcon />
              Chat on WhatsApp
            </a>
          </>
        }
      />

      <DarkBand kicker="Who We Train" title="Training Shaped Around Your Sector" text="From public institutions to growing businesses, we design training around the way your organisation works.">
        <SpotlightGrid items={corporateSectors.map((s) => ({ title: s, text: sectorText[s] ?? "", icon: sectorIcons[s] }))} />
      </DarkBand>

      <section className="pt-[var(--g-6xl)] pb-[var(--g-6xl)]">
        <div className="container-site">
          <CenterHead title="Training Areas" details="Pick one area or combine several into a programme built for your team." />
        </div>
        <ServiceRows
          rows={areas.map((a) => ({
            title: a.title,
            sub: "Corporate Training",
            href: "#request",
            action: "Request Training",
            image: a.image,
            lead: a.lead,
            text: a.text,
          }))}
        />
      </section>

      <ProcessCards
        title="How Corporate Training Works"
        details="A simple, three-step process from first conversation to trained team."
        steps={[
          { title: "Tell Us Your Goals", text: "Share your team's size, current skills and what they need to be able to do.", Icon: ClipboardList },
          { title: "We Design the Programme", text: "We propose topics, format, schedule and location tailored to your organisation.", Icon: PenTool },
          { title: "Deliver and Follow Up", text: "Practical sessions for your team, with materials and follow-up support.", Icon: Presentation },
        ]}
      />

      <section className="enq" id="request">
        <div className="container-site">
          <div className="head-center">
            <span className="kicker" {...reveal()}>
              Request Training
            </span>
            <h2 className="enq__title" {...reveal(100)}>
              Request Corporate Training
            </h2>
            <p className="enq__details" {...reveal(200)}>
              Tell us about your organisation and goals. We&apos;ll follow up to scope a proposal.
            </p>
          </div>
          <div className="enq__wrap" {...reveal(150)}>
            <CorporateForm sectors={corporateSectors} areas={corporateTopics} />
          </div>
        </div>
      </section>

      <FaqSection topic="corporate" />
      <CtaRibbons />
    </>
  );
}
