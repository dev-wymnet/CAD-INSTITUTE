"use server";

import { refresh } from "next/cache";
import { requireAccess, requireStaff } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { taskStatusOptions } from "../options";
import { done, fail, friendly, type FormState } from "../form-state";

export async function deleteMedia(path: string): Promise<FormState> {
  await requireAccess("media", "edit");
  const supabase = await supabaseServer();
  const { data, error } = await supabase.storage.from("media").remove([path]);
  if (error) return fail(error.message);
  if (!data?.length) return fail("Your role doesn't allow deleting files, or it was already deleted.");
  refresh();
  return done("Deleted.");
}

export async function deleteSubscriber(id: string): Promise<FormState> {
  await requireAccess("newsletter", "edit");
  const supabase = await supabaseServer();
  const { data, error } = await supabase.from("newsletter_subscribers").delete().eq("id", id).select("id");
  if (error) return fail(friendly(error));
  if (!data?.length) return fail("Your role doesn't allow removing subscribers.");
  refresh();
  return done("Removed.");
}

/** Tick a task done (or reopen it) straight from a list. */
export async function setTaskStatus(id: string, status: string): Promise<FormState> {
  await requireStaff();
  if (!taskStatusOptions.some((o) => o.value === status)) return fail("Unknown status.");
  const supabase = await supabaseServer();
  const { data, error } = await supabase.from("tasks").update({ status }).eq("id", id).select("id");
  if (error) return fail(friendly(error));
  if (!data?.length) return fail("Only the person who added the task, the person it's for, or an administrator can change it.");
  refresh();
  return done("Saved.");
}
