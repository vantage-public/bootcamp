import { useState } from "react";
import type { Todolists } from "@/vantage.gen";
import { useProject } from "@/lib/project";
import { outcome, runAction, type ActionOutcome } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { RichTextEditor } from "@/components/RichTextEditor";
import { isBlankHtml } from "@/lib/utils";

/**
 * Name, description and "clients can see it" for a to-do list: new (`list` absent, appended at
 * `position`, through add_todolist) or editing `list` (a patch; "Visible to clients" through
 * set_client_visible).
 */
export function ListForm({ projectId, list, position, onDone }: { projectId: string; list?: Todolists; position?: number; onDone(): void }) {
  const { isClient } = useProject();
  const [name, setName] = useState(list?.name ?? "");
  const [description, setDescription] = useState(list?.description ?? "");
  const [clientVisible, setClientVisible] = useState(list?.client_visible ?? false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    // A blank description is "" (SurrealDB refuses null in an optional text field).
    const desc = isBlankHtml(description) ? "" : description;
    let r: ActionOutcome<unknown>;
    if (list) {
      r = outcome(await list.patch({ name: name.trim(), description: desc }));
      // "Visible to clients" goes through set_client_visible, so its to-dos' comments and lines follow.
      if (r.ok && !isClient && clientVisible !== (list.client_visible ?? false)) {
        r = await runAction("set_client_visible", { kind: "todolist", id: list.id, visible: clientVisible });
      }
    } else {
      r = await runAction("add_todolist", { project: projectId, name: name.trim(), description: desc, position: position ?? 1, client_visible: isClient ? true : clientVisible });
    }
    setBusy(false);
    if (!r.ok) return setError(r.error);
    onDone();
  }

  return (
    <form
      className="flex flex-col gap-2.5 rounded-md border bg-muted/30 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <Input autoFocus placeholder="List name…" value={name} onChange={(e) => setName(e.target.value)} className="h-10 text-lg font-semibold" onKeyDown={(e) => e.key === "Escape" && onDone()} />
      <RichTextEditor value={description} onChange={setDescription} placeholder="What is this list for? (optional)" />
      {!isClient && (
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={clientVisible} onCheckedChange={(v) => setClientVisible(v === true)} />
          Clients can see this list
        </label>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={busy || !name.trim()}>
          {busy ? "Saving…" : list ? "Save changes" : "Create list"}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
