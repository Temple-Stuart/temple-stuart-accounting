-- FRONT-PAGE-01 (Alex, design canvas, 2026-12-28) — THE GUEST HOME PAGE'S FOUR SERVICES ARE FOUR MORE WORDS A REQUEST MAY HOLD.
--
-- WHAT. The guest home page holds four services (src/lib/frontServices.ts), each with a form of its own. A request from one of
-- them goes the way every request goes — POST /api/proposals → proposals — and its word is kept in proposals.need, held by a
-- CHECK. The CHECK gains four words: 'books', the monthly bookkeeping; 'full', the whole setup; 'partial', a part of it; and
-- 'upkeep', the maintenance (src/lib/proposalNeeds.ts FRONT_NEEDS). The idiom is SERVICES-01's
-- (20261108111500_services_01_bookkeeping_need): drop the CHECK by its production name and re-add it with the new words; never
-- IF EXISTS, so a different name fails loud.
--
-- WHY FOUR NEW WORDS and not the older form's: the questions differ. A row's word says which list its answers stand under, and the
-- CRM reads them back by it. Today's seven words stay as they are, in their order, the four after them: the older form still
-- writes six of them, and the rows the old close door wrote keep the seventh. No row is read, changed or deleted, and no column
-- moves.
--
-- AUTHORED, NOT APPLIED to any shared database. Claude Code cannot reach Azure Postgres. It applies at the production deploy after
-- Alex merges, through the build's migration gate (PREVIEW-DB-01: a preview never migrates). A database it has not reached refuses
-- a request that holds one of the four: the route answers its generic 500 and logs the refusal by name
-- (src/app/api/proposals/route.ts) — nothing is saved, nothing guessed.

ALTER TABLE "proposals" DROP CONSTRAINT "proposals_need_chk";
ALTER TABLE "proposals" ADD CONSTRAINT "proposals_need_chk"
  CHECK ("need" IN ('setup', 'maintenance', 'custom', 'embed', 'unsure', 'bookkeeping', 'close', 'books', 'full', 'partial', 'upkeep'));
