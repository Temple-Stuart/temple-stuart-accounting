-- SPLIT-01 (Alex, 2026-12-08) — ONE POSTING, SHARED ACROSS TIME ROWS.
--
-- One bank charge can pay for several rows of the Time sheet: several meals on
-- one bill, say. Until this migration a posting belonged to AT MOST ONE item
-- (LINK-01 STEP 4, planned_item_links_one_item_per_posting), so the charge could
-- settle one row and the others read NOT LINKED. LINK-01 named the way out — an
-- allocation, not a second whole link — and pointed at ledger_line_links.percent;
-- that table's targets are a project, a routine, a trip or a module (DIM-1), never
-- a routine's OCCURRENCE or its line's, which is what a Time row is. So the share
-- lives on the link itself, in the books' own unit: cents.
--
-- A LINK IS WHOLE OR A SHARE, NEVER BOTH (held here, not by convention):
--   · share_cents NULL is the WHOLE posting, as every link before this was — at
--     most one per posting (STEP 3's partial unique index), and it stands alone;
--   · share_cents SET is a SHARE: a positive number of cents (STEP 2), only on a
--     Time row — a routine's occurrence or its line's (STEP 2) — one per posting
--     per occurrence (STEP 3);
--   · a posting holds a whole link or shares, never both, and its shares never
--     pass its one debit line's amount — a trigger that locks the posting's row
--     FOR NO KEY UPDATE before it reads, so two writes to one posting cannot both
--     pass (STEP 4; the VENDOR-01 precedent, 20260929190000). The amount is the
--     debit line's, as postingAmount.ts amountCentsOf reads it; a posting with no
--     debit line, or more than one, is never shared. Its messages start with the
--     fixed tag LINK_SHARES, which the one writing route recognises
--     (src/lib/calendar/linkShares.ts LINK_SHARES_TAG).
--
-- The books do not change: the posting stays one journal entry; a share is how
-- much of it settles one row's MATCH.
--
-- AUTHORED, NOT APPLIED to any database. Claude Code cannot reach Azure Postgres.
-- The production build applies it after the merge: package.json's build runs
-- scripts/migrate-gate.ts, which runs prisma migrate deploy on a production build
-- alone (a preview skips), before next build — a failed migrate fails the build
-- while the old code keeps serving. NO BACKFILL: every link before this is whole,
-- and share_cents NULL says exactly that.

-- STEP 1: the share.
ALTER TABLE "planned_item_links" ADD COLUMN "share_cents" BIGINT;

-- STEP 2: a share is above zero, and only a Time row takes one.
ALTER TABLE "planned_item_links" ADD CONSTRAINT "planned_item_links_share_above_zero"
  CHECK ("share_cents" IS NULL OR "share_cents" > 0);
ALTER TABLE "planned_item_links" ADD CONSTRAINT "planned_item_links_share_on_time_rows"
  CHECK ("share_cents" IS NULL OR "target_kind" IN ('routine', 'routine_line'));

-- STEP 3: THE CARDINALITY, re-said. One whole link per posting; one share per
-- posting per occurrence; and the posting's links read by its id (the candidates'
-- "not linked" test and STEP 4 read them so — the index they used goes).
DROP INDEX "planned_item_links_one_item_per_posting";
CREATE UNIQUE INDEX "planned_item_links_one_whole_per_posting"
  ON "planned_item_links" ("journal_entry_id") WHERE "share_cents" IS NULL;
CREATE UNIQUE INDEX "planned_item_links_one_share_per_occurrence"
  ON "planned_item_links" ("journal_entry_id", "target_kind", "target_id", "target_instant") WHERE "share_cents" IS NOT NULL;
CREATE INDEX "planned_item_links_journal_entry_id_idx" ON "planned_item_links" ("journal_entry_id");

-- STEP 4: WHOLE OR SHARES, NEVER BOTH; THE SHARES NEVER PASS THE POSTING.
CREATE FUNCTION "planned_item_links_whole_or_shares"() RETURNS TRIGGER AS $$
DECLARE
  held integer;
  debits integer;
  whole bigint;
  shared bigint;
BEGIN
  PERFORM 1 FROM "journal_entries" WHERE "id" = NEW."journal_entry_id" FOR NO KEY UPDATE;

  SELECT count(*) INTO held
    FROM "planned_item_links" l
   WHERE l."id" <> NEW."id"
     AND l."journal_entry_id" = NEW."journal_entry_id"
     AND (NEW."share_cents" IS NULL OR l."share_cents" IS NULL);
  IF held > 0 THEN
    IF NEW."share_cents" IS NULL THEN
      RAISE EXCEPTION 'LINK_SHARES: this posting is held by % other link(s) — a whole link stands alone', held
        USING ERRCODE = 'check_violation';
    ELSE
      RAISE EXCEPTION 'LINK_SHARES: this posting is linked whole — it is not shared while that link stands'
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  IF NEW."share_cents" IS NOT NULL THEN
    SELECT count(*), min("amount") INTO debits, whole
      FROM "ledger_entries"
     WHERE "journal_entry_id" = NEW."journal_entry_id" AND "entry_type" = 'D';
    IF debits <> 1 THEN
      RAISE EXCEPTION 'LINK_SHARES: this posting has % debit line(s) — only a posting with one is shared', debits
        USING ERRCODE = 'check_violation';
    END IF;
    SELECT COALESCE(sum(l."share_cents"), 0) INTO shared
      FROM "planned_item_links" l
     WHERE l."id" <> NEW."id" AND l."journal_entry_id" = NEW."journal_entry_id";
    IF shared + NEW."share_cents" > whole THEN
      RAISE EXCEPTION 'LINK_SHARES: the shares would come to % of the posting''s % cents', shared + NEW."share_cents", whole
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "planned_item_links_whole_or_shares"
  BEFORE INSERT OR UPDATE ON "planned_item_links"
  FOR EACH ROW EXECUTE FUNCTION "planned_item_links_whole_or_shares"();
