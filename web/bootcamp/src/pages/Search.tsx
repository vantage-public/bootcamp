// /search?q=…: every project and item whose title contains the text, across my projects
// (more per kind than the jump box), grouped by kind.
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { SearchX } from "lucide-react";
import { PageCard, PageTitle } from "@/components/PageCard";
import { EmptyState, ErrorNote, Loading } from "@/components/EmptyState";
import { Input } from "@/components/ui/input";
import { formatStamp } from "@/lib/format";
import { HitIcon, hitPath, KIND_GROUPS, useSearchItems } from "@/shell/JumpBox";

export function Search() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const [text, setText] = useState(q);
  useEffect(() => setText(q), [q]);
  // Typing updates the address (replace, so Back leaves the page) and the results follow it.
  useEffect(() => {
    const t = setTimeout(() => {
      if (text.trim() !== q) setParams(text.trim() ? { q: text.trim() } : {}, { replace: true });
    }, 300);
    return () => clearTimeout(t);
  }, [text, q, setParams]);
  const { hits, error, busy } = useSearchItems(q, 25, 0);

  return (
    <PageCard width="narrow">
      <PageTitle title="Search" />
      <div className="mx-auto max-w-2xl">
        <Input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Search projects, to-dos, messages, events, cards, docs and files…" aria-label="Search" className="h-10" />
        <div className="mt-6">
          {q.trim().length < 2 ? (
            <p className="text-center text-sm text-muted-foreground">Type at least two letters. Titles in all your projects are searched.</p>
          ) : error ? (
            <ErrorNote>{error}</ErrorNote>
          ) : !hits || busy ? (
            <Loading label="Searching…" />
          ) : hits.length === 0 ? (
            <EmptyState icon={SearchX} title={`Nothing matches “${q}”`}>
              Only titles are searched. Try a shorter or different word.
            </EmptyState>
          ) : (
            <div className="flex flex-col gap-6">
              {KIND_GROUPS.map(({ kind, heading }) => {
                const rows = hits.filter((h) => h.kind === kind);
                if (rows.length === 0) return null;
                return (
                  <section key={kind}>
                    <h2 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {heading} <span className="font-normal">({rows.length}{rows.length >= 25 ? "+" : ""})</span>
                    </h2>
                    <ul className="divide-y rounded-md border">
                      {rows.map((h) => {
                        const to = hitPath(h);
                        return (
                          <li key={`${h.kind}:${h.id}`}>
                            <Link to={to ?? "#"} className="flex items-center gap-3 px-3 py-2.5 hover:bg-accent/50">
                              <HitIcon hit={h} />
                              <span className={h.completed ? "min-w-0 flex-1 truncate text-muted-foreground line-through" : "min-w-0 flex-1 truncate"}>{h.title || "Untitled"}</span>
                              {h.starts_at && <span className="shrink-0 text-xs text-muted-foreground">{formatStamp(h.starts_at)}</span>}
                              {h.kind !== "project" && <span className="max-w-[40%] shrink-0 truncate text-xs text-muted-foreground">{h.project_name}</span>}
                              {h.archived && <span className="shrink-0 text-xs text-muted-foreground">Archived</span>}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </PageCard>
  );
}
