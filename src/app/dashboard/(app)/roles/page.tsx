import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { deleteRole, saveRole, saveRoleAccess } from "@/lib/dashboard/actions/team";
import { RoleAccessForm, RoleForm, type AreaRow } from "@/components/dashboard/forms";
import { ConfirmButton } from "@/components/dashboard/controls";
import { Badge, PageHead } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Roles & permissions" };

export default async function RolesPage() {
  await requireAdmin();
  const supabase = await supabaseServer();
  const [{ data: roles }, { data: areas }, { data: access }, { data: people }] = await Promise.all([
    supabase.from("staff_roles").select("key, label, description, built_in").order("sort").order("label"),
    supabase.from("access_areas").select("key, label, description, section").order("sort"),
    supabase.from("role_access").select("role, area, level"),
    supabase.from("profiles").select("role, active"),
  ]);
  const count = (role: string) => (people ?? []).filter((p) => p.role === role && p.active).length;
  const levelsFor = (role: string) => Object.fromEntries((access ?? []).filter((a) => a.role === role).map((a) => [a.area, a.level]));

  return (
    <>
      <PageHead
        title="Roles & permissions"
        lead="A role decides what someone can see and change. For each area choose No access, View (read only) or Edit. The database enforces the same rules, so a role can never do more than this page says."
      />

      <section className="dcard">
        <h2 className="dcard__title">Add a role</h2>
        <p className="dform__section-note">
          For example “Front desk” (enquiries and payments) or “Finance” (view fees and sales). Set its permissions after adding it, then give it to
          people under Team.
        </p>
        <RoleForm action={saveRole.bind(null, null)} submit="Add role" />
      </section>

      {(roles ?? []).map((role) => (
        <section key={role.key} id={`role-${role.key}`} className="dcard">
          <div className="dcard__head">
            <h2 className="dcard__title">
              {role.key === "admin" && <ShieldCheck aria-hidden="true" width={18} height={18} />} {role.label}{" "}
              <Badge tone="muted">
                {count(role.key)} {count(role.key) === 1 ? "person" : "people"}
              </Badge>
            </h2>
            {!role.built_in && (
              <ConfirmButton action={deleteRole.bind(null, role.key)} confirm={`Delete the ${role.label} role?`}>
                Delete role
              </ConfirmButton>
            )}
          </div>
          {role.key === "admin" ? (
            <p className="dmuted">
              Full access to everything, including the team, roles, settings, accreditation, the activity log and backups. There must always be at least
              one active administrator.
            </p>
          ) : (
            <>
              <details className="ddetails">
                <summary>Rename or describe this role</summary>
                <RoleForm action={saveRole.bind(null, role.key)} label={role.label} description={role.description} submit="Save role" />
              </details>
              <RoleAccessForm action={saveRoleAccess.bind(null, role.key)} areas={(areas ?? []) as AreaRow[]} levels={levelsFor(role.key)} />
            </>
          )}
        </section>
      ))}
    </>
  );
}
