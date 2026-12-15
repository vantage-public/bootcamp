# Basecamp projects

**Shows** table `bc_project` (`table/bc_project.yaml`): the Basecamp account's projects, read
live from Basecamp through the `cmd` datasource `basecamp` (`scripts/bc_cmd.py projects`) each
time the page opens. Read-only; nothing is stored. The sample project "Making a Podcast" is added
by id (Basecamp's list leaves it out).

**Columns**: *Basecamp id* (what a linked project's *Basecamp id* holds), *Name*, *Status*
(active, archived, playgrounded), *Link* (open it in Basecamp).

**Rules.** None on this table (`cmd` tables take no row rules). On the web the list is served
only through the `basecamp_projects` action, to people who own a project.

**Actions**: none. Link a project from the web app (owners); unlink on Linked projects.

**Related**: Linked projects.
