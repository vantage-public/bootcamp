import { useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { observer, useRecord } from "@vantage-ui/client/react";
import { toast } from "sonner";
import type { EventParticipants, Events } from "@/vantage.gen";
import type { PersonLite } from "@/lib/people";
import { useDb } from "@/lib/db";
import { useProject } from "@/lib/project";
import { useMe } from "@/lib/session";
import { errorText, runAction } from "@/lib/actions";
import { dateOnly, toDateValue } from "@/lib/format";
import { paths } from "@/lib/paths";
import { fullId, isBlankHtml } from "@/lib/utils";
import { PageCard } from "@/components/PageCard";
import { EmptyState, ErrorNote, Loading } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/DatePicker";
import { PersonPicker } from "@/components/PersonPicker";
import { RichTextEditor } from "@/components/RichTextEditor";
import { useParticipants } from "./data";
import { dayToIso, isoToLocal, localToIso, zoneName } from "./when";

type Crumbs = { label: string | null | undefined; to?: string }[];

/** /calendar/new (optionally ?date=YYYY-MM-DD) and /calendar/:eventKey/edit. */
export const EventFormPage = observer(function EventFormPage() {
  const { eventKey } = useParams();
  const db = useDb();
  const { projectId, project } = useProject();
  const id = eventKey ? fullId("event", eventKey) : "";
  const ref = useMemo(() => (id ? db.events.ref(id) : null), [db, id]);
  const crumbs: Crumbs = [
    { label: project?.name, to: paths.project(projectId) },
    { label: "Calendar", to: paths.calendar(projectId) },
  ];
  if (!ref) {
    return (
      <PageCard crumbs={crumbs}>
        <EventForm />
      </PageCard>
    );
  }
  return <EditLoader eventRef={ref} crumbs={crumbs} />;
});

const EditLoader = observer(function EditLoader({ eventRef, crumbs }: { eventRef: ReturnType<ReturnType<typeof useDb>["events"]["ref"]>; crumbs: Crumbs }) {
  const { value: event, status } = useRecord(eventRef);
  if (status === "missing" || status === "error") {
    return (
      <PageCard crumbs={crumbs}>
        <EmptyState title="This event isn't available">It may have been deleted.</EmptyState>
      </PageCard>
    );
  }
  return <PageCard crumbs={crumbs}>{event ? <EditWithPeople event={event} /> : <Loading />}</PageCard>;
});

const EditWithPeople = observer(function EditWithPeople({ event }: { event: Events }) {
  const { byEvent, loading } = useParticipants([event.id]);
  // Wait for the participant links so the picker starts with them.
  if (loading) return <Loading />;
  return <EventForm event={event} participants={byEvent.get(event.id) ?? []} />;
});

const EventForm = observer(function EventForm({ event, participants }: { event?: Events; participants?: { link: EventParticipants; person: PersonLite }[] }) {
  const db = useDb();
  const navigate = useNavigate();
  const me = useMe();
  const [search] = useSearchParams();
  const { projectId, isClient, role } = useProject();

  const initialDay = search.get("date") ?? toDateValue(new Date())!;
  const startLocal = event && !event.all_day ? isoToLocal(event.starts_at) : null;
  const hasEnd = !!event?.ends_at && event.ends_at !== event.starts_at && new Date(event.ends_at).getTime() !== new Date(event.starts_at ?? 0).getTime();
  const endLocal = event && !event.all_day && hasEnd ? isoToLocal(event.ends_at) : null;
  const [title, setTitle] = useState(event?.title ?? "");
  const [allDay, setAllDay] = useState(event ? !!event.all_day : false);
  const [startDay, setStartDay] = useState(event ? (event.all_day ? toDateValue(dateOnly(event.starts_at)) : startLocal?.date) ?? initialDay : initialDay);
  const [startTime, setStartTime] = useState(startLocal?.time ?? "09:00");
  const [endDay, setEndDay] = useState<string | null>(event ? (event.all_day ? (hasEnd ? toDateValue(dateOnly(event.ends_at)) : null) : (endLocal?.date ?? null)) : null);
  const [endTime, setEndTime] = useState(endLocal?.time ?? (event ? "" : "10:00"));
  const [notes, setNotes] = useState(event?.notes ?? "");
  const [people, setPeople] = useState<string[]>(participants?.map((p) => p.person.id) ?? []);
  const [clientVisible, setClientVisible] = useState(event ? !!event.client_visible : isClient);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (event && event.created_by.id !== me.id && role !== "owner") {
    return <EmptyState title="Only whoever added this event can edit it">Ask them, or a project owner, to make the change.</EmptyState>;
  }

  function times(): { starts_at: string; ends_at: string | null } | string {
    if (allDay) {
      const end = endDay && endDay > startDay ? endDay : null;
      return { starts_at: dayToIso(startDay), ends_at: end ? dayToIso(end) : null };
    }
    const starts_at = localToIso(startDay, startTime || "00:00");
    if (!endTime) return { starts_at, ends_at: null };
    const ends_at = localToIso(endDay ?? startDay, endTime);
    if (ends_at < starts_at) return "The event can't end before it starts";
    return { starts_at, ends_at };
  }

  async function save() {
    const t = title.trim();
    if (!t || busy) return;
    const when = times();
    if (typeof when === "string") return setError(when);
    setBusy(true);
    setError(null);
    const html = isBlankHtml(notes) ? "" : notes;
    const visible = isClient ? true : clientVisible;
    if (!event) {
      const r = await runAction("add_event", { project: projectId, title: t, starts_at: when.starts_at, ...(when.ends_at ? { ends_at: when.ends_at } : {}), all_day: allDay, notes: html, participants: isClient ? "" : people.join(","), client_visible: visible });
      setBusy(false);
      if (!r.ok) return setError(r.error);
      navigate(paths.event(projectId, (r.value as { event: string }).event));
      return;
    }
    // No end is null (a datetime takes it); empty notes are "" (the event hook also turns a null
    // there into "", since SurrealDB refuses NULL in an optional text field). Events saved
    // earlier with end = start still read as "no end".
    const r = await event.patch({ title: t, starts_at: when.starts_at, ends_at: when.ends_at ?? null, all_day: allDay, notes: html });
    if (!r.ok) {
      setBusy(false);
      return setError(errorText(r.error));
    }
    const current = participants?.map((p) => p.person.id) ?? [];
    const writes = [
      ...people.filter((p) => !current.includes(p)).map((person) => db.event_participants.create({ event: event.id, person })),
      ...(participants ?? []).filter((p) => !people.includes(p.person.id)).map((p) => p.link.delete()),
    ];
    const results = await Promise.all(writes);
    const failed = results.find((x) => !x.ok);
    if (failed && !failed.ok) {
      setBusy(false);
      return setError(errorText(failed.error));
    }
    // Visibility goes through the action: the comments, boosts and activity follow it.
    if (!isClient && clientVisible !== !!event.client_visible) {
      const v = await runAction("set_client_visible", { kind: "event", id: event.id, visible: clientVisible });
      if (!v.ok) {
        setBusy(false);
        return setError(v.error);
      }
    }
    setBusy(false);
    toast.success("Event saved");
    navigate(paths.event(projectId, event.id));
  }

  const field = "grid grid-cols-[7.5rem_1fr] items-center gap-x-4";
  const timeInput = "h-8 rounded-md border bg-card px-2 text-sm shadow-xs focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20";

  return (
    <form
      className="mx-auto flex max-w-3xl flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <h1 className="sr-only">{event ? "Edit event" : "New event"}</h1>
      <input
        autoFocus={!event}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Name the event…"
        aria-label="Event name"
        maxLength={200}
        className="w-full border-b bg-transparent pb-2 text-3xl font-bold tracking-tight placeholder:text-muted-foreground/60 focus:border-ring focus:outline-none"
      />
      <div className={field}>
        <span className="text-sm font-medium text-muted-foreground">All day</span>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={allDay} onCheckedChange={(v) => setAllDay(v === true)} /> No set time
        </label>
      </div>
      <div className={field}>
        <span className="text-sm font-medium text-muted-foreground">Starts</span>
        <div className="flex flex-wrap items-center gap-2">
          <DatePicker value={startDay} onChange={(d) => d && setStartDay(d)} />
          {!allDay && <input type="time" aria-label="Start time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className={timeInput} />}
        </div>
      </div>
      <div className={field}>
        <span className="text-sm font-medium text-muted-foreground">Ends</span>
        <div className="flex flex-wrap items-center gap-2">
          <DatePicker value={endDay} onChange={setEndDay} placeholder={allDay ? "Same day" : "Same day"} />
          {!allDay && <input type="time" aria-label="End time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className={timeInput} />}
          {!allDay && <span className="text-xs text-muted-foreground">Your time zone ({zoneName()})</span>}
        </div>
      </div>
      {/* Who takes part is the project's team's call (the event_participant hooks refuse a client). */}
      {!isClient && (
        <div className={field}>
          <span className="text-sm font-medium text-muted-foreground">With</span>
          <PersonPicker projectId={projectId} value={people} onChange={setPeople} membersOnly={!clientVisible} placeholder="Who's taking part…" />
        </div>
      )}
      <div className="grid grid-cols-[7.5rem_1fr] items-start gap-x-4">
        <span className="pt-2 text-sm font-medium text-muted-foreground">Notes</span>
        <RichTextEditor value={notes} onChange={setNotes} placeholder="Agenda, place, a link to the call…" />
      </div>
      {!isClient && (
        <div className={field}>
          <span className="text-sm font-medium text-muted-foreground">Clients</span>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={clientVisible} onCheckedChange={(v) => setClientVisible(v === true)} />
            Visible to clients
          </label>
        </div>
      )}
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="flex gap-2 pl-[8.5rem]">
        <Button type="submit" disabled={busy || !title.trim()}>
          {busy ? "Saving…" : event ? "Save changes" : "Add this event"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => navigate(event ? paths.event(projectId, event.id) : paths.calendar(projectId))}>
          Cancel
        </Button>
      </div>
    </form>
  );
});
