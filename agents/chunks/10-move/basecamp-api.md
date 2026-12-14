# Basecamp API: what "Move from Basecamp" reads, downloads and trashes

Surveyed 2026-12-14 against the test account 6335907, live, with `python3 -I scripts/bc.py .env
GET <path>`. Projects: "Website Redesign" 49894017 (seeded by us, one author) and the sample
"Making a Podcast" 49893941 (status `playgrounded`, read by id; several authors and assignees,
steps, a card table, a doc and uploads). Public docs: https://github.com/basecamp/bc3-api
(README and `sections/recordings.md` checked).

Base URL: `https://3.basecampapi.com/<BASECAMP_ACCOUNT_ID>/`. Every path below is under it.
`buckets/<project id>/…` is the project; Basecamp calls every item a *recording*.

## Request rules

- Headers: `Authorization: Bearer <SECRET_BASECAMP_ACCESS_TOKEN>`, `User-Agent:
  <BASECAMP_USER_AGENT>` (docs: a request without one is a 400; urllib's default UA passed in
  our test, so always send ours), `Content-Type: application/json; charset=utf-8` on writes.
- Rate limit: 50 requests per 10 s per IP (docs; dynamic). Over it: 429 with `Retry-After`
  seconds. `bc.py` already sleeps and retries.
- Pagination: `Link: <url>; rel="next"`; no header means the last page. `X-Total-Count` holds
  the total. Page sizes grow: 15, 30, 50, then 100 (seen: recordings of type Comment, 30 in
  total, page 1 had 15 rows). Follow the link, never build page URLs.
- Caching: `ETag` on every response; `If-None-Match` gives 304. Not needed for the move.
- Token: about two weeks. On 401, refresh with `SECRET_BASECAMP_REFRESH_TOKEN`
  (`scripts/basecamp_oauth.py` holds the flow) and write the new token back to `.env`.
- Ids are 64-bit integers (e.g. 10603036213). Fit in Rhai `int` and SurrealDB `int`.
- Text fields (`content`, `description`) are HTML (Trix). They hold `<bc-attachment>` tags:
  mentions (`content-type="application/vnd.basecamp.mention"`, only an `sgid`) and inline
  files (`url`, `href`, `filename`, `filesize`, `content-type`). See "Files".

## People

Every item carries `creator`; to-dos, steps and cards carry `assignees[]` and
`completion_subscribers[]`; schedule entries carry `participants[]`; a completed step carries
`completion.creator`; a boost carries `booster`. All are the same person object:

```json
{ "id": 53700057, "name": "Annie Bryan", "email_address": null,
  "personable_type": "DummyUser", "client": false, "employee": false, "admin": false,
  "owner": false, "time_zone": "Europe/London", "avatar_url": "https://…/avatar",
  "attachable_sgid": "BAh7…" }
```

- Fields we need: `id`, `name`, `email_address`, `personable_type`, `client`, `avatar_url`.
- `GET people.json` (account, 10 people) and `GET projects/<id>/people.json` (members).
- Test account person: `{ "id": 53700054, "name": "Bootcamp Tester", "email_address":
  "<test account email>", "personable_type": "User", "owner": true, "admin": true }`.
- **The sample people have no email.** Victor Cooper, Annie Bryan, Cheryl Walters, Jared Davis,
  Jennifer Young, Josh Fiske, Nicole Katz, Steve Marsh (53700056..53700063) are
  `personable_type: "DummyUser"` with `email_address: null`, and they are not in
  `projects/49893941/people.json` (only Bootcamp Tester is). Mapping by email therefore fails
  for every sample author and assignee: we need a fallback key (see design.md).
- `personable_type: "Integration"` (id 53700055, "GitHub") is a bot; skip it as a person.
- A person's `attachable_sgid` is what a mention tag's `sgid` points to (useful to turn
  mentions into names; not verified one by one).

## The project and its tools

`GET projects/<id>.json` returns `dock[]`: one entry per tool with `name`, `id`, `url`,
`enabled`. Names: `message_board`, `todoset`, `vault`, `schedule`, `chat`, `kanban_board`
(card table), `questionnaire` (check-ins), `inbox` (email forwards). A disabled tool keeps its
id. Website Redesign: card table off. Podcast: all on except check-ins and forwards.

## The cross-project lister: `projects/recordings.json`

`GET projects/recordings.json?type=<T>&bucket=<project id>[&status=active|archived|trashed]
[&sort=created_at|updated_at][&direction=desc|asc]`, paged with `Link`.
Types accepted: `Comment Document Kanban::Card Kanban::Step Message Question::Answer
Schedule::Entry Todo Todolist Upload Vault` (and `Door`). Chat lines are **not** accepted (400
for `Chat::Lines::RichText`; `Chat::Transcript` errors). Counts in the podcast: Todolist 2,
Todo 10 (open and done together), Message 5, Comment 30, Document 1, Upload 6, Vault 1 (the
root), Schedule::Entry 8, Kanban::Card 13, Kanban::Step 16.

