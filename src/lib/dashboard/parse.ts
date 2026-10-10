import { formFields, type Field, type Resource } from "./resources";

/*
 * Form (or CSV row) → database row, with friendly per-field errors. Used by
 * every save and by CSV import, so the rules are the same everywhere.
 */

/** Something with a get(name) like FormData: the submitted form, or a CSV row. */
export type Input = { get(name: string): FormDataEntryValue | null };

const MAX_MONEY = 2_000_000_000;
const MAX_NUMBER = 1_000_000_000;

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^[+\d\s()-]{7,30}$/;

const text = (input: Input, name: string) => String(input.get(name) ?? "").trim();

/** A real calendar date in YYYY-MM-DD form (rejects 2027-02-31). */
export function isDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export const truthy = (value: string) => ["on", "yes", "true", "1", "y"].includes(value.trim().toLowerCase());

function parseField(field: Field, input: Input): { value?: unknown; error?: string } {
  const raw = text(input, field.name);
  const empty = raw === "";
  if (field.required && empty && field.type !== "boolean") return { error: `${field.label.replace(/\s*\(₦\)$/, "")} is required` };

  switch (field.type) {
    case "boolean":
      return { value: truthy(raw) };
    case "number":
    case "money": {
      if (empty) return { value: null };
      const n = Number(raw.replace(/[₦,\s]/g, ""));
      if (!Number.isFinite(n)) return { error: "Enter a number" };
      if (n < 0 && !field.signed) return { error: "Can't be below zero" };
      if (Math.abs(n) > (field.type === "money" ? MAX_MONEY : MAX_NUMBER)) return { error: "That number is too large" };
      return { value: Math.round(n) };
    }
    case "date": {
      if (empty) return { value: null };
      // Spreadsheets saved in Nigeria write dates as DD/MM/YYYY.
      const dmy = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(raw);
      const iso = dmy ? `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}` : raw.slice(0, 10);
      return isDate(iso) ? { value: iso } : { error: "Pick a valid date" };
    }
    case "email":
      if (empty) return { value: null };
      return EMAIL.test(raw) && raw.length <= 200 ? { value: raw.toLowerCase() } : { error: "Enter a valid email address" };
    case "phone":
      if (empty) return { value: null };
      return PHONE.test(raw) ? { value: raw } : { error: "Use digits, spaces and + only" };
    case "select":
      if (empty) return { value: null };
      return !field.options || field.options.some((o) => o.value === raw) ? { value: raw } : { error: "Choose one of the options" };
    case "list":
      return { value: raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean) };
    case "images": {
      let list: unknown = [];
      try {
        list = raw.startsWith("[") ? JSON.parse(raw) : raw.split(/\r?\n/);
      } catch {
        return { error: "The photo list couldn't be read" };
      }
      const urls = Array.isArray(list) ? list.filter((x): x is string => typeof x === "string" && /^(https?:\/\/|\/)/.test(x.trim())) : [];
      return { value: urls.map((u) => u.trim()) };
    }
    case "url":
    case "video":
    case "image":
      if (empty) return { value: null };
      return /^(https?:\/\/|\/)\S+$/.test(raw) ? { value: raw } : { error: "Enter a full link starting with https://" };
    default:
      return { value: empty ? null : raw };
  }
}

export type Parsed = { row: Record<string, unknown>; errors: Record<string, string> };

/**
 * Reads every field this person may edit. Fields hidden by a condition
 * (e.g. event details on a news post) are cleared; locked and read-only
 * fields are left alone, except a pre-filled read-only value on creation.
 */
export function parseRecord(
  resource: Resource,
  input: Input,
  opts: { isAdmin: boolean; isNew: boolean; only?: Set<string> },
): Parsed {
  const row: Record<string, unknown> = {};
  const errors: Record<string, string> = {};
  const fields = formFields(resource, opts.isAdmin);
  // With `only` (CSV import), fields not in the file are left as they are.
  const shown = (f: Field) =>
    !f.showIf || (opts.only !== undefined && !opts.only.has(f.showIf.field)) || f.showIf.is.includes(text(input, f.showIf.field));

  for (const f of fields) {
    if (f.type === "slug") continue;
    if (opts.only && !opts.only.has(f.name)) continue;
    if (f.lockOnEdit && !opts.isNew) continue;
    if (f.type === "readonly") {
      if (f.lockOnEdit && opts.isNew) row[f.name] = text(input, f.name) || null;
      continue;
    }
    if (!shown(f)) {
      row[f.name] = f.type === "boolean" ? false : f.type === "list" || f.type === "images" ? [] : null;
      continue;
    }
    if (f.type === "course") {
      const [kind, slug] = text(input, f.name).split(":");
      if (!slug || (kind !== "bootcamp" && kind !== "programme")) {
        if (f.required) errors[f.name] = "Choose a bootcamp or programme";
        continue;
      }
      row.bootcamp = kind === "bootcamp" ? slug : null;
      row.programme = kind === "programme" ? slug : null;
      continue;
    }
    const { value, error } = parseField(f, input);
    if (error) errors[f.name] = error;
    else row[f.name] = value;
  }
  return { row, errors };
}

/** Lowercase, hyphenated web address from any text ("Arduino & IoT" → "arduino-and-iot"). */
export const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
