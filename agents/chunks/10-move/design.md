# Chunk 10: "Move from Basecamp", proposed design

Status: proposal by the analyst, 2026-12-14. Nothing here is built yet. The Basecamp facts are in
`basecamp-api.md` (same folder). The Vantage facts come from the installed skills
(`vantage-actions` and its `action-kinds.md` and `files.md`, `vantage-persistence-cmd` and its
`scripts.md`, `vantage-persistence-rest`, `vantage-rhai/references/action-bodies.md`,
`vantage-faq`). The skill that says each one is named in brackets.

## What Vantage can and cannot do here

| Need | Finding |
|---|---|
| Read Basecamp as a REST table | **Ruled out.** `api-client` can't send extra headers: "A custom header name or extra headers (`X-API-Key`, `User-Agent`) are not possible". It can't follow `Link` headers: "Following `next` links, cursors or `Link` headers; totals from headers" is under "Not possible". Its paging is `page_param`/`limit_param` until a short page, and Basecamp's page sizes grow (15, 30, 50, 100). (persistence-rest) |
| Call Basecamp from a `kind: http_request` action | **Weak, so not used.** `${VAR}` in `url`/`headers` comes from the Vantage process environment, "not `.env` or `${secret.*}`". It always shows a Confirm dialog, returns `()` with no response body, has a 30 s timeout, and can't run inside `atomic`. That is enough for a fire-and-forget trash, but it can't fetch anything, and a dialog per item is clumsy. (action-kinds, persistence-rest) |
| HTTP from Rhai | **None.** Script bodies have no HTTP function. A `kind: script` body also has no `secrets` (only row, toolbar, button and worker bodies do). (action-bodies) |
| Run a script that prints JSON rows | **Yes: a `cmd` datasource.** It locks one program (`command: ./scripts/…`), and each table's `cmd.rhai` builds the argv, calls `run([...])` and returns `parse_json(out.stdout)`. Only equality conditions reach the script. There is no paging: the script returns the whole list. Tables are read-only. The child starts with a **cleared environment** (PATH and HOME only), and `${secret.x}` is **not resolved** in cmd `env:`, so "read secrets from the project `.env` yourself". (persistence-cmd, scripts.md "Wrapper scripts") |
| A cmd read that does something (download, trash) | **Documented pattern.** The thumbnail recipe in `files.md` turns "run ImageMagick on these two paths" into `table("thumbnail_run").where("input", a).where("output", b).list()` from a script action. The same works for `download` and `trash`. |
| Many related rows written together | **Yes.** `atomic: true` on a `kind: script`, or an `atomic { … } rollback (e) { … }` block for part of a body. `actions.x()` is refused inside, the block has 30 s, and reads inside see its own writes. A block does not lock what it reads, so a `UNIQUE` index is what really stops a duplicate. (action-kinds) |
| Store downloaded bytes | **Yes, with one open question.** Use a `type: binary` column (SurrealDB `bytes`, 20 MB per file), then `table(t).action("put_file", #{ id, column, path })`. `put_file` reads **only files in the run's temp dir**. A script value holds at most 1,000,000 bytes, so the bytes must travel as a file, not through Rhai. (files.md) |
| Tests | Scenario tests can't run a cmd command. Put each cmd read in a small `kind: script` action of its own and stub it in tests. (files.md, thumbnails) |

## Pieces

### 1. Script: `scripts/bc_cmd.py` (the only code that talks to Basecamp)

This is the cmd datasource's locked program. It prints JSON on stdout, writes diagnostics to
stderr, and exits non-zero on failure. Python standard library only; the shebang is
`#!/usr/bin/env -S python3 -I`. It reuses `bc.py`'s logic: it reads `.env` itself
(`BC_ENV_FILE`, default `.env`), sends the Bearer token and the User-Agent, follows `Link`
pages, sleeps on 429 for `Retry-After`, and never prints a token. One more piece: on a 401 it
refreshes the token once with the refresh token and writes the new one back to `.env`.

