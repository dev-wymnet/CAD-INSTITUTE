import type { Metadata } from "next";
import Link from "@/components/dashboard/link";
import { requireAdmin } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { addStaff, changeStaffRole, deleteStaff, resetStaffPassword, setStaffActive } from "@/lib/dashboard/actions/team";
import { AddStaffForm, ResetPasswordForm, StaffRoleForm } from "@/components/dashboard/forms";
import { ActionButton, ConfirmButton } from "@/components/dashboard/controls";
import { Badge, PageHead, dateTime, shortDate } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const me = await requireAdmin();
  const supabase = await supabaseServer();
  const [{ data: people }, { data: roles }] = await Promise.all([
    supabase.from("profiles").select("id, email, full_name, role, active, created_at").order("active", { ascending: false }).order("full_name"),
    supabase.from("staff_roles").select("key, label, description").order("sort").order("label"),
  ]);
  const roleOptions = (roles ?? []).map((r) => ({ value: r.key, label: r.label }));

  // Last sign-in comes from the accounts service (secret key, server only).
  const lastSignIn = new Map<string, string | null>();
  const admin = supabaseAdmin();
  if (admin) {
    for (let page = 1; page <= 10; page++) {
      const { data } = await admin.auth.admin.listUsers({ page, perPage: 200 });
      for (const u of data?.users ?? []) lastSignIn.set(u.id, u.last_sign_in_at ?? null);
      if (!data || data.users.length < 200) break;
    }
  }

  return (
    <>
      <PageHead
        title="Team"
        lead={
          <>
            Who can sign in to this dashboard and what their role is. What each role can do is set in{" "}
            <Link href="/dashboard/roles">Roles &amp; permissions</Link>.
          </>
        }
      />

      <section className="dcard">
        <h2 className="dcard__title">Staff</h2>
        <div className="dtable-wrap dtable-wrap--flat">
          <table className="dtable">
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th className="dtable-hide-sm">Set a new password</th>
                <th className="dtable__actions">
                  <span className="sr-only">Access</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {(people ?? []).map((s) => {
                const seen = lastSignIn.get(s.id);
                return (
                  <tr key={s.id} className={s.active ? undefined : "is-muted"}>
                    <td>
                      <span className="dtable__main">{s.full_name ?? s.email}</span>
                      {s.id === me.id && <Badge>You</Badge>}
                      {!s.active && <Badge tone="muted">Deactivated</Badge>}
                      <span className="dtable__sub">
                        {s.email} · added {shortDate(s.created_at)} · {seen ? `last signed in ${dateTime(seen)}` : "never signed in"}
                      </span>
                    </td>
                    <td>
                      <StaffRoleForm action={changeStaffRole.bind(null, s.id)} role={s.role} roles={roleOptions} />
                    </td>
                    <td className="dtable-hide-sm">
                      <ResetPasswordForm action={resetStaffPassword.bind(null, s.id)} />
                    </td>
                    <td className="dtable__actions">
                      {s.id !== me.id &&
                        (s.active ? (
                          <ConfirmButton action={setStaffActive.bind(null, s.id, false)} confirm={`Deactivate ${s.full_name ?? s.email}? They won't be able to sign in. Their name stays on the records they worked on.`}>
                            Deactivate
                          </ConfirmButton>
                        ) : (
                          <ActionButton action={setStaffActive.bind(null, s.id, true)}>Reactivate</ActionButton>
                        ))}
                      {s.id !== me.id && !seen && (
                        <ConfirmButton action={deleteStaff.bind(null, s.id)} confirm={`Delete ${s.email}'s account? Use this for mistakes, like a mistyped email.`} className="dbtn dbtn--ghost dbtn--sm">
                          Delete
                        </ConfirmButton>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="dcard">
        <h2 className="dcard__title">Add a staff member</h2>
        <p className="dform__section-note">
          They sign in at <strong>/dashboard</strong> with this email and the temporary password, then change it under My account.
        </p>
        <AddStaffForm action={addStaff} roles={roleOptions} />
      </section>
    </>
  );
}
