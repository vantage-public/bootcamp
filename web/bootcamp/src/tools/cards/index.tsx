// Card Table: every route under /projects/:projectKey/cards/* (team only).
import { Route, Routes } from "react-router";
import { CardTablePage } from "./CardTablePage";
import { CardPage } from "./CardPage";

export default function CardsTool() {
  return (
    <Routes>
      <Route index element={<CardTablePage />} />
      <Route path=":cardKey" element={<CardPage />} />
    </Routes>
  );
}
