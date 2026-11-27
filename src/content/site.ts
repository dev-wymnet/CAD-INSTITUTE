// Site-wide identity. Contact details and social links live in the Supabase
// `site_settings` table (dashboard → Settings).
export const site = {
  name: "CAD Institute of Technology",
  shortName: "CAD Institute",
  // Go-live brief §3: the suggested tagline and homepage headline.
  tagline: "Build Your Foundation. Develop Your Skills. Shape Your Future.",
  headline: "Study Computer Science. Build Skills in Artificial Intelligence and Cybersecurity.",
  areas: ["National Diploma in Computer Science", "Artificial Intelligence", "Cybersecurity", "Practical Technology Skills"],
  description:
    "CAD Institute of Technology in Abuja offers the National Diploma (ND) in Computer Science, additional professional certificates in Cybersecurity and Artificial Intelligence, practical technology skills programmes, bootcamps and career preparation.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  // Fallbacks only: the live contact details and social links are edited in
  // the dashboard (Settings) and read with getSiteSettings().
  contact: {
    phone: "0707 927 6999" as string | null,
    whatsapp: "2347079276999" as string | null, // international format without "+", e.g. 2348012345678
    email: null as string | null,
    address: "20 Aminu Dabo Avenue, Dabo Estate, Kafe District, Abuja FCT" as string | null,
    hours: null as string | null,
    mapUrl: null as string | null,
  },
  social: {
    facebook: null as string | null,
    instagram: null as string | null,
    x: null as string | null,
    linkedin: null as string | null,
    youtube: null as string | null,
    tiktok: null as string | null,
  },
};

/** Where every "Enquire Now" button goes: the Request Programme Details form. */
export const ENQUIRE_HREF = "/contact#message";

/** WhatsApp chat link with an optional pre-filled message; the contact page until a number is set. */
export function whatsappLink(message?: string, whatsapp?: string | null) {
  if (!whatsapp) return "/contact#whatsapp";
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${whatsapp}${text}`;
}
