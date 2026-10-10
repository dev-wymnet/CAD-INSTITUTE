"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Post, PostKind } from "@/lib/types";
import { formatDay, postKindLabel } from "@/lib/labels";
import { reveal } from "@/lib/reveal";

const filters: { label: string; kind: PostKind | null }[] = [
  { label: "All Updates", kind: null },
  { label: "News", kind: "news" },
  { label: "Events", kind: "event" },
  { label: "Announcements", kind: "announcement" },
];

/** Latest posts with category filters; an empty state until posts are published from the dashboard. */
export function NewsFeed({ posts }: { posts: Post[] }) {
  const [active, setActive] = useState(0);
  const { label, kind } = filters[active];
  const shown = kind ? posts.filter((p) => p.kind === kind) : posts;

  return (
    <>
      <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
        <h2 {...reveal()}>Latest Posts</h2>
        <div className="ftabs" role="group" aria-label="Filter posts" {...reveal(100)}>
          {filters.map((f, i) => (
            <button key={f.label} type="button" className="ftab" aria-pressed={active === i} onClick={() => setActive(i)}>
              {f.label}
            </button>
          ))}
        </div>
      </div>
      {shown.length === 0 ? (
        <div className="empty" role="status">
          <p className="empty__title">No {label === "All Updates" ? "posts" : label.toLowerCase()} yet</p>
          <p className="empty__text">
            We&apos;re preparing our next updates. Check back soon, or sign up in the footer to get bootcamp dates and
            news first.
          </p>
        </div>
      ) : (
        <div className="hub__grid">
          {shown.map((p) => (
            <article key={p.slug} className="hub-card">
              <Link href={`/news/${p.slug}`} className="hub-card__media" tabIndex={-1} aria-hidden="true">
                <Image
                  src={p.image ?? "/images/placeholder/panel-discussion.jpg"}
                  alt=""
                  fill
                  sizes="(min-width: 992px) 440px, (min-width: 768px) 50vw, 100vw"
                  className="photo"
                />
              </Link>
              <span className="kicker hub-card__tag">
                {postKindLabel[p.kind]} · {formatDay(p.kind === "event" && p.eventDate ? p.eventDate : p.publishedAt)}
              </span>
              <Link href={`/news/${p.slug}`} className="hub-card__title">
                {p.title}
              </Link>
              {p.excerpt && <p className="hub-card__text">{p.excerpt}</p>}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
