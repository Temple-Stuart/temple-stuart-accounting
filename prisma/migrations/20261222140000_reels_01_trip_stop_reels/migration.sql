-- REELS-01 (Alex, 2026-12-22) — A TABLE: EACH LIVE STOP'S REEL SERIES.
--
-- A live stop's page ends with its reel series: Day 1's reel, Day 2's and so on, each in Instagram's own embed frame, in a row
-- (src/components/trip/LiveReels.tsx). The owner keeps each stop's series from Home (src/components/home/HomeBlog.tsx).
--   trip_stop_reels — NEW. One row per (account, stop, day) that holds a reel:
--     stop_id  the live stop's id (src/lib/liveStops.ts), as the stop page's path holds it — 80 characters at most.
--     day      which of the stop's days the reel is: 1 for its first, up to 400.
--     url      the reel's kept address, https://www.instagram.com/reel/<code>/ — the one form src/lib/stopReels.ts keeps,
--              however the pasted address spelled it (/reels/, /p/, a name before either, no www, no closing slash, a query).
-- WRITTEN by src/app/api/operations/stop-reels/route.ts alone (PUT: one stop's whole series, replaced in one transaction).
-- READ by src/lib/stopReelsRead.ts — inside the stop page's one kept read (src/lib/liveStopsLoad.ts) and by that route.
--
-- HELD HERE, NOT BY CONVENTION — the CHECKs, by name:
--   trip_stop_reels_stop_not_blank  stop_id holds something past its spaces.
--   trip_stop_reels_day_range       day is 1 to 400.
--   trip_stop_reels_url_shape       url is the kept form and nothing else: https, the host www.instagram.com, /reel/, a code of
--                                   5 to 64 of A–Z a–z 0–9 _ and -, then the closing slash — no query, no fragment, no embed/.
-- AND the two unique indexes, by name:
--   trip_stop_reels_one_per_day     one reel per (account, stop, day).
--   trip_stop_reels_one_per_link    one day per reel within a stop — the same address on two days is refused.
--   Two accounts may hold the same day and the same address.
--
-- THE FOREIGN KEY is held here: schema.prisma declares NO relation to users — it would add a line to that model's block,
-- and the schema's lines are cited — so user_id is a scalar there, as on the work log's tables. onDelete: CASCADE — a
-- deleted account takes its reels with it.
--
-- NO BACKFILL. No row existed: the table is created empty. No existing table, column, row, type, index or constraint is read
-- or changed.
--
-- AUTHORED, NOT APPLIED to any database. Claude Code cannot reach Azure Postgres. It applies at the production deploy after
-- Alex merges, through the build's own gate (scripts/migrate-gate.ts; PREVIEW-DB-01: a preview never migrates). Once applied
-- it is never edited or renamed.

CREATE TABLE "trip_stop_reels" (
  "id"         UUID           NOT NULL DEFAULT gen_random_uuid(),
  "user_id"    TEXT           NOT NULL,
  "stop_id"    VARCHAR(80)    NOT NULL,
  "day"        INTEGER        NOT NULL,
  "url"        VARCHAR(120)   NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "trip_stop_reels_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "trip_stop_reels_stop_not_blank" CHECK (length(btrim("stop_id")) > 0),
  CONSTRAINT "trip_stop_reels_day_range" CHECK ("day" BETWEEN 1 AND 400),
  CONSTRAINT "trip_stop_reels_url_shape" CHECK ("url" ~ '^https://www\.instagram\.com/reel/[A-Za-z0-9_-]{5,64}/$')
);

ALTER TABLE "trip_stop_reels"
  ADD CONSTRAINT "trip_stop_reels_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "trip_stop_reels_one_per_day" ON "trip_stop_reels"("user_id", "stop_id", "day");
CREATE UNIQUE INDEX "trip_stop_reels_one_per_link" ON "trip_stop_reels"("user_id", "stop_id", "url");
