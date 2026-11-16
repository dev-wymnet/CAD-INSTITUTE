import Image from "next/image";
import { Quote } from "lucide-react";
import { getInstructors, getTestimonials } from "@/lib/data";
import { SplitHead } from "./blocks";
import { reveal } from "@/lib/reveal";

/* Sections fed by the dashboard. Each renders nothing until management publishes entries. */

export async function Testimonials({ title = "What Learners Say" }: { title?: string }) {
  const items = await getTestimonials();
  if (!items.length) return null;
  return (
    <section className="py-[var(--g-6xl)]">
      <div className="container-site">
        <SplitHead title={title} text="In their own words: learners and partners on training at CAD Institute." />
        <div className="quotes">
          {items.map((t, i) => (
            <figure key={`${t.name}-${i}`} className="quote" {...reveal((i % 3) * 100)}>
              <Quote aria-hidden="true" className="quote__mark" />
              <blockquote className="quote__text">{t.quote}</blockquote>
              <figcaption className="quote__by">
                {t.photo ? (
                  <Image src={t.photo} alt="" width={48} height={48} className="quote__photo photo" />
                ) : (
                  <span className="quote__initial" aria-hidden="true">
                    {t.name.charAt(0)}
                  </span>
                )}
                <span>
                  <span className="quote__name">{t.name}</span>
                  {t.role && <span className="quote__role">{t.role}</span>}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Go-live brief §7: photos, qualifications and areas of expertise, published once management approves them. */
export async function Instructors({ className = "py-[var(--g-6xl)]" }: { className?: string }) {
  const items = await getInstructors();
  if (!items.length) return null;
  return (
    <section className={className} id="instructors">
      <div className="container-site">
        <SplitHead title="Meet the Instructors" text="Qualified practitioners who teach the theory, guide the practicals and support every project." />
        <div className="team">
          {items.map((p, i) => (
            <article key={p.id} className="team__card" {...reveal((i % 4) * 90)}>
              <div className="team__photo">
                {p.photo ? (
                  <Image src={p.photo} alt={`Photo of ${p.name}`} fill sizes="(min-width: 992px) 320px, 50vw" className="photo" />
                ) : (
                  <span aria-hidden="true">{p.name.charAt(0)}</span>
                )}
              </div>
              <h3 className="team__name">{p.name}</h3>
              {p.title && <p className="team__title">{p.title}</p>}
              {p.qualifications && <p className="team__quals">{p.qualifications}</p>}
              {p.bio && <p className="team__bio">{p.bio}</p>}
              {p.expertise && p.expertise.length > 0 && (
                <ul className="team__tags" aria-label={`${p.name}'s areas of expertise`}>
                  {p.expertise.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
