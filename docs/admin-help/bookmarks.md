# Bookmarks

**Shows** table `bookmark` (`table/bookmark.yaml`): items a person saved for later (My
Bookmarks on the web). One item link is set; `subject_kind` says which.

**Rules (lifted here).** Private: each person sees and writes only their own (`invariants.person`).
The delete actions of messages, events, cards and docs remove everyone's bookmarks of the item.

**Columns**: *Title* (copied when saved), *Item*, *Person*, *Project*, *Bookmarked*.

**Actions**: none. **Edit directly**: Delete is safe. Add and edit are off.

**Related**: People.
