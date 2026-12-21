/**
 * SHEETWORDS-01 (2026-12-21) — THE TIME TAB'S COLUMN NAMES.
 *
 * The Time tab's 38 columns carry their new names, in the same order, said from one place (headWordOf); nothing else
 * changes. The names live in ledgerColumns.ts, a leaf that imports nothing: ledger.ts imports planVendor.ts, so
 * planVendor.ts could not read headWordOf from ledger.ts without the two importing each other. ledger.ts and
 * hostedEvents.ts re-export the lists, so every import that worked before still works.
 *
 *   W1 THE NAMES — LEDGER_HEAD_WORDS is the new names, 38, in LEDGER_COLUMNS' order; HOST_HEADS is the four; no old head in either.
 *   W2 SAID FROM ONE PLACE — headWordOf answers each column's new name; each place that typed an old head reads it (by content).
 *   W3 DRAWN — the sheet's heads and a refusal that names a column say the new names (rendered).
 *   W4 READ BACK — a paste of a sheet with its own heads reads as before.
 *   W5 ONE HOME — ledgerColumns.ts imports nothing; ledger.ts and hostedEvents.ts re-export the lists and never retype them.
 *
 * Made-up rows only.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code } from '../sourceText';
import * as leaf from '../operations/ledgerColumns';
import * as ledger from '../operations/ledger';
import * as hosted from '../operations/hostedEvents';
import { readPaste } from '../operations/pasteRows';
import DataTable, { type DataTableProps } from '../../components/table/DataTable';
import ColumnBox from '../../components/workbench/operations/ledger/ColumnBox';

Object.assign(globalThis, { React }); // the table and the box are drawn — their JSX reads React as a global under tsx (sheet03.test.ts's way)

const LEAF = 'src/lib/operations/ledgerColumns.ts';
const RULES = 'src/lib/operations/ledger.ts';
const HOSTED = 'src/lib/operations/hostedEvents.ts';

/** The names as they were until this step, in LEDGER_COLUMNS' order. */
const OLD = ['DAY', 'START DATE', 'START TIME', 'END DATE', 'END TIME', 'CITY', 'REGION', 'COUNTRY', 'LOCATION', 'RECURRING', 'FREQUENCY', 'CATEGORY', 'ENTITY', 'TYPE', 'ITEMS', 'VENDOR', 'INSTAGRAM TAG', 'BOOKED VIA', 'BOOKED VIA INSTAGRAM TAG', 'WHY', 'HOST', 'SPOTS', 'RSVP BY', 'INVITE', 'WENT', 'STARS', 'COA', 'BUDGET', 'COVERS FROM', 'COVERS TO', 'DAYS', 'DAILY COST', 'ACTUAL', 'VARIANCE', 'MATCH', 'UNDER / OVER', 'NOTES', 'WHAT'];
/** The new names, in the same order. */
const NEW = ['Day of Week', 'Start Date', 'Start Time', 'End Date', 'End Time', 'Recurrence', 'Frequency', 'Country', 'State / Province', 'City', 'Location Context', 'Entity', 'Category', 'Subcategory', 'Item / Service', 'Vendor', 'Vendor Instagram', 'Booking Platform', 'Platform Instagram', 'Access Type', 'Capacity', 'RSVP Deadline', 'Invitation Text', 'Attendance Status', 'Account Code', 'Budgeted Cost', 'Coverage Start', 'Coverage End', 'Coverage Days', 'Cost per Day', 'Actual Cost', 'Variance', 'Transaction Match', 'Budget Status', 'Description', 'Purpose', 'Reflection', 'Rating']; // SHEETGROUPS-01 (2026-12-21): re-pointed — the same thirty-eight names in LEDGER_COLUMNS' new order, the seven groups'; SHEETWORDS-01's order until then
const NEW_HOST = ['Access Type', 'Capacity', 'RSVP Deadline', 'Invitation Text'];

const escaped = (s: string): string => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
/** An old head typed in code — a whole word, not inside a name (ITEMS_…) or a step's tag (HOST-03). */
const oldHeadsIn = (src: string): string[] => OLD.filter((o) => new RegExp(`(?<![A-Za-z_])${escaped(o)}(?![A-Za-z_]|-[0-9A-Za-z])`).test(src));

