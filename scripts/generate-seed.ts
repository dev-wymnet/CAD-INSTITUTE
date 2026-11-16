/**
 * Writes the seed SQL (the website's current content) and the one-paste setup file.
 *
 *   pnpm db:seed-sql
 *
 * Output:
 *   supabase/migrations/20261010000900_seed.sql   starting content
 *   supabase/setup.sql                             every migration in order, for the SQL editor
 *
 * The seed runs only once (app_meta "content_seeded"), so running setup.sql
 * again never brings back content that management changed or deleted.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
// The ND and professional certificates are added by the go-live migration
// (20261116000000_go_live.sql), which also creates their qualification
// columns, so the original seed covers the skills programmes only.
import { skillsProgrammes as programmes } from "@/content/programmes";
import { admissionsFaqs, bootcampFaqs, corporateFaqs, hubFaqs, programmeDetail, programmeFaqs } from "@/content/pages";
import { bootcampCategories, bootcamps } from "@/content/bootcamps";
import { hubServices, productCategories } from "@/content/offerings";
import type { TechAreaSlug } from "@/lib/types";

const root = join(__dirname, "..");
const migrations = join(root, "supabase/migrations");
const SEED_FILE = "20261010000900_seed.sql";

type Value = string | number | boolean | null | undefined | string[];

function lit(v: Value): string {
  if (v === null || v === undefined) return "null";
  if (typeof v === "boolean") return v ? "true" : "false";
  if (typeof v === "number") return String(v);
  if (Array.isArray(v)) return v.length ? `array[${v.map(lit).join(", ")}]::text[]` : "'{}'::text[]";
  return `'${v.replace(/'/g, "''")}'`;
}

function insert(table: string, rows: Record<string, Value>[]): string {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const values = rows.map((r) => `      (${cols.map((c) => lit(r[c])).join(", ")})`).join(",\n");
  return `    insert into public.${table} (${cols.join(", ")}) values\n${values}\n    on conflict do nothing;\n`;
}

// The twelve walk-in services from the brief, grouped like the Digital Hub page.
const serviceGroup: Record<string, string> = {
  "High-speed internet & workstation use": "connect",
  "Printing & photocopying": "print",
  Scanning: "print",
  "Document typing & formatting": "documents",
  Lamination: "documents",
  "Business document services": "documents",
  "Online applications & registrations": "online",
  "Document uploads": "online",
  "CV / résumé preparation": "career",
  "Passport photographs": "career",
  "Email & digital assistance": "support",
  "Computer-related support": "support",
};

const faqs = [
  ...programmeFaqs.map((f) => ({ topic: "programmes", ...f })),
  ...bootcampFaqs.map((f) => ({ topic: "bootcamps", ...f })),
  ...corporateFaqs.map((f) => ({ topic: "corporate", ...f })),
  ...admissionsFaqs.map((f) => ({ topic: "admissions", ...f })),
  ...hubFaqs.map((f) => ({ topic: "hub", ...f })),
];

// Ready-made replies; staff edit them under Enquiries → Reply templates.
const templates = [
  {
    title: "Thank you for your enquiry",
    body: "Hello {first_name}, thank you for contacting CAD Institute of Technology about {interest}. I'm {staff_name} from the admissions team. When is a good time for a quick call to answer your questions?",
  },
  {
    title: "Next cohort details",
    body: "Hello {first_name}, here are the details for {interest}: the next cohort starts on [date] and the fee is [amount]. Reply here to reserve your seat, or visit us at the institute.\n\n{staff_name}, CAD Institute of Technology",
  },
  {
    title: "Fee balance reminder",
    body: "Hello {first_name}, this is a friendly reminder that a balance of {balance} remains on your {course} fees. You can pay by transfer or at the institute. Thank you!\n\n{staff_name}, CAD Institute of Technology",
  },
];

const statements = [
  insert(
    "bootcamp_categories",
    bootcampCategories.map((c, i) => ({ slug: c.slug, title: c.title, short_title: c.shortTitle, summary: c.summary, sort: i })),
  ),
  insert(
    "programmes",
    programmes.map((p, i) => {
      const d = programmeDetail[p.slug as TechAreaSlug];
      return {
        slug: p.slug,
        title: p.title,
        short_title: p.shortTitle,
        summary: p.summary,
        overview: d?.overview,
        approach: d?.approach,
        image: p.image,
        second_image: d?.secondImage,
        highlights: p.highlights,
        topics: p.topics,
        bootcamp_track: d?.bootcampTrack,
        accreditation_status: p.accreditation.status,
        management_authorized: p.accreditation.managementAuthorized,
        evidence_on_file: p.accreditation.evidenceOnFile,
        proposed_qualification_focus: p.proposedQualificationFocus,
        sort: i,
      };
    }),
  ),
  insert(
    "bootcamps",
    bootcamps.map((b, i) => ({ slug: b.slug, category: b.category, title: b.title, summary: b.summary, featured: Boolean(b.featured), sort: i })),
  ),
  insert(
    "hub_services",
    hubServices.map((s, i) => ({ title: s.title, service_group: serviceGroup[s.title] ?? "support", sort: i })),
  ),
  insert(
    "product_categories",
    productCategories.map((c, i) => ({ slug: c.slug, title: c.title, image: c.image ?? null, supports: c.supports ?? null, sort: i })),
  ),
  insert(
    "faqs",
    faqs.map((f, i) => ({ topic: f.topic, question: f.q, answer: f.a, sort: i })),
  ),
  insert(
    "reply_templates",
    templates.map((t, i) => ({ title: t.title, body: t.body, sort: i })),
  ),
].filter(Boolean);

const seed = [
  "-- CAD Institute of Technology: starting content (generated by scripts/generate-seed.ts).",
  "-- Runs once. Afterwards the dashboard is the only place content changes, so",
  "-- running setup.sql again never overwrites or restores anything.",
  "",
  "do $seed$",
  "begin",
  "  if not exists (select 1 from public.app_meta where key = 'content_seeded') then",
  statements.join("\n"),
  "    insert into public.app_meta (key, value) values ('content_seeded', now()::text);",
  "  end if;",
  "end $seed$;",
  "",
].join("\n");

// The content must never contain the block's quote tag.
if (statements.join("\n").includes("$seed$")) throw new Error("Seed content contains $seed$; change the quote tag.");
writeFileSync(join(migrations, SEED_FILE), seed);

const files = readdirSync(migrations)
  .filter((f) => f.endsWith(".sql"))
  .sort();
const setup = [
  "-- CAD Institute of Technology: complete database setup.",
  "-- Paste this whole file into Supabase → SQL Editor → New query, then press Run.",
  "-- It is safe to run again: it updates the structure and security rules, and",
  "-- never duplicates, overwrites or restores content.",
  `-- Generated from supabase/migrations (${files.length} files) by scripts/generate-seed.ts.`,
  "",
  ...files.map((f) => `-- ==========================================================================\n-- ${f}\n-- ==========================================================================\n${readFileSync(join(migrations, f), "utf8").trim()}\n`),
].join("\n");
writeFileSync(join(root, "supabase/setup.sql"), setup);

console.log(
  `seed: ${programmes.length} programmes, ${bootcampCategories.length} tracks, ${bootcamps.length} bootcamps, ${hubServices.length} hub services, ` +
    `${productCategories.length} product categories, ${faqs.length} FAQs, ${templates.length} reply templates\n` +
    `setup.sql: ${files.join(", ")}`,
);
