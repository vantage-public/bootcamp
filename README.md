# Bootcamp

A project-management app for teams, built with [Vantage](https://github.com/romaninsh/vantage):
projects with to-do lists, a message board, a calendar, a card table, docs and files, and chat,
with clients invited into the projects they work on. It is meant to replace Basecamp for one
company, gradually: while a project exists in both, items move over one at a time, and later a
whole project at once.

People use the web app (`web/bootcamp/`); the Vantage desktop app is the admin back office over
every table.

## Running it

1. Open this folder in Vantage. It starts SurrealDB from `composer.yaml`.
2. Load the schema and demo data: `tests/load-db.sh <compose-project> seed`
   (the compose project name is shown in Vantage's Services sheet).
3. Sign in on the web app as `ada@bootcamp.test` (password `bootcamp123`, demo data only).

Moving items from Basecamp needs a Basecamp app registration and token in `.env`; the names
are in `.env.example`, and `agents/README.md` describes the setup.

## Layout

- `table/`, `action/`, `page/`, `menu/`, `api/`: the Vantage project.
- `web/bootcamp/`: the web app (React, shadcn/ui).
- `tests/`: schema, demo data, scenario and access tests.
- `agents/`: the spec, the chunk plan and notes from building it.

## Provenance

Bootcamp contains none of Basecamp's code. It was written from scratch after using Basecamp and
reading its public API; it follows Basecamp's ideas and layout so its users feel at home, with
its own wording and look. Basecamp is a trademark of 37signals, LLC; this project is not
affiliated with it. See `NOTICE`. Bootcamp is released under the MIT licence (`LICENSE`).