test('W1 THE NAMES: LEDGER_HEAD_WORDS is the 38 new names in LEDGER_COLUMNS\' order; HOST_HEADS is the four; no old head in either', () => {
  assert.equal(leaf.LEDGER_COLUMNS.length, 38);
  assert.deepEqual([...leaf.LEDGER_HEAD_WORDS], NEW, 'the 38 new names, in order');
  assert.deepEqual([...leaf.HOST_HEADS], NEW_HOST, 'the four hosting names');
  assert.deepEqual(leaf.LEDGER_HEAD_WORDS.slice(leaf.LEDGER_COLUMNS.indexOf('host'), leaf.LEDGER_COLUMNS.indexOf('invite') + 1), [...leaf.HOST_HEADS], 'the four stand under host, spots, rsvpBy and invite');
  for (const head of [...leaf.LEDGER_HEAD_WORDS, ...leaf.HOST_HEADS]) assert.ok(!OLD.includes(head), `${head} is no old head`);
  assert.deepEqual(OLD.filter((o) => (leaf.LEDGER_HEAD_WORDS as readonly string[]).includes(o) || (leaf.HOST_HEADS as readonly string[]).includes(o)), [], 'no old head in either list');
  // The same lists, by every door they were imported through.
  assert.equal(ledger.LEDGER_HEAD_WORDS, leaf.LEDGER_HEAD_WORDS);
  assert.equal(ledger.LEDGER_COLUMNS, leaf.LEDGER_COLUMNS);
  assert.equal(ledger.headWordOf, leaf.headWordOf);
  assert.equal(hosted.HOST_HEADS, leaf.HOST_HEADS);
});

/** Each place that typed an old head, and the words it now reads in its stead. */
const PLACES: readonly (readonly [string, string])[] = [
  [RULES, 'export const MONEY_HEAD_WORDS: readonly string[] = MONEY_COLUMNS.map(headWordOf);'],
  [RULES, "coverageWordsOf(headWordOf('variance'), "],
  [RULES, "coverageWordsOf(headWordOf('match'), "],
  [RULES, "export const EVERY_BOOK_WORDS = `every book — the ${headWordOf('account')} says which;"],
  [RULES, "export const TAG_NEEDS_VENDOR_WORDS = `a ${headWordOf('instagramTag')} is the vendor's — pick a ${headWordOf('vendor')} or name a new one`;"],
  [RULES, "export const VIA_NEEDS_VENDOR_WORDS = `${headWordOf('bookedVia')} needs a ${headWordOf('vendor')} on the row"],
  [RULES, "export const WHY_NEEDS_VENDOR_WORDS = `${headWordOf('why')} is about the place — give the row a ${headWordOf('vendor')} first`;"],
  [RULES, "export const ENTITY_ACCOUNT_REACH_WORDS = ` — its ${headWordOf('accountName')} is picked in that book`;"],
  ['src/lib/operations/planVendor.ts', "export const ITEMS_ON_LINE_WORDS = `this plan keeps its ${headWordOf('description')} on its line, for every day"],
  ['src/lib/operations/planVendor.ts', "keep their own ${headWordOf('description')} with their vendor"],
  ['src/lib/operations/planVendor.ts', "export const VIA_IS_VENDOR_WORDS = `${headWordOf('bookedVia')} is who was paid when it is not the ${headWordOf('vendor')}"],
  ['src/lib/operations/linkHold.ts', "export const MOVE_NO_ACCOUNT_WORDS = `this plan has no ${headWordOf('accountName')} — pick the book alone`;"],
  ['src/lib/operations/linkHold.ts', "`pick its ${headWordOf('accountName')} in ${book}"],
  ['src/lib/operations/linkHold.ts', "give them one ${headWordOf('accountName')}, then move it`"],
  ['src/lib/operations/bookMove.ts', "export const ENTITY_MOVES_ALONE_WORDS = `${headWordOf('book')} moves alone"],
  ['src/components/workbench/operations/ledger/ExpenseForm.tsx', "`ExpenseForm: planned ${headWordOf('description')} with no vendor on the stop"],
  ['src/components/workbench/operations/ledger/ExpenseForm.tsx', "`ExpenseForm: a ${headWordOf('bookedVia')} with no vendor on the stop"],
  ['src/components/workbench/operations/ledger/ExpenseForm.tsx', "`ExpenseForm: a ${headWordOf('instagramTag')} with no vendor on the stop"],
  ['src/components/workbench/operations/ledger/ColumnBox.tsx', "`ColumnBox: ${headWordOf('accountName')} adds to the book ${entityId}"],
  ['src/components/workbench/operations/ledger/ColumnBox.tsx', "`ColumnBox: ${headWordOf('book')} lists the books"],
  ['src/components/workbench/operations/ledger/ColumnBox.tsx', "`ColumnBox: ${headWordOf('vendor')} lists the book’s vendors"],
  ['src/components/workbench/operations/ledger/ColumnBox.tsx', "`ColumnBox: ${headWordOf('bookedVia')} lists the book’s vendors"],
  ['src/components/workbench/operations/ledger/cellSaves.ts', "`cellSaves: ${headWordOf('why')} is handed for "],
  ['src/lib/hub/mapTimeRows.ts', "names a ${headWordOf('budget')} and its booked day"],
  ['src/lib/hub/timeBox.ts', "`timeBox: ${headWordOf('went')} opened as "],
  ['src/lib/budget/days.ts', "times on its ${headWordOf('date')} ${startDate}`"],
];
/** The files where no old head is typed in code at all since this step. */
const CLEAN = [LEAF, HOSTED, 'src/lib/operations/planVendor.ts', 'src/lib/operations/linkHold.ts', 'src/lib/operations/bookMove.ts', 'src/components/workbench/operations/ledger/ColumnBox.tsx', 'src/components/workbench/operations/ledger/cellSaves.ts', 'src/lib/hub/mapTimeRows.ts', 'src/lib/hub/timeBox.ts'];

