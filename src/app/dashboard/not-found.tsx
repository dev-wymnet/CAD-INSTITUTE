import Link from "@/components/dashboard/link";
import { AuthFrame } from "@/components/dashboard/auth-frame";

/** Missing receipts, certificates and other dashboard pages outside the main frame. */
export default function DashboardRootNotFound() {
  return (
    <AuthFrame>
      <h1>We couldn&apos;t find that</h1>
      <p className="dauth__lead">It may have been deleted, or the link is wrong.</p>
      <Link href="/dashboard" className="dbtn dbtn--accent dbtn--block">
        Back to the dashboard
      </Link>
    </AuthFrame>
  );
}
