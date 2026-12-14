// The Docs & Files tile on the project page. Placeholder: chunk 05 (docs and files) replaces it with a live preview.
import { ToolTile, TileEmpty } from "@/components/ToolTile";
import { paths } from "@/lib/paths";
import type { ToolTileProps } from "../types";

export default function Tile({ projectId }: ToolTileProps) {
  return (
    <ToolTile title="Docs & Files" to={paths.tool(projectId, "docs")}>
      <TileEmpty>Coming soon.</TileEmpty>
    </ToolTile>
  );
}
