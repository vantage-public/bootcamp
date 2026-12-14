# Tour of the original (Basecamp 5), 2026-12-14

Our own notes on what each screen does. Screenshots: `agents/shots/tour-*.png`.

## Shell
- Top bar: product name, a jump/search box (Cmd+J), a "New" notifications button.
- Bottom bar: avatar (account menu), My Tasks, My Events, My Bookmarks, My Activity, My Notes,
  Support.
- Home: greeting, buttons New project / Add a folder / Invite people / Adminland; project cards
  (name, description, member avatars, star to pin); recent activity on the right.

## Project
- Project page: member avatars, invite, notification setting, options menu; title with star;
  "Spotlights" (pinned items: a message, an event, a card); one tile per tool.
- Tools are added from an "Add a tool" menu: Message Board, To-dos, Docs/Files/Images, Calendar,
  Chat, Card Table, Automatic Check-ins, Email Forwards, External link; "Customize tools" renames,
  reorders and removes them. A new project starts with no tools.

## To-dos
- Page: New list, filter, list/grid view toggle; loose to-dos above the lists.
- A list: title, a progress pie, optional description, its open to-dos, "N completed" collapsed,
  "Add a to-do".
- A to-do row: checkbox, title, assignee chips, due date, a step count (1/4), a comment count,
  a notes marker.
- A to-do page: breadcrumbs (project, To-dos, list), Mark as complete, added by and when;
  Assigned to (people), When done notify (people), Due on, Notes (rich text and files),
  Subtasks (each with its own assignee and due date, tick to finish); a boost (reaction);
  comments; subscribers ("N people will be notified"), Add/remove people, Notify me.

## Message board
- New message, All messages / Categories, sort (newest post), filter.
- A Pinned section, then messages: author avatar, title, category with an emoji (Announcement,
  Pitch, FYI, Heartbeat), author, date, excerpt, comment count.

## Card table
- Add a card, filter. A triage row on top (named per table, e.g. "Episode Ideas").
- Columns with a colour, a count, a menu and watchers; an "On hold" section inside a column;
  "Not now" and "Done" columns collapsed on the right; a + to add a column.
- A card: title, creator and date, assignees, step count, comment count.

## Calendar
- New event, Calendar / Agenda view, filter; "Next 6 weeks" grid with arrows.
- Shows events (time range, people) and every dated to-do and subtask (with its list).

## Chat
- One stream per project: author, time, text, links, quotes, files; boosts under a line
  (a short reaction with the person's face); composer with emoji, file, voice note, rich text.
- "Notify me when people chat".

## Docs & Files
- New (doc, upload, folder, linked cloud file), All files / Docs / File type, Sort manually,
  filter, grid / list view. Tiles show image previews, a doc's opening text, linked files; each
  with a comment count.

## Personal views
- My Tasks: "My tasks" / "Stuff I've assigned", filter, a weekly digest email setting.
- My Events, My Bookmarks, My Activity, My Notes (not opened yet).

## Adminland
- Owners and administrators; manage people, companies, groups; invite by link; merge people;
  reassign someone's to-dos; rename tools; message categories; who may edit settings, people,
  move/archive/delete, send pings, public links; edit window for comments and chats;
  two-factor requirement; Clean Sweep (auto-archive done to-dos and cards); trash; export;
  storage; voice notes on/off.

## First thoughts for our copy
- Every tool item (to-do, message, card, doc, event, chat line) shares comments, boosts,
  subscribers, bookmarks, trash/archive and activity. One shared "recording" model with
  per-kind tables keeps that in one place (Basecamp's API also calls them recordings).
- Chunk order to propose: projects + people + to-dos first, then message board, calendar,
  card table, docs and files, chat, check-ins, personal views, Adminland.
