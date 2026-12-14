// The jump box: the search field in the top bar opens a command menu (Cmd/Ctrl+J anywhere).
// Empty, it lists my projects to jump to; typing searches projects and items by title across
// my projects through the `search_items` action, which reads every table as me, so the row
// rules decide what turns up. Arrow keys move, Enter opens, "See all results" goes to /search.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Command } from "cmdk";
import { observer, useCollection } from "@vantage-ui/client/react";
import { CalendarDays, CheckCircle2, Circle, FileText, FolderKanban, ListChecks, Loader2, MessageSquare, Paperclip, Search, SquareKanban } from "lucide-react";
import { db, useDb } from "@/lib/db";
import { paths } from "@/lib/paths";
import { errorText } from "@/lib/actions";
import { itemPath } from "@/components/itemLink";

const GROUP = "[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted-foreground";
const ITEM = "flex cursor-pointer select-none items-center gap-2 rounded-md px-2 py-2 text-sm data-[selected=true]:bg-accent";

export interface SearchHit {
  kind: string;
  id: string;
  title: string | null;
  project: string;
  project_name: string | null;
  archived?: boolean;
  completed?: boolean;
  todolist?: string;
  starts_at?: string;
}

/** Group headings, in the order results show. */
export const KIND_GROUPS: { kind: string; heading: string }[] = [
  { kind: "project", heading: "Projects" },
  { kind: "todolist", heading: "To-do lists" },
  { kind: "todo", heading: "To-dos" },
  { kind: "message", heading: "Messages" },
  { kind: "event", heading: "Events" },
  { kind: "card", heading: "Cards" },
  { kind: "doc", heading: "Docs" },
  { kind: "upload", heading: "Files" },
];

type Runner = { start(a: object): { done: Promise<{ ok: true; value: unknown } | { ok: false; error: { message?: string; forbidden?: { reason?: string } } }> } };

/** Run search_items for `q` (debounced); results are null while there is nothing to show yet. */
export function useSearchItems(q: string, perKind = 6, delay = 200) {
  const [state, setState] = useState<{ q: string; hits: SearchHit[] | null; error: string | null; busy: boolean }>({ q: "", hits: null, error: null, busy: false });
  useEffect(() => {
    const text = q.trim();
    if (text.length < 2) {
      setState({ q: text, hits: null, error: null, busy: false });
      return;
    }
    let live = true;
    setState((s) => ({ ...s, busy: true }));
    const t = setTimeout(async () => {
      const factory = (db.run as unknown as Record<string, Runner | undefined>).search_items;
      if (!factory) return;
      const r = await factory.start({ q: text, per_kind: perKind }).done;
      if (!live) return;
      if (r.ok) setState({ q: text, hits: (r.value as { results: SearchHit[] }).results ?? [], error: null, busy: false });
      else setState({ q: text, hits: [], error: errorText(r.error), busy: false });
    }, delay);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q, perKind, delay]);
  return state;
}

export function hitPath(h: SearchHit): string | null {
  return itemPath(h.kind, h.project, h.id);
}

export function HitIcon({ hit, className = "size-4 shrink-0 text-muted-foreground" }: { hit: SearchHit; className?: string }) {
  switch (hit.kind) {
    case "project":
      return <FolderKanban className={className} />;
    case "todolist":
      return <ListChecks className={className} />;
    case "todo":
      return hit.completed ? <CheckCircle2 className={className} /> : <Circle className={className} />;
    case "message":
      return <MessageSquare className={className} />;
    case "event":
      return <CalendarDays className={className} />;
    case "card":
      return <SquareKanban className={className} />;
    case "doc":
      return <FileText className={className} />;
    default:
      return <Paperclip className={className} />;
  }
}

