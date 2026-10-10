import type { Metadata } from "next";
import { privacySections } from "@/content/pages";
import { LegalPage } from "@/components/sections/legal-page";
import { CtaRibbons } from "@/components/home/cta-ribbons";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How CAD Institute of Technology collects, uses and protects your personal data.",
};

export default function PrivacyPage() {
  return (
    <>
      <LegalPage
        title="Privacy Policy"
        sections={privacySections}
        contactText="For privacy questions, or to access, correct or delete your data, get in touch with our team."
      />
      <CtaRibbons />
    </>
  );
}
