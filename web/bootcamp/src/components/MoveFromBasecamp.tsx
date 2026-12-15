// "Move from Basecamp": a button for a tool page that opens a side sheet listing what the
// project's Basecamp twin still holds for that tool, with a Move button per item.
//
//   <MoveFromBasecamp tools={["todolist", "todo"]} />
//
// Tools (as move_from_basecamp names them): todolist, todo, message, event, card, folder, doc,
// upload, chat_line. Renders nothing for clients, for people without a membership, and on a
// project that isn't linked to Basecamp (owners link it from the project page's ⋯ menu).
// The list is read live from Basecamp (a second or two per tool) and read again after each move;
// a move takes a few seconds and shows the action's own progress text while it runs.
import { useCallback, useEffect, useState } from "react";
import { observer } from "@vantage-ui/client/react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowRightLeft, CheckCircle2, ExternalLink, Inbox, Loader2, RefreshCw, TriangleAlert, X } from "lucide-react";
import { toast } from "sonner";
import { db } from "@/lib/db";
import { useProject } from "@/lib/project";
import { errorText, runAction, type BasecampItem } from "@/lib/actions";
import { formatWhen } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { ErrorNote, Loading } from "./EmptyState";

/** Headings per tool, in the order the sheet shows them. */
const TOOL_LABEL: Record<string, string> = {
  todolist: "To-do lists",
  todo: "To-dos",
  message: "Messages",
  event: "Events",
  card: "Cards",
  folder: "Folders",
  doc: "Docs",
  upload: "Files",
  chat_line: "Chat lines",
};

/** What a Move does, said under the heading so nobody is surprised. */
const TOOL_NOTE: Record<string, string> = {
  todolist: "A list moves with all its to-dos.",
  todo: "A to-do brings its list along if it isn't here yet.",
  folder: "A folder moves with everything in it.",
  chat_line: "Chat lines are copied; they stay in Basecamp.",
};

export interface MoveFromBasecampProps {
  /** The move_from_basecamp tools to list, e.g. ["todolist", "todo"]. */
  tools: string[];
  /** The button's label. */
  label?: string;
  className?: string;
}

/** The button plus its sheet. Place it in a tool page's title row. */
export const MoveFromBasecamp = observer(function MoveFromBasecamp({ tools, label = "Move from Basecamp", className }: MoveFromBasecampProps) {
  const { project, role } = useProject();
  const [open, setOpen] = useState(false);
  if (!project?.basecamp_id || (role !== "owner" && role !== "member")) return null;
  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger asChild>
        <Button size="sm" variant="outline" className={className}>
          <ArrowRightLeft /> {label}
        </Button>
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/30" />
        <DialogPrimitive.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l bg-card shadow-xl" aria-describedby={undefined}>
          <div className="flex items-start justify-between gap-3 border-b px-5 py-4">
            <div>
              <DialogPrimitive.Title className="text-base font-semibold">Move from Basecamp</DialogPrimitive.Title>
              <p className="mt-0.5 text-sm text-muted-foreground">Each item is copied here with its comments, then put in Basecamp's trash.</p>
            </div>
            <DialogPrimitive.Close className="rounded-sm p-1 text-muted-foreground hover:bg-accent" aria-label="Close">
              <X className="size-4" />
            </DialogPrimitive.Close>
          </div>
          {open && <MoveSheet tools={tools} />}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
});

type MoveRun = ReturnType<typeof db.run.move_from_basecamp.start>;

