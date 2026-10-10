import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowIcon } from "@/components/ui/icons";
import { reveal } from "@/lib/reveal";
import { cn } from "@/lib/utils";
import { LiveBackground, type LiveBackgroundVariant } from "@/components/motion/live-background";
import { Backdrop } from "./backdrop";

export type EyebrowLink = { tag: string; text: string; href: string };

/** Text line above a hero title: accent tag, divider, text and arrow. */
export function Eyebrow({ tag, text, href }: EyebrowLink) {
  return (
    <Link href={href} className="eyebrow" {...reveal(0)}>
      <span className="eyebrow__tag">{tag}</span>
      <span>{text}</span>
      <ArrowIcon />
    </Link>
  );
}

/**
 * Dark inner-page hero (the reference's service/pricing/contact inner hero):
 * eyebrow line, 76px title, grey details, actions, and optional content below
 * (tabs, cards).
 */
export function InnerHero({
  eyebrow,
  title,
  details,
  actions,
  children,
  variant = "default",
  narrow = false,
  background,
}: {
  eyebrow?: EyebrowLink;
  title: ReactNode;
  details?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  variant?: "default" | "pricing" | "cards";
  narrow?: boolean;
  /** animated React Bits background behind the hero */
  background?: LiveBackgroundVariant;
}) {
  return (
    <section className={cn("ihero", variant === "pricing" && "ihero--pricing", variant === "cards" && "ihero--cards")}>
      <Backdrop variant="inner" />
      {background && <LiveBackground variant={background} className="ihero__live" />}
      <div className="container-site ihero__inner">
        <div className="ihero__top">
          {eyebrow && <Eyebrow {...eyebrow} />}
          <h1 className={cn("ihero__title h2-size", narrow && "ihero__title--narrow")} {...reveal(100)}>
            {title}
          </h1>
          {details && (
            <p className="ihero__details" {...reveal(200)}>
              {details}
            </p>
          )}
          {actions && (
            <div className="ihero__actions" {...reveal(300)}>
              {actions}
            </div>
          )}
        </div>
        {children && (
          <div className="ihero__extra" {...reveal(400)}>
            {children}
          </div>
        )}
      </div>
    </section>
  );
}

/** Marker that switches the navbar to its light variant (white pages). */
export function LightNav() {
  return <span data-nav="light" hidden />;
}
