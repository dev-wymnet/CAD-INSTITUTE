"use client";

import { useEffect, useId, useState, type ReactNode } from "react";

/**
 * Tab switcher styled like the reference's Monthly/Yearly toggle; panels are
 * server-rendered. With `syncHash`, /bootcamps#track-slug opens that track.
 */
export function BootcampTabs({
  tabs,
  syncHash = false,
}: {
  tabs: { id: string; label: string; panel: ReactNode }[];
  syncHash?: boolean;
}) {
  const [active, setActive] = useState(0);
  const base = useId();

  useEffect(() => {
    if (!syncHash) return;
    const open = (hash: string) => {
      const i = tabs.findIndex((t) => `#${t.id}` === hash);
      if (i >= 0) setActive(i);
    };
    const fromLocation = () => open(window.location.hash);
    // Next's <Link> changes the hash with pushState (no "hashchange"), so
    // same-page links such as the navbar's track links are read on click.
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      const url = new URL(link.href, window.location.href);
      if (url.pathname === window.location.pathname) open(url.hash);
    };
    const frame = requestAnimationFrame(fromLocation);
    window.addEventListener("hashchange", fromLocation);
    window.addEventListener("popstate", fromLocation);
    document.addEventListener("click", onClick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", fromLocation);
      window.removeEventListener("popstate", fromLocation);
      document.removeEventListener("click", onClick);
    };
  }, [syncHash, tabs]);

  const select = (i: number) => {
    setActive(i);
    document.getElementById(`${base}-tab-${i}`)?.focus();
  };

  return (
    <div className="camps__tabs">
      <div role="tablist" aria-label="Bootcamp tracks" className="camps__menu">
        {tabs.map((tab, i) => (
          <button
            key={tab.id}
            id={`${base}-tab-${i}`}
            role="tab"
            type="button"
            aria-selected={active === i}
            aria-controls={`${base}-panel-${i}`}
            tabIndex={active === i ? 0 : -1}
            className="camps__tab"
            onClick={() => setActive(i)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") select((i + 1) % tabs.length);
              if (e.key === "ArrowLeft") select((i + tabs.length - 1) % tabs.length);
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {tabs.map((tab, i) => (
        <div
          key={tab.id}
          id={`${base}-panel-${i}`}
          role="tabpanel"
          aria-labelledby={`${base}-tab-${i}`}
          hidden={active !== i}
          className="camps__panel"
        >
          {tab.panel}
        </div>
      ))}
    </div>
  );
}
