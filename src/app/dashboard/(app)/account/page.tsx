import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { AREAS, canEdit, canView } from "@/lib/access";
import { supabaseServer } from "@/lib/supabase/server";
import { changePassword, updateMyName } from "@/lib/dashboard/actions/auth";
import { NameForm, PasswordForm } from "@/components/dashboard/forms";
import { PageHead } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "My account" };

export default async function AccountPage() {
  const me = await requireStaff();
  const supabase = await supabaseServer();
  const { data: areas } = await supabase.from("access_areas").select("key, label").order("sort");
  const labelFor = (key: string) => areas?.find((a) => a.key === key)?.label ?? key;
  const editAreas = AREAS.filter((a) => canEdit(me.access, a)).map(labelFor);
  const viewAreas = AREAS.filter((a) => canView(me.access, a) && !canEdit(me.access, a)).map(labelFor);

  return (
    <>
      <PageHead title="My account" lead={me.email} />
      <section className="dcard">
        <h2 className="dcard__title">Your role: {me.roleLabel}</h2>
        {me.isAdmin ? (
          <p>You can see and change everything, and manage the team, roles and settings.</p>
        ) : (
          <dl className="ddl">
            <dt>You can change</dt>
            <dd>{editAreas.length ? editAreas.join(", ") : "Nothing yet"}</dd>
            {viewAreas.length > 0 && (
              <>
                <dt>You can view</dt>
                <dd>{viewAreas.join(", ")}</dd>
              </>
            )}
            <dt>Everyone</dt>
            <dd>The team&apos;s task list, and uploading photos in forms.</dd>
          </dl>
        )}
      </section>
      <section className="dcard">
        <h2 className="dcard__title">Your name</h2>
        <NameForm action={updateMyName} name={me.name ?? ""} />
      </section>
      <section className="dcard">
        <h2 className="dcard__title">Change password</h2>
        <PasswordForm action={changePassword} />
        <p className="dfield__help" style={{ marginTop: 10 }}>
          Forgotten passwords are reset by an administrator under Team.
        </p>
      </section>
    </>
  );
}
