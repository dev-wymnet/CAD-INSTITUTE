import type { Metadata } from "next";
import Link from "next/link";
import { Briefcase, FolderKanban, GraduationCap, Lightbulb } from "lucide-react";
import { careerSupport } from "@/content/offerings";
import { InnerHero } from "@/components/sections/inner-hero";
import { ImageTiles, SplitHead, Statement, ValuesGrid } from "@/components/sections/blocks";
import { DarkBand } from "@/components/sections/rich";
import { PhotoGallery } from "@/components/motion/photo-gallery";
import FlowingMenu from "@/components/reactbits/FlowingMenu";
import { ButtonLink } from "@/components/ui/button";
import { CtaRibbons } from "@/components/home/cta-ribbons";
import { Testimonials } from "@/components/sections/people";
import { CareerPaths } from "@/components/sections/career-paths";

export const metadata: Metadata = {
  title: "Career Paths & Support",
  description:
    "Explore career paths in software development, IT support, artificial intelligence and cybersecurity, with CV, interview, portfolio and entrepreneurship support for CAD Institute learners.",
};

const serviceText: Record<string, string> = {
  "CV / résumé support": "Build a clear CV that shows your practical skills and projects.",
  "Interview preparation": "Practise answers, technical questions and how to present your work.",
  "Portfolio development": "Turn your coursework into a portfolio employers can see.",
  "Entrepreneurship guidance": "Shape a technology business idea and plan your first steps.",
  "Technology business workshops": "Sessions on pricing, marketing and running a tech service.",
  "Project portfolio development": "Document builds with photos, video and clear write-ups.",
  "Career guidance": "One-to-one advice on routes, roles and next steps.",
};

export default function CareerSupportPage() {
  return (
    <>
      <InnerHero
        background="threads"
        eyebrow={{ tag: "Careers", text: "Support for learners", href: "/contact?topic=career_support" }}
        title="Turn Your Skills into a Career"
        details="Career and entrepreneurship support that helps CAD learners move from training to work or business."
        actions={
          <>
            <ButtonLink href="/contact?topic=career_support">Book Career Support</ButtonLink>
            <Link href="/programmes" className="btn-ghost">
              <GraduationCap aria-hidden="true" strokeWidth={1.8} />
              Explore Programmes
            </Link>
          </>
        }
      />

      <section className="about pb-[var(--g-6xl)]">
        <div className="container-site">
          <Statement label="Career Support">
            Skills open doors when people can see them. We help learners document their projects, present their skills
            with confidence and explore work or enterprise in technology.
          </Statement>
        </div>
      </section>

      <CareerPaths className="pb-[var(--g-6xl)]" />

      <DarkBand kicker="Learning in Action" title="The Work Behind Every Portfolio" text="Every portfolio starts at the bench: wiring, soldering, configuring and testing. Drag to explore.">
        <PhotoGallery
          label="Photos of practical training work"
          photos={[
            { image: "/images/placeholder/hands-soldering.jpg", text: "Soldering practice" },
            { image: "/images/placeholder/robot-car-sensor.jpg", text: "Robot assembly" },
            { image: "/images/placeholder/patch-panel-colour.jpg", text: "Network cabling" },
            { image: "/images/placeholder/pcb-components.jpg", text: "Prototyping" },
            { image: "/images/placeholder/fiber-field-test.jpg", text: "Fibre testing" },
            { image: "/images/placeholder/pi-controller-build.jpg", text: "Controller builds" },
            { image: "/images/placeholder/sensors.jpg", text: "Sensor modules" },
            { image: "/images/placeholder/seminar-room.jpg", text: "Classroom sessions" },
          ]}
        />
      </DarkBand>

      <section className="pt-[var(--g-6xl)]">
        <div className="container-site">
          <SplitHead title="Support That Moves You Forward" text="Available to CAD Institute learners alongside their training." action={{ href: "/admissions", label: "Get Started" }} />
          <ValuesGrid items={careerSupport.map((s) => ({ title: s.replace(" / résumé", ""), text: serviceText[s] ?? "" }))} />
        </div>
      </section>

      <section className="py-[var(--g-6xl)]">
        <div className="container-site">
          <SplitHead title="Why It Works" text="Practical training produces practical evidence of what you can do." />
          <ImageTiles
            image="/images/placeholder/young-man-laptop.jpg"
            alt="A learner working on a laptop"
            tiles={[
              { title: "Project Portfolios", text: "Every learner finishes with builds they can show and explain.", Icon: FolderKanban, tone: "accent" },
              { title: "Practical Skills", text: "Coding, configuration and troubleshooting skills employers look for.", Icon: Briefcase },
              { title: "Enterprise Mindset", text: "Guidance for learners who want to start a tech service.", Icon: Lightbulb, tone: "blue" },
              { title: "One-to-One Guidance", text: "Advice tailored to your goals and the route you choose.", Icon: GraduationCap },
            ]}
          />
        </div>
      </section>

      <DarkBand kicker="Book Support" title="Choose a Session" text="Pick what you need and our team will arrange a time with you.">
        <FlowingMenu
          items={[
            { title: "CV & Résumé Review", meta: "One-to-one · In person or online", href: "/contact?topic=career_support", image: "/images/placeholder/woman-laptop-desk.jpg" },
            { title: "Interview Practice", meta: "One-to-one · In person or online", href: "/contact?topic=career_support&session=interview", image: "/images/placeholder/interview-handshake.jpg" },
            { title: "Portfolio Clinic", meta: "Small group · On campus", href: "/contact?topic=career_support&session=portfolio", image: "/images/placeholder/mentoring-laptop.jpg" },
            { title: "Enterprise Guidance", meta: "One-to-one · On campus", href: "/contact?topic=career_support&session=enterprise", image: "/images/placeholder/business-meeting-laptop.jpg" },
          ]}
        />
      </DarkBand>

      <Testimonials title="Learner Stories" />
      <CtaRibbons />
    </>
  );
}
