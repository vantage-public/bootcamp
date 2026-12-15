# Messages

**Shows** table `message` (`table/message.yaml`), the message board. Tabs: comments, boosts.

**Rules (lifted here).**
- Datasource rules `project` and `client_visible` (hidden messages: the project's team only).
- *Visible to clients* changes only through `set_client_visible` (`invariants.id`), so comments,
  boosts and activity lines follow.
- The author never changes (`invariants.author`; only the placeholder hand-over moves it).
- Only the author or a project owner edits a message (`validate` hook, `editor_refusal`; skipped
  here). On the web messages are posted with `post_message` and deleted with `delete_message`.

**Columns**: *Category*, *Pinned*, *Visible to clients*, *Comments* (rollup), *Posted*,
*Basecamp id*.

**Actions (right-click a row)**
- *Show to clients* / *Hide from clients* (`admin_client_visible`): the message, its comments
  (and their boosts and lines), its boosts and lines. One admin_fix line.
- *Change author…* (`admin_set_author`, column `author`): someone in the project. One admin_fix line.
- *Delete with everything on it* (`admin_delete_item` → `delete_message`): comments and their
  boosts, boosts, activity lines, everyone's bookmarks of it. One admin_fix line.

**Edit directly**: subject, body, category, pinned. Not *Visible to clients* or *Author* (use
the actions). Add and the plain Delete are off.

**Related**: Message categories, Comments, Activity.
