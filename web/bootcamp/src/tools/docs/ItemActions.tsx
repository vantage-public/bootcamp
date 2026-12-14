import { useState, type ReactNode } from "react";
import { observer } from "@vantage-ui/client/react";
import { toast } from "sonner";
import { Folder, MoreHorizontal } from "lucide-react";
import type { Docs, Folders, Uploads } from "@/vantage.gen";
import { errorText, runAction } from "@/lib/actions";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { useFolderTree } from "./data";

export type DocsItem = { kind: "folder"; row: Folders } | { kind: "doc"; row: Docs } | { kind: "upload"; row: Uploads };

const NOUN = { folder: "folder", doc: "doc", upload: "file" } as const;

export function itemName(item: DocsItem): string {
  if (item.kind === "upload") return item.row.filename ?? "File";
  return item.row.title ?? "Untitled";
}

/**
 * The ⋯ menu of a folder, doc or file (the team's): rename, move to another folder, visible to
 * clients, delete (with a confirm; a folder with everything in it).
 */
export const ItemActions = observer(function ItemActions({ item, tree, onDeleted, trigger, className }: { item: DocsItem; tree: ReturnType<typeof useFolderTree>; onDeleted?(): void; trigger?: ReactNode; className?: string }) {
  const [renaming, setRenaming] = useState(false);
  const [moving, setMoving] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [name, setName] = useState("");
  const noun = NOUN[item.kind];
  const isRoot = item.kind === "folder" && !item.row.parent.id;
  const visible = !!item.row.client_visible;

  async function rename() {
    const v = name.trim();
    if (!v) return;
    const r = item.kind === "upload" ? await item.row.patch({ filename: v }) : item.kind === "doc" ? await item.row.patch({ title: v }) : await item.row.patch({ title: v });
    if (!r.ok) return toast.error(errorText(r.error));
    setRenaming(false);
  }

  async function moveTo(folder: string) {
    const r = item.kind === "folder" ? await item.row.patch({ parent: folder }) : item.kind === "doc" ? await item.row.patch({ folder }) : await item.row.patch({ folder });
    if (!r.ok) return toast.error(errorText(r.error));
    setMoving(false);
    toast.success(`Moved to ${tree.byId.get(folder)?.title ?? "the folder"}`);
  }

  async function setVisible(v: boolean) {
    const r = await runAction("set_client_visible", { kind: item.kind, id: item.row.id, visible: v });
    if (!r.ok) toast.error(r.error);
    else toast.success(v ? (item.kind === "folder" ? "Clients can see this folder and everything in it" : `Clients can see this ${noun}`) : item.kind === "folder" ? "Hidden from clients, with everything in it" : `Hidden from clients`);
  }

  const current = item.kind === "folder" ? item.row.parent.id : item.row.folder.id;
  const blocked = item.kind === "folder" ? tree.subtree(item.row.id) : new Set<string>();

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {trigger ?? (
            <button type="button" aria-label={`${noun} options`} className={cn("rounded-md border bg-card p-0.5 text-muted-foreground shadow-xs hover:bg-accent hover:text-foreground", className)} onClick={(e) => e.stopPropagation()}>
              <MoreHorizontal className="size-4" />
            </button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
          <DropdownMenuItem
            onSelect={() => {
              setName(itemName(item));
              setRenaming(true);
            }}
          >
            Rename…
          </DropdownMenuItem>
          {!isRoot && <DropdownMenuItem onSelect={() => setMoving(true)}>Move to…</DropdownMenuItem>}
          {!isRoot && <DropdownMenuItem onSelect={() => void setVisible(!visible)}>{visible ? "Hide from clients" : "Make visible to clients"}</DropdownMenuItem>}
          {!isRoot && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem destructive onSelect={() => setConfirm(true)}>
                Delete {noun}…
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={renaming} onOpenChange={setRenaming}>
        <DialogContent>
          <DialogTitle>Rename this {noun}</DialogTitle>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void rename();
            }}
            className="flex flex-col gap-3"
          >
            <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} aria-label="Name" />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setRenaming(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!name.trim()}>
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={moving} onOpenChange={setMoving}>
        <DialogContent>
          <DialogTitle>Move “{itemName(item)}”</DialogTitle>
          <DialogDescription>Pick the folder it goes into.</DialogDescription>
          <ul className="max-h-80 overflow-y-auto rounded-md border py-1">
            {tree.flat().map(({ folder, depth }) => {
              const disabled = blocked.has(folder.id) || folder.id === current;
              return (
                <li key={folder.id}>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => void moveTo(folder.id)}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-accent disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent"
                    style={{ paddingLeft: `${0.75 + depth * 1.1}rem` }}
                  >
                    <Folder className="size-4 text-muted-foreground" />
                    <span className="truncate">{folder.title}</span>
                    {folder.id === current && <span className="ml-auto text-xs text-muted-foreground">here now</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Delete “${itemName(item)}”?`}
        description={item.kind === "folder" ? "The folder is deleted for everyone with every doc, file and folder inside it, and their comments. This can't be undone." : `The ${noun} is deleted for everyone with its comments. This can't be undone.`}
        confirmLabel={`Delete ${noun}`}
        onConfirm={async () => {
          const r = await runAction("delete_docs_item", { kind: item.kind, id: item.row.id });
          if (!r.ok) return r.error;
          onDeleted?.();
        }}
      />
    </>
  );
});
