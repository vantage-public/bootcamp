import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { observer } from "@vantage-ui/client/react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import listPlugin from "@fullcalendar/list";
import interactionPlugin from "@fullcalendar/interaction";
import type { DatesSetArg, EventClickArg, EventContentArg, EventInput } from "@fullcalendar/core";
import { addDays, endOfMonth, startOfMonth, startOfWeek } from "date-fns";
import { CheckCircle2, Circle, Plus, Search } from "lucide-react";
import { useProject } from "@/lib/project";
import { dateOnly, toDateValue } from "@/lib/format";
import { paths } from "@/lib/paths";
import { cn } from "@/lib/utils";
import { PageCard, PageTitle } from "@/components/PageCard";
import { ErrorNote } from "@/components/EmptyState";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/ui/button";
import { MoveFromBasecamp } from "@/components/MoveFromBasecamp";
import type { PersonLite } from "@/lib/people";
import { useCalendarItems } from "./data";
import { formatEventTime, toCalendarRange, zoneName } from "./when";
import "./calendar.css";

type View = "dayGridMonth" | "listSixWeeks";

interface ItemProps {
  kind: "event" | "todo" | "step";
  done?: boolean;
  sub?: string;
  /** "10:00 AM – 11:00 AM", in the viewer's time zone. */
  time?: string;
  people?: PersonLite[];
  clientVisible?: boolean;
}

/**
 * The project's calendar: a month grid or an agenda list of the next six weeks. Events, and
 * every dated to-do and to-do step (read-only here, linking to the to-do). The days on screen
 * drive four server queries; nothing is filtered in the browser.
 */
