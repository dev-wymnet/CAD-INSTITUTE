import type { MetadataRoute } from "next";
import { site } from "@/content/site";
import { getBootcamps, getPosts, getProgrammes, getProjects } from "@/lib/data";

// Brief §15: search-friendly landing pages, ready for Search Console.
const pages = [
  "",
  "/about",
  "/programmes",
  "/bootcamps",
  "/corporate-training",
  "/digital-hub",
  "/admissions",
  "/apply",
  "/register",
  "/student-resources",
  "/verify",
  "/career-support",
  "/projects",
  "/news",
  "/contact",
  "/privacy",
  "/terms",
  "/credits",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [programmes, bootcamps, posts, projects] = await Promise.all([getProgrammes(), getBootcamps(), getPosts(), getProjects()]);
  const base = site.url.replace(/\/$/, "");
  return [
    ...pages.map((path) => ({ url: `${base}${path}`, changeFrequency: "monthly" as const, priority: path === "" ? 1 : 0.6 })),
    ...programmes.map((p) => ({ url: `${base}/programmes/${p.slug}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...bootcamps.map((b) => ({ url: `${base}/bootcamps/${b.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...posts.map((p) => ({ url: `${base}/news/${p.slug}`, lastModified: p.publishedAt, changeFrequency: "yearly" as const, priority: 0.5 })),
    ...projects.map((p) => ({ url: `${base}/projects/${p.slug}`, changeFrequency: "yearly" as const, priority: 0.5 })),
  ];
}
