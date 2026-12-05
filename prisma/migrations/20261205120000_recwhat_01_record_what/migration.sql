-- RECWHAT-01 (Alex, 2026-12-05) — WHAT: WHAT GOT DONE AT A STOP, ON ITS RECORD. operations_stop_records.what and its CHECK.
--
-- A stop's record says what happened at one stop of one day: went or skipped, what was paid, its stars, its note, the minutes — and its NOTES,
-- how it went. WHAT is one line more of the same row, at the record's own grain: what got done there, in the person's own words. NOTES stays
-- how it went; WHAT stands beside them, never in their place.
--
--   operations_stop_records.what — VARCHAR(2000), NULL: none said. Written by the stops route alone, with the record (stopRecord.ts stopInput
--     reads it as it reads notes: one line, trimmed, every run of whitespace one space, no control character, at most 2,000 characters; '' is
--     none). A record is written whole — a body that names no what writes none — so every sender of a record says its what.
--   · CHECK operations_stop_records_what_not_blank — NULL or says something, exactly as notes' CHECK reads
--     (20261127160000_timesheet_04_tag_items_notes: "notes" IS NULL OR length(btrim("notes")) > 0).
--
-- No default, no backfill, no index, no trigger: no existing row is read or changed — every record reads what none until one is written.
-- AUTHORED, NOT APPLIED to any database. Claude Code cannot reach Azure Postgres. The production build applies this migration after the merge — no psql step:
-- package.json's build runs scripts/migrate-gate.ts, which runs prisma migrate deploy on a production build alone (a preview SKIPS —
-- PREVIEW-DB-01), before next build, so the new code serves only once the column exists, and a failed migrate fails the build while the old
-- code keeps serving. A database the migration has not reached holds no such column, and the generated client names it: there a read or a
-- write of a whole row of this table is refused by the database. Nothing is saved, nothing guessed.

ALTER TABLE "operations_stop_records" ADD COLUMN "what" VARCHAR(2000);
ALTER TABLE "operations_stop_records" ADD CONSTRAINT "operations_stop_records_what_not_blank" CHECK ("what" IS NULL OR length(btrim("what")) > 0);
