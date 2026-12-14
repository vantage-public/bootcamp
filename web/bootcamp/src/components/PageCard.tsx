import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Breadcrumbs, type Crumb } from "./Breadcrumbs";

/**
 * The white sheet every screen sits on, centred on the soft background. `crumbs` draw the
 * trail along its top edge with `actions` on the right (bookmark, menu).
 */
export function PageCard({ crumbs, actions, children, width = "default", className }: { crumbs?: Crumb[]; actions?: ReactNode; children: ReactNode; width?: "narrow" | "default" | "wide"; className?: string }) {
  const max = width === "narrow" ? "max-w-3xl" : width === "wide" ? "max-w-6xl" : "max-w-5xl";
  return (
    <div className={cn("mx-auto w-full px-3 pb-6", max)}>
      <div className={cn("min-h-[calc(100vh-8.5rem)] rounded-lg border bg-card shadow-sm", className)}>
        {(crumbs || actions) && (
          <div className="flex items-center justify-between gap-3 border-b px-5 py-2.5">
            {crumbs ? <Breadcrumbs items={crumbs} /> : <span />}
            {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
          </div>
        )}
        <div className="px-6 py-6 sm:px-10">{children}</div>
      </div>
    </div>
  );
}

/** The big centred page title with optional buttons under it. */
export function PageTitle({ title, children, className }: { title: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-6 flex flex-col items-center gap-3 text-center", className)}>
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      {children && <div className="flex flex-wrap items-center justify-center gap-2">{children}</div>}
    </div>
  );
}
