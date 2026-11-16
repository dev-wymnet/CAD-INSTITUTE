import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Building2, CalendarDays, Cpu, GraduationCap, Monitor, ShoppingBag, Store, Wrench } from "lucide-react";
import { InnerHero } from "@/components/sections/inner-hero";
import { FeatureCards, ImageTiles, ImageRows, SplitHead } from "@/components/sections/blocks";
import { Roadmap } from "@/components/sections/roadmap";
import { ScrollCharReveal } from "@/components/motion/scroll-char-reveal";
import { ButtonLink } from "@/components/ui/button";
import { TechMarquee } from "@/components/home/tech-marquee";
import { CtaRibbons } from "@/components/home/cta-ribbons";
import { Instructors, Testimonials } from "@/components/sections/people";
import { reveal } from "@/lib/reveal";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: "About CAD Institute",
  description:
    "CAD Institute of Technology in Abuja brings together academic qualifications, practical technology skills and career preparation: the ND in Computer Science, professional certificates in AI and Cybersecurity, skills programmes and bootcamps.",
};

export default function AboutPage() {
  return (
    <>
      <InnerHero
        background="aurora"
        eyebrow={{ tag: "CAD", text: site.tagline, href: "/programmes" }}
        title="Qualifications, Practical Skills and Careers in Technology"
        details="Academic qualifications, hands-on technology training and career preparation, built around the way people really learn technology: by doing."
        actions={
          <>
            <ButtonLink href="/programmes">Explore Programmes</ButtonLink>
            <Link href="/bootcamps" className="btn-ghost">
              <CalendarDays aria-hidden="true" strokeWidth={1.8} />
              View Bootcamps
            </Link>
          </>
        }
      />

      <TechMarquee light title="Technologies We Teach" />

      <section className="about pb-[var(--g-6xl)]">
        <div className="container-site">
          <div className="about__flex">
            <p className="about__label" {...reveal()}>
              About CAD Institute
            </p>
            <div {...reveal(100)}>
              <ScrollCharReveal className="about__statement" as="h2">
                CAD Institute of Technology combines academic qualifications, practical technology skills and career
                preparation. Learners study for the National Diploma in Computer Science, add professional certificates in
                artificial intelligence and cybersecurity, train on real equipment in our skills programmes and bootcamps,
                and prepare for work with dedicated career support.
              </ScrollCharReveal>
            </div>
          </div>
          <div className="about__imgs mt-[var(--g-3xl)] max-w-[900px]">
            <Image src="/images/placeholder/makers-table.jpg" alt="Learners assembling electronics" width={442} height={358} className="about__img photo" {...reveal()} />
            <Image src="/images/placeholder/trainer-flipchart.jpg" alt="A trainer preparing a session" width={442} height={358} className="about__img photo" {...reveal(120)} />
          </div>
        </div>
      </section>

      <section className="pb-[var(--g-6xl)]">
        <div className="container-site">
          <SplitHead
            title="One Facility, Three Ways to Grow"
            text="Skills training, bootcamps and digital services that strengthen each other."
            action={{ href: "/admissions", label: "Get Started" }}
          />
          <FeatureCards
            cards={[
              { title: "Qualifications & Programmes", text: "The ND in Computer Science, AI and Cybersecurity certificates, and skills programmes.", Icon: GraduationCap, href: "/programmes" },
              { title: "CAD Tech Bootcamps", text: "Short courses in AI, robotics, IoT, networking and digital business.", Icon: Cpu, image: "/images/placeholder/workbench-glow.jpg", href: "/bootcamps" },
              { title: "Digital Hub & Tech Boutique", text: "Walk-in digital services, accessories and learning kits.", Icon: Store, href: "/digital-hub" },
            ]}
          />
        </div>
      </section>

      <Roadmap
        sub="Built to grow with Nigeria's technology future"
        title="The Roadmap We're Building Towards"
        milestones={[
          { title: "Launch", text: "Skills programmes, CAD Tech Bootcamps and the Digital Hub open under one roof." },
          { title: "Expansion", text: "New programmes, bootcamps and equipment added as the institute grows." },
          { title: "Student Portal", text: "Course materials, recorded lessons, assessments and certificates online." },
          { title: "New Frontiers", text: "CAD-CAM, 3D printing, drones, smart energy and more technology areas." },
        ]}
      />

      <section className="py-[var(--g-6xl)]">
        <div className="container-site">
          <ImageRows
            label="What We Stand For"
            title="We are building a technology institution people can trust, from the first enquiry to the final project."
            rows={[
              { title: "Practical First", sub: "Real equipment, real projects and skills you can use straight away.", tag: "Learning", image: "/images/placeholder/screwdriver-circuit.jpg" },
              { title: "Honest Information", sub: "Clear, accurate details about courses, fees and qualifications.", tag: "Trust", image: "/images/placeholder/mentor-session.jpg" },
              { title: "Industry Relevance", sub: "Training shaped around the technologies employers use today.", tag: "Careers", image: "/images/placeholder/rack-cabling.jpg" },
              { title: "Safe Working Practice", sub: "Safety and good habits built into every practical session.", tag: "Standards", image: "/images/placeholder/field-technician.jpg" },
              { title: "Growth for Everyone", sub: "Routes for students, professionals, businesses and walk-in customers.", tag: "Community", image: "/images/placeholder/graduate-woman.jpg" },
            ]}
          />
        </div>
      </section>

      <section className="pb-[var(--g-6xl)]">
        <div className="container-site">
          <SplitHead
            title="A Facility Built for Making"
            text="Spaces designed for hands-on learning and everyday digital needs."
            action={{ href: "/contact#visit", label: "Plan a Visit" }}
          />
          <ImageTiles
            image="/images/placeholder/3d-printers-workshop.jpg"
            alt="3D printers and equipment in a workshop"
            tiles={[
              { title: "Computer Labs", text: "Workstations for programming, AI projects and cybersecurity exercises.", Icon: Monitor, tone: "blue" },
              { title: "Training Labs", text: "Benches and equipment for electronics, IoT and telecom practice.", Icon: Wrench },
              { title: "Digital Hub", text: "Printing, internet and digital services for everyone.", Icon: Building2 },
              { title: "Tech Boutique", text: "Accessories, devices and kits for learners.", Icon: ShoppingBag, tone: "accent" },
            ]}
          />
        </div>
      </section>

      <Instructors />
      <Testimonials />
      <CtaRibbons />
    </>
  );
}
