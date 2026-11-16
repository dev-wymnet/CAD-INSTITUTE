import type { Metadata } from "next";
import { Compass, FileText, UserCheck } from "lucide-react";
import { InnerHero } from "@/components/sections/inner-hero";
import { ProcessCards } from "@/components/sections/process-cards";
import { CenterHead, ValuesGrid } from "@/components/sections/blocks";
import { DarkBand } from "@/components/sections/rich";
import FlowingMenu from "@/components/reactbits/FlowingMenu";
import { FaqSection } from "@/components/sections/faq-section";
import { ButtonLink } from "@/components/ui/button";
import { CtaRibbons } from "@/components/home/cta-ribbons";

export const metadata: Metadata = {
  title: "Admissions",
  description: "How to apply for CAD Institute skills programmes, register for bootcamps or request corporate training.",
};

export default function AdmissionsPage() {
  return (
    <>
      <InnerHero
        background="rays"
        eyebrow={{ tag: "Now", text: "Enquiries open", href: "/apply" }}
        title="Admissions at CAD Institute"
        details="Apply for a skills programme, register for a bootcamp or talk to our team about the right route for you."
        actions={
          <>
            <ButtonLink href="/apply">Apply Now</ButtonLink>
            <ButtonLink href="/register" variant="dark" arrow>
              Register for a Bootcamp
            </ButtonLink>
          </>
        }
      />

      <ProcessCards
        title="How to Apply"
        details="Three simple steps from first enquiry to your first class."
        steps={[
          { title: "Choose Your Path", text: "Explore programmes and bootcamps, or ask us to help you decide.", Icon: Compass },
          { title: "Send Your Application", text: "Complete the short online form with your details and preferences.", Icon: FileText },
          { title: "Confirm and Enrol", text: "Our team contacts you to answer questions and confirm your intake.", Icon: UserCheck },
        ]}
      />

      <DarkBand kicker="Ways to Enquire" title="Pick the Form That Fits" text="Each form goes straight to the right team, and none of them take payment.">
        <FlowingMenu
          items={[
            { title: "Programme Application", meta: "ND · Certificates · Skills programmes", href: "/apply", image: "/images/placeholder/cad-design-workstation.jpg" },
            { title: "Bootcamp Registration", meta: "33 short courses · 5 tracks", href: "/register", image: "/images/placeholder/arduino-breadboard.jpg" },
            { title: "Corporate Training Request", meta: "Teams & institutions", href: "/corporate-training#request", image: "/images/placeholder/boardroom-meeting.jpg" },
            { title: "General Enquiry", meta: "Anything else", href: "/contact", image: "/images/placeholder/woman-laptop-ankara.jpg" },
          ]}
        />
      </DarkBand>

      <section className="pt-[var(--g-6xl)]">
        <div className="container-site">
          <CenterHead title="What We'll Ask For" details="Have these details ready and the application takes just a few minutes." />
          <ValuesGrid
            items={[
              { title: "Your Contact Details", text: "Full name, phone or WhatsApp number and email address." },
              { title: "Programme or Course", text: "The programme or bootcamp you are interested in." },
              { title: "Educational Background", text: "Your highest level of education so far." },
              { title: "Preferred Schedule", text: "Weekdays, evenings, weekends or flexible." },
              { title: "Preferred Intake", text: "When you would like to start." },
              { title: "How You Heard About Us", text: "Helps us reach more people like you." },
            ]}
          />
        </div>
      </section>

      <FaqSection topic="admissions" />
      <CtaRibbons />
    </>
  );
}
