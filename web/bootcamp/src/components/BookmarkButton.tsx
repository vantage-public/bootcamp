// Bookmark (or un-bookmark) one item for myself. Put it in an item page's PageCard `actions`:
//
//   <BookmarkButton kind="message" item={message.id} title={message.subject} />
//
// kind: todo | message | event | card | doc | upload (the bookmark table's links). Bookmarks are
// private; every button on screen shares one collection of mine (one query).
import { observer, useCollection } from "@vantage-ui/client/react";
import { Bookmark } from "lucide-react";
import { toast } from "sonner";
import type { Bookmarks } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { useMe } from "@/lib/session";
import { useContext } from "react";
import { ProjectContext } from "@/lib/project";
import { errorText } from "@/lib/actions";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

export type BookmarkKind = "todo" | "message" | "event" | "card" | "doc" | "upload";

/** All my bookmarks, newest first, shared by every caller (the same collection object). */
export function useMyBookmarks() {
  const db = useDb();
  const c = useCollection(db.bookmarks.sort("created_at", "desc"));
  return { bookmarks: c.items, loading: c.loadState === "loading" || c.loadState === "idle", error: c.error };
}

function linkOf(b: Bookmarks, kind: BookmarkKind): string | null {
  return (b[kind] as { id: string | null } | undefined)?.id ?? null;
}

export const BookmarkButton = observer(function BookmarkButton({ kind, item, title, projectId, className, compact }: { kind: BookmarkKind; item: string; title: string | null | undefined; projectId?: string; className?: string; compact?: boolean }) {
  const db = useDb();
  const me = useMe();
  const project = useContext(ProjectContext);
  const { bookmarks } = useMyBookmarks();
  const mine = bookmarks.find((b) => b.subject_kind === kind && linkOf(b, kind) === item);

  async function toggle() {
    const pid = projectId ?? project?.projectId;
    if (!mine && !pid) return;
    const r = mine
      ? await mine.delete()
      : await db.bookmarks.create({ person: me.id, project: pid!, title: (title || "Untitled").slice(0, 200), subject_kind: kind, [kind]: item });
    if (!r.ok) toast.error(errorText(r.error));
    else toast.success(mine ? "Bookmark removed" : "Bookmarked. Find it under My Bookmarks.");
  }

  return (
    <Button type="button" size="sm" variant="ghost" onClick={() => void toggle()} aria-pressed={!!mine} title={mine ? "Remove the bookmark" : "Bookmark this"} className={cn(mine && "text-primary", className)}>
      <Bookmark className={cn(mine && "fill-current")} />
      {!compact && (mine ? "Bookmarked" : "Bookmark")}
    </Button>
  );
});
