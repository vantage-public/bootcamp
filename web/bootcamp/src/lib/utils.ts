import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge Tailwind class names (shadcn/ui's `cn`). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** SurrealDB ids travel as "table:key". The key alone makes a short URL segment. */
export function idKey(id: string | null | undefined): string {
  if (!id) return "";
  const i = id.indexOf(":");
  return i >= 0 ? id.slice(i + 1) : id;
}

/** Back from a URL segment to a full record id. */
export function fullId(table: string, key: string | undefined): string {
  if (!key) return "";
  return key.includes(":") ? key : `${table}:${key}`;
}

/** Plain text from stored HTML (for excerpts). */
export function htmlToText(html: string | null | undefined): string {
  if (!html) return "";
  // DOMParser builds an inert document: no scripts or image loads run.
  const doc = new DOMParser().parseFromString(html, "text/html");
  return (doc.body.textContent ?? "").replace(/\s+/g, " ").trim();
}

/** True when a TipTap/HTML value holds no visible text. */
export function isBlankHtml(html: string | null | undefined): boolean {
  return htmlToText(html) === "";
}
