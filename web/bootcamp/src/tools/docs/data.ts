// Shared bits of the Docs & Files screens: URLs, the project's folder tree (one query), sort
// choices, file helpers and the upload steps.
import { useCollection } from "@vantage-ui/client/react";
import type { Folders } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { runAction } from "@/lib/actions";
import { htmlToText, idKey } from "@/lib/utils";

export const docsPaths = {
  root: (project: string) => `/projects/${idKey(project)}/docs`,
  folder: (project: string, folder: Folders | string, root?: string | null) => {
    const id = typeof folder === "string" ? folder : folder.id;
    return root && id === root ? `/projects/${idKey(project)}/docs` : `/projects/${idKey(project)}/docs/folders/${idKey(id)}`;
  },
  newDoc: (project: string, folder: string) => `/projects/${idKey(project)}/docs/new?folder=${encodeURIComponent(idKey(folder))}`,
  doc: (project: string, doc: string) => `/projects/${idKey(project)}/docs/docs/${idKey(doc)}`,
  file: (project: string, upload: string) => `/projects/${idKey(project)}/docs/files/${idKey(upload)}`,
};

/** A file's bytes, served by the API's media route (the session cookie decides who may). */
export function fileUrl(uploadId: string): string {
  return `/media/uploads/${encodeURIComponent(uploadId)}`;
}

/** Shown inline as a picture (the media route serves these types inline). */
export function isImage(contentType: string | null | undefined): boolean {
  return !!contentType && /^image\/(png|jpe?g|gif|webp|avif)$/i.test(contentType);
}

/** A doc's opening text, with a space where paragraphs and list items meet. */
export function excerpt(html: string | null | undefined): string {
  return htmlToText((html ?? "").replace(/<\/(p|li|h[1-6]|div|blockquote|pre)>|<br\s*\/?>/gi, "$& "));
}

export function formatSize(bytes: number | null | undefined): string {
  const b = bytes ?? 0;
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(b < 10 * 1024 ? 1 : 0)} KB`;
  return `${(b / 1024 / 1024).toFixed(1)} MB`;
}

export function extension(filename: string | null | undefined): string {
  const m = /\.([a-z0-9]{1,6})$/i.exec(filename ?? "");
  return m ? m[1]!.toUpperCase() : "FILE";
}

export type SortKey = "manual" | "newest" | "name";
export const SORTS: { key: SortKey; label: string }[] = [
  { key: "manual", label: "In order added" },
  { key: "newest", label: "Newest first" },
  { key: "name", label: "A to Z" },
];

/** Every folder of the project, once: breadcrumbs, the move picker and the root come from it. */
export function useFolderTree(projectId: string) {
  const db = useDb();
  const { items, loadState } = useCollection(db.folders.where({ project: projectId }).sort("position", "asc"));
  const byId = new Map<string, Folders>();
  for (const f of items) byId.set(f.id, f);
  const root = items.find((f) => !f.parent.id) ?? null;
  /** The folders from the root down to (and including) this one. */
  function chain(id: string | null | undefined): Folders[] {
    const out: Folders[] = [];
    let cur = id ? byId.get(id) : undefined;
    for (let guard = 0; cur && guard < 50; guard++) {
      out.unshift(cur);
      cur = cur.parent.id ? byId.get(cur.parent.id) : undefined;
    }
    return out;
  }
  /** This folder and everything below it (a folder can't move into those). */
  function subtree(id: string): Set<string> {
    const out = new Set([id]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const f of items) {
        if (f.parent.id && out.has(f.parent.id) && !out.has(f.id)) {
          out.add(f.id);
          grew = true;
        }
      }
    }
    return out;
  }
  /** The tree in display order with each folder's depth (for the move picker). */
  function flat(): { folder: Folders; depth: number }[] {
    const out: { folder: Folders; depth: number }[] = [];
    const walk = (parent: string | null, depth: number) => {
      for (const f of items) {
        if ((f.parent.id ?? null) === parent) {
          out.push({ folder: f, depth });
          walk(f.id, depth + 1);
        }
      }
    };
    walk(null, 0);
    return out;
  }
  return { folders: items, byId, root, chain, subtree, flat, loading: loadState === "loading" || loadState === "idle" };
}

export interface UploadProgress {
  key: string;
  name: string;
  /** 0..1 */
  progress: number;
  error?: string;
  done?: boolean;
}

/**
 * One file: start_upload makes the row and a signed PUT URL, the browser PUTs the bytes (only
 * the URL's path and query, so it reaches the API on this page's origin), confirm_upload checks
 * them and writes the activity line. A failed upload's row is deleted again.
 */
export async function uploadFile(file: File, folder: string, clientVisible: boolean, onProgress: (p: number) => void): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const started = await runAction("start_upload", { folder, filename: file.name, content_type: file.type || "application/octet-stream", size: file.size, client_visible: clientVisible });
  if (!started.ok) return started;
  const { id, put_url, headers } = started.value as { id: string; put_url: string; headers?: Record<string, string> };
  const u = new URL(put_url);
  const put = await new Promise<string | null>((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", u.pathname + u.search);
    for (const [k, v] of Object.entries(headers ?? {})) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300 ? null : `The upload was refused (${xhr.status})`);
    xhr.onerror = () => resolve("The upload didn't get through");
    xhr.send(file);
  });
  const confirmed = put ? { ok: false as const, error: put } : await runAction("confirm_upload", { id });
  if (!confirmed.ok) {
    await runAction("delete_docs_item", { kind: "upload", id });
    return { ok: false, error: confirmed.error };
  }
  return { ok: true, id };
}
