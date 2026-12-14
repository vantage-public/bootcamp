import { useEffect, useRef, useState, type ReactNode } from "react";
import { observer, useCollection } from "@vantage-ui/client/react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { toast } from "sonner";
import { ChevronsLeftRight, ChevronsRightLeft, KanbanSquare, Plus, Search } from "lucide-react";
import type { CardColumns, Cards } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { useProject } from "@/lib/project";
import { runAction, errorText } from "@/lib/actions";
import { paths } from "@/lib/paths";
import { cn } from "@/lib/utils";
import type { PersonLite } from "@/lib/people";
import { PageCard, PageTitle } from "@/components/PageCard";
import { EmptyState, Loading } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoveFromBasecamp } from "@/components/MoveFromBasecamp";
import { CardFace, SortableCard } from "./CardItem";
import { ColumnHeader } from "./ColumnHeader";
import { AddCardForm } from "./AddCardForm";
import { COLUMN_COLOURS, parseSection, sameSections, sectionId, sectionsOf, useAssigneesByCard } from "./data";

type Sections = Record<string, string[]>;

/**
 * The project's card table: the triage row on top, the columns under it, Not now and Done
 * collapsed on the right. Three queries for the board: columns, cards (narrowed by the filter
 * on the server), assignee links. Drag a card within or between columns (and into a column's
 * On hold section); the move_card action saves the place and others see it move live.
 */
