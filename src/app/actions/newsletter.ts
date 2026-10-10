"use server";

import { z } from "zod";
import { supabasePublic } from "@/lib/supabase/public";
import type { EnquiryState } from "@/lib/enquiry";

const email = z.email("Please enter a valid email address");

export async function subscribeNewsletter(_prev: EnquiryState, formData: FormData): Promise<EnquiryState> {
  if (formData.get("website")) return { status: "success", message: "Thanks, you're on the list." };

  const raw = String(formData.get("email") ?? "").trim().slice(0, 200);
  const values = { email: raw };
  const parsed = email.safeParse(raw);
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message, values };

  const supabase = supabasePublic();
  if (!supabase) return { status: "error", message: "Sign-ups aren't connected yet. Please check back soon.", values };

  const { error } = await supabase.from("newsletter_subscribers").insert({ email: parsed.data, source: "footer" });
  // A repeat sign-up hits the unique constraint; treat it as success.
  if (error && error.code !== "23505") {
    console.error("newsletter insert failed", error.message);
    return { status: "error", message: "Sorry, something went wrong. Please try again.", values };
  }
  return { status: "success", message: "Thanks, you're on the list." };
}
