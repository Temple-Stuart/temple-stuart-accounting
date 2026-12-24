-- OBJECTIVES-01a (Alex, 2026-12-24) — TASKS IS KICKED OFF BY AN OBJECTIVE: three tables, typed by hand.
--
-- The three levels, coarse to fine: a project holds objectives, and an objective holds its descriptions, one line each.
--   work_log_projects       one row per (user, name): a project — its name, one line, at most 80 characters.
--                           Written by src/app/api/worklog/projects/route.ts.
--   work_log_objectives     one row per (project, name): an objective under its project — its name, one line, at most
--                           200 characters, and its status ('open' or 'parked'). Written by
--                           src/app/api/worklog/objectives/route.ts (the kick-off) and
--                           src/app/api/worklog/objectives/[id]/route.ts (its status).
--   work_log_descriptions   one row per (objective, no): a line of an objective — its number, from 1, and its words, one
--                           line, at most 500 characters. Written by src/app/api/worklog/objectives/route.ts (the
--                           kick-off's lines) and src/app/api/worklog/objectives/[id]/descriptions/route.ts (more lines).
--
-- HELD HERE, NOT BY CONVENTION — the CHECKs, by name:
--   work_log_projects_name_shape            a project's name starts and ends with a character that is no space: never blank.
--   work_log_projects_name_one_line         a project's name holds no line break.
--   work_log_objectives_name_shape          an objective's name starts and ends with a character that is no space: never blank.
--   work_log_objectives_name_one_line       an objective's name holds no line break.
--   work_log_objectives_status_known        status is 'open' or 'parked'.
--   work_log_descriptions_no_from_one       a line's number is 1 or above.
--   work_log_descriptions_text_shape        a line starts and ends with a character that is no space: never blank.
--   work_log_descriptions_text_one_line     a line holds no line break.
--
-- THE TWO UNIQUE INDEXES PRISMA CANNOT WRITE, by name — each over the name in lower case, so this file holds them:
--   work_log_projects_one_per_name          (user_id, lower(name)): "Garden" and "garden" are one name, and two accounts
--                                           are free to hold the same names.
--   work_log_objectives_one_per_name        (project_id, lower(name)): the same, among one project's objectives.
-- The unique index is the one judge of a taken name. A line's number is held once per objective by
-- work_log_descriptions_objective_id_no_key, which schema.prisma declares too.
--
-- THE FOREIGN KEYS TO users are held here, all three (work_log_projects_user_id_fkey, work_log_objectives_user_id_fkey,
-- work_log_descriptions_user_id_fkey). schema.prisma declares the objectives' relation to their project and the
-- descriptions' to their objective, and NO relation to users — it would add a line to that model's block, and the
-- schema's lines are cited — so user_id is a scalar there and a foreign key here.
--
-- ON DELETE CASCADE on all five: an objective's descriptions go with the objective; a project's objectives, each with
-- its descriptions, go with the project; everything of a user — the three levels — goes with the user. No route deletes
-- a project, an objective or a description.
--
-- NO BACKFILL: no row existed — there were no projects, objectives or descriptions before these tables. Nothing existing
-- is read or changed: no table, column, row, type, index or constraint.
--
-- AUTHORED, NOT APPLIED: the production build applies it after the merge (package.json's build runs
-- scripts/migrate-gate.ts — a production build runs prisma migrate deploy, a preview never does:
-- src/lib/build/migrationGate.ts). Once applied it is never edited or renamed.

-- STEP 1 — a project.
CREATE TABLE "work_log_projects" (
  "id"         UUID           NOT NULL DEFAULT gen_random_uuid(),
  "user_id"    TEXT           NOT NULL,
  "name"       VARCHAR(80)    NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "work_log_projects_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "work_log_projects_name_shape" CHECK ("name" ~ '^\S(.*\S)?$'),
  CONSTRAINT "work_log_projects_name_one_line" CHECK ("name" !~ '[\n\r]')
);

ALTER TABLE "work_log_projects"
  ADD CONSTRAINT "work_log_projects_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "work_log_projects_one_per_name" ON "work_log_projects"("user_id", lower("name"));

-- STEP 2 — an objective, under its project.
CREATE TABLE "work_log_objectives" (
  "id"         UUID           NOT NULL DEFAULT gen_random_uuid(),
  "user_id"    TEXT           NOT NULL,
  "project_id" UUID           NOT NULL,
  "name"       VARCHAR(200)   NOT NULL,
  "status"     VARCHAR(8)     NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "work_log_objectives_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "work_log_objectives_name_shape" CHECK ("name" ~ '^\S(.*\S)?$'),
  CONSTRAINT "work_log_objectives_name_one_line" CHECK ("name" !~ '[\n\r]'),
  CONSTRAINT "work_log_objectives_status_known" CHECK ("status" IN ('open', 'parked'))
);

ALTER TABLE "work_log_objectives"
  ADD CONSTRAINT "work_log_objectives_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "work_log_objectives"
  ADD CONSTRAINT "work_log_objectives_project_id_fkey"
  FOREIGN KEY ("project_id") REFERENCES "work_log_projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "work_log_objectives_one_per_name" ON "work_log_objectives"("project_id", lower("name"));
CREATE INDEX "work_log_objectives_user_id_idx" ON "work_log_objectives"("user_id");

-- STEP 3 — a description: a line of an objective.
CREATE TABLE "work_log_descriptions" (
  "id"           UUID           NOT NULL DEFAULT gen_random_uuid(),
  "user_id"      TEXT           NOT NULL,
  "objective_id" UUID           NOT NULL,
  "no"           INTEGER        NOT NULL,
  "text"         VARCHAR(500)   NOT NULL,
  "created_at"   TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "work_log_descriptions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "work_log_descriptions_no_from_one" CHECK ("no" >= 1),
  CONSTRAINT "work_log_descriptions_text_shape" CHECK ("text" ~ '^\S(.*\S)?$'),
  CONSTRAINT "work_log_descriptions_text_one_line" CHECK ("text" !~ '[\n\r]')
);

ALTER TABLE "work_log_descriptions"
  ADD CONSTRAINT "work_log_descriptions_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "work_log_descriptions"
  ADD CONSTRAINT "work_log_descriptions_objective_id_fkey"
  FOREIGN KEY ("objective_id") REFERENCES "work_log_objectives"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "work_log_descriptions_objective_id_no_key" ON "work_log_descriptions"("objective_id", "no");
CREATE INDEX "work_log_descriptions_user_id_idx" ON "work_log_descriptions"("user_id");