const MoveSheet = observer(function MoveSheet({ tools }: { tools: string[] }) {
  const { projectId } = useProject();
  const [items, setItems] = useState<BasecampItem[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // One move at a time: each is several Basecamp calls, and the list changes after it.
  const [moving, setMoving] = useState<{ key: string; run: MoveRun } | null>(null);
  const [warnings, setWarnings] = useState<Record<string, string>>({});
  const [done, setDone] = useState<string[]>([]);
  const toolsKey = tools.join(",");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const results = await Promise.all(toolsKey.split(",").map((tool) => runAction("basecamp_items", { project: projectId, tool })));
    const failed = results.find((r) => !r.ok);
    if (failed && !failed.ok) setError(failed.error);
    setItems(results.flatMap((r) => (r.ok ? r.value.items : [])));
    setLoading(false);
  }, [projectId, toolsKey]);

  useEffect(() => {
    void load();
  }, [load]);

  async function move(item: BasecampItem) {
    const key = `${item.tool}:${item.id}`;
    const run = db.run.move_from_basecamp.start({ project: projectId, tool: item.tool, id: item.id });
    setMoving({ key, run });
    const result = await run.done;
    setMoving(null);
    if (!result.ok) {
      setWarnings((w) => ({ ...w, [key]: errorText(result.error) }));
      return;
    }
    const value = result.value as { warning?: string };
    if (value.warning) {
      setWarnings((w) => ({ ...w, [key]: value.warning as string }));
    } else {
      setWarnings(({ [key]: _, ...rest }) => rest);
      setDone((d) => [...d, item.title ?? "Item"]);
      toast.success(`Moved “${item.title ?? "item"}” from Basecamp`);
    }
    await load();
  }

  const groups = tools.map((tool) => ({ tool, rows: (items ?? []).filter((i) => i.tool === tool) }));
  const empty = items !== null && items.length === 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between border-b px-5 py-2 text-xs text-muted-foreground">
        <span>{items === null ? "Reading Basecamp…" : `${items.length} ${items.length === 1 ? "item" : "items"} left to move`}</span>
        <Button size="sm" variant="ghost" onClick={() => void load()} disabled={loading || moving !== null}>
          <RefreshCw className={cn(loading && "animate-spin")} /> Refresh
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {error && <ErrorNote className="mb-3">{error}</ErrorNote>}
        {done.length > 0 && (
          <p className="mb-3 flex items-center gap-1.5 text-sm text-emerald-700">
            <CheckCircle2 className="size-4" /> Moved {done.length === 1 ? `“${done[0]}”` : `${done.length} items`} this time.
          </p>
        )}
        {items === null ? (
          <Loading label="Reading Basecamp…" />
        ) : empty ? (
          !error && (
            <div className="flex flex-col items-center gap-2 py-10 text-center">
              <Inbox className="size-8 text-muted-foreground/60" strokeWidth={1.5} />
              <p className="font-medium">Nothing left to move</p>
              <p className="max-w-xs text-sm text-muted-foreground">Everything here in Basecamp has already been moved.</p>
            </div>
          )
        ) : (
          <div className="flex flex-col gap-6">
            {groups
              .filter((g) => g.rows.length > 0)
              .map((g) => (
                <section key={g.tool}>
                  <h3 className="text-sm font-semibold">{TOOL_LABEL[g.tool] ?? g.tool}</h3>
                  {TOOL_NOTE[g.tool] && <p className="text-xs text-muted-foreground">{TOOL_NOTE[g.tool]}</p>}
                  <ul className="mt-2 divide-y rounded-md border">
                    {g.rows.map((item) => {
                      const key = `${item.tool}:${item.id}`;
                      return <ItemRow key={key} item={item} run={moving?.key === key ? moving.run : null} busy={moving !== null} warning={warnings[key]} onMove={() => void move(item)} />;
                    })}
                  </ul>
                </section>
              ))}
          </div>
        )}
      </div>
    </div>
  );
});

const ItemRow = observer(function ItemRow({ item, run, busy, warning, onMove }: { item: BasecampItem; run: MoveRun | null; busy: boolean; warning?: string; onMove(): void }) {
  const status = run ? (run.state.status as string | undefined) : undefined;
  // A list's, message's or event's parent is the tool itself ("To-dos"): not worth saying.
  const showParent = item.parent_title && !["todolist", "message", "event", "chat_line"].includes(item.tool);
  const meta = [showParent && `in ${item.parent_title}`, item.creator_name && `by ${item.creator_name}`, item.created_at && formatWhen(item.created_at)].filter(Boolean).join(" · ");
  return (
    <li className="flex flex-col gap-1 px-3 py-2.5">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className={cn("text-sm font-medium leading-snug", item.completed && "text-muted-foreground line-through")}>{item.title || "Untitled"}</p>
          {meta && <p className="truncate text-xs text-muted-foreground">{meta}</p>}
          {(item.comments_count ?? 0) > 0 && (
            <p className="text-xs text-muted-foreground">
              {item.comments_count} {item.comments_count === 1 ? "comment" : "comments"}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {item.url && (
            <Button asChild size="icon-sm" variant="ghost" title="Open in Basecamp">
              <a href={item.url} target="_blank" rel="noreferrer" aria-label="Open in Basecamp">
                <ExternalLink />
              </a>
            </Button>
          )}
          <Button size="sm" variant={item.copied ? "outline" : "default"} disabled={busy} onClick={onMove}>
            {run ? <Loader2 className="animate-spin" /> : null}
            {run ? "Moving…" : item.copied ? "Finish" : "Move"}
          </Button>
        </div>
      </div>
      {run && <p className="text-xs text-primary">{status || "Starting…"}</p>}
      {!run && item.copied && !warning && <p className="text-xs text-muted-foreground">Already copied here; Finish puts it in Basecamp's trash.</p>}
      {warning && (
        <p className="flex items-start gap-1.5 text-xs text-amber-700">
          <TriangleAlert className="mt-px size-3.5 shrink-0" /> {warning}
        </p>
      )}
    </li>
  );
});
