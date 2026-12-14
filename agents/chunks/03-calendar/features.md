# 03 Calendar: features

| feature | frontend | backend | database | status | scenario | notes |
|---|---|---|---|---|---|---|
| Month grid and Agenda (next 6 weeks) | tools/calendar/CalendarPage.tsx (FullCalendar 6.1.19 daygrid, list, interaction) | api events (`until` column + filter added) | event | built | | the days on screen drive the queries (`starts_at < end`, `until >= start`) |
| Dated to-dos and to-do steps, read-only, linking to the to-do | CalendarPage.tsx | api todos (due_on), todo_steps (`todo.title`, `project.name`, `title` filter added) | todo, todo_step | built | | done ones struck through; "To-do in <list>" / "Step of <to-do>" |
| Filter box (title) | CalendarPage.tsx | events/todos/todo_steps `title` filters | | built | | |
| Click a day → new event on it | CalendarPage.tsx `dateClick` | | | built | | |
| New event: title, all day or start/end, notes, participants, "Visible to clients" | tools/calendar/EventForm.tsx | action/add_event.yaml (new, atomic, activity line) | event, event_participant, activity | built | | clients get no toggle and always add client-visible events; team-only refused by the event hook (checked as Clara); participants of a team-only event are picked from the team only |
| Edit event (creator or owner), participants added/removed | EventForm.tsx | events patch, event_participants create/delete, set_client_visible | | built | | an end can't be cleared by a patch (null refused, FEEDBACK.md): "no end" is saved as end = start and read as no end |
| Event page: when (local time + zone), with, clients, notes, boosts, comments | tools/calendar/EventPage.tsx | Comments, Boosts | comment, boost | built | | Clara commented on a client-visible event (checked) |
| Delete with confirm (creator or owner) | EventPage.tsx | action/delete_event.yaml (new); events entity `deny: insert, delete` | event + participants, comments, boosts, activity, bookmarks | built | | |
| Times in the viewer's time zone; all-day events as calendar days | tools/calendar/when.ts | | | built | | checked in a New York browser: 10:00 UTC shows 5:00 AM, all-day Launch day stays on Dec 22; inclusive all-day end (Basecamp's) shown through its last day |
| Tile: mini month with event days + next 3 | tools/calendar/Tile.tsx | | | built | | two queries |
| My Events: upcoming events I'm in, my dated to-dos and steps | pages/my/MyEvents.tsx | event_participant calculated columns event_starts_at/ends_at/all_day/until + project.name; todo_assignees filter `todo_due_on` | | built | | three queries, laid out by day; ongoing events show under today |
| Move from Basecamp | CalendarPage.tsx `<MoveFromBasecamp tools={["event"]} />` | move_from_basecamp | | built | | tried live: "Office closed" 10603074661 (Dec 24 – Jan 1 all day), restored, copy deleted |
| Recurring events, reminders | | | | postponed | | not in scope |
| Drag an event to another day | | | | postponed | | interaction plugin is loaded; editing is through the form |
| Edit/delete enforced on the server for non-creators | | | | partly | | page-level only, as for messages |