export function JumpBox() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger asChild>
        <button
          type="button"
          aria-label="Jump or search"
          className="relative flex h-9 w-[min(26rem,50vw)] items-center rounded-md border bg-card pl-8 pr-14 text-left text-sm text-muted-foreground shadow-xs hover:border-ring/50"
        >
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2" />
          <span className="truncate">Jump to a project or find anything…</span>
          <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border bg-muted px-1.5 text-[10px]">⌘J</kbd>
        </button>
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/30" />
        <DialogPrimitive.Content className="fixed left-1/2 top-[10vh] z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-lg border bg-card shadow-xl" aria-describedby={undefined}>
          <DialogPrimitive.Title className="sr-only">Jump or search</DialogPrimitive.Title>
          {open && <JumpMenu onDone={() => setOpen(false)} />}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

const JumpMenu = observer(function JumpMenu({ onDone }: { onDone(): void }) {
  const navigate = useNavigate();
  const dbx = useDb();
  const [q, setQ] = useState("");
  const { hits, error, busy } = useSearchItems(q);
  // With nothing typed: my projects to jump to (the same collection Home reads).
  const projects = useCollection(dbx.projects.where({ archived: false }).sort("name", "asc"));

  function go(to: string | null) {
    if (!to) return;
    onDone();
    navigate(to);
  }

  const typed = q.trim().length >= 2;
  return (
    <Command shouldFilter={false} loop label="Jump or search" className="flex flex-col">
      <div className="flex items-center gap-2 border-b px-3">
        {busy ? <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" /> : <Search className="size-4 shrink-0 text-muted-foreground" />}
        <Command.Input autoFocus value={q} onValueChange={setQ} placeholder="Type a project, to-do, message, file…" className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
      </div>
      <Command.List className="max-h-[60vh] overflow-y-auto p-1.5">
        {!typed && (
          <Command.Group heading="Jump to a project" className={GROUP}>
            {projects.items.map((p) => (
              <Command.Item key={p.id} value={`project ${p.id}`} onSelect={() => go(paths.project(p.id))} className={ITEM}>
                <FolderKanban className="size-4 shrink-0 text-muted-foreground" />
                <span className="truncate">{p.name}</span>
              </Command.Item>
            ))}
            {projects.loadState !== "loading" && projects.items.length === 0 && <p className="px-3 py-2 text-sm text-muted-foreground">No projects yet.</p>}
          </Command.Group>
        )}
        {typed && error && <p className="px-3 py-2 text-sm text-destructive">{error}</p>}
        {typed && hits && hits.length === 0 && !busy && !error && <p className="px-3 py-6 text-center text-sm text-muted-foreground">Nothing matches “{q.trim()}”.</p>}
        {typed &&
          hits &&
          KIND_GROUPS.map(({ kind, heading }) => {
            const rows = hits.filter((h) => h.kind === kind);
            if (rows.length === 0) return null;
            return (
              <Command.Group key={kind} heading={heading} className={GROUP}>
                {rows.map((h) => (
                  <Command.Item key={`${h.kind}:${h.id}`} value={`${h.kind}:${h.id}`} onSelect={() => go(hitPath(h))} className={ITEM}>
                    <HitIcon hit={h} />
                    <span className={h.completed ? "truncate text-muted-foreground line-through" : "truncate"}>{h.title || "Untitled"}</span>
                    {h.kind !== "project" && <span className="ml-auto shrink-0 truncate pl-3 text-xs text-muted-foreground">{h.project_name}</span>}
                  </Command.Item>
                ))}
              </Command.Group>
            );
          })}
        {typed && hits && hits.length > 0 && (
          <Command.Item value="see-all" onSelect={() => go(paths.search(q.trim()))} className={`${ITEM} mt-1 text-primary`}>
            <Search className="size-4 shrink-0" /> See all results for “{q.trim()}”
          </Command.Item>
        )}
      </Command.List>
      <div className="flex gap-3 border-t px-3 py-1.5 text-[11px] text-muted-foreground">
        <span>↑↓ to move</span>
        <span>↵ to open</span>
        <span>esc to close</span>
        <span className="ml-auto">Searches titles in all your projects</span>
      </div>
    </Command>
  );
});
