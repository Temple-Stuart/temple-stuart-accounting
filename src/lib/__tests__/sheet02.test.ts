/**
 * SHEET-02 (Alex, 2026-11-29) — START DATE · START TIME · END DATE · END TIME, RECURRING + FREQUENCY, the minutes gone.
 *
 * PART 1 — THE COLUMNS. The time sheet's clock columns say which day and which time: START DATE · START TIME · END DATE · END TIME. Every
 * row carries the day it ends (END DATE), whether its plan happens once or repeats (RECURRING) and how often (FREQUENCY, in the Expenses
 * table's own words). PLANNED MIN and LOGGED MIN leave the sheet — its columns, filters, TOTAL row, CSV and blank row — and the
 * registry's Time row loses its minutes cites. The rows still hold both minutes fields: END TIME is START plus the planned minutes.
 *
 * The rule (src/lib/operations/ledger.ts ledgerOf) is DRIVEN over a fixture built the Budget's own way (budget/days.ts
 * buildRoutineBudgetLines), as timesheet01's is: HERMETIC — no database, no network, and the only clock is the `now` handed in. Every
 * plan, place, amount and day below is made up. The section, the forms and the registry are read from their source with comments stripped
 * (the reader law). No pin here names a line number of any file — every pin finds its line by content.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code, comments } from '../sourceText';
import { BLANK } from '../budget/format';
import { buildRoutineBudgetLines, type RoutinePlanInput } from '../budget/days';
import type { RoutineWords } from '../budget/planLines';
import type { StopRecordRow } from '../operations/stopRecord';
import { TOOL_REGISTRY } from '../toolRegistry';
import { cadenceWords, daysWords, frequencyWords, isOnceRRule } from '../operations/rruleHelpers';
import {
  EMPTY_EXPENSE, EXPENSE_FIELDS, LEDGER_COLUMNS, LEDGER_CSV, LEDGER_HEAD_WORDS, LEDGER_TABLE, NEVER_OPENS_WORDS, NO_COLUMN_FILTERS, ONE_TIME_WORDS,
  RECORD_CELLS, RECURRING_WORDS, TYPED_COLUMNS, VALUE_COLUMNS, cellWordsOf, columnKind, endDayOf, endOf, frequencyCellWords, headWordOf,
  ledgerCsv, ledgerOf, planMinutesOf, recordBody, recurringCellWords, routineClocksOf, routineSchedulesOf, type ExpenseValues, type LedgerInput,
  type LedgerRecordInput, type LedgerSheetRow,
} from '../operations/ledger';

const RULES = 'src/lib/operations/ledger.ts';
const HELPERS = 'src/lib/operations/rruleHelpers.ts';
const ANSWER = 'src/lib/operations/ledgerAnswer.ts';
const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';
const FORM = 'src/components/workbench/operations/ledger/ExpenseForm.tsx';
const BOX = 'src/components/workbench/operations/ledger/ColumnBox.tsx';
const PASTE = 'src/lib/operations/pasteRows.ts';
const REGISTRY = 'src/lib/toolRegistry.ts';

const linesOf = (file: string): string[] => code(file).replace(/\n$/, '').split('\n');

// ── THE FIXTURE ──────────────────────────────────────────────────────────────

const ZONE = 'Atlantic/Reykjavik'; // UTC the year round — a local clock is the instant's own
const FROM = '2027-04-05'; // a Monday
const TO = '2027-04-11'; // the Sunday
const NOW = new Date('2027-04-08T12:00:00.000Z');
const at = (day: string, clock: string): string => `${day}T${clock}:00.000Z`;
/** A routine's window clock as the loader's mapper carries it (a @db.Time's JSON). */
const window = (clock: string): string => `1970-01-01T${clock}:00.000Z`;
const routine = (over: Partial<RoutinePlanInput> & { id: string; name: string; scheduleRrule: string }): RoutinePlanInput => ({
  entityId: 'P', entityType: 'personal', timezone: ZONE, startDate: null, endDate: null, removedDays: [], budgetAmount: null, coaCode: null, steps: [], startTime: null, endTime: null, role: 'place', ...over,
});
const LUNCH_RULE = 'FREQ=DAILY;COUNT=1;BYHOUR=12;BYMINUTE=30;BYSECOND=0';
const GYM_RULE = 'FREQ=DAILY;BYHOUR=6;BYMINUTE=30;BYSECOND=0';
const MEMBERSHIP_RULE = 'FREQ=MONTHLY;BYMONTHDAY=9;BYHOUR=0;BYMINUTE=0;BYSECOND=0';
const FERRY_RULE = 'FREQ=WEEKLY;BYDAY=FR;BYHOUR=23;BYMINUTE=0;BYSECOND=0';
const ROUTINES: RoutinePlanInput[] = [
  // A one-off at Harbor Cafe on Tuesday, 12:30–13:30 — its end_date two days on (a stay booked past its first day).
  routine({ id: 'lunch', name: 'Lunch', scheduleRrule: LUNCH_RULE, startDate: '2027-04-06', endDate: '2027-04-08', budgetAmount: 18, coaCode: '6150', startTime: window('12:30'), endTime: window('13:30') }),
  // Every day at 06:30 for an hour, from January.
  routine({ id: 'gym', name: 'Morning Gym', scheduleRrule: GYM_RULE, startDate: '2027-01-04', budgetAmount: 4, coaCode: '6200', startTime: window('06:30'), endTime: window('07:30') }),
  // An all-day charge on the 9th of every month.
  routine({ id: 'membership', name: 'Gym Membership', scheduleRrule: MEMBERSHIP_RULE, startDate: '2027-01-09', budgetAmount: 45, coaCode: '6200', role: 'all_day' }),
  // Fridays at 23:00 for ninety minutes — the window crosses midnight.
  routine({ id: 'ferry', name: 'Late Ferry', scheduleRrule: FERRY_RULE, startDate: '2027-01-01', budgetAmount: 7, coaCode: '6200', startTime: window('23:00'), endTime: window('00:30') }),
];
const ROLES = new Map(ROUTINES.map((r): [string, string] => [r.id, r.role]).concat([['kiosk', 'place']]));
const WORDS = new Map<string, RoutineWords>(ROUTINES.map((r): [string, RoutineWords] => [r.id, { name: r.name, timezone: ZONE, steps: new Map() }]));
const ACCOUNTS = [{ entityId: 'P', code: '6150', name: 'Dining Out' }, { entityId: 'P', code: '6200', name: 'Sport' }];
const BOOKS = [{ id: 'P', entityType: 'personal' }];
const record = (over: Partial<StopRecordRow> & { id: string; kind: StopRecordRow['kind']; target_id: string; occurrence_at: string }): StopRecordRow => ({
  outcome: 'done', done_at: over.occurrence_at, actual_cents: null, rating: null, note: null, notes: null, actual_minutes: null, ...over,
});
const stop = (routineId: string, routineName: string, durationMinutes: number | null, r: StopRecordRow): LedgerRecordInput => ({ record: r, routineId, routineName, zone: ZONE, role: 'place', activity: null, timeOfDay: null, durationMinutes });
const RECORDS: LedgerRecordInput[] = [
  // Monday's gym, recorded on its plan.
  stop('gym', 'Morning Gym', 60, record({ id: 'r-gym-mon', kind: 'routine', target_id: 'gym', occurrence_at: at('2027-04-05', '06:30'), actual_cents: 400, rating: 4, actual_minutes: 55 })),
  // Wednesday: a record whose routine the loader no longer lists — no plan line is its.
  stop('kiosk', 'Kiosk', null, record({ id: 'r-kiosk-wed', kind: 'routine', target_id: 'kiosk', occurrence_at: at('2027-04-07', '10:00'), actual_cents: 250 })),
];
const built = buildRoutineBudgetLines(ROUTINES, FROM, TO);
const INPUT: LedgerInput = {
  from: FROM, to: TO, now: NOW, records: RECORDS, links: [], lines: built.lines, open: [], notPlaced: built.notPlaced, routines: WORDS, roles: ROLES,
  locations: new Map(ROUTINES.map((r): [string, null] => [r.id, null])), once: new Map(ROUTINES.map((r): [string, boolean] => [r.id, isOnceRRule(r.scheduleRrule)])),
  clocks: routineClocksOf(ROUTINES), schedules: routineSchedulesOf(ROUTINES), subAccounts: [], minutes: planMinutesOf(ROUTINES), vendors: [], stays: [], accounts: ACCOUNTS, books: BOOKS,
};
const sheet = ledgerOf(INPUT).sheet;
const rowOf = (name: string, day: string): LedgerSheetRow => {
  const found = sheet.filter((r) => r.description === name && r.day === day);
  assert.equal(found.length, 1, `${name} on ${day}: one row`);
  return found[0];
};
/** The daily words, built from their two parts — the one wording every daily plan has. */
const dailyWords = (rule: string, start: string): string => `${cadenceWords(rule)} · ${daysWords(rule, start)}`;

