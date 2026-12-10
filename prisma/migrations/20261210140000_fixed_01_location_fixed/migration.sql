-- FIXED-01 (Alex, 2026-12-10) — A STOP'S LOCATION MAY BE 'fixed'.
--
-- A stop's Location may be 'fixed': a cost that runs wherever its owner is, at home and on the road. COALEVELS-01
-- (20261127230000_coa_levels_01_sub_accounts_location, which has run and is never edited) put a CHECK on
-- operations_routines.location_class holding two keys; it is dropped and added again, under its own name, holding three:
--   operations_routines_location_class_known   location_class is NULL, 'travel', 'homebase' or 'fixed'.
-- NO ROW REWRITTEN: every row the old CHECK held ('travel', 'homebase' or NULL) passes the new one. The column stays
-- VARCHAR(10) ('fixed' fits), and schema.prisma's field does not change (String?, @db.VarChar(10)); its comment says
-- the three. The keys, their words and their codes have one rule: src/lib/operations/locationClass.ts.
--
-- AUTHORED here, applied at deploy after merge (package.json's build runs scripts/migrate-gate.ts: a production build applies
-- migrations, a preview never does — src/lib/build/migrationGate.ts).

ALTER TABLE "operations_routines" DROP CONSTRAINT "operations_routines_location_class_known";
ALTER TABLE "operations_routines" ADD CONSTRAINT "operations_routines_location_class_known" CHECK ("location_class" IS NULL OR "location_class" IN ('travel', 'homebase', 'fixed'));
