import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import { runAction } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PersonPicker } from "@/components/PersonPicker";
import { DatePicker } from "@/components/DatePicker";

interface Props {
  projectId: string;
  columnId: string;
  /** Open from the start (the "Add a card" button at the top). */
  open?: boolean;
  onClose?(): void;
  label?: string;
}

/** "Add a card" at the bottom of a column: title, assignees, due date, through add_card. */
export function AddCardForm({ projectId, columnId, open: openProp, onClose, label = "Add a card" }: Props) {
  const [openSelf, setOpenSelf] = useState(false);
  const open = openProp ?? openSelf;
  const [title, setTitle] = useState("");
  const [assignees, setAssignees] = useState<string[]>([]);
  const [due, setDue] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLInputElement>(null);

  function close() {
    setOpenSelf(false);
    setError(null);
    onClose?.();
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpenSelf(true)} className="flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-sm text-muted-foreground hover:bg-card/70 hover:text-foreground">
        <Plus className="size-4" /> {label}
      </button>
    );
  }

  async function submit() {
    if (!title.trim() || busy) return;
    setBusy(true);
    setError(null);
    const r = await runAction("add_card", {
      card_column: columnId,
      title: title.trim(),
      ...(assignees.length ? { assignees: assignees.join(",") } : {}),
      ...(due ? { due_on: due } : {}),
    });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setTitle("");
    setAssignees([]);
    setDue(null);
    ref.current?.focus();
  }

  return (
    <form
      className="flex flex-col gap-2 rounded-md border bg-card p-2.5 shadow-xs"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <Input ref={ref} autoFocus placeholder="Name this card…" value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Escape" && close()} aria-label="Card title" />
      <PersonPicker projectId={projectId} value={assignees} onChange={setAssignees} membersOnly placeholder="Assign people…" />
      <div>
        <DatePicker value={due} onChange={setDue} placeholder="Due date…" />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={busy || !title.trim()}>
          {busy ? "Adding…" : "Add card"}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={close}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
