// The Chat tile on the project page (team only). Placeholder: chunk 06 (chat) replaces it with a live preview.
import { ToolTile, TileEmpty } from "@/components/ToolTile";
import { paths } from "@/lib/paths";
import type { ToolTileProps } from "../types";

export default function Tile({ projectId }: ToolTileProps) {
  return (
    <ToolTile title="Chat" to={paths.tool(projectId, "chat")}>
      <TileEmpty>Coming soon.</TileEmpty>
    </ToolTile>
  );
}
