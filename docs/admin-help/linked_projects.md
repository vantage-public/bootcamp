# Linked projects

**Shows** table `project`, only rows with a *Basecamp id*: projects linked to a Basecamp twin,
so each tool on the web offers "Move from Basecamp". Tabs as on Projects.

**How a move works** (`move_from_basecamp`): one Basecamp item (and what belongs to it) is copied
in with its comments, boosts, steps and assignees; every copied row keeps its `basecamp_id`
(UNIQUE), so a second run never copies it twice; file bytes are downloaded after the rows commit;
then the Basecamp item goes to Basecamp's trash. People are matched by Basecamp id, then by email
among the project's members; anyone else becomes a placeholder (no password). Basecamp is read
through the `cmd` datasource `basecamp` (`scripts/bc_cmd.py`, tokens in `.env`).

**Rules (lifted here).** Only a project's owners link or unlink it (`link_basecamp_project`);
only its team moves items. One Bootcamp project per Basecamp project.

**Actions (right-click a row)**
- *Unlink from Basecamp* (`admin_unlink_basecamp`): clears `project.basecamp_id`. Moved rows keep
  their own Basecamp ids, so re-linking later skips them. One admin_fix line.
- *Finish a move…* (`admin_finish_move` → `move_from_basecamp`): runs one item's move again by
  kind and Basecamp id: copies it if missing, downloads missing file bytes, trashes it in
  Basecamp. **Calls Basecamp.** One admin_fix line (plus the move's own "moved" line when it copies).

**Edit directly**: nothing about the link; use the actions or the web app.

**Related**: Basecamp projects, People (placeholders), every item page (*Basecamp id* column).
