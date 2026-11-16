import { getBootcampCategories, getProgrammes, getSiteSettings } from "@/lib/data";
import { buildMainNav } from "@/content/navigation";
import { Navbar } from "./navbar";

/** Header with programme and bootcamp-track links and the Student Login link from the dashboard data. */
export async function SiteNavbar() {
  const [programmes, categories, settings] = await Promise.all([getProgrammes(), getBootcampCategories(), getSiteSettings()]);
  return <Navbar nav={buildMainNav(programmes, categories)} portalUrl={settings.portalUrl} />;
}
