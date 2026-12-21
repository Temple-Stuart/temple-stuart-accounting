/**
 * SHEETGROUPS-01 (Alex, 2026-12-21): the Time tab's seven groups.
 *
 * The Time tab's thirty-eight columns stand in seven groups — Schedule · Geography · Classification · Commercial · Participation ·
 * Financials · Experience — each named in a band over its own columns, and every group but the first ruled on its left. The groups, their order and
 * the names are said from one place (ledgerColumns.ts LEDGER_GROUPS). The band and the column names stay pinned at the top while the rows
 * scroll (ruling 2B); Tab opens the next typed cell to the right, in the sheet's order (ruling 3A).
 *
 *   G1 the groups · G2 the row · G3 the band · G4 the lines · G5 the CSV · G6 pinned · G7 Tab.
 *
 * Made-up rows only: two plans at the shared fixture's made-up Port Lark (liveStopFixture.ts), read through the sheet's own answer
 * (ledgerAnswer.ts taskLedgerAnswerOf over the stand-in client) and handed to the section as the route hands it, through JSON. The real
 * LedgerSection is drawn on the server; its effects never run there, so its answer and "+ expense" are seeded for the one draw (drawSection).
 * The table's class is compiled with the repo's own Tailwind config. No database, no request, no clock but the one handed in.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import tailwindConfig from '../../../tailwind.config';
import { code, comments } from '../sourceText';
import { HOST_HEADS, LEDGER_BANDS, LEDGER_COLUMNS, LEDGER_GROUPS, LEDGER_HEAD_WORDS, headWordOf, type LedgerColumn } from '../operations/ledgerColumns';
import { LEDGER_TABLE, LEDGER_TABLE_CLASS, NO_COLUMN_FILTERS, TYPED_COLUMNS, isHostColumn, isTypedColumn, ledgerCsv, nextOpeningColumn, type LedgerSheetRow } from '../operations/ledger';
import { BAND_LINE_CLASS, bandStartsOf, type TableBand } from '../table/bands';
import { allSpanAsked, taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import { OWNER, standIn, tablesOf, type Plan } from './liveStopFixture';
import DataTable, { bandClass, headClass } from '@/components/table/DataTable';
import LedgerSection from '@/components/workbench/operations/ledger/LedgerSection';
import { OperationsEntityContext, type EntityContext } from '@/components/workbench/operations/EntitySelector';
import type { LedgerAnswer } from '@/components/workbench/operations/ledger/ledgerReads';

Object.assign(globalThis, { React }); // the section's JSX reads React as a global under tsx (sheet02.test.ts's way)

const LEAF = 'src/lib/operations/ledgerColumns.ts';
const RULES = 'src/lib/operations/ledger.ts';

// ── THE GROUPS, AS RULED: each group's name, then its columns in order — each column's key and its name ──────────────────────

const GROUPS = [
  ['Schedule (When?)', [['day', 'Day of Week'], ['date', 'Start Date'], ['start', 'Start Time'], ['endDate', 'End Date'], ['end', 'End Time'], ['recurring', 'Recurrence'], ['frequency', 'Frequency']]],
  ['Geography (Where?)', [['country', 'Country'], ['region', 'State / Province'], ['city', 'City'], ['location', 'Location Context']]],
  ['Classification (What kind?)', [['book', 'Entity'], ['accountName', 'Category'], ['subAccountName', 'Subcategory'], ['description', 'Item / Service']]],
  ['Commercial (From whom?)', [['vendor', 'Vendor'], ['instagramTag', 'Vendor Instagram'], ['bookedVia', 'Booking Platform'], ['bookedViaTag', 'Platform Instagram']]],
  ['Participation (Who?)', [['host', 'Access Type'], ['spots', 'Capacity'], ['rsvpBy', 'RSVP Deadline'], ['invite', 'Invitation Text'], ['went', 'Attendance Status']]],
  ['Financials (How much?)', [['account', 'Account Code'], ['budget', 'Budgeted Cost'], ['coversFrom', 'Coverage Start'], ['coversTo', 'Coverage End'], ['days', 'Coverage Days'], ['dailyCost', 'Cost per Day'], ['actual', 'Actual Cost'], ['variance', 'Variance'], ['match', 'Transaction Match'], ['underOver', 'Budget Status']]],
  ['Experience (What? Why? How?)', [['what', 'Description'], ['why', 'Purpose'], ['notes', 'Reflection'], ['stars', 'Rating']]],
] as const satisfies readonly (readonly [string, readonly (readonly [LedgerColumn, string])[]])[];

const keysOf = (group: (typeof GROUPS)[number]): LedgerColumn[] => group[1].map(([key]) => key);
/** The first column of groups two to seven — the columns that carry the group's line. */
const FIRSTS: readonly LedgerColumn[] = GROUPS.slice(1).map((group) => group[1][0][0]);