Active only by default, so a trashed item drops out of the list: the trash is itself the
"already moved" marker on the Basecamp side.

## To-dos

- `GET buckets/<p>/todosets/<todoset id>.json`: counts and `todolists[]` summary.
- `GET buckets/<p>/todosets/<todoset id>/todolists.json`: the lists (`?status=archived`
  for archived ones).
- `GET buckets/<p>/todosets/<todoset id>/todos.json`: loose to-dos (above the lists). 200,
  empty in both projects; shape assumed to be the to-do's.
- `GET buckets/<p>/todolists/<list id>/todos.json`: **open** to-dos only.
  `?completed=true` gives the done ones (podcast: "Record", "Unique subject lines",
  "Inspiration section"). Fetch both.
- `GET buckets/<p>/todolists/<list id>/groups.json`: groups inside a list (empty here; a
  group is a list nested in a list, with its own `todos_url`).
- `GET buckets/<p>/todos/<id>.json`: one to-do.

To-do list (trimmed):

```json
{ "id": 10603036209, "type": "Todolist", "title": "Two-Person Teams: Listener Questions",
  "description": "This week, the co-founders of 37signals answer…", "completed": false,
  "completed_ratio": "1/6", "position": 2, "comments_count": 0,
  "creator": { "id": 53700057, "name": "Annie Bryan", "email_address": null },
  "todos_url": "…/todolists/10603036209/todos.json",
  "groups_url": "…/todolists/10603036209/groups.json" }
```

To-do (trimmed). Subtasks are **steps**, inline in the to-do JSON as `steps[]`
(`type: "Kanban::Step"`); `subtasks_url` (`recordings/<id>/subtasks.json`, no bucket)
returns the same array, and `buckets/<p>/subtasks/<step id>.json` one step.

```json
{ "id": 10603036213, "type": "Todo", "title": "Edit", "content": "Edit",
  "description": "", "description_attachments": [],
  "status": "active", "completed": false, "position": 1,
  "due_on": null, "starts_on": null,
  "created_at": "2026-12-11T17:02:00.000Z", "updated_at": "…",
  "parent": { "id": 10603036209, "type": "Todolist", "title": "Two-Person Teams: Listener Questions" },
  "creator": { "id": 53700057, "name": "Annie Bryan", "email_address": null },
  "assignees": [ { "id": 53700058, "name": "Cheryl Walters", "email_address": null } ],
  "completion_subscribers": [],
  "comments_count": 0, "boosts_count": 0, "visible_to_clients": false,
  "subtasks_count": 4, "subtasks_completed_count": 1,
  "steps": [
    { "id": 10603036215, "type": "Kanban::Step", "title": "Clean up background noise",
      "position": 1, "completed": true, "due_on": null,
      "assignees": [ { "id": 53700058, "name": "Cheryl Walters" } ],
      "completion": { "created_at": "2026-12-11T10:15:00.000Z",
                      "creator": { "id": 53700058, "name": "Cheryl Walters" } } },
    { "id": 10603036219, "type": "Kanban::Step", "title": "Trim long pauses and crosstalk",
      "position": 2, "completed": false, "due_on": "2026-12-15",
      "assignees": [ { "id": 53700058, "name": "Cheryl Walters" } ] }
  ],
  "comments_url": "…/recordings/10603036213/comments.json",
  "boosts_url": "…/recordings/10603036213/boosts.json",
  "completion_url": "…/todos/10603036213/completion.json" }
```

- A done to-do has `completed: true` and `position: null`. The list JSON does not say who
  completed it or when, but `GET buckets/<p>/todos/<id>.json` does: `"completion":
  { "created_at": "2026-12-12T11:42:00.000Z", "creator": { "name": "Cheryl Walters", … } }`
  (to-do "Record", 10603036252). Read each to-do by id when moving it.
- `title` and `content` are the same plain text; `description` is the HTML notes.

## Comments and boosts (every tool)

- `GET buckets/<p>/recordings/<id>/comments.json`, paged. Comment (trimmed):

```json
{ "id": 10603036230, "type": "Comment", "status": "active",
  "created_at": "2026-12-11T17:55:00.000Z", "updated_at": "…",
  "parent": { "id": 10603036227, "type": "Todo", "title": "Title/description/tags/show notes" },
  "creator": { "id": 53700057, "name": "Annie Bryan", "email_address": null },
  "content": "This week the co-founders of 37signals answer…<br><br>Listen in…",
  "content_attachments": [], "boosts_count": 0,
  "boosts_url": "…/recordings/10603036230/boosts.json" }
```

