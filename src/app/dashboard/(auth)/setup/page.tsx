import type { Metadata } from "next";
import Link from "@/components/dashboard/link";
import { redirect } from "next/navigation";
import { createFirstAdmin } from "@/lib/dashboard/actions/auth";
import { getSetupStatus } from "@/lib/dashboard/setup-status";
import { SetupForm } from "@/components/dashboard/forms";
import { AuthFrame } from "@/components/dashboard/auth-frame";

export const metadata: Metadata = { title: "Set up" };

// What this page shows depends on the database, so it waits for that check.
export const instant = false;

function RunSql({ again }: { again?: boolean }) {
  return (
    <>
      <ol className="dsteps">
        <li>
          Open your project at <strong>supabase.com</strong> → <strong>SQL Editor</strong> → <strong>New query</strong>.
        </li>
        <li>
          Paste the whole of <code>supabase/setup.sql</code> from the website folder and press <strong>Run</strong>.
        </li>
        <li>Come back here and check again.</li>
      </ol>
      <p className="dauth__lead">
        {again
          ? "It adds what this version needs and keeps all your existing data."
          : "It creates the tables, security rules and storage, and copies in the current website content. Running it again later is safe."}
      </p>
      <Link href="/dashboard/setup" className="dbtn dbtn--accent dbtn--block">
        I&apos;ve run it, check again
      </Link>
    </>
  );
}

export default async function SetupPage() {
  const status = await getSetupStatus();
  if (status === "ready") redirect("/dashboard/login");

  if (status === "missing-keys") {
    return (
      <AuthFrame>
        <h1>Connect Supabase</h1>
        <p className="dauth__lead">
          The server can&apos;t find its Supabase keys. Add <code>NEXT_PUBLIC_SUPABASE_URL</code>, <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> and{" "}
          <code>SUPABASE_SECRET_KEY</code> to the environment (<code>.env.local</code> on this computer, or the hosting provider&apos;s environment
          variables), then restart the site.
        </p>
      </AuthFrame>
    );
  }

  if (status === "no-database") {
    return (
      <AuthFrame>
        <h1>One step left: create the database</h1>
        <p className="dauth__lead">The dashboard is connected, but its tables don&apos;t exist yet.</p>
        <RunSql />
      </AuthFrame>
    );
  }

  if (status === "outdated") {
    return (
      <AuthFrame>
        <h1>Update the database</h1>
        <p className="dauth__lead">This version of the dashboard needs a newer database structure.</p>
        <RunSql again />
        <p className="dauth__foot">
          <Link href="/dashboard/login">Sign in anyway</Link>
        </p>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame>
      <h1>Create the first administrator</h1>
      <p className="dauth__lead">This account can add the rest of the team. This page closes for good once an administrator exists.</p>
      <SetupForm action={createFirstAdmin} />
    </AuthFrame>
  );
}
