// "What each part took", on the splash below the numbers: each thing Bootcamp needed, what a
// hand-built app has to write for it, and what it took here. Every Vantage line names something
// in this repository; the counts come from about.ts. The hand-built side is what you'd have to
// write, not an estimate of hours, and not a claim about how Basecamp is built (its source isn't
// public).
import { ABOUT } from "./about";

export type Part = { title: string; byHand: string; vantage: string };

const b = ABOUT.build;
const n = (x: number) => x.toLocaleString("en-GB");

export const PARTS: Part[] = [
  {
    title: "Pages follow other people's changes",
    byHand: "A WebSocket server, change capture from the database, a subscription per open list, reconnect and catch-up.",
    vantage: "It follows SurrealDB's live queries and pushes changed rows to the page's collections. No sync code in web/bootcamp.",
  },
  {
    title: "The web API",
    byHand: "Routes, request validation and response shapes per resource, with paging, sorting and filtering.",
    vantage: `api/bootcamp.yaml: ${b.apiEntities} entities and ${b.apiActions} actions in ${b.apiLines} lines.`,
  },
  {
    title: "Who sees and changes what",
    byHand: "A permission check in every read and write endpoint, per project and per role, so a hidden button is never the only guard.",
    vantage: `Row rules in datasource/bootcamp.yaml keep each project to its people and hide team-only rows from clients; ${b.tablesWithRules} tables add column rules and ${b.tablesWithHooks} have save hooks that give the reason.`,
  },
  {
    title: "Sign-in, invitations and sessions",
    byHand: "Password hashing, session storage and expiry, invite tokens, and middleware that reads them on every request.",
    vantage: "The `sign_in`, `sign_up` and `accept_invitation` actions over Vantage's session built-ins; sessions last 30 days.",
  },
  {
    title: "Files and images",
    byHand: "Signed upload URLs, a storage bucket, and a download endpoint that checks access and sets safe headers.",
    vantage: `\`start_upload\` signs a PUT, \`confirm_upload\` checks the bytes; ${b.mediaRoutes} \`media:\` routes serve files to whoever can see the row.`,
  },
  {
    title: "Move from Basecamp",
    byHand: "An OAuth client, a paginated API reader with retries, and an importer that maps people, comments and files.",
    vantage: `scripts/bc_cmd.py (${b.basecampClientLines} lines of Python) behind a \`cmd\` datasource, and one action, \`move_from_basecamp\`, for every tool.`,
  },
  {
    title: "A back office for whoever runs it",
    byHand: "A second front end, or a paid admin tool wired to the database.",
    vantage: `The Vantage desktop app, from the same YAML: ${b.pages} pages and ${b.actions} actions, with "View as…" to see the app as any person.`,
  },
  {
    title: "A typed client for the web app",
    byHand: "An OpenAPI spec and a client, kept in step with the server by hand.",
    vantage: `src/vantage.gen.ts, generated from the API's schema: ${n(b.generatedLines)} lines, never edited.`,
  },
  {
    title: "Tests of the rules",
    byHand: "Test fixtures, a test database, and sign-in helpers for each role.",
    vantage: `${b.scenarios} scenarios run on in-memory copies of the data; ${b.accessCases} access cases sign in as the demo people and revert every write.`,
  },
  {
    title: "Running it locally",
    byHand: "Compose files, start scripts and a dev proxy between the web app and the API.",
    vantage: `composer.yaml, ${b.composerLines} lines; Vantage UI starts SurrealDB, builds web/bootcamp in a container and serves it on the API's origin.`,
  },
];
