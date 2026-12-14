import { useState } from "react";
import type { Todolists } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { useSession } from "@/lib/session";
import { outcome, type ActionOutcome } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { RichTextEditor } from "@/components/RichTextEditor";
import { isBlankHtml } from "@/lib/utils";

/**
 * Name, description and "clients can see it" for a to-do list: new (`list` absent, appended at
 * `position`) or editing `list`. Writes the todolists entity directly.
 */
export function ListForm({ projectId, list, position, onDone }: { projectId: string; list?: Todolists; position?: number; onDone(): void }) {
  const db = useDb();
  const { isClient } = useSession();
  const [name, setName] = useState(list?.name ?? "");
  const [description, setDescription] = useState(list?.description ?? "");
  const [clientVisible, setClientVisible] = useState(list?.client_visible ?? false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    const desc = isBlankHtml(description) ? null : description;
    let r: ActionOutcome<unknown>;
    if (list) r = outcome(await list.patch({ name: name.trim(), description: desc, ...(isClient ? {} : { client_visible: clientVisible }) }));
    else r = outcome(await db.todolists.create({ project: projectId, name: name.trim(), description: desc, position: position ?? 1, client_visible: isClient ? true : clientVisible }));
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
      <Input autoFocus placeholder="Name this list…" value={name} onChange={(e) => setName(e.target.value)} className="h-10 text-lg font-semibold" onKeyDown={(e) => e.key === "Escape" && onDone()} />
      <RichTextEditor value={description} onChange={setDescription} placeholder="Add extra details or attach a file…" />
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
          {busy ? "Saving…" : list ? "Save changes" : "Add this list"}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
