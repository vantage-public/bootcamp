// Message Board: every route under /projects/:projectKey/messages/*.
import { Route, Routes } from "react-router";
import { MessagesPage } from "./MessagesPage";
import { MessagePage } from "./MessagePage";
import { MessageFormPage } from "./MessageForm";

export default function MessagesTool() {
  return (
    <Routes>
      <Route index element={<MessagesPage />} />
      <Route path="new" element={<MessageFormPage />} />
      <Route path=":messageKey" element={<MessagePage />} />
      <Route path=":messageKey/edit" element={<MessageFormPage />} />
    </Routes>
  );
}
