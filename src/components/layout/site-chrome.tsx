"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/** Public header, footer and floating buttons are hidden inside the staff dashboard. */
export function PublicOnly({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/dashboard")) return null;
  return children;
}
