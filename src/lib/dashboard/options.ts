// Choice lists and their badge colours, shared by dashboard forms, lists,
// filters, exports and the public site. Values match the database checks.
import { educationOptions as educationChoices } from "@/lib/form-options";

export type Option = { value: string; label: string; group?: string; data?: Record<string, unknown> };

/** Badge colour names (see .dbadge--* in dashboard.css). */
export type Tone = "new" | "info" | "progress" | "good" | "muted" | "warn" | "bad";

const opts = (pairs: [string, string][]): Option[] => pairs.map(([value, label]) => ({ value, label }));

export const labelOf = (options: Option[] | undefined, value: unknown) =>
  options?.find((o) => o.value === String(value ?? ""))?.label ?? (value == null ? "" : String(value));

export const formatOptions = opts([
  ["physical", "In person"],
  ["online", "Online"],
  ["hybrid", "Hybrid"],
]);

export const accreditationOptions = opts([
  ["none", "None (no NSQ wording shown)"],
  ["proposed", "Proposed NSQ Programme"],
  ["in_progress", "Approval/Accreditation in Progress"],
  ["approved", "Approved (needs evidence + approved title)"],
]);

export const qualificationTypeOptions = opts([
  ["nd", "National Diploma (ND)"],
  ["professional_certificate", "Professional certificate"],
  ["skills", "Skills programme"],
]);

export const hubGroupOptions = opts([
  ["connect", "Internet & workstations"],
  ["print", "Printing, copying & scanning"],
  ["documents", "Typing, formatting & lamination"],
  ["online", "Online applications & uploads"],
  ["career", "CV & passport photos"],
  ["support", "Email & computer help"],
]);

export const postKindOptions = opts([
  ["news", "News"],
  ["event", "Event"],
  ["announcement", "Announcement"],
]);

export const projectCategoryOptions = opts([
  ["software", "Apps & Software"],
  ["ai", "AI Projects"],
  ["cybersecurity", "Cybersecurity Exercises"],
  ["robots", "Student Robots"],
  ["smart-home", "Smart-Home Projects"],
  ["iot", "IoT Devices"],
  ["telecom", "Telecom & Network Projects"],
  ["embedded", "Embedded Systems"],
]);

export const faqTopicOptions = opts([
  ["programmes", "Programmes"],
  ["bootcamps", "Bootcamps"],
  ["corporate", "Corporate training"],
  ["admissions", "Admissions"],
  ["hub", "Digital Hub"],
]);

export const cohortStatusOptions = opts([
  ["planned", "Planned"],
  ["open", "Open for registration"],
  ["running", "Running"],
  ["completed", "Completed"],
  ["cancelled", "Cancelled"],
]);

export const enrolmentStatusOptions = opts([
  ["pending", "Pending"],
  ["confirmed", "Confirmed"],
  ["in_training", "In training"],
  ["completed", "Completed"],
  ["withdrawn", "Withdrawn"],
]);

export const paymentMethodOptions = opts([
  ["cash", "Cash"],
  ["transfer", "Bank transfer"],
  ["pos", "POS / card"],
  ["online", "Online payment"],
  ["other", "Other"],
]);

export const certificateStatusOptions = opts([
  ["valid", "Valid"],
  ["revoked", "Revoked"],
]);

export const taskStatusOptions = opts([
  ["todo", "To do"],
  ["doing", "In progress"],
  ["done", "Done"],
]);

export const taskPriorityOptions = opts([
  ["low", "Low"],
  ["normal", "Normal"],
  ["high", "High"],
]);

export const genderOptions = opts([
  ["female", "Female"],
  ["male", "Male"],
]);

export const educationOptions: Option[] = educationChoices.map((e) => ({ value: e, label: e }));

export const enquiryStatusOptions = opts([
  ["new", "New"],
  ["contacted", "Contacted"],
  ["in_progress", "In progress"],
  ["enrolled", "Enrolled / won"],
  ["closed", "Closed"],
]);

export const enquiryTypeOptions = opts([
  ["nsq_programme", "Programme application"],
  ["bootcamp", "Bootcamp registration"],
  ["corporate", "Corporate training"],
  ["digital_hub", "Digital Hub & Boutique"],
  ["career_support", "Career support"],
  ["general", "General enquiry"],
]);

/** Where an enquiry came from: website forms, or logged by staff. */
export const sourceOptions: (Option & { staff?: boolean })[] = [
  { value: "apply", label: "Apply page" },
  { value: "register", label: "Register page" },
  { value: "corporate-training", label: "Corporate training page" },
  { value: "contact", label: "Contact page" },
  { value: "homepage", label: "Homepage form" },
  { value: "walk-in", label: "Walk-in", staff: true },
  { value: "phone", label: "Phone call", staff: true },
  { value: "whatsapp", label: "WhatsApp", staff: true },
  { value: "social", label: "Social media", staff: true },
  { value: "event", label: "Event or school visit", staff: true },
  { value: "referral", label: "Referral", staff: true },
];

/** Labels for the answers stored with an enquiry (details column). */
export const detailLabels: Record<string, string> = {
  programme: "Programme",
  bootcamp: "Bootcamp",
  format: "Preferred format",
  schedule: "Preferred schedule",
  education: "Educational background",
  intake: "Preferred intake",
  referral: "How they heard about us",
  organisation: "Organisation",
  sector: "Sector",
  role: "Their role",
  areas: "Training areas",
  participants: "Participants",
  location: "Training location",
  timeline: "Timeline",
};

export const tones: Record<string, Tone> = {
  // enquiries
  new: "new",
  contacted: "info",
  in_progress: "progress",
  enrolled: "good",
  closed: "muted",
  // cohorts
  planned: "info",
  open: "good",
  running: "progress",
  completed: "muted",
  cancelled: "bad",
  // enrolments
  pending: "warn",
  confirmed: "info",
  in_training: "progress",
  withdrawn: "muted",
  // certificates
  valid: "good",
  revoked: "bad",
  // tasks
  todo: "new",
  doing: "progress",
  done: "muted",
  high: "bad",
  normal: "info",
  low: "muted",
};
