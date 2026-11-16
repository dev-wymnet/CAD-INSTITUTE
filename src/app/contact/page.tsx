import type { Metadata } from "next";
import { Suspense } from "react";
import { GraduationCap, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { whatsappLink } from "@/content/site";
import { getProgrammes, getSiteSettings } from "@/lib/data";
import { PROGRAMME_INTEREST, programmeGroup } from "@/lib/enquiry";
import { InnerHero } from "@/components/sections/inner-hero";
import { EnquiryForm, type ProgrammeChoice } from "@/components/forms/enquiry-form";
import { VisitCad } from "@/components/sections/visit-cad";
import { ButtonLink } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/social-icons";
import { CtaRibbons } from "@/components/home/cta-ribbons";
import { reveal } from "@/lib/reveal";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Request programme details or contact CAD Institute of Technology in Abuja about the ND in Computer Science, professional certificates, bootcamps, corporate training or the CAD Digital Hub.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ContactPage({ searchParams }: { searchParams: SearchParams }) {
  const [{ contact: c }, all] = await Promise.all([getSiteSettings(), getProgrammes()]);
  const programmes: (ProgrammeChoice & { slug: string })[] = all.map((p) => ({ slug: p.slug, title: p.title, group: programmeGroup(p.qualificationType) }));
  const cards = [
    {
      Icon: MessageCircle,
      title: "Request Programme Details",
      text: "Ask about the ND, the professional certificates, a programme or a bootcamp and we'll send you the details.",
      href: "#message",
      label: "Enquire Now",
    },
    {
      Icon: WhatsAppIcon,
      title: "Chat on WhatsApp",
      text: "The quickest way to reach us for course questions, Hub services and product enquiries.",
      href: whatsappLink("Hello CAD Institute, I have a question.", c.whatsapp),
      label: "Open WhatsApp",
    },
    {
      Icon: GraduationCap,
      title: "Visit CAD Institute",
      text: "See our classrooms and facilities in Abuja and talk to the admissions team in person.",
      href: "#visit",
      label: "Plan a Visit",
    },
  ];
  const contacts = [
    { Icon: MessageCircle, label: "WhatsApp", value: c.whatsapp ? `+${c.whatsapp}` : "Number coming soon" },
    { Icon: Phone, label: "Phone", value: c.phone ?? "Number coming soon" },
    { Icon: Mail, label: "Email", value: c.email ?? "Address coming soon" },
    { Icon: MapPin, label: "Visit", value: c.address ?? "Location coming soon" },
  ];

  return (
    <>
      <InnerHero
        background="dots"
        variant="cards"
        eyebrow={{ tag: "Hello", text: "We're here to help", href: "#message" }}
        title="Ready to Learn? Start with Our Team"
        details="Talk to us about programmes, bootcamps, corporate training or the Digital Hub."
        actions={
          <>
            <ButtonLink href="#message">Enquire Now</ButtonLink>
            <a href={whatsappLink("Hello CAD Institute, I have a question.", c.whatsapp)} className="btn-ghost">
              <WhatsAppIcon />
              WhatsApp Us
            </a>
          </>
        }
      >
        <div className="ccards">
          {cards.map(({ Icon, title, text, href, label }) => (
            <div key={title} className="ccard">
              <span className="ccard__icon">
                <Icon aria-hidden="true" />
              </span>
              <h2 className="ccard__title">{title}</h2>
              <p className="ccard__text">{text}</p>
              <div className="ccard__btn">
                <ButtonLink href={href} variant="light" className="btn--white" arrow={false}>
                  {label}
                </ButtonLink>
              </div>
            </div>
          ))}
        </div>
      </InnerHero>

      <section className="enq pt-[var(--g-6xl)]" id="message">
        <div className="container-site">
          <div className="head-center">
            <span className="kicker" {...reveal()}>
              Enquire Now
            </span>
            <h2 className="enq__title" {...reveal(100)}>
              Request Programme Details
            </h2>
            <p className="enq__details" {...reveal(200)}>
              Tell us what you&apos;d like details about and the right person on our team will get back to you.
            </p>
          </div>
          <div className="enq__wrap" {...reveal(150)}>
            <Suspense fallback={<EnquiryForm programmes={programmes} source="contact" />}>
              <EnquiryWithParam searchParams={searchParams} programmes={programmes} />
            </Suspense>
          </div>
          <ul className="enq__contacts" {...reveal()}>
            {contacts.map(({ Icon, label, value }) => (
              <li key={label} id={label === "WhatsApp" ? "whatsapp" : undefined} className="enq__contact">
                <span className="enq__contact-icon">
                  <Icon aria-hidden="true" strokeWidth={1.7} />
                </span>
                <span>
                  <span className="enq__contact-label block">{label}</span>
                  <span className="enq__contact-value block">{value}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <VisitCad className="pt-[var(--g-6xl)] pb-[var(--g-6xl)]" />
      <CtaRibbons />
    </>
  );
}

/** Preselects the choice when arriving from another page (?topic=career_support or ?programme=<slug>). */
async function EnquiryWithParam({ searchParams, programmes }: { searchParams: SearchParams; programmes: (ProgrammeChoice & { slug: string })[] }) {
  const { topic, programme } = await searchParams;
  const named = programmes.find((p) => p.slug === programme);
  const defaultInterest = named ? PROGRAMME_INTEREST + named.title : typeof topic === "string" ? topic : "";
  return <EnquiryForm programmes={programmes} defaultInterest={defaultInterest} source="contact" />;
}
