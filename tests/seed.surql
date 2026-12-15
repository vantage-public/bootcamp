-- Bootcamp demo rows, our own wording. Re-runnable: deletes every demo table first. Run schema.surql before it.
-- Demo sign-in for every person: password "bootcamp123" (argon2id, made by SurrealDB at load time).
DELETE session; DELETE bookmark; DELETE activity; DELETE boost; DELETE comment; DELETE chat_line;
DELETE upload; DELETE doc; DELETE folder; DELETE card_step; DELETE card_assignee; DELETE card; DELETE card_column;
DELETE event_participant; DELETE event; DELETE message; DELETE message_category;
DELETE todo_step; DELETE todo_assignee; DELETE todo; DELETE todolist; DELETE star; DELETE invitation; DELETE membership; DELETE project; DELETE person;

-- People
CREATE person:ada SET name = "Ada Moreno", email = "ada@bootcamp.test", title = "Studio lead", avatar_color = "#c0504d", kind = "member", password_hash = crypto::argon2::generate("bootcamp123"), created_at = d"2026-11-02T09:00:00Z";
CREATE person:ben SET name = "Ben Okafor", email = "ben@bootcamp.test", title = "Developer", avatar_color = "#4f81bd", kind = "member", password_hash = crypto::argon2::generate("bootcamp123"), created_at = d"2026-11-03T09:00:00Z";
CREATE person:clara SET name = "Clara Lind", email = "clara@client.test", title = "Owner, Lind Bakery", avatar_color = "#9bbb59", kind = "client", password_hash = crypto::argon2::generate("bootcamp123"), created_at = d"2026-11-05T09:00:00Z";
-- Dan is on the team of Spring hiring and a client of the bakery: access follows the membership
-- role per project. His kind says "client" on purpose: the rules never read it.
CREATE person:dan SET name = "Dan Price", email = "dan@bootcamp.test", title = "Recruiter", avatar_color = "#8064a2", kind = "client", password_hash = crypto::argon2::generate("bootcamp123"), created_at = d"2026-11-06T09:00:00Z";
-- Pip is a placeholder, as a move from Basecamp makes one (no password, no membership): the
-- author of a few team-only bakery items below, so access tests prove nobody takes them over.
CREATE person:pip SET name = "Pip Hollis", email = "basecamp-990001@placeholder.invalid", avatar_color = "#4bacc6", kind = "member", placeholder = true, basecamp_id = 990001, created_at = d"2026-11-07T09:00:00Z";

-- Message categories (shared by every project)
CREATE message_category:announce SET name = "Announcement", emoji = "📣", position = 1;
CREATE message_category:idea SET name = "Idea", emoji = "💡", position = 2;
CREATE message_category:headsup SET name = "Heads-up", emoji = "👀", position = 3;
CREATE message_category:progress SET name = "Progress update", emoji = "📈", position = 4;
CREATE message_category:question SET name = "Question", emoji = "❓", position = 5;

-- Projects, memberships, an invitation, a star
CREATE project:bakery SET name = "Lind Bakery website", description = "A new site for the bakery: menu, opening hours and online orders.", created_by = person:ada, created_at = d"2026-11-10T10:00:00Z";
CREATE project:hiring SET name = "Spring hiring", description = "Find two junior developers before March.", created_by = person:ada, created_at = d"2026-11-20T10:00:00Z";
CREATE membership:bakery_ada SET project = project:bakery, person = person:ada, role = "owner";
CREATE membership:bakery_ben SET project = project:bakery, person = person:ben, role = "member";
CREATE membership:bakery_clara SET project = project:bakery, person = person:clara, role = "client";
CREATE membership:hiring_ada SET project = project:hiring, person = person:ada, role = "owner";
CREATE membership:hiring_ben SET project = project:hiring, person = person:ben, role = "member";
CREATE membership:hiring_dan SET project = project:hiring, person = person:dan, role = "member";
CREATE membership:bakery_dan SET project = project:bakery, person = person:dan, role = "client";
CREATE invitation:dora SET project = project:hiring, email = "dora@bootcamp.test", role = "member", token = "demo-invite-dora-7f3k", invited_by = person:ada, created_at = d"2026-12-12T15:00:00Z";
-- An open bakery invitation sent by a member: its project's clients must not see it.
CREATE invitation:erin SET project = project:bakery, email = "erin@bootcamp.test", role = "member", token = "demo-invite-erin-4q8w", invited_by = person:ben, created_at = d"2026-12-13T09:30:00Z";
CREATE star:ada_bakery SET person = person:ada, project = project:bakery;

