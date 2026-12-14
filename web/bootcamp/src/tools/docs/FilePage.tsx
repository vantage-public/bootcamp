import { useEffect, useMemo } from "react";
import { useNavigate, useParams } from "react-router";
import { observer, useRecord } from "@vantage-ui/client/react";
import { Download, Eye } from "lucide-react";
import type { Uploads } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { useProject } from "@/lib/project";
import { usePeople, personOrName } from "@/lib/people";
import { formatStamp } from "@/lib/format";
import { paths } from "@/lib/paths";
import { fullId } from "@/lib/utils";
import { PageCard } from "@/components/PageCard";
import { EmptyState, Loading } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Comments } from "@/components/Comments";
import { Boosts } from "@/components/Boosts";
import { Avatar } from "@/components/Avatar";
import { ensureMediaCookie } from "@/lib/mediaCookie";
import { docsPaths, extension, fileUrl, formatSize, isImage, useFolderTree } from "./data";
import { ItemActions } from "./ItemActions";
import { BookmarkButton } from "@/components/BookmarkButton";
import { FileImage } from "./Items";

type Tree = ReturnType<typeof useFolderTree>;

/** One file: /projects/:p/docs/files/:uploadKey — a preview for images, download, comments. */
export const FilePage = observer(function FilePage() {
  const { uploadKey } = useParams();
  const uploadId = fullId("upload", uploadKey);
  const db = useDb();
  const { projectId, project } = useProject();
  const tree = useFolderTree(projectId);
  const ref = useMemo(() => db.uploads.ref(uploadId), [db, uploadId]);
  const { value: upload, status } = useRecord(ref);
  useEffect(() => {
    void ensureMediaCookie();
  }, []);
  const crumbs = [{ label: project?.name, to: paths.project(projectId) }, ...tree.chain(upload?.folder.id ?? tree.root?.id).map((f) => ({ label: f.title, to: docsPaths.folder(projectId, f.id, tree.root?.id) }))];
  if (status === "missing" || status === "error") {
    return (
      <PageCard crumbs={crumbs.slice(0, 2)}>
        <EmptyState title="This file isn't available">It may have been deleted, or it isn't shared with you.</EmptyState>
      </PageCard>
    );
  }
  if (!upload) {
    return (
      <PageCard crumbs={crumbs}>
        <Loading />
      </PageCard>
    );
  }
  return <FileDetail upload={upload} crumbs={crumbs} tree={tree} />;
});

const FileDetail = observer(function FileDetail({ upload, crumbs, tree }: { upload: Uploads; crumbs: { label: string | null | undefined; to?: string }[]; tree: Tree }) {
  const navigate = useNavigate();
  const { projectId, role } = useProject();
  const team = role === "owner" || role === "member";
  const { byId } = usePeople();
  const by = personOrName(byId, upload.uploaded_by.id, upload["uploaded_by.name"]);
  const image = isImage(upload.content_type);
  return (
    <PageCard crumbs={crumbs} actions={
        <>
          <BookmarkButton kind="upload" item={upload.id} title={upload.filename} />
          {team && <ItemActions item={{ kind: "upload", row: upload }} tree={tree} onDeleted={() => navigate(docsPaths.folder(projectId, upload.folder.id ?? "", tree.root?.id))} />}
        </>
      }>
      <div className="mx-auto max-w-3xl">
        <div className="flex justify-center rounded-lg border bg-muted/30 p-3">
          {image ? (
            <a href={fileUrl(upload.id)} target="_blank" rel="noreferrer" title="Open full size">
              <FileImage upload={upload} className="max-h-[70vh] w-auto rounded object-contain" />
            </a>
          ) : (
            <div className="flex flex-col items-center gap-2 py-10 text-muted-foreground">
              <span className="rounded-md border bg-card px-3 py-4 text-lg font-semibold tracking-wide">{extension(upload.filename)}</span>
              <span className="text-sm">No preview for this kind of file</span>
            </div>
          )}
        </div>
        <div className="mt-5 flex flex-wrap items-start gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="break-words text-2xl font-bold leading-tight">{upload.filename}</h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <Avatar person={by} size="sm" />
              <span>
                {by?.name ?? "Someone"}
                {upload.created_at && ` · ${formatStamp(upload.created_at)}`} · {formatSize(upload.size)}
              </span>
              {team && upload.client_visible && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] text-amber-900">
                  <Eye className="size-3" /> Visible to clients
                </span>
              )}
            </div>
            {upload.description && <p className="mt-2 text-sm">{upload.description}</p>}
          </div>
          <Button asChild>
            <a href={fileUrl(upload.id)} download={upload.filename ?? true}>
              <Download /> Download
            </a>
          </Button>
        </div>
        <div className="mt-6">
          <Boosts target={{ upload: upload.id }} />
        </div>
        <Comments kind="upload" item={upload.id} />
      </div>
    </PageCard>
  );
});
