import type { Metadata } from "next";
import Link from "@/components/dashboard/link";
import { notFound } from "next/navigation";
import { ListTodo, Mail, Phone, UserPlus } from "lucide-react";
import { requireAccess } from "@/lib/auth";
import { canEdit, canView } from "@/lib/access";
import { supabaseServer } from "@/lib/supabase/server";
import { activityFor } from "@/lib/dashboard/queries";
import { convertToLearner, deleteEnquiry, updateEnquiry } from "@/lib/dashboard/actions/enquiries";
import { detailLabels, enquiryStatusOptions, enquiryTypeOptions, labelOf, sourceOptions, type Option } from "@/lib/dashboard/options";
import { dateTime, shortDate } from "@/lib/format";
import { EnquiryFollowUpForm } from "@/components/dashboard/forms";
import { ActionButton, ConfirmButton } from "@/components/dashboard/controls";
import { replyTemplates } from "@/components/dashboard/record-parts";
import { Timeline } from "@/components/dashboard/timeline";
import { WhatsAppReply } from "@/components/dashboard/whatsapp";
import { PageHead, StatusBadge } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Enquiry" };

export default async function EnquiryPage({ params }: PageProps<"/dashboard/enquiries/[id]">) {
  const staff = await requireAccess("enquiries");
  const editable = canEdit(staff.access, "enquiries");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await supabaseServer();
  const { data: e } = await supabase.from("enquiries").select("*").eq("id", id).maybeSingle();
  if (!e) notFound();

  const [history, templates, staffList, learner, matches] = await Promise.all([
    activityFor("enquiries", [id]),
    replyTemplates(staff.access),
    supabase.from("profiles").select("id, full_name, email").eq("active", true).order("full_name").then((r) => r.data ?? []),
    canView(staff.access, "learners")
      ? supabase.from("learners").select("id, full_name, student_no").eq("enquiry_id", id).limit(1).maybeSingle().then((r) => r.data)
      : Promise.resolve(null),
    supabase.rpc("phone_matches", { p_phone: e.phone }).then((r) => (r.data ?? []) as { kind: string; id: string; label: string; at: string; status: string | null }[]),
  ]);

  const details = Object.entries((e.details ?? {}) as Record<string, unknown>).filter(([, v]) => (Array.isArray(v) ? v.length : v));
  const d = (e.details ?? {}) as Record<string, unknown>;
  const interest = String(d.programme ?? d.bootcamp ?? d.organisation ?? "") || labelOf(enquiryTypeOptions, e.type).toLowerCase();
  const staffOptions: Option[] = staffList.map((s) => ({ value: s.id, label: s.full_name ?? s.email }));
  if (e.assigned_to && !staffOptions.some((o) => o.value === e.assigned_to)) staffOptions.push({ value: e.assigned_to, label: "(deactivated)" });
  const others = matches.filter((m) => !(m.kind === "enquiry" && m.id === id));
  const taskHref = `/dashboard/tasks/new?${new URLSearchParams({ title: `Follow up with ${e.full_name}`, link: `/dashboard/enquiries/${id}` })}`;

  return (
    <>
      <PageHead
        title={e.full_name}
        lead={
          <>
            {labelOf(enquiryTypeOptions, e.type)} · received {dateTime(e.created_at)}
            {e.source ? ` · ${labelOf(sourceOptions, e.source)}` : ""}
          </>
        }
        back={{ href: "/dashboard/enquiries", label: "Enquiries" }}
        actions={<StatusBadge value={e.status} options={enquiryStatusOptions} />}
      />

      <div className="dgrid dgrid--2 dgrid--top">
        <div>
          <section className="dcard">
            <h2 className="dcard__title">Contact</h2>
            <WhatsAppReply
              phone={e.phone}
              templates={templates}
              vars={{ first_name: e.full_name.split(/\s+/)[0], full_name: e.full_name, interest, staff_name: staff.name ?? "" }}
            />
            <div className="dinline" style={{ margin: "12px 0" }}>
              <a href={`tel:${e.phone.replace(/[^\d+]/g, "")}`} className="dbtn dbtn--ghost dbtn--sm">
                <Phone aria-hidden="true" /> Call
              </a>
              {e.email && (
                <a href={`mailto:${e.email}`} className="dbtn dbtn--ghost dbtn--sm">
                  <Mail aria-hidden="true" /> Email
                </a>
              )}
            </div>
            <dl className="ddl">
              <dt>Phone / WhatsApp</dt>
              <dd>{e.phone}</dd>
              <dt>Email</dt>
              <dd>{e.email ?? "Not given"}</dd>
              <dt>Agreed to be contacted</dt>
              <dd>{e.consent ? "Yes" : "No"}</dd>
            </dl>
          </section>

          {(details.length > 0 || e.message) && (
            <section className="dcard">
              <h2 className="dcard__title">What they sent</h2>
              <dl className="ddl">
                {details.map(([k, v]) => (
                  <div key={k} className="ddl__row">
                    <dt>{detailLabels[k] ?? k}</dt>
                    <dd>{Array.isArray(v) ? v.join(", ") : String(v)}</dd>
                  </div>
                ))}
                {e.message && (
                  <div className="ddl__row">
                    <dt>Message</dt>
                    <dd style={{ whiteSpace: "pre-wrap" }}>{e.message}</dd>
                  </div>
                )}
              </dl>
            </section>
          )}

          {others.length > 0 && (
            <section className="dcard">
              <h2 className="dcard__title">Same phone number</h2>
              <ul className="dlist">
                {others.map((m) => (
                  <li key={`${m.kind}-${m.id}`} className="dlist__split">
                    <div>
                      <Link href={m.kind === "learner" ? `/dashboard/learners/${m.id}` : `/dashboard/enquiries/${m.id}`} className="dtable__main">
                        {m.label}
                      </Link>
                      <span className="dtable__sub">
                        {m.kind === "learner" ? "Learner" : "Enquiry"} · {shortDate(m.at)}
                      </span>
                    </div>
                    {m.status && <StatusBadge value={m.status} options={enquiryStatusOptions} />}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div>
          <section className="dcard">
            <h2 className="dcard__title">Follow-up</h2>
            {editable ? (
              <EnquiryFollowUpForm
                action={updateEnquiry.bind(null, id)}
                values={{ status: e.status, assigned_to: e.assigned_to ?? "", follow_up_on: e.follow_up_on ?? "" }}
                staff={staffOptions}
              />
            ) : (
              <p className="dmuted">Your role can view enquiries but not change them.</p>
            )}
          </section>

          <section className="dcard">
            <h2 className="dcard__title">Next steps</h2>
            <div className="dstack">
              {learner ? (
                <Link href={`/dashboard/learners/${learner.id}`} className="dbtn dbtn--ghost">
                  <UserPlus aria-hidden="true" /> Open learner record ({learner.student_no})
                </Link>
              ) : (
                canEdit(staff.access, "learners") && (
                  <ActionButton action={convertToLearner.bind(null, id)} className="dbtn dbtn--accent">
                    <UserPlus aria-hidden="true" /> Create learner record
                  </ActionButton>
                )
              )}
              <Link href={taskHref} className="dbtn dbtn--ghost">
                <ListTodo aria-hidden="true" /> Add a task
              </Link>
              {editable && (
                <ConfirmButton action={deleteEnquiry.bind(null, id)} confirm="Delete this enquiry permanently? For real enquiries, set the status to Closed instead.">
                  Delete enquiry
                </ConfirmButton>
              )}
            </div>
            <p className="dfield__help" style={{ marginTop: 10 }}>
              A learner record copies their name, phone, email and education. Enrolling them on a cohort marks this enquiry as won.
            </p>
          </section>
        </div>
      </div>

      <Timeline
        items={history}
        fields={[
          { name: "status", label: "Status", type: "select", options: enquiryStatusOptions },
          { name: "assigned_to", label: "Handled by", type: "relation" },
          { name: "follow_up_on", label: "Follow up on", type: "date" },
        ]}
        relations={{ assigned_to: staffOptions }}
        note={null}
        entity="enquiries"
        meId={staff.id}
        isAdmin={staff.isAdmin}
      />
    </>
  );
}
