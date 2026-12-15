-- Bootcamp schema. One statement per line; every statement repeatable (IF NOT EXISTS).
-- Links between rows are record links. A parent link a roll-up counts is marked REFERENCE.
-- Comments, boosts, activity and bookmarks point at their item through one optional link per item kind.

-- People and sessions
DEFINE TABLE IF NOT EXISTS person SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS name ON person TYPE string;
DEFINE FIELD OVERWRITE email ON person TYPE option<string>;
DEFINE FIELD IF NOT EXISTS title ON person TYPE option<string>;
DEFINE FIELD IF NOT EXISTS avatar_color ON person TYPE string DEFAULT "#4f7cac";
DEFINE FIELD IF NOT EXISTS kind ON person TYPE string DEFAULT "member" ASSERT $value IN ["member", "client"];
DEFINE FIELD IF NOT EXISTS password_hash ON person TYPE option<string>;
DEFINE FIELD IF NOT EXISTS created_at ON person TYPE datetime DEFAULT time::now();
DEFINE FIELD IF NOT EXISTS basecamp_id ON person TYPE option<int>;
-- A person a move from Basecamp created (no password yet). Only an invitation that names the
-- row (invitation.person), accepted with its token, claims it.
DEFINE FIELD IF NOT EXISTS placeholder ON person TYPE bool DEFAULT false;
-- Rows made before the field existed read NONE, which a later patch can't coerce.
UPDATE person SET placeholder = false WHERE placeholder = NONE;
DEFINE INDEX OVERWRITE person_email ON person FIELDS email UNIQUE;

DEFINE TABLE IF NOT EXISTS session SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS person ON session TYPE record<person>;
DEFINE FIELD IF NOT EXISTS name ON session TYPE option<string>;
DEFINE FIELD IF NOT EXISTS kind ON session TYPE option<string>;
DEFINE FIELD IF NOT EXISTS expires_at ON session TYPE datetime DEFAULT time::now() + 30d;
DEFINE INDEX IF NOT EXISTS session_person ON session FIELDS person;

-- Projects, memberships, invitations, stars
DEFINE TABLE IF NOT EXISTS project SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS name ON project TYPE string;
DEFINE FIELD IF NOT EXISTS description ON project TYPE option<string>;
DEFINE FIELD IF NOT EXISTS archived ON project TYPE bool DEFAULT false;
DEFINE FIELD IF NOT EXISTS created_by ON project TYPE option<record<person>>;
DEFINE FIELD IF NOT EXISTS created_at ON project TYPE datetime DEFAULT time::now();
DEFINE FIELD IF NOT EXISTS basecamp_id ON project TYPE option<int>;

DEFINE TABLE IF NOT EXISTS membership SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS project ON membership TYPE record<project> REFERENCE;
DEFINE FIELD IF NOT EXISTS person ON membership TYPE record<person> REFERENCE;
DEFINE FIELD IF NOT EXISTS role ON membership TYPE string DEFAULT "member" ASSERT $value IN ["owner", "member", "client"];
DEFINE FIELD IF NOT EXISTS created_at ON membership TYPE datetime DEFAULT time::now();
DEFINE INDEX IF NOT EXISTS membership_pair ON membership FIELDS project, person UNIQUE;

DEFINE TABLE IF NOT EXISTS invitation SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS project ON invitation TYPE record<project> REFERENCE;
DEFINE FIELD IF NOT EXISTS email ON invitation TYPE string;
DEFINE FIELD IF NOT EXISTS role ON invitation TYPE string DEFAULT "member" ASSERT $value IN ["owner", "member", "client"];
DEFINE FIELD IF NOT EXISTS token ON invitation TYPE string;
DEFINE FIELD IF NOT EXISTS invited_by ON invitation TYPE option<record<person>>;
-- The placeholder person (made by a move) this invitation hands over when accepted with its token.
DEFINE FIELD IF NOT EXISTS person ON invitation TYPE option<record<person>>;
DEFINE FIELD IF NOT EXISTS created_at ON invitation TYPE datetime DEFAULT time::now();
DEFINE FIELD IF NOT EXISTS accepted_at ON invitation TYPE option<datetime>;
DEFINE INDEX IF NOT EXISTS invitation_email ON invitation FIELDS email;
DEFINE INDEX IF NOT EXISTS invitation_token ON invitation FIELDS token UNIQUE;

