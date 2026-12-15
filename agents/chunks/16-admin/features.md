# 16 Admin: features

The desktop admin (back office) cleaned up for an expert who inspects data and makes critical
fixes. Decisions: agents/decisions-log.md, "16 admin". Help texts: docs/admin-help/.

| feature | frontend | backend | database | status | scenario | notes |
|---|---|---|---|---|---|---|
| Menu grouped by purpose; link tables only as tabs | menu/left.yaml | | | built | | People & access, Projects, Activity & audit, Basecamp move, System; checked with ui_tree |
| Columns for inspection on every page (names, project, relative dates, coloured enums, Basecamp id, filters, default sorts) | page/*.yaml | | | built | | every page opened with ui_navigate; no WARN/ERROR but the framework's `viewport_loop: dio dropped` on closing a page |
| Person drill-down tabs | page/people.yaml | table/account.yaml references | account, membership, session, invitation, … | built | | checked with run_data_script `.ref("memberships")`, `.ref("sessions")` |
| Linked projects / Basecamp projects pages | page/linked_projects.yaml, page/basecamp_projects.yaml | bc_project (cmd) | project | built | | Basecamp list read live |
| Help on every page | Help button → sheet page `help` | docs/admin-help/*.md | | built | | clicked live on People (sheet opened with topic people) |
| Admin guide page | page/admin_guide.yaml | docs/admin-help/overview.md | | built | | |
| Change role / remove from project | Memberships row actions | action/admin_set_role.yaml, admin_remove_membership.yaml | membership, activity | built | admin.yaml#memberships, #demote-the-only-owner, #remove-the-only-owner, #same-role | Change role run live through ui_interact (Ben member → owner), then reverted and the lines removed |
| Add to a project | People row action | admin_add_membership.yaml | membership, activity | built | admin.yaml#memberships, #add-someone-already-in | |
| New invite link / withdraw / copy code | Invitations row actions | admin_renew_invite_link.yaml, admin_withdraw_invitation.yaml | invitation, activity | built | admin.yaml#invitations, #renew-a-used-invitation | |
| Hand over a placeholder's history | People row action (placeholders) | admin_hand_over.yaml, lib/claim.rhai | 20 person links, person, invitation | built | admin.yaml#hand-over (+2 refusals) | |
| Change author / maker / uploader | item pages, Comments | admin_set_author.yaml | message, doc, upload, event, folder, todolist, todo, card, comment | built | admin.yaml#items, #author-outside-the-project | |
| Temporary password | People row action | admin_set_password.yaml (session set_password) | account.password_hash, session | built | admin.yaml#accounts, #short-password | not run live (would change a real password) |
| Sign out everywhere | People, Sessions row actions | admin_sign_out.yaml (session end_all) | session, activity | built | | not run live; no scenario (needs session rows in memory) |
| Show / hide to clients | To-do lists, Messages, Events, Folders, Docs, Files | admin_client_visible.yaml → set_client_visible | item, comments, boosts, activity | built | admin.yaml#items | admin lines stay team-only (asserted) |
| Complete for someone / reopen | To-dos row actions | admin_tick_todo.yaml | todo, activity | built | admin.yaml#items, #complete-for-an-outsider | the person picker opened live with the project's four members |
| Move within the project | To-dos, Cards, Docs, Files | admin_move_item.yaml | todo, card, doc, upload | built | admin.yaml#items, #move-to-another-project | |
| Delete with everything on it | Messages, Events, Cards, Folders, Docs, Files, Comments | admin_delete_item.yaml → delete_* | item and what hangs on it | built | admin.yaml#items (message) | |
| Remove left-behind rows | To-dos toolbar | admin_remove_orphans.yaml | todo_step, todo_assignee, card_step, card_assignee, event_participant | built | admin.yaml#orphans, #no-orphans | live dry run finds the two seed orphans; not applied (ticking.yaml needs them) |
| Unlink from Basecamp | Linked projects row action | admin_unlink_basecamp.yaml | project, activity | built | admin.yaml#basecamp, #unlink-an-unlinked-project | |
| Finish a move from Basecamp | Linked projects row action | admin_finish_move.yaml → move_from_basecamp | moved rows, activity | partly | | not run (calls Basecamp); refusals share code with unlink |
| Admin fixes refused outside the desktop | | lib/admin.rhai desktop_refusal | | built | admin.yaml#web-caller-is-refused | none listed in api/bootcamp.yaml |
