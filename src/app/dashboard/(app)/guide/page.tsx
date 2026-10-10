import type { Metadata } from "next";
import Link from "@/components/dashboard/link";
import { requireStaff } from "@/lib/auth";
import { PageHead } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "How to use the dashboard" };

const tasks: { title: string; steps: string[] }[] = [
  {
    title: "Handle a new enquiry",
    steps: [
      "Open Enquiries. New ones are on the first tab.",
      "Open the enquiry and use WhatsApp, Call or Email. Pick a reply template to start the message.",
      "Set the status (e.g. Contacted), who's handling it and a follow-up date, and add a note about what was agreed.",
      "On the follow-up date it appears on everyone's Overview under Follow-ups due.",
    ],
  },
  {
    title: "Enrol someone and take their fee",
    steps: [
      "From their enquiry, press Create learner record (or add them under Learners). They get a student number automatically.",
      "On the learner's page press Enrol on a cohort and choose the cohort. The fee is filled in from the cohort or bootcamp; change it for a discount.",
      "Press Record a payment on the enrolment, enter the amount and method, and save. Open Receipt to print it or save it as a PDF to send.",
      "The enrolment shows what's been paid and what's still owed. The enquiry is marked as won automatically.",
    ],
  },
  {
    title: "Schedule a bootcamp or programme intake",
    steps: [
      "Go to Courses → Cohorts & intakes → Add a cohort (or open the bootcamp and press Add a cohort).",
      "Give it a name (e.g. January 2027, weekends), a start date, schedule, seats and, if different, a fee.",
      "Keep the status Open (or Planned) and Show on the website ticked. The course page shows it as the next cohort with seats left.",
    ],
  },
  {
    title: "Issue a certificate",
    steps: [
      "When a learner finishes, set their enrolment status to Completed.",
      "Press Issue the certificate on the enrolment. The name, course and a unique code are filled in.",
      "Press Print certificate (choose landscape). Anyone can check the code at /verify on the website.",
      "If a certificate was issued by mistake, set its status to Revoked; the website will show it as revoked.",
    ],
  },
  {
    title: "Record Digital Hub and Boutique sales",
    steps: [
      "Money → Hub & Boutique sales → Record a sale. Choose the product or service; the item and price fill in.",
      "Use Save and add another for a busy day. Filter by Today to see the day's total.",
      "If a product has a stock count, each sale counts it down and it shows as out of stock at zero.",
    ],
  },
  {
    title: "Change the website",
    steps: [
      "Programmes, bootcamps, products, services, news, projects, testimonials and FAQs are all edited the same way: open the list, press New or Edit, save.",
      "Untick Show on the website to hide something without deleting it.",
      "Changes appear on the website on the next page load. Use View on website to check.",
      "Settings holds contact details, social links and the announcement banner.",
    ],
  },
  {
    title: "Many changes at once",
    steps: [
      "Tick rows in any list to show/hide, change status or delete them together.",
      "Export CSV downloads any list for Excel. For products, Hub services and learners you can edit that file (e.g. new prices) and use Import CSV to load it back. If any row has a problem, nothing is saved and you're told which row to fix.",
    ],
  },
];

export default async function GuidePage() {
  const me = await requireStaff();
  return (
    <>
      <PageHead title="How to use the dashboard" lead="Step-by-step guides for everyday work. You'll only see the parts your role can use." />

      <div className="dgrid dgrid--2 dgrid--top">
        {tasks.map((t) => (
          <section key={t.title} className="dcard">
            <h2 className="dcard__title">{t.title}</h2>
            <ol className="dsteps">
              {t.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </section>
        ))}
      </div>

      <section className="dcard">
        <h2 className="dcard__title">Shortcuts</h2>
        <dl className="ddl">
          <dt>Ctrl+K or /</dt>
          <dd>Search everything (names, phone numbers, receipt numbers, certificate codes…)</dd>
          <dt>Ctrl+S</dt>
          <dd>Save the form you&apos;re editing</dd>
          <dt>History &amp; notes</dt>
          <dd>Every record shows who changed what and when. Add notes there for your colleagues.</dd>
        </dl>
      </section>

      <section className="dcard">
        <h2 className="dcard__title">Good to know</h2>
        <ul className="dsteps dsteps--bullets">
          <li>Bootcamps are CAD short courses, never NSQ qualifications. Certificates are “Certificates of Completion”.</li>
          <li>Accreditation wording (Proposed NSQ Programme / In progress / Approved) can only be changed by an administrator, and approved wording needs evidence on file.</li>
          <li>Photos are resized automatically when you upload them, so use the original from your phone.</li>
          <li>Deleting can&apos;t be undone. Hiding (untick Show on the website) can.</li>
        </ul>
      </section>

      {me.isAdmin && (
        <section className="dcard" id="updates">
          <h2 className="dcard__title">For administrators</h2>
          <ul className="dsteps dsteps--bullets">
            <li>
              <strong>Team and permissions:</strong> add people under <Link href="/dashboard/team">Team</Link>; decide what each role can see or change under{" "}
              <Link href="/dashboard/roles">Roles &amp; permissions</Link>. You can add roles such as “Front desk” or “Finance”.
            </li>
            <li>
              <strong>Backups:</strong> download a full backup every month from <Link href="/dashboard/settings#backup">Settings</Link> and keep it somewhere
              safe.
            </li>
            <li>
              <strong>Who did what:</strong> the <Link href="/dashboard/activity">Activity log</Link> records every change and can&apos;t be edited.
            </li>
            <li>
              <strong>Database updates:</strong> when a developer delivers a new version, they also update <code>supabase/setup.sql</code>. Open Supabase →
              SQL Editor → New query, paste the whole file, press Run. It only adds what&apos;s missing and keeps all data. If the dashboard shows a
              “database is older” warning, this is the fix.
            </li>
            <li>
              <strong>Security:</strong> in Supabase → Authentication → Sign In / Providers, turn off “Allow new users to sign up”. Staff are only added here.
            </li>
          </ul>
        </section>
      )}
    </>
  );
}