// ── PART 1 · T1 THE COLUMNS AND THEIR HEAD WORDS ─────────────────────────────

test('P1-T1 the columns: twenty-six, in the ruled order — START DATE · START TIME · END DATE · END TIME after DAY, RECURRING · FREQUENCY after LOCATION; the spec, the filters and the CSV follow; END DATE, RECURRING and FREQUENCY are VALUE columns', () => {
  assert.deepEqual([...LEDGER_COLUMNS], ['day', 'date', 'start', 'endDate', 'end', 'city', 'region', 'country', 'location', 'recurring', 'frequency', 'accountName', 'book', 'subAccountName', 'description', 'vendor', 'instagramTag', 'went', 'stars', 'account', 'budget', 'actual', 'variance', 'match', 'underOver', 'notes']);
  assert.deepEqual([...LEDGER_HEAD_WORDS], ['DAY', 'START DATE', 'START TIME', 'END DATE', 'END TIME', 'CITY', 'REGION', 'COUNTRY', 'LOCATION', 'RECURRING', 'FREQUENCY', 'CATEGORY', 'ENTITY', 'TYPE', 'ITEMS', 'VENDOR', 'INSTAGRAM TAG', 'WENT', 'STARS', 'COA', 'BUDGET', 'ACTUAL', 'VARIANCE', 'MATCH', 'UNDER / OVER', 'NOTES']);
  assert.deepEqual([headWordOf('date'), headWordOf('start'), headWordOf('endDate'), headWordOf('end'), headWordOf('recurring'), headWordOf('frequency')], ['START DATE', 'START TIME', 'END DATE', 'END TIME', 'RECURRING', 'FREQUENCY']);
  assert.deepEqual(LEDGER_TABLE.map((c) => c.key), [...LEDGER_COLUMNS]);
  assert.deepEqual(LEDGER_TABLE.map((c) => c.label), [...LEDGER_HEAD_WORDS]);
  for (const column of ['endDate', 'recurring', 'frequency'] as const) {
    assert.equal(columnKind(column), 'value', `${column}: a checklist of its cell words`);
    assert.ok((VALUE_COLUMNS as readonly string[]).includes(column), `${column}: a VALUE column`);
  }
  assert.deepEqual(VALUE_COLUMNS.slice(0, 11), ['day', 'date', 'start', 'endDate', 'end', 'city', 'region', 'country', 'location', 'recurring', 'frequency'], 'in the sheet’s order');
  assert.equal(ledgerCsv([]), `${LEDGER_HEAD_WORDS.join(',')}\r\n`, 'the CSV header is the twenty-six heads');
  // The three are worked out, never typed: each says why on hover, in the cell's title.
  for (const column of ['endDate', 'recurring', 'frequency'] as const) assert.ok(!(TYPED_COLUMNS as readonly string[]).includes(column), `${column}: never typed in PART 1`);
  assert.equal(NEVER_OPENS_WORDS.endDate, 'worked out from START DATE, START TIME and END TIME');
  assert.equal(NEVER_OPENS_WORDS.recurring, "worked out from the plan's rule — whether it repeats is changed on Expenses");
  assert.equal(NEVER_OPENS_WORDS.frequency, "worked out from the plan's rule — how often it repeats is changed on Expenses");
});

