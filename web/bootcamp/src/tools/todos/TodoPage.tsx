import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { observer, useRecord } from "@vantage-ui/client/react";
import { toast } from "sonner";
import { MoreHorizontal } from "lucide-react";
import type { Todos } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { useProject } from "@/lib/project";
import { usePeople, personOrName } from "@/lib/people";
import { errorText } from "@/lib/actions";
import { formatStamp } from "@/lib/format";
import { paths } from "@/lib/paths";
import { cn, fullId, isBlankHtml } from "@/lib/utils";
import { PageCard } from "@/components/PageCard";
import { EmptyState, Loading } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { PersonPicker } from "@/components/PersonPicker";
import { PersonChip } from "@/components/Avatar";
import { DatePicker } from "@/components/DatePicker";
import { RichTextEditor } from "@/components/RichTextEditor";
import { RichTextView } from "@/components/RichTextView";
import { Comments } from "@/components/Comments";
import { Boosts } from "@/components/Boosts";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { BookmarkButton } from "@/components/BookmarkButton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAssigneesByTodo } from "./data";
import { TickLock, useCanTick, useTick } from "./TodoRow";
import { Steps } from "@/components/Steps";

/** One to-do: /projects/:p/todos/:todoKey. */
export const TodoPage = observer(function TodoPage() {
  const { todoKey } = useParams();
  const todoId = fullId("todo", todoKey);
  const db = useDb();
  const { projectId, project } = useProject();
  const ref = useMemo(() => db.todos.ref(todoId), [db, todoId]);
  const { value: todo, status } = useRecord(ref);

  const crumbs = [
    { label: project?.name, to: paths.project(projectId) },
    { label: "To-dos", to: paths.todos(projectId) },
    ...(todo?.todolist.id ? [{ label: todo["todolist.name"], to: paths.todolist(projectId, todo.todolist.id) }] : []),
  ];
  if (status === "missing" || status === "error") {
    return (
      <PageCard crumbs={crumbs.slice(0, 2)}>
        <EmptyState title="This to-do isn't available">It may have been deleted.</EmptyState>
      </PageCard>
    );
  }
  if (!todo) {
    return (
      <PageCard crumbs={crumbs}>
        <Loading />
      </PageCard>
    );
  }
  return <TodoDetail todo={todo} crumbs={crumbs} projectId={projectId} />;
});

