"""Copy the Client ID and Client Secret from a saved Launchpad app page snapshot into .env.

Usage: python3 -I scripts/capture_launchpad_creds.py <snapshot.yml> <.env>
Prints only which names were written, never the values.
"""
import re
import sys

snapshot, env_path = sys.argv[1], sys.argv[2]
lines = open(snapshot, encoding="utf-8").read().splitlines()


def value_after(label):
    for i, line in enumerate(lines):
        if f'heading "{label}"' in line:
            for nxt in lines[i + 1 : i + 6]:
                m = re.search(r"\b([0-9a-f]{30,})\b", nxt)
                if m:
                    return m.group(1)
    sys.exit(f"{label} not found")


values = {
    "SECRET_BASECAMP_CLIENT_ID": value_after("Client ID"),
    "SECRET_BASECAMP_CLIENT_SECRET": value_after("Client Secret"),
}

kept = [
    l for l in open(env_path, encoding="utf-8").read().splitlines()
    if l.split("=", 1)[0] not in values
]
kept += [f"{k}={v}" for k, v in values.items()]
open(env_path, "w", encoding="utf-8").write("\n".join(kept) + "\n")
print("written:", ", ".join(values))
