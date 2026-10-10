import "server-only";
import { supabaseServer } from "@/lib/supabase/server";
import { addDaysISO, todayISO } from "@/lib/format";
import type { Values } from "./form-values";
import { getResource, type Field, type Relation, type Resource } from "./resources";
import type { Option } from "./options";

type Client = Awaited<ReturnType<typeof supabaseServer>>;
type Row = Record<string, unknown>;

/* eslint-disable @typescript-eslint/no-explicit-any -- query builders are chained generically */

/** Fixed filters on a relation or list: true/false, "a,b" (either) or a value. */
export function applyWhere<Q>(query: Q, where: Record<string, string | boolean> | undefined): Q {
  let q: any = query;
  for (const [column, value] of Object.entries(where ?? {})) {
    if (typeof value === "boolean") q = q.eq(column, value);
    else if (value.includes(",")) q = q.in(column, value.split(","));
    else q = q.eq(column, value);
  }
  return q as Q;
}

/** "Learner name · Course · Cohort" from a relation's label columns. */
export const optionLabel = (relation: Relation, row: Row) =>
  relation.label
    .map((c) => row[c])
    .filter((v) => v != null && v !== "")
    .join(" · ") || String(row[relation.value] ?? "");

const relationColumns = (relation: Relation) =>
  [...new Set([relation.value, ...relation.label, ...Object.values(relation.fill ?? {})])].join(", ");

export function toOption(relation: Relation, row: Row): Option {
  const data: Record<string, unknown> = {};
  for (const column of Object.values(relation.fill ?? {})) data[column] = row[column] ?? null;
  return { value: String(row[relation.value]), label: optionLabel(relation, row), ...(relation.fill ? { data } : {}) };
}

/** Search a relation's table for a picker (what's typed matches the search columns). */
export async function searchRelation(supabase: Client, relation: Relation, q: string, limit = 20): Promise<Option[]> {
  let query: any = supabase.from(relation.table).select(relationColumns(relation));
  query = applyWhere(query, relation.where);
  const term = cleanSearch(q);
  if (term) query = query.or((relation.search ?? relation.label).map((c) => `${c}.ilike.%${term}%`).join(","));
  const order = relation.order ?? { column: relation.label[0], ascending: true };
  query = query.order(order.column, { ascending: order.ascending ?? true, nullsFirst: false }).limit(limit);
  const { data } = await query;
  return ((data ?? []) as Row[]).map((r) => toOption(relation, r));
}

/**
 * Choices for every relation and course field of a module. Dropdowns get the
 * full list; search pickers get just the current choice (they search as you type).
 */
export async function relationOptions(resource: Resource, values: Values = {}): Promise<Record<string, Option[]>> {
  const supabase = await supabaseServer();
  const out: Record<string, Option[]> = {};
  await Promise.all(
    resource.fields.map(async (f: Field) => {
      if (f.type === "course") {
        const [b, p] = await Promise.all([
          supabase.from("bootcamps").select("slug, title").order("title"),
          supabase.from("programmes").select("slug, title").order("title"),
        ]);
        out[f.name] = [
          ...(p.data ?? []).map((r) => ({ value: `programme:${r.slug}`, label: r.title, group: "Programmes" })),
          ...(b.data ?? []).map((r) => ({ value: `bootcamp:${r.slug}`, label: r.title, group: "Bootcamps" })),
        ];
        return;
      }
      if (f.type !== "relation" || !f.relation) return;
      const relation = f.relation;
      if (relation.search) {
        const current = values[f.name];
        if (!current) return void (out[f.name] = []);
        const { data } = await supabase.from(relation.table).select(relationColumns(relation)).eq(relation.value, current).maybeSingle();
        out[f.name] = data ? [toOption(relation, data as unknown as Row)] : [{ value: current, label: "(no longer available)" }];
        return;
      }
      let query: any = supabase.from(relation.table).select(relationColumns(relation));
      query = applyWhere(query, relation.where);
      const order = relation.order ?? { column: relation.label[0], ascending: true };
      const { data } = await query.order(order.column, { ascending: order.ascending ?? true }).limit(1000);
      out[f.name] = ((data ?? []) as Row[]).map((r) => toOption(relation, r));
      // keep the saved choice even if the filter (e.g. active staff) now excludes it
      const current = values[f.name];
      if (current && !out[f.name].some((o) => o.value === current)) out[f.name].unshift({ value: current, label: "(no longer available)" });
    }),
  );
  return out;
}

export const publicUrlFor = (resource: Resource, row: Row | null) => {
  if (!resource.publicPath || !row || row.published === false) return null;
  return resource.publicPath.replace("{slug}", encodeURIComponent(String(row.slug ?? "")));
};

