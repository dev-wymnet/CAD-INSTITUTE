import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getProject, getProjects } from "@/lib/data";
import { paragraphs, projectCategoryLabel } from "@/lib/labels";
import { LightNav } from "@/components/sections/inner-hero";
import { ButtonLink } from "@/components/ui/button";
import { CtaRibbons } from "@/components/home/cta-ribbons";
import { reveal } from "@/lib/reveal";

export const instant = false;

export async function generateStaticParams() {
  const projects = await getProjects();
  // Cache Components needs at least one path; "_" simply renders a 404.
  return projects.length ? projects.map((p) => ({ slug: p.slug })) : [{ slug: "_" }];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const project = await getProject((await params).slug);
  if (!project) return {};
  return { title: project.title, description: project.summary ?? undefined };
}

/** YouTube links play inline (privacy-enhanced); uploaded files use the video player. */
function youTubeId(url: string) {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  return m?.[1] ?? null;
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getProject((await params).slug);
  if (!p) notFound();

  // Brief §13: Problem → Design → Build → Test → Final Project
  const story = [
    { title: "Problem", text: p.problem },
    { title: "Design", text: p.design },
    { title: "Build", text: p.build },
    { title: "Test", text: p.test },
    { title: "Final Project", text: p.result },
  ].filter((s) => s.text);
  const yt = p.videoUrl ? youTubeId(p.videoUrl) : null;

  return (
    <>
      <LightNav />
      <article className="ptop article">
        <div className="container-site">
          <div className="article__wrap">
            <Link href="/projects#showcase" className="article__back" {...reveal()}>
              <ArrowLeft aria-hidden="true" /> All projects
            </Link>
            <span className="kicker" {...reveal(60)}>
              {projectCategoryLabel[p.category]}
            </span>
            <h1 className="h2-size article__title" {...reveal(100)}>
              {p.title}
            </h1>
            {p.summary && (
              <p className="article__lead" {...reveal(160)}>
                {p.summary}
              </p>
            )}
            {p.learners && (
              <p className="article__event" {...reveal(180)}>
                <span>Built by {p.learners}</span>
              </p>
            )}
          </div>
          {p.image && (
            <div className="article__image" {...reveal(200)}>
              <Image src={p.image} alt="" fill sizes="(min-width: 1390px) 1100px, 100vw" loading="eager" className="photo" />
            </div>
          )}

          {story.length > 0 && (
            <ol className="story">
              {story.map((s) => (
                <li key={s.title} className="story__step" {...reveal()}>
                  <h2 className="story__title">{s.title}</h2>
                  <div className="story__text">
                    {paragraphs(s.text).map((t, i) => (
                      <p key={i}>{t}</p>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          )}

          {p.videoUrl && (
            <div className="article__video" {...reveal()}>
              {yt ? (
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${yt}`}
                  title={`${p.title}: demonstration video`}
                  allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  loading="lazy"
                />
              ) : (
                <video src={p.videoUrl} controls preload="metadata" playsInline />
              )}
            </div>
          )}

          {p.gallery.length > 0 && (
            <div className="article__gallery">
              {p.gallery.map((src) => (
                <div key={src} className="article__gallery-item" {...reveal()}>
                  <Image src={src} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="photo" />
                </div>
              ))}
            </div>
          )}

          <div className="article__cta" {...reveal()}>
            <p>Want to build projects like this?</p>
            <ButtonLink href="/programmes">Explore Programmes</ButtonLink>
          </div>
        </div>
      </article>
      <CtaRibbons />
    </>
  );
}
