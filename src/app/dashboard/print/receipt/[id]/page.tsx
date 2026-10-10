import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { requireAccess } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { labelOf, paymentMethodOptions } from "@/lib/dashboard/options";
import { longDate, naira } from "@/lib/format";
import { nairaInWords } from "@/lib/words";
import { site } from "@/content/site";
import { PrintToolbar } from "@/components/dashboard/print-toolbar";
import { whatsappFor } from "@/lib/dashboard/whatsapp";

export const metadata: Metadata = { title: "Receipt" };

// A document to print: there is nothing to show until its figures have loaded.
export const instant = false;

export default async function ReceiptPage({ params }: PageProps<"/dashboard/print/receipt/[id]">) {
  await requireAccess("fees");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await supabaseServer();
  const { data: p } = await supabase.from("payment_summary").select("*").eq("id", id).maybeSingle();
  if (!p) notFound();

  const [{ data: enrolment }, { data: all }, { data: office }, { data: contact }, { data: learner }] = await Promise.all([
    supabase.from("enrolment_summary").select("fee_naira, paid_naira, balance_naira").eq("id", p.enrolment_id).maybeSingle(),
    supabase.from("payments").select("id, amount_naira, paid_on, created_at").eq("enrolment_id", p.enrolment_id).order("paid_on").order("created_at"),
    supabase.from("office_settings").select("payment_details, receipt_note").eq("id", 1).maybeSingle(),
    supabase.from("site_settings").select("phone, email, address").eq("id", 1).maybeSingle(),
    p.learner_id ? supabase.from("learners").select("phone").eq("id", p.learner_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);

  // Paid up to and including this receipt (later payments don't change an old receipt).
  let paidToDate = 0;
  for (const row of all ?? []) {
    paidToDate += Number(row.amount_naira);
    if (row.id === p.id) break;
  }
  const fee = enrolment?.fee_naira as number | null | undefined;
  const balanceAfter = fee == null ? null : fee - paidToDate;
  const firstName = String(p.learner_name ?? "").split(/\s+/)[0];
  const share = whatsappFor(
    learner?.phone,
    `Hello ${firstName}, this confirms your payment of ${naira(p.amount_naira)} to CAD Institute of Technology for ${p.course_title ?? "your course"} (receipt ${p.receipt_no}, ${longDate(p.paid_on)}).${
      balanceAfter != null && balanceAfter > 0 ? ` Balance remaining: ${naira(balanceAfter)}.` : balanceAfter != null && balanceAfter <= 0 ? " Your fee is now fully paid." : ""
    } Thank you!`,
  );

  return (
    <>
      <PrintToolbar back={{ href: `/dashboard/payments/${p.id}`, label: "Back to payment" }}>
        {share && (
          <a href={share} target="_blank" rel="noopener noreferrer" className="dbtn dbtn--ghost dbtn--sm">
            <MessageCircle aria-hidden="true" /> Send summary on WhatsApp
          </a>
        )}
      </PrintToolbar>
      <article className="receipt">
        <header className="receipt__head">
          <div>
            <p className="receipt__brand">
              <span className="dash__mark" aria-hidden="true" /> {site.name}
            </p>
            <p className="receipt__contact">{[contact?.address, contact?.phone, contact?.email].filter(Boolean).join(" · ")}</p>
          </div>
          <div className="receipt__no">
            <h1>Payment receipt</h1>
            <p>
              <strong>{p.receipt_no}</strong>
            </p>
            <p>{longDate(p.paid_on)}</p>
          </div>
        </header>

        <dl className="receipt__grid">
          <dt>Received from</dt>
          <dd>
            {p.learner_name}
            {p.student_no ? ` (${p.student_no})` : ""}
          </dd>
          <dt>For</dt>
          <dd>
            {p.course_title}
            {p.cohort_name ? `, ${p.cohort_name}` : ""}
          </dd>
          <dt>Amount</dt>
          <dd>
            <strong className="receipt__amount">{naira(p.amount_naira)}</strong>
            <span className="receipt__words">{nairaInWords(Number(p.amount_naira))}</span>
          </dd>
          <dt>Paid by</dt>
          <dd>
            {labelOf(paymentMethodOptions, p.method)}
            {p.reference ? ` · ref. ${p.reference}` : ""}
          </dd>
          {p.note && (
            <>
              <dt>Note</dt>
              <dd>{p.note}</dd>
            </>
          )}
        </dl>

        {fee != null && (
          <table className="receipt__summary">
            <tbody>
              <tr>
                <th scope="row">Course fee</th>
                <td>{naira(fee)}</td>
              </tr>
              <tr>
                <th scope="row">Paid to date (including this payment)</th>
                <td>{naira(paidToDate)}</td>
              </tr>
              <tr>
                <th scope="row">{balanceAfter != null && balanceAfter < 0 ? "Credit" : "Balance remaining"}</th>
                <td>
                  <strong>{balanceAfter != null && balanceAfter <= 0 ? (balanceAfter < 0 ? naira(-balanceAfter) : "Fully paid") : naira(balanceAfter)}</strong>
                </td>
              </tr>
            </tbody>
          </table>
        )}

        {office?.payment_details && (
          <section className="receipt__note">
            <h2>How to pay</h2>
            <p>{office.payment_details}</p>
          </section>
        )}
        <footer className="receipt__foot">
          <p>
            Received by {p.recorded_by_name ?? "CAD Institute staff"}. {office?.receipt_note ?? ""}
          </p>
          <p>This receipt was issued by {site.name}. Keep it for your records.</p>
        </footer>
      </article>
    </>
  );
}
