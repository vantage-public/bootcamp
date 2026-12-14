# Chunks

The spec for all chunks is `agents/scope.md`. Decisions made while building go in
`agents/decisions-log.md`.

| # | chunk | status | depends on | owner |
|---|---|---|---|---|
| 01a | Foundation: schema for every tool, tables, desktop admin pages, sign-up/sign-in, memberships and invitations, client visibility rules, API | not started | | implementer A |
| 01b | Web app shell + Home + project page + to-dos + My Tasks | not started | 01a | implementer B |
| 02 | Message board | not started | 01b | implementer C |
| 03 | Calendar (+ My Events) | not started | 01b | implementer C |
| 04 | Card table | not started | 01b | implementer D |
| 05 | Docs and files | not started | 01b | implementer D |
| 06 | Chat | not started | 01b | implementer C |
| 07 | Invite people and clients, client view | not started | 01b | implementer E |
| 09 | Activity, notifications, bookmarks, search | not started | 02-06 | implementer E |
| 10 | Move from Basecamp, item by item, every tool | not started | 02-06 | implementer F |
| 11 | Import a whole project (later) | not started | 10 | |
| 08 | ~~Automatic check-ins~~ | won't (user, 2026-12-14: not needed) | | |
| — | ~~Adminland~~ | won't, except inviting into a project (user, 2026-12-14; SSO later) | | |

## Around the request (left out)
- Single sign-on (later), email forwards, external links, voice notes, two-factor sign-in,
  account export, email digests, project templates, time tracking, Basecamp 2 moves,
  add/remove/rename tools per project.
