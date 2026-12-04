-- PLANWHY-01 (Alex, 2026-12-04) — WHY: WHY THE PLACE WAS PICKED, ON THE PLAN'S VENDOR ROW. planned_item_vendors.why and its CHECK.
--
-- A plan's vendor row names the business (vendor_id) and what is planned to be had there (items). WHY is one line more of the same row, at
-- that row's own grain: why the place was picked, in the person's own words. NOTES — a stop's record — stays how it went.
--
--   planned_item_vendors.why — VARCHAR(280), NULL: none said. Written by the plan-vendors route alone (a text sets it, null or a blank clears
--     it, absent keeps what the row holds — read as items are); carried by the routines PATCH's split (its carry moves the row by id; its give
--     copies it beside vendor_id, booked_via_id and items). The book move re-points vendor_id and booked_via_id alone — a why stays on its row.
--   · CHECK planned_item_vendors_why_not_blank — NULL or says something, exactly as items' CHECK reads
--     (20261127160000_timesheet_04_tag_items_notes: "items" IS NULL OR length(btrim("items")) > 0).
--
-- The triggers on planned_item_vendors are untouched. ITEMS-01's planned_item_vendors_line_items fires on INSERT or UPDATE OF items, step_id —
-- a write of why alone does not fire it. VENDOR-01's planned_item_vendors_one_grain fires on every INSERT or UPDATE and refuses only a row of
-- the other grain — a why changes no grain.
--
-- No default, no backfill, no index: no existing row is read or changed — every row reads why none until one is written.
-- AUTHORED, NOT APPLIED to any database. Claude Code cannot reach Azure Postgres. The production build applies this migration after the merge — no psql step:
-- package.json's build runs scripts/migrate-gate.ts, which runs prisma migrate deploy on a production build alone (a preview SKIPS —
-- PREVIEW-DB-01), before next build, so the new code serves only once the column exists, and a failed migrate fails the build while the old
-- code keeps serving.

ALTER TABLE "planned_item_vendors" ADD COLUMN "why" VARCHAR(280);
ALTER TABLE "planned_item_vendors" ADD CONSTRAINT "planned_item_vendors_why_not_blank" CHECK ("why" IS NULL OR length(btrim("why")) > 0);
