-- OBJECTIVES-01b (Alex, 2026-12-24) — A TASK IS PUT ON A LINE: one table, the tasks of the work log on an objective's lines.
--
-- An objective holds its descriptions, one line each (20261224150000_objectives_01a_three_levels), and the work log holds
-- its tasks (20261221130000_worklog_01a_work_log). This table holds which task is on which line, and nothing more: a
-- task's title and its status stay in work_log_tasks, read beside this table and never copied into it.
--   work_log_line_tasks     one row per (line, task): a task of the work log, by its key, on a line of an objective.
--                           Written by src/app/api/worklog/descriptions/[id]/tasks/[key]/route.ts (put on a line, taken
--                           off it), which reads it too; read by src/app/api/worklog/objectives/route.ts (the tables'
--                           read), through src/lib/worklog/lineTasks.ts.
--
-- HELD HERE, NOT BY CONVENTION, by name:
--   work_log_line_tasks_description_id_task_key_key   (description_id, task_key): a task is on a line once.
--   work_log_line_tasks_task_fkey                     (user_id, task_key) is a task of THAT account's log: the foreign key
--                                                     is to work_log_tasks (user_id, key), its unique index
--                                                     work_log_tasks_user_id_key_key as 20261221130000_worklog_01a_work_log
--                                                     made it, so a row can never name another account's task.
--   work_log_line_tasks_description_id_fkey           the line exists.
--   work_log_line_tasks_user_id_fkey                  the account exists.
--
-- HELD BY ITS ONE WRITER, NOT HERE — said so:
--   (1) THE LINE IS THE CALLER'S OWN: the route reads the line by its id and the caller's id before it writes.
--   (2) A TASK IS ON THE LINES OF ONE OBJECTIVE: the route's transaction writes the task's own row first, which holds that
--       row until the transaction ends, so two requests for one task run one after the other; and it refuses a line of a
--       second objective.
-- The read throws by name on a row that breaks either: such a row is never drawn.
--
-- schema.prisma DECLARES NO RELATION: one to work_log_tasks or to users would add a line to that model's block, and the
-- schema's lines are cited. So the three keys — user_id, description_id, task_key — are scalars there and foreign keys here.
--
-- ON DELETE CASCADE on all three: a line's rows go with the line, a task's rows go with the task, and everything of an
-- account goes with the account. No route deletes a line, a task or an account's work log today.
--
-- NO BACKFILL: no row existed — no task stood on a line before this table. Nothing existing is read or changed: no table,
-- column, row, type, index or constraint.
--
-- AUTHORED, NOT APPLIED: the production build applies it after the merge (package.json's build runs
-- scripts/migrate-gate.ts — a production build runs prisma migrate deploy, a preview never does:
-- src/lib/build/migrationGate.ts). Once applied it is never edited or renamed.

-- A task of the work log, on a line of an objective.
CREATE TABLE "work_log_line_tasks" (
  "id"             UUID           NOT NULL DEFAULT gen_random_uuid(),
  "user_id"        TEXT           NOT NULL,
  "description_id" UUID           NOT NULL,
  "task_key"       VARCHAR(48)    NOT NULL,
  "created_at"     TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "work_log_line_tasks_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "work_log_line_tasks"
  ADD CONSTRAINT "work_log_line_tasks_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "work_log_line_tasks"
  ADD CONSTRAINT "work_log_line_tasks_description_id_fkey"
  FOREIGN KEY ("description_id") REFERENCES "work_log_descriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "work_log_line_tasks"
  ADD CONSTRAINT "work_log_line_tasks_task_fkey"
  FOREIGN KEY ("user_id", "task_key") REFERENCES "work_log_tasks"("user_id", "key") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "work_log_line_tasks_description_id_task_key_key" ON "work_log_line_tasks"("description_id", "task_key");
CREATE INDEX "work_log_line_tasks_user_id_task_key_idx" ON "work_log_line_tasks"("user_id", "task_key");