DEFINE TABLE IF NOT EXISTS star SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS project ON star TYPE record<project> REFERENCE;
DEFINE FIELD IF NOT EXISTS person ON star TYPE record<person>;
DEFINE FIELD IF NOT EXISTS created_at ON star TYPE datetime DEFAULT time::now();
DEFINE INDEX IF NOT EXISTS star_pair ON star FIELDS person, project UNIQUE;

-- To-dos
DEFINE TABLE IF NOT EXISTS todolist SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS project ON todolist TYPE record<project> REFERENCE;
DEFINE FIELD IF NOT EXISTS name ON todolist TYPE string;
DEFINE FIELD IF NOT EXISTS description ON todolist TYPE option<string>;
DEFINE FIELD IF NOT EXISTS position ON todolist TYPE int DEFAULT 0;
DEFINE FIELD IF NOT EXISTS client_visible ON todolist TYPE bool DEFAULT false;
DEFINE FIELD IF NOT EXISTS created_by ON todolist TYPE option<record<person>>;
DEFINE FIELD IF NOT EXISTS created_at ON todolist TYPE datetime DEFAULT time::now();
DEFINE FIELD IF NOT EXISTS basecamp_id ON todolist TYPE option<int>;

DEFINE TABLE IF NOT EXISTS todo SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS project ON todo TYPE record<project>;
DEFINE FIELD IF NOT EXISTS todolist ON todo TYPE record<todolist> REFERENCE;
DEFINE FIELD IF NOT EXISTS title ON todo TYPE string;
DEFINE FIELD IF NOT EXISTS notes ON todo TYPE option<string>;
DEFINE FIELD IF NOT EXISTS due_on ON todo TYPE option<datetime>;
DEFINE FIELD IF NOT EXISTS completed ON todo TYPE bool DEFAULT false;
DEFINE FIELD IF NOT EXISTS completed_at ON todo TYPE option<datetime>;
DEFINE FIELD IF NOT EXISTS completed_by ON todo TYPE option<record<person>>;
DEFINE FIELD IF NOT EXISTS position ON todo TYPE int DEFAULT 0;
DEFINE FIELD IF NOT EXISTS created_by ON todo TYPE option<record<person>>;
DEFINE FIELD IF NOT EXISTS created_at ON todo TYPE datetime DEFAULT time::now();
DEFINE FIELD IF NOT EXISTS basecamp_id ON todo TYPE option<int>;
DEFINE INDEX IF NOT EXISTS todo_project ON todo FIELDS project;

DEFINE TABLE IF NOT EXISTS todo_assignee SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS project ON todo_assignee TYPE record<project>;
DEFINE FIELD IF NOT EXISTS todo ON todo_assignee TYPE record<todo> REFERENCE;
DEFINE FIELD IF NOT EXISTS person ON todo_assignee TYPE record<person>;
DEFINE INDEX IF NOT EXISTS todo_assignee_pair ON todo_assignee FIELDS todo, person UNIQUE;
DEFINE INDEX IF NOT EXISTS todo_assignee_person ON todo_assignee FIELDS person;

DEFINE TABLE IF NOT EXISTS todo_step SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS project ON todo_step TYPE record<project>;
DEFINE FIELD IF NOT EXISTS todo ON todo_step TYPE record<todo> REFERENCE;
DEFINE FIELD IF NOT EXISTS title ON todo_step TYPE string;
DEFINE FIELD IF NOT EXISTS assignee ON todo_step TYPE option<record<person>>;
DEFINE FIELD IF NOT EXISTS due_on ON todo_step TYPE option<datetime>;
DEFINE FIELD IF NOT EXISTS done ON todo_step TYPE bool DEFAULT false;
DEFINE FIELD IF NOT EXISTS position ON todo_step TYPE int DEFAULT 0;
DEFINE FIELD IF NOT EXISTS basecamp_id ON todo_step TYPE option<int>;

-- Message board
DEFINE TABLE IF NOT EXISTS message_category SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS name ON message_category TYPE string;
DEFINE FIELD IF NOT EXISTS emoji ON message_category TYPE string DEFAULT "";
DEFINE FIELD IF NOT EXISTS position ON message_category TYPE int DEFAULT 0;

