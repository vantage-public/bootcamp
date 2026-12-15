"""Measure how Bootcamp was built, from the agents' session logs, for the splash screen's numbers
(web/bootcamp/src/about.ts).

Run: python3 -I scripts/session_stats.py <lead session.jsonl> [--until <ISO time>]
     Claude Code keeps the lead's log under ~/.claude/projects/<project>/<session id>.jsonl and
     its sub-agents' logs under <session id>/subagents/agent-*.jsonl; both are read.
     --until leaves out entries after that time (and sub-agents started after it), e.g. the
     last commit's time, so later work in the same session doesn't count.

Prints, for the lead, the sub-agents and all of them together: first and last entry,
wall-clock span, active time (gaps between log entries summed, pauses over 10 minutes left
out; for "all", over the merged timeline, so agents working side by side count once), the
person's prompts (lead only), model turns, tool calls, token usage (output; input split into
fresh, cache-written and cache-read) and the models that answered. Reads only counts,
timestamps and model names; prints no content.
"""
import glob
import json
import os
import sys
from collections import Counter
from datetime import datetime

PAUSE = 10 * 60  # a gap longer than this is someone away, not work

args = sys.argv[1:]
if not args or args[0].startswith("-"):
    sys.exit(__doc__)
path = args[0]
until = None
if "--until" in args:
    until = datetime.fromisoformat(args[args.index("--until") + 1].replace("Z", "+00:00"))


def ts(e):
    return datetime.fromisoformat(e["timestamp"].replace("Z", "+00:00")) if e.get("timestamp") else None


def read(p, lead):
    stamps, models, per_reply = [], Counter(), {}
    turns = tools = prompts = 0
    for line in open(p):
        try:
            e = json.loads(line)
        except ValueError:
            continue
        t = ts(e)
        if until and t and t > until:
            continue
        if t:
            stamps.append(t)
        m = e.get("message") or {}
        if e.get("type") == "assistant":
            if m.get("id") not in per_reply:  # a reply streamed in parts shares one id
                turns += 1
                models[m.get("model")] += 1
            # each part repeats the reply's usage so far: keep the last, not the first (the
            # first part's output_tokens is only what had streamed by then)
            per_reply[m.get("id")] = {k: v for k, v in (m.get("usage") or {}).items() if isinstance(v, int)}
            tools += sum(1 for c in m.get("content") or [] if isinstance(c, dict) and c.get("type") == "tool_use")
        if lead and e.get("type") == "user" and not e.get("isMeta"):
            c = m.get("content")
            text = c if isinstance(c, str) else " ".join(
                x.get("text", "") for x in c or [] if isinstance(x, dict) and x.get("type") == "text")
            if text.strip() and not text.lstrip().startswith("<") and "tool_use_id" not in str(c)[:200]:
                prompts += 1
    usage = Counter()
    for u in per_reply.values():
        usage.update(u)
    return dict(stamps=sorted(stamps), usage=usage, models=models, turns=turns, tools=tools, prompts=prompts)


def active(stamps):
    return sum(g for g in ((b - a).total_seconds() for a, b in zip(stamps, stamps[1:])) if g <= PAUSE)


def summary(parts, prompts=None):
    stamps = sorted(s for p in parts for s in p["stamps"])
    usage, models = Counter(), Counter()
    for p in parts:
        usage.update(p["usage"])
        models.update(p["models"])
    inp = usage["input_tokens"] + usage["cache_creation_input_tokens"] + usage["cache_read_input_tokens"]
    out = {
        "first": stamps[0].isoformat(), "last": stamps[-1].isoformat(),
        "wallHours": round((stamps[-1] - stamps[0]).total_seconds() / 3600, 1),
        "activeHours": round(active(stamps) / 3600, 1),
        "modelTurns": sum(p["turns"] for p in parts), "toolCalls": sum(p["tools"] for p in parts),
        "outputTokens": usage["output_tokens"], "inputTokens": inp,
        "cacheReadShare": round(usage["cache_read_input_tokens"] / inp, 3) if inp else 0,
        "models": {str(k): v for k, v in models.items()},
    }
    if prompts is not None:
        out["prompts"] = prompts
    return out


lead = read(path, True)
subs = []
for p in sorted(glob.glob(os.path.join(path[:-len(".jsonl")], "subagents", "agent-*.jsonl"))):
    s = read(p, False)
    if s["stamps"]:  # nothing before --until: started later
        subs.append(s)

print(json.dumps({
    "lead": summary([lead], lead["prompts"]),
    "subagents": dict(count=len(subs), **summary(subs)) if subs else {"count": 0},
    "all": summary([lead] + subs, lead["prompts"]),
}, indent=1))
