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
