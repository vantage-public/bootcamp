# Notes

## Performance (phase 7), web screens

Measured 2026-12-14 in the browser as Ada (and Ben for idle), on the seed data, by counting the
WebSocket frames each screen sends (`open_table`, `open_records`, `count`) after a full page
load. Server-side `query_stats` could not isolate one screen: four implementers were driving the
same API at the time (35 queries/s overall, most from other tools' test traffic). "Queries"
includes the 4 the shell opens on every screen: `message_categories` (instant entity),
`notification_reads`, `notifications` count, `people` (the directory for avatars).

| screen | queries on open (shell + screen) | repeats | settled, cold load | warm (SPA back to it) | idle (20 s) | changed |
|---|---|---|---|---|---|---|
| Home | 4 + 4 (projects, all memberships, stars, activity 15) | none | 100-300 ms | 0 queries | 0 sent | - |
| Project page | 4 + 13 (project, memberships, stars, 1-2 per tile, activity 20) | none | 260 ms | 0 queries | 0 sent | role now read from the project's memberships list (was a second memberships query) |
| To-dos | 4 + 5 (project, memberships, lists, open to-dos, assignees) | none | 255 ms | 0 queries | 0 sent | - |
| To-do list | 4 + 6 (project, memberships, list, open, done, assignees) | none | 245 ms | 0 queries | 0 sent | - |
| To-do | 4 + 8 (project, memberships, to-do, assignees, steps, boosts, comments, comment boosts) | none | 290 ms | 0 queries | 0 sent | comment boosts open only once comment ids exist (was a throw-away `comment:none` query first) |

- Sign-in through the web page: 115-145 ms to the Home screen.
- No query per row on any screen: children of a whole page are one query each, grouped in memory.
- Repeats seen during the runs all had outside causes: a `reload` frame (another implementer's
  build), a `resync` (an API reload), and activity rows written by others, which invalidate the
  limited activity windows so the client reopens them once per change.
- API feed: "background queries" warnings for `activity`, `comments`, `people`, `card_columns`,
  `notification_reads` during the same minutes. They come from many open tabs re-evaluating
  their live lists while test writes land; re-measure when the build is quiet.
- Bundle: was one 979 kB script. Now route-level lazy imports (`App.tsx`) and a lazy chunk per
  tool (`tools/registry.ts`): the entry script is 455 kB (141 kB gzip), each screen loads its own
  chunk (Home 4 kB, to-dos 22 kB); the editor (Comments, 366 kB), calendar (252 kB) and emoji
  picker (261 kB) load only on screens that use them.

### Chat, jump box, notifications (implementer E, 2026-12-14)

Same method (frames the page sends, counted in the browser as Ada). The API was busy with other
implementers' tabs at the time: another tool's upload test, frequent reloads and resyncs.

| screen | queries on open (shell + screen) | repeats | settled | idle (20 s) | changed |
|---|---|---|---|---|---|
| Chat (62 lines) | 4 + 4 (memberships, project, chat_lines window 50, boosts of those lines) | none | 154 ms (SPA); the window query 18-20 ms on the server | 0 from the page (the only frames were two full reopen sets after resyncs caused by others) | a bigger window keeps the shown lines while it fills (before, the list remounted and jumped to the bottom) |
| Load older lines | +1 (the window grows by 50) | none | | | |
| Jump box | 1 to open (my projects) + 1 `search_items` run per pause in typing (8 reads on the server) | none | results 207 ms after the last key, 200 ms of it the debounce | 0 (the run ends; nothing stays open) | |
| Notifications | 1 window (50) + the shell's count, asked once more by the page | the unread count, once per open | 27 ms warm | 0 | |
| My Bookmarks / My Activity | 1 each | none | | 0 | |

- The `notifications` count is asked again 500 ms after any change to `activity` (the client's
  `useCount`), so a busy project sends one count per burst of activity per open tab. Not idle
  traffic, but it grows with the number of tabs.
- Under load the boosts window for 50 chat lines took about 100 ms (the row rules' subqueries); a
  notification read is about 15 ms (its rule has 13 subqueries). Re-measure on a quiet server.

### Message board, calendar, My Events (implementer C, 2026-12-14)

Same method (frames the page sends after a full load, counted in the browser as Dan, who is on
the team of Spring hiring and a client of the bakery). The server was busy with another tool's
upload traffic (about 350 queries/s overall, 20,000 upload gets a minute), so server times are
upper bounds.

| screen | queries on open (shell + screen) | repeats | settled, cold load | idle (20 s) | changed |
|---|---|---|---|---|---|
| Message Board | 4 + 4 (memberships, project, pinned messages, the rest (50)) | none | 310 ms; message window 4-66 ms on the busy server | 0 | categories use the instant collection (`where({})`): a sorted open was a second query and an API warning |
| Message | 4 + 5 (memberships, project, message, boosts, comments) | none | 205 ms | 0 | |
| Calendar (month) | 4 + 6 (memberships, project, events, participants, dated to-dos, dated steps) | none | 310 ms | 0 | participants asked for the same date range alongside the events (was a throw-away query, then a second one with the event ids) |
| Event | 4 + 6 (memberships, project, event, participants, boosts, comments) | none | 205 ms | 0 | the edit form waits for the participant links instead of remounting when they arrive |
| My Events | 4 + 3 (my participations, my dated to-dos, my dated steps; 50 each) | none | 106 ms | 0 | |
| Tiles on the project page | Message Board 2 (pinned 2, latest 4), Calendar 2 (this month, next 3) | | | | |

- Next month / previous month: one new set of 4 (events, participants, to-dos, steps) per range.
- The project page opened every tile's queries twice in one load (the whole page mounted twice:
  memberships, stars, every tile, activity). Not in these tools; reported to the lead. Re-checked
  by the polish pass (below): no longer seen.

### Card table, Docs & Files (implementer D, 2026-12-14)

Same method (frames the page sends after a full load, as Ada in the bakery, in a private browser
context). "Shell + project" is 7: the shell's 4 plus memberships, project and the notifications
count since the last read. Server times from `query_stats` (busy server, others testing).

| screen | queries on open (shell + project + screen) | repeats | settled, cold load | idle (20 s) | changed |
|---|---|---|---|---|---|
| Card table | 7 + 3 (columns, cards, card assignees: whole board) | none | 210-260 ms; card/column windows 4-5 ms on the server | 0 | - |
| Card | 7 + 7 (card, columns for the "Column" picker, assignees, steps, boosts, comments, comment boosts) | none | 210-300 ms | 0 | - |
| Docs & Files root | 7 + 4 (folder tree, sub-folders, docs, files of the root) | none | 215-325 ms; folder/doc/upload windows 3-4 ms | 0 | contents open only once the tree names the root (was 3 throw-away queries on `folder:none` first) |
| Folder | 7 + 4 (same) | none | 240-315 ms; SPA from the root 124 ms (3 queries: the tree is kept) | 0 | - |
| Doc | 7 + 5 (folder tree for breadcrumbs, doc, boosts, comments, comment boosts) | none | ~250 ms | 0 | "edited" shown only when edited a minute or more after creation |
| File | 7 + 4 (folder tree, file, boosts, comments) + the image itself on `/media/uploads/` | none | 210-240 ms | 0 | images retry a few times (4 s, 8 s, 16 s, 32 s) when the row arrives before its bytes |
| Tiles on the project page | Card Table 1 (columns with counts), Docs & Files 2 (latest 4 docs, latest 6 files) | | | | |

- Drag a card: one `move_card` run (it renumbers the section and writes the move line in one
  atomic block); another viewer's board moved within about a second, no reload (checked with
  Ada dragging and Ben watching).
