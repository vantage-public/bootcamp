import { Fragment } from "react";
import { Link } from "react-router";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Crumb {
  label: string | null | undefined;
  to?: string;
}

/** "Project › To-dos › Launch checklist": the trail at the top of a page card. */
export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={cn("flex min-w-0 flex-wrap items-center gap-1 text-[13px]", className)}>
      {items.map((c, i) => (
        <Fragment key={i}>
          {i > 0 && <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />}
          {c.to ? (
            <Link to={c.to} className="truncate font-semibold text-foreground hover:underline">
              {c.label ?? "…"}
            </Link>
          ) : (
            <span className="truncate text-muted-foreground">{c.label ?? "…"}</span>
          )}
        </Fragment>
      ))}
    </nav>
  );
}
