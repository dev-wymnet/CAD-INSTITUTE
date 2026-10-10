import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { canEdit, canView, fullAccess, isArea, type AccessMap, type AreaOrEveryone, type Level } from "@/lib/access";

export type Staff = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  roleLabel: string;
  isAdmin: boolean;
  active: boolean;
  access: AccessMap;
};

/**
 * The signed-in user and their staff profile (null when they have none), with
 * the permissions of their role. Cached for the request.
 */
export const getSession = cache(async () => {
  // Everything after this is per request (dashboard pages use today's date,
  // which Next.js won't allow while prerendering a page ahead of time).
  await connection();
  const supabase = await supabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  // Profile, role name and the role's permissions in one round trip.
  const { data } = await supabase
    .from("profiles")
    .select("email, full_name, role, active, staff_role:staff_roles(label, role_access(area, level))")
    .eq("id", user.id)
    .maybeSingle();
  if (!data) return { user, staff: null };

  const isAdmin = data.role === "admin";
  const roleRow = data.staff_role as unknown as { label: string; role_access: { area: string; level: string }[] | null } | null;
  let access: AccessMap = {};
  if (isAdmin) access = fullAccess;
  else if (data.active) {
    for (const r of roleRow?.role_access ?? []) if (isArea(r.area)) access[r.area] = r.level as Level;
  }

  const staff: Staff = {
    id: user.id,
    email: data.email ?? user.email ?? "",
    name: data.full_name,
    role: data.role,
    roleLabel: roleRow?.label ?? data.role,
    isAdmin: isAdmin && data.active,
    active: data.active,
    access,
  };
  return { user, staff };
});

/** Any active staff member. Use at the top of every dashboard page and action. */
export async function requireStaff(): Promise<Staff> {
  const session = await getSession();
  if (!session) redirect("/dashboard/login");
  if (!session.staff || !session.staff.active) redirect("/dashboard/no-access");
  return session.staff;
}

/** A staff member who can view (or edit) an area; others go to the overview. */
export async function requireAccess(area: AreaOrEveryone, level: Level = "view"): Promise<Staff> {
  const staff = await requireStaff();
  const ok = level === "edit" ? canEdit(staff.access, area) : canView(staff.access, area);
  if (!ok) redirect("/dashboard?denied=1");
  return staff;
}

export async function requireAdmin(): Promise<Staff> {
  const staff = await requireStaff();
  if (!staff.isAdmin) redirect("/dashboard?denied=1");
  return staff;
}