// ── THE SHEET: two made-up plans, read at 08:00 UTC on 2027-03-06 ──────────────────────────────────────────────────────────────

const TODAY = '2027-03-06';
const NOW = new Date(`${TODAY}T08:00:00.000Z`);
const PLANS: readonly Plan[] = [
  // A lunch that went: its vendor, the vendor's tag and its WHY; its record holds ACTUAL, STARS, NOTES and WHAT.
  { id: 'kestrel', kind: 'Noodles', account: '9500', day: '2027-03-04', start: '12:00', minutes: 60, dollars: 9, vendor: { name: 'Kestrel Noodle Cart', tag: 'made.up_kestrel', why: 'open by the dunes' }, record: { outcome: 'done', cents: 950, rating: 5, notes: 'warm broth', what: 'lunch and a map' } },
  // A walk still ahead, with no vendor.
  { id: 'dunes', kind: 'Dune Walk', account: '9960', day: '2027-03-08', start: '16:00', minutes: 60, dollars: 4 },
];
/** The sheet's answer over ALL, as the route hands it to the section — through JSON. */
async function answerOf(): Promise<LedgerAnswer> {
  const db = standIn(tablesOf(PLANS));
  const span = await allSpanAsked(db, OWNER, TODAY);
  if (!span.ok) return assert.fail(`the fixture's span was refused: ${span.message}`);
  return JSON.parse(JSON.stringify(await taskLedgerAnswerOf(db, OWNER, { from: span.from, to: span.to }, NOW))) as LedgerAnswer;
}
const ANSWER = answerOf();

/** The provider's books, made up — the section's ENTITY box and its "+ expense" read them. */
const ENTITIES: EntityContext = { entities: [{ id: 'P', name: 'Personal', entity_type: 'personal', is_default: true }], selectedEntityId: 'P', setSelectedEntityId: () => undefined, selectedEntity: null };

// React as the section imports it — the one module every component reads its hooks from (auth02.test.ts's createRequire).
const req = createRequire(resolve(process.cwd(), 'package.json'));
const reactModule = req('react') as { useState: (initial: unknown) => unknown };

/**
 * The section drawn on the server, an answer in hand and "+ expense" open. Its effects never run there, so React's useState is wrapped for
 * this one draw: the section's fifth state (its answer, null at first) and its ninth ("+ expense" open, false at first) are handed their
 * values; every other state is its own. A section whose states moved fails here by name — nothing is seeded into another state.
 */
function drawSection(answer: LedgerAnswer): string {
  const real = reactModule.useState;
  let calls = 0;
  reactModule.useState = (initial: unknown): unknown => {
    calls += 1;
    if (calls === 5) {
      assert.equal(initial, null, 'the section’s fifth state is its answer, null at first');
      return real({ read: { ok: true, value: answer } });
    }
    if (calls === 9) {
      assert.equal(initial, false, 'the section’s ninth state is "+ expense" open, false at first');
      return real(true);
    }
    return real(initial);
  };
  try {
    return renderToStaticMarkup(createElement(OperationsEntityContext.Provider, { value: ENTITIES }, createElement(LedgerSection)));
  } finally {
    reactModule.useState = real;
  }
}

