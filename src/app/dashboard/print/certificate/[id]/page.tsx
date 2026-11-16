import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { requireStaff } from "@/lib/auth";
import { canView } from "@/lib/access";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { longDate } from "@/lib/format";
import { site } from "@/content/site";
import { PrintToolbar } from "@/components/dashboard/print-toolbar";

export const metadata: Metadata = { title: "Certificate" };

// A document to print: there is nothing to show until its details have loaded.
export const instant = false;

/**
 * A CAD Institute certificate of completion, A4 landscape. Deliberately says
 * nothing about NSQ, NBTE or accreditation (brief §4): those certificates
 * come from the awarding body, not from CAD.
 */
export default async function CertificatePage({ params }: PageProps<"/dashboard/print/certificate/[id]">) {
  const staff = await requireStaff();
  if (!canView(staff.access, "certificates") && !canView(staff.access, "learners")) redirect("/dashboard?denied=1");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await supabaseServer();
  const [{ data: c }, { data: office }] = await Promise.all([
    supabase.from("certificates").select("*").eq("id", id).maybeSingle(),
    supabase.from("office_settings").select("certificate_signatory, certificate_signatory_title").eq("id", 1).maybeSingle(),
  ]);
  if (!c) notFound();

  const verifyUrl = `${site.url.replace(/\/$/, "")}/verify/${c.code}`;
  const qr = await QRCode.toString(verifyUrl, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#12233f", light: "#ffffff00" } });
  const revoked = c.status === "revoked";

  return (
    <>
      <style>{"@page { size: A4 landscape; margin: 0; }"}</style>
      <PrintToolbar
        back={{ href: `/dashboard/certificates/${c.id}`, label: "Back to certificate" }}
        hint={
          revoked
            ? "This certificate has been revoked."
            : /localhost|127\.0\.0\.1/.test(site.url)
              ? "Before printing real certificates: the website address is still set to this computer (NEXT_PUBLIC_SITE_URL), so the QR code won't work for employers."
              : "In the print window choose Landscape, no margins, and tick Background graphics."
        }
      />
      <article className={`cert${revoked ? " cert--revoked" : ""}`} aria-label={`Certificate for ${c.learner_name}`}>
        <div className="cert__frame">
          <p className="cert__brand">
            <span className="dash__mark" aria-hidden="true" /> {site.name}
          </p>
          <h1 className="cert__title">Certificate of Completion</h1>
          <p className="cert__lead">This is to certify that</p>
          <p className="cert__name">{c.learner_name}</p>
          <p className="cert__lead">has successfully completed</p>
          <p className="cert__course">{c.course_title}</p>
          {c.cohort_name && <p className="cert__cohort">{c.cohort_name}</p>}
          <p className="cert__lead">at {site.name}.</p>

          <div className="cert__foot">
            <div className="cert__sign">
              <span className="cert__line" />
              <strong>{office?.certificate_signatory ?? " "}</strong>
              <span>{office?.certificate_signatory_title ?? "For CAD Institute of Technology"}</span>
            </div>
            <div className="cert__meta">
              <span>Issued {longDate(c.issued_on)}</span>
              <span>
                Certificate no. <strong>{c.code}</strong>
              </span>
              <span>Verify at {verifyUrl.replace(/^https?:\/\//, "")}</span>
            </div>
            <div className="cert__qr" aria-hidden="true" dangerouslySetInnerHTML={{ __html: qr }} />
          </div>
          {revoked && (
            <p className="cert__revoked" role="status">
              Revoked
            </p>
          )}
        </div>
      </article>
    </>
  );
}
