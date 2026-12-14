// Docs & Files: every route under /projects/:projectKey/docs/*. Placeholder: chunk 05 owns this folder.
import { Route, Routes } from "react-router";
import { ToolPlaceholder } from "@/components/ToolPlaceholder";

export default function DocsTool() {
  return (
    <Routes>
      <Route index element={<ToolPlaceholder title="Docs & Files" />} />
    </Routes>
  );
}
