import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { observer, useCollection, useRecord } from "@vantage-ui/client/react";
import { toast } from "sonner";
import { MoreHorizontal } from "lucide-react";
import type { Cards } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { useProject } from "@/lib/project";
import { usePeople, personOrName } from "@/lib/people";
import { errorText, runAction } from "@/lib/actions";
import { formatStamp } from "@/lib/format";
import { paths } from "@/lib/paths";
import { fullId, isBlankHtml } from "@/lib/utils";
import { PageCard } from "@/components/PageCard";
import { EmptyState, Loading } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { PersonPicker } from "@/components/PersonPicker";
import { DatePicker } from "@/components/DatePicker";
import { RichTextEditor } from "@/components/RichTextEditor";
import { RichTextView } from "@/components/RichTextView";
import { Comments } from "@/components/Comments";
import { Boosts } from "@/components/Boosts";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { BookmarkButton } from "@/components/BookmarkButton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cardPaths, useAssigneesByCard } from "./data";
import { Steps } from "@/components/Steps";

/** One card: /projects/:p/cards/:cardKey. */
export const CardPage = observer(function CardPage() {
  const { cardKey } = useParams();
  const cardId = fullId("card", cardKey);
  const db = useDb();
  const { projectId, project } = useProject();
  const ref = useMemo(() => db.cards.ref(cardId), [db, cardId]);
  const { value: card, status } = useRecord(ref);
  const crumbs = [
    { label: project?.name, to: paths.project(projectId) },
    { label: "Card Table", to: cardPaths.table(projectId) },
    ...(card ? [{ label: card["card_column.name"] }] : []),
  ];
  if (status === "missing" || status === "error") {
    return (
      <PageCard crumbs={crumbs.slice(0, 2)}>
        <EmptyState title="This card isn't available">It may have been deleted.</EmptyState>
      </PageCard>
    );
  }
  if (!card) {
    return (
      <PageCard crumbs={crumbs}>
        <Loading />
      </PageCard>
    );
  }
  return <CardDetail card={card} crumbs={crumbs} projectId={projectId} />;
});

