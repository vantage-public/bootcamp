"""One-time Basecamp OAuth: wait for the Launchpad redirect, trade the code for tokens, save them.

Usage: python3 -I scripts/basecamp_oauth.py <.env>
  1. Run it; it prints the authorize URL and listens on 127.0.0.1:47100.
  2. Open that URL in a browser signed in to Basecamp and allow access.
  3. It saves SECRET_BASECAMP_ACCESS_TOKEN and SECRET_BASECAMP_REFRESH_TOKEN to the env file.
Prints names and the authorized accounts, never token values.
"""
import json
import sys
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

env_path = sys.argv[1]
REDIRECT = "http://127.0.0.1:47100/callback"


def read_env():
    out = {}
    for line in open(env_path, encoding="utf-8").read().splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            k, v = line.split("=", 1)
            out[k.strip()] = v.strip().strip("'\"")
    return out


def write_env(updates):
    lines = [
        l for l in open(env_path, encoding="utf-8").read().splitlines()
        if l.split("=", 1)[0] not in updates
    ]
    lines += [f"{k}={v}" for k, v in updates.items()]
    open(env_path, "w", encoding="utf-8").write("\n".join(lines) + "\n")


env = read_env()
client_id = env["SECRET_BASECAMP_CLIENT_ID"]
client_secret = env["SECRET_BASECAMP_CLIENT_SECRET"]
user_agent = env.get("BASECAMP_USER_AGENT", "Bootcamp Migrator")

authorize = "https://launchpad.37signals.com/authorization/new?" + urllib.parse.urlencode(
    {"type": "web_server", "client_id": client_id, "redirect_uri": REDIRECT}
)
print("AUTHORIZE_URL", authorize, flush=True)

result = {}


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        result["code"] = (q.get("code") or [None])[0]
        result["error"] = (q.get("error") or [None])[0]
        self.send_response(200)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.end_headers()
        self.wfile.write(b"Bootcamp: access received, you can close this tab.")

    def log_message(self, *args):
        pass


server = HTTPServer(("127.0.0.1", 47100), Handler)
while "code" not in result:
    server.handle_request()
server.server_close()

if not result["code"]:
    sys.exit(f"authorization refused: {result['error']}")

token_url = "https://launchpad.37signals.com/authorization/token?" + urllib.parse.urlencode(
    {
        "type": "web_server",
        "client_id": client_id,
        "client_secret": client_secret,
        "redirect_uri": REDIRECT,
        "code": result["code"],
    }
)
req = urllib.request.Request(token_url, method="POST", headers={"User-Agent": user_agent})
tokens = json.load(urllib.request.urlopen(req))
write_env(
    {
        "SECRET_BASECAMP_ACCESS_TOKEN": tokens["access_token"],
        "SECRET_BASECAMP_REFRESH_TOKEN": tokens["refresh_token"],
    }
)
print("written: SECRET_BASECAMP_ACCESS_TOKEN, SECRET_BASECAMP_REFRESH_TOKEN", flush=True)

req = urllib.request.Request(
    "https://launchpad.37signals.com/authorization.json",
    headers={"Authorization": f"Bearer {tokens['access_token']}", "User-Agent": user_agent},
)
auth = json.load(urllib.request.urlopen(req))
print("identity:", auth["identity"]["email_address"])
for a in auth["accounts"]:
    print("account:", a["product"], a["id"], a["name"], a["href"])
