"use server";

import { z } from "zod";
import { supabasePublic } from "@/lib/supabase/public";
import { enquiryInterests, submittedValues, type EnquiryInterest, type EnquiryState, type FormValues } from "@/lib/enquiry";

// Every form lands in the same `enquiries` table (one inbox in the dashboard);
// form-specific answers go in the `details` JSON column.

const fullName = z.string().trim().min(2, "Please enter your full name").max(120);
const phone = z
  .string()
  .trim()
  .min(7, "Please enter a phone or WhatsApp number")
  .max(30)
  .regex(/^[+\d\s()-]+$/, "Use digits, spaces and + only");
const email = z.union([z.literal(""), z.email("Please enter a valid email address")]);
const optional = (max = 200) => z.string().trim().max(max);
const required = (message: string, max = 200) => z.string().trim().min(1, message).max(max);
const consent = z.literal("on", { error: "Please agree so we can contact you" });

const get = (fd: FormData, key: string) => String(fd.get(key) ?? "");

function errorsOf(error: z.ZodError, values: FormValues): EnquiryState {
  const fieldErrors: Partial<Record<string, string>> = {};
  for (const issue of error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
  return { status: "error", message: "Please check the highlighted fields.", fieldErrors, values };
}

async function save(
  type: EnquiryInterest,
  source: string,
  base: { fullName: string; phone: string; email: string; message?: string },
  details: Record<string, unknown>,
  success: string,
  values: FormValues,
): Promise<EnquiryState> {
  const supabase = supabasePublic();
  if (!supabase) {
    return {
      status: "error",
      message: "Online forms aren't connected yet. Please reach us on WhatsApp or by phone for now.",
      values,
    };
  }
  const { error } = await supabase.from("enquiries").insert({
    type,
    full_name: base.fullName,
    phone: base.phone,
    email: base.email || null,
    message: base.message || null,
    details,
    source,
    consent: true,
  });
  if (error) {
    console.error(`${source} insert failed`, error.message);
    return { status: "error", message: "Sorry, we couldn't send this. Please try again or contact us on WhatsApp.", values };
  }
  return { status: "success", message: success };
}

const honeypot = (fd: FormData) => Boolean(fd.get("website"));

/** NSQ / skills programme application (brief §10). */
export async function submitApplication(_prev: EnquiryState, fd: FormData): Promise<EnquiryState> {
  if (honeypot(fd)) return { status: "success", message: "Thank you! We'll be in touch shortly." };
  const values = submittedValues(fd);
  const parsed = z
    .object({
      fullName,
      phone,
      email,
      programme: required("Please choose a programme"),
      education: required("Please choose your educational background"),
      schedule: required("Please choose a preferred schedule"),
      intake: required("Please choose a preferred intake"),
      referral: optional(),
      message: optional(2000),
      consent,
    })
    .safeParse(Object.fromEntries(["fullName", "phone", "email", "programme", "education", "schedule", "intake", "referral", "message", "consent"].map((k) => [k, get(fd, k)])));
  if (!parsed.success) return errorsOf(parsed.error, values);
  const { programme, education, schedule, intake, referral, ...base } = parsed.data;
  return save("nsq_programme", "apply", base, { programme, education, schedule, intake, referral }, "Thank you! Your application has been received. Our admissions team will contact you shortly.", values);
}

/** CAD Tech Bootcamp registration (brief §6, §10). */
export async function submitRegistration(_prev: EnquiryState, fd: FormData): Promise<EnquiryState> {
  if (honeypot(fd)) return { status: "success", message: "Thank you! We'll be in touch shortly." };
  const values = submittedValues(fd);
  const parsed = z
    .object({
      fullName,
      phone,
      email,
      bootcamp: required("Please choose a bootcamp"),
      format: required("Please choose a preferred format"),
      schedule: required("Please choose a preferred schedule"),
      education: required("Please choose your educational background"),
      intake: required("Please choose a preferred intake"),
      referral: optional(),
      message: optional(2000),
      consent,
    })
    .safeParse(Object.fromEntries(["fullName", "phone", "email", "bootcamp", "format", "schedule", "education", "intake", "referral", "message", "consent"].map((k) => [k, get(fd, k)])));
  if (!parsed.success) return errorsOf(parsed.error, values);
  const { bootcamp, format, schedule, education, intake, referral, ...base } = parsed.data;
  return save("bootcamp", "register", base, { bootcamp, format, schedule, education, intake, referral }, "Thank you! Your registration has been received. We'll confirm the cohort details with you shortly.", values);
}

/** Corporate & institutional training request (brief §7). */
export async function submitCorporate(_prev: EnquiryState, fd: FormData): Promise<EnquiryState> {
  if (honeypot(fd)) return { status: "success", message: "Thank you! We'll be in touch shortly." };
  const values = submittedValues(fd);
  const parsed = z
    .object({
      organisation: required("Please enter your organisation", 160),
      sector: required("Please choose a sector"),
      fullName,
      role: optional(120),
      phone,
      email: z.email("Please enter a work email address"),
      participants: required("Please choose the number of participants"),
      location: required("Please choose a training location"),
      timeline: optional(),
      message: optional(2000),
      consent,
    })
    .safeParse(Object.fromEntries(["organisation", "sector", "fullName", "role", "phone", "email", "participants", "location", "timeline", "message", "consent"].map((k) => [k, get(fd, k)])));
  if (!parsed.success) return errorsOf(parsed.error, values);
  const areas = fd.getAll("areas").map(String).slice(0, 20);
  if (areas.length === 0) {
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors: { areas: "Choose at least one training area" }, values };
  }
  const { organisation, sector, role, participants, location, timeline, ...base } = parsed.data;
  return save("corporate", "corporate-training", base, { organisation, sector, role, areas, participants, location, timeline }, "Thank you! Your request has been received. Our team will contact you to scope your training.", values);
}

/** General contact form. */
export async function submitContact(_prev: EnquiryState, fd: FormData): Promise<EnquiryState> {
  if (honeypot(fd)) return { status: "success", message: "Thank you! We'll be in touch shortly." };
  const values = submittedValues(fd);
  const topics = Object.keys(enquiryInterests) as [EnquiryInterest, ...EnquiryInterest[]];
  const parsed = z
    .object({
      fullName,
      phone,
      email,
      topic: z.enum(topics, { error: "Please choose what your message is about" }),
      message: required("Please enter a message", 2000),
      consent,
    })
    .safeParse(Object.fromEntries(["fullName", "phone", "email", "topic", "message", "consent"].map((k) => [k, get(fd, k)])));
  if (!parsed.success) return errorsOf(parsed.error, values);
  const { topic, ...base } = parsed.data;
  return save(topic, "contact", base, {}, "Thank you! Your message has been received and our team will reply shortly.", values);
}
