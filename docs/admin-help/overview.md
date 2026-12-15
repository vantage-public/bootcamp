# How this admin works

People use the **web app** (`web/bootcamp/`, served by `api/bootcamp.yaml`). This desktop window
is the back office over the same SurrealDB database: one page per table, for inspecting data and
making critical fixes. Every page has a **Help** button with the details for its table.

## Where things are
- **People & access**: People (accounts and placeholders), Memberships, Invitations, Sessions.
- **Projects**: projects and each tool's tables (to-dos, messages, events, card tables, Docs &
  Files, chat). Steps, assignees and participants are tabs on their to-do, card or event.
- **Activity & audit**: Activity (filter *Admin fixes* for what was changed here), Comments,
  Boosts, Bookmarks, Stars.
- **Basecamp move**: Linked projects, Basecamp projects (live from Basecamp).
- **System**: Message categories, this page.

## What the desktop may do
The rules in `datasource/bootcamp.yaml` and `table/*.yaml` (`invariants:`) are lifted for this
window (`desktop_full_access`), so every row is visible and every column writable. Table hooks
still run, minus their checks on the signed-in person (the desktop is nobody). So a direct edit
can break what the web app relies on: an activity line that never gets written, a comment whose
client flag no longer matches its item, an author the web app's locks would never allow.

## Admin fixes
For those changes use the fixes (right-click a row, or a toolbar button). Each one shows exactly
what will change and asks "Apply fix", then writes the change and one **admin_fix** line in the
project's Activity (team only, no actor). They refuse to run anywhere but this window (not over
the API, not while viewing as someone), and are not listed in `api/bootcamp.yaml`.

| Fix | Page | Writes |
|---|---|---|
| Change role… | Memberships | membership.role (not the last owner) |
| Remove from project | Memberships | deletes the membership (not the last owner) |
| Add to a project… | People | one membership, no invitation |
| Set a temporary password… | People | password hash, ends their sessions |
| Sign out everywhere | People, Sessions | deletes their session rows |
| Hand over history… | People (placeholders) | the placeholder's links in one project (lib/claim.rhai) |
| New invite link / Withdraw | Invitations | invitation.token / deletes the invitation |
| Show to / Hide from clients | To-do lists, Messages, Events, Folders, Docs, Files | client_visible on the item and what follows it |
| Change author / maker / uploader… | item pages, Comments | the item's person column |
| Complete for someone… / Reopen | To-dos | completed, completed_at, completed_by |
| Move to another list / column / folder… | To-dos, Cards, Docs, Files | the item's place, same project |
| Delete with everything on it | Messages, Events, Cards, Folders, Docs, Files, Comments | the web app's delete action |
| Remove left-behind rows | To-dos (toolbar) | steps, assignees, participants whose parent is gone |
| Unlink from Basecamp / Finish a move… | Linked projects | project.basecamp_id / move_from_basecamp |

## Testing as someone
"View as…" in the title bar makes this window a web person (app `bootcamp`) under all their
rules; "Back to admin" returns. Changes made while viewing as someone are real.
