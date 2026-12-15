import { useRef, useState } from "react";
import { runAction } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { PersonPicker } from "@/components/PersonPicker";
import { DatePicker } from "@/components/DatePicker";
import { RichTextEditor } from "@/components/RichTextEditor";
import { isBlankHtml } from "@/lib/utils";
import { useProject } from "@/lib/project";

/** "Add a to-do" under a list: title, assignees, due date, notes, through the add_todo action.
 * A client of the project assigns nobody (the server refuses it): no "Assigned to" row. */
export function AddTodoForm({ projectId, todolistId }: { projectId: string; todolistId: string }) {
  const { isTeam } = useProject();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [assignees, setAssignees] = useState<string[]>([]);
  const [due, setDue] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [showNotes, setShowNotes] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-1 flex items-center gap-2 py-1 text-sm font-medium text-primary hover:underline">
        <span className="inline-block size-[18px] rounded-[4px] border-[1.5px] border-dashed border-primary/50" />
        Add a to-do
      </button>
    );
  }

  async function submit() {
    if (!title.trim() || busy) return;
    setBusy(true);
    setError(null);
    const r = await runAction("add_todo", {
      todolist: todolistId,
      title: title.trim(),
      ...(isTeam && assignees.length ? { assignees: assignees.join(",") } : {}),
      ...(due ? { due_on: due } : {}),
      ...(!isBlankHtml(notes) ? { notes } : {}),
    });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    // Stay open for the next one, like a checklist.
    setTitle("");
    setNotes("");
    setShowNotes(false);
    titleRef.current?.focus();
  }

  return (
    <form
      className="mt-2 flex gap-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <Checkbox disabled className="mt-2" />
      <div className="flex flex-1 flex-col gap-2 rounded-md border bg-muted/30 p-3">
        <Input ref={titleRef} autoFocus placeholder="Describe this to-do…" value={title} onChange={(e) => setTitle(e.target.value)} className="h-9 text-[15px]" onKeyDown={(e) => e.key === "Escape" && setOpen(false)} />
        <div className="grid grid-cols-[6rem_1fr] items-center gap-x-2 gap-y-2 text-sm">
          {isTeam && (
            <>
              <span className="text-muted-foreground">Assigned to</span>
              <PersonPicker projectId={projectId} value={assignees} onChange={setAssignees} />
            </>
          )}
          <span className="text-muted-foreground">Due on</span>
          <div>
            <DatePicker value={due} onChange={setDue} placeholder="No due date" />
          </div>
          <span className="self-start pt-1.5 text-muted-foreground">Notes</span>
          {showNotes ? (
            <RichTextEditor value={notes} onChange={setNotes} placeholder="Notes (optional)…" />
          ) : (
            <button type="button" onClick={() => setShowNotes(true)} className="justify-self-start text-sm text-primary hover:underline">
              Add notes
            </button>
          )}
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <Button type="submit" size="sm" disabled={busy || !title.trim()}>
            {busy ? "Adding…" : "Add this to-do"}
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
        </div>
      </div>
    </form>
  );
}
