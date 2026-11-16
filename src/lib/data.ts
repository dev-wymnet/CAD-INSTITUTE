import { cacheLife, cacheTag } from "next/cache";
import { supabasePublic } from "@/lib/supabase/public";
import { site } from "@/content/site";
import { programmes as seedProgrammes } from "@/content/programmes";
import { admissionsFaqs, bootcampFaqs, corporateFaqs, hubFaqs, programmeDetail, programmeFaqs } from "@/content/pages";
import { bootcampCategories as seedCategories, bootcamps as seedBootcamps } from "@/content/bootcamps";
import { hubServices as seedHubServices, productCategories as seedProductCategories } from "@/content/offerings";
import { shortDate, todayISO } from "@/lib/format";
import type {
  Bootcamp,
  BootcampCategory,
  Cohort,
  DeliveryFormat,
  HubService,
  HubServiceGroup,
  Instructor,
  Post,
  PostKind,
  Product,
  ProductCategory,
  Programme,
  Project,
  ProjectCategory,
  QualificationType,
  SiteSettings,
  Testimonial,
} from "@/lib/types";

/*
 * Content access for every public page. Reads the Supabase tables that the
 * dashboard edits, as published rows only (row-level security), cached with
 * `use cache`. Every dashboard save calls updateTag() for the tags below, so
 * changes show on the next page load. If the database can't be reached (or
 * isn't set up yet), the built-in content in src/content is used instead and
 * cached for only a minute, so the site recovers as soon as the database does.
 *
 * Cache tags: programmes, bootcamps, cohorts, instructors, hub, products,
 * posts, projects, testimonials, faqs, settings, certificates.
 */

type Row = Record<string, unknown>;

async function select(table: string, columns: string, order: string[] = ["sort"]): Promise<Row[] | null> {
  const supabase = supabasePublic();
  if (!supabase) return null;
  let query = supabase.from(table).select(columns);
  for (const column of order) {
    const desc = column.startsWith("-");
    query = query.order(desc ? column.slice(1) : column, { ascending: !desc });
  }
  const { data, error } = await query;
  if (error) {
    console.warn(`[data] ${table}: ${error.message} (using built-in content)`);
    return null;
  }
  return (data ?? []) as unknown as Row[];
}

/** Long cache when the database answered; a short one while using fallbacks. */
const lifetime = (...results: unknown[]) => {
  if (results.every((r) => r !== null)) cacheLife("hours");
  else cacheLife("minutes");
};

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);
const num = (v: unknown) => (typeof v === "number" ? v : null);
const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "") : []);
const visibleName = (v: unknown) => {
  const person = v as { name?: string; published?: boolean } | null;
  return person && person.published !== false ? (person.name ?? null) : null;
};

/* ------------------------------ cohorts ------------------------------ */

type UpcomingCohort = Cohort & { bootcamp: string | null; programme: string | null; feeNaira: number | null; format: DeliveryFormat | null; instructor: string | null };

/**
 * Published cohorts that are planned or open and haven't started, soonest
 * first (undated "planned" intakes last). Seats left = seats - confirmed places.
 */
async function upcomingCohorts(): Promise<UpcomingCohort[] | null> {
  const rows = await select("cohorts", "*, seats_taken, instructor:instructors(name, published)", ["start_date"]);
  if (!rows) return null;
  const today = todayISO();
  return rows
    .filter((r) => (r.status === "open" || r.status === "planned") && (!r.start_date || String(r.start_date) >= today))
    .sort((a, b) => (a.start_date ? (b.start_date ? String(a.start_date).localeCompare(String(b.start_date)) : -1) : b.start_date ? 1 : 0))
    .map((r) => {
      const capacity = num(r.capacity);
      return {
        name: str(r.name),
        startDate: str(r.start_date),
        schedule: str(r.schedule),
        seatsTotal: capacity,
        seatsLeft: capacity == null ? null : Math.max(0, capacity - (num(r.seats_taken) ?? 0)),
        open: r.status === "open",
        bootcamp: str(r.bootcamp),
        programme: str(r.programme),
        feeNaira: num(r.fee_naira),
        format: (str(r.format) as DeliveryFormat | null) ?? null,
        instructor: visibleName(r.instructor),
      };
    });
}

