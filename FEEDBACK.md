# Vantage 1.20.0

## Relation rules on SurrealDB

- Wanted: "rows of projects I'm a member of" as a relation rule, `table.where(|t| t.ref("project").exists())`, as multi-tenant.md recommends.
- Tried: the rule on a SurrealDB datasource.
- Happened: every build failed with "`where(|t| …)` needs a backend that takes relation rules; this table's doesn't". The skill doesn't say SurrealDB is excluded.
- Workaround: `table.with_condition(surreal::expr("project IN (SELECT VALUE project FROM membership WHERE person = type::record('person', {}))", [key]))`. That has three costs. Scenario tests can't run raw rules, so they run as the desktop. The rule is checked on each write, not at commit, so `create_project` needs exceptions to insert a project before its owner's membership. And `type::record("person:<uuid-with-dashes>")` matches nothing, so the rule has to split the key out of `session.person`.

## MCP data tools lost the project after an access-test run

- Wanted: `run_data_script` and `list_models` after `access_test_run`.
- Tried: two `access_test_run` calls in a row, then `run_data_script`.
- Happened: from then on `run_data_script` answered "no project is open yet", `list_models` returned `[]`, and saved YAML stopped reloading (`api_status` `last_reload` stayed at the time before the run). `ui_tree`, `test_run` and `access_test_run` kept working.
- Workaround: none from the agent side; reopen the project.
- Seen again 2026-12-14 at 10:49-10:56 (final-fixes pass): "no project is open yet" until `ui_navigate` opened a desktop page, then it worked.
- Seen again 2026-12-14 at 10:38 and 10:50 (polish pass): `run_data_script` answered "no project is open yet" after each `access_test_run`; at 10:42 it worked again for a while. Saved YAML kept reloading this time (`api_status` `last_reload` moved).

## Inserted ids come back without their table

- Wanted: one id shape everywhere.
- Tried: `table("project").insert(…)` and `session.sign_up(…)` in an action body on SurrealDB.
- Happened: the value is the bare key (`01a273c8-…`), while reads give `project:01a273c8-…`. Scenario tests give bare keys for both.
- Workaround: actions add the `<table>:` prefix before they return an id to a web client.

## No way to get a temp path for bytes fetched by a cmd tool

- Wanted: download a file with a cmd tool and store it with `put_file` in a new row ("Move from Basecamp" uploads).
- Tried: `save_to_file` on the new row's empty binary column, to get a path in the run's temp dir.
- Happened: ``upload row `…` has no `file` ``. `put_file` reads only the run's temp dir, and `save_to_file` is the only way to get a path there.
- Workaround: insert the row with a one-byte placeholder (`file: blob(1)`), `save_to_file` it, let the cmd script write the download over that path, then `put_file` it. A `temp_path()` (or `save_to_file` on an empty column) would remove the placeholder step.

## A running action is cancelled when another file reloads

- Wanted: a long `kind: script` run (a move from Basecamp: reads, an atomic block, a download) to finish while other agents edit the project.
- Tried: `actions.move_from_basecamp(…)` from `run_data_script` while another agent saved `table/todo_assignee.yaml`.
- Happened: the run stopped with `vantage:dialog-cancelled` after its atomic block had committed and before the download; the log shows the table reload just before.
- Workaround: the action is safe to run again (it skips what was copied and finishes the download and trash).

## Sign-up can't claim an existing identity row

- Wanted: someone signing up with the email of a row made earlier without a password (a person moved from Basecamp) keeps that row and its id.
- Tried: `session.sign_up(#{ id: <existing id>, … })` after deleting the row; looked for a signed-out way to set a password on an existing identity.
- Happened: ``session.sign_up: `id` is assigned by `sign_up` ``. `session.set_password` runs only on the desktop, and the identity table is reachable only through the session built-ins.
- Workaround: sign_up (only with an invite link that names the placeholder) makes a new account and moves the placeholder's links in that project to it, then deletes the placeholder when nothing else names it (`lib/claim.rhai`). A verb such as `session.claim(id, password_hash)` for an identity with no password would keep the id.

## A write refused by a `with_condition` rule reports as a failure, not a refusal

- Wanted: a client's insert into a team-only table (a SurrealDB subquery rule: `project IN (SELECT … role != 'client')`) refused with the rule's reason, and the access test's `expect: refused` to pass.
- Tried: `table.with_condition(surreal::expr(…))` in a datasource and a table rule script; an access test inserting outside the set.
- Happened: the write doesn't land, but the answer is "the write failed, not refused: record does not belong to this set (table: \"todolist\")", with no rule named. A plain `table.where(..)` condition gives "refused: outside …'s set".
- Workaround: a `before_insert` hook (`lib/team.rhai`) reads the caller's membership and throws the reason first; the rule stays the real guard.

