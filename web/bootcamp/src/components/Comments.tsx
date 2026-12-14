import { useState } from "react";
import { observer, useCollection } from "@vantage-ui/client/react";
import { toast } from "sonner";
import { MoreHorizontal } from "lucide-react";
import type { Boosts as BoostRow, Comments as CommentRow } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { useMe } from "@/lib/session";
import { usePeople, personOrName } from "@/lib/people";
import { errorText, runAction } from "@/lib/actions";
import { formatStamp, formatWhen } from "@/lib/format";
import { isBlankHtml } from "@/lib/utils";
import { Avatar } from "./Avatar";
import { Button } from "./ui/button";
import { RichTextEditor } from "./RichTextEditor";
import { RichTextView } from "./RichTextView";
import { Boosts } from "./Boosts";
import { ConfirmDialog } from "./ConfirmDialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { Tooltip } from "./ui/tooltip";

/** The item kinds that take comments (the `kind` of the add_comment action). */
export type CommentKind = "todo" | "message" | "event" | "card" | "doc" | "upload";

/**
 * The comment thread under an item: every comment (oldest first) with its boosts, and the box
 * to add one through the `add_comment` action. Two queries for the whole thread: the comments,
 * and the boosts of all of them.
 */
export const Comments = observer(function Comments({ kind, item }: { kind: CommentKind; item: string }) {
  const db = useDb();
  const { items, loadState } = useCollection(db.comments.where({ [kind]: item }).sort("created_at", "asc"));

  return (
    <section className="mt-8 border-t pt-6">
      <h2 className="sr-only">Comments</h2>
      {loadState !== "loading" && items.length > 0 && <Thread items={items} />}
      <AddComment kind={kind} item={item} />
    </section>
  );
});

/** The loaded comments with their boosts: the boosts query opens only once there are comment ids. */
const Thread = observer(function Thread({ items }: { items: readonly CommentRow[] }) {
  const db = useDb();
  const boosts = useCollection(db.boosts.where({ comment: items.map((c) => c.id) }).sort("created_at", "asc"));
  const byComment = new Map<string, BoostRow[]>();
  for (const b of boosts.items) {
    const k = b.comment.id ?? "";
    const list = byComment.get(k) ?? [];
    list.push(b);
    byComment.set(k, list);
  }
  return (
    <div className="flex flex-col gap-5">
      {items.map((c) => (
        <CommentItem key={c.id} comment={c} boosts={byComment.get(c.id) ?? []} />
      ))}
    </div>
  );
});

const CommentItem = observer(function CommentItem({ comment, boosts }: { comment: CommentRow; boosts: BoostRow[] }) {
  const me = useMe();
  const { byId } = usePeople();
  const author = personOrName(byId, comment.author.id, comment["author.name"]);
  const mine = comment.author.id === me.id;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.body ?? "");
  const [confirm, setConfirm] = useState(false);

  async function save() {
    if (isBlankHtml(draft)) return;
    const r = await comment.patch({ body: draft });
    if (!r.ok) toast.error(errorText(r.error));
    else setEditing(false);
  }

  return (
    <article className="flex gap-3">
      <Avatar person={author} size="lg" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="font-semibold">{author?.name}</span>
          <Tooltip content={formatStamp(comment.created_at)}>
            <span className="text-xs text-muted-foreground">{formatWhen(comment.created_at)}</span>
          </Tooltip>
          {mine && !editing && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" aria-label="Comment options" className="ml-auto rounded p-0.5 text-muted-foreground hover:bg-accent">
                  <MoreHorizontal className="size-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onSelect={() => {
                    setDraft(comment.body ?? "");
                    setEditing(true);
                  }}
                >
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem destructive onSelect={() => setConfirm(true)}>
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        {editing ? (
          <div className="mt-1.5">
            <RichTextEditor value={draft} onChange={setDraft} autoFocus onSubmit={() => void save()} />
            <div className="mt-2 flex gap-2">
              <Button size="sm" onClick={() => void save()}>
                Save changes
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <RichTextView html={comment.body} className="mt-0.5" />
        )}
        <Boosts target={{ comment: comment.id }} boosts={boosts} className="mt-1.5" />
      </div>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Delete this comment?"
        description="It disappears for everyone. This can't be undone."
        onConfirm={async () => {
          const r = await comment.delete();
          return r.ok ? undefined : errorText(r.error);
        }}
      />
    </article>
  );
});

function AddComment({ kind, item }: { kind: CommentKind; item: string }) {
  const me = useMe();
  const { byId } = usePeople();
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (isBlankHtml(body) || busy) return;
    setBusy(true);
    setError(null);
    const r = await runAction("add_comment", { kind, item, body });
    setBusy(false);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setBody("");
    setOpen(false);
  }

  return (
    <div className="mt-6 flex gap-3">
      <Avatar person={personOrName(byId, me.id, me.name)} size="lg" />
      <div className="flex-1">
        {open ? (
          <>
            <RichTextEditor value={body} onChange={setBody} autoFocus placeholder="Add a comment…" onSubmit={() => void submit()} />
            {error && <p className="mt-1 text-sm text-destructive" role="alert">{error}</p>}
            <div className="mt-2 flex gap-2">
              <Button size="sm" onClick={() => void submit()} disabled={busy || isBlankHtml(body)}>
                {busy ? "Posting…" : "Add this comment"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
            </div>
          </>
        ) : (
          <button type="button" onClick={() => setOpen(true)} className="h-10 w-full rounded-md border bg-card px-3 text-left text-sm text-muted-foreground hover:border-ring/50">
            Add a comment here…
          </button>
        )}
      </div>
    </div>
  );
}
