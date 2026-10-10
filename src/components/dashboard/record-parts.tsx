import Link from "@/components/dashboard/link";
import { Plus } from "lucide-react";
import { canEdit, canView, type AccessMap } from "@/lib/access";
import { getResource, type Related, type Resource } from "@/lib/dashboard/resources";
import { relatedRows } from "@/lib/dashboard/queries";
import { supabaseServer } from "@/lib/supabase/server";
import type { Option } from "@/lib/dashboard/options";
import { RecordTable, cellValue } from "./record-table";
import { Flash } from "./ui";
import type { Template } from "./whatsapp";

type Row = Record<string, unknown>;

/** Key facts from the list view (balances, counts, linked names) above a record's form. */
export function RecordSummary({ resource, row, access, relations }: { resource: Resource; row: Row; access: AccessMap; relations: Record<string, Option[]> }) {
  if (!resource.listSource) return null;
  const columns = resource.columns.slice(1).filter((c) => !c.needs || canView(access, c.needs));
  if (!columns.length) return null;
  return (
    <dl className="dsummary">
      {columns.map((c) => (
        <div key={c.name}>
          <dt>{c.label}</dt>
          <dd>{cellValue(c, row, relations)}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Records linked to this one (a learner's enrolments, a cohort's learners…), with an "add" button. */
export async function RelatedSection({ related, id, access }: { related: Related; id: string; access: AccessMap }) {
  const target = getResource(related.resource);
  if (!target || !canView(access, target.area)) return null;
  const { rows, total } = await relatedRows(related.resource, related.foreignKey, id);
  const prefill = new URLSearchParams(
    Object.entries(related.prefill ?? { [related.foreignKey]: "{id}" }).map(([k, v]) => [k, v.replace("{id}", id)]),
  );
  const addHref = `/dashboard/${target.key}/new${prefill.size ? `?${prefill}` : ""}`;
  return (
    <section className="dcard" aria-label={related.title}>
      <div className="dcard__head">
        <h2 className="dcard__title">
          {related.title} <span className="dcount">{total}</span>
        </h2>
        {canEdit(access, target.area) && (
          <Link href={addHref} className="dbtn dbtn--ghost dbtn--sm">
            <Plus aria-hidden="true" /> {related.addLabel ?? `Add ${target.singular}`}
          </Link>
        )}
      </div>
      {rows.length === 0 ? (
        <p className="dmuted">None yet.</p>
      ) : (
        <RecordTable resource={target} rows={rows} relations={{}} access={access} hide={related.hide} />
      )}
      {total > rows.length && <p className="dmuted">Showing the latest {rows.length} of {total}.</p>}
    </section>
  );
}

/** Reply templates this person can use (enquiries or learners access). */
export async function replyTemplates(access: AccessMap): Promise<Template[]> {
  if (!canView(access, "enquiries") && !canView(access, "learners")) return [];
  const supabase = await supabaseServer();
  const { data } = await supabase.from("reply_templates").select("id, title, body").order("sort").order("title");
  return (data ?? []) as Template[];
}

/** "Saved" after a save; public-facing modules also say when the website updates. */
export function SavedFlash({ resource, saved }: { resource: Resource; saved: string }) {
  const named = saved !== "" && saved !== resource.singular;
  const publicFacing = resource.section === "Courses" || resource.section === "Digital Hub & Boutique" || resource.section === "Website";
  return (
    <Flash>
      {named ? `Saved “${saved}”.` : "Saved."}
      {publicFacing ? " The website shows the change on the next page load." : ""}
    </Flash>
  );
}
