/**
 * RECUR-03 (Alex, 2026-12-02 — "Each row's own day") — A RECURRING ROW COVERS ITS OWN DAY.
 *
 * What the sheet shows, nothing else. ONE rule says what a row covers (ledger.ts rowCoversOf): a booking's days as they stand (row.covers — its
 * nights); a day of a repeating plan its own day — COVERS FROM and COVERS TO its date, DAYS 1, so its DAILY COST is its BUDGET ("—" with none); any
 * other row nothing ("—"). A recurring row holding covers is the rule's error, thrown by name. The four columns read it — their words, DAILY COST's
 * cents, the sort and filter values, the CSV, the section's "—" — and nothing else does: TOTAL, the bookings' line, /budget, the paste and the COVERS
 * box read a booking's row.covers as they did. COVERS on a day of a repeating plan stays closed, in its own words (DAY_COVERS_WORDS).
 *
 * The rule is DRIVEN over a made-up sheet — no database, no request, no clock but the one handed in; the section and the readers left as they were are
 * read from source with comments stripped (TEST-TRUTH-01). Made-up names and amounts only ("Harbor Diner", $12 a day), 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code } from '../sourceText';
import { BLANK } from '../budget/format';
import { buildBookingBudgetLines, buildRoutineBudgetLines, type RoutinePlanInput } from '../budget/days';
import { buildRoutineOpenLines } from '../budget/openLines';
import type { RoutineWords } from '../budget/planLines';
import { isOnceRRule } from '../operations/rruleHelpers';
import {
  DAY_COVERS_WORDS, LEDGER_COLUMNS, LEDGER_CSV, NEVER_OPENS_WORDS, REPEATING_ROW_WORDS, bookingSharesOf, cellCentsOf, cellOpens, cellWordsOf, coversDaysOf, dailyCostCentsOf,
  daysCellWords, ledgerColumnOf, ledgerCsv, ledgerOf, planMinutesOf, routineClocksOf, routineSchedulesOf, rowCoversOf, sortKeyOf, totalBudgetOf,
  type LedgerInput, type LedgerRecordInput, type LedgerSheetRow,
} from '../operations/ledger';

const RULES = 'src/lib/operations/ledger.ts';
const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';
const ANSWER = 'src/lib/operations/ledgerAnswer.ts';
const REPORT_INPUTS = 'src/lib/budget/reportInputs.ts';
const PASTE = 'src/lib/operations/pasteRows.ts';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const linesOf = (file: string): string[] => code(file).replace(/\n$/, '').split('\n');
const thrown = (run: () => unknown): string => { try { run(); } catch (error) { return error instanceof Error ? error.message : String(error); } return assert.fail('it did not throw'); };

// ── A MADE-UP SHEET — Monday to Wednesday ────────────────────────────────────

const ZONE = 'Atlantic/Reykjavik'; // UTC the year round
const MON = '2027-03-01';
const TUE = '2027-03-02';
const WED = '2027-03-03';
const THU = '2027-03-04';
/** The clock: the Friday before — every row ahead. */
const AHEAD = new Date('2027-02-26T12:00:00.000Z');
/** The clock: Wednesday noon — Monday's and Tuesday's rows past. */
const MIDWEEK = new Date('2027-03-03T12:00:00.000Z');
const timeJson = (hhmm: string): string => `1970-01-01T${hhmm}:00.000Z`;
const at = (day: string, hhmm: string): string => `${day}T${hhmm}:00.000Z`;
/** A plan of one line — its BUDGET on the line (null: it names its account and no amount). */
const plan = (id: string, name: string, rule: string, clock: readonly [string, string], line: number | null, over: Partial<RoutinePlanInput> = {}): RoutinePlanInput => ({
  id, name, scheduleRrule: rule, entityId: 'P', entityType: 'personal', timezone: ZONE, startDate: MON, endDate: null, covers: null, removedDays: [],
  budgetAmount: null, coaCode: null, steps: [{ id: `${id}-line`, stepOrder: 0, budgetAmount: line, coaCode: '6150', durationMinutes: 60, timeOfDay: null }],
  startTime: timeJson(clock[0]), endTime: timeJson(clock[1]), role: 'place', ...over,
});
/** Harbor Diner — every day at 19:00, $12 a day. */
const DINER = plan('diner', 'Harbor Diner', 'FREQ=DAILY;BYHOUR=19;BYMINUTE=0;BYSECOND=0', ['19:00', '20:00'], 12);
/** Harbor Tea — every day at 16:00, its account and no amount: no BUDGET. */
const TEA = plan('tea', 'Harbor Tea', 'FREQ=DAILY;BYHOUR=16;BYMINUTE=0;BYSECOND=0', ['16:00', '17:00'], null);
/** Harbor Inn — a booking: one-time, $300 for three nights, Monday to Thursday. */
const INN = plan('inn', 'Harbor Inn', 'FREQ=DAILY;COUNT=1;BYHOUR=15;BYMINUTE=0;BYSECOND=0', ['15:00', '16:00'], 300, { endDate: MON, covers: { from: MON, to: THU } });
/** Harbor Ferry — a one-time row with no COVERS: $8 on Tuesday. */
const FERRY = plan('ferry', 'Harbor Ferry', 'FREQ=DAILY;COUNT=1;BYHOUR=8;BYMINUTE=0;BYSECOND=0', ['08:00', '09:00'], 8, { startDate: TUE, endDate: TUE });
const PLANS = [DINER, TEA, INN, FERRY];