- `GET buckets/<p>/recordings/<id>/boosts.json`, on any recording, comments and chat lines
  included. Boost: `{ "id": 695128592, "content": "👏", "created_at": "…", "booster": { person } }`.
  Only fetch when `boosts_count > 0`.
- Chat lines have no comments (no `comments_url`).

## Messages

- `GET buckets/<p>/message_boards/<board id>/messages.json`, paged.
- `GET buckets/<p>/categories.json`: the message types. Podcast: Announcement 📢, FYI ✨,
  Pitch 💡, Heartbeat ❤️, Question 👋 (`{ "id": 117858600, "name": "Announcement", "icon": "📢" }`).

```json
{ "id": 10603036107, "type": "Message", "subject": "Project Kickoff",
  "title": "📢 Project Kickoff",
  "category": { "id": 117858600, "name": "Announcement", "icon": "📢" },
  "content": "Hey y’all!<br><br>We’ll be using Basecamp to coordinate…",
  "content_attachments": [],
  "creator": { "id": 53700056, "name": "Victor Cooper", "email_address": null },
  "created_at": "…", "comments_count": 4, "boosts_count": 7 }
```

- `title` is the icon plus the subject; store `subject`. `category` may be `null`.
- Pinned state is not in the message JSON (no `pinned` key). Unknown how to read it.

## Schedule entries

- `GET buckets/<p>/schedules/<schedule id>/entries.json`, paged; past and future entries
  both came back (8, Sept 2026 to Feb 2027). `?status=archived` returned 0.

```json
{ "id": 10603036274, "type": "Schedule::Entry", "title": "Featured Logo update",
  "summary": "Featured Logo update", "description": "…", "all_day": true,
  "starts_at": "2027-02-01", "ends_at": "2027-02-01",
  "participants": [ { "id": 53700057, "name": "Annie Bryan" }, { "id": 53700058, "name": "Cheryl Walters" } ],
  "creator": { "id": 53700057, "name": "Annie Bryan" }, "comments_count": 2 }
```

- All-day entries carry dates (`"2026-09-15"`); timed ones carry UTC datetimes
  (`"2026-10-18T12:00:00.000Z"`). An all-day `ends_at` is inclusive (`2026-09-15` to
  `2026-09-18` is four days).
- Keys seen: `all_day app_url boosts_count comments_count created_at creator description
  ends_at highlighted id join_url parent participants starts_at status summary title`. No
  recurrence in the sample (no `recurrence_schedule` key); recurring entries are untested.

## Card table

- `GET buckets/<p>/card_tables/<card table id>.json`: the table with `lists[]` (columns).
  Column types: `Kanban::Triage` (the top row, here "Episode Ideas"), `Kanban::Column`
  (has `color`, `position`, maybe `on_hold`), `Kanban::NotNowColumn` ("Not now"),
  `Kanban::DoneColumn` ("Done").
- A column's `on_hold` is a sub-list `{ id, title: "On hold", cards_count, cards_url }`; its
  cards have `parent.type: "Kanban::OnHold"` and `parent.id` = the on-hold id, not the
  column id. Map them to the column plus an `on_hold` flag.
- `GET buckets/<p>/card_tables/lists/<column or on-hold id>/cards.json`, paged.

```json
{ "id": 10603036012, "type": "Kanban::Card", "title": "Calendar Tetris", "content": null,
  "description": "…", "completed": false, "due_on": null, "position": 1,
  "parent": { "id": 10603036031, "type": "Kanban::OnHold", "title": "On hold" },
  "assignees": [ { "id": 53700063, "name": "Steve Marsh" } ],
  "creator": { "id": 53700056, "name": "Victor Cooper" }, "comments_count": 1,
  "steps": [ { "id": 10603036020, "type": "Kanban::Step",
               "title": "Draft contract with guest speaker", "completed": false,
               "due_on": null, "assignees": [] } ] }
```

Column (trimmed): `{ "id": 10603035946, "type": "Kanban::Column", "title": "Scheduled",
"color": "purple", "position": 1, "cards_count": 1, "on_hold": { "id": 10603036031,
"title": "On hold", "cards_count": 1 } }`. Colours seen: purple, red, orange, yellow, null.

- Cards in "Done" have `completed: true`, `position: null`.

## Docs & Files (vaults)

- `GET buckets/<p>/vaults/<vault id>.json`: `documents_count`, `uploads_count`,
  `vaults_count`. The dock's vault is the root folder.
- `GET buckets/<p>/vaults/<id>/vaults.json` (sub-folders), `…/documents.json`,
  `…/uploads.json`, all paged. Website Redesign has a folder "Research" (10603074716) with
  docs; the podcast root has 1 doc and 6 uploads.

