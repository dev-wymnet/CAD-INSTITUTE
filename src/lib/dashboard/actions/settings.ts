"use server";

import { refresh, updateTag } from "next/cache";
import { requireAccess, requireAdmin } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { EMAIL, isDate } from "../parse";
import { done, fail, friendly, typed, type FormState } from "../form-state";

const text = (fd: FormData, name: string) => String(fd.get(name) ?? "").trim();

/** Nigerian numbers typed as 080… become 23480…; spaces, + and dashes are dropped. */
const normalisePhone = (value: string) => {
  const digits = value.replace(/\D/g, "");
  if (!digits) return null;
  return digits.length === 11 && digits.startsWith("0") ? `234${digits.slice(1)}` : digits;
};

/** The facility photo gallery arrives as a JSON list of uploaded photo links. */
const photoList = (value: string): string[] => {
  try {
    const list: unknown = JSON.parse(value || "[]");
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string" && /^(https:\/\/|\/)\S+$/.test(x)).slice(0, 24) : [];
  } catch {
    return [];
  }
};

/** Contact details, facility photos, the Student Login link, social links and the site-wide announcement. */
export async function saveSiteSettings(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAccess("site", "edit");
  const errors: Record<string, string> = {};
  const whatsapp = normalisePhone(text(fd, "whatsapp"));
  if (whatsapp && !/^\d{8,15}$/.test(whatsapp)) errors.whatsapp = "Enter a full phone number, e.g. 0803 123 4567";
  const email = text(fd, "email").toLowerCase();
  if (email && !EMAIL.test(email)) errors.email = "Enter a valid email address";

  const row: Record<string, string | string[] | boolean | null> = {
    phone: text(fd, "phone") || null,
    whatsapp,
    email: email || null,
    address: text(fd, "address") || null,
    hours: text(fd, "hours") || null,
    facility_photos: photoList(text(fd, "facility_photos")),
  };
  for (const key of ["map_url", "portal_url", "facebook", "instagram", "x", "linkedin", "youtube", "tiktok"]) {
    const value = text(fd, key);
    if (value && !/^https:\/\/\S+$/.test(value)) errors[key] = "Paste the full link, starting with https://";
    row[key] = value || null;
  }

  const announcementOn = fd.get("announcement_on") === "on";
  const announcementText = text(fd, "announcement_text");
  const announcementLink = text(fd, "announcement_link");
  const announcementUntil = text(fd, "announcement_until");
  if (announcementOn && !announcementText) errors.announcement_text = "Write the announcement, or switch it off";
  if (announcementText.length > 160) errors.announcement_text = "Keep it under 160 characters";
  if (announcementLink && !/^(https:\/\/\S+|\/\S*)$/.test(announcementLink)) {
    errors.announcement_link = "Use a page on this site (e.g. /bootcamps) or a full https:// link";
  }
  if (announcementUntil && !isDate(announcementUntil)) errors.announcement_until = "Pick a valid date";
  Object.assign(row, {
    announcement_on: announcementOn,
    announcement_text: announcementText || null,
    announcement_link: announcementLink || null,
    announcement_until: announcementUntil || null,
  });
  if (Object.keys(errors).length) return fail("Please check the highlighted fields.", errors, typed(fd));

  const supabase = await supabaseServer();
  const { error } = await supabase.from("site_settings").upsert({ id: 1, ...row });
  if (error) return fail(friendly(error), undefined, typed(fd));
  updateTag("settings");
  refresh();
  return done("Saved. The website shows the changes on the next page load.");
}

/** What receipts and certificates print (administrators only). */
export async function saveOfficeSettings(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const row = {
    payment_details: text(fd, "payment_details").slice(0, 1000) || null,
    receipt_note: text(fd, "receipt_note").slice(0, 500) || null,
    certificate_signatory: text(fd, "certificate_signatory").slice(0, 120) || null,
    certificate_signatory_title: text(fd, "certificate_signatory_title").slice(0, 120) || null,
  };
  const supabase = await supabaseServer();
  const { error } = await supabase.from("office_settings").upsert({ id: 1, ...row });
  if (error) return fail(friendly(error), undefined, typed(fd));
  refresh();
  return done("Saved. New receipts and certificates use these details.");
}
