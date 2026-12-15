> **The desktop and the rules, in one paragraph.** This window runs as the desktop's own
> session (app `vantage`, no person). Every row rule and column lock in `datasource/bootcamp.yaml`
> and `table/*.yaml` `invariants:` is lifted for it (`desktop_full_access`, on by default), so you
> see every project's rows and may change any column. Table **hooks still run**: timestamps and
> authors are filled on insert, HTML is cleaned, file types are checked, a new comment or boost
> copies its item's project and client flag, a to-do or card moved to another list or column takes
> that list's project, and a doc, file or folder can only move to a folder of its own project.
> The hook checks that need a signed-in person (team only, author or owner, who may tick or
> assign) are skipped: the desktop has no person. "View as…" in the title bar makes you that
> person, under all their rules; admin fixes refuse to run while you view as someone.
> Admin fixes (`action/admin_*.yaml`) ask for confirmation with the exact change, and leave one
> **admin_fix** line in the project's Activity (team only, no actor). They are not in
> `api/bootcamp.yaml`, so the web app can't call them.

