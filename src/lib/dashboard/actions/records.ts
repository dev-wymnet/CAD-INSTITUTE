"use server";

import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import { requireAccess } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { getResource, formFields, nounFor, type Resource } from "../resources";
import { parseRecord, slugify, truthy, type Input } from "../parse";
import { parseCsv } from "../csv";
import { done, fail, friendly, typed, type FormState } from "../form-state";

const refreshTags = (resource: Resource) => {
  for (const tag of resource.tags) updateTag(tag);
};

/** The record's name for messages (only columns that exist on the table). */
const selectColumns = (resource: Resource) => {
  const titleIsColumn = resource.fields.some((f) => f.name === resource.titleField) || resource.titleField === resource.idColumn;
  return [...new Set([resource.idColumn, ...(titleIsColumn ? [resource.titleField] : [])])].join(", ");
};

export async function saveRecord(key: string, originalId: string | null, _prev: FormState, fd: FormData): Promise<FormState> {
  const resource = getResource(key);
  if (!resource) return fail("Unknown section of the dashboard.");
  const staff = await requireAccess(resource.area, "edit");
  const isNew = !originalId;

  const { row, errors } = parseRecord(resource, fd, { isAdmin: staff.isAdmin, isNew });

  // Web address: made from the title when left empty; fixed once a slug-keyed record exists.
  if (resource.fields.some((f) => f.type === "slug") && !(originalId && resource.idColumn === "slug")) {
    const slug = slugify(String(fd.get("slug") ?? "") || String(row[resource.titleField] ?? ""));
    if (!slug) errors.slug = "Enter a web address";
    else row.slug = slug;
  }
  if (Object.keys(errors).length) return fail("Please check the highlighted fields.", errors, typed(fd));

  const supabase = await supabaseServer();
  const columns = selectColumns(resource);
  const result = isNew
    ? await supabase.from(resource.table).insert(row).select(columns)
    : await supabase.from(resource.table).update(row).eq(resource.idColumn, originalId).select(columns);
  if (result.error) return fail(friendly(result.error, resource), undefined, typed(fd));
  const saved = (result.data?.[0] ?? null) as unknown as Record<string, unknown> | null;
  if (!saved) return fail("Your role doesn't allow this change, or the record has been deleted.", undefined, typed(fd));

  refreshTags(resource);
  const id = String(saved[resource.idColumn]);
  const name = encodeURIComponent(String(saved[resource.titleField] ?? row[resource.titleField] ?? resource.singular));
  const next = String(fd.get("_next") ?? "");
  if (next === "new") redirect(`/dashboard/${resource.key}/new?saved=${name}`);
  if (!isNew || resource.afterSave === "edit") redirect(`/dashboard/${resource.key}/${encodeURIComponent(id)}?saved=${name}`);
  redirect(`/dashboard/${resource.key}?saved=${name}`);
}

function mayDelete(resource: Resource, isAdmin: boolean) {
  if (resource.deletable === false) return false;
  if (resource.deletable === "admin") return isAdmin;
  return true;
}

export async function deleteRecord(key: string, id: string): Promise<FormState> {
  const resource = getResource(key);
  if (!resource) return fail("Unknown section of the dashboard.");
  const staff = await requireAccess(resource.area, "edit");
  if (!mayDelete(resource, staff.isAdmin)) return fail(`Only an administrator can delete a ${resource.singular}.`);
  const supabase = await supabaseServer();
  const { data, error } = await supabase.from(resource.table).delete().eq(resource.idColumn, id).select(resource.idColumn);
  if (error) return fail(friendly(error, resource));
  if (!data?.length) return fail("Your role doesn't allow deleting this, or it was already deleted.");
  refreshTags(resource);
  redirect(`/dashboard/${resource.key}?deleted=1`);
}

/** Quick on/off switches in lists (show on site, in stock, homepage). */
export async function toggleField(key: string, id: string, field: string, value: boolean): Promise<FormState> {
  const resource = getResource(key);
  if (!resource || !resource.fields.some((f) => f.name === field && f.type === "boolean")) return fail("That can't be switched here.");
  await requireAccess(resource.area, "edit");
  const supabase = await supabaseServer();
  const { data, error } = await supabase.from(resource.table).update({ [field]: value }).eq(resource.idColumn, id).select(resource.idColumn);
  if (error) return fail(friendly(error, resource));
  if (!data?.length) return fail("Your role doesn't allow this change.");
  refreshTags(resource);
  refresh();
  return done("Saved.");
}

/**
 * Bulk actions on ticked rows: show/hide on the website, in/out of stock,
 * set a status, or delete.
 */
