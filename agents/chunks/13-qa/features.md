# 13 Final QA: features

Checked 2026-12-14 with `access_test_run` (115 cases, green), `test_run` (yellow only for the
known `client-ticks-their-todo` what-if), `npm run build`, and in the browser as Ada (owner) at
1440×900, with Ben for the sign-in timing.

| feature | frontend | backend | database | status | scenario | notes |
|---|---|---|---|---|---|---|
| Who made a to-do list or a card never changes (it feeds notifications) | | table/todolist.yaml, card.yaml `invariants.created_by` (exceptions accept_invitation, sign_up) | | built | tests/access/editing.yaml (5 cases) | owners included; renaming still allowed |
| `writable:` on todolists and cards, no direct insert | tools/todos/ListForm.tsx (add_todolist; visibility through set_client_visible) | api/bootcamp.yaml; new action/add_todolist.yaml (atomic, "created" line); set_client_visible takes `todolist` | | built | core.yaml#add-a-todolist, #todolist-without-name | todolists: name, description, position; cards: card_column, title, notes, due_on, position, on_hold. Tried in the browser: New list → Create list, then visibility as Ada |
| Clients can't change who takes part in an event | tools/calendar/EventForm.tsx ("With" hidden for clients) | table/event_participant.yaml hooks (before_insert, validate, before_delete; lib/team.rhai team_refusal) | | built | editing.yaml (6 cases), core.yaml#invite-a-placeholder | the hand-over's drop/re-point of a placeholder's row is allowed only when that project's invitation naming the placeholder is readable (inside accept_invitation / sign_up); checked live as Clara with a probe, removed after. Seed row `event_participant:review_pip` added (tests/seed.surql and live) |
| Desktop admin pages: labels, colours, relative dates | page/activity, bookmarks, boosts, card_columns, chat_lines, comments, invitations, memberships, people, sessions | | | built | | roles, kinds, verbs and item kinds read as words with colours; "Visible to clients" everywhere |
| Wording: our own, one name per concept | Comments, PersonPicker, MessageForm, ListForm, AddTodoForm, TodoPage, CardPage, DocPage, FilePage, TodoListBlock, MyTasks; message category chips spaced | table labels | | built | | see the screens list below |
| Non-member assignees shown (Basecamp people moved in as placeholders) | components/PersonPicker.tsx `known`, TodoPage, CardPage | | | built | | "Edit" moved from Making a Podcast showed no assignee before |
| Notifications page: one count query | pages/Notifications.tsx | | | built | | NOTES.md, final QA pass |
| Performance of every screen and page | | | | built | | NOTES.md, final QA pass |
| Screenshots for the pull requests | | | | built | | docs/screenshots/*.png, Basecamp on the left |

## Screens checked (quality and performance)

Web, as Ada: sign-in, sign-up, invite link, Home, project page (bakery, an empty project, Making
a Podcast with moved items), To-dos, to-do list, to-do, Message Board, message, new message,
Calendar, event, new event, Card Table, card, Docs & Files, folder, doc, new doc, file, Chat,
My Tasks, My Events, My Bookmarks, My Activity, Notifications, Search (results and none), jump
box, invite dialog, Move from Basecamp sheet; empty states of every tool on Website Redesign.

Desktop, every page in the menu: Projects, People, Memberships, Invitations, Stars, Sessions,
To-do lists, To-dos, To-do steps, To-do assignees, Messages, Message categories, Events, Event
participants, Chat, Card columns, Cards, Card steps, Card assignees, Folders, Docs, Files,
Activity, Comments, Boosts, Bookmarks.

## Left as they are

- Comment bodies on the desktop Comments page are the stored HTML (no HTML-to-text function in
  the SurrealDB query); the web shows them rendered.
- The project page shows only members' avatars, so Basecamp people moved in as placeholders
  aren't in the avatar row (by design: they aren't members until they accept an invitation).
- A moved card table maps Basecamp's triage column onto ours ("Triage"); empty Basecamp columns
  ("Recorded") aren't created until a card moves into them.
