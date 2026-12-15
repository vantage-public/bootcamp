// What the About splash (Splash.tsx) says about how Bootcamp was made. Every number is measured,
// not estimated; refresh them rather than editing by hand. Measured on 15 December 2026, at
// commit 974dcc6 (the last commit of the build, 2026-12-15 09:58:35 UTC).
//   session:   python3 -I scripts/session_stats.py <lead session .jsonl> --until <last commit time>
//              (Claude Code keeps the lead's log under ~/.claude/projects/<project>/<id>.jsonl
//              and its sub-agents' under <id>/subagents/; the script reads both). Take "all"
//              for turns, tool calls, tokens and active time, "lead" for prompts, and
//              "subagents.count". The Vantage version is what the agents' check_version calls
//              returned; the model is the assistant messages' message.model.
//   prompt:    the first line of the person's first message to the lead, verbatim
//   PRs:       gh pr list --repo vantage-public/bootcamp --state all
//   commits:   git rev-list --count --no-merges --all
//   tables, pages, actions: git ls-files table/ page/ action/ (one YAML file each)
//   code:      git ls-files, non-blank lines (grep -cv '^\s*$'):
//              YAML    table/ action/ page/ api/ menu/ datasource/ layout/ and application.yaml
//                      (Rhai written inside YAML counts as YAML)
//              Rhai    lib/*.rhai
//              web     web/bootcamp/src *.ts, *.tsx, *.css, without vantage.gen.ts (generated),
//                      components/ui/ (shadcn/ui's generated files) and the splash's own files
//                      (Splash.tsx, SplashGate.tsx, splash.css, about.ts, parts.ts)
//              scripts scripts/*.py, without session_stats.py
//              schema  tests/schema.surql (the database's tables, indexes and rules)
//              tests   tests/ without schema.surql (scenarios, access cases, seed, fixtures,
//                      load-db.sh)
//   screens:   top-level routes in App.tsx (not the "not found" page) + tools/*/*Page.tsx
//   components: web/bootcamp/src/components/*.tsx
//   tests:     scenarios = keys under `scenarios:` in tests/scenarios/*.yaml; steps = `- step:`
//              lines; access cases = `- name:` lines in tests/access/*.yaml
//   security:  entries in agents/decisions-log.md tagged "security" or "security finding";
//              rounds = security round 1, 2, 2b, and the findings in chunks 05, 11, 12 and 13
//   api:       api/bootcamp.yaml entities (`- name:`), actions (the `actions:` list), lines
//   rules:     table/*.yaml files with `invariants:`; hooks: files with a top-level `hook:`

export const ABOUT = {
  agent: "Claude Opus 5.5",          // claude-opus-5-5 in every reply, lead and sub-agents
  vantage: "1.20",
  measuredOn: "15 December 2026",
  prompt: "i want to have a full copy of basecamp",
  repo: "https://github.com/vantage-public/bootcamp",
  session: {
    dates: "14–15 December 2026",
    prompts: 20,                         // the person's messages to the lead
    activeHours: 3.7, wallHours: 25.9,   // lead and sub-agents on one timeline
    subagents: 14,
    modelTurns: 2451, toolCalls: 3330,
    outputTokens: 1_231_384, inputTokens: 572_717_943, cacheReadShare: 0.99,
  },
  build: {
    pullRequests: 15, mergedPullRequests: 14, commits: 17,
    tables: 34, basecampTables: 5, pages: 26, actions: 43,
    yamlFiles: 110, yamlLines: 4076, rhaiLines: 204,
    webFiles: 107, webLines: 8832, generatedLines: 5392, shadcnLines: 226,
    screens: 24, components: 25,
    scriptLines: 719, basecampClientLines: 424,   // scripts/*.py; scripts/bc_cmd.py alone
    schemaLines: 294,                              // tests/schema.surql
    testLines: 1684,                               // tests/ without schema.surql
    apiEntities: 27, apiActions: 31, apiLines: 260, mediaRoutes: 2,
    tablesWithRules: 24, tablesWithHooks: 24, composerLines: 27,
    scenarios: 46, scenarioSteps: 55, accessCases: 117,
    securityFixes: 25, securityRounds: 7,
  },
} as const;
