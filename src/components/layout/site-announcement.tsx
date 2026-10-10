import { getSiteSettings } from "@/lib/data";
import { Announcement } from "./announcement";

/** Shows the dashboard's announcement when it's switched on (and not past its end date). */
export async function SiteAnnouncement() {
  const { announcement } = await getSiteSettings();
  return announcement ? <Announcement text={announcement.text} link={announcement.link} /> : null;
}
