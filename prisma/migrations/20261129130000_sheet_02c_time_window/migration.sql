-- SHEET-02c (Alex, 2026-11-29) — THE DATABASE TAKES A WINDOW THAT CROSSES MIDNIGHT: operations_routines_time_window_check.
--
-- PR-Ops-4.8.5 (20260518200000_pr_ops_4_8_5_routine_timing) added this CHECK as end_time > start_time — overnight windows were not
-- supported then. MOVE-01 (2026-10-19) made them so: the routines routes read an end before its start as the next day and refuse only an
-- end EQUAL to its start (src/lib/operations/rruleHelpers.ts EMPTY_WINDOW_WORDS — the create route and the PATCH). The database kept the
-- May rule, so a plan whose window crosses midnight passes the routes and is refused by the database.
--
-- The CHECK is replaced, under its own name, by MOVE-01's own rule: a window stated or not; stated, its end is not its start. Every row
-- the old CHECK held (an end after its start) holds the new one. No row is read, updated or deleted; no column, index, trigger or enum
-- value is added. Nothing in schema.prisma changes — Prisma holds no CHECK. DROP ... IF EXISTS: whether production still holds the May
-- CHECK is not verified from here. Were it gone and a row held an end equal to its start, the ADD would fail — and with it the build,
-- while the old code keeps serving; nothing is rewritten to make it pass.
--
-- AUTHORED, NOT APPLIED to any database. Claude Code cannot reach Azure Postgres. The production build applies this migration after the
-- merge — no psql step: package.json's build runs scripts/migrate-gate.ts, which runs prisma migrate deploy on a production build alone
-- (a preview SKIPS — PREVIEW-DB-01), before next build. A database it has not reached keeps the May CHECK: there a window that crosses
-- midnight is refused by the database, as it is today.

ALTER TABLE "operations_routines" DROP CONSTRAINT IF EXISTS "operations_routines_time_window_check";
ALTER TABLE "operations_routines" ADD CONSTRAINT "operations_routines_time_window_check" CHECK (start_time IS NULL OR end_time IS NULL OR end_time <> start_time);
