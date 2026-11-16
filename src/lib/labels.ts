import type { PostKind, ProjectCategory } from "./types";
import { shortDate } from "./format";

// Display labels shared by public pages and the dashboard.

export const postKindLabel: Record<PostKind, string> = { news: "News", event: "Event", announcement: "Announcement" };

export const projectCategoryLabel: Record<ProjectCategory, string> = {
  software: "Apps & Software",
  ai: "AI Projects",
  cybersecurity: "Cybersecurity Exercises",
  robots: "Student Robots",
  "smart-home": "Smart-Home Projects",
  iot: "IoT Devices",
  telecom: "Telecom & Network Projects",
  embedded: "Embedded Systems",
};

export const formatDay = (iso: string | null | undefined) => shortDate(iso);

/** Paragraphs from plain text typed in the dashboard (blank line = new paragraph). */
export const paragraphs = (text: string | null | undefined) =>
  (text ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
