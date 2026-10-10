import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { canView } from "@/lib/access";
import { supabaseServer } from "@/lib/supabase/server";
import { fetchAll } from "@/lib/dashboard/queries";
import { enrolmentStatusOptions, enquiryTypeOptions, labelOf, paymentMethodOptions, sourceOptions } from "@/lib/dashboard/options";
import { addDaysISO, monthLabel, naira, shortDate, todayISO, TIME_ZONE } from "@/lib/format";
import { seesReports } from "@/components/dashboard/shell";
import { Bars } from "@/components/dashboard/bars";
import { PageHead, Stat } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Reports" };

type Row = Record<string, unknown>;

const lagosDay = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: TIME_ZONE });
const dayOf = (ts: unknown) => lagosDay.format(new Date(String(ts)));

/** Monday of the week containing a YYYY-MM-DD date. */
const weekStart = (day: string) => {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};

/** The last n months as YYYY-MM, oldest first. */
const lastMonths = (n: number, today: string) => {
  const out: string[] = [];
  const d = new Date(`${today.slice(0, 7)}-15T12:00:00Z`);
  for (let i = n - 1; i >= 0; i--) {
    const m = new Date(d);
    m.setUTCMonth(d.getUTCMonth() - i);
    out.push(m.toISOString().slice(0, 7));
  }
  return out;
};

const countBy = (rows: Row[], key: (r: Row) => string) => {
  const m = new Map<string, number>();
  for (const r of rows) m.set(key(r), (m.get(key(r)) ?? 0) + 1);
  return m;
};
const sumBy = (rows: Row[], key: (r: Row) => string, column: string) => {
  const m = new Map<string, number>();
  for (const r of rows) m.set(key(r), (m.get(key(r)) ?? 0) + (Number(r[column]) || 0));
  return m;
};
const top = (m: Map<string, number>, n = 8) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);

