import type { Metadata } from "next";
import Link from "@/components/dashboard/link";
import { requireAdmin } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { resources } from "@/lib/dashboard/resources";
import type { ActivityRow } from "@/lib/dashboard/queries";
import { dateTime } from "@/lib/format";
import { Empty, PageHead } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Activity log" };

const PER_PAGE = 50;

// Where each table's records open in the dashboard.
const hrefFor = (a: ActivityRow) => {
  if (a.action === "delete") return null;
  if (a.entity === "enquiries") return `/dashboard/enquiries/${a.entity_id}`;
  if (a.entity === "profiles" || a.entity === "role_access" || a.entity === "staff_roles") return a.entity === "profiles" ? "/dashboard/team" : "/dashboard/roles";
  if (a.entity === "site_settings" || a.entity === "office_settings") return "/dashboard/settings";
  const r = resources.find((x) => x.table === a.entity);
  return r ? `/dashboard/${r.key}/${encodeURIComponent(a.entity_id)}` : null;
};

const entityLabel = (table: string) => {
  const r = resources.find((x) => x.table === table);
  if (r) return r.singular;
  return (
    { enquiries: "enquiry", profiles: "staff member", role_access: "permission", staff_roles: "role", site_settings: "settings", office_settings: "settings" }[table] ??
    table.replace(/_/g, " ")
  );
};

const fieldLabel = (table: string, name: string) =>
  resources.find((x) => x.table === table)?.fields.find((f) => f.name === name)?.label.replace(/\s*\(₦\)$/, "") ??
  name.replace(/_naira$/, "").replace(/_id$/, "").replace(/_/g, " ");

export default async function ActivityPage({ searchParams }: PageProps<"/dashboard/activity">) {
  await requireAdmin();
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const area = str("area");
  const actor = str("actor");
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);

  const supabase = await supabaseServer();
  let query = supabase.from("activity").select("*", { count: "exact" });
  if (area) query = query.eq("area", area);
  if (actor) query = query.eq("actor_id", actor);
  const [{ data, count }, { data: areas }, { data: people }] = await Promise.all([
    query.order("at", { ascending: false }).range((page - 1) * PER_PAGE, page * PER_PAGE - 1),
    supabase.from("access_areas").select("key, label").order("sort"),
    supabase.from("profiles").select("id, full_name, email").order("full_name"),
  ]);
  const rows = (data ?? []) as ActivityRow[];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PER_PAGE));
  const href = (p: number) => `/dashboard/activity?${new URLSearchParams({ ...(area ? { area } : {}), ...(actor ? { actor } : {}), ...(p > 1 ? { page: String(p) } : {}) })}`;

  return (
    <>
      <PageHead title="Activity log" lead="Every change made in the dashboard and every website form received: who, what and when. Entries can't be edited or deleted." />
      <form className="dtoolbar">
        <select name="area" defaultValue={area} className="dinput dinput--auto" aria-label="Area">
          <option value="">All areas</option>
          {(areas ?? []).map((a) => (
            <option key={a.key} value={a.key}>
              {a.label}
            </option>
          ))}
          <option value="team">Team &amp; roles</option>
          <option value="tasks">Tasks</option>
        </select>
        <select name="actor" defaultValue={actor} className="dinput dinput--auto" aria-label="Person">
          <option value="">Everyone</option>
          {(people ?? []).map((p) => (
            <option key={p.id} value={p.id}>
              {p.full_name ?? p.email}
            </option>
          ))}
        </select>
        <button type="submit" className="dbtn dbtn--ghost">
          Filter
        </button>
        <span className="dtoolbar__count">{count ?? 0} entries</span>
      </form>

      {rows.length === 0 ? (
        <Empty title="Nothing recorded yet" />
      ) : (
        <ol className="dfeed">
          {rows.map((a) => {
            const link = hrefFor(a);
            const changes = Object.keys(a.changes ?? {});
            const what = `${a.action === "create" ? "added" : a.action === "delete" ? "deleted" : a.action === "note" ? "noted on" : "changed"} ${entityLabel(a.entity)}`;
            return (
              <li key={a.id} className="dfeed__item">
                <time dateTime={a.at} className="dfeed__time">
                  {dateTime(a.at)}
                </time>
                <div>
                  <strong>{a.actor_name ?? "Someone"}</strong> {what}{" "}
                  {link ? (
                    <Link href={link} className="dlink">
                      {a.entity_label || "(untitled)"}
                    </Link>
                  ) : (
                    <em>{a.entity_label || "(untitled)"}</em>
                  )}
                  {a.action === "update" && changes.length > 0 && (
                    <span className="dtable__sub">
                      {changes
                        .slice(0, 6)
                        .map((c) => fieldLabel(a.entity, c))
                        .join(", ")}
                      {changes.length > 6 ? ` and ${changes.length - 6} more` : ""}
                    </span>
                  )}
                  {a.action === "note" && <span className="dtable__sub">“{a.note}”</span>}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {pages > 1 && (
        <div className="dpager">
          <span>
            Page {page} of {pages}
          </span>
          <span className="dinline">
            {page > 1 && (
              <Link href={href(page - 1)} className="dbtn dbtn--ghost dbtn--sm">
                Newer
              </Link>
            )}
            {page < pages && (
              <Link href={href(page + 1)} className="dbtn dbtn--ghost dbtn--sm">
                Older
              </Link>
            )}
          </span>
        </div>
      )}
    </>
  );
}