/** The shared table alone, over the sheet's columns and rows — with the bands given, or none. */
const drawTable = (rows: readonly LedgerSheetRow[], bands?: readonly TableBand[]): string => renderToStaticMarkup(createElement(DataTable<LedgerSheetRow, LedgerColumn, typeof NO_COLUMN_FILTERS>, {
  name: 'ledger', columns: LEDGER_TABLE, rows, shown: rows, loaded: true, tableClassName: LEDGER_TABLE_CLASS, bands,
  renderRow: (row: LedgerSheetRow) => createElement('tr', { key: row.key }), foot: null,
  filters: NO_COLUMN_FILTERS, onFilters: () => undefined, noFilters: NO_COLUMN_FILTERS, sort: null, onSort: () => undefined,
  openFilter: null, onOpenFilter: () => undefined, csv: null, controls: null,
}));

// ── READING THE DRAWN TABLE ─────────────────────────────────────────────────────────────────────────────────────────────────────

interface Cell { readonly tag: string; readonly attrs: string; readonly inner: string }
interface Row { readonly attrs: string; readonly cells: readonly Cell[] }
/** The markup from `open` to the `close` after it, both included. */
const between = (markup: string, open: string, close: string): string => {
  const from = markup.indexOf(open);
  const to = markup.indexOf(close, from);
  assert.ok(from >= 0 && to > from, `${open} … ${close} drawn`);
  return markup.slice(from, to + close.length);
};
/** A stretch of markup's rows, in order: each row's attributes, and its cells — the tag, the attributes and what the cell holds. */
const rowsIn = (markup: string): Row[] => [...markup.matchAll(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/g)].map((m) => ({
  attrs: m[1],
  cells: [...m[2].matchAll(/<(t[dh])\b([^>]*)>([\s\S]*?)<\/\1>/g)].map((c) => ({ tag: c[1], attrs: c[2], inner: c[3] })),
}));
const attrOf = (attrs: string, name: string): string | null => {
  const m = new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(attrs);
  return m === null ? null : m[1];
};
const classesOf = (cell: Cell): string[] => (attrOf(cell.attrs, 'class') ?? '').split(' ');
/** The cell carries the group's line — the band's line class, whole. */
const lined = (cell: Cell): boolean => {
  const has = BAND_LINE_CLASS.split(' ').map((c) => classesOf(cell).includes(c));
  assert.ok(has.every((h) => h === has[0]), `a cell carries the line whole or not at all: ${cell.attrs}`);
  return has[0];
};
/** A body cell's column — its data-ledger-cell, kebab-case — as its key. */
const keyOfCell = (cell: Cell): string => {
  const kebab = attrOf(cell.attrs, 'data-ledger-cell');
  if (kebab === null) return assert.fail(`a body cell names its column: ${cell.attrs}`);
  return kebab.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
};
/** A TOTAL cell's column — its data-ledger-total-…, as its key. */
const keyOfTotal = (cell: Cell): string => {
  const m = /(?:^|\s)data-ledger-total-([a-z-]+)="/.exec(cell.attrs);
  if (m === null) return assert.fail(`a TOTAL cell names its column: ${cell.attrs}`);
  return m[1].replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
};
const sheetRowsOf = (body: readonly Row[]): Row[] => body.filter((r) => attrOf(r.attrs, 'data-ledger-row') !== null);
const addRowOf = (body: readonly Row[]): Row => {
  const add = body.filter((r) => attrOf(r.attrs, 'data-ledger-expense-form') !== null);
  assert.equal(add.length, 1, 'one add row — "+ expense" is open');
  return add[0];
};

