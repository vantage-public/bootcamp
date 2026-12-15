# Projects

**Shows** table `project` (`table/project.yaml`). Select one for its tabs: memberships,
invitations, to-do lists, messages, events, card columns, folders, chat, activity, stars.
To-dos, cards, docs and files: open their page and filter by project.

**Rules (lifted here).** On the web a person sees only projects they have a membership in
(`invariants.id`); every other table with a `project` column follows the datasource rule
`project` the same way. Exceptions: `sign_up`, `accept_invitation`, `create_project`,
`link_basecamp_project`.

**Columns**
- *Members*: count of memberships (rollup).
- *Archived*: hidden from Home on the web, still readable.
- *Basecamp id*: the linked Basecamp twin (UNIQUE: one Bootcamp project per Basecamp project);
  empty when not linked. See Linked projects.
- *Created by*, *Created*.

**Actions**
- *New project* (toolbar, `create_project`): asks for a name and an owner; writes the project,
  the owner's membership, the Triage / To do / Not now / Done card columns, the Docs & Files
  root folder and a "Started the project" activity line.
- *Invite people* (right-click, `invite_person`): an existing account is added at once; an
  unknown email gets an invitation whose code shows in the toast.

**Edit directly**: name, description and archived are safe. Don't type a *Basecamp id*: link from
the web app (owners) and unlink on Linked projects. Delete is off: a project's rows in every
other table would be left behind.

**Related**: Memberships, Invitations, Activity, Linked projects.
