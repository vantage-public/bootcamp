// Docs & Files: every route under /projects/:projectKey/docs/*.
import { Route, Routes } from "react-router";
import { FolderPage } from "./FolderPage";
import { DocPage, NewDocPage } from "./DocPage";
import { FilePage } from "./FilePage";

export default function DocsTool() {
  return (
    <Routes>
      <Route index element={<FolderPage />} />
      <Route path="folders/:folderKey" element={<FolderPage />} />
      <Route path="new" element={<NewDocPage />} />
      <Route path="docs/:docKey" element={<DocPage />} />
      <Route path="files/:uploadKey" element={<FilePage />} />
    </Routes>
  );
}
