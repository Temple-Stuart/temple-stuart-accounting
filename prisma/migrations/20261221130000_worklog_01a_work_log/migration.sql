-- WORKLOG-01a (Alex, 2026-12-21) — THE WORK LOG: two tables, and nothing drawn yet.
--
-- The work log, in two tables: the tasks, and the facts about them. A task gathers many facts from three sources, and
-- a fact keeps its own instant and its own source — so a task's facts read back in the order they happened, and no fact
-- overwrites the one before it.
--   work_log_tasks    one row per (user, key): the task's title, its status ('asked', 'prompt_handed', 'building',
--                     'stopped', 'reported', 'pr_open', 'merged', 'live' or 'closed'), and the instants of its first
--                     and its last fact.
--   work_log_events   one row per (user, ref): a fact about a task — an ask, a prompt, a report, a stop, a commit, a
--                     PR opened, merged or closed, going live — with its own instant, where it came from ('github',
--                     'claude' or 'import'), and its words, its sha, its PR's number and its branch where it has them.
-- No route writes either and no page reads them yet.
--
-- A TASK IS FOUND AGAIN BY ITS KEY: a task key as PR titles carry it; '#N' for a PR whose title names none;
-- 'day-YYYY-MM-DD' for the commits outside every PR. One row per (user, key): the unique index
-- work_log_tasks_user_id_key_key.
--
-- EACH FACT IS STORED ONCE, BY ITS REF: 'commit:' and the commit's sha; 'pr:N:' and opened, merged, closed or live;
-- 'live:day-YYYY-MM-DD'; 'text:' and sixty-four lowercase hex. One row per (user, ref): the unique index
-- work_log_events_user_id_ref_key — a fact told twice is kept once.
--
-- A COMMIT MAY WAIT FOR ITS PR: pushed before its PR exists, it is kept with no task and with its branch, and the
-- PR's opening finds it by that branch — the partial index work_log_events_waiting_branch_idx, over the waiting rows
-- alone. Prisma cannot express a partial index, so this file holds it. Only a commit waits.
--
-- HELD HERE, NOT BY CONVENTION — the CHECKs, by name:
--   work_log_tasks_key_shape              the key is a task key, '#N' (1 to 9,999,999) or 'day-YYYY-MM-DD'.
--   work_log_tasks_title_not_blank        the title is never blank.
--   work_log_tasks_status_known           status is one of the nine.
--   work_log_tasks_first_not_after_last   first_at is not after last_at.
--   work_log_events_kind_known            kind is one of the nine.
--   work_log_events_source_known          source is 'github', 'claude' or 'import'.
--   work_log_events_ref_shape             the ref is of one of its four shapes.
--   work_log_events_text_not_blank        every kind but pr_merged, pr_closed and live carries words, never blank.
--   work_log_events_text_100000           words are at most 100,000 characters.
--   work_log_events_sha_shape             a sha, when set, is forty lowercase hex.
--   work_log_events_commit_ref_is_sha     a commit carries its sha, and its ref is 'commit:' and that sha.
--   work_log_events_pr_has_number         a PR opened, merged or closed carries its number.
--   work_log_events_pr_number_positive    a PR's number, when set, is above zero.
--   work_log_events_only_commits_wait     a fact with no task is a commit.
--
-- THE FOREIGN KEYS are held here too, all three. schema.prisma declares the events' relation to their task and NO
-- relation to users — it would add a line to that model's block, and the schema's lines are cited — so user_id is a
-- scalar there and a foreign key here.
--
-- onDelete: CASCADE on all three. A task's facts go with the task; everything of a user — their tasks, with each
-- task its facts, and their waiting commits — goes with the user.
--
-- NO BACKFILL: no row existed — there was no work log before these tables. No existing table, column, row, type or
-- index is changed.
--
-- AUTHORED, NOT APPLIED: the production build applies it after the merge (package.json's build runs
-- scripts/migrate-gate.ts — a production build runs prisma migrate deploy, a preview never does:
-- src/lib/build/migrationGate.ts). Once applied it is never edited or renamed.

