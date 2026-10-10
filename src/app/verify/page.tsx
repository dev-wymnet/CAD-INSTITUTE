import type { Metadata } from "next";
import { LightNav } from "@/components/sections/inner-hero";
import { VerifyForm } from "@/components/sections/verify-form";
import { reveal } from "@/lib/reveal";

export const metadata: Metadata = {
  title: "Verify a Certificate",
  description: "Check that a CAD Institute of Technology certificate of completion is genuine using the code printed on it.",
};

export default function VerifyPage() {
  return (
    <>
      <LightNav />
      <section className="soon verify">
        <div className="container-site">
          <div className="soon__wrap">
            <span className="soon__badge" {...reveal()}>
              Certificate check
            </span>
            <h1 className="soon__title h2-size" {...reveal(100)}>
              Verify a Certificate
            </h1>
            <p className="soon__text" {...reveal(200)}>
              Employers and institutions can confirm a CAD Institute certificate of completion. Enter the code printed at the bottom of the
              certificate, or scan its QR code.
            </p>
            <div {...reveal(300)}>
              <VerifyForm />
            </div>
            <p className="verify__note" {...reveal(400)}>
              Codes look like <strong>CAD-7K3P-9QXM</strong>. Certificates of completion confirm a CAD Institute course; they are not NSQ
              qualifications.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
