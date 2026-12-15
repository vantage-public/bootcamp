# 15 Client ticking: features

What a client of a project may tick and assign (user's and lead's decisions, 2026-12-15;
agents/decisions-log.md). Role = membership role in the item's project, not person.kind.

| feature | frontend | backend | database | status | scenario | notes |
|---|---|---|---|---|---|---|
| A client ticks / unticks a to-do assigned to them | TodoRow, TodoPage tick box | action/complete_todo.yaml, action/reopen_todo.yaml, lib/team.rhai tick_refusal | todo, todo_assignee, activity | built | core.yaml#client-ticks-their-todo, #client-reopens-their-todo | checked live as Clara on "Approve the menu page" (ticked and unticked; activity lines removed after) |
| A client can't tick / untick anyone else's to-do | tick box disabled with "You can only tick to-dos assigned to you" | same | | built | core.yaml#client-ticks-someone-elses-todo, #client-reopens-someone-elses-todo, #client-ticks-a-hidden-todo, #outsider-ticks-a-todo | checked live as Clara on "Register the domain" (disabled, tooltip) |
| The team ticks any to-do | unchanged | same | | built | core.yaml#member-ticks-someone-elses-todo | |
| A client ticks a step assigned to them, or any step of a to-do assigned to them | Steps.tsx tick box (`parentAssignees`) | table/todo_step.yaml validate | todo_step | built | access ticking.yaml | one rule for to-dos and steps |
| A client can't tick other steps | disabled with "You can only tick steps assigned to you" | same | | built | access ticking.yaml | |
| Only the team changes who a to-do or step is assigned to | no assignee pickers for clients (TodoPage shows chips, Steps shows the chip, AddTodoForm and the add-step form leave the picker out) | table/todo_assignee.yaml hooks, table/todo_step.yaml validate, lib/team.rhai assign_refusal | todo_assignee, todo_step.assignee | built | access ticking.yaml (insert, patch, delete as Clara refused; Ben allowed) | add_todo with assignees from a client is refused by the same hook; cards were already team-only |
| The placeholder hand-over still moves a client's assignments and steps | | lib/claim.rhai via accept_invitation; lib/team.rhai is_handover | todo_assignee, todo_step | built | core.yaml#invite-a-placeholder (dup assignment dropped, other moved, step moved) | |
| Checks go by the stored to-do's project, never a written one | | todo_assignee and todo_step hooks, lib/team.rhai todo_project; no membership is refused | | built | access ticking.yaml (foreign project on an assignment or a step; a step re-pointed to the client's own to-do) | security review fixes |
| complete_todo / reopen_todo run under scenario tests as a client | | exceptions on the datasource project and client_visible rules and the todo, todo_step, todo_assignee `id` rules | | built | core.yaml | tick_refusal stands in for those rules first (membership; a client only in a client-visible list) |
