import Link from "@/components/dashboard/link";

/** Horizontal bar chart (accessible: it is a list of labelled values). */
export function Bars({ rows, empty = "No data yet.", tone }: { rows: { label: string; value: number; display?: string; href?: string }[]; empty?: string; tone?: "warn" }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length || rows.every((r) => r.value === 0)) return <p className="dmuted">{empty}</p>;
  return (
    <ul className="dbars">
      {rows.map((r, i) => (
        <li key={`${i}-${r.label}`} className="dbars__row">
          <span className="dbars__label">{r.href ? <Link href={r.href}>{r.label}</Link> : r.label}</span>
          <span className="dbars__track" aria-hidden="true">
            <span className={`dbars__fill${tone ? ` dbars__fill--${tone}` : ""}`} style={{ width: r.value > 0 ? `${Math.max(2, (r.value / max) * 100)}%` : 0 }} />
          </span>
          <span className="dbars__value">{r.display ?? r.value}</span>
        </li>
      ))}
    </ul>
  );
}
