-- PLACES-01 (Alex, 2026-12-07) — A LIVE STOP'S PLACES, ONE SHORT LINE EACH: written by Claude when the owner asks, kept as a
-- draft, published only by him.
--
-- One row per (user, live stop). A place is a day row of the stop that has a vendor and is marked went
-- (src/lib/stopPlaces.ts placesEntriesOf). The DRAFT is what the last write returned — draft_lines, one line for each
-- place in the places' order: its facts (day, start, end, kind, items, vendor, stars) and its three lines (why, how,
-- what — each null or words) — when, and the usage row its call made (operations_ai_usage). The PUBLISHED lines are the
-- owner's: lines — the draft's facts, in the draft's order, each with the lines he sent — and the instant he published
-- them. A write replaces the draft and never touches the published lines; a publish writes the published lines and
-- never touches the draft. No public page reads this table yet (PLACES-02).
--
-- HELD HERE, NOT BY CONVENTION (STEP 1): one row per (user, stop) — UNIQUE. A draft's lines and its instant both or
-- neither, and the published lines and their instant both or neither — CHECKs. Each of draft_lines and lines, when
-- held, is a JSON array of 1 to 50 items — CHECKs, held as 20261107212000_crm_02_intake_forms holds its questions
-- (jsonb_typeof, jsonb_array_length). Each line's own shape and limits are held by the route's readers
-- (src/lib/stopPlaces.ts parsePlaces, placeTextsOf, placeLinesOf), not here. updated_at is written by Prisma's
-- @updatedAt (no DB default).
--
-- onDelete: a deleted user's places go with them (CASCADE); a deleted usage row leaves the draft and clears its
-- link (SET NULL).
--
-- The AuditActionType value names a publish (STEP 2), added as SUMMARY-01's migration
-- (20261206120000_summary_01_trip_stop_summaries) adds its own. A new enum value cannot be USED in the transaction that
-- added it; nothing here uses it.
--
-- AUTHORED here, applied at deploy after merge (package.json's build runs scripts/migrate-gate.ts, which runs prisma
-- migrate deploy before next build). NO BACKFILL: no place line existed before this table.

-- STEP 1 — the table.
CREATE TABLE "trip_stop_places" (
  "id"             UUID           NOT NULL DEFAULT gen_random_uuid(),
  "user_id"        TEXT           NOT NULL,
  "stop_id"        VARCHAR(80)    NOT NULL,
  "draft_lines"    JSONB,
  "draft_at"       TIMESTAMPTZ(6),
  "draft_usage_id" UUID,
  "lines"          JSONB,
  "published_at"   TIMESTAMPTZ(6),
  "created_at"     TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"     TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "trip_stop_places_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "trip_stop_places_one_per_stop" UNIQUE ("user_id", "stop_id"),
  CONSTRAINT "trip_stop_places_draft_pair" CHECK (("draft_lines" IS NULL) = ("draft_at" IS NULL)),
  CONSTRAINT "trip_stop_places_published_pair" CHECK (("lines" IS NULL) = ("published_at" IS NULL)),
  CONSTRAINT "trip_stop_places_draft_lines_chk" CHECK ("draft_lines" IS NULL OR (jsonb_typeof("draft_lines") = 'array' AND jsonb_array_length("draft_lines") BETWEEN 1 AND 50)),
  CONSTRAINT "trip_stop_places_lines_chk" CHECK ("lines" IS NULL OR (jsonb_typeof("lines") = 'array' AND jsonb_array_length("lines") BETWEEN 1 AND 50))
);

ALTER TABLE "trip_stop_places"
  ADD CONSTRAINT "trip_stop_places_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "trip_stop_places"
  ADD CONSTRAINT "trip_stop_places_draft_usage_id_fkey"
  FOREIGN KEY ("draft_usage_id") REFERENCES "operations_ai_usage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- STEP 2 — the audit vocabulary.
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'operations_stop_places_published';
