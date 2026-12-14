// /my/events: upcoming events I'm taking part in, and my dated to-dos and steps, day by day.
import { Link } from "react-router";
import { observer, useCollection } from "@vantage-ui/client/react";
import { format, isThisYear, isToday, isTomorrow } from "date-fns";
import { CalendarDays, CheckSquare, Circle } from "lucide-react";
import { useDb } from "@/lib/db";
import { useMe } from "@/lib/session";
import { dateOnly, toDateValue } from "@/lib/format";
import { paths } from "@/lib/paths";
import { PageCard, PageTitle } from "@/components/PageCard";
import { EmptyState, ErrorNote, Loading } from "@/components/EmptyState";
import { eventDay, formatEventTime, zoneName } from "@/tools/calendar/when";

const LIMIT = 50;

interface Row {
  key: string;
  day: Date;
  kind: "event" | "todo" | "step";
  title: string;
  to: string;
  time?: string;
  sub?: string;
  project: string;
}

/**
 * Three queries, each filtered and sorted by the server (soonest first, at most 50): my event
 * participations not over yet, my open to-dos due today or later, my open steps due today or
 * later. They are laid out by day; the day headings follow the dates the server sent.
 */
export const MyEvents = observer(function MyEvents() {
  const db = useDb();
  const me = useMe();
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayValue = toDateValue(today)!;
  const events = useCollection(db.event_participants.where({ person: me.id, event_until: { gte: today.toISOString() } }).sort("event_starts_at", "asc").limit(LIMIT));
  const todos = useCollection(db.todo_assignees.where({ person: me.id, todo_completed: false, todo_due_on: { gte: todayValue } }).sort("todo_due_on", "asc").limit(LIMIT));
  const steps = useCollection(db.todo_steps.where({ assignee: me.id, done: false, due_on: { gte: todayValue } }).sort("due_on", "asc").limit(LIMIT));

  const rows: Row[] = [];
  for (const p of events.items) {
    const e = { starts_at: p.event_starts_at, ends_at: p.event_ends_at, all_day: p.event_all_day };
    const started = eventDay(e);
    if (!started || !p.event.id || !p.project.id) continue;
    // An event that began before today and is still going shows under today.
    const day = started < today ? today : started;
    rows.push({ key: p.id, day, kind: "event", title: p["event.title"] ?? "Event", to: paths.event(p.project.id, p.event.id), time: formatEventTime(e), project: p["project.name"] ?? "" });
  }
  for (const a of todos.items) {
    const day = dateOnly(a.todo_due_on);
    if (!day || !a.todo.id || !a.project.id) continue;
    rows.push({ key: a.id, day, kind: "todo", title: a["todo.title"] ?? "To-do", to: paths.todo(a.project.id, a.todo.id), sub: a.todo_list_name ? `in ${a.todo_list_name}` : undefined, project: a["project.name"] ?? "" });
  }
  for (const s of steps.items) {
    const day = dateOnly(s.due_on);
    if (!day || !s.todo.id || !s.project.id) continue;
    rows.push({ key: s.id, day, kind: "step", title: s.title ?? "Step", to: paths.todo(s.project.id, s.todo.id), sub: s["todo.title"] ? `step of ${s["todo.title"]}` : undefined, project: s["project.name"] ?? "" });
  }
  // Lay the three server-sorted lists out by day (events first within a day, as sent).
  const byDay = new Map<string, { day: Date; rows: Row[] }>();
  for (const r of rows) {
    const k = toDateValue(r.day)!;
    const g = byDay.get(k) ?? { day: r.day, rows: [] };
    g.rows.push(r);
    byDay.set(k, g);
  }
  const days = [...byDay.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([, g]) => g);
  const loading = [events, todos, steps].some((c) => c.loadState === "loading" && c.items.length === 0);
  const error = events.error ?? todos.error ?? steps.error;

  return (
    <PageCard width="narrow">
      <PageTitle title="My Events" />
      <p className="-mt-4 mb-6 text-center text-sm text-muted-foreground">Events you're taking part in and your to-dos with a due date, from today on. Times in your time zone ({zoneName()}).</p>
      {error && <ErrorNote className="mb-4">{error}</ErrorNote>}
      {loading ? (
        <Loading />
      ) : days.length === 0 ? (
        <EmptyState icon={CalendarDays} title="Nothing coming up">
          Events you're added to and to-dos assigned to you with a due date show up here.
        </EmptyState>
      ) : (
        <div className="mx-auto flex max-w-2xl flex-col gap-5">
          {days.map((g) => (
            <section key={toDateValue(g.day)}>
              <h2 className="mb-1 border-b pb-1 text-sm font-bold">{dayHeading(g.day)}</h2>
              <ul className="flex flex-col">
                {g.rows.map((r) => (
                  <li key={r.key} className="flex items-start gap-2 py-1.5">
                    {r.kind === "event" ? <CalendarDays className="mt-0.5 size-4 shrink-0 text-primary" /> : r.kind === "todo" ? <CheckSquare className="mt-0.5 size-4 shrink-0 text-muted-foreground" /> : <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}
                    <div className="min-w-0 flex-1">
                      <Link to={r.to} className="text-[15px] hover:underline">
                        {r.title}
                      </Link>
                      {r.time && <span className="ml-2 text-xs font-medium text-foreground/80">{r.time}</span>}
                      <p className="text-xs text-muted-foreground">
                        {[r.sub, r.project].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {[events, todos, steps].some((c) => c.items.length >= LIMIT) && <p className="text-center text-xs text-muted-foreground">Showing the next {LIMIT} of each; open a project's calendar for later ones.</p>}
        </div>
      )}
    </PageCard>
  );
});

function dayHeading(d: Date): string {
  const base = isThisYear(d) ? format(d, "EEEE, MMMM d") : format(d, "EEEE, MMMM d, yyyy");
  if (isToday(d)) return `Today · ${base}`;
  if (isTomorrow(d)) return `Tomorrow · ${base}`;
  return base;
}
