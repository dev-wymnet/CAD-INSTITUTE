"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { AREAS } from "@/lib/access";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { EMAIL, slugify } from "../parse";
import { findAuthUser } from "../admin-users";
import { done, fail, friendly, typed, type FormState } from "../form-state";

const text = (fd: FormData, name: string) => String(fd.get(name) ?? "").trim();
const NO_SECRET = "The server is missing its Supabase secret key (SUPABASE_SECRET_KEY), which managing accounts needs.";

async function roleExists(role: string) {
  const supabase = await supabaseServer();
  const { data } = await supabase.from("staff_roles").select("key").eq("key", role).maybeSingle();
  return Boolean(data);
}

export async function addStaff(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const admin = supabaseAdmin();
  if (!admin) return fail(NO_SECRET);
  const name = text(fd, "name");
  const email = text(fd, "email").toLowerCase();
  const role = text(fd, "role");
  const password = String(fd.get("password") ?? "");
  const errors: Record<string, string> = {};
  if (name.length < 2 || name.length > 80) errors.name = "Enter their name";
  if (!EMAIL.test(email)) errors.email = "Enter a valid email address";
  if (!(await roleExists(role))) errors.role = "Choose a role";
  if (password.length < 10) errors.password = "Use at least 10 characters";
  if (Object.keys(errors).length) return fail("Please check the highlighted fields.", errors, typed(fd));

  const supabase = await supabaseServer();
  let userId: string;
  let created = false;
  const existing = await findAuthUser(admin, email);
  if (existing) {
    const { data: profile } = await supabase.from("profiles").select("id").eq("id", existing.id).maybeSingle();
    if (profile) return fail(`${email} is already on the team.`, { email: "Already on the team" }, typed(fd));
    // An account without dashboard access (e.g. a half-finished setup): give it access.
    const { error } = await admin.auth.admin.updateUserById(existing.id, { password, email_confirm: true, ban_duration: "none" });
    if (error) return fail(error.message, undefined, typed(fd));
    userId = existing.id;
  } else {
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } });
    if (error || !data.user) return fail(error?.message ?? "Couldn't create the account.", undefined, typed(fd));
    userId = data.user.id;
    created = true;
  }

  const { error: profileError } = await supabase.from("profiles").insert({ id: userId, email, full_name: name, role });
  if (profileError) {
    if (created) await admin.auth.admin.deleteUser(userId);
    return fail(friendly(profileError), undefined, typed(fd));
  }
  refresh();
  return done(`${name} can now sign in at /dashboard with ${email} and the temporary password you set.`);
}

export async function changeStaffRole(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const role = text(fd, "role");
  if (!(await roleExists(role))) return fail("Choose a role.");
  const supabase = await supabaseServer();
  const { error } = await supabase.from("profiles").update({ role }).eq("id", id);
  if (error) return fail(friendly(error));
  if (id === me.id && role !== "admin") redirect("/dashboard");
  refresh();
  return done("Role updated.");
}

/** Deactivate (keeps their name on records and history) or reactivate. */
export async function setStaffActive(id: string, active: boolean): Promise<FormState> {
  const me = await requireAdmin();
  if (id === me.id && !active) return fail("You can't deactivate your own account.");
  const admin = supabaseAdmin();
  if (!admin) return fail(NO_SECRET);
  const supabase = await supabaseServer();
  const { error } = await supabase.from("profiles").update({ active }).eq("id", id);
  if (error) return fail(friendly(error));
  // Also block (or unblock) signing in.
  const { error: banError } = await admin.auth.admin.updateUserById(id, { ban_duration: active ? "none" : "876000h" });
  if (banError) return fail(`Saved, but signing in couldn't be ${active ? "unblocked" : "blocked"}: ${banError.message}`);
  refresh();
  return done(active ? "Reactivated: they can sign in again." : "Deactivated: they can no longer sign in.");
}

