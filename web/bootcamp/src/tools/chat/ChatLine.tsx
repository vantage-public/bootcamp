// One line of the chat: avatar and name (unless the same person just wrote), time, text with
// links, an attached file, boosts, and edit/delete for the author.
import { useState } from "react";
import { observer } from "@vantage-ui/client/react";
import { toast } from "sonner";
import { FileText, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import type { Boosts as BoostRow, ChatLines } from "@/vantage.gen";
import { usePeople, personOrName } from "@/lib/people";
import { useMe } from "@/lib/session";
import { errorText } from "@/lib/actions";
import { formatStamp } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/Avatar";
import { Boosts } from "@/components/Boosts";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Tooltip } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ChatText, timeOf } from "./text";
import { chatFileUrl, isImage } from "./media";

export const ChatLineRow = observer(function ChatLineRow({ line, boosts, showHeader }: { line: ChatLines; boosts: readonly BoostRow[]; showHeader: boolean }) {
  const me = useMe();
  const { byId } = usePeople();
  const who = personOrName(byId, line.author.id, line["author.name"]);
  const mine = line.author.id === me.id;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [confirm, setConfirm] = useState(false);

  async function save() {
    const body = draft.trim();
    if (!body && !line.filename) return;
    const r = await line.patch({ body });
    if (!r.ok) toast.error(errorText(r.error));
    else setEditing(false);
  }

  return (
    <div className={cn("group relative flex gap-3 rounded-md px-2 hover:bg-accent/40", showHeader ? "mt-3 pt-1" : "mt-0")}>
      <div className="w-9 shrink-0 pt-0.5">
        {showHeader ? (
          <Avatar person={who} size="lg" tooltip={false} className="size-9" />
        ) : (
          <Tooltip content={formatStamp(line.created_at)}>
            <time className="block pt-0.5 text-center text-[10px] text-muted-foreground opacity-0 group-hover:opacity-100">{timeOf(line.created_at)}</time>
          </Tooltip>
        )}
      </div>
      <div className="min-w-0 flex-1 pb-1 text-[14px] leading-relaxed">
        {showHeader && (
          <div className="flex items-baseline gap-2">
            <span className="text-[13px] font-semibold">{who?.name ?? "Someone"}</span>
            <Tooltip content={formatStamp(line.created_at)}>
              <time className="text-xs text-muted-foreground">{timeOf(line.created_at)}</time>
            </Tooltip>
          </div>
        )}
        {editing ? (
          <form
            className="flex flex-col gap-1.5 py-1"
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <textarea
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void save();
                }
                if (e.key === "Escape") setEditing(false);
              }}
              rows={Math.min(6, Math.max(1, draft.split("\n").length))}
              aria-label="Edit line"
              className="w-full resize-none rounded-md border bg-card px-2 py-1.5 text-sm focus:border-ring focus:outline-none"
            />
            <div className="flex gap-1.5">
              <Button size="sm" type="submit">
                Save
              </Button>
              <Button size="sm" variant="ghost" type="button" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <>
            {line.body && (
              <div>
                <ChatText text={line.body} />
              </div>
            )}
            {line.filename && <ChatFile line={line} />}
          </>
        )}
        {(boosts.length > 0 || !editing) && <Boosts target={{ chat_line: line.id }} boosts={boosts} className={cn("mt-1", boosts.length === 0 && "hidden group-hover:flex")} />}
      </div>
      {mine && !editing && (
        <div className="absolute right-2 top-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon-sm" variant="ghost" aria-label="Line options">
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onSelect={() => {
                  setDraft(line.body ?? "");
                  setEditing(true);
                }}
              >
                <Pencil /> Edit
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setConfirm(true)} className="text-destructive">
                <Trash2 /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Delete this line?"
        description="It disappears from the chat for everyone. This can't be undone."
        onConfirm={async () => {
          const r = await line.delete();
          if (!r.ok) return errorText(r.error);
        }}
      />
    </div>
  );
});

function ChatFile({ line }: { line: ChatLines }) {
  const url = chatFileUrl(line.id);
  // The line arrives (live) before its bytes are PUT: retry the image a few times, with a new
  // query so the browser doesn't reuse the failed answer.
  const [attempt, setAttempt] = useState(0);
  if (isImage(line.content_type)) {
    const src = url + (attempt ? `?try=${attempt}` : "");
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="mt-1 block w-fit">
        <img key={src} src={src} alt={line.filename ?? "Image"} loading="lazy" onError={() => attempt < 4 && setTimeout(() => setAttempt(attempt + 1), 2000 * 2 ** attempt)} className="max-h-64 max-w-full rounded-md border object-contain" />
      </a>
    );
  }
  return (
    <a href={url} download={line.filename ?? undefined} className="mt-1 inline-flex max-w-full items-center gap-2 rounded-md border bg-card px-3 py-2 text-sm hover:bg-accent">
      <FileText className="size-4 shrink-0 text-muted-foreground" />
      <span className="truncate">{line.filename}</span>
    </a>
  );
}
