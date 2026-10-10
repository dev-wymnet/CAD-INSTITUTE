import type { Metadata } from "next";
import { termsSections } from "@/content/pages";
import { LegalPage } from "@/components/sections/legal-page";
import { CtaRibbons } from "@/components/home/cta-ribbons";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "Terms for using the CAD Institute of Technology website.",
};

export default function TermsPage() {
  return (
    <>
      <LegalPage
        title="Terms of Use"
        sections={termsSections}
        contactText="Questions about these terms are welcome."
      />
      <CtaRibbons />
    </>
  );
}
