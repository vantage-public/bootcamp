import type { ReactNode } from "react";
import { Link } from "react-router";
import { cn } from "@/lib/utils";

/**
 * The frame of a tool's tile on the project page: its name on top, a short live preview inside,
 * the whole tile a link to the tool. Every src/tools/<tool>/Tile.tsx renders one.
 */
export function ToolTile({ title, to, children, className }: { title: string; to: string; children?: ReactNode; className?: string }) {
  return (
    <Link
      to={to}
      className={cn(
        "group flex h-64 flex-col overflow-hidden rounded-lg border bg-card p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-ring/40 hover:shadow-md",
        className,
      )}
    >
      <h3 className="mb-2 text-center text-[15px] font-bold">{title}</h3>
      <div className="relative min-h-0 flex-1 overflow-hidden text-[13px]">
        {children}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-card" />
      </div>
    </Link>
  );
}

/** What a tile shows when its tool has nothing yet. */
export function TileEmpty({ children }: { children: ReactNode }) {
  return <p className="px-2 pt-6 text-center text-muted-foreground">{children}</p>;
}