-- STEP 1 — a task of the work log: one row per (user, key).
CREATE TABLE "work_log_tasks" (
  "id"         UUID           NOT NULL DEFAULT gen_random_uuid(),
  "user_id"    TEXT           NOT NULL,
  "key"        VARCHAR(48)    NOT NULL,
  "title"      VARCHAR(500)   NOT NULL,
  "status"     VARCHAR(16)    NOT NULL,
  "first_at"   TIMESTAMPTZ(6) NOT NULL,
  "last_at"    TIMESTAMPTZ(6) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "work_log_tasks_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "work_log_tasks_key_shape" CHECK ("key" ~ '^([A-Z][A-Za-z0-9]*(-[A-Za-z0-9]+)+|#[1-9][0-9]{0,6}|day-[0-9]{4}-[0-9]{2}-[0-9]{2})$'),
  CONSTRAINT "work_log_tasks_title_not_blank" CHECK (length(btrim("title")) > 0),
  CONSTRAINT "work_log_tasks_status_known" CHECK ("status" IN ('asked', 'prompt_handed', 'building', 'stopped', 'reported', 'pr_open', 'merged', 'live', 'closed')),
  CONSTRAINT "work_log_tasks_first_not_after_last" CHECK ("first_at" <= "last_at")
);

ALTER TABLE "work_log_tasks"
  ADD CONSTRAINT "work_log_tasks_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "work_log_tasks_user_id_key_key" ON "work_log_tasks"("user_id", "key");
CREATE INDEX "work_log_tasks_user_id_last_at_idx" ON "work_log_tasks"("user_id", "last_at");

-- STEP 2 — a fact about a task, with its own time: one row per (user, ref).
CREATE TABLE "work_log_events" (
  "id"         UUID           NOT NULL DEFAULT gen_random_uuid(),
  "user_id"    TEXT           NOT NULL,
  "task_id"    UUID,
  "kind"       VARCHAR(12)    NOT NULL,
  "at"         TIMESTAMPTZ(6) NOT NULL,
  "source"     VARCHAR(8)     NOT NULL,
  "ref"        VARCHAR(90)    NOT NULL,
  "text"       TEXT,
  "sha"        VARCHAR(40),
  "pr_number"  INTEGER,
  "branch"     VARCHAR(255),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "work_log_events_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "work_log_events_kind_known" CHECK ("kind" IN ('ask', 'prompt', 'report', 'stop', 'commit', 'pr_opened', 'pr_merged', 'pr_closed', 'live')),
  CONSTRAINT "work_log_events_source_known" CHECK ("source" IN ('github', 'claude', 'import')),
  CONSTRAINT "work_log_events_ref_shape" CHECK ("ref" ~ '^(commit:[0-9a-f]{40}|pr:[1-9][0-9]{0,6}:(opened|merged|closed|live)|live:day-[0-9]{4}-[0-9]{2}-[0-9]{2}|text:[0-9a-f]{64})$'),
  CONSTRAINT "work_log_events_text_not_blank" CHECK ("kind" IN ('pr_merged', 'pr_closed', 'live') OR ("text" IS NOT NULL AND length(btrim("text")) > 0)),
  CONSTRAINT "work_log_events_text_100000" CHECK ("text" IS NULL OR char_length("text") <= 100000),
  CONSTRAINT "work_log_events_sha_shape" CHECK ("sha" IS NULL OR "sha" ~ '^[0-9a-f]{40}$'),
  CONSTRAINT "work_log_events_commit_ref_is_sha" CHECK ("kind" <> 'commit' OR ("sha" IS NOT NULL AND "ref" = ('commit:' || "sha"))),
  CONSTRAINT "work_log_events_pr_has_number" CHECK ("kind" NOT IN ('pr_opened', 'pr_merged', 'pr_closed') OR "pr_number" IS NOT NULL),
  CONSTRAINT "work_log_events_pr_number_positive" CHECK ("pr_number" IS NULL OR "pr_number" > 0),
  CONSTRAINT "work_log_events_only_commits_wait" CHECK ("task_id" IS NOT NULL OR "kind" = 'commit')
);

ALTER TABLE "work_log_events"
  ADD CONSTRAINT "work_log_events_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "work_log_events"
  ADD CONSTRAINT "work_log_events_task_id_fkey"
  FOREIGN KEY ("task_id") REFERENCES "work_log_tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "work_log_events_user_id_ref_key" ON "work_log_events"("user_id", "ref");
CREATE INDEX "work_log_events_user_id_at_idx" ON "work_log_events"("user_id", "at");
CREATE INDEX "work_log_events_task_id_at_idx" ON "work_log_events"("task_id", "at");

-- A commit pushed before its PR exists waits with no task, its branch kept; the PR's opening finds it here.
CREATE INDEX "work_log_events_waiting_branch_idx" ON "work_log_events"("user_id", "branch") WHERE "task_id" IS NULL;