// ── G1 · THE GROUPS ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('G1 THE GROUPS — seven, in order, their names exact; LEDGER_COLUMNS is their columns in order (thirty-eight), each column in exactly one group; every column’s name as SHEETWORDS-01 left it; HOST_HEADS the four; ledgerColumns.ts imports nothing', () => {
  assert.deepEqual(LEDGER_GROUPS.map((group) => [group.name, group.columns.map((column) => [column.key, column.name])]), GROUPS, 'the seven, in order — each its name, its columns in order, each column its name');
  assert.deepEqual(LEDGER_GROUPS.map((group) => group.columns.length), [7, 4, 4, 4, 5, 10, 4]);
  assert.deepEqual([...LEDGER_COLUMNS], GROUPS.flatMap(keysOf), 'the groups’ columns, in order');
  assert.equal(LEDGER_COLUMNS.length, 38);
  for (const key of LEDGER_COLUMNS) assert.equal(LEDGER_GROUPS.filter((group) => group.columns.some((column) => column.key === key)).length, 1, `${key}: in exactly one group`);
  assert.equal(new Set(LEDGER_COLUMNS).size, 38, 'no column twice');
  // The names, each read from the one list: SHEETWORDS-01's, unchanged — only their order follows the groups.
  assert.deepEqual([...LEDGER_HEAD_WORDS], GROUPS.flatMap((group) => group[1].map(([, name]) => name)));
  for (const group of GROUPS) for (const [key, name] of group[1]) assert.equal(headWordOf(key), name, `${key} is said "${name}"`);
  assert.deepEqual([...HOST_HEADS], ['Access Type', 'Capacity', 'RSVP Deadline', 'Invitation Text']);
  // The bands are read from the same list: each group's name over its columns.
  assert.deepEqual(LEDGER_BANDS, GROUPS.map((group) => ({ words: group[0], span: group[1].length })));
  // The leaf imports nothing — any file may read a column's name from it.
  assert.doesNotMatch(code(LEAF), /(?:^|[\s;])import\b|\brequire\s*\(/, 'ledgerColumns.ts imports nothing');
  assert.match(code(LEAF), /export const LEDGER_GROUPS = \[\n/, 'the one list, typed whole');
  assert.match(code(LEAF), /export const LEDGER_COLUMNS: readonly LedgerColumn\[\] = GROUP_COLUMNS\.map\(\(column\) => column\.key\);/, 'LEDGER_COLUMNS read from it');
  assert.match(code(LEAF), /export const LEDGER_HEAD_WORDS: readonly string\[\] = GROUP_COLUMNS\.map\(\(column\) => column\.name\);/, 'LEDGER_HEAD_WORDS read from it');
  assert.match(code(LEAF), /export const HOST_HEADS: readonly string\[\] = \(\['host', 'spots', 'rsvpBy', 'invite'\] as const\)\.map\(\(column\) => headWordOf\(column\)\);/, 'HOST_HEADS read from it, never typed');
});

// ── G2 · THE ROW ────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('G2 THE ROW — drawn, every body row’s cells and the add row’s cells follow LEDGER_COLUMNS’ order; a full-width row spans all thirty-eight; the TOTAL row’s word spans the twenty-four columns before Account Code, then Financials’ ten, then a blank under each of Experience’s four — thirty-eight in all', async () => {
  const answer = await ANSWER;
  const html = drawSection(answer);
  const body = rowsIn(between(html, '<tbody>', '</tbody>'));
  const sheet = sheetRowsOf(body);
  assert.deepEqual(sheet.map((r) => attrOf(r.attrs, 'data-ledger-row')).sort(), answer.sheet.map((r) => r.key).sort(), 'every row of the sheet, drawn');
  assert.equal(sheet.length, 2);
  for (const row of sheet) assert.deepEqual(row.cells.map(keyOfCell), [...LEDGER_COLUMNS], `${attrOf(row.attrs, 'data-ledger-row')}: its cells in the groups’ order`);
  // The add row's cells follow the same order — it maps LEDGER_COLUMNS.
  assert.deepEqual(addRowOf(body).cells.map((cell) => attrOf(cell.attrs, 'data-ledger-expense-cell')), [...LEDGER_COLUMNS], 'the add row, in the groups’ order');
  // A full-width row keeps its span — every column.
  const wide = body.filter((r) => r.cells.length === 1);
  assert.ok(wide.length > 0, 'the add row’s line beneath it, drawn');
  for (const row of wide) assert.equal(attrOf(row.cells[0].attrs, 'colSpan'), String(LEDGER_COLUMNS.length), 'a full-width row spans all thirty-eight');
  // TOTAL: its word over the columns left of Account Code (24, worked out, never typed), then Financials' ten, then Experience's four, blank.
  const [total, ...more] = rowsIn(between(html, '<tfoot>', '</tfoot>'));
  assert.equal(more.length, 0, 'one TOTAL row');
  const [word, ...after] = total.cells;
  assert.deepEqual([word.tag, attrOf(word.attrs, 'colSpan')], ['th', '24']);
  assert.equal(LEDGER_COLUMNS.indexOf('account'), 24, 'twenty-four columns stand before Account Code');
  assert.deepEqual(after.map(keyOfTotal), [...keysOf(GROUPS[5]), ...keysOf(GROUPS[6])], 'Financials’ ten, then Experience’s four');
  assert.deepEqual(after.slice(10).map((cell) => cell.inner), ['', '', '', ''], 'a blank under each of Experience’s four');
  assert.equal(24 + after.length, LEDGER_COLUMNS.length, 'thirty-eight in all');
  // In the source: the word's span is worked out, never typed.
  assert.ok(code('src/components/workbench/operations/ledger/LedgerSection.tsx').includes("<th scope=\"row\" colSpan={LEDGER_COLUMNS.indexOf('account')} className={`${cell} text-left`}>{TOTAL_WORDS}</th>"));
});

