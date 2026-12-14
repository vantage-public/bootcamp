# 01a Foundation: features

| feature | frontend | backend | database | status | scenario | notes |
|---|---|---|---|---|---|---|
| Schema for every tool | desktop binders | table/*.yaml | tests/schema.surql (26 tables) | built | | basecamp_id optional + UNIQUE on every movable table; person.email optional, unique when set |
| Demo data | desktop binders | | tests/seed.surql | built | | 3 people (password bootcamp123), 2 projects, rows for every tool; re-runnable: `tests/load-db.sh <compose project> seed` |
| Desktop admin page per table | page/*.yaml, menu/left.yaml, layout/admin.yaml | | | built | | icon rail, 6 sections; link tables have pages too |
| Sign-up (joins only the invitation of its link) | API action sign_up | action/sign_up.yaml, lib/claim.rhai | person, membership, invitation, activity | built | move.yaml#move-a-todo (sign-up step), #sign-up-without-the-link, #sign-up-with-a-used-link | no token: member, no projects; the typed email claims nothing (checked live over the API) |
| Sign-in / sign-out | API actions sign_in, sign_out | action/sign_in.yaml, sign_out.yaml | session | built | | access tests sign in through it |
| Desktop "view as" | identity menu | action/view_as.yaml, restore_identity.yaml | | built | | tried with ui_interact as Clara |
| Rows limited to my projects | API, every entity | datasource/bootcamp.yaml, table/project.yaml, table/person.yaml | | built | | tests/access/project.yaml green |
| Clients: client_visible items only, no cards or chat, by membership role per project | API | datasource rule client_visible + table rules, lib/team.rhai hooks | | built | | tests/access/client_visibility.yaml, roles_per_project.yaml (Dan: team in hiring, client in bakery) green |
| Invite by email (person → membership, unknown → invitation, placeholder → invitation naming it) | API action invite_person; desktop Projects row action | action/invite_person.yaml | membership, invitation (+person), activity | built | core.yaml#invite-by-email, #invite-a-placeholder | returns the token for the invite link; refuses @placeholder.invalid; optional `placeholder` |
| Accept an invitation by token (takes over the placeholder it names, in that project) | API action accept_invitation | action/accept_invitation.yaml, lib/claim.rhai | membership, invitation, every person link | built | core.yaml#invite-a-placeholder | |
| Creating a project makes the creator owner | API action create_project; desktop toolbar | action/create_project.yaml | project, membership, card_column, folder, activity | built | core.yaml#create-a-project | |
| Complete / reopen a to-do (who, when, activity) | todos row actions | action/complete_todo.yaml, reopen_todo.yaml | todo, activity | built | core.yaml#complete-a-todo | |
| Add a to-do, add a comment (with activity) | API actions | action/add_todo.yaml, add_comment.yaml | todo, todo_assignee, comment, activity | built | | checked live |
| Stamps and HTML cleaning on save | | hooks on tables | | built | | author/created_at kept when given (moves) |
| API for the web app | | api/bootcamp.yaml | | built | | 25 entities, 13 actions, media routes for upload/chat files (signed_in reads through the row rules: non-member and client-hidden files 404, checked live) |
| Only the author edits or deletes a comment, boost or chat line | API | table rules invariants.author | comment, boost, chat_line | built | | tests/access/authorship.yaml green; chat patch/delete checked live |
| Project owner deletes any comment | API action delete_comment | action/delete_comment.yaml | comment, boost, activity | built | | checked live (Ben refused, Ada allowed) |
| Activity lines for direct entity writes (messages, events, cards, docs, uploads, chat) | | | | partly | | later chunks add actions for their tools |
| Visibility change cascading to comments/activity | | | | postponed | | needs a toggle action (chunk 07) |