- The `upload` get storm (lead's report: ~20,000 gets a minute). Measured with `query_log` on:
  - Before: 10:35:50-10:36:32, 1,615 then 3,052 `upload` queries a minute (27-51/s: two
    `LIMIT 100` windows over all of Ada's uploads, no folder filter and no sort, plus ~3 gets,
    every ~70 ms) with no writes and no frames from any Docs page; the API feed said
    "entity `uploads` made 562 background queries in the last minute". None of our screens opens
    an unfiltered `uploads` collection (every one is by folder, by project with limit 6, or by
    id), so these are the server's own re-evaluations. It started right after a row with bytes was
    inserted while uploads lists were open, and stopped ~10 s after that row was deleted and two
    of my leftover browser contexts (Ada on Home, Ben on the card table) were closed.
  - After, same probe repeated with a Docs folder and a file page open: inserting a row (with or
    without bytes) gives one burst of ~130 `upload` queries over 0.5 s (4 watchers, each
    re-reading), then 0; 20 `upload` queries a minute in total afterwards. Real uploads (4 files)
    and a chat attachment through the browser: same short bursts, no sustained loop.
  - Client side: no screen sends a frame while idle except whole reopen sets after a `resync`
    (an API reload caused by others' saves). The file page sends 4 queries once; a failed image
    (row there, bytes not yet) now retries at most 4 times, in docs and in chat.
  - Not reproduced on demand, so the loop's trigger isn't pinned down: a Vantage-side
    re-evaluation of live `uploads` lists after a write (FEEDBACK.md).

### Polish pass (2026-12-14, after D finished)

Same method: WebSocket frames each screen sends after a full load (hello left out), counted in the
browser as Ada in the bakery, plus a Home-to-project SPA visit, Dan in Spring hiring (team) and
Dan in the bakery (client). "Shell" is the 4 the shell opens plus memberships, project and the
notifications count since the last read (7).

| screen | queries on open | repeats | last frame after load | changed |
|---|---|---|---|---|
| Home | 9 (shell 4 + projects, memberships, stars, activity 15, unread count) | none | 306 ms | - |
| Project page | 7 + 11 (stars, pinned 2, latest 4, lists 6, docs 4, files 6, this month, next 3, card columns, chat 5, activity 20) | none | 214 ms | the double mount is gone: every query once, no close/reopen, also as Dan (team and client: card and chat tiles left out for the client) and on SPA from Home (11: the project and stars are kept) |
| To-dos | 7 + 3 (lists, open to-dos, assignees) | none | 272 ms | - |
| Message Board | 7 + 2 (pinned, the rest) | none | 207 ms | - |
| Calendar | 7 + 4 (events, participants, dated to-dos, dated steps) | none | 193 ms | - |
| Chat | 7 + 2 (window 50, boosts of the lines shown) | none | 241 ms | - |
| To-do, message, event, card, doc, file pages | + the shared bookmarks collection (one query for every BookmarkButton on screen) | none | | BookmarkButton mounted |

- No code change was needed for the double mount: it was not reproducible after the role is read
  from the project's memberships list (01b) and D's fixes; ProjectLayout renders once.
- Server side at 10:41 (D testing uploads at the same time): 259 queries/s overall, of which
  `upload` 9,486 a minute (8,398 gets after 42 watch events, about 200 gets per change), `activity`
  4,578, `chat_line` 1,171, while only 18 frames came from the screens measured here. Same
  re-evaluation as the upload note above; it fades when the writes stop.
- Message category label reads the instant category list by the link (no extra query), because
  dotted columns stay stale after an edit changes the link (FEEDBACK.md).

### The `upload` lookups per change (final-fixes pass, 2026-12-14 10:56-11:10)

Measured with `query_log` on, `query_stats`, the `api:bootcamp` debug feed and one controlled
write at a time (`table("upload").patch(...)` from `run_data_script`), on the seed data (3-4
uploads), with known sessions open (an Ada tab left by an earlier implementer, then Ben in a
fresh browser context).

| state | one write to `upload` causes | idle |
|---|---|---|
| before: Ada on the project page (Docs tile) + an Ada session holding the entity | 3 watch events, 9 gets (3 rows Ada can see x 3 events), 4 windows: 16 queries | 0 upload queries; `session` + `account` gets every ~15 s per connection (0.3/s) |
| 4 uploads visible | 12 gets (4 x 3) | same |
| Ada + Ben (file page), 4 rows each | 3 watch events, 20 gets, 2 windows | same |
| after the two leftover tabs of earlier implementers were closed | 2 watch events, 8 gets (Ada's entity window was still held by a remaining client) | same |

- Cause: the server, not the app. A principal's first collection of an entity also opens an
  entity-wide window for that principal (`… FROM upload WHERE <rules> LIMIT 100`, no filter);
  every watch event then re-reads each row of each such window by id. Gets per write = watch
  events x rows each principal sees, summed over principals; about 60 files and 3-4 sessions give
  the ~200 per change measured during D's upload tests (8,398 gets after 42 watch events). The
  same holds for `chat_line` and `activity`. Precise entry with numbers in FEEDBACK.md.
- Ruled out: the `comment_count` rollup and the rule subqueries (they make each get ~3 ms, not
  more frequent; tables without a rollup behave the same), an `upload` reference in another
  table's hook (none reads `upload` on write), the media route (no media requests during the
  writes), the client (the feed shows one `open_table` per screen; the extra window and the gets
  appear with no client frame).
- The 27-51 queries/s storm with no writes was not reproduced: a row inserted with bytes, a patch
  and a delete each gave one short burst, then 0 upload queries.
- App change: none possible in YAML; the leftover browser contexts of earlier implementers
  (b2-ada, impl-e-ada) were closed, which removed one watcher. Keep test browsers closed after a
  run: each open session multiplies the cost of every write.
- Invite dialog's "Pending invitations": one `invitations` window (by project) while the dialog
  is open, closed with it; "Link" is one invite_person run.

### Final QA pass (2026-12-14, 11:20-11:40)

Every web screen opened fresh in its own tab as Ada (bakery), counting the WebSocket frames it
sends in 4 s (hello left out), and every desktop page in the menu opened with `ui_navigate`
while `query_log` ran. The server was quiet apart from this pass (Ada's browser session and,
briefly, Ben's for the sign-in timing). "Shell" is the 4 the shell opens on every screen
(categories, notification read, unread count, people).

| screen | queries on open (shell + screen) | repeats | last frame after navigation | slowest query (server) | changed |
|---|---|---|---|---|---|
| Home | 4 + 4 | none | 58 ms | project window 17 ms (rule subqueries) | - |
| Project page | 4 + 13 | none | 127 ms | activity window 22 ms | - |
| To-dos | 4 + 5 | none | 137 ms | < 5 ms | - |
| To-do list | 4 + 6 | none | 154 ms | < 5 ms | - |
| To-do | 4 + 8 | none | 158 ms | < 5 ms | - |
| Message Board / Message | 4 + 4 / 4 + 6 | none | 152 / 150 ms | < 5 ms | - |
| Calendar / Event | 4 + 6 / 4 + 7 | none | 148 / 159 ms | < 5 ms | - |
| Card table / Card | 4 + 5 / 4 + 9 | none | 138 / 148 ms | < 5 ms | - |
| Docs & Files / Folder | 4 + 6 | none | 215 / 141 ms | folder window 6 ms | - |
| Doc / File | 4 + 8 / 4 + 7 | none | 211 / 157 ms | < 5 ms | - |
| Chat | 4 + 4 | none | 191 ms | < 5 ms | - |
| My Tasks, My Bookmarks, My Activity | 4 + 1 | none | 61-67 ms | < 3 ms | - |
| My Events | 4 + 3 | none | 67 ms | < 3 ms | - |
| Notifications | 4 + 1 | none (was: the unread count twice) | 62 ms | count 2.7 ms | the page reads "anything unread?" from its newest line instead of a second count query |
| Search | 4 + 1 `search_items` run | none | 80 ms | | - |
| 26 desktop admin pages | one window each (binder, 100 rows) | none | | todo_assignee window 4.1 ms | labels, colours and relative dates (quality pass) |

- Sign-in through the web page (Ben): 131 ms to Home.
- Idle (Ada on the project page, the desktop on Projects): only the session and account gets of
  Vantage's own session check, about one each per connection every 15 s; no app queries.
- API feed: "background queries" warnings appear only in the minutes with bulk writes (this pass
  moved 52 Basecamp items in and deleted them again): the per-write re-read already in
  FEEDBACK.md, not chased. The unread count is asked again after every activity change per open
  tab (549 counts while 52 moves landed); not idle traffic.
- `stalls.max_ms` 587 and 489, both from over three hours before this pass; none since.

### Desktop admin cleanup (chunk 16, 2026-12-15)

Measured with `query_log` on, each page opened fresh and left 12-15 s.

| page | queries on open | repeated | slowest | change |
|---|---|---|---|---|
| People (account, ten relation tabs) | 2 windows on `account` (first 5, then the next 100) | none | 1.9 ms | tabs load only when a row is selected |
| Activity | 2 windows on `activity` | none | 2.8 ms | - |
| To-dos | 3 windows on `todo` | none | 5.5 ms | - |
| Every other admin page (26) | opened in turn: no WARN/ERROR but Vantage's own `viewport_loop: dio dropped, exiting` as the previous page closes | | | - |

- Idle with the Activity page open: 0.1 queries per second (the session checks).
- The admin fixes' dry run (the confirm text) is one extra run of the script before the dialog:
  a few gets per fix; Remove left-behind rows reads every step, assignee and participant row
  and gets its parent (small tables today; it would need a query table past a few thousand rows).
