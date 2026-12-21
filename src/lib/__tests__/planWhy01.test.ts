/**
 * PLANWHY-01 (Alex, 2026-12-04) — WHY: WHY THE PLACE WAS PICKED, ON THE PLAN'S VENDOR ROW.
 *
 * PART 1 — THE COLUMN AND ITS WRITERS. planned_item_vendors.why (20261204120000_why_01_plan_why): VARCHAR(280), nullable, a CHECK that it is
 * NULL or says something — items' CHECK, word for word. The plan-vendors POST takes why beside items and bookedViaId, the same way
 * (planVendor.ts readPlanWhy, itemsAfter): a text sets it, null or a blank clears it, absent keeps what the row holds; a change of the why
 * alone is answered 'why'; its DELETE clears the row with it; both audits say it. The routines PATCH's split gives the every-day row's why
 * with its vendor, booked via and items; its carry moves a row by id; its book move re-points vendor_id and booked_via_id as it did. The
 * vendor law: ONE pinned shape widened by the one column, clause 1's dated note, clause 3's proof of the new CHECK.
 *
 * PART 2 — THE SHEET, THE FORM, THE PASTE. The ledger's read carries each vendor row's why, and a row — a plan row and a recorded one — reads its
 * own vendor row's at that row's grain. WHY is the sheet's thirty-third column, after BOOKED VIA INSTAGRAM TAG: a TEXT column, filtered, sorted and
 * written to the CSV as NOTES is. Its cell is typed — refused with no vendor on the row and on a day of a repeating plan whose vendor is every
 * day's; open otherwise, on a recorded row too — and writes the vendor row through the plan-vendors POST, null for a blank. "+ expense" has its
 * box, the twenty-fifth, and its ONE vendor write carries it. The paste reads a Why column when the sheet has one. Two rulings are Alex's answers
 * in the session, where the prompt's words could not be built as written: the cell is ONE line, cut at 16rem by the table's own class (every body
 * cell of the sheet is one line); and the paste fills an empty WHY on a stop that stands, where the stop's own vendor is the row's.
 *
 * The pure rules are DRIVEN; the migration, the schema, the routes and the law are read from source with comments stripped (TEST-TRUTH-01) — no
 * database, no request, no clock. Made-up names and lines only ("Harbor Hostel", "Blue Gull Noodles", "closest bowl to the ferry"), 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import tailwindConfig from '../../../tailwind.config';
import { code, comments } from '../sourceText';
import { PLANNED_ITEMS_MAX, PLAN_WHY_MAX, itemsAfter, readPlanWhy, readPlannedItems, writeFor, type HeldVendor } from '../operations/planVendor';
import { BLANK } from '../budget/format';
import { buildRoutineBudgetLines, type RoutinePlanInput } from '../budget/days';
import { buildRoutineOpenLines } from '../budget/openLines';
import type { RoutineWords } from '../budget/planLines';
import { isOnceRRule } from '../operations/rruleHelpers';
import { NOT_RECORDED_WORDS, type StopRecordRow } from '../operations/stopRecord';
import {
  CELL_REACH_WORDS, EMPTY_EXPENSE, EXPENSE_FIELDS, EXPENSE_FIELD_WORDS, EXPENSE_STEPS, LEDGER_COLUMNS, LEDGER_CSV, LEDGER_HEAD_WORDS, LEDGER_TABLE_CLASS, MONEY_COLUMNS, NO_COLUMN_FILTERS, REPEATING_ROW_WORDS,
  TEXT_COLUMNS, TYPED_COLUMNS, VALUE_COLUMNS, WHY_NEEDS_VENDOR_WORDS,
  applyColumnFilters, boxTextOf, cellOpens, cellReachWords, cellTextOf, cellWordsOf, columnKind, expenseInput, headWordOf, isRecordCell, isTypedColumn, ledgerColumnOf, ledgerCsv, ledgerOf, nextOpeningColumn,
  planCellWrite, planMinutesOf, routineClocksOf, routineSchedulesOf, sortKeyOf, sortRows, vendorBody,
  type ExpenseDraft, type LedgerEditingPlan, type LedgerInput, type LedgerPlanRow, type LedgerRecordInput, type LedgerRecording, type LedgerRecordingTaken, type LedgerRow, type LedgerSheetRow, type LedgerVendorRow,
} from '../operations/ledger';
import {
  PASTE_READ_HEADS, PASTE_REQUIRED_HEADS, WHY_CHARGE_STANDS_WORDS, WHY_EVERY_TIME_WORDS, WHY_OTHER_VENDOR_WORDS, WHY_SET_WORDS, kindKeyOf, pasteShown, placePaste, readPaste, vendorNotWrittenWords, whyStandsWords,
  type Paste, type PasteContext, type PasteHead, type PastePick, type PastePlacement, type PasteVendor,
} from '../operations/pasteRows';
import { NOTHING_TO_SAVE_WORDS, PASTE_STEPS, PASTE_STEP_WORDS, pasteOutcomeWords, pasteWritesOf, runPaste, saveWords, type PasteWrite, type PasteWriters } from '../operations/pasteSave';
import { saveCell, type CellVendors } from '../../components/workbench/operations/ledger/cellSaves';

const MIGRATION_DIR = '20261204120000_why_01_plan_why'; // PLANWHY-01 (2026-12-04): the folder keeps the name main merged it under (PR #2046, before this work was named PLANWHY-01) — a production build applies a migration by the name of its folder, so a merged one is never re-named: a re-named folder is a NEW migration, adding a column that is already there. The folder and its file are main’s, byte for byte.
const MIGRATION = `prisma/migrations/${MIGRATION_DIR}/migration.sql`;
const SCHEMA = 'prisma/schema.prisma';
const PV_ROUTE = 'src/app/api/operations/plan-vendors/route.ts';
const ROUTINE_ROUTE = 'src/app/api/operations/routines/[id]/route.ts';
const LAW = 'scripts/assert-tool-registry.ts';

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

const LINE = 'closest bowl to the ferry';

// ── PART 1 · W1 THE MIGRATION ────────────────────────────────────────────────

test('P1-W1 the migration: why VARCHAR(280), nullable, and a CHECK that it is NULL or says something — items’ CHECK, word for word; two statements — no default, no backfill, no index, no key, no trigger touched; the newest migration, after VIA-01’s', () => {
  const dirs = readdirSync(resolve(process.cwd(), 'prisma/migrations')).filter((d) => /^\d{14}_/.test(d)).sort();
  // PINS-01 (2026-12-20): its migration and the one before it, each by its place counted back from the newest — a snapshot of main; read by name
  assert.ok(dirs.includes(MIGRATION_DIR), 'the migration exists');
  assert.equal(dirs[dirs.indexOf(MIGRATION_DIR) - 1], '20261201130000_via_01_booked_via', 'right after VIA-01’s');
  const sql = flat(code(MIGRATION));
  inOrder(sql, [
    'ALTER TABLE "planned_item_vendors" ADD COLUMN "why" VARCHAR(280);',
    'ALTER TABLE "planned_item_vendors" ADD CONSTRAINT "planned_item_vendors_why_not_blank" CHECK ("why" IS NULL OR length(btrim("why")) > 0);',
  ], 'the column and its CHECK');
  // items' column and CHECK, the pattern (TIMESHEET-04a): the same words, the column's name alone differing.
  const itemsSql = flat(code('prisma/migrations/20261127160000_timesheet_04_tag_items_notes/migration.sql'));
  const ITEMS = ['ALTER TABLE "planned_item_vendors" ADD COLUMN "items" VARCHAR(280);', 'ALTER TABLE "planned_item_vendors" ADD CONSTRAINT "planned_item_vendors_items_not_blank" CHECK ("items" IS NULL OR length(btrim("items")) > 0);'];
  for (const statement of ITEMS) {
    assert.ok(itemsSql.includes(statement), statement);
    assert.ok(sql.includes(statement.split('items').join('why')), 'exactly as items’ reads');
  }
  // Nothing else: no default, no backfill, no index, no key, no trigger or function, nothing dropped; the column admits NULL.
  assert.equal(count(sql, ';'), 2, 'two statements');
  assert.doesNotMatch(sql, /\bDEFAULT\b|NOT NULL|INSERT INTO|DELETE FROM|UPDATE "\w+" SET|\bDROP\b|\bINDEX\b|FOREIGN KEY|CREATE (OR REPLACE )?(FUNCTION|TRIGGER)|ADD VALUE/i);
  const header = comments(MIGRATION);
  for (const words of ['WHY: WHY THE PLACE WAS PICKED', 'VARCHAR(280), NULL: none said', 'exactly as items\' CHECK reads', 'a write of why alone does not fire it', 'No default, no backfill, no index', 'AUTHORED, NOT APPLIED to any database', 'scripts/migrate-gate.ts']) {
    assert.ok(header.includes(words), words);
  }
  // ITEMS-01's trigger fires on items and step_id alone — a why write does not fire it.
  assert.ok(flat(code('prisma/migrations/20261201120000_items_01_line_items/migration.sql')).includes('BEFORE INSERT OR UPDATE OF "items", "step_id" ON "planned_item_vendors"'));
});

// ── PART 1 · W2 THE SCHEMA ───────────────────────────────────────────────────

test('P1-W2 the schema holds its lines: 4,848; why stands at :409, after booked_via_id — VarChar(280), nullable — on the line its doc comment’s blank gave up; the model opens at :397 and closes at :420; no line from :410 on moved', () => {
  const schema = code(SCHEMA);
  const lines = linesOf(SCHEMA);
  assert.equal(lines.length, 5056, 'the schema’s length — its lines are cited'); // WORKLOG-01a (2026-12-21): 5,056 — the work log's two models stand after the last model (:4985–:5056), and no other block gained a line (their foreign keys to users are the migration's alone), so no cited line moved; 4,984 until then. HOST-01 (2026-12-18): 4,984 — operations_hosted_events and operations_event_guests stand after the last model (:4919–:4984), and no other block gained a line (their foreign keys to users, operations_routines and operations_routine_steps are the migration's alone), so no cited line moved; 4,918 until then. DAYS-01 (2026-12-07): 4,918 — trip_stop_days stands where trip_stop_places stood, the last model (:4885–:4918), and the three lines it needed in other blocks were renamed in place (users' back-relation :901, the enum's value :3158, operations_ai_usage's back-relation :4256), so no cited line moved; 4,913 until then. PLACES-01 (2026-12-07): 4,913 — trip_stop_places stands after the last model (:4885–:4913), and each line it needed in another block took the nearest blank line below it (users' back-relation :901, the banner after it closing on :908; the enum's value :3158, audit_log's id on :3161; operations_ai_usage's back-relation :4256, its close on :4261), so no cited line moved; 4,884 until then. SUMMARY-01 (2026-12-06): 4,884 — trip_stop_summaries stands after the last model (:4849–:4884), and the three lines it needed in other blocks each took the blank line beside them (users' back-relation :900, its close on :901; the enum's value :3157, its close on :3158; operations_ai_usage's back-relation on :4255), so no cited line moved; 4,848 until then
  assert.equal(lines[396], 'model planned_item_vendors {', ':397 — a line higher');
  assert.match(lines[406], /^\s+items\s+String\?\s+@db\.VarChar\(280\)\s*$/, ':407');
  assert.match(lines[407], /^\s+booked_via_id\s+String\?\s+@db\.Uuid\s*$/, ':408');
  assert.match(lines[408], /^\s+why\s+String\?\s+@db\.VarChar\(280\)\s*$/, ':409 — the field, the last scalar');
  // From :410 on, where it was: the relations, the indexes, the map, the close.
  assert.match(lines[409], /^\s+user\s+users\s+@relation\(fields: \[user_id\], references: \[id\], onDelete: Cascade\)$/, ':410');
  assert.match(lines[414], /^\s+booked_via\s+operations_vendor_directory\?\s+@relation\("planned_booked_via", fields: \[booked_via_id\], references: \[id\], onDelete: Restrict\)$/, ':415');
  assert.match(lines[418], /^\s+@@map\("planned_item_vendors"\)$/, ':419');
  assert.equal(lines[419], '}', ':420');
  assert.equal(lines[420], '', ':421');
  assert.match(lines[3689], /^\s+why\s+String\?\s+@db\.Text$/, ':3690 — another model’s why, where it was');
  assert.equal(lines[4296], 'model operations_vendor_directory {', ':4297 — the registry cites it');
  assert.match(lines[4322], /^\s+@@unique\(\[user_id, entity_id, vendor_name\]\)$/, ':4323');
  // One why in the model, no index on it, no relation.
  const model = schema.slice(schema.indexOf('model planned_item_vendors {'), schema.indexOf('@@map("planned_item_vendors")'));
  assert.equal((model.match(/\bwhy\b/g) ?? []).length, 1);
  assert.deepEqual([...model.matchAll(/@@index\(\[([^\]]+)\]\)/g)].map((m) => m[1]), ['user_id, occurrence_at', 'vendor_id', 'booked_via_id']);
  // Its doc comment gave up its one blank line — and nothing else: nineteen lines, each saying something.
  const doc = comments(SCHEMA).split('\n').slice(377, 396);
  assert.equal(doc.length, 19);
  assert.match(doc[0], /^\/\/\/ VENDOR-01 \(2026-09-29\) — THE VENDOR IS PLANNED/);
  assert.match(doc[18], /^\/\/\/ plan names cannot vanish \(Restrict\); a deleted user's rows go with them\.$/);
  for (const line of doc) assert.match(line, /^\/\/\/ \S/, 'no blank line left in it');
  assert.match(comments(SCHEMA), /PLANWHY-01 \(Alex, 2026-12-04\): WHY — why the place was picked, one line in the person's own words, on the plan's vendor row at that row's own grain; never blank/);
});

// ── PART 1 · W3 THE READ OF A WHY ────────────────────────────────────────────

test('P1-W3 readPlanWhy: absent keeps; null and a blank clear; a text is the one line the row keeps, spaced as items are; a control character, 281 characters and anything that is not text are refused 400 by name', () => {
  assert.equal(PLAN_WHY_MAX, 280);
  assert.equal(PLAN_WHY_MAX, PLANNED_ITEMS_MAX, 'the length of an items line');
  // Kept, cleared.
  assert.deepEqual(readPlanWhy(undefined), { ok: true, said: undefined }, 'the body does not name it — kept');
  assert.deepEqual(readPlanWhy(null), { ok: true, said: null }, 'null clears');
  for (const blank of ['', '   ', ' \n\t ']) assert.deepEqual(readPlanWhy(blank), { ok: true, said: null }, `${JSON.stringify(blank)} clears`);
  // Set — spaced as readPlannedItems spaces items: trimmed, every run of white space one space, so one line.
  assert.deepEqual(readPlanWhy(LINE), { ok: true, said: LINE });
  const typed = `  closest   bowl\n to the\tferry `;
  assert.deepEqual(readPlanWhy(typed), { ok: true, said: LINE });
  assert.deepEqual(readPlannedItems(typed), { ok: true, items: LINE }, 'items, spaced the same way');
  // Refused by name, 400: not text, a control character, past 280 — counted in characters, as items are.
  for (const bad of [7, true, {}, []]) assert.deepEqual(readPlanWhy(bad), { ok: false, status: 400, error: 'bad-why', message: 'why must be text, or null for none' }, JSON.stringify(bad));
  assert.deepEqual(readPlanWhy(`closest bowl\u0000 to the ferry`), { ok: false, status: 400, error: 'bad-why', message: 'control characters are not a why' });
  assert.deepEqual(readPlanWhy('x'.repeat(280)), { ok: true, said: 'x'.repeat(280) }, '280 stand');
  assert.deepEqual(readPlanWhy('x'.repeat(281)), { ok: false, status: 400, error: 'bad-why', message: 'a why is at most 280 characters — this is 281' });
  assert.deepEqual(readPlanWhy('𝒙'.repeat(280)), { ok: true, said: '𝒙'.repeat(280) }, 'a character outside the basic plane counts once');
  assert.equal((readPlanWhy('𝒙'.repeat(281)) as { message: string }).message, 'a why is at most 280 characters — this is 281');
  // What a row holds after a write — itemsAfter's reading, as the booked via reads it.
  assert.equal(itemsAfter(null, LINE), LINE, 'set');
  assert.equal(itemsAfter(LINE, undefined), LINE, 'kept when absent');
  assert.equal(itemsAfter(LINE, null), null, 'cleared');
});

// ── PART 1 · W4 THE POST ─────────────────────────────────────────────────────

const VENDOR = '00000000-0000-4000-8000-0000000000a1';
const OTHER = '00000000-0000-4000-8000-0000000000b2';
const held = (vendorId: string): HeldVendor => ({ id: 'row-1', occurrenceAt: null, vendorId, vendorName: 'Harbor Hostel' });
/** The route's own decision over the rule's writeFor and itemsAfter: what it answers, and the why the row holds after. */
const decide = (existing: HeldVendor | null, now: { items: string | null; via: string | null; why: string | null }, vendorId: string, said: { items?: string | null; via?: string | null; why?: string | null }): readonly [string, string | null] => {
  const write = writeFor(existing, vendorId);
  const itemsNow = existing === null ? null : now.items;
  const viaNow = existing === null ? null : now.via;
  const whyNow = existing === null ? null : now.why;
  const itemsNext = itemsAfter(itemsNow, said.items);
  const viaNext = itemsAfter(viaNow, said.via);
  const whyNext = itemsAfter(whyNow, said.why);
  if (write === 'unchanged' && itemsNext === itemsNow && viaNext === viaNow && whyNext === whyNow) return ['unchanged', whyNow];
  return [write === 'create' ? 'set' : write === 'replace' ? 'replaced' : itemsNext === itemsNow ? viaNext === viaNow ? 'why' : 'via' : 'items', whyNext];
};

