import type { Metadata } from "next";
import { getBootcampCategories, getBootcamps } from "@/lib/data";
import { InnerHero } from "@/components/sections/inner-hero";
import { CompareTable } from "@/components/sections/blocks";
import { FaqSection } from "@/components/sections/faq-section";
import { BootcampTracks } from "@/components/home/bootcamps-section";
import { TechMarquee } from "@/components/home/tech-marquee";
import { CtaRibbons } from "@/components/home/cta-ribbons";
import { reveal } from "@/lib/reveal";

export const metadata: Metadata = {
  title: "CAD Tech Bootcamps & Short Courses",
  description:
    "Practical short courses in AI & automation, robotics, IoT, telecoms & networking, and digital business at CAD Institute of Technology.",
};

export default async function BootcampsPage() {
  const [categories, bootcamps] = await Promise.all([getBootcampCategories(), getBootcamps()]);

  return (
    <>
      <InnerHero
        background="threads"
        variant="pricing"
        narrow
        title="CAD Tech Bootcamps & Short Courses"
        details={`${bootcamps.length} practical courses across ${categories.length} tracks, in person, online or hybrid.`}
      >
        <BootcampTracks categories={categories} bootcamps={bootcamps} mode="all" syncHash />
        <p className="camps__note">
          Bootcamps are CAD Institute short courses. They are not NSQ qualifications.
        </p>
      </InnerHero>

      <TechMarquee light />

      <section className="pt-[var(--g-6xl)]">
        <div className="container-site">
          <div className="compare__head">
            <h2 {...reveal()}>Choose Your Learning Format</h2>
            <p className="compare__details" {...reveal(100)}>
              Each cohort runs in one of three formats. Pick the one that suits how and where you learn best.
            </p>
          </div>
          <CompareTable
            columns={["Online", "Hybrid", "In Person"]}
            rows={[
              { label: "Live instructor-led sessions", values: [true, true, true] },
              { label: "Learn from anywhere", values: [true, true, false] },
              { label: "Hands-on lab equipment", values: [false, true, true] },
              { label: "Use of Digital Hub facilities", values: [false, true, true] },
              { label: "Kits from the Tech Boutique", values: [true, true, true] },
              { label: "Practical project work", values: [true, true, true] },
            ]}
          />
        </div>
      </section>

      <FaqSection topic="bootcamps" />
      <CtaRibbons />
    </>
  );
}
