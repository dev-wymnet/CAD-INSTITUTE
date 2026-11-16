import type { AreaOrEveryone } from "@/lib/access";
import {
  accreditationOptions,
  qualificationTypeOptions,
  certificateStatusOptions,
  cohortStatusOptions,
  educationOptions,
  enrolmentStatusOptions,
  faqTopicOptions,
  formatOptions,
  genderOptions,
  hubGroupOptions,
  paymentMethodOptions,
  postKindOptions,
  projectCategoryOptions,
  taskPriorityOptions,
  taskStatusOptions,
  type Option,
  type Tone,
} from "./options";

export type { Option } from "./options";

/*
 * Dashboard modules ("resources"). Each one is a database table described as
 * plain data: its list screen (columns, filters, search), its form (fields,
 * sections), who can use it (permission area), what to refresh on the public
 * site after a save (cache tags) and how it links to other records. The list,
 * form, export, import, search and history screens are all generated from
 * this, so adding a module is mostly adding a table and an entry below.
 * (Plain data only: it is also used by the form in the browser.)
 */

export type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "money"
  | "date"
  | "email"
  | "phone"
  | "url"
  | "select"
  | "boolean"
  | "list"
  | "image"
  | "images"
  | "video"
  | "relation"
  | "slug"
  | "evidence"
  /** A bootcamp or programme, saved to the bootcamp/programme columns (cohorts). */
  | "course"
  /** Shown but never edited (numbers the database gives out). */
  | "readonly";

export type Relation = {
  /** Table or view to choose from. */
  table: string;
  /** Column that is saved (usually id or slug). */
  value: string;
  /** Columns joined with " · " to name each choice. */
  label: string[];
  /** For long lists: a search box that matches these columns instead of a dropdown. */
  search?: string[];
  order?: { column: string; ascending?: boolean };
  /** Fixed filters, e.g. only completed enrolments. */
  where?: Record<string, string | boolean>;
  /** Fill other fields from the chosen record: { field: column }. */
  fill?: Record<string, string>;
};

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  help?: string;
  placeholder?: string;
  options?: Option[];
  relation?: Relation;
  rows?: number;
  /** Fields are grouped under these headings in the form. */
  section?: string;
  /** Only administrators can see and change it (accreditation). */
  adminOnly?: boolean;
  half?: boolean;
  /** Only shown (and saved) while another field has one of these values. */
  showIf?: { field: string; is: string[] };
  /** Set when the record is created, then fixed. (A "readonly" field with this is
   *  saved once from a pre-filled value, e.g. the page a task was created from.) */
  lockOnEdit?: boolean;
  /** Numbers may be below zero (stock counts). */
  signed?: boolean;
  /** Choosing this clears these fields (a sale is a product or a service). */
  clears?: string[];
};

export type ColumnType = "text" | "boolean" | "money" | "number" | "date" | "datetime" | "select" | "badge" | "list";

export type Column = {
  name: string;
  label: string;
  type?: ColumnType;
  options?: Option[];
  /** Badge colours by value (defaults to the shared status colours). */
  tones?: Record<string, Tone>;
  /** A second, smaller line under the value (another column). */
  sub?: string;
  /** Shown as "value / other column", e.g. enrolled / seats. */
  of?: string;
  /** Hidden from people without access to this area (e.g. money). */
  needs?: AreaOrEveryone;
};

export type Filter = {
  name: string;
  label: string;
  options: Option[];
  /** Show as tabs above the list instead of a dropdown. */
  tabs?: boolean;
  /** Initial value; "a,b" matches either; "@me" is the signed-in person. */
  default?: string;
  /** Label of the "everything" choice (tabs default to "All"). */
  allLabel?: string;
};

export type Related = {
  resource: string;
  foreignKey: string;
  title: string;
  addLabel?: string;
  /** Values for the "add" form; {id} is this record's id. Defaults to { [foreignKey]: "{id}" }. */
  prefill?: Record<string, string>;
  /** Columns not worth repeating under this record (e.g. the learner's own name). */
  hide?: string[];
};

export type NavSection = "People" | "Money" | "Courses" | "Digital Hub & Boutique" | "Website";

export type Resource = {
  key: string;
  table: string;
  /** A database view with extra columns (names, totals) for lists and pages. */
  listSource?: string;
  label: string;
  singular: string;
  /** Lowercase plural for counts and messages ("3 questions"); defaults to the label. */
  plural?: string;
  description: string;
  section: NavSection | null;
  icon: string;
  area: AreaOrEveryone;
  idColumn: "slug" | "id";
  /** Field used for the record's name in lists, titles and messages. */
  titleField: string;
  /** Public page, with {slug} replaced. */
  publicPath?: string;
  /** Public-site cache tags refreshed after a change. */
  tags: string[];
  columns: Column[];
  order: { column: string; ascending?: boolean }[];
  searchColumns: string[];
  filters?: Filter[];
  /** Date column for the Today / 7 days / This month filter. */
  dateFilter?: string;
  /** Money column totalled for the rows shown (sales, payments). */
  total?: string;
  fields: Field[];
  /** Defaults for a new record ("@today" = today's date). */
  defaults?: Record<string, unknown>;
  related?: Related[];
  /** Where to go after saving: back to the list (default) or stay on the record. */
  afterSave?: "list" | "edit";
  /** Who may delete: anyone with edit access (default), only admins, or nobody. */
  deletable?: "edit" | "admin" | false;
  /** Offer "Duplicate" on the record page (copy as a new draft). */
  duplicable?: boolean;
  /** Offer CSV import on the list page. */
  importable?: boolean;
  /** Offer "Save and add another" (quick data entry). */
  addAnother?: boolean;
  /** A printable page for the record, {id} replaced. */
  print?: { path: string; label: string };
  newLabel?: string;
};

