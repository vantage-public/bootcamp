// The Message Board tile on the project page: the latest messages (pinned ones first) with
// author, subject and the opening words. One query of the newest few, one of the pinned.
import { observer, useCollection } from "@vantage-ui/client/react";
import { Pin } from "lucide-react";
import type { Messages } from "@/vantage.gen";
import { ToolTile, TileEmpty } from "@/components/ToolTile";
import { Avatar } from "@/components/Avatar";
import { useDb } from "@/lib/db";
import { usePeople, personOrName } from "@/lib/people";
import { paths } from "@/lib/paths";
import type { ToolTileProps } from "../types";
import { excerpt } from "./parts";

const Tile = observer(function Tile({ projectId }: ToolTileProps) {
  const db = useDb();
  const pinned = useCollection(db.messages.where({ project: projectId, pinned: true }).sort("created_at", "desc").limit(2));
  const latest = useCollection(db.messages.where({ project: projectId, pinned: false }).sort("created_at", "desc").limit(4));
  const rows = [...pinned.items, ...latest.items].slice(0, 4);
  const settled = pinned.loadState !== "loading" && latest.loadState !== "loading";
  return (
    <ToolTile title="Message Board" to={paths.messages(projectId)}>
      {settled && rows.length === 0 ? (
        <TileEmpty>Post announcements, ideas and questions, and keep the replies together.</TileEmpty>
      ) : (
        <ul className="flex flex-col gap-3 px-1">
          {rows.map((m) => (
            <TileRow key={m.id} message={m} />
          ))}
        </ul>
      )}
    </ToolTile>
  );
});

const TileRow = observer(function TileRow({ message }: { message: Messages }) {
  const { byId } = usePeople();
  const author = personOrName(byId, message.author.id, message["author.name"]);
  return (
    <li className="flex gap-2">
      <Avatar person={author} size="sm" tooltip={false} />
      <div className="min-w-0 flex-1 leading-snug">
        <p className="flex items-center gap-1 truncate font-semibold">
          {message.pinned && <Pin className="size-3 shrink-0 text-muted-foreground" aria-label="Pinned" />}
          <span className="truncate">{message.subject}</span>
        </p>
        <p className="line-clamp-2 text-xs text-muted-foreground">{excerpt(message.body, 120) || (message["category.name"] ?? "")}</p>
      </div>
    </li>
  );
});

export default Tile;
