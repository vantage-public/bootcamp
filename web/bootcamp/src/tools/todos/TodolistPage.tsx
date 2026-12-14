import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router";
import { observer, useCollection, useRecord } from "@vantage-ui/client/react";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { toast } from "sonner";
import { useDb } from "@/lib/db";
import { useProject } from "@/lib/project";
import { errorText } from "@/lib/actions";
import { paths } from "@/lib/paths";
import { fullId } from "@/lib/utils";
import { PageCard } from "@/components/PageCard";
import { EmptyState, Loading } from "@/components/EmptyState";
import { TodoListBlock } from "./TodoListBlock";
import { sameOrder, useAssigneesByTodo, withOrder } from "./data";

/** One list on its own page: /projects/:p/todos/lists/:listKey. */
export const TodolistPage = observer(function TodolistPage() {
  const { listKey } = useParams();
  const listId = fullId("todolist", listKey);
  const db = useDb();
  const { projectId, project } = useProject();
  const ref = useMemo(() => db.todolists.ref(listId), [db, listId]);
  const { value: list, status } = useRecord(ref);
  const open = useCollection(db.todos.where({ todolist: listId, completed: false }).sort("position", "asc"));
  const assignees = useAssigneesByTodo({ project: projectId });
  const [order, setOrder] = useState<string[] | undefined>();
  const rows = withOrder(open.items, order);

  useEffect(() => {
    if (order && sameOrder(open.items, order)) setOrder(undefined);
  }, [open.items, order]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  async function onDragEnd(e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id) return;
    const ids = rows.map((t) => t.id);
    const to = ids.indexOf(String(e.over.id));
    if (to < 0) return;
    const next = arrayMove(ids, ids.indexOf(String(e.active.id)), to);
    setOrder(next);
    const results = await Promise.all(withOrder(open.items, next).map((t, i) => (t.position === i + 1 ? null : t.patch({ position: i + 1 }))));
    const failed = results.find((r) => r && !r.ok);
    if (failed && !failed.ok) {
      toast.error(errorText(failed.error));
      setOrder(undefined);
    }
  }

  const crumbs = [
    { label: project?.name, to: paths.project(projectId) },
    { label: "To-dos", to: paths.todos(projectId) },
  ];
  if (status === "missing" || status === "error") {
    return (
      <PageCard crumbs={crumbs}>
        <EmptyState title="This list isn't available">It may have been deleted.</EmptyState>
      </PageCard>
    );
  }
  return (
    <PageCard crumbs={crumbs}>
      <div className="mx-auto max-w-3xl pl-6">
        {!list ? (
          <Loading />
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <TodoListBlock list={list} projectId={projectId} open={rows} assignees={assignees} sortable completedOpen />
          </DndContext>
        )}
      </div>
    </PageCard>
  );
});
