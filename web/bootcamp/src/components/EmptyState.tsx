import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** A quiet "nothing here yet" block with an optional action. */
export function EmptyState({ icon: Icon, title, children, action, className }: { icon?: LucideIcon; title: string; children?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-2 px-4 py-10 text-center", className)}>
      {Icon && <Icon className="size-8 text-muted-foreground/60" strokeWidth={1.5} />}
      <p className="font-medium">{title}</p>
      {children && <div className="max-w-sm text-sm text-muted-foreground">{children}</div>}
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}

/** "Loading…" in the same place a list will appear. */
export function Loading({ className, label = "Loading…" }: { className?: string; label?: string }) {
  return <p className={cn("py-6 text-center text-sm text-muted-foreground", className)}>{label}</p>;
}

/** A refusal or failure shown where the content would be. */
export function ErrorNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p role="alert" className={cn("rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive", className)}>
      {children}
    </p>
  );
}
