// Hands a placeholder person (made by a move from Basecamp, no password) over to a real account,
// for one project: every row of that project that names the placeholder (membership, authors,
// assignees, participants, activity) is pointed at the account. Called only by sign_up and
// accept_invitation, after they found the invitation by its secret token, with the placeholder
// that invitation names (invitation.person).
//
// Scoped to the invitation's project on purpose: a placeholder can sit in several projects (one
// Basecamp person moved into two), and a token for one project must not hand over another
// project's membership. The Basecamp id moves to the account (so later moves match it) only
// when the placeholder has no rows, memberships or invitations outside this project; then the
// placeholder is deleted. Otherwise it stays, with its Basecamp id, for those other projects.
//
// named_in_project() is invite_person's check that a placeholder belongs to the project at all.
//
// lib helpers get no table() of their own, so the caller passes `tables`: a map of every key in
// tables_needed() to table(key). Each query starts from a fresh local copy of its handle.
// `ph` is the placeholder row, `to` the account id, `pid` the project id. The caller wraps the
// call in `atomic { }`. Returns #{ deleted, basecamp_id }.

fn tables_needed() {
  ["project", "person", "membership", "invitation", "todolist", "todo", "todo_assignee", "todo_step", "message",
    "event", "event_participant", "card", "card_assignee", "card_step", "folder", "doc", "upload", "chat_line",
    "comment", "boost", "activity"]
}

// [table, column] of every link to a person that a placeholder can hold.
fn links() {
  [["membership", "person"], ["invitation", "invited_by"],
    ["todolist", "created_by"], ["todo", "created_by"], ["todo", "completed_by"], ["todo_assignee", "person"],
    ["todo_step", "assignee"], ["message", "author"], ["event", "created_by"], ["event_participant", "person"],
    ["card", "created_by"], ["card_assignee", "person"], ["card_step", "assignee"], ["folder", "created_by"],
    ["doc", "author"], ["upload", "uploaded_by"], ["chat_line", "author"], ["comment", "author"],
    ["boost", "author"], ["activity", "actor"]]
  // (Stars and bookmarks are private and a placeholder never signed in, so it has none.)
}

// Does any row of project `pid` name person `from` (a membership, authored, assigned, taking
// part), or did they create the project?
fn named_in_project(tables, from, pid) {
  let pq = tables["project"];
  let p = pq.get(pid);
  if p != () && `${p.created_by}` == `${from}` { return true; }
  for l in links() {
    let q = tables[l[0]];
    if q.where("project", pid).where(l[1], from).count() > 0 { return true; }
  }
  false
}

// How many rows outside project `pid` name person `from` (its own project rows aside):
// memberships, authored, assigned or taking-part rows, created projects, and invitations that
// name it.
fn named_outside(tables, from, pid) {
  let pq = tables["project"];
  let n = pq.where("created_by", from).count();
  let pg = tables["project"];
  let p = pg.get(pid);
  if p != () && `${p.created_by}` == `${from}` { n -= 1; }
  let ls = links();
  ls.push(["invitation", "person"]);
  for l in ls {
    if n == 0 {
      let all = tables[l[0]];
      let here = tables[l[0]];
      n += all.where(l[1], from).count() - here.where("project", pid).where(l[1], from).count();
    }
  }
  n
}

fn hand_over(tables, ph, to, pid) {
  let from = ph.id;
  // Decided before anything moves: a placeholder still named by another project keeps its
  // Basecamp id (and stays), so this project's invitation can't take that history's identity.
  let outside = named_outside(tables, from, pid);
  // Link tables with a pair key: when the account is already on the parent, the placeholder's
  // row is dropped instead of moved.
  let pairs = #{ todo_assignee: "todo", card_assignee: "card", event_participant: "event" };
  let projects = tables["project"];
  let p = projects.get(pid);
  if p != () && p.created_by == from {
    let w = tables["project"];
    w.patch(pid, #{ created_by: to });
  }
  for l in links() {
    let t = l[0];
    let col = l[1];
    let q = tables[t];
    for r in q.where("project", pid).where(col, from).list() {
      let dup = false;
      if t == "membership" {
        let m = tables["membership"];
        dup = m.where("project", pid).where("person", to).count() > 0;
      } else if t in pairs {
        let m = tables[t];
        dup = m.where(pairs[t], r[pairs[t]]).where("person", to).count() > 0;
      }
      let w = tables[t];
      if dup {
        w.delete(r.id);
      } else {
        let change = #{};
        change[col] = to;
        w.patch(r.id, change);
      }
    }
  }
  // Still named by another project? Then it stays for that project, Basecamp id and all.
  if outside > 0 { return #{ deleted: false, basecamp_id: () }; }
  let people = tables["person"];
  people.delete(from);
  #{ deleted: true, basecamp_id: ph.basecamp_id }
}
