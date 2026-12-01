-- VIA-01 (Alex, 2026-11-30) — BOOKED VIA: WHO WAS PAID, BESIDE THE BUSINESS THE ROW NAMES. planned_item_vendors.booked_via_id, its foreign key,
-- its CHECK and its index.
--
-- A plan's vendor row names the business (vendor_id). When the money was paid to someone else — a booking site, a platform, an agent — that
-- payee is the row's BOOKED VIA: a vendor of the same one list (operations_vendor_directory, DIM-1), of the plan's own book, with its own
-- Instagram tag. Booked direct, there is none.
--
--   planned_item_vendors.booked_via_id — UUID, NULL: booked direct. Written by the plan-vendors route alone (a vendor id sets it, null clears
--     it, absent keeps it — checked as the vendor is: the caller's, active, in the plan's book); carried by the routines PATCH's split (its
--     carry moves the row by id; its give copies it beside vendor_id and items) and re-pointed by its book move with vendor_id, in one write.
--   · FOREIGN KEY to operations_vendor_directory(id) ON DELETE RESTRICT — as vendor_id: a vendor a row names can never vanish.
--   · CHECK planned_item_vendors_booked_via_not_vendor — never the row's own vendor_id: who was paid when it is not the business.
--   · INDEX on booked_via_id — a vendor's rows found by either column, as vendor_id's.
--
-- The triggers on planned_item_vendors are untouched. ITEMS-01's planned_item_vendors_line_items fires on INSERT or UPDATE OF items, step_id —
-- a write of booked_via_id alone does not fire it. VENDOR-01's planned_item_vendors_one_grain fires on every INSERT or UPDATE and refuses only a
-- row of the other grain — a booked via changes no grain.
--
-- No default, no backfill: no existing row is read or changed — every row reads booked via none until one is written.
-- AUTHORED, NOT APPLIED to any database. Claude Code cannot reach Azure Postgres. The production build applies this migration after the merge — no psql step:
-- package.json's build runs scripts/migrate-gate.ts, which runs prisma migrate deploy on a production build alone (a preview SKIPS —
-- PREVIEW-DB-01), before next build, so the new code serves only once the column exists, and a failed migrate fails the build while the old
-- code keeps serving.

ALTER TABLE "planned_item_vendors" ADD COLUMN "booked_via_id" UUID;
ALTER TABLE "planned_item_vendors" ADD CONSTRAINT "planned_item_vendors_booked_via_id_fkey" FOREIGN KEY ("booked_via_id") REFERENCES "operations_vendor_directory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "planned_item_vendors" ADD CONSTRAINT "planned_item_vendors_booked_via_not_vendor" CHECK ("booked_via_id" IS NULL OR "booked_via_id" <> "vendor_id");
CREATE INDEX "planned_item_vendors_booked_via_id_idx" ON "planned_item_vendors"("booked_via_id");
