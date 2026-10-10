import type { Metadata } from "next";
import { Suspense } from "react";
import { Mail, MapPin, MessageCircle, Phone, Store } from "lucide-react";
import { whatsappLink } from "@/content/site";
import { getSiteSettings } from "@/lib/data";
import { InnerHero } from "@/components/sections/inner-hero";
import { ContactForm } from "@/components/forms/lead-forms";
import { ButtonLink } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/social-icons";
import { CtaRibbons } from "@/components/home/cta-ribbons";
import { reveal } from "@/lib/reveal";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Contact CAD Institute of Technology about programmes, bootcamps, corporate training or the CAD Digital Hub.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ContactPage({ searchParams }: { searchParams: SearchParams }) {
  const { contact: c } = await getSiteSettings();
  const cards = [
    {
      Icon: MessageCircle,
      title: "Talk to Admissions",
      text: "Questions about programmes, bootcamps or applying? Send us a message and we'll reply.",
      href: "#message",
      label: "Send a Message",
    },
    {
      Icon: WhatsAppIcon,
      title: "Chat on WhatsApp",
      text: "The quickest way to reach us for course questions, Hub services and product enquiries.",
      href: whatsappLink("Hello CAD Institute, I have a question.", c.whatsapp),
      label: "Open WhatsApp",
    },
    {
      Icon: Store,
      title: "Visit the Hub",
      text: "Walk in for digital services, accessories and learning kits at the CAD Digital Hub.",
      href: "/digital-hub",
      label: "Hub Services",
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
            <ButtonLink href="#message">Send a Message</ButtonLink>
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
              Get in Touch
            </span>
            <h2 className="enq__title" {...reveal(100)}>
              How Can We Help You?
            </h2>
            <p className="enq__details" {...reveal(200)}>
              Share your question and the right person on our team will get back to you.
            </p>
          </div>
          <div className="enq__wrap" {...reveal(150)}>
            <Suspense fallback={<ContactForm />}>
              <ContactWithParam searchParams={searchParams} />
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

      <CtaRibbons />
    </>
  );
}

/** Preselects the topic when arriving from another page (?topic=career_support). */
async function ContactWithParam({ searchParams }: { searchParams: SearchParams }) {
  const { topic } = await searchParams;
  return <ContactForm defaultTopic={typeof topic === "string" ? topic : ""} />;
}
