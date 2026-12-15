import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { observer, useRecord } from "@vantage-ui/client/react";
import { toast } from "sonner";
import { CalendarDays, Eye, MoreHorizontal, Pencil, Trash2, Users } from "lucide-react";
import type { Events } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { useProject } from "@/lib/project";
import { useMe } from "@/lib/session";
import { usePeople, personOrName } from "@/lib/people";
import { runAction } from "@/lib/actions";
import { formatStamp } from "@/lib/format";
import { paths } from "@/lib/paths";
import { fullId } from "@/lib/utils";
import { PageCard } from "@/components/PageCard";
import { EmptyState, Loading } from "@/components/EmptyState";
import { PersonChip } from "@/components/Avatar";
import { Button } from "@/components/ui/button";
import { RichTextView } from "@/components/RichTextView";
import { Comments } from "@/components/Comments";
import { Boosts } from "@/components/Boosts";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { BookmarkButton } from "@/components/BookmarkButton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useParticipantsByEvent } from "./data";
import { formatEventWhen, zoneName } from "./when";

/** One event: /projects/:p/calendar/:eventKey. */
export const EventPage = observer(function EventPage() {
  const { eventKey } = useParams();
  const id = fullId("event", eventKey);
  const db = useDb();
  const { projectId, project } = useProject();
  const ref = useMemo(() => db.events.ref(id), [db, id]);
  const { value: event, status } = useRecord(ref);
  const crumbs = [
    { label: project?.name, to: paths.project(projectId) },
    { label: "Calendar", to: paths.calendar(projectId) },
  ];
  if (status === "missing" || status === "error") {
    return (
      <PageCard crumbs={crumbs}>
        <EmptyState title="This event isn't available">It may have been deleted.</EmptyState>
      </PageCard>
    );
  }
  if (!event) {
    return (
      <PageCard crumbs={crumbs}>
        <Loading />
      </PageCard>
    );
  }
  return <EventDetail event={event} crumbs={crumbs} />;
});

const EventDetail = observer(function EventDetail({ event, crumbs }: { event: Events; crumbs: { label: string | null | undefined; to?: string }[] }) {
  const navigate = useNavigate();
  const me = useMe();
  const { projectId, role, isTeam } = useProject();
  const { byId } = usePeople();
  const [confirm, setConfirm] = useState(false);
  const people = useParticipantsByEvent([event.id]).get(event.id) ?? [];
  const addedBy = personOrName(byId, event.created_by.id, event["created_by.name"]);
  const mine = event.created_by.id === me.id || role === "owner";

  return (
    <PageCard
      crumbs={crumbs}
      actions={
        <>
        <BookmarkButton kind="event" item={event.id} title={event.title} />
        {mine && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Event options">
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link to={paths.editEvent(projectId, event.id)}>
                  <Pencil /> Edit
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem destructive onSelect={() => setConfirm(true)}>
                <Trash2 /> Delete event…
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        </>
      }
    >
      <article className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold leading-tight tracking-tight">{event.title}</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Added by {addedBy?.name ?? "someone"} {event.created_at && `on ${formatStamp(event.created_at)}`}
        </p>

        <dl className="mt-6 grid grid-cols-[7.5rem_1fr] items-start gap-x-4 gap-y-4 text-sm">
          <dt className="flex items-center gap-1.5 font-medium text-muted-foreground">
            <CalendarDays className="size-4" /> When
          </dt>
          <dd>
            <span className="font-medium">{formatEventWhen(event)}</span>
            {!event.all_day && <span className="ml-2 text-xs text-muted-foreground">your time ({zoneName(event.starts_at ? new Date(event.starts_at) : undefined)})</span>}
          </dd>
          <dt className="flex items-center gap-1.5 font-medium text-muted-foreground">
            <Users className="size-4" /> With
          </dt>
          <dd className="flex flex-wrap gap-1">{people.length ? people.map((p) => <PersonChip key={p.person.id} person={p.person} />) : <span className="text-muted-foreground">No one in particular</span>}</dd>
          {isTeam && (
            <>
              <dt className="flex items-center gap-1.5 font-medium text-muted-foreground">
                <Eye className="size-4" /> Clients
              </dt>
              <dd>{event.client_visible ? "Clients on this project can see it" : "Only the team sees it"}</dd>
            </>
          )}
          {event.notes && (
            <>
              <dt className="font-medium text-muted-foreground">Notes</dt>
              <dd>
                <RichTextView html={event.notes} />
              </dd>
            </>
          )}
        </dl>

        <div className="mt-6">
          <Boosts target={{ event: event.id }} />
        </div>

        <Comments kind="event" item={event.id} />
      </article>

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Delete this event?"
        description="It's taken off the calendar for everyone, with its comments. This can't be undone."
        confirmLabel="Delete event"
        onConfirm={async () => {
          const r = await runAction("delete_event", { event: event.id });
          if (!r.ok) return r.error;
          toast.success("Event deleted");
          navigate(paths.calendar(projectId));
        }}
      />
    </PageCard>
  );
});
