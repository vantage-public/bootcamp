// /projects/:projectKey/chat: the project's live chat. The newest lines come first from the
// server (created_at desc) and are drawn in a column-reverse list, so the newest sit at the
// bottom, a new line appears there by itself, and loading older lines at the top doesn't jump.
import { useEffect, useRef, useState } from "react";
import { observer, useCollection, useWindow } from "@vantage-ui/client/react";
import { MessagesSquare } from "lucide-react";
import type { Boosts as BoostRow, ChatLines } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { useProject } from "@/lib/project";
import { paths } from "@/lib/paths";
import { PageCard } from "@/components/PageCard";
import { MoveFromBasecamp } from "@/components/MoveFromBasecamp";
import { EmptyState, ErrorNote, Loading } from "@/components/EmptyState";
import { ChatLineRow } from "./ChatLine";
import { Composer } from "./Composer";
import { dayKey, dayLabel, toDate } from "./text";
import { ensureMediaCookie } from "@/lib/mediaCookie";

const PAGE = 50;
/** Lines by the same person within this many minutes share one header. */
const GROUP_MINUTES = 5;

export const ChatPage = observer(function ChatPage() {
  const db = useDb();
  const { projectId, project } = useProject();
  const [count, setCount] = useState(PAGE);
  const page = useWindow(db.chat_lines.where({ project: projectId }).sort("created_at", "desc"), 0, count);
  const loaded = page.items.filter((l): l is ChatLines => !!l);
  // A bigger window starts empty while its rows arrive: keep showing the lines we had, so the
  // list (and its scroll position) stays put.
  const kept = useRef<{ project: string; lines: ChatLines[] }>({ project: projectId, lines: [] });
  if (kept.current.project !== projectId || loaded.length >= kept.current.lines.length || page.settled) kept.current = { project: projectId, lines: loaded };
  const lines = kept.current.lines;
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void ensureMediaCookie();
  }, []);

  // Older lines: when the top of the list scrolls into view, ask the server for the next page.
  // `length` is the server's total when it sends one, so there is more while it exceeds what
  // the window holds (or while the count isn't known yet).
  const more = lines.length >= count && (!page.lengthExact || page.length > lines.length);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !more) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setCount((c) => c + PAGE);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [more]);

  return (
    <PageCard crumbs={[{ label: project?.name, to: paths.project(projectId) }, { label: "Chat" }]} actions={<MoveFromBasecamp tools={["chat_line"]} />}>
      <div className="-mx-4 -my-4 flex h-[calc(100vh-15rem)] min-h-80 flex-col sm:-mx-8">
        {page.error ? (
          <ErrorNote className="m-4">{page.error}</ErrorNote>
        ) : !page.settled && lines.length === 0 ? (
          <Loading className="flex-1" />
        ) : lines.length === 0 ? (
          <div className="flex flex-1 items-center justify-center">
            <EmptyState icon={MessagesSquare} title="No one has said anything yet">
              Chat is for quick questions and casual talk with the team. Say hello below.
            </EmptyState>
          </div>
        ) : (
          <ChatStream lines={lines} sentinel={sentinel} loadingMore={more} />
        )}
        <div className="px-2 pb-1 pt-2">
          <Composer projectId={projectId} />
        </div>
      </div>
    </PageCard>
  );
});

const ChatStream = observer(function ChatStream({ lines, sentinel, loadingMore }: { lines: ChatLines[]; sentinel: React.RefObject<HTMLDivElement>; loadingMore: boolean }) {
  const db = useDb();
  // The boosts of every line on screen, in one query.
  const boosts = useCollection(db.boosts.where({ chat_line: lines.map((l) => l.id) }).sort("created_at", "asc"));
  const byLine = new Map<string, BoostRow[]>();
  for (const b of boosts.items) {
    const k = b.chat_line.id ?? "";
    const list = byLine.get(k);
    if (list) list.push(b);
    else byLine.set(k, [b]);
  }

  const out: React.ReactNode[] = [];
  lines.forEach((line, i) => {
    const older = lines[i + 1];
    const day = dayKey(line.created_at);
    const sameDay = !!older && dayKey(older.created_at) === day;
    const t = toDate(line.created_at)?.getTime() ?? 0;
    const to = toDate(older?.created_at)?.getTime() ?? 0;
    const showHeader = !older || !sameDay || older.author.id !== line.author.id || t - to > GROUP_MINUTES * 60000;
    out.push(<ChatLineRow key={line.id} line={line} boosts={byLine.get(line.id) ?? []} showHeader={showHeader} />);
    if (!sameDay) {
      const d = toDate(line.created_at);
      out.push(
        <div key={`day-${day}-${line.id}`} className="my-3 flex items-center gap-3 text-xs font-medium text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          {d ? dayLabel(d) : ""}
          <span className="h-px flex-1 bg-border" />
        </div>,
      );
    }
  });

  return (
    <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto px-4 pb-2 sm:px-6" role="log" aria-live="polite" aria-label="Chat lines">
      {out}
      <div ref={sentinel} className="py-2 text-center text-xs text-muted-foreground">
        {loadingMore ? "Loading older lines…" : "This is the start of the chat."}
      </div>
    </div>
  );
});