DEFINE TABLE IF NOT EXISTS message SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS project ON message TYPE record<project> REFERENCE;
DEFINE FIELD IF NOT EXISTS subject ON message TYPE string;
DEFINE FIELD IF NOT EXISTS body ON message TYPE option<string>;
DEFINE FIELD IF NOT EXISTS category ON message TYPE option<record<message_category>>;
DEFINE FIELD IF NOT EXISTS pinned ON message TYPE bool DEFAULT false;
DEFINE FIELD IF NOT EXISTS author ON message TYPE option<record<person>>;
DEFINE FIELD IF NOT EXISTS created_at ON message TYPE datetime DEFAULT time::now();
DEFINE FIELD IF NOT EXISTS client_visible ON message TYPE bool DEFAULT false;
DEFINE FIELD IF NOT EXISTS basecamp_id ON message TYPE option<int>;

-- Calendar
DEFINE TABLE IF NOT EXISTS event SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS project ON event TYPE record<project> REFERENCE;
DEFINE FIELD IF NOT EXISTS title ON event TYPE string;
DEFINE FIELD IF NOT EXISTS starts_at ON event TYPE datetime;
DEFINE FIELD IF NOT EXISTS ends_at ON event TYPE option<datetime>;
DEFINE FIELD IF NOT EXISTS all_day ON event TYPE bool DEFAULT false;
DEFINE FIELD IF NOT EXISTS notes ON event TYPE option<string>;
DEFINE FIELD IF NOT EXISTS client_visible ON event TYPE bool DEFAULT false;
DEFINE FIELD IF NOT EXISTS created_by ON event TYPE option<record<person>>;
DEFINE FIELD IF NOT EXISTS created_at ON event TYPE datetime DEFAULT time::now();
DEFINE FIELD IF NOT EXISTS basecamp_id ON event TYPE option<int>;
DEFINE INDEX IF NOT EXISTS event_starts ON event FIELDS starts_at;

DEFINE TABLE IF NOT EXISTS event_participant SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS project ON event_participant TYPE record<project>;
DEFINE FIELD IF NOT EXISTS event ON event_participant TYPE record<event> REFERENCE;
DEFINE FIELD IF NOT EXISTS person ON event_participant TYPE record<person>;
DEFINE INDEX IF NOT EXISTS event_participant_pair ON event_participant FIELDS event, person UNIQUE;
DEFINE INDEX IF NOT EXISTS event_participant_person ON event_participant FIELDS person;

-- Card table
DEFINE TABLE IF NOT EXISTS card_column SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS project ON card_column TYPE record<project> REFERENCE;
DEFINE FIELD IF NOT EXISTS name ON card_column TYPE string;
DEFINE FIELD IF NOT EXISTS color ON card_column TYPE option<string>;
DEFINE FIELD IF NOT EXISTS position ON card_column TYPE int DEFAULT 0;
DEFINE FIELD IF NOT EXISTS kind ON card_column TYPE string DEFAULT "column" ASSERT $value IN ["triage", "column", "not_now", "done"];
DEFINE FIELD IF NOT EXISTS basecamp_id ON card_column TYPE option<int>;

DEFINE TABLE IF NOT EXISTS card SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS project ON card TYPE record<project>;
DEFINE FIELD IF NOT EXISTS card_column ON card TYPE record<card_column> REFERENCE;
DEFINE FIELD IF NOT EXISTS title ON card TYPE string;
DEFINE FIELD IF NOT EXISTS notes ON card TYPE option<string>;
DEFINE FIELD IF NOT EXISTS due_on ON card TYPE option<datetime>;
DEFINE FIELD IF NOT EXISTS position ON card TYPE int DEFAULT 0;
DEFINE FIELD IF NOT EXISTS on_hold ON card TYPE bool DEFAULT false;
DEFINE FIELD IF NOT EXISTS created_by ON card TYPE option<record<person>>;
DEFINE FIELD IF NOT EXISTS created_at ON card TYPE datetime DEFAULT time::now();
DEFINE FIELD IF NOT EXISTS basecamp_id ON card TYPE option<int>;
DEFINE INDEX IF NOT EXISTS card_project ON card FIELDS project;

DEFINE TABLE IF NOT EXISTS card_assignee SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS project ON card_assignee TYPE record<project>;
DEFINE FIELD IF NOT EXISTS card ON card_assignee TYPE record<card> REFERENCE;
DEFINE FIELD IF NOT EXISTS person ON card_assignee TYPE record<person>;
DEFINE INDEX IF NOT EXISTS card_assignee_pair ON card_assignee FIELDS card, person UNIQUE;

