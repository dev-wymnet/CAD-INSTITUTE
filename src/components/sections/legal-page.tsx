import Link from "next/link";
import { getSiteSettings } from "@/lib/data";
import { legalStatus, type LegalSection } from "@/content/pages";
import { reveal } from "@/lib/reveal";
import { formatDate } from "@/lib/utils";
import { LightNav } from "./inner-hero";

/** White legal page: centred title, then title-left / text-right rows (".section.privacy"). */
export async function LegalPage({
  title,
  sections,
  contactText,
}: {
  title: string;
  sections: LegalSection[];
  contactText: string;
}) {
  const email = (await getSiteSettings()).contact.email;
  return (
    <>
      <LightNav />
      <section className="legal">
        <div className="container-site">
          <div className="legal__wrapper">
            <div className="legal__top">
              <h1 className="h2-size" {...reveal()}>
                {title}
              </h1>
              <p className="legal__sub" {...reveal(100)}>
                Last updated {formatDate(legalStatus.updated)}
              </p>
              {!legalStatus.reviewed && (
                <p className="legal__note" {...reveal(200)}>
                  Draft: awaiting legal review
                </p>
              )}
            </div>
            <div className="legal__list">
              {sections.map((s) => (
                <div key={s.title} className="legal__row" {...reveal(0, "fade")}>
                  <h2 className="legal__title">{s.title}</h2>
                  <div className="legal__body">
                    {s.body.map((b, i) =>
                      Array.isArray(b) ? (
                        <ul key={i}>
                          {b.map((li) => (
                            <li key={li}>{li}</li>
                          ))}
                        </ul>
                      ) : (
                        <p key={i}>{b}</p>
                      ),
                    )}
                  </div>
                </div>
              ))}
              <div className="legal__row" {...reveal(0, "fade")}>
                <h2 className="legal__title">Contact Us</h2>
                <div className="legal__body">
                  <p>
                    {contactText}{" "}
                    {email ? (
                      <>
                        Email <a href={`mailto:${email}`}>{email}</a> or use our{" "}
                      </>
                    ) : (
                      "Use our "
                    )}
                    <Link href="/contact">contact page</Link>.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
