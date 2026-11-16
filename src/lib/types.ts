// Shapes shared by the static seed content and, later, the Supabase tables.
// Fields management can leave empty are optional/nullable on purpose: the UI
// shows neutral placeholders ("To be announced") instead of invented values.

export type AccreditationStatus = "none" | "proposed" | "in_progress" | "approved";

export type Accreditation = {
  status: AccreditationStatus;
  /** Management has authorised publishing the proposed/in-progress wording. */
  managementAuthorized: boolean;
  /** Required before "approved" wording can appear: documentary evidence on file. */
  evidenceOnFile: boolean;
  approvedTitle?: string | null;
  nsqLevel?: string | null;
  awardingBody?: string | null;
  qualityAssuranceBody?: string | null;
  /**
   * The ND's proposed accreditation sentence (e.g. "NBTE-accredited through our
   * partner institution"). Shown only once management authorises it.
   */
  wording?: string | null;
};

/** The three launch programme areas; management can add more in the dashboard. */
export type TechAreaSlug = "smart-infrastructure-iot" | "telecommunications-networks" | "robotics-embedded-systems";

/**
 * What kind of qualification a programme leads to. The ND and the professional
 * certificates are always shown apart, and certificates never carry NBTE wording.
 */
export type QualificationType = "skills" | "nd" | "professional_certificate";

export type Programme = {
  slug: string;
  title: string;
  shortTitle: string;
  summary: string;
  image: string;
  highlights: string[];
  /** e.g. "Home Automation / IoT – NSQ Level 3"; shown only when the accreditation label is publishable. */
  proposedQualificationFocus: string | null;
  topics: string[];
  accreditation: Accreditation;
  /** Defaults to "skills" (the original programme areas). */
  qualificationType?: QualificationType;
  /** e.g. "Full-time, on campus"; empty until management confirms it. */
  deliveryFormat?: string | null;
  /** Fees as management wants them shown, e.g. "₦… per session"; empty until confirmed. */
  fees?: string | null;
  duration?: string | null;
  admissionRequirements?: string | null;
  assessment?: string | null;
  certification?: string | null;
  /** Longer description and teaching approach for the programme page. */
  overview?: string | null;
  approach?: string | null;
  secondImage?: string | null;
  /** Bootcamp track suggested as a first step. */
  bootcampTrack?: string | null;
  nextIntake?: string | null;
};

export type BootcampCategorySlug = "ai-automation" | "robotics-electronics" | "iot-smart-technology" | "telecom-network" | "digital-business";

export type BootcampCategory = {
  slug: string;
  title: string;
  shortTitle: string;
  summary: string;
};

export type DeliveryFormat = "physical" | "online" | "hybrid";

/** The next scheduled run of a bootcamp (or intake of a programme), from the dashboard's Cohorts. */
export type Cohort = {
  /** e.g. "January 2027 (weekends)"; shown when there's no start date yet. */
  name?: string | null;
  startDate: string | null;
  schedule?: string | null;
  seatsTotal?: number | null;
  seatsLeft?: number | null;
  /** Open for registration (planned cohorts invite "register interest"). */
  open?: boolean;
};

export type Bootcamp = {
  slug: string;
  title: string;
  /** A bootcamp track slug (BootcampCategorySlug for the launch tracks). */
  category: string;
  summary: string;
  audience?: string | null;
  outcomes?: string[];
  duration?: string | null;
  format?: DeliveryFormat | null;
  instructor?: string | null;
  feeNaira?: number | null;
  nextCohort?: Cohort | null;
  featured?: boolean;
};

export type HubServiceGroup = "connect" | "print" | "documents" | "online" | "career" | "support";

export type HubService = {
  title: string;
  group?: HubServiceGroup;
  description?: string | null;
  priceNaira?: number | null;
  /** e.g. "per page", "per hour" */
  priceNote?: string | null;
};

export type ProductCategory = {
  slug: string;
  title: string;
  /** Card picture until individual products are listed. */
  image?: string | null;
  /** Which training area the products support, for cross-selling. */
  supports?: string | null;
};

/** A Tech Boutique item: brief §8 card of product, picture, price, availability, enquire/order. */
export type Product = {
  slug: string;
  name: string;
  category: string;
  description?: string | null;
  image?: string | null;
  priceNaira?: number | null;
  inStock?: boolean | null;
};

export type Instructor = {
  id: string;
  name: string;
  title?: string | null;
  bio?: string | null;
  photo?: string | null;
  qualifications?: string | null;
  expertise?: string[];
};

export type PostKind = "news" | "event" | "announcement";

export type Post = {
  slug: string;
  kind: PostKind;
  title: string;
  excerpt?: string | null;
  body?: string | null;
  image?: string | null;
  eventDate?: string | null;
  eventLocation?: string | null;
  publishedAt: string;
};

export type ProjectCategory = "robots" | "smart-home" | "iot" | "telecom" | "embedded" | "software" | "ai" | "cybersecurity";

/** A student project story (brief §13): Problem → Design → Build → Test → Final Project. */
export type Project = {
  slug: string;
  title: string;
  category: ProjectCategory;
  summary?: string | null;
  learners?: string | null;
  problem?: string | null;
  design?: string | null;
  build?: string | null;
  test?: string | null;
  result?: string | null;
  image?: string | null;
  gallery: string[];
  videoUrl?: string | null;
};

export type Testimonial = {
  name: string;
  role?: string | null;
  quote: string;
  photo?: string | null;
};

export type SiteSettings = {
  contact: {
    phone: string | null;
    /** International format without "+", e.g. 2348012345678 */
    whatsapp: string | null;
    email: string | null;
    address: string | null;
    hours: string | null;
    mapUrl: string | null;
  };
  social: {
    facebook: string | null;
    instagram: string | null;
    x: string | null;
    linkedin: string | null;
    youtube: string | null;
    tiktok: string | null;
  };
  /** Site-wide message from the dashboard (Settings → Announcement), when switched on. */
  announcement: { text: string; link: string | null } | null;
  /** The CAD learning portal (Control 53); the Student Login button shows only when set. */
  portalUrl: string | null;
  /** Authentic photos of the classrooms and facilities (Visit CAD Institute). */
  facilityPhotos: string[];
};

export type NavLink = { label: string; href: string; note?: string };
export type NavGroup = { title: string; links: NavLink[] };
export type NavItem = { label: string; href: string; groups?: NavGroup[] };
