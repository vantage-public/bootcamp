// Calendar: every route under /projects/:projectKey/calendar/*. Placeholder: chunk 03 owns this folder.
import { Route, Routes } from "react-router";
import { ToolPlaceholder } from "@/components/ToolPlaceholder";

export default function CalendarTool() {
  return (
    <Routes>
      <Route index element={<ToolPlaceholder title="Calendar" />} />
    </Routes>
  );
}
