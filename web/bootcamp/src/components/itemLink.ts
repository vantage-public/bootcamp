// Where an item opens, by its kind (the table name): used by search, bookmarks and
// notifications. Uses the tool's own URL builder from lib/paths.ts when the tool has one
// (paths.card, paths.doc, paths.upload, … as tools add them), else the tool's index page.
import { paths } from "@/lib/paths";
import { idKey } from "@/lib/utils";

export type ItemKind = "project" | "todolist" | "todo" | "message" | "event" | "card" | "doc" | "upload" | "folder" | "comment" | "chat_line";

const TOOL_OF: Record<string, string> = {
  todolist: "todos",
  todo: "todos",
  message: "messages",
  event: "calendar",
  card: "cards",
  doc: "docs",
  upload: "docs",
  folder: "docs",
  chat_line: "chat",
};

/** What each kind is called in a list ("To-do", "Message", …). */
export const KIND_LABEL: Record<string, string> = {
  project: "Project",
  todolist: "To-do list",
  todo: "To-do",
  message: "Message",
  event: "Event",
  card: "Card",
  doc: "Doc",
  upload: "File",
  folder: "Folder",
  comment: "Comment",
  chat_line: "Chat",
};

type Builder = (project: string, id: string) => string;

export function itemPath(kind: string | null | undefined, project: string | null | undefined, id: string | null | undefined): string | null {
  if (!project) return null;
  if (kind === "project" || !kind) return paths.project(project);
  if (!id) return paths.tool(project, TOOL_OF[kind] ?? "");
  const build = (paths as unknown as Record<string, Builder | undefined>)[kind];
  if (typeof build === "function" && build.length >= 2) return build(project, id);
  // The routes of tools that keep their URL builders in their own folder.
  const sub: Record<string, string> = { card: "cards", doc: "docs/docs", upload: "docs/files", folder: "docs/folders" };
  if (sub[kind]) return `${paths.tool(project, sub[kind])}/${idKey(id)}`;
  const tool = TOOL_OF[kind];
  return tool ? paths.tool(project, tool) : paths.project(project);
}

/** The item an activity-shaped row (activity, notification, bookmark) points at: kind and id. */
export function subjectOf(row: { subject_kind: string | null } & Partial<Record<string, unknown>>): { kind: string | null; id: string | null } {
  const kind = row.subject_kind;
  if (!kind) return { kind: null, id: null };
  const link = row[kind] as { id?: string | null } | string | null | undefined;
  const id = typeof link === "string" ? link : (link?.id ?? null);
  return { kind, id };
}
