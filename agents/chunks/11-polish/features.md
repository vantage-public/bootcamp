# 11 Polish: features

Checked 2026-12-14 in the browser as Ada (owner), Ben (member), Clara (client) and Dan (team in
Spring hiring, client in the bakery), with `access_test_run` and `test_run`.

| feature | frontend | backend | database | status | scenario | notes |
|---|---|---|---|---|---|---|
| Only the author / creator or an owner edits a message or event (server) | MessagePage, EventPage (menu already limited) | table/message.yaml, event.yaml `validate`; lib/team.rhai `editor_refusal`, `fixed_refusal` | | built | tests/access/editing.yaml (17 cases, green) | project and author/created_by fixed after insert; placeholder hand-over still moves them |
| "Visible to clients" only through set_client_visible | forms already used it | `invariants.id` rule on message, event, doc, upload, folder (exception set_client_visible); api `writable:` on messages, events | | built | editing.yaml, docs.yaml | |
| To-dos and lists editable by the whole team | | (unchanged) | | built | editing.yaml "any team member edits a to-do" | as in Basecamp |
| Docs, files, folders: author / uploader / creator and project fixed; moves inside the project; no folder loops | ItemActions (unchanged) | table/doc.yaml, upload.yaml, folder.yaml `validate`; lib/team.rhai `folder_refusal`, `parent_refusal` | | built | tests/access/docs.yaml (12 cases, green) | upload patch cases left out (revert check flags binary rows, FEEDBACK.md); they came back refused |
| delete_docs_item can't spin on a folder loop | | action/delete_docs_item.yaml (visited set, 1,000-folder cap) | | built | | |
| Clear a to-do's notes, an event's end and notes, a message's category, a card's due date | TodoPage, EventForm, MessageForm ("None" chip on edit), CardPage (DatePicker "No date") | todo.yaml, event.yaml normalise (null notes → "") | | built | | each tried in the browser; null lands on dates and links, text gets "" (FEEDBACK.md narrowed) |
| Category label right after an edit | tools/messages/parts.tsx CategoryLabel | | | built | | reads the instant category list by id; dotted columns stay stale (FEEDBACK.md) |
| Project page mounts once | pages/project/ProjectLayout.tsx (unchanged) | | | built | | not reproducible; frames counted (NOTES.md, polish pass) |
| Bookmark button on to-do, message, event, card, doc, file pages | components/BookmarkButton.tsx mounted in each page | bookmarks entity | bookmark | built | | bookmarked and removed a to-do as Ada; shown for Ben and Clara |
| Invite dialog: role always sent, owners may pick owner, refusal shown with a fix | pages/project/InviteDialog.tsx | invite_person | invitation | built | | as Ada: client invite, member re-invite refused, "Invite as client instead" gave the link; Ben sees member/client only. Probe invitation polish-probe@example.test left in the bakery (no web withdraw yet) |
| Notifications without the "created" line for items I only commented on | | table/notification.yaml | | built | | Clara: kickoff's created line gone (0 now); Ada still 2 |
| Activity lines link to cards, docs, files, folders | components/ActivityFeed.tsx (via itemLink.ts), lib/paths.ts | | | built | | checked on the project page (doc link) |
| One steps component for to-dos and cards | components/Steps.tsx (Subtasks.tsx, CardSteps.tsx removed) | | todo_step, card_step | built | | card steps ticked and unticked in the browser |
| Media cookie helper in lib | lib/mediaCookie.ts (chat, docs import it) | | | built | | |
| Drag to-dos and lists, To-dos filter box | tools/todos (unchanged) | | | built | | dragged a to-do and a list, order kept after reload, dragged back; filter "hosting" showed one to-do |
| client-ticks-their-todo what-if | | tests/scenarios/core.yaml | | postponed | core.yaml#complete-a-todo (yellow, by name) | a question for the user |
| Who may change an event's participants | | | | postponed | | any team member still can (event_participants writes); worth a decision |
