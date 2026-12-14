# 04 Card table: features

Web app `web/bootcamp/src/tools/cards/`; backend actions in `action/`. Team only (owners and
members of the project); clients get no tile, no route and no rows.

| feature | frontend | backend | database | status | scenario | notes |
|---|---|---|---|---|---|---|
| Board: triage row on top, columns, Not now / Done collapsed on the right | CardTablePage.tsx | | card_column, card | built | | 3 queries for the whole board; Not now / Done open in place and take drops while collapsed |
| Column header: colour bar, name, count, menu | ColumnHeader.tsx | | card_column | built | | checked in the browser as Ben |
| Rename, change colour (10 of our own), move left/right | ColumnHeader.tsx | | card_column | built | | plain patches; no column drag |
| Delete a column with confirm; its cards go to triage | ColumnHeader.tsx | action/delete_card_column.yaml | card, card_column | built | | Triage, Not now, Done can't be deleted; checked: probe card landed in triage |
| Add a column | CardTablePage.tsx (AddColumn) | | card_column | built | | |
| "On hold" section inside a column | CardTablePage.tsx (ColumnCards) | action/move_card.yaml | card.on_hold | built | | shown when it has cards, or as a drop area while dragging; also a tick on the card page |
| Card face: title, by/when, assignees, due, steps n/m, comment count, notes marker | CardItem.tsx | | rollups step_count, steps_done, comment_count | built | | |
| Add a card (top button into triage, "Add a card" under each column) with assignees and due | AddCardForm.tsx | action/add_card.yaml | card, card_assignee, activity | built | | "created" activity line |
| Drag within and between columns (dnd-kit), live for other viewers | CardTablePage.tsx | action/move_card.yaml | card.position, card_column, activity | built | | renumbers the section in one atomic run; "moved" line only on a column change; checked Ada dragging, Ben's board updating |
| Filter cards by title (server side) | CardTablePage.tsx | api/bootcamp.yaml cards filter `title` | | built | | dragging is off while filtering |
| Card page: title, notes (TipTap), assignees, due, steps, boosts, comments | CardPage.tsx, CardSteps.tsx | | card, card_step, card_assignee, comment, boost | built | | CardSteps is a copy of the to-dos' Subtasks over card_steps (a shared steps component would replace both) |
| Move to column / on hold from the card page | CardPage.tsx | action/move_card.yaml | | built | | |
| Delete a card with confirm | CardPage.tsx | action/delete_card.yaml | steps, assignees, comments, boosts, activity, bookmarks | built | | exception on the comment, boost, bookmark rules |
| Project-page tile: columns with colour and count | Tile.tsx | | card_column.card_count | built | | 1 query |
| Move from Basecamp (tool `card`) | MoveFromBasecamp in the title row | action/move_from_basecamp.yaml | | built | | tried live: "Calendar Tetris" from Making a Podcast (on hold, steps, comment), restored in Basecamp after |
| Clients: none of it | registry teamOnly + page guard on role | card rules, lib/team.rhai | | built | | checked as Clara (no tile, route redirects, 0 rows, move refused) and Dan (sees hiring's table, not the bakery's) |
| Watchers per column, card colours, column drag, card archive | | | | postponed | | not in the scope |
| Clearing a card's due date | CardPage.tsx | | | partly | | a null patch can't clear a SurrealDB option field (FEEDBACK.md); notes clear to "" |