| Subcommand | Output |
|---|---|
| `list <tool> <project>` | stub rows of the twin's **active** items: `id, project_id, tool, title, parent_id, parent_title, creator_name, created_at, completed, comments_count, url`. The tools are `todolist`, `todo` (open and done, plus loose to-dos), `message`, `entry`, `card` (on-hold cards get their column's id and `on_hold: true`), `folder`, `document`, `upload` and `chat_line` |
| `get <tool> <project> <id>` | one full row, flattened: HTML `content`/`description`, dates, `completed`, `completed_at`, `completed_by_id`, `category_name`/`icon`, `column_*`, `assignee_ids` (array), `participant_ids`, file fields (`filename`, `content_type`, `byte_size`, `download_url`) |
| `steps <project> <id>` | the steps of a to-do or card (`id, parent_id, title, position, completed, completed_at, due_on, assignee_ids`) |
| `comments <project> <id>` | the comments of a recording (`id, parent_id, creator_id, created_at, content, boosts_count`) |
| `boosts <project> <id>` | the boosts (`id, recording_id, booster_id, content, created_at`) |
| `people <project>` | the people that the project's items use: account `people.json` plus every creator, assignee and booster seen (`id, name, email_address, personable_type, client, avatar_url`) |
| `download <url> <dest>` | GETs the 302 with auth, then GETs the storage URL **without** `Authorization`. Writes `dest` and prints `[{ "path": dest, "bytes": n }]`. Refuses a `dest` that is not under a `vantage-run-` temp dir |
| `trash <project> <id>` | `PUT buckets/<p>/recordings/<id>/status/trashed.json`. Prints `[{ "id": id, "status": "trashed" }]`. Idempotent |
| `untrash <project> <id>` | `status/active.json`, for a later "Undo move" |

### 2. Datasource and cmd tables (read-only, never in the menu)

`datasource/basecamp.yaml`: `type: cmd`, `command: ./scripts/bc_cmd.py`, `env: { BC_ENV_FILE: .env }`.

Each table's `cmd.rhai` turns its equality conditions into the argv, and returns `[]` when a
required condition is missing.

| Table | Read as | Subcommand |
|---|---|---|
| `bc_item` | `where("project_id", p).where("tool", "todo")` | `list` |
| `bc_item_full` | `+ where("id", i)` | `get` |
| `bc_step`, `bc_comment`, `bc_boost` | `where("project_id", p).where("parent_id" / "recording_id", i)` | `steps`, `comments`, `boosts` |
| `bc_person` | `where("project_id", p)` | `people` |
| `bc_download` | `where("url", u).where("dest", path)` | `download` |
| `bc_trash` | `where("project_id", p).where("id", i)` | `trash` |

`bc_item` backs the "Move from Basecamp" list. Arrays (`assignee_ids`) may not survive as cmd
columns. If they don't, return them as a comma-joined string or as separate `bc_assignee` rows
(open question 3).

### 3. Small wrapper actions (`kind: script`, one cmd read each, stubbed in tests)

`bc_fetch` (full item, steps, comments, boosts, as one map), `bc_people`, `bc_download` and
`bc_trash`. The move actions call these and never read the cmd tables directly, so a scenario
test can stub them.

### 4. The move actions: one per tool

`move_bc_todolist`, `move_bc_todo`, `move_bc_message`, `move_bc_entry`, `move_bc_card`,
`move_bc_document`, `move_bc_upload` and `move_bc_chat` (see "Units" below). Each is a
`kind: script` with `table: bc_item` (a row action on the list grid) and a `state:` run sheet
(progress, status). The body has the same shape every time:

```rhai
// 0. guard: the Bootcamp project is linked (project.basecamp_id == row.project_id)
// 1. fetch (outside any transaction; cmd tables don't join one):
let item = actions.bc_fetch(#{ project_id: row.project_id, tool: "todo", id: row.id });
let people = actions.bc_people(#{ project_id: row.project_id });
// 2. idempotency: if table("todo").where("basecamp_id", item.id).first() != (), skip to step 5
// 3. files first (an upload, inline attachments): download into the run's temp dir, keep paths
// 4. atomic { … } rollback (e) { log(…) }:
//      map each Basecamp person: by lower-cased email, then by person.basecamp_id; otherwise
//        insert a person (no password, basecamp_id, name, email or ()) and a project membership
//      ensure the parent exists (to-do list, card column, folder, category) by basecamp_id,
//        creating it if missing
//      insert the item, steps, assignees, comments and boosts, each with basecamp_id
//      put_file for downloaded bytes
// 5. after commit: actions.bc_trash(#{ project_id, id }). A failure is a warning toast; the
//    item stays in the Basecamp list, and a re-run skips step 4 and trashes it again
// 6. #{ moved: id, trashed: true }
```

- An `atomic { }` block, not `atomic: true`, because `actions.x()` (fetch, trash) can't run
  inside a transaction and the fetches must come first. Writes go to SurrealDB, which has
  transactions.
- Idempotency comes from three things. A `basecamp_id` (int) sits on every moved table with a
  **UNIQUE index** in the schema; the skill says a block doesn't lock reads. A Basecamp item
  stays in the trash once moved, and `list` shows active items only. Step 2 skips the copy
  when a row already exists, so a run that copied but failed to trash finishes on the next try.
- Authors and dates are kept: `created_by` is the mapped creator, `created_at` is Basecamp's.
  A hook that stamps "now" and the current user on insert must let the move set these values
  (open question 6).
- HTML is kept as HTML, run through `html::sanitize`. Mention tags become plain `@Name` text
  (an sgid maps to a person through `attachable_sgid`). An inline file tag becomes a link to
  the moved file.

