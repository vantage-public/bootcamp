#!/usr/bin/env -S python3 -I
"""Basecamp reader for the `basecamp` cmd datasource ("Move from Basecamp").

The only code the app runs that talks to Basecamp. JSON on stdout, diagnostics on stderr,
non-zero exit on failure. Never prints a token.

  projects                         the account's projects, plus the sample project read by id
  items <tool> <project>           active (not yet moved) items of one tool, as stub rows
  fetch <tool> <project> <id>      one item in full (steps, comments, boosts, people, parents)
  download <url> <dest>            the file's bytes into <dest> (a run's temp file only)
  trash <project> <id>             put the item in Basecamp's trash
  untrash <project> <id>           take it out of the trash again

Tools: todolist todo message event card doc upload folder chat_line.

Reads `.env` itself (BC_ENV_FILE, default `.env`; the cmd child has a cleared environment).
Sends the User-Agent, follows `Link: rel="next"` pages, waits on 429 for Retry-After, and on a
401 refreshes the access token once with the refresh token and writes it back to the env file.
"""
import html
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

ENV_PATH = os.environ.get("BC_ENV_FILE", ".env")
# Projects that projects.json leaves out (the sample project is "playgrounded") but that read
# by id. Extra ids: BC_EXTRA_PROJECTS=1,2,3.
EXTRA_PROJECTS = [49893941] + [
    int(x) for x in os.environ.get("BC_EXTRA_PROJECTS", "").split(",") if x.strip().isdigit()
]


def read_env():
    # Tolerant: a value with spaces and no quotes (BASECAMP_USER_AGENT) is fine here.
    out = {}
    for line in open(ENV_PATH, encoding="utf-8").read().splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            k, v = line.split("=", 1)
            out[k.strip()] = v.strip().strip("'\"")
    return out


def write_env(updates):
    # Same way scripts/basecamp_oauth.py writes it: drop the old lines, append the new ones.
    lines = [
        l for l in open(ENV_PATH, encoding="utf-8").read().splitlines()
        if l.split("=", 1)[0].strip() not in updates
    ]
    lines += [f"{k}={v}" for k, v in updates.items()]
    tmp = ENV_PATH + ".tmp"
    open(tmp, "w", encoding="utf-8").write("\n".join(lines) + "\n")
    os.replace(tmp, ENV_PATH)


ENV = read_env()
UA = ENV.get("BASECAMP_USER_AGENT") or "Bootcamp Migrator"
BASE = f"https://3.basecampapi.com/{ENV.get('BASECAMP_ACCOUNT_ID', '')}/"
_refreshed = False


def die(msg):
    sys.stderr.write(msg.rstrip() + "\n")
    sys.exit(1)


def refresh_token():
    global _refreshed
    if _refreshed:
        return False
    _refreshed = True
    q = urllib.parse.urlencode({
        "type": "refresh",
        "refresh_token": ENV.get("SECRET_BASECAMP_REFRESH_TOKEN", ""),
        "client_id": ENV.get("SECRET_BASECAMP_CLIENT_ID", ""),
        "client_secret": ENV.get("SECRET_BASECAMP_CLIENT_SECRET", ""),
        "redirect_uri": "http://127.0.0.1:47100/callback",
    })
    req = urllib.request.Request(
        "https://launchpad.37signals.com/authorization/token?" + q,
        method="POST", headers={"User-Agent": UA})
    try:
        tokens = json.load(urllib.request.urlopen(req, timeout=30))
    except urllib.error.HTTPError as e:
        sys.stderr.write(f"token refresh failed: HTTP {e.code}\n")
        return False
    updates = {"SECRET_BASECAMP_ACCESS_TOKEN": tokens["access_token"]}
    if tokens.get("refresh_token"):
        updates["SECRET_BASECAMP_REFRESH_TOKEN"] = tokens["refresh_token"]
    write_env(updates)
    ENV.update(updates)
    sys.stderr.write("token refreshed; written: " + ", ".join(updates) + "\n")
    return True


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


