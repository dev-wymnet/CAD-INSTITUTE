import { site } from "@/content/site";
import { getSiteSettings } from "@/lib/data";
import type { SiteSettings } from "@/lib/types";

/** Structured data script; "<" is escaped so content can't close the tag. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

const provider = { "@type": "EducationalOrganization", name: site.name, url: site.url };

/** Brief §15: structured contact and location details (only those management has supplied). */
export function organizationJsonLd(settings: SiteSettings): Record<string, unknown> {
  const c = settings.contact;
  const sameAs = Object.values(settings.social).filter((v): v is string => Boolean(v));
  return {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: site.name,
    alternateName: site.shortName,
    url: site.url,
    description: site.description,
    slogan: site.tagline,
    ...(c.phone && { telephone: c.phone }),
    ...(c.email && { email: c.email }),
    ...(c.address && { address: c.address }),
    ...(sameAs.length > 0 && { sameAs }),
  };
}

/** A programme or bootcamp as a schema.org Course (no qualification claims). */
export function courseJsonLd({ name, description, path, feeNaira }: { name: string; description: string; path: string; feeNaira?: number | null }) {
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name,
    description,
    url: `${site.url.replace(/\/$/, "")}${path}`,
    provider,
    ...(feeNaira != null && { offers: { "@type": "Offer", price: feeNaira, priceCurrency: "NGN", category: "Paid" } }),
  };
}

/** Organisation details for every page, from the dashboard's contact settings. */
export async function OrganizationJsonLd() {
  return <JsonLd data={organizationJsonLd(await getSiteSettings())} />;
}
