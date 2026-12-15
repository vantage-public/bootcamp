import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { observer, useRecord } from "@vantage-ui/client/react";
import { toast } from "sonner";
import { MoreHorizontal, Pencil, Pin, PinOff, Trash2 } from "lucide-react";
import type { Messages } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { useProject } from "@/lib/project";
import { useMe } from "@/lib/session";
import { usePeople, personOrName } from "@/lib/people";
import { errorText, runAction } from "@/lib/actions";
import { formatStamp } from "@/lib/format";
import { paths } from "@/lib/paths";
import { fullId } from "@/lib/utils";
import { PageCard } from "@/components/PageCard";
import { EmptyState, Loading } from "@/components/EmptyState";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/ui/button";
import { RichTextView } from "@/components/RichTextView";
import { Comments } from "@/components/Comments";
import { Boosts } from "@/components/Boosts";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { BookmarkButton } from "@/components/BookmarkButton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { CategoryLabel, ClientsSeeIt, canManage } from "./parts";

/** One message: /projects/:p/messages/:messageKey. */
export const MessagePage = observer(function MessagePage() {
  const { messageKey } = useParams();
  const id = fullId("message", messageKey);
  const db = useDb();
  const { projectId, project } = useProject();
  const ref = useMemo(() => db.messages.ref(id), [db, id]);
  const { value: message, status } = useRecord(ref);
  const crumbs = [
    { label: project?.name, to: paths.project(projectId) },
    { label: "Message Board", to: paths.messages(projectId) },
  ];
  if (status === "missing" || status === "error") {
    return (
      <PageCard crumbs={crumbs}>
        <EmptyState title="This message isn't available">It may have been deleted.</EmptyState>
      </PageCard>
    );
  }
  if (!message) {
    return (
      <PageCard crumbs={crumbs}>
        <Loading />
      </PageCard>
    );
  }
  return <MessageDetail message={message} crumbs={crumbs} />;
});

const MessageDetail = observer(function MessageDetail({ message, crumbs }: { message: Messages; crumbs: { label: string | null | undefined; to?: string }[] }) {
  const navigate = useNavigate();
  const me = useMe();
  const { projectId, role, isTeam } = useProject();
  const { byId } = usePeople();
  const [confirm, setConfirm] = useState(false);
  const author = personOrName(byId, message.author.id, message["author.name"]);
  const mine = canManage(message.author.id, me.id, role);

  async function togglePin() {
    const r = await message.patch({ pinned: !message.pinned });
    if (!r.ok) toast.error(errorText(r.error));
    else toast.success(message.pinned ? "Pinned to the top of the board" : "Unpinned");
  }

  return (
    <PageCard
      crumbs={crumbs}
      actions={
        <>
        <BookmarkButton kind="message" item={message.id} title={message.subject} />
        {mine && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Message options">
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link to={paths.editMessage(projectId, message.id)}>
                  <Pencil /> Edit
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void togglePin()}>{message.pinned ? <><PinOff /> Unpin</> : <><Pin /> Pin to the top</>}</DropdownMenuItem>
              <DropdownMenuItem destructive onSelect={() => setConfirm(true)}>
                <Trash2 /> Delete message…
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        </>
      }
    >
      <article className="mx-auto max-w-3xl">
        <header className="text-center">
          <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <CategoryLabel message={message} />
            {message.pinned && (
              <span className="inline-flex items-center gap-1">
                <Pin className="size-3.5" /> Pinned
              </span>
            )}
            {isTeam && message.client_visible && <ClientsSeeIt />}
          </p>
          <h1 className="mt-1 text-3xl font-bold leading-tight tracking-tight">{message.subject}</h1>
          <div className="mt-3 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Avatar person={author} size="sm" />
            <span>
              Posted by <span className="font-medium text-foreground">{author?.name ?? "someone"}</span> on {formatStamp(message.created_at)}
            </span>
          </div>
        </header>

        <div className="mt-8 border-t pt-6 text-[15px]">
          {message.body ? <RichTextView html={message.body} className="text-[15px]" /> : <p className="text-muted-foreground">This message has no text.</p>}
        </div>

        <div className="mt-6">
          <Boosts target={{ message: message.id }} />
        </div>

        <Comments kind="message" item={message.id} />
      </article>

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Delete this message?"
        description="It's deleted for everyone, with its comments and boosts. This can't be undone."
        confirmLabel="Delete message"
        onConfirm={async () => {
          const r = await runAction("delete_message", { message: message.id });
          if (!r.ok) return r.error;
          toast.success("Message deleted");
          navigate(paths.messages(projectId));
        }}
      />
    </PageCard>
  );
});
