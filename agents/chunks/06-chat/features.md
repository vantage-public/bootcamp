# 06 Chat: features

| feature | frontend | backend | database | status | scenario | notes |
|---|---|---|---|---|---|---|
| One live stream per project, team only | web tools/chat/ChatPage.tsx | chat_lines entity, chat_line rules | chat_line | built | | new lines appear for everyone without reload (checked: a line written as Ben showed in Ada's tab); clients: no tile, no route, rows refused (checked as Clara; Dan sees hiring chat, not the bakery's) |
| Author avatar, name and time; lines by the same person within 5 min share one header | ChatLine.tsx | | | built | | hover shows the full stamp |
| Grouped by day | ChatPage.tsx | | | built | | "Today", "Yesterday", "Monday, December 8" |
| Links clickable, line breaks kept | text.tsx | | | built | | plain text only; no HTML from a line reaches the page |
| Composer: Enter sends, Shift+Enter new line, emoji picker | Composer.tsx (emoji-picker-react, lazy) | | | built | | picker inserts at the cursor (checked) |
| Attach a file | Composer.tsx, upload.ts, ChatLine.tsx (image inline, else a download chip via /media/chat/&lt;id&gt;) | action/start_chat_upload.yaml, confirm_chat_upload.yaml | chat_line.file, filename, content_type, size (new) | partly | | built and tried; the server can't sign upload URLs yet: `files_route` needs SECRET_FILES_ROUTE_KEY, and the project .env doesn't parse (line 9, unquoted User-Agent). The page shows "Attaching files isn't switched on for this server yet" and leaves no line behind |
| Boosts on lines | ChatLine.tsx + components/Boosts | boosts entity | boost.chat_line | built | | one boosts query for the lines on screen |
| Edit / delete own lines | ChatLine.tsx (⋯ menu, confirm before delete) | chat_line author rule | | built | | tried in the browser |
| Load older lines on scroll | ChatPage.tsx | | | built | | window of 50, +50 when the top comes into view; position kept (checked with 71 lines) |
| Tile with the last lines | tools/chat/Tile.tsx | | | built | | last 5, live |
| Move from Basecamp | MoveFromBasecamp tools=["chat_line"] in the page's top bar | move_from_basecamp | | built | | two Podcast lines moved with their boosts, then deleted (agents/README.md, Test records); Basecamp keeps chat lines |
| "Notify me when people chat", voice notes, rich text, quotes | | | | postponed | | not in scope |
