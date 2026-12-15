# Chat

**Shows** table `chat_line` (`table/chat_line.yaml`): each project's chat, plain text, with an
optional file (`file`, served at `/media/chat/<id>`). Tab: boosts.

**Rules (lifted here).** Team only (`invariants.id`): clients see no chat. A line is posted in
one's own name and only its author edits or deletes it (`invariants.author`). Chat writes no
activity lines. Lines moved from Basecamp stay in Basecamp too (Basecamp refuses to trash them).

**Columns**: *Line*, *By*, *Project*, *File* name and *Type*, *Posted*, *Basecamp id*.

**Actions**: none.

**Edit directly**: the text, to remove something posted by mistake; Delete removes a line (its
boosts stay: remove them on Boosts). Add is off.

**Related**: Boosts, Projects.
