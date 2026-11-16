import Image from "next/image";
import Link from "next/link";
import { getProjects } from "@/lib/data";
import { projectCategoryLabel } from "@/lib/labels";
import { SplitHead } from "@/components/sections/blocks";
import { reveal } from "@/lib/reveal";

/**
 * Go-live brief §5: "Projects Built at CAD". Fed by Website → Student projects
 * in the dashboard, where new projects start unpublished; the section stays
 * off the page until the first real project is published.
 */
export async function ProjectsBuilt({ limit = 3 }: { limit?: number }) {
  const projects = (await getProjects()).slice(0, limit);
  if (!projects.length) return null;

  return (
    <section className="pb-[var(--g-6xl)]" id="projects-built">
      <div className="container-site">
        <SplitHead
          title="Projects Built at CAD"
          text="Applications, AI projects, security exercises and hardware builds by CAD learners, from the problem they solved to the finished result."
          action={{ href: "/projects#showcase", label: "See All Projects" }}
        />
        <div className="hub__grid">
          {projects.map((p, i) => (
            <article key={p.slug} className="hub-card" {...reveal((i % 3) * 120)}>
              <Link href={`/projects/${p.slug}`} className="hub-card__media" tabIndex={-1} aria-hidden="true">
                <Image
                  src={p.image ?? "/images/placeholder/code-laptop.jpg"}
                  alt=""
                  fill
                  sizes="(min-width: 992px) 440px, (min-width: 768px) 50vw, 100vw"
                  className="photo"
                />
              </Link>
              <span className="kicker hub-card__tag">{projectCategoryLabel[p.category]}</span>
              <Link href={`/projects/${p.slug}`} className="hub-card__title">
                {p.title}
              </Link>
              {p.summary && <p className="hub-card__text">{p.summary}</p>}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
