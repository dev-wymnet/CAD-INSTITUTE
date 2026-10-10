import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, CircleAlert, CircleX } from "lucide-react";
import { verifyCertificate } from "@/lib/data";
import { longDate } from "@/lib/format";
import { site } from "@/content/site";
import { LightNav } from "@/components/sections/inner-hero";
import { VerifyForm } from "@/components/sections/verify-form";
import { normaliseCode } from "@/lib/certificates";

// Results render on demand (codes aren't known in advance) and stay out of
// search engines: they show a person's name.
export const instant = false;

export async function generateStaticParams() {
  return [{ code: "_" }];
}

export const metadata: Metadata = {
  title: "Certificate Check",
  robots: { index: false, follow: false },
};

export default async function VerifyResultPage({ params }: { params: Promise<{ code: string }> }) {
  const code = normaliseCode(decodeURIComponent((await params).code));
  const result = code && code !== "_" ? await verifyCertificate(code) : null;

  return (
    <>
      <LightNav />
      <section className="soon verify">
        <div className="container-site">
          <div className="soon__wrap">
            <span className="soon__badge">Certificate check</span>
            {result === "unavailable" ? (
              <div className="verify-result verify-result--warn" role="status">
                <CircleAlert aria-hidden="true" />
                <h1>We can&apos;t check certificates right now</h1>
                <p>Please try again in a few minutes, or contact us and we&apos;ll confirm it for you.</p>
              </div>
            ) : result === null ? (
              <div className="verify-result verify-result--bad" role="status">
                <CircleX aria-hidden="true" />
                <h1>No certificate found</h1>
                <p>
                  We couldn&apos;t find a certificate with the code <strong>{code || "you entered"}</strong>. Check the code (it looks like CAD-XXXX-XXXX),
                  or <Link href="/contact">contact us</Link> to confirm it.
                </p>
              </div>
            ) : result.status === "revoked" ? (
              <div className="verify-result verify-result--bad" role="status">
                <CircleX aria-hidden="true" />
                <h1>This certificate is no longer valid</h1>
                <p>
                  Certificate <strong>{result.code}</strong> was issued by {site.name} but has since been revoked. Please{" "}
                  <Link href="/contact">contact us</Link> for details.
                </p>
              </div>
            ) : (
              <div className="verify-result verify-result--good" role="status">
                <BadgeCheck aria-hidden="true" />
                <h1>Genuine certificate</h1>
                <p>This certificate of completion was issued by {site.name}.</p>
                <dl>
                  <dt>Awarded to</dt>
                  <dd>{result.learnerName}</dd>
                  <dt>Course</dt>
                  <dd>{result.courseTitle}</dd>
                  {result.cohortName && (
                    <>
                      <dt>Cohort</dt>
                      <dd>{result.cohortName}</dd>
                    </>
                  )}
                  <dt>Issued</dt>
                  <dd>{longDate(result.issuedOn)}</dd>
                  <dt>Certificate no.</dt>
                  <dd>{result.code}</dd>
                </dl>
              </div>
            )}
            <p className="verify__again">Check another certificate</p>
            <VerifyForm />
          </div>
        </div>
      </section>
    </>
  );
}
