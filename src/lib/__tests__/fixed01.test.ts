/**
 * FIXED-01 (2026-12-10): A STOP'S LOCATION GETS A THIRD CLASS — FIXED, a cost paid wherever its owner is, at home and on the road.
 * The one rule (src/lib/operations/locationClass.ts) holds three keys, their words and their codes; one migration
 * (prisma/migrations/20261210140000_fixed_01_location_fixed) drops the column's CHECK and adds it again, under its own name, holding
 * the three — no row rewritten, no column changed. What reads the rule reads the third with it: the sheet's LOCATION cell, its filter,
 * its group and its account string; the one box "+ expense" and a saved row's cell draw; the paste. The trip pages stay Travel-only:
 * the live reader (src/lib/liveStops.ts) takes travel alone, as it did.
 *   F1 THE RULE · F2 THE MIGRATION · F3 THE SHEET · F4 "+ EXPENSE" AND THE CELL · F5 THE TRIP PAGES · F6 PASTE.
 * Every plan, account, place, amount and day here is made up.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
Object.assign(globalThis, { React }); // F4 draws the LOCATION box — its JSX reads React as a global under tsx (edit01.test.ts's way)
import { code, comments, rejoin } from '../sourceText';
import { BLANK } from '../budget/format';
import { buildRoutineBudgetLines, type RoutinePlanInput } from '../budget/days';
import type { RoutineWords } from '../budget/planLines';
import { isOnceRRule } from '../operations/rruleHelpers';
import {
  LOCATION_CHOICE_WORDS, LOCATION_CLASSES, LOCATION_CODES, LOCATION_NOT_TEXT_WORDS, LOCATION_WORDS, isLocationClass, locationClassOf, locationUnknownWords, readLocationClass, type LocationClass,
} from '../operations/locationClass';
import {
  BOOK_WORDS, EMPTY_EXPENSE, LEDGER_CSV, LOCATION_CLASSES as SHEET_LOCATION_CLASSES, LOCATION_WORDS as SHEET_LOCATION_WORDS, NO_COLUMN_FILTERS, NO_LOCATION_WORDS,
  applyColumnFilters, boxTextOf, cellWordsOf, columnValues, expenseInput, ledgerOf, ledgerSummary, oneOffBody, planCellWrite, planMinutesOf, routineClocksOf, routineSchedulesOf, sortRows,
  type ExpenseDraft, type LedgerEditingPlan, type LedgerInput, type LedgerSheetRow, type LedgerSubAccount,
} from '../operations/ledger';
import { PASTE_READ_HEADS, readPaste, type PasteHead, type PasteRow } from '../operations/pasteRows';
import { livePasses, liveStopsOf } from '../liveStops';
import ColumnBox from '../../components/workbench/operations/ledger/ColumnBox';
import { BEFORE, TRIP, TYPED, liveOf, readAtOf, sheetOf, type Plan } from './liveStopFixture';

const RULE = 'src/lib/operations/locationClass.ts';
const MIGRATIONS = 'prisma/migrations';
const FIXED_DIR = '20261210140000_fixed_01_location_fixed';
const MIGRATION = `${MIGRATIONS}/${FIXED_DIR}/migration.sql`;
/** COALEVELS-01's migration — it put the CHECK on the column, holding two keys; it has run and is never edited. */
const COA_LEVELS = `${MIGRATIONS}/20261127230000_coa_levels_01_sub_accounts_location/migration.sql`;
const SCHEMA = 'prisma/schema.prisma';
const COLUMN_BOX = 'src/components/workbench/operations/ledger/ColumnBox.tsx';
const PASTE_RULES = 'src/lib/operations/pasteRows.ts';
const LIVE_READER = 'src/lib/liveStops.ts';

const flat = (s: string): string => s.replace(/\s+/g, ' ').trim();
const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');

// ── F1 · THE RULE ─────────────────────────────────────────────────────────────

