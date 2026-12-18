/**
 * WEEK-02 (2026-09-30) — THIS WEEK FOR THE VIDEO: Time is its own column and
 * filters the rows (from–to, both ends included, nothing hidden silently), and a
 * done's note can be edited through the one writer and an owned, audited PATCH.
 *
 * The filter and the note rule are pure and DRIVEN over fixtures; the writer's
 * edit is driven over a stubbed fetch; the route, the table and the cell are
 * anchored to their source with comments stripped (TEST-TRUTH-01); the route's
 * writes are judged by the SEC-02 ownership reader itself.
 *
 * TASKS-ONE-02 (2026-10-14) — Alex's ruling: the day card replaces the week grid.
 * The week's Time column and filter (weekPlan filterByStart / filterWindow /
 * hiddenLine, WeekSection, WeekCell), the note rule (completionNote.ts), the
 * writer's edit (completeRoutine.ts editCompletionNote) and the note PATCH
 * (completions/[completionId]/route.ts) are DELETED — the PATCH's one caller was
 * the week's cell, and a write route with no caller is attack surface. T1–T6
 * pinned that code and went with it; T0 pins that it is gone and that nothing
 * imports it. T7 stays: the migration is applied history, and the enum value and
 * its audit-log entry stay so the rows written before still read.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { AuditActionType } from '@prisma/client';
import { code, comments } from '../sourceText';

const RULES = 'src/components/workbench/operations/week/weekPlan.ts';
const WEEK = 'src/components/workbench/operations/week/WeekSection.tsx';
const CELL = 'src/components/workbench/operations/week/WeekCell.tsx';
const WRITER = 'src/components/workbench/operations/routines/completeRoutine.ts';
const NOTE_RULE = 'src/lib/operations/completionNote.ts';
const POST = 'src/app/api/operations/routines/[id]/completions/route.ts';
const PATCH = 'src/app/api/operations/routines/[id]/completions/[completionId]/route.ts';
const AUDIT_LOG = 'src/app/api/audit-log/route.ts';
const SCHEMA = 'prisma/schema.prisma';
const MIGRATIONS = 'prisma/migrations';
const MIGRATION_DIR = '20260930210000_week_02_completion_note_edited';
const MIGRATION = `${MIGRATIONS}/${MIGRATION_DIR}/migration.sql`;

// ── T0 · TASKS-ONE-02: THE FILTER, THE NOTE RULE, THE WRITER AND THE PATCH ARE GONE ──

test('T0 the week, the note rule, the writer and both completions routes are deleted — and no file names them', () => {
  for (const f of [RULES, WEEK, CELL, WRITER, NOTE_RULE, POST, PATCH]) assert.ok(!existsSync(resolve(process.cwd(), f)), `${f} is deleted`);
  assert.ok(!existsSync(resolve(process.cwd(), 'src/app/api/operations/routines/[id]/completions')), 'the completions directory is gone with its routes');
  const walk = (dir: string): string[] => readdirSync(resolve(process.cwd(), dir), { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? (e.name === '__tests__' ? [] : walk(`${dir}/${e.name}`)) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : []));
  for (const f of [...walk('src'), ...walk('scripts')]) {
    assert.doesNotMatch(code(f), /operations\/completionNote'|\/completeRoutine'|\/weekPlan'|editCompletionNote|filterByStart|filterWindow/, `${f} imports or calls deleted code`);
  }
});

// ── T7 · THE ENUM AND THE MIGRATION ─────────────────────────────────────────

test('T7 the migration: the one ADD VALUE line and nothing else, after the last applied one', () => {
  assert.equal(code(MIGRATION).trim(), `ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'operations_routine_completion_note_edited';`);
  assert.equal(comments(MIGRATION).trim(), '', 'not even a comment');
  const dirs = readdirSync(resolve(process.cwd(), MIGRATIONS)).filter((d) => /^\d{14}_/.test(d)).sort();
  assert.ok(MIGRATION_DIR.slice(0, 14) > '20260929190000');
  // STAY-01 (2026-10-12): the stays migration is newer — this one is the one before it. STOP-01 (2026-10-12): the stop records
  // migration is newer still. The pin moved twice; the order holds.
  // ROLE-01 (2026-10-13) followed too; JOURNAL-01 (2026-10-13) after it.
  // JOURNAL-02 (2026-10-13): the simple journal's migration is newer still — every index moved one; the order holds.
  // TASKS-ONE-02 (2026-10-14): the completion audit types' migration is newer still — every index moved one; the order holds.
  // RETRO-01 (Alex, 2026-10-16): the stop-moved audit type's migration is newer still — every index moved one; the order holds.
  // ROUTINE-02b (2026-10-18): one more audit-type migration followed (the newest); the order below moved by one.
  // DOCUMENTS-02 (Alex, 2026-10-30): the reconciliation's supersession — the newest; every position above moved by one.
  // HOME-SERVICES-02 (2026-11-16): its migration, 20261116132400_home_services_02_answers (proposals gains answers), is the newest now — every position read from the end below moved by one, and a message that says "the newest" names the one before it.
  // TIMESHEET-04a (2026-11-27): its migration, 20261127160000_timesheet_04_tag_items_notes (three columns — a vendor's Instagram tag, a plan's planned items, a stop's notes), is the newest now — every position read from the end below moved by one more. COALEVELS-01 (2026-11-27): and its migration, 20261127230000_coa_levels_01_sub_accounts_location (a table of the chart's sub-accounts, and a routine's Location), is the newest now — every position moved by one more again. ROW-01 (2026-11-29): and its migration, 20261129100000_row_01_removed_days (a routine's removed days), is the newest now — every position moved by one more again. SHEET-02c (2026-11-29): and its migration, 20261129130000_sheet_02c_time_window (the time-window CHECK replaced), is the newest now — every position moved by one more again. SHEET-03 (2026-11-29): and its migration, 20261129150000_sheet_03_covers (a booking's days and their CHECK), is the newest now — every position moved by one more again. ROWPLACE-01 (2026-11-30): and its migration, 20261130120000_rowplace_01_routine_place (a routine's own place, its CHECK and its labelled backfill), is the newest now — every position moved by one more again. ITEMS-01 (2026-12-01): and its migration, 20261201120000_items_01_line_items (a line's own ITEMS, its CHECK and its two triggers), is the newest now — every position moved by one more again. VIA-01 (2026-11-30): and its migration, 20261201130000_via_01_booked_via (a vendor row's booked via — its RESTRICT, its CHECK and its index), is the newest now — every position moved by one more again. PLANWHY-01 (2026-12-04): and its migration, 20261204120000_why_01_plan_why (a vendor row's why — its column and its CHECK), is the newest now — every position moved by one more again. RECWHAT-01 (2026-12-05): and its migration, 20261205120000_recwhat_01_record_what (a stop record's what — what got done there — and its CHECK), is the newest now — every position moved by one more again. SUMMARY-01 (2026-12-06): and its migration, 20261206120000_summary_01_trip_stop_summaries (a live stop's three summaries — the table, its CHECKs and one audit value), is the newest now — every position moved by one more again. SUMMARY-02 (2026-12-06): and its migration, 20261206130000_summary_02_why_checks (a why's two CHECKs), is the newest now — every position moved by one more again. PLACES-01 (2026-12-07): and its migration, 20261207120000_places_01_trip_stop_places (a live stop's places — the table, its CHECKs and one audit value), is the newest now — every position moved by one more again. DAYS-01 (2026-12-07): and its migration, 20261207130000_days_01_trip_stop_days (a live stop's days — PLACES-01's table dropped behind a guard, one new table, one audit value renamed), is the newest now — every position moved by one more again. SPLIT-01 (2026-12-08): and its migration, 20261208150000_split_01_link_shares (a link's share — one column, two CHECKs, LINK-01's one-item-per-posting index given way to two partial unique indexes, a plain index and a locking trigger), is the newest now — every position moved by one more again. FIXED-01 (2026-12-10): and its migration, 20261210140000_fixed_01_location_fixed (a routine's Location gains a third key — its CHECK dropped and added again, no row rewritten), is the newest now — every position moved by one more again. HOST-01 (2026-12-18): and its migration, 20261218120000_host_01_hosted_events (a hosted event and its guests — two new tables with their CHECKs, foreign keys and indexes; no existing table, column or row changed), is the newest now — every position moved by one more again. HOST-02 (2026-12-18): and its migration, 20261218130000_host_02_hosting_audit_types (hosting's four audit values added to AuditActionType — no table, column or row changed), is the newest now — every position moved by one more again.
  assert.equal(dirs[dirs.length - 45], MIGRATION_DIR, 'the migration eight before the newest (STAY-01, STOP-01, ROLE-01, JOURNAL-01, JOURNAL-02, TASKS-ONE-02, then RETRO-01, ROUTINE-02b followed)');
  assert.equal(dirs[dirs.length - 44], '20261012090000_stay_01_operations_stays');
  assert.equal(dirs[dirs.length - 43], '20261012140000_stop_01_operations_stop_records');
  assert.equal(dirs[dirs.length - 42], '20261013030000_role_01_routine_role');
  assert.equal(dirs[dirs.length - 41], '20261013120000_journal_01_day_journals');
  assert.equal(dirs[dirs.length - 40], '20261013200000_journal_02_the_simple_journal');
  assert.equal(dirs[dirs.length - 39], '20261014090000_tasks_one_02_completion_audit_types');
  assert.equal(dirs[dirs.length - 38], '20261016120000_retro_01_stop_moved_audit_type', 'the migration before the newest (ROUTINE-02b followed)');
  // MOVE-01 (2026-10-19): one more audit-type migration followed (the newest); the order below moved by one.
  assert.equal(dirs[dirs.length - 37], '20261018120000_routine_02b_rekeyed_audit_type', 'the migration before the newest (MOVE-01 followed)');
  // JOURNAL-04 (2026-10-19): the evening answers' migration followed (the newest); the order below moved by one.
  assert.equal(dirs[dirs.length - 36], '20261019090000_move_01_moved_audit_type', 'the migration before the newest (JOURNAL-04 followed)');
  assert.equal(dirs[dirs.length - 35], '20261019210000_journal_04_evening_answers', 'the migration before the newest (LEDGER-03 followed)');
  // LEDGER-03 (Alex, 2026-10-19): two audit values for the planned-item link — the newest; every position above moved by one.
  assert.equal(dirs[dirs.length - 34], '20261019230000_ledger_03_planned_item_link_audit', 'the migration before the newest (BACKLOG-01 followed)');
  // BACKLOG-01 (Alex, 2026-10-20): the capture's columns and the four statuses — the newest; every position above moved by one.
  assert.equal(dirs[dirs.length - 33], '20261020120000_backlog_01_capture', 'the migration before the newest (BACKLOG-01b followed)');
  // BACKLOG-01b (Alex, 2026-10-20): the brief's three columns — the newest; every position above moved by one.
  assert.equal(dirs[dirs.length - 32], '20261020140000_backlog_01b_brief', 'the migration before the newest (JOURNAL-06 followed)');
  // JOURNAL-06 (Alex, 2026-10-20): the evening's five columns, the two CHECKs re-made — the newest; every position above moved by one.
  assert.equal(dirs[dirs.length - 31], '20261020150000_journal_06_reflection', 'the migration before the newest (BACKLOG-02 followed)');
  // BACKLOG-02 (Alex, 2026-10-20): the reorder route's one audit value — the newest; every position above moved by one.
  assert.equal(dirs[dirs.length - 30], '20261020160000_backlog_02_reranked', 'the migration before the newest (DOCUMENTS-01 followed)');
  // DOCUMENTS-01 (Alex, 2026-10-28): source_documents, the receipt on its posting — the newest; every position above moved by one.
  assert.equal(dirs[dirs.length - 29], '20261028120000_documents_01_source_documents', 'the migration before the newest (DOCUMENTS-02 followed)');
  assert.equal(dirs[dirs.length - 28], '20261030120000_documents_02_reconciliation_supersession', 'the migration before the newest (FX-01 followed)');
  // FX-01 (2026-10-30): the transactions currency migration followed — every pin above moved by one.
  assert.equal(dirs[dirs.length - 27], '20261030150000_fx_01_transactions_currency', 'the migration before the newest (TRAVEL-02b followed)');
  // TRAVEL-02b (2026-11-03): travel_expenses and the sixth link kind followed — every pin above moved by one.
  assert.equal(dirs[dirs.length - 26], '20261103120000_travel_02b_travel_expenses', 'the migration before the newest (TRAVEL-02c followed)');
  // TRAVEL-02c (2026-11-03): living_baselines and the seventh link kind followed — every pin above moved by one.
  assert.equal(dirs[dirs.length - 25], '20261103200000_travel_02c_stay_link_living_baselines', 'the migration before the newest (ONE-FORM-01 followed)');
  // ONE-FORM-01 (2026-11-06): the sixth need, 'close', followed — every pin above moved by one.
  assert.equal(dirs[dirs.length - 24], '20261106120000_one_form_01_close_need', 'the migration before the newest (CRM-01a followed)');
  // CRM-01a (2026-11-07): crm_contacts, the CRM's working table, followed — every pin above moved by one.
  assert.equal(dirs[dirs.length - 23], '20261106150000_crm_01a_crm_contacts', 'right before CRM-02\'s');
  // CRM-02 (2026-11-07): crm_forms and crm_form_submissions, the intake form's two tables, followed — every pin above moved by one more.
  assert.equal(dirs[dirs.length - 22], '20261107212000_crm_02_intake_forms', 'right before SERVICES-01\'s');
  // SERVICES-01 (2026-11-08): proposals_need_chk gains 'bookkeeping' — every pin above moved by one more.
  assert.equal(dirs[dirs.length - 21], '20261108111500_services_01_bookkeeping_need', 'right before CASH-02a\'s');
  // CASH-02a (2026-11-08): travel_expenses gains paid_with — every pin above moved by one more.
  assert.equal(dirs[dirs.length - 20], '20261108120000_cash_02a_paid_with', 'the newest migration');
});

test('T7 the schema’s enum holds the value, last; the client knows it; the audit log lists it under operations_', () => {
  const schema = code(SCHEMA);
  const auditEnum = /enum AuditActionType \{([\s\S]*?)\}/.exec(schema);
  assert.ok(auditEnum !== null);
  const values = auditEnum[1].split(/\s+/).filter(Boolean);
  // STAY-01 (2026-10-12): two values follow it in ALTER TYPE order; STOP-01 (2026-10-12): two more; JOURNAL-01 (2026-10-13): two more — the pin moved from "last" to "seventh from last".
  // TASKS-ONE-02 (2026-10-14): two more — "ninth from last". The value STAYS though its PATCH is deleted: the rows it wrote still read.
  // RETRO-01 (2026-10-16): one more follows — the nine before the last one. ROUTINE-02b (2026-10-18): one more — the nine before the last two.
  // MOVE-01 (2026-10-19): one more value follows (operations_routines_moved) — the tail moved by one.
  // LEDGER-03 (Alex, 2026-10-19): planned_item_linked and planned_item_unlinked were appended after MOVE-01's value — every position below moved by two.
  // SUMMARY-01 (Alex, 2026-12-06): operations_stop_summary_published was appended after LEDGER-03's pair, by the owner's ruling — every position below moved by one. PLACES-01 (Alex, 2026-12-07): operations_stop_places_published was appended after it — every position below moved by one more. DAYS-01 (2026-12-07): it is renamed operations_stop_days_published, in place — no position moved.
  assert.deepEqual(values.slice(-20, -11), ['operations_routine_completion_note_edited', 'operations_stay_set', 'operations_stay_deleted', 'operations_stop_set', 'operations_stop_cleared', 'operations_journal_set', 'operations_journal_cleared', 'operations_routine_uncompleted', 'operations_routine_completion_updated']); // HOST-02 (2026-12-18): hosting's four values were appended after operations_stop_days_published (migration 20261218130000_host_02_hosting_audit_types) — every position read from the enum's end moved by four; `values.slice(-16, -7)` until then.
  assert.equal(values.filter((v) => v === 'operations_routine_completion_note_edited').length, 1);
  assert.equal(AuditActionType.operations_routine_completion_note_edited, 'operations_routine_completion_note_edited', 'prisma generate ran');
  // ROUTINE-02b (2026-10-18): the rekeyed type follows the stop-moved type in the list.
  // MOVE-01 (2026-10-19): the moved type follows the rekeyed type in the list.
  // SUMMARY-01 (Alex, 2026-12-06): the published type follows JOURNAL-01's pair in the list, by the owner's ruling. PLACES-01 (Alex, 2026-12-07): the places' published type follows it in the list.
  assert.match(code(AUDIT_LOG), /'operations_plan_vendor_cleared',\s*'operations_routine_completion_note_edited',\s*'operations_stay_set',\s*'operations_stay_deleted',\s*'operations_stop_set',\s*'operations_stop_cleared',\s*'operations_journal_set',\s*'operations_journal_cleared',\s*'operations_stop_summary_published',\s*'operations_stop_days_published',\s*'operations_routine_uncompleted',\s*'operations_routine_completion_updated',\s*'operations_stop_moved',\s*'operations_routine_rekeyed',\s*'operations_routines_moved',\s*'operations_hosted_event_set',\s*'operations_hosted_event_cleared',\s*'operations_event_guest_set',\s*'operations_event_guest_decided',\s*\],/); // HOST-02 (2026-12-18): hosting's four follow operations_routines_moved on its line (the audit-log route :83), in the migration's order — they end the list now; `'operations_routines_moved',\s*\],/` until then. DAYS-01 (2026-12-07): PLACES-01's value, renamed in place — 'operations_stop_places_published' until then.
});
