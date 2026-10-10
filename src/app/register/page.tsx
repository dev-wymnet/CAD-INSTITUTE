import type { Metadata } from "next";
import { Suspense } from "react";
import { CalendarCheck, Clock } from "lucide-react";
import { getBootcampCategories, getBootcamps } from "@/lib/data";
import { LightNav } from "@/components/sections/inner-hero";
import { RegisterForm } from "@/components/forms/lead-forms";
import { CtaRibbons } from "@/components/home/cta-ribbons";
import { reveal } from "@/lib/reveal";

export const metadata: Metadata = {
  title: "Register for a Bootcamp",
  description: "Register for a CAD Tech Bootcamp or register your interest in the next cohort.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function bootcampGroups() {
  const [categories, bootcamps] = await Promise.all([getBootcampCategories(), getBootcamps()]);
  return categories.map((c) => ({
    label: c.title,
    options: bootcamps.filter((b) => b.category === c.slug).map((b) => ({ value: b.slug, label: b.title })),
  }));
}

export default async function RegisterPage({ searchParams }: { searchParams: SearchParams }) {
  const groups = await bootcampGroups();

  return (
    <>
      <LightNav />
      <section className="formpage">
        <div className="container-site">
          <div className="formpage__wrap">
            <div className="formpage__top">
              <div>
                <h1 className="h3-size" {...reveal()}>
                  Register for a Bootcamp
                </h1>
                <div className="formpage__meta" {...reveal(80)}>
                  <span>
                    <Clock aria-hidden="true" strokeWidth={1.7} /> Takes about 2 minutes
                  </span>
                  <span>
                    <CalendarCheck aria-hidden="true" strokeWidth={1.7} /> CAD Tech Bootcamps
                  </span>
                </div>
              </div>
            </div>

            <div className="formpage__intro rich" {...reveal(120)}>
              <p>
                Choose your bootcamp and preferred format. If the next cohort hasn&apos;t been scheduled yet, this registers
                your interest and we&apos;ll send dates and fees as soon as they are confirmed.
              </p>
              <ul>
                <li>No payment is taken on this form.</li>
                <li>Bootcamps are CAD Institute short courses; they are not NSQ qualifications.</li>
              </ul>
            </div>

            <div className="formpage__box" {...reveal()}>
              <h2 className="formpage__box-title">Registration Form</h2>
              <p className="formpage__box-sub">All fields are required unless marked optional.</p>
              <div className="mt-[var(--g-l)]">
                <Suspense fallback={<RegisterForm groups={groups} />}>
                  <RegisterWithParam searchParams={searchParams} groups={groups} />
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

/** Preselects the bootcamp when arriving from a bootcamp card (?bootcamp=slug). */
async function RegisterWithParam({
  searchParams,
  groups,
}: {
  searchParams: SearchParams;
  groups: Awaited<ReturnType<typeof bootcampGroups>>;
}) {
  const { bootcamp } = await searchParams;
  const valid = groups.some((g) => g.options.some((o) => o.value === bootcamp));
  return <RegisterForm groups={groups} defaultBootcamp={valid && typeof bootcamp === "string" ? bootcamp : ""} />;
}
