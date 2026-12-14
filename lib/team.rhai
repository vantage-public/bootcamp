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
