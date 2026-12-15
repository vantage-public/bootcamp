# Boosts

**Shows** table `boost` (`table/boost.yaml`): short reactions on an item, a comment or a chat
line (exactly one link, checked by the `before_insert` hook, which copies the project and client
flag).

**Rules (lifted here).** Datasource rules `project` and `client_visible`; a boost is given in
one's own name and only its author changes or removes it (`invariants.author`).

**Columns**: *Boost*, *By*, *Project*, *Visible to clients* (a copy of its item's flag),
*Given*, *Basecamp id*. The item it is on is the one link set (`todo`, `message`, `event`,
`card`, `doc`, `upload`, `comment`, `chat_line`); open the row's Details to see it.

**Actions**: none.

**Edit directly**: Delete removes an unwanted boost (no other row points at a boost). Add and
edit are off.

**Related**: Comments, Chat.
