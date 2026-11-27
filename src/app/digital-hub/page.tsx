import type { Metadata } from "next";
import Link from "next/link";
import { Bot, Cable, FileText, Globe, Laptop, Printer, Radar, ScanFace, Wifi } from "lucide-react";
import { getHubServices, getProductCategories, getProducts, getProgrammes, getSiteSettings } from "@/lib/data";
import { formatFee } from "@/lib/utils";
import { whatsappLink } from "@/content/site";
import { InnerHero } from "@/components/sections/inner-hero";
import { ImageTiles, SplitHead, Statement } from "@/components/sections/blocks";
import { DarkBand } from "@/components/sections/rich";
import { FaqSection } from "@/components/sections/faq-section";
import MagicBento, { type BentoItem } from "@/components/reactbits/MagicBento";
import ChromaGrid, { type ChromaItem } from "@/components/reactbits/ChromaGrid";
import { ButtonLink } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/social-icons";
import { CtaRibbons } from "@/components/home/cta-ribbons";
import { reveal } from "@/lib/reveal";

export const metadata: Metadata = {
  title: "CAD Digital Hub & Tech Boutique",
  description:
    "Walk-in digital services, printing, CV preparation, online applications and technology products, plus kits for robotics and IoT learners.",
};

// The twelve walk-in services from the brief, grouped into six bento cards.
const serviceCards: BentoItem[] = [
  { label: "Connect", title: "Internet & Workstations", text: "High-speed internet and comfortable workstations by the hour.", icon: <Wifi aria-hidden="true" strokeWidth={1.7} /> },
  { label: "Print", title: "Printing, Copying & Scanning", text: "Black-and-white and colour printing, photocopies, and scans to email or flash drive.", icon: <Printer aria-hidden="true" strokeWidth={1.7} /> },
  {
    label: "Documents",
    title: "Typing, Formatting & Lamination",
    text: "Letters, reports, forms and business documents typed and formatted for you, and laminated to last.",
    icon: <FileText aria-hidden="true" strokeWidth={1.7} />,
    image: "/images/placeholder/woman-laptop-bench.jpg",
  },
  {
    label: "Online",
    title: "Applications, Registrations & Uploads",
    text: "Help completing online forms, portals and registrations, and uploading your documents securely.",
    icon: <Globe aria-hidden="true" strokeWidth={1.7} />,
    image: "/images/placeholder/woman-laptop-ankara.jpg",
  },
  { label: "Career", title: "CV Preparation & Passport Photos", text: "Professional CVs written with you, and passport photographs for applications and IDs.", icon: <ScanFace aria-hidden="true" strokeWidth={1.7} /> },
  { label: "Support", title: "Email & Computer Help", text: "Email set-up, everyday digital assistance and help with common computer problems.", icon: <Laptop aria-hidden="true" strokeWidth={1.7} /> },
];

// Logo green and blue, alternating (see the colour hierarchy in tokens.css).
const tints = ["#3cc35c", "#3554e0"];