const CardDetail = observer(function CardDetail({ card, crumbs, projectId }: { card: Cards; crumbs: { label: string | null | undefined; to?: string }[]; projectId: string }) {
  const db = useDb();
  const navigate = useNavigate();
  const { byId } = usePeople();
  const columns = useCollection(db.card_columns.where({ project: projectId }).sort("position", "asc"));
  const assignees = useAssigneesByCard({ card: card.id }).get(card.id) ?? [];
  const [editingTitle, setEditingTitle] = useState(false);
  const [title, setTitle] = useState(card.title ?? "");
  const [editingNotes, setEditingNotes] = useState(false);
  const [notes, setNotes] = useState(card.notes ?? "");
  const [confirm, setConfirm] = useState(false);
  const addedBy = personOrName(byId, card.created_by.id, card["created_by.name"]);
  const column = columns.items.find((c) => c.id === card.card_column.id);
  // Columns in board order: triage, the columns, not now, done.
  const order = ["triage", "column", "not_now", "done"];
  const options = order.flatMap((k) => columns.items.filter((c) => c.kind === k));

  async function patch(fields: Parameters<Cards["patch"]>[0]) {
    const r = await card.patch(fields);
    if (!r.ok) toast.error(errorText(r.error));
    return r.ok;
  }

  async function move(columnId: string, onHold: boolean) {
    const r = await runAction("move_card", { card: card.id, card_column: columnId, on_hold: onHold });
    if (!r.ok) toast.error(r.error);
  }

  async function setAssignees(ids: string[]) {
    const current = assignees.map((a) => a.person.id);
    const adds = ids.filter((id) => !current.includes(id)).map((person) => db.card_assignees.create({ card: card.id, person }));
    const removes = assignees.filter((a) => !ids.includes(a.person.id)).map((a) => a.link.delete());
    const results = await Promise.all([...adds, ...removes]);
    const failed = results.find((r) => !r.ok);
    if (failed && !failed.ok) toast.error(errorText(failed.error));
  }

  return (
    <PageCard
      crumbs={crumbs}
      actions={
        <>
        <BookmarkButton kind="card" item={card.id} title={card.title} />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Card options">
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem destructive onSelect={() => setConfirm(true)}>
              Delete card…
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        </>
      }
    >
      <div className="mx-auto max-w-3xl">
        {column && (
          <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium" style={{ borderColor: column.color ?? undefined }}>
            <span className="size-2 rounded-full" style={{ backgroundColor: column.color ?? "#a5a5a5" }} />
            {column.name}
            {card.on_hold && " · On hold"}
          </span>
        )}
        {editingTitle ? (
          <form
            className="flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (title.trim() && (await patch({ title: title.trim() }))) setEditingTitle(false);
            }}
          >
            <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} className="h-10 text-xl font-bold" onKeyDown={(e) => e.key === "Escape" && setEditingTitle(false)} aria-label="Card title" />
            <Button type="submit">Save</Button>
          </form>
        ) : (
          <h1
            className="cursor-text text-2xl font-bold leading-tight"
            onClick={() => {
              setTitle(card.title ?? "");
              setEditingTitle(true);
            }}
            title="Click to edit"
          >
            {card.title}
          </h1>
        )}
        <p className="mt-1 text-xs text-muted-foreground">
          Added by {addedBy?.name ?? "someone"} {card.created_at && `on ${formatStamp(card.created_at)}`}
        </p>

        <dl className="mt-6 grid grid-cols-[7.5rem_1fr] items-start gap-x-4 gap-y-4 text-sm">
          <dt className="pt-1.5 font-medium text-muted-foreground">Column</dt>
          <dd className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Column"
              value={card.card_column.id ?? ""}
              onChange={(e) => void move(e.target.value, false)}
              className="h-8 rounded-md border bg-card px-2 text-sm shadow-xs focus:border-ring focus:outline-none"
            >
              {options.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {column?.kind === "column" && (
              <label className="inline-flex items-center gap-1.5">
                <Checkbox checked={!!card.on_hold} onCheckedChange={(v) => void move(column.id, v === true)} /> On hold
              </label>
            )}
          </dd>
          <dt className="pt-1.5 font-medium text-muted-foreground">Assigned to</dt>
          <dd>
            <PersonPicker projectId={projectId} value={assignees.map((a) => a.person.id)} known={assignees.map((a) => a.person)} onChange={(ids) => void setAssignees(ids)} membersOnly placeholder="Assign people…" />
          </dd>
          <dt className="pt-1.5 font-medium text-muted-foreground">Due on</dt>
          <dd>
            <DatePicker value={card.due_on} onChange={(d) => void patch({ due_on: d })} placeholder="No due date" />
          </dd>
          <dt className="pt-1.5 font-medium text-muted-foreground">Notes</dt>
          <dd>
            {editingNotes ? (
              <div>
                <RichTextEditor value={notes} onChange={setNotes} autoFocus placeholder="Notes (optional)…" />
                <div className="mt-2 flex gap-2">
                  <Button
                    size="sm"
                    onClick={async () => {
                      if (await patch({ notes: isBlankHtml(notes) ? "" : notes })) setEditingNotes(false);
                    }}
                  >
                    Save notes
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditingNotes(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : isBlankHtml(card.notes) ? (
              <button
                type="button"
                className="pt-1.5 text-primary hover:underline"
                onClick={() => {
                  setNotes("");
                  setEditingNotes(true);
                }}
              >
                Add notes
              </button>
            ) : (
              <div
                className="-mx-2 cursor-text rounded-md px-2 py-1 hover:bg-muted/50"
                onClick={() => {
                  setNotes(card.notes ?? "");
                  setEditingNotes(true);
                }}
                title="Click to edit"
              >
                <RichTextView html={card.notes} />
              </div>
            )}
          </dd>
          <dt className="pt-1 font-medium text-muted-foreground">Steps</dt>
          <dd>
            <Steps parent={{ kind: "card", id: card.id }} projectId={projectId} membersOnly />
          </dd>
        </dl>

        <div className="mt-6">
          <Boosts target={{ card: card.id }} />
        </div>

        <Comments kind="card" item={card.id} />
      </div>

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Delete this card?"
        description="It's deleted for everyone, with its steps and comments. This can't be undone."
        confirmLabel="Delete card"
        onConfirm={async () => {
          const r = await runAction("delete_card", { card: card.id });
          if (!r.ok) return r.error;
          navigate(cardPaths.table(projectId));
        }}
      />
    </PageCard>
  );
});
