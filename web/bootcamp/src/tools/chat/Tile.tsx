// The Chat tile on the project page (team only): the last few lines, live.
import { observer, useCollection } from "@vantage-ui/client/react";
import { Paperclip } from "lucide-react";
import { ToolTile, TileEmpty } from "@/components/ToolTile";
import { Avatar } from "@/components/Avatar";
import { useDb } from "@/lib/db";
import { usePeople, personOrName } from "@/lib/people";
import { paths } from "@/lib/paths";
import type { ToolTileProps } from "../types";

const Tile = observer(function Tile({ projectId }: ToolTileProps) {
  const db = useDb();
  const { byId } = usePeople();
  const { items, loadState } = useCollection(db.chat_lines.where({ project: projectId }).sort("created_at", "desc").limit(5));
  return (
    <ToolTile title="Chat" to={paths.tool(projectId, "chat")}>
      {loadState !== "loading" && items.length === 0 ? (
        <TileEmpty>Quick questions and casual talk with the team.</TileEmpty>
      ) : (
        <ul className="flex flex-col gap-2 px-1">
          {items.map((l) => {
            const who = personOrName(byId, l.author.id, l["author.name"]);
            return (
              <li key={l.id} className="flex items-start gap-2">
                <Avatar person={who} size="sm" tooltip={false} />
                <p className="line-clamp-2 min-w-0 flex-1 leading-snug">
                  <span className="font-semibold">{who?.name.split(/\s+/)[0] ?? "Someone"}</span>{" "}
                  {l.body || (l.filename && (
                    <span className="text-muted-foreground">
                      <Paperclip className="inline size-3" /> {l.filename}
                    </span>
                  ))}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </ToolTile>
  );
});

export default Tile;
