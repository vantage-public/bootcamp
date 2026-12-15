// The To-dos tile on the project page: each list with its progress pie and the first open to-dos.
import { observer, useCollection } from "@vantage-ui/client/react";
import { ToolTile, TileEmpty } from "@/components/ToolTile";
import { useDb } from "@/lib/db";
import { paths } from "@/lib/paths";
import type { ToolTileProps } from "../types";
import { ProgressPie } from "./ProgressPie";

const Tile = observer(function Tile({ projectId }: ToolTileProps) {
  const db = useDb();
  const lists = useCollection(db.todolists.where({ project: projectId }).sort("position", "asc").limit(6));
  return (
    <ToolTile title="To-dos" to={paths.todos(projectId)}>
      {lists.loadState !== "loading" && lists.items.length === 0 ? (
        <TileEmpty>Make lists of work that needs doing, assign items, and tick them off.</TileEmpty>
      ) : (
        <ul className="flex flex-col gap-2 px-1">
          {lists.items.map((l) => (
            <li key={l.id} className="flex items-center gap-2">
              <ProgressPie done={l.done_count ?? 0} total={l.todo_count ?? 0} size={16} />
              <span className="min-w-0 flex-1 truncate font-medium">{l.name}</span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {l.done_count ?? 0}/{l.todo_count ?? 0}
              </span>
            </li>
          ))}
        </ul>
      )}
    </ToolTile>
  );
});

export default Tile;
