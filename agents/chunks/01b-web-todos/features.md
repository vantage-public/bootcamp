# 01b Web app: shell, Home, project page, to-dos, My pages: features

Checked in the browser as Ada (owner), Ben (member), Clara (client of the bakery) and Dan (member
of Spring hiring, client of the bakery), 2026-12-14. Screenshots: `agents/shots/b2-*.png`.

| feature | frontend | backend | database | status | scenario | notes |
|---|---|---|---|---|---|---|
| Sign in, sign up, sign out, 30-day session | pages/auth/SignIn, SignUp; lib/session.tsx | sign_in, sign_up, sign_out | session | built | | sign-in to Home 115-145 ms; wrong password and used/unknown invite tokens show the action's reason |
| Invite link (signed out: sign up or sign in and come back; signed in: accept and open the project) | pages/auth/Invite.tsx | accept_invitation, sign_up | invitation | built | | unknown token checked signed in and through sign-up; the signed-out page can't tell a bad token until submit (invitations aren't readable signed out) |
| Shell: top bar, jump box, notifications button, bottom bar (My pages, account) | shell/* | | | built | | notifications and search pages are other chunks |
| Home: greeting, New project, project cards (pinned first, member avatars), recent activity | pages/home/* | create_project | project, membership, star, activity | built | | New project hidden only when every membership is a client one (Dan sees it) |
| Activity lines (actor shown once, verb, linked item, when, project) | components/ActivityFeed.tsx | | activity | built | | project-level summaries lose the leading actor name; "moved" lines read "moved a to-do from Basecamp: <title>" |
| Project page: header, star, avatars, invite (team only), tool tiles, latest activity | pages/project/* | invite_person | | built | | tiles and routes follow the role in that project (`useProject().isClient`), not person.kind |
| Project options menu (owners): link / unlink a Basecamp project | pages/project/ProjectPage.tsx, BasecampLink.tsx | basecamp_projects, link_basecamp_project | project.basecamp_id | built | | linked and unlinked the bakery to "My Project" and back live; projects linked elsewhere are shown but not pickable |
| Move from Basecamp sheet (shared, any tool) | components/MoveFromBasecamp.tsx | basecamp_items, move_from_basecamp | every movable table | built | | hidden for clients and unlinked projects; progress text from the run's `state.status`; warning shown under the item; README in components/ |
| To-dos: lists with open to-dos, filter box (server), new list, drag to-dos and lists | tools/todos/TodosPage.tsx | | todolist, todo, todo_assignee | built | | Move from Basecamp in the title row; moved a to-do from Website Redesign live (agents/README.md, Test records); drag and the filter box were built by implementer B and not re-tried in this pass |
| To-do list page: open and completed to-dos, edit list, client visibility | tools/todos/TodolistPage.tsx, ListForm.tsx | | todolist | built | | |
| To-do page: complete/reopen, assignees, due date, notes, steps, boosts, comments | tools/todos/TodoPage.tsx, Subtasks.tsx; components/Comments.tsx, Boosts.tsx | complete_todo, reopen_todo, add_todo, add_comment, delete_comment | todo, todo_step, comment, boost | built | | comment boosts query opens only when there are comments |
| My Tasks (assigned to me / I assigned), My Events, My Bookmarks, My Activity | pages/my/* | | todo_assignee, event, bookmark, activity | built | | empty states checked as Dan |
| Route-level code splitting | App.tsx, tools/registry.ts | | | built | | entry 455 kB (was 979 kB); one chunk per screen and per tool |
| Performance budgets (queries per open, repeats, settle, idle) | | | | built | | NOTES.md |
| Keyboard shortcuts | | | | postponed | | decisions-log line 5 |
