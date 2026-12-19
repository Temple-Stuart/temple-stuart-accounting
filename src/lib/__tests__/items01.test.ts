/**
 * ITEMS-01 (Alex, 2026-12-01) — A RECURRING ROW'S ITEMS ARE THE PLAN'S, EVERY DAY.
 *
 * PART 1 — A LINE KEEPS ITS OWN ITEMS (the column and its writers). operations_routine_steps.items — VARCHAR(280), never blank — and the two
 * triggers that hold a line's own ITEMS and ITEMS on a vendor row of it from ever standing together (20261201120000_items_01_line_items: the
 * vendor rows' locking the line's own row FOR NO KEY UPDATE before it reads; the line's under its own UPDATE's lock), each raising LINE_ITEMS_TAG.
 * The routines POST (parseLineInput) and the line PATCH read a line's items by the planned-items rule (planVendor.ts readPlannedItems); the line
 * PATCH refuses ITEMS while a vendor row of the line keeps its own (ITEMS_HELD_BY_DAYS_WORDS), the plan-vendors POST items for a line that keeps
 * its own (ITEMS_ON_LINE_WORDS) — each by name before any write, the trigger's tag a race answered 409; the routines PATCH's split and the move
 * copy a line's items with the line.
 *
 * PART 2 — A RECURRING ROW'S ITEMS ON EVERY DAY (the sheet, the cell, the form). The answer's roles read selects each active line's id and own
 * ITEMS (ledgerAnswer.ts — LedgerInput.lineItems). A row prints its line's ITEMS, else its vendor row's at its grain — never both, thrown by name — and
 * says where they are kept (itemsAt). The ITEMS cell: the record's stand first; ITEMS are the line's on a row whose line keeps them, and on a day of a
 * repeating plan with a line of its own whose ITEMS are kept nowhere yet (itemsOnLine) — on a repeating plan the cell asks this day only or this day
 * and every day after (dayCellAsk: the split with the line's { items }, or on the first day the line PATCH), on a one-off it writes the line; else as
 * before. "+ expense": a recurring row's ITEMS are its line's — no VENDOR needed, in the create body's line, none on the vendor write; the record's
 * ITEMS the typed text when its first day takes one, read first in the record's words. A first record opens with the line's ITEMS (rowDraftOf).
 *
 * The pure rules are DRIVEN; the migration, the schema and the routes are read from source with comments stripped (TEST-TRUTH-01) — no database,
 * no request, no clock: what a database does with the migration is not this file's to say. Made-up names only ("Harbor Diner", "Gull Grill",
 * ITEMS "Supper"), 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { code, comments } from '../sourceText';
import {
  GRAIN_TAG, ITEMS_HELD_BY_DAYS_WORDS, ITEMS_ON_LINE_WORDS, LINE_ITEMS_TAG, PLANNED_ITEMS_MAX, isGrainRefusal, isLineItemsRefusal, lineItemsAllow, lineItemsHeldOf,
  readPlannedItems,
} from '../operations/planVendor';
import { parseLineInput, parseLinesInput } from '../operations/routineInput';
import { LINE_CHANGE_KEYS, readSplit, splitColumns, type SplitAsk, type SplitPlanLine, type SplitPlanRow } from '../operations/splitDays';
import { buildRoutineBudgetLines, type RoutinePlanInput } from '../budget/days';
import { buildRoutineOpenLines } from '../budget/openLines';
import type { RoutineWords } from '../budget/planLines';
import {
  CHANGE_DAY_QUESTION, CHANGE_DAY_WORDS, EMPTY_EXPENSE, ITEMS_CELL_NO_VENDOR_WORDS, ITEMS_PLANNED_NO_VENDOR_WORDS, NOTE_CONTROL_WORDS, NOTE_LONG_WORDS, ONE_TIME_WORDS, PLANNED_WORD,
  REMOVE_DAYS_AFTER_WORDS, REPEATING_ROW_WORDS, cellOpens, dayCellAsk, descriptionOf, expenseInput, itemsOnLine, itemsWritesRecord, ledgerOf, oneOffBody, planCellWrite, planMinutesOf,
  recordBody, routineClocksOf, routineSchedulesOf, rowDraftOf, vendorBody,
  type DaySplitChange, type ExpenseDraft, type LedgerEditingPlan, type LedgerInput, type LedgerPlanRow, type LedgerRecordInput, type LedgerSheetRow, type LedgerVendorRow, type PlanCellWrite,
} from '../operations/ledger';
import { NOTE_MAX, NOT_RECORDED_WORDS } from '../operations/stopRecord';
import { isOnceRRule } from '../operations/rruleHelpers';
import { taskLedgerAnswerOf } from '../operations/ledgerAnswer';

const MIGRATION_DIR = '20261201120000_items_01_line_items';
const MIGRATION = `prisma/migrations/${MIGRATION_DIR}/migration.sql`;
const SCHEMA = 'prisma/schema.prisma';
const CREATE_ROUTE = 'src/app/api/operations/routines/route.ts';
const LINE_ROUTE = 'src/app/api/operations/routines/steps/[stepId]/route.ts';
const PV_ROUTE = 'src/app/api/operations/plan-vendors/route.ts';
const PATCH_ROUTE = 'src/app/api/operations/routines/[id]/route.ts';
const MOVE_ROUTE = 'src/app/api/operations/routines/move/route.ts';

const flat = (s: string): string => s.replace(/\s+/g, ' ').trim();
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const linesOf = (file: string): string[] => code(file).replace(/\n$/, '').split('\n');
/** Each text stands in the source ONCE, and they stand in this order. */
const inOrder = (src: string, parts: readonly string[], what: string): void => {
  for (const p of parts) assert.equal(count(src, p), 1, `${what}: \`${p}\` stands once`);
  const at = parts.map((p) => src.indexOf(p));
  assert.deepEqual([...at].sort((a, b) => a - b), at, `${what}: in this order`);
};
/** A handler's text, from its `export async function` to the next one (or the file's end). */
const handlerOf = (src: string, method: string): string => {
  const from = src.indexOf(`export async function ${method}(`);
  assert.ok(from >= 0, `${method} is a function`);
  const next = src.indexOf('\nexport async function ', from + 1);
  return src.slice(from, next < 0 ? undefined : next);
};
const refusalOf = (r: unknown) => r as { ok: false; status: number; error: string; message: string };
/** A database error as the client hands it: the trigger's words in its message, or only in its meta. */
const dbError = (words: string, where: 'message' | 'meta'): Error =>
  where === 'message'
    ? new Error(`Invalid \`prisma.x.update()\` invocation:\n\nError occurred during query execution: PostgresError { code: "23514", message: "${words}", severity: "ERROR" }`)
    : Object.assign(new Error('Invalid `prisma.x.update()` invocation: A constraint failed on the database'), { meta: { database_error: words } });

// ── PART 1 · I1 THE MIGRATION ────────────────────────────────────────────────

