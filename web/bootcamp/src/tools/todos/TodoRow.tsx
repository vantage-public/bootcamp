import { useState, type HTMLAttributes, type ReactNode } from "react";
import { Link } from "react-router";
import { observer } from "@vantage-ui/client/react";
import { toast } from "sonner";
import { CalendarDays, CircleCheck, FileText, GripVertical, MessageSquare } from "lucide-react";
import type { Todos } from "@/vantage.gen";
import type { PersonLite } from "@/lib/people";
import { errorText } from "@/lib/actions";
import { dueState, formatDue } from "@/lib/format";
import { paths } from "@/lib/paths";
import { cn, isBlankHtml } from "@/lib/utils";
import { useProject } from "@/lib/project";
import { useSession } from "@/lib/session";
import { Checkbox } from "@/components/ui/checkbox";
import { Tooltip } from "@/components/ui/tooltip";
import { PersonChip } from "@/components/Avatar";

const DUE_CLASS = { overdue: "text-destructive bg-destructive/10", today: "text-amber-700 bg-amber-100", soon: "text-foreground/80 bg-secondary", later: "text-foreground/70 bg-secondary" } as const;

/** Tick or untick through the row actions (they write who/when and the activity line). */
export function useTick(todo: Todos) {
  const [pending, setPending] = useState<boolean | null>(null);
  async function tick(next: boolean) {
    setPending(next);
    const r = next ? await todo.complete_todo() : await todo.reopen_todo();
    if (!r.ok) {
      toast.error(errorText(r.error));
      setPending(null);
    }
    // On success the server's change arrives and the row moves; keep the pending look until then.
    setTimeout(() => setPending(null), 1500);
  }
  return { checked: pending ?? !!todo.completed, tick };
}

/**
 * May the signed-in person tick this to-do or step? The server's rule (lib/team.rhai
 * tick_refusal): the project's team always; a client only what is assigned to them. Pass the
 * person ids that make it theirs (a to-do's assignees; a step's assignee and its to-do's).
 */
export function useCanTick(ownerIds: readonly (string | null | undefined)[]): boolean {
  const { isClient } = useProject();
  const { me } = useSession();
  return !isClient || (!!me && ownerIds.includes(me.id));
}

/** A tick box a client can't use: disabled, with the reason on hover (a span, since a disabled button gets no hover). */
export function TickLock({ locked, what, children }: { locked: boolean; what: "to-dos" | "steps"; children: ReactNode }) {
  if (!locked) return <>{children}</>;
  return (
    <Tooltip content={`You can only tick ${what} assigned to you`}>
      <span tabIndex={0} className="inline-flex cursor-not-allowed">
        {children}
      </span>
    </Tooltip>
  );
}

export function DueBadge({ due, done }: { due: string | null | undefined; done?: boolean }) {
  if (!due) return null;
  const state = done ? "later" : (dueState(due) ?? "later");
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-xs", DUE_CLASS[state])}>
      <CalendarDays className="size-3" />
      {formatDue(due)}
    </span>
  );
}

/** One to-do in a list: tick box, title, assignees, due date, steps, comments, notes marker. */
export const TodoRow = observer(function TodoRow({
  todo,
  assignees,
  projectId,
  dragHandle,
  dragging,
}: {
  todo: Todos;
  assignees: PersonLite[];
  projectId: string;
  dragHandle?: HTMLAttributes<HTMLButtonElement>;
  dragging?: boolean;
}) {
  const { checked, tick } = useTick(todo);
  const canTick = useCanTick(assignees.map((p) => p.id));
  const done = !!todo.completed;
  const steps = todo.step_count ?? 0;
  const comments = todo.comment_count ?? 0;
  return (
    <div className={cn("group/row -ml-6 flex items-start gap-1.5 rounded-md py-1 pr-1", dragging && "bg-accent shadow-md")}>
      <button
        type="button"
        aria-label="Drag to reorder"
        className={cn("mt-0.5 cursor-grab rounded p-0.5 text-muted-foreground/50 opacity-0 hover:text-foreground group-hover/row:opacity-100", !dragHandle && "invisible")}
        {...dragHandle}
      >
        <GripVertical className="size-4" />
      </button>
      <TickLock locked={!canTick} what="to-dos">
        <Checkbox className="mt-[3px]" checked={checked} disabled={!canTick} onCheckedChange={(v) => void tick(v === true)} aria-label={done ? "Mark incomplete" : "Mark complete"} />
      </TickLock>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1 pl-1">
        <Link to={paths.todo(projectId, todo.id)} className={cn("text-[15px] leading-snug hover:underline", (done || checked) && "text-muted-foreground line-through decoration-muted-foreground/60")}>
          {todo.title}
        </Link>
        {!isBlankHtml(todo.notes) && <FileText className="size-3.5 text-muted-foreground" aria-label="Has notes" />}
        {comments > 0 && (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground" title={`${comments} comment${comments === 1 ? "" : "s"}`}>
            <MessageSquare className="size-3" />
            {comments}
          </span>
        )}
        {assignees.map((p) => (
          <PersonChip key={p.id} person={p} />
        ))}
        <DueBadge due={todo.due_on} done={done} />
        {steps > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-1.5 py-0.5 text-xs text-foreground/80" title="Steps done">
            <CircleCheck className="size-3" />
            {todo.steps_done ?? 0}/{steps}
          </span>
        )}
      </div>
    </div>
  );
});