DEFINE TABLE IF NOT EXISTS card_step SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS project ON card_step TYPE record<project>;
DEFINE FIELD IF NOT EXISTS card ON card_step TYPE record<card> REFERENCE;
DEFINE FIELD IF NOT EXISTS title ON card_step TYPE string;
DEFINE FIELD IF NOT EXISTS assignee ON card_step TYPE option<record<person>>;
DEFINE FIELD IF NOT EXISTS due_on ON card_step TYPE option<datetime>;
DEFINE FIELD IF NOT EXISTS done ON card_step TYPE bool DEFAULT false;
DEFINE FIELD IF NOT EXISTS position ON card_step TYPE int DEFAULT 0;
DEFINE FIELD IF NOT EXISTS basecamp_id ON card_step TYPE option<int>;

-- Docs and files
DEFINE TABLE IF NOT EXISTS folder SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS project ON folder TYPE record<project> REFERENCE;
DEFINE FIELD IF NOT EXISTS parent ON folder TYPE option<record<folder>> REFERENCE;
DEFINE FIELD IF NOT EXISTS title ON folder TYPE string;
DEFINE FIELD IF NOT EXISTS position ON folder TYPE int DEFAULT 0;
DEFINE FIELD IF NOT EXISTS client_visible ON folder TYPE bool DEFAULT false;
DEFINE FIELD IF NOT EXISTS created_by ON folder TYPE option<record<person>>;
DEFINE FIELD IF NOT EXISTS created_at ON folder TYPE datetime DEFAULT time::now();
DEFINE FIELD IF NOT EXISTS basecamp_id ON folder TYPE option<int>;

DEFINE TABLE IF NOT EXISTS doc SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS project ON doc TYPE record<project>;
DEFINE FIELD IF NOT EXISTS folder ON doc TYPE record<folder> REFERENCE;
DEFINE FIELD IF NOT EXISTS title ON doc TYPE string;
DEFINE FIELD IF NOT EXISTS body ON doc TYPE option<string>;
DEFINE FIELD IF NOT EXISTS position ON doc TYPE int DEFAULT 0;
DEFINE FIELD IF NOT EXISTS client_visible ON doc TYPE bool DEFAULT false;
DEFINE FIELD IF NOT EXISTS author ON doc TYPE option<record<person>>;
DEFINE FIELD IF NOT EXISTS created_at ON doc TYPE datetime DEFAULT time::now();
DEFINE FIELD IF NOT EXISTS updated_at ON doc TYPE option<datetime>;
DEFINE FIELD IF NOT EXISTS basecamp_id ON doc TYPE option<int>;

DEFINE TABLE IF NOT EXISTS upload SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS project ON upload TYPE record<project>;
DEFINE FIELD IF NOT EXISTS folder ON upload TYPE record<folder> REFERENCE;
DEFINE FIELD IF NOT EXISTS filename ON upload TYPE string;
DEFINE FIELD IF NOT EXISTS description ON upload TYPE option<string>;
DEFINE FIELD IF NOT EXISTS content_type ON upload TYPE option<string>;
DEFINE FIELD IF NOT EXISTS size ON upload TYPE int DEFAULT 0;
DEFINE FIELD IF NOT EXISTS file ON upload TYPE option<bytes>;
DEFINE FIELD IF NOT EXISTS position ON upload TYPE int DEFAULT 0;
DEFINE FIELD IF NOT EXISTS client_visible ON upload TYPE bool DEFAULT false;
DEFINE FIELD IF NOT EXISTS uploaded_by ON upload TYPE option<record<person>>;
DEFINE FIELD IF NOT EXISTS created_at ON upload TYPE datetime DEFAULT time::now();
DEFINE FIELD IF NOT EXISTS basecamp_id ON upload TYPE option<int>;

-- Chat
DEFINE TABLE IF NOT EXISTS chat_line SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS project ON chat_line TYPE record<project> REFERENCE;
DEFINE FIELD IF NOT EXISTS author ON chat_line TYPE option<record<person>>;
DEFINE FIELD IF NOT EXISTS body ON chat_line TYPE string DEFAULT "";
DEFINE FIELD IF NOT EXISTS created_at ON chat_line TYPE datetime DEFAULT time::now();
DEFINE FIELD IF NOT EXISTS file ON chat_line TYPE option<bytes>;
DEFINE FIELD IF NOT EXISTS filename ON chat_line TYPE option<string>;
DEFINE FIELD IF NOT EXISTS content_type ON chat_line TYPE option<string>;
DEFINE FIELD IF NOT EXISTS size ON chat_line TYPE option<int>;
DEFINE FIELD IF NOT EXISTS basecamp_id ON chat_line TYPE option<int>;
DEFINE INDEX IF NOT EXISTS chat_line_at ON chat_line FIELDS project, created_at;