def request(method, url, auth=True, follow=True):
    """One HTTP call with 429 waits and one 401 refresh. Returns (status, headers, bytes)."""
    if not url.startswith("http"):
        url = BASE + url.lstrip("/")
    opener = urllib.request.build_opener() if follow else urllib.request.build_opener(NoRedirect)
    for _ in range(8):
        headers = {"User-Agent": UA}
        if auth:
            headers["Authorization"] = "Bearer " + ENV.get("SECRET_BASECAMP_ACCESS_TOKEN", "")
        if method != "GET":
            headers["Content-Type"] = "application/json; charset=utf-8"
        req = urllib.request.Request(url, method=method, headers=headers,
                                     data=b"" if method in ("PUT", "POST") else None)
        try:
            resp = opener.open(req, timeout=60)
            return resp.status, resp.headers, resp.read()
        except urllib.error.HTTPError as e:
            if e.code == 429:
                time.sleep(int(e.headers.get("Retry-After") or 10))
                continue
            if e.code == 401 and auth and refresh_token():
                continue
            if e.code in (301, 302, 303, 307) and not follow:
                return e.code, e.headers, b""
            die(f"Basecamp answered HTTP {e.code} to {method} {url.split('?')[0]}")
        except urllib.error.URLError as e:
            die(f"Basecamp unreachable: {e.reason}")
    die(f"Basecamp still rate limited: {method} {url}")


def get(path):
    _, _, body = request("GET", path)
    return json.loads(body) if body.strip() else None


def get_all(path):
    """GET following Link: rel="next" pages; returns one list."""
    out, url = [], path
    while url:
        _, headers, body = request("GET", url)
        page = json.loads(body) if body.strip() else []
        out += page if isinstance(page, list) else [page]
        m = re.search(r'<([^>]+)>;\s*rel="next"', headers.get("Link") or "")
        url = m.group(1) if m else None
    return out


# ---------------------------------------------------------------- shapes

def is_bot(p):
    kind = (p.get("kind") or "").lower()
    return "integration" in kind or "bot" in kind


def person(p):
    if not p:
        return None
    return {
        "id": p.get("id"), "name": p.get("name"), "email": p.get("email_address"),
        "kind": p.get("personable_type"), "client": bool(p.get("client")),
        "sgid": p.get("attachable_sgid"),
    }


MENTION = re.compile(r"<bc-attachment\b([^>]*)>(.*?)</bc-attachment>", re.S | re.I)
ATTR = re.compile(r'([\w-]+)="([^"]*)"')


def clean_html(text, people):
    """Basecamp's <bc-attachment> tags: a mention becomes @Name, a file its name in brackets."""
    if not text:
        return text

    def repl(m):
        attrs = dict(ATTR.findall(m.group(1)))
        ctype = attrs.get("content-type", "")
        if "mention" in ctype:
            name = people.get(attrs.get("sgid"), "")
            if not name:
                inner = re.sub(r"<[^>]+>", "", m.group(2)).strip()
                name = inner or "someone"
            return "@" + html.escape(name)
        fname = attrs.get("filename") or attrs.get("caption") or "attachment"
        return f"<p>[file: {html.escape(fname)}]</p>"

    return MENTION.sub(repl, text)


SGIDS = {}


def collect_people(obj, seen):
    """Every person object anywhere in obj, by id."""
    if isinstance(obj, dict):
        if set(obj) == {"id", "name", "email", "kind", "client", "sgid"}:
            seen[obj["id"]] = {k: v for k, v in obj.items() if k != "sgid"}
            if obj.get("sgid"):
                SGIDS[obj["sgid"]] = obj.get("name")
        for v in obj.values():
            collect_people(v, seen)
    elif isinstance(obj, list):
        for v in obj:
            collect_people(v, seen)


def boosts(p, rec):
    if not rec.get("boosts_count"):
        return []
    return [{"id": b["id"], "content": b.get("content") or "", "created_at": b.get("created_at"),
             "booster": person(b.get("booster"))}
            for b in get_all(f"buckets/{p}/recordings/{rec['id']}/boosts.json")]


def comments(p, rec):
    if not rec.get("comments_count"):
        return []
    out = []
    for c in get_all(f"buckets/{p}/recordings/{rec['id']}/comments.json"):
        out.append({"id": c["id"], "created_at": c.get("created_at"), "creator": person(c.get("creator")),
                    "content": c.get("content") or "", "boosts": boosts(p, c)})
    return out


