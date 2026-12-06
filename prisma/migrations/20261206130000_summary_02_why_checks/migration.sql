-- SUMMARY-02 (Alex, 2026-12-06) — A WHY'S TEXT, HELD BY THE TABLE.
--
-- SUMMARY-01 (20261206120000_summary_01_trip_stop_summaries) held a why's two titles null and left its text to the parser and
-- the publish (src/lib/stopSummary.ts summaryWordsOf). These are the two its report asked about, for a why alone, and the
-- owner's yes:
--   trip_stop_summaries_why_text           a why's draft text and its published text are each null or never blank;
--   trip_stop_summaries_why_published_at   a why's published text has its instant.
-- A focus or a life row passes both; SUMMARY-01's CHECKs hold them as before. SUMMARY-01's migration has run and is never
-- edited. schema.prisma does not change: Prisma holds no CHECK.
--
-- AUTHORED here, applied at deploy after merge (package.json's build runs scripts/migrate-gate.ts: a production build applies
-- migrations, a preview never does — src/lib/build/migrationGate.ts). Every row the stop-summary route writes meets both: it
-- writes no blank text (summaryWordsOf), and it writes a published text and its instant together (PATCH). A row that does not
-- would fail this migration, by name, at deploy.

ALTER TABLE "trip_stop_summaries"
  ADD CONSTRAINT "trip_stop_summaries_why_text"
  CHECK ("kind" <> 'why' OR (("draft_text" IS NULL OR length(btrim("draft_text")) > 0) AND ("text" IS NULL OR length(btrim("text")) > 0)));

ALTER TABLE "trip_stop_summaries"
  ADD CONSTRAINT "trip_stop_summaries_why_published_at"
  CHECK ("kind" <> 'why' OR "text" IS NULL OR "published_at" IS NOT NULL);
