# 14 README and About splash: features

Modelled on onleash (the same author's project, MIT): its README structure, splash, session-stats
script and architecture drawing, adapted to Bootcamp. Numbers measured on 15 December 2026 at
commit 974dcc6.

| feature | frontend | backend | database | status | scenario | notes |
|---|---|---|---|---|---|---|
| About splash on a browser session's first visit, before or after sign-in | web/bootcamp/src/SplashGate.tsx, Splash.tsx, splash.css | | | built | e2e/splash.e2e.ts | sessionStorage `bootcamp.splash.seen`; Enter, Esc or "Open Bootcamp" closes it |
| Splash loaded only when it opens | SplashGate.tsx (React.lazy) | | | built | | own chunk: 9.8 kB JS + 5.5 kB CSS; nothing added to the main bundle but the gate |
| "About Bootcamp" opens it again | shell/BottomBar.tsx (avatar menu), pages/auth/AuthFrame.tsx (under the sign-in, sign-up and invite forms) | | | built | e2e/splash.e2e.ts | window event `bootcamp:about` |
| Measured numbers with how to refresh each | src/about.ts (header comment), src/parts.ts | | | built | | session stats, sub-agents, PRs, commits, tables/pages/actions, YAML/Rhai/React lines, screens, components, scenarios, access cases, security fixes |
| Session stats script (lead + sub-agents, `--until`) | | scripts/session_stats.py | | built | | prints numbers only; takes the last usage of each streamed reply (onleash's version kept the first part's, which undercounts output tokens about 10 times) |
| Checked at 1440×900 and 390 wide | | | | built | | browser tool; the splash stacks to one column under 900 px |
| Playwright end-to-end test | playwright.config.ts, tsconfig.e2e.json, e2e/splash.e2e.ts, `@playwright/test` 1.64.0 | | | built | | passes in the -playwright image; signs in as Ada and signs out at the end; `npm run build` now type-checks e2e too |
| README rewritten to onleash's structure | README.md | | | built | | no demo badges (no deployed demo); How big it is has no Basecamp column (closed source) |
| Architecture drawing | docs/architecture.svg | | | built | | onleash's hand-drawn style |
| Deploying your own section | | | | postponed | | no Dockerfile or pipeline in this repository yet; the README points at the vantage-deploy skill |
