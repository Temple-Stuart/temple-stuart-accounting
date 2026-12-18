-- HOST-01 (Alex, 2026-12-18) — A HOSTED EVENT AND ITS GUESTS: two tables, and nothing drawn yet.
--
-- A row of the Time sheet happens at an occurrence. Its owner may open ONE occurrence of it to guests — a hosted
-- event — in one of four modes: 'idea' (a thought put to the others, not yet a plan), 'open' (it is on: any number
-- may come, and nobody answers by a time), 'rsvp' (the host needs a count: spots, an instant to answer by, or both)
-- and 'apply' (a guest asks, and the host answers each one).
--   operations_hosted_events   the event: whose it is, which row at which occurrence, its mode, its spots, the
--                              instant to answer by, and the host's invite — one line.
--   operations_event_guests    one row per (event, guest): where the guest stands ('in', 'applied', 'accepted',
--                              'declined' or 'out'), the note they applied with, and the instant the host answered.
-- No route writes either and no page reads them yet. This file is the storage; the one rule for what goes into it is
-- src/lib/operations/hostedEvents.ts.
--
-- THE ADDRESS is the stop record's own (20261012140000_stop_01_operations_stop_records;
-- src/lib/operations/stopRecord.ts planOf): exactly one of step_id (a routine's line) or routine_id (a routine with no
-- lines), and the occurrence's INSTANT — never a calendar day, which would miss an occurrence that falls on another day
-- in another zone.
--
-- HELD HERE, NOT BY CONVENTION — the CHECKs, by name:
--   operations_hosted_events_one_plan                   exactly one of routine_id and step_id.
--   operations_hosted_events_mode_known                 mode is 'idea', 'open', 'rsvp' or 'apply'.
--   operations_hosted_events_spots_1_to_500             spots, when set, are 1 to 500.
--   operations_hosted_events_open_has_no_limit          an idea and an open event carry no spots and no rsvp_by.
--   operations_hosted_events_rsvp_has_a_limit           an rsvp event carries spots, an rsvp_by, or both.
--   operations_hosted_events_rsvp_by_not_after_start    rsvp_by, when set, is not after occurrence_at — at it is kept.
--   operations_hosted_events_invite_not_blank           an invite is never blank; NULL is none.
--   operations_event_guests_status_known                status is 'in', 'applied', 'accepted', 'declined' or 'out'.
--   operations_event_guests_decided_iff_decided         decided_at is set exactly when the status is accepted or declined.
--   operations_event_guests_note_not_blank              a note is never blank; NULL is none.
-- An apply event may carry spots, an rsvp_by, both or neither: no CHECK holds it to one. ONE EVENT PER (plan,
-- occurrence): two PARTIAL unique indexes, one per plan column — Prisma cannot express them, so this file holds them
-- (the STOP-01 precedent). ONE ROW PER (event, guest): the unique index operations_event_guests_one_per_guest.
--
-- THE FOREIGN KEYS are held here too, all five. schema.prisma declares the guests' relation to their event and NO
-- relation to users, operations_routines or operations_routine_steps — each would add a line to that model's block,
-- and the schema's lines are cited — so user_id, routine_id and step_id are scalars there and foreign keys here.
--
-- onDelete: CASCADE on all five. A line's event goes with the line, and a routine's with the routine; an event's
-- guests go with the event; a guest's rows go with the guest; everything of a host — their events, and with each
-- event its guests — goes with the host.
--
-- NO BACKFILL: no row existed — there was no hosted event and no guest before these tables. No existing table, column,
-- row, type or index is changed.
--
-- AUTHORED, NOT APPLIED: the production build applies it after the merge (package.json's build runs
-- scripts/migrate-gate.ts — a production build runs prisma migrate deploy, a preview never does:
-- src/lib/build/migrationGate.ts). Once applied it is never edited or renamed.