// ── PART 1 · T2 THE MINUTES GONE ─────────────────────────────────────────────

test('P1-T2 the minutes gone: no PLANNED MIN or LOGGED MIN in the columns, the head words, the filters, the CSV, the section, the TOTAL row or the blank row — the row still holds both, and END TIME still reads the planned', () => {
  for (const gone of ['plannedMinutes', 'loggedMinutes']) {
    assert.ok(!(LEDGER_COLUMNS as readonly string[]).includes(gone), `${gone}: no column`);
    assert.ok(!(gone in NO_COLUMN_FILTERS), `${gone}: no filter`);
    assert.ok(!(gone in LEDGER_CSV), `${gone}: no CSV field`);
  }
  for (const gone of ['PLANNED MIN', 'LOGGED MIN']) assert.ok(!(LEDGER_HEAD_WORDS as readonly string[]).includes(gone), `${gone}: no head word`);
  assert.deepEqual(Object.keys(NO_COLUMN_FILTERS).sort(), [...LEDGER_COLUMNS].sort(), 'one filter per column — no more');
  assert.deepEqual(Object.keys(LEDGER_CSV).sort(), [...LEDGER_COLUMNS].sort(), 'one CSV field per column — no more');
  // The section: no minutes cell, no minutes sum; the TOTAL row's label spans every column before COA.
  const s = code(SECTION);
  assert.doesNotMatch(s, /planned-minutes|logged-minutes|totals\.plannedMinutes|totals\.loggedMinutes|minutesCellWords/);
  assert.match(s, /<th scope="row" colSpan=\{LEDGER_COLUMNS\.indexOf\('account'\)\} className=\{`\$\{cell\} text-left`\}>\{TOTAL_WORDS\}<\/th>/);
  const tfoot = s.slice(s.indexOf('<tfoot>'), s.indexOf('</tfoot>'));
  assert.deepEqual([...tfoot.matchAll(/data-ledger-total-([a-z-]+)/g)].map((m) => m[1]), ['account', 'budget', 'actual', 'variance', 'match', 'under-over', 'notes']);
  assert.equal(LEDGER_COLUMNS.indexOf('account') + 7, LEDGER_COLUMNS.length, 'the label and the seven cells after it fill the row');
  // The blank row: no LOGGED MIN box; the record it writes says no minutes; a box column no longer names the logged minutes.
  assert.ok(!(EXPENSE_FIELDS as readonly string[]).includes('logged'), 'no LOGGED MIN box');
  assert.ok(!('logged' in EMPTY_EXPENSE), 'the draft holds no logged minutes');
  assert.ok(!(RECORD_CELLS as readonly string[]).includes('loggedMinutes'), 'no record cell for the minutes');
  const values: ExpenseValues = { day: '2027-04-06', time: '12:30', allDay: false, zone: ZONE, instant: at('2027-04-06', '12:30'), name: 'Lunch', amount: '18.00', coa: '6150', bookId: 'P', location: null, vendor: { kind: 'none' }, actualCents: 1650, rating: 5, note: null, ahead: false, minutes: 60, tag: null, notes: null };
  assert.equal(recordBody(values, 'l-lunch').actual_minutes, null, 'the record says no minutes');
  assert.doesNotMatch(code(BOX), /loggedMinutes/, 'ColumnBox has no minutes box');
  assert.doesNotMatch(code(FORM), /loggedMinutes|plannedMinutes|rowPlannedMinutes|minutesCellWords/, 'the blank row works out no minutes');
  // The paste hands the blank row's one rule no logged minutes (Alex, Q1): its one call names none, and its dead-field test names STARS alone.
  const paste = code(PASTE);
  const call = paste.slice(paste.indexOf('const read = expenseInput({'), paste.indexOf('}, context.zone, context.now);'));
  assert.match(call, /end: '', tag: '', notes: '',/);
  assert.doesNotMatch(call, /\blogged\b/, 'the call passes no logged minutes');
  assert.match(paste, /if \(field === 'stars'\) throw new Error\(/, 'the dead-field test names STARS alone');
  assert.doesNotMatch(paste, /field === 'logged'/);
  // The row still holds both: END TIME is START plus the planned minutes.
  const gym = rowOf('Morning Gym', '2027-04-05');
  assert.deepEqual([gym.plannedMinutes, gym.loggedMinutes, endOf(gym)], [60, 55, '07:30'], 'the row keeps its minutes; END TIME reads the planned');
});

// ── PART 1 · T3 END DATE ─────────────────────────────────────────────────────

test('P1-T3 END DATE: the row’s day — the next day when END TIME is before START TIME, a one-off’s later end_date, a record with no plan its day; endDayOf by itself', () => {
  // The rule by itself.
  assert.equal(endDayOf('2027-04-06', '12:30', '13:30', null), '2027-04-06', 'same day');
  assert.equal(endDayOf('2027-04-09', '23:00', '00:30', null), '2027-04-10', 'across midnight: the next day');
  assert.equal(endDayOf('2027-04-30', '23:00', '00:30', null), '2027-05-01', 'across midnight at a month’s end');
  assert.equal(endDayOf('2027-04-06', '12:30', '13:30', '2027-04-08'), '2027-04-08', 'a one-off’s later end');
  assert.equal(endDayOf('2027-04-06', '12:30', '13:30', '2027-04-06'), '2027-04-06', 'a one-off ending on its own day');
  assert.equal(endDayOf('2027-04-06', '23:00', '00:30', '2027-04-06'), '2027-04-07', 'its end_date no later than its day: the clocks decide');
  assert.equal(endDayOf('2027-04-06', null, null, null), '2027-04-06', 'no clock: its day');
  assert.equal(endDayOf('2027-04-06', '12:30', '12:30', null), '2027-04-06', 'END at START: no crossing');
  assert.throws(() => endDayOf('2027-04-06', '25:00', '13:30', null), /"25:00" is not a clock/);
  // Through the rule, on the fixture's rows.
  assert.equal(rowOf('Morning Gym', '2027-04-06').endDay, '2027-04-06', 'a plan row: 06:30–07:30, its day');
  assert.equal(rowOf('Morning Gym', '2027-04-05').endDay, '2027-04-05', 'a recorded row on its plan: its day');
  assert.equal(rowOf('Late Ferry', '2027-04-09').endDay, '2027-04-10', 'Friday 23:00 for ninety minutes ends Saturday');
  assert.equal(rowOf('Lunch', '2027-04-06').endDay, '2027-04-08', 'the one-off at Harbor Cafe ends on its end_date — one row, on its START DATE');
  assert.equal(sheet.filter((r) => r.description === 'Lunch').length, 1, 'shown once');
  assert.equal(rowOf('Gym Membership', '2027-04-09').endDay, '2027-04-09', 'an all-day charge: its day');
  assert.equal(rowOf('Kiosk', '2027-04-07').endDay, '2027-04-07', 'a record with no plan: its day');
  // The cell and the file say the day.
  const ferry = rowOf('Late Ferry', '2027-04-09');
  assert.equal(cellWordsOf(ferry, 'endDate'), '2027-04-10');
  assert.equal(LEDGER_CSV.endDate(ferry), '2027-04-10');
  // The rule throws, by name, for a line whose routine was not read.
  assert.throws(() => ledgerOf({ ...INPUT, schedules: new Map() }), /whose schedule was not read/);
  assert.throws(() => ledgerOf({ ...INPUT, once: new Map() }), /whether it is a one-off was not read/);
});

// ── PART 1 · T4 RECURRING AND FREQUENCY ──────────────────────────────────────

test('P1-T4 RECURRING and FREQUENCY: one-time or recurring by the rule’s own test; how often in the Expenses table’s words — the cadence and the days, an INTERVAL said, a yearly rule’s month and day; "—" on a one-time row and on a row with no plan', () => {
  // The words, rule by rule.
  assert.equal(frequencyWords(GYM_RULE, '2027-01-04'), dailyWords(GYM_RULE, '2027-01-04'), 'daily: the cadence and its days');
  assert.equal(cadenceWords(GYM_RULE), 'daily');
  assert.equal(frequencyWords('FREQ=WEEKLY;BYDAY=MO,WE,FR;BYHOUR=7;BYMINUTE=0;BYSECOND=0', '2027-01-04'), 'weekly · Mon, Wed, Fri');
  assert.equal(frequencyWords('FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;BYHOUR=7;BYMINUTE=0;BYSECOND=0', '2027-01-04'), 'weekly · Mon–Fri');
  assert.equal(frequencyWords(FERRY_RULE, '2027-01-01'), 'weekly · Fri');
  assert.equal(frequencyWords(MEMBERSHIP_RULE, '2027-01-09'), 'monthly · 9th', 'monthly on its Nth day');
  assert.equal(frequencyWords('FREQ=MONTHLY;BYDAY=3TH;BYHOUR=18;BYMINUTE=0;BYSECOND=0', '2027-01-21'), 'monthly · 3rd Thu', 'monthly on its nth weekday');
  assert.equal(frequencyWords('FREQ=MONTHLY;BYDAY=-1FR;BYHOUR=18;BYMINUTE=0;BYSECOND=0', '2027-01-29'), 'monthly · last Fri');
  assert.equal(frequencyWords('FREQ=MONTHLY;INTERVAL=2;BYMONTHDAY=10;BYHOUR=9;BYMINUTE=0;BYSECOND=0', '2027-01-10'), 'every 2 months · 10th', 'every 2 months: the INTERVAL said, the days read without it');
  assert.equal(frequencyWords('FREQ=MONTHLY;INTERVAL=6;BYMONTHDAY=28;BYHOUR=9;BYMINUTE=0;BYSECOND=0', '2027-01-28'), 'every 6 months · 28th');
  assert.equal(frequencyWords('FREQ=WEEKLY;INTERVAL=2;BYDAY=TU;BYHOUR=9;BYMINUTE=0;BYSECOND=0', '2027-01-05'), 'every 2 weeks · Tue');
  assert.equal(frequencyWords('FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=10;BYHOUR=9;BYMINUTE=0;BYSECOND=0', '2027-01-10'), 'monthly · 10th', 'an INTERVAL of 1 says no "every" — and its days are read without it, as every INTERVAL rule’s are');
  assert.equal(frequencyWords('FREQ=YEARLY;BYMONTH=9;BYMONTHDAY=14;BYHOUR=9;BYMINUTE=0;BYSECOND=0', '2027-09-14'), 'yearly · Sep 14', 'yearly: its month and day in the file’s month words');
  assert.equal(frequencyWords('FREQ=YEARLY;INTERVAL=2;BYMONTH=2;BYMONTHDAY=27;BYHOUR=9;BYMINUTE=0;BYSECOND=0', '2027-02-27'), 'every 2 years · Feb 27');
  assert.equal(frequencyWords('FREQ=YEARLY;BYMONTH=2,8;BYMONTHDAY=27;BYHOUR=9;BYMINUTE=0;BYSECOND=0', '2027-02-27'), 'yearly · —', 'two months: no one month and day to name');
  assert.equal(frequencyWords('FREQ=DAILY;BYHOUR=6;BYMINUTE=30', '2027-01-04'), 'daily · —', 'a rule the Expenses table cannot read the days of (no BYSECOND=0): its own "—"');
  assert.throws(() => frequencyWords('FREQ=MONTHLY;INTERVAL=0;BYMONTHDAY=10;BYHOUR=9;BYMINUTE=0;BYSECOND=0', '2027-01-10'), /INTERVAL=0 .* is not a whole number of 1 or more/);
  assert.throws(() => frequencyWords('FREQ=MONTHLY;INTERVAL=two;BYMONTHDAY=10;BYHOUR=9;BYMINUTE=0;BYSECOND=0', '2027-01-10'), /INTERVAL=two/);
  // The Expenses table's own DAYS column stays as it was (Alex, Q3): "—" for an INTERVAL rule and a yearly rule.
  assert.equal(daysWords('FREQ=MONTHLY;INTERVAL=2;BYMONTHDAY=10;BYHOUR=9;BYMINUTE=0;BYSECOND=0', '2027-01-10'), '—');
  assert.equal(daysWords('FREQ=YEARLY;BYMONTH=9;BYMONTHDAY=14;BYHOUR=9;BYMINUTE=0;BYSECOND=0', '2027-09-14'), '—');
  assert.equal((code(HELPERS).match(/export function frequencyWords\(/g) ?? []).length, 1, 'one function, beside cadenceWords and daysWords');
  // The rows: a one-off, a daily plan recorded and not, a monthly charge, a weekly crossing midnight, a record with no plan.
  assert.deepEqual([ONE_TIME_WORDS, RECURRING_WORDS], ['one-time', 'recurring']);
  const lunch = rowOf('Lunch', '2027-04-06');
  assert.deepEqual([lunch.recurring, lunch.frequency], ['one-time', null], 'a one-off: one-time, and no frequency');
  assert.deepEqual([recurringCellWords(lunch), frequencyCellWords(lunch)], ['one-time', BLANK], '"—" under FREQUENCY on a one-time row');
  for (const day of ['2027-04-05', '2027-04-06']) {
    const gym = rowOf('Morning Gym', day);
    assert.deepEqual([gym.recurring, gym.frequency], ['recurring', dailyWords(GYM_RULE, '2027-01-04')], `Morning Gym on ${day}`);
  }
  assert.deepEqual([rowOf('Gym Membership', '2027-04-09').recurring, rowOf('Gym Membership', '2027-04-09').frequency], ['recurring', 'monthly · 9th']);
  assert.deepEqual([rowOf('Late Ferry', '2027-04-09').recurring, rowOf('Late Ferry', '2027-04-09').frequency], ['recurring', 'weekly · Fri']);
  const kiosk = rowOf('Kiosk', '2027-04-07');
  assert.deepEqual([kiosk.recurring, kiosk.frequency], [null, null], 'no plan: neither');
  assert.deepEqual([recurringCellWords(kiosk), frequencyCellWords(kiosk), LEDGER_CSV.recurring(kiosk), LEDGER_CSV.frequency(kiosk)], [BLANK, BLANK, '', ''], '"—" on screen, an empty field in the file');
  // The file, whole, for three rows — the clock columns, the plan's words, no minutes.
  const lineOf = (row: LedgerSheetRow): string => ledgerCsv([row]).split('\r\n')[1];
  assert.equal(lineOf(rowOf('Late Ferry', '2027-04-09')), 'Friday,2027-04-09,23:00,2027-04-10,00:30,,,,,recurring,weekly · Fri,Sport,Personal,Late Ferry,,,,planned,,P-6200,7.00,,,,,');
  assert.equal(lineOf(lunch), 'Tuesday,2027-04-06,12:30,2027-04-08,13:30,,,,,one-time,,Dining Out,Personal,Lunch,,,,not recorded,,P-6150,18.00,,,,,');
  assert.equal(lineOf(kiosk), 'Wednesday,2027-04-07,10:00,2027-04-07,,,,,,,,,,Kiosk,,,,went,,,,2.50,,,,');
});

// ── PART 1 · T5 THE SECTION ──────────────────────────────────────────────────

test('P1-T5 the section draws the three cells in their places — END DATE between START TIME and END TIME, RECURRING and FREQUENCY after LOCATION — each its words, titled, the blank class on a blank; none opens', () => {
  const s = code(SECTION);
  const cells = [...s.matchAll(/data-ledger-cell="([a-z-]+)"/g)].map((m) => m[1]);
  assert.deepEqual(cells, LEDGER_COLUMNS.map((c) => c.replace(/[A-Z]/g, (u) => `-${u.toLowerCase()}`)), 'one cell per column, in its order');
  assert.match(s, /<td className=\{`\$\{cell\} whitespace-nowrap tabular-nums`\} data-ledger-cell="end-date" title=\{titleOf\(row, 'endDate'\)\}>\{row\.endDay\}<\/td>/);
  assert.match(s, /<td className=\{`\$\{cell\} whitespace-nowrap \$\{row\.recurring === null \? BLANK_CLASS : ''\}`\} data-ledger-cell="recurring" title=\{titleOf\(row, 'recurring'\)\}>\{recurringCellWords\(row\)\}<\/td>/);
  assert.match(s, /<td className=\{`\$\{cell\} whitespace-nowrap \$\{row\.frequency === null \? BLANK_CLASS : ''\}`\} data-ledger-cell="frequency" title=\{titleOf\(row, 'frequency'\)\}>\{frequencyCellWords\(row\)\}<\/td>/);
  assert.doesNotMatch(s, /clickCell\(e, row, '(endDate|recurring|frequency)'\)/, 'no click — none of the three opens in PART 1');
  // The answer hands the rule each routine's schedule from the routines it already read — no query added.
  const a = code(ANSWER);
  assert.match(a, /schedules: routineSchedulesOf\(routineInputs\),/);
  assert.equal((a.match(/db\.[a-z_]+\.(findMany|findFirst)\(/g) ?? []).length, 9, 'the nine reads, as they were');
  // The blank row: the three are worked out once the row is saved, in their columns' places (PART 2 and PART 3 give them boxes).
  const f = code(FORM);
  assert.deepEqual([...f.matchAll(/^\s*case '(\w+)':/gm)].map((m) => m[1]), [...LEDGER_COLUMNS], 'a case a column, in its order');
  for (const column of ['endDate', 'recurring', 'frequency']) assert.match(f, new RegExp(`case '${column}': return <span title=\\{ROW_LATER_WORDS\\} data-ledger-expense-later>\\{ROW_LATER_MARK\\}</span>;`));
});

// ── PART 1 · T6 THE REGISTRY'S TIME ROW ──────────────────────────────────────

test('P1-T6 the registry’s Time row: LIVE with its four beats; the customer line names no minutes; the citation cites no minutes line; the dated note quotes Alex; the file keeps its length', () => {
  const time = TOOL_REGISTRY.find((t) => t.name === 'Time');
  assert.ok(time);
  assert.deepEqual([time.status, time.beats, time.why], ['LIVE', { discover: true, decide: true, commit: true, record: true }, undefined]);
  assert.equal(time.customer, 'You can see every stop you logged, day by day — what each cost — filter and export them; the day itself is entered on the home dashboard.');
  assert.doesNotMatch(time.customer, /how long it took against its plan|where the hours went/);
  assert.doesNotMatch(time.citation, /PLANNED MIN|LOGGED MIN|TIME-03 \(2026-10-26\) the minutes|ledgerAnswer\.ts:\d+|LEDGER_HEAD_WORDS|\(the two cells\)|the TOTAL row's two sums/, 'no minutes cite stands');
  assert.match(time.citation, /record: src\/components\/workbench\/operations\/ledger\/LedgerSection\.tsx \(every stop recorded, by date, city, COA and vendor; "\+ expense" through ledger\/ExpenseForm\.tsx:78/, 'the record beat stands');
  assert.match(linesOf(FORM)[77] ?? '', /^export default function ExpenseRow\(/, 'ExpenseForm.tsx:78 holds what it cites');
  assert.match(comments(REGISTRY), /SHEET-02 \(Alex, 2026-11-29 — "not sure that mins logged, mins planned is honestly needed"\): the minutes leave the sheet/);
  assert.equal(linesOf(REGISTRY).length, 761, 'no line added or removed — Landing.tsx cites lines of this file');
  assert.equal(linesOf(RULES).length > 0, true);
});
