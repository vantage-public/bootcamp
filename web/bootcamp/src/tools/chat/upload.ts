// Attaching a file to a chat line: start_chat_upload makes the line and a signed PUT URL, the
// browser PUTs the bytes on the page's own origin, confirm_chat_upload checks what arrived.
import { db } from "@/lib/db";
import { errorText, type ActionOutcome } from "@/lib/actions";

export const MAX_CHAT_FILE = 20 * 1024 * 1024;

type Started = { line: string; put_url: string; headers: Record<string, string> };
type Runner = { start(a: object): { done: Promise<{ ok: true; value: unknown } | { ok: false; error: { message?: string; forbidden?: { reason?: string } } }> } };

async function run<R>(name: string, args: object): Promise<ActionOutcome<R>> {
  const factory = (db.run as unknown as Record<string, Runner | undefined>)[name];
  if (!factory) return { ok: false, error: "Attaching files isn't available yet" };
  const r = await factory.start(args).done;
  return r.ok ? { ok: true, value: r.value as R } : { ok: false, error: errorText(r.error) };
}

export async function uploadChatFile(project: string, file: File, body: string): Promise<ActionOutcome<string>> {
  const contentType = file.type || "application/octet-stream";
  const started = await run<Started>("start_chat_upload", { project, filename: file.name, content_type: contentType, size: file.size, body });
  if (!started.ok) return started;
  const u = new URL(started.value.put_url, location.origin);
  const put = await fetch(u.pathname + u.search, { method: "PUT", headers: started.value.headers, body: file });
  if (!put.ok) {
    await run("confirm_chat_upload", { line: started.value.line, failed: true });
    return { ok: false, error: `The upload failed (${put.status})` };
  }
  const confirmed = await run<{ line: string }>("confirm_chat_upload", { line: started.value.line, failed: false });
  if (!confirmed.ok) return confirmed;
  return { ok: true, value: started.value.line };
}
