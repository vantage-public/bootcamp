import { useEffect, useRef, useState, type DragEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { observer, useCollection } from "@vantage-ui/client/react";
import { toast } from "sonner";
import { ChevronDown, FileText, FolderPlus, LayoutGrid, List, Plus, Search, Upload as UploadIcon, X } from "lucide-react";
import { useDb } from "@/lib/db";
import { useProject } from "@/lib/project";
import { errorText, runAction } from "@/lib/actions";
import { paths } from "@/lib/paths";
import { cn, fullId } from "@/lib/utils";
import { PageCard, PageTitle } from "@/components/PageCard";
import { EmptyState, Loading } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoveFromBasecamp } from "@/components/MoveFromBasecamp";
import { ensureMediaCookie } from "@/lib/mediaCookie";
import { SORTS, docsPaths, uploadFile, useFolderTree, type SortKey, type UploadProgress } from "./data";
import { ItemRow, ItemTile } from "./Items";
import { ItemActions, type DocsItem } from "./ItemActions";

type Show = "all" | "docs" | "files" | "images";
const SHOWS: { key: Show; label: string }[] = [
  { key: "all", label: "Everything" },
  { key: "docs", label: "Docs" },
  { key: "files", label: "Files" },
  { key: "images", label: "Images" },
];
const VIEW_KEY = "bootcamp.docs.view";

/**
 * A Docs & Files folder: its folders, docs and files, as tiles or rows. Three queries for the
 * contents (folders, docs, files of this folder; narrowed, filtered and sorted on the server)
 * plus the project's folder tree for the breadcrumbs and the move picker. Drop files anywhere
 * on the page, or pick them, to upload into this folder.
 */
export const FolderPage = observer(function FolderPage() {
  const { folderKey } = useParams();
  const { projectId, project } = useProject();
  const tree = useFolderTree(projectId);
  const folderId = folderKey ? fullId("folder", folderKey) : (tree.root?.id ?? "");
  // The root's id comes with the folder tree: open the contents only once it is known.
  if (!folderId) {
    return (
      <PageCard crumbs={[{ label: project?.name, to: paths.project(projectId) }]} width="wide">
        {tree.loading ? <Loading /> : <EmptyState title="This project has no Docs & Files folder" />}
      </PageCard>
    );
  }
  return <FolderView key={folderId} folderId={folderId} folderKey={folderKey} tree={tree} />;
});

