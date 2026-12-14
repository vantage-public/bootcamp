// Event times. Timed events are stored in UTC and shown in the viewer's own time zone. All-day
// events are stored at midnight UTC of their first day, and their end (when set) is their last
// day, inclusive (as Basecamp keeps it); they are calendar days, never shifted by time zone.
import { addDays, format, isSameDay, isThisYear } from "date-fns";
import { dateOnly, toDateValue } from "@/lib/format";

export interface EventTimes {
  starts_at: string | null;
  ends_at: string | null;
  all_day: boolean | null;
}

/** The viewer's time zone, short ("CET", "GMT+1"), for "times are in …" notes. */
export function zoneName(at: Date = new Date()): string {
  const part = new Intl.DateTimeFormat(undefined, { timeZoneName: "short" }).formatToParts(at).find((p) => p.type === "timeZoneName");
  return part?.value ?? "";
}

/** A timed event's end, or null when it has none (an end equal to the start counts as none). */
function endOf(e: EventTimes): Date | null {
  if (!e.ends_at || !e.starts_at) return null;
  const end = new Date(e.ends_at);
  return end.getTime() === new Date(e.starts_at).getTime() ? null : end;
}

function day(d: Date): string {
  return isThisYear(d) ? format(d, "EEE, MMM d") : format(d, "EEE, MMM d, yyyy");
}

function time(d: Date): string {
  return format(d, "h:mm a");
}

/** First and last calendar day of an all-day event. */
export function allDayRange(e: EventTimes): { first: Date; last: Date } | null {
  const first = dateOnly(e.starts_at);
  if (!first) return null;
  const last = dateOnly(e.ends_at) ?? first;
  return { first, last: last < first ? first : last };
}

/** "Wed, Dec 17 · 10:00 AM – 11:00 AM", "Mon, Dec 22 · All day", "Dec 22 – Dec 24 · All day". */
export function formatEventWhen(e: EventTimes): string {
  if (e.all_day) {
    const r = allDayRange(e);
    if (!r) return "";
    return isSameDay(r.first, r.last) ? `${day(r.first)} · All day` : `${day(r.first)} – ${day(r.last)} · All day`;
  }
  if (!e.starts_at) return "";
  const s = new Date(e.starts_at);
  const end = endOf(e);
  if (!end) return `${day(s)} · ${time(s)}`;
  if (isSameDay(s, end)) return `${day(s)} · ${time(s)} – ${time(end)}`;
  return `${day(s)}, ${time(s)} – ${day(end)}, ${time(end)}`;
}

/** "10:00 AM – 11:00 AM" or "All day", for a row that already sits under its day. */
export function formatEventTime(e: EventTimes): string {
  if (e.all_day) return "All day";
  if (!e.starts_at) return "";
  const s = new Date(e.starts_at);
  const end = endOf(e);
  if (!end) return time(s);
  return isSameDay(s, end) ? `${time(s)} – ${time(end)}` : `${time(s)} – ${format(end, "MMM d")}, ${time(end)}`;
}

/** The local calendar day an event starts on. */
export function eventDay(e: EventTimes): Date | null {
  return e.all_day ? dateOnly(e.starts_at) : e.starts_at ? new Date(e.starts_at) : null;
}

/** For FullCalendar: start/end as it wants them (all-day end exclusive). */
export function toCalendarRange(e: EventTimes): { start: string | Date; end?: string | Date; allDay: boolean } | null {
  if (e.all_day) {
    const r = allDayRange(e);
    if (!r) return null;
    return { start: toDateValue(r.first)!, end: toDateValue(addDays(r.last, 1))!, allDay: true };
  }
  if (!e.starts_at) return null;
  return { start: new Date(e.starts_at), end: endOf(e) ?? undefined, allDay: false };
}

/** A local day (YYYY-MM-DD) and time (HH:mm) as the API's UTC timestamp. */
export function localToIso(dateValue: string, timeValue: string): string {
  const [y, m, d] = dateValue.split("-").map(Number);
  const [hh, mm] = timeValue.split(":").map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1, hh ?? 0, mm ?? 0).toISOString();
}

/** A calendar day stored for an all-day event: midnight UTC of that day. */
export function dayToIso(dateValue: string): string {
  return `${dateValue}T00:00:00Z`;
}

/** A stored timestamp as the local day and time for the form's fields. */
export function isoToLocal(v: string | null | undefined): { date: string; time: string } | null {
  if (!v) return null;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return null;
  return { date: format(d, "yyyy-MM-dd"), time: format(d, "HH:mm") };
}
