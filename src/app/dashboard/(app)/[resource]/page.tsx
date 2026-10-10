import type { Metadata } from "next";
import Link from "@/components/dashboard/link";
import { notFound } from "next/navigation";
import { Download, Plus, Search } from "lucide-react";
import { requireAccess } from "@/lib/auth";
import { canEdit } from "@/lib/access";
import { supabaseServer } from "@/lib/supabase/server";
import { getResource, nounFor, type Resource } from "@/lib/dashboard/resources";
import { applyList, applyOrder, dateRanges, listParams, relationOptions, totalFor, type ListParams } from "@/lib/dashboard/queries";
import { bulkRecords, importRecords } from "@/lib/dashboard/actions/records";
import { naira } from "@/lib/format";
import { BulkBar, ImportButton, type BulkOp } from "@/components/dashboard/bulk";
import { RecordTable } from "@/components/dashboard/record-table";
import { SavedFlash } from "@/components/dashboard/record-parts";
import { Empty, Flash, PageHead } from "@/components/dashboard/ui";

const PER_PAGE = 50;

export async function generateMetadata({ params }: PageProps<"/dashboard/[resource]">): Promise<Metadata> {
  return { title: getResource((await params).resource)?.label ?? "Not found" };
}

/** Query string for this list with some values changed (page resets unless given). */
function hrefFor(resource: Resource, lp: ListParams, change: Record<string, string | number | undefined>) {
  const p = new URLSearchParams();
  if (lp.q) p.set("q", lp.q);
  for (const f of resource.filters ?? []) p.set(f.name, lp.filters[f.name] ?? "all");
  if (lp.range !== "all") p.set("range", lp.range);
  for (const [k, v] of Object.entries(change)) {
    if (v === undefined || v === "") p.delete(k);
    else p.set(k, String(v));
  }
  // drop values that equal the defaults
  for (const f of resource.filters ?? []) if (p.get(f.name) === (f.default ?? "all")) p.delete(f.name);
  if (p.get("page") === "1") p.delete("page");
  return `/dashboard/${resource.key}${p.size ? `?${p}` : ""}`;
}

function bulkOps(resource: Resource, isAdmin: boolean): BulkOp[] {
  const ops: BulkOp[] = [];
  const has = (n: string) => resource.fields.some((f) => f.name === n);
  if (has("published")) ops.push({ op: "publish", label: "Show on website" }, { op: "hide", label: "Hide" });
  if (has("in_stock")) ops.push({ op: "in_stock", label: "In stock" }, { op: "out_of_stock", label: "Out of stock" });
  const status = resource.fields.find((f) => f.name === "status" && f.type === "select");
  for (const o of status?.options ?? []) ops.push({ op: `set:status:${o.value}`, label: o.label });
  if (resource.deletable !== false && (resource.deletable !== "admin" || isAdmin)) {
    ops.push({ op: "delete", label: "Delete", danger: true, confirm: `Delete {n} ${nounFor(resource, 2)}? This can't be undone.` });
  }
  return ops;
}

