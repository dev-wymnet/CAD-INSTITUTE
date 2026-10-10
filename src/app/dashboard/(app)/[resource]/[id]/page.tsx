import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAccess } from "@/lib/auth";
import { canEdit } from "@/lib/access";
import { supabaseServer } from "@/lib/supabase/server";
import { getResource } from "@/lib/dashboard/resources";
import { toFormValues } from "@/lib/dashboard/form-values";
import { activityFor, publicUrlFor, relationOptions } from "@/lib/dashboard/queries";
import { deleteRecord, saveRecord } from "@/lib/dashboard/actions/records";
import { naira } from "@/lib/format";
import { RecordForm } from "@/components/dashboard/record-form";
import { RecordSummary, RelatedSection, SavedFlash, replyTemplates } from "@/components/dashboard/record-parts";
import { Timeline } from "@/components/dashboard/timeline";
import { WhatsAppReply } from "@/components/dashboard/whatsapp";
import { PageHead } from "@/components/dashboard/ui";

// Records whose timeline takes notes (matches the addNote action).
const notable = new Set(["enquiries", "learners", "enrolments", "cohorts", "payments", "certificates", "tasks"]);

export async function generateMetadata({ params }: PageProps<"/dashboard/[resource]/[id]">): Promise<Metadata> {
  const resource = getResource((await params).resource);
  return { title: resource ? `${resource.singular[0].toUpperCase()}${resource.singular.slice(1)}` : "Not found" };
}

export default async function EditRecordPage({ params, searchParams }: PageProps<"/dashboard/[resource]/[id]">) {
  const { resource: key, id: rawId } = await params;
  const resource = getResource(key);
  if (!resource) notFound();
  const staff = await requireAccess(resource.area);
  const editable = canEdit(staff.access, resource.area);
  const id = decodeURIComponent(rawId);
  const sp = await searchParams;

  // Read through the module's view (names, balances); fall back to the table.
  const supabase = await supabaseServer();
  let { data: row } = await supabase.from(resource.listSource ?? resource.table).select("*").eq(resource.idColumn, id).maybeSingle();
  if (!row && resource.listSource) ({ data: row } = await supabase.from(resource.table).select("*").eq(resource.idColumn, id).maybeSingle());
  if (!row) notFound();

  const values = toFormValues(resource, row, staff.isAdmin);
  const phone = (row.phone ?? row.learner_phone ?? null) as string | null;
  const [options, history, templates] = await Promise.all([
    relationOptions(resource, values),
    activityFor(resource.table, [id]),
    phone ? replyTemplates(staff.access) : Promise.resolve([]),
  ]);

  // Accreditation evidence lives in a private bucket: a short-lived link for admins.
  let evidenceUrl: string | null = null;
  if (staff.isAdmin && typeof row.evidence_path === "string" && row.evidence_path) {
    const { data } = await supabase.storage.from("evidence").createSignedUrl(row.evidence_path, 600);
    evidenceUrl = data?.signedUrl ?? null;
  }

  const name = String(row[resource.titleField] ?? "") || resource.singular;
  const mayDelete = editable && resource.deletable !== false && (resource.deletable !== "admin" || staff.isAdmin);
  const fullName = String(row.full_name ?? row.learner_name ?? "");
  const vars: Record<string, string> = {
    first_name: fullName.split(/\s+/)[0] ?? "",
    full_name: fullName,
    course: String(row.course_title ?? row.courses ?? ""),
    balance: row.balance_naira != null && Number(row.balance_naira) > 0 ? naira(row.balance_naira) : "",
    staff_name: staff.name ?? "",
  };

  return (
    <>
      {typeof sp.saved === "string" && <SavedFlash resource={resource} saved={sp.saved} />}
      <PageHead
        title={name}
        lead={resource.singular[0].toUpperCase() + resource.singular.slice(1)}
        back={{ href: `/dashboard/${resource.key}`, label: resource.label }}
        actions={phone ? <WhatsAppReply phone={phone} templates={templates} vars={vars} /> : undefined}
      />
      <RecordSummary resource={resource} row={row} access={staff.access} relations={options} />
      <RecordForm
        resource={resource}
        initial={values}
        isNew={false}
        isAdmin={staff.isAdmin}
        readOnly={!editable}
        relationOptions={options}
        evidenceUrl={evidenceUrl}
        publicUrl={publicUrlFor(resource, row)}
        printUrl={resource.print ? resource.print.path.replace("{id}", encodeURIComponent(id)) : null}
        duplicateUrl={resource.duplicable && editable ? `/dashboard/${resource.key}/new?from=${encodeURIComponent(id)}` : null}
        action={saveRecord.bind(null, resource.key, id)}
        deleteAction={mayDelete ? deleteRecord.bind(null, resource.key, id) : null}
      />
      {(resource.related ?? []).map((r) => (
        <RelatedSection key={`${r.resource}-${r.foreignKey}`} related={r} id={id} access={staff.access} />
      ))}
      <Timeline
        items={history}
        fields={resource.fields}
        relations={options}
        note={notable.has(resource.table) ? { entity: resource.table, id } : null}
        entity={resource.table}
        meId={staff.id}
        isAdmin={staff.isAdmin}
      />
    </>
  );
}
