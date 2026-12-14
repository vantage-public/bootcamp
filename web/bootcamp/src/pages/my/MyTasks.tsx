// /my/tasks: open to-dos assigned to me, or that I assigned to others, grouped by project.
import { useState } from "react";
import { Link } from "react-router";
import { observer, useCollection } from "@vantage-ui/client/react";
import { CheckSquare } from "lucide-react";
import type { TodoAssignees } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { useMe } from "@/lib/session";
import { usePeople, personOrName } from "@/lib/people";
import { paths } from "@/lib/paths";
import { cn } from "@/lib/utils";
import { PageCard, PageTitle } from "@/components/PageCard";
import { EmptyState, Loading } from "@/components/EmptyState";
import { PersonChip } from "@/components/Avatar";
import { DueBadge } from "@/tools/todos/TodoRow";

type Tab = "mine" | "assigned";

/**
 * One query per tab over the to-do assignee links (with the to-do's due date, list and
 * project carried on each link), filtered and sorted by the server: soonest due first.
 */
export const MyTasks = observer(function MyTasks() {
  const db = useDb();
  const me = useMe();
  const [tab, setTab] = useState<Tab>("mine");
  const where = tab === "mine" ? { person: me.id, todo_completed: false } : { todo_created_by: me.id, todo_completed: false, person: { ne: me.id } };
  const { items, loadState, error } = useCollection(db.todo_assignees.where(where).sort("todo_due_on", "asc"));

  // Group by project; inside a project keep the server's order (soonest due first).
  const groups = new Map<string, { name: string; rows: TodoAssignees[] }>();
  for (const a of items) {
    const k = a.project.id ?? "";
    const g = groups.get(k) ?? { name: a["project.name"] ?? "Project", rows: [] };
    g.rows.push(a);
    groups.set(k, g);
  }

  return (
    <PageCard width="narrow">
      <PageTitle title="My Tasks">
        <div className="inline-flex rounded-md border bg-muted p-0.5" role="tablist">
          {(
            [
              ["mine", "Assigned to me"],
              ["assigned", "Stuff I've assigned"],
            ] as const
          ).map(([k, label]) => (
            <button key={k} role="tab" aria-selected={tab === k} type="button" onClick={() => setTab(k)} className={cn("rounded px-3 py-1 text-sm", tab === k ? "bg-card font-medium shadow-xs" : "text-muted-foreground hover:text-foreground")}>
              {label}
            </button>
          ))}
        </div>
      </PageTitle>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {loadState === "loading" && items.length === 0 ? (
        <Loading />
      ) : items.length === 0 ? (
        <EmptyState icon={CheckSquare} title={tab === "mine" ? "Nothing on your plate" : "You haven't assigned anything open"}>
          {tab === "mine" ? "To-dos assigned to you show up here." : "Open to-dos you made and gave to someone else show up here."}
        </EmptyState>
      ) : (
        <div className="mx-auto flex max-w-2xl flex-col gap-6">
          {[...groups.entries()].map(([project, g]) => (
            <section key={project}>
              <h2 className="mb-1.5 border-b pb-1 text-sm font-bold">
                <Link to={paths.todos(project)} className="hover:underline">
                  {g.name}
                </Link>
              </h2>
              <ul className="flex flex-col">
                {g.rows.map((a) => (
                  <TaskRow key={a.id} link={a} showPerson={tab === "assigned"} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </PageCard>
  );
});

const TaskRow = observer(function TaskRow({ link, showPerson }: { link: TodoAssignees; showPerson: boolean }) {
  const { byId } = usePeople();
  const project = link.project.id ?? "";
  const todo = link.todo.id ?? "";
  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-1 py-1.5">
      <Link to={paths.todo(project, todo)} className="text-[15px] hover:underline">
        {link["todo.title"]}
      </Link>
      {showPerson && <PersonChip person={personOrName(byId, link.person.id, link["person.name"])} />}
      <DueBadge due={link.todo_due_on} />
      <span className="text-xs text-muted-foreground">in {link.todo_list_name}</span>
    </li>
  );
});
