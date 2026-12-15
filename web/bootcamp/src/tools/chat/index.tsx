// Chat: every route under /projects/:projectKey/chat/* (team only: the registry hides it from
// clients, and the row rules give them no lines).
import { Route, Routes } from "react-router";
import { ChatPage } from "./ChatPage";

export default function ChatTool() {
  return (
    <Routes>
      <Route index element={<ChatPage />} />
    </Routes>
  );
}
