# Memberships

**Shows** table `membership` (`table/membership.yaml`, datasource `bootcamp`): who is in which
project and as what. One row per project and person (UNIQUE index `membership_pair`).

**Why it matters.** Memberships are the root of every access rule. The datasource rule
`project` shows a row only to people with a membership in its project; the `client_visible` rule
and the team-only tables (card tables, chat, invitations) look at the membership **role**:
`owner` and `member` are the team, `client` sees only rows marked visible to clients. Owners
alone link a project to Basecamp, invite owners, name placeholders in invitations, and edit or
delete other people's messages and events.

**Columns**: *Project*, *Person*, *Email* (the person's), *Role* (owner, member, client),
*Joined* (`created_at`, filled on insert by the hook).

**Actions (right-click a row)**
- *Change role…* (`admin_set_role`): patches `membership.role`; refused when it would leave the
  project with no owner. One admin_fix line.
- *Remove from project* (`admin_remove_membership`): deletes the membership; refused for the
  only owner. What the person wrote, their assignments, comments, stars and bookmarks stay; they
  just can't open the project any more. One admin_fix line.
- To add someone, use *Add to a project…* on People (or an invitation from the web app).

**Edit directly**: nothing. Add, edit and delete are off here so every membership change leaves
an admin_fix line; the actions above cover them.

**Related**: People, Invitations, Projects (its Memberships tab).
