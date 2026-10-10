import type { PostgrestError } from "@supabase/supabase-js";
import type { Resource } from "./resources";

/** What every dashboard form action returns. */
export type FormState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string>;
  /** What was typed, sent back with errors so the form can refill itself. */
  values?: Record<string, string>;
};

export const idle: FormState = { status: "idle" };

export const fail = (message: string, fieldErrors?: Record<string, string>, values?: Record<string, string>): FormState => ({
  status: "error",
  message,
  fieldErrors,
  values,
});

export const done = (message: string): FormState => ({ status: "success", message });

/** The submitted text values (never passwords, never framework fields). */
export function typed(fd: FormData) {
  const out: Record<string, string> = {};
  for (const [key, value] of fd.entries()) {
    if (typeof value === "string" && !key.startsWith("$ACTION") && !/password|confirm/i.test(key)) out[key] = value;
  }
  return out;
}

const UPDATE_DATABASE = "The database needs an update: an administrator should run supabase/setup.sql again (see the dashboard guide).";

/** Database errors in plain English. */
export function friendly(error: PostgrestError | { code?: string; message: string; details?: string | null }, resource?: Resource | null) {
  const noun = resource?.singular ?? "record";
  const text = `${error.message} ${error.details ?? ""}`;
  switch (error.code) {
    case "23505":
      if (/learner_id, cohort_id/.test(text)) return "This learner is already enrolled on that cohort.";
      if (/enrolment_id/.test(text)) return "That enrolment already has a certificate.";
      if (/\(slug\)/.test(text)) return `That web address is already used by another ${noun}. Choose a different one.`;
      if (/\(key\)/.test(text)) return "A role with that name already exists.";
      return `That ${noun} already exists.`;
    case "23503":
      if (/still referenced|update or delete/.test(text)) {
        return `This ${noun} is linked to other records (for example enrolments, payments or products). Remove those links first, or hide it instead.`;
      }
      return "A linked record couldn't be found (it may have been deleted). Choose it again.";
    case "23514":
      if (/cohorts_one_course/.test(text)) return "Choose one course: a bootcamp or a programme.";
      if (/cohorts_dates/.test(text)) return "The end date can't be before the start date.";
      if (/sales_one_item/.test(text)) return "Choose a product or a service, not both.";
      if (/whatsapp/.test(text)) return "Enter the WhatsApp number in full, e.g. 0803 123 4567.";
      if (/slug/.test(text)) return "The web address can only use lowercase letters, numbers and hyphens.";
      if (/link/.test(text)) return "That link isn't a dashboard page.";
      return "One of the values isn't allowed. Check numbers aren't negative, and dates and lengths are sensible.";
    case "23502": {
      const column = /column "([^"]+)"/.exec(error.message)?.[1];
      const field = resource?.fields.find((f) => f.name === column);
      return field ? `${field.label.replace(/\s*\(₦\)$/, "")} is needed.` : "A required value is missing.";
    }
    case "42501":
      return /row-level security|permission denied/i.test(error.message) ? "Your role doesn't allow this change." : error.message;
    case "P0001":
      return error.message;
    case "22P02":
      return "Something in the form isn't in the right format.";
    case "22003":
      return "One of the numbers is too large.";
    case "22007":
    case "22008":
      return "One of the dates isn't valid.";
    case "PGRST116":
      return "That record no longer exists.";
    case "42P01":
    case "42703":
    case "42883":
    case "PGRST200":
    case "PGRST204":
    case "PGRST205":
      return UPDATE_DATABASE;
    default:
      return error.message;
  }
}
