import { Suspense, type ReactNode } from "react";

// Printable pages (receipts, certificates): no dashboard frame around them.
export default function PrintLayout({ children }: { children: ReactNode }) {
  return (
    <div className="print-page">
      <Suspense fallback={<p className="print-loading">Loading…</p>}>{children}</Suspense>
    </div>
  );
}
