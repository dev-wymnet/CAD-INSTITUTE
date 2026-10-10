import type { Metadata } from "next";
import { Suspense } from "react";
import { getSession } from "@/lib/auth";
import { signOut } from "@/lib/dashboard/actions/auth";
import { AuthFrame } from "@/components/dashboard/auth-frame";

export const metadata: Metadata = { title: "No access" };

async function Message() {
  const session = await getSession();
  const deactivated = Boolean(session?.staff && !session.staff.active);
  return (
    <>
      <h1>{deactivated ? "Account deactivated" : "No dashboard access"}</h1>
      <p className="dauth__lead">
        {deactivated
          ? "Your account has been deactivated. If you think this is a mistake, ask an administrator to reactivate it under Team."
          : "You're signed in, but your account hasn't been given a staff role. Ask an administrator to add you under Team."}
      </p>
      <form action={signOut}>
        <button type="submit" className="dbtn dbtn--ghost dbtn--block">
          Sign out
        </button>
      </form>
    </>
  );
}

export default function NoAccessPage() {
  return (
    <AuthFrame>
      <Suspense fallback={<p>Loading…</p>}>
        <Message />
      </Suspense>
    </AuthFrame>
  );
}
