-- SUMMARY-01 (Alex, 2026-12-06) — A LIVE STOP'S THREE SUMMARIES: written by Claude when the owner asks, kept as a
-- draft, published only by him.
--
-- One row per (user, live stop, kind): 'focus' is what got done at the stop (its day rows' what), 'life' how its days
-- went (their notes), and 'why' why he came and planned what he planned (the why of every row, its cost rows first) —
-- the whole stop's why, not one row's, with no title (the owner's ruling, 2026-12-06). The DRAFT is what the last write
-- returned — its title and text, how many entries it was written from, when, and the usage row its call made
-- (operations_ai_usage). The PUBLISHED words are the owner's: title, text and the instant he published them. A write
-- replaces the draft and never touches the published words; a publish writes the published words and never touches the
-- draft. No public page reads this table yet (SUMMARY-02).
--
-- HELD HERE, NOT BY CONVENTION (STEP 1): one row per (user, stop, kind) — UNIQUE; kind is 'focus', 'life' or 'why' —
-- CHECK. For focus and life: a draft's title and text both or neither, and never blank; the published title and text
-- both or neither, and never blank; a published title has its instant. For a why: both titles null — its text, and its
-- instant, are held by the parser and the publish (src/lib/stopSummary.ts summaryWordsOf), not here. A title is at most
-- 80 characters and a text at most 1200 — the columns'. updated_at is written by Prisma's @updatedAt (no DB default).
--
-- onDelete: a deleted user's summaries go with them (CASCADE); a deleted usage row leaves the draft and clears its
-- link (SET NULL).
--
-- The AuditActionType value names a publish (STEP 2), added the JOURNAL-01 way by the owner's ruling (2026-12-06).
-- A new enum value cannot be USED in the transaction that added it; nothing here uses it.
--
-- AUTHORED here, applied at deploy after merge (package.json's build runs scripts/migrate-gate.ts, which runs prisma
-- migrate deploy before next build). NO BACKFILL: no summary existed before this table.

-- STEP 1 — the table.
CREATE TABLE "trip_stop_summaries" (
  "id"             UUID           NOT NULL DEFAULT gen_random_uuid(),
  "user_id"        TEXT           NOT NULL,
  "stop_id"        VARCHAR(80)    NOT NULL,
  "kind"           VARCHAR(5)     NOT NULL,
  "draft_title"    VARCHAR(80),
  "draft_text"     VARCHAR(1200),
  "draft_entries"  INTEGER,
  "draft_at"       TIMESTAMPTZ(6),
  "draft_usage_id" UUID,
  "title"          VARCHAR(80),
  "text"           VARCHAR(1200),
  "published_at"   TIMESTAMPTZ(6),
  "created_at"     TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"     TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "trip_stop_summaries_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "trip_stop_summaries_one_per_kind" UNIQUE ("user_id", "stop_id", "kind"),
  CONSTRAINT "trip_stop_summaries_kind" CHECK ("kind" IN ('focus', 'life', 'why')),
  CONSTRAINT "trip_stop_summaries_draft_pair" CHECK (
    "kind" = 'why'
    OR ("draft_title" IS NULL AND "draft_text" IS NULL)
    OR ("draft_title" IS NOT NULL AND "draft_text" IS NOT NULL AND length(btrim("draft_title")) > 0 AND length(btrim("draft_text")) > 0)
  ),
  CONSTRAINT "trip_stop_summaries_published_pair" CHECK (
    "kind" = 'why'
    OR ("title" IS NULL AND "text" IS NULL)
    OR ("title" IS NOT NULL AND "text" IS NOT NULL AND length(btrim("title")) > 0 AND length(btrim("text")) > 0)
  ),
  CONSTRAINT "trip_stop_summaries_published_at" CHECK ("title" IS NULL OR "published_at" IS NOT NULL),
  CONSTRAINT "trip_stop_summaries_why_untitled" CHECK ("kind" <> 'why' OR ("draft_title" IS NULL AND "title" IS NULL))
);

ALTER TABLE "trip_stop_summaries"
  ADD CONSTRAINT "trip_stop_summaries_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "trip_stop_summaries"
  ADD CONSTRAINT "trip_stop_summaries_draft_usage_id_fkey"
  FOREIGN KEY ("draft_usage_id") REFERENCES "operations_ai_usage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- STEP 2 — the audit vocabulary.
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'operations_stop_summary_published';
