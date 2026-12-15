// The Docs & Files tile on the project page: the latest images as thumbnails, then the latest
// docs and other files by name. Two queries (clients get only what is visible to them).
import { useEffect } from "react";
import { observer, useCollection } from "@vantage-ui/client/react";
import { File as FileIcon, FileText } from "lucide-react";
import { ToolTile, TileEmpty } from "@/components/ToolTile";
import { useDb } from "@/lib/db";
import { paths } from "@/lib/paths";
import type { ToolTileProps } from "../types";
import { ensureMediaCookie } from "@/lib/mediaCookie";
import { isImage } from "./data";
import { FileImage } from "./Items";

const Tile = observer(function Tile({ projectId }: ToolTileProps) {
  const db = useDb();
  const docs = useCollection(db.docs.where({ project: projectId }).sort("created_at", "desc").limit(4));
  const files = useCollection(db.uploads.where({ project: projectId }).sort("created_at", "desc").limit(6));
  useEffect(() => {
    void ensureMediaCookie();
  }, []);
  const images = files.items.filter((u) => isImage(u.content_type)).slice(0, 3);
  const others = files.items.filter((u) => !isImage(u.content_type));
  const empty = docs.loadState !== "loading" && files.loadState !== "loading" && docs.items.length === 0 && files.items.length === 0;
  return (
    <ToolTile title="Docs & Files" to={paths.tool(projectId, "docs")}>
      {empty ? (
        <TileEmpty>Keep documents, images and files together, in folders.</TileEmpty>
      ) : (
        <div className="flex flex-col gap-2 px-1">
          {images.length > 0 && (
            <div className="grid grid-cols-3 gap-1.5">
              {images.map((u) => (
                <FileImage key={u.id} upload={u} className="aspect-square w-full rounded border" />
              ))}
            </div>
          )}
          <ul className="flex flex-col gap-1.5">
            {docs.items.map((d) => (
              <li key={d.id} className="flex items-center gap-2">
                <FileText className="size-4 shrink-0 text-primary" />
                <span className="min-w-0 truncate">{d.title}</span>
              </li>
            ))}
            {others.map((u) => (
              <li key={u.id} className="flex items-center gap-2">
                <FileIcon className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 truncate">{u.filename}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ToolTile>
  );
});

export default Tile;