-- STEP 1 — a hosted event: one row of the Time sheet, at one occurrence, opened to guests.
CREATE TABLE "operations_hosted_events" (
  "id"            UUID           NOT NULL DEFAULT gen_random_uuid(),
  "user_id"       TEXT           NOT NULL,
  "routine_id"    UUID,
  "step_id"       UUID,
  "occurrence_at" TIMESTAMPTZ(6) NOT NULL,
  "mode"          VARCHAR(5)     NOT NULL,
  "spots"         INTEGER,
  "rsvp_by"       TIMESTAMPTZ(6),
  "invite"        VARCHAR(500),
  "created_at"    TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"    TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "operations_hosted_events_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "operations_hosted_events_one_plan" CHECK (num_nonnulls("routine_id", "step_id") = 1),
  CONSTRAINT "operations_hosted_events_mode_known" CHECK ("mode" IN ('idea', 'open', 'rsvp', 'apply')),
  CONSTRAINT "operations_hosted_events_spots_1_to_500" CHECK ("spots" IS NULL OR ("spots" BETWEEN 1 AND 500)),
  CONSTRAINT "operations_hosted_events_open_has_no_limit" CHECK ("mode" NOT IN ('idea', 'open') OR ("spots" IS NULL AND "rsvp_by" IS NULL)),
  CONSTRAINT "operations_hosted_events_rsvp_has_a_limit" CHECK ("mode" <> 'rsvp' OR num_nonnulls("spots", "rsvp_by") >= 1),
  CONSTRAINT "operations_hosted_events_rsvp_by_not_after_start" CHECK ("rsvp_by" IS NULL OR "rsvp_by" <= "occurrence_at"),
  CONSTRAINT "operations_hosted_events_invite_not_blank" CHECK ("invite" IS NULL OR length(btrim("invite")) > 0)
);

ALTER TABLE "operations_hosted_events"
  ADD CONSTRAINT "operations_hosted_events_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "operations_hosted_events"
  ADD CONSTRAINT "operations_hosted_events_routine_id_fkey"
  FOREIGN KEY ("routine_id") REFERENCES "operations_routines"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "operations_hosted_events"
  ADD CONSTRAINT "operations_hosted_events_step_id_fkey"
  FOREIGN KEY ("step_id") REFERENCES "operations_routine_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE INDEX "operations_hosted_events_user_id_occurrence_at_idx" ON "operations_hosted_events"("user_id", "occurrence_at");

-- One event per (plan, occurrence) — two PARTIAL unique indexes, one per plan column (the STOP-01 precedent).
CREATE UNIQUE INDEX "operations_hosted_events_routine_occurrence_key" ON "operations_hosted_events"("routine_id", "occurrence_at") WHERE "routine_id" IS NOT NULL;
CREATE UNIQUE INDEX "operations_hosted_events_step_occurrence_key" ON "operations_hosted_events"("step_id", "occurrence_at") WHERE "step_id" IS NOT NULL;

-- STEP 2 — a guest of a hosted event: one row per (event, guest).
CREATE TABLE "operations_event_guests" (
  "id"         UUID           NOT NULL DEFAULT gen_random_uuid(),
  "event_id"   UUID           NOT NULL,
  "user_id"    TEXT           NOT NULL,
  "status"     VARCHAR(10)    NOT NULL,
  "note"       VARCHAR(280),
  "decided_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "operations_event_guests_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "operations_event_guests_status_known" CHECK ("status" IN ('in', 'applied', 'accepted', 'declined', 'out')),
  CONSTRAINT "operations_event_guests_decided_iff_decided" CHECK (("decided_at" IS NOT NULL) = ("status" IN ('accepted', 'declined'))),
  CONSTRAINT "operations_event_guests_note_not_blank" CHECK ("note" IS NULL OR length(btrim("note")) > 0)
);

ALTER TABLE "operations_event_guests"
  ADD CONSTRAINT "operations_event_guests_event_id_fkey"
  FOREIGN KEY ("event_id") REFERENCES "operations_hosted_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "operations_event_guests"
  ADD CONSTRAINT "operations_event_guests_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "operations_event_guests_one_per_guest" ON "operations_event_guests"("event_id", "user_id");
CREATE INDEX "operations_event_guests_user_id_idx" ON "operations_event_guests"("user_id");