def step(s):
    comp = s.get("completion") or {}
    return {"id": s["id"], "title": s.get("title") or "", "position": s.get("position") or 0,
            "completed": bool(s.get("completed")), "due_on": s.get("due_on"),
            "assignees": [person(a) for a in s.get("assignees") or []],
            "completed_at": comp.get("created_at"), "completed_by": person(comp.get("creator"))}


def base(rec):
    return {"id": rec["id"], "created_at": rec.get("created_at"), "creator": person(rec.get("creator")),
            "visible_to_clients": bool(rec.get("visible_to_clients"))}


def dock(p):
    return {d["name"]: d for d in get(f"projects/{p}.json").get("dock", [])}


# ---------------------------------------------------------------- items (stub rows)

RECORDING_TYPE = {
    "todolist": "Todolist", "todo": "Todo", "message": "Message", "event": "Schedule::Entry",
    "card": "Kanban::Card", "doc": "Document", "upload": "Upload", "folder": "Vault",
}


def card_columns(p):
    d = dock(p).get("kanban_board")
    if not d:
        return {}, {}
    table = get(f"buckets/{p}/card_tables/{d['id']}.json")
    cols, holds = {}, {}
    for c in table.get("lists", []):
        cols[c["id"]] = c
        if c.get("on_hold"):
            holds[c["on_hold"]["id"]] = c
    return cols, holds


def items(tool, p):
    p = int(p)
    rows = []
    if tool == "chat_line":
        d = dock(p).get("chat")
        if not d:
            return []
        for l in get_all(f"buckets/{p}/chats/{d['id']}/lines.json"):
            text = re.sub(r"<[^>]+>", " ", l.get("content") or "")
            text = html.unescape(re.sub(r"\s+", " ", text)).strip()
            rows.append(stub(p, tool, l, text[:120], None, None))
        return rows
    if tool not in RECORDING_TYPE:
        die(f"unknown tool {tool}")
    recs = get_all(f"projects/recordings.json?type={urllib.parse.quote(RECORDING_TYPE[tool])}&bucket={p}&sort=created_at&direction=asc")
    holds = cols = {}
    root = None
    if tool == "card":
        cols, holds = card_columns(p)
    if tool == "folder":
        root = dock(p).get("vault", {}).get("id")
    for r in recs:
        if tool == "folder" and (r["id"] == root or not r.get("parent")):
            continue
        parent = r.get("parent") or {}
        pid, ptitle = parent.get("id"), parent.get("title")
        if tool == "card" and parent.get("type") == "Kanban::OnHold" and pid in holds:
            pid, ptitle = holds[pid]["id"], f"{holds[pid]['title']} (on hold)"
        title = r.get("subject") or r.get("title") or r.get("filename") or ""
        rows.append(stub(p, tool, r, title, pid, ptitle))
    return rows


def stub(p, tool, r, title, pid, ptitle):
    c = r.get("creator") or {}
    return {
        "id": r["id"], "project_id": p, "tool": tool, "title": title,
        "parent_id": pid, "parent_title": ptitle, "creator_name": c.get("name"),
        "created_at": r.get("created_at"), "completed": bool(r.get("completed")),
        "comments_count": r.get("comments_count") or 0, "url": r.get("app_url"),
    }


# ---------------------------------------------------------------- fetch (one item in full)

def fetch_todolist_head(p, list_id):
    l = get(f"buckets/{p}/todolists/{list_id}.json")
    out = base(l)
    out.update({"title": l.get("title") or l.get("name") or "", "description": l.get("description") or "",
                "position": l.get("position") or 0})
    return out


def fetch_todo(p, i):
    t = get(f"buckets/{p}/todos/{i}.json")
    comp = t.get("completion") or {}
    out = base(t)
    out.update({
        "title": t.get("title") or t.get("content") or "", "notes": t.get("description") or "",
        "due_on": t.get("due_on"), "position": t.get("position") or 0,
        "completed": bool(t.get("completed")), "completed_at": comp.get("created_at"),
        "completed_by": person(comp.get("creator")),
        "assignees": [person(a) for a in t.get("assignees") or []],
        "steps": [step(s) for s in t.get("steps") or []],
        "comments": comments(p, t), "boosts": boosts(p, t),
        "list_id": (t.get("parent") or {}).get("id"),
    })
    return out


