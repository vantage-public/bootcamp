# 12 Final fixes: features

Checked 2026-12-14 with `access_test_run` (106 cases, green), `test_run` (44 steps, yellow only for
the known `client-ticks-their-todo` what-if), `npm run build` and in the browser as Ben (member).

| feature | frontend | backend | database | status | scenario | notes |
|---|---|---|---|---|---|---|
| Invitations readable by the project's team only | | table/invitation.yaml `invariants.email` (exceptions sign_up, accept_invitation, invite_person, revoke_invitation) | invitation:erin added to tests/seed.surql (and live) | built | tests/access/invitations.yaml (Clara, Dan, Ben, Ada) | accept by token and sign-up with a token unchanged (exceptions; scenarios green) |
| Pending invitations in the Invite dialog: Link, Withdraw | pages/project/InviteDialog.tsx `PendingInvitations`; lib/actions.ts | invite_person (link), revoke_invitation (withdraw) | | built | | as Ben: Erin's link shown, a probe invited and withdrawn live, Ada's invitation in hiring shows Link only |
| Author / creator / uploader can't be taken over (placeholder items included) | | table rules `invariants.author` (message, doc), `created_by` (event, folder), `uploaded_by` (upload), exceptions accept_invitation and sign_up; lib/team.rhai `fixed_refusal` guards the project only | person:pip and `*:handover` rows in tests/seed.surql (and live) | built | editing.yaml, docs.yaml; core.yaml#invite-a-placeholder moves a message and a doc | upload has no patch case (revert check, FEEDBACK.md) |
| `writable:` on folders, docs, uploads; no direct insert of docs or uploads | tools/docs/FolderPage.tsx (no project / client_visible on create; set_client_visible after) | api/bootcamp.yaml; table/folder.yaml before_insert stamps project from parent | | built | | new visible folder made in the browser as Ben: project stamped, visible to clients |
| Any team member changes an event's participants | | (unchanged) | | built | editing.yaml (2 cases) | decision recorded |
| Upload lookups per change | | | | postponed | | Vantage-side (FEEDBACK.md, numbers in NOTES.md); no app change can remove it |
| Probe rows removed | | | activity | built | | "invited polish-probe@example.test" and this pass's probes deleted; no other non-seed rows except Ada's two Basecamp-linked projects |
