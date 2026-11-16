import type { Metadata } from "next";
import { Suspense } from "react";
import { Clock, MapPin } from "lucide-react";
import { getProgrammes } from "@/lib/data";
import { LightNav } from "@/components/sections/inner-hero";
import { ApplyForm } from "@/components/forms/lead-forms";
import { CtaRibbons } from "@/components/home/cta-ribbons";
import { reveal } from "@/lib/reveal";

export const metadata: Metadata = {
  title: "Apply Now",
  description:
    "Apply for the ND in Computer Science, a professional certificate in Cybersecurity or Artificial Intelligence, or a skills programme at CAD Institute of Technology.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ApplyPage({ searchParams }: { searchParams: SearchParams }) {
  const programmes = (await getProgrammes()).map((p) => ({ value: p.title, label: p.title }));

  return (
    <>
      <LightNav />
      <section className="formpage">
        <div className="container-site">
          <div className="formpage__wrap">
            <div className="formpage__top">
              <div>
                <h1 className="h3-size" {...reveal()}>
                  Apply to CAD Institute
                </h1>
                <div className="formpage__meta" {...reveal(80)}>
                  <span>
                    <Clock aria-hidden="true" strokeWidth={1.7} /> Takes about 3 minutes
                  </span>
                  <span>
                    <MapPin aria-hidden="true" strokeWidth={1.7} /> Programme application
                  </span>
                </div>
              </div>
            </div>

            <div className="formpage__intro rich" {...reveal(120)}>
              <p>
                Use this form to apply for the National Diploma (ND) in Computer Science, a professional certificate in
                Cybersecurity or Artificial Intelligence, or one of our practical skills programmes in Smart Infrastructure
                &amp; IoT, Telecommunications &amp; Network Infrastructure, or Robotics &amp; Embedded Systems.
              </p>
              <h6>What happens next</h6>
              <ul>
                <li>Our admissions team reviews your application.</li>
                <li>We contact you by phone, WhatsApp or email to answer your questions.</li>
                <li>We confirm the next available intake and how to enrol.</li>
              </ul>
            </div>

            <div className="formpage__box" {...reveal()}>
              <h2 className="formpage__box-title">Programme Enquiry &amp; Application</h2>
              <p className="formpage__box-sub">All fields are required unless marked optional.</p>
              <div className="mt-[var(--g-l)]">
                <Suspense fallback={<ApplyForm programmes={programmes} />}>
                  <ApplyWithParam searchParams={searchParams} programmes={programmes} />
                </Suspense>
              </div>
            </div>
          </div>
        </div>
      </section>
      <CtaRibbons />
    </>
  );
}

/** Preselects the programme when arriving from a programme page (?programme=slug). */
async function ApplyWithParam({ searchParams, programmes }: { searchParams: SearchParams; programmes: { value: string; label: string }[] }) {
  const { programme } = await searchParams;
  const all = await getProgrammes();
  const match = all.find((p) => p.slug === programme);
  return <ApplyForm programmes={programmes} defaultProgramme={match?.title} />;
}
