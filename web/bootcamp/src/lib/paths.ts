// Every URL of the app in one place. Ids in URLs are the record key without its table
// (`project:bakery` → `/projects/bakery`); `fullId("project", key)` turns them back.
import { idKey } from "./utils";

export const paths = {
  home: () => "/",
  signIn: () => "/sign-in",
  signUp: () => "/sign-up",
  invite: (token: string) => `/invite/${token}`,
  project: (project: string) => `/projects/${idKey(project)}`,
  /** A tool's index page: tool is the folder name under src/tools/ (todos, messages, docs, calendar, cards, chat). */
  tool: (project: string, tool: string) => `/projects/${idKey(project)}/${tool}`,
  todos: (project: string) => `/projects/${idKey(project)}/todos`,
  todolist: (project: string, list: string) => `/projects/${idKey(project)}/todos/lists/${idKey(list)}`,
  todo: (project: string, todo: string) => `/projects/${idKey(project)}/todos/${idKey(todo)}`,
  messages: (project: string) => `/projects/${idKey(project)}/messages`,
  newMessage: (project: string) => `/projects/${idKey(project)}/messages/new`,
  message: (project: string, message: string) => `/projects/${idKey(project)}/messages/${idKey(message)}`,
  editMessage: (project: string, message: string) => `/projects/${idKey(project)}/messages/${idKey(message)}/edit`,
  calendar: (project: string) => `/projects/${idKey(project)}/calendar`,
  /** `date` (YYYY-MM-DD) pre-fills the day. */
  newEvent: (project: string, date?: string) => `/projects/${idKey(project)}/calendar/new${date ? `?date=${date}` : ""}`,
  event: (project: string, event: string) => `/projects/${idKey(project)}/calendar/${idKey(event)}`,
  editEvent: (project: string, event: string) => `/projects/${idKey(project)}/calendar/${idKey(event)}/edit`,
  card: (project: string, card: string) => `/projects/${idKey(project)}/cards/${idKey(card)}`,
  doc: (project: string, doc: string) => `/projects/${idKey(project)}/docs/docs/${idKey(doc)}`,
  /** A file (an `upload` row): the key matches the table name so itemPath() finds it. */
  upload: (project: string, upload: string) => `/projects/${idKey(project)}/docs/files/${idKey(upload)}`,
  myTasks: () => "/my/tasks",
  myEvents: () => "/my/events",
  myBookmarks: () => "/my/bookmarks",
  myActivity: () => "/my/activity",
  notifications: () => "/notifications",
  search: (q?: string) => (q ? `/search?q=${encodeURIComponent(q)}` : "/search"),
};

/** The full invite link to copy, on this page's own origin. */
export function inviteLink(token: string): string {
  return `${location.origin}${paths.invite(token)}`;
}
