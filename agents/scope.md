# Scope and our design (agreed 2026-12-14)

The user (away in a meeting) asked for all of Basecamp's base functionality that Vantage can do
today, file management included, with reasonable simplifications. Not wanted: Automatic
Check-ins, Adminland (only "invite people into a project" is needed; SSO comes later).
Build it without over-complicating. This file is the spec implementers build to; where it is
silent, choose the simplest thing that feels familiar to a Basecamp user and note it in
`agents/decisions-log.md`.

Reference material (ours): `agents/tour.md`, screenshots `agents/shots/tour-*.png`.
Never copy Basecamp's text, icons, logo or styles; our own wording, same layout ideas.

## Platform

- Backend: SurrealDB datasource `bootcamp` (composer.yaml, already running and connected).
  Schema in `tests/schema.surql`, demo rows in `tests/seed.surql`.
- People use the **web app** `web/bootcamp/` served by API `api/bootcamp.yaml`. The desktop app
  is the admin: one plain binder page per table, grouped in the menu.
- UI: React + Vite + Tailwind + shadcn/ui; TipTap for rich text (stored as HTML); dnd-kit for
  drag and drop (to-do order, cards); FullCalendar MIT packages (daygrid, list, interaction)
  for the calendar; lucide-react icons; date-fns. Use ready-made components whenever they save
  time.
- Live updates where SurrealDB gives them (chat, to-dos ticking, cards moving): no reloads.

## People, sign-in, access

- `person`: name, email (unique), title, avatar colour (picked at sign-up), kind
  `member` | `client`, password hash (hidden), created_at.
- Sign-up (email, name, password) and sign-in on the web; sign-out. Self-registration makes a
  `member`. (SSO later: keep sign-in in one place.)
- Desktop session: "view as" a person for testing.
- Projects are invite-only: a person sees a project only through a `membership`
  (project, person, role `owner` | `member` | `client`).
- Invite into a project by email (any member can): an existing person gets a membership; an
  unknown email gets a pending `invitation` (project, email, role, token, invited_by); signing
  up with that email (or opening the invite link) turns it into a membership. Clients are
  invited the same way with role `client` (their person kind is `client`).
- Clients see only items marked "visible to clients" (`client_visible: true`) on messages,
  to-do lists, events, docs, uploads, folders, card tables are team-only, chat is team-only.

## Shared across every item

- Comments on any item (to-do, message, event, card, doc, upload): `comment` (parent: record
  link to any item, author, body HTML, created_at).
- Boosts (short reactions, an emoji or a few words) on items, comments and chat lines: `boost`
  (parent, author, content).
- Activity: one `activity` row per create / complete / comment / move (project, actor, verb,
  subject link, summary text, at), written by the same actions and hooks that change the data.
  Project page shows the latest activity; "My activity" shows mine.
- Bookmarks: `bookmark` (person, item link, title).
- Subscribers/notifications: simplified to the activity feed plus a "Notifications" list of
  activity on items I created, am assigned to, or commented on (no email).
- Delete with confirmation; projects can be archived (hidden from Home, still readable).

## Home and the project page

- Home: greeting, "New project", project cards (name, description, member avatars, star to
  pin to the top), recent activity column.
- Project page: name, description, member avatars + "Invite people", one tile per tool
  (Message Board, To-dos, Docs & Files, Calendar, Card Table, Chat) with a short live preview,
  then Latest activity. Every project has all six tools (no add/remove tools).
- Jump/search box: projects and items by title.
- Personal views in a bottom bar or menu: My Tasks (assigned to me / I assigned), My Events
  (upcoming events I'm in and my dated to-dos), My Bookmarks, My Activity, Notifications.

## Tools

- **To-dos**: `todolist` (project, name, description, position, client_visible);
  `todo` (list, title, notes HTML, due_on, assignees, completed, completed_at, completed_by,
  position, created_by); `todo_step` subtasks (todo, title, assignee, due_on, done). List
  progress pie, "N completed" collapsed, add inline, drag to reorder, filter. To-do page with
  assignees, due date, notes, subtasks, comments, boosts. My Tasks.
- **Message board**: `message` (project, subject, body HTML, category, pinned, author,
  created_at, client_visible); `message_category` (name, emoji), seeded with five defaults of
  our own wording. List with Pinned section, category filter, newest first; message page with
  comments.
- **Calendar**: `event` (project, title, starts_at, ends_at, all_day, notes, participants,
  client_visible). Month grid and agenda list; dated to-dos and steps appear too.
- **Card table**: `card_column` (project, name, colour, position, kind `triage` | `column` |
  `not_now` | `done`), `card` (column, title, notes, assignees, due_on, position, on_hold),
  `card_step`. Drag cards between columns; triage row on top; Not now / Done collapsed at the
  right.
- **Docs & files**: `folder` (project, parent folder, title, client_visible), `doc` (folder,
  title, body HTML), `upload` (folder, file bytes up to Vantage's limit, filename,
  content_type, size, uploaded_by). Grid/list view, folders, new doc, upload, download,
  image thumbnails/previews, comments.
- **Chat**: `chat_line` (project, author, body, created_at, optional file); live stream;
  boosts on lines.

## Move from Basecamp (item by item)

- A Bootcamp project can be linked to its Basecamp twin (`project.basecamp_id`).
- On a linked project, each tool offers "Move from Basecamp": lists the twin's items of that
  tool not yet moved, and moves the chosen ones: copy into Bootcamp (with comments, subtasks,
  assignees mapped by email; people not yet in Bootcamp are created as members without a
  password and added to the project), remember `basecamp_id` on each copied row (so a re-run
  skips it), then send the Basecamp item to Basecamp's trash.
- Credentials: `.env` (`SECRET_BASECAMP_ACCESS_TOKEN`, `SECRET_BASECAMP_REFRESH_TOKEN`,
  `SECRET_BASECAMP_CLIENT_ID`, `SECRET_BASECAMP_CLIENT_SECRET`, `BASECAMP_ACCOUNT_ID`,
  `BASECAMP_USER_AGENT`). Basecamp needs a User-Agent header and pages with `Link` headers.
  Helper scripts exist in `scripts/` (setup only). Never print tokens.
- Test data: Basecamp project "Website Redesign" (49894017) and the sample "Making a Podcast"
  (49893941, status playgrounded, readable by id). Ids in `agents/seed-ids.json`.
- "Import a whole project" (idempotent, resumable) is later, chunk 11.
