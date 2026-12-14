import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { observer, useRecord } from "@vantage-ui/client/react";
import { toast } from "sonner";
import type { Messages } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { useProject } from "@/lib/project";
import { useMe } from "@/lib/session";
import { errorText, runAction } from "@/lib/actions";
import { paths } from "@/lib/paths";
import { cn, fullId, isBlankHtml } from "@/lib/utils";
import { PageCard } from "@/components/PageCard";
import { EmptyState, ErrorNote, Loading } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { RichTextEditor } from "@/components/RichTextEditor";
import { canManage, useCategories } from "./parts";

/** /messages/new and /messages/:messageKey/edit. */
export const MessageFormPage = observer(function MessageFormPage() {
  const { messageKey } = useParams();
  const db = useDb();
  const { projectId, project } = useProject();
  const id = messageKey ? fullId("message", messageKey) : "";
  const ref = useMemo(() => (id ? db.messages.ref(id) : null), [db, id]);
  const crumbs = [
    { label: project?.name, to: paths.project(projectId) },
    { label: "Message Board", to: paths.messages(projectId) },
  ];
  if (!ref) {
    return (
      <PageCard crumbs={crumbs}>
        <MessageForm />
      </PageCard>
    );
  }
  return <EditLoader messageRef={ref} crumbs={crumbs} />;
});

const EditLoader = observer(function EditLoader({ messageRef, crumbs }: { messageRef: ReturnType<ReturnType<typeof useDb>["messages"]["ref"]>; crumbs: { label: string | null | undefined; to?: string }[] }) {
  const { value: message, status } = useRecord(messageRef);
  if (status === "missing" || status === "error") {
    return (
      <PageCard crumbs={crumbs}>
        <EmptyState title="This message isn't available">It may have been deleted.</EmptyState>
      </PageCard>
    );
  }
  return <PageCard crumbs={crumbs}>{message ? <MessageForm message={message} /> : <Loading />}</PageCard>;
});

const MessageForm = observer(function MessageForm({ message }: { message?: Messages }) {
  const navigate = useNavigate();
  const me = useMe();
  const { projectId, isClient, role } = useProject();
  const categories = useCategories();
  const [subject, setSubject] = useState(message?.subject ?? "");
  const [category, setCategory] = useState<string | null>(message?.category.id ?? null);
  const [body, setBody] = useState(message?.body ?? "");
  const [clientVisible, setClientVisible] = useState(message ? !!message.client_visible : isClient);
  const [pinned, setPinned] = useState(!!message?.pinned);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (message && !canManage(message.author.id, me.id, role)) {
    return <EmptyState title="Only its author can edit this message">Ask them, or a project owner, to make the change.</EmptyState>;
  }

  async function save() {
    const s = subject.trim();
    if (!s || busy) return;
    setBusy(true);
    setError(null);
    const html = isBlankHtml(body) ? "" : body;
    if (!message) {
      const r = await runAction("post_message", { project: projectId, subject: s, body: html, category: category ?? "", client_visible: isClient ? true : clientVisible, pinned });
      setBusy(false);
      if (!r.ok) return setError(r.error);
      navigate(paths.message(projectId, (r.value as { message: string }).message));
      return;
    }
    // A patch can't clear an optional SurrealDB field (null is refused, FEEDBACK.md): an empty
    // body is written as "", and a category can be changed but not removed (no "None" chip).
    const r = await message.patch({ subject: s, body: html, ...(category ? { category } : {}), pinned });
    if (!r.ok) {
      setBusy(false);
      return setError(errorText(r.error));
    }
    // Visibility goes through the action: the comments, boosts and activity follow it.
    if (!isClient && clientVisible !== !!message.client_visible) {
      const v = await runAction("set_client_visible", { kind: "message", id: message.id, visible: clientVisible });
      if (!v.ok) {
        setBusy(false);
        return setError(v.error);
      }
    }
    setBusy(false);
    toast.success("Message saved");
    navigate(paths.message(projectId, message.id));
  }

  return (
    <form
      className="mx-auto flex max-w-3xl flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <h1 className="sr-only">{message ? "Edit message" : "New message"}</h1>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Category">
        <span className="mr-1 self-center text-sm text-muted-foreground">Category</span>
        {!message?.category.id && (
          <CategoryChip on={category === null} onClick={() => setCategory(null)}>
            None
          </CategoryChip>
        )}
        {categories.items.map((c) => (
          <CategoryChip key={c.id} on={category === c.id} onClick={() => setCategory(c.id)}>
            {c.emoji && <span aria-hidden>{c.emoji}</span>} {c.name}
          </CategoryChip>
        ))}
      </div>
      <input
        autoFocus={!message}
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        placeholder="Type a subject…"
        aria-label="Subject"
        maxLength={200}
        className="w-full border-b bg-transparent pb-2 text-3xl font-bold tracking-tight placeholder:text-muted-foreground/60 focus:border-ring focus:outline-none"
      />
      <RichTextEditor value={body} onChange={setBody} placeholder="Write away…" className="[&_.ProseMirror]:min-h-48" />
      <div className="flex flex-col gap-2 text-sm">
        {!isClient && (
          <label className="flex items-center gap-2">
            <Checkbox checked={clientVisible} onCheckedChange={(v) => setClientVisible(v === true)} />
            Visible to clients
            <span className="text-muted-foreground">— {clientVisible ? "clients on this project can read it and its comments" : "only the team sees it"}</span>
          </label>
        )}
        <label className="flex items-center gap-2">
          <Checkbox checked={pinned} onCheckedChange={(v) => setPinned(v === true)} />
          Pin it to the top of the board
        </label>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="flex gap-2">
        <Button type="submit" disabled={busy || !subject.trim()}>
          {busy ? "Saving…" : message ? "Save changes" : "Post this message"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => navigate(message ? paths.message(projectId, message.id) : paths.messages(projectId))}>
          Cancel
        </Button>
      </div>
    </form>
  );
});

function CategoryChip({ on, onClick, children }: { on: boolean; onClick(): void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onClick}
      className={cn("inline-flex h-7 items-center gap-1 rounded-full border px-3 text-[13px]", on ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent")}
    >
      {children}
    </button>
  );
}