/** Search text safe to put inside a PostgREST or() filter. */
export const cleanSearch = (q: string) => q.replace(/[,()%*\\"]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);

export type DateRange = "today" | "week" | "month" | "all";
export const dateRanges: { value: DateRange; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "week", label: "Last 7 days" },
  { value: "month", label: "This month" },
  { value: "all", label: "All time" },
];

export type ListParams = {
  q: string;
  filters: Record<string, string>;
  range: DateRange;
};

/** Reads list filters from the URL (?q=…&status=…&range=…), applying defaults. */
export function listParams(resource: Resource, sp: Record<string, string | string[] | undefined>): ListParams {
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const filters: Record<string, string> = {};
  for (const f of resource.filters ?? []) {
    const v = get(f.name) ?? f.default ?? "";
    if (v && v !== "all") filters[f.name] = v;
  }
  const range = (get("range") as DateRange) ?? "all";
  return { q: cleanSearch(get("q") ?? ""), filters, range: dateRanges.some((r) => r.value === range) ? range : "all" };
}

/** Applies search, filters and the date range to a list query. */
export function applyList<Q>(query: Q, resource: Resource, params: ListParams, staffId: string): Q {
  let q: any = query;
  if (params.q) q = q.or(resource.searchColumns.map((c) => `${c}.ilike.%${params.q}%`).join(","));
  for (const [name, raw] of Object.entries(params.filters)) {
    const value = raw === "@me" ? staffId : raw;
    q = value.includes(",") ? q.in(name, value.split(",")) : q.eq(name, value);
  }
  if (resource.dateFilter && params.range !== "all") {
    const today = todayISO();
    if (params.range === "today") q = q.eq(resource.dateFilter, today);
    if (params.range === "week") q = q.gte(resource.dateFilter, addDaysISO(-6, today));
    if (params.range === "month") q = q.gte(resource.dateFilter, `${today.slice(0, 8)}01`);
  }
  return q as Q;
}

/** The module's sort order (newest-first lists put undated drafts on top). */
export function applyOrder<Q>(query: Q, resource: Resource): Q {
  let q: any = query;
  for (const o of resource.order) q = q.order(o.column, { ascending: o.ascending ?? true });
  return q as Q;
}

/**
 * Every row of a query, fetched 1,000 at a time (the API's page size), up to
 * `max`. `build` makes a fresh query for each page.
 */
export async function fetchAll(build: () => any, max = 50_000): Promise<Row[]> {
  const out: Row[] = [];
  for (let from = 0; from < max; from += 1000) {
    const { data, error } = await build().range(from, from + 999);
    if (error) throw new Error(error.message);
    out.push(...((data ?? []) as Row[]));
    if (!data || data.length < 1000) break;
  }
  return out;
}

/** Sum of the module's money column over every row matching the filters. */
export async function totalFor(resource: Resource, params: ListParams, staffId: string) {
  if (!resource.total) return null;
  const supabase = await supabaseServer();
  try {
    const rows = await fetchAll(() => applyList(supabase.from(resource.listSource ?? resource.table).select(resource.total!) as any, resource, params, staffId));
    return rows.reduce((sum, r) => sum + (Number(r[resource.total!]) || 0), 0);
  } catch {
    return null;
  }
}

/** Rows of a related module that point at this record (e.g. a learner's enrolments). */
export async function relatedRows(resourceKey: string, foreignKey: string, id: string, limit = 50) {
  const resource = getResource(resourceKey);
  if (!resource) return { resource: null, rows: [] as Row[], total: 0 };
  const supabase = await supabaseServer();
  let query: any = supabase.from(resource.listSource ?? resource.table).select("*", { count: "exact" }).eq(foreignKey, id);
  query = applyOrder(query, resource);
  const { data, count } = await query.limit(limit);
  return { resource, rows: (data ?? []) as Row[], total: (count as number | null) ?? 0 };
}

/** Change history and notes for one or more records, newest first. */
export async function activityFor(entity: string, ids: string[], limit = 60) {
  if (!ids.length) return [];
  const supabase = await supabaseServer();
  const { data } = await supabase
    .from("activity")
    .select("id, at, actor_id, actor_name, area, entity, entity_id, entity_label, action, changes, note")
    .eq("entity", entity)
    .in("entity_id", ids)
    .order("at", { ascending: false })
    .limit(limit);
  return (data ?? []) as ActivityRow[];
}

export type ActivityRow = {
  id: number;
  at: string;
  actor_id: string | null;
  actor_name: string | null;
  area: string;
  entity: string;
  entity_id: string;
  entity_label: string | null;
  action: "create" | "update" | "delete" | "note";
  changes: Record<string, [unknown, unknown]> | null;
  note: string | null;
};
