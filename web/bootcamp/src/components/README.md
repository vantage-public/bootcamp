# Shared components and conventions

Everything under `src/components`, `src/lib`, `src/shell` and `src/pages` is shared. Change these
APIs only by adding (a new optional prop, a new export); never rename or remove one another tool
uses. Tool code lives in its own folder and imports from here.

## Conventions

- **One folder per tool.** `src/tools/<key>/` holds `Tile.tsx` (the project page tile, default
  export, props `ToolTileProps`) and `index.tsx` (default export: the tool's `<Routes>`), plus
  anything else it needs. Keys: `messages`, `todos`, `docs`, `calendar`, `cards`, `chat`.
- **Routes via the registry.** `src/tools/registry.ts` lists the tools in tile order. The router
  mounts each one under `/projects/:projectKey/<key>/*` inside `ProjectLayout`, so a tool's
  `index.tsx` uses relative paths (`<Route index …/>`, `<Route path=":id" …/>`). Team-only tools
  (`teamOnly: true`) are neither tiled nor routed for a client of the project. Don't edit
  `App.tsx` for a tool. Put URL builders in `lib/paths.ts` (`paths.tool(project, "docs")` works
  for every tool already).
- **The project.** Inside a project route, `useProject()` gives `{ projectId, project, role,
  isClient, isTeam }`, loaded once by `ProjectLayout`. Use its `isClient` / `isTeam` to hide
  controls, not `useSession().isClient`: that is the person's kind, and one person (Dan) is on
  the team of one project and a client of another. `useSession().isClient` is only for screens
  outside a project (Home).
- **Ids.** Record ids are `table:key` strings. URLs carry only the key: `idKey(id)` drops the
  table, `fullId("todo", key)` adds it back.
- **Reading.** `useDb()` (or `db` from `lib/db`) and `useCollection(db.<entity>.where(…).sort(…))`
  inside an `observer` component. The server filters, sorts and pages: never `.filter`/`.sort`
  loaded rows to change what is shown. One collection per list on a screen, none per row: load
  the children of a whole page in one query and group them in memory (see `tools/todos/data.ts`).
- **Live updates.** Collections and records stay current by themselves: the server pushes every
  change, and an `observer` re-renders on the fields it read. After a write or an action, don't
  reload anything; the new rows arrive. The one exception is data an action returns (Basecamp
  lists): call it again.
- **Writes.** Plain writes go through the model: `db.todos.create({...})`, `row.patch({...})`,
  `row.delete()`. Wrap the result with `outcome()` from `lib/actions` to get `{ ok, value |
  error }` with the rule's reason as the error text.
- **Actions.** Project actions: `await runAction("add_comment", { … })` from `lib/actions`
  returns `{ ok: true, value }` or `{ ok: false, error: "<reason to show>" }`. Add the action's
  result type to `ActionResults` there. Row actions are model methods (`todo.complete_todo()`).
  A long action whose progress you want to show: `db.run.<action>.start(args)` and read
  `run.state.<name>` inside an observer (see `MoveFromBasecamp.tsx`). `useRunner(fn)` gives a
  button its `pending` and `error`.
- **Refusals.** Show the reason next to the control (`ErrorNote`, or `toast.error`); don't retry.
- **Wording.** Dates through `lib/format.ts` only (`formatWhen`, `formatStamp`, `formatDue`).
  People through `usePeople()` / `personOrName()` and `Avatar`. Empty lists get an `EmptyState`
  that says what goes there and how to add one.

## Components

| Component | File | What it is |
|---|---|---|
| `PageCard`, `PageTitle` | PageCard.tsx | The white sheet every screen sits on, with breadcrumbs (`crumbs`) and corner `actions`; the big centred title with buttons under it. |
| `Breadcrumbs`, `Crumb` | Breadcrumbs.tsx | The trail along a PageCard's top. |
| `ToolTile`, `TileEmpty` | ToolTile.tsx | A project page tile linking to the tool; the quiet text when it has nothing yet. |
| `ToolPlaceholder` | ToolPlaceholder.tsx | "Coming soon" page for a tool not built yet. |
| `EmptyState`, `Loading`, `ErrorNote` | EmptyState.tsx | Nothing-here block with an action; "Loading…"; a refusal shown in place. |
| `Avatar`, `AvatarStack`, `PersonChip`, `initials` | Avatar.tsx | A person's initials circle (tooltip with name), a row of them, a name chip. Takes a `PersonLite`. |
| `PersonPicker` | PersonPicker.tsx | Type-ahead to pick project members (assignees, participants); `single`, `membersOnly`; `known` (people already picked, shown even when they aren't members, e.g. Basecamp placeholders). |
| `DatePicker` | DatePicker.tsx | A calendar popover returning `YYYY-MM-DD`. |
| `RichTextEditor`, `RichTextView` | RichTextEditor.tsx, RichTextView.tsx | The HTML editor for notes, messages, docs, comments; the sanitised read-only view. |
| `Comments` | Comments.tsx | The comment thread under an item: `<Comments kind="todo" item={id} />` (add, edit own, delete own; owners delete any through `delete_comment`). |
| `Boosts` | Boosts.tsx | The boost row under an item or comment. |
| `ActivityFeed`, `activitySentence`, `activityLink` | ActivityFeed.tsx | A list of activity lines from a collection you pass (`db.activity.where(…).sort("at","desc").limit(n)`); add your item kind's link to `activityLink`. |
| `Steps` | Steps.tsx | The steps of a to-do or a card: `<Steps parent={{ kind: "todo", id }} projectId={…} />` (`membersOnly` for cards). Tick, rename, assign, due date, delete, add. |
| `BookmarkButton` | BookmarkButton.tsx | Bookmark toggle in an item page's PageCard `actions`: `<BookmarkButton kind="message" item={id} title={subject} />`. On the to-do, message, event, card, doc and file pages; one shared query. |
| `ConfirmDialog` | ConfirmDialog.tsx | "Are you sure?" before a delete; `onConfirm` returns an error text to stay open. |
| `MoveFromBasecamp` | MoveFromBasecamp.tsx | The "Move from Basecamp" button and side sheet for a tool page (below). |
| `ui/*` | ui/ | Radix-based primitives: button, input/label, dialog, alert-dialog, dropdown-menu, popover, tooltip, checkbox. |

`lib/`: `db.ts` (`db`, `useDb`), `session.tsx` (`useSession`, `useMe`), `project.tsx`
(`useProject`), `people.ts` (`usePeople`, `personOrName`, `useProjectMembers`), `actions.ts`
(`runAction`, `outcome`, `errorText`, `useRunner`, `ActionResults`), `format.ts` (dates),
`paths.ts` (every URL), `utils.ts` (`cn`, `idKey`, `fullId`, `htmlToText`, `isBlankHtml`),
`mediaCookie.ts` (`ensureMediaCookie()`: the session cookie the `/media/…` routes need before an
`<img>` or download link). `ActivityFeed`'s `activityLink` and `itemLink.ts`'s `itemPath` open
every item kind on its own page (`paths.card`, `paths.doc`, `paths.upload` added).

Clearing a field: send `null` for a date or a link (it lands); send `""` for text (SurrealDB
refuses NULL in an optional text field; the to-do and event hooks also turn a null `notes` into
""). Dotted columns (`category.name`) stay stale after a patch changes their link: read the
linked row by id instead (see `tools/messages/parts.tsx` `CategoryLabel`).

## MoveFromBasecamp

Put it in your tool page's title row (inside a project route):

```tsx
import { MoveFromBasecamp } from "@/components/MoveFromBasecamp";

<PageTitle title="Message Board">
  <MoveFromBasecamp tools={["message"]} />
</PageTitle>
```

`tools` are the `move_from_basecamp` tool names: to-dos `["todolist", "todo"]`, messages
`["message"]`, calendar `["event"]`, card table `["card"]`, docs & files `["folder", "doc",
"upload"]`, chat `["chat_line"]`. Optional `label` and `className`.

It renders nothing for a client of the project, for someone without a membership, and on a
project not linked to Basecamp (owners link it from the ⋯ menu on the project page). Opening it
reads Basecamp live through `basecamp_items` (a second or two per tool) and lists the items not
yet moved, grouped per tool. Move runs `move_from_basecamp` and shows its progress text; the
copied rows then arrive on your page through live updates, and the sheet reads Basecamp again. A
`warning` (file not downloaded, trash failed) shows under the item; Move again (labelled
Finish when the item is already copied) completes it.