### 5. Units of a move, per tool

| Tool | One click moves | Children it brings | Trashed in Basecamp |
|---|---|---|---|
| To-dos | a to-do list (with all its to-dos), or a single to-do | steps, assignees, completion subscribers, completion, comments, boosts | the list (after all of its to-dos are copied), or the single to-do |
| Message board | a message | category (looked up by name, created if missing), comments, boosts, inline files | the message |
| Calendar | an entry | participants, comments | the entry |
| Card table | a card | column (title, colour, type triage/column/not-now/done; on hold as a flag), steps, assignees, comments | the card; columns stay in Basecamp |
| Docs & Files | a document or an upload; a folder moves its contents | folder path (created by basecamp_id), comments; upload bytes | the document or upload |
| Chat | "this line and everything older" (chat has hundreds of lines) | boosts | each moved line |

Whether a parent goes to the trash with its children or after them is untested (see
basecamp-api.md). The safe order is children first, then the parent.

### 6. Pages

On each tool page of a linked project, a "Move from Basecamp" toolbar entry opens a drawer or
sheet. The sheet holds a grid over `bc_item` filtered by `project_id` and `tool`, with row
action `move_bc_<tool>` and an optional "Move all" toolbar entry that loops over the rows. A
cmd grid loads every row and doesn't refresh by itself. After a move, call `grid.apply()` or
set `refresh_interval` (open question 7).

### 7. What the table builder needs from this chunk

- `basecamp_id: int` with a UNIQUE index on: project, person, project membership, to-do list,
  to-do, step/subtask, comment, boost, message category, message, event, card column, card,
  folder, document, file/upload and chat line.
- Person: `email` may be empty. The person needs `basecamp_id` and an optional `avatar_url`,
  and a "no password yet" state.
- Creator and created-at columns that the move can write.
- File table with `content: binary`, `filename`, `content_type`, `size`.

## Open questions and things I am unsure of

1. **The run's temp dir for downloads.** `put_file` accepts only paths inside "the run's temp
   dir". The only documented way to get such a path is `save_to_file` on an existing binary
   cell, as the thumbnail recipe does. A new, empty row may have no file to copy. Options:
   (a) insert the file row, call `save_to_file` on its empty column, and see if it gives a path
   to write over; (b) the script derives the dir from one such path; (c) ask the framework for a
   `temp_path()` (FEEDBACK candidate). This needs a quick experiment before files can move.
2. **Files over 20 MB** (the SurrealDB binary limit) can't be stored. Leave such an upload in
   Basecamp and show it as "too large", or keep a link only.
3. **Array and map values in cmd columns.** The skill says to flatten nested objects. It isn't
   clear whether a cmd column can carry an array, or whether `parse_json` exists in action
   bodies. Separate cmd tables (`bc_step`, `bc_comment`, `bc_boost`, `bc_assignee`) avoid the
   question.
4. **Sample people have no email** (`DummyUser`, `email_address: null`). Mapping by email
   can't work for them. Proposal: match by `person.basecamp_id`, and create a person with no
   email and no password. The user should confirm that such a person is acceptable, or say they
   should get a placeholder email. The `GitHub` integration (`personable_type: Integration`)
   probably maps to one "Basecamp integration" person or to the mover.
5. **Can cmd reads run inside a transaction?** I assumed not ("a table that cannot join" is
   refused inside `atomic`), so every fetch happens before the block. Not tested.
6. **Hooks that stamp author and time** on insert would overwrite Basecamp's values. The
   tables need an allowance for the move action (an exception, or the hook keeps a value that
   is already set).
7. **Grid refresh after a move** on a cmd-backed grid: is `grid.apply()` enough to re-run the
   command? Or set `params.refresh_interval`?
8. **Profiles.** cmd `env:` is literal and doesn't follow the active profile, so `BC_ENV_FILE`
   is fixed. With `.env.<profile>` files later, a datasource per profile or a profile-aware
   wrapper is needed.
9. **The script writes `.env` on token refresh.** The app may reload on that save. That is
   probably harmless, but worth watching.
10. **Desktop only.** cmd tables run on the server too, from PATH (`run_in` is ignored there),
    but nothing here needs the API. Keep the move actions out of `api/*.yaml`.
11. **Rate and time.** A to-do with comments and boosts costs about 5 to 10 requests, and
    "Move all" on a big list can hit 429. The script waits for `Retry-After`. A run with
    `state:` has 50,000,000 Rhai operations and a Cancel button, and only the write block is
    held to 30 s.
12. **Not seen in the sample**, so untested: recurring schedule entries, files posted into
    chat, to-do groups, pinned messages (no `pinned` key in the JSON), client visibility
    (`visible_to_clients`, to be copied as-is), and archived items (`status=archived`, which
    `list` leaves out).