const wordsOf = (plans: readonly RoutinePlanInput[]): ReadonlyMap<string, RoutineWords> =>
  new Map(plans.map((p): [string, RoutineWords] => [p.id, { name: p.name, timezone: ZONE, steps: new Map(p.steps.map((s): [string, { activity: string; timeOfDay: null }] => [s.id, { activity: p.name, timeOfDay: null }])) }]));
/** The sheet over Monday to Wednesday, as the answer builds it (ledgerAnswer.ts): every routine's lines, the open ones, and the bookings' shares. */
const sheetOf = (plans: readonly RoutinePlanInput[], now: Date = AHEAD, over: Partial<LedgerInput> = {}) => {
  const built = buildRoutineBudgetLines(plans, MON, WED);
  const opened = buildRoutineOpenLines(plans, MON, WED);
  const routines = wordsOf(plans);
  const ledger = ledgerOf({
    from: MON, to: WED, now, records: [], links: [], hosts: [], lines: built.lines, open: opened.open, notPlaced: [...built.notPlaced, ...opened.notPlaced], // HOST-03 (2026-12-18): the input says its hosted events — none here
    routines, roles: new Map(plans.map((p): [string, RoutinePlanInput['role']] => [p.id, p.role])), locations: new Map(plans.map((p): [string, null] => [p.id, null])),
    once: new Map(plans.map((p): [string, boolean] => [p.id, isOnceRRule(p.scheduleRrule)])), clocks: routineClocksOf(plans), schedules: routineSchedulesOf(plans), subAccounts: [],
    minutes: planMinutesOf(plans), vendors: [], places: new Map(plans.map((p): [string, null] => [p.id, null])), lineItems: new Map(plans.flatMap((p) => p.steps.map((s): [string, null] => [s.id, null]))),
    accounts: [{ entityId: 'P', code: '6150', name: 'Meals' }], books: [{ id: 'P', entityType: 'personal' }], ...over,
  });
  const covered = plans.filter((p) => p.covers !== null);
  return { ledger, bookings: bookingSharesOf(buildBookingBudgetLines(covered, MON, WED).lines, routines, covered) };
};
type Sheet = ReturnType<typeof sheetOf>['ledger'];
/** A plan's row on a day — the one there is. */
const rowOf = (s: Sheet, name: string, day: string): LedgerSheetRow => {
  const rows = s.sheet.filter((r) => r.description === name && r.day === day);
  if (rows.length !== 1) return assert.fail(`${rows.length} rows of ${name} on ${day}`);
  return rows[0];
};
const FOUR = ['coversFrom', 'coversTo', 'days', 'dailyCost'] as const;
const fourOf = (row: LedgerSheetRow): string[] => FOUR.map((c) => cellWordsOf(row, c));
const AT = LEDGER_COLUMNS.indexOf('coversFrom');

// ── T1 · THE ONE RULE ────────────────────────────────────────────────────────

