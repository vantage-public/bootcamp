// The Message Board tile on the project page. Placeholder: chunk 02 (message board) replaces it with a live preview.
import { ToolTile, TileEmpty } from "@/components/ToolTile";
import { paths } from "@/lib/paths";
import type { ToolTileProps } from "../types";

export default function Tile({ projectId }: ToolTileProps) {
  return (
    <ToolTile title="Message Board" to={paths.tool(projectId, "messages")}>
      <TileEmpty>Coming soon.</TileEmpty>
    </ToolTile>
  );
}