const TodoDetail = observer(function TodoDetail({ todo, crumbs, projectId }: { todo: Todos; crumbs: { label: string | null | undefined; to?: string }[]; projectId: string }) {
  const db = useDb();
  const navigate = useNavigate();
  const { byId } = usePeople();
  const { checked, tick } = useTick(todo);
  const assignees = useAssigneesByTodo({ todo: todo.id }).get(todo.id) ?? [];
  const assigneeIds = assignees.map((a) => a.person.id);
  const canTick = useCanTick(assigneeIds);
  const { isTeam } = useProject();
  const [editingTitle, setEditingTitle] = useState(false);
  const [title, setTitle] = useState(todo.title ?? "");
  const [editingNotes, setEditingNotes] = useState(false);
  const [notes, setNotes] = useState(todo.notes ?? "");
  const [confirm, setConfirm] = useState(false);
  const addedBy = personOrName(byId, todo.created_by.id, todo["created_by.name"]);
  const doneBy = personOrName(byId, todo.completed_by.id, todo["completed_by.name"]);

  async function patch(fields: Parameters<Todos["patch"]>[0]) {
    const r = await todo.patch(fields);
    if (!r.ok) toast.error(errorText(r.error));
    return r.ok;
  }

  async function setAssignees(ids: string[]) {
    const current = assignees.map((a) => a.person.id);
    const adds = ids.filter((id) => !current.includes(id)).map((person) => db.todo_assignees.create({ todo: todo.id, person }));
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
        <BookmarkButton kind="todo" item={todo.id} title={todo.title} />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="To-do options">
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem destructive onSelect={() => setConfirm(true)}>
              Delete to-do…
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        </>
      }
    >
      <div className="mx-auto max-w-3xl">
        <div className="flex items-start gap-3">
          <TickLock locked={!canTick} what="to-dos">
            <Checkbox className="mt-1.5 size-6" checked={checked} disabled={!canTick} onCheckedChange={(v) => void tick(v === true)} aria-label={todo.completed ? "Mark incomplete" : "Mark complete"} />
          </TickLock>
          {editingTitle ? (
            <form
              className="flex flex-1 gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                if (title.trim() && (await patch({ title: title.trim() }))) setEditingTitle(false);
              }}
            >
              <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} className="h-10 text-xl font-bold" onKeyDown={(e) => e.key === "Escape" && setEditingTitle(false)} />
              <Button type="submit">Save</Button>
            </form>
          ) : (
            <h1
              className={cn("flex-1 cursor-text text-2xl font-bold leading-tight", checked && "text-muted-foreground line-through")}
              onClick={() => {
                setTitle(todo.title ?? "");
                setEditingTitle(true);
              }}
              title="Click to edit"
            >
              {todo.title}
            </h1>
          )}
        </div>
        <p className="mt-1 pl-9 text-xs text-muted-foreground">
          Added by {addedBy?.name ?? "someone"} {todo.created_at && `on ${formatStamp(todo.created_at)}`}
          {todo.completed && doneBy && ` · Completed by ${doneBy.name}${todo.completed_at ? ` on ${formatStamp(todo.completed_at)}` : ""}`}
        </p>

        <dl className="mt-6 grid grid-cols-[7.5rem_1fr] items-start gap-x-4 gap-y-4 pl-9 text-sm">
          <dt className="pt-1.5 font-medium text-muted-foreground">Assigned to</dt>
          <dd>
            {isTeam ? (
              <PersonPicker projectId={projectId} value={assigneeIds} known={assignees.map((a) => a.person)} onChange={(ids) => void setAssignees(ids)} placeholder="Assign people…" />
            ) : (
              // A client sees who it is assigned to but doesn't change it (the server refuses it).
              <div className="flex flex-wrap gap-1.5 pt-1">
                {assignees.length ? assignees.map((a) => <PersonChip key={a.person.id} person={a.person} />) : <span className="text-muted-foreground">Nobody</span>}
              </div>
            )}
          </dd>
          <dt className="pt-1.5 font-medium text-muted-foreground">Due on</dt>
          <dd>
            <DatePicker value={todo.due_on} onChange={(d) => void patch({ due_on: d })} placeholder="No due date" />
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
            ) : isBlankHtml(todo.notes) ? (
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
                className="cursor-text rounded-md px-2 py-1 -mx-2 hover:bg-muted/50"
                onClick={() => {
                  setNotes(todo.notes ?? "");
                  setEditingNotes(true);
                }}
                title="Click to edit"
              >
                <RichTextView html={todo.notes} />
              </div>
            )}
          </dd>
          <dt className="pt-1 font-medium text-muted-foreground">Steps</dt>
          <dd>
            <Steps parent={{ kind: "todo", id: todo.id }} projectId={projectId} parentAssignees={assigneeIds} />
          </dd>
        </dl>

        <div className="mt-6 pl-9">
          <Boosts target={{ todo: todo.id }} />
        </div>

        <Comments kind="todo" item={todo.id} />
      </div>

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Delete this to-do?"
        description="It's deleted for everyone, with its steps and comments. This can't be undone."
        confirmLabel="Delete to-do"
        onConfirm={async () => {
          const list = todo.todolist.id;
          const r = await todo.delete();
          if (!r.ok) return errorText(r.error);
          navigate(list ? paths.todolist(projectId, list) : paths.todos(projectId));
        }}
      />
    </PageCard>
  );
});