export async function resetStaffPassword(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const password = String(fd.get("password") ?? "");
  if (password.length < 10) return fail("Use at least 10 characters.", { password: "Use at least 10 characters" });
  const admin = supabaseAdmin();
  if (!admin) return fail(NO_SECRET);
  const { error } = await admin.auth.admin.updateUserById(id, { password });
  if (error) return fail(error.message);
  return done("Password changed. Share it with them privately.");
}

/** Permanently removes an account that has never been used (e.g. a mistyped email). */
export async function deleteStaff(id: string): Promise<FormState> {
  const me = await requireAdmin();
  if (id === me.id) return fail("You can't delete your own account.");
  const admin = supabaseAdmin();
  if (!admin) return fail(NO_SECRET);
  const { data, error } = await admin.auth.admin.getUserById(id);
  if (error || !data.user) return fail("That account no longer exists.");
  if (data.user.last_sign_in_at) return fail("They have used the dashboard, so their name is on records. Deactivate them instead.");
  const { error: deleteError } = await admin.auth.admin.deleteUser(id);
  if (deleteError) return fail(deleteError.message);
  refresh();
  return done("Deleted.");
}

/* ------------------------------------------------------------------ roles */

export async function saveRole(key: string | null, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const label = text(fd, "label");
  const description = text(fd, "description");
  const errors: Record<string, string> = {};
  if (label.length < 2 || label.length > 60) errors.label = "Give the role a name (2–60 characters)";
  if (description.length > 200) errors.description = "Keep it under 200 characters";
  if (Object.keys(errors).length) return fail("Please check the highlighted fields.", errors, typed(fd));

  const supabase = await supabaseServer();
  if (key) {
    const { error } = await supabase.from("staff_roles").update({ label, description }).eq("key", key);
    if (error) return fail(friendly(error), undefined, typed(fd));
    refresh();
    return done("Role saved.");
  }
  const newKey = slugify(label).replace(/-/g, "_").replace(/^[^a-z]+/, "").slice(0, 30);
  if (!/^[a-z][a-z0-9_]{1,30}$/.test(newKey)) return fail("Use letters in the role's name.", { label: "Use letters" }, typed(fd));
  const { error } = await supabase.from("staff_roles").insert({ key: newKey, label, description, sort: 100 });
  if (error) return fail(friendly(error), error.code === "23505" ? { label: "Already exists" } : undefined, typed(fd));
  refresh();
  return done(`${label} added. Choose what it can see and change in its card below, then give it to people under Team.`);
}

export async function deleteRole(key: string): Promise<FormState> {
  await requireAdmin();
  const supabase = await supabaseServer();
  const { data, error } = await supabase.from("staff_roles").delete().eq("key", key).select("key");
  if (error) {
    return fail(error.code === "23503" ? "Some staff still have this role. Give them another role first." : friendly(error));
  }
  if (!data?.length) return fail("That role no longer exists.");
  refresh();
  return done("Role deleted.");
}

/** What a role can see and change, area by area (none / view / edit). */
export async function saveRoleAccess(role: string, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  if (role === "admin") return fail("Administrators always have full access.");
  const supabase = await supabaseServer();
  const { data: current, error: readError } = await supabase.from("role_access").select("area, level").eq("role", role);
  if (readError) return fail(friendly(readError));
  const now = new Map((current ?? []).map((r) => [r.area, r.level]));

  const upserts: { role: string; area: string; level: string }[] = [];
  const removals: string[] = [];
  for (const area of AREAS) {
    const level = text(fd, `area_${area}`);
    if (level === "view" || level === "edit") {
      if (now.get(area) !== level) upserts.push({ role, area, level });
    } else if (now.has(area)) removals.push(area);
  }
  if (upserts.length) {
    const { error } = await supabase.from("role_access").upsert(upserts, { onConflict: "role,area" });
    if (error) return fail(friendly(error));
  }
  if (removals.length) {
    const { error } = await supabase.from("role_access").delete().eq("role", role).in("area", removals);
    if (error) return fail(friendly(error));
  }
  refresh();
  return done(upserts.length || removals.length ? "Permissions saved. They apply the next time each person opens a page." : "No changes.");
}
