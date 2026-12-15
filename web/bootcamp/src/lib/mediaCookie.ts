// Files (chat attachments, Docs & Files uploads) are served by the API's media routes
// (/media/chat/<id>, /media/uploads/<id>), which read the row as the browser's session. A plain
// <img>/<a> can't send the token, so the page asks the API once for the session cookie
// (POST /v1/session/cookie with the token). Call ensureMediaCookie() before showing a media URL.
import { TOKEN_KEY } from "./db";

let cookieFor: string | null = null;
let pending: Promise<void> | null = null;

/** Make sure the session cookie matches the stored token; safe to call often. */
export function ensureMediaCookie(): Promise<void> {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return Promise.resolve();
  if (cookieFor === token) return Promise.resolve();
  if (pending) return pending;
  pending = fetch("/v1/session/cookie", { method: "POST", headers: { Authorization: `Bearer ${token}` }, credentials: "include" })
    .then((r) => {
      if (r.ok) cookieFor = token;
    })
    .catch(() => undefined)
    .finally(() => {
      pending = null;
    });
  return pending;
}