test('T1 rowCoversOf: a booking its days as today — its nights; a day of a repeating plan its own day — COVERS FROM and COVERS TO its date, DAYS 1; a one-time row with no COVERS none; a recurring row holding covers thrown by name, neither chosen', () => {
  const { ledger: s } = sheetOf(PLANS);
  const inn = rowOf(s, 'Harbor Inn', MON);
  const diner = rowOf(s, 'Harbor Diner', TUE);
  const ferry = rowOf(s, 'Harbor Ferry', TUE);
  // The rows as the plans make them: a booking holds its covers; a day of a repeating plan says 'recurring' and holds none; a one-off 'one-time', none.
  assert.deepEqual([inn.recurring, inn.covers, diner.recurring, diner.covers, ferry.recurring, ferry.covers], ['one-time', { from: MON, to: THU }, 'recurring', null, 'one-time', null]);
  assert.deepEqual(rowCoversOf(inn), { from: MON, to: THU, days: 3 }, 'a booking: its nights, as coversDaysOf counts them');
  assert.equal(coversDaysOf(inn), 3);
  assert.deepEqual([MON, TUE, WED].map((day) => rowCoversOf(rowOf(s, 'Harbor Diner', day))), [MON, TUE, WED].map((day) => ({ from: day, to: day, days: 1 })), 'each day its own');
  assert.equal(rowCoversOf(ferry), null);
  assert.equal(coversDaysOf(diner), null, 'coversDaysOf is a booking’s — a day of a repeating plan holds none');
  // A recurring row holding covers: the rule's error — a repeating plan holds no booking.
  const bad = { ...diner, covers: { from: TUE, to: THU } };
  const said = `ledger: the row ${diner.key} is a day of a repeating plan and holds the booking days ${TUE} → ${THU} — a repeating plan holds no booking, and neither is shown`;
  assert.equal(thrown(() => rowCoversOf(bad)), said);
  for (const column of LEDGER_COLUMNS.filter((c) => (FOUR as readonly string[]).includes(c))) assert.equal(thrown(() => cellWordsOf(bad, column)), said, `${column} is never printed`);
  assert.equal(thrown(() => LEDGER_CSV.coversFrom(bad)), said);
  // A row with no plan line — recurring null — covers nothing.
  assert.equal(rowCoversOf({ key: 'record:r-1', day: TUE, recurring: null, covers: null }), null);
});

// ── T2 · THE FOUR CELLS ──────────────────────────────────────────────────────

test('T2 the four cells: a booking as today (its two days, its nights, BUDGET ÷ nights); a day of a repeating plan its date twice, 1 and its BUDGET — "—" for DAILY COST with no BUDGET; a one-time row with no COVERS "—" four times', () => {
  const { ledger: s } = sheetOf(PLANS);
  assert.deepEqual(fourOf(rowOf(s, 'Harbor Inn', MON)), [MON, THU, '3', '$100']);
  for (const day of [MON, TUE, WED]) assert.deepEqual(fourOf(rowOf(s, 'Harbor Diner', day)), [day, day, '1', '$12'], `Harbor Diner on ${day}`);
  for (const day of [MON, TUE, WED]) assert.deepEqual(fourOf(rowOf(s, 'Harbor Tea', day)), [day, day, '1', BLANK], `Harbor Tea on ${day}: no BUDGET, no DAILY COST`);
  assert.deepEqual(fourOf(rowOf(s, 'Harbor Ferry', TUE)), [BLANK, BLANK, BLANK, BLANK]);
  // DAILY COST its BUDGET — the cents themselves, half up over one day; none with no BUDGET.
  const diner = rowOf(s, 'Harbor Diner', TUE);
  assert.deepEqual([dailyCostCentsOf(diner), diner.cents, dailyCostCentsOf(rowOf(s, 'Harbor Tea', TUE)), dailyCostCentsOf(rowOf(s, 'Harbor Inn', MON))], [1200, 1200, null, 10000]);
  assert.deepEqual([daysCellWords(diner), daysCellWords(rowOf(s, 'Harbor Ferry', TUE))], ['1', BLANK]);
  // An odd BUDGET is its own DAILY COST — nothing rounded away.
  assert.equal(dailyCostCentsOf({ ...diner, cents: 1299 }), 1299);
});

// ── T3 · THE SORT, THE FILTER AND THE CSV ────────────────────────────────────