/* ------------------------------ programmes ------------------------------ */

const qualificationType = (v: unknown): QualificationType =>
  v === "nd" || v === "professional_certificate" ? v : "skills";

const seedProgrammesFull = (): Programme[] =>
  seedProgrammes.map((p) => {
    const d = programmeDetail[p.slug as keyof typeof programmeDetail];
    return { ...p, overview: d?.overview, approach: d?.approach, secondImage: d?.secondImage, bootcampTrack: d?.bootcampTrack };
  });

const toProgramme = (r: Row, next: UpcomingCohort | undefined): Programme => ({
  slug: String(r.slug),
  title: String(r.title),
  shortTitle: String(r.short_title),
  summary: String(r.summary),
  image: str(r.image) ?? "/images/placeholder/robot-competition.jpg",
  highlights: list(r.highlights),
  topics: list(r.topics),
  proposedQualificationFocus: str(r.proposed_qualification_focus),
  accreditation: {
    status: (r.accreditation_status as Programme["accreditation"]["status"]) ?? "none",
    managementAuthorized: Boolean(r.management_authorized),
    evidenceOnFile: Boolean(r.evidence_on_file),
    approvedTitle: str(r.approved_title),
    nsqLevel: str(r.nsq_level),
    awardingBody: str(r.awarding_body),
    qualityAssuranceBody: str(r.quality_assurance_body),
    wording: str(r.accreditation_wording),
  },
  qualificationType: qualificationType(r.qualification_type),
  deliveryFormat: str(r.delivery_format),
  fees: str(r.fees),
  duration: str(r.duration),
  admissionRequirements: str(r.admission_requirements),
  assessment: str(r.assessment),
  certification: str(r.certification),
  overview: str(r.overview),
  approach: str(r.approach),
  secondImage: str(r.second_image),
  bootcampTrack: str(r.bootcamp_track),
  nextIntake: next ? (next.startDate ? shortDate(next.startDate) : next.name) : null,
});

export async function getProgrammes(): Promise<Programme[]> {
  "use cache";
  cacheTag("programmes");
  cacheTag("cohorts");
  const [rows, cohorts] = await Promise.all([select("programmes", "*", ["sort", "title"]), upcomingCohorts()]);
  lifetime(rows, cohorts);
  if (!rows) return seedProgrammesFull();
  return rows.filter((r) => r.published).map((r) => toProgramme(r, cohorts?.find((c) => c.programme === r.slug)));
}

export async function getProgramme(slug: string) {
  return (await getProgrammes()).find((p) => p.slug === slug) ?? null;
}

/* ------------------------------ bootcamps ------------------------------ */

export async function getBootcampCategories(): Promise<BootcampCategory[]> {
  "use cache";
  cacheTag("bootcamps");
  const rows = await select("bootcamp_categories", "*", ["sort", "title"]);
  lifetime(rows);
  if (!rows) return seedCategories;
  return rows
    .filter((r) => r.published)
    .map((r) => ({ slug: String(r.slug), title: String(r.title), shortTitle: String(r.short_title), summary: String(r.summary ?? "") }));
}

const toBootcamp = (r: Row, next: UpcomingCohort | undefined): Bootcamp => ({
  slug: String(r.slug),
  title: String(r.title),
  category: String(r.category),
  summary: String(r.summary),
  audience: str(r.audience),
  outcomes: list(r.outcomes),
  duration: str(r.duration),
  format: next?.format ?? (str(r.format) as DeliveryFormat | null) ?? null,
  instructor: next?.instructor ?? visibleName(r.instructor),
  // What the next cohort costs (a cohort can override the standard fee).
  feeNaira: next?.feeNaira ?? num(r.fee_naira),
  featured: Boolean(r.featured),
  nextCohort: next
    ? { name: next.name, startDate: next.startDate, schedule: next.schedule, seatsTotal: next.seatsTotal, seatsLeft: next.seatsLeft, open: next.open }
    : null,
});