export const CardTablePage = observer(function CardTablePage() {
  const db = useDb();
  const { projectId, project, role } = useProject();
  const team = role === "owner" || role === "member";
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [override, setOverride] = useState<Sections | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [addingTop, setAddingTop] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const clearTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    const t = setTimeout(() => setQuery(filter.trim()), 250);
    return () => clearTimeout(t);
  }, [filter]);

  const columns = useCollection(db.card_columns.where({ project: projectId }).sort("position", "asc"));
  const cardWhere: Record<string, unknown> = { project: projectId };
  if (query) cardWhere.title = { like: query };
  const cards = useCollection(db.cards.where(cardWhere).sort("position", "asc"));
  const assignees = useAssigneesByCard({ project: projectId });

  const cols = columns.items;
  const triage = cols.find((c) => c.kind === "triage");
  const regular = cols.filter((c) => c.kind === "column");
  const side = [...cols.filter((c) => c.kind === "not_now"), ...cols.filter((c) => c.kind === "done")];
  const byId = new Map<string, Cards>();
  for (const c of cards.items) byId.set(c.id, c);
  const base = sectionsOf(cards.items, cols);
  const shown = override ?? base;
  const filtering = query !== "";
  const locked = filtering || !team;

  // Drop the drag's order once the server's order matches it.
  useEffect(() => {
    if (override && !active && sameSections(override, base)) setOverride(null);
  });

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const collision: CollisionDetection = (args) => {
    const hits = pointerWithin(args);
    return hits.length > 0 ? hits : closestCenter(args);
  };

  function findSection(id: string, s: Sections): string | undefined {
    if (id in s) return id;
    return Object.keys(s).find((k) => s[k]!.includes(id));
  }

  function onDragStart(e: DragStartEvent) {
    clearTimeout(clearTimer.current);
    setActive(String(e.active.id));
    setOverride((o) => o ?? structuredClone(base));
  }

  function onDragOver(e: DragOverEvent) {
    const { active: a, over } = e;
    if (!over) return;
    setOverride((prev) => {
      const s = prev ?? structuredClone(base);
      const id = String(a.id);
      const from = findSection(id, s);
      const to = findSection(String(over.id), s);
      if (!from || !to || from === to) return s;
      const toList = s[to]!.filter((x) => x !== id);
      const at = toList.indexOf(String(over.id));
      toList.splice(at >= 0 ? at : toList.length, 0, id);
      return { ...s, [from]: s[from]!.filter((x) => x !== id), [to]: toList };
    });
  }

  function onDragEnd(e: DragEndEvent) {
    const { active: a, over } = e;
    setActive(null);
    const id = String(a.id);
    const s = override ?? base;
    const sec = over ? findSection(id, s) : undefined;
    const overSec = over ? findSection(String(over.id), s) : undefined;
    if (!over || !sec || !overSec) {
      setOverride(null);
      return;
    }
    let list = s[sec]!;
    if (sec === overSec) {
      const from = list.indexOf(id);
      const to = list.indexOf(String(over.id));
      if (to >= 0 && from !== to) list = arrayMove(list, from, to);
    }
    const next = { ...s, [sec]: list };
    const index = list.indexOf(id);
    const card = byId.get(id);
    const { column, hold } = parseSection(sec);
    if (!card || (card.card_column.id === column && !!card.on_hold === hold && (base[sec] ?? []).indexOf(id) === index)) {
      setOverride(null);
      return;
    }
    setOverride(next);
    void runAction("move_card", { card: id, card_column: column, position: index + 1, on_hold: hold }).then((r) => {
      if (!r.ok) {
        toast.error(r.error);
        setOverride(null);
        return;
      }
      // Normally the live update clears it first; this covers a concurrent change elsewhere.
      clearTimer.current = setTimeout(() => setOverride(null), 2000);
    });
  }

  async function addColumn(name: string) {
    const last = regular[regular.length - 1];
    const color = COLUMN_COLOURS[(regular.length + 1) % COLUMN_COLOURS.length]!;
    const r = await db.card_columns.create({ project: projectId, name, color, kind: "column", position: (last?.position ?? 0) + 1 });
    if (!r.ok) toast.error(errorText(r.error));
    return r.ok;
  }

  async function moveColumn(col: CardColumns, dir: -1 | 1) {
    const i = regular.findIndex((c) => c.id === col.id);
    const other = regular[i + dir];
    if (!other) return;
    // Renumber the regular columns 1..n in their new order.
    const order = arrayMove(regular, i, i + dir);
    const writes = order.map((c, k) => (c.position === k + 1 ? null : c.patch({ position: k + 1 })));
    const results = await Promise.all(writes.filter(Boolean));
    const failed = results.find((r) => r && !r.ok);
    if (failed && !failed.ok) toast.error(errorText(failed.error));
  }

  const cardsOf = (sec: string) => (shown[sec] ?? []).map((id) => byId.get(id)).filter((c): c is Cards => !!c);
  const peopleOf = (card: string): PersonLite[] => (assignees.get(card) ?? []).map((a) => a.person);
  const count = (col: string) => (shown[sectionId(col, false)]?.length ?? 0) + (shown[sectionId(col, true)]?.length ?? 0);
  const activeCard = active ? byId.get(active) : undefined;
  const crumbs = [{ label: project?.name, to: paths.project(projectId) }];

  if (role === "client") {
    return (
      <PageCard crumbs={crumbs}>
        <EmptyState icon={KanbanSquare} title="The card table is for the project's team">
          It isn't shared with clients.
        </EmptyState>
      </PageCard>
    );
  }

  const loading = columns.loadState === "loading" && cols.length === 0;

  return (
    <PageCard crumbs={crumbs} width="wide" className="flex flex-col">
      <PageTitle title="Card Table">
        {team && triage && (
          <Button size="sm" onClick={() => setAddingTop(true)}>
            <Plus /> Add a card
          </Button>
        )}
        <div className="relative">
          <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter cards…"
            aria-label="Filter cards"
            className="h-8 w-48 rounded-md border bg-card pl-7 pr-2 text-sm shadow-xs focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
          />
        </div>
        <MoveFromBasecamp tools={["card"]} />
      </PageTitle>

      {cards.error && <p className="mb-3 text-center text-sm text-destructive">{cards.error}</p>}
      {loading ? (
        <Loading />
      ) : cols.length === 0 ? (
        <EmptyState icon={KanbanSquare} title="This card table has no columns">
          Columns are made with the project.
        </EmptyState>
      ) : (
        <DndContext sensors={sensors} collisionDetection={collision} onDragStart={onDragStart} onDragOver={onDragOver} onDragEnd={onDragEnd} onDragCancel={() => { setActive(null); setOverride(null); }}>
          <div className="-mx-6 flex min-h-[32rem] border-t sm:-mx-10">
            <div className="min-w-0 flex-1">
              {triage && (
                <section className="border-b px-5 py-4" style={{ backgroundColor: tint(triage.color, 0.06) }} aria-label={triage.name ?? "Triage"}>
                  <ColumnHeader column={triage} count={count(triage.id)} editable={team} />
                  <Section id={sectionId(triage.id, false)} ids={shown[sectionId(triage.id, false)] ?? []} grid className="mt-2 min-h-14">
                    {cardsOf(sectionId(triage.id, false)).map((c) => (
                      <SortableCard key={c.id} card={c} projectId={projectId} assignees={peopleOf(c.id)} section={sectionId(triage.id, false)} locked={locked} />
                    ))}
                    {!filtering && count(triage.id) === 0 && !addingTop && <p className="col-span-full py-2 text-sm text-muted-foreground">New cards land here first. Drag them into a column when they're ready.</p>}
                  </Section>
                  {team && !filtering && (
                    <div className="mt-2 max-w-72">
                      <AddCardForm projectId={projectId} columnId={triage.id} open={addingTop || undefined} onClose={() => setAddingTop(false)} />
                    </div>
                  )}
                </section>
              )}

              <div className="flex items-start gap-3 overflow-x-auto px-5 py-4">
                {regular.map((col, i) => (
                  <ColumnBlock key={col.id} col={col}>
                    <ColumnHeader column={col} count={count(col.id)} triageName={triage?.name} editable={team} onMove={(d) => void moveColumn(col, d)} canLeft={i > 0} canRight={i < regular.length - 1} />
                    <ColumnCards col={col} shown={shown} cardsOf={cardsOf} peopleOf={peopleOf} projectId={projectId} locked={locked} dragging={!!active} />
                    {team && !filtering && <AddCardForm projectId={projectId} columnId={col.id} />}
                  </ColumnBlock>
                ))}
                {team && <AddColumn onAdd={addColumn} />}
              </div>
            </div>

            {side.map((col) => {
              const sec = sectionId(col.id, false);
              const isOpen = open[col.id] ?? false;
              return isOpen ? (
                <div key={col.id} className="w-64 shrink-0 border-l px-3 py-4" style={{ backgroundColor: tint(col.color, 0.07) }}>
                  <div className="mb-2 flex items-center gap-1">
                    <button type="button" onClick={() => setOpen({ ...open, [col.id]: false })} className="rounded p-0.5 text-muted-foreground hover:bg-accent" aria-label={`Collapse ${col.name}`} title="Collapse">
                      <ChevronsRightLeft className="size-4" />
                    </button>
                    <ColumnHeader column={col} count={count(col.id)} editable={team} className="min-w-0 flex-1" />
                  </div>
                  <Section id={sec} ids={shown[sec] ?? []} className="flex min-h-20 flex-col gap-2">
                    {cardsOf(sec).map((c) => (
                      <SortableCard key={c.id} card={c} projectId={projectId} assignees={peopleOf(c.id)} section={sec} locked={locked} />
                    ))}
                  </Section>
                </div>
              ) : (
                <CollapsedStrip key={col.id} id={sec} col={col} count={count(col.id)} onOpen={() => setOpen({ ...open, [col.id]: true })} />
              );
            })}
          </div>
          <DragOverlay>{activeCard ? <CardFace card={activeCard} projectId={projectId} assignees={peopleOf(activeCard.id)} overlay /> : null}</DragOverlay>
        </DndContext>
      )}
    </PageCard>
  );
});