-- To-dos
CREATE todolist:launch SET project = project:bakery, name = "Launch checklist", description = "<p>Everything that must be done before the site goes live.</p>", position = 1, client_visible = true, created_by = person:ada, created_at = d"2026-11-11T09:00:00Z";
CREATE todolist:internal SET project = project:bakery, name = "Behind the scenes", description = "<p>Team-only tasks.</p>", position = 2, client_visible = false, created_by = person:ben, created_at = d"2026-11-12T09:00:00Z";
CREATE todolist:interviews SET project = project:hiring, name = "Interview loop", position = 1, created_by = person:ada, created_at = d"2026-11-21T09:00:00Z";
CREATE todo:photos SET project = project:bakery, todolist = todolist:launch, title = "Send product photos", notes = "<p>Ten shots of the breads and pastries, at least 2000 px wide.</p>", due_on = d"2026-12-18T00:00:00Z", position = 1, created_by = person:ada, created_at = d"2026-11-11T09:10:00Z";
CREATE todo:menu SET project = project:bakery, todolist = todolist:launch, title = "Approve the menu page", due_on = d"2026-12-20T00:00:00Z", position = 2, created_by = person:ada, created_at = d"2026-11-11T09:12:00Z";
CREATE todo:domain SET project = project:bakery, todolist = todolist:launch, title = "Register the domain", completed = true, completed_at = d"2026-11-15T14:00:00Z", completed_by = person:ben, position = 3, created_by = person:ada, created_at = d"2026-11-11T09:15:00Z";
CREATE todo:hosting SET project = project:bakery, todolist = todolist:internal, title = "Set up hosting and backups", due_on = d"2026-12-16T00:00:00Z", position = 1, created_by = person:ben, created_at = d"2026-11-12T09:30:00Z";
CREATE todo:posting SET project = project:hiring, todolist = todolist:interviews, title = "Write the job posting", due_on = d"2026-12-15T00:00:00Z", position = 1, created_by = person:ada, created_at = d"2026-11-21T09:30:00Z";
CREATE todo:shortlist SET project = project:hiring, todolist = todolist:interviews, title = "Shortlist candidates", position = 2, created_by = person:ada, created_at = d"2026-11-21T09:40:00Z";
CREATE todo_assignee:photos_clara SET project = project:bakery, todo = todo:photos, person = person:clara;
CREATE todo_assignee:menu_clara SET project = project:bakery, todo = todo:menu, person = person:clara;
CREATE todo_assignee:menu_ada SET project = project:bakery, todo = todo:menu, person = person:ada;
CREATE todo_assignee:domain_ben SET project = project:bakery, todo = todo:domain, person = person:ben;
CREATE todo_assignee:hosting_ben SET project = project:bakery, todo = todo:hosting, person = person:ben;
CREATE todo_assignee:posting_ada SET project = project:hiring, todo = todo:posting, person = person:ada;
CREATE todo_step:hosting_1 SET project = project:bakery, todo = todo:hosting, title = "Pick a hosting plan", assignee = person:ben, done = true, position = 1;
CREATE todo_step:hosting_2 SET project = project:bakery, todo = todo:hosting, title = "Nightly backup job", assignee = person:ben, due_on = d"2026-12-16T00:00:00Z", position = 2;
CREATE todo_step:photos_1 SET project = project:bakery, todo = todo:photos, title = "Breads", assignee = person:clara, position = 1;
CREATE todo_step:photos_2 SET project = project:bakery, todo = todo:photos, title = "Pastries", assignee = person:clara, position = 2;
CREATE todo_step:menu_1 SET project = project:bakery, todo = todo:menu, title = "Check the prices", position = 1;
-- Rows left behind by a deleted to-do (todo:deleted never exists): the step and assignment hooks
-- refuse every signed-in write to them (tests/access/ticking.yaml); the desktop cleans them up.
CREATE todo_step:orphan SET project = project:bakery, todo = todo:deleted, title = "Left behind by a deleted to-do", position = 1;
CREATE todo_assignee:orphan_ben SET project = project:bakery, todo = todo:deleted, person = person:ben;
CREATE todo_step:domain_1 SET project = project:bakery, todo = todo:domain, title = "Renew for two years", assignee = person:ben, done = true, position = 1;

