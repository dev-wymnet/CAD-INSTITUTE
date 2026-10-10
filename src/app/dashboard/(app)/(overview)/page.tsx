import type { Metadata } from "next";
import Link from "@/components/dashboard/link";
import { AlertCircle, CheckCircle2, Plus } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { canEdit, canView } from "@/lib/access";
import { supabaseServer } from "@/lib/supabase/server";
import { fetchAll } from "@/lib/dashboard/queries";
import { enquiryStatusOptions, enquiryTypeOptions, labelOf, taskPriorityOptions } from "@/lib/dashboard/options";
import { setTaskStatus } from "@/lib/dashboard/actions/misc";
import { addDaysISO, dateTime, naira, relativeDay, shortDate, todayISO } from "@/lib/format";
import { ActionButton } from "@/components/dashboard/controls";
import { Flash, PageHead, Stat, StatusBadge } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Overview" };

type Row = Record<string, unknown>;

/** Greeting for the time of day in Lagos (kept out of the component body). */
const greeting = () => {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Africa/Lagos" }).format(new Date()));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
};

const sum = (rows: Row[], column: string) => rows.reduce((s, r) => s + (Number(r[column]) || 0), 0);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default async function OverviewPage({ searchParams }: PageProps<"/dashboard">) {
  const staff = await requireStaff();
  const params = await searchParams;
  const supabase = await supabaseServer();
  const view = (a: Parameters<typeof canView>[1]) => canView(staff.access, a);
  const edit = (a: Parameters<typeof canEdit>[1]) => canEdit(staff.access, a);
  const today = todayISO();
  const monthStart = `${today.slice(0, 8)}01`;
  const none = Promise.resolve(null);

  const count = (table: string, build: (q: ReturnType<typeof head>) => ReturnType<typeof head>) => build(head(table)).then((r) => r.count ?? 0);
  function head(table: string) {
    return supabase.from(table).select("*", { count: "exact", head: true });
  }

  const [
    newEnquiries,
    weekEnquiries,
    followUps,
    latest,
    myTasks,
    cohorts,
    paidThisMonth,
    owed,
    salesToday,
    salesMonth,
    lowStock,
    settings,
    noFee,
    noCohort,
    posts,
    products,
  ] = await Promise.all([
    view("enquiries") ? count("enquiries", (q) => q.eq("status", "new")) : none,
    view("enquiries") ? count("enquiries", (q) => q.gte("created_at", `${addDaysISO(-6, today)}T00:00:00+01:00`)) : none,
    view("enquiries")
      ? supabase
          .from("enquiries")
          .select("id, full_name, type, status, follow_up_on, assignee:profiles!enquiries_assigned_to_fkey(full_name, email)")
          .lte("follow_up_on", today)
          .not("status", "in", "(enrolled,closed)")
          .order("follow_up_on")
          .limit(8)
          .then((r) => (r.data ?? []) as Row[])
      : none,
    view("enquiries")
      ? supabase.from("enquiries").select("id, created_at, full_name, type, status").order("created_at", { ascending: false }).limit(6).then((r) => (r.data ?? []) as Row[])
      : none,
    supabase
      .from("tasks")
      .select("id, title, due_on, priority, status, link")
      .eq("assigned_to", staff.id)
      .neq("status", "done")
      .order("due_on", { ascending: true, nullsFirst: false })
      .limit(8)
      .then((r) => (r.data ?? []) as Row[]),
    view("cohorts")
      ? supabase
          .from("cohort_summary")
          .select("id, name, course_title, start_date, status, enrolled, capacity")
          .gte("start_date", today)
          .lte("start_date", addDaysISO(30, today))
          .in("status", ["planned", "open"])
          .order("start_date")
          .limit(6)
          .then((r) => (r.data ?? []) as Row[])
      : none,
    view("fees") ? fetchAll(() => supabase.from("payments").select("amount_naira").gte("paid_on", monthStart)).then((rows) => sum(rows, "amount_naira")) : none,
    view("fees") && view("learners")
      ? fetchAll(() => supabase.from("enrolment_summary").select("balance_naira").gt("balance_naira", 0).neq("status", "withdrawn")).then((rows) => sum(rows, "balance_naira"))
      : none,
    view("sales") ? fetchAll(() => supabase.from("sales").select("total_naira").eq("sold_on", today)).then((rows) => sum(rows, "total_naira")) : none,
    view("sales") ? fetchAll(() => supabase.from("sales").select("total_naira").gte("sold_on", monthStart)).then((rows) => sum(rows, "total_naira")) : none,
    view("boutique")
      ? supabase.from("products").select("id, name, stock_qty").not("stock_qty", "is", null).lte("stock_qty", 3).order("stock_qty").limit(6).then((r) => (r.data ?? []) as Row[])
      : none,
    view("site") ? supabase.from("site_settings").select("whatsapp, phone, email, address").eq("id", 1).maybeSingle().then((r) => r.data as Row | null) : none,
    view("courses") ? count("bootcamps", (q) => q.is("fee_naira", null).eq("published", true)) : none,
    view("courses") && view("cohorts")
      ? Promise.all([
          supabase.from("bootcamps").select("slug").eq("published", true),
          supabase.from("cohorts").select("bootcamp").not("bootcamp", "is", null).in("status", ["planned", "open"]).or(`start_date.is.null,start_date.gte.${today}`),
        ]).then(([b, c]) => {
          const scheduled = new Set((c.data ?? []).map((r) => r.bootcamp));
          return (b.data ?? []).filter((r) => !scheduled.has(r.slug)).length;
        })
      : none,
    view("news") ? count("posts", (q) => q.eq("published", true)) : none,
    view("boutique") ? count("products", (q) => q) : none,
  ]);

  const quick = [
    edit("enquiries") && { href: "/dashboard/enquiries/new", label: "Log an enquiry" },
    edit("learners") && { href: "/dashboard/learners/new", label: "Add learner" },
    edit("fees") && { href: "/dashboard/payments/new", label: "Record a payment" },
    edit("sales") && { href: "/dashboard/sales/new", label: "Record a sale" },
    { href: "/dashboard/tasks/new", label: "Add a task" },
  ].filter(Boolean) as { href: string; label: string }[];

  const todo: { done: boolean; text: string; href: string }[] = [];
  if (settings !== null) {
    const s = settings ?? {};
    todo.push({ done: Boolean(s.whatsapp && s.phone && s.email && s.address), text: "Add the institute's WhatsApp, phone, email and address", href: "/dashboard/settings" });
  }
  if (noFee !== null) todo.push({ done: noFee === 0, text: noFee ? `${plural(noFee, "bootcamp has", "bootcamps have")} no fee yet (shown as “To be announced”)` : "Every bootcamp has a fee", href: "/dashboard/bootcamps" });
  if (noCohort !== null) {
    todo.push({ done: noCohort === 0, text: noCohort ? `${plural(noCohort, "bootcamp has", "bootcamps have")} no upcoming cohort` : "Every bootcamp has an upcoming cohort", href: "/dashboard/cohorts/new" });
  }
  if (posts !== null) todo.push({ done: posts > 0, text: posts ? `${plural(posts, "news post", "news posts")} published` : "Publish the first news post or event", href: "/dashboard/news/new" });
  if (products !== null) todo.push({ done: products > 0, text: products ? `${plural(products, "product", "products")} in the Tech Boutique` : "Add Tech Boutique products with prices", href: "/dashboard/products/new" });

  return (
    <>
      {params.welcome && (
        <Flash>
          Welcome! Your administrator account is ready. Start with the checklist below, then add your team under <Link href="/dashboard/team">Team</Link>.
        </Flash>
      )}
      {params.denied && <Flash tone="error">Your role doesn&apos;t include that area. An administrator can change this under Roles &amp; permissions.</Flash>}
      <PageHead title={`${greeting()}${staff.name ? `, ${staff.name.split(" ")[0]}` : ""}`} lead={`Here's what needs attention today, ${shortDate(today)}.`} />

      <div className="dquick" aria-label="Quick actions">
        {quick.map((q) => (
          <Link key={q.href} href={q.href} className="dbtn dbtn--ghost">
            <Plus aria-hidden="true" /> {q.label}
          </Link>
        ))}
      </div>

      <div className="dgrid dgrid--stats">
        {newEnquiries !== null && <Stat href="/dashboard/enquiries?status=new" value={newEnquiries} label="New enquiries" tone={newEnquiries ? "accent" : undefined} />}
        {followUps !== null && <Stat href="/dashboard/enquiries?view=due" value={followUps.length === 8 ? "8+" : followUps.length} label="Follow-ups due" tone={followUps.length ? "warn" : undefined} />}
        <Stat href="/dashboard/tasks?assigned_to=@me" value={myTasks.length === 8 ? "8+" : myTasks.length} label="My open tasks" />
        {weekEnquiries !== null && <Stat href="/dashboard/enquiries?status=all" value={weekEnquiries} label="Enquiries in 7 days" />}
        {paidThisMonth !== null && <Stat href="/dashboard/payments?range=month" value={naira(paidThisMonth)} label="Fees received this month" />}
        {owed !== null && <Stat href="/dashboard/enrolments" value={naira(owed)} label="Fees still owed" tone={owed ? "warn" : undefined} />}
        {salesToday !== null && <Stat href="/dashboard/sales?range=today" value={naira(salesToday)} label="Hub & Boutique sales today" />}
        {salesMonth !== null && <Stat href="/dashboard/sales?range=month" value={naira(salesMonth)} label="Sales this month" />}
      </div>

      <div className="dgrid dgrid--2">
        {followUps !== null && (
          <section className="dcard">
            <h2 className="dcard__title">Follow-ups due</h2>
            {followUps.length === 0 ? (
              <p className="dmuted">Nothing due. Set a follow-up date on an enquiry to see it here on the day.</p>
            ) : (
              <ul className="dlist">
                {followUps.map((e) => {
                  const who = e.assignee as { full_name: string | null; email: string } | null;
                  return (
                    <li key={String(e.id)}>
                      <Link href={`/dashboard/enquiries/${e.id}`} className="dtable__main">
                        {String(e.full_name)}
                      </Link>
                      <span className="dtable__sub">
                        {labelOf(enquiryTypeOptions, e.type)} · due {relativeDay(String(e.follow_up_on), today)}
                        {who ? ` · ${who.full_name ?? who.email}` : ""}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}

        <section className="dcard">
          <div className="dcard__head">
            <h2 className="dcard__title">My tasks</h2>
            <Link href="/dashboard/tasks" className="dlink">
              All tasks
            </Link>
          </div>
          {myTasks.length === 0 ? (
            <p className="dmuted">No open tasks for you.</p>
          ) : (
            <ul className="dlist">
              {myTasks.map((t) => (
                <li key={String(t.id)} className="dlist__task">
                  <ActionButton action={setTaskStatus.bind(null, String(t.id), "done")} className="dtick" doneText="">
                    <span className="sr-only">Mark “{String(t.title)}” done</span>
                  </ActionButton>
                  <div>
                    <Link href={`/dashboard/tasks/${t.id}`} className="dtable__main">
                      {String(t.title)}
                    </Link>
                    <span className="dtable__sub">
                      {t.due_on ? `Due ${relativeDay(String(t.due_on), today)}` : "No due date"}
                      {t.priority === "high" ? " · " : ""}
                      {t.priority === "high" && <StatusBadge value="high" options={taskPriorityOptions} />}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {cohorts !== null && (
          <section className="dcard">
            <div className="dcard__head">
              <h2 className="dcard__title">Cohorts starting in the next 30 days</h2>
              <Link href="/dashboard/cohorts" className="dlink">
                All cohorts
              </Link>
            </div>
            {cohorts.length === 0 ? (
              <p className="dmuted">
                None scheduled. <Link href="/dashboard/cohorts/new">Add a cohort</Link> so course pages show the next start date.
              </p>
            ) : (
              <ul className="dlist">
                {cohorts.map((c) => (
                  <li key={String(c.id)}>
                    <Link href={`/dashboard/cohorts/${c.id}`} className="dtable__main">
                      {String(c.course_title ?? c.name)}
                    </Link>
                    <span className="dtable__sub">
                      {String(c.name)} · starts {shortDate(c.start_date)} ({relativeDay(String(c.start_date), today)}) · {String(c.enrolled)}
                      {c.capacity ? ` of ${c.capacity}` : ""} enrolled
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {latest !== null && (
          <section className="dcard">
            <div className="dcard__head">
              <h2 className="dcard__title">Latest enquiries</h2>
              <Link href="/dashboard/enquiries?status=all" className="dlink">
                Inbox
              </Link>
            </div>
            {latest.length === 0 ? (
              <p className="dmuted">No enquiries yet. Applications, registrations and messages from the website appear here.</p>
            ) : (
              <ul className="dlist">
                {latest.map((e) => (
                  <li key={String(e.id)} className="dlist__split">
                    <div>
                      <Link href={`/dashboard/enquiries/${e.id}`} className="dtable__main">
                        {String(e.full_name)}
                      </Link>
                      <span className="dtable__sub">
                        {labelOf(enquiryTypeOptions, e.type)} · {dateTime(e.created_at)}
                      </span>
                    </div>
                    <StatusBadge value={e.status} options={enquiryStatusOptions} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {lowStock !== null && lowStock.length > 0 && (
          <section className="dcard">
            <h2 className="dcard__title">Low stock</h2>
            <ul className="dlist">
              {lowStock.map((p) => (
                <li key={String(p.id)} className="dlist__split">
                  <Link href={`/dashboard/products/${p.id}`} className="dtable__main">
                    {String(p.name)}
                  </Link>
                  <span className={Number(p.stock_qty) <= 0 ? "dowed" : "dmuted"}>
                    {Number(p.stock_qty) < 0 ? `${p.stock_qty} (recount)` : `${p.stock_qty} left`}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {todo.length > 0 && (
          <section className="dcard">
            <h2 className="dcard__title">Still to set up</h2>
            <ul className="dtodo">
              {todo.map((t) => (
                <li key={t.text} className={t.done ? "is-done" : undefined}>
                  <Link href={t.href}>
                    {t.done ? <CheckCircle2 aria-hidden="true" /> : <AlertCircle aria-hidden="true" />}
                    {t.text}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