/** A hex colour as a soft background ("#4f81bd" at 6%). */
function tint(color: string | null | undefined, alpha: number): string | undefined {
  if (!color || !/^#[0-9a-f]{6}$/i.test(color)) return undefined;
  const a = Math.round(alpha * 255).toString(16).padStart(2, "0");
  return `${color}${a}`;
}

function ColumnBlock({ col, children }: { col: CardColumns; children: ReactNode }) {
  return (
    <section className="flex w-64 shrink-0 flex-col gap-2 rounded-md border-t-[3px] px-2.5 pb-2 pt-2" style={{ borderTopColor: col.color ?? "#a5a5a5", backgroundColor: tint(col.color, 0.08) }} aria-label={col.name ?? "Column"}>
      {children}
    </section>
  );
}

/** A column's cards, then its On hold section (shown when it has cards, or while dragging). */
const ColumnCards = observer(function ColumnCards({ col, shown, cardsOf, peopleOf, projectId, locked, dragging }: { col: CardColumns; shown: Sections; cardsOf(sec: string): Cards[]; peopleOf(card: string): PersonLite[]; projectId: string; locked: boolean; dragging: boolean }) {
  const main = sectionId(col.id, false);
  const hold = sectionId(col.id, true);
  const holdCards = cardsOf(hold);
  return (
    <>
      <Section id={main} ids={shown[main] ?? []} className="flex min-h-12 flex-col gap-2">
        {cardsOf(main).map((c) => (
          <SortableCard key={c.id} card={c} projectId={projectId} assignees={peopleOf(c.id)} section={main} locked={locked} />
        ))}
        {(shown[main] ?? []).length === 0 && <div className="rounded-md border border-dashed border-foreground/15 py-4 text-center text-xs text-muted-foreground">No cards</div>}
      </Section>
      {(holdCards.length > 0 || (dragging && !locked)) && (
        <>
          <div className="flex items-center gap-2 pt-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            <span className="h-px flex-1 bg-foreground/15" /> On hold <span className="h-px flex-1 bg-foreground/15" />
          </div>
          <Section id={hold} ids={shown[hold] ?? []} className="flex min-h-10 flex-col gap-2">
            {holdCards.map((c) => (
              <SortableCard key={c.id} card={c} projectId={projectId} assignees={peopleOf(c.id)} section={hold} locked={locked} />
            ))}
            {holdCards.length === 0 && <div className="rounded-md border border-dashed border-foreground/15 py-2 text-center text-xs text-muted-foreground">Drop here to put on hold</div>}
          </Section>
        </>
      )}
    </>
  );
});

/** A drop area with its sortable cards. */
function Section({ id, ids, grid, className, children }: { id: string; ids: string[]; grid?: boolean; className?: string; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id, data: { type: "section" } });
  return (
    <SortableContext id={id} items={ids} strategy={grid ? rectSortingStrategy : verticalListSortingStrategy}>
      <div ref={setNodeRef} className={cn(grid && "grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-2", "rounded-md transition-colors", isOver && "bg-primary/5", className)}>
        {children}
      </div>
    </SortableContext>
  );
}

