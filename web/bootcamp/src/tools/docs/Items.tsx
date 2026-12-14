// How folders, docs and files look in a folder: as tiles (grid) or as rows (list).
import { useState } from "react";
import { Link } from "react-router";
import { observer } from "@vantage-ui/client/react";
import { Eye, File as FileIcon, FileText, Folder, MessageSquare } from "lucide-react";
import type { Docs, Folders, Uploads } from "@/vantage.gen";
import { usePeople, personOrName } from "@/lib/people";
import { formatWhen } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/Avatar";
import { docsPaths, excerpt, extension, fileUrl, formatSize, isImage, type useFolderTree } from "./data";
import { ItemActions, type DocsItem } from "./ItemActions";

type Tree = ReturnType<typeof useFolderTree>;

export interface ItemProps {
  item: DocsItem;
  projectId: string;
  tree: Tree;
  /** Team: show the ⋯ menu and the "clients see it" mark. */
  team: boolean;
}

function hrefOf(item: DocsItem, projectId: string, root: string | null): string {
  if (item.kind === "folder") return docsPaths.folder(projectId, item.row.id, root);
  if (item.kind === "doc") return docsPaths.doc(projectId, item.row.id);
  return docsPaths.file(projectId, item.row.id);
}

function CommentBubble({ n, className }: { n: number | null | undefined; className?: string }) {
  if (!n) return null;
  return (
    <span className={cn("inline-flex items-center gap-0.5 rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground", className)} title={`${n} comment${n === 1 ? "" : "s"}`}>
      <MessageSquare className="size-3" />
      {n}
    </span>
  );
}

function ClientMark({ on }: { on: boolean }) {
  if (!on) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] text-amber-900" title="Clients can see this">
      <Eye className="size-3" /> Clients
    </span>
  );
}

/** An image from the media route, with a quiet stand-in while it isn't there (yet). */
export function FileImage({ upload, className }: { upload: Uploads; className?: string }) {
  // A file's row can arrive before its bytes (an upload or a move still running), and the
  // media route may keep the empty answer for a short while: try again a few times, with a
  // new query so the browser doesn't reuse the failed answer.
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  if (failed) return <FileBadge filename={upload.filename} className={className} />;
  const src = fileUrl(upload.id) + (attempt ? `?try=${attempt}` : "");
  return (
    <img
      key={src}
      src={src}
      alt={upload.filename ?? ""}
      loading="lazy"
      onError={() => (attempt < 4 ? setTimeout(() => setAttempt(attempt + 1), 4000 * 2 ** attempt) : setFailed(true))}
      className={cn("object-cover", className)}
    />
  );
}

function FileBadge({ filename, className }: { filename: string | null | undefined; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-1 bg-muted/40 text-muted-foreground", className)}>
      <FileIcon className="size-10" strokeWidth={1.25} />
      <span className="text-[11px] font-semibold tracking-wide">{extension(filename)}</span>
    </div>
  );
}

