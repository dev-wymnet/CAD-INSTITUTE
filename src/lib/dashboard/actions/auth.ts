"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { getSession, requireStaff } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { EMAIL } from "../parse";
import { findAuthUser } from "../admin-users";
import { done, fail, friendly, typed, type FormState } from "../form-state";

const text = (fd: FormData, name: string) => String(fd.get(name) ?? "").trim();

/** Only dashboard paths, never another site. */
const safeNext = (next: string) => (/^\/dashboard(\/|\?|$)/.test(next) && !next.includes("//") ? next : "/dashboard");

export async function signIn(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = text(fd, "email").toLowerCase();
  const password = String(fd.get("password") ?? "");
  const values = { email, next: text(fd, "next") };
  if (!email || !password) return fail("Enter your email and password.", undefined, values);
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    const banned = /banned/i.test(error?.message ?? "");
    return fail(banned ? "This account has been deactivated. Ask an administrator." : "That email and password don't match an account.", undefined, values);
  }
  const { data: profile } = await supabase.from("profiles").select("active").eq("id", data.user.id).maybeSingle();
  if (!profile || !profile.active) {
    await supabase.auth.signOut();
    return fail(
      profile ? "This account has been deactivated. Ask an administrator." : "This account doesn't have dashboard access. Ask an administrator to add you.",
      undefined,
      values,
    );
  }
  redirect(safeNext(values.next));
}

export async function signOut() {
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect("/dashboard/login");
}

export async function changePassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session) redirect("/dashboard/login");
  const password = String(fd.get("password") ?? "");
  const confirm = String(fd.get("confirm") ?? "");
  if (password.length < 10) return fail("Use at least 10 characters.", { password: "Use at least 10 characters" });
  if (password !== confirm) return fail("The two passwords don't match.", { confirm: "Doesn't match" });
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return fail(/same/i.test(error.message) ? "That's your current password. Choose a new one." : error.message);
  return done("Password changed.");
}

export async function updateMyName(_prev: FormState, fd: FormData): Promise<FormState> {
  const me = await requireStaff();
  const name = text(fd, "name");
  if (name.length < 2 || name.length > 80) return fail("Enter your name.", { name: "Enter your name" }, typed(fd));
  const supabase = await supabaseServer();
  const { error } = await supabase.from("profiles").update({ full_name: name }).eq("id", me.id);
  if (error) return fail(friendly(error), undefined, typed(fd));
  refresh();
  return done("Name saved.");
}

/** First-run only: creates the first administrator while none exists. */
export async function createFirstAdmin(_prev: FormState, fd: FormData): Promise<FormState> {
  const admin = supabaseAdmin();
  if (!admin) return fail("The server is missing its Supabase secret key (SUPABASE_SECRET_KEY).");
  const { count, error: countError } = await admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "admin");
  if (countError) return fail("The database isn't set up yet. Run supabase/setup.sql first.");
  if ((count ?? 0) > 0) redirect("/dashboard/login");

  const name = text(fd, "name");
  const email = text(fd, "email").toLowerCase();
  const password = String(fd.get("password") ?? "");
  const errors: Record<string, string> = {};
  if (name.length < 2 || name.length > 80) errors.name = "Enter your name";
  if (!EMAIL.test(email)) errors.email = "Enter a valid email address";
  if (password.length < 10) errors.password = "Use at least 10 characters";
  if (password !== String(fd.get("confirm") ?? "")) errors.confirm = "Doesn't match";
  if (Object.keys(errors).length) return fail("Please check the highlighted fields.", errors, typed(fd));

  // Reuse an existing sign-in account with this email (e.g. a half-finished setup).
  let user = await findAuthUser(admin, email);
  if (user) {
    const { error } = await admin.auth.admin.updateUserById(user.id, { password, email_confirm: true, ban_duration: "none" });
    if (error) return fail(error.message, undefined, typed(fd));
  } else {
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } });
    if (error || !data.user) return fail(error?.message ?? "Couldn't create the account.", undefined, typed(fd));
    user = data.user;
  }
  const { error: profileError } = await admin.from("profiles").upsert({ id: user.id, email, full_name: name, role: "admin", active: true });
  if (profileError) return fail(friendly(profileError), undefined, typed(fd));

  const supabase = await supabaseServer();
  const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
  if (signInError) return fail("Account created. Sign in on the login page.");
  redirect("/dashboard?welcome=1");
}
