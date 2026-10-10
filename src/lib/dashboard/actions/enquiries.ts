"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { requireAccess, requireStaff } from "@/lib/auth";
import { canView, isArea } from "@/lib/access";
import { supabaseServer } from "@/lib/supabase/server";
import { enquiryStatusOptions, enquiryTypeOptions, sourceOptions } from "../options";
import { EMAIL, isDate } from "../parse";
import { done, fail, friendly, typed, type FormState } from "../form-state";

const statuses = enquiryStatusOptions.map((o) => o.value);
const text = (fd: FormData, name: string) => String(fd.get(name) ?? "").trim();

/** Status, who's handling it and when to follow up. */
export async function updateEnquiry(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireAccess("enquiries", "edit");
  const status = text(fd, "status");
  const followUp = text(fd, "follow_up_on");
  const assigned = text(fd, "assigned_to");
  if (!statuses.includes(status)) return fail("Choose a status.", { status: "Choose a status" }, typed(fd));
  if (followUp && !isDate(followUp)) return fail("Pick a valid follow-up date.", { follow_up_on: "Pick a valid date" }, typed(fd));

  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from("enquiries")
    .update({ status, assigned_to: assigned || null, follow_up_on: followUp || null })
    .eq("id", id)
    .select("id");
  if (error) return fail(friendly(error), undefined, typed(fd));
  if (!data?.length) return fail("This enquiry no longer exists.");

  const note = text(fd, "note");
  if (note) {
    const { error: noteError } = await supabase
      .from("activity")
      .insert({ area: "enquiries", entity: "enquiries", entity_id: id, action: "note", note: note.slice(0, 4000) });
    if (noteError) return fail(`Saved, but the note wasn't added: ${friendly(noteError)}`);
  }
  refresh();
  return done("Saved.");
}

// Records that can carry notes, and the permission area that guards them.
const noteTargets: Record<string, string> = {
  enquiries: "enquiries",
  learners: "learners",
  enrolments: "learners",
  cohorts: "cohorts",
  payments: "fees",
  certificates: "certificates",
  tasks: "tasks",
};

/** A note on any record's timeline ("Called, will visit on Monday"). */
export async function addNote(entity: string, entityId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const staff = await requireStaff();
  const area = noteTargets[entity];
  if (!area || (area !== "tasks" && (!isArea(area) || !canView(staff.access, area)))) return fail("Notes can't be added here.");
  const note = text(fd, "note");
  if (!note) return fail("Write a note first.", { note: "Write a note first" });
  if (note.length > 4000) return fail("Keep notes under 4,000 characters.", { note: "Too long" }, typed(fd));
  const supabase = await supabaseServer();
  const { error } = await supabase.from("activity").insert({ area, entity, entity_id: entityId, action: "note", note });
  if (error) return fail(friendly(error), undefined, typed(fd));
  refresh();
  return done("Note added.");
}

export async function deleteNote(id: number): Promise<FormState> {
  await requireStaff();
  const supabase = await supabaseServer();
  const { data, error } = await supabase.from("activity").delete().eq("id", id).eq("action", "note").select("id");
  if (error) return fail(friendly(error));
  if (!data?.length) return fail("Only the author or an administrator can delete a note.");
  refresh();
  return done("Note deleted.");
}

/**
 * Turns an enquiry into a learner record (name, phone, email and education
 * copied across) and opens it, ready to enrol on a cohort.
 */
