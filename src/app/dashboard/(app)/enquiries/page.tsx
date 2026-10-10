import type { Metadata } from "next";
import Link from "@/components/dashboard/link";
import { Download, Plus, Search } from "lucide-react";
import { requireAccess } from "@/lib/auth";
import { canEdit } from "@/lib/access";
import { supabaseServer } from "@/lib/supabase/server";
import { cleanSearch } from "@/lib/dashboard/queries";
import { enquiryStatusOptions, enquiryTypeOptions, labelOf } from "@/lib/dashboard/options";
import { bulkEnquiries } from "@/lib/dashboard/actions/enquiries";
import { dateTime, relativeDay, todayISO } from "@/lib/format";
import { BulkBar, RowCheck, SelectAll, type BulkOp } from "@/components/dashboard/bulk";
import { Empty, Flash, Muted, PageHead, StatusBadge } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Enquiries" };

const PER_PAGE = 30;
const VIEWS = [
  ...enquiryStatusOptions.map((s) => ({ value: s.value, label: s.label })),
  { value: "due", label: "Follow-up due" },
  { value: "mine", label: "Mine" },
  { value: "all", label: "All" },
];

/** The one-line "interested in" summary for lists. */
function interestOf(details: unknown) {
  const d = (details ?? {}) as Record<string, unknown>;
  const v = d.programme ?? d.bootcamp ?? d.organisation;
  return typeof v === "string" ? v : "";
}

