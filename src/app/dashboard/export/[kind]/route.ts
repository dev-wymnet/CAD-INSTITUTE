import { getSession } from "@/lib/auth";
import { canView } from "@/lib/access";
import { supabaseServer } from "@/lib/supabase/server";
import { formFields, getResource } from "@/lib/dashboard/resources";
import { applyList, applyOrder, fetchAll, listParams, relationOptions } from "@/lib/dashboard/queries";
import { detailLabels, enquiryStatusOptions, enquiryTypeOptions, labelOf, sourceOptions } from "@/lib/dashboard/options";
import { csvResponse } from "@/lib/dashboard/csv";
import { plainValue } from "@/lib/dashboard/display";
import { dateTime, todayISO } from "@/lib/format";

/*
 * Downloads for staff: any module as CSV (the same columns the import reads
 * back), the enquiries inbox, the newsletter list, and (administrators) a
 * full backup of the database as JSON.
 */

type Row = Record<string, unknown>;

// Every table in the backup, in an order that restores cleanly.
const BACKUP_TABLES = [
  "app_meta",
  "staff_roles",
  "access_areas",
  "role_access",
  "profiles",
  "site_settings",
  "office_settings",
  "bootcamp_categories",
  "programmes",
  "instructors",
  "bootcamps",
  "cohorts",
  "hub_services",
  "product_categories",
  "products",
  "posts",
  "projects",
  "testimonials",
  "faqs",
  "enquiries",
  "newsletter_subscribers",
  "learners",
  "enrolments",
  "payments",
  "sales",
  "certificates",
  "tasks",
  "reply_templates",
  "counters",
  "activity",
];

export async function GET(request: Request, ctx: RouteContext<"/dashboard/export/[kind]">) {
  const { kind } = await ctx.params;
  const session = await getSession();
  const staff = session?.staff;
  if (!staff?.active) return new Response("Not signed in", { status: 401 });
  const supabase = await supabaseServer();
  const url = new URL(request.url);
  const sp = Object.fromEntries(url.searchParams);
  const today = todayISO();

  try {
    if (kind === "backup") {
      if (!staff.isAdmin) return new Response("Only administrators can download a backup", { status: 403 });
      const backup: Record<string, unknown> = { created: new Date().toISOString(), by: staff.email, tables: {} };
      for (const table of BACKUP_TABLES) {
        (backup.tables as Record<string, Row[]>)[table] = await fetchAll(() => supabase.from(table).select("*"), 200_000).catch(() => []);
      }
      return new Response(JSON.stringify(backup, null, 1), {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="cad-backup-${today}.json"`,
          "Cache-Control": "no-store",
        },
      });
    }

    if (kind === "enquiries") {
      if (!canView(staff.access, "enquiries")) return new Response("Not allowed", { status: 403 });
      const status = url.searchParams.get("status") ?? "all";
      const type = url.searchParams.get("type");
      const rows = await fetchAll(() => {
        let q = supabase.from("enquiries").select("*, assignee:profiles!enquiries_assigned_to_fkey(full_name, email)").order("created_at", { ascending: false });
        if (status !== "all") q = q.eq("status", status);
        if (type) q = q.eq("type", type);
        return q;
      });
      // Notes from the history, oldest first, 200 enquiries at a time.
      const notes = new Map<string, string[]>();
      const ids = rows.map((r) => String(r.id));
      for (let i = 0; i < ids.length; i += 200) {
        const { data } = await supabase
          .from("activity")
          .select("entity_id, at, actor_name, note")
          .eq("entity", "enquiries")
          .eq("action", "note")
          .in("entity_id", ids.slice(i, i + 200))
          .order("at");
        for (const n of data ?? []) {
          const list = notes.get(n.entity_id) ?? [];
          list.push(`${dateTime(n.at)} ${n.actor_name ?? ""}: ${n.note}`);
          notes.set(n.entity_id, list);
        }
      }
      const keys = Object.keys(detailLabels);
      const table = [
        ["Received", "Name", "Phone / WhatsApp", "Email", "Type", "Status", "Handled by", "Follow up on", ...keys.map((k) => detailLabels[k]), "Message", "Notes", "Source"],
        ...rows.map((e) => {
          const details = (e.details ?? {}) as Row;
          const assignee = e.assignee as { full_name: string | null; email: string } | null;
          return [
            dateTime(e.created_at),
            e.full_name,
            e.phone,
            e.email,
            labelOf(enquiryTypeOptions, e.type),
            labelOf(enquiryStatusOptions, e.status),
            assignee?.full_name ?? assignee?.email ?? "",
            e.follow_up_on,
            ...keys.map((k) => details[k]),
            e.message,
            (notes.get(String(e.id)) ?? []).join("\n"),
            labelOf(sourceOptions, e.source),
          ];
        }),
      ];
      return csvResponse(table, `cad-enquiries-${today}.csv`);
    }

    if (kind === "subscribers") {
      if (!canView(staff.access, "newsletter")) return new Response("Not allowed", { status: 403 });
      const rows = await fetchAll(() => supabase.from("newsletter_subscribers").select("email, created_at, source").order("created_at", { ascending: false }));
      return csvResponse([["Email", "Signed up", "Source"], ...rows.map((s) => [s.email, String(s.created_at).slice(0, 10), s.source])], `cad-newsletter-${today}.csv`);
    }

    const resource = getResource(kind);
    if (!resource) return new Response("Not found", { status: 404 });
    if (!canView(staff.access, resource.area)) return new Response("Not allowed", { status: 403 });

    const lp = listParams(resource, sp);
    const [rows, relations] = await Promise.all([
      fetchAll(() => applyOrder(applyList(supabase.from(resource.listSource ?? resource.table).select("*"), resource, lp, staff.id), resource)),
      relationOptions(resource),
    ]);
    const fields = formFields(resource, staff.isAdmin).filter((f) => f.type !== "evidence");
    const fieldNames = new Set(fields.map((f) => f.name));
    // Extra, read-only columns from the list (names, balances) that aren't form fields.
    const extras = resource.columns.filter((c) => !fieldNames.has(c.name) && c.name !== resource.idColumn && (!c.needs || canView(staff.access, c.needs)));
    const slug = resource.fields.some((f) => f.type === "slug") && resource.idColumn !== "slug";

    const header = ["ID", ...(slug ? ["Web address"] : []), ...fields.filter((f) => f.type !== "slug").map((f) => f.label), ...extras.map((c) => c.label)];
    const body = rows.map((row) => [
      row[resource.idColumn],
      ...(slug ? [row.slug] : []),
      ...fields
        .filter((f) => f.type !== "slug")
        .map((f) => {
          const v = row[f.name];
          if (f.type === "boolean") return v ? "Yes" : "No";
          if (f.type === "course") return row.bootcamp ? `bootcamp:${row.bootcamp}` : row.programme ? `programme:${row.programme}` : "";
          if (Array.isArray(v)) return v.join("\n");
          return v;
        }),
      ...extras.map((c) => plainValue(c.name, row[c.name], relations, c.options)),
    ]);
    return csvResponse([header, ...body], `cad-${resource.key}-${today}.csv`);
  } catch (error) {
    return new Response(`Export failed: ${error instanceof Error ? error.message : "unknown error"}`, { status: 500 });
  }
}
