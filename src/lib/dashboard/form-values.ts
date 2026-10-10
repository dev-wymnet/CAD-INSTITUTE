import { todayISO } from "@/lib/format";
import { formFields, type Resource } from "./resources";

export type Values = Record<string, string>;

/** Database row → the strings the form fields work with (defaults for a new record). */
export function toFormValues(resource: Resource, row: Record<string, unknown> | null, isAdmin = true, prefill: Values = {}): Values {
  const source: Record<string, unknown> = { ...(row ? {} : (resource.defaults ?? {})), ...(row ?? {}) };
  const out: Values = {};
  for (const f of formFields(resource, isAdmin)) {
    let v = source[f.name];
    if (v === "@today") v = todayISO();
    if (f.type === "boolean") out[f.name] = v ? "on" : "";
    else if (f.type === "list") out[f.name] = Array.isArray(v) ? v.join("\n") : "";
    else if (f.type === "images") out[f.name] = JSON.stringify(Array.isArray(v) ? v : []);
    else if (f.type === "course") {
      out[f.name] = source.bootcamp ? `bootcamp:${source.bootcamp}` : source.programme ? `programme:${source.programme}` : "";
    } else out[f.name] = v == null ? "" : String(v);
    if (!row && prefill[f.name] !== undefined) out[f.name] = prefill[f.name];
  }
  if (resource.fields.some((f) => f.type === "slug")) out.slug = row?.slug == null ? (prefill.slug ?? "") : String(row.slug);
  return out;
}

/** A copy of a record as a new, unpublished draft (the Duplicate button). */
export function duplicateValues(resource: Resource, row: Record<string, unknown>, isAdmin: boolean): Values {
  const values = toFormValues(resource, row, isAdmin);
  const title = resource.titleField;
  if (values[title]) values[title] = `${values[title]} (copy)`;
  if ("name" in values && title !== "name" && values.name) values.name = `${values.name} (copy)`;
  if ("slug" in values) values.slug = "";
  if ("published" in values) values.published = "";
  if ("featured" in values) values.featured = "";
  for (const f of resource.fields) if (f.type === "readonly") values[f.name] = "";
  return values;
}
