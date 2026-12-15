// Write checks for team-only rows, called from table hooks before an insert.
//
// The real guard is the row rule (membership role in the row's project, a SurrealDB subquery);
// a write it rejects comes back as a failed write, not a refusal with a reason. This check gives
// a client the reason first. It reads the caller's own membership, which their rules show them.
// `memberships` is table("membership") (lib helpers get no table() of their own).
//
// Returns the refusal text, or () when the write may go on. The hook throws it itself: a throw
// inside a module function reaches the hook as a runtime error, not as a refusal.
// No session (the desktop, a signed-out sign_up) or no project yet: nothing to check here.
fn team_refusal(memberships, session, project, what) {
  if session == () || session.person == () || project == () { return (); }
  let m = memberships.where("project", project).where("person", session.person).first();
  if m != () && m.role == "client" { return `${what} are for the project's team only`; }
  ()
}

// What never changes after an item is made: its project. Called from the item's `validate` hook
// on updates and patches, with `stored` the row before and `record` the row after. Returns the
// refusal text, or () when nothing fixed changed.
// The person in its `col` column (author, created_by, uploaded_by), which decides who may edit
// or delete it, is guarded by a table rule on that column instead (table/<item>.yaml
// `invariants.<col>`): a hook can't tell which action is running, and the only path allowed to
// move it is the placeholder hand-over (lib/claim.rhai), which runs inside accept_invitation and
// sign_up, the rule's exceptions. (This used to let anyone take over a placeholder's items.)
// No session (the desktop, a signed-out sign_up): nothing to check.
fn fixed_refusal(people, session, stored, record, col, noun) {
  if session == () || session.person == () || stored == () { return (); }
  if `${record.project}` != `${stored.project}` { return `An item can't move to another project`; }
  ()
}

// Who may change an existing item (a message, an event): the person in its `col` column or an
// owner of its project, and nobody changes what fixed_refusal() guards.
fn editor_refusal(memberships, people, session, stored, record, col, noun) {
  if session == () || session.person == () || stored == () { return (); }
  let why = fixed_refusal(people, session, stored, record, col, noun);
  if why != () { return why; }
  let me = `${session.person}`;
  // `col` changed: only the placeholder hand-over gets here (the column's table rule refuses
  // every other change), and the acceptor isn't necessarily the author or an owner.
  if `${record[col]}` != `${stored[col]}` { return (); }
  if `${stored[col]}` == me { return (); }
  let m = memberships.where("project", stored.project).where("person", session.person).first();
  if m != () && m.role == "owner" { return (); }
  `Only its ${col_label(col)} or a project owner can change ${noun}`
}

// A doc or file moved to another folder: the folder must exist and be in the item's project.
fn folder_refusal(folders, stored, record) {
  if stored == () || `${record.folder}` == `${stored.folder}` { return (); }
  if record.folder == () { return "Pick a folder"; }
  let f = folders.get(record.folder);
  if f == () || `${f.project}` != `${stored.project}` { return "Move it to a folder of the same project"; }
  ()
}

// A folder moved under another: not under itself or one of its own sub-folders, only within its
// project, and the project's root folder stays the root. Walks up from the new parent, at most
// 1,000 levels (a longer chain means the tree is already broken: refused).
fn parent_refusal(folders, stored, record) {
  if stored == () || `${record.parent}` == `${stored.parent}` { return (); }
  if stored.parent == () { return "The project's Docs & Files folder can't be moved"; }
  if record.parent == () { return "Pick a folder to move it into"; }
  let me = `${stored.id}`;
  let at = folders.get(record.parent);
  if at == () || `${at.project}` != `${stored.project}` { return "Move it to a folder of the same project"; }
  let steps = 0;
  while at != () {
    if `${at.id}` == me { return "A folder can't go inside itself or one of its own folders"; }
    if at.parent == () { return (); }
    steps += 1;
    if steps > 1000 { return "This folder tree is too deep to move into"; }
    at = folders.get(at.parent);
  }
  ()
}

fn col_label(col) {
  if col == "created_by" { "creator" } else if col == "uploaded_by" { "uploader" } else { col }
}
