import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signIn } from "@/lib/dashboard/actions/auth";
import { getSetupStatus } from "@/lib/dashboard/setup-status";
import { LoginForm } from "@/components/dashboard/forms";
import { AuthFrame } from "@/components/dashboard/auth-frame";

export const metadata: Metadata = { title: "Sign in" };

// Checks the database before showing the form (it may need setting up first).
export const instant = false;

export default async function LoginPage({ searchParams }: PageProps<"/dashboard/login">) {
  const status = await getSetupStatus();
  // An out-of-date database still lets staff sign in (admins then see how to update it).
  if (status !== "ready" && status !== "outdated") redirect("/dashboard/setup");
  const next = (await searchParams).next;

  return (
    <AuthFrame>
      <h1>Welcome back</h1>
      <p className="dauth__lead">Sign in with your staff email and password.</p>
      <LoginForm action={signIn} next={typeof next === "string" ? next : "/dashboard"} />
      <p className="dauth__foot">Forgot your password? Ask an administrator to set a new one for you.</p>
    </AuthFrame>
  );
}
