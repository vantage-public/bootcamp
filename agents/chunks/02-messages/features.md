# 02 Message board: features

| feature | frontend | backend | database | status | scenario | notes |
|---|---|---|---|---|---|---|
| Board: Pinned section, then newest first | tools/messages/MessagesPage.tsx | api messages (default_sort -created_at) | message | built | | two queries (pinned / the rest), "Show older messages" pages by 50; checked as Ada, Ben, Clara, Dan |
| Category filter with emoji chips | MessagesPage.tsx, parts.tsx `useCategories` | api message_categories (instant) | message_category | built | | server filter `category`; uses the instant collection (`where({})`, a sorted open is a second query and a warning) |
| Filter box (subject) | MessagesPage.tsx | api messages filter `subject` (added) | | built | | debounced 250 ms, server `like` |
| Row: author avatar, subject, category, author, date, excerpt, comment count | MessagesPage.tsx, parts.tsx | message.comment_count rollup | | built | | "Visible to clients" marker for the team only |
| New message: subject, category, rich text, "Visible to clients", pin | tools/messages/MessageForm.tsx | action/post_message.yaml (new) | message, activity | built | | clients don't get the toggle and always post client-visible; a team-only message by a client is refused by the message hook (checked as Clara) |
| Posting writes an activity line | | post_message (atomic) | activity | built | | "Ada Moreno added a message: …" links to the message (ActivityFeed.activityLink) |
| Edit message (author or owner) | MessageForm.tsx | messages entity patch; set_client_visible for the visibility | message, comment, boost, activity | built | | visibility goes through set_client_visible (extended to message/event) so comments, boosts and activity follow; category can be changed but not removed, empty body saved as "" (a patch with null is refused, FEEDBACK.md) |
| Pin / unpin | MessagePage.tsx menu, MessageForm.tsx | messages patch `pinned` | | built | | |
| Message page: body, boosts, comments | tools/messages/MessagePage.tsx | Comments, Boosts (shared) | comment, boost | built | | checked live: comment + 👍 as Ada; Clara sees the client-visible one |
| Delete with confirm (author or owner) | MessagePage.tsx + ConfirmDialog | action/delete_message.yaml (new); messages entity `deny: insert, delete` | message, comment, boost, activity, bookmark | built | | removes comments (and their boosts), boosts, activity lines, everyone's bookmarks; Ben refused on Ada's message (checked) |
| Project-page tile preview | tools/messages/Tile.tsx | | | built | | pinned first, then latest, 4 rows |
| Move from Basecamp | MessagesPage.tsx `<MoveFromBasecamp tools={["message"]} />` | move_from_basecamp (chunk 10) | | built | | tried live on Website Redesign (message 10603074609), restored, copy deleted |
| Edit/delete enforced on the server for non-authors | | | | partly | | the page offers edit only to its author or an owner, but the `messages` entity lets any project member patch; a table rule would close it |
| Categories managed per account (Adminland) | | | | postponed | | out of scope (no Adminland) |
