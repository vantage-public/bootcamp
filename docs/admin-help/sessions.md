# Sessions

**Shows** table `session` (the file `session` under `table/`, datasource `auth`, the session table named in
`application.yaml` `session:`): one row per web sign-in. The row id is the SHA-256 of the
token, so the token itself is never stored or shown. Rows come only from the `create` session step
(`sign_in`, `sign_up`); a session lasts 30 days (`expires_at`, schema default) and is valid while
`expires_at` is in the future (`valid:` in `application.yaml`). The desktop's own session and "View as…" have
no row.

**Columns**: *Person*, *Name* and *Kind* (copied into the session at sign-in; *Kind* is a hint,
rules read the membership role), *Expires*.

**Actions (right-click a row)**
- *Sign this person out everywhere* (`admin_sign_out`): the `end_all` session step deletes every session
  row of that person, not only this one. One admin_fix line in each of their projects.

**Edit directly**: nothing. Vantage takes no insert or patch on the session table; add, edit
and delete are off.

**Related**: People (*Sign out everywhere*, *Set a temporary password…*, its Sessions tab).
