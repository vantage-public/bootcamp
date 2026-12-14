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
  memberships, stars, every tile, activity). Not in these tools; reported to the lead.
