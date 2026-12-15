// The steps of a to-do or a card: tick, rename, assign one person, due date, delete; add at the
// end. One query per item (its steps, by position).
//
//   <Steps parent={{ kind: "todo", id: todo.id }} projectId={projectId} parentAssignees={ids} />
//   <Steps parent={{ kind: "card", id: card.id }} projectId={projectId} membersOnly />
//
// `membersOnly` limits the assignee picker to the team (cards are team-only). `parentAssignees`
// (the to-do's assignees) also make its steps a client's to tick (lib/team.rhai tick_refusal).
// A client of the project assigns nobody (lib/team.rhai assign_refusal): no assignee pickers.
import { useState } from "react";
import { observer, useCollection } from "@vantage-ui/client/react";
import { toast } from "sonner";
import { Plus, X } from "lucide-react";
import type { CardSteps, TodoSteps } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { usePeople, personOrName } from "@/lib/people";
import { useProject } from "@/lib/project";
import { errorText } from "@/lib/actions";
import { cn } from "@/lib/utils";
import { DueBadge, TickLock, useCanTick } from "@/tools/todos/TodoRow";
import { Checkbox } from "./ui/checkbox";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { PersonPicker } from "./PersonPicker";
import { DatePicker } from "./DatePicker";
import { PersonChip } from "./Avatar";

export type StepParent = { kind: "todo"; id: string } | { kind: "card"; id: string };
type Step = TodoSteps | CardSteps;
type StepFields = { title?: string; done?: boolean; assignee?: string | null; due_on?: string | null };

export const Steps = observer(function Steps({ parent, projectId, membersOnly, parentAssignees }: { parent: StepParent; projectId: string; membersOnly?: boolean; parentAssignees?: readonly string[] }) {
  const db = useDb();
  const { isTeam } = useProject();
  const { items } = useCollection<Step>(parent.kind === "todo" ? db.todo_steps.where({ todo: parent.id }).sort("position", "asc") : db.card_steps.where({ card: parent.id }).sort("position", "asc"));
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [assignee, setAssignee] = useState<string[]>([]);
  const [due, setDue] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function add() {
    if (!title.trim()) return;
    setBusy(true);
    const position = (items[items.length - 1]?.position ?? 0) + 1;
    const fields = { title: title.trim(), position, done: false, assignee: isTeam ? (assignee[0] ?? null) : null, due_on: due };
    const r = parent.kind === "todo" ? await db.todo_steps.create({ todo: parent.id, ...fields }) : await db.card_steps.create({ card: parent.id, ...fields });
    setBusy(false);
    if (!r.ok) return toast.error(errorText(r.error));
    setTitle("");
    setAssignee([]);
    setDue(null);
  }

  return (
    <div className="flex flex-col gap-1">
      {items.map((s) => (
        <StepRow key={s.id} step={s} projectId={projectId} membersOnly={membersOnly} parentAssignees={parentAssignees} />
      ))}
      {adding ? (
        <form
          className="mt-1 flex flex-col gap-2 rounded-md border bg-muted/30 p-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            void add();
          }}
        >
          <Input autoFocus placeholder="Describe this step…" value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setAdding(false)} />
          <div className="flex flex-wrap items-center gap-2">
            {isTeam && (
              <div className="w-56">
                <PersonPicker projectId={projectId} value={assignee} onChange={setAssignee} single membersOnly={membersOnly} placeholder="Assign someone…" />
              </div>
            )}
            <DatePicker value={due} onChange={setDue} placeholder="Due date…" />
            <Button size="sm" type="submit" disabled={busy || !title.trim()}>
              Add step
            </Button>
            <Button size="sm" type="button" variant="ghost" onClick={() => setAdding(false)}>
              Done
            </Button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setAdding(true)} className="flex items-center gap-1.5 self-start py-1 text-sm text-primary hover:underline">
          <Plus className="size-4" /> Add a step
        </button>
      )}
    </div>
  );
});

const StepRow = observer(function StepRow({ step, projectId, membersOnly, parentAssignees }: { step: Step; projectId: string; membersOnly?: boolean; parentAssignees?: readonly string[] }) {
  const { byId } = usePeople();
  const canTick = useCanTick([step.assignee.id, ...(parentAssignees ?? [])]);
  const { isTeam } = useProject();
  const who = personOrName(byId, step.assignee.id, step["assignee.name"]);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(step.title ?? "");

  async function save(fields: StepFields) {
    const r = await (step as TodoSteps).patch(fields);
    if (!r.ok) toast.error(errorText(r.error));
  }

  return (
    <div className="group/step flex items-center gap-2 rounded-md px-1 py-0.5 hover:bg-muted/50">
      <TickLock locked={!canTick} what="steps">
        <Checkbox checked={!!step.done} disabled={!canTick} onCheckedChange={(v) => void save({ done: v === true })} aria-label={step.done ? "Mark step not done" : "Mark step done"} />
      </TickLock>
      {editing ? (
        <Input
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => {
            setEditing(false);
            if (title.trim() && title !== step.title) void save({ title: title.trim() });
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key === "Escape") {
              setTitle(step.title ?? "");
              setEditing(false);
            }
          }}
          className="h-7 flex-1"
        />
      ) : (
        <button type="button" onClick={() => setEditing(true)} className={cn("flex-1 text-left text-sm", step.done && "text-muted-foreground line-through")}>
          {step.title}
        </button>
      )}
      {isTeam ? (
        <PersonPicker projectId={projectId} value={step.assignee.id ? [step.assignee.id] : []} onChange={(ids) => void save({ assignee: ids[0] ?? null })} single membersOnly={membersOnly}>
          <button type="button" className="rounded-full text-xs text-muted-foreground hover:bg-accent">
            {who ? <PersonChip person={who} /> : <span className="px-2 opacity-0 group-hover/step:opacity-100">Assign</span>}
          </button>
        </PersonPicker>
      ) : (
        who && <span className="text-xs"><PersonChip person={who} /></span>
      )}
      <DatePicker value={step.due_on} onChange={(d) => void save({ due_on: d })}>
        <button type="button" className="text-xs text-muted-foreground">
          {step.due_on ? <DueBadge due={step.due_on} done={!!step.done} /> : <span className="px-2 opacity-0 group-hover/step:opacity-100">Due date</span>}
        </button>
      </DatePicker>
      <button
        type="button"
        aria-label="Delete step"
        onClick={async () => {
          const r = await step.delete();
          if (!r.ok) toast.error(errorText(r.error));
        }}
        className="rounded p-0.5 text-muted-foreground opacity-0 hover:bg-accent hover:text-destructive group-hover/step:opacity-100"
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
});
