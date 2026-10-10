import Image from "next/image";
import Link from "next/link";
import { Boxes, Printer, ShoppingBag, type LucideIcon } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { reveal } from "@/lib/reveal";

export function DigitalHub({ serviceCount, categoryCount }: { serviceCount: number; categoryCount: number }) {
  const cards: { href: string; image: string; tag: string; title: string; text: string; meta: string; sub: string; Icon: LucideIcon }[] = [
    {
      href: "/digital-hub#services",
      image: "/images/placeholder/photocopier-use.jpg",
      tag: "Digital Services",
      title: "Print, Scan, Type and Apply Online",
      text: "Printing, photocopying, scanning, typing, lamination, CV preparation, passport photos and online registrations.",
      meta: `${serviceCount} walk-in services`,
      sub: "Open to everyone",
      Icon: Printer,
    },
    {
      href: "/digital-hub#boutique",
      image: "/images/placeholder/smart-devices-flatlay.jpg",
      tag: "Tech Boutique",
      title: "Accessories and Everyday Technology",
      text: "Chargers, cables, flash drives, memory cards, keyboards, headsets, power banks and networking accessories.",
      meta: `${categoryCount} product categories`,
      sub: "Enquire or order on WhatsApp",
      Icon: ShoppingBag,
    },
    {
      href: "/digital-hub#kits",
      image: "/images/placeholder/arduino-kit-flatlay.jpg",
      tag: "Learning Kits",
      title: "Kits for Robotics and IoT Learners",
      text: "Arduino and microcontroller kits, sensors, robotics kits and educational technology for your projects.",
      meta: "Matched to your course",
      sub: "For CAD learners and makers",
      Icon: Boxes,
    },
  ];

  return (
    <section className="hub" id="digital-hub">
      <div className="container-site">
        <div className="head-split head-split--stack-md">
          <div className="head-split__title--narrow" {...reveal()}>
            <h2>CAD Digital Hub &amp; Tech Boutique</h2>
          </div>
          <div className="head-split__aside hub__aside" {...reveal(100)}>
            <p>Digital services. Technology products. Everyday convenience.</p>
            <ButtonLink href="/digital-hub">Visit the Hub</ButtonLink>
          </div>
        </div>

        <div className="hub__grid">
          {cards.map((c, i) => (
            <article key={c.title} className="hub-card" {...reveal(i * 120)}>
              <Link href={c.href} className="hub-card__media" tabIndex={-1} aria-hidden="true">
                <Image src={c.image} alt="" fill sizes="(min-width: 992px) 440px, (min-width: 768px) 50vw, 100vw" className="photo" />
              </Link>
              <span className="kicker hub-card__tag">{c.tag}</span>
              <Link href={c.href} className="hub-card__title">
                {c.title}
              </Link>
              <p className="hub-card__text">{c.text}</p>
              <div className="hub-card__meta">
                <span className="hub-card__meta-icon">
                  <c.Icon aria-hidden="true" strokeWidth={1.7} />
                </span>
                <span>
                  <span className="hub-card__meta-name block">{c.meta}</span>
                  <span className="hub-card__meta-sub block">{c.sub}</span>
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
