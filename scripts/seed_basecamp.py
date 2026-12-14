"""Fill the test Basecamp project "Website Redesign" with test data through the API.

Usage: python3 -I scripts/seed_basecamp.py <.env> <project_id> <ids_out.json>
Writes as the token's user. Records every created id in ids_out.json (test records list).
"""
import json
import sys
import urllib.error
import urllib.request

env_path, project_id, ids_out = sys.argv[1], sys.argv[2], sys.argv[3]

env = {}
for line in open(env_path, encoding="utf-8").read().splitlines():
    if "=" in line and not line.lstrip().startswith("#"):
        k, v = line.split("=", 1)
        env[k.strip()] = v.strip().strip("'\"")

BASE = f"https://3.basecampapi.com/{env['BASECAMP_ACCOUNT_ID']}/"
HEADERS = {
    "Authorization": f"Bearer {env['SECRET_BASECAMP_ACCESS_TOKEN']}",
    "User-Agent": env.get("BASECAMP_USER_AGENT", "Bootcamp Migrator"),
    "Content-Type": "application/json; charset=utf-8",
}
created = []


def api(method, path, body=None):
    url = path if path.startswith("http") else BASE + path
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers=HEADERS)
    try:
        raw = urllib.request.urlopen(req).read().decode()
    except urllib.error.HTTPError as e:
        sys.exit(f"HTTP {e.code} {method} {path}: {e.read().decode()[:400]}")
    out = json.loads(raw) if raw.strip() else None
    if method == "POST" and isinstance(out, dict) and "id" in out:
        created.append({"type": out.get("type"), "id": out["id"], "title": out.get("title")})
    return out


project = api("GET", f"projects/{project_id}.json")
dock = {d["name"]: d["id"] for d in project["dock"]}
b = f"buckets/{project_id}"

people = {p["name"].split()[0]: p["id"] for p in api("GET", "people.json")}
me = api("GET", "my/profile.json")["id"]
team = ["Victor", "Annie", "Cheryl", "Josh", "Nicole"]
api("PUT", f"projects/{project_id}/people/users.json", {"grant": [people[n] for n in team]})
print("people granted:", ", ".join(team))

# To-do lists
lists = [
    ("Discovery", "Interviews and audit before we design anything.", [
        ("Interview five customers about the current site", ["Annie"], "2026-12-11", True),
        ("Audit the existing pages and traffic", ["Josh"], "2026-12-12", True),
        ("Write up the findings", ["Annie"], "2026-12-16", False),
    ]),
    ("Design", "Wireframes, then the visual design.", [
        ("Wireframe the home page", ["Cheryl"], "2026-12-18", False),
        ("Wireframe pricing and sign-up", ["Cheryl"], "2026-12-22", False),
        ("Pick the type and colour palette", ["Cheryl", "Victor"], "2027-01-08", False),
        ("Design review with the whole team", ["Victor"], "2027-01-12", False),
    ]),
    ("Build", None, [
        ("Set up hosting and the staging site", ["Josh"], "2027-01-15", False),
        ("Build the page templates", ["Josh", "Nicole"], "2027-01-29", False),
        ("Move the blog posts over", ["Nicole"], None, False),
    ]),
    ("Launch", "Everything for launch day.", [
        ("Redirect the old URLs", ["Josh"], "2027-02-03", False),
        ("Write the launch announcement", ["Victor"], "2027-02-04", False),
        ("Launch!", [], "2027-02-05", False),
    ]),
]
todo_ids = []
for name, desc, todos in lists:
    body = {"name": name}
    if desc:
        body["description"] = f"<div>{desc}</div>"
    tl = api("POST", f"{b}/todosets/{dock['todoset']}/todolists.json", body)
    for content, who, due, done in todos:
        body = {"content": content, "assignee_ids": [people[w] for w in who],
                "completion_subscriber_ids": [me], "notify": False}
        if due:
            body["due_on"] = due
        t = api("POST", f"{b}/todolists/{tl['id']}/todos.json", body)
        todo_ids.append(t["id"])
        if done:
            api("POST", f"{b}/todos/{t['id']}/completion.json")
