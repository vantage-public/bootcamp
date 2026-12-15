// To-dos: every route under /projects/:projectKey/todos/*.
import { Route, Routes } from "react-router";
import { TodosPage } from "./TodosPage";
import { TodolistPage } from "./TodolistPage";
import { TodoPage } from "./TodoPage";

export default function TodosTool() {
  return (
    <Routes>
      <Route index element={<TodosPage />} />
      <Route path="lists/:listKey" element={<TodolistPage />} />
      <Route path=":todoKey" element={<TodoPage />} />
    </Routes>
  );
}
