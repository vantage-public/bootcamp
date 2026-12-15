# Cards

**Shows** table `card` (`table/card.yaml`). Tabs: assignees (`card_assignee`), steps
(`card_step`), comments, boosts.

**Rules (lifted here).** Team only (`invariants.id`, membership role owner or member). Who made
the card (`created_by`) never changes (`invariants.created_by`, hand-over aside): it feeds
notifications. On the web cards are added with `add_card`, dragged with `move_card` (writes a
"moved" line when the column changes) and deleted with `delete_card`. Hook here: a card moved
to another column takes that column's project (`before_patch`).

**Columns**: *Column*, *Project*, *Due*, *On hold* (in its column's On hold section), *Steps*,
*Comments*, *Created by*, *Basecamp id*.

**Actions (right-click a row)**
- *Move to another column…* (`admin_move_item`): a column of the same project, off hold, at the
  bottom. One admin_fix line (no "moved" line).
- *Change who made it…* (`admin_set_author`, column `created_by`).
- *Delete with everything on it* (`admin_delete_item` → `delete_card`): steps, assignees,
  comments and their boosts, boosts, activity lines, bookmarks.

**Edit directly**: title, notes, due date, position, on hold. Add and the plain Delete are off.

**Related**: Card columns, Projects.