// ── G3 · THE BAND ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('G3 THE BAND — drawn, one row above the heads: seven cells, each spanning its group’s columns and saying its name exactly, in the heads’ padding, semibold and secondary, no capitals and no letter spacing; spans that do not add up throw; a DataTable given no bands draws no band row', async () => {
  const answer = await ANSWER;
  const html = drawSection(answer);
  const [band, heads, ...more] = rowsIn(between(html, '<thead>', '</thead>'));
  assert.equal(more.length, 0, 'two rows in the head: the band, then the column names');
  assert.deepEqual([attrOf(band.attrs, 'data-ledger-bands'), attrOf(heads.attrs, 'data-ledger-bands')], ['true', null], 'the band row first, the names’ row under it');
  assert.deepEqual(band.cells.map((cell) => [cell.tag, Number(attrOf(cell.attrs, 'colSpan')), cell.inner]), GROUPS.map((group) => ['th', group[1].length, group[0]]), 'seven cells, each its group’s span and its name exactly');
  assert.ok(band.cells.every((cell) => attrOf(cell.attrs, 'data-ledger-band') === 'true'), 'each a band cell');
  assert.equal(heads.cells.length, LEDGER_COLUMNS.length);
  // Its look: left-aligned in the heads' padding, semibold, secondary — and the row carries no class: no capitals, no letter spacing (the names' row does).
  const padding = (classes: string): string[] => classes.split(' ').filter((c) => /^p[xy]-/.test(c));
  assert.deepEqual(padding(bandClass), padding(headClass), 'the heads’ padding');
  for (const cell of band.cells) for (const c of ['text-left', 'font-semibold', 'text-text-secondary', ...padding(headClass)]) assert.ok(classesOf(cell).includes(c), `a band cell is ${c}`);
  assert.equal(attrOf(band.attrs, 'class'), null, 'the band row carries no class');
  assert.equal(attrOf(heads.attrs, 'class'), 'text-text-faint uppercase tracking-wide', 'the names’ row as it was');
  for (const cell of band.cells) assert.ok(!classesOf(cell).some((c) => c === 'uppercase' || c.startsWith('tracking-')), 'no capitals, no letter spacing');
  // Spans that do not add up throw — a band is never drawn wrong.
  const offByOne = LEDGER_BANDS.map((b, i) => (i === 1 ? { ...b, span: b.span + 1 } : b));
  assert.throws(() => drawTable(answer.sheet, offByOne), /bands span 39 columns, and the table has 38/);
  assert.throws(() => bandStartsOf(LEDGER_BANDS.slice(1), LEDGER_COLUMNS.length), /bands span 31 columns, and the table has 38/);
  assert.deepEqual([...bandStartsOf(LEDGER_BANDS, LEDGER_COLUMNS.length)], [7, 11, 15, 19, 24, 34], 'where groups two to seven start');
  // Given no bands, the shared table draws as it did: one row of heads, no band row, no line.
  const plain = drawTable(answer.sheet);
  const [only, ...none] = rowsIn(between(plain, '<thead>', '</thead>'));
  assert.equal(none.length, 0, 'no band row');
  assert.equal(only.cells.length, LEDGER_COLUMNS.length);
  assert.doesNotMatch(plain, /\sdata-ledger-bands?="/, 'no band row, no band cell');
  assert.doesNotMatch(plain, /!border-l-2/, 'no line');
});

