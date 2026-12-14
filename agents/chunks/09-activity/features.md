# 09 Activity, notifications, bookmarks, search: features

| feature | frontend | backend | database | status | scenario | notes |
|---|---|---|---|---|---|---|
| Notifications: others' activity on items I created, am assigned to (to-dos, cards), take part in (events) or commented on | pages/Notifications.tsx | table/notification.yaml (second key over activity, own rule), `notifications` entity | activity | built | | checked as Ada, Ben, Clara, Dan; the datasource rules (membership, client visibility) apply too. A comment by Ben on Ada's to-do showed live |
| Unread count on the top-bar button | shell/NotificationsButton.tsx | `notification_reads` entity | notification_read (new table: person UNIQUE, seen_at) | built | | count of notifications newer than seen_at; updates live |
| Mark all read | Notifications.tsx | | | built | | moves seen_at to now; new ones are tinted "New" |
| Jump box (Cmd/Ctrl+J): projects and items by title, keyboard navigation, opens the item | shell/JumpBox.tsx (cmdk) | action/search_items.yaml | | built | | empty box lists my projects; reads every table as the caller, so a client finds only what she may see (checked as Clara and Dan) |
| Search page /search?q= | pages/Search.tsx | search_items (25 per kind) | | built | | grouped by kind |
| BookmarkButton (toggle a bookmark on any item) | components/BookmarkButton.tsx | bookmarks entity | bookmark | built | | tried on a to-do; not mounted on the item pages yet (their owners do: see the summary) |
| My Bookmarks | pages/my/MyBookmarks.tsx | | | built | | opens the item; remove from the list |
| My Activity | pages/my/MyActivity.tsx | activity entity | | built | | newest first, 50 at a time, "Show older activity" |
| Bookmark rule fix | | table/bookmark.yaml | | built | | `table.where("person", session.person)` matched nothing on SurrealDB (no bookmarks listed, inserts failed); now a `with_condition` on the record |
| Where items open | components/itemLink.ts | | | built | | uses `paths.<kind>` when present, else the tool's own routes (cards, docs, files, folders) |
| Notify by email, per-item subscribers, "notify me" | | | | postponed | | scope: activity feed only |