test('F1 the rule: three classes — travel, homebase and fixed — their words, their codes and the choice built from them; fixed is read by its key or its word in any case, trimmed; its code and a near word are refused in words that name them; a stored fixed is itself; the sheet reads the rule’s own lists', () => {
  assert.deepEqual([...LOCATION_CLASSES], ['travel', 'homebase', 'fixed']);
  assert.deepEqual(LOCATION_WORDS, { travel: 'Travel', homebase: 'Homebase', fixed: 'Fixed' });
  assert.deepEqual(LOCATION_CODES, { travel: 'TRV', homebase: 'HOM', fixed: 'FIX' });
  assert.equal(LOCATION_CHOICE_WORDS, 'Travel or Homebase or Fixed');
  assert.equal(LOCATION_NOT_TEXT_WORDS, 'Location is Travel or Homebase or Fixed, or left out');
  // Fixed: by its key or its word, in any case, trimmed.
  for (const typed of ['fixed', 'Fixed', ' FIXED ', '\tfIxEd\n']) assert.deepEqual(readLocationClass(typed), { ok: true, value: 'fixed' }, JSON.stringify(typed));
  // The two read as they did; only spaces are none.
  assert.deepEqual(['Travel', 'homebase', '  '].map(readLocationClass), [{ ok: true, value: 'travel' }, { ok: true, value: 'homebase' }, { ok: true, value: null }]);
  // A word the rule does not know is still refused, in words that name it: a class's code is not its word, and a near word is not it.
  for (const typed of ['FIX', 'fix', 'fixd', 'fixed cost', 'abroad']) {
    assert.deepEqual(readLocationClass(` ${typed} `), { ok: false, words: `Location ${JSON.stringify(typed)} is not one this app knows — Travel or Homebase or Fixed` }, typed);
  }
  assert.equal(locationUnknownWords('fixd'), 'Location "fixd" is not one this app knows — Travel or Homebase or Fixed');
  // A stored one: fixed is itself; its word or its code stored is thrown by name — the column is CHECKed.
  assert.equal(locationClassOf('fixed', 'routine f1'), 'fixed');
  assert.equal(isLocationClass('fixed'), true);
  for (const stored of ['Fixed', 'FIX']) {
    assert.throws(() => locationClassOf(stored, 'routine f1'), { message: `locationClass: routine f1 holds the Location ${JSON.stringify(stored)} — not one of travel, homebase, fixed` });
  }
  // The sheet's lists are the rule's own, read through — never retyped.
  assert.equal(SHEET_LOCATION_CLASSES, LOCATION_CLASSES);
  assert.equal(SHEET_LOCATION_WORDS, LOCATION_WORDS);
  // In the source: the three stand on the rule's own three lines, and the rule is still pure.
  const rule = code(RULE);
  assert.ok(rule.includes("export const LOCATION_CLASSES = ['travel', 'homebase', 'fixed'] as const;"));
  assert.ok(rule.includes("= { travel: 'Travel', homebase: 'Homebase', fixed: 'Fixed' };"));
  assert.ok(rule.includes("= { travel: 'TRV', homebase: 'HOM', fixed: 'FIX' };"));
  assert.doesNotMatch(rule, /^import /m, 'the rule imports nothing');
});

// ── F2 · THE MIGRATION ────────────────────────────────────────────────────────

