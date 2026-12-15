// Loading helpers for the to-do screens: each is one server query for a whole screen, grouped
// here by its parent so no row loads anything of its own.
import { useCollection } from "@vantage-ui/client/react";
import type { TodoAssignees, Todos } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { usePeople, personOrName, type PersonLite } from "@/lib/people";

/** Every assignee link of a project (or of one to-do), as people per to-do id. */
export function useAssigneesByTodo(where: { project: string } | { todo: string }) {
  const db = useDb();
  const { items } = useCollection(db.todo_assignees.where(where));
  const { byId } = usePeople();
  const map = new Map<string, { link: TodoAssignees; person: PersonLite }[]>();
  for (const a of items) {
    const todo = a.todo.id ?? "";
    const person = personOrName(byId, a.person.id, a["person.name"]);
    if (!person) continue;
    map.set(todo, [...(map.get(todo) ?? []), { link: a, person }]);
  }
  return map;
}

/** Split a server-sorted list of to-dos by their list, keeping the server's order inside each. */
export function groupByList(todos: readonly Todos[]): Map<string, Todos[]> {
  const map = new Map<string, Todos[]>();
  for (const t of todos) {
    const k = t.todolist.id ?? "";
    map.set(k, [...(map.get(k) ?? []), t]);
  }
  return map;
}

/** Apply a pending drag order (ids) to rows until the server's order catches up. */
export function withOrder<T extends { id: string }>(rows: readonly T[], order: string[] | undefined): T[] {
  if (!order) return [...rows];
  const at = new Map(order.map((id, i) => [id, i]));
  return [...rows].sort((a, b) => (at.get(a.id) ?? 1e9) - (at.get(b.id) ?? 1e9));
}

export function sameOrder(rows: readonly { id: string }[], order: string[] | undefined): boolean {
  if (!order) return true;
  const ids = rows.map((r) => r.id);
  return ids.length === order.length && ids.every((id, i) => id === order[i]);
}