-- Message board
CREATE message:kickoff SET project = project:bakery, subject = "Welcome to the bakery project", body = "<p>Hello everyone! This is where we will share news about the new site. Questions are welcome in the comments.</p>", category = message_category:announce, pinned = true, author = person:ada, created_at = d"2026-11-10T11:00:00Z", client_visible = true;
CREATE message:colours SET project = project:bakery, subject = "Colour ideas for the homepage", body = "<p>Warm crust brown with a cream background? Mock-ups next week.</p>", category = message_category:idea, author = person:ben, created_at = d"2026-12-01T10:00:00Z", client_visible = true;
CREATE message:budget SET project = project:bakery, subject = "Budget check before launch", body = "<p>We are at 80% of the agreed hours. Team only for now.</p>", category = message_category:headsup, author = person:ada, created_at = d"2026-12-10T16:00:00Z", client_visible = false;
CREATE message:roles SET project = project:hiring, subject = "What we look for this round", body = "<p>Curious people who like small teams. Experience with web apps is a plus.</p>", category = message_category:announce, pinned = true, author = person:ada, created_at = d"2026-11-21T10:00:00Z";
CREATE message:handover SET project = project:bakery, subject = "Notes from the old board", body = "<p>Moved in from Basecamp.</p>", author = person:pip, created_at = d"2026-11-12T10:00:00Z", client_visible = false;

-- Calendar
CREATE event:review SET project = project:bakery, title = "Design review with Clara", starts_at = d"2026-12-17T10:00:00Z", ends_at = d"2026-12-17T11:00:00Z", notes = "<p>Walk through the homepage and the menu page.</p>", client_visible = true, created_by = person:ada, created_at = d"2026-12-05T09:00:00Z";
CREATE event:launch SET project = project:bakery, title = "Launch day", starts_at = d"2026-12-22T00:00:00Z", all_day = true, client_visible = true, created_by = person:ada, created_at = d"2026-12-05T09:05:00Z";
CREATE event:retro SET project = project:bakery, title = "Team retro", starts_at = d"2026-12-23T15:00:00Z", ends_at = d"2026-12-23T16:00:00Z", client_visible = false, created_by = person:ben, created_at = d"2026-12-06T09:00:00Z";
CREATE event:interviews SET project = project:hiring, title = "First interviews", starts_at = d"2026-12-19T09:00:00Z", ends_at = d"2026-12-19T12:00:00Z", created_by = person:ada, created_at = d"2026-12-02T09:00:00Z";
CREATE event:handover SET project = project:bakery, title = "Supplier call (moved)", starts_at = d"2026-12-18T09:00:00Z", ends_at = d"2026-12-18T09:30:00Z", client_visible = false, created_by = person:pip, created_at = d"2026-11-12T10:05:00Z";
CREATE event_participant:review_ada SET project = project:bakery, event = event:review, person = person:ada;
CREATE event_participant:review_clara SET project = project:bakery, event = event:review, person = person:clara;
CREATE event_participant:review_pip SET project = project:bakery, event = event:review, person = person:pip;
CREATE event_participant:retro_ada SET project = project:bakery, event = event:retro, person = person:ada;
CREATE event_participant:retro_ben SET project = project:bakery, event = event:retro, person = person:ben;
CREATE event_participant:interviews_ada SET project = project:hiring, event = event:interviews, person = person:ada;
CREATE event_participant:interviews_ben SET project = project:hiring, event = event:interviews, person = person:ben;

