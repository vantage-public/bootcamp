# 10 Move from Basecamp: features (backend)

The web panel is not built here (web/bootcamp is another implementer's). What it calls is at
the bottom.

| feature | frontend | backend | database | status | scenario | notes |
|---|---|---|---|---|---|---|
| Talk to Basecamp (token, User-Agent, Link pages, 429 wait, 401 refresh + write-back) | | scripts/bc_cmd.py | .env | built | | tolerates the unquoted BASECAMP_USER_AGENT line; refresh tried against a copy of .env |
| Basecamp datasource and read-only tables | | datasource/basecamp.yaml, table/bc_project, bc_item, bc_fetch, bc_download, bc_status | | built | | cmd type; no menu, no pages |
| Pick the Basecamp twin (account projects + sample 49893941 by id) | API action basecamp_projects | action/basecamp_projects.yaml | | built | | project owners only (refused live for Clara and Dan); each row says which visible project it is linked to |
| Link / unlink a project (owners only; one Bootcamp project per twin) | API action link_basecamp_project | action/link_basecamp_project.yaml | project.basecamp_id | built | | `basecamp_project_id: 0` unlinks; checked over every project + UNIQUE index; non-owners refused live |
| Not-yet-moved list per tool | API action basecamp_items | action/basecamp_items.yaml | | built | | active Basecamp items; `copied: true` = in Bootcamp, trash pending |
| Move a to-do (steps, assignees, completion, comments + their boosts, boosts, its list) | API action move_from_basecamp tool=todo | action/move_from_basecamp.yaml | todo, todo_step, todo_assignee, todolist, comment, boost | built | move.yaml#move-a-todo | checked live |
| Move a to-do list with all its to-dos | tool=todolist | same | same | built | move.yaml#move-a-list | checked live (4 to-dos, 2 done) |
| Move a message (category, comments, boosts) | tool=message | same | message, message_category | built | move.yaml#move-a-message | category by Basecamp id, then name, else created |
| Move an event (participants, comments) | tool=event | same | event, event_participant | built | move.yaml#move-an-event | all-day end stays inclusive |
| Move a card (column map incl. triage/not now/done, on hold, steps, assignees, comments) | tool=card | same | card, card_column, card_step, card_assignee | built | move.yaml#move-a-card | checked live (on-hold and Done cards) |
| Move a doc (folder path, comments) | tool=doc | same | doc, folder | built | move.yaml#move-files | |
| Move a folder with its docs, files, sub-folders | tool=folder | same | folder, doc, upload | built | | checked live (Research + its doc) |
| Move an upload with its bytes | tool=upload | same + bc_download | upload.file | built | move.yaml#move-files, #download-fails | 7535-byte AVIF stored live; placeholder workaround (FEEDBACK.md) |
| Move a chat line (boosts) | tool=chat_line | same | chat_line, boost | partly | move.yaml#move-a-chat-line | copied, not trashed: Basecamp answers 403 to trashing chat lines |
| People: by Basecamp id, then email among the project's members only; no email → basecamp-&lt;id&gt;@placeholder.invalid | | same | person | built | move.yaml#move-a-todo, #email-of-a-stranger | person rule exception for move_from_basecamp |
| Clients: kind client, client membership, invitation naming the placeholder (real email only) | | same | person, membership, invitation | built | move.yaml#move-a-todo, #client-without-email | no Basecamp client in the test data, so scenario only |
| Team people: placeholder (no password, no membership) when nobody matches | | same | person.placeholder | built | move.yaml#move-a-todo | checked live (Annie, Cheryl); hidden from the `people` entity, names show through dotted columns |
| Bots skipped; their items credited to the mover, name kept in the activity line | | same + bc_cmd.py is_bot | | built | move.yaml#move-a-todo (bot step) | |
| A placeholder is claimed only through the invite link that names it | sign_up, accept_invitation | lib/claim.rhai | person, every link column of that project | partly | move.yaml#move-a-todo (sign-up step), core.yaml#invite-a-placeholder | new id (FEEDBACK.md); only that project's rows move; checked live with a probe row (rows moved, Basecamp id kept, placeholder gone) |
| Keep authors and dates | | same | | built | move.yaml | hooks fill only empty values |
| One "moved" activity line per move | | same | activity | built | move.yaml | |
| Trash in Basecamp after the copy; re-run only finishes (bytes, trash) | | same + bc_trash | | built | move.yaml#move-again, #trash-fails | |
| Team only, never clients | | every body | | built | move.yaml#client-moves (skip) | checked live as Clara (client): all four refused |
| Mentions to @Name | | bc_cmd.py | | built | | via each person's attachable_sgid |
| Inline files inside rich text | | | | postponed | | replaced by "[file: name]" |
| Undo move | | | | postponed | | not required; `bc_trash` takes `status: active` |
| "Move all" / chat "this line and older" | | | | postponed | | the web panel can loop over the list |

## For the web panel ("Move from Basecamp")

Every call is a project action over the `bootcamp` API (members and owners; linking: owners only):

1. Not linked yet (`projects.basecamp_id` empty): `basecamp_projects()` → `{ projects: [{ id, name,
   description, status, url, linked_project, linked_project_name }] }`; then
   `link_basecamp_project({ project, basecamp_project_id })`.
2. On each tool page: `basecamp_items({ project, tool })` → `{ basecamp_project, items: [{ id,
   tool, title, parent_id, parent_title, creator_name, created_at, completed, comments_count,
   url, copied }] }`. Tools: to-dos page `todolist` and `todo`; messages `message`; calendar
   `event`; card table `card` (parent_title "Scheduled (on hold)"); docs & files `folder`,
   `doc`, `upload`; chat `chat_line`. It reads Basecamp live (a second or two); re-call after
   each move.
3. Per row: `move_from_basecamp({ project, tool, id })` → `{ moved, trashed, item, files,
   warning? }`. `item` is the new Bootcamp id. Show `warning` when present (the move is safe to
   run again). Moving one item takes a few seconds (one Basecamp request per comment list).
