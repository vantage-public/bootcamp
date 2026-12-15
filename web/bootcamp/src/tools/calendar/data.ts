// Loading for the calendar: one server query each for the events, their participants, the dated
// to-dos and the dated to-do steps of the days on screen. Rows are grouped in memory, never
// loaded per item.
import { useCollection } from "@vantage-ui/client/react";
import { addDays } from "date-fns";
import type { EventParticipants } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { toDateValue } from "@/lib/format";
import { usePeople, personOrName, type PersonLite } from "@/lib/people";

/**
 * The project's calendar items between `start` and `end` (local days, end exclusive), narrowed
 * by `query` on their titles. The range is widened by a day each side: all-day events are stored
 * at midnight UTC, which is the evening before in the Americas.
 */
export function useCalendarItems(projectId: string, start: Date, end: Date, query: string) {
  const db = useDb();
  const from = addDays(start, -1);
  const to = addDays(end, 1);
  const title = query ? { title: { like: query } } : {};
  const events = useCollection(
    db.events.where({ project: projectId, starts_at: { lt: to.toISOString() }, until: { gte: from.toISOString() }, ...title }).sort("starts_at", "asc"),
  );
  // The participants of the same range, asked for alongside the events (not after them, which
  // would open a second query once the event ids arrive).
  const participants = useParticipantsInRange(projectId, from, to);
  const days = { gte: toDateValue(from)!, lt: toDateValue(to)! };
  const todos = useCollection(db.todos.where({ project: projectId, due_on: days, ...title }).sort("due_on", "asc"));
  const steps = useCollection(db.todo_steps.where({ project: projectId, due_on: days, ...title }).sort("due_on", "asc"));
  const loading = [events, todos, steps].some((c) => c.loadState === "loading" && c.items.length === 0);
  const error = events.error ?? todos.error ?? steps.error ?? null;
  return { events: events.items, participants, todos: todos.items, steps: steps.items, loading, error };
}

function useParticipantsInRange(projectId: string, from: Date, to: Date) {
  const db = useDb();
  const { items } = useCollection(db.event_participants.where({ project: projectId, event_starts_at: { lt: to.toISOString() }, event_until: { gte: from.toISOString() } }));
  return groupParticipants(items, usePeople().byId);
}

function groupParticipants(items: readonly EventParticipants[], byId: ReturnType<typeof usePeople>["byId"]) {
  const map = new Map<string, { link: EventParticipants; person: PersonLite }[]>();
  for (const p of items) {
    const ev = p.event.id ?? "";
    const person = personOrName(byId, p.person.id, p["person.name"]);
    if (!person) continue;
    map.set(ev, [...(map.get(ev) ?? []), { link: p, person }]);
  }
  return map;
}

/** Participants of the given events, as people per event id (one query). */
export function useParticipantsByEvent(eventIds: string[]) {
  return useParticipants(eventIds).byEvent;
}

/** The same, with whether the links are still loading (a form waits for them). */
export function useParticipants(eventIds: string[]) {
  const db = useDb();
  const { items, loadState } = useCollection(db.event_participants.where({ event: eventIds }));
  const { byId } = usePeople();
  return { byEvent: groupParticipants(items, byId), loading: loadState === "loading" || loadState === "idle" };
}