export async function getBootcamps(): Promise<Bootcamp[]> {
  "use cache";
  cacheTag("bootcamps");
  cacheTag("instructors");
  cacheTag("cohorts");
  const [rows, cohorts] = await Promise.all([select("bootcamps", "*, instructor:instructors(name, published)", ["sort", "title"]), upcomingCohorts()]);
  lifetime(rows, cohorts);
  if (!rows) return seedBootcamps;
  return rows.filter((r) => r.published).map((r) => toBootcamp(r, cohorts?.find((c) => c.bootcamp === r.slug)));
}

export async function getBootcamp(slug: string) {
  return (await getBootcamps()).find((b) => b.slug === slug) ?? null;
}

/* ------------------------------ people ------------------------------ */

export async function getInstructors(): Promise<Instructor[]> {
  "use cache";
  cacheTag("instructors");
  const rows = await select("instructors", "*", ["sort", "name"]);
  lifetime(rows);
  if (!rows) return [];
  return rows
    .filter((r) => r.published)
    .map((r) => ({
      id: String(r.id),
      name: String(r.name),
      title: str(r.title),
      bio: str(r.bio),
      photo: str(r.photo),
      qualifications: str(r.qualifications),
      expertise: list(r.expertise),
    }));
}

export async function getTestimonials(): Promise<Testimonial[]> {
  "use cache";
  cacheTag("testimonials");
  const rows = await select("testimonials", "*", ["sort", "-created_at"]);
  lifetime(rows);
  if (!rows) return [];
  return rows
    .filter((r) => r.published)
    .map((r) => ({ name: String(r.name), role: str(r.role), quote: String(r.quote), photo: str(r.photo) }));
}

/* ------------------------------ Digital Hub & Boutique ------------------------------ */

export async function getHubServices(): Promise<HubService[]> {
  "use cache";
  cacheTag("hub");
  const rows = await select("hub_services", "*", ["sort", "title"]);
  lifetime(rows);
  if (!rows) return seedHubServices;
  return rows
    .filter((r) => r.published)
    .map((r) => ({
      title: String(r.title),
      group: (str(r.service_group) as HubServiceGroup | null) ?? "support",
      description: str(r.description),
      priceNaira: num(r.price_naira),
      priceNote: str(r.price_note),
    }));
}

export async function getProductCategories(): Promise<ProductCategory[]> {
  "use cache";
  cacheTag("products");
  const rows = await select("product_categories", "*", ["sort", "title"]);
  lifetime(rows);
  if (!rows) return seedProductCategories;
  return rows
    .filter((r) => r.published)
    .map((r) => ({ slug: String(r.slug), title: String(r.title), image: str(r.image), supports: str(r.supports) }));
}

export async function getProducts(): Promise<Product[]> {
  "use cache";
  cacheTag("products");
  const rows = await select("products", "id, name, category, description, image, price_naira, in_stock, published", ["sort", "name"]);
  lifetime(rows);
  if (!rows) return [];
  return rows
    .filter((r) => r.published)
    .map((r) => ({
      slug: String(r.id),
      name: String(r.name),
      category: String(r.category),
      description: str(r.description),
      image: str(r.image),
      priceNaira: num(r.price_naira),
      inStock: typeof r.in_stock === "boolean" ? r.in_stock : null,
    }));
}

/* ------------------------------ news, events, projects ------------------------------ */

const toPost = (r: Row): Post => ({
  slug: String(r.slug),
  kind: (str(r.kind) as PostKind | null) ?? "news",
  title: String(r.title),
  excerpt: str(r.excerpt),
  body: str(r.body),
  image: str(r.image),
  eventDate: str(r.event_date),
  eventLocation: str(r.event_location),
  publishedAt: String(r.published_on ?? String(r.created_at ?? "").slice(0, 10)),
});

export async function getPosts(): Promise<Post[]> {
  "use cache";
  cacheTag("posts");
  const rows = await select("posts", "*", ["-published_on", "-created_at"]);
  lifetime(rows);
  return rows ? rows.filter((r) => r.published).map(toPost) : [];
}

export async function getPost(slug: string) {
  return (await getPosts()).find((p) => p.slug === slug) ?? null;
}

