# Vantage 1.20.0

## Relation rules on SurrealDB

- Wanted: "rows of projects I'm a member of" as a relation rule, `table.where(|t| t.ref("project").exists())`, as multi-tenant.md recommends.
- Tried: the rule on a SurrealDB datasource.
- Happened: every build failed with "`where(|t| …)` needs a backend that takes relation rules; this table's doesn't". The skill doesn't say SurrealDB is excluded.
- Workaround: `table.with_condition(surreal::expr("project IN (SELECT VALUE project FROM membership WHERE person = type::record('person', {}))", [key]))`. That has three costs. Scenario tests can't run raw rules, so they run as the desktop. The rule is checked on each write, not at commit, so `create_project` needs exceptions to insert a project before its owner's membership. And `type::record("person:<uuid-with-dashes>")` matches nothing, so the rule has to split the key out of `session.person`.

## MCP data tools lost the project after an access-test run

- Wanted: `run_data_script` and `list_models` after `access_test_run`.
- Tried: two `access_test_run` calls in a row, then `run_data_script`.
- Happened: from then on `run_data_script` answered "no project is open yet", `list_models` returned `[]`, and saved YAML stopped reloading (`api_status` `last_reload` stayed at the time before the run). `ui_tree`, `test_run` and `access_test_run` kept working.
- Workaround: none from the agent side; reopen the project.

## Inserted ids come back without their table

- Wanted: one id shape everywhere.
- Tried: `table("project").insert(…)` and `session.sign_up(…)` in an action body on SurrealDB.
- Happened: the value is the bare key (`01a273c8-…`), while reads give `project:01a273c8-…`. Scenario tests give bare keys for both.
- Workaround: actions add the `<table>:` prefix before they return an id to a web client.

## No way to get a temp path for bytes fetched by a cmd tool

- Wanted: download a file with a cmd tool and store it with `put_file` in a new row ("Move from Basecamp" uploads).
- Tried: `save_to_file` on the new row's empty binary column, to get a path in the run's temp dir.
- Happened: ``upload row `…` has no `file` ``. `put_file` reads only the run's temp dir, and `save_to_file` is the only way to get a path there.
- Workaround: insert the row with a one-byte placeholder (`file: blob(1)`), `save_to_file` it, let the cmd script write the download over that path, then `put_file` it. A `temp_path()` (or `save_to_file` on an empty column) would remove the placeholder step.

## A running action is cancelled when another file reloads

- Wanted: a long `kind: script` run (a move from Basecamp: reads, an atomic block, a download) to finish while other agents edit the project.
- Tried: `actions.move_from_basecamp(…)` from `run_data_script` while another agent saved `table/todo_assignee.yaml`.
- Happened: the run stopped with `vantage:dialog-cancelled` after its atomic block had committed and before the download; the log shows the table reload just before.
- Workaround: the action is safe to run again (it skips what was copied and finishes the download and trash).

## Sign-up can't claim an existing identity row

- Wanted: someone signing up with the email of a row made earlier without a password (a person moved from Basecamp) keeps that row and its id.
- Tried: `session.sign_up(#{ id: <existing id>, … })` after deleting the row; looked for a signed-out way to set a password on an existing identity.
- Happened: ``session.sign_up: `id` is assigned by `sign_up` ``. `session.set_password` runs only on the desktop, and the identity table is reachable only through the session built-ins.
- Workaround: sign_up makes a new account and moves every link from the placeholder to it, then deletes the placeholder (21 link columns listed in `action/sign_up.yaml`). A verb such as `session.claim(id, password_hash)` for an identity with no password would keep the id.

## cmd tables can't be limited to a role in an API

- Wanted: serve the Basecamp items still to move (a cmd table) to team members only, never to clients.
- Tried: looked for a way to put a row rule or a session check on a cmd table or its API entity.
- Happened: datasource `invariants:` fail the load on `cmd`, and an entity's `scope:` only narrows by column.
- Workaround: the list is an action (`basecamp_items`) whose body checks the caller's membership role; the web app calls it instead of reading an entity.
