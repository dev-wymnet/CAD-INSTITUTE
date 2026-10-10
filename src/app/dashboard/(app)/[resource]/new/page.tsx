import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAccess } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { getResource } from "@/lib/dashboard/resources";
import { duplicateValues, toFormValues, type Values } from "@/lib/dashboard/form-values";
import { relationOptions } from "@/lib/dashboard/queries";
import { saveRecord } from "@/lib/dashboard/actions/records";
import { RecordForm } from "@/components/dashboard/record-form";
import { Flash, PageHead } from "@/components/dashboard/ui";

export async function generateMetadata({ params }: PageProps<"/dashboard/[resource]/new">): Promise<Metadata> {
  const resource = getResource((await params).resource);
  return { title: resource ? (resource.newLabel ?? `New ${resource.singular}`) : "Not found" };
}

export default async function NewRecordPage({ params, searchParams }: PageProps<"/dashboard/[resource]/new">) {
  const resource = getResource((await params).resource);
  if (!resource) notFound();
  const staff = await requireAccess(resource.area, "edit");
  const sp = await searchParams;

  // Start from a copy (Duplicate) or from values in the link (e.g. ?learner_id=…).
  let initial: Values | null = null;
  let copied = false;
  if (resource.duplicable && typeof sp.from === "string") {
    const supabase = await supabaseServer();
    const { data: row } = await supabase.from(resource.table).select("*").eq(resource.idColumn, sp.from).maybeSingle();
    if (row) {
      initial = duplicateValues(resource, row, staff.isAdmin);
      copied = true;
    }
  }
  if (!initial) {
    const prefill: Values = {};
    for (const f of resource.fields) {
      const v = sp[f.name];
      if (typeof v === "string") prefill[f.name] = v.slice(0, 500);
    }
    initial = toFormValues(resource, null, staff.isAdmin, prefill);
  }
  const options = await relationOptions(resource, initial);
  const title = resource.newLabel ?? `New ${resource.singular}`;

  return (
    <>
      {typeof sp.saved === "string" && <Flash>Saved “{sp.saved}”. Add the next one below.</Flash>}
      {copied && <Flash tone="info">This is a copy. Check the details, then save it as a new {resource.singular}.</Flash>}
      <PageHead title={title} back={{ href: `/dashboard/${resource.key}`, label: resource.label }} />
      <RecordForm
        resource={resource}
        initial={initial}
        isNew
        isAdmin={staff.isAdmin}
        relationOptions={options}
        evidenceUrl={null}
        publicUrl={null}
        printUrl={null}
        duplicateUrl={null}
        action={saveRecord.bind(null, resource.key, null)}
        deleteAction={null}
      />
    </>
  );
}