export default async function EnquiriesPage({ searchParams }: PageProps<"/dashboard/enquiries">) {
  const staff = await requireAccess("enquiries");
  const editable = canEdit(staff.access, "enquiries");
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const view = VIEWS.some((v) => v.value === (str("view") || str("status"))) ? str("view") || str("status") : "new";
  const type = enquiryTypeOptions.some((o) => o.value === str("type")) ? str("type") : "";
  const q = cleanSearch(str("q"));
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);
  const today = todayISO();

  const supabase = await supabaseServer();
  let query = supabase
    .from("enquiries")
    .select("id, created_at, type, full_name, phone, email, details, status, follow_up_on, assignee:profiles!enquiries_assigned_to_fkey(full_name, email)", { count: "exact" });
  if (view === "due") query = query.lte("follow_up_on", today).not("status", "in", "(enrolled,closed)").order("follow_up_on");
  else if (view === "mine") query = query.eq("assigned_to", staff.id).not("status", "in", "(enrolled,closed)");
  else if (view !== "all") query = query.eq("status", view);
  if (type) query = query.eq("type", type);
  if (q) query = query.or(`full_name.ilike.%${q}%,phone.ilike.%${q}%,email.ilike.%${q}%,message.ilike.%${q}%`);
  const { data, count, error } = await query.order("created_at", { ascending: false }).range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  const rows = data ?? [];
  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));

  const link = (next: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    const merged: Record<string, string | number | undefined> = { view, type, q, page: 1, ...next };
    for (const [k, v] of Object.entries(merged)) if (v !== "" && v !== undefined && !(k === "page" && v === 1) && !(k === "view" && v === "new")) p.set(k, String(v));
    return `/dashboard/enquiries${p.size ? `?${p}` : ""}`;
  };
  const statusForExport = enquiryStatusOptions.some((s) => s.value === view) ? view : "all";
  const exportHref = `/dashboard/export/enquiries?${new URLSearchParams({ status: statusForExport, ...(type ? { type } : {}) })}`;

  const bulkFormId = `bulk-enquiries-${crypto.randomUUID().slice(0, 8)}`;
  const ops: BulkOp[] = editable
    ? [
        { op: "assign_me", label: "Assign to me" },
        ...enquiryStatusOptions.map((s) => ({ op: `status:${s.value}`, label: s.label })),
        { op: "delete", label: "Delete", danger: true, confirm: "Delete {n} enquiries? Use this for spam; set real enquiries to Closed instead." },
      ]
    : [];

  return (
    <>
      {sp.deleted && <Flash>Enquiry deleted.</Flash>}
      {error && <Flash tone="error">Couldn&apos;t load enquiries: {error.message}</Flash>}
      <PageHead
        title="Enquiries"
        lead="Applications, bootcamp registrations, corporate requests and messages from every website form, plus enquiries logged by staff."
        actions={
          <>
            <a href={exportHref} className="dbtn dbtn--ghost" download>
              <Download aria-hidden="true" /> Export CSV
            </a>
            <Link href="/dashboard/reply-templates" className="dbtn dbtn--ghost">
              Reply templates
            </Link>
            {editable && (
              <Link href="/dashboard/enquiries/new" className="dbtn dbtn--accent">
                <Plus aria-hidden="true" /> Log an enquiry
              </Link>
            )}
          </>
        }
      />

      <nav className="dtabs" aria-label="Show">
        {VIEWS.map((s) => (
          <Link key={s.value} href={link({ view: s.value })} className="dtab" aria-current={view === s.value ? "true" : undefined}>
            {s.label}
          </Link>
        ))}
      </nav>
      <form className="dtoolbar" role="search">
        <input type="hidden" name="view" value={view} />
        <div className="dsearch">
          <Search aria-hidden="true" className="dsearch__icon" />
          <input name="q" defaultValue={q} className="dinput" placeholder="Search name, phone, email or message" aria-label="Search" />
        </div>
        <select name="type" defaultValue={type} className="dinput dinput--auto" aria-label="Type">
          <option value="">All types</option>
          {enquiryTypeOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <button type="submit" className="dbtn dbtn--ghost">
          Filter
        </button>
        <span className="dtoolbar__count">{total} enquiries</span>
      </form>

      {ops.length > 0 && <BulkBar formId={bulkFormId} action={bulkEnquiries} ops={ops} noun="enquiries" />}

      {rows.length === 0 ? (
        <Empty title={view === "new" && !q && !type ? "No new enquiries" : view === "due" ? "No follow-ups due" : "No enquiries match"}>
          <p>Forms sent on the website appear here straight away.</p>
        </Empty>
      ) : (
        <div className="dtable-wrap">
          <table className="dtable">
            <thead>
              <tr>
                {ops.length > 0 && (
                  <th className="dtable__select">
                    <SelectAll formId={bulkFormId} />
                  </th>
                )}
                <th>Name</th>
                <th>Type</th>
                <th className="dtable-hide-sm">Handled by</th>
                <th className="dtable-hide-sm">Follow up</th>
                <th className="dtable-hide-sm">Received</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => {
                const who = e.assignee as unknown as { full_name: string | null; email: string } | null;
                const overdue = e.follow_up_on && e.follow_up_on <= today && !["enrolled", "closed"].includes(e.status);
                return (
                  <tr key={e.id}>
                    {ops.length > 0 && (
                      <td className="dtable__select">
                        <RowCheck formId={bulkFormId} value={e.id} label={`Select ${e.full_name}`} />
                      </td>
                    )}
                    <td>
                      <Link href={`/dashboard/enquiries/${e.id}`} className="dtable__main">
                        {e.full_name}
                      </Link>
                      <span className="dtable__sub">{[e.phone, e.email].filter(Boolean).join(" · ")}</span>
                    </td>
                    <td>
                      {labelOf(enquiryTypeOptions, e.type)}
                      {interestOf(e.details) && <span className="dtable__sub">{interestOf(e.details)}</span>}
                    </td>
                    <td className="dtable-hide-sm">{who ? (who.full_name ?? who.email) : <Muted>Nobody yet</Muted>}</td>
                    <td className="dtable-hide-sm">{e.follow_up_on ? <span className={overdue ? "dowed" : undefined}>{relativeDay(e.follow_up_on, today)}</span> : <Muted>—</Muted>}</td>
                    <td className="dtable-hide-sm">{dateTime(e.created_at)}</td>
                    <td>
                      <StatusBadge value={e.status} options={enquiryStatusOptions} />
                    </td>
                  </tr>
                );
              })}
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
              <Link href={link({ page: page - 1 })} className="dbtn dbtn--ghost dbtn--sm">
                Previous
              </Link>
            )}
            {page < pages && (
              <Link href={link({ page: page + 1 })} className="dbtn dbtn--ghost dbtn--sm">
                Next
              </Link>
            )}
          </span>
        </div>
      )}
    </>
  );
}
