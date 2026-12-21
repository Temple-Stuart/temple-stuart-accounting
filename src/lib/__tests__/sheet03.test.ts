/**
 * SHEET-03 (Alex, 2026-11-29) — BOOKINGS ARE ROWS, THE BUDGET SPREADS THEM OVER THEIR DAYS; CATEGORY ADDS AN ACCOUNT.
 *
 * PART 1 — A BOOKING'S DAYS. A one-off may cover days: COVERS FROM to COVERS TO (operations_routines.covers_from / covers_to — both or
 * neither, TO after FROM, a one-off's alone: the routines routes and the migration's CHECK). The sheet prints them after BUDGET with DAYS
 * (TO less FROM — its nights) and DAILY COST (BUDGET over DAYS, half up to the cent), both worked out in BUDGET's tint; either typed cell
 * opens ONE box holding both days; "+ expense" takes them in two boxes after BUDGET; FREQUENCY on a covered one-off is refused, and so are
 * COVERS and an END DATE on a recurring "+ expense" row.
 *
 * PART 2 — THE PASTE PLACES BOOKINGS. A pasted row whose Days is more than 1 is placed as a new one-off by "+ expense"'s own rule: its END DATE its
 * End Date (blank — its Start Date), its COVERS its Covers From and Covers To, its BUDGET its Total (USD). Those three cells are read on a booking
 * alone, each refusal on its own cell; a kind picked as a plan refuses a booking; a booking already on the sheet lands on it and keeps its days and price.
 *
 * PART 3 — THE BUDGET COUNTS A BOOKING ON ITS DAYS. A covered one-off's line of P cents is spread over its D days (days.ts buildBookingBudgetLines):
 * day k carries ⌊P·(k+1)/D⌋ − ⌊P·k/D⌋, the days sum to P; the Budget report and its drill take it in place of the one line on its START DATE.
 *
 * PART 4 — CATEGORY ADDS AN ACCOUNT. The time sheet's CATEGORY box offers "+ add an account": CODE and NAME, Enter POSTs an expense account to the
 * book's chart, the list is read again and the new account picked and saved; refused, the route's own words. The chart's read fails loud.
 *
 * HERMETIC: the sheet is driven over a fixture built the Budget's own way (budget/days.ts buildRoutineBudgetLines) — no database, no
 * network, the only clock the `now` handed in. Every plan, place, amount and day below is made up. Source is read with comments stripped
 * (the reader law); no pin names a line number.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
Object.assign(globalThis, { React }); // the COVERS box is drawn — its JSX reads React as a global under tsx (sheet02.test.ts's way)
import { code, comments } from '../sourceText';
import { BudgetDaysError, buildBookingBudgetLines, buildRoutineBudgetLines, occurrenceKey, type RoutinePlanInput } from '../budget/days';
import type { RoutineWords } from '../budget/planLines';
import { BudgetInputError, budgetCellResponse, budgetReportResponse, parseCellQuery, toReportEntity, toRoutinePlanInput, type BudgetChartRow, type EntityRow, type RoutineRow } from '../budget/reportInputs';
import { ROUTINE_BUDGET_SELECT, toRoutineBudgetInput, type RoutineBudgetRow } from '../operations/routineBudgetInputs';
import { COVERS_BOTH_WORDS, COVERS_ONE_OFF_WORDS, COVERS_ORDER_WORDS, isOnceRRule } from '../operations/rruleHelpers';
import {
  BOOKING_BUDGET_WORDS, BOOKING_PLAN_WORDS, BOOKING_PRICE_WORDS, CHARGE_TOTAL_WORDS, ON_TIME_SHEET_KEYS, PASTE_BOOKING_HEADS, PASTE_READ_HEADS, PASTE_WORKED_OUT_HEADS, TOTAL_AHEAD_WORDS,
  blankCellWords, bookingCoversStandWords, bookingDaysWords, bookingPriceStandsWords, countsWords, dayTypedWords as pasteDayWords, kindKeyOf, notReadLines, pasteKindsOf, pasteShown, placePaste, readPaste,
  type Paste, type PasteContext, type PastePick, type PastePlacement,
} from '../operations/pasteRows';
import ColumnBox from '../../components/workbench/operations/ledger/ColumnBox';
import CoaSelect, { ADD_ACCOUNT_WORDS, chartUnreadWords, readChart } from '../../components/workbench/operations/routines/CoaSelect';
import { addExpenseAccount } from '../../components/workbench/operations/ledger/ledgerWrites';
import {
  COVERS_BOX_WORDS, COVERS_ONE_BLANK_WORDS, COVERS_REPEAT_WORDS, EMPTY_EXPENSE, EXPENSE_FIELDS, EXPENSE_FIELD_WORDS, LEDGER_COLUMNS, // RECUR-02 (2026-12-01): COVERS_RECURRING_WORDS imported here until then — the refusal is lifted
  LEDGER_CSV, LEDGER_HEAD_WORDS, LEDGER_TABLE, MONEY_HEAD_WORDS, NEVER_OPENS_WORDS, NO_COLUMN_FILTERS, NO_MONEY_FILTER, NO_VALUE_FILTER, PLAN_CELLS,
  AMOUNT_ZERO_WORDS, DAY_COVERS_WORDS, TYPED_COLUMNS, boxTextOf, budgetCellWords, endDateBeforeWords, lengthMinutesOf, cellCentsOf, cellOpens, cellWordsOf, columnKind, coversDaysOf, coversPickOf, // RECUR-01 (2026-11-30): RECURRING_END_DATE_WORDS imported here until then — the refusal is lifted
  coversPickText, coversUnreadWords, dailyCostCentsOf, dayTypedWords, expenseInput, headWordOf, ledgerCsv, ledgerOf, oneOffBody, planCellWrite,
  planMinutesOf, routineClocksOf, routineSchedulesOf, sortRows, type LedgerEditingPlan, type LedgerInput, type LedgerSheetRow,
} from '../operations/ledger';

const RULES = 'src/lib/operations/ledger.ts';
const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';
const FORM = 'src/components/workbench/operations/ledger/ExpenseForm.tsx';
const CREATE_ROUTE = 'src/app/api/operations/routines/route.ts';
const PATCH_ROUTE = 'src/app/api/operations/routines/[id]/route.ts';
const MIGRATION = 'prisma/migrations/20261129150000_sheet_03_covers/migration.sql';

// ── THE FIXTURE ──────────────────────────────────────────────────────────────

const ZONE = 'Atlantic/Reykjavik'; // UTC the year round — a local clock is the instant's own
const FROM = '2027-06-28'; // a Monday
const TO = '2027-07-25'; // four weeks on, a Sunday
const NOW = new Date('2027-06-01T12:00:00.000Z'); // before every row — each is still ahead
/** A one-off's rule at a clock — the create route's own shape. */
const once = (clock: string): string => `FREQ=DAILY;COUNT=1;BYHOUR=${Number(clock.slice(0, 2))};BYMINUTE=${Number(clock.slice(3, 5))};BYSECOND=0`;
const routine = (over: Partial<RoutinePlanInput> & { id: string; name: string; scheduleRrule: string }): RoutinePlanInput => ({
  entityId: 'P', entityType: 'personal', timezone: ZONE, startDate: null, endDate: null, covers: null, removedDays: [], budgetAmount: null, coaCode: null, steps: [], startTime: null, endTime: null, role: 'place', ...over,
});
/** A one-off "+ expense" makes: its dated name, its one line — the TYPE, its budget and code; the days it covers, or none. */
const oneOff = (id: string, type: string, day: string, clock: string, budget: number, covers: RoutinePlanInput['covers']): RoutinePlanInput => routine({
  id, name: `${type} · ${day} ${clock}`, scheduleRrule: once(clock), startDate: day, endDate: day, covers,
  steps: [{ id: `${id}-line`, stepOrder: 1, budgetAmount: budget, coaCode: '6400', durationMinutes: null, timeOfDay: null }],
});
const ROUTINES: RoutinePlanInput[] = [
  // A stay: $100.00 over three nights.
  oneOff('hostel', 'Harbor Hostel', '2027-06-28', '15:00', 100, { from: '2027-06-28', to: '2027-07-01' }),
  // A rental: $500.00 over thirty nights, across a month's end.
  oneOff('moped', 'Moped Hire', '2027-07-20', '10:00', 500, { from: '2027-07-20', to: '2027-08-19' }),
  // A flight: one day, no days covered.
  oneOff('air', 'Coast Air', '2027-06-28', '07:00', 85, null),
  // A plan: every Monday — it repeats, so it covers none.
  routine({ id: 'ferry', name: 'Ferry Pass', scheduleRrule: 'FREQ=WEEKLY;BYDAY=MO;BYHOUR=8;BYMINUTE=0;BYSECOND=0', startDate: FROM,
    steps: [{ id: 'ferry-line', stepOrder: 1, budgetAmount: 12, coaCode: '6400', durationMinutes: null, timeOfDay: null }] }),
];
const WORDS = new Map<string, RoutineWords>(ROUTINES.map((r): [string, RoutineWords] => [r.id, {
  name: r.name, timezone: r.timezone, steps: new Map(r.steps.map((s) => [s.id, { activity: r.name.includes(' · ') ? r.name.slice(0, r.name.indexOf(' · ')) : r.name, timeOfDay: null }])),
}]));
const built = buildRoutineBudgetLines(ROUTINES, FROM, TO);
const INPUT: LedgerInput = {
  from: FROM, to: TO, now: NOW, records: [], links: [], hosts: [], lines: built.lines, open: [], notPlaced: built.notPlaced, lineItems: new Map([...WORDS.values()].flatMap((w) => [...w.steps.keys()].map((id): [string, null] => [id, null]))) /* ITEMS-01 (2026-12-01): each active line's own ITEMS — none here */, routines: WORDS, roles: new Map(ROUTINES.map((r): [string, string] => [r.id, r.role])), // HOST-03 (2026-12-18): the input says its hosted events — none here
  locations: new Map(ROUTINES.map((r): [string, null] => [r.id, null])), once: new Map(ROUTINES.map((r): [string, boolean] => [r.id, isOnceRRule(r.scheduleRrule)])),
  clocks: routineClocksOf(ROUTINES), schedules: routineSchedulesOf(ROUTINES), subAccounts: [], minutes: planMinutesOf(ROUTINES), vendors: [], places: new Map(ROUTINES.map((r): [string, string | null] => [r.id, null])) /* ROWPLACE-01 (2026-11-30): each routine's own place — none here; `stays: []` until then */,
  accounts: [{ entityId: 'P', code: '6400', name: 'Travel' }], books: [{ id: 'P', entityType: 'personal' }],
};
const ledger = ledgerOf(INPUT);
const rowOf = (name: string, day: string): LedgerSheetRow => {
  const found = ledger.sheet.filter((r) => r.description === name && r.day === day);
  assert.equal(found.length, 1, `${name} on ${day}: one row`);
  return found[0];
};
const planOf = (row: LedgerSheetRow): LedgerEditingPlan => {
  const entry = ledger.editing[row.key];
  if (!entry.plan) return assert.fail(`${row.key} has no plan line`);
  return entry;
};
const HOSTEL = rowOf('Harbor Hostel', '2027-06-28');
const MOPED = rowOf('Moped Hire', '2027-07-20');
const AIR = rowOf('Coast Air', '2027-06-28');
const FERRY = rowOf('Ferry Pass', '2027-07-05');
const FOUR = ['coversFrom', 'coversTo', 'days', 'dailyCost'] as const;
const wordsOf = (row: LedgerSheetRow): string[] => FOUR.map((c) => cellWordsOf(row, c));
/** The blank row as he types the stay — every box the rule requires, and its days. */
const DRAFT = { ...EMPTY_EXPENSE, day: '2027-06-28', time: '15:00', name: 'Harbor Hostel', amount: '100.00', coa: '6400', book: 'P', coversFrom: '2027-06-28', coversTo: '2027-07-01' };
const read = (over: Partial<typeof DRAFT>) => expenseInput({ ...DRAFT, ...over }, ZONE, NOW);