-- Shared across items: comments, boosts, activity, bookmarks
DEFINE TABLE IF NOT EXISTS comment SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS project ON comment TYPE record<project>;
DEFINE FIELD IF NOT EXISTS author ON comment TYPE option<record<person>>;
DEFINE FIELD IF NOT EXISTS body ON comment TYPE string DEFAULT "";
DEFINE FIELD IF NOT EXISTS created_at ON comment TYPE datetime DEFAULT time::now();
DEFINE FIELD IF NOT EXISTS client_visible ON comment TYPE bool DEFAULT false;
DEFINE FIELD IF NOT EXISTS todo ON comment TYPE option<record<todo>> REFERENCE;
DEFINE FIELD IF NOT EXISTS message ON comment TYPE option<record<message>> REFERENCE;
DEFINE FIELD IF NOT EXISTS event ON comment TYPE option<record<event>> REFERENCE;
DEFINE FIELD IF NOT EXISTS card ON comment TYPE option<record<card>> REFERENCE;
DEFINE FIELD IF NOT EXISTS doc ON comment TYPE option<record<doc>> REFERENCE;
DEFINE FIELD IF NOT EXISTS upload ON comment TYPE option<record<upload>> REFERENCE;
DEFINE FIELD IF NOT EXISTS basecamp_id ON comment TYPE option<int>;

DEFINE TABLE IF NOT EXISTS boost SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS project ON boost TYPE record<project>;
DEFINE FIELD IF NOT EXISTS author ON boost TYPE option<record<person>>;
DEFINE FIELD IF NOT EXISTS content ON boost TYPE string;
DEFINE FIELD IF NOT EXISTS created_at ON boost TYPE datetime DEFAULT time::now();
DEFINE FIELD IF NOT EXISTS client_visible ON boost TYPE bool DEFAULT false;
DEFINE FIELD IF NOT EXISTS todo ON boost TYPE option<record<todo>> REFERENCE;
DEFINE FIELD IF NOT EXISTS message ON boost TYPE option<record<message>> REFERENCE;
DEFINE FIELD IF NOT EXISTS event ON boost TYPE option<record<event>> REFERENCE;
DEFINE FIELD IF NOT EXISTS card ON boost TYPE option<record<card>> REFERENCE;
DEFINE FIELD IF NOT EXISTS doc ON boost TYPE option<record<doc>> REFERENCE;
DEFINE FIELD IF NOT EXISTS upload ON boost TYPE option<record<upload>> REFERENCE;
DEFINE FIELD IF NOT EXISTS comment ON boost TYPE option<record<comment>> REFERENCE;
DEFINE FIELD IF NOT EXISTS chat_line ON boost TYPE option<record<chat_line>> REFERENCE;

DEFINE TABLE IF NOT EXISTS activity SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS project ON activity TYPE record<project> REFERENCE;
DEFINE FIELD IF NOT EXISTS actor ON activity TYPE option<record<person>>;
DEFINE FIELD IF NOT EXISTS verb ON activity TYPE string;
DEFINE FIELD IF NOT EXISTS subject_kind ON activity TYPE string;
DEFINE FIELD IF NOT EXISTS summary ON activity TYPE string DEFAULT "";
DEFINE FIELD IF NOT EXISTS at ON activity TYPE datetime DEFAULT time::now();
DEFINE FIELD IF NOT EXISTS client_visible ON activity TYPE bool DEFAULT false;
DEFINE FIELD IF NOT EXISTS todolist ON activity TYPE option<record<todolist>>;
DEFINE FIELD IF NOT EXISTS todo ON activity TYPE option<record<todo>>;
DEFINE FIELD IF NOT EXISTS message ON activity TYPE option<record<message>>;
DEFINE FIELD IF NOT EXISTS event ON activity TYPE option<record<event>>;
DEFINE FIELD IF NOT EXISTS card ON activity TYPE option<record<card>>;
DEFINE FIELD IF NOT EXISTS doc ON activity TYPE option<record<doc>>;
DEFINE FIELD IF NOT EXISTS upload ON activity TYPE option<record<upload>>;
DEFINE FIELD IF NOT EXISTS folder ON activity TYPE option<record<folder>>;
DEFINE FIELD IF NOT EXISTS comment ON activity TYPE option<record<comment>>;
DEFINE INDEX IF NOT EXISTS activity_project_at ON activity FIELDS project, at;
DEFINE INDEX IF NOT EXISTS activity_actor ON activity FIELDS actor;