const PUBLISHED: Field = {
  name: "published",
  label: "Show on the website",
  type: "boolean",
  section: "Visibility",
  help: "Untick to hide it from the public site without deleting it.",
};
const SORT: Field = {
  name: "sort",
  label: "Display order",
  type: "number",
  section: "Visibility",
  help: "Lower numbers appear first.",
  half: true,
};
const LIVE: Column = { name: "published", label: "Live", type: "boolean" };

export const resources: Resource[] = [
  /* ------------------------------------------------------------------ People */
  {
    key: "learners",
    table: "learners",
    listSource: "learner_summary",
    label: "Learners",
    singular: "learner",
    description: "Everyone enrolled (or about to be): contact details, courses, balances and certificates.",
    section: "People",
    icon: "learners",
    area: "learners",
    idColumn: "id",
    titleField: "full_name",
    tags: [],
    columns: [
      { name: "full_name", label: "Learner", sub: "student_no" },
      { name: "phone", label: "Phone" },
      { name: "courses", label: "Courses" },
      { name: "balance_naira", label: "Owes", type: "money", needs: "fees" },
      { name: "created_at", label: "Added", type: "date" },
    ],
    order: [{ column: "created_at", ascending: false }],
    searchColumns: ["full_name", "phone", "email", "student_no"],
    fields: [
      { name: "student_no", label: "Student number", type: "readonly", help: "Given automatically when the learner is added.", half: true },
      { name: "full_name", label: "Full name", type: "text", required: true, half: true },
      { name: "phone", label: "Phone / WhatsApp", type: "phone", half: true },
      { name: "email", label: "Email", type: "email", half: true },
      { name: "gender", label: "Gender", type: "select", options: genderOptions, half: true },
      { name: "date_of_birth", label: "Date of birth", type: "date", half: true },
      { name: "education", label: "Educational background", type: "select", options: educationOptions, half: true },
      { name: "next_of_kin", label: "Next of kin / emergency contact", type: "text", placeholder: "Name and phone number", half: true },
      { name: "address", label: "Address", type: "textarea", rows: 2 },
      { name: "notes", label: "Notes", type: "textarea", rows: 3, help: "Only staff can see this." },
    ],
    related: [
      { resource: "enrolments", foreignKey: "learner_id", title: "Enrolments", addLabel: "Enrol on a cohort", hide: ["learner_name"] },
      { resource: "payments", foreignKey: "learner_id", title: "Payments", addLabel: "Record a payment", prefill: {}, hide: ["learner_name"] },
      { resource: "certificates", foreignKey: "learner_id", title: "Certificates", addLabel: "Issue a certificate", prefill: {}, hide: ["learner_name"] },
    ],
    afterSave: "edit",
    importable: true,
    newLabel: "Add learner",
  },
  {
    key: "enrolments",
    table: "enrolments",
    listSource: "enrolment_summary",
    label: "Enrolments",
    singular: "enrolment",
    description: "Who is on which cohort, their status, agreed fee and balance.",
    section: "People",
    icon: "enrolments",
    area: "learners",
    idColumn: "id",
    titleField: "learner_name",
    tags: ["cohorts"],
    columns: [
      { name: "learner_name", label: "Learner", sub: "student_no" },
      { name: "course_title", label: "Course", sub: "cohort_name" },
      { name: "status", label: "Status", type: "badge", options: enrolmentStatusOptions, tones: { completed: "good" } },
      { name: "fee_naira", label: "Fee", type: "money", needs: "fees" },
      { name: "balance_naira", label: "Balance", type: "money", needs: "fees" },
    ],
    order: [{ column: "enrolled_on", ascending: false }, { column: "created_at", ascending: false }],
    searchColumns: ["learner_name", "student_no", "course_title", "cohort_name"],
    filters: [{ name: "status", label: "Status", options: enrolmentStatusOptions, tabs: true }],
    fields: [
      {
        name: "learner_id",
        label: "Learner",
        type: "relation",
        required: true,
        relation: { table: "learners", value: "id", label: ["full_name", "student_no"], search: ["full_name", "student_no", "phone"] },
        help: "Not listed? Add them under Learners first.",
      },
      {
        name: "cohort_id",
        label: "Cohort",
        type: "relation",
        required: true,
        relation: {
          table: "cohort_summary",
          value: "id",
          label: ["course_title", "name"],
          search: ["course_title", "name"],
          order: { column: "start_date", ascending: false },
        },
        help: "Cohorts are set up under Courses → Cohorts & intakes.",
      },
      { name: "status", label: "Status", type: "select", options: enrolmentStatusOptions, required: true, half: true },
      { name: "fee_naira", label: "Agreed fee (₦)", type: "money", half: true, help: "Leave empty when enrolling to use the cohort's fee." },
      { name: "enrolled_on", label: "Enrolled on", type: "date", half: true },
      { name: "completed_on", label: "Completed on", type: "date", half: true, showIf: { field: "status", is: ["completed"] } },
      { name: "notes", label: "Notes", type: "textarea", rows: 3 },
    ],
    defaults: { status: "pending", enrolled_on: "@today" },
    related: [
      { resource: "payments", foreignKey: "enrolment_id", title: "Payments", addLabel: "Record a payment", hide: ["learner_name"] },
      { resource: "certificates", foreignKey: "enrolment_id", title: "Certificate", addLabel: "Issue the certificate", hide: ["learner_name"] },
    ],
    afterSave: "edit",
    newLabel: "Enrol a learner",
  },
  {
    key: "certificates",
    table: "certificates",
    listSource: "certificate_summary",
    label: "Certificates",
    singular: "certificate",
    description: "CAD certificates of completion. Employers can check any certificate's code on the website's Verify page.",
    section: "People",
    icon: "certificates",
    area: "certificates",
    idColumn: "id",
    titleField: "learner_name",
    tags: ["certificates"],
    columns: [
      { name: "learner_name", label: "Learner", sub: "code" },
      { name: "course_title", label: "Course", sub: "cohort_name" },
      { name: "issued_on", label: "Issued", type: "date" },
      { name: "status", label: "Status", type: "badge", options: certificateStatusOptions },
    ],
    order: [{ column: "issued_on", ascending: false }, { column: "created_at", ascending: false }],
    searchColumns: ["learner_name", "code", "course_title", "student_no"],
    filters: [{ name: "status", label: "Status", options: certificateStatusOptions }],
    fields: [
      { name: "code", label: "Certificate code", type: "readonly", help: "Given automatically and printed on the certificate for verification." },
      {
        name: "enrolment_id",
        label: "Completed enrolment",
        type: "relation",
        required: true,
        lockOnEdit: true,
        relation: {
          table: "enrolment_summary",
          value: "id",
          label: ["learner_name", "course_title", "cohort_name"],
          search: ["learner_name", "student_no", "course_title"],
          where: { status: "completed" },
        },
        help: "Only completed enrolments can get a certificate. Mark the enrolment Completed first.",
      },
      { name: "learner_name", label: "Name on the certificate", type: "text", help: "Filled in from the learner record; correct the spelling here if needed." },
      { name: "course_title", label: "Course on the certificate", type: "text" },
      { name: "cohort_name", label: "Cohort", type: "text", half: true },
      { name: "issued_on", label: "Issue date", type: "date", half: true },
      { name: "status", label: "Status", type: "select", options: certificateStatusOptions, required: true, half: true },
      { name: "revoked_reason", label: "Reason for revoking", type: "text", half: true, showIf: { field: "status", is: ["revoked"] } },
    ],
    defaults: { status: "valid", issued_on: "@today" },
    print: { path: "/dashboard/print/certificate/{id}", label: "Print certificate" },
    afterSave: "edit",
    newLabel: "Issue a certificate",
  },
  {
    key: "reply-templates",
    table: "reply_templates",
    label: "Reply templates",
    singular: "template",
    plural: "templates",
    description: "Ready-made WhatsApp and email replies, filled in for each person from the enquiry or learner page.",
    section: "People",
    icon: "templates",
    area: "enquiries",
    idColumn: "id",
    titleField: "title",
    tags: [],
    columns: [
      { name: "title", label: "Template" },
      { name: "body", label: "Message" },
    ],
    order: [{ column: "sort" }, { column: "title" }],
    searchColumns: ["title", "body"],
    fields: [
      { name: "title", label: "Name", type: "text", required: true, placeholder: "e.g. Next cohort details" },
      {
        name: "body",
        label: "Message",
        type: "textarea",
        rows: 7,
        required: true,
        help: "Placeholders: {first_name}, {full_name}, {interest} or {course}, {balance}, {staff_name}. Anything in [brackets] is for you to fill in before sending.",
      },
      { ...SORT, section: undefined },
    ],
    defaults: { sort: 0 },
    duplicable: true,
  },

  /* ------------------------------------------------------------------ Money */
  {
    key: "payments",
    table: "payments",
    listSource: "payment_summary",
    label: "Fees & payments",
    singular: "payment",
    plural: "payments",
    description: "Fee payments with automatic receipt numbers. Open any payment to print or share its receipt.",
    section: "Money",
    icon: "payments",
    area: "fees",
    idColumn: "id",
    titleField: "receipt_no",
    tags: [],
    columns: [
      { name: "receipt_no", label: "Receipt", sub: "recorded_by_name" },
      { name: "learner_name", label: "Learner", sub: "course_title" },
      { name: "amount_naira", label: "Amount", type: "money" },
      { name: "method", label: "Method", type: "select", options: paymentMethodOptions },
      { name: "paid_on", label: "Paid", type: "date" },
    ],
    order: [{ column: "paid_on", ascending: false }, { column: "created_at", ascending: false }],
    searchColumns: ["receipt_no", "learner_name", "student_no", "reference"],
    filters: [{ name: "method", label: "Method", options: paymentMethodOptions, allLabel: "Any method" }],
    dateFilter: "paid_on",
    total: "amount_naira",
    fields: [
      { name: "receipt_no", label: "Receipt number", type: "readonly", help: "Given automatically." },
      {
        name: "enrolment_id",
        label: "Payment for (learner and course)",
        type: "relation",
        required: true,
        relation: {
          table: "enrolment_summary",
          value: "id",
          label: ["learner_name", "course_title", "cohort_name"],
          search: ["learner_name", "student_no", "course_title"],
        },
        help: "Enrol the learner first if they aren't listed.",
      },
      { name: "amount_naira", label: "Amount (₦)", type: "money", required: true, half: true },
      { name: "paid_on", label: "Date paid", type: "date", required: true, half: true },
      { name: "method", label: "Method", type: "select", options: paymentMethodOptions, required: true, half: true },
      { name: "reference", label: "Bank or POS reference", type: "text", half: true },
      { name: "note", label: "Note", type: "textarea", rows: 2 },
    ],
    defaults: { method: "transfer", paid_on: "@today" },
    print: { path: "/dashboard/print/receipt/{id}", label: "Receipt" },
    deletable: "admin",
    afterSave: "edit",
    newLabel: "Record a payment",
  },
  {
    key: "sales",
    table: "sales",
    label: "Hub & Boutique sales",
    singular: "sale",
    plural: "sales",
    description: "Walk-in services and product sales. Product sales count stock down automatically.",
    section: "Money",
    icon: "sales",
    area: "sales",
    idColumn: "id",
    titleField: "item",
    tags: ["products"],
    columns: [
      { name: "item", label: "Item", sub: "customer" },
      { name: "quantity", label: "Qty", type: "number" },
      { name: "total_naira", label: "Total", type: "money" },
      { name: "method", label: "Paid by", type: "select", options: paymentMethodOptions },
      { name: "sold_on", label: "Date", type: "date" },
    ],
    order: [{ column: "sold_on", ascending: false }, { column: "created_at", ascending: false }],
    searchColumns: ["item", "customer", "note"],
    filters: [{ name: "method", label: "Paid by", options: paymentMethodOptions, allLabel: "Any method" }],
    dateFilter: "sold_on",
    total: "total_naira",
    fields: [
      { name: "sold_on", label: "Date", type: "date", required: true, half: true },
      { name: "method", label: "Paid by", type: "select", options: paymentMethodOptions, required: true, half: true },
      {
        name: "product_id",
        label: "Product",
        type: "relation",
        relation: { table: "products", value: "id", label: ["name"], fill: { unit_price_naira: "price_naira", item: "name" } },
        clears: ["service_id"],
        half: true,
        help: "Pick a product or a service, or just type the item below.",
      },
      {
        name: "service_id",
        label: "Hub service",
        type: "relation",
        relation: { table: "hub_services", value: "id", label: ["title"], fill: { unit_price_naira: "price_naira", item: "title" } },
        clears: ["product_id"],
        half: true,
      },
      { name: "item", label: "Item", type: "text", placeholder: "e.g. Printing (black & white)", help: "Filled in from the product or service if left empty." },
      { name: "quantity", label: "Quantity", type: "number", required: true, half: true },
      { name: "unit_price_naira", label: "Price each (₦)", type: "money", half: true, help: "Filled in from the product or service if left empty." },
      { name: "customer", label: "Customer", type: "text", placeholder: "Name or phone (optional)", half: true },
      { name: "note", label: "Note", type: "text", half: true },
    ],
    defaults: { sold_on: "@today", method: "cash", quantity: 1 },
    addAnother: true,
    newLabel: "Record a sale",
  },

  /* ------------------------------------------------------------------ Courses */
  {
    key: "programmes",
    table: "programmes",
    label: "Programmes",
    singular: "programme",
    description: "The ND, the professional certificates and the skills programmes: topics, entry details, fees and accreditation wording.",
    section: "Courses",
    icon: "programmes",
    area: "courses",
    idColumn: "slug",
    titleField: "title",
    publicPath: "/programmes/{slug}",
    tags: ["programmes", "products"],
    columns: [
      { name: "title", label: "Programme" },
      { name: "qualification_type", label: "Type", type: "select", options: qualificationTypeOptions },
      { name: "duration", label: "Duration" },
      { name: "management_authorized", label: "Wording approved", type: "boolean" },
      LIVE,
    ],
    order: [{ column: "sort" }, { column: "title" }],
    searchColumns: ["title", "short_title"],
    filters: [{ name: "qualification_type", label: "Type", options: qualificationTypeOptions, tabs: true }],
    defaults: { published: true, sort: 0, accreditation_status: "none", qualification_type: "skills" },
    fields: [
      { name: "title", label: "Full title", type: "text", required: true, section: "Basics" },
      {
        name: "qualification_type",
        label: "Qualification type",
        type: "select",
        options: qualificationTypeOptions,
        required: true,
        section: "Basics",
        help: "The ND and the professional certificates are always shown apart on the website.",
      },
      { name: "short_title", label: "Short title", type: "text", required: true, section: "Basics", help: "Used in menus and cards.", half: true },
      { name: "slug", label: "Web address", type: "slug", section: "Basics", help: "Part of the page URL, e.g. robotics-embedded-systems. Set once.", half: true },
      { name: "summary", label: "Summary", type: "textarea", rows: 3, required: true, section: "Basics", help: "One or two sentences for cards and the banner." },
      { name: "overview", label: "Overview", type: "textarea", rows: 5, section: "Programme page" },
      { name: "approach", label: "How it's taught", type: "textarea", rows: 4, section: "Programme page" },
      { name: "topics", label: "Topics", type: "list", section: "Programme page", help: "One topic per line." },
      { name: "highlights", label: "Focus areas", type: "list", section: "Programme page", help: "Three short focus areas, one per line." },
      {
        name: "bootcamp_track",
        label: "Suggested bootcamp track",
        type: "relation",
        relation: { table: "bootcamp_categories", value: "slug", label: ["title"] },
        section: "Programme page",
      },
      { name: "image", label: "Banner photo", type: "image", section: "Photos" },
      { name: "second_image", label: "Second photo", type: "image", section: "Photos" },
      { name: "duration", label: "Duration", type: "text", placeholder: "e.g. 2 years", section: "Entry & certification", half: true },
      {
        name: "delivery_format",
        label: "Delivery format",
        type: "text",
        placeholder: "e.g. Full-time, on campus",
        section: "Entry & certification",
        half: true,
      },
      {
        name: "fees",
        label: "Fees",
        type: "textarea",
        rows: 2,
        section: "Entry & certification",
        help: "Only once management has confirmed them. Empty fields are left off the website.",
      },
      { name: "admission_requirements", label: "Entry requirements", type: "textarea", rows: 2, section: "Entry & certification" },
      { name: "assessment", label: "Assessment", type: "textarea", rows: 2, section: "Entry & certification" },
      { name: "certification", label: "Certification", type: "textarea", rows: 2, section: "Entry & certification" },
      {
        name: "accreditation_wording",
        label: "Accreditation wording (ND)",
        type: "text",
        adminOnly: true,
        section: "Accreditation",
        placeholder: "e.g. NBTE-accredited through our partner institution",
        help: "For the ND: the exact sentence management approves. Shown only after the box below is ticked. Professional certificates can never say NBTE.",
      },
      { name: "accreditation_status", label: "NSQ status (skills programmes)", type: "select", options: accreditationOptions, adminOnly: true, section: "Accreditation" },
      { name: "management_authorized", label: "Management has authorised publishing this wording", type: "boolean", adminOnly: true, section: "Accreditation" },
      {
        name: "proposed_qualification_focus",
        label: "Proposed qualification focus",
        type: "text",
        adminOnly: true,
        section: "Accreditation",
        placeholder: "e.g. Home Automation / IoT – NSQ Level 3",
        help: "Shown only while the status wording is authorised.",
      },
      { name: "approved_title", label: "Approved qualification title", type: "text", adminOnly: true, section: "Accreditation", help: "Exactly as in the approval documents." },
      { name: "nsq_level", label: "NSQ level", type: "text", adminOnly: true, section: "Accreditation", half: true },
      {
        name: "awarding_body",
        label: "Awarding body",
        type: "text",
        adminOnly: true,
        section: "Accreditation",
        half: true,
        help: "For the ND and certificates: shown as “Awarded by” once set.",
      },
      { name: "quality_assurance_body", label: "Quality-assurance body", type: "text", adminOnly: true, section: "Accreditation" },
      { name: "evidence_on_file", label: "Documentary evidence is on file", type: "boolean", adminOnly: true, section: "Accreditation" },
      { name: "evidence_path", label: "Evidence document", type: "evidence", adminOnly: true, section: "Accreditation", help: "PDF or image. Private: only administrators can open it." },
      SORT,
      PUBLISHED,
    ],
    related: [
      { resource: "cohorts", foreignKey: "programme", title: "Intakes", addLabel: "Add an intake", prefill: { course: "programme:{id}" } },
    ],
  },
  {
    key: "bootcamps",
    table: "bootcamps",
    label: "Bootcamps",
    singular: "bootcamp",
    description: "Short courses: what they cover, standard fee, format and instructor. Dates and seats are set per cohort.",
    section: "Courses",
    icon: "bootcamps",
    area: "courses",
    idColumn: "slug",
    titleField: "title",
    publicPath: "/bootcamps/{slug}",
    tags: ["bootcamps"],
    columns: [
      { name: "title", label: "Bootcamp" },
      { name: "category", label: "Track" },
      { name: "fee_naira", label: "Standard fee", type: "money" },
      { name: "featured", label: "Homepage", type: "boolean" },
      LIVE,
    ],
    order: [{ column: "category" }, { column: "sort" }, { column: "title" }],
    searchColumns: ["title", "category"],
    defaults: { published: true, featured: false, sort: 0 },
    fields: [
      { name: "title", label: "Title", type: "text", required: true, section: "Basics" },
      {
        name: "category",
        label: "Track",
        type: "relation",
        relation: { table: "bootcamp_categories", value: "slug", label: ["title"] },
        required: true,
        section: "Basics",
        half: true,
      },
      { name: "slug", label: "Web address", type: "slug", section: "Basics", help: "Set once, e.g. arduino-programming.", half: true },
      { name: "summary", label: "Short description", type: "textarea", rows: 3, required: true, section: "Basics" },
      { name: "audience", label: "Who it's for", type: "textarea", rows: 2, section: "Course page" },
      { name: "outcomes", label: "Learning outcomes", type: "list", section: "Course page", help: "One outcome per line." },
      { name: "fee_naira", label: "Standard fee (₦)", type: "money", section: "Fee & format", half: true, help: "Leave empty to show “To be announced”. A cohort can have its own fee." },
      { name: "format", label: "Delivery format", type: "select", options: formatOptions, section: "Fee & format", half: true },
      { name: "duration", label: "Duration", type: "text", placeholder: "e.g. 4 weeks", section: "Fee & format", half: true },
      {
        name: "instructor_id",
        label: "Instructor",
        type: "relation",
        relation: { table: "instructors", value: "id", label: ["name"] },
        section: "Fee & format",
        half: true,
      },
      { name: "featured", label: "Feature on the homepage", type: "boolean", section: "Visibility" },
      SORT,
      PUBLISHED,
    ],
    related: [{ resource: "cohorts", foreignKey: "bootcamp", title: "Cohorts", addLabel: "Add a cohort", prefill: { course: "bootcamp:{id}" } }],
    duplicable: true,
  },
  {
    key: "cohorts",
    table: "cohorts",
    listSource: "cohort_summary",
    label: "Cohorts & intakes",
    singular: "cohort",
    plural: "cohorts",
    description: "Start dates, schedules, seats and cohort fees for each bootcamp and programme. Each course page shows its next one.",
    section: "Courses",
    icon: "cohorts",
    area: "cohorts",
    idColumn: "id",
    titleField: "name",
    tags: ["cohorts"],
    columns: [
      { name: "course_title", label: "Course", sub: "name" },
      { name: "start_date", label: "Starts", type: "date" },
      { name: "status", label: "Status", type: "badge", options: cohortStatusOptions },
      { name: "enrolled", label: "Enrolled", type: "number", of: "capacity" },
      LIVE,
    ],
    order: [{ column: "start_date", ascending: false }, { column: "created_at", ascending: false }],
    searchColumns: ["name", "course_title"],
    filters: [{ name: "status", label: "Status", options: cohortStatusOptions, tabs: true }],
    fields: [
      { name: "course", label: "Course", type: "course", required: true },
      { name: "name", label: "Cohort name", type: "text", required: true, placeholder: "e.g. January 2027 (weekends)", half: true },
      {
        name: "status",
        label: "Status",
        type: "select",
        options: cohortStatusOptions,
        required: true,
        half: true,
        help: "Planned and Open cohorts that haven't started appear on the website.",
      },
      { name: "start_date", label: "Start date", type: "date", half: true },
      { name: "end_date", label: "End date", type: "date", half: true },
      { name: "schedule", label: "Schedule", type: "text", placeholder: "e.g. Saturdays, 10am–2pm" },
      { name: "format", label: "Format", type: "select", options: formatOptions, half: true, help: "Leave empty to use the course's format." },
      {
        name: "instructor_id",
        label: "Instructor",
        type: "relation",
        relation: { table: "instructors", value: "id", label: ["name"] },
        half: true,
        help: "Leave empty to use the course's instructor.",
      },
      { name: "capacity", label: "Seats", type: "number", half: true, help: "Leave empty to hide the seat count on the website." },
      { name: "fee_naira", label: "Fee for this cohort (₦)", type: "money", half: true, help: "Leave empty to use the bootcamp's standard fee." },
      { name: "notes", label: "Notes (staff only)", type: "textarea", rows: 2 },
      { ...PUBLISHED, label: "Show on the website", section: undefined },
    ],
    defaults: { status: "open", published: true },
    related: [{ resource: "enrolments", foreignKey: "cohort_id", title: "Learners on this cohort", addLabel: "Enrol a learner", hide: ["course_title"] }],
    duplicable: true,
    newLabel: "Add a cohort",
  },
  {
    key: "tracks",
    table: "bootcamp_categories",
    label: "Bootcamp tracks",
    singular: "track",
    plural: "tracks",
    description: "The groups bootcamps are listed under.",
    section: "Courses",
    icon: "tracks",
    area: "courses",
    idColumn: "slug",
    titleField: "title",
    tags: ["bootcamps", "programmes"],
    columns: [{ name: "title", label: "Track" }, { name: "short_title", label: "Short title" }, LIVE],
    order: [{ column: "sort" }, { column: "title" }],
    searchColumns: ["title"],
    defaults: { published: true, sort: 0 },
    fields: [
      { name: "title", label: "Title", type: "text", required: true, section: "Basics" },
      { name: "short_title", label: "Short title", type: "text", required: true, section: "Basics", half: true },
      { name: "slug", label: "Web address", type: "slug", section: "Basics", half: true },
      { name: "summary", label: "Summary", type: "textarea", rows: 2, section: "Basics" },
      SORT,
      PUBLISHED,
    ],
  },
  {
    key: "instructors",
    table: "instructors",
    label: "Instructors",
    singular: "instructor",
    description: "Meet the Instructors: photos, qualifications and areas of expertise (homepage and About page), plus bootcamp pages.",
    section: "Courses",
    icon: "instructors",
    area: "courses",
    idColumn: "id",
    titleField: "name",
    tags: ["instructors", "bootcamps"],
    columns: [{ name: "name", label: "Name" }, { name: "title", label: "Role" }, LIVE],
    order: [{ column: "sort" }, { column: "name" }],
    searchColumns: ["name", "title"],
    // New instructors stay hidden until management has approved their details.
    defaults: { published: false, sort: 0 },
    fields: [
      { name: "name", label: "Name", type: "text", required: true, half: true },
      { name: "title", label: "Role", type: "text", placeholder: "e.g. Computer Science lecturer", half: true },
      { name: "qualifications", label: "Qualifications", type: "text", placeholder: "e.g. B.Sc. Computer Science, CompTIA Security+" },
      { name: "expertise", label: "Areas of expertise", type: "list", help: "One per line, e.g. Software development." },
      { name: "bio", label: "Short bio", type: "textarea", rows: 4 },
      { name: "photo", label: "Photo", type: "image" },
      { ...PUBLISHED, help: "Tick once management has provided or approved these details." },
      SORT,
    ],
  },

  /* ------------------------------------------------------------------ Digital Hub & Boutique */
  {
    key: "hub-services",
    table: "hub_services",
    label: "Hub services",
    singular: "service",
    plural: "services",
    description: "Walk-in Digital Hub services and their prices.",
    section: "Digital Hub & Boutique",
    icon: "hub",
    area: "hub",
    idColumn: "id",
    titleField: "title",
    publicPath: "/digital-hub#services",
    tags: ["hub"],
    columns: [
      { name: "title", label: "Service" },
      { name: "service_group", label: "Group", type: "select", options: hubGroupOptions },
      { name: "price_naira", label: "Price", type: "money", sub: "price_note" },
      LIVE,
    ],
    order: [{ column: "sort" }, { column: "title" }],
    searchColumns: ["title"],
    filters: [{ name: "service_group", label: "Group", options: hubGroupOptions, allLabel: "All groups" }],
    defaults: { published: true, sort: 0, service_group: "support" },
    fields: [
      { name: "title", label: "Service", type: "text", required: true },
      { name: "service_group", label: "Group", type: "select", options: hubGroupOptions, required: true, half: true },
      { name: "price_naira", label: "Price (₦)", type: "money", half: true, help: "Leave empty to show “Ask at the Hub”." },
      { name: "price_note", label: "Price note", type: "text", placeholder: "e.g. per page, per hour", half: true },
      { name: "description", label: "Description", type: "textarea", rows: 2 },
      SORT,
      PUBLISHED,
    ],
    importable: true,
  },
  {
    key: "products",
    table: "products",
    label: "Products",
    singular: "product",
    description: "Tech Boutique items: picture, price and stock. A stock count goes down with each recorded sale.",
    section: "Digital Hub & Boutique",
    icon: "products",
    area: "boutique",
    idColumn: "id",
    titleField: "name",
    publicPath: "/digital-hub#boutique",
    tags: ["products"],
    columns: [
      { name: "name", label: "Product", sub: "category" },
      { name: "price_naira", label: "Price", type: "money" },
      { name: "stock_qty", label: "Stock", type: "number" },
      { name: "in_stock", label: "In stock", type: "boolean" },
      LIVE,
    ],
    order: [{ column: "category" }, { column: "sort" }, { column: "name" }],
    searchColumns: ["name", "category", "description"],
    defaults: { published: true, in_stock: true, sort: 0 },
    fields: [
      { name: "name", label: "Product name", type: "text", required: true },
      {
        name: "category",
        label: "Category",
        type: "relation",
        relation: { table: "product_categories", value: "slug", label: ["title"] },
        required: true,
        half: true,
      },
      { name: "price_naira", label: "Price (₦)", type: "money", half: true, help: "Leave empty to show “On request”." },
      {
        name: "stock_qty",
        label: "Stock count",
        type: "number",
        signed: true,
        half: true,
        help: "Optional. When set, each recorded sale counts it down and “In stock” follows it.",
      },
      { name: "in_stock", label: "In stock", type: "boolean", half: true, help: "Switch by hand when there's no stock count." },
      { name: "description", label: "Description", type: "textarea", rows: 3 },
      { name: "image", label: "Picture", type: "image" },
      SORT,
      PUBLISHED,
    ],
    duplicable: true,
    importable: true,
  },
  {
    key: "product-categories",
    table: "product_categories",
    label: "Product categories",
    singular: "category",
    plural: "categories",
    description: "Boutique categories (shown as cards until products are added).",
    section: "Digital Hub & Boutique",
    icon: "categories",
    area: "boutique",
    idColumn: "slug",
    titleField: "title",
    tags: ["products"],
    columns: [{ name: "title", label: "Category" }, { name: "supports", label: "Supports programme" }, LIVE],
    order: [{ column: "sort" }, { column: "title" }],
    searchColumns: ["title"],
    defaults: { published: true, sort: 0 },
    fields: [
      { name: "title", label: "Category", type: "text", required: true, half: true },
      { name: "slug", label: "Web address", type: "slug", half: true },
      {
        name: "supports",
        label: "Supports programme",
        type: "relation",
        relation: { table: "programmes", value: "slug", label: ["title"] },
        help: "Shows the category as a kit on that programme's page.",
      },
      { name: "image", label: "Picture", type: "image" },
      SORT,
      PUBLISHED,
    ],
  },

  /* ------------------------------------------------------------------ Website */
  {
    key: "news",
    table: "posts",
    label: "News & events",
    singular: "post",
    plural: "posts",
    description: "News, events and announcements for the News page.",
    section: "Website",
    icon: "news",
    area: "news",
    idColumn: "id",
    titleField: "title",
    publicPath: "/news/{slug}",
    tags: ["posts"],
    columns: [
      { name: "title", label: "Title" },
      { name: "kind", label: "Type", type: "select", options: postKindOptions },
      { name: "published_on", label: "Date", type: "date" },
      LIVE,
    ],
    order: [{ column: "published_on", ascending: false }, { column: "created_at", ascending: false }],
    searchColumns: ["title", "excerpt"],
    filters: [{ name: "kind", label: "Type", options: postKindOptions, allLabel: "All types" }],
    defaults: { published: false, kind: "news" },
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "kind", label: "Type", type: "select", options: postKindOptions, required: true, half: true },
      { name: "slug", label: "Web address", type: "slug", half: true, help: "Made from the title if left empty." },
      { name: "excerpt", label: "Short summary", type: "textarea", rows: 2, help: "Shown on cards." },
      { name: "body", label: "Article", type: "textarea", rows: 12, help: "Leave a blank line between paragraphs." },
      { name: "image", label: "Photo", type: "image" },
      { name: "event_date", label: "Event date", type: "date", section: "Event details", half: true, showIf: { field: "kind", is: ["event"] } },
      { name: "event_location", label: "Event location", type: "text", section: "Event details", half: true, showIf: { field: "kind", is: ["event"] } },
      { name: "published", label: "Published", type: "boolean", section: "Visibility", help: "Untick to keep it as a draft." },
      {
        name: "published_on",
        label: "Publication date",
        type: "date",
        section: "Visibility",
        half: true,
        help: "Set automatically the first time it's published; change it to back-date a post.",
      },
    ],
    duplicable: true,
  },
  {
    key: "projects",
    table: "projects",
    label: "Student projects",
    singular: "project",
    plural: "projects",
    description: "Projects Built at CAD: Problem → Design → Build → Test → Final Project. Hidden from the website until the first one is published.",
    section: "Website",
    icon: "projects",
    area: "projects",
    idColumn: "id",
    titleField: "title",
    publicPath: "/projects/{slug}",
    tags: ["projects"],
    columns: [
      { name: "title", label: "Project" },
      { name: "category", label: "Category", type: "select", options: projectCategoryOptions },
      { name: "learners", label: "Built by" },
      LIVE,
    ],
    order: [{ column: "sort" }, { column: "created_at", ascending: false }],
    searchColumns: ["title", "learners"],
    filters: [{ name: "category", label: "Category", options: projectCategoryOptions, allLabel: "All categories" }],
    defaults: { published: false, category: "software", sort: 0 },
    fields: [
      { name: "title", label: "Project title", type: "text", required: true, section: "Basics" },
      { name: "category", label: "Category", type: "select", options: projectCategoryOptions, required: true, section: "Basics", half: true },
      { name: "slug", label: "Web address", type: "slug", section: "Basics", half: true, help: "Made from the title if left empty." },
      { name: "summary", label: "Summary", type: "textarea", rows: 2, section: "Basics" },
      { name: "learners", label: "Built by", type: "text", section: "Basics", placeholder: "Learner names or cohort" },
      { name: "problem", label: "Problem", type: "textarea", rows: 3, section: "Project story" },
      { name: "design", label: "Design", type: "textarea", rows: 3, section: "Project story" },
      { name: "build", label: "Build", type: "textarea", rows: 3, section: "Project story" },
      { name: "test", label: "Test", type: "textarea", rows: 3, section: "Project story" },
      { name: "result", label: "Final project", type: "textarea", rows: 3, section: "Project story" },
      { name: "image", label: "Main photo", type: "image", section: "Photos & video" },
      { name: "gallery", label: "More photos", type: "images", section: "Photos & video" },
      { name: "video_url", label: "Demonstration video", type: "video", section: "Photos & video", help: "Upload a video or paste a YouTube link." },
      SORT,
      PUBLISHED,
    ],
  },
  {
    key: "testimonials",
    table: "testimonials",
    label: "Testimonials",
    singular: "testimonial",
    description: "Quotes from learners and partners (About and Career Support pages).",
    section: "Website",
    icon: "testimonials",
    area: "testimonials",
    idColumn: "id",
    titleField: "name",
    tags: ["testimonials"],
    columns: [{ name: "name", label: "Name" }, { name: "role", label: "Role" }, LIVE],
    order: [{ column: "sort" }, { column: "created_at", ascending: false }],
    searchColumns: ["name", "quote"],
    defaults: { published: false, sort: 0 },
    fields: [
      { name: "name", label: "Name", type: "text", required: true, half: true },
      { name: "role", label: "Role", type: "text", placeholder: "e.g. Robotics bootcamp, 2026", half: true },
      { name: "quote", label: "Quote", type: "textarea", rows: 4, required: true },
      { name: "photo", label: "Photo", type: "image" },
      SORT,
      PUBLISHED,
    ],
  },
  {
    key: "faqs",
    table: "faqs",
    label: "FAQs",
    singular: "question",
    plural: "questions",
    description: "Frequently asked questions on the programme, bootcamp, corporate training, admissions and Digital Hub pages.",
    section: "Website",
    icon: "faqs",
    area: "faqs",
    idColumn: "id",
    titleField: "question",
    tags: ["faqs"],
    columns: [
      { name: "question", label: "Question" },
      { name: "topic", label: "Shown on", type: "select", options: faqTopicOptions },
      LIVE,
    ],
    order: [{ column: "topic" }, { column: "sort" }],
    searchColumns: ["question", "answer"],
    filters: [{ name: "topic", label: "Page", options: faqTopicOptions, tabs: true }],
    defaults: { published: true, sort: 0 },
    fields: [
      { name: "topic", label: "Show on", type: "select", options: faqTopicOptions, required: true },
      { name: "question", label: "Question", type: "text", required: true },
      { name: "answer", label: "Answer", type: "textarea", rows: 4, required: true },
      SORT,
      PUBLISHED,
    ],
  },

  /* ------------------------------------------------------------------ Team */
  {
    key: "tasks",
    table: "tasks",
    listSource: "task_summary",
    label: "Tasks",
    singular: "task",
    description: "The team's shared to-do list. Give a task to someone and set a due date; it shows on their overview.",
    section: null,
    icon: "tasks",
    area: "everyone",
    idColumn: "id",
    titleField: "title",
    tags: [],
    columns: [
      { name: "title", label: "Task", sub: "assigned_name" },
      { name: "due_on", label: "Due", type: "date" },
      { name: "priority", label: "Priority", type: "badge", options: taskPriorityOptions },
      { name: "status", label: "Status", type: "badge", options: taskStatusOptions },
    ],
    order: [{ column: "due_on", ascending: true }, { column: "created_at", ascending: false }],
    searchColumns: ["title", "details"],
    filters: [
      {
        name: "status",
        label: "Status",
        options: [{ value: "todo,doing", label: "Open" }, ...taskStatusOptions],
        tabs: true,
        default: "todo,doing",
      },
      { name: "assigned_to", label: "For", options: [{ value: "@me", label: "Me" }], allLabel: "Everyone" },
    ],
    fields: [
      { name: "title", label: "Task", type: "text", required: true },
      {
        name: "assigned_to",
        label: "For",
        type: "relation",
        relation: { table: "profiles", value: "id", label: ["full_name"], where: { active: true }, order: { column: "full_name" } },
        half: true,
      },
      { name: "due_on", label: "Due", type: "date", half: true },
      { name: "priority", label: "Priority", type: "select", options: taskPriorityOptions, required: true, half: true },
      { name: "status", label: "Status", type: "select", options: taskStatusOptions, required: true, half: true },
      { name: "details", label: "Details", type: "textarea", rows: 4 },
      { name: "link", label: "About", type: "readonly", lockOnEdit: true, help: "The page this task was created from." },
    ],
    defaults: { status: "todo", priority: "normal" },
    newLabel: "Add a task",
  },
];

export const getResource = (key: string) => resources.find((r) => r.key === key) ?? null;

/** "3 questions", "1 question". */
export const nounFor = (resource: Resource, count: number) => (count === 1 ? resource.singular : (resource.plural ?? resource.label.toLowerCase()));

/** Fields that are part of the form for this person (accreditation is admin-only). */
export const formFields = (resource: Resource, isAdmin: boolean) => resource.fields.filter((f) => isAdmin || !f.adminOnly);