test('P1-I1 the migration: the column (VARCHAR(280), nullable) and its never-blank CHECK; the vendor-row trigger, on INSERT or UPDATE OF items, step_id, locks the line FOR NO KEY UPDATE before it reads; the line trigger, on UPDATE OF items alone, counts; both raise check_violation opening with LINE_ITEMS_TAG and the rule’s words; no default, no backfill; the newest; authored, not applied', () => {
  const dirs = readdirSync(resolve(process.cwd(), 'prisma/migrations')).filter((d) => /^\d{14}_/.test(d)).sort();
  assert.equal(dirs[dirs.length - 12], MIGRATION_DIR, 'eleven before the newest (VIA-01, PLANWHY-01, RECWHAT-01, SUMMARY-01, SUMMARY-02, PLACES-01, DAYS-01, SPLIT-01, FIXED-01, HOST-01, then HOST-02, followed)'); // HOST-02 (2026-12-18): its migration, 20261218130000_host_02_hosting_audit_types, is the newest now — `dirs[dirs.length - 11]`, 'ten before the newest (… then HOST-01, followed)', until then. HOST-01 (2026-12-18): its migration, 20261218120000_host_01_hosted_events, is the newest now — `dirs[dirs.length - 10]`, 'nine before the newest (… then FIXED-01, followed)', until then. FIXED-01 (2026-12-10): its migration, 20261210140000_fixed_01_location_fixed, is the newest now — `dirs[dirs.length - 9]`, 'eight before the newest (… then SPLIT-01, followed)', until then. SPLIT-01 (2026-12-08): its migration, 20261208150000_split_01_link_shares, is the newest now — `dirs[dirs.length - 8]`, 'seven before the newest (VIA-01, PLANWHY-01, RECWHAT-01, SUMMARY-01, SUMMARY-02, PLACES-01, then DAYS-01, followed)', until then. DAYS-01 (2026-12-07): its migration, 20261207130000_days_01_trip_stop_days, is the newest now — `dirs[dirs.length - 7]` until then. PLACES-01 (2026-12-07): its migration, 20261207120000_places_01_trip_stop_places, is the newest now — `dirs[dirs.length - 6]`, 'five before the newest (VIA-01, PLANWHY-01, RECWHAT-01, SUMMARY-01, then SUMMARY-02, followed)', until then. SUMMARY-02 (2026-12-06): its migration, 20261206130000_summary_02_why_checks, is the newest now — `dirs[dirs.length - 5]`, 'four before the newest (VIA-01, PLANWHY-01, RECWHAT-01, then SUMMARY-01, followed)', until then. SUMMARY-01 (2026-12-06): its migration, 20261206120000_summary_01_trip_stop_summaries, is the newest now — `dirs[dirs.length - 4]`, 'three before the newest (VIA-01, PLANWHY-01, then RECWHAT-01, followed)', until then. RECWHAT-01 (2026-12-05): its migration, 20261205120000_recwhat_01_record_what, is the newest now — `dirs[dirs.length - 3]`, 'two before the newest (VIA-01, then PLANWHY-01, followed)', until then. PLANWHY-01 (2026-12-04): its migration, 20261204120000_why_01_plan_why, is the newest now — `dirs[dirs.length - 2]`, 'one before the newest (VIA-01 followed)', until then. VIA-01 (2026-11-30): its migration, 20261201130000_via_01_booked_via, is the newest now — `dirs[dirs.length - 1]`, 'the newest timestamped migration', until then
  assert.equal(dirs[dirs.length - 13], '20261130120000_rowplace_01_routine_place', 'right after ROWPLACE-01’s'); // HOST-02 (2026-12-18): its migration, 20261218130000_host_02_hosting_audit_types, is the newest now — `dirs[dirs.length - 12]` until then. HOST-01 (2026-12-18): its migration, 20261218120000_host_01_hosted_events, is the newest now — `dirs[dirs.length - 11]` until then. FIXED-01 (2026-12-10): its migration, 20261210140000_fixed_01_location_fixed, is the newest now — `dirs[dirs.length - 10]` until then. SPLIT-01 (2026-12-08): its migration, 20261208150000_split_01_link_shares, is the newest now — `dirs[dirs.length - 9]` until then. DAYS-01 (2026-12-07): its migration, 20261207130000_days_01_trip_stop_days, is the newest now — `dirs[dirs.length - 8]` until then. PLACES-01 (2026-12-07): `dirs[dirs.length - 7]` until then. SUMMARY-02 (2026-12-06): `dirs[dirs.length - 6]` until then. SUMMARY-01 (2026-12-06): `dirs[dirs.length - 5]` until then. RECWHAT-01 (2026-12-05): `dirs[dirs.length - 4]` until then. PLANWHY-01 (2026-12-04): `dirs[dirs.length - 3]` until then. VIA-01 (2026-11-30): `dirs[dirs.length - 2]` until then
  const sql = flat(code(MIGRATION));
  // The column and its CHECK — the vendor row's own idiom (planned_item_vendors_items_not_blank, TIMESHEET-04a).
  inOrder(sql, [
    'ALTER TABLE "operations_routine_steps" ADD COLUMN "items" VARCHAR(280);',
    'ALTER TABLE "operations_routine_steps" ADD CONSTRAINT "operations_routine_steps_items_not_blank" CHECK ("items" IS NULL OR length(btrim("items")) > 0);',
    'CREATE FUNCTION "planned_item_vendors_line_items"() RETURNS TRIGGER AS $$',
    'CREATE TRIGGER "planned_item_vendors_line_items" BEFORE INSERT OR UPDATE OF "items", "step_id" ON "planned_item_vendors" FOR EACH ROW EXECUTE FUNCTION "planned_item_vendors_line_items"();',
    'CREATE FUNCTION "operations_routine_steps_line_items"() RETURNS TRIGGER AS $$',
    'CREATE TRIGGER "operations_routine_steps_line_items" BEFORE UPDATE OF "items" ON "operations_routine_steps" FOR EACH ROW EXECUTE FUNCTION "operations_routine_steps_line_items"();',
  ], 'the column, its CHECK, and the two triggers');
  assert.ok(code('prisma/migrations/20261127160000_timesheet_04_tag_items_notes/migration.sql').includes('CHECK ("items" IS NULL OR length(btrim("items")) > 0);'), 'the vendor row’s own never-blank idiom');
  // The vendor-row trigger: a row with items on a line — the line's own row locked FOR NO KEY UPDATE, THEN read (VENDOR-01's grain trigger's order).
  const one = sql.slice(sql.indexOf('CREATE FUNCTION "planned_item_vendors_line_items"'), sql.indexOf('CREATE TRIGGER "planned_item_vendors_line_items"'));
  inOrder(one, [
    'IF NEW."items" IS NOT NULL AND NEW."step_id" IS NOT NULL THEN',
    'PERFORM 1 FROM "operations_routine_steps" WHERE "id" = NEW."step_id" FOR NO KEY UPDATE;',
    'SELECT "items" INTO line_items FROM "operations_routine_steps" WHERE "id" = NEW."step_id";',
    'IF line_items IS NOT NULL THEN',
    `RAISE EXCEPTION '${LINE_ITEMS_TAG}: ${ITEMS_ON_LINE_WORDS}' USING ERRCODE = 'check_violation';`,
    'RETURN NEW;',
  ], 'the vendor-row trigger');
  assert.ok(code('prisma/migrations/20260929190000_vendor_01_planned_item_vendors/migration.sql').includes('PERFORM 1 FROM "operations_routine_steps" WHERE "id" = NEW."step_id" FOR NO KEY UPDATE;'), 'the grain trigger’s own lock, the pattern');
  // The line trigger: a line given items, under its own UPDATE's lock — how many vendor rows of it keep their own, said.
  const two = sql.slice(sql.indexOf('CREATE FUNCTION "operations_routine_steps_line_items"'), sql.indexOf('CREATE TRIGGER "operations_routine_steps_line_items"'));
  inOrder(two, [
    'IF NEW."items" IS NOT NULL THEN',
    'SELECT count(*) INTO held FROM "planned_item_vendors" v WHERE v."step_id" = NEW."id" AND v."items" IS NOT NULL;',
    'IF held > 0 THEN',
    `RAISE EXCEPTION '${LINE_ITEMS_TAG}: ${ITEMS_HELD_BY_DAYS_WORDS(7).replace(/^7 /, '% ')}', held USING ERRCODE = 'check_violation';`,
    'RETURN NEW;',
  ], 'the line trigger');
  assert.doesNotMatch(two, /FOR (NO KEY )?UPDATE/, 'no lock of its own — its UPDATE holds the line’s row');
  const raises = [...sql.matchAll(/RAISE EXCEPTION '([^']*)'/g)].map((m) => m[1]);
  assert.equal(raises.length, 2);
  assert.ok(raises.every((r) => r.startsWith(`${LINE_ITEMS_TAG}: `)), 'each opens with the one tag');
  assert.equal(LINE_ITEMS_TAG, 'PLAN_LINE_ITEMS');
  assert.notEqual(LINE_ITEMS_TAG, GRAIN_TAG);
  // A new line holds no vendor rows: no trigger on a line's INSERT. No default, no backfill, nothing else.
  assert.doesNotMatch(sql, /BEFORE INSERT[^;]*ON "operations_routine_steps"/);
  assert.doesNotMatch(sql, /\bDEFAULT\b|INSERT INTO|DELETE FROM|UPDATE "\w+" SET|\bDROP\b|CREATE (UNIQUE )?INDEX|ADD VALUE/i, 'no default, no backfill, no index, nothing dropped — the column admits NULL, as written above');
  assert.equal(count(sql, 'CREATE FUNCTION'), 2);
  assert.equal(count(sql, 'CREATE TRIGGER'), 2);
  const header = comments(MIGRATION);
  for (const words of ['NEVER BOTH, HELD BY THE DATABASE', 'FOR NO KEY UPDATE before it reads', 'under its own UPDATE\'s lock on that row', 'no trigger on insert', 'No default, no backfill', 'AUTHORED, NOT APPLIED to any database', 'scripts/migrate-gate.ts']) assert.ok(header.includes(words), words);
});

// ── PART 1 · I2 THE SCHEMA ───────────────────────────────────────────────────

