// Site-wide identity. Contact details and social links live in the Supabase
// `site_settings` table (dashboard → Settings).
export const site = {
  name: "CAD Institute of Technology",
  shortName: "CAD Institute",
  tagline: "Learn. Build. Innovate.",
  headline: "Building Practical Skills for the Future of Technology",
  areas: ["Telecommunications", "Smart Infrastructure", "IoT", "Robotics", "Emerging Technologies"],
  description:
    "CAD Institute of Technology is a practical technology and skills institution offering training in telecommunications, smart infrastructure, IoT and robotics, professional bootcamps, and the CAD Digital Hub & Tech Boutique.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  // Fallbacks only: the live contact details and social links are edited in
  // the dashboard (Settings) and read with getSiteSettings().
  contact: {
    phone: null as string | null,
    whatsapp: null as string | null, // international format without "+", e.g. 2348012345678
    email: null as string | null,
    address: null as string | null,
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

/** WhatsApp chat link with an optional pre-filled message; the contact page until a number is set. */
export function whatsappLink(message?: string, whatsapp?: string | null) {
  if (!whatsapp) return "/contact#whatsapp";
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${whatsapp}${text}`;
}
