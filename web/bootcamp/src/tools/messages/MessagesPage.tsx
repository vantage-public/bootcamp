import { useEffect, useState } from "react";
import { Link } from "react-router";
import { observer, useCollection } from "@vantage-ui/client/react";
import { MessagesSquare, Pin, Plus, Search } from "lucide-react";
import type { Messages } from "@/vantage.gen";
import { useDb } from "@/lib/db";
import { useProject } from "@/lib/project";
import { usePeople, personOrName } from "@/lib/people";
import { formatStamp, formatWhen } from "@/lib/format";
import { paths } from "@/lib/paths";
import { cn } from "@/lib/utils";
import { PageCard, PageTitle } from "@/components/PageCard";
import { EmptyState, ErrorNote, Loading } from "@/components/EmptyState";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { MoveFromBasecamp } from "@/components/MoveFromBasecamp";
import { CategoryLabel, ClientsSeeIt, CommentCount, excerpt, useCategories } from "./parts";

const PAGE = 50;

/**
 * The project's message board: pinned messages on top, then the rest newest first. Category
 * chips and the filter box narrow both lists on the server. Two queries for the page (pinned,
 * the rest); people come from the shared directory.
 */
export const MessagesPage = observer(function MessagesPage() {
  const db = useDb();
  const { projectId, project, isTeam } = useProject();
  const categories = useCategories();
  const [category, setCategory] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);

  // Debounce the filter box so each keystroke isn't a new server query.
  useEffect(() => {
    const t = setTimeout(() => setQuery(filter.trim()), 250);
    return () => clearTimeout(t);
  }, [filter]);

  const where: Record<string, unknown> = { project: projectId };
  if (category) where.category = category;
  if (query) where.subject = { like: query };
  const pinned = useCollection(db.messages.where({ ...where, pinned: true }).sort("created_at", "desc"));
  const rest = useCollection(db.messages.where({ ...where, pinned: false }).sort("created_at", "desc").limit(limit));

  const narrowed = category !== null || query !== "";
  const loading = (pinned.loadState === "loading" || rest.loadState === "loading") && pinned.items.length + rest.items.length === 0;
  const nothing = !loading && pinned.items.length === 0 && rest.items.length === 0;

  return (
    <PageCard crumbs={[{ label: project?.name, to: paths.project(projectId) }]}>
      <PageTitle title="Message Board">
        <Button size="sm" asChild>
          <Link to={paths.newMessage(projectId)}>
            <Plus /> New message
          </Link>
        </Button>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter by subject…"
            aria-label="Filter messages"
            className="h-8 w-52 rounded-md border bg-card pl-7 pr-2 text-sm shadow-xs focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
          />
        </div>
        <MoveFromBasecamp tools={["message"]} />
      </PageTitle>

      <div className="mx-auto max-w-3xl">
        <div className="mb-5 flex flex-wrap justify-center gap-1.5" role="group" aria-label="Category">
          <Chip on={category === null} onClick={() => setCategory(null)}>
            All messages
          </Chip>
          {categories.items.map((c) => (
            <Chip key={c.id} on={category === c.id} onClick={() => setCategory(category === c.id ? null : c.id)}>
              {c.emoji && <span aria-hidden className="mr-1">{c.emoji}</span>} {c.name}
            </Chip>
          ))}
        </div>

        {(pinned.error || rest.error) && <ErrorNote className="mb-4">{pinned.error ?? rest.error}</ErrorNote>}
        {loading ? (
          <Loading />
        ) : nothing ? (
          narrowed ? (
            <EmptyState icon={Search} title="No messages match">
              Try another category, or clear the filter.
            </EmptyState>
          ) : (
            <EmptyState icon={MessagesSquare} title="No messages yet" action={<Button asChild><Link to={paths.newMessage(projectId)}>Post the first message</Link></Button>}>
              Post news, ideas and questions here, so everyone can read and reply in one place.
            </EmptyState>
          )
        ) : (
          <>
            {pinned.items.length > 0 && (
              <section className="mb-6">
                <h2 className="flex items-center gap-1.5 border-b pb-1.5 text-sm font-semibold text-muted-foreground">
                  <Pin className="size-3.5" /> Pinned
                </h2>
                <ul className="divide-y">
                  {pinned.items.map((m) => (
                    <MessageRow key={m.id} message={m} showClients={isTeam} />
                  ))}
                </ul>
              </section>
            )}
            <ul className="divide-y border-t">
              {rest.items.map((m) => (
                <MessageRow key={m.id} message={m} showClients={isTeam} />
              ))}
            </ul>
            {rest.items.length >= limit && (
              <div className="mt-4 text-center">
                <Button variant="outline" size="sm" onClick={() => setLimit(limit + PAGE)}>
                  Show older messages
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </PageCard>
  );
});

function Chip({ on, onClick, children }: { on: boolean; onClick(): void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn("inline-flex h-7 items-center gap-1 rounded-full border px-3 text-[13px]", on ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent")}
    >
      {children}
    </button>
  );
}

const MessageRow = observer(function MessageRow({ message, showClients }: { message: Messages; showClients: boolean }) {
  const { byId } = usePeople();
  const { projectId } = useProject();
  const author = personOrName(byId, message.author.id, message["author.name"]);
  const text = excerpt(message.body);
  return (
    <li>
      <Link to={paths.message(projectId, message.id)} className="flex gap-3 rounded-md px-2 py-3.5 hover:bg-muted/50">
        <Avatar person={author} size="lg" tooltip={false} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <h3 className="flex-1 text-[15px] font-bold leading-snug">{message.subject}</h3>
            <CommentCount count={message.comment_count} />
          </div>
          <p className="mt-0.5 line-clamp-2 text-[13px] text-muted-foreground">
            <CategoryLabel message={message} className="text-foreground/80" />
            {message["category.name"] ? " by " : "By "}
            {author?.name ?? "someone"}
            {" · "}
            <Tooltip content={formatStamp(message.created_at)}>
              <span>{formatWhen(message.created_at)}</span>
            </Tooltip>
            {text && <> · {text}</>}
          </p>
          {showClients && message.client_visible && <ClientsSeeIt className="mt-1" />}
        </div>
      </Link>
    </li>
  );
});