export async function bulkRecords(key: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const resource = getResource(key);
  if (!resource) return fail("Unknown section of the dashboard.");
  const staff = await requireAccess(resource.area, "edit");
  const ids = [...new Set(fd.getAll("ids").map(String))].filter(Boolean).slice(0, 500);
  const op = String(fd.get("op") ?? "");
  if (!ids.length) return fail("Tick at least one row first.");

  const supabase = await supabaseServer();
  const noun = nounFor(resource, ids.length);

  if (op === "delete") {
    if (!mayDelete(resource, staff.isAdmin)) return fail(`Only an administrator can delete ${nounFor(resource, 2)}.`);
    const { data, error } = await supabase.from(resource.table).delete().in(resource.idColumn, ids).select(resource.idColumn);
    if (error) return fail(friendly(error, resource));
    refreshTags(resource);
    refresh();
    return done(`Deleted ${data?.length ?? 0} ${noun}.`);
  }

  let patch: Record<string, unknown> | null = null;
  const has = (name: string) => resource.fields.some((f) => f.name === name);
  if (op === "publish" && has("published")) patch = { published: true };
  if (op === "hide" && has("published")) patch = { published: false };
  if (op === "in_stock" && has("in_stock")) patch = { in_stock: true };
  if (op === "out_of_stock" && has("in_stock")) patch = { in_stock: false };
  if (op.startsWith("set:")) {
    const [, field, value] = op.split(":");
    const def = resource.fields.find((f) => f.name === field && f.type === "select");
    if (def?.options?.some((o) => o.value === value)) patch = { [field]: value };
  }
  if (!patch) return fail("Choose what to do with the ticked rows.");

  const { data, error } = await supabase.from(resource.table).update(patch).in(resource.idColumn, ids).select(resource.idColumn);
  if (error) return fail(friendly(error, resource));
  refreshTags(resource);
  refresh();
  const changed = data?.length ?? 0;
  return changed ? done(`Updated ${changed} ${noun}.`) : fail("Nothing changed: your role may not allow it.");
}

/**
 * CSV import (the same columns as the export). Rows with an ID update that
 * record; rows without one are added. Every row is checked first: if any has
 * a problem, nothing is saved and the problems are listed.
 */
export async function importRecords(key: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const resource = getResource(key);
  if (!resource?.importable) return fail("This section can't import files.");
  const staff = await requireAccess(resource.area, "edit");
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return fail("Choose a CSV file to import.");
  if (file.size > 2 * 1024 * 1024) return fail("That file is over 2 MB. Split it into smaller files.");

  const table = parseCsv(await file.text());
  if (table.length < 2) return fail("The file has no rows to import.");
  const [header, ...lines] = table;

  // Match columns to fields by label (as exported) or by field name.
  const fields = formFields(resource, staff.isAdmin);
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s*\(₦\)$/, "");
  const columnFor = new Map<number, string>();
  header.forEach((h, i) => {
    if (norm(h) === "id") return void columnFor.set(i, "__id");
    const f = fields.find((x) => norm(x.label) === norm(h) || x.name === h.trim());
    if (f) columnFor.set(i, f.name);
  });
  if (![...columnFor.values()].some((v) => v !== "__id")) {
    return fail(`None of the column headings match. Export the ${nounFor(resource, 2)} list first and use its headings.`);
  }

  const inserts: Record<string, unknown>[] = [];
  const updates: { id: string; row: Record<string, unknown> }[] = [];
  const problems: string[] = [];
  const present = new Set(columnFor.values());
  const missingForNew = fields.filter((f) => f.required && f.type !== "readonly" && !present.has(f.name)).map((f) => f.label);

  lines.forEach((cells, li) => {
    if (cells.every((c) => !c.trim())) return;
    const values = new Map<string, string>();
    let id = "";
    columnFor.forEach((name, i) => {
      const cell = cells[i] ?? "";
      if (name === "__id") id = cell.trim();
      else values.set(name, fields.find((f) => f.name === name)?.type === "boolean" ? (truthy(cell) ? "on" : "") : cell);
    });
    if (!id && missingForNew.length) {
      problems.push(`Row ${li + 2}: new rows need these columns: ${missingForNew.join(", ")}`);
      return;
    }
    const input: Input = { get: (n: string) => (values.has(n) ? (values.get(n) as string) : null) };
    // Only the file's columns are read: others keep their current value (or the database default).
    const { row, errors } = parseRecord(resource, input, { isAdmin: staff.isAdmin, isNew: !id, only: new Set(values.keys()) });
    if (resource.fields.some((f) => f.type === "slug") && !id) {
      const slug = slugify(values.get("slug") || String(row[resource.titleField] ?? ""));
      if (slug) row.slug = slug;
      else errors.slug = "needs a web address or title";
    }
    const errs = Object.entries(errors);
    if (errs.length) {
      problems.push(`Row ${li + 2}: ${errs.map(([f, m]) => `${fields.find((x) => x.name === f)?.label ?? f}: ${m}`).join("; ")}`);
    } else if (id) updates.push({ id, row });
    else inserts.push(row);
  });

  if (problems.length) {
    return fail(`Nothing was imported. Fix ${problems.length === 1 ? "this row" : "these rows"} and try again:\n${problems.slice(0, 12).join("\n")}${problems.length > 12 ? `\n…and ${problems.length - 12} more` : ""}`);
  }
  if (!inserts.length && !updates.length) return fail("The file has no rows to import.");

  const supabase = await supabaseServer();
  if (inserts.length) {
    const { error } = await supabase.from(resource.table).insert(inserts);
    if (error) return fail(`Nothing was added: ${friendly(error, resource)}`);
  }
  let updated = 0;
  for (const u of updates) {
    const { data, error } = await supabase.from(resource.table).update(u.row).eq(resource.idColumn, u.id).select(resource.idColumn);
    if (error) return fail(`Stopped at ID ${u.id} (${updated} updated, ${inserts.length} added): ${friendly(error, resource)}`);
    updated += data?.length ?? 0;
  }
  refreshTags(resource);
  refresh();
  return done(`Imported: ${inserts.length} added, ${updated} updated.`);
}