test('P1-W4 the POST takes why beside items and bookedViaId, the same way: set, kept when absent, cleared; nothing written when the vendor, the items, the booked via and the why are all unchanged; a change of the why alone is answered "why" — "items" and "via" before it, as they were', () => {
  const src = code(PV_ROUTE);
  const post = handlerOf(src, 'POST');
  inOrder(post, [
    'const body = raw as { kind?: unknown; id?: unknown; instant?: unknown; vendorId?: unknown; items?: unknown; bookedViaId?: unknown; why?: unknown };',
    'const items = readPlannedItems(body.items);',
    'const via = readBookedVia(body.bookedViaId); if (!via.ok) return refused(via);',
    'const why = readPlanWhy(body.why); if (!why.ok) return refused(why);',
    'if (routineRef === null && task === null) return noPlan();',
    'select: { id: true, occurrence_at: true, vendor_id: true, items: true, booked_via_id: true, why: true, vendor: { select: { vendor_name: true } }, booked_via: { select: { vendor_name: true } } },',
    'const whyNow = before === null ? null : before.why;',
    'const whyNext = itemsAfter(whyNow, why.said);',
    "if (write === 'unchanged' && itemsNext === itemsNow && viaNext === viaNow && whyNext === whyNow) {",
    'items: itemsNow, bookedViaId: viaNow, why: whyNow });',
    'await prisma.planned_item_vendors.create({ data: { user_id: user.id, ...addressWhere(address), vendor_id: fits.vendor.id, items: itemsNext, booked_via_id: viaNext, why: whyNext } })',
    'await prisma.planned_item_vendors.update({ where: { id: (existing as HeldVendor).id, user_id: user.id }, data: { vendor_id: fits.vendor.id, items: itemsNext, booked_via_id: viaNext, why: whyNext } });',
    'await writeAuditLog({',
    "write === 'replace' ? 'replaced' : itemsNext === itemsNow ? viaNext === viaNow ? 'why' : 'via' : 'items',",
    'items: itemsNext, bookedViaId: viaNext, why: whyNext },',
  ], 'the POST');
  assert.equal(count(src, 'body.why'), 1, 'read once, by the rule');
  assert.equal(count(src, 'planned_item_vendors.create('), 1, 'its one create');
  assert.equal(count(src, 'planned_item_vendors.update('), 1, 'its one update');
  assert.ok(src.includes('taskAsBudgetReads, vendorFits, writeFor, readBookedVia, viaAllows, readPlanWhy, type Book,'), 'the rule imported on the line that was there');
  // The decision, driven: every case of a row, what it holds and what the body says of the why.
  const none = { items: null, via: null, why: null };
  const cases: ReadonlyArray<readonly [string, HeldVendor | null, { items: string | null; via: string | null; why: string | null }, { items?: string | null; via?: string | null; why?: string | null }, readonly [string, string | null]]> = [
    ['no row, a why said', null, none, { why: LINE }, ['set', LINE]],
    ['no row, nothing said of it', null, none, {}, ['set', null]],
    ['the same vendor, a why set', held(VENDOR), none, { why: LINE }, ['why', LINE]],
    ['the same vendor, the why kept when absent', held(VENDOR), { ...none, why: LINE }, {}, ['unchanged', LINE]],
    ['the same vendor, the same why said', held(VENDOR), { ...none, why: LINE }, { why: LINE }, ['unchanged', LINE]],
    ['the same vendor holding none, none said', held(VENDOR), none, { why: null }, ['unchanged', null]],
    ['the same vendor, the why cleared', held(VENDOR), { ...none, why: LINE }, { why: null }, ['why', null]],
    ['the same vendor, another why', held(VENDOR), { ...none, why: LINE }, { why: 'the one open after the last ferry' }, ['why', 'the one open after the last ferry']],
    ['items and the why both change — answered items', held(VENDOR), { ...none, why: LINE }, { items: 'two bowls', why: null }, ['items', null]],
    ['the booked via and the why both change — answered via', held(VENDOR), { ...none, why: LINE }, { via: OTHER, why: null }, ['via', null]],
    ['items alone change — the why stays', held(VENDOR), { ...none, why: LINE }, { items: 'two bowls' }, ['items', LINE]],
    ['another vendor, nothing said — the row keeps its why', held(OTHER), { ...none, why: LINE }, {}, ['replaced', LINE]],
    ['another vendor, its why cleared', held(OTHER), { ...none, why: LINE }, { why: null }, ['replaced', null]],
  ];
  for (const [what, existing, now, said, expected] of cases) assert.deepEqual(decide(existing, now, VENDOR, said), expected, what);
  // The cited lines held: the route keeps its length, its POST at :78 and its DELETE at :223.
  const lines = linesOf(PV_ROUTE);
  assert.equal(lines.length, 297);
  assert.match(lines[77], /^export async function POST\(request: NextRequest\) \{/);
  assert.match(lines[222], /^export async function DELETE\(request: NextRequest\) \{/);
  // The grain's 409, ITEMS-01's and the taken one stand.
  inOrder(src.slice(src.indexOf('function answerFailure(')), ['if (isGrainRefusal(error)) {', 'if (isLineItemsRefusal(error)) {', "error.code === 'P2002'", 'return failClosedResponse(stage, message, error);'], 'the races');
});

// ── PART 1 · W5 THE DELETE AND THE TWO AUDITS ────────────────────────────────

test('P1-W5 the DELETE clears the row — its why goes with it — and its audit says so; the POST’s audit says the why before → after, and a change of the why alone is said as one', () => {
  const src = code(PV_ROUTE);
  const del = handlerOf(src, 'DELETE');
  inOrder(del, [
    'include: { vendor: { select: { vendor_name: true } }, booked_via: { select: { vendor_name: true } } },',
    'const { vendor, booked_via, ...before } = row;',
    'await prisma.planned_item_vendors.delete({ where: { id: row.id, user_id: user.id } });',
    'payload: { before, after: null, metadata: { address: addressMeta(address), vendor_name: vendor.vendor_name, booked_via: { before: booked_via === null ? null : { id: before.booked_via_id, vendor_name: booked_via.vendor_name }, after: null }, why: { before: before.why, after: null } } },',
  ], 'the DELETE');
  assert.doesNotMatch(del, /readPlanWhy|whyNext|whyNow|body\.why/, 'it reads no why of a body — the row’s own goes with it');
  const post = handlerOf(src, 'POST');
  inOrder(post, [
    "description: write === 'unchanged' ? itemsNext === itemsNow ? viaNext === viaNow ? `${whyNext === null ? 'Cleared' : 'Set'} the why of a plan at \"${fits.vendor.vendor_name}\"` : `${viaNext === null ? 'Cleared' : 'Set'} the booked via of a plan at \"${fits.vendor.vendor_name}\"` : `${itemsNext === null ? 'Cleared' : 'Set'} the planned items of a plan at \"${fits.vendor.vendor_name}\"` : `Set the vendor of a plan to \"${fits.vendor.vendor_name}\"` },",
    'before,',
    'after,',
    'booked_via: { before: viaNow === null ? null : { id: viaNow, vendor_name: viaNameNow }, after: viaNext === null ? null : { id: viaNext, vendor_name: viaNameNext } }, why: { before: whyNow, after: whyNext } },',
  ], 'the POST’s audit');
  assert.equal(count(src, "'operations_plan_vendor_set'"), 1);
  assert.equal(count(src, "'operations_plan_vendor_cleared'"), 1);
});

// ── PART 1 · W6 THE SPLIT ────────────────────────────────────────────────────

test('P1-W6 the split: its give copies the every-day row’s why beside its vendor_id, booked_via_id and items — the every-day row read whole; its carry moves a day’s own row by id, its why with it; the book move’s read and re-point name no why', () => {
  const route = code(ROUTINE_ROUTE);
  const tx = route.slice(route.indexOf('const split = () => prisma.$transaction('), route.indexOf('let carried: Awaited<ReturnType<typeof split>>;'));
  inOrder(tx, [
    'const everyDay = await tx.planned_item_vendors.findMany({ where: { user_id: user.id, OR: activeOr, occurrence_at: null } });',
    'const after = await tx.planned_item_vendors.update({ where: { id: v.id }, data: { routine_id: v.routine_id === null ? null : created.id, step_id: v.step_id === null ? null : lineOf(v.step_id), occurrence_at: carryOf(v.occurrence_at as Date) } });',
    'const row = await tx.planned_item_vendors.create({ data: { user_id: user.id, routine_id: e.routine_id === null ? null : created.id, step_id: e.step_id === null ? null : lineOf(e.step_id), occurrence_at: givenAt, vendor_id: e.vendor_id, booked_via_id: e.booked_via_id, items: e.items, why: e.why } });',
  ], 'the split');
  // The whole route names the why there and nowhere else: the give's key and its value.
  assert.equal((route.match(/\bwhy\b/g) ?? []).length, 2, '`why: e.why` — once');
  // The book move: its read and its re-point as they were — a why stays on its row.
  assert.equal(count(route, 'select: { id: true, routine_id: true, step_id: true, occurrence_at: true, items: true, vendor_id: true, vendor: { select: { id: true, vendor_name: true, instagram_tag: true } }, booked_via_id: true, booked_via: { select: { id: true, vendor_name: true, instagram_tag: true } } },'), 1, 'the move’s read');
  assert.equal(count(route, 'const after = await tx.planned_item_vendors.update({ where: { id: p.id }, data: { vendor_id: to.vendor, booked_via_id: to.via } });'), 1, 'the move’s re-point');
  const lines = linesOf(ROUTINE_ROUTE);
  assert.equal(lines.length, 1007, 'the route’s length — its lines are cited');
  assert.match(lines[187], /^export async function PATCH\(/, ':188');
  assert.match(lines[944], /^export async function DELETE\(/, ':945');
});

// ── PART 1 · W7 THE VENDOR LAW ───────────────────────────────────────────────

test('P1-W7 the vendor law, in place (11,254 lines): the split’s give pinned to its new shape — once in the route, widened by why alone; the re-point’s shape as it was; clause 1’s dated PLANWHY-01 note; clause 3 proves the new migration’s CHECK — and each check, run over a broken source, fails', () => {
  const lawLines = code(LAW).split('\n');
  assert.equal(lawLines.length - 1, 11254, 'the law keeps its 11,254 lines');
  const shapeLine = lawLines.find((l) => l.startsWith('const PV_REKEY_WRITE = /'));
  if (shapeLine === undefined) return assert.fail('the shapes’ line');
  const shapeOf = (name: string): RegExp => { const head = `const ${name} = /`; const from = shapeLine.indexOf(head) + head.length; return new RegExp(shapeLine.slice(from, shapeLine.indexOf('/;', from))); };
  const GIVE = shapeOf('PV_SPLIT_GIVE');
  const MOVE_WRITE = shapeOf('PV_MOVE_WRITE');
  const CARRY = shapeOf('PV_SPLIT_CARRY');
  assert.equal(GIVE.source, String.raw`\.planned_item_vendors\.create\(\{ data: \{ user_id: user\.id, routine_id: e\.routine_id === null \? null : created\.id, step_id: e\.step_id === null \? null : lineOf\(e\.step_id\), occurrence_at: givenAt, vendor_id: e\.vendor_id, booked_via_id: e\.booked_via_id, items: e\.items, why: e\.why \} \}\)`);
  assert.equal(MOVE_WRITE.source, String.raw`\.planned_item_vendors\.update\(\{ where: \{ id: p\.id \}, data: \{ vendor_id: to\.vendor, booked_via_id: to\.via \} \}\)`, 'the re-point’s shape, as it was');
  assert.doesNotMatch(CARRY.source, /why/, 'the carry names no column but the plan’s and the instant');
  // Each once in the route as it stands; a give without the column, or with another's, and a re-point that takes it, are no shape of the law's.
  const route = code(ROUTINE_ROUTE);
  const hits = (src: string, re: RegExp): number => (src.match(new RegExp(re.source, 'g')) ?? []).length;
  assert.deepEqual([hits(route, GIVE), hits(route, MOVE_WRITE), hits(route, CARRY)], [1, 1, 1]);
  const GIVE_CALL = 'booked_via_id: e.booked_via_id, items: e.items, why: e.why } });';
  const MOVE_CALL = 'data: { vendor_id: to.vendor, booked_via_id: to.via } });';
  assert.equal(count(route, GIVE_CALL), 1);
  assert.equal(count(route, MOVE_CALL), 1);
  for (const [what, broken, re] of [
    ['the give without the why', route.replace(GIVE_CALL, 'booked_via_id: e.booked_via_id, items: e.items } });'), GIVE],
    ['the give with the items for it', route.replace(GIVE_CALL, 'booked_via_id: e.booked_via_id, items: e.items, why: e.items } });'), GIVE],
    ['the give with a why of its own', route.replace(GIVE_CALL, 'booked_via_id: e.booked_via_id, items: e.items, why: null } });'), GIVE],
    ['the re-point taking the why', route.replace(MOVE_CALL, 'data: { vendor_id: to.vendor, booked_via_id: to.via, why: null } });'), MOVE_WRITE],
  ] as const) assert.equal(hits(broken, re), 0, what);
  // Clause 1's words: the dated note, after VIA-01's; clause 3's words and its proof.
  assert.match(comments(LAW), /its shape unchanged\. PLANWHY-01 \(Alex, 2026-12-04 — his ask; HARD GATE 3\): a vendor row says why the place was picked — its why \(why, one line, never blank\) — so ONE pinned shape widens by that one column and nothing else: the split's give copies the every-day row's why with its vendor_id, booked_via_id and items \(the sixth\)\. The book move's re-point writes vendor_id and booked_via_id as it did — a why stays on its row; the split's carry moves a row by id, its why with it\.\n/);
  assert.match(comments(LAW), /VIA-01: and VIA-01's migration RESTRICT on booked_via_id and its CHECK that it is never the row's vendor_id\. PLANWHY-01: and PLANWHY-01's migration's CHECK that a row's why is NULL or says something, as items' is\.\n/);
  const law = code(LAW);
  assert.ok(law.includes(`const PV_WHY_MIGRATION = '${MIGRATION}';`));
  const CHECK = /ADD CONSTRAINT "planned_item_vendors_why_not_blank" CHECK \("why" IS NULL OR length\(btrim\("why"\)\) > 0\);/;
  assert.ok(law.includes(`else if (!${CHECK.toString()}.test(codeOf(PV_WHY_MIGRATION).replace(/\\s+/g, ' '))) pvFail(`), 'clause 3 proves the CHECK');
  assert.ok(law.includes('if (!existsSync(resolve(ROOT, PV_WHY_MIGRATION))) pvFail('), 'and that the migration is there');
  const sql = code(MIGRATION).replace(/\s+/g, ' ');
  assert.equal(CHECK.test(sql), true, 'the migration holds it');
  assert.equal(CHECK.test(sql.replace(' OR length(btrim("why")) > 0', '')), false, 'a CHECK that lets a blank stand');
  assert.equal(CHECK.test(sql.replace('"planned_item_vendors_why_not_blank"', '"planned_item_vendors_why"')), false, 'a CHECK of another name');
  // The ✔ line names what passed.
  assert.ok(law.includes('given the vendor, booked via (VIA-01), items and why (PLANWHY-01) of the plan’s every-day row, once each — ROW-02)'));
  assert.ok(law.includes("never the row's own vendor — and, PLANWHY-01, a why that is NULL or says something;"));
});

// ═════════════════════════════════════════════════════════════════════════════
// PART 2 — WHY ON THE SHEET, THE FORM AND THE PASTE
// ═════════════════════════════════════════════════════════════════════════════

const ANSWER = 'src/lib/operations/ledgerAnswer.ts';
const RULES = 'src/lib/operations/ledger.ts';
const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';
const FORM = 'src/components/workbench/operations/ledger/ExpenseForm.tsx';
const BOX = 'src/components/workbench/operations/ledger/ColumnBox.tsx';
const SAVES = 'src/components/workbench/operations/ledger/cellSaves.ts';
const WRITES = 'src/components/workbench/operations/ledger/ledgerWrites.ts';
const PASTE_RULE = 'src/lib/operations/pasteRows.ts';
const PASTE_SAVE = 'src/lib/operations/pasteSave.ts';

const ZONE = 'Atlantic/Reykjavik'; // UTC the year round
const MON = '2027-04-05';
const TUE = '2027-04-06';
const WED = '2027-04-07';
/** The clock: the Friday before — every supper ahead. */
const AHEAD = new Date('2027-04-02T12:00:00.000Z');
/** The clock: Wednesday noon — Monday's and Tuesday's suppers past. */
const MIDWEEK = new Date('2027-04-07T12:00:00.000Z');
const NIGHTLY = 'FREQ=DAILY;BYHOUR=19;BYMINUTE=0;BYSECOND=0';
const ONCE = 'FREQ=DAILY;COUNT=1;BYHOUR=19;BYMINUTE=0;BYSECOND=0';
const timeJson = (hhmm: string): string => `1970-01-01T${hhmm}:00.000Z`;
const supperAt = (day: string): string => `${day}T19:00:00.000Z`;
/** Supper — nightly, 19:00 to 20:00, from Monday 2027-04-05, with a line of its own: 12.00 on Meals, an hour. */
const supperPlan = (over: Partial<RoutinePlanInput> = {}): RoutinePlanInput => ({
  id: 'supper', name: 'Supper', scheduleRrule: NIGHTLY, entityId: 'P', entityType: 'personal', timezone: ZONE, startDate: MON, endDate: null, covers: null, removedDays: [],
  budgetAmount: null, coaCode: null, steps: [{ id: 'supper-line', stepOrder: 0, budgetAmount: 12, coaCode: '6150', durationMinutes: 60, timeOfDay: null }],
  startTime: timeJson('19:00'), endTime: timeJson('20:00'), role: 'place', ...over,
});
/** Blue Gull Noodles — the place — on the supper: every night (null) or one night's; with the why handed, or none said (null). */
const noodles = (occurrence: string | null, why: string | null): LedgerVendorRow => ({
  id: `pv-${occurrence ?? 'every'}`, routine_id: null, step_id: 'supper-line', task_id: null, occurrence_at: occurrence === null ? null : new Date(occurrence), items: null,
  vendor: { id: 'v-gull', vendor_name: 'Blue Gull Noodles', entity_id: 'P', instagram_tag: null }, booked_via_id: null, booked_via: null, why,
  routine: null, step: { activity: 'Supper', routine_id: 'supper', routine: { name: 'Supper', timezone: ZONE } }, task: null,
});
type Sheet = ReturnType<typeof ledgerOf>;
/** Monday to Wednesday on the sheet: the plan, its vendor rows, the clock. */
const sheetOf = (plan: RoutinePlanInput, vendors: readonly LedgerVendorRow[] = [], now: Date = AHEAD, over: Partial<LedgerInput> = {}): Sheet => {
  const built = buildRoutineBudgetLines([plan], MON, WED);
  const opened = buildRoutineOpenLines([plan], MON, WED);
  const words: RoutineWords = { name: plan.name, timezone: ZONE, steps: new Map(plan.steps.map((s): [string, { activity: string; timeOfDay: null }] => [s.id, { activity: plan.name, timeOfDay: null }])) };
  return ledgerOf({
    from: MON, to: WED, now, records: [], links: [], hosts: [], lines: built.lines, open: opened.open, notPlaced: [...built.notPlaced, ...opened.notPlaced], // HOST-03 (2026-12-18): the input says its hosted events — none here
    routines: new Map([[plan.id, words]]), roles: new Map([[plan.id, plan.role]]), locations: new Map([[plan.id, null]]), once: new Map([[plan.id, isOnceRRule(plan.scheduleRrule)]]),
    clocks: routineClocksOf([plan]), schedules: routineSchedulesOf([plan]), subAccounts: [], minutes: planMinutesOf([plan]), vendors, places: new Map([[plan.id, null]]),
    lineItems: new Map(plan.steps.map((s): [string, string | null] => [s.id, null])),
    accounts: [{ entityId: 'P', code: '6150', name: 'Meals' }], books: [{ id: 'P', entityType: 'personal' }], ...over,
  });
};
/** The supper's plan row on a night, and its plan entry. */
const nightOf = (s: Sheet, day: string): { readonly row: LedgerPlanRow; readonly plan: LedgerEditingPlan } => {
  const row = s.sheet.find((r): r is LedgerPlanRow => r.id === null && r.day === day) ?? assert.fail(`no plan row on ${day}`);
  const plan = s.editing[row.key];
  if (!plan.plan) return assert.fail(`${row.key} has no plan`);
  return { row, plan };
};
/** Each row's WHY, by night. */
const whyIn = (s: Sheet): (readonly [string, string | null])[] => s.sheet.map((r) => [r.day, r.why] as const);
const thrown = (run: () => unknown): string => { try { run(); } catch (error) { return error instanceof Error ? error.message : String(error); } return assert.fail('it did not throw'); };
/** Tuesday's supper, recorded: went, 11.00. */
const RECORD: LedgerRecordInput = {
  record: { id: 'r-supper', kind: 'routine_line', target_id: 'supper-line', occurrence_at: supperAt(TUE), outcome: 'done', done_at: supperAt(TUE), actual_cents: 1100, rating: null, note: null, notes: null, what: null, actual_minutes: null }, // RECWHAT-01 (2026-12-05): and its what — none here
  routineId: 'supper', routineName: 'Supper', zone: ZONE, role: 'place', activity: null, timeOfDay: null, durationMinutes: null,
};
/** The recorded Tuesday of a sheet, and its two entries. */
const recordedOf = (s: Sheet): { readonly row: LedgerSheetRow; readonly plan: LedgerEditingPlan } => {
  const row = s.sheet.find((r) => r.id === 'r-supper') ?? assert.fail('no recorded row');
  const plan = s.editing[row.key];
  if (!plan.plan) return assert.fail(`${row.key} has no plan`);
  return { row, plan };
};

// ── PART 2 · W1 THE READ AND THE ROW ─────────────────────────────────────────

test('P2-W1 the read and the row: the answer’s vendor rows carry why — the same read, no query added (ledgerAnswer.ts keeps its 197 lines, the registry’s :42 and :43); a row’s WHY is its vendor row’s at the row’s own grain — every night’s, or one night’s alone; null with no vendor row and with none said; a recorded night reads its plan’s why as it reads its plan’s vendor; a vendor row handed without its why is thrown by name', () => {
  const a = code(ANSWER);
  assert.equal(count(a, 'booked_via_id: true, booked_via: { select: { id: true, vendor_name: true, instagram_tag: true } }, why: true,'), 1, 'beside the booked via, in the one read');
  assert.equal((a.match(/db\.[a-z_]+\.(findMany|findFirst)\(/g) ?? []).length, 10, 'ten reads — PLANWHY-01 added none; HOST-03 one'); // HOST-03 (2026-12-18): ten — the caller's hosted events joined the answer's reads; 9, 'nine reads, as before — no query added', until then
  const lines = linesOf(ANSWER);
  assert.equal(lines.length, 203); // HOST-03 (2026-12-18): 203 — the hosted events' read in the Promise.all and its rows handed to ledgerOf, below :43; the two lines the registry cites, :42 and :43, unmoved; 197 until then
  assert.match(lines[41], /start_time: true, end_time: true/, ':42');
  assert.match(lines[42], /duration_minutes: true/, ':43');
  assert.match(lines[87], /instagram_tag: true \} \}, why: true,/, ':88');
  const rules = code(RULES);
  assert.equal(count(rules, 'readonly booked_via: LedgerVendorFacts | null; readonly why: string | null };'), 1, 'LedgerVendorRow carries it');
  assert.equal((rules.match(/readonly bookedViaTag: string \| null;\s+readonly why: string \| null;/g) ?? []).length, 2, 'both row types, after bookedViaTag');
  // Every night's vendor row says why: every night's row says it.
  const every = sheetOf(supperPlan(), [noodles(null, LINE)]);
  assert.deepEqual(whyIn(every), [MON, TUE, WED].map((d) => [d, LINE]));
  // Tuesday's own vendor row: Tuesday alone — no vendor row holds the other two nights.
  const tueOwn = sheetOf(supperPlan(), [noodles(supperAt(TUE), LINE)]);
  assert.deepEqual(whyIn(tueOwn), [[MON, null], [TUE, LINE], [WED, null]]);
  assert.deepEqual(tueOwn.sheet.map((r) => r.vendor), [null, 'Blue Gull Noodles', null]);
  // None said, and no vendor row at all: null — never a blank text.
  assert.deepEqual(whyIn(sheetOf(supperPlan(), [noodles(null, null)])), [MON, TUE, WED].map((d) => [d, null]));
  assert.deepEqual(whyIn(sheetOf(supperPlan())), [MON, TUE, WED].map((d) => [d, null]));
  // The cell and the CSV field: the line as it is; "—" and an empty field for none.
  const g = nightOf(every, TUE).row;
  const d = nightOf(sheetOf(supperPlan(), [noodles(null, null)]), TUE).row;
  assert.deepEqual([cellWordsOf(g, 'why'), LEDGER_CSV.why(g), cellWordsOf(d, 'why'), LEDGER_CSV.why(d)], [LINE, LINE, BLANK, '']);
  // A recorded night reads its plan's why — its line's vendor row's, at the record's instant — as it reads its plan's vendor.
  const heldOwn = recordedOf(sheetOf(supperPlan(), [noodles(supperAt(TUE), LINE)], MIDWEEK, { records: [RECORD] })).row;
  assert.deepEqual([heldOwn.id, heldOwn.vendor, heldOwn.why], ['r-supper', 'Blue Gull Noodles', LINE]);
  const heldEvery = recordedOf(sheetOf(supperPlan(), [noodles(null, LINE)], MIDWEEK, { records: [RECORD] })).row;
  assert.deepEqual([heldEvery.vendor, heldEvery.why], ['Blue Gull Noodles', LINE]);
  const heldBare = recordedOf(sheetOf(supperPlan(), [], MIDWEEK, { records: [RECORD] })).row;
  assert.deepEqual([heldBare.vendor, heldBare.why], [null, null], 'no vendor row: none');
  // Thrown by name, never a blank: a vendor row read without its why.
  const unread = Object.fromEntries(Object.entries(noodles(null, LINE)).filter(([k]) => k !== 'why')) as unknown as LedgerVendorRow;
  assert.match(thrown(() => sheetOf(supperPlan(), [unread])), /^ledger: line \S+ holds a vendor for every occurrence, whose why the plan-vendor rows do not hold — a why is a text or null, never guessed$/);
});

// ── PART 2 · W2 THE THIRTY-THREE COLUMNS ─────────────────────────────────────

test('P2-W2 the thirty-three columns: WHY after BOOKED VIA INSTAGRAM TAG and before WENT, in the sheet’s word; a TEXT column — NOTES’ contains-text filter; its cell words, text, sort and CSV field as NOTES stand, in the column’s own place; the TOTAL’s label spans it by itself', () => {
  assert.equal(LEDGER_COLUMNS.length, 38); // RECWHAT-01 (2026-12-05): thirty-four — WHAT after NOTES; 33 until then // HOST-03 (2026-12-18): thirty-eight — HOST · SPOTS · RSVP BY · INVITE after WHY; 34 until then
  const at = LEDGER_COLUMNS.indexOf('why');
  assert.deepEqual(LEDGER_COLUMNS.slice(at - 1, at + 2), ['what', 'why', 'notes']); // HOST-03 (2026-12-18): HOST follows WHY — 'went' until then // SHEETGROUPS-01 (2026-12-21): WHY stands in Experience — after WHAT, before NOTES; ['bookedViaTag', 'why', 'host'] until then
  assert.deepEqual(LEDGER_HEAD_WORDS.slice(at - 1, at + 2), ['Description', 'Purpose', 'Reflection']); // HOST-03 (2026-12-18): HOST follows WHY — 'WENT' until then · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETGROUPS-01 (2026-12-21): WHY stands in Experience — after WHAT, before NOTES; ['Platform Instagram', 'Purpose', 'Access Type'] until then
  assert.equal(headWordOf('why'), 'Purpose'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(LEDGER_COLUMNS.map(headWordOf), [...LEDGER_HEAD_WORDS]);
  assert.equal(new Set(LEDGER_HEAD_WORDS).size, 38, 'no head word twice'); // RECWHAT-01 (2026-12-05): thirty-four — WHAT after NOTES; 33 until then // HOST-03 (2026-12-18): thirty-eight — 34 until then
  // A TEXT column, between ITEMS' and NOTES' — never a VALUE or a MONEY one.
  assert.deepEqual([...TEXT_COLUMNS], ['description', 'why', 'invite', 'notes', 'what']); // RECWHAT-01 (2026-12-05): WHAT is a TEXT column after NOTES — three until then // HOST-03 (2026-12-18): INVITE is a TEXT column after WHY — four until then
  assert.equal(columnKind('why'), 'text');
  assert.equal((VALUE_COLUMNS as readonly string[]).includes('why'), false);
  assert.equal((MONEY_COLUMNS as readonly string[]).includes('why'), false);
  assert.deepEqual([NO_COLUMN_FILTERS.why, Object.keys(NO_COLUMN_FILTERS).length], [NO_COLUMN_FILTERS.notes, 38], 'its filter is NOTES’ — a contains-text, off at first'); // RECWHAT-01 (2026-12-05): thirty-four filters — WHAT's, a contains-text too; 33 until then // HOST-03 (2026-12-18): thirty-eight filters — a hosted event's four; 34 until then
  const col = ledgerColumnOf('why');
  if (col.kind !== 'text') return assert.fail(`Purpose is a ${col.kind} column`); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  const g = nightOf(sheetOf(supperPlan(), [noodles(null, LINE)]), TUE).row;
  const d = nightOf(sheetOf(supperPlan(), [noodles(null, null)]), TUE).row;
  assert.deepEqual([col.label, col.words(g), col.text(g), col.csv(g), col.words(d), col.text(d), col.csv(d)], ['Purpose', LINE, LINE, LINE, BLANK, null, '']); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual([cellTextOf(g, 'why'), cellTextOf(d, 'why')], [LINE, null]);
  // The filter: contains-text, case and outer spaces aside — a row with no why passes none.
  const has = (contains: string): (string | null)[] => applyColumnFilters([g, d], { ...NO_COLUMN_FILTERS, why: { contains } }).map((r) => r.why);
  assert.deepEqual([has(' FERRY '), has('bowl to'), has('harbor'), has('')], [[LINE], [LINE], [], [LINE, null]]);
  // Sorted by its text, a blank last both ways — as NOTES is.
  assert.deepEqual([sortKeyOf(g, 'why'), sortKeyOf(d, 'why')], [{ kind: 'text', t: LINE }, null]);
  const later = { ...g, key: `${g.key}#later`, why: 'the only kitchen open late' };
  assert.deepEqual(sortRows([d, later, g], { column: 'why', direction: 'asc' }).map((r) => r.why), [LINE, 'the only kitchen open late', null]);
  assert.deepEqual(sortRows([d, g, later], { column: 'why', direction: 'desc' }).map((r) => r.why), ['the only kitchen open late', LINE, null]);
  // The CSV: the head word after BOOKED VIA INSTAGRAM TAG's, the field after its field — bare; empty for none; quoted when it holds a comma.
  const [head, line] = ledgerCsv([g]).split('\r\n');
  assert.deepEqual(head.split(',').slice(at - 1, at + 2), ['Description', 'Purpose', 'Reflection']); // HOST-03 (2026-12-18): HOST's head follows WHY's — 'WENT' until then · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETGROUPS-01 (2026-12-21): WHY stands in Experience — after WHAT, before NOTES — its head between theirs; ['Platform Instagram', 'Purpose', 'Access Type'] until then
  assert.equal(head.split(',').length, 38); // RECWHAT-01 (2026-12-05): thirty-four head words — WHAT after NOTES; 33 until then // HOST-03 (2026-12-18): thirty-eight head words — 34 until then
  assert.deepEqual(line.split(',').slice(at - 1, at + 2), ['', LINE, '']); // HOST-03 (2026-12-18): HOST's field follows WHY's, empty — the row hosts no event; WENT's 'planned' followed it until then
  assert.deepEqual(ledgerCsv([d]).split('\r\n')[1].split(',').slice(at - 1, at + 2), ['', '', '']); // HOST-03 (2026-12-18): HOST's field follows WHY's, empty — 'planned' until then
  assert.ok(ledgerCsv([{ ...g, why: 'by the ferry, open late' }]).endsWith(',"by the ferry, open late",,\r\n'), 'a comma is quoted, as every field is'); // HOST-03 (2026-12-18): four empty fields between WHY's and WENT's — a hosted event's four, none here // SHEETGROUPS-01 (2026-12-21): WHY stands in Experience — after WHAT, before NOTES — NOTES' and STARS' empty fields close the line after it; four empty fields between WHY's and WENT's 'planned' (.includes(',"by the ferry, open late",,,,,planned,')) until then
  // The TOTAL's label spans every column before COA — one more, by itself.
  assert.equal(LEDGER_COLUMNS.indexOf('account'), 24); // HOST-03 (2026-12-18): four more, by itself — a hosted event's four before COA; 22 until then // SHEETGROUPS-01 (2026-12-21): twenty-four — WHY and STARS stand after COA now, in Experience; 26 until then
  assert.equal(count(code(SECTION), '<th scope="row" colSpan={LEDGER_COLUMNS.indexOf(\'account\')}'), 1);
});

// ── PART 2 · W3 THE CELL ────────────────────────────────────────────────────

type Sent = { readonly url: string; readonly method: string; readonly body: unknown };
async function standIn<T>(queue: readonly (readonly [number, unknown])[], run: () => Promise<T>): Promise<{ readonly result: T; readonly sent: readonly Sent[] }> {
  const g = globalThis as unknown as { fetch: unknown };
  const real = g.fetch;
  const sent: Sent[] = [];
  const left = [...queue];
  g.fetch = async (url: string, init?: RequestInit) => {
    sent.push({ url, method: init?.method ?? 'GET', body: init?.body === undefined ? null : JSON.parse(String(init.body)) });
    const next = left.shift();
    if (next === undefined) throw new Error(`no answer queued for ${url}`);
    return new Response(JSON.stringify(next[1]), { status: next[0], headers: { 'content-type': 'application/json' } });
  };
  try {
    const result = await run();
    assert.equal(left.length, 0, 'every queued answer was asked for');
    return { result, sent };
  } finally {
    g.fetch = real;
  }
}

test('P2-W3 the cell: typed, the twenty-sixth — Tab walks into it; refused with no vendor on the row, by name, and on a night of a repeating plan whose vendor is every night’s, as BOOKED VIA is there; open otherwise, on a recorded row too; its box opens with the row’s why; its write is the vendor row’s, at that row’s grain — the vendor unchanged, the why as read, null for a blank — through the plan-vendors POST', async () => {
  assert.equal(TYPED_COLUMNS.length, 31); // RECWHAT-01 (2026-12-05): twenty-seven typed — WHAT after NOTES; 26 until then // HOST-03 (2026-12-18): thirty-one typed — HOST · SPOTS · RSVP BY · INVITE after WHY; 27 until then
  const t = TYPED_COLUMNS.indexOf('why');
  assert.deepEqual(TYPED_COLUMNS.slice(t - 1, t + 2), ['what', 'why', 'notes']); // HOST-03 (2026-12-18): HOST follows WHY among the typed — 'went' until then // SHEETGROUPS-01 (Alex, 2026-12-21, ruling 3A): the typed columns in the groups' order — WHY between WHAT and NOTES; ['bookedViaTag', 'why', 'host'] until then
  assert.deepEqual([isTypedColumn('why'), nextOpeningColumn('what'), nextOpeningColumn('why')], [true, 'why', 'notes']); // HOST-03 (2026-12-18): Tab from WHY walks into HOST, the next typed column — 'went' until then // SHEETGROUPS-01 (Alex, 2026-12-21, ruling 3A): Tab walks into WHY from WHAT, and from WHY into NOTES; nextOpeningColumn('bookedViaTag') → 'why' and WHY → 'host' until then
  assert.equal(WHY_NEEDS_VENDOR_WORDS, 'Purpose is about the place — give the row a Vendor first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  const opens = (s: Sheet, n: { readonly row: LedgerSheetRow; readonly plan: LedgerEditingPlan }): string | null => cellOpens('why', n.row, s.recording[n.row.key], n.plan).refusal;
  // No vendor on the row: refused by name.
  const bare = sheetOf(supperPlan());
  const b = nightOf(bare, TUE);
  assert.equal(opens(bare, b), WHY_NEEDS_VENDOR_WORDS);
  // Every night's vendor row of a repeating plan: one night's WHY would write every night — refused as BOOKED VIA is there.
  const every = sheetOf(supperPlan(), [noodles(null, null)]);
  const e = nightOf(every, TUE);
  assert.deepEqual([opens(every, e), cellOpens('bookedVia', e.row, every.recording[e.row.key], e.plan).refusal], [REPEATING_ROW_WORDS('Supper'), REPEATING_ROW_WORDS('Supper')]);
  // Tuesday's own vendor row: it opens, holding the row's why — '' for none.
  const own = sheetOf(supperPlan(), [noodles(supperAt(TUE), LINE)]);
  const o = nightOf(own, TUE);
  assert.equal(opens(own, o), null);
  const none = nightOf(sheetOf(supperPlan(), [noodles(supperAt(TUE), null)]), TUE);
  assert.deepEqual([boxTextOf(o.row, 'why', o.plan), boxTextOf(none.row, 'why', none.plan)], [LINE, '']);
  assert.equal(cellReachWords('why', o.plan, TUE), CELL_REACH_WORDS);
  // A one-off: its vendor row is its every-occurrence row — it opens, and is written there.
  const once = sheetOf(supperPlan({ scheduleRrule: ONCE, endDate: MON }), [noodles(null, null)]);
  const m = nightOf(once, MON);
  assert.deepEqual([m.plan.once, opens(once, m)], [true, null]);
  // A RECORDED row: WHY is the plan's, as VENDOR is — it opens there too, and is no cell of the record.
  const heldSheet = sheetOf(supperPlan(), [noodles(supperAt(TUE), null)], MIDWEEK, { records: [RECORD] });
  const h = recordedOf(heldSheet);
  assert.deepEqual([h.row.id, opens(heldSheet, h), isRecordCell('why', heldSheet.recording[h.row.key])], ['r-supper', null, false]);
  // …and on a recorded night of a plan whose vendor is every night's, refused as on its plan row.
  const heldEvery = sheetOf(supperPlan(), [noodles(null, null)], MIDWEEK, { records: [RECORD] });
  assert.equal(opens(heldEvery, recordedOf(heldEvery)), REPEATING_ROW_WORDS('Supper'));
  // ITS WRITE: the vendor row's own grain — the address ITEMS' vendor write names — the row's own vendor, and the why as read.
  const tueAt = { kind: 'routine_line', id: 'supper-line', instant: supperAt(TUE) };
  assert.deepEqual(planCellWrite(o.row, o.plan, 'why', '  closest   bowl to the ferry '), { ok: true, write: { to: 'why', address: tueAt, vendorId: 'v-gull', why: LINE } });
  assert.deepEqual(planCellWrite(o.row, o.plan, 'why', '   '), { ok: true, write: { to: 'why', address: tueAt, vendorId: 'v-gull', why: null } }, 'a blank box clears it — null');
  assert.deepEqual(planCellWrite(m.row, m.plan, 'why', LINE), { ok: true, write: { to: 'why', address: { kind: 'routine_line', id: 'supper-line', instant: null }, vendorId: 'v-gull', why: LINE } }, 'a one-off’s every-occurrence row');
  assert.deepEqual(planCellWrite(h.row, h.plan, 'why', LINE), { ok: true, write: { to: 'why', address: tueAt, vendorId: 'v-gull', why: LINE } }, 'a recorded row: the same vendor row');
  // Refused by the rule before anything is sent: 281 characters, a control character; 280 stand.
  assert.deepEqual(planCellWrite(o.row, o.plan, 'why', 'x'.repeat(281)), { ok: false, words: 'a why is at most 280 characters — this is 281' });
  assert.deepEqual(planCellWrite(o.row, o.plan, 'why', 'closest\u0007bowl'), { ok: false, words: 'control characters are not a why' });
  assert.equal(planCellWrite(o.row, o.plan, 'why', 'x'.repeat(280)).ok, true);
  // Thrown by name — the frame's error: the every-night row of a repeating plan; a row with no vendor.
  assert.equal(thrown(() => planCellWrite(e.row, e.plan, 'why', LINE)), 'ledger: Purpose on a day of the plan "Supper" would write its every-day vendor row — no such cell saves'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(thrown(() => planCellWrite(b.row, b.plan, 'why', LINE)), `ledger: Purpose is the vendor's — the row ${b.row.key} has none, and no such cell saves`); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // THE SAVE, over a stand-in fetch: one POST to the plan-vendors route — on a plan row and on a recorded one.
  const POST = '/api/operations/plan-vendors';
  const reading: CellVendors = { kind: 'reading' };
  let run = await standIn([[200, { outcome: 'why' }]], () => saveCell(o.row, own.recording[o.row.key], o.plan, 'why', ' the only kitchen   open late ', reading, AHEAD));
  assert.deepEqual([run.result, ...run.sent], [{ ok: true }, { url: POST, method: 'POST', body: { ...tueAt, vendorId: 'v-gull', why: 'the only kitchen open late' } }]);
  run = await standIn([[200, { outcome: 'why' }]], () => saveCell(h.row, heldSheet.recording[h.row.key], h.plan, 'why', LINE, reading, MIDWEEK));
  assert.deepEqual([run.result, ...run.sent], [{ ok: true }, { url: POST, method: 'POST', body: { ...tueAt, vendorId: 'v-gull', why: LINE } }], 'a recorded row saves it too — nothing of its record is sent');
  // A blank box: cleared with null — the vendor kept.
  run = await standIn([[200, { outcome: 'why' }]], () => saveCell(o.row, own.recording[o.row.key], o.plan, 'why', '', reading, AHEAD));
  assert.deepEqual([run.result, ...run.sent], [{ ok: true }, { url: POST, method: 'POST', body: { ...tueAt, vendorId: 'v-gull', why: null } }]);
  // Refused by the rule: nothing sent. Refused by the route: its words.
  run = await standIn([], () => saveCell(o.row, own.recording[o.row.key], o.plan, 'why', 'x'.repeat(281), reading, AHEAD));
  assert.deepEqual([run.result, run.sent.length], [{ ok: false, words: 'a why is at most 280 characters — this is 281' }, 0]);
  run = await standIn([[400, { error: 'bad-why', message: 'the route’s refusal' }]], () => saveCell(o.row, own.recording[o.row.key], o.plan, 'why', LINE, reading, AHEAD));
  assert.deepEqual(run.result, { ok: false, words: 'the route’s refusal' });
  // The source: the one saver sends it through the one vendor writer, whose body takes the why — a text, null, or no key.
  assert.equal(count(code(SAVES), "case 'why': return savedOf(await setVendor({ ...write.address, vendorId: write.vendorId, why: write.why }));"), 1);
  assert.equal(count(code(WRITES), 'readonly items?: string; readonly bookedViaId?: string | null; readonly why?: string | null }): Promise<WriteAnswer<{ readonly outcome: string }>>'), 1);
  assert.equal(count(code(RULES), "| { readonly to: 'why'; readonly address: PlanVendorAddress; readonly vendorId: string; readonly why: string | null }"), 1);
});

// ── PART 2 · W4 THE CELL, DRAWN ─────────────────────────────────────────────

test('P2-W4 the cell, drawn (Alex’s answer in the session: one line, cut at 16rem): on the vendor’s line after booked-via-tag’s and before went’s, drawn as NOTES’ cell is; no width typed in the section, which keeps its 661 lines; the table’s own class cuts it at 16rem and says it whole in its title — forty-six classes, forty-six rules; every body cell is still ONE line — only the head wraps; its box is a one-line input the rule reads', async () => {
  const s = code(SECTION);
  const lines = linesOf(SECTION);
  assert.equal(lines.length, 671, 'the section’s length — no line above NOTES’ cell moved'); // RECWHAT-01 (2026-12-05): 664 — WHAT's cell and its note after NOTES', and the TOTAL row's blank cell under it; 661 until then // HOST-03 (2026-12-18): 671 — seven lines below :379 (a hosted event's clear asked first in commit, clearCell's branch, boxIn's note); every line to :379 where it stood; 664 until then
  const vendorLine = lines.find((l) => l.includes('data-ledger-cell="vendor"')) ?? assert.fail('no vendor cell');
  assert.deepEqual([...vendorLine.matchAll(/data-ledger-cell="([a-z-]+)"/g)].map((m) => m[1]), ['vendor', 'instagram-tag', 'booked-via', 'booked-via-tag', 'host', 'spots', 'rsvp-by', 'invite']); // HOST-03 (2026-12-18): and a hosted event's four cells on the same line, after WHY's — the line held five cells until then // SHEETGROUPS-01 (2026-12-21): WHY's cell left the vendor's line for Experience's (:398); 'why' after 'booked-via-tag' until then
  const cells = [...s.matchAll(/data-ledger-cell="([a-z-]+)"/g)].map((m) => m[1]);
  assert.deepEqual(cells.slice(cells.indexOf('what'), cells.indexOf('what') + 3), ['what', 'why', 'notes'], 'after what’s, before notes’'); // HOST-03 (2026-12-18): HOST's cell follows WHY's — WENT's until then // SHEETGROUPS-01 (2026-12-21): WHY stands in Experience — after WHAT, before NOTES; slice from 'booked-via-tag', ['booked-via-tag', 'why', 'host'], 'after booked-via-tag’s, before host’s', until then
  // Drawn as NOTES' cell is — the same classes, title, click, box and words, its own field.
  const WHY_CELL = "<td className={`${cell} ${row.why === null ? BLANK_CLASS : 'text-text-muted'}`} data-ledger-cell=\"why\" title={titleOf(row, 'why', row.why ?? undefined)} onClick={(e) => clickCell(e, row, 'why')}>{boxIn(row, 'why') ?? noteCellWords(row.why)}</td>";
  assert.equal(count(s, WHY_CELL), 1);
  assert.equal(count(s, WHY_CELL.split('why').join('notes')), 1, 'NOTES’ cell, word for word, its own field');
  // The notes of the vendor's line are comments to the reader — its cells alone are code (the why cell stands after them).
  assert.match(vendorLine, /tagCellWords\(row\.bookedViaTag\)\}<\/td>\{\s*\}\{\s*\}<td className=/);
  // No width is typed in the section: the sheet's widths are the table class's, typed in the rule file alone.
  assert.doesNotMatch(s, /min-w-\[|max-w-\[|\btruncate\b/);
  // The table's class: WHY's two — a max-width of 16rem and the cut — between the vendor's and NOTES'; five cells cut; forty-six classes, each once.
  const classes = LEDGER_TABLE_CLASS.split(' ');
  assert.deepEqual([classes.length, new Set(classes).size], [53, 53]); // RECWHAT-01 (2026-12-05): forty-eight — WHAT's two after NOTES'; forty-six until then // HOST-03 (2026-12-18): fifty — INVITE's two after WHY's; forty-eight until then // SHEETGROUPS-01 (Alex, 2026-12-21, ruling 2B): fifty-three — the band's three (it never wraps, h-6; the heads at top-6); [50, 50] until then
  const v = classes.indexOf('[&_td[data-ledger-cell=vendor]]:truncate');
  assert.deepEqual(classes.slice(v, v + 7), ['[&_td[data-ledger-cell=vendor]]:truncate', '[&_td[data-ledger-cell=why]]:max-w-[16rem]', '[&_td[data-ledger-cell=why]]:truncate', '[&_td[data-ledger-cell=invite]]:max-w-[16rem]', '[&_td[data-ledger-cell=invite]]:truncate', '[&_td[data-ledger-cell=notes]]:max-w-[14rem]', '[&_td[data-ledger-cell=notes]]:truncate']); // HOST-03 (2026-12-18): INVITE's two stand between WHY's and NOTES' — slice(v, v + 5), WHY's two then NOTES', until then
  assert.deepEqual(classes.filter((c) => c.endsWith(':truncate')), ['sub-account-name', 'description', 'vendor', 'why', 'invite', 'notes', 'what'].map((cell) => `[&_td[data-ledger-cell=${cell}]]:truncate`)); // RECWHAT-01 (2026-12-05): six cells cut — WHAT as NOTES is // HOST-03 (2026-12-18): seven cells cut — INVITE as WHY is
  assert.deepEqual(classes.filter((c) => c.includes('why')), ['[&_td[data-ledger-cell=why]]:max-w-[16rem]', '[&_td[data-ledger-cell=why]]:truncate'], 'nothing else of WHY’s — no minimum width, no wrap, no rule on its head');
  // Compiled with the repo's own Tailwind config: each is a rule; WHY is one line, cut with an ellipsis at 16rem.
  const built = await postcss([tailwindcss({ ...tailwindConfig, content: [{ raw: LEDGER_TABLE_CLASS, extension: 'html' }] })]).process('@tailwind utilities;', { from: undefined });
  const compiled = [...built.css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), body: m[2].replace(/\s+/g, ' ').trim().replace(/;$/, '') }));
  const bodyOf = (selector: string): string => {
    const found = compiled.filter((rule) => rule.selector === selector);
    assert.equal(found.length, 1, `one rule for ${selector}`);
    return found[0].body;
  };
  assert.equal(compiled.length, 53, 'every class compiled to a rule — none is a silent no-op'); // RECWHAT-01 (2026-12-05): forty-eight classes, forty-eight rules — WHAT's two; forty-six until then // HOST-03 (2026-12-18): fifty classes, fifty rules — INVITE's two; forty-eight until then // SHEETGROUPS-01 (Alex, 2026-12-21, ruling 2B): fifty-three classes, fifty-three rules — the band's three; fifty until then
  assert.equal(bodyOf('.\\[\\&_td\\[data-ledger-cell\\=why\\]\\]\\:max-w-\\[16rem\\] td[data-ledger-cell=why]'), 'max-width: 16rem');
  assert.equal(bodyOf('.\\[\\&_td\\[data-ledger-cell\\=why\\]\\]\\:truncate td[data-ledger-cell=why]'), 'overflow: hidden; text-overflow: ellipsis; white-space: nowrap');
  assert.equal(bodyOf('.\\[\\&_td\\[data-ledger-cell\\=notes\\]\\]\\:max-w-\\[14rem\\] td[data-ledger-cell=notes]'), 'max-width: 14rem', 'NOTES’ cut, as it was');
  // The grid's rule stands: a body cell of the sheet is one line — the one rule that lets a cell wrap is the head's.
  assert.deepEqual(compiled.filter((rule) => rule.body === 'white-space: normal').map((rule) => rule.selector), ['.\\[\\&_th\\]\\:whitespace-normal th']);
  assert.equal(bodyOf('.\\[\\&_td\\[data-ledger-cell\\]\\]\\:whitespace-nowrap td[data-ledger-cell]'), 'white-space: nowrap');
  assert.equal(compiled.filter((rule) => /min-width/.test(rule.body)).length, 1, 'one minimum width — the table’s own floor');
  // The rule file says it, dated, in the note above the constant.
  assert.ok(comments(RULES).includes('PLANWHY-01 (Alex, 2026-12-04 — his answer in the session: one line, cut at 16rem): FIVE cells are cut now'));
  // Its box: the one renderer's — a one-line input, no cut of its own: the rule counts the characters and refuses by name.
  const box = code(BOX);
  assert.equal(count(box, "| 'bookedViaTag' | 'why' | 'went' |"), 1);
  const boxLine = linesOf(BOX).find((l) => l.includes("case 'why':")) ?? assert.fail('no WHY box');
  assert.equal(boxLine.trim(), "case 'why': return <input type=\"text\" value={value} onChange={(e) => onChange(e.target.value)} aria-label={EXPENSE_FIELD_WORDS.why} className={box} data-ledger-expense-box=\"why\" {...keys} />;");
});

// ── PART 2 · W5 "+ EXPENSE" ─────────────────────────────────────────────────

test('P2-W5 "+ expense": WHY is the twenty-fifth box, after BOOKED VIA INSTAGRAM TAG’s, in the sheet’s word; read by the cell’s own rule — one line, at most 280 characters, no control character; a WHY with no VENDOR refused before anything is sent; the ONE vendor write the form already sends carries it — nine steps still; on a recurring row it goes with its VENDOR, on its first day', () => {
  assert.equal(EXPENSE_FIELDS.length, 26); // RECWHAT-01 (2026-12-05): twenty-six boxes — WHAT after NOTES; 25 until then
  const f0 = EXPENSE_FIELDS.indexOf('why');
  assert.deepEqual(EXPENSE_FIELDS.slice(f0 - 1, f0 + 2), ['viaTag', 'why', 'stars']);
  assert.deepEqual([EXPENSE_FIELD_WORDS.why, EMPTY_EXPENSE.why], ['Purpose', '']); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual([...EXPENSE_STEPS], ['stop', 'line', 'minutes', 'directory', 'viaDirectory', 'vendor', 'tag', 'viaTag', 'record'], 'nine — the why rides the vendor’s write');
  // Monday's supper, one-time, ahead.
  const SUPPER: ExpenseDraft = { ...EMPTY_EXPENSE, day: MON, time: '19:00', end: '20:00', name: 'Supper', amount: '12.00', coa: '6150', book: 'P' };
  const read = (over: Partial<ExpenseDraft>) => expenseInput({ ...SUPPER, ...over }, ZONE, AHEAD);
  const value = (over: Partial<ExpenseDraft>) => {
    const got = read(over);
    if (!got.ok) return assert.fail(`refused on ${got.field}: ${got.message}`);
    return got.value;
  };
  // Read by the plan-vendors route's own rule: the one line, spaced; a blank box is none; two typed lines are one.
  assert.equal(value({ vendorId: 'v-gull', why: '  closest   bowl to the ferry ' }).why, LINE);
  assert.equal(value({ vendorName: 'Blue Gull Noodles', why: 'closest bowl\nto the ferry' }).why, LINE);
  assert.deepEqual([value({ vendorId: 'v-gull' }).why, value({ vendorId: 'v-gull', why: '   ' }).why, value({}).why], [null, null, null]);
  assert.equal(value({ vendorId: 'v-gull', why: 'x'.repeat(280) }).why, 'x'.repeat(280));
  // Refused by name, before anything is sent: no VENDOR; 281 characters; a control character.
  assert.deepEqual(read({ why: LINE }), { ok: false, field: 'why', message: WHY_NEEDS_VENDOR_WORDS });
  assert.deepEqual(read({ vendorId: 'v-gull', why: 'x'.repeat(281) }), { ok: false, field: 'why', message: 'a why is at most 280 characters — this is 281' });
  assert.deepEqual(read({ vendorId: 'v-gull', why: 'closest\u0007bowl' }), { ok: false, field: 'why', message: 'control characters are not a why' });
  // The ONE vendor write carries it; none said, no key.
  const said = value({ vendorId: 'v-gull', why: LINE });
  assert.deepEqual(vendorBody(said, 'supper-line', 'v-gull', null), { kind: 'routine_line', id: 'supper-line', instant: supperAt(MON), vendorId: 'v-gull', why: LINE });
  assert.equal('why' in vendorBody(value({ vendorId: 'v-gull' }), 'supper-line', 'v-gull', null), false);
  // A recurring row: WHY goes with its VENDOR — the one vendor write, at the first day's instant.
  const nightly = value({ vendorId: 'v-gull', why: LINE, recurring: 'recurring', frequency: 'FREQ=DAILY' });
  assert.equal(nightly.rule !== null, true, 'a recurring row');
  assert.deepEqual(vendorBody(nightly, 'supper-line', 'v-gull', null), { kind: 'routine_line', id: 'supper-line', instant: supperAt(MON), vendorId: 'v-gull', why: LINE });
  // The form: its box after BOOKED VIA INSTAGRAM TAG's, on that line; a case a column, in the sheet's order; the one vendor write, as it was.
  const f = code(FORM);
  assert.equal(count(f, "case 'bookedViaTag': return <ColumnBox column=\"bookedViaTag\" value={draft.viaTag} onChange={set('viaTag')} />; case 'why': return <ColumnBox column=\"why\" value={draft.why} onChange={set('why')} />;"), 1);
  assert.deepEqual([...f.matchAll(/(?:^\s*|; )case '(\w+)':/gm)].map((m) => m[1]).sort(), [...LEDGER_COLUMNS].sort(), 'a case a column, each once'); // SHEETGROUPS-01 (2026-12-21): the blank row draws its cells in LEDGER_COLUMNS' order by its map (ExpenseForm.tsx :286) — the switch's own order, untouched, is not read; [...LEDGER_COLUMNS], 'a case a column, in its order', until then
  assert.equal(count(f, 'await setVendor(vendorBody(v, line.value.lineId, onStop, viaOnStop))'), 1);
  const formLines = linesOf(FORM);
  assert.equal(formLines.length, 308, 'the form’s lines'); // RECWHAT-01 (2026-12-05): 308 — WHAT's box, a case after NOTES'; 307 until then
  assert.match(formLines[77], /^export default function ExpenseRow\(/, 'the registry’s cite — ledger/ExpenseForm.tsx:78 — holds what it cites');
});

// ── PART 2 · W6 THE PASTE READS WHY ─────────────────────────────────────────

const TAB = '\t';
type Typed = Partial<Record<PasteHead, string>>;
const typedLine = (heads: readonly PasteHead[], typed: Typed): string => heads.map((head) => (head in typed ? typed[head] : '')).join(TAB);
const sheetText = (rows: readonly Typed[], heads: readonly PasteHead[] = PASTE_READ_HEADS): string => [heads.join(TAB), ...rows.map((row) => typedLine(heads, row))].join('\n');
const pasteOf = (rows: readonly Typed[], heads: readonly PasteHead[] = PASTE_READ_HEADS): Paste => {
  const read = readPaste(sheetText(rows, heads));
  if (!read.ok) return assert.fail(`refused: ${read.words}`);
  return read.value;
};
/** The sheet as it stood before the column — no Why. */
const SIXTEEN = PASTE_READ_HEADS.filter((head) => head !== 'Why');
const P_ZONE = 'Africa/Nairobi'; // three hours ahead of UTC the year round
const SAT = '2027-06-12';
const SUN = '2027-06-13';
const atP = (day: string, clock: string): string => new Date(`${day}T${clock}:00.000+03:00`).toISOString();
/** Monday morning: the weekend past. */
const P_NOW = new Date('2027-06-14T06:00:00.000Z');
const GULL_V: PasteVendor = { id: 'v-gull', vendor_name: 'Blue Gull Noodles', entity_id: 'P', instagram_tag: null };
/** Sunday's supper — a plan row whose vendor for the day stands: Blue Gull Noodles, no why said. */
const SUPPER_SUN: LedgerPlanRow = {
  id: null, key: `routine_line:line-supper:${atP(SUN, '19:00')}`, address: { kind: 'routine_line', id: 'line-supper', instant: atP(SUN, '19:00') }, match: null, day: SUN, time: '19:00',
  place: null, book: 'Personal', location: null, segments: { entity: 'P', location: null, category: '6150', type: null, code: 'P-6150' }, coa: { account: 'P-6150', name: 'Meals' }, vendor: 'Blue Gull Noodles', instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: 'Supper', rating: null, note: null, plannedItems: null, itemsAt: null, notes: null, what: null, // RECWHAT-01 (2026-12-05): and its what — none here // HOST-03 (2026-12-18): and its hosted event — none here
  cents: 1200, outcome: null, actualCents: null, varianceCents: null, plannedMinutes: 60, loggedMinutes: null, endDay: SUN, recurring: 'recurring', frequency: null, covers: null, allDay: false, went: NOT_RECORDED_WORDS,
};
type Grain = 'occurrence' | 'every';
/** A stop's entry: it takes a record, none held; its vendor slot holds the line — with the vendor planned at that grain, or none. */
const entryOf = (stop: LedgerSheetRow, grain: Grain | null): LedgerRecordingTaken => ({
  takes: true, plannedAt: stop.address.instant, held: null,
  vendor: { kind: 'box', line: { entityId: 'P', code: '6150', day: stop.day, cents: 1200, source: 'routine', label: 'Supper', line: 'Supper', time: '19:00', address: { kind: 'routine_line', id: 'line-supper', instant: stop.address.instant }, vendor: grain === null ? null : { id: 'v-gull', name: 'Blue Gull Noodles', entityId: 'P', grain }, superseded: null } },
});
const contextOf = (stop: LedgerSheetRow | null, entry: LedgerRecording | null, vendors: readonly PasteVendor[] = [GULL_V]): PasteContext => ({
  books: [{ id: 'P', name: 'Home', entityType: 'personal' }], sheet: stop === null ? [] : [stop], recording: stop === null || entry === null ? {} : { [stop.key]: entry },
  charts: { P: [{ id: 'acct-6150', code: '6150', name: 'Meals' }] }, subAccounts: { P: [] }, vendors, zone: P_ZONE, now: P_NOW,
});
const ONE_OFF: PastePick = { kind: 'oneOff', code: '6150' };
const ON_SUPPER: PastePick = { kind: 'plan', plan: 'Supper' };
const placedWith = (paste: Paste, pick: PastePick, context: PasteContext): PastePlacement[] => {
  const picks: Record<string, PastePick> = {};
  for (const row of paste.rows) if (row.kind === 'read') picks[kindKeyOf(row.cells)] = pick;
  return placePaste(paste, picks, context);
};
/** A bowl on Saturday — the place, and why it was picked — recorded at 9.00. */
const BOWL: Typed = { 'Start Date': '6/12/27', 'Start Time': '7:00 PM', Category: 'Meals', Entity: 'Personal', Type: 'Noodle bowl', Vendor: 'Blue Gull Noodles', Why: '  closest   bowl to the ferry ', 'Total (USD)': '9' };
/** Writers that record their calls and hold nothing — ids made up, in the order asked; `refuse` names a writer that answers the route's refusal. */
function recorder(refuse: 'setVendor' | null = null) {
  const calls: (readonly [string, ...unknown[]])[] = [];
  let vendors = 0;
  const writers: PasteWriters = {
    createOneOff: async (body) => { calls.push(['createOneOff', body]); return { ok: true, value: { routineId: 'rt-1' } }; },
    readOneOffLine: async (routineId) => { calls.push(['readOneOffLine', routineId]); return { ok: true, value: { lineId: `line-of-${routineId}` } }; },
    setLineMinutes: async (lineId, minutes) => { calls.push(['setLineMinutes', lineId, minutes]); return { ok: true, value: null }; },
    addVendor: async (entityId, name) => { calls.push(['addVendor', entityId, name]); vendors += 1; return { ok: true, value: { vendorId: `v-new-${vendors}` } }; },
    setVendor: async (body) => { calls.push(['setVendor', body]); return refuse === 'setVendor' ? { ok: false, words: 'the route’s refusal' } : { ok: true, value: { outcome: 'set' } }; },
    setVendorTag: async (vendorId, tag) => { calls.push(['setVendorTag', vendorId, tag]); return { ok: true, value: null }; },
    addSubAccount: async (accountId, name, subCode) => { calls.push(['addSubAccount', accountId, name, subCode]); return { ok: true, value: null }; },
    setRecord: async (body) => { calls.push(['setRecord', body]); return { ok: true }; },
  };
  return { calls, writers };
}

test('P2-W6 the paste reads Why when the sheet has it — never required, and a sheet without it pastes exactly as before; read by the cell’s own rule, refused on its own cell — a Why with no Vendor by name, as a Booked Via is; named whyPicked in this file, where `why` is a refusal’s reason; a new one-off’s why is "+ expense"’s, written in its vendor’s ONE write; LANDS says it, the button counts it, its step is ‘the why’', async () => {
  // The heads: seventeen, Why after Booked Via Instagram Tag; not required; the form's box under it.
  const h0 = PASTE_READ_HEADS.indexOf('Why');
  assert.deepEqual(PASTE_READ_HEADS.slice(h0 - 1, h0 + 2), ['Booked Via Instagram Tag', 'Why', 'Total (USD)']);
  assert.equal(PASTE_READ_HEADS.length, 18); // RECWHAT-01 (2026-12-05) (2/2): eighteen — What after Notes, read when the sheet has it, never required; seventeen until then
  assert.deepEqual([...PASTE_REQUIRED_HEADS], ['Start Date', 'Category', 'Entity', 'Type', 'Vendor']);
  const p = code(PASTE_RULE);
  assert.equal(count(p, "viaTag: 'Booked Via Instagram Tag', why: 'Why', notes: 'Notes',"), 1, 'EXPENSE_HEADS: WHY’s box under the Why column');
  // In this file `why` names a refusal's reason — the pasted cell is whyPicked.
  assert.equal(count(p, "readonly kind: 'refused'; readonly number: number; readonly typed: PasteTyped; readonly head: PasteHead; readonly why: string }"), 1);
  assert.equal(count(p, 'readonly whyPicked: string;'), 1, 'as typed');
  assert.equal(count(p, 'readonly whyPicked: string | null;'), 4, 'as read, on a row’s cells and on the two placements that write — and whyOnStop’s answer');
  assert.deepEqual([...PASTE_STEPS], ['sub-account', 'stop', 'line', 'minutes', 'directory', 'viaDirectory', 'vendor', 'items', 'why', 'tag', 'viaTag', 'record']);
  assert.equal(PASTE_STEP_WORDS.why, 'the why');
  const empty = contextOf(null, null);
  // WITHOUT IT: the same row read under the sixteen heads and under the seventeen with Why blank — one row, one placement, one write, one run.
  const plain: Typed = { ...BOWL, Why: '' };
  const before = pasteOf([plain], SIXTEEN);
  const now = pasteOf([plain]);
  assert.deepEqual(before.rows, now.rows);
  assert.deepEqual([before.unknown, now.unknown], [[], []], 'neither is "not one of the sheet’s columns"');
  const placedBefore = placedWith(before, ONE_OFF, empty);
  assert.deepEqual(placedBefore, placedWith(now, ONE_OFF, empty));
  const plainOne = placedBefore[0];
  if (plainOne.kind !== 'oneOff') return assert.fail(`placed: ${plainOne.kind}`);
  assert.deepEqual([plainOne.whyPicked, plainOne.values.why], [null, null]);
  const plainWrites = pasteWritesOf(before.rows, placedBefore);
  assert.ok(saveWords(plainWrites, []).includes(' · 0 stops given a why · '));
  const plainRun = recorder();
  const plainOutcomes = await runPaste(plainWrites, plainRun.writers, () => undefined, []);
  assert.deepEqual(plainRun.calls.map((c) => c[0]), ['createOneOff', 'readOneOffLine', 'setVendor', 'setRecord'], 'as before: nothing more asked');
  assert.equal('why' in (plainRun.calls[2][1] as object), false);
  assert.deepEqual(plainOutcomes, [{ row: 2, state: 'written', steps: ['stop', 'line', 'vendor', 'record'] }]);
  // WITH IT: read by the plan-vendors route's own rule — the one line, spaced — and placed on a new one-off.
  const paste = pasteOf([BOWL]);
  const row = paste.rows[0];
  if (row.kind !== 'read') return assert.fail(`the row is ${row.kind}`);
  assert.deepEqual([row.typed.whyPicked, row.cells.whyPicked, row.cells.vendor], ['closest bowl to the ferry', LINE, 'Blue Gull Noodles']);
  const placements = placedWith(paste, ONE_OFF, empty);
  const one = placements[0];
  if (one.kind !== 'oneOff') return assert.fail(`placed: ${one.kind}`);
  assert.deepEqual([one.vendor, one.values.why, one.whyPicked], [{ kind: 'own', id: 'v-gull', name: 'Blue Gull Noodles' }, LINE, LINE]);
  const lands = pasteShown(paste, placements)[0].lands;
  assert.equal(WHY_SET_WORDS, 'why: set');
  assert.ok(lands.includes(` · ${WHY_SET_WORDS}`), lands);
  assert.equal(pasteShown(before, placedBefore)[0].lands.includes(WHY_SET_WORDS), false, 'a row with no why says none');
  const writes = pasteWritesOf(paste.rows, placements);
  assert.ok(saveWords(writes, []).includes(' · 1 stop given a why · '), saveWords(writes, []));
  const ran = recorder();
  const outcomes = await runPaste(writes, ran.writers, () => undefined, []);
  assert.deepEqual(ran.calls.map((c) => c[0]), ['createOneOff', 'readOneOffLine', 'setVendor', 'setRecord'], 'ONE vendor write — no call added');
  assert.deepEqual(ran.calls[2], ['setVendor', { kind: 'routine_line', id: 'line-of-rt-1', instant: atP(SAT, '19:00'), vendorId: 'v-gull', why: LINE }]);
  assert.deepEqual(outcomes, [{ row: 2, state: 'written', steps: ['stop', 'line', 'vendor', 'why', 'record'] }]);
  assert.equal(pasteOutcomeWords(outcomes[0]), "written: the one-off stop · the stop's line, read back · the vendor, on the stop · the why · the record");
  // A vendor new to the book: added once, then set with the why.
  const fresh = contextOf(null, null, []);
  const freshPlaced = placedWith(paste, ONE_OFF, fresh);
  const freshRun = recorder();
  const freshOutcomes = await runPaste(pasteWritesOf(paste.rows, freshPlaced), freshRun.writers, () => undefined, []);
  assert.deepEqual(freshRun.calls.filter((c) => c[0] === 'setVendor').map((c) => c[1]), [{ kind: 'routine_line', id: 'line-of-rt-1', instant: atP(SAT, '19:00'), vendorId: 'v-new-1', why: LINE }]);
  assert.deepEqual(freshOutcomes, [{ row: 2, state: 'written', steps: ['stop', 'line', 'directory', 'vendor', 'why', 'record'] }]);
  // Refused on its own cell: a Why with no Vendor, by name — as a Booked Via with no Vendor is; one past 280 characters, in the rule's words.
  const refusedOf = (typed: Typed): [string, string] => {
    const r = pasteOf([typed]).rows[0];
    if (r.kind !== 'refused') return assert.fail(`the row is ${r.kind}`);
    return [r.head, r.why];
  };
  assert.deepEqual(refusedOf({ ...BOWL, Vendor: '' }), ['Why', WHY_NEEDS_VENDOR_WORDS]);
  assert.deepEqual(refusedOf({ ...BOWL, Why: 'x'.repeat(281) }), ['Why', 'a why is at most 280 characters — this is 281']);
  // The save's guards, thrown by name: a why with no vendor to ride; a one-off's why that is not its values'.
  const first = writes[0];
  if (first.kind !== 'oneOff') return assert.fail(`the write is a ${first.kind}`);
  await assert.rejects(runPaste([{ ...first, vendor: { kind: 'none' } }], recorder().writers, () => undefined, []), /pasteSave: row 2 sets a why and writes no vendor — a why rides its vendor's own write/);
  await assert.rejects(runPaste([{ ...first, whyPicked: 'another line' }], recorder().writers, () => undefined, []), /pasteSave: row 2 writes a why its "\+ expense" values do not hold/);
  assert.equal(NOTHING_TO_SAVE_WORDS, 'nothing to save — no placed row has a vendor to plan, a tag to set, planned items to write, a why to set, a record to make or a one-off to add');
});

// ── PART 2 · W7 THE PASTE FILLS EMPTY WHYS ──────────────────────────────────

test('P2-W7 the paste on a stop that stands (Alex’s answer in the session: "fill empty WHYs"): the why is written where the stop holds none — WITH the row’s vendor where the stop plans no vendor; on the stop’s own vendor, named again only to carry it, where that vendor is the row’s and is planned for that day — a recorded stop too; what stands is kept: the same why quiet, another said; a vendor that is not the row’s, one planned every time and a charge’s are said, each in its own words; ONE call, the step ‘the why’', async () => {
  /** A row on Sunday's supper — the place, and why — with no Total (USD): it makes no record. */
  const supper: Typed = { 'Start Date': '6/13/27', Category: 'Meals', Entity: 'Personal', Type: 'Supper', Vendor: 'Blue Gull Noodles', Why: LINE };
  const landOn = (stop: LedgerSheetRow, entry: LedgerRecording, typed: Typed = supper, vendors: readonly PasteVendor[] = [GULL_V]) => {
    const paste = pasteOf([typed]);
    const placements = placedWith(paste, ON_SUPPER, contextOf(stop, entry, vendors));
    const placed = placements[0];
    if (placed.kind !== 'plan') return assert.fail(`placed: ${placed.kind}`);
    return { paste, placements, placed, lands: pasteShown(paste, placements)[0].lands, writes: pasteWritesOf(paste.rows, placements) };
  };
  const whySaid = (said: readonly string[]): string[] => said.filter((words) => words.startsWith('Why'));
  const address = { kind: 'routine_line', id: 'line-supper', instant: atP(SUN, '19:00') };

  // (1) THE FILL: the stop's own vendor is the row's, planned for that day, and holds no why — written on it, the vendor named again only to carry it.
  const fill = landOn(SUPPER_SUN, entryOf(SUPPER_SUN, 'occurrence'));
  assert.deepEqual([fill.placed.vendor, fill.placed.whyPicked, fill.placed.items, fill.placed.record, whySaid(fill.placed.notWritten)], [{ kind: 'standing', id: 'v-gull', name: 'Blue Gull Noodles' }, LINE, null, null, []]);
  assert.ok(fill.lands.includes(` · ${WHY_SET_WORDS}`), fill.lands);
  assert.equal(fill.lands.includes('vendor:'), false, 'a standing vendor says nothing — nothing of the vendor is written');
  assert.deepEqual(fill.writes.map((w) => [w.kind, w.vendor.kind, w.whyPicked, w.items]), [['stop', 'standing', LINE, null]]);
  assert.equal(saveWords(fill.writes, []), 'save 1 row — 0 sub-accounts added to the chart · 0 vendors added to a book · 0 vendors set on a stop · 0 tags set on a vendor · 0 stops given planned items · 1 stop given a why · 0 records · 0 one-offs');
  const ran = recorder();
  assert.deepEqual(await runPaste(fill.writes, ran.writers, () => undefined, []), [{ row: 2, state: 'written', steps: ['why'] }]);
  assert.deepEqual(ran.calls, [['setVendor', { ...address, vendorId: 'v-gull', why: LINE }]], 'ONE call — the stop’s own vendor id and the why');
  // …refused by the route: the step that failed is the why, in the route's words — and the save stops there.
  const refusedRun = recorder('setVendor');
  assert.deepEqual(await runPaste(fill.writes, refusedRun.writers, () => undefined, []), [{ row: 2, state: 'failed', steps: [], step: 'why', words: 'the route’s refusal' }]);

  // (2) WHAT STANDS IS KEPT: the same why is quiet — nothing to write; another is said, and not written.
  const same = landOn({ ...SUPPER_SUN, why: LINE }, entryOf(SUPPER_SUN, 'occurrence'));
  assert.deepEqual([same.placed.vendor, same.placed.whyPicked, whySaid(same.placed.notWritten), same.writes], [{ kind: 'none' }, null, [], []]);
  assert.equal(same.lands.includes(WHY_SET_WORDS), false);
  const other = landOn({ ...SUPPER_SUN, why: 'the only kitchen open late' }, entryOf(SUPPER_SUN, 'occurrence'));
  assert.deepEqual([other.placed.vendor, other.placed.whyPicked, whySaid(other.placed.notWritten), other.writes], [{ kind: 'none' }, null, [whyStandsWords('the only kitchen open late')], []]);
  assert.equal(whyStandsWords('the only kitchen open late'), 'Why — not written: this stop already says "the only kitchen open late" — the paste does not change a why');

  // (3) A vendor that is not the row's: the row's vendor is not written, and its why is about that vendor — said.
  const hostel = landOn(SUPPER_SUN, entryOf(SUPPER_SUN, 'occurrence'), { ...supper, Vendor: 'Harbor Hostel' });
  assert.deepEqual([hostel.placed.vendor, hostel.placed.whyPicked, hostel.placed.notWritten, hostel.writes], [{ kind: 'none' }, null, [vendorNotWrittenWords('Blue Gull Noodles'), WHY_OTHER_VENDOR_WORDS], []]);
  assert.equal(WHY_OTHER_VENDOR_WORDS, "Why — not written: it is about the row's Vendor, which is not written");

  // (4) A vendor planned every time: a why for one day sits with a vendor for that day — said, as planned items are there.
  const everyTime = landOn(SUPPER_SUN, entryOf(SUPPER_SUN, 'every'));
  assert.deepEqual([everyTime.placed.vendor, everyTime.placed.whyPicked, whySaid(everyTime.placed.notWritten), everyTime.writes], [{ kind: 'none' }, null, [WHY_EVERY_TIME_WORDS], []]);
  assert.equal(WHY_EVERY_TIME_WORDS, "Why — not written: this stop's vendor is planned every time — a why for one day sits with a vendor for that day");

  // (5) The stop plans no vendor: the row's is set — and the why is written WITH that vendor's write, the book's own or new to it.
  const bare: LedgerPlanRow = { ...SUPPER_SUN, vendor: null };
  const withOwn = landOn(bare, entryOf(bare, null));
  assert.deepEqual([withOwn.placed.vendor, withOwn.placed.whyPicked, whySaid(withOwn.placed.notWritten)], [{ kind: 'own', id: 'v-gull', name: 'Blue Gull Noodles' }, LINE, []]);
  const ownRun = recorder();
  assert.deepEqual(await runPaste(withOwn.writes, ownRun.writers, () => undefined, []), [{ row: 2, state: 'written', steps: ['vendor', 'why'] }]);
  assert.deepEqual(ownRun.calls, [['setVendor', { ...address, vendorId: 'v-gull', why: LINE }]]);
  assert.ok(saveWords(withOwn.writes, []).includes('1 vendor set on a stop · 0 tags set on a vendor · 0 stops given planned items · 1 stop given a why'));
  const withNew = landOn(bare, entryOf(bare, null), supper, []);
  const newRun = recorder();
  assert.deepEqual(await runPaste(withNew.writes, newRun.writers, () => undefined, []), [{ row: 2, state: 'written', steps: ['directory', 'vendor', 'why'] }]);
  assert.deepEqual(newRun.calls, [['addVendor', 'P', 'Blue Gull Noodles'], ['setVendor', { ...address, vendorId: 'v-new-1', why: LINE }]]);

  // (6) Planned items and a why on the stop's own vendor: ONE call carries both — the steps 'the planned items' and 'the why'.
  const both = landOn(SUPPER_SUN, entryOf(SUPPER_SUN, 'occurrence'), { ...supper, Items: 'the house broth' });
  assert.deepEqual([both.placed.vendor.kind, both.placed.items, both.placed.whyPicked], ['standing', 'the house broth', LINE]);
  const bothRun = recorder();
  assert.deepEqual(await runPaste(both.writes, bothRun.writers, () => undefined, []), [{ row: 2, state: 'written', steps: ['items', 'why'] }]);
  assert.deepEqual(bothRun.calls, [['setVendor', { ...address, vendorId: 'v-gull', why: LINE, items: 'the house broth' }]]);
  assert.equal(pasteOutcomeWords({ row: 2, state: 'written', steps: ['items', 'why'] }), 'written: the planned items · the why');

  // (7) A RECORDED stop takes its why too — it is the plan's, as its vendor is: the record stands, and nothing of it is written.
  const heldRecord: StopRecordRow = { id: 'rec-supper', kind: 'routine_line', target_id: 'line-supper', occurrence_at: atP(SUN, '19:00'), outcome: 'done', done_at: atP(SUN, '19:00'), actual_cents: 1100, rating: null, note: null, notes: null, what: null, actual_minutes: null }; // RECWHAT-01 (2026-12-05): and its what — none here
  const recorded: LedgerRow = {
    id: 'rec-supper', key: SUPPER_SUN.key, address: SUPPER_SUN.address, match: null, day: SUN, time: '19:00', place: null, book: 'Personal', location: null, segments: SUPPER_SUN.segments, coa: SUPPER_SUN.coa,
    vendor: 'Blue Gull Noodles', instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: 'Supper', rating: null, note: null, notes: null, what: null, // RECWHAT-01 (2026-12-05): and its what — none here // HOST-03 (2026-12-18): and its hosted event — none here
    cents: 1200, budgetState: 'matched', outcome: 'done', actualCents: 1100, varianceCents: -100, plannedMinutes: 60, loggedMinutes: null, endDay: SUN, recurring: 'recurring', frequency: null, covers: null,
  };
  const onRecorded = landOn(recorded, { ...entryOf(recorded, 'occurrence'), held: heldRecord });
  assert.deepEqual([onRecorded.placed.happened, onRecorded.placed.vendor, onRecorded.placed.whyPicked, onRecorded.placed.record, onRecorded.placed.notWritten], [{ kind: 'recorded' }, { kind: 'standing', id: 'v-gull', name: 'Blue Gull Noodles' }, LINE, null, []]);
  const recordedRun = recorder();
  assert.deepEqual(await runPaste(onRecorded.writes, recordedRun.writers, () => undefined, []), [{ row: 2, state: 'written', steps: ['why'] }]);
  assert.deepEqual(recordedRun.calls, [['setVendor', { ...address, vendorId: 'v-gull', why: LINE }]]);

  // (8) A CHARGE that stands — an all-day row of the row's own name: with the row's vendor where it plans none; where its vendor stands, said —
  //     a charge takes no record, and its entry hands the paste no vendor row to write on.
  const charge: LedgerPlanRow = { ...SUPPER_SUN, key: `routine_line:line-charge:${atP(SUN, '00:00')}`, address: { kind: 'routine_line', id: 'line-charge', instant: atP(SUN, '00:00') }, time: null, description: 'Hostel night', vendor: 'Harbor Hostel', cents: null, plannedMinutes: null, recurring: 'one-time', allDay: true, went: null };
  const night: Typed = { 'Start Date': '6/13/27', Category: 'Meals', Entity: 'Personal', Type: 'Hostel night', Vendor: 'Harbor Hostel', Why: 'a bunk by the harbor wall' };
  const HOSTEL_V: PasteVendor = { id: 'v-harbor', vendor_name: 'Harbor Hostel', entity_id: 'P', instagram_tag: null };
  const chargeEntry: LedgerRecording = { takes: false, words: 'a charge on its date takes no record' };
  const onChargeOf = (stop: LedgerPlanRow) => {
    const paste = pasteOf([night]);
    const placements = placedWith(paste, ONE_OFF, contextOf(stop, chargeEntry, [GULL_V, HOSTEL_V]));
    const placed = placements[0];
    if (placed.kind !== 'plan') return assert.fail(`placed: ${placed.kind}`);
    return { placed, writes: pasteWritesOf(paste.rows, placements) };
  };
  const stands = onChargeOf(charge);
  assert.deepEqual([stands.placed.standing, stands.placed.vendor, stands.placed.whyPicked, whySaid(stands.placed.notWritten), stands.writes], [true, { kind: 'none' }, null, [WHY_CHARGE_STANDS_WORDS], []]);
  assert.equal(WHY_CHARGE_STANDS_WORDS, "Why — not written: this charge already stands with its vendor — the paste writes a charge's why only with its vendor");
  const plansNone = onChargeOf({ ...charge, vendor: null });
  assert.deepEqual([plansNone.placed.vendor, plansNone.placed.whyPicked, whySaid(plansNone.placed.notWritten)], [{ kind: 'own', id: 'v-harbor', name: 'Harbor Hostel' }, 'a bunk by the harbor wall', []]);
  const chargeRun = recorder();
  assert.deepEqual(await runPaste(plansNone.writes, chargeRun.writers, () => undefined, []), [{ row: 2, state: 'written', steps: ['vendor', 'why'] }]);
  assert.deepEqual(chargeRun.calls, [['setVendor', { kind: 'routine_line', id: 'line-charge', instant: atP(SUN, '00:00'), vendorId: 'v-harbor', why: 'a bunk by the harbor wall' }]]);
  const sameOnCharge = onChargeOf({ ...charge, why: 'a bunk by the harbor wall' });
  assert.deepEqual([sameOnCharge.placed.whyPicked, whySaid(sameOnCharge.placed.notWritten), sameOnCharge.writes], [null, [], []], 'the same why on a charge is quiet');

  // The save's guard, thrown by name: a standing vendor named with nothing to carry.
  const bareStanding: PasteWrite = { kind: 'stop', row: 9, day: SUN, book: { id: 'P', word: 'Personal' }, vendor: { kind: 'standing', id: 'v-gull', name: 'Blue Gull Noodles' }, via: { kind: 'none' }, tag: null, viaTag: null, items: null, whyPicked: null, address: SUPPER_SUN.address, record: null };
  await assert.rejects(runPaste([bareStanding], recorder().writers, () => undefined, []), /pasteSave: row 9 names its stop's standing vendor and writes no planned items and no why — a standing vendor is named only to carry them/);
  // The source: ONE rule decides it (whyOnStop), asked on each of the three standing paths; the why's sentences stand after the booked via's.
  const p = code(PASTE_RULE);
  assert.equal(count(p, 'const whyOnStop = ('), 1);
  assert.equal(count(p, 'whyOnStop(stop, null, cells, vendor, otherVendor)'), 1, 'a charge: no entry to read a vendor row from');
  assert.equal(count(p, 'whyOnStop(stop, entry, cells, vendor, otherVendor)'), 1, 'a recorded stop');
  assert.equal(count(p, 'whyOnStop(stop, entry, cells, plannedItems.vendor, otherVendor)'), 1, 'a stop with no record — on the vendor row its planned items sit on');
  assert.equal(count(p, '...via.said, ...why.said,'), 3);
  const save = code(PASTE_SAVE);
  assert.equal(count(save, "...(write.whyPicked === null ? {} : { why: write.whyPicked }) }));"), 1, 'a stop’s body carries it — the same one write');
  assert.equal(count(save, "if (write.whyPicked !== null) steps.push('why');"), 2, 'the step, on a standing vendor and on one the row sets');
});
