import { useState } from "react";
import { observer, useCollection } from "@vantage-ui/client/react";
import { toast } from "sonner";
import { Rocket } from "lucide-react";
import type { Boosts as BoostRow } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { useMe } from "@/lib/session";
import { usePeople, personOrName } from "@/lib/people";
import { errorText } from "@/lib/actions";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { Avatar } from "./Avatar";
import { Tooltip } from "./ui/tooltip";

/** What a boost hangs on: exactly one of these links. */
export type BoostTarget =
  | { todo: string }
  | { message: string }
  | { event: string }
  | { card: string }
  | { doc: string }
  | { upload: string }
  | { comment: string }
  | { chat_line: string };

const QUICK = ["👍", "🎉", "❤️", "👏", "🙌", "😂", "Thanks!", "Nice work"];

/**
 * Boosts on one item: the reactions as chips (with who), and "+" to add one.
 * Pass `boosts` when the caller already loaded them (one query for a whole thread);
 * otherwise this loads the item's boosts itself.
 */
export const Boosts = observer(function Boosts({ target, boosts, className }: { target: BoostTarget; boosts?: readonly BoostRow[]; className?: string }) {
  if (boosts) return <BoostList target={target} boosts={boosts} className={className} />;
  return <OwnBoosts target={target} className={className} />;
});

const OwnBoosts = observer(function OwnBoosts({ target, className }: { target: BoostTarget; className?: string }) {
  const db = useDb();
  const { items } = useCollection(db.boosts.where(target).sort("created_at", "asc"));
  return <BoostList target={target} boosts={items} className={className} />;
});

const BoostList = observer(function BoostList({ target, boosts, className }: { target: BoostTarget; boosts: readonly BoostRow[]; className?: string }) {
  const db = useDb();
  const me = useMe();
  const { byId } = usePeople();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");

  async function add(content: string) {
    const c = content.trim();
    if (!c) return;
    const r = await db.boosts.create({ content: c.slice(0, 32), ...target });
    if (!r.ok) toast.error(errorText(r.error));
    setText("");
    setOpen(false);
  }

  async function remove(b: BoostRow) {
    const r = await b.delete();
    if (!r.ok) toast.error(errorText(r.error));
  }

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {boosts.map((b) => {
        const who = personOrName(byId, b.author.id, b["author.name"]);
        const mine = b.author.id === me.id;
        return (
          <Tooltip key={b.id} content={mine ? `${who?.name ?? "You"} · click to remove` : who?.name}>
            <button
              type="button"
              onClick={mine ? () => void remove(b) : undefined}
              className={cn("inline-flex items-center gap-1 rounded-full border bg-secondary/60 py-0.5 pl-0.5 pr-2 text-xs", mine ? "hover:border-destructive/50" : "cursor-default")}
            >
              <Avatar person={who} size="xs" tooltip={false} className="ring-0" />
              <span>{b.content}</span>
            </button>
          </Tooltip>
        );
      })}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button type="button" aria-label="Boost" title="Boost" className="inline-flex size-6 items-center justify-center rounded-full border text-muted-foreground hover:bg-accent hover:text-foreground">
            <Rocket className="size-3.5" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-64">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void add(text);
            }}
            className="flex gap-1.5"
          >
            <Input autoFocus maxLength={32} placeholder="A short reaction…" value={text} onChange={(e) => setText(e.target.value)} className="h-7" />
            <Button size="sm" type="submit" disabled={!text.trim()}>
              Boost
            </Button>
          </form>
          <div className="mt-2 flex flex-wrap gap-1">
            {QUICK.map((q) => (
              <button key={q} type="button" onClick={() => void add(q)} className="rounded-full border px-2 py-0.5 text-xs hover:bg-accent">
                {q}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
});
