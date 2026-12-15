# Folders

**Shows** table `folder` (`table/folder.yaml`), Docs & Files. Every project has one root folder
("Docs & Files", no *Inside*). Tabs: sub-folders, docs, files.

**Rules (lifted here).**
- Datasource rules `project` and `client_visible`.
- *Visible to clients* changes only through `set_client_visible` (`invariants.id`).
- Who made it never changes (`invariants.created_by`, hand-over aside).
- Still enforced here (validate hook, `parent_refusal`): a folder moves only under a folder of
  its project, never under itself or its own sub-folders, and the root can't move.

**Columns**: *Inside* (parent), *Docs*, *Files* (rollups), *Visible to clients*, *Created by*,
*Basecamp id*.

**Actions (right-click a row)**
- *Show to clients* / *Hide from clients* (`admin_client_visible`): the folder and everything
  inside it, with their comments, boosts and lines; showing also shows the folders above.
- *Change who made it…* (`admin_set_author`, column `created_by`).
- *Delete with everything inside* (`admin_delete_item` → `delete_docs_item`): sub-folders, docs,
  files, their comments, boosts, lines and bookmarks. Not the root.

**Edit directly**: title, position, *Inside* (checked by the hook). Add and the plain Delete are off.

**Related**: Docs, Files, Projects.
