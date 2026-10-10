import type { Metadata } from "next";
import Image from "next/image";
import { mediaCredits } from "@/content/media-credits";
import { LightNav } from "@/components/sections/inner-hero";
import { CtaRibbons } from "@/components/home/cta-ribbons";
import { reveal } from "@/lib/reveal";

export const metadata: Metadata = {
  title: "Photo Credits",
  description: "Credits and licences for the photography used on the CAD Institute of Technology website.",
};

// Creative Commons licences are stored as "BY 2.0", "CC0" etc.; others by name.
const licenseLabel = (license: string) => (/^(BY|CC0|PDM)/.test(license) ? `CC ${license}` : license);

export default function CreditsPage() {
  return (
    <>
      <LightNav />
      <section className="credits">
        <div className="container-site">
          <div className="credits__top">
            <h1 className="h2-size" {...reveal()}>
              Photo Credits
            </h1>
            <p className="text-[length:var(--p-l)] text-slate" {...reveal(100)}>
              Placeholder photography used until CAD Institute&apos;s own photos are ready. Each image is used under the
              licence shown (Creative Commons or the Unsplash License) and may be cropped to fit the layout.
            </p>
          </div>
          <div className="credits__grid">
            {mediaCredits.map((m, i) => (
              <figure key={m.file} {...reveal((i % 3) * 80)}>
                <Image
                  src={m.file}
                  alt=""
                  width={m.width}
                  height={m.height}
                  sizes="(min-width: 768px) 33vw, (min-width: 480px) 50vw, 100vw"
                  loading={i < 3 ? "eager" : undefined}
                  className="credit__img photo"
                />
                <figcaption>
                  <p className="credit__title line-clamp-2" title={m.title}>
                    {m.title}
                  </p>
                  <p className="credit__meta">
                    {m.creator && (
                      <>
                        By{" "}
                        {m.creatorUrl ? (
                          <a href={m.creatorUrl} target="_blank" rel="noopener noreferrer">
                            {m.creator}
                          </a>
                        ) : (
                          m.creator
                        )}
                        {" · "}
                      </>
                    )}
                    <a href={m.licenseUrl} target="_blank" rel="noopener noreferrer license">
                      {licenseLabel(m.license)}
                    </a>
                    {" · "}
                    <a href={m.source} target="_blank" rel="noopener noreferrer">
                      Source
                    </a>
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
      <CtaRibbons />
    </>
  );
}
