import "server-only";
import type { supabaseAdmin } from "@/lib/supabase/admin";

type AdminClient = NonNullable<ReturnType<typeof supabaseAdmin>>;

/** Finds a sign-in account by email (pages through the project's users). */
export async function findAuthUser(admin: AdminClient, email: string) {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) return null;
    const hit = data.users.find((u) => u.email?.toLowerCase() === email);
    if (hit) return hit;
    if (data.users.length < 200) return null;
  }
  return null;
}
