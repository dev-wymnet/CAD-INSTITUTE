import { getBootcampCategories, getBootcamps, getHubServices, getProductCategories, getProgrammes } from "@/lib/data";
import { Hero } from "@/components/home/hero";
import { AboutStatement } from "@/components/home/about-statement";
import { TechAreas } from "@/components/home/tech-areas";
import { TechMarquee } from "@/components/home/tech-marquee";
import { PracticalLearning } from "@/components/home/practical-learning";
import { WhyCad } from "@/components/home/why-cad";
import { BootcampsSection } from "@/components/home/bootcamps-section";
import { Numbers } from "@/components/home/numbers";
import { Corporate } from "@/components/home/corporate";
import { DigitalHub } from "@/components/home/digital-hub";
import { Journeys } from "@/components/home/journeys";
import { Enquiry } from "@/components/home/enquiry";
import { CtaRibbons } from "@/components/home/cta-ribbons";

export default async function HomePage() {
  const [programmes, categories, bootcamps, services, productCategories] = await Promise.all([
    getProgrammes(),
    getBootcampCategories(),
    getBootcamps(),
    getHubServices(),
    getProductCategories(),
  ]);

  const stats = { bootcamps: bootcamps.length, areas: programmes.length, services: services.length };

  return (
    <>
      <Hero stats={stats} />
      <AboutStatement />
      <TechAreas programmes={programmes} />
      <PracticalLearning />
      <TechMarquee />
      <WhyCad />
      <BootcampsSection categories={categories} bootcamps={bootcamps} />
      <Numbers stats={stats} />
      <Journeys />
      <DigitalHub serviceCount={services.length} categoryCount={productCategories.length} />
      <Corporate />
      <Enquiry />
      <CtaRibbons />
    </>
  );
}
