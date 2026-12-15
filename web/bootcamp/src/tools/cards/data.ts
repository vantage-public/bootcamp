// Shared bits of the card table screens: URLs, column colours, the assignee lookup and the
// drag sections. Each loader is one server query for a whole screen.
import { useCollection } from "@vantage-ui/client/react";
import type { CardAssignees, CardColumns, Cards } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { usePeople, personOrName, type PersonLite } from "@/lib/people";
import { idKey } from "@/lib/utils";

export const cardPaths = {
  table: (project: string) => `/projects/${idKey(project)}/cards`,
  card: (project: string, card: string) => `/projects/${idKey(project)}/cards/${idKey(card)}`,
};

/** Column colours to pick from (our own palette). */
export const COLUMN_COLOURS = ["#a5a5a5", "#4f81bd", "#8064a2", "#c0504d", "#f79646", "#e8b931", "#9bbb59", "#4bacc6", "#d36ba6", "#6b7d8f"];

export const KIND_LABEL: Record<string, string> = { triage: "Triage", column: "Column", not_now: "Not now", done: "Done" };

/** Every assignee link of a project (or of one card), as people per card id. */
export function useAssigneesByCard(where: { project: string } | { card: string }) {
  const db = useDb();
  const { items } = useCollection(db.card_assignees.where(where));
  const { byId } = usePeople();
  const map = new Map<string, { link: CardAssignees; person: PersonLite }[]>();
  for (const a of items) {
    const card = a.card.id ?? "";
    const person = personOrName(byId, a.person.id, a["person.name"]);
    if (!person) continue;
    map.set(card, [...(map.get(card) ?? []), { link: a, person }]);
  }
  return map;
}

/** A drag section: a column's cards, or its "On hold" cards. */
export function sectionId(column: string, hold: boolean): string {
  return `${column}|${hold ? "hold" : "main"}`;
}

export function parseSection(id: string): { column: string; hold: boolean } {
  const i = id.lastIndexOf("|");
  return { column: id.slice(0, i), hold: id.slice(i + 1) === "hold" };
}

/** Split the server-sorted cards into sections, keeping the server's order inside each. */
export function sectionsOf(cards: readonly Cards[], columns: readonly CardColumns[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const c of columns) {
    out[sectionId(c.id, false)] = [];
    if (c.kind === "column") out[sectionId(c.id, true)] = [];
  }
  for (const card of cards) {
    const col = card.card_column.id ?? "";
    const key = sectionId(col, !!card.on_hold);
    (out[key] ??= []).push(card.id);
  }
  return out;
}

export function sameSections(a: Record<string, string[]>, b: Record<string, string[]>): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    const x = a[k] ?? [];
    const y = b[k] ?? [];
    if (x.length !== y.length || x.some((id, i) => id !== y[i])) return false;
  }
  return true;
}
