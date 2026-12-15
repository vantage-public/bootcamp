# To-do lists

**Shows** table `todolist` (`table/todolist.yaml`). Select a list for its To-dos tab.

**Rules (lifted here).** Datasource rules `project` (members of the project) and
`client_visible` (a row hidden from clients is seen only by the project's owners and members).
A list's to-dos, steps and assignees follow the **list's** flag (their own rules read
`todolist.client_visible`). Who made the list (`created_by`) never changes on the web
(`invariants.created_by`; only the placeholder hand-over moves it): it decides whose
notifications the list's own lines feed. On the web new lists come only through `add_todolist`.

**Columns**: *To-dos* and *Completed* (rollups), *Visible to clients*, *Created by*,
*Basecamp id* (set when the list was moved from Basecamp), *Position* (order on the project page).

**Actions (right-click a row)**
- *Show to clients* / *Hide from clients* (`admin_client_visible` → `set_client_visible`, kind
  `todolist`): the list's flag, its activity lines, and the comments, boosts and activity lines of
  its to-dos follow. One admin_fix line.
- *Change who made it…* (`admin_set_author`, column `created_by`): someone in the project. One
  admin_fix line.

**Edit directly**: name, description, position. Not *Visible to clients* (comments and lines
keep the old copy; use the action). Add and Delete are off: a new list needs an activity line
(`add_todolist` on the web) and a deleted one would leave its to-dos behind.

**Related**: To-dos, Projects.
