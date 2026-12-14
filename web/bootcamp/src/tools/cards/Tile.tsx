// The Card Table tile on the project page (team only): each column with its colour and card count.
import { observer, useCollection } from "@vantage-ui/client/react";
import { ToolTile, TileEmpty } from "@/components/ToolTile";
import { useDb } from "@/lib/db";
import { paths } from "@/lib/paths";
import type { ToolTileProps } from "../types";

const ORDER = ["triage", "column", "not_now", "done"];

const Tile = observer(function Tile({ projectId }: ToolTileProps) {
  const db = useDb();
  const cols = useCollection(db.card_columns.where({ project: projectId }).sort("position", "asc"));
  const shown = ORDER.flatMap((k) => cols.items.filter((c) => c.kind === k));
  const total = cols.items.reduce((n, c) => n + (c.card_count ?? 0), 0);
  return (
    <ToolTile title="Card Table" to={paths.tool(projectId, "cards")}>
      {cols.loadState !== "loading" && total === 0 ? (
        <TileEmpty>Move work through stages: ideas in triage, then a card per piece of work, column by column.</TileEmpty>
      ) : (
        <ul className="flex flex-col gap-1.5 px-1">
          {shown.map((c) => (
            <li key={c.id} className="flex items-center gap-2">
              <span className="h-3.5 w-1 shrink-0 rounded-full" style={{ backgroundColor: c.color ?? "#a5a5a5" }} />
              <span className="min-w-0 flex-1 truncate">{c.name}</span>
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{c.card_count ?? 0}</span>
            </li>
          ))}
        </ul>
      )}
    </ToolTile>
  );
});

export default Tile;
