// Link a project to its Basecamp twin, or unlink it. Owners only (link_basecamp_project refuses
// anyone else); opened from the project page's ⋯ menu.
import { useEffect, useState } from "react";
import { observer } from "@vantage-ui/client/react";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { useProject } from "@/lib/project";
import { runAction, type BasecampProject } from "@/lib/actions";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ErrorNote, Loading } from "@/components/EmptyState";
import { ConfirmDialog } from "@/components/ConfirmDialog";

export const LinkBasecampDialog = observer(function LinkBasecampDialog({ open, onOpenChange }: { open: boolean; onOpenChange(v: boolean): void }) {
  const { projectId, project } = useProject();
  const [projects, setProjects] = useState<BasecampProject[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setProjects(null);
    setError(null);
    setPicked(null);
    void runAction("basecamp_projects", {}).then((r) => {
      if (r.ok) setProjects(r.value.projects);
      else setError(r.error);
    });
  }, [open]);

  async function link() {
    if (picked == null) return;
    setBusy(true);
    const r = await runAction("link_basecamp_project", { project: projectId, basecamp_project_id: picked });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    toast.success(`Linked to “${r.value.name ?? "the Basecamp project"}”`);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Link {project?.name ?? "this project"} to Basecamp</DialogTitle>
          <DialogDescription>Pick the Basecamp project this one replaces. Its tool pages then offer “Move from Basecamp”.</DialogDescription>
        </DialogHeader>
        {error && <ErrorNote>{error}</ErrorNote>}
        {projects === null ? (
          !error && <Loading label="Reading Basecamp…" />
        ) : projects.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">The Basecamp account has no projects.</p>
        ) : (
          <ul className="max-h-[50vh] divide-y overflow-y-auto rounded-md border">
            {projects.map((p) => {
              const taken = !!p.linked_project && p.linked_project !== projectId;
              const here = p.linked_project === projectId;
              return (
                <li key={p.id}>
                  <label className={cn("flex cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-accent/50", (taken || here) && "cursor-default opacity-60 hover:bg-transparent")}>
                    <input type="radio" name="bc-project" className="mt-1" disabled={taken || here} checked={picked === p.id} onChange={() => setPicked(p.id)} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{p.name}</span>
                      {p.description && <span className="line-clamp-1 block text-xs text-muted-foreground">{p.description}</span>}
                      {here && <span className="block text-xs text-muted-foreground">Linked to this project</span>}
                      {taken && <span className="block text-xs text-muted-foreground">Linked to {p.linked_project_name ?? "another project"}</span>}
                    </span>
                    {p.url && (
                      <a href={p.url} target="_blank" rel="noreferrer" className="mt-0.5 text-muted-foreground hover:text-foreground" aria-label="Open in Basecamp">
                        <ExternalLink className="size-3.5" />
                      </a>
                    )}
                  </label>
                </li>
              );
            })}
          </ul>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={picked == null || busy} onClick={() => void link()}>
            {busy ? "Linking…" : "Link"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
});

export function UnlinkBasecampDialog({ open, onOpenChange }: { open: boolean; onOpenChange(v: boolean): void }) {
  const { projectId } = useProject();
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Unlink from Basecamp?"
      description="What was already moved stays here. The tool pages stop offering “Move from Basecamp” until you link a project again."
      confirmLabel="Unlink"
      onConfirm={async () => {
        const r = await runAction("link_basecamp_project", { project: projectId, basecamp_project_id: 0 });
        if (!r.ok) return r.error;
        toast.success("Unlinked from Basecamp");
      }}
    />
  );
}
