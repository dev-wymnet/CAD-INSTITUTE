import { Suspense, type ReactNode } from "react";
import { AuthFrame } from "@/components/dashboard/auth-frame";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<AuthFrame>Loading…</AuthFrame>}>{children}</Suspense>;
}
