-- DAYS-01 (Alex, 2026-12-07) — A LIVE STOP'S DAYS IN ITS OWNER'S VOICE: one paragraph a day and a title a week, written
-- by Claude when the owner asks, kept as a draft, published only by him. PLACES-01's places come out.
--
-- One row per (user, live stop). A day's paragraph is written for a day of the stop that holds a record: a day row marked
-- went or skipped (src/lib/stopDays.ts daysEntriesOf). A week's title is written for a week of the stop
-- (src/lib/liveStops.ts: seven days from the first). The DRAFT is what the last write returned — draft_days, one
-- { date, story } for each day it asked for; draft_weeks, one { n, title } for each week it asked for — when (draft_at),
-- and the usage row its call made (operations_ai_usage). The PUBLISHED words are the owner's: days, weeks and the
-- instant he published them. A write replaces the draft and never touches the published words; a publish writes the
-- published words and never touches the draft. No page reads this table yet (DAYS-02).
--
-- HELD HERE, NOT BY CONVENTION (STEP 3): one row per (user, stop) — UNIQUE. A draft's two lists and its instant all or
-- none, and the published two lists and their instant all or none — CHECKs. Each of the four lists, when held, is a
-- JSON array of at most 400 days or at most 60 weeks — CHECKs, held as 20261107212000_crm_02_intake_forms holds its
-- questions (jsonb_typeof, jsonb_array_length). A draft holds one day or one week at least, and so does a publish —
-- CHECKs. Each item's own shape and limits are held by the route's readers (src/lib/stopDays.ts parseDays,
-- dayStoriesOf, weekTitlesOf, storedDaysOf, storedWeeksOf), not here. updated_at is written by Prisma's @updatedAt (no
-- DB default).
--
-- THE GUARD (STEP 1): PLACES-01's table (20261207120000_places_01_trip_stop_places) is dropped and its audit value
-- renamed only when nothing is lost by it — when trip_stop_places holds no row and audit_log holds no row of PLACES-01's
-- value. Otherwise the guard raises before anything changes: the deploy fails, and the database stays as it was.
--
-- THE DROP (STEP 2): trip_stop_places goes, its keys and its two foreign keys with it. Nothing reads it any more: its
-- code (src/lib/stopPlaces.ts and the stop-places route) is removed in the same change.
--
-- onDelete: a deleted user's days go with them (CASCADE); a deleted usage row leaves the draft and clears its link
-- (SET NULL).
--
-- THE RENAME (STEP 4): the AuditActionType value PLACES-01 added becomes the value a publish of the days writes —
-- renamed in place, so the enum keeps its order and gains no value. The guard has held that no audit row carries the
-- old name.
--
-- AUTHORED here, applied at deploy after merge (package.json's build runs scripts/migrate-gate.ts, which runs prisma
-- migrate deploy before next build). NO BACKFILL: no day's paragraph or week's title existed before this table, and
-- PLACES-01's table held no row (the guard).

-- STEP 1 — the guard.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "trip_stop_places") THEN
    RAISE EXCEPTION 'DAYS-01: trip_stop_places holds a row, so nothing is dropped';
  END IF;
  IF EXISTS (SELECT 1 FROM "audit_log" WHERE "action_type" = 'operations_stop_places_published') THEN
    RAISE EXCEPTION 'DAYS-01: audit_log holds a row of operations_stop_places_published, so nothing is renamed';
  END IF;
END $$;

-- STEP 2 — PLACES-01's table goes, its keys and its two foreign keys with it.
DROP TABLE "trip_stop_places";

-- STEP 3 — the table.
CREATE TABLE "trip_stop_days" (
  "id"             UUID           NOT NULL DEFAULT gen_random_uuid(),
  "user_id"        TEXT           NOT NULL,
  "stop_id"        VARCHAR(80)    NOT NULL,
  "draft_days"     JSONB,
  "draft_weeks"    JSONB,
  "draft_at"       TIMESTAMPTZ(6),
  "draft_usage_id" UUID,
  "days"           JSONB,
  "weeks"          JSONB,
  "published_at"   TIMESTAMPTZ(6),
  "created_at"     TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"     TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "trip_stop_days_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "trip_stop_days_one_per_stop" UNIQUE ("user_id", "stop_id"),
  CONSTRAINT "trip_stop_days_draft_set" CHECK ((("draft_days" IS NULL) = ("draft_at" IS NULL)) AND (("draft_weeks" IS NULL) = ("draft_at" IS NULL))),
  CONSTRAINT "trip_stop_days_published_set" CHECK ((("days" IS NULL) = ("published_at" IS NULL)) AND (("weeks" IS NULL) = ("published_at" IS NULL))),
  CONSTRAINT "trip_stop_days_draft_days_chk" CHECK ("draft_days" IS NULL OR (jsonb_typeof("draft_days") = 'array' AND jsonb_array_length("draft_days") <= 400)),
  CONSTRAINT "trip_stop_days_draft_weeks_chk" CHECK ("draft_weeks" IS NULL OR (jsonb_typeof("draft_weeks") = 'array' AND jsonb_array_length("draft_weeks") <= 60)),
  CONSTRAINT "trip_stop_days_days_chk" CHECK ("days" IS NULL OR (jsonb_typeof("days") = 'array' AND jsonb_array_length("days") <= 400)),
  CONSTRAINT "trip_stop_days_weeks_chk" CHECK ("weeks" IS NULL OR (jsonb_typeof("weeks") = 'array' AND jsonb_array_length("weeks") <= 60)),
  CONSTRAINT "trip_stop_days_draft_holds_one" CHECK ("draft_at" IS NULL OR jsonb_array_length("draft_days") + jsonb_array_length("draft_weeks") >= 1),
  CONSTRAINT "trip_stop_days_published_holds_one" CHECK ("published_at" IS NULL OR jsonb_array_length("days") + jsonb_array_length("weeks") >= 1)
);

ALTER TABLE "trip_stop_days"
  ADD CONSTRAINT "trip_stop_days_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "trip_stop_days"
  ADD CONSTRAINT "trip_stop_days_draft_usage_id_fkey"
  FOREIGN KEY ("draft_usage_id") REFERENCES "operations_ai_usage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- STEP 4 — the audit vocabulary.
ALTER TYPE "AuditActionType" RENAME VALUE 'operations_stop_places_published' TO 'operations_stop_days_published';