// ── G4 · THE LINES ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('G4 THE LINES — drawn, the group line on the first column of groups two to seven in the band, the heads, every body row, the add row and the TOTAL row — and on no other cell', async () => {
  const answer = await ANSWER;
  const html = drawSection(answer);
  assert.deepEqual(FIRSTS, ['country', 'book', 'vendor', 'host', 'account', 'what']);
  const starts = FIRSTS.map((key) => LEDGER_COLUMNS.indexOf(key));
  assert.deepEqual(starts, [7, 11, 15, 19, 24, 34]);
  // The line: 2px, the table's own line colour — important, over the class's 1px line between cells.
  assert.equal(BAND_LINE_CLASS, '!border-l-2 !border-l-border');
  const linedAt = (cells: readonly Cell[]): number[] => cells.flatMap((cell, i) => (lined(cell) ? [i] : []));
  // The band: every band but the first.
  const [band, heads] = rowsIn(between(html, '<thead>', '</thead>'));
  assert.deepEqual(linedAt(band.cells), [1, 2, 3, 4, 5, 6], 'the band — groups two to seven');
  // The heads.
  assert.deepEqual(linedAt(heads.cells), starts, 'the heads');
  // Every body row, and the add row.
  const body = rowsIn(between(html, '<tbody>', '</tbody>'));
  const sheet = sheetRowsOf(body);
  for (const row of sheet) assert.deepEqual(row.cells.filter(lined).map(keyOfCell), [...FIRSTS], `${attrOf(row.attrs, 'data-ledger-row')}: the line on each group’s first cell`);
  assert.deepEqual(addRowOf(body).cells.filter(lined).map((cell) => attrOf(cell.attrs, 'data-ledger-expense-cell')), [...FIRSTS], 'the add row');
  for (const row of body.filter((r) => r.cells.length === 1)) assert.equal(lined(row.cells[0]), false, 'a full-width row carries no line');
  // The TOTAL row: its word spans Schedule to Participation — no line — then Account Code's cell opens Financials, and the first blank opens Experience.
  const [total] = rowsIn(between(html, '<tfoot>', '</tfoot>'));
  assert.equal(lined(total.cells[0]), false, 'the word, at the row’s start');
  assert.deepEqual(total.cells.slice(1).filter(lined).map(keyOfTotal), ['account', 'what'], 'the TOTAL row');
  // And on no other cell: the section draws the line exactly as often as the cells above carry it.
  const expected = 6 + 6 + 6 * sheet.length + 6 + 2;
  assert.equal((html.match(/!border-l-2/g) ?? []).length, expected, 'nowhere else in the section');
  // One helper says which columns start a group, read from the groups' list: ledger.ts withGroupLine, over the bands' starts.
  assert.match(code(RULES), /const GROUP_STARTS = bandStartsOf\(LEDGER_BANDS, LEDGER_COLUMNS\.length\);\n\s*export const withGroupLine = \(column: LedgerColumn, className: string\): string => withBandLine\(className, GROUP_STARTS, LEDGER_COLUMNS\.indexOf\(column\)\);/);
});

