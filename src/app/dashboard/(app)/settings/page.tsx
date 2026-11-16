import type { Metadata } from "next";
import { DatabaseBackup } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { canEdit, canView } from "@/lib/access";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { saveOfficeSettings, saveSiteSettings } from "@/lib/dashboard/actions/settings";
import { SCHEMA_VERSION, databaseVersion } from "@/lib/dashboard/setup-status";
import { OfficeSettingsForm, SiteSettingsForm } from "@/components/dashboard/forms";
import { Flash, PageHead } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Settings" };

const asValues = (row: Record<string, unknown> | null) => {
  const values: Record<string, string> = {};
  for (const [k, v] of Object.entries(row ?? {})) values[k] = v == null ? "" : Array.isArray(v) ? JSON.stringify(v) : String(v);
  return values;
};

export default async function SettingsPage() {
  const staff = await requireStaff();
  if (!canView(staff.access, "site") && !staff.isAdmin) redirect("/dashboard?denied=1");
  const supabase = await supabaseServer();
  const [{ data: site }, { data: office }, version] = await Promise.all([
    supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
    staff.isAdmin ? supabase.from("office_settings").select("*").eq("id", 1).maybeSingle() : Promise.resolve({ data: null }),
    staff.isAdmin ? databaseVersion() : Promise.resolve(SCHEMA_VERSION),
  ]);

  return (
    <>
      <PageHead
        title="Settings"
        lead="Contact details, facility photos, the Student Login link, social links and the announcement used across the website, plus what receipts and certificates print."
      />

      {canView(staff.access, "site") && (
        <section className="dcard">
          <h2 className="dcard__title">Website</h2>
          {canEdit(staff.access, "site") ? (
            <SiteSettingsForm action={saveSiteSettings} values={asValues(site)} />
          ) : (
            <p className="dmuted">Your role can see these settings but not change them.</p>
          )}
        </section>
      )}

      {staff.isAdmin && (
        <>
          <section className="dcard" id="receipts">
            <h2 className="dcard__title">Receipts &amp; certificates</h2>
            <p className="dform__section-note">
              Printed on fee receipts and certificates of completion. Certificates always say “Certificate of Completion” from CAD Institute
              of Technology. They never mention NSQ, NBTE or accreditation.
            </p>
            <OfficeSettingsForm action={saveOfficeSettings} values={asValues(office)} />
          </section>

          <section className="dcard" id="backup">
            <h2 className="dcard__title">Backup</h2>
            <p className="dform__section-note">
              Download everything in the database (content, enquiries, learners, payments, sales, history) as one file. Keep a copy somewhere safe
              every month. Uploaded photos and videos are stored separately in Supabase Storage and aren&apos;t in this file.
            </p>
            <a href="/dashboard/export/backup" className="dbtn dbtn--ghost" download>
              <DatabaseBackup aria-hidden="true" /> Download full backup
            </a>
          </section>

          <section className="dcard" id="database">
            <h2 className="dcard__title">Database</h2>
            {version === null ? (
              <p className="dmuted">Couldn&apos;t check the database version just now. Refresh to try again.</p>
            ) : version >= SCHEMA_VERSION ? (
              <p className="dmuted">Up to date (version {version}).</p>
            ) : (
              <Flash tone="warn">
                The database is at version {version}; this dashboard expects version {SCHEMA_VERSION}. Run <code>supabase/setup.sql</code> again in the
                Supabase SQL editor. It keeps all data.
              </Flash>
            )}
          </section>
        </>
      )}
    </>
  );
}
