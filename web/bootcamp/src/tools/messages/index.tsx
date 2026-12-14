// Message Board: every route under /projects/:projectKey/messages/*. Placeholder: chunk 02 owns this folder.
import { Route, Routes } from "react-router";
import { ToolPlaceholder } from "@/components/ToolPlaceholder";

export default function MessagesTool() {
  return (
    <Routes>
      <Route index element={<ToolPlaceholder title="Message Board" />} />
    </Routes>
  );
}