def fetch_doc(p, i, root):
    d = get(f"buckets/{p}/documents/{i}.json")
    out = base(d)
    out.update({"title": d.get("title") or "", "body": d.get("content") or "", "position": d.get("position") or 0,
                "updated_at": d.get("updated_at"), "folders": folder_path(p, d, root),
                "comments": comments(p, d), "boosts": boosts(p, d)})
    return out


def fetch_upload(p, i, root):
    u = get(f"buckets/{p}/uploads/{i}.json")
    out = base(u)
    out.update({"filename": u.get("filename") or u.get("title") or "file", "description": u.get("description") or "",
                "content_type": u.get("content_type"), "byte_size": u.get("byte_size") or 0,
                "download_url": u.get("download_url"), "position": u.get("position") or 0,
                "folders": folder_path(p, u, root), "comments": comments(p, u), "boosts": boosts(p, u)})
    return out


def folder_path(p, rec, root):
    """The folders from below the root down to the item's own folder: [{id, title, ...}]."""
    path = []
    parent = rec.get("parent") or {}
    while parent and parent.get("type") == "Vault" and parent.get("id") != root:
        v = get(f"buckets/{p}/vaults/{parent['id']}.json")
        f = base(v)
        f.update({"title": v.get("title") or "", "position": v.get("position") or 0})
        path.insert(0, f)
        parent = v.get("parent") or {}
    return path


def fetch_folder(p, i, root):
    v = get(f"buckets/{p}/vaults/{i}.json")
    out = base(v)
    out.update({"title": v.get("title") or "", "position": v.get("position") or 0,
                "folders": folder_path(p, v, root),
                "docs": [fetch_doc(p, d["id"], root) for d in get_all(f"buckets/{p}/vaults/{i}/documents.json")],
                "uploads": [fetch_upload(p, u["id"], root) for u in get_all(f"buckets/{p}/vaults/{i}/uploads.json")],
                "subfolders": [fetch_folder(p, s["id"], root) for s in get_all(f"buckets/{p}/vaults/{i}/vaults.json")]})
    return out


COLUMN_KIND = {"Kanban::Triage": "triage", "Kanban::Column": "column",
               "Kanban::NotNowColumn": "not_now", "Kanban::DoneColumn": "done"}


def fetch(tool, p, i):
    p, i = int(p), int(i)
    if tool == "todolist":
        out = fetch_todolist_head(p, i)
        todos = get_all(f"buckets/{p}/todolists/{i}/todos.json") + \
            get_all(f"buckets/{p}/todolists/{i}/todos.json?completed=true")
        out["todos"] = [fetch_todo(p, t["id"]) for t in todos]
    elif tool == "todo":
        out = fetch_todo(p, i)
        out["list"] = fetch_todolist_head(p, out["list_id"]) if out.get("list_id") else None
    elif tool == "message":
        m = get(f"buckets/{p}/messages/{i}.json")
        out = base(m)
        cat = m.get("category")
        out.update({"subject": m.get("subject") or m.get("title") or "", "body": m.get("content") or "",
                    "category": {"id": cat["id"], "name": cat.get("name") or "", "icon": cat.get("icon") or ""} if cat else None,
                    "comments": comments(p, m), "boosts": boosts(p, m)})
    elif tool == "event":
        e = get(f"buckets/{p}/schedule_entries/{i}.json")
        out = base(e)
        out.update({"title": e.get("summary") or e.get("title") or "", "notes": e.get("description") or "",
                    "starts_at": e.get("starts_at"), "ends_at": e.get("ends_at"), "all_day": bool(e.get("all_day")),
                    "participants": [person(x) for x in e.get("participants") or []],
                    "comments": comments(p, e), "boosts": boosts(p, e)})
    elif tool == "card":
        c = get(f"buckets/{p}/card_tables/cards/{i}.json")
        cols, holds = card_columns(p)
        parent = c.get("parent") or {}
        on_hold = parent.get("type") == "Kanban::OnHold"
        col = holds.get(parent.get("id")) if on_hold else cols.get(parent.get("id"))
        out = base(c)
        out.update({"title": c.get("title") or "", "notes": c.get("description") or c.get("content") or "",
                    "due_on": c.get("due_on"), "position": c.get("position") or 0,
                    "completed": bool(c.get("completed")), "on_hold": on_hold,
                    "column": {"id": col["id"], "title": col.get("title") or "", "color": col.get("color"),
                               "position": col.get("position") or 0,
                               "kind": COLUMN_KIND.get(col.get("type"), "column")} if col else None,
                    "assignees": [person(a) for a in c.get("assignees") or []],
                    "steps": [step(s) for s in c.get("steps") or []],
                    "comments": comments(p, c), "boosts": boosts(p, c)})
    elif tool in ("doc", "upload", "folder"):
        root = dock(p).get("vault", {}).get("id")
        out = {"doc": fetch_doc, "upload": fetch_upload, "folder": fetch_folder}[tool](p, i, root)
    elif tool == "chat_line":
        d = dock(p).get("chat")
        l = get(f"buckets/{p}/chats/{d['id']}/lines/{i}.json")
        out = base(l)
        out.update({"body": l.get("content") or "", "boosts": boosts(p, l)})
    else:
        die(f"unknown tool {tool}")
    seen = {}
    collect_people(out, seen)
    out = rewrite_html(out)
    # Bots (integrations such as GitHub) are not people: the move credits their items to the mover.
    people = [x for x in seen.values() if x and not is_bot(x)]
    return [{"id": i, "project_id": p, "tool": tool, "data": out, "people": people}]


