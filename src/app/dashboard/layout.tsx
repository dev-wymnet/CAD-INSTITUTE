import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s | CAD Dashboard" },
  robots: { index: false, follow: false },
};

// Every dashboard screen reads the staff session, so navigations block on the
// server instead of being prerendered (see the Cache Components auth guide).
export const instant = false;

export default function DashboardRootLayout({ children }: LayoutProps<"/dashboard">) {
  return children;
}