export default async function ResourceListPage({ params, searchParams }: PageProps<"/dashboard/[resource]">) {
  const resource = getResource((await params).resource);
  if (!resource) notFound();
  const staff = await requireAccess(resource.area);
  const editable = canEdit(staff.access, resource.area);
  const sp = await searchParams;
  const lp = listParams(resource, sp);
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);

  const supabase = await supabaseServer();
  let query = supabase.from(resource.listSource ?? resource.table).select("*", { count: "exact" });
  query = applyList(query, resource, lp, staff.id);
  query = applyOrder(query, resource);
  const [{ data, count, error }, relations, total] = await Promise.all([
    query.range((page - 1) * PER_PAGE, page * PER_PAGE - 1),
    relationOptions(resource),
    totalFor(resource, lp, staff.id),
  ]);
  const rows = (data ?? []) as Record<string, unknown>[];
  const found = count ?? rows.length;
  const pages = Math.max(1, Math.ceil(found / PER_PAGE));
  const filtered = Boolean(lp.q) || lp.range !== "all" || (resource.filters ?? []).some((f) => (lp.filters[f.name] ?? "") !== (f.default ?? ""));

  const tabs = (resource.filters ?? []).filter((f) => f.tabs);
  const selects = (resource.filters ?? []).filter((f) => !f.tabs);
  const ops = editable ? bulkOps(resource, staff.isAdmin) : [];
  // Unique per render: visited pages stay in the document (hidden), and the
  // tick-boxes find their form by id.
  const bulkFormId = ops.length ? `bulk-${resource.key}-${crypto.randomUUID().slice(0, 8)}` : undefined;
  const exportHref = hrefFor(resource, lp, { page: undefined }).replace(`/dashboard/${resource.key}`, `/dashboard/export/${resource.key}`);
  const noun = (n: number) => nounFor(resource, n);

  return (
    <>
      {typeof sp.saved === "string" && <SavedFlash resource={resource} saved={sp.saved} />}
      {sp.deleted && <Flash>Deleted.</Flash>}
      {error && <Flash tone="error">Couldn&apos;t load {resource.label.toLowerCase()}: {error.message}</Flash>}
      <PageHead
        title={resource.label}
        lead={resource.description}
        actions={
          <>
            <a href={exportHref} className="dbtn dbtn--ghost" download>
              <Download aria-hidden="true" /> Export CSV
            </a>
            {resource.importable && editable && <ImportButton action={importRecords.bind(null, resource.key)} label={nounFor(resource, 2)} />}
            {editable && (
              <Link href={`/dashboard/${resource.key}/new`} className="dbtn dbtn--accent">
                <Plus aria-hidden="true" /> {resource.newLabel ?? `New ${resource.singular}`}
              </Link>
            )}
          </>
        }
      />

      {tabs.map((f) => (
        <nav key={f.name} className="dtabs" aria-label={`Filter by ${f.label.toLowerCase()}`}>
          {[...(f.default ? [] : [{ value: "all", label: f.allLabel ?? "All" }]), ...f.options, ...(f.default ? [{ value: "all", label: f.allLabel ?? "All" }] : [])].map((o) => {
            const current = (lp.filters[f.name] ?? "all") === o.value;
            return (
              <Link key={o.value} href={hrefFor(resource, lp, { [f.name]: o.value, page: undefined })} className="dtab" aria-current={current ? "true" : undefined}>
                {o.label}
              </Link>
            );
          })}
        </nav>
      ))}

      <form className="dtoolbar" role="search">
        {tabs.map((f) => (
          <input key={f.name} type="hidden" name={f.name} value={lp.filters[f.name] ?? "all"} />
        ))}
        <div className="dsearch">
          <Search aria-hidden="true" className="dsearch__icon" />
          <input name="q" defaultValue={lp.q} className="dinput" placeholder={`Search ${resource.label.toLowerCase()}`} aria-label="Search" />
        </div>
        {selects.map((f) => (
          <select key={f.name} name={f.name} defaultValue={lp.filters[f.name] ?? "all"} className="dinput dinput--auto" aria-label={f.label}>
            <option value="all">{f.allLabel ?? `All`}</option>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        ))}
        {resource.dateFilter && (
          <select name="range" defaultValue={lp.range} className="dinput dinput--auto" aria-label="Date range">
            {dateRanges.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        )}
        <button type="submit" className="dbtn dbtn--ghost">
          Filter
        </button>
        {filtered && (
          <Link href={`/dashboard/${resource.key}`} className="dlink">
            Clear
          </Link>
        )}
        <span className="dtoolbar__count">
          {found} {noun(found)}
          {total != null && (
            <>
              {" · "}
              <strong>Total {naira(total)}</strong>
            </>
          )}
        </span>
      </form>

      {bulkFormId && <BulkBar formId={bulkFormId} action={bulkRecords.bind(null, resource.key)} ops={ops} noun={nounFor(resource, 2)} />}

      {rows.length === 0 ? (
        <Empty title={filtered ? "Nothing matches" : `No ${nounFor(resource, 2)} yet`}>
          {filtered ? (
            <p>
              Try a different search or{" "}
              <Link href={`/dashboard/${resource.key}`} className="dlink">
                clear the filters
              </Link>
              .
            </p>
          ) : (
            editable && (
              <p style={{ marginTop: 10 }}>
                <Link href={`/dashboard/${resource.key}/new`} className="dbtn dbtn--accent">
                  <Plus aria-hidden="true" /> {resource.newLabel ?? `Add the first ${resource.singular}`}
                </Link>
              </p>
            )
          )}
        </Empty>
      ) : (
        <RecordTable resource={resource} rows={rows} relations={relations} access={staff.access} bulkFormId={bulkFormId} />
      )}

      {pages > 1 && (
        <div className="dpager">
          <span>
            Page {page} of {pages}
          </span>
          <span className="dinline">
            {page > 1 && (
              <Link href={hrefFor(resource, lp, { page: page - 1 })} className="dbtn dbtn--ghost dbtn--sm">
                Previous
              </Link>
            )}
            {page < pages && (
              <Link href={hrefFor(resource, lp, { page: page + 1 })} className="dbtn dbtn--ghost dbtn--sm">
                Next
              </Link>
            )}
          </span>
        </div>
      )}
    </>
  );
}