DEFINE TABLE IF NOT EXISTS bookmark SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS person ON bookmark TYPE record<person>;
DEFINE FIELD IF NOT EXISTS project ON bookmark TYPE record<project>;
DEFINE FIELD IF NOT EXISTS title ON bookmark TYPE string;
DEFINE FIELD IF NOT EXISTS subject_kind ON bookmark TYPE string;
DEFINE FIELD IF NOT EXISTS created_at ON bookmark TYPE datetime DEFAULT time::now();
DEFINE FIELD IF NOT EXISTS todo ON bookmark TYPE option<record<todo>>;
DEFINE FIELD IF NOT EXISTS message ON bookmark TYPE option<record<message>>;
DEFINE FIELD IF NOT EXISTS event ON bookmark TYPE option<record<event>>;
DEFINE FIELD IF NOT EXISTS card ON bookmark TYPE option<record<card>>;
DEFINE FIELD IF NOT EXISTS doc ON bookmark TYPE option<record<doc>>;
DEFINE FIELD IF NOT EXISTS upload ON bookmark TYPE option<record<upload>>;
DEFINE INDEX IF NOT EXISTS bookmark_person ON bookmark FIELDS person;

-- When each person last looked at their notifications (one row per person; private).
DEFINE TABLE IF NOT EXISTS notification_read SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS person ON notification_read TYPE record<person>;
DEFINE FIELD IF NOT EXISTS seen_at ON notification_read TYPE datetime DEFAULT time::now();
DEFINE INDEX IF NOT EXISTS notification_read_person ON notification_read FIELDS person UNIQUE;

-- Moves from Basecamp: basecamp_id is optional and unique when set, so a re-run skips copied items.
DEFINE FIELD IF NOT EXISTS basecamp_id ON message_category TYPE option<int>;
DEFINE FIELD IF NOT EXISTS basecamp_id ON boost TYPE option<int>;
DEFINE INDEX OVERWRITE person_basecamp ON person FIELDS basecamp_id UNIQUE;
DEFINE INDEX OVERWRITE project_basecamp ON project FIELDS basecamp_id UNIQUE;
DEFINE INDEX OVERWRITE todolist_basecamp ON todolist FIELDS basecamp_id UNIQUE;
DEFINE INDEX OVERWRITE todo_basecamp ON todo FIELDS basecamp_id UNIQUE;
DEFINE INDEX OVERWRITE todo_step_basecamp ON todo_step FIELDS basecamp_id UNIQUE;
DEFINE INDEX OVERWRITE message_basecamp ON message FIELDS basecamp_id UNIQUE;
DEFINE INDEX OVERWRITE message_category_basecamp ON message_category FIELDS basecamp_id UNIQUE;
DEFINE INDEX OVERWRITE event_basecamp ON event FIELDS basecamp_id UNIQUE;
DEFINE INDEX OVERWRITE card_column_basecamp ON card_column FIELDS basecamp_id UNIQUE;
DEFINE INDEX OVERWRITE card_basecamp ON card FIELDS basecamp_id UNIQUE;
DEFINE INDEX OVERWRITE card_step_basecamp ON card_step FIELDS basecamp_id UNIQUE;
DEFINE INDEX OVERWRITE folder_basecamp ON folder FIELDS basecamp_id UNIQUE;
DEFINE INDEX OVERWRITE doc_basecamp ON doc FIELDS basecamp_id UNIQUE;
DEFINE INDEX OVERWRITE upload_basecamp ON upload FIELDS basecamp_id UNIQUE;
DEFINE INDEX OVERWRITE chat_line_basecamp ON chat_line FIELDS basecamp_id UNIQUE;
DEFINE INDEX OVERWRITE comment_basecamp ON comment FIELDS basecamp_id UNIQUE;
DEFINE INDEX OVERWRITE boost_basecamp ON boost FIELDS basecamp_id UNIQUE;
