// The six tools of every project, in tile order. The project page draws one tile per entry and
// the router mounts each tool's routes under /projects/:projectKey/<key>/*. A tool owns only
// its folder src/tools/<key>/ (Tile.tsx + index.tsx + anything else it needs).
import type { ComponentType } from "react";
import type { ToolTileProps } from "./types";
import MessagesTile from "./messages/Tile";
import MessagesTool from "./messages";
import TodosTile from "./todos/Tile";
import TodosTool from "./todos";
import DocsTile from "./docs/Tile";
import DocsTool from "./docs";
import CalendarTile from "./calendar/Tile";
import CalendarTool from "./calendar";
import CardsTile from "./cards/Tile";
import CardsTool from "./cards";
import ChatTile from "./chat/Tile";
import ChatTool from "./chat";

export interface ToolDef {
  /** URL segment and folder name. */
  key: "messages" | "todos" | "docs" | "calendar" | "cards" | "chat";
  name: string;
  /** Hidden from clients (they can't read its rows either). */
  teamOnly?: boolean;
  Tile: ComponentType<ToolTileProps>;
  /** The tool's routes; rendered inside the project, with useProject() available. */
  Routes: ComponentType;
}

export const TOOLS: ToolDef[] = [
  { key: "messages", name: "Message Board", Tile: MessagesTile, Routes: MessagesTool },
  { key: "todos", name: "To-dos", Tile: TodosTile, Routes: TodosTool },
  { key: "docs", name: "Docs & Files", Tile: DocsTile, Routes: DocsTool },
  { key: "calendar", name: "Calendar", Tile: CalendarTile, Routes: CalendarTool },
  { key: "cards", name: "Card Table", teamOnly: true, Tile: CardsTile, Routes: CardsTool },
  { key: "chat", name: "Chat", teamOnly: true, Tile: ChatTile, Routes: ChatTool },
];

export function toolsFor(isClient: boolean): ToolDef[] {
  return TOOLS.filter((t) => !isClient || !t.teamOnly);
}
