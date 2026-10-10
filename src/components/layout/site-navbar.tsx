import { getBootcampCategories, getProgrammes } from "@/lib/data";
import { buildMainNav } from "@/content/navigation";
import { Navbar } from "./navbar";

/** Header with programme and bootcamp-track links from the dashboard data. */
export async function SiteNavbar() {
  const [programmes, categories] = await Promise.all([getProgrammes(), getBootcampCategories()]);
  return <Navbar nav={buildMainNav(programmes, categories)} />;
}