export default async function DigitalHubPage() {
  const [services, categories, products, settings, programmes] = await Promise.all([
    getHubServices(),
    getProductCategories(),
    getProducts(),
    getSiteSettings(),
    getProgrammes(),
  ]);
  const wa = settings.contact.whatsapp;
  const programmeName = (slug?: string | null) => programmes.find((p) => p.slug === slug)?.shortTitle;
  const supportsOf = (category: string) => programmeName(categories.find((c) => c.slug === category)?.supports);

  const card = (title: string, image: string | null | undefined, price: string, availability: string, supports: string | undefined, i: number): ChromaItem => ({
    image: image ?? "/images/placeholder/usb-cable.jpg",
    title,
    subtitle: supports ? `Supports ${supports}` : "Everyday technology",
    color: tints[i % tints.length],
    footer: (
      <>
        <dl className="chroma__meta">
          <div>
            <dt>Price</dt>
            <dd>{price}</dd>
          </div>
          <div>
            <dt>Availability</dt>
            <dd>{availability}</dd>
          </div>
        </dl>
        <a href={whatsappLink(`Hello CAD Tech Boutique, I'm interested in: ${title}.`, wa)} className="chroma__btn">
          <WhatsAppIcon />
          Enquire / Order
        </a>
      </>
    ),
  });

  const boutique: ChromaItem[] =
    products.length > 0
      ? products.map((p, i) =>
          card(
            p.name,
            p.image,
            p.priceNaira == null ? "On request" : formatFee(p.priceNaira),
            p.inStock == null ? "Ask in store" : p.inStock ? "In stock" : "Out of stock",
            supportsOf(p.category),
            i,
          ),
        )
      : categories.map((c, i) => card(c.title, c.image, "On request", "Ask in store", programmeName(c.supports), i));

  return (
    <>
      <InnerHero
        background="dots"
        eyebrow={{ tag: "Hub", text: "Open to everyone", href: "#services" }}
        title="CAD Digital Hub & Tech Boutique"
        details="Digital services. Technology products. Everyday convenience."
        actions={
          <>
            <ButtonLink href="#services">View Services</ButtonLink>
            <a href={whatsappLink("Hello CAD Digital Hub, I have an enquiry.", wa)} className="btn-ghost">
              <WhatsAppIcon />
              Chat on WhatsApp
            </a>
          </>
        }
      />

      <section className="about">
        <div className="container-site">
          <Statement label="About the Hub">
            The CAD Digital Hub is a modern cyber café and walk-in service centre, with a tech boutique for accessories,
            devices and the kits our learners use in class.
          </Statement>
        </div>
      </section>

      <DarkBand
        id="services"
        kicker="Walk-in Digital Services"
        title="Everything You Need in One Visit"
        text={`${services.length} everyday services with friendly help, from printing and CVs to online applications.`}
      >
        <div {...reveal(150)}>
          <MagicBento items={serviceCards} />
        </div>
        <div className="svc-prices" {...reveal(100)}>
          <p className="svc-prices__title">Services &amp; Prices</p>
          <ul className="svc-prices__list">
            {services.map((s) => (
              <li key={s.title}>
                <span>{s.title}</span>
                <span className="svc-prices__price">
                  {s.priceNaira != null ? `${formatFee(s.priceNaira)}${s.priceNote ? ` ${s.priceNote}` : ""}` : "Ask at the Hub"}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-10 flex justify-center" {...reveal()}>
          <ButtonLink href="/contact?topic=digital_hub">Ask About a Service</ButtonLink>
        </div>
      </DarkBand>

      <section className="pt-[var(--g-6xl)]" id="boutique">
        <div className="container-site">
          <SplitHead
            title="Tech Boutique"
            text="Accessories, devices and learning kits for everyday use and for your course. Prices and stock are confirmed when you enquire."
            action={{ href: whatsappLink("Hello CAD Tech Boutique, I'd like to check a product.", wa), label: "Check Availability" }}
          />
          <div className="mt-[var(--g-3xl)]" {...reveal(100)}>
            <ChromaGrid items={boutique} className="chroma--light" />
          </div>
        </div>
      </section>

      <section className="pt-[var(--g-6xl)] pb-[var(--g-6xl)]" id="kits">
        <div className="container-site">
          <SplitHead
            title="Kits That Match Your Training"
            text="The Hub supports what you learn in our programmes and bootcamps, from kits to printing."
            action={{ href: "/programmes", label: "Explore Programmes" }}
          />
          <ImageTiles
            image="/images/placeholder/arduino-uno.jpg"
            alt="A microcontroller board"
            tiles={[
              { title: "Robotics Kits & Parts", text: "Robotics learners can buy selected kits and components.", Icon: Bot, tone: "accent" },
              { title: "IoT Sensors & Controllers", text: "IoT learners can buy sensors, controllers and related devices.", Icon: Radar },
              { title: "Network Accessories", text: "Telecom learners can buy selected cables, connectors and accessories.", Icon: Cable, tone: "blue" },
              { title: "Printing & Internet", text: "Bootcamp participants can use printing, internet and document services.", Icon: Printer },
            ]}
          />
          <p className="mt-6 text-center text-slate" {...reveal()}>
            Learning a course with us?{" "}
            <Link href="/contact?topic=digital_hub" className="font-semibold text-ink underline underline-offset-4">
              Ask which kit you need
            </Link>
            .
          </p>
        </div>
      </section>

      <FaqSection topic="hub" />
      <CtaRibbons />
    </>
  );
}
