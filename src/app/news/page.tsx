import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getPosts } from "@/lib/data";
import { formatDay, postKindLabel } from "@/lib/labels";
import { InnerHero } from "@/components/sections/inner-hero";
import { SplitHead } from "@/components/sections/blocks";
import { NewsFeed } from "@/components/sections/news-feed";
import { ButtonLink } from "@/components/ui/button";
import { CtaRibbons } from "@/components/home/cta-ribbons";
import { reveal } from "@/lib/reveal";

export const metadata: Metadata = {
  title: "News & Events",
  description: "News, events, bootcamp announcements and updates from CAD Institute of Technology.",
};

export default async function NewsPage() {
  const posts = await getPosts();
  const featured = posts[0];

  return (
    <>
      <InnerHero
        background="threads"
        eyebrow={{ tag: "News", text: "Updates & events", href: "#latest" }}
        title="News, Events and Updates"
        details="Announcements, cohort dates, events and stories from CAD Institute of Technology."
        actions={<ButtonLink href="#latest">Latest Updates</ButtonLink>}
      />

      <section className="pt-[var(--g-4xl)]">
        <div className="container-site">
          <SplitHead
            title="Featured"
            text={featured ? "The latest from CAD Institute of Technology." : "Our first stories and announcements are on the way."}
            narrow
          />
          <div className="trend" {...reveal()}>
            <div className="trend__img">
              <Image
                src={featured?.image ?? "/images/placeholder/panel-discussion.jpg"}
                alt=""
                fill
                sizes="(min-width: 768px) 680px, 100vw"
                loading="eager"
                className="photo"
              />
            </div>
            <div className="trend__content">
              {featured ? (
                <>
                  <div>
                    <span className="trend__chip">
                      {postKindLabel[featured.kind]} ·{" "}
                      {formatDay(featured.kind === "event" && featured.eventDate ? featured.eventDate : featured.publishedAt)}
                    </span>
                    <h3 className="trend__title">{featured.title}</h3>
                    {featured.excerpt && <p className="trend__text">{featured.excerpt}</p>}
                  </div>
                  <Link href={`/news/${featured.slug}`} className="link-line">
                    <span className="link-line__row">Read more</span>
                    <span className="link-line__line" />
                  </Link>
                </>
              ) : (
                <>
                  <div>
                    <span className="trend__chip">Announcement</span>
                    <h3 className="trend__title">News and events will appear here</h3>
                    <p className="trend__text">
                      Cohort dates, open days, project showcases and institute news will be published here as they are
                      confirmed. Sign up in the footer to hear first.
                    </p>
                  </div>
                  <Link href="/bootcamps" className="link-line">
                    <span className="link-line__row">Browse bootcamps</span>
                    <span className="link-line__line" />
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="py-[var(--g-6xl)]" id="latest">
        <div className="container-site">
          <NewsFeed posts={posts.slice(featured ? 1 : 0)} />
        </div>
      </section>

      <CtaRibbons />
    </>
  );
}
