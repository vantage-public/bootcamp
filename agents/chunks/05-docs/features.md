# 05 Docs & Files: features

Web app `web/bootcamp/src/tools/docs/`; backend actions in `action/`, `lib/filetype.rhai`.

| feature | frontend | backend | database | status | scenario | notes |
|---|---|---|---|---|---|---|
| Folders, nested, with breadcrumbs | FolderPage.tsx, data.ts (useFolderTree) | | folder.parent | built | | the project's folder tree is one query (breadcrumbs, move picker, root) |
| Grid / list view (remembered per browser) | FolderPage.tsx, Items.tsx | | | built | | |
| Sort: in order added, newest, A to Z | FolderPage.tsx | | | built | | server sort per list; folders, then docs, then files |
| Show: everything / docs / files / images; filter by name | FolderPage.tsx | api filters folders.title, docs.title, uploads.filename | | built | | images = `content_type like image/` |
| New folder (optionally visible to clients) | FolderPage.tsx (NewFolderDialog) | | folder | built | | |
| New doc: title + TipTap body, visible to clients tick | DocPage.tsx (NewDocPage) | action/add_doc.yaml | doc, activity | built | | "created" line |
| Doc page: read, edit, comments, boosts | DocPage.tsx | | doc, comment, boost | built | | "edited" time shown when edited later |
| Upload files: picker and drag-drop anywhere on the folder page, with progress | FolderPage.tsx, data.ts (uploadFile) | action/start_upload.yaml, confirm_upload.yaml; application.yaml files_route | upload.file, activity | built | | presign_put + PUT (path and query only) + confirm; a failed upload deletes its row. Tried live: PNG, PDF, .html, .svg as Ada |
| Download | FilePage.tsx | media route /media/uploads/ | | built | | `<a download>` on the media route |
| Image thumbnails / previews | Items.tsx (FileImage), FilePage.tsx | | | built | | the original scaled by CSS (no thumbnail column); retries when the row arrives before its bytes |
| Safe content types (no HTML/SVG served as such) | | lib/filetype.rhai, upload + chat_line normalise hooks | upload.content_type | built | | proven over HTTP: .html and .svg come back application/octet-stream, attachment, nosniff, CSP sandbox |
| File page: preview, details, download, comments, boosts | FilePage.tsx | | | built | | PDFs: download/open (no inline viewer) |
| Rename, move (folder picker), delete with confirm | ItemActions.tsx | action/delete_docs_item.yaml | | built | | a folder is deleted with everything inside; the root can't be moved or deleted |
| "Visible to clients" on folders, docs, uploads | ItemActions.tsx | action/set_client_visible.yaml | client_visible on items, comments, boosts, activity | built | | folder passes it down; showing an item shows its folders above; checked as Clara |
| Project-page tile: latest images, docs, files | Tile.tsx | | | built | | 2 queries |
| Move from Basecamp (tools folder, doc, upload) | MoveFromBasecamp in the title row | action/move_from_basecamp.yaml | | built | | tried live: rework-cover3.avif and the "Intro/Outro" doc from Making a Podcast, restored after |
| Clients: only client-visible items; read and comment | FolderPage/DocPage/FilePage (team-only menus) | datasource client_visible rule | | built | | checked as Clara and as Dan (team in hiring, client in the bakery) |
| Linked cloud files, manual drag ordering, versions of a file | | | | postponed | | not in the scope |
| Background re-query storm on `uploads` after writes | | | | partly | | not traced to a screen; measured in NOTES.md, FEEDBACK.md |
