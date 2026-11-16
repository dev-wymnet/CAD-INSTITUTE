export type FormValues = Record<string, string | string[]>;

export type EnquiryState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Partial<Record<string, string>>;
  /** What the visitor sent, returned with errors so the form can refill itself. */
  values?: FormValues;
};

/** The visitor's answers from a submitted form (honeypot and framework fields left out). */
export function submittedValues(fd: FormData): FormValues {
  const out: FormValues = {};
  for (const key of new Set(fd.keys())) {
    if (key === "website" || key.startsWith("$ACTION")) continue;
    const all = fd.getAll(key).filter((v): v is string => typeof v === "string").map((v) => v.slice(0, 2000));
    out[key] = key === "areas" ? all : (all[0] ?? "");
  }
  return out;
}

// Brief §10 enquiry types; keys match the `enquiries.type` column.
export const enquiryInterests = {
  nsq_programme: "Programmes (not sure which yet)",
  bootcamp: "Bootcamp / short course",
  corporate: "Corporate training",
  digital_hub: "Digital Hub & Tech Boutique",
  career_support: "Career support",
  general: "General enquiry",
} as const;

export type EnquiryInterest = keyof typeof enquiryInterests;

/**
 * "Request Programme Details" choices for a named programme are sent as
 * "programme:<title>"; they're saved as programme enquiries with the title in
 * the enquiry's details.
 */
export const PROGRAMME_INTEREST = "programme:";

/** How programmes are grouped in the request form. */
export const programmeGroup = (type: string | undefined) =>
  type === "nd" ? "National Diploma" : type === "professional_certificate" ? "Professional certificates" : "Skills programmes";
