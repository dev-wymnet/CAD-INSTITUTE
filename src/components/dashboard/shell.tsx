import type { ReactNode } from "react";
import Link from "@/components/dashboard/link";
import { requireStaff } from "@/lib/auth";
import { canView, type AccessMap } from "@/lib/access";
import { resources, type NavSection } from "@/lib/dashboard/resources";
import { SCHEMA_VERSION, databaseVersion } from "@/lib/dashboard/setup-status";
import { supabaseServer } from "@/lib/supabase/server";
import { todayISO } from "@/lib/format";
import { Sidebar, type NavGroup, type NavItem } from "./sidebar";
import { Flash } from "./ui";

const sections: NavSection[] = ["People", "Money", "Courses", "Digital Hub & Boutique", "Website"];

/** Reports show whatever the person can see: enquiries, learners, fees or sales. */
export const seesReports = (access: AccessMap) => (["enquiries", "learners", "fees", "sales"] as const).some((a) => canView(access, a));

/** Signed-in frame: checks the person is active staff, then shows only the areas their role can use. */
export async function DashboardShell({ children }: { children: ReactNode }) {
  const staff = await requireStaff();
  const view = (area: Parameters<typeof canView>[1]) => canView(staff.access, area);
  const supabase = await supabaseServer();
  const today = todayISO();

  const [newEnquiries, dueFollowUps, myTasks, version] = await Promise.all([
    view("enquiries") ? supabase.from("enquiries").select("id", { count: "exact", head: true }).eq("status", "new").then((r) => r.count ?? 0) : 0,
    view("enquiries")
      ? supabase
          .from("enquiries")
          .select("id", { count: "exact", head: true })
          .lte("follow_up_on", today)
          .not("status", "in", "(enrolled,closed)")
          .then((r) => r.count ?? 0)
      : 0,
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("assigned_to", staff.id)
      .neq("status", "done")
      .then((r) => r.count ?? 0),
    staff.isAdmin ? databaseVersion() : Promise.resolve(SCHEMA_VERSION),
  ]);

  const item = (href: string, label: string, icon: string, extra: Partial<NavItem> = {}): NavItem => ({ href, label, icon, ...extra });

  const top: NavItem[] = [
    item("/dashboard", "Overview", "overview"),
    item("/dashboard/tasks", "Tasks", "tasks", { count: myTasks }),
    ...(view("enquiries") ? [item("/dashboard/enquiries", "Enquiries", "enquiries", { count: newEnquiries + dueFollowUps, tone: dueFollowUps ? "warn" : "accent" })] : []),
  ];

  const moduleGroups: NavGroup[] = sections.map((section) => {
    const items = resources.filter((r) => r.section === section && view(r.area)).map((r) => item(`/dashboard/${r.key}`, r.label, r.icon));
    if (section === "Money" && seesReports(staff.access)) items.push(item("/dashboard/reports", "Reports", "reports"));
    if (section === "Website") {
      if (view("media")) items.push(item("/dashboard/media", "Photos & videos", "media"));
      if (view("newsletter")) items.push(item("/dashboard/subscribers", "Newsletter", "newsletter"));
      if (view("site") || staff.isAdmin) items.push(item("/dashboard/settings", "Settings", "settings"));
    }
    return { title: section, items };
  });

  const admin: NavGroup = {
    title: "Admin",
    items: staff.isAdmin
      ? [item("/dashboard/team", "Team", "team"), item("/dashboard/roles", "Roles & permissions", "roles"), item("/dashboard/activity", "Activity log", "activity")]
      : [],
  };
  const help: NavGroup = { title: null, items: [item("/dashboard/guide", "How to use the dashboard", "guide")] };

  const groups = [{ title: null, items: top }, ...moduleGroups, admin, help].filter((g) => g.items.length);

  return (
    <div className="dash">
      <Sidebar groups={groups} name={staff.name || staff.email} role={staff.roleLabel} />
      <div className="dash__main" id="main-content">
        {staff.isAdmin && version !== null && version < SCHEMA_VERSION && (
          <Flash tone="warn">
            The database is older than this version of the dashboard, so some screens may not work. Run <code>supabase/setup.sql</code> again
            in the Supabase SQL editor (it keeps all your data). <Link href="/dashboard/guide#updates">How to update</Link>
          </Flash>
        )}
        {children}
      </div>
    </div>
  );
}
