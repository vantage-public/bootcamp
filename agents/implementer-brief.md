# Brief for every implementer sub-agent

You build part of Bootcamp, a Basecamp replacement, as a Vantage project in
`/Users/rw/Work/vantage-private-apps/bootcamp`. The Vantage desktop app is running with this
project open and reloads on every save; you check your work through the `vantage-ui` MCP tools.

## Before you start
1. Read `AGENTS.md`, then load the `vantage-app-builder` skill and `vantage-rebuild` (role:
   implementer, `references/roles.md`). Load the other Vantage skills your task names, when you
   reach that part, not all up front.
2. Read `agents/scope.md` (the spec), `agents/decisions-log.md`, `agents/chunks.md`, and
   `agents/tour.md` for what the original looks like. Screenshots: `agents/shots/tour-*.png`.
3. Read what already exists in `datasource/`, `table/`, `page/`, `menu/`, `action/`, `api/`,
   `lib/`, `web/bootcamp/`, `tests/` before writing anything. Reuse and extend; never add a
   near copy.

## Rules
- Invent nothing: only keys and functions shown in the skills or a folder's
  `<kind>-schema-1.json`. When the skills say something can't be done, pick the closest
  supported design, write it in `agents/decisions-log.md`, and if it is a Vantage gap add an
  entry to `FEEDBACK.md` (format in `vantage-limits`).
- The change loop after every save: `list_logs` with `since_seq`, fix every WARN/ERROR,
  confirm with `run_data_script` / `ui_tree` / `api_status`; the web app through
  `web_dev_status` and its `web:bootcamp` feed, and the browser tool for what renders.
- Never print, log or commit secrets; never read `.env*` files with a tool (scripts that use
  them must print names only). `.env.example` is fine.
- Never copy Basecamp's text, icons, logo or styles.
- Stay inside your task's files. Other implementers may work at the same time on other tools:
  before editing a shared file (`api/bootcamp.yaml`, `menu/*.yaml`, `tests/schema.surql`,
  `web/bootcamp/src/App.tsx` or the router, the project page), re-read it immediately before
  the edit and make the smallest edit; never rewrite it whole.
- Don't ask the user anything and don't start other agents. Questions you can't settle go in
  your final summary.
- Don't tick progress checklists; the lead does.

## When you finish
- Append your decisions to `agents/decisions-log.md`.
- Write `agents/chunks/<NN-name>/features.md` (format in `vantage-rebuild/references/tracking.md`)
  listing each feature of your part with its status (`built`, `partly`, `postponed`).
- Return a summary of about 15 lines: what works (checked how), what doesn't, open questions,
  and anything the next implementer must know.