test('T3 the sort and filter values and the CSV say what the cells say — a recurring day sorts by its date, DAYS 1 and DAILY COST its BUDGET; the CSV line holds its date twice, 1 and its BUDGET', () => {
  const { ledger: s } = sheetOf(PLANS);
  const diner = rowOf(s, 'Harbor Diner', TUE);
  const tea = rowOf(s, 'Harbor Tea', TUE);
  const ferry = rowOf(s, 'Harbor Ferry', TUE);
  const inn = rowOf(s, 'Harbor Inn', MON);
  assert.deepEqual(FOUR.map((c) => sortKeyOf(diner, c)), [{ kind: 'text', t: TUE }, { kind: 'text', t: TUE }, { kind: 'number', n: 1 }, { kind: 'number', n: 1200 }]);
  assert.deepEqual(FOUR.map((c) => sortKeyOf(tea, c)), [{ kind: 'text', t: TUE }, { kind: 'text', t: TUE }, { kind: 'number', n: 1 }, null]);
  assert.deepEqual(FOUR.map((c) => sortKeyOf(ferry, c)), [null, null, null, null]);
  assert.deepEqual(FOUR.map((c) => sortKeyOf(inn, c)), [{ kind: 'text', t: MON }, { kind: 'text', t: THU }, { kind: 'number', n: 3 }, { kind: 'number', n: 10000 }], 'a booking as today');
  // The filter reads the cells' words and DAILY COST's cents — the same.
  assert.deepEqual(FOUR.map((c) => ledgerColumnOf(c).words(diner)), [TUE, TUE, '1', '$12']);
  assert.deepEqual([cellCentsOf(diner, 'dailyCost'), cellCentsOf(tea, 'dailyCost'), cellCentsOf(ferry, 'dailyCost')], [1200, null, null]);
  // The CSV: the four fields after BUDGET — the date twice, 1, its BUDGET; with no BUDGET an empty DAILY COST; a one-time row with none, four empty fields.
  const fieldsOf = (row: LedgerSheetRow): string[] => ledgerCsv([row]).split('\r\n')[1].split(',').slice(AT, AT + 4);
  assert.deepEqual(fieldsOf(diner), [TUE, TUE, '1', '12.00']);
  assert.deepEqual(fieldsOf(tea), [TUE, TUE, '1', '']);
  assert.deepEqual(fieldsOf(ferry), ['', '', '', '']);
  assert.deepEqual(fieldsOf(inn), [MON, THU, '3', '100.00']);
  assert.equal(ledgerCsv([diner]).split('\r\n')[1], `Tuesday,${TUE},19:00,${TUE},20:00,recurring,daily · Mon–Sun,,,,,Personal,Meals,Harbor Diner,,,,,,,,,,planned,P-6150,12.00,${TUE},${TUE},1,12.00,,,,,,,,`); // PLANWHY-01 (2026-12-04): WHY, one empty field more after BOOKED VIA INSTAGRAM TAG's // RECWHAT-01 (2026-12-05): WHAT, one empty field more at the line's end // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE, four empty fields after WHY's — the row hosts no event // SHEETGROUPS-01 (2026-12-21): re-pointed — the line in the seven groups' order, the same fields; the old order until then
});

// ── T4 · THE SECTION ─────────────────────────────────────────────────────────

test('T4 the section: the four cells print the rule’s words and take "—"’s class from what the row covers (rowCoversOf) and DAILY COST’s cents — every line in its place, 661', () => {
  const lines = linesOf(SECTION);
  assert.equal(lines.length, 671, 'the registry cites :368, :371 and :379'); // RECWHAT-01 (2026-12-05): 664 — WHAT's cell and its note after NOTES', and the TOTAL row's blank cell under it; 661 until then — the three cited lines stand above both // HOST-03 (2026-12-18): 671 — seven lines below :379 (a hosted event's clear asked first in commit, clearCell's branch, boxIn's note); every line to :379 where it stood; 664 until then — the three cited lines stand above all seven
  assert.ok(lines[384].includes("${rowCoversOf(row) === null ? BLANK_CLASS : ''}`} data-ledger-cell=\"covers-from\" title={titleOf(row, 'coversFrom')} onClick={(e) => clickCell(e, row, 'coversFrom')}>{boxIn(row, 'coversFrom') ?? cellWordsOf(row, 'coversFrom')}</td>"), ':385');
  assert.ok(lines[385].includes("${rowCoversOf(row) === null ? BLANK_CLASS : ''}`} data-ledger-cell=\"covers-to\" title={titleOf(row, 'coversTo')} onClick={(e) => clickCell(e, row, 'coversTo')}>{boxIn(row, 'coversTo') ?? cellWordsOf(row, 'coversTo')}</td>"), ':386');
  assert.ok(lines[386].includes("${NOT_TYPED_TINT} ${rowCoversOf(row) === null ? BLANK_CLASS : ''}`} data-ledger-cell=\"days\" title={titleOf(row, 'days')}>{cellWordsOf(row, 'days')}</td>"), ':387');
  assert.ok(lines[387].includes("${NOT_TYPED_TINT} ${dailyCostCentsOf(row) === null ? BLANK_CLASS : ''}`} data-ledger-cell=\"daily-cost\" title={titleOf(row, 'dailyCost')}>{cellWordsOf(row, 'dailyCost')}</td>"), ':388');
  const s = code(SECTION);
  assert.equal(count(s, 'row.covers'), 0, 'the section reads no row’s covers itself');
  assert.equal(count(s, 'rowCoversOf(row) === null ? BLANK_CLASS'), 3);
});

