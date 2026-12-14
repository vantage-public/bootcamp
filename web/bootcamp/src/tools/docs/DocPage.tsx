import { useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { observer, useRecord } from "@vantage-ui/client/react";
import { toast } from "sonner";
import { Eye, Pencil } from "lucide-react";
import type { Docs } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { useProject } from "@/lib/project";
import { usePeople, personOrName } from "@/lib/people";
import { errorText, runAction } from "@/lib/actions";
import { formatStamp } from "@/lib/format";
import { paths } from "@/lib/paths";
import { fullId, isBlankHtml } from "@/lib/utils";
import { PageCard } from "@/components/PageCard";
import { EmptyState, Loading } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { RichTextEditor } from "@/components/RichTextEditor";
import { RichTextView } from "@/components/RichTextView";
import { Comments } from "@/components/Comments";
import { Boosts } from "@/components/Boosts";
import { Avatar } from "@/components/Avatar";
import { docsPaths, useFolderTree } from "./data";
import { ItemActions } from "./ItemActions";
import { BookmarkButton } from "@/components/BookmarkButton";

type Tree = ReturnType<typeof useFolderTree>;

function folderCrumbs(projectId: string, projectName: string | null | undefined, tree: Tree, folder: string | null | undefined) {
  return [{ label: projectName, to: paths.project(projectId) }, ...tree.chain(folder).map((f) => ({ label: f.title, to: docsPaths.folder(projectId, f.id, tree.root?.id) }))];
}

/** One doc: /projects/:p/docs/docs/:docKey. */
export const DocPage = observer(function DocPage() {
  const { docKey } = useParams();
  const docId = fullId("doc", docKey);
  const db = useDb();
  const { projectId, project } = useProject();
  const tree = useFolderTree(projectId);
  const ref = useMemo(() => db.docs.ref(docId), [db, docId]);
  const { value: doc, status } = useRecord(ref);
  const crumbs = folderCrumbs(projectId, project?.name, tree, doc?.folder.id ?? tree.root?.id);
  if (status === "missing" || status === "error") {
    return (
      <PageCard crumbs={crumbs.slice(0, 2)}>
        <EmptyState title="This doc isn't available">It may have been deleted, or it isn't shared with you.</EmptyState>
      </PageCard>
    );
  }
  if (!doc) {
    return (
      <PageCard crumbs={crumbs}>
        <Loading />
      </PageCard>
    );
  }
  return <DocDetail doc={doc} crumbs={crumbs} tree={tree} />;
});

const DocDetail = observer(function DocDetail({ doc, crumbs, tree }: { doc: Docs; crumbs: { label: string | null | undefined; to?: string }[]; tree: Tree }) {
  const navigate = useNavigate();
  const { projectId, role } = useProject();
  const team = role === "owner" || role === "member";
  const { byId } = usePeople();
  const author = personOrName(byId, doc.author.id, doc["author.name"]);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!title.trim()) return;
    setBusy(true);
    const r = await doc.patch({ title: title.trim(), body: isBlankHtml(body) ? "" : body, updated_at: new Date().toISOString() });
    setBusy(false);
    if (!r.ok) return toast.error(errorText(r.error));
    setEditing(false);
  }

  return (
    <PageCard crumbs={crumbs} actions={
        <>
          <BookmarkButton kind="doc" item={doc.id} title={doc.title} />
          {team && <ItemActions item={{ kind: "doc", row: doc }} tree={tree} onDeleted={() => navigate(docsPaths.folder(projectId, doc.folder.id ?? "", tree.root?.id))} />}
        </>
      }>
      <article className="mx-auto max-w-3xl">
        {editing ? (
          <div className="flex flex-col gap-3">
            <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} className="h-11 text-2xl font-bold" aria-label="Title" />
            <RichTextEditor value={body} onChange={setBody} placeholder="Write the doc…" className="min-h-64" onSubmit={() => void save()} />
            <div className="flex gap-2">
              <Button onClick={() => void save()} disabled={busy || !title.trim()}>
                {busy ? "Saving…" : "Save changes"}
              </Button>
              <Button variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-start gap-3">
              <h1 className="flex-1 text-3xl font-bold leading-tight tracking-tight">{doc.title}</h1>
              {team && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setTitle(doc.title ?? "");
                    setBody(doc.body ?? "");
                    setEditing(true);
                  }}
                >
                  <Pencil /> Edit
                </Button>
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <Avatar person={author} size="sm" />
              <span>
                {author?.name ?? "Someone"}
                {doc.created_at && ` · ${formatStamp(doc.created_at)}`}
                {doc.updated_at && doc.created_at && Date.parse(doc.updated_at) - Date.parse(doc.created_at) > 60_000 && ` · edited ${formatStamp(doc.updated_at)}`}
              </span>
              {team && doc.client_visible && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] text-amber-900">
                  <Eye className="size-3" /> Visible to clients
                </span>
              )}
            </div>
            <div className="mt-6">{isBlankHtml(doc.body) ? <p className="text-muted-foreground">This doc is empty.</p> : <RichTextView html={doc.body} className="text-[15px]" />}</div>
          </>
        )}
        <div className="mt-8">
          <Boosts target={{ doc: doc.id }} />
        </div>
        <Comments kind="doc" item={doc.id} />
      </article>
    </PageCard>
  );
});

/** /projects/:p/docs/new?folder=<key>: write a new doc. */
export const NewDocPage = observer(function NewDocPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { projectId, project, role } = useProject();
  const team = role === "owner" || role === "member";
  const tree = useFolderTree(projectId);
  const folderId = params.get("folder") ? fullId("folder", params.get("folder")!) : (tree.root?.id ?? "");
  const folder = tree.byId.get(folderId);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const crumbs = folderCrumbs(projectId, project?.name, tree, folderId);

  async function save() {
    if (!title.trim() || busy) return;
    setBusy(true);
    setError(null);
    const r = await runAction("add_doc", { folder: folderId, title: title.trim(), ...(isBlankHtml(body) ? {} : { body }), client_visible: visible });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    navigate(docsPaths.doc(projectId, (r.value as { doc: string }).doc), { replace: true });
  }

  if (!team) {
    return (
      <PageCard crumbs={crumbs}>
        <EmptyState title="Docs are written by the project's team" />
      </PageCard>
    );
  }

  return (
    <PageCard crumbs={crumbs}>
      <div className="mx-auto flex max-w-3xl flex-col gap-3">
        <p className="text-sm text-muted-foreground">New doc in {folder?.title ?? "Docs & Files"}</p>
        <Input autoFocus placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} className="h-11 text-2xl font-bold" aria-label="Title" />
        <RichTextEditor value={body} onChange={setBody} placeholder="Write the doc…" className="min-h-64" onSubmit={() => void save()} />
        <label className="inline-flex items-center gap-2 text-sm">
          <Checkbox checked={visible} onCheckedChange={(v) => setVisible(v === true)} /> Clients can see this doc
        </label>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <Button onClick={() => void save()} disabled={busy || !title.trim()}>
            {busy ? "Saving…" : "Save the doc"}
          </Button>
          <Button variant="ghost" onClick={() => navigate(-1)}>
            Cancel
          </Button>
        </div>
      </div>
    </PageCard>
  );
});