// ── G5 · THE CSV ────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('G5 THE CSV — its header is the thirty-eight names in the groups’ order; a row’s fields follow it', async () => {
  const answer = await ANSWER;
  const csv = ledgerCsv(answer.sheet);
  assert.doesNotMatch(csv, /"/, 'no quoted field in these made-up lines — each splits at its commas');
  const [header, ...lines] = csv.split('\r\n');
  assert.equal(header, GROUPS.flatMap((group) => group[1].map(([, name]) => name)).join(','), 'the thirty-eight names, in the groups’ order');
  assert.deepEqual(lines.slice(-1), [''], 'each line ends with CRLF');
  const heads = header.split(',');
  const fieldsOf = (subcategory: string): string[] => {
    const found = lines.filter((line) => line.split(',')[heads.indexOf('Subcategory')] === subcategory);
    assert.equal(found.length, 1, `one line of ${subcategory}`);
    return found[0].split(',');
  };
  const lunch = fieldsOf('Noodles');
  assert.equal(lunch.length, 38, 'thirty-eight fields');
  for (const [head, value] of [['Day of Week', 'Thursday'], ['Start Date', '2027-03-04'], ['Country', 'Lowland'], ['State / Province', 'Gull Coast'], ['City', 'Port Lark'], ['Entity', 'Personal'], ['Vendor', 'Kestrel Noodle Cart'], ['Attendance Status', 'went'], ['Actual Cost', '9.50'], ['Description', 'lunch and a map'], ['Purpose', 'open by the dunes'], ['Reflection', 'warm broth'], ['Rating', '5']] as const) {
    assert.equal(lunch[heads.indexOf(head)], value, `${head}: ${value}`);
  }
  assert.deepEqual(lunch.slice(-4), ['lunch and a map', 'open by the dunes', 'warm broth', '5'], 'Experience’s four close the line');
  const walk = fieldsOf('Dune Walk');
  assert.equal(walk.length, 38);
  assert.deepEqual([walk[heads.indexOf('Attendance Status')], walk[heads.indexOf('Vendor')], walk.slice(-4)], ['planned', '', ['', '', '', '']]);
  // Each field is its column's own, column for column.
  for (const [i, column] of LEDGER_COLUMNS.entries()) {
    const spec = LEDGER_TABLE.find((c) => c.key === column) ?? assert.fail(`${column} in the table's spec`);
    assert.equal(heads[i], spec.label, `${column}: its name at ${i}`);
  }
});

