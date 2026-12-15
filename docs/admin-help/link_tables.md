# Steps, assignees and participants

These pages are not in the menu: their rows show as tabs on their to-do, card or event. They
exist so those tabs get readable columns.

- `todo_step`: a to-do's steps (title, assignee, due, done). The `todo_step` validate hook
  enforces, for signed-in people, who may tick a step and who may assign it; it refuses every
  signed-in person when the step's to-do can't be read.
- `todo_assignee`: who a to-do is assigned to (one per to-do and person). Team only on the web.
- `card_step`, `card_assignee`: a card's steps and assignees; team only.
- `event_participant`: who takes part in an event; only the team changes them.

Each carries `project`, stamped from its parent on insert. A row whose to-do, card or event was
deleted stays behind: *Remove left-behind rows* on To-dos deletes them.
