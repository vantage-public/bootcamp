// Chat bodies are plain text. Links become clickable and line breaks stay; nothing else is
// interpreted, so no HTML from a line ever reaches the page.
import { Fragment, type ReactNode } from "react";
import { format, isThisYear, isToday, isYesterday, parseISO } from "date-fns";

const URL_RE = /\bhttps?:\/\/[^\s<>"']+/gi;

/** A line's text with its links clickable and its line breaks kept. */
export function ChatText({ text }: { text: string | null | undefined }) {
  if (!text) return null;
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(URL_RE)) {
    let url = m[0];
    // Leave sentence punctuation after a link outside it.
    const trail = /[.,;:!?)\]]+$/.exec(url);
    if (trail) url = url.slice(0, -trail[0].length);
    const at = m.index ?? 0;
    if (at > last) parts.push(text.slice(last, at));
    parts.push(
      <a key={at} href={url} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-primary underline underline-offset-2">
        {url}
      </a>,
    );
    last = at + url.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return (
    <span className="whitespace-pre-wrap break-words">
      {parts.map((p, i) => (
        <Fragment key={i}>{p}</Fragment>
      ))}
    </span>
  );
}

export function toDate(v: string | null | undefined): Date | null {
  if (!v) return null;
  const d = parseISO(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** The day heading between lines: "Today", "Yesterday", "Monday, December 8". */
export function dayLabel(d: Date): string {
  if (isToday(d)) return "Today";
  if (isYesterday(d)) return "Yesterday";
  return isThisYear(d) ? format(d, "EEEE, MMMM d") : format(d, "EEEE, MMMM d, yyyy");
}

export function dayKey(v: string | null | undefined): string {
  const d = toDate(v);
  return d ? format(d, "yyyy-MM-dd") : "";
}

/** "10:53 AM". */
export function timeOf(v: string | null | undefined): string {
  const d = toDate(v);
  return d ? format(d, "h:mm a") : "";
}
