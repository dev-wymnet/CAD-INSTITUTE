"use server";

import { z } from "zod";
import { supabasePublic } from "@/lib/supabase/public";
import { enquiryInterests, PROGRAMME_INTEREST, submittedValues, type EnquiryInterest, type EnquiryState } from "@/lib/enquiry";

const interestKeys = Object.keys(enquiryInterests) as [EnquiryInterest, ...EnquiryInterest[]];

// An enquiry type, or "programme:<title>" for a named programme (saved as a programme enquiry).
const interest = z.union(
  [
    z.enum(interestKeys),
    z
      .string()
      .trim()
      .startsWith(PROGRAMME_INTEREST)
      .refine((v) => v.length > PROGRAMME_INTEREST.length && v.length <= PROGRAMME_INTEREST.length + 160),
  ],
  { error: "Please choose what you'd like details about" },
);

const schema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name").max(120),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a phone or WhatsApp number")
    .max(30)
    .regex(/^[+\d\s()-]+$/, "Use digits, spaces and + only"),
  email: z.union([z.literal(""), z.email("Please enter a valid email address")]),
  interest,
  message: z.string().trim().max(2000),
  consent: z.literal("on", { error: "Please agree so we can contact you" }),
});

export async function submitEnquiry(_prev: EnquiryState, formData: FormData): Promise<EnquiryState> {
  // Honeypot: real visitors never see or fill this field.
  if (formData.get("website")) return { status: "success", message: "Thank you! We'll be in touch shortly." };
  const values = submittedValues(formData);

  const parsed = schema.safeParse({
    fullName: formData.get("fullName") ?? "",
    phone: formData.get("phone") ?? "",
    email: formData.get("email") ?? "",
    interest: formData.get("interest") ?? "",
    message: formData.get("message") ?? "",
    consent: formData.get("consent") ?? "",
  });

  if (!parsed.success) {
    const fieldErrors: Partial<Record<string, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0]);
      fieldErrors[key] ??= issue.message;
    }
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors, values };
  }

  const supabase = supabasePublic();
  if (!supabase) {
    return {
      status: "error",
      message: "Online enquiries aren't connected yet. Please reach us on WhatsApp or by phone for now.",
      values,
    };
  }

  const d = parsed.data;
  const programme = d.interest.startsWith(PROGRAMME_INTEREST) ? d.interest.slice(PROGRAMME_INTEREST.length) : null;
  const source = formData.get("source") === "contact" ? "contact" : "homepage";
  const { error } = await supabase.from("enquiries").insert({
    type: programme ? "nsq_programme" : d.interest,
    full_name: d.fullName,
    phone: d.phone,
    email: d.email || null,
    message: d.message || null,
    details: programme ? { programme } : {},
    source,
    consent: true,
  });

  if (error) {
    console.error("enquiry insert failed", error.message);
    return { status: "error", message: "Sorry, we couldn't send your enquiry. Please try again or contact us on WhatsApp.", values };
  }
  return { status: "success", message: "Thank you! Your request has been received and our admissions team will send you the details shortly." };
}
