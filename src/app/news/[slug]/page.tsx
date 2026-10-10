import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, MapPin } from "lucide-react";
import { getPost, getPosts } from "@/lib/data";
import { formatDay, paragraphs, postKindLabel } from "@/lib/labels";
import { LightNav } from "@/components/sections/inner-hero";
import { CtaRibbons } from "@/components/home/cta-ribbons";
import { reveal } from "@/lib/reveal";

// Same pattern as the programme pages: real 404s for unknown slugs. Posts
// published after a build render on their first visit.
export const instant = false;

export async function generateStaticParams() {
  const posts = await getPosts();
  // Cache Components needs at least one path; "_" simply renders a 404.
  return posts.length ? posts.map((p) => ({ slug: p.slug })) : [{ slug: "_" }];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (!post) return {};
  return { title: post.title, description: post.excerpt ?? undefined, openGraph: post.image ? { images: [post.image] } : undefined };
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const post = await getPost((await params).slug);
  if (!post) notFound();

  return (
    <>
      <LightNav />
      <article className="ptop article">
        <div className="container-site">
          <div className="article__wrap">
            <Link href="/news" className="article__back" {...reveal()}>
              <ArrowLeft aria-hidden="true" /> All news &amp; events
            </Link>
            <span className="kicker" {...reveal(60)}>
              {postKindLabel[post.kind]} · {formatDay(post.publishedAt)}
            </span>
            <h1 className="h2-size article__title" {...reveal(100)}>
              {post.title}
            </h1>
            {post.kind === "event" && (post.eventDate || post.eventLocation) && (
              <p className="article__event" {...reveal(140)}>
                {post.eventDate && (
                  <span>
                    <CalendarDays aria-hidden="true" /> {formatDay(post.eventDate)}
                  </span>
                )}
                {post.eventLocation && (
                  <span>
                    <MapPin aria-hidden="true" /> {post.eventLocation}
                  </span>
                )}
              </p>
            )}
            {post.excerpt && (
              <p className="article__lead" {...reveal(160)}>
                {post.excerpt}
              </p>
            )}
          </div>
          {post.image && (
            <div className="article__image" {...reveal(200)}>
              <Image src={post.image} alt="" fill sizes="(min-width: 1390px) 1100px, 100vw" loading="eager" className="photo" />
            </div>
          )}
          <div className="article__wrap article__body">
            {paragraphs(post.body).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </div>
      </article>
      <CtaRibbons />
    </>
  );
}
