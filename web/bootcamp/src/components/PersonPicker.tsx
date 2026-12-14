import { useState, type ReactNode } from "react";
import { observer } from "@vantage-ui/client/react";
import { Check, UserPlus } from "lucide-react";
import { useProjectMembers, type PersonLite } from "@/lib/people";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Input } from "./ui/input";
import { Avatar, PersonChip } from "./Avatar";

interface Props {
  /** The project whose members can be picked. */
  projectId: string;
  /** Picked person ids. */
  value: string[];
  onChange(ids: string[]): void;
  /** Pick at most one (a step's assignee). */
  single?: boolean;
  /** Leave clients out (team-only items). */
  membersOnly?: boolean;
  placeholder?: string;
  /** People already picked, as the caller read them (dotted names): shown when they aren't
   *  project members, e.g. a Basecamp person moved in as a placeholder. */
  known?: PersonLite[];
  /** A custom trigger; default shows the picked people as chips. */
  children?: ReactNode;
  className?: string;
}

/** Pick people from a project's members: a popover with a type-to-narrow list. */
export const PersonPicker = observer(function PersonPicker({ projectId, value, onChange, single, membersOnly, placeholder = "Assign people…", known, children, className }: Props) {
  const { members } = useProjectMembers(projectId);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const list = members.filter((m) => !membersOnly || m.role !== "client");
  // Narrowing the member list as the person types is a local pick-list, not a data query:
  // the project's members are all loaded.
  const shown = q ? list.filter((m) => m.name.toLowerCase().includes(q.toLowerCase())) : list;
  const picked = value.map((id) => members.find((m) => m.id === id) ?? known?.find((k) => k.id === id)).filter((p): p is PersonLite => !!p);

  function toggle(id: string) {
    if (single) {
      onChange(value[0] === id ? [] : [id]);
      setOpen(false);
      return;
    }
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {children ?? (
          <button type="button" className={cn("flex min-h-8 w-full flex-wrap items-center gap-1 rounded-md border bg-card px-2 py-1 text-left text-sm shadow-xs hover:border-ring/50", className)}>
            {picked.length === 0 ? (
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <UserPlus className="size-4" /> {placeholder}
              </span>
            ) : (
              picked.map((p) => <PersonChip key={p.id} person={p} />)
            )}
          </button>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-64 p-1.5">
        <Input autoFocus placeholder="Find a person…" value={q} onChange={(e) => setQ(e.target.value)} className="mb-1 h-7" />
        <div className="max-h-64 overflow-y-auto">
          {shown.length === 0 && <p className="px-2 py-2 text-sm text-muted-foreground">No one matches.</p>}
          {shown.map((m) => {
            const on = value.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => toggle(m.id)}
                className={cn("flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent", on && "bg-accent/60")}
              >
                <Avatar person={m} size="sm" tooltip={false} />
                <span className="flex-1 truncate">{m.name}</span>
                {m.role === "client" && <span className="text-[11px] text-muted-foreground">client</span>}
                {on && <Check className="size-4 text-primary" />}
              </button>
            );
          })}
        </div>
        {!single && value.length > 0 && (
          <button type="button" className="mt-1 w-full rounded-sm px-2 py-1 text-left text-xs text-muted-foreground hover:bg-accent" onClick={() => onChange([])}>
            Clear all
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
});
