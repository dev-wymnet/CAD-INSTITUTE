import Link from "@/components/dashboard/link";
import { PageHead } from "@/components/dashboard/ui";

/** A record or page that doesn't exist (deleted, or a wrong link), inside the dashboard frame. */
export default function DashboardNotFound() {
  return (
    <>
      <PageHead title="We couldn't find that" lead="It may have been deleted, or the link is wrong." />
      <div className="dempty">
        <strong>Nothing here</strong>
        <p style={{ marginTop: 12 }} className="dinline">
          <Link href="/dashboard" className="dbtn dbtn--accent">
            Back to the overview
          </Link>
          <Link href="/dashboard/search" className="dbtn dbtn--ghost">
            Search the dashboard
          </Link>
        </p>
      </div>
    </>
  );
}