test('F2 the migration: one folder, the newest, holding exactly two statements — the CHECK dropped, then added again under its own name holding NULL and the rule’s three keys; no row written, no other table, no column changed; COALEVELS-01’s migration, which has run, byte for byte as it was', () => {
  const dirs = readdirSync(resolve(process.cwd(), MIGRATIONS)).filter((d) => /^\d{14}_/.test(d)).sort();
  assert.equal(dirs[dirs.length - 3], FIXED_DIR, 'the migration two before the newest (HOST-01, then HOST-02, followed)'); // HOST-02 (2026-12-18): its migration, 20261218130000_host_02_hosting_audit_types, is the newest now — `dirs[dirs.length - 2]`, 'the migration before the newest (HOST-01 followed)', until then. HOST-01 (2026-12-18): its migration, 20261218120000_host_01_hosted_events, is the newest now — `dirs[dirs.length - 1]`, 'the newest migration', until then
  assert.deepEqual(dirs.filter((d) => /fixed_01/.test(d)), [FIXED_DIR], 'one folder of its own');
  assert.deepEqual(readdirSync(resolve(process.cwd(), MIGRATIONS, FIXED_DIR)), ['migration.sql'], 'the folder holds the one file');
  const statements = code(MIGRATION).split(';').map(flat).filter(Boolean);
  assert.deepEqual(statements, [
    'ALTER TABLE "operations_routines" DROP CONSTRAINT "operations_routines_location_class_known"',
    'ALTER TABLE "operations_routines" ADD CONSTRAINT "operations_routines_location_class_known" CHECK ("location_class" IS NULL OR "location_class" IN (\'travel\', \'homebase\', \'fixed\'))',
  ]);
  // The CHECK's keys are the rule's, in its order — and NULL (not said) still passes.
  assert.ok(statements[1].includes(`CHECK ("location_class" IS NULL OR "location_class" IN (${LOCATION_CLASSES.map((c) => `'${c}'`).join(', ')}))`), 'the CHECK holds the rule’s three keys');
  // Nothing written, nothing else touched: one table, no column changed.
  for (const s of statements) assert.match(s, /^ALTER TABLE "operations_routines" (DROP|ADD) CONSTRAINT "operations_routines_location_class_known"/, `the one CHECK: ${s.slice(0, 60)}`);
  assert.doesNotMatch(code(MIGRATION), /\b(UPDATE|INSERT|DELETE|TRUNCATE|RENAME|COLUMN|CREATE|TRIGGER|DEFAULT)\b/i, 'no row written, no column changed, nothing created');
  // The column stays as COALEVELS-01 added it, VARCHAR(10), and every key fits it; the schema's field is as it was, its comment says the three.
  assert.match(code(COA_LEVELS), /ALTER TABLE "operations_routines" ADD COLUMN "location_class" VARCHAR\(10\);/);
  assert.ok(LOCATION_CLASSES.every((c) => c.length <= 10), 'every key fits VARCHAR(10)');
  assert.match(code(SCHEMA), /\n\s+location_class\s+String\?\s+@db\.VarChar\(10\)\n/);
  assert.match(comments(SCHEMA), /the stop's LOCATION — 'travel' \| 'homebase' \| 'fixed' \| NULL \(not said\): the CHECK, FIXED-01's/);
  // The header names it, says no row is rewritten, and that it applies at deploy.
  const header = comments(MIGRATION);
  assert.match(header, /FIXED-01 \(Alex, 2026-12-10\) — A STOP'S LOCATION MAY BE 'fixed'\./);
  assert.match(header, /NO ROW REWRITTEN: every row the old CHECK held \('travel', 'homebase' or NULL\) passes the new one\./);
  assert.match(header, /AUTHORED here, applied at deploy after merge/);
  // COALEVELS-01's migration has run: its bytes are main's (fd4d3406's tree), untouched.
  assert.equal(sha256(rejoin(code(COA_LEVELS), comments(COA_LEVELS))), '67b30df1d29643902b18759b27204becf4f19177ae6ccb1c41e0306838f74b21');
});

// ── THE SHEET — made-up plans over two made-up days ───────────────────────────

const ZONE = 'Asia/Tokyo'; // UTC+9 the year round
const D1 = '2027-11-08';
const D2 = '2027-11-09';
/** D2, 12:00 in the zone: all of D1 is past. */
const SHEET_NOW = new Date('2027-11-09T03:00:00.000Z');
const plan = (over: Partial<RoutinePlanInput> & { id: string; name: string; scheduleRrule: string }): RoutinePlanInput => ({
  entityId: 'P', entityType: 'personal', timezone: ZONE, startDate: null, endDate: null, covers: null, removedDays: [], budgetAmount: null, coaCode: null, steps: [], startTime: null, endTime: null, role: 'place', ...over,
});
const PLANS: RoutinePlanInput[] = [
  plan({ id: 'dues', name: 'Lantern Club Dues', scheduleRrule: 'FREQ=DAILY;BYHOUR=8;BYMINUTE=0', budgetAmount: 3, coaCode: '6900' }),
  plan({ id: 'ferry', name: 'Ferry', scheduleRrule: 'FREQ=DAILY;BYHOUR=7;BYMINUTE=30', budgetAmount: 5, coaCode: '6200' }),
  plan({ id: 'bread', name: 'Bread', scheduleRrule: 'FREQ=DAILY;BYHOUR=9;BYMINUTE=0', budgetAmount: 2, coaCode: '6150' }),
  // A one-off: its plan's own cells save on its row.
  plan({ id: 'fee', name: `Joining Fee · ${D1} 10:00`, scheduleRrule: 'FREQ=DAILY;COUNT=1;BYHOUR=10;BYMINUTE=0', startDate: D1, endDate: D1, budgetAmount: 12, coaCode: '6900' }),
];
const LOCATIONS = new Map<string, LocationClass | null>([['dues', 'fixed'], ['ferry', 'travel'], ['bread', 'homebase'], ['fee', 'fixed']]);
/** The dues' own sub-account under its account; the fee has none of its name. */
const SUBS: LedgerSubAccount[] = [{ entityId: 'P', code: '6900', sub: '10', name: 'Lantern Club Dues' }];
const PLACE = 'Brindle Bay, Kestrel Coast, Freedonia';
const built = buildRoutineBudgetLines(PLANS, D1, D2);
const sheetInput = (over: Partial<LedgerInput> = {}): LedgerInput => ({
  from: D1, to: D2, now: SHEET_NOW, records: [], links: [], hosts: [], lines: built.lines, open: [], notPlaced: built.notPlaced, lineItems: new Map(), // HOST-03 (2026-12-18): the input says its hosted events — none here
  routines: new Map(PLANS.map((r): [string, RoutineWords] => [r.id, { name: r.name, timezone: ZONE, steps: new Map() }])),
  roles: new Map(PLANS.map((r): [string, string] => [r.id, r.role])), once: new Map(PLANS.map((r): [string, boolean] => [r.id, isOnceRRule(r.scheduleRrule)])),
  clocks: routineClocksOf(PLANS), schedules: routineSchedulesOf(PLANS), locations: LOCATIONS, subAccounts: SUBS, minutes: planMinutesOf(PLANS), vendors: [],
  places: new Map(PLANS.map((r): [string, string] => [r.id, PLACE])),
  accounts: [{ entityId: 'P', code: '6900', name: 'Memberships' }, { entityId: 'P', code: '6200', name: 'Transit' }, { entityId: 'P', code: '6150', name: 'Groceries' }],
  books: [{ id: 'P', entityType: 'personal' }], ...over,
});
const ledger = ledgerOf(sheetInput());
const sheet = ledger.sheet;
/** The one row of a routine on a day, with its plan's editing — or the test fails by name. */
const rowOf = (routineId: string, day: string): { readonly row: LedgerSheetRow; readonly editing: LedgerEditingPlan } => {
  const found = sheet.flatMap((row) => {
    const editing = ledger.editing[row.key];
    return editing.plan && editing.routineId === routineId && row.day === day ? [{ row, editing }] : [];
  });
  assert.equal(found.length, 1, `one row of ${routineId} on ${day}`);
  return found[0];
};

// ── F3 · THE SHEET ────────────────────────────────────────────────────────────

test('F3 the sheet: a plan whose routine says fixed reads Fixed in LOCATION and in the CSV, and its account string carries FIX after the entity’s letter; the LOCATION filter lists Fixed with its count, keeps it alone or drops it; the group by location holds a Fixed group; the sort reads its word', () => {
  assert.equal(sheet.length, 7, 'two days of the three repeating plans, and the one-off');
  const dues = rowOf('dues', D2).row;
  assert.equal(dues.location, 'fixed');
  assert.deepEqual([cellWordsOf(dues, 'location'), LEDGER_CSV.location(dues)], ['Fixed', 'Fixed']);
  assert.deepEqual(dues.segments, { entity: 'P', location: 'FIX', category: '6900', type: '10', code: 'P-FIX-6900-10' });
  assert.equal(cellWordsOf(dues, 'account'), 'P-FIX-6900-10');
  // A Fixed row with no sub-account of its name: the entity, FIX and the code.
  const fee = rowOf('fee', D1).row;
  assert.deepEqual([fee.location, fee.segments === null ? null : fee.segments.code], ['fixed', 'P-FIX-6900']);
  for (const row of sheet) if (row.location === 'fixed') assert.match(cellWordsOf(row, 'account'), /^P-FIX-6900/, row.key);
  // The two as they were.
  assert.deepEqual([rowOf('ferry', D2).row, rowOf('bread', D2).row].map((r) => [cellWordsOf(r, 'location'), cellWordsOf(r, 'account')]), [['Travel', 'P-TRV-6200'], ['Homebase', 'P-HOM-6150']]);
  // THE FILTER: the checklist's values, each with its count; Fixed kept alone, or dropped.
  assert.deepEqual(columnValues(sheet, 'location'), [{ key: 'Fixed', count: 3 }, { key: 'Homebase', count: 2 }, { key: 'Travel', count: 2 }]);
  assert.deepEqual(applyColumnFilters(sheet, { ...NO_COLUMN_FILTERS, location: { dropped: ['Travel', 'Homebase'] } }).map((r) => r.location), ['fixed', 'fixed', 'fixed']);
  assert.deepEqual(applyColumnFilters(sheet, { ...NO_COLUMN_FILTERS, location: { dropped: ['Fixed'] } }).map((r) => r.location).filter((l) => l === 'fixed'), []);
  // THE GROUP: by location, a Fixed group of its three rows — the dues' two days and the fee.
  const groups = ledgerSummary(sheet, 'location');
  assert.deepEqual(groups.map((g) => [g.key, g.label]), [['Fixed', 'Fixed'], ['Homebase', 'Homebase'], ['Travel', 'Travel']]);
  assert.equal(groups[0].totals.budgetCents, 1800, '$3 on two days, and $12 once');
  // THE SORT: by the word.
  assert.deepEqual(sortRows(sheet, { column: 'location', direction: 'asc' }).map((r) => cellWordsOf(r, 'location')), ['Fixed', 'Fixed', 'Fixed', 'Homebase', 'Homebase', 'Travel', 'Travel']);
});

// ── F4 · "+ EXPENSE" AND THE CELL ─────────────────────────────────────────────

const drawLocation = (value: string): string => renderToStaticMarkup(createElement(ColumnBox, { column: 'location', value, onChange: () => undefined }));
/** The box's options: its value, its word, and whether it is the one picked. */
const optionsOf = (html: string): [string, string, boolean][] =>
  [...html.matchAll(/<option value="([^"]*)"( selected="")?>([^<]*)<\/option>/g)].map((m): [string, string, boolean] => [m[1], m[3], m[2] !== undefined]);

test('F4 "+ expense" and a saved row’s LOCATION cell draw one box: none, Travel, Homebase and Fixed — the rule’s own list; Fixed typed or picked passes "+ expense" and its one-off says fixed; a saved Fixed row’s cell opens on Fixed; on a one-off’s row the cell writes fixed', () => {
  assert.deepEqual(optionsOf(drawLocation('')), [['', NO_LOCATION_WORDS, true], ['travel', 'Travel', false], ['homebase', 'Homebase', false], ['fixed', 'Fixed', false]]);
  assert.equal(NO_LOCATION_WORDS, BLANK);
  assert.match(drawLocation(''), /^<select aria-label="LOCATION"[^>]*data-ledger-expense-box="location">/);
  // "+ expense": Fixed by its word, typed, or by its key, as the box hands it.
  const draft: ExpenseDraft = { ...EMPTY_EXPENSE, day: D1, time: '13:15', name: 'Lantern Club Dues', amount: '3.00', coa: '6900', book: 'P' };
  for (const typed of ['Fixed', 'fixed', ' FIXED ']) {
    const read = expenseInput({ ...draft, location: typed }, ZONE, SHEET_NOW);
    if (!read.ok) return assert.fail(`refused: ${read.field} — ${read.message}`);
    assert.deepEqual([read.value.location, oneOffBody(read.value).location_class], ['fixed', 'fixed'], typed);
  }
  assert.deepEqual(expenseInput({ ...draft, location: 'FIX' }, ZONE, SHEET_NOW), { ok: false, field: 'location', message: locationUnknownWords('FIX') });
  // A saved row's cell opens on the row's key, and the box picks Fixed.
  const dues = rowOf('dues', D2);
  assert.equal(boxTextOf(dues.row, 'location', dues.editing), 'fixed');
  assert.deepEqual(optionsOf(drawLocation(boxTextOf(dues.row, 'location', dues.editing))).filter(([, , picked]) => picked).map(([, word]) => word), ['Fixed']);
  // On a one-off's row the cell writes its plan: fixed, as the box hands it.
  const fee = rowOf('fee', D1);
  assert.deepEqual(planCellWrite(fee.row, fee.editing, 'location', 'fixed'), { ok: true, write: { to: 'routine', routineId: 'fee', body: { location_class: 'fixed' } } });
  // In the source: the box draws the rule's list, never a typed one.
  assert.ok(code(COLUMN_BOX).includes('<option value="">{NO_LOCATION_WORDS}</option>{LOCATION_CLASSES.map((c) => <option key={c} value={c}>{LOCATION_WORDS[c]}</option>)}</select>'));
});

// ── F5 · THE TRIP PAGES ───────────────────────────────────────────────────────

test('F5 the trip pages stay Travel-only: a Personal row with a place and an account, at Fixed, is not taken by the live reader — nowhere in the answer, which is the trip’s own to the last figure; the same row at Travel is taken', async () => {
  const dues = (location: string): Plan => ({ id: 'dues', kind: 'Lantern Club Dues', account: '6150', day: '2027-03-05', location, vendor: { name: 'Lantern Club' } });
  const rowIn = (rows: readonly LedgerSheetRow[]): LedgerSheetRow => {
    const found = rows.filter((r) => r.description === 'Lantern Club Dues');
    assert.equal(found.length, 1, 'the row is on the sheet');
    return found[0];
  };
  const fixedSheet = await sheetOf([...TRIP, dues('fixed')], BEFORE);
  const fixed = rowIn(fixedSheet);
  assert.deepEqual([fixed.book, fixed.location, fixed.segments === null ? null : fixed.segments.category, fixed.place === null], [BOOK_WORDS.personal, 'fixed', '6150', false], 'Personal, on an account, with a place — at Fixed');
  assert.equal(livePasses(fixed), false, 'Fixed: the live reader does not take it');
  const answer = liveStopsOf(fixedSheet, TYPED, { today: BEFORE, readAt: readAtOf(BEFORE) });
  assert.equal(JSON.stringify(answer).includes('Lantern Club'), false, 'nowhere in the answer — not its name, not its vendor');
  assert.deepEqual(answer, await liveOf(TRIP), 'the trip’s own answer, to the last figure');
  // The same row at Travel: taken, and on the page.
  const travelSheet = await sheetOf([...TRIP, dues('travel')], BEFORE);
  assert.equal(livePasses(rowIn(travelSheet)), true, 'Travel: taken');
  assert.equal(JSON.stringify(liveStopsOf(travelSheet, TYPED, { today: BEFORE, readAt: readAtOf(BEFORE) })).includes('Lantern Club Dues'), true, 'on the page');
  // In the source: the reader's one Location is travel, and the pass reads it — as they were.
  const reader = code(LIVE_READER);
  assert.match(reader, /const LIVE_STOP_LOCATION: LocationClass = 'travel';/);
  assert.match(reader, /return row\.book === BOOK_WORDS\.personal && row\.location === LIVE_STOP_LOCATION && account !== null && row\.place !== null;/);
});

// ── F6 · PASTE ────────────────────────────────────────────────────────────────

const TAB = '\t';
type Typed = Partial<Record<PasteHead, string>>;
const pasteText = (typed: Typed): string => [PASTE_READ_HEADS.join(TAB), PASTE_READ_HEADS.map((head) => typed[head] ?? '').join(TAB)].join('\n');
/** The one row of a one-row paste — or the test fails with the paste's refusal. */
const pastedRow = (typed: Typed): PasteRow => {
  const read = readPaste(pasteText(typed));
  if (!read.ok) return assert.fail(`refused: ${read.words}`);
  assert.equal(read.value.rows.length, 1, 'one row');
  return read.value.rows[0];
};
const DUES_PASTED: Typed = {
  'Start Date': '6/14/27', 'Start Time': '7:00 AM', 'End Time': '7:30 AM', Location: 'Fixed', Category: 'Memberships', Entity: 'Personal', Type: 'Lantern Club Dues', Vendor: 'Lantern Club', 'Total (USD)': '3', 'Budget (USD)': '3',
};

test('F6 a pasted row whose LOCATION says Fixed reads as fixed — its word or its key, in any case, trimmed; FIX, its code, refuses the row on Location in the rule’s words; the paste reads the cell by the one rule and its draft carries the key', () => {
  for (const typed of ['Fixed', 'fixed', ' FIXED ']) {
    const row = pastedRow({ ...DUES_PASTED, Location: typed });
    if (row.kind !== 'read') return assert.fail(`the row is ${row.kind}`);
    assert.deepEqual([row.cells.location, row.typed.location], ['fixed', typed.trim()], typed);
  }
  const fix = pastedRow({ ...DUES_PASTED, Location: 'FIX' });
  if (fix.kind !== 'refused') return assert.fail(`the row is ${fix.kind}`);
  assert.deepEqual([fix.head, fix.why], ['Location', locationUnknownWords('FIX')]);
  // In the source: the cell is read by the one rule, and the row's draft carries the key it read.
  const rules = code(PASTE_RULES);
  assert.ok(rules.includes('const location = readLocationClass(typed.location);'));
  assert.ok(rules.includes("location: cells.location === null ? '' : cells.location,"));
});