export async function convertToLearner(enquiryId: string): Promise<FormState> {
  await requireAccess("learners", "edit");
  const supabase = await supabaseServer();
  const { data: existing } = await supabase.from("learners").select("id").eq("enquiry_id", enquiryId).limit(1).maybeSingle();
  if (existing) redirect(`/dashboard/learners/${existing.id}`);

  const { data: e, error } = await supabase.from("enquiries").select("full_name, phone, email, details, status").eq("id", enquiryId).maybeSingle();
  if (error) return fail(friendly(error));
  if (!e) return fail("This enquiry no longer exists.");
  const details = (e.details ?? {}) as Record<string, unknown>;

  const { data: learner, error: insertError } = await supabase
    .from("learners")
    .insert({
      full_name: e.full_name,
      phone: e.phone,
      email: e.email,
      education: typeof details.education === "string" ? details.education : null,
      enquiry_id: enquiryId,
    })
    .select("id")
    .single();
  if (insertError) return fail(friendly(insertError));
  if (e.status === "new" || e.status === "contacted") {
    await supabase.from("enquiries").update({ status: "in_progress" }).eq("id", enquiryId);
  }
  redirect(`/dashboard/learners/${learner.id}?saved=${encodeURIComponent(e.full_name)}`);
}

export async function deleteEnquiry(id: string): Promise<FormState> {
  await requireAccess("enquiries", "edit");
  const supabase = await supabaseServer();
  const { data, error } = await supabase.from("enquiries").delete().eq("id", id).select("id");
  if (error) return fail(friendly(error));
  if (!data?.length) return fail("Your role doesn't allow deleting enquiries.");
  redirect("/dashboard/enquiries?deleted=1");
}

/** Bulk: assign to me, change status, or delete (spam). */
export async function bulkEnquiries(_prev: FormState, fd: FormData): Promise<FormState> {
  const staff = await requireAccess("enquiries", "edit");
  const ids = [...new Set(fd.getAll("ids").map(String))].filter(Boolean).slice(0, 500);
  const op = text(fd, "op");
  if (!ids.length) return fail("Tick at least one enquiry first.");
  const supabase = await supabaseServer();
  const noun = ids.length === 1 ? "enquiry" : "enquiries";

  if (op === "delete") {
    const { data, error } = await supabase.from("enquiries").delete().in("id", ids).select("id");
    if (error) return fail(friendly(error));
    refresh();
    return done(`Deleted ${data?.length ?? 0} ${noun}.`);
  }
  let patch: Record<string, unknown> | null = null;
  if (op === "assign_me") patch = { assigned_to: staff.id };
  if (op === "unassign") patch = { assigned_to: null };
  if (op.startsWith("status:") && statuses.includes(op.slice(7))) patch = { status: op.slice(7) };
  if (!patch) return fail("Choose what to do with the ticked enquiries.");
  const { data, error } = await supabase.from("enquiries").update(patch).in("id", ids).select("id");
  if (error) return fail(friendly(error));
  refresh();
  return done(`Updated ${data?.length ?? 0} ${noun}.`);
}

/** An enquiry taken by phone, WhatsApp or at the front desk. */
export async function logEnquiry(_prev: FormState, fd: FormData): Promise<FormState> {
  const staff = await requireAccess("enquiries", "edit");
  const errors: Record<string, string> = {};
  const fullName = text(fd, "full_name");
  const phone = text(fd, "phone");
  const email = text(fd, "email");
  const type = text(fd, "type");
  const source = text(fd, "source");
  const message = text(fd, "message");
  if (fullName.length < 2) errors.full_name = "Enter their name";
  if (!/^[+\d\s()-]{7,30}$/.test(phone)) errors.phone = "Enter a phone number";
  if (email && !EMAIL.test(email)) errors.email = "Enter a valid email address";
  if (!enquiryTypeOptions.some((o) => o.value === type)) errors.type = "Choose what it's about";
  if (!sourceOptions.some((o) => o.value === source && o.staff)) errors.source = "Choose how they got in touch";
  if (message.length > 2000) errors.message = "Keep it under 2,000 characters";
  if (Object.keys(errors).length) return fail("Please check the highlighted fields.", errors, typed(fd));

  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from("enquiries")
    .insert({
      type,
      full_name: fullName,
      phone,
      email: email || null,
      message: message || null,
      source,
      consent: true,
      status: "contacted",
      assigned_to: staff.id,
    })
    .select("id")
    .single();
  if (error) return fail(friendly(error), undefined, typed(fd));
  redirect(`/dashboard/enquiries/${data.id}`);
}
