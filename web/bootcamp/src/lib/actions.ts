// Calling the API's project actions (action/*.yaml listed under `actions:` in api/bootcamp.yaml).
//
//   const r = await runAction("add_todo", { todolist, title });
//   if (!r.ok) toast.error(r.error); else navigate(todoPath(projectId, r.value.todo));
//
// Row actions are methods on the model instead: `await todo.complete_todo()`.
// Plain writes go through the model: `db.todo_steps.create({...})`, `step.patch({ done: true })`,
// `row.delete()`; wrap their ActionResult with `outcome()` to get the same shape.
import { useCallback, useState } from "react";
import type { ActionError, RunError } from "@vantage-ui/client";
import type { ProjectActions } from "@/vantage.gen";
import { db } from "./db";

export type ActionOutcome<R> = { ok: true; value: R } | { ok: false; error: string };

/** What each action's body returns (the `returns:` of its YAML). Add yours here. */
export interface ActionResults {
  sign_in: { token: string; person: string; name: string; kind: "member" | "client" };
  sign_up: { token: string; person: string; name: string; kind: "member" | "client"; projects: number };
  sign_out: { ok: boolean };
  accept_invitation: { project: string };
  invite_person: {
    result: "member_added" | "already_member" | "invited" | "already_invited";
    person?: string;
    invitation?: string;
    token?: string;
  };
  revoke_invitation: { deleted: boolean };
  create_project: { project: string };
  add_todo: { todo: string };
  add_comment: { comment: string };
  basecamp_projects: { projects: BasecampProject[] };
  link_basecamp_project: { project: string; basecamp_id?: number; name?: string };
  basecamp_items: { basecamp_project: number | null; items: BasecampItem[] };
  move_from_basecamp: { moved: boolean; trashed: boolean; item: string; files: number; warning?: string };
}

/** One project in the Basecamp account (basecamp_projects). */
export interface BasecampProject {
  id: number;
  name: string;
  description: string | null;
  status: string | null;
  url: string | null;
  /** The Bootcamp project already linked to it, if any (only ones you can see are named). */
  linked_project: string | null;
  linked_project_name: string | null;
}

/** One Basecamp item still to move (basecamp_items). `copied`: in Bootcamp, trash pending. */
export interface BasecampItem {
  id: number;
  tool: string;
  title: string | null;
  parent_id: number | null;
  parent_title: string | null;
  creator_name: string | null;
  created_at: string | null;
  completed: boolean | null;
  comments_count: number | null;
  url: string | null;
  copied: boolean | null;
}

type ActionName = keyof ProjectActions & string;
type ResultOf<K extends ActionName> = K extends keyof ActionResults ? ActionResults[K] : unknown;

/** Start a project action, wait for its end, and return its result or the refusal's words. */
export async function runAction<K extends ActionName>(name: K, args: ProjectActions[K]["args"]): Promise<ActionOutcome<ResultOf<K>>> {
  const factory = (db.run as unknown as Record<string, { start(a: object): { done: Promise<{ ok: true; value: unknown } | { ok: false; error: RunError | ActionError }> } }>)[name];
  if (!factory) return { ok: false, error: `The action ${name} isn't available` };
  const result = await factory.start(args as object).done;
  if (result.ok) return { ok: true, value: result.value as ResultOf<K> };
  return { ok: false, error: errorText(result.error) };
}

/** The message to show for a failed write, run or action: the rule's reason when a rule refused it. */
export function errorText(error: { message?: string; forbidden?: { reason?: string } } | null | undefined): string {
  if (!error) return "Something went wrong";
  return error.forbidden?.reason || error.message || "Something went wrong";
}

/** Turn a model write's ActionResult into an ActionOutcome. */
export function outcome<R>(r: { ok: true; value: R } | { ok: false; error: ActionError }): ActionOutcome<R> {
  return r.ok ? { ok: true, value: r.value } : { ok: false, error: errorText(r.error) };
}

/** A button-sized wrapper: `pending` while it runs, the last `error` as text. */
export function useRunner<A extends unknown[], R>(fn: (...args: A) => Promise<ActionOutcome<R>>) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = useCallback(
    async (...args: A): Promise<ActionOutcome<R>> => {
      setPending(true);
      setError(null);
      try {
        const r = await fn(...args);
        if (!r.ok) setError(r.error);
        return r;
      } finally {
        setPending(false);
      }
    },
    [fn],
  );
  return { run, pending, error, setError };
}