test('P1-I2 the schema moves with it: operations_routine_steps.items String? @db.VarChar(280), directly after notes, dated; it took the model’s blank line before the relations — no line of the schema moves', () => {
  const schema = code(SCHEMA);
  const model = schema.slice(schema.indexOf('model operations_routine_steps {'), schema.indexOf('@@map("operations_routine_steps")'));
  assert.match(model, /\n\s*notes\s+String\?\s+@db\.Text\s*\n\s*items\s+String\?\s+@db\.VarChar\(280\)\s*\n/, 'directly after notes');
  assert.equal(count(model, '\n  items '), 1);
  assert.match(comments(SCHEMA), /ITEMS-01 \(Alex, 2026-12-01\): the line's own planned items — the same on every day of its plan/);
  assert.match(model, /created_by\s+String\?\s*\n\s*routine\s+operations_routines\s+@relation/, 'the blank line before the relations, taken');
  assert.equal(linesOf(SCHEMA).length, 4984, 'the schema’s length — its lines are cited (the registry, a deck)'); // HOST-01 (2026-12-18): 4,984 — operations_hosted_events and operations_event_guests stand after the last model (:4919–:4984), and no other block gained a line (their foreign keys to users, operations_routines and operations_routine_steps are the migration's alone), so no cited line moved; 4,918 until then. DAYS-01 (2026-12-07): 4,918 — trip_stop_days stands where trip_stop_places stood, the last model (:4885–:4918), and the three lines it needed in other blocks were renamed in place (users' back-relation :901, the enum's value :3158, operations_ai_usage's back-relation :4256), so no cited line moved; 4,913 until then. PLACES-01 (2026-12-07): 4,913 — trip_stop_places stands after the last model (:4885–:4913), and each line it needed in another block took the nearest blank line below it (users' back-relation :901, the banner after it closing on :908; the enum's value :3158, audit_log's id on :3161; operations_ai_usage's back-relation :4256, its close on :4261), so no cited line moved; 4,884 until then. SUMMARY-01 (2026-12-06): 4,884 — trip_stop_summaries stands after the last model (:4849–:4884), and the three lines it needed in other blocks each took the blank line beside them (users' back-relation :900, its close on :901; the enum's value :3157, its close on :3158; operations_ai_usage's back-relation on :4255), so no cited line moved; 4,848 until then
  assert.equal(PLANNED_ITEMS_MAX, 280, 'the rule’s bound is the column’s');
});

// ── PART 1 · I3 THE CREATE ───────────────────────────────────────────────────

test('P1-I3 a line authored with a routine carries its own ITEMS — read by the planned-items rule: a text one line, \'\' or null none, absent none; too long, a control character, or not text refused as lines[i].items in its words; the routines POST writes them with the line', () => {
  const read = (items: unknown, index = 0) => parseLineInput(items === undefined ? { activity: 'Harbor Diner' } : { activity: 'Harbor Diner', items }, index);
  assert.deepEqual(read('  Supper   and \n tea '), { value: { activity: 'Harbor Diner', budget_amount: null, coa_code: null, items: 'Supper and tea' } });
  for (const none of ['', '   ', null, undefined]) assert.deepEqual(read(none), { value: { activity: 'Harbor Diner', budget_amount: null, coa_code: null, items: null } }, JSON.stringify(none));
  const tooLong = 'x'.repeat(PLANNED_ITEMS_MAX + 1);
  assert.deepEqual(read(tooLong, 2), { error: { field: 'lines[2].items', message: refusalOf(readPlannedItems(tooLong)).message } });
  assert.equal(refusalOf(readPlannedItems(tooLong)).message, `planned items are at most ${PLANNED_ITEMS_MAX} characters — these are ${PLANNED_ITEMS_MAX + 1}`);
  assert.ok('value' in read('x'.repeat(PLANNED_ITEMS_MAX)), '280 characters stand');
  assert.deepEqual(read('Supper\u0007'), { error: { field: 'lines[0].items', message: 'control characters are not planned items' } });
  assert.deepEqual(read(7), { error: { field: 'lines[0].items', message: 'items must be text, or null for none' } });
  // The lines, in order — each its own; the index names the refused one.
  assert.deepEqual(parseLinesInput([{ activity: 'Harbor Diner', items: 'Supper' }, { activity: 'Gull Grill' }]), { value: [{ activity: 'Harbor Diner', budget_amount: null, coa_code: null, items: 'Supper' }, { activity: 'Gull Grill', budget_amount: null, coa_code: null, items: null }] });
  assert.deepEqual(parseLinesInput([{ activity: 'Harbor Diner' }, { activity: 'Gull Grill', items: tooLong }]), { error: { field: 'lines[1].items', message: refusalOf(readPlannedItems(tooLong)).message } });
  // The routines POST: written with the line, after its account — a new line holds no vendor rows, so no trigger reads it.
  const post = handlerOf(code(CREATE_ROUTE), 'POST');
  inOrder(post, ['const lines = parseLinesInput(body.lines);', 'await tx.operations_routine_steps.createMany({'], 'the create');
  const many = post.slice(post.indexOf('await tx.operations_routine_steps.createMany({'));
  inOrder(many.slice(0, many.indexOf('})),')), ['activity: l.activity,', 'coa_code: lineMoney[i].coaCode,', 'items: l.items,', 'created_by: userEmail,'], 'its lines');
  assert.match(linesOf(CREATE_ROUTE)[144], /^export async function POST\(request: NextRequest\) \{/, 'routines/route.ts:145 — the registry’s cite — did not move');
});

// ── PART 1 · I4 THE LINE PATCH ───────────────────────────────────────────────

test('P1-I4 the line PATCH reads items by the planned-items rule — a text sets, null or \'\' clears, absent keeps; ITEMS on a line a vendor row of which keeps its own refused 409 by name before any write, after one read of its vendor rows; the trigger’s tag, a race, answered 409 in the same words; the audit says items before → after', () => {
  const src = code(LINE_ROUTE);
  const patch = handlerOf(src, 'PATCH');
  inOrder(patch, [
    'const existing = await loadAuthorizedRoutineStep(stepId, user.id);',
    'if (body.notes !== undefined) {',
    'if (body.items !== undefined) {',
    'const items = readPlannedItems(body.items);',
    "if (!items.ok) return NextResponse.json({ error: 'Validation', field: 'items', message: items.message }, { status: 400 });",
    'if (items.items !== null) {',
    'const held = await prisma.planned_item_vendors.count({ where: { user_id: user.id, step_id: stepId, items: { not: null } } });',
    "if (held > 0) return NextResponse.json({ error: 'Conflict', field: 'items', message: ITEMS_HELD_BY_DAYS_WORDS(held) }, { status: 409 });",
    'data.items = items.items;',
    'const row = await tx.operations_routine_steps.update({', // HOST-03b (2026-12-18): the same update, on its transaction's client — 'const step = await prisma.operations_routine_steps.update({' until then
    'before: existing,',
    'after: step,',
    'const held = lineItemsHeldOf(error);',
    "if (held !== null) return NextResponse.json({ error: 'Conflict', field: 'items', message: ITEMS_HELD_BY_DAYS_WORDS(held) }, { status: 409 });",
    "return failClosedResponse('Routine Step PATCH', 'Failed to update routine step', error);",
  ], 'the line PATCH');
  assert.equal(count(patch, 'planned_item_vendors.'), 1, 'one read of the line’s vendor rows — and no write of them');
  // The audit's two rows are whole rows — the step's loader and the update select nothing — so items stand in both.
  assert.ok(code('src/lib/operations/loadAuthorizedRoutineStep.ts').includes('return prisma.operations_routine_steps.findFirst({\n    where: { id: stepId, user_id: userId },\n  });'));
  assert.ok(patch.includes('const row = await tx.operations_routine_steps.update({\n        where: { id: stepId },\n        data,\n      });')); // HOST-03b (2026-12-18): the same update — whole rows still, nothing selected — on its transaction's client, two spaces deeper; 'const step = await prisma.operations_routine_steps.update({ … });' until then
  // The rule it reads: a text sets, null or '' clears.
  assert.deepEqual([readPlannedItems('Supper'), readPlannedItems(null), readPlannedItems('')], [{ ok: true, items: 'Supper' }, { ok: true, items: null }, { ok: true, items: null }]);
  // The words, typed whole; the trigger's count read where the tag is — its message or its meta; the vendor-row trigger says none.
  assert.equal(ITEMS_HELD_BY_DAYS_WORDS(3), '3 day(s) of this plan keep their own ITEMS with their vendor — clear them there first');
  assert.equal(lineItemsHeldOf(dbError(`${LINE_ITEMS_TAG}: ${ITEMS_HELD_BY_DAYS_WORDS(3)}`, 'message')), 3);
  assert.equal(lineItemsHeldOf(dbError(`${LINE_ITEMS_TAG}: ${ITEMS_HELD_BY_DAYS_WORDS(12)}`, 'meta')), 12);
  assert.equal(lineItemsHeldOf(dbError(`${LINE_ITEMS_TAG}: ${ITEMS_ON_LINE_WORDS}`, 'message')), null, 'the vendor-row trigger’s refusal says no count');
  assert.equal(lineItemsHeldOf(dbError(`${GRAIN_TAG}: this plan holds a vendor for every occurrence`, 'message')), null);
  assert.equal(lineItemsHeldOf('not an error'), null);
  // No line of the route the link law reads moved its words: the DELETE's own refusal stands.
  assert.ok(handlerOf(src, 'DELETE').includes("if (linked > 0) return NextResponse.json({ error: lineHoldsLinksWords(linked) }, { status: 409 });"));
});

// ── PART 1 · I5 THE PLAN-VENDORS POST ────────────────────────────────────────

test('P1-I5 the plan-vendors POST: items (a text) for a line that keeps its own refused 409 by name, right after the line is read and before any write; no items said, or null, is as today; the vendor-row trigger’s tag answered 409 as the grain’s is; its POST stays on the registry’s line', () => {
  // The rule.
  assert.deepEqual(lineItemsAllow('Supper', 'Supper'), { ok: false, status: 409, error: 'line-items', message: ITEMS_ON_LINE_WORDS });
  assert.deepEqual(lineItemsAllow('A late supper', 'Supper'), { ok: false, status: 409, error: 'line-items', message: ITEMS_ON_LINE_WORDS });
  for (const said of [undefined, null]) assert.deepEqual(lineItemsAllow(said, 'Supper'), { ok: true }, `${String(said)}: nothing said of items, or cleared — the vendor written as today`);
  for (const said of ['Supper', undefined, null]) assert.deepEqual(lineItemsAllow(said, null), { ok: true }, 'a line with no ITEMS of its own: as today');
  assert.equal(ITEMS_ON_LINE_WORDS, 'this plan keeps its ITEMS on its line, for every day — they are changed there');
  // The route: the line's read selects its items; the refusal before the books are read and before any write.
  const src = code(PV_ROUTE);
  const post = handlerOf(src, 'POST');
  inOrder(post, [
    'const items = readPlannedItems(body.items);',
    "select: { items: true, routine: { select: { id: true, name: true, entity_id: true } } },",
    'routineRef = line === null ? null : line.routine;',
    'const own = lineItemsAllow(said, line.items);',
    'if (!own.ok) return refused(own);',
    'const books: Book[] = await prisma.entities.findMany(',
    'await prisma.planned_item_vendors.create(',
    'await prisma.planned_item_vendors.update(',
  ], 'the POST');
  assert.equal(count(src, 'planned_item_vendors.create('), 1, 'its one create, as before');
  assert.equal(count(src, 'planned_item_vendors.update('), 1, 'its one update, as before');
  // The race: the vendor-row trigger's tag, 409 as the grain's.
  const failure = src.slice(src.indexOf('function answerFailure('));
  inOrder(failure, [
    'if (isGrainRefusal(error)) {',
    'if (isLineItemsRefusal(error)) {',
    "return NextResponse.json({ error: 'line-items', message: ITEMS_ON_LINE_WORDS }, { status: 409 });",
    'return failClosedResponse(stage, message, error);',
  ], 'the race');
  for (const where of ['message', 'meta'] as const) {
    const lineRefusal = dbError(`${LINE_ITEMS_TAG}: ${ITEMS_ON_LINE_WORDS}`, where);
    assert.deepEqual([isLineItemsRefusal(lineRefusal), isGrainRefusal(lineRefusal)], [true, false], `the line-items tag in its ${where}`);
    const grainRefusal = dbError(`${GRAIN_TAG}: this plan holds a vendor for every occurrence — clear it before choosing one for a single occurrence`, where);
    assert.deepEqual([isLineItemsRefusal(grainRefusal), isGrainRefusal(grainRefusal)], [false, true], 'the twins never answer for each other');
  }
  assert.equal(isLineItemsRefusal('PLAN_LINE_ITEMS'), false, 'a string is no error');
  assert.match(linesOf(PV_ROUTE)[77], /^export async function POST\(request: NextRequest\) \{/, 'plan-vendors/route.ts:78 — the registry’s cite — did not move');
});

// ── PART 1 · I6 THE SPLIT ────────────────────────────────────────────────────

const ZONE = 'Atlantic/Reykjavik'; // UTC the year round
const clock = (hhmm: string): Date => new Date(`1970-01-01T${hhmm}:00.000Z`);
const SUPPER_RULE = 'FREQ=DAILY;BYHOUR=20;BYMINUTE=30;BYSECOND=0';
const SUPPER_ROW: SplitPlanRow = { id: 'supper', schedule_rrule: SUPPER_RULE, role: 'place', start_time: clock('20:30'), end_time: clock('21:30'), location_class: null, place: null, budget_amount: null, coa_code: null };
const SUPPER_LINES: readonly SplitPlanLine[] = [
  { id: 'supper-line', step_order: 0, activity: 'Harbor Diner', budget_amount: { toString: () => '12.00' }, coa_code: '6150', duration_minutes: 60, time_of_day: null, items: 'Supper' },
  { id: 'supper-tip', step_order: 1, activity: 'Tip', budget_amount: null, coa_code: null, duration_minutes: null, time_of_day: null, items: null },
];
const splitAsk = (change: SplitAsk['change'], reach: 'day' | 'after' = 'day'): SplitAsk => ({ day: '2027-03-04', reach, change });

test('P1-I6 the split copies a line’s own ITEMS with the line; a change of items on the edited line, read by the planned-items rule — refused as items in its words; LINE_CHANGE_KEYS carries items; the routines PATCH writes them on the copy, on the line it held', () => {
  assert.ok((LINE_CHANGE_KEYS as readonly string[]).includes('items'));
  assert.deepEqual(readSplit({ day: '2027-03-04', reach: 'day', change: { to: 'line', lineId: 'supper-line', body: { items: 'A late supper' } } }), { ok: true, ask: splitAsk({ to: 'line', lineId: 'supper-line', body: { items: 'A late supper' } }) });
  const ok = (r: ReturnType<typeof splitColumns>) => (r.ok ? r : assert.fail(`refused: ${r.words}`));
  // RECURRING's this day only: each copy carries its line's ITEMS.
  const plain = ok(splitColumns(SUPPER_ROW, SUPPER_LINES, splitAsk(null), {}, null));
  assert.deepEqual(plain.lines.map((l) => [l.from, l.items]), [['supper-line', 'Supper'], ['supper-tip', null]]);
  // A change of ITEMS on the edited line — a text sets, null or '' clears; the other line as it stood.
  for (const reach of ['day', 'after'] as const) {
    const late = ok(splitColumns(SUPPER_ROW, SUPPER_LINES, splitAsk({ to: 'line', lineId: 'supper-line', body: { items: '  A late   supper ' } }, reach), {}, null));
    assert.deepEqual(late.lines.map((l) => l.items), ['A late supper', null], reach);
  }
  for (const none of [null, '']) assert.equal(ok(splitColumns(SUPPER_ROW, SUPPER_LINES, splitAsk({ to: 'line', lineId: 'supper-line', body: { items: none } }), {}, null)).lines[0].items, null);
  assert.equal(ok(splitColumns(SUPPER_ROW, SUPPER_LINES, splitAsk({ to: 'line', lineId: 'supper-tip', body: { items: 'Coins' } }), {}, null)).lines[1].items, 'Coins');
  // Refused in the rule's words, as 'items'.
  const tooLong = 'x'.repeat(PLANNED_ITEMS_MAX + 1);
  assert.deepEqual(splitColumns(SUPPER_ROW, SUPPER_LINES, splitAsk({ to: 'line', lineId: 'supper-line', body: { items: tooLong } }), {}, null), { ok: false, status: 400, field: 'items', words: refusalOf(readPlannedItems(tooLong)).message });
  assert.deepEqual(splitColumns(SUPPER_ROW, SUPPER_LINES, splitAsk({ to: 'line', lineId: 'supper-line', body: { items: 'Supper\u0000' } }), {}, null), { ok: false, status: 400, field: 'items', words: 'control characters are not planned items' });
  assert.deepEqual(splitColumns(SUPPER_ROW, SUPPER_LINES, splitAsk({ to: 'line', lineId: 'supper-line', body: { items: 3 } }), {}, null), { ok: false, status: 400, field: 'items', words: 'items must be text, or null for none' });
  // The routines PATCH: its lines read whole (items among them), the copy written with them — on the line it held, so no cited line moved.
  const route = code(PATCH_ROUTE);
  const tx = route.slice(route.indexOf('const split = () => prisma.$transaction('), route.indexOf('let carried: Awaited<ReturnType<typeof split>>;'));
  assert.ok(tx.includes("const lines = await tx.operations_routine_steps.findMany({ where: { routine_id: id, user_id: user.id, is_active: true }, orderBy: { step_order: 'asc' } });"), 'whole rows — no select');
  assert.ok(tx.includes('duration_minutes: l.duration_minutes, time_of_day: l.time_of_day, items: l.items, created_by: userEmail } });'), 'the copy carries the line’s ITEMS');
  const lines = linesOf(PATCH_ROUTE);
  assert.match(lines[187], /^export async function PATCH\(/, 'routines/[id]/route.ts:188 did not move');
  assert.match(lines[944], /^export async function DELETE\(/, 'routines/[id]/route.ts:945 did not move');
  void ZONE;
});

// ── PART 1 · I7 THE MOVE ─────────────────────────────────────────────────────

test('P1-I7 the move copies each line’s own ITEMS with it, beside its notes — the source lines read whole', () => {
  const src = code(MOVE_ROUTE);
  assert.ok(src.includes("include: { steps: { where: { is_active: true }, orderBy: { step_order: 'asc' } } },"), 'the lines read whole');
  const copy = src.slice(src.indexOf('await tx.operations_routine_steps.createMany({'));
  inOrder(copy.slice(0, copy.indexOf('}))')), ['activity: s.activity,', 'notes: s.notes,', 'items: s.items,', 'created_by: userEmail,'], 'the copy');
});

// ── PART 2 — A RECURRING ROW'S ITEMS ON EVERY DAY: THE SHEET, THE CELL, THE FORM ──

const LEDGER_RULES = 'src/lib/operations/ledger.ts';
const ANSWER = 'src/lib/operations/ledgerAnswer.ts';
const FORM = 'src/components/workbench/operations/ledger/ExpenseForm.tsx';
const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';
const SAVES = 'src/components/workbench/operations/ledger/cellSaves.ts';
const PASTE = 'src/lib/operations/pasteRows.ts';
const MON = '2027-03-01'; // the plan's first day
const TUE = '2027-03-02';
const WED = '2027-03-03';
const THU = '2027-03-04';
/** The clock: the Friday before — every row ahead. */
const AHEAD = new Date('2027-02-26T12:00:00.000Z');
/** The clock: Wednesday noon — Monday's and Tuesday's suppers past, Wednesday's and Thursday's ahead. */
const MIDWEEK = new Date('2027-03-03T12:00:00.000Z');
const ONCE_RULE = 'FREQ=DAILY;COUNT=1;BYHOUR=20;BYMINUTE=30;BYSECOND=0';
/** A routine's clock as the database's @db.Time reads into JSON. */
const timeJson = (hhmm: string): string => `1970-01-01T${hhmm}:00.000Z`;
const supperAt = (day: string): string => `${day}T20:30:00.000Z`;
/** Harbor Diner — daily, 20:30 to 21:30, from Monday 2027-03-01, with a line of its own: 12.00 on Meals, an hour. */
const supperPlan = (over: Partial<RoutinePlanInput> = {}): RoutinePlanInput => ({
  id: 'supper', name: 'Harbor Diner', scheduleRrule: SUPPER_RULE, entityId: 'P', entityType: 'personal', timezone: ZONE, startDate: MON, endDate: null, covers: null, removedDays: [],
  budgetAmount: null, coaCode: null, steps: [{ id: 'supper-line', stepOrder: 0, budgetAmount: 12, coaCode: '6150', durationMinutes: 60, timeOfDay: null }],
  startTime: timeJson('20:30'), endTime: timeJson('21:30'), role: 'place', ...over,
});
/** Gull Grill on Harbor Diner — for every day (null) or one day's supper — with its planned items, or none; on the line, or (null) on a plan with none. */
const gull = (occurrence: string | null, items: string | null, stepId: string | null = 'supper-line'): LedgerVendorRow => ({
  id: `pv-${occurrence ?? 'every'}`, routine_id: stepId === null ? 'supper' : null, step_id: stepId, task_id: null, occurrence_at: occurrence === null ? null : new Date(occurrence), items,
  vendor: { id: 'v-gull', vendor_name: 'Gull Grill', entity_id: 'P', instagram_tag: null }, booked_via_id: null, booked_via: null, why: null, // VIA-01 (2026-11-30): booked direct — no booked via · PLANWHY-01 (2026-12-04): a vendor row says its why — none here
  routine: stepId === null ? { name: 'Harbor Diner', timezone: ZONE } : null,
  step: stepId === null ? null : { activity: 'Harbor Diner', routine_id: 'supper', routine: { name: 'Harbor Diner', timezone: ZONE } },
  task: null,
});
type Sheet = ReturnType<typeof ledgerOf>;
/** Monday to Thursday on the sheet: the plan, its line's own ITEMS as read, its vendor rows, the clock. */
const sheetOf = (plan: RoutinePlanInput, lineItems: string | null, vendors: readonly LedgerVendorRow[] = [], now: Date = AHEAD, over: Partial<LedgerInput> = {}): Sheet => {
  const built = buildRoutineBudgetLines([plan], MON, THU);
  const opened = buildRoutineOpenLines([plan], MON, THU);
  const words: RoutineWords = { name: plan.name, timezone: ZONE, steps: new Map(plan.steps.map((s): [string, { activity: string; timeOfDay: null }] => [s.id, { activity: plan.name, timeOfDay: null }])) };
  return ledgerOf({
    from: MON, to: THU, now, records: [], links: [], hosts: [], lines: built.lines, open: opened.open, notPlaced: [...built.notPlaced, ...opened.notPlaced], // HOST-03 (2026-12-18): the input says its hosted events — none here
    routines: new Map([[plan.id, words]]), roles: new Map([[plan.id, plan.role]]), locations: new Map([[plan.id, null]]), once: new Map([[plan.id, isOnceRRule(plan.scheduleRrule)]]),
    clocks: routineClocksOf([plan]), schedules: routineSchedulesOf([plan]), subAccounts: [], minutes: planMinutesOf([plan]), vendors, places: new Map([[plan.id, null]]),
    lineItems: new Map(plan.steps.map((s): [string, string | null] => [s.id, lineItems])),
    accounts: [{ entityId: 'P', code: '6150', name: 'Meals' }], books: [{ id: 'P', entityType: 'personal' }], ...over,
  });
};
/** Harbor Diner's plan row on a day, and its plan entry. */
const rowOn = (s: Sheet, day: string): { readonly row: LedgerPlanRow; readonly plan: LedgerEditingPlan } => {
  const row = s.sheet.find((r): r is LedgerPlanRow => r.id === null && r.day === day) ?? assert.fail(`no plan row on ${day}`);
  const plan = s.editing[row.key];
  if (!plan.plan) return assert.fail(`${row.key} has no plan`);
  return { row, plan };
};
/** A plan row's ITEMS as printed, and where they are kept. */
const itemsIn = (s: Sheet): (readonly [string, string | null, string | null])[] => s.sheet.map((r) => (r.id === null ? ([r.day, r.plannedItems, r.itemsAt] as const) : assert.fail(`${r.key}: a recorded row`)));
const lineWrite = (items: string | null): DaySplitChange => ({ to: 'line', lineId: 'supper-line', body: { items } });
const splitOf = (day: string, reach: 'day' | 'after', change: DaySplitChange): PlanCellWrite => ({ to: 'split', routineId: 'supper', day, reach, change });
const thrown = (run: () => unknown): string => { try { run(); } catch (error) { return error instanceof Error ? error.message : String(error); } return assert.fail('it did not throw'); };

// ── PART 2 · I1 THE READ ─────────────────────────────────────────────────────

test('P2-I1 the read: the answer’s roles read selects each active line’s id and own ITEMS — the same read, no query added; LedgerInput gains lineItems after places; over a stand-in client a line’s ITEMS ride the answer on every day of its plan; a line handed without them is thrown by name, never printed blank', async () => {
  const a = code(ANSWER);
  assert.equal(count(a, 'db.operations_routines.findMany({ where: { user_id: userId }, select: { id: true, role: true, location_class: true, place: true, steps: { where: { is_active: true }, select: { id: true, items: true } } } }),'), 1, 'the roles read: its active lines’ id and own ITEMS beside its place');
  assert.equal(count(a, 'lineItems: new Map(roles.flatMap((r) => r.steps.map((s): [string, string | null] => [s.id, s.items]))),'), 1, 'handed to the rule by line id');
  assert.equal((a.match(/db\.[a-z_]+\.(findMany|findFirst)\(/g) ?? []).length, 10, 'nine reads, and ALL’s one (allSpanAsked)'); // SHEET-04b (2026-12-02): nine — ALL’s one read of the open-ended plans starting after its TO (allSpanAsked) joined the answer’s eight; 8 until then // HOST-03 (2026-12-18): ten — the caller's hosted events in the records' window joined the answer's reads (nine of its own, and ALL's one); 9 until then
  assert.equal(linesOf(ANSWER).length, 203, 'the file’s length — the registry cites :42 and :43'); // SHEET-04b (2026-12-02): 197 — ALL’s one read of the open-ended plans after its TO, at the foot (allSpanAsked); the two lines the registry cites, :42 and :43, unmoved; 185 until then // HOST-03 (2026-12-18): 203 — the hosted events' read in the Promise.all and its rows handed to ledgerOf, below :43; the two lines the registry cites, :42 and :43, unmoved; 197 until then
  assert.match(linesOf(ANSWER)[41], /start_time: true, end_time: true/, ':42');
  assert.match(linesOf(ANSWER)[42], /duration_minutes: true/, ':43');
  assert.match(code(LEDGER_RULES), /readonly places: ReadonlyMap<string, string \| null>;\n\s*readonly lineItems: ReadonlyMap<string, string \| null>;\n\s*readonly accounts: readonly LedgerAccount\[\];/);
  // Over a stand-in client: the rows as the client reads them — one routine row serves the loader's read and the roles read.
  const time = (hhmm: string): Date => new Date(timeJson(hhmm));
  const line = { id: 'supper-line', is_active: true, budget_amount: 12, coa_code: '6150', step_order: 0, activity: 'Harbor Diner', time_of_day: null, duration_minutes: 60, items: 'Supper' as string | undefined };
  const routineRow = (steps: readonly (typeof line)[]) => ({
    id: 'supper', name: 'Harbor Diner', role: 'place', location_class: null, place: null, is_active: true, start_date: new Date(`${MON}T00:00:00.000Z`), end_date: null, removed_days: [], covers_from: null, covers_to: null,
    budget_amount: null, coa_code: null, schedule_rrule: SUPPER_RULE, timezone: ZONE, start_time: time('20:30'), end_time: time('21:30'), steps,
  });
  const answerWith = (routine: ReturnType<typeof routineRow>) => {
    const tables: Readonly<Record<string, readonly unknown[]>> = {
      entities: [{ id: 'P', name: 'Personal', entity_type: 'personal' }], chart_of_accounts: [{ id: 'acct-6150', entity_id: 'P', code: '6150', name: 'Meals', account_type: 'expense', balance_type: 'D' }], chart_of_sub_accounts: [],
      operations_routines: [routine], planned_item_vendors: [], operations_stop_records: [], planned_item_links: [], operations_hosted_events: [], // HOST-03 (2026-12-18): and the caller's hosted events — the answer's ninth read; none here
    };
    const db = Object.fromEntries(Object.keys(tables).map((t) => [t, { findMany: async () => [...tables[t]], findFirst: async () => (tables[t].length === 0 ? null : tables[t][0]) }])) as unknown as Parameters<typeof taskLedgerAnswerOf>[0];
    return taskLedgerAnswerOf(db, 'someone', { from: MON, to: WED }, AHEAD);
  };
  const answer = await answerWith(routineRow([line]));
  assert.deepEqual(answer.sheet.map((r) => (r.id === null ? [r.day, r.plannedItems, r.itemsAt] : null)), [[MON, 'Supper', 'line'], [TUE, 'Supper', 'line'], [WED, 'Supper', 'line']], 'the line’s, every day');
  assert.deepEqual(JSON.parse(JSON.stringify(answer.sheet)), answer.sheet, 'wire-shaped');
  // A line handed without its ITEMS: thrown by name.
  await assert.rejects(answerWith(routineRow([{ ...line, items: undefined }])), /^Error: ledger: line line:supper-line:\S+ is of line supper-line, whose own ITEMS were not read$/);
});

// ── PART 2 · I2 THE ROW ──────────────────────────────────────────────────────

test('P2-I2 the row: a line’s own ITEMS print on every day of its plan, kept on the line; else its vendor row’s at that row’s own grain, as before — kept with the vendor; nowhere, null; a line that keeps them while a vendor row holds some is thrown by name — never one chosen; a line the read does not hold, thrown by name', () => {
  const four = <T>(x: T): T[] => [x, x, x, x];
  // The line's, every day — under DESCRIPTION while no record is held.
  const lined = sheetOf(supperPlan(), 'Supper');
  assert.deepEqual(itemsIn(lined), [[MON, 'Supper', 'line'], [TUE, 'Supper', 'line'], [WED, 'Supper', 'line'], [THU, 'Supper', 'line']]);
  assert.deepEqual(lined.sheet.map(descriptionOf), four('Supper'));
  // A vendor row that holds none beside it: still the line's — the vendor is each day's.
  assert.deepEqual(itemsIn(sheetOf(supperPlan(), 'Supper', [gull(null, null)])).map((r) => r[2]), four('line'));
  // The vendor row's at its grain, as before: every day's, or Tuesday's alone.
  assert.deepEqual(itemsIn(sheetOf(supperPlan(), null, [gull(null, 'Grilled fish')])).map((r) => [r[1], r[2]]), four(['Grilled fish', 'vendor']));
  assert.deepEqual(itemsIn(sheetOf(supperPlan(), null, [gull(supperAt(TUE), 'Grilled fish')])).map((r) => [r[1], r[2]]), [[null, null], ['Grilled fish', 'vendor'], [null, null], [null, null]]);
  // Kept nowhere: null, and nowhere.
  assert.deepEqual(itemsIn(sheetOf(supperPlan(), null)).map((r) => [r[1], r[2]]), four([null, null]));
  // Both: the database holds them never both — thrown by name, neither chosen; on the every-day row or a day's own.
  for (const v of [gull(null, 'Grilled fish'), gull(supperAt(TUE), 'Grilled fish')]) {
    assert.match(thrown(() => sheetOf(supperPlan(), 'Supper', [v])), /^ledger: line line:supper-line:\S+ keeps its own ITEMS and its vendor row holds ITEMS too — the database holds them never both \(20261201120000_items_01_line_items\); neither is chosen$/);
  }
  // A line the read does not hold: thrown by name.
  assert.match(thrown(() => sheetOf(supperPlan(), 'Supper', [], AHEAD, { lineItems: new Map() })), /^ledger: line line:supper-line:\S+ is of line supper-line, whose own ITEMS were not read$/);
  // A plan with no line of its own keeps no line ITEMS: its vendor row's, as before.
  const bare = supperPlan({ steps: [], budgetAmount: 12, coaCode: '6150' });
  assert.deepEqual(itemsIn(sheetOf(bare, null, [gull(null, 'Grilled fish', null)])).map((r) => [r[1], r[2]]), four(['Grilled fish', 'vendor']));
  // In the source: read once for the row, the vendor row's by the rule that stood; the row says where.
  const rules = code(LEDGER_RULES);
  assert.equal(count(rules, 'const items = itemsOf(l.vendor, kind, id, instant, key);'), 1);
  assert.equal(count(rules, 'const plannedItemsOf = ('), 1);
  assert.equal(count(rules, 'plannedItemsOf('), 1, 'read by itemsOf alone');
  assert.match(rules, /note: null,\n\s*plannedItems: items\.plannedItems,\n\s*itemsAt: items\.itemsAt,\n\s*notes: null,/);
  assert.match(rules, /export type LedgerItemsAt = 'line' \| 'vendor' \| null;/);
});

// ── PART 2 · I3 THE CELL — A DAY OF A REPEATING PLAN ─────────────────────────

test('P2-I3 the cell on a day of a repeating plan: ITEMS kept nowhere, on a plan with a line, are the line’s — the cell opens and asks this day only (the split with the line’s { items }) or this day and every day after (the split; on the first day the line PATCH); a line that keeps them, the same; refused in the planned-items rule’s words before any answer; a row whose ITEMS sit with its vendor, as before; a plan with no line, as before', () => {
  const nowhere = sheetOf(supperPlan(), null);
  const tue = rowOn(nowhere, TUE);
  const mon = rowOn(nowhere, MON);
  const opens = (s: Sheet, r: { row: LedgerSheetRow; plan: LedgerEditingPlan }) => cellOpens('description', r.row, s.recording[r.row.key], r.plan).refusal;
  assert.deepEqual([itemsOnLine(tue.row, tue.plan), opens(nowhere, tue)], [true, null], 'it opens');
  // Tuesday: two answers — each the split, the line's { items } on it.
  assert.deepEqual(dayCellAsk(tue.row, tue.plan, 'description', '  Supper  '), {
    ok: true, question: CHANGE_DAY_QUESTION('Harbor Diner', TUE, 'Harbor Diner'),
    answers: [{ reach: 'day', words: CHANGE_DAY_WORDS, write: splitOf(TUE, 'day', lineWrite('Supper')) }, { reach: 'after', words: REMOVE_DAYS_AFTER_WORDS, write: splitOf(TUE, 'after', lineWrite('Supper')) }],
  });
  // Monday, the plan's first day: every day after is the whole plan — the line PATCH (wholeOf); this day only, the split.
  assert.deepEqual(dayCellAsk(mon.row, mon.plan, 'description', 'Supper'), {
    ok: true, question: CHANGE_DAY_QUESTION('Harbor Diner', MON, 'Harbor Diner'),
    answers: [{ reach: 'day', words: CHANGE_DAY_WORDS, write: splitOf(MON, 'day', lineWrite('Supper')) }, { reach: 'after', words: REMOVE_DAYS_AFTER_WORDS, write: { to: 'line', lineId: 'supper-line', body: { items: 'Supper' } } }],
  });
  // Blank clears; refused in the planned-items rule's own words, before any answer.
  const said = dayCellAsk(tue.row, tue.plan, 'description', '   ');
  assert.deepEqual(said !== null && said.ok ? said.answers.map((x) => x.write) : null, [splitOf(TUE, 'day', lineWrite(null)), splitOf(TUE, 'after', lineWrite(null))]);
  const tooLong = 'x'.repeat(PLANNED_ITEMS_MAX + 1);
  assert.deepEqual(dayCellAsk(tue.row, tue.plan, 'description', tooLong), { ok: false, words: refusalOf(readPlannedItems(tooLong)).message });
  assert.deepEqual(dayCellAsk(tue.row, tue.plan, 'description', 'Supper\u0007'), { ok: false, words: 'control characters are not planned items' });
  // Handed to the plan cell's write unasked — the frame's error, thrown by name; nothing is written.
  assert.equal(thrown(() => planCellWrite(tue.row, tue.plan, 'description', 'Supper')), 'ledger: ITEMS on a day of the plan "Harbor Diner" are the plan\'s line\'s — they ask which days first (dayCellAsk); no such cell saves');
  // A line that keeps them: printed every day, the cell the same — and with a vendor row holding none beside it.
  for (const s of [sheetOf(supperPlan(), 'Supper'), sheetOf(supperPlan(), 'Supper', [gull(null, null)]), sheetOf(supperPlan(), null, [gull(null, null)])]) {
    const r = rowOn(s, WED);
    assert.equal(opens(s, r), null);
    assert.deepEqual(dayCellAsk(r.row, r.plan, 'description', 'A late supper'), {
      ok: true, question: CHANGE_DAY_QUESTION('Harbor Diner', WED, 'Harbor Diner'),
      answers: [{ reach: 'day', words: CHANGE_DAY_WORDS, write: splitOf(WED, 'day', lineWrite('A late supper')) }, { reach: 'after', words: REMOVE_DAYS_AFTER_WORDS, write: splitOf(WED, 'after', lineWrite('A late supper')) }],
    });
  }
  // ITEMS that sit with the every-day vendor row: as before — refused before any typing, asking nothing, the write thrown by name.
  const everyDay = sheetOf(supperPlan(), null, [gull(null, 'Grilled fish')]);
  const e = rowOn(everyDay, TUE);
  assert.deepEqual([itemsOnLine(e.row, e.plan), opens(everyDay, e), dayCellAsk(e.row, e.plan, 'description', 'Supper')], [false, REPEATING_ROW_WORDS('Harbor Diner'), null]);
  assert.equal(thrown(() => planCellWrite(e.row, e.plan, 'description', 'Supper')), 'ledger: ITEMS on a day of the plan "Harbor Diner" would write its every-day vendor row — no such cell saves');
  // ITEMS that sit with a day's own vendor row: as before — that day's vendor row, at its instant.
  const ownDay = sheetOf(supperPlan(), null, [gull(supperAt(TUE), 'Grilled fish')]);
  const o = rowOn(ownDay, TUE);
  assert.deepEqual([itemsOnLine(o.row, o.plan), opens(ownDay, o), dayCellAsk(o.row, o.plan, 'description', 'Supper')], [false, null, null]);
  assert.deepEqual(planCellWrite(o.row, o.plan, 'description', 'Fish and chips'), { ok: true, write: { to: 'items', address: { kind: 'routine_line', id: 'supper-line', instant: supperAt(TUE) }, vendorId: 'v-gull', items: 'Fish and chips' } });
  // A plan with no line of its own keeps no line ITEMS: as before — no vendor, refused; asking nothing.
  const bare = sheetOf(supperPlan({ steps: [], budgetAmount: 12, coaCode: '6150' }), null);
  const b = rowOn(bare, TUE);
  assert.deepEqual([itemsOnLine(b.row, b.plan), opens(bare, b), dayCellAsk(b.row, b.plan, 'description', 'Supper')], [false, ITEMS_CELL_NO_VENDOR_WORDS, null]);
});

// ── PART 2 · I4 THE RECORD'S ITEMS STAND FIRST; A FIRST RECORD OPENS WITH THE LINE'S ─

test('P2-I4 the record’s ITEMS stand first: a past day’s ITEMS write its first record — the cell opens and asks nothing; a recorded row’s ITEMS are its note; neither is the line’s; a recurring plan’s first record opens with the line’s ITEMS (rowDraftOf), as it opened with the vendor row’s', () => {
  const past = sheetOf(supperPlan(), 'Supper', [], MIDWEEK);
  const mon = rowOn(past, MON);
  const wed = rowOn(past, WED);
  assert.deepEqual([mon.row.went, wed.row.went], [NOT_RECORDED_WORDS, PLANNED_WORD]);
  // Monday is past: ITEMS write its first record — the record's, asking nothing.
  assert.equal(itemsWritesRecord(mon.row, past.recording[mon.row.key]), true);
  assert.equal(cellOpens('description', mon.row, past.recording[mon.row.key], mon.plan).refusal, null);
  assert.equal(dayCellAsk(mon.row, mon.plan, 'description', 'Fish and chips'), null, 'the record’s: nothing asked');
  // Its line's ITEMS print until it is recorded — and its first record opens with them.
  assert.deepEqual([mon.row.plannedItems, mon.row.itemsAt], ['Supper', 'line']);
  assert.equal(rowDraftOf(mon.row, null).note, 'Supper');
  assert.equal(rowDraftOf(rowOn(sheetOf(supperPlan(), null, [gull(null, 'Grilled fish')], MIDWEEK), MON).row, null).note, 'Grilled fish', 'the vendor row’s, as before');
  assert.equal(rowDraftOf(rowOn(sheetOf(supperPlan(), null, [], MIDWEEK), MON).row, null).note, '', 'none: blank');
  // Wednesday is ahead: the line's — asked.
  assert.equal(dayCellAsk(wed.row, wed.plan, 'description', 'Fish and chips')?.ok, true);
  // A recorded row: its ITEMS are its record's note — never the line's.
  const RECORD: LedgerRecordInput = {
    record: { id: 'r-supper', kind: 'routine_line', target_id: 'supper-line', occurrence_at: supperAt(TUE), outcome: 'done', done_at: supperAt(TUE), actual_cents: 1200, rating: null, note: 'Fish and chips', notes: null, what: null, actual_minutes: null }, // RECWHAT-01 (2026-12-05): and its what — none here
    routineId: 'supper', routineName: 'Harbor Diner', zone: ZONE, role: 'place', activity: null, timeOfDay: null, durationMinutes: null,
  };
  const recorded = sheetOf(supperPlan(), 'Supper', [], MIDWEEK, { records: [RECORD] });
  const held = recorded.sheet.find((r) => r.id === 'r-supper') ?? assert.fail('no recorded row');
  const heldPlan = recorded.editing[held.key];
  if (!heldPlan.plan) return assert.fail('the recorded row has no plan');
  assert.deepEqual([itemsOnLine(held, heldPlan), descriptionOf(held), dayCellAsk(held, heldPlan, 'description', 'Supper')], [false, 'Fish and chips', null]);
  assert.equal(rowDraftOf(held, RECORD.record).note, 'Fish and chips');
  // The savers route the record first, as they did.
  assert.ok(code(SAVES).includes("if (isRecordCell(column, recording) || (column === 'description' && itemsWritesRecord(row, recording))) {"));
});

// ── PART 2 · I5 THE CELL — A ONE-OFF ─────────────────────────────────────────

test('P2-I5 a one-off whose line keeps ITEMS: the cell writes the line — its line PATCH, read by the planned-items rule, refused before anything is sent; asking nothing; a one-off whose line keeps none, as before', () => {
  const once = (lineItems: string | null, vendors: readonly LedgerVendorRow[] = []) => sheetOf(supperPlan({ scheduleRrule: ONCE_RULE, endDate: MON }), lineItems, vendors);
  const s = once('Supper');
  assert.deepEqual(itemsIn(s), [[MON, 'Supper', 'line']], 'one day — the line’s');
  const m = rowOn(s, MON);
  assert.deepEqual([m.plan.once, itemsOnLine(m.row, m.plan), cellOpens('description', m.row, s.recording[m.row.key], m.plan).refusal, dayCellAsk(m.row, m.plan, 'description', 'A late supper')], [true, true, null, null]);
  assert.deepEqual(planCellWrite(m.row, m.plan, 'description', ' A late   supper '), { ok: true, write: { to: 'line', lineId: 'supper-line', body: { items: 'A late supper' } } });
  assert.deepEqual(planCellWrite(m.row, m.plan, 'description', ''), { ok: true, write: { to: 'line', lineId: 'supper-line', body: { items: null } } });
  const tooLong = 'x'.repeat(PLANNED_ITEMS_MAX + 1);
  assert.deepEqual(planCellWrite(m.row, m.plan, 'description', tooLong), { ok: false, words: refusalOf(readPlannedItems(tooLong)).message });
  // One whose line keeps none: as before — with no vendor, refused; with one, its vendor row's.
  const none = once(null);
  const n = rowOn(none, MON);
  assert.deepEqual([itemsOnLine(n.row, n.plan), cellOpens('description', n.row, none.recording[n.row.key], n.plan).refusal], [false, ITEMS_CELL_NO_VENDOR_WORDS]);
  const vended = once(null, [gull(null, null)]);
  const v = rowOn(vended, MON);
  assert.deepEqual(planCellWrite(v.row, v.plan, 'description', 'Grilled fish'), { ok: true, write: { to: 'items', address: { kind: 'routine_line', id: 'supper-line', instant: null }, vendorId: 'v-gull', items: 'Grilled fish' } });
});

// ── PART 2 · I6 "+ EXPENSE" ──────────────────────────────────────────────────

/** Harbor Diner, 20:30 to 21:30, daily from Monday — a recurring row. */
const DAILY: ExpenseDraft = { ...EMPTY_EXPENSE, day: MON, time: '20:30', end: '21:30', name: 'Harbor Diner', amount: '12.00', coa: '6150', book: 'P', recurring: 'recurring', frequency: 'FREQ=DAILY' };
const expense = (over: Partial<ExpenseDraft>, now: Date = AHEAD) => expenseInput({ ...DAILY, ...over }, ZONE, now);
const expenseValue = (over: Partial<ExpenseDraft>, now: Date = AHEAD) => {
  const got = expense(over, now);
  if (!got.ok) return assert.fail(`refused on ${got.field}: ${got.message}`);
  return got.value;
};

test('P2-I6 "+ expense": a recurring row’s ITEMS are its line’s — read by the planned-items rule, no VENDOR needed, in the create body’s line; the vendor write carries none; when its first day takes a record, the record’s ITEMS are the typed text, read first in the record’s words; a one-time row exactly as before', () => {
  // Ahead, no VENDOR: the line's.
  const v = expenseValue({ note: '  Supper  ' });
  assert.deepEqual([v.lineItems, v.items, v.note], ['Supper', null, null]);
  assert.deepEqual(oneOffBody(v).lines, [{ activity: 'Harbor Diner', budget_amount: '12.00', coa_code: '6150', items: 'Supper' }]);
  // With a VENDOR too: still the line's — the vendor body carries no items.
  const withGull = expenseValue({ note: 'Supper', vendorName: 'Gull Grill' });
  assert.deepEqual([withGull.lineItems, withGull.items, withGull.vendor], ['Supper', null, { kind: 'new', name: 'Gull Grill' }]);
  assert.deepEqual(vendorBody(withGull, 'supper-line', 'v-gull', null /* VIA-01 (2026-11-30): booked direct — no bookedViaId */), { kind: 'routine_line', id: 'supper-line', instant: withGull.instant, vendorId: 'v-gull' });
  // A charge on a recurring row (no START TIME): the line's too.
  const charge = expenseValue({ time: '', end: '', note: 'Supper' });
  assert.deepEqual([charge.allDay, charge.lineItems, charge.items], [true, 'Supper', null]);
  // None typed: none on the line — its line exactly as before.
  const bare = expenseValue({});
  assert.deepEqual([bare.lineItems, 'items' in oneOffBody(bare).lines[0]], [null, false]);
  // Refused in the planned-items rule's words, before any write.
  const tooLong = 'x'.repeat(PLANNED_ITEMS_MAX + 1);
  assert.deepEqual(expense({ note: tooLong }), { ok: false, field: 'note', message: refusalOf(readPlannedItems(tooLong)).message });
  assert.deepEqual(expense({ note: 'Supper\u0007' }), { ok: false, field: 'note', message: 'control characters are not planned items' });
  // Its first day past: the record's ITEMS are the typed text — and the line's.
  const past = expenseValue({ note: 'Supper' }, MIDWEEK);
  assert.deepEqual([past.ahead, past.note, past.lineItems, past.items], [false, 'Supper', 'Supper', null]);
  assert.equal(recordBody(past, 'supper-line').note, 'Supper');
  assert.deepEqual(oneOffBody(past).lines[0], { activity: 'Harbor Diner', budget_amount: '12.00', coa_code: '6150', items: 'Supper' });
  // ...read first, in the record's own words: nothing is written that its record would refuse.
  assert.deepEqual(expense({ note: 'Supper\u0007' }, MIDWEEK), { ok: false, field: 'note', message: NOTE_CONTROL_WORDS });
  assert.deepEqual(expense({ note: '\u{1F41F}'.repeat(NOTE_MAX / 2 + 1) }, MIDWEEK), { ok: false, field: 'note', message: NOTE_LONG_WORDS }, 'its length the record’s — the line’s rule would take these');
  assert.equal(readPlannedItems('\u{1F41F}'.repeat(NOTE_MAX / 2 + 1)).ok, true);
  // A one-time row, exactly as before: ahead with no VENDOR, refused; with one, the vendor's — its line carries none.
  const oneTime = (over: Partial<ExpenseDraft>) => ({ recurring: ONE_TIME_WORDS, frequency: '', ...over });
  assert.deepEqual(expense(oneTime({ note: 'Supper' })), { ok: false, field: 'note', message: ITEMS_PLANNED_NO_VENDOR_WORDS });
  const once = expenseValue(oneTime({ note: 'Supper', vendorName: 'Gull Grill' }));
  assert.deepEqual([once.items, once.lineItems, 'items' in oneOffBody(once).lines[0], vendorBody(once, 'supper-line', 'v-gull', null /* VIA-01 (2026-11-30): booked direct — no bookedViaId */).items], ['Supper', null, false, 'Supper']);
  const recordedOnce = expenseValue(oneTime({ note: 'Supper' }), MIDWEEK);
  assert.deepEqual([recordedOnce.note, recordedOnce.items, recordedOnce.lineItems], ['Supper', null, null]);
  // In the source: the vendor's reading a one-time row's, the record's where a record is taken, the line's after both.
  const rules = code(LEDGER_RULES);
  inOrder(rules.slice(rules.indexOf('export function expenseInput('), rules.indexOf('export const oneOffBody = ')), [
    "if (note !== '' && (allDay || ahead) && rule === null) {",
    "} else if (!allDay && !ahead) {",
    "const line = note === '' || rule === null ? null : readPlannedItems(note);",
    "if (line !== null && !line.ok) return refuseExpense('note', line.message);",
    'const lineItems = line === null ? null : line.items;',
  ], 'the ITEMS block');
});

// ── PART 2 · I7 WHAT DID NOT MOVE ────────────────────────────────────────────

test('P2-I7 what did not move: the frame asks and saves through the rule as before (LedgerSection’s dayCellAsk line, cellSaves.ts), "+ expense" sends its one create body, the paste writes ITEMS with its vendor — none of them knows the line’s ITEMS; the rule reads itemsOnLine in its three places', () => {
  for (const file of [FORM, SECTION, SAVES, PASTE]) assert.doesNotMatch(code(file), /\blineItems\b|\bitemsOnLine\b|\bitemsAt\b/, `${file} knows nothing of the line’s ITEMS`);
  assert.equal(count(code(FORM), 'await createOneOff(oneOffBody(v));'), 1, '"+ expense": the one create body');
  assert.equal(count(code(FORM), 'const setAnswer = await setVendor(vendorBody(v, line.value.lineId, onStop, viaOnStop));'), 1, 'the one vendor write'); // VIA-01 (2026-11-30): the one vendor write carries the booked via
  assert.equal(count(code(SECTION), 'const day = dayCellAsk(row, editing[row.key], at.column, typed);'), 1, 'the frame asks as it did');
  const rules = code(LEDGER_RULES);
  assert.equal(count(rules, 'export const itemsOnLine = ('), 1);
  assert.equal(count(rules, 'itemsOnLine('), 3, 'read by cellOpens, planCellWrite and dayCellAsk');
  assert.equal(count(rules, 'lineItemsWrite('), 3, 'defined, and read by planCellWrite (a one-off) and dayCellAsk');
  assert.equal(count(rules, 'readonly itemsAt: LedgerItemsAt;'), 1);
});
