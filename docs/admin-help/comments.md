# Comments

**Shows** table `comment` (`table/comment.yaml`): comments on to-dos, messages, events, cards,
docs and files. Exactly one item link is set (the `before_insert` hook checks it and copies the
item's project and client flag). Tab: boosts.

**Rules (lifted here).** Datasource rules `project` and `client_visible`. A comment is posted in
one's own name; only its author edits it, and its author or a project owner deletes it
(`invariants.author`, `delete_comment`).

**Columns**: *Comment*, *By*, *Project*, then *To-do*, *Message*, *Event*, *Card*, *Doc*,
*File*: the title of the item it is on (only one is filled), *Visible to clients* (a copy of the
item's flag), *Posted*, *Basecamp id*.

**Actions (right-click a row)**
- *Change author…* (`admin_set_author`, column `author`).
- *Delete with its boosts* (`admin_delete_item` → `delete_comment`): its boosts and activity line.

**Edit directly**: the body (to remove something posted by mistake). Not *Visible to clients*:
it follows the item (`set_client_visible` on the item). Add and the plain Delete are off.

**Related**: Boosts, Activity.
