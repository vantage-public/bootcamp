// Chat: every route under /projects/:projectKey/chat/* (team only). Placeholder: chunk 06 owns this folder.
import { Route, Routes } from "react-router";
import { ToolPlaceholder } from "@/components/ToolPlaceholder";

export default function ChatTool() {
  return (
    <Routes>
      <Route index element={<ToolPlaceholder title="Chat" />} />
    </Routes>
  );
}
