import { Suspense, type ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard/shell";
import { PageSkeleton } from "@/components/dashboard/skeletons";

/** The dashboard frame while the menu (which depends on the person's role) loads. */
function Loading() {
  return (
    <div className="dash">
      <div className="dash__topbar" aria-hidden="true">
        <span className="dash__brand dash__brand--top">
          <span className="dash__mark" /> CAD Dashboard
        </span>
        <span className="dash__menu-btn" />
      </div>
      <aside className="dash__side" aria-hidden="true" />
      <div className="dash__main">
        <PageSkeleton />
      </div>
    </div>
  );
}

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<Loading />}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}
