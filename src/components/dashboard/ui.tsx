import type { ReactNode } from "react";
import Link from "@/components/dashboard/link";
import { AlertTriangle, ArrowLeft, CheckCircle2, Info } from "lucide-react";
import { labelOf, tones, type Option, type Tone } from "@/lib/dashboard/options";

export { naira, shortDate, longDate, dateTime } from "@/lib/format";

export function PageHead({
  title,
  lead,
  back,
  actions,
}: {
  title: ReactNode;
  lead?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
}) {
  return (
    <div className="dash__head">
      <div>
        {back && (
          <Link href={back.href} className="dash__crumb">
            <ArrowLeft aria-hidden="true" width={14} height={14} /> {back.label}
          </Link>
        )}
        <h1>{title}</h1>
        {lead && <p className="dash__lead">{lead}</p>}
      </div>
      {actions && <div className="dash__actions">{actions}</div>}
    </div>
  );
}

export function Flash({ tone = "ok", children }: { tone?: "ok" | "error" | "info" | "warn"; children: ReactNode }) {
  const Icon = tone === "ok" ? CheckCircle2 : tone === "info" ? Info : AlertTriangle;
  return (
    <div className={`dflash dflash--${tone}`} role={tone === "error" ? "alert" : "status"}>
      <Icon aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

export function Badge({ tone, children }: { tone?: Tone | string; children: ReactNode }) {
  return <span className={`dbadge${tone ? ` dbadge--${tone}` : ""}`}>{children}</span>;
}

/** A status value as a coloured badge, e.g. "Pending", "Confirmed". */
export function StatusBadge({ value, options, toneMap }: { value: unknown; options?: Option[]; toneMap?: Record<string, Tone> }) {
  const v = String(value ?? "");
  if (!v) return null;
  return <Badge tone={toneMap?.[v] ?? tones[v]}>{labelOf(options, v)}</Badge>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="dempty">
      <strong>{title}</strong>
      {children}
    </div>
  );
}

export function Stat({ href, value, label, tone }: { href?: string; value: ReactNode; label: string; tone?: "accent" | "warn" | "bad" }) {
  const body = (
    <>
      <div className="dstat__value">{value}</div>
      <div className="dstat__label">{label}</div>
    </>
  );
  const className = `dstat${tone ? ` dstat--${tone}` : ""}`;
  return href ? (
    <Link href={href} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

export function Muted({ children }: { children: ReactNode }) {
  return <span className="dmuted">{children}</span>;
}
