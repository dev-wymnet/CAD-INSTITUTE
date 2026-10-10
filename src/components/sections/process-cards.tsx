import type { LucideIcon } from "lucide-react";
import { reveal } from "@/lib/reveal";
import { cn } from "@/lib/utils";
import { ProcessTrack } from "./process-track";

export type ProcessStep = { title: string; text: string; Icon: LucideIcon };

/**
 * "How we turn idea into impact": the heading and row pin while cards two and
 * three rise into place as the visitor scrolls through a 300vh track.
 * Rendered on the server (icons are components, which can't cross into a
 * client component); ProcessTrack only adds the scroll animation.
 */
export function ProcessCards({
  title,
  details,
  steps,
}: {
  title: string;
  details?: string;
  steps: ProcessStep[];
}) {
  return (
    <section className="process">
      <div className="container-site">
        <ProcessTrack>
          <div className="process__sticky">
            <div className="head-center process__head">
              <h2 className="process__title" {...reveal()}>
                {title}
              </h2>
              {details && (
                <p className="process__details" {...reveal(100)}>
                  {details}
                </p>
              )}
            </div>
            <div className="process__row">
              {steps.map(({ title: t, text, Icon }, i) => (
                <article key={t} className={cn("pcard", `pcard--${(i % 3) + 1}`, i > 0 && "pcard--rise")}>
                  <Icon aria-hidden="true" className="pcard__art" strokeWidth={1} />
                  <div className="pcard__bottom">
                    <h3 className="pcard__title">{t}</h3>
                    <p className="pcard__text">{text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </ProcessTrack>
      </div>
    </section>
  );
}
