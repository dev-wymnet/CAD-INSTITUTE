import type { Metadata } from "next";
import { LightNav } from "@/components/sections/inner-hero";
import { Ticks } from "@/components/sections/blocks";
import { DarkBand } from "@/components/sections/rich";
import FlowingMenu from "@/components/reactbits/FlowingMenu";
import { ButtonLink } from "@/components/ui/button";
import { CtaRibbons } from "@/components/home/cta-ribbons";
import { reveal } from "@/lib/reveal";

export const metadata: Metadata = {
  title: "Student Resources",
  description: "The CAD Institute student portal is coming soon: course materials, recorded lessons, assignments, assessments and certificates.",
};

export default function StudentResourcesPage() {
  return (
    <>
      <LightNav />
      <section className="soon">
        <div className="container-site">
          <div className="soon__wrap">
            <span className="soon__badge" {...reveal()}>
              Student Portal
            </span>
            <h1 className="soon__title h2-size" {...reveal(100)}>
              Coming Soon!
            </h1>
            <p className="soon__text" {...reveal(200)}>
              Our student portal is being built to bring your learning together in one place, from course materials to
              certificates.
            </p>
            <div className="soon__btn" {...reveal(300)}>
              <ButtonLink href="/contact?topic=general">Notify Me</ButtonLink>
            </div>
          </div>
        </div>
      </section>

      <section className="pb-[var(--g-6xl)]">
        <div className="container-site">
          <div className="overview" {...reveal()}>
            <h2 className="overview__title">What the Portal Will Include:</h2>
            <div className="overview__body">
              <Ticks
                columns={2}
                items={[
                  "Course materials",
                  "Recorded lessons",
                  "Assignments",
                  "Practical instructions",
                  "Assessments",
                  "Results",
                  "Instructor communication",
                  "Certificates where applicable",
                ]}
              />
            </div>
          </div>
        </div>
      </section>

      <DarkBand kicker="Available Now" title="Get Started Today" text="Everything you need to begin with CAD Institute while the portal is being built.">
        <FlowingMenu
          items={[
            { title: "Programmes", meta: "Three practical technology areas", href: "/programmes", image: "/images/placeholder/student-online-learning.jpg" },
            { title: "Bootcamps", meta: "33 short courses · 5 tracks", href: "/bootcamps", image: "/images/placeholder/study-together.jpg" },
            { title: "Career Support", meta: "CV, interviews, portfolio, enterprise", href: "/career-support", image: "/images/placeholder/woman-laptop-sofa.jpg" },
            { title: "Admissions Help", meta: "Talk to our team", href: "/contact", image: "/images/placeholder/trainer-whiteboard.jpg" },
          ]}
        />
      </DarkBand>

      <CtaRibbons />
    </>
  );
}
