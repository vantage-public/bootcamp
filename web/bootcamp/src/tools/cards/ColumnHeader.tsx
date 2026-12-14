import { useState } from "react";
import { observer } from "@vantage-ui/client/react";
import { toast } from "sonner";
import { Check, MoreHorizontal } from "lucide-react";
import type { CardColumns } from "@/vantage.gen";
import { errorText, runAction } from "@/lib/actions";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { COLUMN_COLOURS } from "./data";

interface Props {
  column: CardColumns;
  count: number;
  /** The table's triage row name (where a deleted column's cards go). */
  triageName?: string | null;
  onMove?(dir: -1 | 1): void;
  canLeft?: boolean;
  canRight?: boolean;
  /** The menu is the team's (always true on a card table, kept for clarity). */
  editable: boolean;
  className?: string;
}

/** A column's name, card count and menu: rename, colour, move left/right, delete (regular columns). */
export const ColumnHeader = observer(function ColumnHeader({ column, count, triageName, onMove, canLeft, canRight, editable, className }: Props) {
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(column.name ?? "");
  const [colourOpen, setColourOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const regular = column.kind === "column";

  async function patch(fields: Parameters<CardColumns["patch"]>[0]) {
    const r = await column.patch(fields);
    if (!r.ok) toast.error(errorText(r.error));
    return r.ok;
  }

  if (renaming) {
    return (
      <form
        className={cn("flex items-center gap-1.5", className)}
        onSubmit={async (e) => {
          e.preventDefault();
          if (name.trim() && (await patch({ name: name.trim() }))) setRenaming(false);
        }}
      >
        <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} className="h-7" aria-label="Column name" onKeyDown={(e) => e.key === "Escape" && setRenaming(false)} />
        <Button size="sm" type="submit" disabled={!name.trim()}>
          Save
        </Button>
      </form>
    );
  }

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <h2 className="min-w-0 truncate text-[15px] font-semibold">{column.name}</h2>
      <span className="text-sm text-muted-foreground">({count})</span>
      {editable && (
        <Popover open={colourOpen} onOpenChange={setColourOpen}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" aria-label={`${column.name} options`} className="ml-auto rounded-md border bg-card p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground">
                <MoreHorizontal className="size-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onSelect={() => {
                  setName(column.name ?? "");
                  setRenaming(true);
                }}
              >
                Rename…
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setTimeout(() => setColourOpen(true), 0)}>Change colour…</DropdownMenuItem>
              {regular && onMove && canLeft && <DropdownMenuItem onSelect={() => onMove(-1)}>Move left</DropdownMenuItem>}
              {regular && onMove && canRight && <DropdownMenuItem onSelect={() => onMove(1)}>Move right</DropdownMenuItem>}
              {regular && (
                <DropdownMenuItem destructive onSelect={() => setConfirm(true)}>
                  Delete column…
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          <PopoverAnchor asChild>
            <span className="size-0" aria-hidden />
          </PopoverAnchor>
          <PopoverContent className="w-auto p-2" align="end">
            <p className="mb-1.5 px-0.5 text-xs font-medium text-muted-foreground">Column colour</p>
            <div className="grid grid-cols-5 gap-1.5">
              {COLUMN_COLOURS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Colour ${c}`}
                  onClick={async () => {
                    setColourOpen(false);
                    await patch({ color: c });
                  }}
                  className="flex size-7 items-center justify-center rounded-full ring-offset-2 hover:ring-2 hover:ring-ring/40"
                  style={{ backgroundColor: c }}
                >
                  {column.color === c && <Check className="size-4 text-white" />}
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>
      )}
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Delete the “${column.name}” column?`}
        description={count > 0 ? `${count === 1 ? "Its card moves" : `Its ${count} cards move`} to ${triageName ?? "the triage row"} at the top, so nothing is lost.` : "The column is empty."}
        confirmLabel="Delete column"
        onConfirm={async () => {
          const r = await runAction("delete_card_column", { card_column: column.id });
          return r.ok ? undefined : r.error;
        }}
      />
    </div>
  );
});
