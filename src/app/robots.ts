import type { MetadataRoute } from "next";
import { site } from "@/content/site";

export default function robots(): MetadataRoute.Robots {
  const base = site.url.replace(/\/$/, "");
  return {
    // The staff dashboard stays out of search.
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard"] },
    sitemap: `${base}/sitemap.xml`,
  };
}
