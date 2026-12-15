# To-dos

**Shows** table `todo` (`table/todo.yaml`). Tabs: assignees (`todo_assignee`), steps
(`todo_step`), comments, boosts.

**Rules (lifted here).**
- Seen by the project's members; by its clients only in lists visible to clients
  (`invariants.id`, on `todolist.client_visible`).
- Ticking goes through `complete_todo` / `reopen_todo`: owners and members tick any to-do, a
  client only one assigned to them in a client-visible list (`lib/team.rhai` `tick_refusal`).
  Steps: the `todo_step` validate hook applies the same rule to `done`.
- Only the team changes who a to-do or step is assigned to (`todo_assignee` hooks, `todo_step`
  validate, `assign_refusal`). A step or assignment never moves to another project; when its
  to-do can't be read, every signed-in person is refused ("That to-do isn't available").
- Hooks that still run here: a to-do moved to another list takes that list's project
  (`before_patch`); notes are cleaned HTML.

**Columns**: *List*, *Project*, *Due*, *Completed*, *Completed by*, *Added by*
(`created_by`, feeds notifications), *Steps*, *Comments*, *Basecamp id*.

**Actions**
- *Complete for someone…* (right-click, open to-dos; `admin_tick_todo`): `completed`,
  `completed_at` now, `completed_by` the person you pick (in the project). One admin_fix line.
  (The web's `complete_todo` run from here would leave *Completed by* empty: the desktop is nobody.)
- *Reopen* (completed to-dos; `admin_tick_todo`): clears completed, completed_at, completed_by.
- *Move to another list…* (`admin_move_item`): a list of the same project, at the bottom.
- *Change who added it…* (`admin_set_author`, column `created_by`).
- *Remove left-behind rows* (toolbar, `admin_remove_orphans`): deletes to-do steps and
  assignments whose to-do no longer exists (and card steps, card assignees and event
  participants whose card or event is gone). Only the desktop can: the hooks refuse every
  signed-in person on such rows. One admin_fix line per affected project.

**Edit directly**: title, notes, due date, position. Not *Completed* (no activity line, no
completed_by) and not *List* across projects (the project follows, but comments and lines keep
the old one). Add and Delete are off: `add_todo` writes the activity line; a deleted to-do
leaves its steps, assignees and comments behind (then use *Remove left-behind rows*).

**Related**: To-do lists, Activity, Comments.
