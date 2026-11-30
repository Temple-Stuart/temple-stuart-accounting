-- ROWPLACE-01 (Alex, 2026-11-30) — EVERY ROW KEEPS ITS OWN CITY · REGION · COUNTRY: operations_routines.place, its CHECK, and its LABELLED BACKFILL.
--
-- Until now the time sheet showed a row's CITY · REGION · COUNTRY from the TRIP covering its day (operations_stays), and its three cells wrote that
-- trip — so one edit changed every row the trip covered. From ROWPLACE-01 each routine carries its own place, and every row of it shows that place
-- alone; the sheet reads and writes no trip (Home's stay bar keeps its trips as they are).
--
--   operations_routines.place — VARCHAR(80), NULL: the row's CITY · REGION · COUNTRY, one string as a stay's place is written ("City, Region, Country"),
--     split by src/lib/operations/stay.ts placeParts. NOT `location` (ONEOFF-01's venue text) and NOT `location_class` (COALEVELS-01's Location).
--     A place is never blank — the CHECK below, as operations_stays_place_not_blank holds a stay's. Written by the routines routes alone
--     (src/app/api/operations/routines/route.ts, [id]/route.ts, move/route.ts), each through the one place rule (stay.ts readPlace).
--
-- THE LABELLED BACKFILL — THE ONE DATA WRITE. Every routine that exists BEFORE this migration runs gets its place DERIVED from its own user's trip
-- covering its start_date (starts_on ≤ start_date ≤ ends_on, both days inclusive), as the trips stand on the day this migration applies — which is
-- what the sheet shows on its row today. A repeating plan takes its first day's place. One user's trips never share a day (the stays' overlap
-- trigger), so at most one trip matches. No trip covering the day — or no start_date — leaves NULL: never a guessed place. The row cannot tell a
-- derived place from one typed later — the derivation is recorded here, in words, because the column cannot carry it. Only another trip of the
-- SAME user is ever read. No other table's row is changed; no trip is changed or deleted. No index, no trigger and no enum value is added.
--
-- AUTHORED, NOT APPLIED to any database. Claude Code cannot reach Azure Postgres. The production build applies this migration after the merge —
-- no psql step: package.json's build runs scripts/migrate-gate.ts, which runs prisma migrate deploy on a production build alone (a preview SKIPS —
-- PREVIEW-DB-01), before next build, so the new code serves only once the column exists, and a failed migrate fails the build while the old code
-- keeps serving. A database it has not reached holds no such column, and the generated client names it: there any read or write of a whole row
-- of operations_routines is refused by the database. Nothing is saved, nothing guessed.

ALTER TABLE "operations_routines" ADD COLUMN "place" VARCHAR(80);
ALTER TABLE "operations_routines" ADD CONSTRAINT "operations_routines_place_not_blank" CHECK ("place" IS NULL OR length(btrim("place")) > 0);

-- The labelled backfill (see the header): derived from the trip of the routine's own user covering its start_date; NULL where none covers it.
UPDATE "operations_routines" r SET "place" = s."place" FROM "operations_stays" s WHERE s."user_id" = r."user_id" AND r."start_date" >= s."starts_on" AND r."start_date" <= s."ends_on";