export const CalendarPage = observer(function CalendarPage() {
  const navigate = useNavigate();
  const { projectId, project } = useProject();
  const ref = useRef<FullCalendar>(null);
  const [view, setView] = useState<View>("dayGridMonth");
  // The month grid's first range (whole weeks, Sunday first), so the first queries are the ones
  // FullCalendar asks for; datesSet takes over from there.
  const [range, setRange] = useState(() => {
    const s = startOfMonth(new Date());
    return { start: startOfWeek(s), end: addDays(startOfWeek(endOfMonth(s)), 7) };
  });
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setQuery(filter.trim()), 250);
    return () => clearTimeout(t);
  }, [filter]);

  const { events, participants, todos, steps, error } = useCalendarItems(projectId, range.start, range.end, query);

  const input: EventInput[] = [];
  for (const e of events) {
    const r = toCalendarRange(e);
    if (!r) continue;
    input.push({ id: e.id, title: e.title ?? "", ...r, classNames: ["bc-event"], extendedProps: { kind: "event", time: formatEventTime(e), people: (participants.get(e.id) ?? []).map((p) => p.person), clientVisible: !!e.client_visible } satisfies ItemProps });
  }
  for (const t of todos) {
    const d = dateOnly(t.due_on);
    if (!d) continue;
    input.push({ id: t.id, title: t.title ?? "", start: toDateValue(d)!, allDay: true, classNames: ["bc-todo"], extendedProps: { kind: "todo", done: !!t.completed, sub: t["todolist.name"] ?? undefined } satisfies ItemProps });
  }
  for (const s of steps) {
    const d = dateOnly(s.due_on);
    if (!d || !s.todo.id) continue;
    input.push({ id: s.id, title: s.title ?? "", start: toDateValue(d)!, allDay: true, classNames: ["bc-todo"], extendedProps: { kind: "step", done: !!s.done, sub: s["todo.title"] ?? undefined, todo: s.todo.id } as ItemProps & { todo: string } });
  }

  function switchView(v: View) {
    setView(v);
    ref.current?.getApi().changeView(v);
  }

  function onDates(arg: DatesSetArg) {
    // Only a real change of range starts new queries.
    if (arg.start.getTime() !== range.start.getTime() || arg.end.getTime() !== range.end.getTime()) setRange({ start: arg.start, end: arg.end });
  }

  function onClick(arg: EventClickArg) {
    arg.jsEvent.preventDefault();
    const p = arg.event.extendedProps as ItemProps & { todo?: string };
    if (p.kind === "event") navigate(paths.event(projectId, arg.event.id));
    else navigate(paths.todo(projectId, p.kind === "step" ? (p.todo ?? "") : arg.event.id));
  }

  return (
    <PageCard crumbs={[{ label: project?.name, to: paths.project(projectId) }]} width="wide">
      <PageTitle title="Calendar">
        <Button size="sm" asChild>
          <Link to={paths.newEvent(projectId)}>
            <Plus /> New event
          </Link>
        </Button>
        <div className="inline-flex rounded-md border bg-muted p-0.5" role="tablist" aria-label="View">
          {(
            [
              ["dayGridMonth", "Calendar"],
              ["listSixWeeks", "Agenda"],
            ] as const
          ).map(([k, label]) => (
            <button key={k} role="tab" type="button" aria-selected={view === k} onClick={() => switchView(k)} className={cn("rounded px-3 py-0.5 text-sm", view === k ? "bg-card font-medium shadow-xs" : "text-muted-foreground hover:text-foreground")}>
              {label}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter by title…"
            aria-label="Filter the calendar"
            className="h-8 w-48 rounded-md border bg-card pl-7 pr-2 text-sm shadow-xs focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
          />
        </div>
        <MoveFromBasecamp tools={["event"]} />
      </PageTitle>

      {error && <ErrorNote className="mb-3">{error}</ErrorNote>}
      <div className="bc-calendar">
        <FullCalendar
          ref={ref}
          plugins={[dayGridPlugin, listPlugin, interactionPlugin]}
          initialView={view}
          views={{ listSixWeeks: { type: "list", duration: { weeks: 6 }, buttonText: "Agenda" } }}
          headerToolbar={{ left: "title", center: "", right: "today prev,next" }}
          buttonText={{ today: "Today" }}
          allDayText="All day"
          listDayFormat={{ weekday: "long", month: "long", day: "numeric" }}
          listDaySideFormat={false}
          height="auto"
          fixedWeekCount={false}
          dayMaxEvents={4}
          timeZone="local"
          eventTimeFormat={{ hour: "numeric", minute: "2-digit" }}
          noEventsContent={query ? "Nothing matches the filter in these weeks." : "Nothing on the calendar in these weeks."}
          events={input}
          datesSet={onDates}
          eventClick={onClick}
          dateClick={(arg) => navigate(paths.newEvent(projectId, toDateValue(arg.date) ?? undefined))}
          eventContent={(arg) => <ItemContent arg={arg} />}
        />
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground">
        Times are shown in your time zone ({zoneName()}). Click a day to add an event on it.
      </p>
    </PageCard>
  );
});

function ItemContent({ arg }: { arg: EventContentArg }) {
  const p = arg.event.extendedProps as ItemProps;
  const list = arg.view.type.startsWith("list");
  if (p.kind === "event") {
    return (
      <div className={cn("flex min-w-0 gap-0.5", list ? "items-center gap-2" : "flex-col")}>
        <span className={cn("min-w-0 font-semibold leading-snug", list ? "truncate" : "line-clamp-2 break-words")}>{arg.event.title}</span>
        {!arg.event.allDay && !list && p.time && <span className="text-[11px] text-muted-foreground">{p.time}</span>}
        {p.people && p.people.length > 0 && (
          <span className="flex -space-x-1">
            {p.people.slice(0, 5).map((x) => (
              <Avatar key={x.id || x.name} person={x} size="xs" tooltip={false} className="ring-1" />
            ))}
          </span>
        )}
      </div>
    );
  }
  const Icon = p.done ? CheckCircle2 : Circle;
  return (
    <div className="flex min-w-0 items-start gap-1">
      <Icon className={cn("mt-0.5 size-3.5 shrink-0", p.done ? "text-success" : "text-muted-foreground")} aria-label={p.done ? "Done" : "Not done"} />
      <div className="min-w-0">
        <span className={cn("block leading-snug", list ? "truncate" : "line-clamp-2 break-words", p.done && "text-muted-foreground line-through")}>{arg.event.title}</span>
        {p.sub && <span className={cn("block text-[11px] leading-snug text-muted-foreground", list ? "truncate" : "line-clamp-2 break-words")}>{p.kind === "step" ? `Step of ${p.sub}` : `To-do in ${p.sub}`}</span>}
      </div>
    </div>
  );
}
