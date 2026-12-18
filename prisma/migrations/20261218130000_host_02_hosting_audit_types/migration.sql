-- HOST-02 (Alex, 2026-12-18) — HOSTING'S AUDIT VOCABULARY: four values added to AuditActionType, and nothing else.
--
-- A hosted event (20261218120000_host_01_hosted_events; the one rule for what a row may hold is
-- src/lib/operations/hostedEvents.ts) is written by its own route from this change on
-- (src/app/api/operations/hosted-events/route.ts), and each write is audited after its commit under a value of its own:
--   operations_hosted_event_set       an event set by its host — a new one, or a held one whose mode, spots, cutoff
--                                     or invite changed: before → after. Written by the hosted-events POST.
--   operations_hosted_event_cleared   an event cleared by its host — the event, and the guests' rows that went with
--                                     it by their foreign key. Written by the hosted-events DELETE.
--   operations_event_guest_set        a guest's own move on an event — in, applied, out. NO WRITER YET: the guests'
--                                     routes are not built.
--   operations_event_guest_decided    the host's answer to an application. NO WRITER YET, for the same reason.
-- The last two are added here so the enum's order is settled in one migration; nothing writes them until the guests'
-- routes do.
--
-- No table, column or row is changed: four enum values, appended in the order below (ALTER TYPE ... ADD VALUE with
-- no position appends after the enum's last value), each idempotent (IF NOT EXISTS). No value is used in this file —
-- a value ADDed in a transaction cannot be used in it — and the file opens and closes no transaction of its own.
-- NO BACKFILL: no audit row is invented for the past.
--
-- AUTHORED, NOT APPLIED: the production build applies it after the merge (package.json's build runs
-- scripts/migrate-gate.ts — a production build runs prisma migrate deploy, a preview never does:
-- src/lib/build/migrationGate.ts). Once applied it is never edited or renamed.

ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'operations_hosted_event_set';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'operations_hosted_event_cleared';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'operations_event_guest_set';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'operations_event_guest_decided';
