// Calendar: every route under /projects/:projectKey/calendar/*.
import { Route, Routes } from "react-router";
import { CalendarPage } from "./CalendarPage";
import { EventPage } from "./EventPage";
import { EventFormPage } from "./EventForm";

export default function CalendarTool() {
  return (
    <Routes>
      <Route index element={<CalendarPage />} />
      <Route path="new" element={<EventFormPage />} />
      <Route path=":eventKey" element={<EventPage />} />
      <Route path=":eventKey/edit" element={<EventFormPage />} />
    </Routes>
  );
}