// ── G6 · PINNED ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('G6 PINNED — the band and the column names both stick at the top, the names’ offset equal to the band’s height (one measure, 1.5rem); the band’s cells never wrap', async () => {
  // The class, compiled with the repo's own config: each rule is a class AND an element — or an attribute — and outranks what it stands over.
  const built = await postcss([tailwindcss({ ...tailwindConfig, content: [{ raw: LEDGER_TABLE_CLASS, extension: 'html' }] })]).process('@tailwind utilities;', { from: undefined });
  const compiled = [...built.css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), body: m[2].replace(/\s+/g, ' ').trim().replace(/;$/, '') }));
  const bodyOf = (selector: string): string => {
    const found = compiled.filter((rule) => rule.selector === selector);
    assert.equal(found.length, 1, `one rule for ${selector}`);
    return found[0].body;
  };
  /** The one rule over a descendant — `tail`, after the variant's own class — that sets `property`, whatever its measure. */
  const ruleOver = (tail: string, property: string): { readonly selector: string; readonly value: string } => {
    const found = compiled.filter((rule) => rule.selector.endsWith(` ${tail}`) && rule.body.startsWith(`${property}: `));
    assert.equal(found.length, 1, `one rule sets the ${property} of ${tail}`);
    return { selector: found[0].selector, value: found[0].body.slice(property.length + 2) };
  };
  const STICKY = '.\\[\\&_thead_th\\]\\:sticky thead th';
  const TOP = '.\\[\\&_thead_th\\]\\:top-0 thead th';
  const NOWRAP = '.\\[\\&_th\\[data-ledger-band\\]\\]\\:whitespace-nowrap th[data-ledger-band]';
  const WRAP = '.\\[\\&_th\\]\\:whitespace-normal th';
  // Both rows stick: every head cell is sticky; the band at the top.
  assert.equal(bodyOf(STICKY), 'position: sticky');
  assert.equal(bodyOf(TOP), 'top: 0px');
  // ONE MEASURE: the band stands exactly its height, and the names stick at exactly that offset — whatever the measure, the two are one.
  const height = ruleOver('th[data-ledger-band]', 'height');
  const offset = ruleOver('tr[data-ledger-bands]+tr th', 'top');
  assert.equal(offset.value, height.value, 'the names’ offset is the band’s height');
  assert.equal(height.value, '1.5rem', 'h-6: the band’s one line (1rem) and its padding (0.25rem above and below)');
  // The band never wraps.
  assert.equal(bodyOf(NOWRAP), 'white-space: nowrap');
  assert.equal(bodyOf(WRAP), 'white-space: normal', 'the class’s own rule for every head cell, which the band’s outranks');
  // Each outranks what it stands over: [classes and attributes, elements] — the first count decides.
  const weight = (selector: string): [number, number] => {
    const tail = selector.slice(selector.indexOf(' ') + 1);
    return [1 + (tail.match(/\[/g) ?? []).length, (tail.match(/(?:^|[\s+>~])[a-z]+/g) ?? []).length];
  };
  assert.deepEqual([weight(offset.selector), weight(TOP)], [[2, 3], [1, 2]], 'the names’ offset outranks the head’s top-0');
  assert.deepEqual([weight(NOWRAP), weight(WRAP)], [[2, 1], [1, 1]], 'the band’s nowrap outranks the head’s wrap');
  // Said together, in one place: the class's last three, the two measures side by side; the note above the constant says why.
  assert.deepEqual(LEDGER_TABLE_CLASS.split(' ').slice(-3), ['[&_th[data-ledger-band]]:whitespace-nowrap', '[&_th[data-ledger-band]]:h-6', '[&_tr[data-ledger-bands]+tr_th]:top-6']);
  assert.match(comments(RULES), /SHEETGROUPS-01 \(Alex, 2026-12-21\): THE BAND AND THE HEADS STAY PINNED[^\n]*ONE MEASURE, 1\.5rem/);
  // Drawn: the band row is the head's first row, each of its cells a band cell; the names' row stands right after it — the offset's `+`.
  const thead = between(drawSection(await ANSWER), '<thead>', '</thead>');
  assert.match(thead, /^<thead><tr data-ledger-bands="true">(?:<th colSpan="\d+" class="[^"]*" data-ledger-band="true">[^<]*<\/th>){7}<\/tr><tr class="text-text-faint uppercase tracking-wide">/);
});

// ── G7 · TAB ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('G7 TAB — from each typed cell, Tab opens the next typed cell to its right, in LEDGER_COLUMNS’ order (a hosted event’s four are one box, left as one); the last opens none', () => {
  // The same thirty-one typed columns — every column but the seven worked out — read in the sheet's order.
  const worked: readonly LedgerColumn[] = ['day', 'account', 'days', 'dailyCost', 'variance', 'match', 'underOver'];
  assert.equal(TYPED_COLUMNS.length, 31);
  // Walked cell by cell: Tab from each opens the first typed column to its right in the sheet's order.
  for (const column of LEDGER_COLUMNS.filter((c) => isTypedColumn(c))) {
    // The box a cell opens: a hosted event's four open one, left from its last — INVITE.
    const leaves = isHostColumn(column) ? LEDGER_COLUMNS.indexOf('invite') : LEDGER_COLUMNS.indexOf(column);
    const right = LEDGER_COLUMNS.slice(leaves + 1).find((c) => isTypedColumn(c)) ?? null;
    assert.equal(nextOpeningColumn(column), right, `Tab from ${column}: ${right ?? 'none'}`);
  }
  assert.equal(nextOpeningColumn('stars'), null, 'Rating, the last, opens none');
  assert.deepEqual([...TYPED_COLUMNS], LEDGER_COLUMNS.filter((column) => !worked.includes(column)), 'the typed columns, in the sheet’s order');
  assert.deepEqual(['frequency', 'location', 'description', 'bookedViaTag', 'went', 'actual'].map((c) => nextOpeningColumn(c as (typeof TYPED_COLUMNS)[number])), ['country', 'book', 'vendor', 'host', 'budget', 'what'], 'across each group’s edge, to the right');
});
