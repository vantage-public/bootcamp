# People

**Shows** every row of the SurrealDB table `person`, read through the table key `account`
(`table/account.yaml`, datasource `auth`, which has no row rules). It is the sign-in identity
table: `password_hash` is flagged `hidden` and never leaves the backend. Everything else in the
app links to the same rows through the key `person` (datasource `bootcamp`, no password column).

**Rules (lifted here).** On the web a person sees themselves and the people they share a project
with, edits only their own row, never its kind or email, and can't add or delete people
(`table/person.yaml` `invariants.id`). People are made by `sign_up` or by a move from Basecamp.

**Columns**
- *Kind*: member or client, set at sign-up from the invitation's role. Only a hint: access
  follows each membership's role, so one person can be team in one project and client in another.
- *Placeholder*: a person made by a move from Basecamp, with no password. Claimed only by an
  invitation that names it (`invitation.person`), through `lib/claim.rhai`.
- *Basecamp id*: the Basecamp person matched to this row; later moves match by it first.

**Tabs**: memberships, sessions, invitations sent, invitations for (a placeholder), assigned
to-dos, messages, docs, files, comments, activity (as actor).

**Actions (right-click a row)**
- *Add to a project…* (`admin_add_membership`): inserts one `membership` (project, person, role),
  no invitation; refused when they are already in it. Writes one admin_fix line.
- *Set a temporary password…* (`admin_set_password`): the `set_password` session step hashes it into
  `password_hash` (argon2id, as `sign_up`'s `hash_password`) and deletes all their `session`
  rows. Writes one admin_fix line in each project they are in. Tell them the password yourself.
- *Sign out everywhere* (`admin_sign_out`): the `end_all` session step deletes their session rows. One
  admin_fix line per project.
- *Hand over history…* (placeholders only, `admin_hand_over`): for one project, points every
  row naming the placeholder at a signed-up account (memberships, authors, creators, assignees,
  participants, comments, boosts, activity: the 20 links in `lib/claim.rhai`), drops rows the
  account already has, withdraws open invitations of that project naming the placeholder, and
  deletes the placeholder when nothing outside the project names it (its Basecamp id moves to the
  account). This is what accepting the invite link does; use it when the person signed up
  without the link.

**Edit directly**: name, job title, avatar colour are safe. Email is unique (schema index);
changing it changes how they sign in. Don't change *Placeholder* or *Basecamp id* by hand: the
hand-over and the move read them. Add and Delete are off: people come from sign-up, and a
deleted person would leave every link to them dangling.

**Related**: Memberships, Invitations, Sessions.
