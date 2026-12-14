# Rebuild: a Basecamp replacement ("Bootcamp")

## Resume point
- Chunk: 01 projects + to-dos (not started). Step: setup, Basecamp API credentials next.

## Setup answers (2026-12-14)
- Original: Basecamp 5 (closed source, no checkout). Behaviour is studied from the UI and the
  API only; rules the sample data never triggers will be missed.
- Running original: a test account made for this, "Bootcamp Test Co", account id 6335907,
  30-day trial ending 2027-01-13. Login in `.env` (`BASECAMP_TEST_EMAIL`,
  `SECRET_BASECAMP_TEST_PASSWORD`).
- Changes allowed in it: anything (a test account). The user's live Basecamp is not touched.
- Replace or complement: replace, but gradually. No one-off migration: the copy gets a
  "Move from Basecamp" action that copies a project (or list) over and then removes it from
  Basecamp (proposed: Basecamp trash, which can be undone for 30 days). That action is the only
  part that talks to Basecamp; everything else runs on our own data.
- Database: a new SurrealDB, run from `composer.yaml` (datasource `bootcamp`).
- First chunk: projects + to-dos (the default, the user didn't pick).
- Browser: Playwright MCP, visible window. Screenshots in `agents/shots/` (git-ignored).
- Test data: populate the test account (through the API), then rehearse moving it over.

## Basecamp API access
- App "Bootcamp Migrator 6335907" registered at launchpad.37signals.com/integrations (id 34313),
  redirect `http://127.0.0.1:47100/callback`. (The name "Bootcamp" was taken.)
- `.env`: `SECRET_BASECAMP_CLIENT_ID`, `SECRET_BASECAMP_CLIENT_SECRET`,
  `SECRET_BASECAMP_ACCESS_TOKEN`, `SECRET_BASECAMP_REFRESH_TOKEN`, `BASECAMP_ACCOUNT_ID`,
  `BASECAMP_USER_AGENT`. The access token lasts about two weeks; the refresh token renews it.
- Scripts (setup only, never used by the app at run time): `scripts/basecamp_oauth.py` (the
  allow-access step), `scripts/bc.py` (GET with paging / POST / PUT), `scripts/seed_basecamp.py`.
- API facts so far: needs a `User-Agent`; pages through `Link: rel="next"` headers; a project
  created through the API has Message Board, To-dos, Docs & Files, Calendar and Chat on, Card
  Table and Check-ins off; the sample project has status `playgrounded` and is left out of
  `projects.json` but reads by id.

## Test records
- Account created 2026-12-14 with Basecamp's sample project "Making a Podcast" (49893941)
  and an empty "My Project" (49893940).
- "Website Redesign" (49894017), seeded through the API: Victor, Annie, Cheryl, Josh and Nicole
  added; 4 to-do lists, 13 to-dos (2 done), 3 messages, 5 events, 3 chat lines, a folder and
  2 docs, 4 comments. Every id is in `agents/seed-ids.json`. Everything is authored by
  Bootcamp Tester (the only token we hold).
- Correction: the sample project's people (Victor, Annie, ...) belong to the sample only.
  Granting them to "Website Redesign" returned OK but added nobody, and the to-do
  assignments to them were dropped without an error. "Website Redesign" has one member and no
  assignees. The sample project keeps its own several authors and assignees.
- Second user (a `+bootcamp2` alias of the test account's address): the invite was refused, through the API (429)
  and in the UI ("you've hit the limit, you can't invite any more people right now"). This is
  Basecamp's invite limit on a brand-new trial account. Try again later; nothing was created.
- To-do "Trash test" (10603115688) in Website Redesign / Discovery: created by the move
  analyst to verify trash and restore; left in Basecamp's trash.
- Clients: "Work with clients" switched on for "Website Redesign" (a test change; leave it on).
  Inviting a client hits the same limit: every new person, team or client, goes through
  account invites, which say "You've temporarily reached the limit on adding new people.
  Contact our support team". Clients see only items whose Visibility is set to show them.
- Live move test (implementer F, 2026-12-14, chunk 10). Every item below was moved into
  Bootcamp, sent to Basecamp's trash, then restored with `status/active.json`; all are active
  again and the item counts per tool match the originals (Podcast: 2 lists, 10 to-dos,
  5 messages, 8 events, 13 cards, 1 doc, 6 uploads, 17 chat lines; Website Redesign: 4 lists,
  13 to-dos, 3 messages, 2 docs, 1 folder, 3 chat lines).
  - "Making a Podcast" 49893941: to-do "Edit" 10603036213; to-do list "Newsletter updates"
    10603036256 (its 4 to-dos went to the trash and came back with it); messages "Project
    Kickoff" 10603036107 and "REWORK takes New York" 10603036119; event "Featured Logo update"
    10603036274; cards "Calendar Tetris" 10603036012 (on hold, still on hold after restore) and
    "Make tiny decisions" 10603036078; doc 10603036297; upload "rework-cover3.avif" 10603036292.
  - "Website Redesign" 49894017: folder "Research" 10603074716 (with its doc "Interview
    findings" 10603074722); message "Kickoff: what we're building and why" 10603074603; to-do
    "Write up the findings" 10603074398.
  - Chat lines 10603036201 (Podcast) and 10603074681 (Website Redesign) were copied but never
    trashed: Basecamp answers 403 to trashing a chat line. They are untouched in Basecamp.
  - Bootcamp side: projects "Website Redesign" (linked to 49894017) and "Making a Podcast"
    (linked to 49893941) were created with owner Ada and kept, empty (their starting card
    columns, root folder and "created" line only). Every copied row, the 9 people the moves
    created (the 8 sample people and Bootcamp Tester) and their memberships were deleted.
  - Second check after the user's people decisions: to-do "Edit" 10603036213 moved again
    (as Ada over the API), trashed, restored; its Bootcamp rows and the two placeholder people
    deleted. A probe placeholder "probe-claim@example.test" was claimed through sign_up and
    then deleted with its membership and session.
  - Token: the 401 refresh was tested against a copy of `.env` with a bad access token; the
    refresh worked (Launchpad kept the same refresh token), and the copy was removed.
- Web panel test (implementer B2, 2026-12-14 10:13, chunk 01b). As Ada in the browser, To-dos
  page of "Website Redesign" → Move from Basecamp → to-do "Wireframe the home page"
  10603074421 (Design list, 1 comment). It appeared on the page with its new list "Design" and
  its comment, and went to Basecamp's trash. Restored with `status/active.json` (status
  `active` again). Deleted in Bootcamp: the to-do, its comment, the "Design" list the move
  created, the "moved" activity line and the placeholder "Bootcamp Tester" the move created
  (person:01a2740a-a637-…, nothing else named it). Website Redesign is back to empty.

## Decisions
- 2026-12-14: no second Basecamp user for now (invite limit); test authors and assignees
  against the sample project's people.
- 2026-12-14: in Bootcamp, company people register themselves (single sign-on later);
  clients are invited into projects.
- 2026-12-14: moving from Basecamp happens item by item while a project is mirrored in both
  accounts. A whole-project "Import a project" tool (safe to re-run, resumable) comes after
  feature parity (chunk 11).
- 2026-12-14: all project logic lives in Bootcamp; Basecamp is never needed at run time apart
  from the move and import tools.
- 2026-12-14: UI library: shadcn/ui (Tailwind, Radix) plus ready-made React components where
  they save time: a rich-text editor (TipTap), drag and drop (dnd-kit), a calendar
  (FullCalendar's MIT parts), tables (TanStack Table). Screens may differ in detail but must
  feel familiar.

## Notes
- `chunks.md`: the parts of the build and their order.
- `tour.md`: first walk through the original.