/** A grid tile. */
export const ItemTile = observer(function ItemTile({ item, projectId, tree, team }: ItemProps) {
  const { byId } = usePeople();
  const href = hrefOf(item, projectId, tree.root?.id ?? null);
  let body;
  if (item.kind === "folder") {
    const f = item.row;
    body = (
      <div className="flex h-full flex-col items-center justify-center gap-1.5 px-3 text-center">
        <Folder className="size-14 fill-amber-200/70 text-amber-500" strokeWidth={1.25} />
        <span className="line-clamp-2 font-semibold leading-snug">{f.title}</span>
        <span className="text-xs text-muted-foreground">{countLine(f)}</span>
      </div>
    );
  } else if (item.kind === "doc") {
    const d = item.row;
    const author = personOrName(byId, d.author.id, d["author.name"]);
    body = (
      <div className="flex h-full flex-col gap-1.5 overflow-hidden p-3 text-left">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Avatar person={author} size="sm" tooltip={false} />
          <span className="min-w-0 truncate">
            {author?.name}
            {d.created_at && ` · ${formatWhen(d.created_at)}`}
          </span>
        </div>
        <span className="font-semibold leading-snug">{d.title}</span>
        <p className="line-clamp-6 text-xs leading-relaxed text-muted-foreground">{excerpt(d.body)}</p>
      </div>
    );
  } else {
    const u = item.row;
    body = isImage(u.content_type) ? (
      <FileImage upload={u} className="size-full" />
    ) : (
      <div className="flex h-full flex-col">
        <FileBadge filename={u.filename} className="flex-1" />
        <div className="px-3 py-2 text-left">
          <p className="truncate text-sm font-semibold">{u.filename}</p>
          <p className="text-xs text-muted-foreground">{formatSize(u.size)}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="group relative aspect-square overflow-hidden rounded-md border bg-card shadow-xs transition hover:border-ring/50 hover:shadow-md">
      <Link to={href} className="block size-full" aria-label={itemLabel(item)} title={itemLabel(item)}>
        {body}
      </Link>
      <div className="pointer-events-none absolute inset-x-2 bottom-2 flex items-center justify-end gap-1">
        {team && <ClientMark on={!!item.row.client_visible} />}
        <CommentBubble n={item.kind === "folder" ? 0 : item.row.comment_count} />
      </div>
      {team && (
        <div className="absolute right-2 top-2 opacity-0 transition group-hover:opacity-100 has-[[data-state=open]]:opacity-100">
          <ItemActions item={item} tree={tree} />
        </div>
      )}
    </div>
  );
});

/** A list row. */
export const ItemRow = observer(function ItemRow({ item, projectId, tree, team }: ItemProps) {
  const { byId } = usePeople();
  const href = hrefOf(item, projectId, tree.root?.id ?? null);
  const who =
    item.kind === "folder"
      ? personOrName(byId, item.row.created_by.id, item.row["created_by.name"])
      : item.kind === "doc"
        ? personOrName(byId, item.row.author.id, item.row["author.name"])
        : personOrName(byId, item.row.uploaded_by.id, item.row["uploaded_by.name"]);
  const icon =
    item.kind === "folder" ? (
      <Folder className="size-5 fill-amber-200/70 text-amber-500" strokeWidth={1.5} />
    ) : item.kind === "doc" ? (
      <FileText className="size-5 text-primary" strokeWidth={1.5} />
    ) : isImage(item.row.content_type) ? (
      <FileImage upload={item.row} className="size-7 rounded" />
    ) : (
      <FileIcon className="size-5 text-muted-foreground" strokeWidth={1.5} />
    );
  const meta = item.kind === "folder" ? countLine(item.row) : item.kind === "doc" ? "Doc" : `${extension(item.row.filename)} · ${formatSize(item.row.size)}`;
  return (
    <li className="group flex items-center gap-3 px-2 py-2 hover:bg-muted/40">
      <span className="flex size-7 shrink-0 items-center justify-center">{icon}</span>
      <Link to={href} className="min-w-0 flex-1 truncate font-medium hover:underline">
        {itemName(item)}
      </Link>
      {team && <ClientMark on={!!item.row.client_visible} />}
      <CommentBubble n={item.kind === "folder" ? 0 : item.row.comment_count} />
      <span className="hidden w-32 shrink-0 truncate text-xs text-muted-foreground sm:block">{meta}</span>
      <span className="hidden w-32 shrink-0 truncate text-xs text-muted-foreground md:block">{who?.name}</span>
      <span className="w-20 shrink-0 text-right text-xs text-muted-foreground">{formatWhen(item.row.created_at)}</span>
      <span className="w-6 shrink-0">{team && <ItemActions item={item} tree={tree} className="opacity-0 group-hover:opacity-100 data-[state=open]:opacity-100" />}</span>
    </li>
  );
});

function itemName(item: DocsItem): string {
  return item.kind === "upload" ? (item.row.filename ?? "File") : (item.row.title ?? "Untitled");
}

function itemLabel(item: DocsItem): string {
  return `${item.kind === "folder" ? "Folder" : item.kind === "doc" ? "Doc" : "File"}: ${itemName(item)}`;
}

function countLine(f: Folders): string {
  const d = f.doc_count ?? 0;
  const u = f.upload_count ?? 0;
  const parts = [d && `${d} doc${d === 1 ? "" : "s"}`, u && `${u} file${u === 1 ? "" : "s"}`].filter(Boolean);
  return parts.length ? parts.join(" · ") : "Empty";
}

export type { Docs, Uploads };