## A `throw` inside a lib/ function fails the hook instead of refusing

- Wanted: one shared check in `lib/team.rhai` that refuses a hook's write with a message.
- Tried: `throw "…"` inside the module function, called from `hook: before_insert`.
- Happened: the hook reports `hook_failed: true` ("Runtime error: …"), so an access test sees a failed write, not a refusal.
- Workaround: the function returns the message and the hook throws it (`let why = team::team_refusal(…); if why != () { throw why; }`).

## An action called from a signed-out body must itself be signed-out

- Wanted: sign_up (signed out) calls a helper action that re-points a claimed placeholder's rows.
- Tried: `actions.claim_placeholder(…)` from sign_up, with and without the helper in `session.signed_out`.
- Happened: "action `claim_placeholder` needs a signed-in session; only those listed in `session.signed_out` run signed out", also after adding it to the list (the API's `sign_in:` list seems to decide).
- Workaround: the helper is a `lib/claim.rhai` function; the body passes it a map of `table(key)` handles, since lib helpers have no `table()`.

## Access-test revert check flags unchanged `chat_line` rows

- Wanted: patch and delete cases on `chat_line` (a table with a `type: binary` column most rows leave empty).
- Tried: `patch:` / `delete:` cases as a member; refused and allowed both.
- Happened: every such case is red and the run dirty: "`chat_line` record `chat_line:c1` isn't as it was after the revert", though the stored row reads back unchanged.
- Workaround: the chat author rule is checked live over the API (refused patch and delete of someone else's line, allowed patch of one's own); the access test keeps only an insert case.
- Same on `upload` (2026-12-14, tests/access/docs.yaml): two refused patches of `upload:palette` (`uploaded_by`) came back `refused` but the run was marked dirty ("isn't as it was after the revert"). The cases were taken out of the file.

## cmd tables can't be limited to a role in an API

- Wanted: serve the Basecamp items still to move (a cmd table) to team members only, never to clients.
- Tried: looked for a way to put a row rule or a session check on a cmd table or its API entity.
- Happened: datasource `invariants:` fail the load on `cmd`, and an entity's `scope:` only narrows by column.
- Workaround: the list is an action (`basecamp_items`) whose body checks the caller's membership role; the web app calls it instead of reading an entity.

## The web dev container hangs on a watch build

- Wanted: the dev container rebuilds `web/bootcamp/dist` on every save.
- Tried: editing sources under `web/bootcamp/src` with the container running.
- Happened: `web_dev_status` stayed `building` and never left it; `dist/` went stale and the page showed only "Bootcamp is starting…". Seen at 09:13 on 2026-12-14.
- Workaround: `web_dev_stop`, then `web_dev_start`. Each later occurrence is added below with its time.

## `table.where(col, session.x)` on a SurrealDB record column matches nothing

- Wanted: a private table (bookmarks, stars) where each person sees and writes only their own rows: `table.where("person", session.person)`, with `person` a `references: person` column holding a record link.
- Tried: that rule on `bookmark`, `star` and a new `notification_read`, reading and inserting over the API as a signed-in person and through `run_data_script` with a session.
- Happened: the person's own rows don't list (0 rows), and an insert with `person` set to the caller fails with "the write failed: record does not belong to this set". The value seems to be compared as text against the record link.
- Workaround: `table.with_condition(surreal::expr("person = type::record('person', {})", [key]))` with the record key. A rule `where` that casts a `table:key` text to a record for `references:` columns would keep the simple form working.

## A web patch with `null` can't clear an optional SurrealDB field

- Wanted: clear an optional value from the web app, e.g. an event's notes or end time, a message's category: `event.patch({ notes: null })`.
- Tried: that patch through `@vantage-ui/client` 0.7.4 on the `events` entity (field `notes` is `option<string>` in SurrealDB).
- Happened: refused, "Couldn't coerce value for field `notes` … Expected `none | string` but found `NULL`" (API feed, 2026-12-14 10:25). SurrealDB wants NONE for an absent value; the null travels as NULL.
- Workaround: write "" for text; an event with no end is saved with end = start and every view reads that as "no end"; a message's category can be changed but not removed. Writing a JSON null to an `option<…>` field as NONE would fix it (the to-do page's "clear notes" patch has the same problem).
- Narrowed 2026-12-14 (polish pass): only text fields fail. A null on `option<datetime>` (event `ends_at`, card `due_on`) and `option<record<…>>` (message `category`) lands, from the web client and from a table write alike; a null on `option<string>` (`todo.notes`, `event.notes`) is refused with the NULL error. So ends and categories are now cleared with null, and the to-do and event `normalise` hooks turn a cleared `notes` into "" (`if op != "insert" && record.notes == () && stored.notes != () { record.notes = ""; }`), so any client's null works there too. The fix wanted is still NONE for a null on an optional text field.