export default async function ReportsPage() {
  const staff = await requireStaff();
  if (!seesReports(staff.access)) redirect("/dashboard?denied=1");
  const view = (a: Parameters<typeof canView>[1]) => canView(staff.access, a);
  const supabase = await supabaseServer();
  const today = todayISO();
  const since90 = addDaysISO(-89, today);
  const weeks = Array.from({ length: 12 }, (_, i) => weekStart(addDaysISO(-7 * (11 - i), today)));
  const months = lastMonths(12, today);
  const firstMonth = `${months[0]}-01`;

  const [enquiries, enrolments, payments, owing, sales] = await Promise.all([
    view("enquiries")
      ? fetchAll(() => supabase.from("enquiries").select("created_at, type, source, status").gte("created_at", `${weeks[0] < since90 ? weeks[0] : since90}T00:00:00+01:00`))
      : null,
    view("learners") ? fetchAll(() => supabase.from("enrolment_summary").select("status, course_title, enrolled_on")) : null,
    view("fees") ? fetchAll(() => supabase.from("payments").select("amount_naira, method, paid_on").gte("paid_on", firstMonth)) : null,
    view("fees") && view("learners")
      ? fetchAll(() => supabase.from("enrolment_summary").select("id, learner_name, course_title, balance_naira").gt("balance_naira", 0).neq("status", "withdrawn").order("balance_naira", { ascending: false }))
      : null,
    view("sales") ? fetchAll(() => supabase.from("sales").select("item, total_naira, method, sold_on").gte("sold_on", firstMonth)) : null,
  ]);

  const recentEnquiries = (enquiries ?? []).filter((e) => dayOf(e.created_at) >= since90);
  const won = recentEnquiries.filter((e) => e.status === "enrolled").length;
  const perWeek = countBy(enquiries ?? [], (e) => weekStart(dayOf(e.created_at)));
  const feesByMonth = sumBy(payments ?? [], (p) => String(p.paid_on).slice(0, 7), "amount_naira");
  const salesByMonth = sumBy(sales ?? [], (s) => String(s.sold_on).slice(0, 7), "total_naira");
  const owed = (owing ?? []).reduce((s, r) => s + Number(r.balance_naira || 0), 0);
  const recentSales = (sales ?? []).filter((s) => String(s.sold_on) >= since90);
  const recentPayments = (payments ?? []).filter((p) => String(p.paid_on) >= since90);
  const lastYearEnrolments = (enrolments ?? []).filter((e) => String(e.enrolled_on) >= addDaysISO(-364, today));

  return (
    <>
      <PageHead title="Reports" lead={`How the institute is doing, up to ${shortDate(today)}. “Last 90 days” means since ${shortDate(since90)}.`} />

      {enquiries && (
        <>
          <h2 className="dsection-title">Enquiries</h2>
          <div className="dgrid dgrid--stats">
            <Stat value={recentEnquiries.length} label="Enquiries in the last 90 days" />
            <Stat value={recentEnquiries.length ? `${Math.round((won / recentEnquiries.length) * 100)}%` : "–"} label="Became enrolments (won)" />
            <Stat value={recentEnquiries.filter((e) => e.status === "new").length} label="Still new (not contacted)" />
          </div>
          <div className="dgrid dgrid--2">
            <section className="dcard">
              <h3 className="dcard__title">Per week (last 12 weeks)</h3>
              <Bars rows={weeks.map((w) => ({ label: `w/c ${shortDate(w)}`, value: perWeek.get(w) ?? 0 }))} />
            </section>
            <section className="dcard">
              <h3 className="dcard__title">By type (last 90 days)</h3>
              <Bars rows={top(countBy(recentEnquiries, (e) => labelOf(enquiryTypeOptions, e.type))).map(([label, value]) => ({ label, value }))} />
              <h3 className="dcard__title" style={{ marginTop: 20 }}>
                Where they came from (last 90 days)
              </h3>
              <Bars rows={top(countBy(recentEnquiries, (e) => labelOf(sourceOptions, e.source) || "Website")).map(([label, value]) => ({ label, value }))} />
            </section>
          </div>
        </>
      )}

      {enrolments && (
        <>
          <h2 className="dsection-title">Learners &amp; enrolments</h2>
          <div className="dgrid dgrid--2">
            <section className="dcard">
              <h3 className="dcard__title">Enrolments by status (all time)</h3>
              <Bars
                rows={enrolmentStatusOptions.map((s) => ({ label: s.label, value: enrolments.filter((e) => e.status === s.value).length, href: `/dashboard/enrolments?status=${s.value}` }))}
              />
            </section>
            <section className="dcard">
              <h3 className="dcard__title">Most popular courses (last 12 months)</h3>
              <Bars rows={top(countBy(lastYearEnrolments, (e) => String(e.course_title ?? "Unknown course"))).map(([label, value]) => ({ label, value }))} />
            </section>
          </div>
        </>
      )}

      {payments && (
        <>
          <h2 className="dsection-title">Fees</h2>
          <div className="dgrid dgrid--stats">
            <Stat value={naira(feesByMonth.get(months[months.length - 1]) ?? 0)} label="Received this month" />
            <Stat value={naira(recentPayments.reduce((s, p) => s + Number(p.amount_naira || 0), 0))} label="Received in the last 90 days" />
            {owing && <Stat href="/dashboard/enrolments" value={naira(owed)} label={`Still owed (${owing.length} ${owing.length === 1 ? "enrolment" : "enrolments"})`} tone={owed ? "warn" : undefined} />}
          </div>
          <div className="dgrid dgrid--2">
            <section className="dcard">
              <h3 className="dcard__title">Received per month</h3>
              <Bars rows={months.map((m) => ({ label: monthLabel(`${m}-15`), value: feesByMonth.get(m) ?? 0, display: naira(feesByMonth.get(m) ?? 0) }))} />
              <h3 className="dcard__title" style={{ marginTop: 20 }}>
                How people paid (last 90 days)
              </h3>
              <Bars
                rows={top(sumBy(recentPayments, (p) => labelOf(paymentMethodOptions, p.method), "amount_naira")).map(([label, value]) => ({ label, value, display: naira(value) }))}
              />
            </section>
            {owing && (
              <section className="dcard">
                <h3 className="dcard__title">Largest balances</h3>
                <Bars
                  tone="warn"
                  empty="Nobody owes anything."
                  rows={owing.slice(0, 10).map((o) => ({
                    label: `${o.learner_name} · ${o.course_title ?? ""}`,
                    value: Number(o.balance_naira),
                    display: naira(o.balance_naira),
                    href: `/dashboard/enrolments/${o.id}`,
                  }))}
                />
              </section>
            )}
          </div>
        </>
      )}

      {sales && (
        <>
          <h2 className="dsection-title">Hub &amp; Boutique sales</h2>
          <div className="dgrid dgrid--stats">
            <Stat value={naira(salesByMonth.get(months[months.length - 1]) ?? 0)} label="Sales this month" />
            <Stat value={naira(recentSales.reduce((s, r) => s + Number(r.total_naira || 0), 0))} label="Sales in the last 90 days" />
          </div>
          <div className="dgrid dgrid--2">
            <section className="dcard">
              <h3 className="dcard__title">Sales per month</h3>
              <Bars rows={months.map((m) => ({ label: monthLabel(`${m}-15`), value: salesByMonth.get(m) ?? 0, display: naira(salesByMonth.get(m) ?? 0) }))} />
            </section>
            <section className="dcard">
              <h3 className="dcard__title">Top items (last 90 days)</h3>
              <Bars rows={top(sumBy(recentSales, (s) => String(s.item), "total_naira"), 10).map(([label, value]) => ({ label, value, display: naira(value) }))} />
            </section>
          </div>
        </>
      )}
    </>
  );
}
