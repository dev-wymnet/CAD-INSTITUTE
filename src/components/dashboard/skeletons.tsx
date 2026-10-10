import type { ReactNode } from "react";
import { PulseInStep } from "./pulse-in-step";

/*
 * Placeholders shown while a dashboard page's data loads (each page folder's
 * loading.tsx). They follow the real page's layout, so the menu stays usable,
 * the click shows something straight away and nothing jumps when the page arrives.
 */

const widths = ["86%", "64%", "92%", "72%", "58%", "80%"];
const times = (n: number) => Array.from({ length: n }, (_, i) => i);

function Bar({ w, className }: { w?: string; className?: string }) {
  return <span className={className ? `dskel__bar ${className}` : "dskel__bar"} style={w ? { width: w } : undefined} />;
}

function Frame({ back = false, children }: { back?: boolean; children?: ReactNode }) {
  return (
    <div className="dskel" role="status">
      <PulseInStep />
      <span className="sr-only">Loading…</span>
      <div aria-hidden="true">
        <div className="dash__head">
          <div className="dskel__head">
            {back && <Bar w="96px" className="dskel__crumb" />}
            <Bar w="300px" className="dskel__title" />
            <Bar w="440px" />
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

function Toolbar({ inputs = 3 }: { inputs?: number }) {
  return (
    <div className="dtoolbar">
      {times(inputs).map((i) => (
        <Bar key={i} w={i === 0 ? "280px" : "140px"} className="dskel__input" />
      ))}
    </div>
  );
}

function Stats() {
  return (
    <div className="dgrid dgrid--stats">
      {times(4).map((i) => (
        <span key={i} className="dstat">
          <Bar w="44%" className="dskel__value" />
          <Bar w="72%" className="dskel__small" />
        </span>
      ))}
    </div>
  );
}

function Cards({ count, lines = 4 }: { count: number; lines?: number }) {
  return (
    <div className="dgrid dgrid--2 dgrid--top">
      {times(count).map((i) => (
        <section key={i} className="dcard">
          <Bar w="42%" className="dskel__heading" />
          {times(lines).map((j) => (
            <Bar key={j} w={widths[(i + j) % widths.length]} />
          ))}
        </section>
      ))}
    </div>
  );
}

function Table({ rows = 8 }: { rows?: number }) {
  return (
    <div className="dtable-wrap">
      <span className="dskel__thead">
        <Bar w="30%" className="dskel__small" />
      </span>
      {times(rows).map((i) => (
        <span key={i} className="dskel__row">
          <span className="dskel__cell">
            <Bar w={widths[i % widths.length]} />
            <Bar w="40%" className="dskel__small" />
          </span>
          <Bar w="88px" className="dskel__small" />
        </span>
      ))}
    </div>
  );
}

function Fields({ count = 6 }: { count?: number }) {
  return (
    <section className="dform__section">
      <Bar w="160px" className="dskel__heading" />
      <div className="dform__grid">
        {times(count).map((i) => (
          <span key={i} className={`dfield${i < count - 2 ? " dfield--half" : ""}`}>
            <Bar w="36%" className="dskel__small" />
            <Bar className="dskel__input" />
          </span>
        ))}
      </div>
    </section>
  );
}

/** The dashboard's opening screen: quick actions, figures, then lists. */
export function OverviewSkeleton() {
  return (
    <Frame>
      <div className="dquick">
        {times(3).map((i) => (
          <Bar key={i} w="150px" className="dskel__btn" />
        ))}
      </div>
      <Stats />
      <Cards count={4} />
    </Frame>
  );
}

/** Figures and charts (reports). */
export function StatsSkeleton() {
  return (
    <Frame>
      <Stats />
      <Cards count={2} lines={6} />
    </Frame>
  );
}

/** A list with search and filters above it. */
export function ListSkeleton() {
  return (
    <Frame>
      <Toolbar />
      <Table />
    </Frame>
  );
}

/** One record: its key facts, then its form. */
export function RecordSkeleton() {
  return (
    <Frame back>
      <div className="dsummary">
        {times(4).map((i) => (
          <span key={i} className="dskel__pair">
            <Bar w="60%" className="dskel__small" />
            <Bar w="100%" />
          </span>
        ))}
      </div>
      <Fields count={8} />
    </Frame>
  );
}

/** A form for adding something new. */
export function NewSkeleton() {
  return (
    <Frame back>
      <Fields />
    </Frame>
  );
}

/** A settings-style page of forms. */
export function FormSkeleton() {
  return (
    <Frame>
      <Fields />
    </Frame>
  );
}

/** The photo and video library. */
export function MediaSkeleton() {
  return (
    <Frame>
      <Toolbar inputs={1} />
      <div className="dlib">
        {times(8).map((i) => (
          <span key={i} className="dskel__tile">
            <span className="dskel__thumb" />
            <span className="dskel__meta">
              <Bar w={widths[i % widths.length]} />
              <Bar w="40%" className="dskel__small" />
            </span>
          </span>
        ))}
      </div>
    </Frame>
  );
}

/** Pages made of cards (the guide). */
export function CardsSkeleton() {
  return (
    <Frame>
      <Cards count={4} lines={5} />
    </Frame>
  );
}

/** Any dashboard page, before the menu has loaded. */
export function PageSkeleton() {
  return (
    <Frame>
      <section className="dcard">
        {times(5).map((i) => (
          <Bar key={i} w={widths[i]} />
        ))}
      </section>
    </Frame>
  );
}