// ── PART 1 · T1 THE THIRTY COLUMNS ───────────────────────────────────────────

test('P1-T1 thirty columns: COVERS FROM · COVERS TO · DAYS · DAILY COST after BUDGET — three VALUE columns and a MONEY one, each with its filter; COVERS FROM and COVERS TO typed plan cells, DAYS and DAILY COST worked out in their own words', () => {
  assert.equal(LEDGER_COLUMNS.length, 38); // VIA-01 (2026-11-30): BOOKED VIA and its tag after INSTAGRAM TAG — 30 until then · PLANWHY-01 (2026-12-04): WHY after BOOKED VIA INSTAGRAM TAG — 32 until then // RECWHAT-01 (2026-12-05): thirty-four — WHAT after NOTES; 33 until then // HOST-03 (2026-12-18): thirty-eight — HOST · SPOTS · RSVP BY · INVITE after WHY; 34 until then
  assert.deepEqual(LEDGER_COLUMNS.slice(LEDGER_COLUMNS.indexOf('budget'), LEDGER_COLUMNS.indexOf('budget') + 6), ['budget', 'coversFrom', 'coversTo', 'days', 'dailyCost', 'actual']);
  assert.deepEqual(FOUR.map(headWordOf), ['Coverage Start', 'Coverage End', 'Coverage Days', 'Cost per Day']); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(LEDGER_HEAD_WORDS.slice(25, 31), ['Budgeted Cost', 'Coverage Start', 'Coverage End', 'Coverage Days', 'Cost per Day', 'Actual Cost']); // VIA-01 (2026-11-30): BOOKED VIA and its tag before them — slice(20, 26) until then · PLANWHY-01 (2026-12-04): WHY before them — slice(22, 28) until then // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE before them — slice(23, 29) until then · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETGROUPS-01 (2026-12-21): slice(25, 31) — WHY and STARS stand after them now, in Experience; slice(27, 33) until then
  assert.deepEqual(LEDGER_TABLE.map((c) => c.label), [...LEDGER_HEAD_WORDS]);
  assert.deepEqual(FOUR.map(columnKind), ['value', 'value', 'value', 'money'], 'the days and their count a checklist; the daily cost a min and a max');
  assert.deepEqual(FOUR.map((c) => NO_COLUMN_FILTERS[c]), [NO_VALUE_FILTER, NO_VALUE_FILTER, NO_VALUE_FILTER, NO_MONEY_FILTER]);
  assert.deepEqual(MONEY_HEAD_WORDS, ['Budgeted Cost', 'Cost per Day', 'Actual Cost', 'Variance', 'Transaction Match'], 'DAILY COST right-aligned, as money'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // Typed: the two days, after BUDGET, a one-off's own plan cells; DAYS and DAILY COST never open, each saying how it is worked out.
  assert.deepEqual(TYPED_COLUMNS.slice(TYPED_COLUMNS.indexOf('budget'), TYPED_COLUMNS.indexOf('budget') + 3), ['budget', 'coversFrom', 'coversTo']);
  assert.ok(!(TYPED_COLUMNS as readonly string[]).includes('days') && !(TYPED_COLUMNS as readonly string[]).includes('dailyCost'));
  assert.deepEqual(PLAN_CELLS.slice(-2), ['coversFrom', 'coversTo']);
  assert.equal(NEVER_OPENS_WORDS.days, 'worked out — Coverage End less Coverage Start; on a recurring row 1, its own day'); // RECUR-03 (2026-12-02): DAYS and DAILY COST say a recurring row's case too — its own day · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(NEVER_OPENS_WORDS.dailyCost, 'worked out — Budgeted Cost ÷ Coverage Days; on a recurring row its Budgeted Cost'); // RECUR-03 (2026-12-02): DAYS and DAILY COST say a recurring row's case too — its own day · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(Object.keys(NEVER_OPENS_WORDS), ['day', 'account', 'days', 'dailyCost', 'variance', 'match', 'underOver'], 'in the sheet’s order');
  // The blank row: two boxes after BUDGET, labelled by their head words.
  assert.deepEqual(EXPENSE_FIELDS.slice(EXPENSE_FIELDS.indexOf('amount'), EXPENSE_FIELDS.indexOf('amount') + 3), ['amount', 'coversFrom', 'coversTo']);
  assert.deepEqual([EXPENSE_FIELD_WORDS.coversFrom, EXPENSE_FIELD_WORDS.coversTo], ['Coverage Start', 'Coverage End']); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.match(code(RULES), /coversFrom: headWordOf\('coversFrom'\), coversTo: headWordOf\('coversTo'\)/, 'none typed');
});

// ── PART 1 · T2 THE FOUR CELLS' WORDS ────────────────────────────────────────

test('P1-T2 the four cells: the two days as stored, DAYS their nights, DAILY COST BUDGET over DAYS half up to the cent — $100.00 over 3 is $33.33, $500.00 over 30 is $16.67; "—" on a row that covers nothing, DAILY COST "—" with no BUDGET; DAYS sorts as a number', () => {
  assert.deepEqual(wordsOf(HOSTEL), ['2027-06-28', '2027-07-01', '3', '$33.33']);
  assert.deepEqual(wordsOf(MOPED), ['2027-07-20', '2027-08-19', '30', '$16.67'], 'across the month’s end');
  assert.deepEqual(wordsOf(AIR), ['—', '—', '—', '—'], 'a row that covers nothing');
  assert.deepEqual(wordsOf(FERRY), ['2027-07-05', '2027-07-05', '1', '$12'], 'a day of a repeating plan covers its own day — its date, 1, its BUDGET'); // RECUR-03 (2026-12-02): RECUR-03: a plan's day covers its own day — '—' four times, and 'a plan covers nothing', until then
  assert.deepEqual(wordsOf({ ...HOSTEL, cents: null }), ['2027-06-28', '2027-07-01', '3', '—'], 'no BUDGET: no DAILY COST, the days still counted');
  assert.deepEqual([cellCentsOf(HOSTEL, 'dailyCost'), cellCentsOf(MOPED, 'dailyCost'), cellCentsOf(AIR, 'dailyCost')], [3333, 1667, null]);
  // Half up to the cent, nothing else: the exact cent, a half, under a half, over a half.
  const daily = (cents: number, from: string, to: string): number | null => dailyCostCentsOf({ key: 'stay', day: '2027-06-28', recurring: 'one-time', cents, covers: { from, to } }); // RECUR-03 (2026-12-02): a one-time row, as a booking is — what it covers is read by rowCoversOf now
  assert.deepEqual([daily(10000, '2027-06-28', '2027-07-01'), daily(50000, '2027-07-20', '2027-08-19')], [3333, 1667]);
  assert.deepEqual([daily(1000, '2027-06-28', '2027-07-06'), daily(1001, '2027-06-28', '2027-06-30'), daily(1003, '2027-06-28', '2027-06-30'), daily(999, '2027-06-28', '2027-06-30'), daily(1, '2027-06-28', '2027-07-01')], [125, 501, 502, 500, 0]);
  assert.equal(dailyCostCentsOf({ key: 'stay', day: '2027-06-28', recurring: 'one-time', cents: null, covers: { from: '2027-06-28', to: '2027-07-01' } }), null); // RECUR-03 (2026-12-02): a one-time row
  assert.equal(dailyCostCentsOf({ key: 'stay', day: '2027-06-28', recurring: 'one-time', cents: 10000, covers: null }), null); // RECUR-03 (2026-12-02): a one-time row
  // DAYS: TO less FROM — one night; across a year's end.
  assert.deepEqual([coversDaysOf({ covers: { from: '2027-06-28', to: '2027-06-29' } }), coversDaysOf({ covers: { from: '2027-12-30', to: '2028-01-02' } }), coversDaysOf({ covers: null })], [1, 3, null]);
  // DAYS sorts as a number — nine before thirty (as text "30" would come first).
  const nine = { ...HOSTEL, key: 'nine', covers: { from: '2027-06-28', to: '2027-07-07' } };
  assert.deepEqual(sortRows([MOPED, nine, HOSTEL], { column: 'days', direction: 'asc' }).map((r) => coversDaysOf(r)), [3, 9, 30]);
});

// ── PART 1 · T3 THE SECTION, THE TINT, THE CSV ───────────────────────────────

test('P1-T3 the section draws the four after BUDGET — COVERS FROM and COVERS TO open as typed cells, untinted; DAYS and DAILY COST carry BUDGET’s tint and never open; the TOTAL row has an empty cell under each; the CSV carries all four', () => {
  const s = code(SECTION);
  const row = s.slice(s.indexOf('data-ledger-row={row.key}'), s.indexOf('{open !== null && open.key === row.key && ('));
  const cells = [...row.matchAll(/<td className=\{`([^\n]*?)`\} data-ledger-cell="([a-z-]+)"([^\n]*?)<\/td>/g)].map((m) => ({ name: m[2], tinted: m[1].includes('${NOT_TYPED_TINT}'), rest: m[3] }));
  const at = cells.findIndex((c) => c.name === 'budget');
  assert.deepEqual(cells.slice(at, at + 6).map((c) => [c.name, c.tinted]), [['budget', true], ['covers-from', false], ['covers-to', false], ['days', true], ['daily-cost', true], ['actual', false]]);
  for (const [name, column] of [['covers-from', 'coversFrom'], ['covers-to', 'coversTo']] as const) {
    const cell = cells.find((c) => c.name === name);
    assert.ok(cell !== undefined && cell.rest.includes(`onClick={(e) => clickCell(e, row, '${column}')}>{boxIn(row, '${column}') ?? cellWordsOf(row, '${column}')}`), `${name}: its click, its box, its words`);
  }
  for (const name of ['days', 'daily-cost']) assert.ok(!cells.find((c) => c.name === name)?.rest.includes('onClick'), `${name}: worked out, never opened`);
  assert.match(s, /column=\{isHostColumn\(column\) \? 'hosting' : column === 'coversFrom' \|\| column === 'coversTo' \? 'covers' : column\}/, 'either day opens the one box holding both'); // HOST-03 (2026-12-18): a hosted event's four come first on the line, to their one box ('hosting'); COVERS' two as they were — `column={column === 'coversFrom' || …}` until then
  const tfoot = s.slice(s.indexOf('<tfoot>'), s.indexOf('</tfoot>'));
  assert.ok(tfoot.includes('data-ledger-total-budget>') && tfoot.indexOf('data-ledger-total-budget>') < tfoot.indexOf('data-ledger-total-covers-from'));
  assert.ok(tfoot.includes('<td className={cell} data-ledger-total-covers-from /><td className={cell} data-ledger-total-covers-to /><td className={cell} data-ledger-total-days /><td className={cell} data-ledger-total-daily-cost />'), 'an empty cell under each — no total of days or of a daily cost');
  // The CSV: the days as stored, DAYS a number, DAILY COST dollars with two decimals; empty fields on a row that covers nothing.
  assert.deepEqual(FOUR.map((c) => LEDGER_CSV[c](HOSTEL)), ['2027-06-28', '2027-07-01', '3', '33.33']);
  assert.deepEqual(FOUR.map((c) => LEDGER_CSV[c](MOPED)), ['2027-07-20', '2027-08-19', '30', '16.67']);
  assert.deepEqual(FOUR.map((c) => LEDGER_CSV[c](AIR)), ['', '', '', '']);
  const [head, line] = ledgerCsv([HOSTEL]).split('\r\n');
  assert.ok(head.includes(',Budgeted Cost,Coverage Start,Coverage End,Coverage Days,Cost per Day,Actual Cost,')); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  const fields = line.split(',');
  assert.deepEqual(FOUR.map((c) => fields[LEDGER_COLUMNS.indexOf(c)]), ['2027-06-28', '2027-07-01', '3', '33.33']);
  assert.equal(fields[LEDGER_COLUMNS.indexOf('budget')], '100.00');
});

// ── PART 1 · T4 THE COVERS BOX AND ITS WRITE ─────────────────────────────────

test('P1-T4 the COVERS box: either day opens ONE box holding both (its value "FROM/TO"); Enter sends the routines PATCH { covers_from, covers_to }; both blank takes the days off; one blank, a day that is no day, or TO not after FROM refused before anything is sent; moving START DATE or END DATE leaves COVERS where it is', () => {
  // The box's one value, both ways.
  assert.deepEqual([boxTextOf(HOSTEL, 'coversFrom', ledger.editing[HOSTEL.key]), boxTextOf(HOSTEL, 'coversTo', ledger.editing[HOSTEL.key]), boxTextOf(AIR, 'coversFrom', ledger.editing[AIR.key])], ['2027-06-28/2027-07-01', '2027-06-28/2027-07-01', '']);
  assert.deepEqual([coversPickOf('2027-06-28/2027-07-01'), coversPickOf(''), coversPickOf('2027-06-28/'), coversPickOf(' 2027-06-28 / 2027-07-01 '), coversPickOf('2027-06-28'), coversPickOf('a/b/c')],
    [{ from: '2027-06-28', to: '2027-07-01' }, { from: '', to: '' }, { from: '2027-06-28', to: '' }, { from: '2027-06-28', to: '2027-07-01' }, null, null]);
  assert.deepEqual([coversPickText({ from: '2027-06-28', to: '2027-07-01' }), coversPickText({ from: '', to: '' }), coversPickText({ from: '', to: '2027-07-01' })], ['2027-06-28/2027-07-01', '', '/2027-07-01']);
  // Drawn: a group worded by both heads, two date boxes, the first focused when the cell opens.
  const box = renderToStaticMarkup(createElement(ColumnBox, { column: 'covers', value: '2027-06-28/2027-07-01', onChange: () => undefined, autoFocus: true }));
  assert.equal(COVERS_BOX_WORDS, 'Coverage Start and Coverage End'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.match(box, /^<span role="group" aria-label="Coverage Start and Coverage End" data-ledger-expense-box="covers"><input type="date" aria-label="Coverage Start" [^>]*data-ledger-covers-from="true" autofocus="" value="2027-06-28"\/><input type="date" aria-label="Coverage End" [^>]*data-ledger-covers-to="true" value="2027-07-01"\/><\/span>$/); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.match(renderToStaticMarkup(createElement(ColumnBox, { column: 'covers', value: '', onChange: () => undefined })), /aria-label="Coverage Start"[^>]*value=""\/><input type="date" aria-label="Coverage End"[^>]*value=""\/>/); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.throws(() => renderToStaticMarkup(createElement(ColumnBox, { column: 'covers', value: 'a/b/c', onChange: () => undefined })), /COVERS holds "a\/b\/c" — no text its box writes/);
  // The write: both days → the PATCH; either cell writes the same.
  const plan = planOf(HOSTEL);
  for (const column of ['coversFrom', 'coversTo'] as const) {
    assert.deepEqual(planCellWrite(HOSTEL, plan, column, '2027-06-29/2027-07-02'), { ok: true, write: { to: 'routine', routineId: 'hostel', body: { covers_from: '2027-06-29', covers_to: '2027-07-02' } } });
  }
  assert.deepEqual(planCellWrite(HOSTEL, plan, 'coversFrom', ''), { ok: true, write: { to: 'routine', routineId: 'hostel', body: { covers_from: null, covers_to: null } } }, 'both blank: the days come off');
  assert.deepEqual(planCellWrite(AIR, planOf(AIR), 'coversTo', '2027-06-28/2027-06-30'), { ok: true, write: { to: 'routine', routineId: 'air', body: { covers_from: '2027-06-28', covers_to: '2027-06-30' } } }, 'a one-off that covered nothing takes its days');
  // Refused before anything is sent.
  assert.equal(COVERS_ONE_BLANK_WORDS, 'type both days — Coverage Start and Coverage End — or neither'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(planCellWrite(HOSTEL, plan, 'coversFrom', '2027-06-29/'), { ok: false, words: COVERS_ONE_BLANK_WORDS });
  assert.deepEqual(planCellWrite(HOSTEL, plan, 'coversTo', '/2027-07-02'), { ok: false, words: COVERS_ONE_BLANK_WORDS });
  assert.deepEqual(planCellWrite(HOSTEL, plan, 'coversFrom', '2027-07-02/2027-06-29'), { ok: false, words: COVERS_ORDER_WORDS }, 'TO before FROM — in the route’s words');
  assert.deepEqual(planCellWrite(HOSTEL, plan, 'coversFrom', '2027-06-29/2027-06-29'), { ok: false, words: COVERS_ORDER_WORDS }, 'a booking covers at least one day');
  assert.deepEqual(planCellWrite(HOSTEL, plan, 'coversFrom', '2027-06-31/2027-07-02'), { ok: false, words: dayTypedWords('2027-06-31') });
  assert.deepEqual(planCellWrite(HOSTEL, plan, 'coversTo', '2027-06-29/soon'), { ok: false, words: dayTypedWords('soon') });
  assert.deepEqual(planCellWrite(HOSTEL, plan, 'coversFrom', '2027-06-29'), { ok: false, words: coversUnreadWords('2027-06-29') });
  // START DATE and END DATE move the row's days, never its COVERS.
  for (const [column, typed] of [['date', '2027-06-29'], ['endDate', '2027-06-29']] as const) {
    const write = planCellWrite(HOSTEL, plan, column, typed);
    if (!write.ok || write.write.to !== 'routine') return assert.fail(`${column}: a write of the routine`);
    assert.ok(!('covers_from' in write.write.body) && !('covers_to' in write.write.body), `${column} leaves COVERS where it is`);
  }
});

// ── PART 1 · T5 A REPEATING ROW · T6 FREQUENCY ON A COVERED ONE-OFF ──────────

test('P1-T5 (re-pointed by RECUR-03, 2026-12-02 — in their own words: a recurring row covers its own day; refused as its other plan cells are until then) COVERS FROM and COVERS TO on a day of a repeating plan are refused before the box opens', () => {
  for (const column of ['coversFrom', 'coversTo'] as const) {
    assert.equal(cellOpens(column, FERRY, ledger.recording[FERRY.key], ledger.editing[FERRY.key]).refusal, DAY_COVERS_WORDS, column); // RECUR-03 (2026-12-02): it covers its own day — REPEATING_ROW_WORDS('Ferry Pass') until then
    assert.equal(cellOpens(column, HOSTEL, ledger.recording[HOSTEL.key], ledger.editing[HOSTEL.key]).refusal, null, `${column} opens on a one-off`);
  }
});

test('P1-T6 FREQUENCY on a covered one-off is refused before anything is sent — "a booking does not repeat — take its COVERS off first"; a one-off that covers nothing still becomes a plan', () => {
  assert.equal(COVERS_REPEAT_WORDS, 'a booking does not repeat — take its COVERS off first');
  assert.deepEqual(planCellWrite(HOSTEL, planOf(HOSTEL), 'frequency', 'FREQ=WEEKLY;BYDAY=MO'), { ok: false, words: COVERS_REPEAT_WORDS });
  assert.deepEqual(planCellWrite(MOPED, planOf(MOPED), 'frequency', 'FREQ=MONTHLY;BYMONTHDAY=20'), { ok: false, words: COVERS_REPEAT_WORDS });
  const plain = planCellWrite(AIR, planOf(AIR), 'frequency', 'FREQ=WEEKLY;BYDAY=MO');
  assert.ok(plain.ok && plain.write.to === 'plan', 'no COVERS: the plan write, as before');
});

// ── PART 1 · T7 "+ EXPENSE" ──────────────────────────────────────────────────

test('P1-T7 "+ expense": COVERS FROM and COVERS TO after BUDGET — both or neither, each a day, TO after FROM, a one-time row’s alone, each refusal on its own box; oneOffBody sends them; an END DATE on a recurring row refused by name', () => {
  const both = read({});
  if (!both.ok) return assert.fail(`refused: ${both.message}`);
  assert.deepEqual(both.value.covers, { from: '2027-06-28', to: '2027-07-01' });
  const body = oneOffBody(both.value);
  assert.deepEqual([body.covers_from, body.covers_to, body.start_date, body.end_date], ['2027-06-28', '2027-07-01', '2027-06-28', '2027-06-28']);
  const neither = read({ coversFrom: '', coversTo: '' });
  if (!neither.ok) return assert.fail(`refused: ${neither.message}`);
  assert.equal(neither.value.covers, null);
  assert.deepEqual([oneOffBody(neither.value).covers_from, oneOffBody(neither.value).covers_to], ['', ''], 'none — empty, as the form’s other blanks; the route reads them as null');
  // Each refusal, on its own box.
  assert.deepEqual(read({ coversTo: '' }), { ok: false, field: 'coversTo', message: COVERS_ONE_BLANK_WORDS });
  assert.deepEqual(read({ coversFrom: '' }), { ok: false, field: 'coversFrom', message: COVERS_ONE_BLANK_WORDS });
  assert.deepEqual(read({ coversFrom: '2027-02-30' }), { ok: false, field: 'coversFrom', message: dayTypedWords('2027-02-30') });
  assert.deepEqual(read({ coversTo: 'later' }), { ok: false, field: 'coversTo', message: dayTypedWords('later') });
  assert.deepEqual(read({ coversTo: '2027-06-28' }), { ok: false, field: 'coversTo', message: COVERS_ORDER_WORDS });
  assert.deepEqual(read({ coversTo: '2027-06-27' }), { ok: false, field: 'coversTo', message: COVERS_ORDER_WORDS });
  const weekly = { recurring: 'recurring', frequency: 'FREQ=WEEKLY;BYDAY=MO', end: '16:00' }; // a plan with a START TIME takes an END TIME (SHEET-02's rule)
  // COVERS on a recurring row: the days it repeats within, its BUDGET their total — RECUR-02 (2026-12-01); COVERS_RECURRING_WORDS — 'a booking does not repeat — leave COVERS blank on a recurring row' — pinned here, and the row refused by it, until then.
  const within = read(weekly); assert.ok(within.ok && within.value.covers === null && within.value.until === '2027-07-01' && within.value.share !== null && within.value.share.days === 1 && within.value.amount === '100.00', 'Mondays from 2027-06-28 through 2027-07-01: one day, its BUDGET whole; no COVERS kept'); // RECUR-02 (2026-12-01): { ok: false, field: 'coversFrom', message: COVERS_RECURRING_WORDS } until then
  assert.ok(read({ ...weekly, coversFrom: '', coversTo: '' }).ok, 'a recurring row with no COVERS, as before');
  // An END DATE on a recurring row: the plan's last day — RECUR-01 (2026-11-30); refused by name (RECURRING_END_DATE_WORDS) until then, dropped without a word before that.
  const lastDay = read({ ...weekly, coversFrom: '', coversTo: '', endDate: '2027-07-05' }); // RECUR-01 (2026-11-30): RECURRING_END_DATE_WORDS — 'a plan has no END DATE yet — leave END DATE blank on a recurring row' — pinned here until then
  assert.ok(lastDay.ok && lastDay.value.until === '2027-07-05' && lastDay.value.endDate === lastDay.value.day && oneOffBody(lastDay.value).end_date === '2027-07-05', 'its last day: `until`, sent as end_date; endDate its START DATE'); // RECUR-01 (2026-11-30): { ok: false, field: 'endDate', message: RECURRING_END_DATE_WORDS } until then
  assert.ok(read({ endDate: '2027-06-29' }).ok, 'a one-time row keeps its later END DATE');
  // The blank row draws the two boxes after BUDGET's; DAYS and DAILY COST are worked out once it is saved.
  const f = code(FORM);
  assert.match(f, /case 'coversFrom': return <ColumnBox column="coversFrom" value=\{draft\.coversFrom\} onChange=\{set\('coversFrom'\)\} \/>;\n\s*case 'coversTo': return <ColumnBox column="coversTo" value=\{draft\.coversTo\} onChange=\{set\('coversTo'\)\} \/>;/);
  for (const column of ['days', 'dailyCost']) assert.match(f, new RegExp(`case '${column}': return <span title=\\{ROW_LATER_WORDS\\} data-ledger-expense-later>\\{ROW_LATER_MARK\\}</span>;`));
  assert.deepEqual([EMPTY_EXPENSE.coversFrom, EMPTY_EXPENSE.coversTo], ['', '']);
});

// ── PART 1 · T8 THE ROUTES · T9 THE LOADER · T10 THE MIGRATION ───────────────

test('P1-T8 the two routines routes, read as text: covers_from and covers_to read as end_date is, each refused by name — both or neither, TO after FROM, a one-off’s alone (a PATCH that makes a covered one-off repeat too); saved; every gate where it stood', () => {
  assert.equal(COVERS_BOTH_WORDS, "covers_from and covers_to are a booking's days — send both, or neither");
  assert.equal(COVERS_ORDER_WORDS, 'covers_to must be after covers_from — a booking covers at least one day');
  assert.equal(COVERS_ONE_OFF_WORDS, "a booking's days are a one-off's — this plan repeats");
  const at = (s: string, needle: string): number => { const i = s.indexOf(needle); assert.ok(i >= 0, needle); return i; };
  // POST: the gates, then the body; the days read after end_date's order rule; the one-off refusal once the cadence is known; both saved.
  const create = code(CREATE_ROUTE).slice(code(CREATE_ROUTE).indexOf('export async function POST('));
  assert.ok(at(create, 'const userEmail = await getVerifiedEmail();') < at(create, 'const user = await prisma.users.findFirst(') && at(create, 'const user = await prisma.users.findFirst(') < at(create, 'const body = (await request.json()) as Partial<RoutineForm>;'));
  assert.ok(at(create, "message: 'end_date must be on or after start_date'") < at(create, "const coversFromResult = parseDateOrNull(body.covers_from, 'covers_from');"));
  assert.match(create, /const coversFromResult = parseDateOrNull\(body\.covers_from, 'covers_from'\);\n\s*if \(coversFromResult\.error\) return coversFromResult\.error;\n\s*const coversToResult = parseDateOrNull\(body\.covers_to, 'covers_to'\);\n\s*if \(coversToResult\.error\) return coversToResult\.error;\n\s*if \(\(coversFromResult\.value === null\) !== \(coversToResult\.value === null\)\) \{\n\s*return NextResponse\.json\(\{ error: 'Validation', field: coversFromResult\.value === null \? 'covers_from' : 'covers_to', message: COVERS_BOTH_WORDS \}, \{ status: 400 \}\);\n\s*\}\n\s*if \(coversFromResult\.value && coversToResult\.value && coversToResult\.value <= coversFromResult\.value\) \{\n\s*return NextResponse\.json\(\{ error: 'Validation', field: 'covers_to', message: COVERS_ORDER_WORDS \}, \{ status: 400 \}\);/);
  assert.ok(at(create, 'const once = isOnceRRule(schedule_rrule);') < at(create, "if (!once && coversFromResult.value !== null) {\n      return NextResponse.json({ error: 'Validation', field: 'covers_from', message: COVERS_ONE_OFF_WORDS }, { status: 400 });"));
  assert.match(create, /covers_from: coversFromResult\.value, covers_to: coversToResult\.value,/);
  // PATCH: the gates, the row by id AND user, then the body; the pair sent together or not at all; the repeat refusal before the window's rule.
  const patch = code(PATCH_ROUTE).slice(code(PATCH_ROUTE).indexOf('export async function PATCH('));
  assert.ok(at(patch, 'const userEmail = await getVerifiedEmail();') < at(patch, 'const existing = await loadAuthorizedRoutine(id, user.id);') && at(patch, 'const existing = await loadAuthorizedRoutine(id, user.id);') < at(patch, 'const body = (await request.json()) as Partial<RoutineForm>;'));
  assert.ok(patch.includes("if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });"), 'a row not the caller’s: 404');
  assert.ok(at(patch, 'if (effectiveStart && effectiveEnd && effectiveStart > effectiveEnd) {') < at(patch, 'let covered = existing.covers_from !== null;'));
  assert.match(patch, /let covered = existing\.covers_from !== null;\n\s*if \('covers_from' in body \|\| 'covers_to' in body\) \{\n\s*const from = parseDateOrNull\(body\.covers_from, 'covers_from'\);\n\s*if \(from\.error\) return from\.error;\n\s*const to = parseDateOrNull\(body\.covers_to, 'covers_to'\);\n\s*if \(to\.error\) return to\.error;\n\s*if \(!\('covers_from' in body\) \|\| !\('covers_to' in body\) \|\| \(from\.value === null\) !== \(to\.value === null\)\) \{[\s\S]*?message: COVERS_BOTH_WORDS \}, \{ status: 400 \}\);\n\s*\}\n\s*if \(from\.value && to\.value && to\.value <= from\.value\) \{\n\s*return NextResponse\.json\(\{ error: 'Validation', field: 'covers_to', message: COVERS_ORDER_WORDS \}, \{ status: 400 \}\);\n\s*\}\n\s*data\.covers_from = from\.value;\n\s*data\.covers_to = to\.value;\n\s*covered = from\.value !== null;\n\s*\}/);
  const repeat = at(patch, "if (!isOnceRRule(nextRrule) && covered) {\n      return NextResponse.json({ error: 'Validation', field: 'covers_from', message: COVERS_ONE_OFF_WORDS }, { status: 400 });");
  assert.ok(at(patch, 'const nextRrule = ') < repeat && repeat < at(patch, "if (('start_time' in body || 'end_time' in body) && effectiveStartTime !== null && effectiveEndTime === null && !isOnceRRule(nextRrule)) {"));
  assert.ok(repeat < at(patch, 'routine = await prisma.$transaction(async (tx) => { await lockRoutine(tx, id, user.id); const hostHeld = await hostedRowsHeld(tx, user.id, id, now); const row = await tx.operations_routines.update({'), 'refused before anything is written'); // HOST-03b (2026-12-18): the edit's own write, in the ONE transaction that holds the routine's row — 'routine = await prisma.operations_routines.update({' until then
});

test('P1-T9 the loader reads both days and the plan input carries them — "YYYY-MM-DD" each, or null; one without the other is the read’s error, by name; the sheet’s schedule carries them', () => {
  assert.equal(ROUTINE_BUDGET_SELECT.covers_from, true);
  assert.equal(ROUTINE_BUDGET_SELECT.covers_to, true);
  const day = (iso: string): Date => new Date(`${iso}T00:00:00.000Z`);
  const loaderRow: RoutineBudgetRow = {
    id: 'hostel', name: 'Harbor Hostel · 2027-06-28 15:00', is_active: true, role: 'place', end_date: day('2027-06-28'), budget_amount: null, coa_code: null, schedule_rrule: once('15:00'), timezone: ZONE,
    start_date: day('2027-06-28'), removed_days: [], start_time: null, end_time: null, covers_from: day('2027-06-28'), covers_to: day('2027-07-01'), steps: [],
  };
  const loaded = toRoutineBudgetInput(loaderRow);
  assert.deepEqual([loaded.covers_from, loaded.covers_to], [day('2027-06-28'), day('2027-07-01')]);
  assert.deepEqual([toRoutineBudgetInput({ ...loaderRow, covers_from: null, covers_to: null }).covers_from, toRoutineBudgetInput({ ...loaderRow, covers_from: null, covers_to: null }).covers_to], [null, null]);
  const row: RoutineRow = {
    id: 'hostel', name: 'Harbor Hostel · 2027-06-28 15:00', budget_amount: null, coa_code: null, schedule_rrule: once('15:00'), timezone: ZONE, start_date: day('2027-06-28'), end_date: day('2027-06-28'),
    removed_days: [], steps: [], start_time: null, end_time: null, covers_from: day('2027-06-28'), covers_to: day('2027-07-01'), role: 'place',
  };
  const book = toReportEntity({ id: 'P', name: 'Personal', entity_type: 'personal' });
  assert.deepEqual(toRoutinePlanInput(row, book).covers, { from: '2027-06-28', to: '2027-07-01' });
  assert.equal(toRoutinePlanInput({ ...row, covers_from: null, covers_to: null }, book).covers, null);
  for (const half of [{ covers_from: null }, { covers_to: null }]) {
    assert.throws(() => toRoutinePlanInput({ ...row, ...half }, book), (e: unknown) => e instanceof BudgetInputError && e.code === 'covers-unreadable' && /routine hostel holds one of covers_from and covers_to without the other/.test(e.message));
  }
  assert.deepEqual(routineSchedulesOf(ROUTINES).get('hostel')?.covers, { from: '2027-06-28', to: '2027-07-01' });
  assert.equal(routineSchedulesOf(ROUTINES).get('ferry')?.covers, null);
  assert.deepEqual(planOf(HOSTEL).schedule.covers, { from: '2027-06-28', to: '2027-07-01' }, 'the editing entry holds them');
});

test('P1-T10 the migration, read as text: two nullable DATE columns and one CHECK — both or neither, TO after FROM — on operations_routines and nothing else; no backfill; authored, not applied; schema.prisma holds the two columns and no CHECK', () => {
  const statements = code(MIGRATION).split(';').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
  assert.deepEqual(statements, [
    'ALTER TABLE "operations_routines" ADD COLUMN "covers_from" DATE, ADD COLUMN "covers_to" DATE',
    'ALTER TABLE "operations_routines" ADD CONSTRAINT "operations_routines_covers_check" CHECK ((covers_from IS NULL AND covers_to IS NULL) OR (covers_from IS NOT NULL AND covers_to IS NOT NULL AND covers_to > covers_from))',
  ], 'the two columns, the CHECK — nothing else');
  assert.doesNotMatch(code(MIGRATION), /\bUPDATE\b|\bINSERT\b|\bDELETE\b|NOT NULL DEFAULT|\bDROP\b/, 'no row written, nothing dropped');
  const header = comments(MIGRATION);
  for (const words of ['NO BACKFILL', 'AUTHORED, NOT APPLIED', 'scripts/migrate-gate.ts', 'prisma migrate deploy']) assert.ok(header.includes(words), `the header says: ${words}`);
  const schema = code('prisma/schema.prisma');
  assert.match(schema, /\n {2}covers_from {19}DateTime\? @db\.Date\n {2}covers_to {21}DateTime\? @db\.Date\n/);
  assert.doesNotMatch(schema, /covers_check/, 'schema.prisma holds no CHECK');
});

// ── PART 2 · THE PASTE PLACES BOOKINGS ───────────────────────────────────────

const PASTE_HEADS = [...PASTE_READ_HEADS, ...PASTE_BOOKING_HEADS] as const;
type Typed = Partial<Record<(typeof PASTE_HEADS)[number], string>>;
/** The rows under a header that carries every read column and a booking's three. */
const pasted = (...rows: readonly Typed[]): Paste => {
  const read = readPaste([PASTE_HEADS.join('\t'), ...rows.map((typed) => PASTE_HEADS.map((head) => (head in typed ? typed[head] : '')).join('\t'))].join('\n'));
  if (!read.ok) return assert.fail(`refused: ${read.words}`);
  return read.value;
};
const PASTE_CONTEXT: PasteContext = {
  books: [{ id: 'P', name: 'Home', entityType: 'personal' }], sheet: [], recording: {}, charts: { P: [{ id: 'acct-6400', code: '6400', name: 'Travel' }] }, subAccounts: { P: [] },
  vendors: [], zone: ZONE, now: NOW,
};
const UNDER_TRAVEL: PastePick = { kind: 'oneOff', code: '6400' };
/** The paste placed, every kind read picked as `pick`. */
const placedAll = (paste: Paste, pick: PastePick, context: PasteContext = PASTE_CONTEXT): PastePlacement[] => {
  const picks: Record<string, PastePick> = {};
  for (const row of paste.rows) if (row.kind === 'read') picks[kindKeyOf(row.cells)] = pick;
  return placePaste(paste, picks, context);
};
const one = (typed: Typed, pick: PastePick = UNDER_TRAVEL, context: PasteContext = PASTE_CONTEXT): PastePlacement => placedAll(pasted(typed), pick, context)[0];
/** The stay as his sheet holds it: $100.00 over three nights. */
const STAY: Typed = { 'Start Date': '6/28/27', 'Start Time': '3:00 PM', Category: 'Travel', Entity: 'Personal', Type: 'Harbor Hostel', 'Total (USD)': '$100.00', Days: '3', 'Covers From': '6/28/27', 'Covers To': '7/1/27' };
/** The rental: $500.00 over thirty nights across a month's end, no Start Time — a charge on its date. */
const RENTAL: Typed = { 'Start Date': '7/20/27', Category: 'Travel', Entity: 'Personal', Type: 'Moped Hire', 'Total (USD)': '$500.00', Days: '30', 'Covers From': '7/20/27', 'Covers To': '8/19/27' };
const refusal = (placement: PastePlacement): [string, string] => (placement.kind === 'refused' ? [placement.head, placement.why] : assert.fail(`placed as ${placement.kind}`));

test('P2-T1 the heads: End Date, Covers From and Covers To leave the worked-out list — read on a booking alone, said on their own line; Daily Cost (USD) stays worked out; none is ever "not one of the sheet’s columns"', () => {
  assert.deepEqual([...PASTE_BOOKING_HEADS], ['End Date', 'Covers From', 'Covers To']);
  assert.deepEqual([...PASTE_WORKED_OUT_HEADS], ['Daily Cost (USD)', 'Under/Over']);
  const paste = pasted(STAY);
  assert.deepEqual([paste.booking, paste.workedOut, paste.unknown], [['End Date', 'Covers From', 'Covers To'], [], []]);
  assert.deepEqual(notReadLines(paste), ['read on a booking alone (Days more than 1): End Date, Covers From, Covers To']);
  const sheetCopy = readPaste(['Start Date\tCategory\tEntity\tType\tVendor\tcovers to\tDaily Cost (USD)\tEND DATE', '6/28/27\tTravel\tPersonal\tHarbor Hostel\t\t7/1/27\t$33.33\t'].join('\n'));
  if (!sheetCopy.ok) return assert.fail(sheetCopy.words);
  assert.deepEqual(notReadLines(sheetCopy.value), ["worked out by the app, or a booking's — not read: Daily Cost (USD)", 'read on a booking alone (Days more than 1): End Date, Covers To'], 'each list on its own line, by the sheet’s own head words, in either case');
  assert.equal(readPaste(`${PASTE_HEADS.join('\t')}\tcovers from\n6/28/27`).ok, false, 'a booking’s head twice is refused as a read one twice is');
});

test('P2-T2 a booking is placed as a new one-off by "+ expense"’s rule — END DATE its End Date (blank: its Start Date), COVERS its two days, BUDGET its Total (USD); its Total is not said as unwritten; a charge on its date too; past its time, recorded as any one-off', () => {
  const stay = one(STAY);
  if (stay.kind !== 'oneOff') return assert.fail(`placed as ${stay.kind}`);
  assert.deepEqual([stay.values.day, stay.values.endDate, stay.values.covers, stay.values.amount, stay.budgetCents, stay.start, stay.minutes], ['2027-06-28', '2027-06-28', { from: '2027-06-28', to: '2027-07-01' }, '100.00', 10000, '15:00', null]);
  assert.deepEqual([stay.happened, stay.notWritten], [{ kind: 'planned' }, []], 'still ahead — and its Total (USD) is written, as its price: not said');
  const body = oneOffBody(stay.values);
  assert.deepEqual([body.covers_from, body.covers_to, body.end_date, body.lines[0].budget_amount], ['2027-06-28', '2027-07-01', '2027-06-28', '100.00'], 'the save sends the days and the price');
  const shown = pasteShown(pasted(STAY), [stay])[0];
  assert.equal(shown.sheet[ON_TIME_SHEET_KEYS.indexOf('budget')], budgetCellWords(10000));
  // An End Date and an End Time: the stop runs to that day and clock — its minutes the sheet's own length, so its END DATE is the End Date it holds.
  const timed = one({ ...STAY, 'End Date': '7/1/27', 'End Time': '11:00 AM' });
  if (timed.kind !== 'oneOff') return assert.fail(`placed as ${timed.kind}`);
  assert.deepEqual([timed.values.endDate, timed.end, timed.minutes], ['2027-07-01', '11:00', lengthMinutesOf('2027-06-28', '15:00', '2027-07-01', '11:00')]);
  assert.equal(timed.minutes, 3 * 1440 - 240);
  // A booking with no Start Time is a charge on its date: its Total (USD) its price, never said as unwritten.
  const rental = one(RENTAL);
  if (rental.kind !== 'oneOff') return assert.fail(`placed as ${rental.kind}`);
  assert.deepEqual([rental.start, rental.values.covers, rental.budgetCents, rental.notWritten], [null, { from: '2027-07-20', to: '2027-08-19' }, 50000, []]);
  assert.ok(!rental.notWritten.includes(CHARGE_TOTAL_WORDS) && !stay.notWritten.includes(TOTAL_AHEAD_WORDS));
  // Past its time: recorded went with its Total (USD), as any one-off of the paste is.
  const late = one(STAY, UNDER_TRAVEL, { ...PASTE_CONTEXT, now: new Date('2027-07-10T12:00:00.000Z') });
  if (late.kind !== 'oneOff') return assert.fail(`placed as ${late.kind}`);
  assert.deepEqual([late.happened, late.values.actualCents, late.budgetCents], [{ kind: 'went', cents: 10000, items: null, notes: null, what: null }, 10000, 10000]); // RECWHAT-01 (2026-12-05) (2/2): what happened carries the row's what too — none typed
  assert.equal(countsWords([stay, rental]), '2 rows read · 0 on a plan · 2 one-offs (2 new) · 0 waiting for a pick · 0 that cannot be placed · 0 dates with nothing on them', 'a booking is counted as a one-off');
});

test('P2-T3 each refusal on its own cell: Covers From or Covers To blank or no day (the paste’s words for a day); Days not the nights they cover; no Total (USD); a Budget (USD) typed; an End Date that is no day or before Start Date; Total (USD) 0; a kind picked as a plan', () => {
  assert.deepEqual(refusal(one({ ...STAY, 'Covers From': '' })), ['Covers From', blankCellWords('Covers From')]);
  assert.deepEqual(refusal(one({ ...STAY, 'Covers To': '' })), ['Covers To', blankCellWords('Covers To')]);
  assert.deepEqual(refusal(one({ ...STAY, 'Covers To': '8/32/27' })), ['Covers To', pasteDayWords('8/32/27')]);
  assert.equal(pasteDayWords('8/32/27'), '"8/32/27" is not a day (M/D/YY)');
  assert.deepEqual(refusal(one({ ...STAY, Days: '4' })), ['Days', bookingDaysWords(4, 3)]);
  assert.equal(bookingDaysWords(4, 3), 'Days 4 is not Covers To less Covers From (3)');
  assert.deepEqual(refusal(one({ ...STAY, 'Covers From': '7/1/27', 'Covers To': '6/28/27' })), ['Days', 'Days 3 is not Covers To less Covers From (-3)'], 'days the wrong way round never match a Days above 1');
  assert.deepEqual(refusal(one({ ...STAY, 'Total (USD)': '' })), ['Total (USD)', BOOKING_PRICE_WORDS]);
  assert.equal(BOOKING_PRICE_WORDS, "a booking's price is its Total (USD) — blank here");
  assert.deepEqual(refusal(one({ ...STAY, 'Budget (USD)': '$90.00' })), ['Budget (USD)', BOOKING_BUDGET_WORDS]);
  assert.equal(BOOKING_BUDGET_WORDS, "a booking's budget is its price, its Total (USD) — leave Budget (USD) blank");
  assert.deepEqual(refusal(one({ ...STAY, 'End Date': 'checkout' })), ['End Date', pasteDayWords('checkout')]);
  assert.deepEqual(refusal(one({ ...STAY, 'End Date': '6/27/27' })), ['End Date', endDateBeforeWords('2027-06-28', '2027-06-27')], '"+ expense"’s own words, under the cell it was filled from');
  assert.deepEqual(refusal(one({ ...STAY, 'Total (USD)': '0' })), ['Total (USD)', AMOUNT_ZERO_WORDS], 'its price is its BUDGET — refused under the Total (USD)');
  assert.deepEqual(refusal(one(STAY, { kind: 'plan', plan: 'Harbor Hostel' })), ['Category', BOOKING_PLAN_WORDS]);
  assert.equal(BOOKING_PLAN_WORDS, 'a booking is a one-off — pick an account for its kind');
});

test('P2-T4 a booking already on the sheet lands on it as any row does — its COVERS and its price are not written over, each said only when the row’s differ', () => {
  const onSheet: PasteContext = { ...PASTE_CONTEXT, sheet: ledger.sheet, recording: ledger.recording };
  const same = one(STAY, UNDER_TRAVEL, onSheet);
  if (same.kind !== 'plan') return assert.fail(`placed as ${same.kind}`);
  assert.deepEqual([same.standing, same.stop.key, same.notWritten], [true, HOSTEL.key, [TOTAL_AHEAD_WORDS]], 'the same days and price: nothing said of them');
  const other = one({ ...STAY, Days: '4', 'Covers To': '7/2/27', 'Total (USD)': '$120.00' }, UNDER_TRAVEL, onSheet);
  if (other.kind !== 'plan') return assert.fail(`placed as ${other.kind}`);
  assert.deepEqual(other.notWritten, [TOTAL_AHEAD_WORDS, bookingCoversStandWords({ from: '2027-06-28', to: '2027-07-01' }), bookingPriceStandsWords(10000)]);
  assert.equal(bookingCoversStandWords({ from: '2027-06-28', to: '2027-07-01' }), 'Covers From, Covers To — not written: this stop already stands covering 2027-06-28 to 2027-07-01 — the paste does not change the days a booking covers');
  assert.equal(bookingPriceStandsWords(10000), 'Total (USD) — not written as its price: this stop already stands at $100.00 — the paste does not change a price');
  // A stop that covers nothing, at the same price: its days are said, its price is not.
  const flight = one({ 'Start Date': '6/28/27', 'Start Time': '7:00 AM', Category: 'Travel', Entity: 'Personal', Type: 'Coast Air', 'Total (USD)': '$85.00', Days: '2', 'Covers From': '6/28/27', 'Covers To': '6/30/27' }, UNDER_TRAVEL, onSheet);
  if (flight.kind !== 'plan') return assert.fail(`placed as ${flight.kind}`);
  assert.deepEqual([flight.stop.key, flight.notWritten], [AIR.key, [TOTAL_AHEAD_WORDS, bookingCoversStandWords(null)]]);
  assert.equal(bookingCoversStandWords(null), 'Covers From, Covers To — not written: this stop already stands covering no days — the paste does not change the days a booking covers');
});

test('P2-T5 any other row reads no End Date, Covers From or Covers To — whatever they hold; Days of 1 is no booking', () => {
  const plain: Typed = { 'Start Date': '6/28/27', 'Start Time': '7:00 AM', Category: 'Travel', Entity: 'Personal', Type: 'Coast Air', 'Budget (USD)': '85', 'End Date': 'next week', 'Covers From': 'soon', 'Covers To': '??' };
  for (const typed of [plain, { ...plain, Days: '1' }]) {
    const [row] = pasted(typed).rows;
    if (row.kind !== 'read') return assert.fail(`not read: ${row.kind}`);
    assert.equal(row.cells.booking, null);
    const placed = one(typed);
    if (placed.kind !== 'oneOff') return assert.fail(`placed as ${placed.kind}`);
    assert.deepEqual([placed.values.endDate, placed.values.covers, placed.budgetCents], ['2027-06-28', null, 8500], 'its END DATE its Start Date; no days; its BUDGET its Budget (USD), as before');
  }
});

test('P2-T6 the kinds: a booking’s kind is listed with the others — a booking and a stop of one Entity, Category and Type are one kind', () => {
  const paste = pasted(STAY, { ...STAY, Days: '', 'Covers From': '', 'Covers To': '', 'Start Date': '7/5/27', 'Budget (USD)': '30' }, RENTAL);
  const kinds = pasteKindsOf(paste);
  assert.deepEqual(kinds.map((kind) => [kind.label, kind.rows]), [['Personal · Travel › Harbor Hostel', 2], ['Personal · Travel › Moped Hire', 1]]);
  assert.equal(kinds[0].key, kindKeyOf({ entity: 'Personal', category: 'Travel', type: 'Harbor Hostel' }));
});

// ── PART 3 · THE BUDGET COUNTS A BOOKING ON ITS DAYS ─────────────────────────

const [HOSTEL_PLAN, MOPED_PLAN, AIR_PLAN, FERRY_PLAN] = ROUTINES;
const sumOf = (lines: readonly { readonly cents: number }[]): number => lines.reduce((total, l) => total + l.cents, 0);
const atDay = (day: string): Date => new Date(`${day}T00:00:00.000Z`);
/** A plan as the loader reads its routine — the Budget report's own rows. */
const loaded = (plan: RoutinePlanInput): RoutineRow => ({
  id: plan.id, name: plan.name, budget_amount: null, coa_code: null, schedule_rrule: plan.scheduleRrule, timezone: plan.timezone, start_date: plan.startDate === null ? null : atDay(plan.startDate),
  end_date: plan.endDate === null ? null : atDay(plan.endDate), removed_days: [], start_time: null, end_time: null, role: plan.role,
  covers_from: plan.covers === null ? null : atDay(plan.covers.from), covers_to: plan.covers === null ? null : atDay(plan.covers.to),
  steps: plan.steps.map((s) => ({ id: s.id, is_active: true, budget_amount: s.budgetAmount, coa_code: s.coaCode, step_order: s.stepOrder, activity: plan.name.slice(0, plan.name.indexOf(' · ')), time_of_day: null, duration_minutes: null })),
});
const BOOK: EntityRow = { id: 'P', name: 'Personal', entity_type: 'personal' };
const TRAVEL_CHART: BudgetChartRow[] = [{ entity_id: 'P', code: '6400', name: 'Travel', account_type: 'expense', balance_type: 'D', is_archived: false }];
const NO_TRAVEL = { blocks: [], leftOut: { plannedDaily: 0, plannedNoInstants: 0, plannedOneInstant: 0, segmentsNoInstants: 0, segmentsOneInstant: 0 }, readFrom: '2026-12-30T00:00:00.000Z', readTo: '2028-01-03T00:00:00.000Z', records: [] };
const BOOKED_ROWS = [HOSTEL_PLAN, MOPED_PLAN, AIR_PLAN].map(loaded);
const TODAY = '2027-05-15'; // before every row — each month a future one, its budget listed in full
const drillOf = (from: string, to: string) => {
  const query = parseCellQuery(new URLSearchParams({ book: 'P', account: '6400', from, to, asOf: TODAY }), TODAY);
  if (!query.ok) return assert.fail(query.refusal.message);
  return budgetCellResponse(query, { book: BOOK, chart: TRAVEL_CHART, routines: BOOKED_ROWS, tasks: [], ledger: [], planVendors: [], supersession: NO_TRAVEL });
};

test('P3-T1 one booking’s line of P cents over D days: day k carries ⌊P·(k+1)/D⌋ − ⌊P·k/D⌋ — $100.00 over 3 is 33.33 · 33.33 · 33.34; every P over every D sums to P exactly; one line a covered day, keyed by the one-off’s own occurrence, on its line’s code and book', () => {
  const stay = buildBookingBudgetLines([HOSTEL_PLAN], '2027-06-01', '2027-07-31');
  assert.deepEqual(stay.lines.map((l) => [l.day, l.cents, l.code, l.entityId, l.source]), [['2027-06-28', 3333, '6400', 'P', 'routine'], ['2027-06-29', 3333, '6400', 'P', 'routine'], ['2027-06-30', 3334, '6400', 'P', 'routine']]);
  assert.equal(sumOf(stay.lines), 10000);
  const key = occurrenceKey({ routineId: 'hostel', lineId: 'hostel-line', instant: new Date('2027-06-28T15:00:00.000Z') });
  assert.ok(stay.lines.every((l) => l.sourceId === key), 'every day keyed by the one-off’s own occurrence');
  assert.deepEqual(stay.notPlaced, []);
  // A negative figure (R5 keeps one) by the same floors: ⌊−100/3⌋ = −34 first — never truncated toward 0.
  assert.deepEqual(buildBookingBudgetLines([{ ...HOSTEL_PLAN, steps: [{ ...HOSTEL_PLAN.steps[0], budgetAmount: -1 }] }], '2027-06-01', '2027-07-31').lines.map((l) => l.cents), [-34, -33, -33]);
  for (const cents of [0, 1, 2, 99, 100, 10000, 50000, 99999, 123457, -100, -1]) {
    for (const nights of [1, 2, 3, 7, 30, 31]) {
      const to = new Date(Date.parse('2027-06-28T00:00:00.000Z') + nights * 86_400_000).toISOString().slice(0, 10);
      const plan: RoutinePlanInput = { ...HOSTEL_PLAN, covers: { from: '2027-06-28', to }, steps: [{ ...HOSTEL_PLAN.steps[0], budgetAmount: cents / 100 }] };
      const built = buildBookingBudgetLines([plan], '2027-06-01', '2027-08-31');
      assert.deepEqual([built.lines.length, sumOf(built.lines)], [nights, cents], `${cents} over ${nights}`);
      for (const l of built.lines) assert.ok(l.cents === Math.floor(cents / nights) || l.cents === Math.ceil(cents / nights), `${cents} over ${nights}: ${l.cents} is a floor or a ceiling`);
    }
  }
});

test('P3-T2 a booking across a month’s end counts in both months, each its own days — $500.00 over 30 nights from Jul 20: 12 days and $200.00 in July, 18 days and $300.00 in August; COVERS TO holds nothing', () => {
  const july = buildBookingBudgetLines([MOPED_PLAN], '2027-07-01', '2027-07-31');
  const august = buildBookingBudgetLines([MOPED_PLAN], '2027-08-01', '2027-08-31');
  assert.deepEqual([july.lines.length, sumOf(july.lines), july.lines[0].day, july.lines[july.lines.length - 1].day], [12, 20000, '2027-07-20', '2027-07-31']);
  assert.deepEqual([august.lines.length, sumOf(august.lines), august.lines[0].day, august.lines[august.lines.length - 1].day], [18, 30000, '2027-08-01', '2027-08-18']);
  assert.equal(sumOf(july.lines) + sumOf(august.lines), 50000);
  assert.ok(!august.lines.some((l) => l.day === '2027-08-19'), 'COVERS TO is the morning it ends — no night of it');
  assert.deepEqual([...new Set([...july.lines, ...august.lines].map((l) => l.cents))].sort(), [1666, 1667], 'never more than a cent apart');
});

test('P3-T3 a booking that starts before the range counts its days inside it — its START DATE need not be in the range; buildRoutineBudgetLines’ one line on that day would count nothing there', () => {
  const late = buildBookingBudgetLines([HOSTEL_PLAN], '2027-06-29', '2027-07-31');
  assert.deepEqual(late.lines.map((l) => [l.day, l.cents]), [['2027-06-29', 3333], ['2027-06-30', 3334]]);
  assert.deepEqual(buildRoutineBudgetLines([HOSTEL_PLAN], '2027-06-29', '2027-07-31').lines, [], 'the one line, on the 28th, outside the range');
  assert.deepEqual(buildBookingBudgetLines([HOSTEL_PLAN], '2027-07-01', '2027-07-31'), { lines: [], notPlaced: [] }, 'COVERS TO, the 1st, holds nothing');
  assert.deepEqual(buildBookingBudgetLines([MOPED_PLAN], '2027-08-10', '2027-08-12').lines.map((l) => l.day), ['2027-08-10', '2027-08-11', '2027-08-12'], 'a range inside the booking: each of its days');
});

test('P3-T4 a booking with no money contributes nothing and lists nothing; one with no account is listed on each covered day in the range, with its share; a covered plan that repeats, or days not in order, thrown by name', () => {
  const free: RoutinePlanInput = { ...HOSTEL_PLAN, steps: [{ ...HOSTEL_PLAN.steps[0], budgetAmount: null }] };
  assert.deepEqual(buildBookingBudgetLines([free], '2027-06-01', '2027-07-31'), { lines: [], notPlaced: [] });
  const uncoded: RoutinePlanInput = { ...HOSTEL_PLAN, steps: [{ ...HOSTEL_PLAN.steps[0], coaCode: null }] };
  const listed = buildBookingBudgetLines([uncoded], '2027-06-01', '2027-07-31');
  assert.deepEqual([listed.lines, listed.notPlaced.map((n) => [n.day, n.cents, n.reason, n.label])], [[], [['2027-06-28', 3333, 'no account', HOSTEL_PLAN.name], ['2027-06-29', 3333, 'no account', HOSTEL_PLAN.name], ['2027-06-30', 3334, 'no account', HOSTEL_PLAN.name]]]);
  const badBooking = (e: unknown, words: RegExp): boolean => e instanceof BudgetDaysError && e.code === 'bad-booking' && words.test(e.message);
  assert.throws(() => buildBookingBudgetLines([{ ...FERRY_PLAN, covers: { from: '2027-06-28', to: '2027-07-01' } }], '2027-06-01', '2027-07-31'), (e: unknown) => badBooking(e, /routine ferry covers days and its rule .* repeats — a booking's days are a one-off's/));
  assert.throws(() => buildBookingBudgetLines([{ ...HOSTEL_PLAN, covers: { from: '2027-07-01', to: '2027-06-28' } }], '2027-06-01', '2027-07-31'), (e: unknown) => badBooking(e, /a booking covers two days, the second after the first/));
  assert.throws(() => buildBookingBudgetLines([AIR_PLAN], '2027-06-01', '2027-07-31'), (e: unknown) => badBooking(e, /routine air covers null/));
});

test('P3-T5 the Budget report and its drill count a booking on its days — June holds the stay’s three days beside the flight, July 12 days of the rental, August 18; each drill lists a booking once a covered day, its share on each, and sums to the printed cell', () => {
  const june = drillOf('2027-06-01', '2027-06-30');
  const stay = june.budget.lines.filter((l) => l.label === HOSTEL_PLAN.name);
  assert.deepEqual(stay.map((l) => [l.day, l.cents, l.line]), [['2027-06-28', 3333, 'Harbor Hostel'], ['2027-06-29', 3333, 'Harbor Hostel'], ['2027-06-30', 3334, 'Harbor Hostel']], 'three lines for one booking in June');
  assert.deepEqual(june.budget.lines.filter((l) => l.label === AIR_PLAN.name).map((l) => [l.day, l.cents]), [['2027-06-28', 8500]], 'a one-off that covers nothing: its one line, as before');
  assert.deepEqual([june.budget.shown, june.budget.sum, june.budget.cell], ['full', 18500, 18500]);
  const july = drillOf('2027-07-01', '2027-07-31');
  const rentalJuly = july.budget.lines.filter((l) => l.label === MOPED_PLAN.name);
  assert.deepEqual([rentalJuly.length, sumOf(rentalJuly), july.budget.sum, july.budget.cell], [12, 20000, 20000, 20000], 'twelve lines for one booking in July');
  assert.equal(july.budget.lines.filter((l) => l.label === HOSTEL_PLAN.name).length, 0);
  const august = drillOf('2027-08-01', '2027-08-31');
  assert.deepEqual([august.budget.lines.length, august.budget.sum, august.budget.cell], [18, 30000, 30000], 'eighteen in August');
  // The report's year: the same three months, the same cents — the drill's sums are its cells.
  const year = budgetReportResponse({ view: { kind: 'year', year: 2027 }, asOf: TODAY }, {
    entities: [BOOK], chart: TRAVEL_CHART, routines: [{ entityId: 'P', rows: BOOKED_ROWS }], tasks: [], ledger: [],
    excludedLines: { reversalPairLines: 0, closingEntryLines: 0, linesAfterAsOf: 0 }, bank: [], planVendors: null, supersession: NO_TRAVEL,
  });
  const row = year.report.books[0].rows.find((r) => r.code === '6400');
  if (row === undefined) return assert.fail('no 6400 row');
  const monthOf = (from: string): number | null => row.cells[year.report.columns.findIndex((c) => c.from === from)].budgetFull;
  assert.deepEqual([monthOf('2027-06-01'), monthOf('2027-07-01'), monthOf('2027-08-01')], [18500, 20000, 30000]);
  assert.equal(year.records.budgetLines.routine, 3 + 1 + 30, 'a line a covered day: three, the flight’s one, thirty');
});

test('P3-T6 (re-pointed by ROW-02, 2026-11-30, PART 3: the time sheet calls the booking rule once too — each booking’s share, for TOTAL; its rows still put a booking’s whole price on its START DATE) every other reader of buildRoutineBudgetLines is unchanged — it still puts a booking’s whole price on its START DATE; the time sheet, Bill Pay, Expenses’ month and the plan-vendors route call it and never the booking rule; the report calls the booking rule once', () => {
  const whole = buildRoutineBudgetLines([HOSTEL_PLAN, MOPED_PLAN], '2027-06-01', '2027-08-31');
  assert.deepEqual(whole.lines.map((l) => [l.day, l.cents]), [['2027-06-28', 10000], ['2027-07-20', 50000]]);
  assert.equal(HOSTEL.cents, 10000, 'the time sheet’s BUDGET on its START DATE row, as before');
  for (const reader of ['src/lib/operations/ledgerAnswer.ts', 'src/lib/operations/billPay.ts', 'src/lib/operations/routineMonth.ts', 'src/app/api/operations/plan-vendors/route.ts']) {
    const body = code(reader);
    assert.ok(/buildRoutineBudgetLines\(/.test(body), `${reader} calls buildRoutineBudgetLines`);
    if (reader === 'src/lib/operations/ledgerAnswer.ts') assert.equal((body.match(/buildBookingBudgetLines\(/g) ?? []).length, 1, 'the time sheet calls the booking rule once — each booking’s share, for TOTAL'); else assert.doesNotMatch(body, /buildBookingBudgetLines/, `${reader} does not call the booking rule`); // ROW-02 (2026-11-30) (PART 3): the time sheet among the four that never called it, until then
  }
  const inputs = code('src/lib/budget/reportInputs.ts');
  assert.equal((inputs.match(/buildBookingBudgetLines\(/g) ?? []).length, 1, 'the report’s one builder calls it once');
  assert.match(inputs, /const plain = buildRoutineBudgetLines\(routineInputs\.filter\(\(r\) => r\.covers === null\), rangeFrom, rangeTo\);\n\s*const booked = buildBookingBudgetLines\(routineInputs\.filter\(\(r\) => r\.covers !== null\), rangeFrom, rangeTo\);/);
  assert.match(code('src/lib/budget/days.ts'), /export function buildRoutineBudgetLines\(routines: readonly RoutinePlanInput\[\], rangeFrom: IsoDay, rangeTo: IsoDay\): DayRuleResult \{/, 'its signature, as the proof seed anchors it');
});

// ── PART 4 · CATEGORY ADDS AN ACCOUNT ────────────────────────────────────────

const PICKER = 'src/components/workbench/operations/routines/CoaSelect.tsx';
const BOX = 'src/components/workbench/operations/ledger/ColumnBox.tsx';
const WRITERS = 'src/components/workbench/operations/ledger/ledgerWrites.ts';
type Sent = { readonly url: string; readonly method: string; readonly body: unknown };
/** The chart route as a stand-in fetch — each answer queued, each request kept; one that throws is thrown. */
async function chartRoute<T>(queue: readonly (readonly [number, unknown] | Error)[], run: () => Promise<T>): Promise<{ readonly result: T; readonly sent: readonly Sent[] }> {
  const g = globalThis as unknown as { fetch: unknown };
  const real = g.fetch;
  const sent: Sent[] = [];
  const left = [...queue];
  g.fetch = async (url: string, init?: RequestInit) => {
    sent.push({ url, method: init?.method ?? 'GET', body: init?.body === undefined ? null : JSON.parse(String(init.body)) });
    const next = left.shift();
    if (next === undefined) throw new Error(`no answer queued for ${url}`);
    if (next instanceof Error) throw next;
    const [status, body] = next;
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  };
  try {
    return { result: await run(), sent };
  } finally {
    g.fetch = real;
  }
}
/** A drawing adds nothing — the add is never called while a picker is drawn. */
const noAdd = (): never => { throw new Error('P4: a drawing adds no account'); };
const drawPicker = (props: Partial<React.ComponentProps<typeof CoaSelect>>): string => renderToStaticMarkup(createElement(CoaSelect, { entityId: 'P', value: '', onChange: () => undefined, books: [{ id: 'P', name: 'Personal', entity_type: 'personal' }], ...props })); // ADD-01 (2026-11-30) (PART 2): and the books it is handed — its book's type places each code in a section; none until then

test('P4-T1 "+ add an account" is the last choice behind `adds` — the time sheet’s CATEGORY box sets it, with its book’s type and the sheet’s writer; Expenses’ forms do not; no book, no choice; the picker sends no write of its own', () => {
  assert.equal(ADD_ACCOUNT_WORDS, '+ add an account');
  assert.match(drawPicker({ adds: { add: noAdd, onAdded: () => undefined } }), /<option value="\+add">\+ add an account<\/option><\/select>$/); // ADD-01 (2026-11-30) (PART 2): the book's type is its book's — `entityType: 'personal'` in adds until then
  assert.doesNotMatch(drawPicker({}), /add an account/, 'Expenses’ forms set no adds');
  assert.doesNotMatch(drawPicker({ entityId: '', adds: { add: noAdd, onAdded: () => undefined } }), /add an account/, 'no book: nothing to add to'); // ADD-01 (2026-11-30) (PART 2): `entityType: 'personal'` in adds until then
  for (const form of ['src/components/workbench/operations/routines/RoutineEditForm.tsx', 'src/components/workbench/operations/routines/RoutineCreateForm.tsx', 'src/components/workbench/operations/routines/RoutineStepList.tsx']) assert.doesNotMatch(code(form), /\badds=/, `${form} sets no adds`);
  // The time sheet's CATEGORY box: its book found among the books handed in, its type for the form's line, the sheet's writer for the add; the cell and the blank row hand it the books.
  const box = code(BOX);
  assert.ok(box.includes('<CoaSelect entityId={entityId} value={value} onChange={onChange} className={box} books={books} adds={book === null ? undefined : { add: addExpenseAccount, onAdded: pressEnter }} />')); // ADD-01 (2026-11-30) (PART 2): the books handed in, the add's type its book's — `adds={… { entityType: book.entity_type, … }}` until then
  assert.match(box, /^import \{ addExpenseAccount \} from '\.\/ledgerWrites';$/m);
  assert.match(box, /onBlur=\{\(e\) => \{ if \(onBlur !== undefined && !e\.currentTarget\.contains\(e\.relatedTarget as Node \| null\)\) onBlur\(\); \}\}><CoaSelect /, 'its leaving is the group’s — moving into the add form is no leaving');
  assert.ok(code(SECTION).includes("if (column === 'accountName') return { entityId: can.plan ? can.entityId : '', books: entities };"));
  assert.ok(code(FORM).includes('<ColumnBox column="accountName" value={draft.coa} onChange={set(\'coa\')} entityId={draft.book} books={entities} />'));
  assert.throws(() => renderToStaticMarkup(createElement(ColumnBox, { column: 'accountName', value: '', onChange: () => undefined, entityId: 'X', books: [] })), /Category adds to the book X's chart — it is not among the books handed in/); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // The add form's own line: this book's expenses, by the chart's own scheme.
  const picker = code(PICKER);
  assert.match(picker, /\{sectionLine\(book\.entity_type, s\)\}/); // ADD-01 (2026-11-30): the line is the picked section's (sections.ts sectionLine), by its book's type (PART 2) — `{schemeHint(adds.entityType, 'expense')}` until then
  // The picker's one request is its scoped read; the add is the writer handed in — no request of the picker's names the bare chart route (the one-off law, ONEOFF-01).
  assert.equal((picker.match(/\bfetch\s*\(/g) ?? []).length, 1, 'one request — the scoped read');
  assert.doesNotMatch(picker, /fetch\(\s*['"`]\/api\/chart-of-accounts['"`]|method: 'POST'/, 'no write is sent from the picker');
});

test('P4-T2 (re-pointed by ADD-01, 2026-11-30: the book, the SECTION and NAME, POSTed as { entityId, section, name } — CODE and NAME, { entityId, code, name, family: \'expense\' }, until then) Enter hands the book, the section and NAME to the sheet’s writer, which POSTs them to /api/chart-of-accounts, as the Chart of accounts page does; added: the list read again, the new account picked, then the box’s own Enter — the cell saves it as CATEGORY by its own Enter path; on "+ expense" the draft’s CATEGORY', async () => {
  const added = await chartRoute([[200, { success: true, account: { id: 'acct-6450', code: '6450', name: 'Ferries' } }]], () => addExpenseAccount('P', 'personal_expenses', 'Ferries')); // ADD-01 (2026-11-30): a section, not a code — '6450' until then
  assert.deepEqual(added.result, { ok: true, value: { code: '6450' } });
  assert.deepEqual(added.sent, [{ url: '/api/chart-of-accounts', method: 'POST', body: { entityId: 'P', section: 'personal_expenses', name: 'Ferries' } }]); // ADD-01 (2026-11-30): { entityId, section, name } — { entityId, code, name, family: 'expense' } until then
  // The writer: the chart's own POST through the sheet's one helper — no route of its own, still one request in the file, last among the writers.
  const w = code(WRITERS);
  assert.match(w, /export async function addExpenseAccount\(entityId: string, section: string, name: string\): Promise<WriteAnswer<\{ readonly code: string \}>> \{\n\s*const answer = await send\('POST', '\/api\/chart-of-accounts', \{ entityId, section, name \}\);/); // ADD-01 (2026-11-30): (entityId, section, name) → { entityId, section, name } — (entityId, code, name) → { entityId, code, name, family: 'expense' } until then
  assert.equal((w.match(/\bfetch\s*\(/g) ?? []).length, 1, 'still one request in the file');
  assert.equal([...w.matchAll(/^export async function (\w+)/gm)].map((m) => m[1]).pop(), 'clearHostedEvent'); // ROW-02 (2026-11-30) (PART 2): ROW-02's splitDay after it, at the file's end — 'addExpenseAccount' until then // HOST-03 (2026-12-18): the hosted event's two writers after it, at the file's end — 'splitDay' until then
  // The list read again: the book's chart, scoped to it.
  const reread = await chartRoute([[200, { accounts: [{ code: '6400', name: 'Travel' }, { code: '6450', name: 'Ferries' }] }]], () => readChart('P'));
  assert.deepEqual([reread.result, reread.sent[0].url, reread.sent[0].method], [[{ code: '6400', name: 'Travel' }, { code: '6450', name: 'Ferries' }], '/api/chart-of-accounts?entity_id=P', 'GET']);
  // The order the add keeps: the writer; refused → the route's words, nothing picked; added → the read, the pick, the box's own Enter.
  const picker = code(PICKER);
  const order = ['const added = await adds.add(entityId, section, name.trim());', /* ADD-01 (2026-11-30): the section picked — code.trim() until then */ 'if (!added.ok) { setRefusal(added.words); return; }', 'accounts = await readChart(entityId);', "setChart({ kind: 'read', accounts });", 'onChange(added.value.code);', 'adds.onAdded();'];
  let at = 0;
  for (const step of order) { const i = picker.indexOf(step, at); assert.ok(i >= at, step); at = i + step.length; }
  // The box's own Enter: a keydown Enter on CATEGORY's group — the open cell's Enter saves (LedgerSection keyOf → commit, which reads the text the pick set); the blank row's Enter saves from a box alone, so the group's saves nothing — its draft holds the new CATEGORY.
  assert.match(code(BOX), /group\.current\.dispatchEvent\(new window\.KeyboardEvent\('keydown', \{ key: 'Enter', bubbles: true \}\)\);/);
  assert.match(code(SECTION), /if \(e\.key === 'Enter'\) \{ e\.preventDefault\(\); void commit\(\); return; \}/);
  assert.match(code(SECTION), /const typeInCell = \(value: string\) => \{ textRef\.current = value;/);
  assert.match(code(FORM), /if \(target\.tagName !== 'INPUT' && target\.tagName !== 'SELECT'\) return;/);
  // Saved as CATEGORY by the cell's own write: the line's account.
  const save = planCellWrite(HOSTEL, planOf(HOSTEL), 'accountName', '6450');
  assert.deepEqual(save, { ok: true, write: { to: 'line', lineId: 'hostel-line', body: { coa_code: '6450' } } });
  // The add form's keys are its own: Enter adds, Esc closes it, Tab moves between its boxes — none reaches the cell.
  assert.match(picker, /const addKeys = \(e: KeyboardEvent<HTMLInputElement \| HTMLSelectElement>\): void => \{\n\s*e\.stopPropagation\(\);/); // ADD-01 (2026-11-30): its two boxes are SECTION's select and NAME — KeyboardEvent<HTMLInputElement> until then
});

test('P4-T3 refused — 400, 401, 403, 404, 409 — the route’s own words on the line, as the sheet’s one request reads every route (its message, else its error; signed out by name); nothing picked, nothing added; an add that never reaches the route, or comes back with no code, says so', async () => {
  const refusals: readonly (readonly [number, unknown, string])[] = [
    [400, { error: 'entityId is required', field: 'entityId' }, 'entityId is required'],
    [401, { error: 'Unauthorized' }, 'You are signed out — sign in to add an expense.'],
    [403, { error: 'Tab not unlocked', tab: 'tab:books', message: 'This requires the books module — subscribe to unlock it.' }, 'This requires the books module — subscribe to unlock it.'],
    [404, { error: 'Entity not found' }, 'Entity not found'],
    [409, { ok: false, stage: 'COA create', error: 'code 6400 is already "Travel"', message: 'code 6400 is already "Travel"', field: 'code' }, 'code 6400 is already "Travel"'],
    [500, { ok: false, stage: 'COA create', error: 'Failed to create account', message: 'Failed to create account' }, 'Failed to create account'],
  ];
  for (const [status, body, words] of refusals) {
    const refused = await chartRoute([[status, body]], () => addExpenseAccount('P', '6400', 'Travel'));
    assert.deepEqual(refused.result, { ok: false, words }, `${status}`);
  }
  assert.deepEqual((await chartRoute([[200, { success: true }]], () => addExpenseAccount('P', '6450', 'Ferries'))).result, { ok: false, words: 'the account came back without its code' });
  assert.deepEqual((await chartRoute([new Error('network down')], () => addExpenseAccount('P', '6450', 'Ferries'))).result, { ok: false, words: 'the request did not reach the server: network down' });
  assert.match(code(PICKER), /\{refusal !== null && <span className="block text-brand-red" role="alert" data-coa-add-refused>\{refusal\}<\/span>\}/);
});

test('P4-T4 the read fails loud: an answer that is not ok, not a list, or a read that throws — "the chart could not be read — …" in the box, never an empty list; the read again after an add is that read', async () => {
  await assert.rejects(chartRoute([[500, { error: 'Failed to fetch chart of accounts' }]], () => readChart('P')), /^Error: the chart route answered 500$/);
  await assert.rejects(chartRoute([[200, { nothing: true }]], () => readChart('P')), /the chart route answered no list of accounts/);
  await assert.rejects(chartRoute([[200, { accounts: [{ code: '6400' }] }]], () => readChart('P')), /the chart route answered an account with no code or name/);
  await assert.rejects(chartRoute([new Error('network down')], () => readChart('P')), /network down/);
  assert.equal(chartUnreadWords('the chart route answered 500'), 'the chart could not be read — the chart route answered 500');
  const picker = code(PICKER);
  assert.match(picker, /\(error: unknown\) => \{ if \(!cancelled\) setChart\(\{ kind: 'failed', words: chartUnreadWords\(messageOf\(error\)\) \}\); \},/);
  assert.match(picker, /if \(chart\.kind === 'failed'\) return <span className=\{className\} role="alert" data-coa-unread>\{chart\.words\}<\/span>;/);
  assert.doesNotMatch(picker, /\{ accounts: \[\] \}\)|\.catch\(\(\) => \{ if \(!cancelled\) setAccounts\(\[\]\)/, 'the silent empty list is gone');
  // An account added whose read again fails: the box's failure, in the read's words — the account stands in the chart, nothing is picked.
  assert.match(picker, /try \{\n\s*accounts = await readChart\(entityId\);\n\s*\} catch \(error\) \{\n\s*setChart\(\{ kind: 'failed', words: chartUnreadWords\(messageOf\(error\)\) \}\);\n\s*return;\n\s*\}/);
});
