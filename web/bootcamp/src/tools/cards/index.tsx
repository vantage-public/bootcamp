// Card Table: every route under /projects/:projectKey/cards/* (team only). Placeholder: chunk 04 owns this folder.
import { Route, Routes } from "react-router";
import { ToolPlaceholder } from "@/components/ToolPlaceholder";

export default function CardsTool() {
  return (
    <Routes>
      <Route index element={<ToolPlaceholder title="Card Table" />} />
    </Routes>
  );
}
