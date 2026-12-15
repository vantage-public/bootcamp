import { useEffect, useRef } from "react";
import { ABOUT } from "./about";
import { PARTS } from "./parts";
import "./splash.css";

// The About splash: what Bootcamp is, that it was built with Vantage, and how, in measured
// numbers (about.ts). SplashGate.tsx decides when it shows and loads this file on demand.
// Colours: the app's green (index.css) on a dark green-grey, so it reads as Bootcamp's own.

// `code` in a part's line renders as code
const withCode = (text: string) =>
  text.split("`").map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part));

const fmt = (n: number) => n.toLocaleString("en-GB");
const s = ABOUT.session, b = ABOUT.build;

type Stat = [value: string, label: string, note: string];

const SESSION: Stat[] = [
  [fmt(s.prompts), "prompts from the person", "answers and go-aheads; the agents did the rest"],
  [`${s.activeHours} h`, "agent time, start to finish", `${s.wallHours} h on the clock, ${s.dates}`],
  [`1 + ${s.subagents}`, "lead agent + sub-agents", "a sub-agent per chunk or fix round; the lead planned and reviewed"],
  [fmt(s.modelTurns), "model turns", `${fmt(s.toolCalls)} tool calls, ${(s.outputTokens / 1e6).toFixed(2)} M output tokens, ${Math.round(s.cacheReadShare * 100)}% of input from cache`],
];

const REPO: Stat[] = [
  [`${b.tables} · ${b.pages} · ${b.actions}`, "tables · pages · actions", `${fmt(b.yamlLines)} lines of Vantage YAML, ${b.rhaiLines} of Rhai`],
  [fmt(b.webLines), "lines of web app", `${b.webFiles} files of React + TypeScript; ${b.screens} screens, ${b.components} shared components`],
  [`${b.pullRequests} · ${b.commits}`, "pull requests · commits", `${b.mergedPullRequests} merged, one chunk of the build each`],
  [`${b.scenarios} · ${b.accessCases}`, "scenarios · access cases", `${b.scenarioSteps} scenario steps; access cases sign in as each demo person`],
  [fmt(b.securityFixes), "security fixes", `from ${b.securityRounds} rounds of review, each logged in agents/decisions-log.md`],
  [`Vantage UI ${ABOUT.vantage}`, "on a Mac", `${ABOUT.agent} in every turn`],
];

function Stats({ title, stats }: { title: string; stats: Stat[] }) {
  return (
    <section className="splash-stats" aria-label={title}>
      <h2 className="splash-kicker">{title}</h2>
      <dl>
        {stats.map(([value, label, note]) => (
          <div key={label} className="splash-tile">
            <dd>{value}</dd>
            <dt>{label}</dt>
            <p>{note}</p>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function Splash({ onClose }: { onClose: () => void }) {
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const t = setTimeout(() => button.current?.focus(), 50);
    // the splash has the keyboard while it shows: Enter or Esc closes it (Enter on another
    // button or link does that one's job instead), and nothing reaches the page underneath
    const onKey = (e: KeyboardEvent) => {
      const other = e.key === "Enter" && document.activeElement !== button.current
        && document.activeElement?.matches("button, a");
      if ((e.key === "Escape" || e.key === "Enter") && !other) {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => { clearTimeout(t); window.removeEventListener("keydown", onKey, true); };
  }, [onClose]);

  return (
    <div className="splash" role="dialog" aria-modal="true" aria-labelledby="splash-title">
      <div className="splash-frame">
        <div className="splash-card">
          <div className="splash-top">
            <span className="splash-brand">
              <svg viewBox="0 0 32 32" aria-hidden>
                <rect width="32" height="32" rx="8" fill="#1f6f5c" />
                <path d="M7 23 L13.5 11 L18 18.5 L20.5 15 L25 23 Z" fill="#f4efe6" />
              </svg>
              Bootcamp
            </span>
            <span className="splash-made">
              <span className="splash-kicker">Built with</span>
              <img src="/vantage-logo.svg" alt="Vantage" />
            </span>
          </div>

          <div className="splash-hero">
            <div className="splash-intro">
              <h1 id="splash-title">Camping should be free.</h1>
              <p className="splash-lead">
                Project management for a team and its clients. Every project has to-do lists, a message board, a
                calendar, a card table, docs and files, and a chat, and clients see only what the team shares with
                them.
              </p>
              <p>
                It replaces Basecamp gradually. While a project exists in both, Move from Basecamp copies one item at a
                time, with its comments, people and files, then moves the original to Basecamp's trash.
              </p>
              <figure className="splash-prompt">
                <figcaption className="splash-kicker">The first prompt</figcaption>
                <blockquote>{ABOUT.prompt}</blockquote>
                <p>
                  The first line of the build. The agents ({ABOUT.agent}) toured Basecamp and read its public API, wrote
                  the spec in <code>agents/scope.md</code>, and the lead cut it into chunks, one sub-agent each. The
                  person answered questions along the way.
                </p>
              </figure>
              <p>
                The back office is a Vantage app: tables, pages, rules and actions in YAML over SurrealDB. This web app
                runs on its live API. The projects and people are sample data.
              </p>
              <div className="splash-buttons">
                <button ref={button} type="button" className="splash-primary" onClick={onClose}>Open Bootcamp →</button>
                <a href={ABOUT.repo} target="_blank" rel="noreferrer" className="splash-outline">Source ↗</a>
                <a href="https://vantage-ui.com/download/" target="_blank" rel="noreferrer" className="splash-outline">
                  Build your own ↗
                </a>
              </div>
              <button type="button" className="splash-more"
                onClick={() => document.getElementById("splash-parts")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
                What each part took ↓
              </button>
            </div>

            <div className="splash-numbers">
              <Stats title="Measured from the agents' logs" stats={SESSION} />
              <Stats title="This repository" stats={REPO} />
              <p className="splash-small">
                Measured {ABOUT.measuredOn}, up to the build's last commit. Agent time counts the lead and the sub-agents
                on one timeline and leaves out pauses over 10 minutes. Line counts skip blank lines and generated code.
              </p>
            </div>
          </div>

          <section id="splash-parts" className="splash-parts" aria-labelledby="splash-parts-title">
            <p className="splash-kicker">What each part took</p>
            <h2 id="splash-parts-title">The parts you'd write by hand, and what replaced them</h2>
            <ol className="splash-list">
              {PARTS.map((c, i) => (
                <li key={c.title}>
                  <h3><span>{String(i + 1).padStart(2, "0")}</span>{c.title}</h3>
                  <p className="byhand"><b aria-label="By hand">✕</b><span><em>By hand: </em>{withCode(c.byHand)}</span></p>
                  <p className="vantage"><b aria-label="Vantage">✓</b><span><em>Vantage: </em>{withCode(c.vantage)}</span></p>
                </li>
              ))}
            </ol>
            <p className="splash-small">
              Basecamp's source isn't public, so there is no line-by-line comparison with it. The by-hand side is what any
              web app with these parts has to write.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
