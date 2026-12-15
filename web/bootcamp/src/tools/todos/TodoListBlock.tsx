import { useState, type HTMLAttributes } from "react";
import { Link, useNavigate } from "react-router";
import { observer, useCollection } from "@vantage-ui/client/react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronDown, ChevronRight, Eye, GripVertical, MoreHorizontal } from "lucide-react";
import type { Todolists, Todos } from "@/vantage.gen";
import type { PersonLite } from "@/lib/people";
import { useDb } from "@/lib/db";
import { useProject } from "@/lib/project";
import { errorText } from "@/lib/actions";
import { paths } from "@/lib/paths";
import { cn } from "@/lib/utils";
import { RichTextView } from "@/components/RichTextView";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ProgressPie } from "./ProgressPie";
import { TodoRow } from "./TodoRow";
import { AddTodoForm } from "./AddTodoForm";
import { ListForm } from "./ListForm";

interface Props {
  list: Todolists;
  projectId: string;
  /** The list's open to-dos, in order (already loaded by the page). */
  open: Todos[];
  assignees: Map<string, { person: PersonLite }[]>;
  /** Heading links to the list's own page. */
  linkTitle?: boolean;
  /** Drag handle for the whole list (lists page). */
  listHandle?: HTMLAttributes<HTMLButtonElement>;
  /** Open to-dos can be dragged (not while filtering). */
  sortable?: boolean;
  /** Show the completed ones expanded from the start. */
  completedOpen?: boolean;
  /** A filter is on: hide the completed section and the add form. */
  filtering?: boolean;
}

/** One to-do list: pie, name, description, open to-dos, "N completed", "Add a to-do". */
export const TodoListBlock = observer(function TodoListBlock({ list, projectId, open, assignees, linkTitle, listHandle, sortable, completedOpen, filtering }: Props) {
  const { isClient } = useProject();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [showDone, setShowDone] = useState(!!completedOpen);
  const total = list.todo_count ?? 0;
  const done = list.done_count ?? 0;
  const { setNodeRef } = useDroppable({ id: `drop:${list.id}`, data: { type: "list-drop", list: list.id }, disabled: !sortable });

  if (editing) return <ListForm projectId={projectId} list={list} onDone={() => setEditing(false)} />;

  return (
    <section className="group/list" aria-labelledby={`list-${list.id}`}>
      <header className="-ml-6 flex items-center gap-1.5">
        <button type="button" aria-label="Drag to reorder lists" className={cn("cursor-grab rounded p-0.5 text-muted-foreground/50 opacity-0 hover:text-foreground group-hover/list:opacity-100", !listHandle && "invisible")} {...listHandle}>
          <GripVertical className="size-4" />
        </button>
        <ProgressPie done={done} total={total} />
        <h2 id={`list-${list.id}`} className="min-w-0 text-lg font-bold leading-tight">
          {linkTitle ? (
            <Link to={paths.todolist(projectId, list.id)} className="hover:underline">
              {list.name}
            </Link>
          ) : (
            list.name
          )}
        </h2>
        <span className="text-xs text-muted-foreground">
          {done}/{total} completed
        </span>
        {!isClient && list.client_visible && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] text-amber-900" title="Clients can see this list">
            <Eye className="size-3" /> Visible to clients
          </span>
        )}
        {!isClient && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" aria-label="List options" className="ml-1 rounded p-0.5 text-muted-foreground opacity-0 hover:bg-accent group-hover/list:opacity-100 data-[state=open]:opacity-100">
                <MoreHorizontal className="size-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onSelect={() => setEditing(true)}>Edit list</DropdownMenuItem>
              <DropdownMenuItem destructive onSelect={() => setConfirm(true)}>
                Delete list…
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </header>
      {list.description && <RichTextView html={list.description} className="mt-1 text-muted-foreground" />}

      <div ref={setNodeRef} className="mt-2 min-h-2">
        {sortable ? (
          <SortableContext items={open.map((t) => t.id)} strategy={verticalListSortingStrategy}>
            {open.map((t) => (
              <SortableTodo key={t.id} todo={t} list={list.id} projectId={projectId} assignees={(assignees.get(t.id) ?? []).map((a) => a.person)} />
            ))}
          </SortableContext>
        ) : (
          open.map((t) => <TodoRow key={t.id} todo={t} projectId={projectId} assignees={(assignees.get(t.id) ?? []).map((a) => a.person)} />)
        )}
      </div>

      {!filtering && done > 0 && (
        <div className="mt-1">
          <button type="button" onClick={() => setShowDone(!showDone)} className="flex items-center gap-1.5 py-1 text-sm text-muted-foreground hover:text-foreground">
            {showDone ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
            {done} completed
          </button>
          {showDone && <CompletedTodos list={list.id} projectId={projectId} assignees={assignees} />}
        </div>
      )}
      {!filtering && <AddTodoForm projectId={projectId} todolistId={list.id} />}

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Delete “${list.name}”?`}
        description="The list and every to-do in it are deleted for everyone. This can't be undone."
        confirmLabel="Delete list"
        onConfirm={async () => {
          const r = await list.delete();
          if (!r.ok) return errorText(r.error);
          if (!linkTitle) navigate(paths.todos(projectId));
        }}
      />
    </section>
  );
});

const SortableTodo = observer(function SortableTodo({ todo, list, projectId, assignees }: { todo: Todos; list: string; projectId: string; assignees: PersonLite[] }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: todo.id, data: { type: "todo", list } });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : undefined, position: "relative" }}>
      <TodoRow todo={todo} projectId={projectId} assignees={assignees} dragHandle={{ ...attributes, ...listeners }} dragging={isDragging} />
    </div>
  );
});

/** The ticked to-dos of one list, newest first; loaded only when the section is opened. */
const CompletedTodos = observer(function CompletedTodos({ list, projectId, assignees }: { list: string; projectId: string; assignees: Map<string, { person: PersonLite }[]> }) {
  const db = useDb();
  const { items } = useCollection(db.todos.where({ todolist: list, completed: true }).sort("completed_at", "desc"));
  return (
    <div className="pb-1">
      {items.map((t) => (
        <TodoRow key={t.id} todo={t} projectId={projectId} assignees={(assignees.get(t.id) ?? []).map((a) => a.person)} />
      ))}
    </div>
  );
});
