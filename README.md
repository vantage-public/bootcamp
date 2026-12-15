# Bootcamp

Project management for a team and its clients. Every project has to-do lists, a message board, a
calendar, a card table, docs and files, and a chat; clients are invited into the projects they work
on and see only what the team marks "Visible to clients". It is meant to replace Basecamp for one
company, gradually: while a project exists in both, Move from Basecamp copies items over one at a
time, with their comments, people and files, and puts the originals in Basecamp's trash.

It was built by Claude Opus 5.5 with [Vantage](https://vantage-ui.com) and is shared under the MIT
licence, for teams that want a project tool they own and can change.

There is no hosted demo. [Running it locally](#running-it-locally) takes a few minutes and comes
with sample projects and four demo people.

A browser session opens the web app on a splash (`web/bootcamp/src/Splash.tsx`): what Bootcamp is,
the build prompt's first line, and how it was built, in numbers kept in
`web/bootcamp/src/about.ts`. The session numbers come from the agents' logs
(`scripts/session_stats.py <session log>`), the rest from file, test and pull-request counts; the
top of `about.ts` lists how to refresh each. "About Bootcamp", in the avatar menu and under the
sign-in form, opens it again.

## The Vantage Desktop App

Bootcamp is built in Vantage UI with low code: YAML, plus small Rhai snippets. Vantage UI is free
and runs on a Mac, so use it to add what you need to your own copy. In production it runs on
`vantage-server`, Vantage's cloud-native server. Not sure how something works? Ask the LLM inside
Vantage UI.

Open your clone of this repository in Vantage UI. The desktop app is the back office: 26 pages over
every table, grouped by tool in an icon rail, and "View as…" in the identity menu to see the data
as any person would. It also builds the web app (`web/bootcamp/`) in a Docker container and serves
it; the web app talks to the desktop app over a WebSocket.

People use the web app. Home lists your projects and what happened in them lately:

![Home](docs/screenshots/home.png)

A project page has one tile per tool, with the people on it and an invite button:

![A project](docs/screenshots/project.png)

To-do lists, with assignees, due dates, steps and a "Visible to clients" flag:

![A to-do list](docs/screenshots/todolist.png)

A message with its boosts and comments:

![A message](docs/screenshots/message.png)

The calendar shows events next to dated to-dos and steps:

![Calendar](docs/screenshots/calendar.png)

The card table: a triage row, columns with an "On hold" section, and Not now and Done folded away:

![Card table](docs/screenshots/cards.png)

Chat, one per project:

![Chat](docs/screenshots/chat.png)

Move from Basecamp, on a project linked to its Basecamp twin, lists what is still there:

![Move from Basecamp](docs/screenshots/move.png)

`docs/screenshots/` has eight more: a to-do, the message board, docs and files, My Tasks,
notifications, the jump box (Cmd-J), the invite dialog and a client's view.

## How it fits together

![Vantage UI runs vantage-server, which serves the React web app and its WebSocket API and keeps the data in SurrealDB; browsers use the web app; for Move from Basecamp only, vantage-server runs scripts/bc_cmd.py, which calls the Basecamp API](docs/architecture.svg)

- **The app** is a Vantage project: tables (`table/`), actions (`action/`), desktop pages
  (`page/`, `menu/`, `layout/`), the rules that keep each project to its people (in
  `datasource/bootcamp.yaml` and on the tables), and the API the web app uses (`api/bootcamp.yaml`).
  Locally Vantage UI runs it; in production `vantage-server` does, serving the web app and the
  WebSocket API from one origin.
- **The web app** (`web/bootcamp/`) is React with shadcn/ui and Tailwind. It reads and writes
  through `@vantage-ui/client`, with types generated from the API (`src/vantage.gen.ts`).
- **SurrealDB** holds everything, files included. `tests/schema.surql` defines its tables, indexes
  and field checks.
- **Basecamp** is used only by Move from Basecamp. `datasource/basecamp.yaml` is a `cmd` datasource
  that runs `scripts/bc_cmd.py`, which reads Basecamp's API with the OAuth token in `.env`.
  Nothing else in Bootcamp needs Basecamp.

## Running it locally

You need [Vantage UI](https://vantage-ui.com) 1.20 or later (free) and Docker. Vantage UI builds
and runs everything else in containers.

1. Create `.env` from `.env.example`, with a key of your own for signing upload links:

   ```
   sed "s/^SECRET_FILES_ROUTE_KEY=.*/SECRET_FILES_ROUTE_KEY=$(openssl rand -hex 32)/" .env.example > .env
   ```

   The Basecamp names can stay empty until you [move from Basecamp](#moving-from-basecamp).
2. Open this folder in Vantage UI. It starts SurrealDB from `composer.yaml`; the Services panel
   shows it running, under the stack's compose project name.
3. Load the schema and the sample data, with that compose project name:

   ```
   tests/load-db.sh <compose-project> all
   ```

   `schema` or `seed` in place of `all` loads one of the two.
4. In Vantage UI, open the Services panel and start the `bootcamp-web` row, which builds the web
   app in a container. When it is ready, "Open in browser" on that row opens it.
5. Sign in with the password `bootcamp123` as one of the demo people:

   | Sign in as | Who they are | What they see |
   |---|---|---|
   | `ada@bootcamp.test` | Owner of both sample projects | Everything: invites owners, links a project to Basecamp, moves items |
   | `ben@bootcamp.test` | Member of both projects | The team view; invites members and clients, not owners |
   | `clara@client.test` | Client of Lind Bakery website | Only what is visible to clients; no card table or chat, can't start projects |
   | `dan@bootcamp.test` | Member of Spring hiring, client of the bakery | The team view in one project and the client view in the other |

   New accounts come from invite links (the Invite people button on a project). Sign-up without
   an invitation makes an account with no projects.

The scenario tests (`tests/scenarios/`) and access tests (`tests/access/`) run from Vantage UI's
agent through its `test_run` and `access_test_run` tools. The web app's end-to-end test
(`web/bootcamp/e2e/`) runs in the dev container's Playwright image.

## Moving from Basecamp

Moving needs a Basecamp app of your own and a token for the account you move from.

1. Register an app at [launchpad.37signals.com/integrations](https://launchpad.37signals.com/integrations),
   with the redirect URI `http://127.0.0.1:47100/callback`.
2. Put its client ID and secret in `.env` as `SECRET_BASECAMP_CLIENT_ID` and
   `SECRET_BASECAMP_CLIENT_SECRET`, and set `BASECAMP_USER_AGENT` to your app's name and a contact
   email, which Basecamp asks every API client to send (for example
   `BASECAMP_USER_AGENT=Acme-Bootcamp-Move/1.0+ops@acme.example`). Keep spaces and brackets out of
   `.env` values: an unquoted one stops Vantage UI from loading the whole file.
3. Run `python3 -I scripts/basecamp_oauth.py .env` and open the address it prints in a browser
   signed in to Basecamp. After you allow access, it writes `SECRET_BASECAMP_ACCESS_TOKEN` and
   `SECRET_BASECAMP_REFRESH_TOKEN` to `.env` and prints the accounts the token can reach. Put the
   one you move from in `BASECAMP_ACCOUNT_ID`. `scripts/bc_cmd.py` renews the token by itself when
   it expires.
4. As an owner of a Bootcamp project, open the ⋯ menu on the project page and pick "Link to a
   Basecamp project…". Each Basecamp project links to one Bootcamp project.
5. On any tool's page, "Move from Basecamp" lists what is still in the linked Basecamp project.
   Move moves one item.

What moves:

- To-do lists with all their to-dos; a to-do on its own brings its list. Steps, assignees,
  completion, comments and boosts come along.
- Messages with their category, comments and boosts; events with participants and comments.
- Cards with their column (Triage, Not now and Done map to the project's own), on-hold state,
  steps, assignees and comments.
- Docs, files (with their bytes) and whole folders, in the same folder path.
- Chat lines are copied but stay in Basecamp, which refuses to trash them.
- Authors and dates stay Basecamp's. Clients become client accounts of the project with an
  invitation to their email. A team member is matched by Basecamp ID, or by email when they are
  already in the project; anyone else becomes a placeholder that keeps their name on their work
  until they accept an invite link that names them. Bots (such as the GitHub integration) are
  skipped, and their items are credited to the person moving them.

After the copy, the original goes to Basecamp's trash, where Basecamp keeps it for 30 days.
Running a move again only finishes what's missing. What doesn't move: files embedded in rich text
(they become "[file: name]"; mentions become "@Name"), and there is no undo, no "move
everything" button and no whole-project move yet. The details are in
`agents/chunks/10-move/features.md`.

## Fork and Tweak

Bootcamp covers the six tools, invitations, clients and the move, and stops there, so the whole app
stays small enough to read. Need something it doesn't have? Ask the built-in agent to add it: a
field on to-dos, a new message category, a report page in the back office.

1. Set it up as in [Running it locally](#running-it-locally).
2. Open the agent panel in Vantage UI (the title-bar button, or Cmd-Shift-A) and ask for the
   change, for example "add a priority to to-dos". The first open downloads what the agent needs,
   and a sign-in runs inside the panel. It edits the YAML while the back office reloads in front of
   you; the web app's screens are plain React in `web/bootcamp/src/`.
3. For a server of your own, the Vantage deploy skill (in `.agents/skills/vantage-deploy/`, which
   Vantage UI installs) shows how to package the API and the web app for any container host. This
   repository has no Dockerfile or pipeline yet.

## Why SurrealDB

Data lives in [SurrealDB](https://surrealdb.com) because of its live queries. Vantage subscribes to
them, so a to-do someone ticks or a chat line someone sends appears for everyone else straight
away, in the web app and the back office, without a reload.

Vantage itself is database-agnostic. It ships datasources for SQL databases and MongoDB as well, so
the tables, pages and API stay the same on another database: point `datasource/bootcamp.yaml` and
`datasource/auth.yaml` at it and adjust the tables' storage settings. Moving off SurrealDB also
means rewriting what is written in SurrealQL: the row rules in `datasource/bootcamp.yaml` and on
the tables (SurrealDB subqueries over memberships), the schema in `tests/schema.surql`, and the
SurrealDB queries in 17 table, action and `lib/` files.

## How big it is

Non-blank lines in this repository's tracked files at commit `974dcc6` (15 December 2026),
with tests counted apart and generated code left out: `web/bootcamp/src/vantage.gen.ts` (5,392
lines, generated from the API) and `web/bootcamp/src/components/ui/` (226 lines, shadcn/ui's
generated components). The splash, added after that commit, isn't counted either.

| Part | Files | Lines |
|---|---:|---:|
| Web app: React + TypeScript + CSS (`web/bootcamp/src`) | 107 | 8,832 |
| Vantage YAML: tables, actions, pages, API, menu, datasources, layout (Rhai inside YAML included) | 110 | 4,076 |
| Rhai (`lib/`) | 3 | 204 |
| Database schema, SurrealQL (`tests/schema.surql`) | 1 | 294 |
| Basecamp scripts, Python (`scripts/`; `bc_cmd.py`, the only one the app runs, is 424) | 5 | 719 |
| **Total** | **226** | **14,125** |
| Tests: 46 scenarios, 117 access cases, demo data (`tests/`) | 13 | 1,684 |

There is no Basecamp column. Basecamp's source code isn't public, so there is nothing to count,
and a guess would only be a guess. Bootcamp also does less: no automatic check-ins, no account
administration beyond inviting people into a project, no email notifications and no mobile apps
(`agents/scope.md` is the spec it was built to).

## Provenance

Bootcamp contains none of Basecamp's code. It was written from scratch after using Basecamp and
reading its public API; it follows Basecamp's ideas and layout so its users feel at home, with its
own wording and look. Basecamp is a trademark of 37signals, LLC; this project is not affiliated
with it. See [NOTICE](NOTICE).

## Licence

MIT. See [LICENSE](LICENSE).