test('W2 SAID FROM ONE PLACE: headWordOf answers each column\'s new name; each place that typed an old head reads it', () => {
  leaf.LEDGER_COLUMNS.forEach((column, i) => assert.equal(leaf.headWordOf(column), NEW[i], column));
  for (const [file, words] of PLACES) assert.ok(code(file).includes(words), `${file} reads headWordOf: ${words}`);
  for (const file of CLEAN) assert.deepEqual(oldHeadsIn(code(file)), [], `${file} types no old head`);
  // The words they make, said with the new names.
  assert.equal(ledger.TAG_NEEDS_VENDOR_WORDS, "a Vendor Instagram is the vendor's — pick a Vendor or name a new one");
  assert.equal(ledger.EVERY_BOOK_WORDS, 'every book — the Account Code says which; the entity selector does not filter the ledger');
});

test('W3 DRAWN: the sheet\'s heads and a refusal that names a column say the new names', () => {
  const off = ledger.NO_COLUMN_FILTERS;
  const props: DataTableProps<ledger.LedgerSheetRow, leaf.LedgerColumn, typeof off> = {
    name: 'ledger', columns: ledger.LEDGER_TABLE, rows: [], shown: [], loaded: true, tableClassName: ledger.LEDGER_TABLE_CLASS, foot: null, filters: off, onFilters: () => undefined, noFilters: off,
    sort: null, onSort: () => undefined, openFilter: null, onOpenFilter: () => undefined, csv: null, controls: null,
    renderRow: () => null, first: React.createElement('tr'),
  };
  const html = renderToStaticMarkup(React.createElement(DataTable as (p: typeof props) => React.ReactElement, props));
  const head = html.slice(html.indexOf('<thead>'), html.indexOf('</thead>'));
  const drawn = [...head.matchAll(/data-ledger-sort="([A-Za-z]+)"[^>]*>([^<]*)<\/button>/g)];
  assert.deepEqual(drawn.map((m) => m[1]), [...leaf.LEDGER_COLUMNS], 'a head for every column, in order');
  assert.deepEqual(drawn.map((m) => m[2]), NEW, 'each head its new name');
  assert.throws(() => renderToStaticMarkup(React.createElement(ColumnBox, { column: 'accountName', value: '', onChange: () => undefined, entityId: 'Sample Book', books: [] })), /^Error: ColumnBox: Category adds to the book Sample Book's chart/);
  assert.throws(() => ledger.recurringNextColumn('weekly'), /^Error: ledger: Recurrence is one-time or recurring — not "weekly"$/);
});

test('W4 READ BACK: a paste of a sheet with its own heads reads as before', () => {
  const sheet = ['Start Date\tCategory\tEntity\tType\tItems\tVendor\tNotes', '5/10/27\tSport\tPersonal\tSwim\tgoggles\tSample Pool\ta calm lap'].join('\n');
  const read = readPaste(sheet);
  if (!read.ok) return assert.fail(read.words);
  assert.deepEqual(read.value.unknown, [], 'every head read as the sheet names it');
  assert.equal(read.value.rows.length, 1);
  const row = read.value.rows[0];
  if (row.kind !== 'read') return assert.fail(`row ${row.number} not read`);
  assert.deepEqual([row.cells.day, row.cells.category, row.cells.entity, row.cells.type, row.cells.items, row.cells.notes], ['2027-05-10', 'Sport', 'Personal', 'Swim', 'goggles', 'a calm lap']);
});

test('W5 ONE HOME: ledgerColumns.ts imports nothing; ledger.ts and hostedEvents.ts re-export the lists and never retype them', () => {
  const leafCode = code(LEAF);
  assert.doesNotMatch(leafCode, /\bimport\b|\brequire\(/, 'the leaf imports nothing');
  for (const word of ['export const LEDGER_GROUPS = [', 'export const LEDGER_COLUMNS: readonly LedgerColumn[] = GROUP_COLUMNS.map(', 'export const HOST_HEADS: readonly string[] = ', 'export const LEDGER_HEAD_WORDS: readonly string[] = GROUP_COLUMNS.map(', 'export const headWordOf = ']) assert.ok(leafCode.includes(word), `the leaf holds ${word}`); // SHEETGROUPS-01 (2026-12-21): one list typed — LEDGER_GROUPS, the groups and their columns — and the three read from it; 'export const LEDGER_COLUMNS = [', 'export const HOST_HEADS = [', 'export const LEDGER_HEAD_WORDS = [', each typed, until then
  const rules = code(RULES);
  for (const word of ['export { LEDGER_COLUMNS };', 'export type { LedgerColumn };', 'export { headWordOf };', 'export { LEDGER_HEAD_WORDS };', "from '@/lib/operations/ledgerColumns';"]) assert.ok(rules.includes(word), `ledger.ts: ${word}`);
  assert.doesNotMatch(rules, /\b(?:LEDGER_COLUMNS|LEDGER_HEAD_WORDS|HOST_HEADS)\s*(?::[^=\n]*)?=\s*\[|\bheadWordOf\s*=/, 'ledger.ts retypes none');
  const hostedCode = code(HOSTED);
  assert.ok(hostedCode.includes("import { HOST_HEADS } from './ledgerColumns';") && hostedCode.includes('export { HOST_HEADS };'), 'hostedEvents.ts re-exports HOST_HEADS');
  assert.doesNotMatch(hostedCode, /\bHOST_HEADS\s*(?::[^=\n]*)?=\s*\[/, 'hostedEvents.ts retypes it not');
  for (const name of NEW_HOST) assert.ok(!hostedCode.includes(`'${name}'`), `hostedEvents.ts types no ${name}`);
  for (const file of ['src/lib/operations/planVendor.ts', 'src/lib/operations/linkHold.ts', 'src/lib/operations/bookMove.ts']) {
    const c = code(file);
    assert.match(c, /import \{ headWordOf \} from '(?:@\/lib\/operations|\.)\/ledgerColumns';/, `${file} imports headWordOf from the leaf`);
    assert.doesNotMatch(c, /from '(?:@\/lib\/operations\/|\.\/)ledger'/, `${file} does not import ledger.ts`);
    assert.match(c, /\$\{headWordOf\('[A-Za-z]+'\)\}/, `${file} names its columns through headWordOf`);
  }
});