print("to-do lists:", len(lists), "to-dos:", len(todo_ids))

api("POST", f"{b}/recordings/{todo_ids[2]}/comments.json",
    {"content": "<div>Draft is in Docs &amp; Files, comments welcome before Wednesday.</div>"})
api("POST", f"{b}/recordings/{todo_ids[3]}/comments.json",
    {"content": "<div>First pass attached tomorrow. Leaning towards a single long page.</div>"})

# Message board
cats = {c["name"]: c["id"] for c in api("GET", f"{b}/categories.json")}
messages = [
    ("Kickoff: what we're building and why", "Announcement",
     "<div>We're replacing the marketing site before the February launch. Discovery this week, "
     "design over the holidays, build in January. Questions go in the comments.</div>"),
    ("Idea: a customer stories page", "Pitch",
     "<div>Three short case studies with photos would do more than another feature grid.</div>"),
    ("Holiday schedule", "FYI",
     "<div>The office is closed Dec 24 to Jan 1. Design review moves to Jan 12.</div>"),
]
msg_ids = []
for subject, cat, content in messages:
    body = {"subject": subject, "content": content, "status": "active"}
    if cat in cats:
        body["category_id"] = cats[cat]
    msg_ids.append(api("POST", f"{b}/message_boards/{dock['message_board']}/messages.json", body)["id"])
api("POST", f"{b}/recordings/{msg_ids[0]}/comments.json",
    {"content": "<div>Sounds good. Who owns the copy?</div>"})
api("POST", f"{b}/recordings/{msg_ids[1]}/comments.json",
    {"content": "<div>Yes! I can line up two customers this week.</div>"})
print("messages:", len(msg_ids))

# Calendar
events = [
    ("Customer interviews", "2026-12-15T14:00:00Z", "2026-12-15T16:00:00Z", False, ["Annie"]),
    ("Wireframe review", "2026-12-19T15:00:00Z", "2026-12-19T16:00:00Z", False, ["Cheryl", "Victor"]),
    ("Office closed", "2026-12-24", "2027-01-01", True, []),
    ("Design review", "2027-01-12T15:00:00Z", "2027-01-12T17:00:00Z", False, team),
    ("Launch day", "2027-02-05", "2027-02-05", True, team),
]
for summary, start, end, all_day, who in events:
    api("POST", f"{b}/schedules/{dock['schedule']}/entries.json", {
        "summary": summary, "starts_at": start, "ends_at": end, "all_day": all_day,
        "participant_ids": [people[w] for w in who], "notify": False})
print("events:", len(events))

# Chat
for line in ["Morning! Interview notes are going up today.",
             "Thanks. Can someone send me the old sitemap?",
             "Sent it over in Docs & Files."]:
    api("POST", f"{b}/chats/{dock['chat']}/lines.json", {"content": line})
print("chat lines: 3")

# Docs & Files
folder = api("POST", f"{b}/vaults/{dock['vault']}/vaults.json", {"title": "Research"})
api("POST", f"{b}/vaults/{folder['id']}/documents.json", {
    "title": "Interview findings", "status": "active",
    "content": "<div><strong>Top three asks</strong><ul><li>Clear pricing</li>"
               "<li>Real customer examples</li><li>Faster sign-up</li></ul></div>"})
api("POST", f"{b}/vaults/{dock['vault']}/documents.json", {
    "title": "Site map draft", "status": "active",
    "content": "<div>Home, Product, Pricing, Customers, Blog, Sign up.</div>"})
print("docs: 2 (one in a folder)")

json.dump(created, open(ids_out, "w"), indent=1)
print("created records:", len(created), "->", ids_out)
