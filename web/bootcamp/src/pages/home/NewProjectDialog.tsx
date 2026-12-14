import { useState } from "react";
import { useNavigate } from "react-router";
import { Plus } from "lucide-react";
import { runAction } from "@/lib/actions";
import { paths } from "@/lib/paths";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

/** "New project": name and description, through the create_project action, then opens it. */
export function NewProjectDialog() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus /> New project
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Start a new project</DialogTitle>
        </DialogHeader>
        <form
          className="flex flex-col gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError(null);
            const r = await runAction("create_project", { name, ...(description.trim() ? { description: description.trim() } : {}) });
            setBusy(false);
            if (!r.ok) return setError(r.error);
            setOpen(false);
            setName("");
            setDescription("");
            navigate(paths.project(r.value.project));
          }}
        >
          <div className="flex flex-col gap-1">
            <Label htmlFor="project-name">Name</Label>
            <Input id="project-name" autoFocus required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Office move" />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="project-description">Description (optional)</Label>
            <Textarea id="project-description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What's it for?" rows={3} />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !name.trim()}>
              {busy ? "Creating…" : "Create project"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
