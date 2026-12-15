# Files

**Shows** table `upload` (`table/upload.yaml`): uploaded files. The bytes live in the `file`
column (binary, never listed); the web app serves them at `/media/uploads/<id>` to signed-in
people who can read the row (`api/bootcamp.yaml` `media:`). Tabs: comments, boosts.

**Rules (lifted here).**
- Datasource rules `project` and `client_visible`.
- *Visible to clients* only through `set_client_visible`; the uploader never changes
  (`invariants.uploaded_by`, hand-over aside).
- Still enforced here: a file moves only to a folder of its project (`folder_refusal`), and a
  content type outside the allowlist (`lib/filetype.rhai`: images, PDF, plain text, MP4, MP3) is
  stored as `application/octet-stream`.

**Columns**: *Folder*, *Project*, *Type*, *Size (bytes)*, *Uploaded by*, *Visible to clients*,
*Uploaded*, *Basecamp id*. A file moved from Basecamp whose download failed has a one-byte
placeholder: *Finish a move…* on Linked projects downloads it again.

**Actions (right-click a row)**: *Show to clients* / *Hide from clients*, *Move to another
folder…*, *Change uploader…* (column `uploaded_by`), *Delete with everything on it*
(`delete_docs_item`). Each writes one admin_fix line.

**Edit directly**: filename, description, position. Add (`start_upload` + `confirm_upload`)
and the plain Delete are off.

**Related**: Folders, Docs, Linked projects.
