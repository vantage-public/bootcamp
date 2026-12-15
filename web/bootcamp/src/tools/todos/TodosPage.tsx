import { useEffect, useState } from "react";
import { observer, useCollection } from "@vantage-ui/client/react";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type CollisionDetection, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { toast } from "sonner";
import { ListChecks, Plus, Search } from "lucide-react";
import type { Todolists, Todos } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { useProject } from "@/lib/project";
import { errorText } from "@/lib/actions";
import { paths } from "@/lib/paths";
import { PageCard, PageTitle } from "@/components/PageCard";
import { EmptyState, Loading } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { MoveFromBasecamp } from "@/components/MoveFromBasecamp";
import { TodoListBlock } from "./TodoListBlock";
import { ListForm } from "./ListForm";
import { groupByList, sameOrder, useAssigneesByTodo, withOrder } from "./data";

/**
 * The project's to-dos: every list with its open to-dos. Three queries for the whole page:
 * the lists, the open to-dos (narrowed by the filter box on the server), the assignee links.
 * Drag a to-do (within or across lists) or a list by its handle; positions are saved.
 */
export const TodosPage = observer(function TodosPage() {
  const db = useDb();
  const { projectId, project, isClient } = useProject();
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [listOrder, setListOrder] = useState<string[] | undefined>();
  const [todoOrder, setTodoOrder] = useState<Record<string, string[]>>({});

  // Debounce the filter box so each keystroke isn't a new server query.
  useEffect(() => {
    const t = setTimeout(() => setQuery(filter.trim()), 250);
    return () => clearTimeout(t);
  }, [filter]);

  const lists = useCollection(db.todolists.where({ project: projectId }).sort("position", "asc"));
  const openWhere: Record<string, unknown> = { project: projectId, completed: false };
  if (query) openWhere.title = { like: query };
  const open = useCollection(db.todos.where(openWhere).sort("position", "asc"));
  const assignees = useAssigneesByTodo({ project: projectId });
  const byList = groupByList(open.items);

  // Drop a pending order once the server's order matches it.
  useEffect(() => {
    if (listOrder && sameOrder(lists.items, listOrder)) setListOrder(undefined);
  }, [lists.items, listOrder]);
  useEffect(() => {
    const next = { ...todoOrder };
    let changed = false;
    for (const [list, order] of Object.entries(todoOrder)) {
      if (sameOrder(byList.get(list) ?? [], order)) {
        delete next[list];
        changed = true;
      }
    }
    if (changed) setTodoOrder(next);
  });

  // A dragged list only lands on lists; a dragged to-do on to-dos or a list's drop area.
  const collision: CollisionDetection = (args) => {
    const type = args.active.data.current?.type;
    const droppableContainers = args.droppableContainers.filter((c) => (type === "list" ? c.data.current?.type === "list" : c.data.current?.type !== "list"));
    return closestCenter({ ...args, droppableContainers });
  };
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const shownLists = withOrder(lists.items, listOrder);
  const todosOf = (list: string) => withOrder(byList.get(list) ?? [], todoOrder[list]);
  const filtering = query !== "";
  const visibleLists = filtering ? shownLists.filter((l) => (byList.get(l.id) ?? []).length > 0) : shownLists;

  async function savePositions(rows: (Todos | Todolists)[], extra?: { id: string; todolist: string }) {
    const writes = rows.map((row, i) => {
      const position = i + 1;
      if (extra && row.id === extra.id) return (row as Todos).patch({ position, todolist: extra.todolist });
      return row.position === position ? null : row.patch({ position } as never);
    });
    const results = await Promise.all(writes.filter(Boolean));
    const failed = results.find((r) => r && !r.ok);
    if (failed && !failed.ok) {
      toast.error(errorText(failed.error));
      setListOrder(undefined);
      setTodoOrder({});
    }
  }

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const a = active.data.current as { type: string; list?: string } | undefined;
    const o = over.data.current as { type: string; list?: string } | undefined;
    if (a?.type === "list") {
      const ids = shownLists.map((l) => l.id);
      const target = ids.indexOf(o?.list ?? String(over.id));
      if (target < 0) return;
      const next = arrayMove(ids, ids.indexOf(String(active.id)), target);
      setListOrder(next);
      void savePositions(withOrder(lists.items, next));
      return;
    }
    if (a?.type !== "todo" || !a.list || !o?.list) return;
    const from = a.list;
    const to = o.list;
    const source = todosOf(from);
    const moving = source.find((t) => t.id === active.id);
    if (!moving) return;
    if (from === to) {
      const ids = source.map((t) => t.id);
      const next = arrayMove(ids, ids.indexOf(String(active.id)), o.type === "todo" ? ids.indexOf(String(over.id)) : ids.length - 1);
      setTodoOrder({ ...todoOrder, [from]: next });
      void savePositions(withOrder(source, next));
      return;
    }
    // Into another list: at the to-do it was dropped on, or at the end.
    const target = todosOf(to).filter((t) => t.id !== moving.id);
    const at = o.type === "todo" ? Math.max(0, target.findIndex((t) => t.id === over.id)) : target.length;
    const rows = [...target.slice(0, at), moving, ...target.slice(at)];
    setTodoOrder({ ...todoOrder, [to]: rows.map((r) => r.id), [from]: source.filter((t) => t.id !== moving.id).map((t) => t.id) });
    void savePositions(rows, { id: moving.id, todolist: to });
  }

  const loading = lists.loadState === "loading" && lists.items.length === 0;

  return (
    <PageCard crumbs={[{ label: project?.name, to: paths.project(projectId) }]}>
      <PageTitle title="To-dos">
        {!isClient && (
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus /> New list
          </Button>
        )}
        <MoveFromBasecamp tools={["todolist", "todo"]} />
        <div className="relative">
          <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter to-dos…"
            aria-label="Filter to-dos"
            className="h-8 w-48 rounded-md border bg-card pl-7 pr-2 text-sm shadow-xs focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
          />
        </div>
      </PageTitle>

      <div className="mx-auto flex max-w-3xl flex-col gap-8 pl-6">
        {adding && <ListForm projectId={projectId} position={(lists.items[lists.items.length - 1]?.position ?? 0) + 1} onDone={() => setAdding(false)} />}
        {open.error && <p className="text-sm text-destructive">{open.error}</p>}
        {loading ? (
          <Loading />
        ) : visibleLists.length === 0 ? (
          filtering ? (
            <EmptyState icon={Search} title="No to-dos match">
              Nothing open matches “{query}”.
            </EmptyState>
          ) : (
            !adding && (
              <EmptyState icon={ListChecks} title="No to-do lists yet" action={!isClient && <Button onClick={() => setAdding(true)}>Make the first list</Button>}>
                Lists group the work: a launch checklist, a week's errands, the steps of a process.
              </EmptyState>
            )
          )
        ) : (
          <DndContext sensors={sensors} collisionDetection={collision} onDragEnd={onDragEnd}>
            <SortableContext items={visibleLists.map((l) => l.id)} strategy={verticalListSortingStrategy}>
              {visibleLists.map((l) => (
                <SortableList key={l.id} list={l} projectId={projectId} open={todosOf(l.id)} assignees={assignees} filtering={filtering} canDrag={!filtering && !isClient} />
              ))}
            </SortableContext>
          </DndContext>
        )}
      </div>
    </PageCard>
  );
});

const SortableList = observer(function SortableList({ list, projectId, open, assignees, filtering, canDrag }: { list: Todolists; projectId: string; open: Todos[]; assignees: ReturnType<typeof useAssigneesByTodo>; filtering: boolean; canDrag: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: list.id, data: { type: "list", list: list.id }, disabled: !canDrag });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.6 : 1 }}>
      <TodoListBlock list={list} projectId={projectId} open={open} assignees={assignees} linkTitle listHandle={canDrag ? { ...attributes, ...listeners } : undefined} sortable={!filtering} filtering={filtering} />
    </div>
  );
});