-- Card tables
CREATE card_column:bakery_triage SET project = project:bakery, name = "Incoming requests", color = "#a5a5a5", kind = "triage", position = 0;
CREATE card_column:bakery_todo SET project = project:bakery, name = "Up next", color = "#4f81bd", kind = "column", position = 1;
CREATE card_column:bakery_doing SET project = project:bakery, name = "In progress", color = "#f79646", kind = "column", position = 2;
CREATE card_column:bakery_notnow SET project = project:bakery, name = "Not now", kind = "not_now", position = 8;
CREATE card_column:bakery_done SET project = project:bakery, name = "Done", color = "#9bbb59", kind = "done", position = 9;
CREATE card_column:hiring_triage SET project = project:hiring, name = "New applicants", color = "#a5a5a5", kind = "triage", position = 0;
CREATE card_column:hiring_screen SET project = project:hiring, name = "Phone screen", color = "#4f81bd", kind = "column", position = 1;
CREATE card_column:hiring_notnow SET project = project:hiring, name = "Not now", kind = "not_now", position = 8;
CREATE card_column:hiring_done SET project = project:hiring, name = "Done", kind = "done", position = 9;
CREATE card:gallery SET project = project:bakery, card_column = card_column:bakery_triage, title = "Add a photo gallery", position = 1, created_by = person:ben, created_at = d"2026-12-03T09:00:00Z";
CREATE card:orders SET project = project:bakery, card_column = card_column:bakery_doing, title = "Online order form", notes = "<p>Pick-up only for now.</p>", due_on = d"2026-12-19T00:00:00Z", position = 1, created_by = person:ada, created_at = d"2026-11-25T09:00:00Z";
CREATE card:hours SET project = project:bakery, card_column = card_column:bakery_todo, title = "Opening hours block", position = 1, created_by = person:ada, created_at = d"2026-11-26T09:00:00Z";
CREATE card:seo SET project = project:bakery, card_column = card_column:bakery_todo, title = "Search engine basics", position = 2, on_hold = true, created_by = person:ben, created_at = d"2026-11-27T09:00:00Z";
CREATE card:logo SET project = project:bakery, card_column = card_column:bakery_done, title = "Clean up the logo file", position = 1, created_by = person:ada, created_at = d"2026-11-14T09:00:00Z";
CREATE card:applicant1 SET project = project:hiring, card_column = card_column:hiring_triage, title = "Applicant: Sam Varga", position = 1, created_by = person:ada, created_at = d"2026-12-08T09:00:00Z";
CREATE card_assignee:orders_ben SET project = project:bakery, card = card:orders, person = person:ben;
CREATE card_assignee:hours_ada SET project = project:bakery, card = card:hours, person = person:ada;
CREATE card_step:orders_1 SET project = project:bakery, card = card:orders, title = "Form fields", done = true, position = 1;
CREATE card_step:orders_2 SET project = project:bakery, card = card:orders, title = "Email to the bakery", assignee = person:ben, position = 2;

-- Docs and files
CREATE folder:bakery_root SET project = project:bakery, title = "Docs & Files", client_visible = true, position = 0, created_by = person:ada;
CREATE folder:bakery_brand SET project = project:bakery, parent = folder:bakery_root, title = "Brand", client_visible = true, position = 1, created_by = person:ada;
CREATE folder:bakery_internal SET project = project:bakery, parent = folder:bakery_root, title = "Team notes", client_visible = false, position = 2, created_by = person:ben;
CREATE folder:hiring_root SET project = project:hiring, title = "Docs & Files", position = 0, created_by = person:ada;
CREATE folder:handover SET project = project:bakery, parent = folder:bakery_internal, title = "From Basecamp", client_visible = false, position = 3, created_by = person:pip;
CREATE doc:sitemap SET project = project:bakery, folder = folder:bakery_root, title = "Site map", body = "<h2>Pages</h2><ul><li>Home</li><li>Menu</li><li>Order</li><li>Visit us</li></ul>", client_visible = true, author = person:ada, created_at = d"2026-11-13T09:00:00Z";
CREATE doc:voice SET project = project:bakery, folder = folder:bakery_brand, title = "How we sound", body = "<p>Friendly, short sentences, no jargon.</p>", client_visible = true, author = person:ada, created_at = d"2026-11-18T09:00:00Z";
CREATE doc:stack SET project = project:bakery, folder = folder:bakery_internal, title = "Technical setup", body = "<p>Static site, order form posts to a mailbox.</p>", client_visible = false, author = person:ben, created_at = d"2026-11-19T09:00:00Z";
CREATE doc:questions SET project = project:hiring, folder = folder:hiring_root, title = "Interview questions", body = "<ol><li>Tell us about something you built.</li><li>How do you get unstuck?</li></ol>", author = person:ada, created_at = d"2026-11-22T09:00:00Z";
CREATE doc:handover SET project = project:bakery, folder = folder:bakery_internal, title = "Old supplier list", body = "<p>Moved in from Basecamp.</p>", client_visible = false, author = person:pip, created_at = d"2026-11-12T10:10:00Z";
CREATE upload:palette SET project = project:bakery, folder = folder:bakery_brand, filename = "palette.txt", content_type = "text/plain", size = 38, file = <bytes>"crust #8b5a2b\ncream #f6efe3\nrye #3b2f2f\n", client_visible = true, uploaded_by = person:ada, created_at = d"2026-11-18T10:00:00Z";
-- A team-only file (clients get 404 from /media/uploads/) and a file of the other project (non-members get 404).
CREATE upload:costs SET project = project:bakery, folder = folder:bakery_internal, filename = "costs.txt", content_type = "text/plain", size = 21, file = <bytes>"hosting 12 EUR/month\n", client_visible = false, uploaded_by = person:ben, created_at = d"2026-11-19T10:00:00Z";
CREATE upload:brief SET project = project:hiring, folder = folder:hiring_root, filename = "brief.txt", content_type = "text/plain", size = 24, file = <bytes>"two juniors, by March.\n\n", client_visible = true, uploaded_by = person:ada, created_at = d"2026-11-22T10:00:00Z";

