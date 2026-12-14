// The Calendar tile on the project page. Placeholder: chunk 03 (calendar) replaces it with a live preview.
import { ToolTile, TileEmpty } from "@/components/ToolTile";
import { paths } from "@/lib/paths";
import type { ToolTileProps } from "../types";

export default function Tile({ projectId }: ToolTileProps) {
  return (
    <ToolTile title="Calendar" to={paths.tool(projectId, "calendar")}>
      <TileEmpty>Coming soon.</TileEmpty>
    </ToolTile>
  );
}
