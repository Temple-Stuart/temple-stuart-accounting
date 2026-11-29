/**
 * SHEET-03 (Alex, 2026-11-29) — BOOKINGS ARE ROWS, THE BUDGET SPREADS THEM OVER THEIR DAYS; CATEGORY ADDS AN ACCOUNT.
 *
 * PART 1 — A BOOKING'S DAYS. A one-off may cover days: COVERS FROM to COVERS TO (operations_routines.covers_from / covers_to — both or
 * neither, TO after FROM, a one-off's alone: the routines routes and the migration's CHECK). The sheet prints them after BUDGET with DAYS
 * (TO less FROM — its nights) and DAILY COST (BUDGET over DAYS, half up to the cent), both worked out in BUDGET's tint; either typed cell
 * opens ONE box holding both days; "+ expense" takes them in two boxes after BUDGET; FREQUENCY on a covered one-off is refused, and so are
 * COVERS and an END DATE on a recurring "+ expense" row.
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
import { buildRoutineBudgetLines, type RoutinePlanInput } from '../budget/days';
import type { RoutineWords } from '../budget/planLines';
import { BudgetInputError, toReportEntity, toRoutinePlanInput, type RoutineRow } from '../budget/reportInputs';
import { ROUTINE_BUDGET_SELECT, toRoutineBudgetInput, type RoutineBudgetRow } from '../operations/routineBudgetInputs';
import { COVERS_BOTH_WORDS, COVERS_ONE_OFF_WORDS, COVERS_ORDER_WORDS, isOnceRRule } from '../operations/rruleHelpers';
import ColumnBox from '../../components/workbench/operations/ledger/ColumnBox';
import {
  COVERS_BOX_WORDS, COVERS_ONE_BLANK_WORDS, COVERS_RECURRING_WORDS, COVERS_REPEAT_WORDS, EMPTY_EXPENSE, EXPENSE_FIELDS, EXPENSE_FIELD_WORDS, LEDGER_COLUMNS,
  LEDGER_CSV, LEDGER_HEAD_WORDS, LEDGER_TABLE, MONEY_HEAD_WORDS, NEVER_OPENS_WORDS, NO_COLUMN_FILTERS, NO_MONEY_FILTER, NO_VALUE_FILTER, PLAN_CELLS,
  RECURRING_END_DATE_WORDS, REPEATING_ROW_WORDS, TYPED_COLUMNS, boxTextOf, cellCentsOf, cellOpens, cellWordsOf, columnKind, coversDaysOf, coversPickOf,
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
  from: FROM, to: TO, now: NOW, records: [], links: [], lines: built.lines, open: [], notPlaced: built.notPlaced, routines: WORDS, roles: new Map(ROUTINES.map((r): [string, string] => [r.id, r.role])),
  locations: new Map(ROUTINES.map((r): [string, null] => [r.id, null])), once: new Map(ROUTINES.map((r): [string, boolean] => [r.id, isOnceRRule(r.scheduleRrule)])),
  clocks: routineClocksOf(ROUTINES), schedules: routineSchedulesOf(ROUTINES), subAccounts: [], minutes: planMinutesOf(ROUTINES), vendors: [], stays: [],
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
  assert.equal(LEDGER_COLUMNS.length, 30);
  assert.deepEqual(LEDGER_COLUMNS.slice(LEDGER_COLUMNS.indexOf('budget'), LEDGER_COLUMNS.indexOf('budget') + 6), ['budget', 'coversFrom', 'coversTo', 'days', 'dailyCost', 'actual']);
  assert.deepEqual(FOUR.map(headWordOf), ['COVERS FROM', 'COVERS TO', 'DAYS', 'DAILY COST']);
  assert.deepEqual(LEDGER_HEAD_WORDS.slice(20, 26), ['BUDGET', 'COVERS FROM', 'COVERS TO', 'DAYS', 'DAILY COST', 'ACTUAL']);
  assert.deepEqual(LEDGER_TABLE.map((c) => c.label), [...LEDGER_HEAD_WORDS]);
  assert.deepEqual(FOUR.map(columnKind), ['value', 'value', 'value', 'money'], 'the days and their count a checklist; the daily cost a min and a max');
  assert.deepEqual(FOUR.map((c) => NO_COLUMN_FILTERS[c]), [NO_VALUE_FILTER, NO_VALUE_FILTER, NO_VALUE_FILTER, NO_MONEY_FILTER]);
  assert.deepEqual(MONEY_HEAD_WORDS, ['BUDGET', 'DAILY COST', 'ACTUAL', 'VARIANCE', 'MATCH'], 'DAILY COST right-aligned, as money');
  // Typed: the two days, after BUDGET, a one-off's own plan cells; DAYS and DAILY COST never open, each saying how it is worked out.
  assert.deepEqual(TYPED_COLUMNS.slice(TYPED_COLUMNS.indexOf('budget'), TYPED_COLUMNS.indexOf('budget') + 3), ['budget', 'coversFrom', 'coversTo']);
  assert.ok(!(TYPED_COLUMNS as readonly string[]).includes('days') && !(TYPED_COLUMNS as readonly string[]).includes('dailyCost'));
  assert.deepEqual(PLAN_CELLS.slice(-2), ['coversFrom', 'coversTo']);
  assert.equal(NEVER_OPENS_WORDS.days, 'worked out — COVERS TO less COVERS FROM');
  assert.equal(NEVER_OPENS_WORDS.dailyCost, 'worked out — BUDGET ÷ DAYS');
  assert.deepEqual(Object.keys(NEVER_OPENS_WORDS), ['day', 'account', 'days', 'dailyCost', 'variance', 'match', 'underOver'], 'in the sheet’s order');
  // The blank row: two boxes after BUDGET, labelled by their head words.
  assert.deepEqual(EXPENSE_FIELDS.slice(EXPENSE_FIELDS.indexOf('amount'), EXPENSE_FIELDS.indexOf('amount') + 3), ['amount', 'coversFrom', 'coversTo']);
  assert.deepEqual([EXPENSE_FIELD_WORDS.coversFrom, EXPENSE_FIELD_WORDS.coversTo], ['COVERS FROM', 'COVERS TO']);
  assert.match(code(RULES), /coversFrom: headWordOf\('coversFrom'\), coversTo: headWordOf\('coversTo'\)/, 'none typed');
});

// ── PART 1 · T2 THE FOUR CELLS' WORDS ────────────────────────────────────────

test('P1-T2 the four cells: the two days as stored, DAYS their nights, DAILY COST BUDGET over DAYS half up to the cent — $100.00 over 3 is $33.33, $500.00 over 30 is $16.67; "—" on a row that covers nothing, DAILY COST "—" with no BUDGET; DAYS sorts as a number', () => {
  assert.deepEqual(wordsOf(HOSTEL), ['2027-06-28', '2027-07-01', '3', '$33.33']);
  assert.deepEqual(wordsOf(MOPED), ['2027-07-20', '2027-08-19', '30', '$16.67'], 'across the month’s end');
  assert.deepEqual(wordsOf(AIR), ['—', '—', '—', '—'], 'a row that covers nothing');
  assert.deepEqual(wordsOf(FERRY), ['—', '—', '—', '—'], 'a plan covers nothing');
  assert.deepEqual(wordsOf({ ...HOSTEL, cents: null }), ['2027-06-28', '2027-07-01', '3', '—'], 'no BUDGET: no DAILY COST, the days still counted');
  assert.deepEqual([cellCentsOf(HOSTEL, 'dailyCost'), cellCentsOf(MOPED, 'dailyCost'), cellCentsOf(AIR, 'dailyCost')], [3333, 1667, null]);
  // Half up to the cent, nothing else: the exact cent, a half, under a half, over a half.
  const daily = (cents: number, from: string, to: string): number | null => dailyCostCentsOf({ cents, covers: { from, to } });
  assert.deepEqual([daily(10000, '2027-06-28', '2027-07-01'), daily(50000, '2027-07-20', '2027-08-19')], [3333, 1667]);
  assert.deepEqual([daily(1000, '2027-06-28', '2027-07-06'), daily(1001, '2027-06-28', '2027-06-30'), daily(1003, '2027-06-28', '2027-06-30'), daily(999, '2027-06-28', '2027-06-30'), daily(1, '2027-06-28', '2027-07-01')], [125, 501, 502, 500, 0]);
  assert.equal(dailyCostCentsOf({ cents: null, covers: { from: '2027-06-28', to: '2027-07-01' } }), null);
  assert.equal(dailyCostCentsOf({ cents: 10000, covers: null }), null);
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
  assert.match(s, /column=\{column === 'coversFrom' \|\| column === 'coversTo' \? 'covers' : column\}/, 'either day opens the one box holding both');
  const tfoot = s.slice(s.indexOf('<tfoot>'), s.indexOf('</tfoot>'));
  assert.ok(tfoot.includes('data-ledger-total-budget>') && tfoot.indexOf('data-ledger-total-budget>') < tfoot.indexOf('data-ledger-total-covers-from'));
  assert.ok(tfoot.includes('<td className={cell} data-ledger-total-covers-from /><td className={cell} data-ledger-total-covers-to /><td className={cell} data-ledger-total-days /><td className={cell} data-ledger-total-daily-cost />'), 'an empty cell under each — no total of days or of a daily cost');
  // The CSV: the days as stored, DAYS a number, DAILY COST dollars with two decimals; empty fields on a row that covers nothing.
  assert.deepEqual(FOUR.map((c) => LEDGER_CSV[c](HOSTEL)), ['2027-06-28', '2027-07-01', '3', '33.33']);
  assert.deepEqual(FOUR.map((c) => LEDGER_CSV[c](MOPED)), ['2027-07-20', '2027-08-19', '30', '16.67']);
  assert.deepEqual(FOUR.map((c) => LEDGER_CSV[c](AIR)), ['', '', '', '']);
  const [head, line] = ledgerCsv([HOSTEL]).split('\r\n');
  assert.ok(head.includes(',BUDGET,COVERS FROM,COVERS TO,DAYS,DAILY COST,ACTUAL,'));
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
  assert.equal(COVERS_BOX_WORDS, 'COVERS FROM and COVERS TO');
  assert.match(box, /^<span role="group" aria-label="COVERS FROM and COVERS TO" data-ledger-expense-box="covers"><input type="date" aria-label="COVERS FROM" [^>]*data-ledger-covers-from="true" autofocus="" value="2027-06-28"\/><input type="date" aria-label="COVERS TO" [^>]*data-ledger-covers-to="true" value="2027-07-01"\/><\/span>$/);
  assert.match(renderToStaticMarkup(createElement(ColumnBox, { column: 'covers', value: '', onChange: () => undefined })), /aria-label="COVERS FROM"[^>]*value=""\/><input type="date" aria-label="COVERS TO"[^>]*value=""\/>/);
  assert.throws(() => renderToStaticMarkup(createElement(ColumnBox, { column: 'covers', value: 'a/b/c', onChange: () => undefined })), /COVERS holds "a\/b\/c" — no text its box writes/);
  // The write: both days → the PATCH; either cell writes the same.
  const plan = planOf(HOSTEL);
  for (const column of ['coversFrom', 'coversTo'] as const) {
    assert.deepEqual(planCellWrite(HOSTEL, plan, column, '2027-06-29/2027-07-02'), { ok: true, write: { to: 'routine', routineId: 'hostel', body: { covers_from: '2027-06-29', covers_to: '2027-07-02' } } });
  }
  assert.deepEqual(planCellWrite(HOSTEL, plan, 'coversFrom', ''), { ok: true, write: { to: 'routine', routineId: 'hostel', body: { covers_from: null, covers_to: null } } }, 'both blank: the days come off');
  assert.deepEqual(planCellWrite(AIR, planOf(AIR), 'coversTo', '2027-06-28/2027-06-30'), { ok: true, write: { to: 'routine', routineId: 'air', body: { covers_from: '2027-06-28', covers_to: '2027-06-30' } } }, 'a one-off that covered nothing takes its days');
  // Refused before anything is sent.
  assert.equal(COVERS_ONE_BLANK_WORDS, 'type both days — COVERS FROM and COVERS TO — or neither');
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

test('P1-T5 COVERS FROM and COVERS TO on a day of a repeating plan are refused as its other plan cells are — before the box opens', () => {
  for (const column of ['coversFrom', 'coversTo'] as const) {
    assert.equal(cellOpens(column, FERRY, ledger.recording[FERRY.key], ledger.editing[FERRY.key]).refusal, REPEATING_ROW_WORDS('Ferry Pass'), column);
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
  assert.equal(COVERS_RECURRING_WORDS, 'a booking does not repeat — leave COVERS blank on a recurring row');
  assert.deepEqual(read(weekly), { ok: false, field: 'coversFrom', message: COVERS_RECURRING_WORDS });
  assert.ok(read({ ...weekly, coversFrom: '', coversTo: '' }).ok, 'a recurring row with no COVERS, as before');
  // An END DATE on a recurring row: refused by name (dropped without a word until now).
  assert.equal(RECURRING_END_DATE_WORDS, 'a plan has no END DATE yet — leave END DATE blank on a recurring row');
  assert.deepEqual(read({ ...weekly, coversFrom: '', coversTo: '', endDate: '2027-07-05' }), { ok: false, field: 'endDate', message: RECURRING_END_DATE_WORDS });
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
  assert.ok(repeat < at(patch, 'routine = await prisma.operations_routines.update({'), 'refused before anything is written');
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
