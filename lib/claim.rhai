// Hands a placeholder person (made by a move from Basecamp, no password) over to a real account,
// for one project: every row of that project that names the placeholder (membership, authors,
// assignees, participants, activity) is pointed at the account. Called only by sign_up and
// accept_invitation, after they found the invitation by its secret token, with the placeholder
// that invitation names (invitation.person).
//
// Scoped to the invitation's project on purpose: a placeholder can sit in several projects (one
// Basecamp person moved into two), and a token for one project must not hand over another
// project's membership. When nothing else names the placeholder it is deleted, and the answer
// carries its Basecamp id for the caller to put on the account (so later moves match it).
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

fn hand_over(tables, ph, to, pid) {
  let from = ph.id;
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
  // Still named anywhere else (another project's rows)? Then it stays for those projects.
  let pq = tables["project"];
  let left = pq.where("created_by", from).count();
  for l in links() {
    if left == 0 {
      let q = tables[l[0]];
      left += q.where(l[1], from).count();
    }
  }
  if left > 0 { return #{ deleted: false, basecamp_id: () }; }
  let people = tables["person"];
  people.delete(from);
  #{ deleted: true, basecamp_id: ph.basecamp_id }
}
