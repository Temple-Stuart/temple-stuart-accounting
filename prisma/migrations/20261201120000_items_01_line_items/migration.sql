-- ITEMS-01 (Alex, 2026-12-01) — A RECURRING ROW'S ITEMS ARE THE PLAN'S, EVERY DAY: operations_routine_steps.items, its CHECK, and the two triggers
-- that keep a line's own ITEMS and ITEMS on its vendor rows from ever standing together.
--
-- Until now a plan's ITEMS lived only on a vendor row (planned_item_vendors.items, TIMESHEET-04a), at that row's own grain — so ITEMS needed a VENDOR,
-- and a plan whose vendor is each day's own kept no ITEMS for every day. From ITEMS-01 a line keeps its own ITEMS — the same on every day of its
-- plan, as its TYPE and BUDGET are — while its VENDOR stays each day's.
--
--   operations_routine_steps.items — VARCHAR(280), NULL: the line's own planned items, one line, read by the planned-items rule
--     (src/lib/operations/planVendor.ts readPlannedItems), as planned_item_vendors.items is. Never blank — the CHECK below, as
--     planned_item_vendors_items_not_blank holds a vendor row's. Written by the routines POST, the line PATCH, the routines PATCH's split and the
--     move — each through the one rule.
--
-- NEVER BOTH, HELD BY THE DATABASE. A line's own ITEMS and ITEMS on any vendor row of that line never stand together:
--   · planned_item_vendors_line_items — BEFORE INSERT OR UPDATE OF items, step_id on planned_item_vendors: a row that carries items and names a
--     line locks that line's own row FOR NO KEY UPDATE before it reads (VENDOR-01's grain trigger is the pattern), then refuses when the line holds
--     items — on an insert, on an update, and when a split's carry moves the row onto a line that holds them.
--   · operations_routine_steps_line_items — BEFORE UPDATE OF items on operations_routine_steps: a line given items refuses when any vendor row of it
--     holds items, saying how many — under its own UPDATE's lock on that row, so a concurrent vendor write waits for it, and it for one.
--   Both raise check_violation with a message that opens with the one tag, PLAN_LINE_ITEMS (planVendor.ts LINE_ITEMS_TAG), followed by the routes'
--   own words; the plan-vendors POST and the line PATCH answer it 409. A new line (INSERT) holds no vendor rows yet — no trigger on insert.
--
-- No default, no backfill: no existing row is read or changed, no index and no enum value is added. AUTHORED, NOT APPLIED to any database. Claude
-- Code cannot reach Azure Postgres. The production build applies this migration after the merge — no psql step: package.json's build runs
-- scripts/migrate-gate.ts, which runs prisma migrate deploy on a production build alone (a preview SKIPS — PREVIEW-DB-01), before next build, so
-- the new code serves only once the column exists, and a failed migrate fails the build while the old code keeps serving.

ALTER TABLE "operations_routine_steps" ADD COLUMN "items" VARCHAR(280);
ALTER TABLE "operations_routine_steps" ADD CONSTRAINT "operations_routine_steps_items_not_blank" CHECK ("items" IS NULL OR length(btrim("items")) > 0);

-- A vendor row that carries items, on a line that keeps its own: refused — after the line's own row is locked, so a concurrent write to that line
-- waits here and then reads what the first one committed.
CREATE FUNCTION "planned_item_vendors_line_items"() RETURNS TRIGGER AS $$
DECLARE
  line_items varchar;
BEGIN
  IF NEW."items" IS NOT NULL AND NEW."step_id" IS NOT NULL THEN
    PERFORM 1 FROM "operations_routine_steps" WHERE "id" = NEW."step_id" FOR NO KEY UPDATE;
    SELECT "items" INTO line_items FROM "operations_routine_steps" WHERE "id" = NEW."step_id";
    IF line_items IS NOT NULL THEN
      RAISE EXCEPTION 'PLAN_LINE_ITEMS: this plan keeps its ITEMS on its line, for every day — they are changed there'
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "planned_item_vendors_line_items"
  BEFORE INSERT OR UPDATE OF "items", "step_id" ON "planned_item_vendors"
  FOR EACH ROW EXECUTE FUNCTION "planned_item_vendors_line_items"();

-- A line given items while vendor rows of it keep their own: refused, saying how many — under this UPDATE's own lock on the line's row.
CREATE FUNCTION "operations_routine_steps_line_items"() RETURNS TRIGGER AS $$
DECLARE
  held integer;
BEGIN
  IF NEW."items" IS NOT NULL THEN
    SELECT count(*) INTO held FROM "planned_item_vendors" v WHERE v."step_id" = NEW."id" AND v."items" IS NOT NULL;
    IF held > 0 THEN
      RAISE EXCEPTION 'PLAN_LINE_ITEMS: % day(s) of this plan keep their own ITEMS with their vendor — clear them there first', held
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "operations_routine_steps_line_items"
  BEFORE UPDATE OF "items" ON "operations_routine_steps"
  FOR EACH ROW EXECUTE FUNCTION "operations_routine_steps_line_items"();
