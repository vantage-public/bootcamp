# Brief

## Who uses it
The user's own team, every day, in place of their paid Basecamp account. Everyone in the
company gets an account (self-registration for now, single sign-on later); clients are
invited into the projects they work on.

## What it's for
A production replacement for Basecamp, called Bootcamp: projects with to-dos, a message
board, calendar, card table, docs and files, chat and check-ins, with all the project logic
living in Bootcamp. People use it on the web; the desktop app is the admin back office.

## The data
A new SurrealDB database, run in a container from this project. Basecamp is retired
gradually: while a project exists in both, a "Move from Basecamp" step copies single items
over and removes them from Basecamp. After feature parity, an "Import a project" tool copies a
whole project, safe to re-run and to resume after an interruption.

## Organisation and design guide
No organisation inferred (personal mail domain). No design guide; the copy should feel
familiar to Basecamp users without copying its branding, text or icons.

## Look and feel
Professional and compact. Built on a strong component library and ready-made React
components (editor, calendar, board, chat) to save time; screens may differ in detail from
Basecamp but stay familiar.

## Defaults taken
- First part to build: projects and to-dos (no answer)
- Removing from Basecamp after a move: send to Basecamp's trash, recoverable for 30 days (proposed, not yet confirmed)
