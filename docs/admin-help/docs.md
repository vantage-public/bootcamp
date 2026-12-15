# Docs

**Shows** table `doc` (`table/doc.yaml`): documents in Docs & Files. Tabs: comments, boosts.

**Rules (lifted here).**
- Datasource rules `project` and `client_visible`.
- *Visible to clients* only through `set_client_visible`; the author never changes
  (`invariants.author`, hand-over aside).
- Still enforced here (validate hook, `folder_refusal`): a doc moves only to a folder of its
  own project. The body is cleaned HTML (normalise hook).

**Columns**: *Folder*, *Project*, *Author*, *Visible to clients*, *Comments*, *Created*,
*Updated* (the web app's last edit), *Basecamp id*.

**Actions (right-click a row)**
- *Show to clients* / *Hide from clients* (`admin_client_visible`): the doc, its comments,
  boosts and lines; showing also shows the folders above it.
- *Move to another folder…* (`admin_move_item`).
- *Change author…* (`admin_set_author`, column `author`).
- *Delete with everything on it* (`admin_delete_item` → `delete_docs_item`).

**Edit directly**: title, body, position. Add (`add_doc`) and the plain Delete are off.

**Related**: Folders, Files, Comments.