/** Not now / Done folded to a narrow strip; cards can be dropped on it. */
function CollapsedStrip({ id, col, count, onOpen }: { id: string; col: CardColumns; count: number; onOpen(): void }) {
  const { setNodeRef, isOver } = useDroppable({ id, data: { type: "section" } });
  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={onOpen}
      title={`Show ${col.name}`}
      className={cn("flex w-11 shrink-0 flex-col items-center gap-2 border-l py-4 text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground", isOver && "bg-primary/10")}
      style={{ backgroundColor: isOver ? undefined : tint(col.color, 0.07), borderRightColor: col.color ?? undefined }}
    >
      <ChevronsLeftRight className="size-4" />
      <span className="text-xs">({count})</span>
      <span className="text-xs font-semibold uppercase tracking-wider [writing-mode:vertical-rl]">{col.name}</span>
    </button>
  );
}

function AddColumn({ onAdd }: { onAdd(name: string): Promise<boolean> }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  if (!open) {
    return (
      <Button variant="outline" size="icon-sm" className="mt-1 shrink-0" onClick={() => setOpen(true)} aria-label="Add a column" title="Add a column">
        <Plus />
      </Button>
    );
  }
  return (
    <form
      className="flex w-64 shrink-0 flex-col gap-2 rounded-md border bg-card p-2.5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (name.trim() && (await onAdd(name.trim()))) {
          setName("");
          setOpen(false);
        }
      }}
    >
      <Input autoFocus placeholder="Name the column…" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setOpen(false)} aria-label="Column name" />
      <div className="flex gap-2">
        <Button size="sm" type="submit" disabled={!name.trim()}>
          Add column
        </Button>
        <Button size="sm" type="button" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
