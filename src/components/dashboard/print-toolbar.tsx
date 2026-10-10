"use client";

import type { ReactNode } from "react";
import Link from "@/components/dashboard/link";
import { ArrowLeft, Printer } from "lucide-react";

/** Buttons above a printable page (hidden when printing). */
export function PrintToolbar({ back, hint, children }: { back: { href: string; label: string }; hint?: string; children?: ReactNode }) {
  return (
    <div className="print-toolbar">
      <Link href={back.href} className="dbtn dbtn--ghost dbtn--sm">
        <ArrowLeft aria-hidden="true" /> {back.label}
      </Link>
      <button type="button" className="dbtn dbtn--accent dbtn--sm" onClick={() => window.print()}>
        <Printer aria-hidden="true" /> Print or save as PDF
      </button>
      {children}
      {hint && <span className="print-toolbar__hint">{hint}</span>}
    </div>
  );
}
