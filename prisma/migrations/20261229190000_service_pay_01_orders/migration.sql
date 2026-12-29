-- SERVICE-PAY-01 (Alex, design canvas, 2026-12-29) — ONE MORE WORD A REQUEST MAY HOLD, A BUSINESS NOT EVERY REQUEST NAMES, AND THE ORDER OF
-- A REQUEST: service_orders.
--
-- WHAT. The guest home page's services are five (src/lib/frontServices.ts): the four of FRONT-PAGE-01 and a question, whose word is 'ask'.
--
--   proposals.need — its CHECK gains 'ask', after today's eleven words, which stay as they are, in their order. The idiom is
--     FRONT-PAGE-01's (20261228170000_front_page_01_needs): drop the CHECK by its production name and re-add it with the new word; never
--     IF EXISTS, so a different name fails loud.
--   proposals.business — loses NOT NULL. A setup for the visitor alone, maintenance and a question name no business, and a row says so
--     with NULL, never with a word nobody typed.
--   service_orders — NEW. One row for each request from the guest home page: its deal, worked out by the server from the answers it kept
--     and never read from the visitor, in cents; and, once a card is saved, Stripe's name for the card, its brand and its last four
--     digits, the sentence that was agreed to, the day of the terms that were agreed to, and the instant. No card number is in it. Its
--     state is 'open', then 'ready' once it holds a card, or 'replaced' once a changed request took its place.
--
-- WHY A TABLE OF ITS OWN. A request is what the visitor wrote and is never rewritten; the order is what stands on it, and moves. One
-- request holds at most one order (proposal_id is UNIQUE), and a request that holds one is not deleted from under it (ON DELETE RESTRICT).
--
-- NOTHING IS CHARGED FROM IT YET. What a card may be charged is held by the CHECKs already: a sum that is set is above zero; a plan that
-- starts later has a monthly sum; the card, the sentence, the day and the instant are all set or all empty; and a ready order has them,
-- and a price that is set.
--
-- WHAT WRITES IT: POST /api/proposals (the row, and 'replaced' on the one before it) and POST /api/proposals/add (the card, and how the
-- visitor found the site). NO BACKFILL: the table is created empty, and no row of any table is read, changed or deleted. A request sent
-- before it holds no order.
--
-- AUTHORED, NOT APPLIED to any shared database. Claude Code cannot reach Azure Postgres. It applies at the production deploy after
-- Alex merges, through the build's migration gate (PREVIEW-DB-01: a preview never migrates). A database it has not reached refuses
-- every request of the five, whose order it has no table for: the route answers its generic 500 and logs the refusal by name
-- (src/app/api/proposals/route.ts) — nothing is saved, nothing guessed.

ALTER TABLE "proposals" DROP CONSTRAINT "proposals_need_chk";
ALTER TABLE "proposals" ADD CONSTRAINT "proposals_need_chk"
  CHECK ("need" IN ('setup', 'maintenance', 'custom', 'embed', 'unsure', 'bookkeeping', 'close', 'books', 'full', 'partial', 'upkeep', 'ask'));
ALTER TABLE "proposals" ALTER COLUMN "business" DROP NOT NULL;

CREATE TABLE "service_orders" (
  "id"             UUID NOT NULL DEFAULT gen_random_uuid(),
  "proposal_id"    UUID NOT NULL,
  "state"          VARCHAR(10) NOT NULL DEFAULT 'open',
  "once_cents"     INTEGER,
  "month_cents"    INTEGER,
  "hour_cents"     INTEGER,
  "month_later"    BOOLEAN NOT NULL,
  "quote"          BOOLEAN NOT NULL,
  "payment_method" VARCHAR(123),
  "card_brand"     VARCHAR(40),
  "card_last4"     VARCHAR(4),
  "charge_words"   TEXT,
  "terms_day"      DATE,
  "agreed_at"      TIMESTAMPTZ(6),
  "found"          VARCHAR(40),
  "created_at"     TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  "updated_at"     TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "service_orders_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "service_orders_proposal_id_key" UNIQUE ("proposal_id"),
  CONSTRAINT "service_orders_state_chk" CHECK ("state" IN ('open', 'ready', 'replaced')),
  CONSTRAINT "service_orders_sums_chk" CHECK (("once_cents" IS NULL OR "once_cents" > 0) AND ("month_cents" IS NULL OR "month_cents" > 0) AND ("hour_cents" IS NULL OR "hour_cents" > 0)),
  CONSTRAINT "service_orders_later_chk" CHECK (NOT "month_later" OR "month_cents" IS NOT NULL),
  CONSTRAINT "service_orders_payment_method_chk" CHECK ("payment_method" IS NULL OR "payment_method" ~ '^pm_[A-Za-z0-9_]{8,120}$'),
  CONSTRAINT "service_orders_card_last4_chk" CHECK ("card_last4" IS NULL OR "card_last4" ~ '^[0-9]{4}$'),
  CONSTRAINT "service_orders_card_whole_chk" CHECK (num_nonnulls("payment_method", "card_brand", "card_last4", "charge_words", "terms_day", "agreed_at") IN (0, 6)),
  CONSTRAINT "service_orders_ready_chk" CHECK ("state" <> 'ready' OR ("payment_method" IS NOT NULL AND NOT "quote" AND num_nonnulls("once_cents", "month_cents", "hour_cents") > 0))
);
ALTER TABLE "service_orders" ADD CONSTRAINT "service_orders_proposal_id_fkey" FOREIGN KEY ("proposal_id") REFERENCES "proposals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
