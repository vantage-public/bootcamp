// Shared pieces of the desktop's admin fixes (action/admin_*.yaml).
//
// Every admin fix runs only as the desktop's own session (session.is_desktop()), which the
// datasource and table rules already let through (application.yaml desktop_full_access, the
// default). None of them is listed in api/bootcamp.yaml. Each one first answers a plan (`what`,
// the sentence the confirm dialog shows) and writes only when called again with `apply: true`.
//
// lib helpers get no table() of their own: the caller passes the handles.

// The refusal every admin action starts with: () on the desktop, the text otherwise.
fn desktop_refusal(session) {
  if session.is_desktop() { return (); }
  "Admin fixes run only from the desktop app"
}

// One activity line for a fix: verb admin_fix, no actor (the desktop has no person), hidden
// from clients. Always a project-level line (subject_kind project, no item link): the item is
// named in the summary. Linked to an item it would follow that item's "Visible to clients"
// (set_client_visible patches every line of the item) and could reach clients.
fn line(activity, project, summary) {
  activity.insert(#{ project: project, verb: "admin_fix", subject_kind: "project", summary: `Admin fix: ${summary}`,
    at: now(), client_visible: false });
}

// The person column each item kind keeps its author / maker in.
fn author_column(kind) {
  let cols = #{ message: "author", doc: "author", comment: "author", chat_line: "author",
    upload: "uploaded_by", event: "created_by", folder: "created_by", todolist: "created_by",
    todo: "created_by", card: "created_by" };
  if kind in cols { cols[kind] } else { () }
}

// A readable title for an item row of `kind`.
fn item_title(kind, item) {
  if item == () { return "(missing)"; }
  if kind == "message" { return item.subject; }
  if kind == "upload" { return item.filename; }
  if kind == "todolist" { return item.name; }
  if kind == "comment" || kind == "chat_line" {
    let b = if item.body == () { "" } else { `${item.body}` };
    if b.len() > 40 { b = b.sub_string(0, 40) + "…"; }
    return b;
  }
  if item.title != () { item.title } else { `${item.id}` }
}

// "Name" of a person id, or the id when the row is gone.
fn person_name(people, id) {
  if id == () { return "nobody"; }
  let p = people.get(id);
  if p == () { `${id}` } else { p.name }
}
