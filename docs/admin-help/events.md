# Events

**Shows** table `event` (`table/event.yaml`), the calendar. Tabs: participants
(`event_participant`), comments, boosts.

**Rules (lifted here).**
- Datasource rules `project` and `client_visible`; participants of a hidden event are seen only
  by the team (`event_participant` `invariants.id`).
- *Visible to clients* changes only through `set_client_visible` (`invariants.id`).
- Who added it (`created_by`) never changes (`invariants.created_by`, hand-over aside).
- Only the creator or a project owner edits it (`validate`, `editor_refusal`); only the team
  changes participants (`event_participant` hooks). Skipped here.

**Columns**: *Starts*, *Ends* (empty: no end; older events may store end = start, also read as
no end), *All day* (calendar days stored at midnight UTC, last day inclusive), *Visible to
clients*, *Created by*, *Comments*, *Basecamp id*. Times are UTC, shown in this computer's zone.

**Actions (right-click a row)**
- *Show to clients* / *Hide from clients* (`admin_client_visible`). One admin_fix line.
- *Change who added it…* (`admin_set_author`, column `created_by`). One admin_fix line.
- *Delete with everything on it* (`admin_delete_item` → `delete_event`): participants, comments
  and their boosts, boosts, activity lines, bookmarks. One admin_fix line.

**Edit directly**: title, times, all day, notes. Participants: the Participants tab is read-only;
fix them on the web as a team member. Add and the plain Delete are off.

**Related**: Projects, Activity.