## Dotted columns stay stale after a patch changes the link

- Wanted: a message page showing its new category right after an edit changes or clears it.
- Tried: `message.patch({ category: "message_category:idea" })` (and `category: null`) through `@vantage-ui/client` 0.7.4, with the message's record open on the page.
- Happened: `category` updates live, but `category.name` and `category.emoji` (dotted columns over it) keep the old category's values until the page reloads; after clearing, the old name stays. Seen in the browser on 2026-12-14.
- Workaround: the label looks the category up by `category.id` in the instant category list. Re-reading the dotted columns of a changed link in the change feed would fix it for every item (a to-do moved to another list keeps its old `todolist.name` the same way, not checked).

## `presign_put` can't run in an `atomic:` action

- Wanted: one atomic action that makes a file's row and signs its PUT URL, so a failed signing leaves no row behind.
- Tried: `atomic: true` on an action calling `table("chat_line").action("presign_put", …)` after the insert.
- Happened: "actions can't be called inside atomic".
- Workaround: no `atomic:`; the body catches a failed `presign_put` and deletes the row itself.

## Live `uploads` lists re-query in a loop after a write (SurrealDB, rows with a binary column)

- Wanted: Docs & Files folders that stay current (live) without load while nobody writes.
- Tried: the `uploads` entity (table `upload`, a `file: binary` column, a `comment_count` rollup, a `with_condition` row rule) listed by folder in a few open pages; one row inserted with bytes.
- Happened: 2026-12-14 10:35:50-10:36:32 the API made 27-51 `upload` queries a second with no writes and no client frames: two `LIMIT 100` windows over all the session's uploads (no folder filter, no sort) and three gets, every ~70 ms; the API feed warned "entity `uploads` made 562 background queries in the last minute". It stopped after the row was deleted and two idle browser sessions closed. Earlier in the day the same pattern reached ~20,000 gets a minute. Repeating the insert later gave only one burst of ~130 queries (4 watchers) and then quiet, so the trigger isn't pinned down. Even the burst is large for one insert.
- Workaround: none in the app (no screen opens an unfiltered `uploads` list); measured in NOTES.md. A way to see which live list a background query belongs to (client, entity, where) in the API feed would make this traceable.
- Pinned down 2026-12-14 10:57-11:00 (final-fixes pass), with `query_log` on, the `api:bootcamp` debug feed and controlled writes (one `table("upload").patch(...)` from `run_data_script` as the desktop):
  - The first time a principal opens any collection of an entity (Ben's project page: `open_table uploads where project = bakery, range 0..6`), the server also runs an entity-wide window for that principal that no client asked for: `SELECT … FROM upload WHERE <row rules> LIMIT 100` (no `where`, no sort). It stays after the client's own collection closes.
  - Each write to the table then arrives as 2-3 `watch_event`s (one write, 2 API clients connected: 3 events; 1 client: 2), and for each event the server re-reads every row of every principal's entity-wide window by id (`get`), then re-runs the windows.
  - Numbers on the seed data: 3 uploads visible to Ada, one patch: 3 watch events, 9 gets, 4 windows. After a 4th upload: 12 gets. With Ben on a file page as well (4 rows each): 20 gets + 2 windows for one patch. A failed patch (NULL on an option field) still gave 3 gets and 2 windows. So gets per write = watch events x rows each principal can see, summed over principals: on D's upload test data (about 60 files, 3-4 sessions) that is the measured ~200 gets per change (8,398 gets after 42 watch events).
  - No app YAML causes it: the rollup (`comment_count`) and the rule subqueries make each get about 3 ms but not more frequent; `chat_line` (no rollup) and `activity` show the same pattern (21,959 and 10,821 gets since start against 455 and 445 watch events).
  - Wanted: one watch event per write, and one `get` per principal for the changed id (or none when the event carries the row), not a re-read of every row. Also: idle sessions cost a `session` + `account` get every ~15 s per connection (0.15 queries/s each, 3 connections measured), which keeps idle above 0.
