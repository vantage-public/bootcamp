// Dates and times, one wording everywhere.
import { differenceInCalendarDays, format, formatDistanceToNowStrict, isThisYear, isToday, isYesterday, parseISO } from "date-fns";

function toDate(v: string | Date | null | undefined): Date | null {
  if (!v) return null;
  const d = typeof v === "string" ? parseISO(v) : v;
  return Number.isNaN(d.getTime()) ? null : d;
}

/** A due date (date only): "Thu, Dec 18", with the year when not this year. */
export function formatDue(v: string | null | undefined): string {
  const d = dateOnly(v);
  if (!d) return "";
  return isThisYear(d) ? format(d, "EEE, MMM d") : format(d, "EEE, MMM d, yyyy");
}

/** A due date's state: overdue (before today), today, soon (within 3 days) or later. */
export function dueState(v: string | null | undefined): "overdue" | "today" | "soon" | "later" | null {
  const d = dateOnly(v);
  if (!d) return null;
  const days = differenceInCalendarDays(d, new Date());
  if (days < 0) return "overdue";
  if (days === 0) return "today";
  if (days <= 3) return "soon";
  return "later";
}

/** "5 minutes ago", "Yesterday", "Dec 3". */
export function formatWhen(v: string | null | undefined): string {
  const d = toDate(v);
  if (!d) return "";
  const minutes = (Date.now() - d.getTime()) / 60000;
  if (minutes < 1) return "Just now";
  if (minutes < 60 * 12) return `${formatDistanceToNowStrict(d)} ago`;
  if (isToday(d)) return format(d, "h:mm a");
  if (isYesterday(d)) return "Yesterday";
  return isThisYear(d) ? format(d, "MMM d") : format(d, "MMM d, yyyy");
}

/** "Dec 3 at 2:15 PM". */
export function formatStamp(v: string | null | undefined): string {
  const d = toDate(v);
  if (!d) return "";
  return isThisYear(d) ? format(d, "MMM d 'at' h:mm a") : format(d, "MMM d, yyyy 'at' h:mm a");
}

/** A stored date (midnight UTC from SurrealDB, or YYYY-MM-DD) as a local calendar day. */
export function dateOnly(v: string | Date | null | undefined): Date | null {
  if (!v) return null;
  if (v instanceof Date) return v;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v);
  if (!m) return toDate(v);
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/** A calendar day to the API's date form, YYYY-MM-DD. */
export function toDateValue(d: Date | null | undefined): string | null {
  return d ? format(d, "yyyy-MM-dd") : null;
}

/** "Good morning" / "Good afternoon" / "Good evening". */
export function greeting(now = new Date()): string {
  const h = now.getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}
