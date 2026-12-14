// Files on chat lines are served by the API's media route /media/chat/<line id>, which reads
// the row as the browser's session. A plain <img>/<a> can't send the token, so the page asks
// the API once for the session cookie (POST /v1/session/cookie with the token).
import { TOKEN_KEY } from "@/lib/db";

export const CHAT_MEDIA = "/media/chat/";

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

export function chatFileUrl(lineId: string): string {
  return CHAT_MEDIA + lineId;
}

export function isImage(contentType: string | null | undefined): boolean {
  return !!contentType && /^image\/(png|jpe?g|gif|webp|avif|svg\+xml)$/i.test(contentType);
}
