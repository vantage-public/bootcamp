# 01a Foundation: features

| feature | frontend | backend | database | status | scenario | notes |
|---|---|---|---|---|---|---|
| Schema for every tool | desktop binders | table/*.yaml | tests/schema.surql (26 tables) | built | | basecamp_id optional + UNIQUE on every movable table; person.email optional, unique when set |
| Demo data | desktop binders | | tests/seed.surql | built | | 3 people (password bootcamp123), 2 projects, rows for every tool; re-runnable: `tests/load-db.sh <compose project> seed` |
| Desktop admin page per table | page/*.yaml, menu/left.yaml, layout/admin.yaml | | | built | | icon rail, 6 sections; link tables have pages too |
| Sign-up (claims pending invitations) | API action sign_up | action/sign_up.yaml | person, membership, invitation, activity | built | | checked over the API (smoke --action) |
| Sign-in / sign-out | API actions sign_in, sign_out | action/sign_in.yaml, sign_out.yaml | session | built | | access tests sign in through it |
| Desktop "view as" | identity menu | action/view_as.yaml, restore_identity.yaml | | built | | tried with ui_interact as Clara |
| Rows limited to my projects | API, every entity | datasource/bootcamp.yaml, table/project.yaml, table/person.yaml | | built | | tests/access/project.yaml green |
| Clients: client_visible items only, no cards or chat | API | datasource rule client_visible + table rules | | built | | tests/access/client_visibility.yaml green |
| Invite by email (person → membership, unknown → invitation) | API action invite_person; desktop Projects row action | action/invite_person.yaml | membership, invitation, activity | built | core.yaml#invite-by-email | returns the token for the invite link |
| Accept an invitation by token | API action accept_invitation | action/accept_invitation.yaml | membership, invitation | built | | checked live as a signed-in person |
| Creating a project makes the creator owner | API action create_project; desktop toolbar | action/create_project.yaml | project, membership, card_column, folder, activity | built | core.yaml#create-a-project | |
| Complete / reopen a to-do (who, when, activity) | todos row actions | action/complete_todo.yaml, reopen_todo.yaml | todo, activity | built | core.yaml#complete-a-todo | |
| Add a to-do, add a comment (with activity) | API actions | action/add_todo.yaml, add_comment.yaml | todo, todo_assignee, comment, activity | built | | checked live |
| Stamps and HTML cleaning on save | | hooks on tables | | built | | author/created_at kept when given (moves) |
| API for the web app | | api/bootcamp.yaml | | built | | 25 entities, 8 actions, media routes for upload/chat files; smoke green |
| Activity lines for direct entity writes (messages, events, cards, docs, uploads, chat) | | | | partly | | later chunks add actions for their tools |
| Visibility change cascading to comments/activity | | | | postponed | | needs a toggle action (chunk 07) |
