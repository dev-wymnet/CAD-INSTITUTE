import Image from "next/image";
import Link from "next/link";
import { corporateSectors } from "@/content/offerings";
import { ButtonLink } from "@/components/ui/button";
import { reveal } from "@/lib/reveal";

// Brief §7 training areas as the reference's service rows (fill + expand on hover).
const rows = [
  {
    title: "AI Adoption & Automation",
    for: "Ministries & agencies · SMEs · NGOs",
    text: "Practical workshops that help teams use AI tools and workflow automation safely and productively in everyday work.",
    image: "/images/placeholder/woman-laptop-blazer.jpg",
  },
  {
    title: "Digital Transformation",
    for: "Government agencies · Professional bodies",
    text: "Move processes, records and services online, with the workplace technology skills to keep them running.",
    image: "/images/placeholder/team-meeting-laptops.jpg",
  },
  {
    title: "Telecommunications & IoT",
    for: "Private companies · Facilities teams",
    text: "Hands-on training in networks, telecom equipment, smart devices and connected building systems.",
    image: "/images/placeholder/cell-tower-antennas.jpg",
  },
  {
    title: "Robotics & Automation",
    for: "Schools · Manufacturers · Innovation hubs",
    text: "Robotics, microcontrollers and automation for teams building practical, project-based capability.",
    image: "/images/placeholder/factory-robot-arms.jpg",
  },
  {
    title: "Digital Productivity",
    for: "SMEs · NGOs · Public sector teams",
    text: "Excel, Power BI, documents and everyday tools so staff work faster with the systems they already have.",
    image: "/images/placeholder/spreadsheet-laptop.jpg",
  },
  {
    title: "Customised Technical Training",
    for: "Any organisation with a specific skills gap",
    text: "Tell us the outcome you need and we will design training around your equipment, people and schedule.",
    image: "/images/placeholder/field-technician.jpg",
  },
];

export function Corporate() {
  return (
    <section className="corp" id="corporate">
      <div className="container-site">
        <div className="head-center corp__head">
          <h2 className="corp__title" {...reveal()}>
            Training for Teams &amp; Institutions
          </h2>
          <p className="corp__details" {...reveal(100)}>
            Customised technology training for ministries, agencies, companies, schools and NGOs, at our facility or
            yours.
          </p>
          <ul className="mark-list corp__sectors" {...reveal(200)}>
            {corporateSectors.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="corp__list">
        {rows.map((row, i) => (
          <div key={row.title} className="corp-row" {...reveal(Math.min(i, 3) * 60, "fade")}>
            <span className="corp-row__bg" aria-hidden="true" />
            <div className="container-site corp-row__inner">
              <div className="corp-row__top">
                <div className="corp-row__right">
                  <div className="corp-row__titles">
                    <span className="corp-row__sub">Corporate Training</span>
                    <h3 className="corp-row__title">{row.title}</h3>
                  </div>
                  <Link href="/corporate-training#request" className="corp-row__btn">
                    Request Training
                  </Link>
                </div>
              </div>
              <div className="corp-row__more">
                <div className="corp-row__more-clip">
                  <div className="corp-row__more-body">
                    <Image src={row.image} alt="" width={330} height={198} className="corp-row__img photo" />
                    <div className="corp-row__copy">
                      <p className="corp-row__for">{row.for}</p>
                      <p className="corp-row__text">{row.text}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="container-site corp__cta" {...reveal()}>
        <ButtonLink href="/corporate-training#request" variant="dark" arrow>
          Request a Proposal
        </ButtonLink>
      </div>
    </section>
  );
}