// ── T5 · TOTAL AND EVERY READER OF A BOOKING, UNCHANGED ──────────────────────

test('T5 TOTAL counts as before this rule — a recurring row by its BUDGET, a booking by its share of the period, its row left out — and every reader of a booking still reads row.covers itself: TOTAL, the bookings’ words, the sheet’s bookings, /budget, the paste and the COVERS box', () => {
  const { ledger: s, bookings } = sheetOf(PLANS);
  // Monday to Wednesday: Harbor Diner $12 × 3, Harbor Ferry $8, Harbor Inn's three nights of $300 inside the period — Harbor Tea holds no BUDGET.
  assert.deepEqual(bookings.map((b) => [b.type, b.days, b.of, b.cents]), [['Harbor Inn', 3, 3, 30000]]);
  const total = totalBudgetOf(s.sheet, bookings, false, { from: MON, to: WED });
  assert.equal(total.cents, 3 * 1200 + 800 + 30000);
  assert.equal(total.cents, (s.sheet.filter((r) => r.covers === null).reduce((sum, r) => sum + (r.cents ?? 0), 0)) + 30000, 'the rows that are no booking by their BUDGET, the booking by its share');
  assert.equal(totalBudgetOf(s.sheet, bookings, true, { from: MON, to: WED }).cents, 3 * 1200 + 800 + 30000, 'a filter on: the rows shown, the booking at its price on its own row');
  // In the source: TOTAL's rule and the bookings' words read row.covers and coversDaysOf, never the rule the four columns read.
  const rules = code(RULES);
  const totalRule = rules.slice(rules.indexOf('export function totalBudgetOf('), rules.indexOf('// ── TIMEWIDE-01'));
  assert.equal(count(totalRule, 'rowCoversOf'), 0);
  assert.equal(count(totalRule, 'r.covers === null'), 1);
  assert.equal(count(totalRule, 'r.covers !== null'), 3);
  const bookingWords = rules.slice(rules.indexOf('export function bookingSharesOf('), rules.indexOf('export const BOOKINGS_FILTERED_WORDS'));
  assert.equal(count(bookingWords, 'rowCoversOf'), 0);
  assert.equal(count(bookingWords, 'coversDaysOf('), 2);
  // The COVERS box's text, the sheet's bookings, /budget and the paste: as they were.
  assert.equal(count(rules, "case 'coversFrom': case 'coversTo': return row.covers === null ? '' : coversPickText(row.covers);"), 1);
  assert.equal(count(code(ANSWER), 'const covered = routineInputs.filter((r) => r.covers !== null); const booked = buildBookingBudgetLines(covered, from, to);'), 1);
  const report = code(REPORT_INPUTS);
  assert.equal(count(report, 'const plain = buildRoutineBudgetLines(routineInputs.filter((r) => r.covers === null), rangeFrom, rangeTo);'), 1);
  assert.equal(count(report, 'const booked = buildBookingBudgetLines(routineInputs.filter((r) => r.covers !== null), rangeFrom, rangeTo);'), 1);
  assert.equal(count(code(PASTE), 'const coversSaid = standing.covers === null || standing.covers.from !== cells.booking.covers.from || standing.covers.to !== cells.booking.covers.to ? [bookingCoversStandWords(standing.covers)] : [];'), 1);
  // The four columns' readers read the one rule — no other reads row.covers for them.
  assert.equal(count(rules, 'rowCoversOf('), 1 + 2 + 3 + 3 + 2, 'its definition; the cells’ two days; the sort’s three; the CSV’s three; DAILY COST and DAYS’ words');
});

