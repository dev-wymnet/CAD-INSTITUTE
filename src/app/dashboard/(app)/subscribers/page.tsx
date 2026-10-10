import type { Metadata } from "next";
import Link from "@/components/dashboard/link";
import { Download, Search } from "lucide-react";
import { requireAccess } from "@/lib/auth";
import { canEdit } from "@/lib/access";
import { supabaseServer } from "@/lib/supabase/server";
import { cleanSearch } from "@/lib/dashboard/queries";
import { deleteSubscriber } from "@/lib/dashboard/actions/misc";
import { ConfirmButton } from "@/components/dashboard/controls";
import { Empty, PageHead, shortDate } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Newsletter" };

const PER_PAGE = 100;

export default async function SubscribersPage({ searchParams }: PageProps<"/dashboard/subscribers">) {
  const staff = await requireAccess("newsletter");
  const editable = canEdit(staff.access, "newsletter");
  const sp = await searchParams;
  const q = cleanSearch(typeof sp.q === "string" ? sp.q : "");
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);
  const supabase = await supabaseServer();
  let query = supabase.from("newsletter_subscribers").select("id, email, created_at, source", { count: "exact" });
  if (q) query = query.ilike("email", `%${q}%`);
  const { data, count } = await query.order("created_at", { ascending: false }).range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  const rows = data ?? [];
  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const href = (p: number) => `/dashboard/subscribers?${new URLSearchParams({ ...(q ? { q } : {}), ...(p > 1 ? { page: String(p) } : {}) })}`;

  return (
    <>
      <PageHead
        title="Newsletter"
        lead="People who signed up in the website footer for bootcamp dates and news. Export the list to send it from your mailing tool."
        actions={
          <a href="/dashboard/export/subscribers" className="dbtn dbtn--ghost" download>
            <Download aria-hidden="true" /> Export CSV
          </a>
        }
      />
      <form className="dtoolbar" role="search">
        <div className="dsearch">
          <Search aria-hidden="true" className="dsearch__icon" />
          <input name="q" defaultValue={q} className="dinput" placeholder="Search email addresses" aria-label="Search" />
        </div>
        <button type="submit" className="dbtn dbtn--ghost">
          Search
        </button>
        <span className="dtoolbar__count">{total} subscribers</span>
      </form>
      {rows.length === 0 ? (
        <Empty title={q ? "Nobody matches" : "No subscribers yet"}>
          <p>Sign-ups from the footer form appear here.</p>
        </Empty>
      ) : (
        <div className="dtable-wrap">
          <table className="dtable">
            <thead>
              <tr>
                <th>Email</th>
                <th>Signed up</th>
                {editable && (
                  <th className="dtable__actions">
                    <span className="sr-only">Actions</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id}>
                  <td className="dtable__main">{s.email}</td>
                  <td>{shortDate(s.created_at)}</td>
                  {editable && (
                    <td className="dtable__actions">
                      <ConfirmButton action={deleteSubscriber.bind(null, s.id)} confirm={`Remove ${s.email} from the list?`}>
                        Remove
                      </ConfirmButton>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <div className="dpager">
          <span>
            Page {page} of {pages}
          </span>
          <span className="dinline">
            {page > 1 && (
              <Link href={href(page - 1)} className="dbtn dbtn--ghost dbtn--sm">
                Previous
              </Link>
            )}
            {page < pages && (
              <Link href={href(page + 1)} className="dbtn dbtn--ghost dbtn--sm">
                Next
              </Link>
            )}
          </span>
        </div>
      )}
    </>
  );
}
