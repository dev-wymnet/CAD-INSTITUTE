import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import type { Programme } from "@/lib/types";
import { accreditationLabel, awardingFact, qualificationLabel } from "@/lib/accreditation";
import { ArrowIcon } from "@/components/ui/icons";
import { reveal } from "@/lib/reveal";
import { cn } from "@/lib/utils";

/**
 * Go-live brief §4: the ND in Computer Science alongside the additional
 * professional certificates, each with its qualification type and who offers
 * or awards it. Accreditation wording appears only once management authorises
 * it (src/lib/accreditation.ts). Renders nothing until the qualifications exist.
 */
export function LearningPathway({
  programmes,
  title = "Build Your Foundation, Then Add Specialist Skills",
  text = "Start with the National Diploma in Computer Science, then add professional certificates in Cybersecurity and Artificial Intelligence through our partner institution in Canada.",
}: {
  programmes: Programme[];
  title?: string;
  text?: string;
}) {
  const nd = programmes.filter((p) => p.qualificationType === "nd");
  const certificates = programmes.filter((p) => p.qualificationType === "professional_certificate");
  if (!nd.length && !certificates.length) return null;

  return (
    <section className="pathway" id="pathway">
      <div className="container-site">
        <div className="dband__head">
          <span className="kicker kicker--accent" {...reveal()}>
            Your Learning Pathway
          </span>
          <h2 className="dband__title" {...reveal(100)}>
            {title}
          </h2>
          <p className="dband__text" {...reveal(200)}>
            {text}
          </p>
        </div>

        <div className={cn("pathway__grid", (!nd.length || !certificates.length) && "pathway__grid--single")}>
          {nd.length > 0 && (
            <div className="pathway__col">
              <p className="pathway__step" {...reveal()}>
                <span>01</span>
                Academic qualification
              </p>
              {nd.map((p) => (
                <PathwayCard key={p.slug} programme={p} main />
              ))}
            </div>
          )}

          {nd.length > 0 && certificates.length > 0 && (
            <span className="pathway__plus" aria-hidden="true">
              <Plus strokeWidth={1.6} />
            </span>
          )}

          {certificates.length > 0 && (
            <div className="pathway__col">
              <p className="pathway__step" {...reveal()}>
                <span>{nd.length ? "02" : "01"}</span>
                Additional professional certificates
              </p>
              {certificates.map((p, i) => (
                <PathwayCard key={p.slug} programme={p} delay={i * 100} />
              ))}
            </div>
          )}
        </div>

        <p className="pathway__note" {...reveal()}>
          The National Diploma and the professional certificates are separate qualifications. Our admissions team confirms entry
          requirements, fees and the awarding institution for each before you enrol.
        </p>
      </div>
    </section>
  );
}

function PathwayCard({ programme: p, main = false, delay = 0 }: { programme: Programme; main?: boolean; delay?: number }) {
  const href = `/programmes/${p.slug}`;
  const label = accreditationLabel(p);
  const awarding = awardingFact(p);
  const facts = [awarding, label ? (["Accreditation", label] as [string, string]) : null, p.duration ? (["Duration", p.duration] as [string, string]) : null].filter(
    (f): f is [string, string] => f !== null,
  );

  return (
    <article className={cn("pcard", main && "pcard--main")} {...reveal(delay)}>
      {main && (
        <Link href={href} className="pcard__media" tabIndex={-1} aria-hidden="true">
          <Image src={p.image} alt="" fill sizes="(min-width: 992px) 560px, 100vw" className="photo" />
        </Link>
      )}
      <span className="pcard__type">{qualificationLabel[p.qualificationType ?? "skills"]}</span>
      <Link href={href} className="pcard__title">
        {p.title}
      </Link>
      <p className="pcard__text">{p.summary}</p>
      {facts.length > 0 && (
        <dl className="pcard__facts">
          {facts.map(([k, v]) => (
            <div key={k} className="pcard__fact">
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      <Link href={href} className="link-line pcard__link" aria-label={`View ${p.title}`}>
        <span className="link-line__row">
          {main ? "View the Diploma" : "View Certificate"}
          <ArrowIcon />
        </span>
        <span className="link-line__line" />
      </Link>
    </article>
  );
}
