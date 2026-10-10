import type { Metadata } from "next";
import { requireAccess } from "@/lib/auth";
import { logEnquiry } from "@/lib/dashboard/actions/enquiries";
import { LogEnquiryForm } from "@/components/dashboard/forms";
import { PageHead } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Log an enquiry" };

export default async function LogEnquiryPage() {
  await requireAccess("enquiries", "edit");
  return (
    <>
      <PageHead
        title="Log an enquiry"
        lead="For enquiries that came by phone, WhatsApp, social media or at the front desk, so every lead is in one inbox. It's assigned to you."
        back={{ href: "/dashboard/enquiries", label: "Enquiries" }}
      />
      <section className="dcard">
        <LogEnquiryForm action={logEnquiry} />
      </section>
    </>
  );
}
