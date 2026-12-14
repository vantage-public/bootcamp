import { observer, useCollection } from "@vantage-ui/client/react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { useDb } from "@/lib/db";
import { useMe } from "@/lib/session";
import { errorText } from "@/lib/actions";
import { cn } from "@/lib/utils";

/** My stars (private to me), one shared collection for every star button on screen. */
export function useMyStars() {
  const db = useDb();
  const { items, loadState } = useCollection(db.stars.sort("created_at", "asc"));
  const byProject = new Map(items.map((s) => [s.project.id ?? "", s]));
  return { stars: items, byProject, loading: loadState === "loading" || loadState === "idle" };
}

/** Pin a project to the top of Home. */
export const StarButton = observer(function StarButton({ projectId, className }: { projectId: string; className?: string }) {
  const db = useDb();
  const me = useMe();
  const { byProject } = useMyStars();
  const star = byProject.get(projectId);

  async function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const r = star ? await star.delete() : await db.stars.create({ project: projectId, person: me.id });
    if (!r.ok) toast.error(errorText(r.error));
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={!!star}
      aria-label={star ? "Unpin from the top" : "Pin to the top"}
      title={star ? "Unpin from the top" : "Pin to the top"}
      className={cn("rounded p-1 hover:bg-accent", star ? "text-amber-500" : "text-muted-foreground/50 hover:text-muted-foreground", className)}
    >
      <Star className={cn("size-4", star && "fill-current")} />
    </button>
  );
});
