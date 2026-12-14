"""Tiny Basecamp API client for setup and seeding (not used by the app at run time).

Usage: python3 -I scripts/bc.py <.env> <METHOD> <path> [json-body]
  path is under https://3.basecampapi.com/<account>/, e.g. projects.json
GET follows Link: rel="next" pages and prints one JSON array. Never prints tokens.
"""
import json
import re
import sys
import time
import urllib.error
import urllib.request

env_path, method, path = sys.argv[1], sys.argv[2].upper(), sys.argv[3]
body = sys.argv[4] if len(sys.argv) > 4 else None

env = {}
for line in open(env_path, encoding="utf-8").read().splitlines():
    if "=" in line and not line.lstrip().startswith("#"):
        k, v = line.split("=", 1)
        env[k.strip()] = v.strip().strip("'\"")

base = f"https://3.basecampapi.com/{env['BASECAMP_ACCOUNT_ID']}/"
headers = {
    "Authorization": f"Bearer {env['SECRET_BASECAMP_ACCESS_TOKEN']}",
    "User-Agent": env.get("BASECAMP_USER_AGENT", "Bootcamp Migrator"),
    "Content-Type": "application/json; charset=utf-8",
}


def call(url, data=None):
    for _ in range(6):
        req = urllib.request.Request(url, data=data, method=method, headers=headers)
        try:
            resp = urllib.request.urlopen(req)
            break
        except urllib.error.HTTPError as e:
            if e.code != 429:
                sys.exit(f"HTTP {e.code} {method} {url}: {e.read().decode()[:500]}")
            time.sleep(int(e.headers.get("Retry-After") or 10))
    else:
        sys.exit(f"HTTP 429 {method} {url}: still rate limited")
    raw = resp.read().decode()
    link = resp.headers.get("Link") or ""
    m = re.search(r'<([^>]+)>;\s*rel="next"', link)
    return (json.loads(raw) if raw.strip() else None), (m.group(1) if m else None)


url = path if path.startswith("http") else base + path.lstrip("/")
if method == "GET":
    out, nxt = call(url)
    if isinstance(out, list):
        while nxt:
            more, nxt = call(nxt)
            out += more
else:
    out, _ = call(url, body.encode() if body else None)
print(json.dumps(out, indent=1, ensure_ascii=False))