-- Chat
CREATE chat_line:c1 SET project = project:bakery, author = person:ada, body = "Morning! Mock-ups are in the Brand folder.", created_at = d"2026-12-12T08:30:00Z";
CREATE chat_line:c2 SET project = project:bakery, author = person:ben, body = "Thanks, looking now.", created_at = d"2026-12-12T08:34:00Z";
CREATE chat_line:c3 SET project = project:hiring, author = person:ada, body = "First applications are coming in.", created_at = d"2026-12-09T12:00:00Z";

-- Comments and boosts
CREATE comment:k1 SET project = project:bakery, message = message:kickoff, author = person:clara, body = "<p>Thank you, excited to start!</p>", created_at = d"2026-11-10T12:00:00Z", client_visible = true;
CREATE comment:k2 SET project = project:bakery, todo = todo:hosting, author = person:ada, body = "<p>Can we keep 30 days of backups?</p>", created_at = d"2026-12-11T09:00:00Z", client_visible = false;
CREATE comment:k3 SET project = project:bakery, card = card:orders, author = person:ada, body = "<p>Keep the form short.</p>", created_at = d"2026-12-04T09:00:00Z", client_visible = false;
CREATE comment:k4 SET project = project:bakery, doc = doc:sitemap, author = person:clara, body = "<p>Could we add a page about catering?</p>", created_at = d"2026-12-07T09:00:00Z", client_visible = true;
CREATE boost:b1 SET project = project:bakery, message = message:kickoff, author = person:ben, content = "🎉", client_visible = true;
CREATE boost:b2 SET project = project:bakery, comment = comment:k1, author = person:ada, content = "Welcome!", client_visible = true;
CREATE boost:b3 SET project = project:bakery, chat_line = chat_line:c1, author = person:ben, content = "👍", client_visible = false;

-- Activity
CREATE activity:a1 SET project = project:bakery, actor = person:ada, verb = "created", subject_kind = "message", message = message:kickoff, summary = "Welcome to the bakery project", at = d"2026-11-10T11:00:00Z", client_visible = true;
CREATE activity:a2 SET project = project:bakery, actor = person:ben, verb = "completed", subject_kind = "todo", todo = todo:domain, summary = "Register the domain", at = d"2026-11-15T14:00:00Z", client_visible = true;
CREATE activity:a3 SET project = project:bakery, actor = person:ada, verb = "commented", subject_kind = "todo", todo = todo:hosting, comment = comment:k2, summary = "Set up hosting and backups", at = d"2026-12-11T09:00:00Z", client_visible = false;
CREATE activity:a4 SET project = project:bakery, actor = person:clara, verb = "commented", subject_kind = "doc", doc = doc:sitemap, comment = comment:k4, summary = "Site map", at = d"2026-12-07T09:00:00Z", client_visible = true;
CREATE activity:a5 SET project = project:hiring, actor = person:ada, verb = "created", subject_kind = "event", event = event:interviews, summary = "First interviews", at = d"2026-12-02T09:00:00Z";

-- Bookmarks
CREATE bookmark:ada_sitemap SET person = person:ada, project = project:bakery, title = "Site map", subject_kind = "doc", doc = doc:sitemap;
