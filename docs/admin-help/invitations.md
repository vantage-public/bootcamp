# Invitations

**Shows** table `invitation` (`table/invitation.yaml`): invitations into a project by email.
An open one (no *Accepted*) turns into a membership only through its secret **link code**
(`token`, flagged `hidden`): `sign_up` with `invite_token`, or `accept_invitation` when signed
in. The email alone claims nothing. The link is `<web app address>/invite/<code>`.

**Rules (lifted here).** On the web only the project's team (owner or member) reads its
invitations (`invariants.email`); nobody deletes one directly or changes its person, project,
email, role or code (`invariants.id`), only `revoke_invitation` (sender or owner) withdraws one.
`invite_person` makes them; an owner may make one that names a placeholder.

**Columns**
- *For placeholder*: the placeholder (from a Basecamp move) whose history accepting this invitation hands
  over (`lib/claim.rhai`). Empty for ordinary invitations.
- *Invited by*, *Sent*, *Accepted* (set when the link is used; a used invitation stays as a record).

**Actions (right-click a row)**
- *Copy invite code*: copies the hidden `token` (build the link as above). Treat it as a password.
- *New invite link* (open ones, `admin_renew_invite_link`): a new random 24-character code; the
  old link stops working. Email, role, project and placeholder stay. One admin_fix line.
- *Withdraw* (open ones, `admin_withdraw_invitation`): deletes it. One admin_fix line.

**Edit directly**: nothing; add, edit and delete are off. To invite, use *Invite people* on
Projects (it runs `invite_person`, as the web app does).

**Related**: Projects, People (placeholders, *Hand over history…*), Memberships.