const toProject = (r: Row): Project => ({
  slug: String(r.slug),
  title: String(r.title),
  category: (str(r.category) as ProjectCategory | null) ?? "software",
  summary: str(r.summary),
  learners: str(r.learners),
  problem: str(r.problem),
  design: str(r.design),
  build: str(r.build),
  test: str(r.test),
  result: str(r.result),
  image: str(r.image),
  gallery: list(r.gallery),
  videoUrl: str(r.video_url),
});

export async function getProjects(): Promise<Project[]> {
  "use cache";
  cacheTag("projects");
  const rows = await select("projects", "*", ["sort", "-created_at"]);
  lifetime(rows);
  return rows ? rows.filter((r) => r.published).map(toProject) : [];
}

export async function getProject(slug: string) {
  return (await getProjects()).find((p) => p.slug === slug) ?? null;
}

/* ------------------------------ FAQs ------------------------------ */

export type FaqTopic = "programmes" | "bootcamps" | "corporate" | "admissions" | "hub";

const seedFaqs: Record<FaqTopic, { q: string; a: string }[]> = {
  programmes: programmeFaqs,
  bootcamps: bootcampFaqs,
  corporate: corporateFaqs,
  admissions: admissionsFaqs,
  hub: hubFaqs,
};

async function allFaqs(): Promise<Row[] | null> {
  "use cache";
  cacheTag("faqs");
  const rows = await select("faqs", "topic, question, answer, sort, published", ["sort"]);
  lifetime(rows);
  return rows;
}

/** The FAQ list for a page (edited under Website → FAQs). */
export async function getFaqs(topic: FaqTopic): Promise<{ q: string; a: string }[]> {
  const rows = await allFaqs();
  if (!rows) return seedFaqs[topic];
  return rows.filter((r) => r.published && r.topic === topic).map((r) => ({ q: String(r.question), a: String(r.answer) }));
}

/* ------------------------------ settings ------------------------------ */

export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag("settings");
  const rows = await select("site_settings", "*", []);
  lifetime(rows);
  const r = rows?.[0];
  if (!r) return { contact: { ...site.contact }, social: { ...site.social }, announcement: null, portalUrl: null, facilityPhotos: [] };
  const until = str(r.announcement_until);
  const text = str(r.announcement_text);
  return {
    contact: {
      phone: str(r.phone),
      whatsapp: str(r.whatsapp),
      email: str(r.email),
      address: str(r.address),
      hours: str(r.hours),
      mapUrl: str(r.map_url),
    },
    social: {
      facebook: str(r.facebook),
      instagram: str(r.instagram),
      x: str(r.x),
      linkedin: str(r.linkedin),
      youtube: str(r.youtube),
      tiktok: str(r.tiktok),
    },
    announcement: r.announcement_on && text && (!until || until >= todayISO()) ? { text, link: str(r.announcement_link) } : null,
    portalUrl: str(r.portal_url),
    facilityPhotos: list(r.facility_photos),
  };
}

/* ------------------------------ certificates ------------------------------ */

export type VerifiedCertificate = {
  code: string;
  learnerName: string;
  courseTitle: string;
  cohortName: string | null;
  issuedOn: string;
  status: "valid" | "revoked";
};

/** Looks up one certificate by its code for the public /verify page (nothing else is exposed). */
export async function verifyCertificate(code: string): Promise<VerifiedCertificate | null | "unavailable"> {
  "use cache";
  cacheTag("certificates");
  const supabase = supabasePublic();
  if (!supabase) {
    cacheLife("minutes");
    return "unavailable";
  }
  const { data, error } = await supabase.rpc("verify_certificate", { p_code: code });
  if (error) {
    cacheLife("minutes");
    return "unavailable";
  }
  cacheLife("hours");
  const row = (Array.isArray(data) ? data[0] : null) as Row | null;
  if (!row) return null;
  return {
    code: String(row.code),
    learnerName: String(row.learner_name),
    courseTitle: String(row.course_title),
    cohortName: str(row.cohort_name),
    issuedOn: String(row.issued_on),
    status: row.status === "revoked" ? "revoked" : "valid",
  };
}
