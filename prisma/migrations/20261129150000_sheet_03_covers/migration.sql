-- SHEET-03 (Alex, 2026-11-29) — A BOOKING'S DAYS: operations_routines.covers_from and covers_to, and their CHECK.
--
-- A booking — a stay, a flight, a rental — is a one-off whose price covers more than its day: COVERS FROM to COVERS TO, its nights (the
-- time sheet's DAYS is COVERS TO less COVERS FROM; its DAILY COST the price over them). The Budget report places a booking's planned money
-- over those days, not all on its START DATE (src/lib/budget/days.ts).
--
--   operations_routines.covers_from, covers_to — DATE, NULL: each a calendar day, as start_date and end_date are. Both or neither, and
--     covers_to after covers_from (a booking covers at least one day) — the CHECK below, the database's own guard. Written by the routines
--     routes alone (src/app/api/operations/routines/route.ts and [id]/route.ts), which refuse each of those by name and keep them a one-off's.
--
-- NO BACKFILL: both columns are added NULL with no default — every routine standing reads no days, and the CHECK holds for every one of them
-- (both NULL). No existing row of any table is read, updated or deleted. No index, no trigger and no enum value is added.
--
-- AUTHORED, NOT APPLIED to any database. Claude Code cannot reach Azure Postgres. The production build applies this migration after the
-- merge — no psql step: package.json's build runs scripts/migrate-gate.ts, which runs prisma migrate deploy on a production build alone
-- (a preview SKIPS — PREVIEW-DB-01), before next build, so the new code serves only once the columns exist, and a failed migrate fails the
-- build while the old code keeps serving. A database it has not reached holds no such columns, and the generated client names them: there
-- any read or write of a whole row of operations_routines is refused by the database. Nothing is saved, nothing guessed.

ALTER TABLE "operations_routines" ADD COLUMN "covers_from" DATE, ADD COLUMN "covers_to" DATE;
ALTER TABLE "operations_routines" ADD CONSTRAINT "operations_routines_covers_check" CHECK ((covers_from IS NULL AND covers_to IS NULL) OR (covers_from IS NOT NULL AND covers_to IS NOT NULL AND covers_to > covers_from));
