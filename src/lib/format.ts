// Dates and money, always in Nigerian time (WAT, Africa/Lagos) so the server's
// own timezone (UTC on most hosts) never shifts a date to the previous day.

export const TIME_ZONE = "Africa/Lagos";

const dayFormat = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: TIME_ZONE });
const longDayFormat = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric", timeZone: TIME_ZONE });
const dateTimeFormat = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: TIME_ZONE,
});
const monthFormat = new Intl.DateTimeFormat("en-NG", { month: "short", year: "numeric", timeZone: TIME_ZONE });
const isoDayFormat = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: TIME_ZONE });
const nairaFormat = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });

/** "2027-01-10" date columns are calendar days: read them at Lagos midday. */
const toDate = (value: string) => new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00+01:00` : value);

const valid = (value: unknown): value is string => typeof value === "string" && value !== "" && !Number.isNaN(toDate(value).getTime());

/** 10 Jan 2027 */
export const shortDate = (value: unknown) => (valid(value) ? dayFormat.format(toDate(value)) : "");
/** 10 January 2027 */
export const longDate = (value: unknown) => (valid(value) ? longDayFormat.format(toDate(value)) : "");
/** 10 Jan, 2:30 pm */
export const dateTime = (value: unknown) => (valid(value) ? dateTimeFormat.format(toDate(value)) : "");
/** Jan 2027 */
export const monthLabel = (value: unknown) => (valid(value) ? monthFormat.format(toDate(value)) : "");

/** ₦150,000 (empty for non-numbers) */
export const naira = (value: unknown) => {
  const n = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) ? nairaFormat.format(n) : "";
};

/** Today's date in Lagos as YYYY-MM-DD. */
export const todayISO = (now = new Date()) => isoDayFormat.format(now);

/** A date n days from today (negative for the past), as YYYY-MM-DD. */
export const addDaysISO = (days: number, from = todayISO()) => {
  const d = new Date(`${from}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/** Whole days from today to a YYYY-MM-DD date (negative when it has passed). */
export const daysUntil = (iso: string, from = todayISO()) =>
  Math.round((Date.parse(`${iso.slice(0, 10)}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 864e5);

/** "today", "tomorrow", "in 3 days", "2 days ago" */
export function relativeDay(iso: string | null | undefined, from = todayISO()) {
  if (!iso) return "";
  const d = daysUntil(iso, from);
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  if (d === -1) return "yesterday";
  return d > 0 ? `in ${d} days` : `${-d} days ago`;
}
