"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CalendarCheck } from "lucide-react";
import { mainNav as fallbackNav } from "@/content/navigation";
import type { NavItem } from "@/lib/types";
import { RollText } from "@/components/ui/roll-text";
import { ButtonLink } from "@/components/ui/button";
import { ChevronIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

export function Navbar({ nav: mainNav = fallbackNav }: { nav?: NavItem[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // which phone-menu group is unfolded (Programmes / Bootcamps / About)
  const [expanded, setExpanded] = useState<string | null>(null);

  // Hide while scrolling down, reveal on scroll up; darken once off the hero.
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setHidden(y > 160 && y > last);
      setScrolled(y > 80);
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Phone menu: Escape closes it, and the page behind stops scrolling.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      document.querySelector<HTMLButtonElement>(".nav__burger")?.focus();
    };
    document.addEventListener("keydown", onKey);
    document.documentElement.classList.add("menu-open");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("menu-open");
    };
  }, [open]);

  const current = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
  const close = () => setOpen(false);

  return (
    <header className={cn("nav", hidden && !open && "is-hidden", (scrolled || open) && "is-scrolled", open && "is-open")}>
      <div className="nav__scrim" aria-hidden="true" onClick={close} />
      <div className="container-site">
        <div className="nav__bar">
          <div className="nav__left">
            <Link href="/" className="nav__brand" aria-label="CAD Institute of Technology, home" onClick={close}>
              <span className="nav__brand-mark" aria-hidden="true" />
              <span>
                CAD<span className="nav__brand-light"> Institute</span>
              </span>
            </Link>

            <nav aria-label="Main">
              <ul className="nav__menu">
                {mainNav.map((item) => (
                  <li key={item.label} className="nav__item">
                    <Link
                      href={item.href}
                      className="nav__link roll-host"
                      aria-current={current(item.href) ? "page" : undefined}
                    >
                      <RollText text={item.label} />
                      {item.groups && <ChevronIcon className="nav__chev" />}
                    </Link>
                    {item.groups && (
                      <div className="nav__dd">
                        <div className="nav__dd-clip">
                          <div className="nav__dd-menu">
                            <div className="nav__dd-flex">
                              {item.groups.map((group) => (
                                <div key={group.title} className="nav__dd-col">
                                  <p className="nav__dd-title">{group.title}</p>
                                  <ul className="nav__dd-links">
                                    {group.links.map((link) => (
                                      <li key={link.label}>
                                        <Link href={link.href} className="nav__dd-link roll-host">
                                          <RollText text={link.label} />
                                          {link.note && <span className="nav__dd-note">{link.note}</span>}
                                        </Link>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <div className="nav__right">
            <Link href="/register" className="nav__register">
              <CalendarCheck aria-hidden="true" strokeWidth={1.6} />
              Register for a Bootcamp
            </Link>
            <ButtonLink href="/apply" variant="light" className="nav__apply">
              Apply Now
            </ButtonLink>
            <button
              type="button"
              className="nav__burger"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((o) => !o)}
            >
              <span className="nav__burger-lines" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div id="mobile-menu" className="nav__mobile">
          <div className="nav__mobile-clip" inert={!open}>
            <nav aria-label="Mobile" className="nav__mobile-panel">
              <ul>
                <li className="nav__mobile-item">
                  <Link href="/" onClick={close} className="nav__mobile-link" aria-current={current("/") ? "page" : undefined}>
                    Home
                  </Link>
                </li>
                {mainNav.map((item) => {
                  const subId = `mobile-${item.href.replace(/\W+/g, "") || "home"}`;
                  const isExpanded = expanded === item.label;
                  return (
                    <li key={item.label} className="nav__mobile-item">
                      <div className="nav__mobile-row">
                        <Link
                          href={item.href}
                          onClick={close}
                          className="nav__mobile-link"
                          aria-current={current(item.href) ? "page" : undefined}
                        >
                          {item.label}
                        </Link>
                        {item.groups && (
                          <button
                            type="button"
                            className="nav__mobile-toggle"
                            aria-expanded={isExpanded}
                            aria-controls={subId}
                            aria-label={`${isExpanded ? "Hide" : "Show"} ${item.label} links`}
                            onClick={() => setExpanded(isExpanded ? null : item.label)}
                          >
                            <ChevronIcon />
                          </button>
                        )}
                      </div>
                      {item.groups && (
                        <div id={subId} className="nav__mobile-sub" data-open={isExpanded || undefined} inert={!isExpanded}>
                          <div className="nav__mobile-sub-clip">
                            <ul className="nav__mobile-sub-list">
                              {item.groups
                                .flatMap((g) => g.links)
                                .map((link) => (
                                  <li key={link.label}>
                                    <Link href={link.href} onClick={close}>
                                      {link.label}
                                      {link.note && <span className="nav__mobile-note"> · {link.note}</span>}
                                    </Link>
                                  </li>
                                ))}
                            </ul>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
              <div className="nav__mobile-ctas">
                <ButtonLink href="/register" variant="dark" block onClick={close}>
                  Register for a Bootcamp
                </ButtonLink>
                <ButtonLink href="/apply" variant="accent" block onClick={close}>
                  Apply Now
                </ButtonLink>
              </div>
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}