// ── T6 · THE COVERS CELL AND THE CELLS THAT NEVER OPEN ───────────────────────

test('T6 COVERS FROM and COVERS TO on a day of a repeating plan stay closed, in their own words — DAY_COVERS_WORDS, by the head words; on a booking they open; DAYS and DAILY COST never open and say the recurring row’s case too', () => {
  const { ledger: s } = sheetOf(PLANS);
  assert.equal(DAY_COVERS_WORDS, 'a recurring row covers its own day — Coverage Start and Coverage End are its Start Date; Coverage Days 1; Cost per Day its Budgeted Cost'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  const diner = rowOf(s, 'Harbor Diner', TUE);
  const inn = rowOf(s, 'Harbor Inn', MON);
  for (const column of ['coversFrom', 'coversTo'] as const) {
    assert.equal(cellOpens(column, diner, s.recording[diner.key], s.editing[diner.key]).refusal, DAY_COVERS_WORDS, `${column} on a repeating day`);
    assert.equal(cellOpens(column, inn, s.recording[inn.key], s.editing[inn.key]).refusal, null, `${column} on a booking`);
  }
  assert.notEqual(DAY_COVERS_WORDS, REPEATING_ROW_WORDS('Harbor Diner'));
  assert.match(code(RULES), /if \(!editing\.once && \(column === 'coversFrom' \|\| column === 'coversTo'\)\) return \{ refusal: DAY_COVERS_WORDS \};/);
  assert.match(code(RULES), /export const DAY_COVERS_WORDS = `a recurring row covers its own day — \$\{headWordOf\('coversFrom'\)\} and \$\{headWordOf\('coversTo'\)\} are its \$\{headWordOf\('date'\)\}; \$\{headWordOf\('days'\)\} 1; \$\{headWordOf\('dailyCost'\)\} its \$\{headWordOf\('budget'\)\}`;/);
  assert.equal(NEVER_OPENS_WORDS.days, 'worked out — Coverage End less Coverage Start; on a recurring row 1, its own day'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(NEVER_OPENS_WORDS.dailyCost, 'worked out — Budgeted Cost ÷ Coverage Days; on a recurring row its Budgeted Cost'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
});

// ── T7 · A RECORDED DAY ──────────────────────────────────────────────────────

test('T7 a recorded day of a repeating plan covers its own day as a planned one does — its WENT and ACTUAL its record’s; its four cells, sort values and CSV fields the same', () => {
  const RECORD: LedgerRecordInput = {
    record: { id: 'r-diner-tue', kind: 'routine_line', target_id: 'diner-line', occurrence_at: at(TUE, '19:00'), outcome: 'done', done_at: at(TUE, '19:00'), actual_cents: 1350, rating: null, note: null, notes: null, what: null, actual_minutes: null }, // RECWHAT-01 (2026-12-05): and its what — none here
    routineId: 'diner', routineName: 'Harbor Diner', zone: ZONE, role: 'place', activity: null, timeOfDay: null, durationMinutes: null,
  };
  const recorded = sheetOf(PLANS, MIDWEEK, { records: [RECORD] }).ledger;
  const planned = sheetOf(PLANS, MIDWEEK).ledger;
  const held = recorded.sheet.find((r) => r.id === 'r-diner-tue') ?? assert.fail('no recorded row');
  const plain = rowOf(planned, 'Harbor Diner', TUE);
  assert.deepEqual([cellWordsOf(held, 'went'), cellWordsOf(held, 'actual'), held.recurring], ['went', '$13.50', 'recurring']);
  assert.deepEqual(fourOf(held), [TUE, TUE, '1', '$12']);
  assert.deepEqual(fourOf(held), fourOf(plain));
  assert.deepEqual(FOUR.map((c) => sortKeyOf(held, c)), FOUR.map((c) => sortKeyOf(plain, c)));
  assert.deepEqual(FOUR.map((c) => LEDGER_CSV[c](held)), FOUR.map((c) => LEDGER_CSV[c](plain)));
  assert.deepEqual(FOUR.map((c) => LEDGER_CSV[c](held)), [TUE, TUE, '1', '12.00']);
});
