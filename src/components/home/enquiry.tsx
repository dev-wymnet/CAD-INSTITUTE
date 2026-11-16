import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { whatsappLink } from "@/content/site";
import { getProgrammes, getSiteSettings } from "@/lib/data";
import { programmeGroup } from "@/lib/enquiry";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { reveal } from "@/lib/reveal";

export async function Enquiry() {
  const [{ contact: c }, programmes] = await Promise.all([getSiteSettings(), getProgrammes()]);
  const contacts = [
    { Icon: MessageCircle, label: "WhatsApp", value: c.whatsapp ? `+${c.whatsapp}` : "Number coming soon", href: whatsappLink(undefined, c.whatsapp) },
    { Icon: Phone, label: "Phone", value: c.phone ?? "Number coming soon", href: c.phone ? `tel:${c.phone}` : null },
    { Icon: Mail, label: "Email", value: c.email ?? "Address coming soon", href: c.email ? `mailto:${c.email}` : null },
    { Icon: MapPin, label: "Visit", value: c.address ?? "Location coming soon", href: null },
  ];

  return (
    <section className="enq" id="enquire">
      <div className="container-site">
        <div className="head-center">
          <span className="kicker" {...reveal()}>
            Enquire Now
          </span>
          <h2 className="enq__title" {...reveal(100)}>
            Request Programme Details
          </h2>
          <p className="enq__details" {...reveal(200)}>
            Tell us what you&apos;d like to study and our admissions team will send you details of the ND, the professional
            certificates or any of our programmes.
          </p>
        </div>

        <div className="enq__wrap" {...reveal(150)}>
          <EnquiryForm programmes={programmes.map((p) => ({ title: p.title, group: programmeGroup(p.qualificationType) }))} />
        </div>

        <ul className="enq__contacts" {...reveal()}>
          {contacts.map(({ Icon, label, value, href }) => {
            const body = (
              <>
                <span className="enq__contact-icon">
                  <Icon aria-hidden="true" strokeWidth={1.7} />
                </span>
                <span>
                  <span className="enq__contact-label block">{label}</span>
                  <span className="enq__contact-value block">{value}</span>
                </span>
              </>
            );
            return (
              <li key={label}>
                {href ? (
                  <a href={href} className="enq__contact">
                    {body}
                  </a>
                ) : (
                  <div className="enq__contact">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