const FolderView = observer(function FolderView({ folderId, folderKey, tree }: { folderId: string; folderKey: string | undefined; tree: ReturnType<typeof useFolderTree> }) {
  const db = useDb();
  const navigate = useNavigate();
  const { projectId, project, role } = useProject();
  const team = role === "owner" || role === "member";
  const folder = tree.byId.get(folderId);
  const [view, setView] = useState<"grid" | "list">(() => (localStorage.getItem(VIEW_KEY) === "list" ? "list" : "grid"));
  const [sort, setSort] = useState<SortKey>("manual");
  const [show, setShow] = useState<Show>("all");
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [newFolder, setNewFolder] = useState(false);
  const [uploads, setUploads] = useState<UploadProgress[]>([]);
  const [hideNew, setHideNew] = useState(true);
  const [dragOver, setDragOver] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void ensureMediaCookie();
  }, []);
  useEffect(() => {
    const t = setTimeout(() => setQuery(filter.trim()), 250);
    return () => clearTimeout(t);
  }, [filter]);
  useEffect(() => localStorage.setItem(VIEW_KEY, view), [view]);

  const like = query ? { like: query } : undefined;
  const dir = sort === "newest" ? "desc" : "asc";
  const key = (name: string) => (sort === "manual" ? "position" : sort === "newest" ? "created_at" : name);
  const id = folderId;
  const subWhere: Record<string, unknown> = { parent: id, ...(like ? { title: like } : {}) };
  const docWhere: Record<string, unknown> = { folder: id, ...(like ? { title: like } : {}) };
  const fileWhere: Record<string, unknown> = { folder: id, ...(like ? { filename: like } : {}), ...(show === "images" ? { content_type: { like: "image/" } } : {}) };
  const subs = useCollection(db.folders.where(subWhere).sort(key("title"), dir));
  const docs = useCollection(db.docs.where(docWhere).sort(key("title"), dir));
  const files = useCollection(db.uploads.where(fileWhere).sort(key("filename"), dir));

  const items: DocsItem[] = [
    ...(show === "all" ? subs.items.map((row) => ({ kind: "folder" as const, row })) : []),
    ...(show === "all" || show === "docs" ? docs.items.map((row) => ({ kind: "doc" as const, row })) : []),
    ...(show === "all" || show === "files" || show === "images" ? files.items.map((row) => ({ kind: "upload" as const, row })) : []),
  ];
  const chain = tree.chain(folderId);
  const crumbs = [{ label: project?.name, to: paths.project(projectId) }, ...chain.slice(0, -1).map((f) => ({ label: f.title, to: docsPaths.folder(projectId, f.id, tree.root?.id) }))];
  const isRoot = !!folder && !folder.parent.id;
  const loading = tree.loading || (subs.loadState === "loading" && docs.loadState === "loading");

  async function addFolder(title: string, clientVisible: boolean) {
    const last = subs.items[subs.items.length - 1];
    // The server stamps the project from the parent; "Visible to clients" goes through
    // set_client_visible (the folders entity doesn't take either column from a client).
    const r = await db.folders.create({ parent: folderId, title, position: (last?.position ?? 0) + 1 });
    if (!r.ok) {
      toast.error(errorText(r.error));
      return false;
    }
    if (clientVisible) {
      const id = (r.value as { id?: string } | undefined)?.id;
      const v = id ? await runAction("set_client_visible", { kind: "folder", id, visible: true }) : null;
      if (!v) toast.error("The folder was made but is still hidden from clients");
      else if (!v.ok) toast.error(v.error);
    }
    return true;
  }

  async function upload(list: FileList | File[]) {
    const all = Array.from(list);
    if (!all.length || !folderId) return;
    const batch = all.map((f, i) => ({ key: `${Date.now()}-${i}-${f.name}`, name: f.name, progress: 0 }));
    setUploads((u) => [...u, ...batch]);
    for (let i = 0; i < all.length; i++) {
      const k = batch[i]!.key;
      const set = (p: Partial<UploadProgress>) => setUploads((u) => u.map((x) => (x.key === k ? { ...x, ...p } : x)));
      const r = await uploadFile(all[i]!, folderId, !team || !hideNew ? true : false, (p) => set({ progress: p }));
      if (r.ok) set({ progress: 1, done: true });
      else set({ error: r.error });
    }
    // Finished rows leave the list after a moment; failures stay until dismissed.
    setTimeout(() => setUploads((u) => u.filter((x) => !x.done)), 2500);
  }

  function onDrop(e: DragEvent) {
    if (!e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    setDragOver(false);
    if (team) void upload(e.dataTransfer.files);
  }

  if (!tree.loading && folderKey && !folder) {
    return (
      <PageCard crumbs={[crumbs[0]!, { label: "Docs & Files", to: docsPaths.root(projectId) }]}>
        <EmptyState title="This folder isn't available">It may have been deleted, or it isn't shared with you.</EmptyState>
      </PageCard>
    );
  }

  return (
    <PageCard
      crumbs={crumbs}
      width="wide"
      actions={team && folder && !isRoot ? <ItemActions item={{ kind: "folder", row: folder }} tree={tree} onDeleted={() => navigate(docsPaths.folder(projectId, folder.parent.id ?? "", tree.root?.id))} /> : undefined}
    >
      <div
        onDragOver={(e) => {
          if (team && e.dataTransfer.types.includes("Files")) {
            e.preventDefault();
            setDragOver(true);
          }
        }}
        onDragLeave={(e) => {
          if (e.currentTarget === e.target) setDragOver(false);
        }}
        onDrop={onDrop}
        className={cn("relative min-h-[28rem] rounded-lg", dragOver && "outline-2 outline-dashed outline-primary/60 outline-offset-4")}
      >
        <PageTitle title={isRoot || !folder ? "Docs & Files" : folder.title}>
          {team && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm">
                  <Plus /> New… <ChevronDown className="opacity-70" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem onSelect={() => navigate(docsPaths.newDoc(projectId, folderId))}>
                  <FileText className="size-4" /> Doc
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => picker.current?.click()}>
                  <UploadIcon className="size-4" /> Upload files
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setNewFolder(true)}>
                  <FolderPlus className="size-4" /> Folder
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          <div className="inline-flex rounded-md border bg-card p-0.5 shadow-xs" role="tablist" aria-label="Show">
            {SHOWS.map((s) => (
              <button key={s.key} type="button" role="tab" aria-selected={show === s.key} onClick={() => setShow(s.key)} className={cn("rounded px-2 py-0.5 text-[13px]", show === s.key ? "bg-secondary font-medium" : "text-muted-foreground hover:text-foreground")}>
                {s.label}
              </button>
            ))}
          </div>
          <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="h-8 rounded-md border bg-card px-2 text-[13px] shadow-xs">
            {SORTS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter by name…" aria-label="Filter by name" className="h-8 w-44 rounded-md border bg-card pl-7 pr-2 text-sm shadow-xs focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20" />
          </div>
          <div className="inline-flex rounded-md border bg-card p-0.5 shadow-xs">
            <button type="button" aria-label="Show as tiles" aria-pressed={view === "grid"} onClick={() => setView("grid")} className={cn("rounded p-1", view === "grid" ? "bg-secondary" : "text-muted-foreground")}>
              <LayoutGrid className="size-4" />
            </button>
            <button type="button" aria-label="Show as a list" aria-pressed={view === "list"} onClick={() => setView("list")} className={cn("rounded p-1", view === "list" ? "bg-secondary" : "text-muted-foreground")}>
              <List className="size-4" />
            </button>
          </div>
          <MoveFromBasecamp tools={["folder", "doc", "upload"]} />
        </PageTitle>

        {team && (
          <div className="-mt-3 mb-4 flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <label className="inline-flex items-center gap-1.5">
              <Checkbox checked={!hideNew} onCheckedChange={(v) => setHideNew(v !== true)} /> Clients can see the files I upload here
            </label>
            <span aria-hidden>·</span>
            <span>Drop files anywhere on this page to upload them.</span>
          </div>
        )}
        <input
          ref={picker}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files) void upload(e.target.files);
            e.target.value = "";
          }}
        />

        {uploads.length > 0 && (
          <ul className="mx-auto mb-4 flex max-w-xl flex-col gap-1.5 rounded-md border bg-muted/30 p-2.5" aria-label="Uploads">
            {uploads.map((u) => (
              <li key={u.key} className="flex items-center gap-2 text-sm">
                <UploadIcon className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate">{u.name}</span>
                {u.error ? (
                  <>
                    <span className="text-xs text-destructive">{u.error}</span>
                    <button type="button" aria-label="Dismiss" onClick={() => setUploads((x) => x.filter((y) => y.key !== u.key))} className="rounded p-0.5 hover:bg-accent">
                      <X className="size-3.5" />
                    </button>
                  </>
                ) : (
                  <span className="h-1.5 w-28 overflow-hidden rounded-full bg-secondary">
                    <span className="block h-full bg-primary transition-all" style={{ width: `${Math.round(u.progress * 100)}%` }} />
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}

        {[subs.error, docs.error, files.error].filter(Boolean).map((e) => (
          <p key={e} className="mb-3 text-center text-sm text-destructive">
            {e}
          </p>
        ))}

        {loading ? (
          <Loading />
        ) : items.length === 0 ? (
          query ? (
            <EmptyState icon={Search} title="Nothing matches">
              Nothing in this folder is named like “{query}”.
            </EmptyState>
          ) : (
            <EmptyState icon={FileText} title={show === "all" ? "This folder is empty" : `No ${SHOWS.find((s) => s.key === show)?.label.toLowerCase()} here`} action={team && show === "all" && <Button onClick={() => picker.current?.click()}><UploadIcon /> Upload files</Button>}>
              {team ? "Write a doc, make a folder, or drop files here." : "Nothing here has been shared with you yet."}
            </EmptyState>
          )
        ) : view === "grid" ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((it) => (
              <ItemTile key={it.row.id} item={it} projectId={projectId} tree={tree} team={team} />
            ))}
          </div>
        ) : (
          <ul className="divide-y rounded-md border">
            {items.map((it) => (
              <ItemRow key={it.row.id} item={it} projectId={projectId} tree={tree} team={team} />
            ))}
          </ul>
        )}

        {!isRoot && folder?.parent.id && (
          <p className="mt-6 text-center text-sm">
            <Link to={docsPaths.folder(projectId, folder.parent.id, tree.root?.id)} className="text-primary hover:underline">
              Back to {tree.byId.get(folder.parent.id)?.title ?? "the folder above"}
            </Link>
          </p>
        )}
      </div>

      <NewFolderDialog open={newFolder} onOpenChange={setNewFolder} onAdd={addFolder} />
    </PageCard>
  );
});

function NewFolderDialog({ open, onOpenChange, onAdd }: { open: boolean; onOpenChange(v: boolean): void; onAdd(title: string, clientVisible: boolean): Promise<boolean> }) {
  const [title, setTitle] = useState("");
  const [visible, setVisible] = useState(false);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>New folder</DialogTitle>
        <form
          className="flex flex-col gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (title.trim() && (await onAdd(title.trim(), visible))) {
              setTitle("");
              setVisible(false);
              onOpenChange(false);
            }
          }}
        >
          <Input autoFocus placeholder="Name the folder…" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Folder name" />
          <label className="inline-flex items-center gap-2 text-sm">
            <Checkbox checked={visible} onCheckedChange={(v) => setVisible(v === true)} /> Clients can see this folder
          </label>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!title.trim()}>
              Make folder
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
