// Dashboard permissions, shared by server code and browser components.
//
// Every dashboard area is hidden, view-only or editable for a role (set by an
// administrator in Team → Roles & permissions; stored in public.role_access).
// Administrators always have full access. The same rules are enforced by the
// database (public.has_access), so hiding something here is only cosmetic.

export const AREAS = [
  "enquiries",
  "learners",
  "certificates",
  "fees",
  "sales",
  "courses",
  "cohorts",
  "hub",
  "boutique",
  "news",
  "projects",
  "testimonials",
  "faqs",
  "media",
  "newsletter",
  "site",
] as const;

export type Area = (typeof AREAS)[number];
export type Level = "view" | "edit";
export type AccessMap = Partial<Record<Area, Level>>;

/** Areas every staff member has (the shared task list). */
export type AreaOrEveryone = Area | "everyone";

export const fullAccess: AccessMap = Object.fromEntries(AREAS.map((a) => [a, "edit"]));

export function canView(access: AccessMap, area: AreaOrEveryone) {
  return area === "everyone" || access[area] === "view" || access[area] === "edit";
}

export function canEdit(access: AccessMap, area: AreaOrEveryone) {
  return area === "everyone" || access[area] === "edit";
}

export const isArea = (value: string): value is Area => (AREAS as readonly string[]).includes(value);