Document: `{ "id": 10603036297, "type": "Document", "title": "Intro/Outro for Victor’s
Interview", "content": "<html…>", "content_attachments": [], "position": 6, "parent": { "id":
<vault id>, "type": "Vault" }, "creator": { … }, "comments_count": 1 }`.

Upload (trimmed):

```json
{ "id": 10603036292, "type": "Upload", "title": "rework-cover3.avif",
  "filename": "rework-cover3.avif", "content_type": "image/avif", "byte_size": 7535,
  "width": 720, "height": 720, "description": "", "comments_count": 1,
  "download_url": "https://3.basecampapi.com/6335907/buckets/49893941/uploads/10603036292/download/rework-cover3.avif",
  "app_download_url": "https://storage.app.basecamp.com/…" }
```

### Downloading file bytes (verified)

1. `GET <download_url>` with the Bearer token and User-Agent answers **302** to a presigned
   `https://storage.basecamp.com/bc4-production-activestorage/<key>?…` URL.
2. GET that URL **without** the `Authorization` header (only User-Agent). With the header it
   answers **400**. Python's urllib keeps headers across redirects, so follow the redirect by
   hand; `curl -L` drops the header on a cross-host redirect and works.
3. 200 with the bytes: `rework-cover3.avif` gave 7535 bytes = `byte_size`, `Content-Type:
   image/avif`.

Inline files in HTML (`content_attachments[]` of a message, `description_attachments[]` of a
to-do) carry `download_url` `https://3.basecampapi.com/6335907/blobs/<key>/download/<filename>`,
plus `filename`, `byte_size`, `content_type`, `width`, `height`, `preview_url`,
`thumbnail_url`. The same two steps work (redirect to `storage.basecamp.com/bc4-production-blobs/
<key>`); `images-distance-chart.avif` gave 5072 bytes = `byte_size`. In the HTML the tag looks
like `<bc-attachment sgid="…" content-type="image/avif" href="https://storage.app.basecamp.com/
…/download/images-distance-chart.avif" filename="…" filesize="5072" …>`.

## Chat

- `GET buckets/<p>/chats/<chat id>/lines.json`, paged, newest first. Podcast: 17 lines.

```json
{ "id": 10603036201, "type": "Chat::Lines::RichText", "created_at": "2026-12-11T14:52:00.000Z",
  "content": "Just got this incredible customer feedback!<blockquote dir=\"auto\">…",
  "creator": { "id": 53700057, "name": "Annie Bryan" }, "boosts_count": 1 }
```

- Types seen: `Chat::Lines::RichText` (sample) and `Chat::Lines::Text` (posted through the
  API; content is HTML-escaped text, `Sent it over in Docs &amp; Files.`).
- Keys: `app_url boosts_count boosts_url content created_at creator id parent status title
  type updated_at url`. An `attachments` key was absent in the sample; files posted into chat
  are untested.

## Trash: sending an item to Basecamp's trash (verified)

`PUT buckets/<p>/recordings/<id>/status/trashed.json`, no body, answers **204 No Content**.
The docs also list the unbucketed `PUT recordings/<id>/status/trashed.json`.

Test log, 2026-12-14, project "Website Redesign" 49894017, list "Discovery" 10603074335:

| step | call | result |
|---|---|---|
| 1 | `POST buckets/49894017/todolists/10603074335/todos.json` `{"content":"Trash test", …}` | 201, to-do **10603115688**, `status: active` |
| 2 | `PUT buckets/49894017/recordings/10603115688/status/trashed.json` | 204 |
| 3 | `GET buckets/49894017/todos/10603115688.json` | 200, `status: "trashed"` (still readable by id) |
| 4 | `GET …/todolists/10603074335/todos.json` | the to-do is gone from the list |
| 5 | `GET …/todolists/10603074335/todos.json?status=trashed` | lists it, `status: trashed` |
| 6 | `PUT …/recordings/10603115688/status/active.json` | 204, `status: active` again: **untrash works** |
| 7 | `PUT …/recordings/10603115688/status/trashed.json` | 204, left in the trash |

- Trashing is idempotent (step 7 after 2 and 6 behaves the same; a second PUT on a trashed
  item was not separately tested, but status/x is a set, not a toggle).
- `status/active.json` restores from the trash (the docs call it "unarchive"), so an "Undo
  move" is possible within Basecamp's 30 days.
- `status/archived.json` archives instead. Not used.
- Trashing a parent (a to-do list, a folder, a card column) was not tested; assume its
  children go with it. Move children before the parent, or move the parent as a whole.

## Ids already in hand

`agents/seed-ids.json` (Website Redesign seed). Podcast tool ids: message board 10603035935,
todoset 10603035936, vault 10603035937, schedule 10603035939, chat 10603035942, card table
10603035943. Website Redesign: message board 10603072847, todoset 10603072849, vault
10603072850, schedule 10603072851, chat 10603072852.