HTML_KEYS = {"notes", "description", "body", "content"}


def rewrite_html(obj):
    if isinstance(obj, dict):
        return {k: (clean_html(v, SGIDS) if k in HTML_KEYS and isinstance(v, str) else rewrite_html(v))
                for k, v in obj.items() if k != "sgid"}
    if isinstance(obj, list):
        return [rewrite_html(v) for v in obj]
    return obj


# ---------------------------------------------------------------- projects, download, trash

def projects():
    rows, seen = [], set()
    for pr in get_all("projects.json"):
        seen.add(pr["id"])
        rows.append({"id": pr["id"], "name": pr.get("name"), "description": pr.get("description") or "",
                     "status": pr.get("status"), "url": pr.get("app_url")})
    for pid in EXTRA_PROJECTS:
        if pid in seen:
            continue
        pr = get(f"projects/{pid}.json")
        rows.append({"id": pr["id"], "name": pr.get("name"), "description": pr.get("description") or "",
                     "status": pr.get("status"), "url": pr.get("app_url")})
    return rows


def download(url, dest):
    real = os.path.realpath(dest)
    if "/vantage-run-" not in real or ".." in dest:
        die(f"not a run's temp file: {dest}")
    if not url.startswith(BASE):
        die("not a Basecamp download URL")
    status, headers, body = request("GET", url, follow=False)
    if status in (301, 302, 303, 307):
        # The storage URL is presigned and refuses the Authorization header.
        _, _, body = request("GET", headers["Location"], auth=False)
    tmp = dest + ".part"
    open(tmp, "wb").write(body)
    os.replace(tmp, dest)
    return [{"id": dest, "url": url, "dest": dest, "bytes": len(body)}]


def set_status(p, i, status):
    request("PUT", f"buckets/{int(p)}/recordings/{int(i)}/status/{status}.json")
    return [{"id": int(i), "project_id": int(p), "status": "trashed" if status == "trashed" else "active"}]


def main(argv):
    if not argv:
        die(__doc__)
    cmd, args = argv[0], argv[1:]
    if cmd == "projects":
        out = projects()
    elif cmd == "items" and len(args) == 2:
        out = items(*args)
    elif cmd == "fetch" and len(args) == 3:
        out = fetch(*args)
    elif cmd == "download" and len(args) == 2:
        out = download(*args)
    elif cmd == "trash" and len(args) == 2:
        out = set_status(args[0], args[1], "trashed")
    elif cmd == "untrash" and len(args) == 2:
        out = set_status(args[0], args[1], "active")
    else:
        die(__doc__)
    json.dump(out, sys.stdout, ensure_ascii=False)


if __name__ == "__main__":
    main(sys.argv[1:])
