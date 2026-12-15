# Activity

**Shows** table `activity` (`table/activity.yaml`): one line per thing that happened in a
project, written by the actions that change data (create, complete, comment, move, invite,
join, upload…), and **admin_fix** lines from this window. The web app's project feed, My
Activity and Notifications (`table/notification.yaml`, a second key over the same rows) read it.

**Rules (lifted here).** Datasource rules `project` and `client_visible`: a line hidden from
clients is seen only by the team. A line copies its item's flag when written, and
`set_client_visible` updates it later.

**Columns**
- *What*: the stored summary (admin fixes start with "Admin fix:").
- *Did*: the verb; *Item*: which item link is set (`subject_kind`); admin_fix lines are always
  project-level (no item link) and hidden from clients, so a later visibility change of the item
  never shows them to clients.
- *By*: the actor; empty for admin fixes (the desktop is nobody).
- *Visible to clients*, *When*.

**Actions**: none. Filter *Did* = admin_fix (the chip) for the audit of fixes made here.

**Edit directly**: avoid; lines are the record of what happened. Delete only a line written by
mistake. Add and edit are off.

**Related**: Projects (Activity tab), People (Activity tab).
