# Card columns

**Shows** table `card_column` (`table/card_column.yaml`): the columns of each project's card
table. Tab: Cards.

**Rules (lifted here).** Team only: rows of projects where the reader's membership is owner or
member (`invariants.id`); clients see no card table. Every project gets Triage, To do, Not now
and Done from `create_project`.

**Columns**
- *Kind*: `triage` (the row on top), `column`, `not_now` and `done` (collapsed on the right).
  A project needs one of each special kind; the web app finds them by kind.
- *Position*: left-to-right order. *Cards*: rollup. *Basecamp id*.

**Actions**: none. On the web, `delete_card_column` sends a deleted column's cards to triage
and refuses the three special kinds.

**Edit directly**: name, colour, position are safe. Don't change *Kind* or delete a special
column. Add and Delete are off (use the web app: its delete keeps the cards).

**Related**: Cards, Projects.
