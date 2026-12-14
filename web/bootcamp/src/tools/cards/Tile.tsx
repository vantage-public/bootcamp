// The Card Table tile on the project page (team only). Placeholder: chunk 04 (card table) replaces it with a live preview.
import { ToolTile, TileEmpty } from "@/components/ToolTile";
import { paths } from "@/lib/paths";
import type { ToolTileProps } from "../types";

export default function Tile({ projectId }: ToolTileProps) {
  return (
    <ToolTile title="Card Table" to={paths.tool(projectId, "cards")}>
      <TileEmpty>Coming soon.</TileEmpty>
    </ToolTile>
  );
}
