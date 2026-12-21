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
import { ALL_DAY_CLOCK, END_TIME_REQUIRED_WORDS, cadenceWords, clockWords, compileFormToRRule, daysWords, formOfRule, frequencyWords, isOnceRRule, oneOffEndKeepsSpan } from '../operations/rruleHelpers';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
Object.assign(globalThis, { React }); // PART 3 draws FREQUENCY's box — its JSX reads React as a global under tsx (edit01.test.ts's way)
import type { RoutineForm } from '../../components/workbench/operations/routines/types';
import FrequencyBox from '../../components/workbench/operations/ledger/FrequencyBox';
import { savePlanCell } from '../../components/workbench/operations/ledger/cellSaves';
import { makePlan, patchRoutine } from '../../components/workbench/operations/ledger/ledgerWrites';
import {
  CELL_REACH_WORDS, EVERY_MONTHS_WORDS, FREQUENCY_FIELD_WORDS, FREQUENCY_KINDS, FREQUENCY_KIND_WORDS, FREQUENCY_ONE_TIME_WORDS, FREQUENCY_PICK_FIELDS, FREQUENCY_REACH_WORDS, MONTH_DAY_WORDS, YEAR_MONTH_WORDS,
  cellReachWords, frequencyPickOf, frequencyPickRule, frequencyRuleOf, frequencyUnreadWords, planNameTakenWords, recurringNextColumn, recurringTypedWords, requiredWords, type FrequencyPick,
  EMPTY_EXPENSE, EXPENSE_FIELDS, EXPENSE_FIELD_WORDS, NO_PLAN_LINE_WORDS, PLAN_CELLS, REPEATING_WHOLE_WORDS, boxTextOf, cellOpens, dayTypedWords, endDateBeforeWords, expenseInput, oneOffBody, planCellWrite, type LedgerEditingPlan,
  LEDGER_COLUMNS, LEDGER_CSV, LEDGER_HEAD_WORDS, LEDGER_TABLE, NEVER_OPENS_WORDS, NO_COLUMN_FILTERS, ONE_TIME_WORDS,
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
  entityId: 'P', entityType: 'personal', timezone: ZONE, startDate: null, endDate: null, covers: null, removedDays: [], budgetAmount: null, coaCode: null, steps: [], startTime: null, endTime: null, role: 'place', ...over,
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
  // PART 3: a one-off charge on Saturday — all day, no clock.
  routine({ id: 'ticket', name: 'Ferry Ticket', scheduleRrule: 'FREQ=DAILY;COUNT=1;BYHOUR=0;BYMINUTE=0;BYSECOND=0', startDate: '2027-04-10', endDate: '2027-04-10', budgetAmount: 12, coaCode: '6200', role: 'all_day' }),
];
const ROLES = new Map(ROUTINES.map((r): [string, string] => [r.id, r.role]).concat([['kiosk', 'place']]));
const WORDS = new Map<string, RoutineWords>(ROUTINES.map((r): [string, RoutineWords] => [r.id, { name: r.name, timezone: ZONE, steps: new Map() }]));
const ACCOUNTS = [{ entityId: 'P', code: '6150', name: 'Dining Out' }, { entityId: 'P', code: '6200', name: 'Sport' }];
const BOOKS = [{ id: 'P', entityType: 'personal' }];
const record = (over: Partial<StopRecordRow> & { id: string; kind: StopRecordRow['kind']; target_id: string; occurrence_at: string }): StopRecordRow => ({
  outcome: 'done', done_at: over.occurrence_at, actual_cents: null, rating: null, note: null, notes: null, what: null, actual_minutes: null, ...over, // RECWHAT-01 (2026-12-05): and its what — none here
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
  from: FROM, to: TO, now: NOW, records: RECORDS, links: [], hosts: [], lines: built.lines, open: [], notPlaced: built.notPlaced, lineItems: new Map([...WORDS.values()].flatMap((w) => [...w.steps.keys()].map((id): [string, null] => [id, null]))) /* ITEMS-01 (2026-12-01): each active line's own ITEMS — none here */, routines: WORDS, roles: ROLES, // HOST-03 (2026-12-18): the input says its hosted events — none here
  locations: new Map(ROUTINES.map((r): [string, null] => [r.id, null])), once: new Map(ROUTINES.map((r): [string, boolean] => [r.id, isOnceRRule(r.scheduleRrule)])),
  clocks: routineClocksOf(ROUTINES), schedules: routineSchedulesOf(ROUTINES), subAccounts: [], minutes: planMinutesOf(ROUTINES), vendors: [], places: new Map([...ROLES.keys()].map((id): [string, string | null] => [id, null])) /* ROWPLACE-01 (2026-11-30): each routine's own place — none here; `stays: []` until then */, accounts: ACCOUNTS, books: BOOKS,
};
const ledger = ledgerOf(INPUT);
const sheet = ledger.sheet;
const rowOf = (name: string, day: string): LedgerSheetRow => {
  const found = sheet.filter((r) => r.description === name && r.day === day);
  assert.equal(found.length, 1, `${name} on ${day}: one row`);
  return found[0];
};
/** The daily words, built from their two parts — the one wording every daily plan has. */
const dailyWords = (rule: string, start: string): string => `${cadenceWords(rule)} · ${daysWords(rule, start)}`;

// ── PART 1 · T1 THE COLUMNS AND THEIR HEAD WORDS ─────────────────────────────

test('P1-T1 the columns: twenty-six (thirty since SHEET-03, 2026-11-29: COVERS FROM · COVERS TO · DAYS · DAILY COST after BUDGET), in the ruled order — START DATE · START TIME · END DATE · END TIME after DAY, RECURRING · FREQUENCY after LOCATION; the spec, the filters and the CSV follow; END DATE, RECURRING and FREQUENCY are VALUE columns', () => {
  assert.deepEqual([...LEDGER_COLUMNS], ['day', 'date', 'start', 'endDate', 'end', 'recurring', 'frequency', 'country', 'region', 'city', 'location', 'book', 'accountName', 'subAccountName', 'description', 'vendor', 'instagramTag', 'bookedVia', 'bookedViaTag', 'host', 'spots', 'rsvpBy', 'invite', 'went', 'account', 'budget', 'coversFrom', 'coversTo', 'days', 'dailyCost', 'actual', 'variance', 'match', 'underOver', 'what', 'why', 'notes', 'stars']); // VIA-01 (2026-11-30): bookedVia and bookedViaTag after instagramTag · SHEET-03 (2026-11-29): a booking's four after budget · PLANWHY-01 (2026-12-04): 'why' after 'bookedViaTag' // RECWHAT-01 (2026-12-05): the thirty-fourth column — 'what' after 'notes' // HOST-03 (2026-12-18): host, spots, rsvpBy and invite after why — thirty-eight keys; thirty-four until then // SHEETGROUPS-01 (2026-12-21): re-pointed — the seven groups' order, the same thirty-eight; the old order until then
  assert.deepEqual([...LEDGER_HEAD_WORDS], ['Day of Week', 'Start Date', 'Start Time', 'End Date', 'End Time', 'Recurrence', 'Frequency', 'Country', 'State / Province', 'City', 'Location Context', 'Entity', 'Category', 'Subcategory', 'Item / Service', 'Vendor', 'Vendor Instagram', 'Booking Platform', 'Platform Instagram', 'Access Type', 'Capacity', 'RSVP Deadline', 'Invitation Text', 'Attendance Status', 'Account Code', 'Budgeted Cost', 'Coverage Start', 'Coverage End', 'Coverage Days', 'Cost per Day', 'Actual Cost', 'Variance', 'Transaction Match', 'Budget Status', 'Description', 'Purpose', 'Reflection', 'Rating']); // VIA-01 (2026-11-30): thirty-two — BOOKED VIA · BOOKED VIA INSTAGRAM TAG after INSTAGRAM TAG · PLANWHY-01 (2026-12-04): WHY after BOOKED VIA INSTAGRAM TAG — thirty-three // RECWHAT-01 (2026-12-05): WHAT after NOTES — thirty-four head words // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE after WHY — thirty-eight head words; thirty-four until then // SHEETWORDS-01 (2026-12-21): re-pointed — the thirty-eight new names, in the same order; the old capitals until then // SHEETGROUPS-01 (2026-12-21): re-pointed — the seven groups' order, the same thirty-eight; the old order until then
  assert.deepEqual([headWordOf('date'), headWordOf('start'), headWordOf('endDate'), headWordOf('end'), headWordOf('recurring'), headWordOf('frequency')], ['Start Date', 'Start Time', 'End Date', 'End Time', 'Recurrence', 'Frequency']); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(LEDGER_TABLE.map((c) => c.key), [...LEDGER_COLUMNS]);
  assert.deepEqual(LEDGER_TABLE.map((c) => c.label), [...LEDGER_HEAD_WORDS]);
  for (const column of ['endDate', 'recurring', 'frequency'] as const) {
    assert.equal(columnKind(column), 'value', `${column}: a checklist of its cell words`);
    assert.ok((VALUE_COLUMNS as readonly string[]).includes(column), `${column}: a VALUE column`);
  }
  assert.deepEqual(VALUE_COLUMNS.slice(0, 11), ['day', 'date', 'start', 'endDate', 'end', 'city', 'region', 'country', 'location', 'recurring', 'frequency'], 'in the sheet’s order');
  assert.equal(ledgerCsv([]), `${LEDGER_HEAD_WORDS.join(',')}\r\n`, 'the CSV header is the thirty heads'); // SHEET-03 (2026-11-29): thirty — twenty-six until then
  // RECURRING and FREQUENCY are worked out, never typed: each says why on hover, in the cell's title. PART 2 (2026-11-29): END DATE is typed — a one-off's own, after START TIME (`worked out from START DATE, START TIME and END TIME` until then).
  // PART 3 (2026-11-29): RECURRING and FREQUENCY are typed too — a one-off made a plan ("worked out from the plan's rule — whether it repeats / how often it repeats is changed on Expenses" until then).
  assert.deepEqual(TYPED_COLUMNS.slice(0, 10), ['date', 'start', 'endDate', 'end', 'recurring', 'frequency', 'country', 'region', 'city', 'location'], 'END DATE, RECURRING and FREQUENCY typed, in their places'); // SHEETGROUPS-01 (Alex, 2026-12-21, ruling 3A): the typed columns in the groups' order — Schedule's six typed, then Geography's four; the old order until then
  for (const column of ['endDate', 'recurring', 'frequency']) assert.ok(!(column in NEVER_OPENS_WORDS), `${column} says no "never opens"`);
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
  assert.deepEqual([...tfoot.matchAll(/data-ledger-total-([a-z-]+)/g)].map((m) => m[1]), ['account', 'budget', 'covers-from', 'covers-to', 'days', 'daily-cost', 'actual', 'variance', 'match', 'under-over', 'what', 'why', 'notes', 'stars']); // SHEET-03 (2026-11-29): the booking's four empty cells after BUDGET // RECWHAT-01 (2026-12-05): and a blank cell under WHAT, the row's last // SHEETGROUPS-01 (2026-12-21): Experience's four blank cells close the row — WHAT, WHY, NOTES, STARS; 'notes', 'what' until then
  assert.equal(LEDGER_COLUMNS.indexOf('account') + 14, LEDGER_COLUMNS.length, 'the label and the fourteen cells after it fill the row'); // SHEET-03 (2026-11-29): eleven — seven until then // RECWHAT-01 (2026-12-05): twelve — WHAT's blank cell, the last; eleven until then // SHEETGROUPS-01 (2026-12-21): fourteen — COA's, the nine after it and Experience's four; + 12, 'the twelve cells', until then
  // The blank row: no LOGGED MIN box; the record it writes says no minutes; a box column no longer names the logged minutes.
  assert.ok(!(EXPENSE_FIELDS as readonly string[]).includes('logged'), 'no LOGGED MIN box');
  assert.ok(!('logged' in EMPTY_EXPENSE), 'the draft holds no logged minutes');
  assert.ok(!(RECORD_CELLS as readonly string[]).includes('loggedMinutes'), 'no record cell for the minutes');
  const values: ExpenseValues = { day: '2027-04-06', time: '12:30', allDay: false, zone: ZONE, instant: at('2027-04-06', '12:30'), name: 'Lunch', amount: '18.00', coa: '6150', bookId: 'P', location: null, vendor: { kind: 'none' }, actualCents: 1650, rating: 5, note: null, items: null, ahead: false, minutes: 60, tag: null, via: { kind: 'none' }, viaTag: null, why: null, notes: null, what: null, endDate: '2027-04-06', rule: null, covers: null, place: null, until: null, share: null, lineItems: null }; // PART 2 (2026-11-29): the value says the day it ends; PART 3: and no rule — one-time · ROWPLACE-01 (2026-11-30): and the row's own place — none here · RECUR-01 (2026-11-30): and `until` — a recurring row's last day; none on a one-time row · RECUR-02 (2026-12-01): and no `share` — a recurring row within its COVERS alone carries one · ITEMS-01 (2026-12-01): and no `lineItems` — a recurring row's ITEMS on its line alone // VIA-01 (2026-11-30): booked direct — no booked via, no tag // PLANWHY-01 (2026-12-04): and its why — none typed // RECWHAT-01 (2026-12-05): and its what — none here
  assert.equal(recordBody(values, 'l-lunch').actual_minutes, null, 'the record says no minutes');
  assert.doesNotMatch(code(BOX), /loggedMinutes/, 'ColumnBox has no minutes box');
  assert.doesNotMatch(code(FORM), /loggedMinutes|plannedMinutes|rowPlannedMinutes|minutesCellWords/, 'the blank row works out no minutes');
  // The paste hands the blank row's one rule no logged minutes (Alex, Q1): its one call names none, and its dead-field test names STARS alone.
  const paste = code(PASTE);
  const call = paste.slice(paste.indexOf('const read = expenseInput({'), paste.indexOf('}, context.zone, context.now);'));
  assert.match(call, /end: '', tag: '', viaTag: '', why: cells\.whyPicked === null \? '' : cells\.whyPicked, notes: '',/); // VIA-01 (2026-11-30): the paste hands the booked via's tag blank too — set LAST, as the vendor's · PLANWHY-01 (2026-12-04): the paste hands the row's Why in its box
  assert.doesNotMatch(call, /\blogged\b/, 'the call passes no logged minutes');
  assert.match(paste, /if \(field === 'stars' \|\| field === 'endDate' \|\| field === 'recurring' \|\| field === 'frequency' \|\| field === 'coversFrom' \|\| field === 'coversTo'\) throw new Error\(/, 'the dead-field test names the boxes the paste never fills'); // SHEET-03 (2026-11-29) (PART 1): and COVERS FROM and COVERS TO, handed blank · PART 2 (2026-11-29): END DATE, handed blank, joins STARS (Alex, ANSWERS 2 — 1); PART 3: RECURRING and FREQUENCY too; STARS alone until PART 2 // RECWHAT-01 (2026-12-05): (1/2) and WHAT, handed blank — the paste reads no What column in this part // RECWHAT-01 (2026-12-05) (2/2): WHAT is filled now, under the What column — the dead-field test names it no more (named in (1/2))
  assert.doesNotMatch(paste, /field === 'logged'/);
  // The row still holds both: END TIME is START plus the planned minutes.
  const gym = rowOf('Morning Gym', '2027-04-05');
  assert.deepEqual([gym.plannedMinutes, gym.loggedMinutes, endOf(gym)], [60, 55, '07:30'], 'the row keeps its minutes; END TIME reads the planned');
});

// ── PART 1 · T3 END DATE ─────────────────────────────────────────────────────

test('P1-T3 END DATE: the row’s day — the next day when END TIME is before START TIME, a one-off’s later end_date, a record with no plan its day; endDayOf by itself', () => {
  // The rule by itself. SHEET-02c (2026-11-29): it reads the row's START and its planned minutes — its length (ledger.ts lengthEndOf) — where it read the row's two clocks until then.
  assert.equal(endDayOf('2027-04-06', '12:30', 60, null), '2027-04-06', 'same day');
  assert.equal(endDayOf('2027-04-09', '23:00', 90, null), '2027-04-10', 'across midnight: the next day');
  assert.equal(endDayOf('2027-04-30', '23:00', 90, null), '2027-05-01', 'across midnight at a month’s end');
  assert.equal(endDayOf('2027-04-06', '12:30', 60, '2027-04-08'), '2027-04-06', 'a one-off with a length ends on its length’s day, not its later end_date'); // SHEET-02c (2026-11-29): its length, not its stored end_date — '2027-04-08' until then
  assert.equal(endDayOf('2027-04-06', '12:30', null, '2027-04-08'), '2027-04-08', 'a one-off with no length: its later end'); // SHEET-02c (2026-11-29): a row with no END TIME keeps its stored end_date
  assert.equal(endDayOf('2027-04-06', null, null, '2027-04-08'), '2027-04-08', 'a charge: its later end');
  assert.equal(endDayOf('2027-04-06', '12:30', 60, '2027-04-06'), '2027-04-06', 'a one-off ending on its own day');
  assert.equal(endDayOf('2027-04-06', '23:00', 90, '2027-04-06'), '2027-04-07', 'its length decides');
  assert.equal(endDayOf('2027-04-06', null, null, null), '2027-04-06', 'no clock: its day');
  assert.equal(endDayOf('2027-04-06', '12:30', 0, null), '2027-04-06', 'no minutes past START: no crossing'); // SHEET-02c (2026-11-29): END at START — 0 minutes; '12:30' as END until then
  assert.throws(() => endDayOf('2027-04-06', '25:00', 60, null), /"25:00" is not a clock/);
  // Through the rule, on the fixture's rows.
  assert.equal(rowOf('Morning Gym', '2027-04-06').endDay, '2027-04-06', 'a plan row: 06:30–07:30, its day');
  assert.equal(rowOf('Morning Gym', '2027-04-05').endDay, '2027-04-05', 'a recorded row on its plan: its day');
  assert.equal(rowOf('Late Ferry', '2027-04-09').endDay, '2027-04-10', 'Friday 23:00 for ninety minutes ends Saturday');
  assert.equal(rowOf('Lunch', '2027-04-06').endDay, '2027-04-06', 'the one-off at Harbor Cafe ends where its hour does — one row, on its START DATE'); // SHEET-02c (2026-11-29): its length (12:30 for an hour), not its stored end_date — '2027-04-08' until then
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
  assert.equal(lineOf(rowOf('Late Ferry', '2027-04-09')), 'Friday,2027-04-09,23:00,2027-04-10,00:30,recurring,weekly · Fri,,,,,Personal,Sport,Late Ferry,,,,,,,,,,planned,P-6200,7.00,2027-04-09,2027-04-09,1,7.00,,,,,,,,'); // RECUR-03 (2026-12-02): a recurring row covers its own day — COVERS FROM and COVERS TO its date, DAYS 1, DAILY COST its BUDGET (four empty fields until then) · VIA-01 (2026-11-30): BOOKED VIA and its tag, two empty fields after INSTAGRAM TAG · SHEET-03 (2026-11-29): the booking's four empty fields after BUDGET · PLANWHY-01 (2026-12-04): thirty-three fields — WHY after BOOKED VIA INSTAGRAM TAG, an empty field with none said // RECWHAT-01 (2026-12-05): thirty-four fields — WHAT after NOTES, an empty field with none said // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE, four empty fields after WHY's — the row hosts no event // SHEETGROUPS-01 (2026-12-21): re-pointed — the line in the seven groups' order, the same fields; the old order until then
  assert.equal(lineOf(lunch), 'Tuesday,2027-04-06,12:30,2027-04-06,13:30,one-time,,,,,,Personal,Dining Out,Lunch,,,,,,,,,,not recorded,P-6150,18.00,,,,,,,,,,,,'); // VIA-01 (2026-11-30): BOOKED VIA and its tag, two empty fields after INSTAGRAM TAG · SHEET-03 (2026-11-29): the booking's four empty fields after BUDGET // SHEET-02c (2026-11-29): END DATE its length's day — 2027-04-08, its stored end_date, until then // PLANWHY-01 (2026-12-04): thirty-three fields — WHY after BOOKED VIA INSTAGRAM TAG, an empty field with none said // RECWHAT-01 (2026-12-05): thirty-four fields — WHAT after NOTES, an empty field with none said // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE, four empty fields after WHY's — the row hosts no event // SHEETGROUPS-01 (2026-12-21): re-pointed — the line in the seven groups' order, the same fields; the old order until then
  assert.equal(lineOf(kiosk), 'Wednesday,2027-04-07,10:00,2027-04-07,,,,,,,,,,Kiosk,,,,,,,,,,went,,,,,,,2.50,,,,,,,'); // VIA-01 (2026-11-30): BOOKED VIA and its tag, two empty fields after INSTAGRAM TAG · SHEET-03 (2026-11-29): the booking's four empty fields after BUDGET · PLANWHY-01 (2026-12-04): thirty-three fields — WHY after BOOKED VIA INSTAGRAM TAG, an empty field with none said // RECWHAT-01 (2026-12-05): thirty-four fields — WHAT after NOTES, an empty field with none said // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE, four empty fields after WHY's — the row hosts no event // SHEETGROUPS-01 (2026-12-21): re-pointed — the line in the seven groups' order, the same fields; the old order until then
});

// ── PART 1 · T5 THE SECTION ──────────────────────────────────────────────────

test('P1-T5 the section draws the three cells in their places — END DATE between START TIME and END TIME, RECURRING and FREQUENCY after LOCATION — each its words, titled, the blank class on a blank; none opens', () => {
  const s = code(SECTION);
  const cells = [...s.matchAll(/data-ledger-cell="([a-z-]+)"/g)].map((m) => m[1]);
  assert.deepEqual(cells, LEDGER_COLUMNS.map((c) => c.replace(/[A-Z]/g, (u) => `-${u.toLowerCase()}`)), 'one cell per column, in its order');
  assert.match(s, /<td className=\{`\$\{cell\} whitespace-nowrap tabular-nums`\} data-ledger-cell="end-date" title=\{titleOf\(row, 'endDate'\)\} onClick=\{\(e\) => clickCell\(e, row, 'endDate'\)\}>\{boxIn\(row, 'endDate'\) \?\? row\.endDay\}<\/td>/); // PART 2 (2026-11-29): the cell opens as its box on a one-off — `…>{row.endDay}</td>` until then
  assert.match(s, /<td className=\{`\$\{cell\} whitespace-nowrap \$\{row\.recurring === null \? BLANK_CLASS : ''\}`\} data-ledger-cell="recurring" title=\{titleOf\(row, 'recurring'\)\} onClick=\{\(e\) => clickCell\(e, row, 'recurring'\)\}>\{boxIn\(row, 'recurring'\) \?\? recurringCellWords\(row\)\}<\/td>/); // PART 3 (2026-11-29): opens as its box on a one-off
  assert.match(s, /<td className=\{`\$\{cell\} whitespace-nowrap \$\{row\.frequency === null \? BLANK_CLASS : ''\}`\} data-ledger-cell="frequency" title=\{titleOf\(row, 'frequency'\)\} onClick=\{\(e\) => clickCell\(e, row, 'frequency'\)\}>\{boxIn\(row, 'frequency'\) \?\? frequencyCellWords\(row\)\}<\/td>/); // PART 3 (2026-11-29): opens as its box on a one-off
  // The answer hands the rule each routine's schedule from the routines it already read — no query added.
  const a = code(ANSWER);
  assert.match(a, /schedules: routineSchedulesOf\(routineInputs\),/);
  assert.equal((a.match(/db\.[a-z_]+\.(findMany|findFirst)\(/g) ?? []).length, 10, 'the nine reads — the stays read gone, the hosted events’ joined — and ALL’s one (allSpanAsked)'); // SHEET-04b (2026-12-02): nine — ALL’s one read of the open-ended plans starting after its TO (allSpanAsked) joined the answer’s eight; 8 until then · ROWPLACE-01 (2026-11-30): 9, 'the nine reads, as they were', until then // HOST-03 (2026-12-18): ten — the caller's hosted events in the records' window joined the answer's reads (nine of its own, and ALL's one); 9 until then
  // The blank row: a case a column, in its order — PART 2 gave END DATE its box, PART 3 RECURRING's and FREQUENCY's (each "filled when the row is saved" until then).
  const f = code(FORM);
  assert.deepEqual([...f.matchAll(/(?:^\s*|; )case '(\w+)':/gm)].map((m) => m[1]).sort(), [...LEDGER_COLUMNS].sort(), 'a case a column, each once'); // VIA-01 (2026-11-30): BOOKED VIA's and its tag's cases stand on INSTAGRAM TAG's line, after it — the file keeps its 307 lines // SHEETGROUPS-01 (2026-12-21): the blank row draws its cells in LEDGER_COLUMNS' order by its map (ExpenseForm.tsx :286) — the switch's own order, untouched, is not read; [...LEDGER_COLUMNS], 'a case a column, in its order', until then
  for (const column of ['endDate', 'recurring', 'frequency']) assert.match(f, new RegExp(`case '${column}': return <ColumnBox column="${column}" value=\\{draft\\.${column}\\} onChange=\\{set\\('${column}'\\)\\} />;`));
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

// ── PART 2 · END DATE — A ONE-OFF MAY END ON A LATER DAY (HARD GATE 1) ────────

const CREATE_ROUTE = 'src/app/api/operations/routines/route.ts';
const PATCH_ROUTE = 'src/app/api/operations/routines/[id]/route.ts';
const EDIT_FORM = 'src/components/workbench/operations/routines/RoutineEditForm.tsx';
const ORDER_WORDS = 'end_date must be on or after start_date';
const ONE_OFF_END_WORDS = 'a one-off ends on the day it happens — leave end_date empty or equal to start_date';
/** A row's plan entry — the rule built it; a row with none is the fixture's error. */
const planOf = (row: LedgerSheetRow): LedgerEditingPlan => {
  const entry = ledger.editing[row.key];
  if (!entry.plan) return assert.fail(`${row.key} has no plan line`);
  return entry;
};
const LUNCH = rowOf('Lunch', '2027-04-06');
/** The blank row as he types a timed one-off at Harbor Cafe — every box the rule requires. */
const DRAFT = { ...EMPTY_EXPENSE, day: '2027-04-06', time: '12:30', name: 'Lunch', amount: '18.00', coa: '6150', book: 'P', vendorName: 'Harbor Cafe' };

test('P2-T1 the two routes, read as text: an empty end is a one-off’s start day, an end before its start is refused (the order rule), a later end stands — the one-off refusal gone; each route keeps its gates in their order', () => {
  const create = code(CREATE_ROUTE);
  assert.ok(create.includes('if (startResult.value && endResult.value && startResult.value > endResult.value) {'), 'create: the order rule');
  assert.ok(create.indexOf(`message: '${ORDER_WORDS}'`) > 0);
  const once = create.indexOf('if (once) {', create.indexOf('let endDate = endResult.value;'));
  assert.ok(once > create.indexOf(`message: '${ORDER_WORDS}'`), 'the one-off branch after the order rule');
  assert.match(create.slice(once), /^if \(once\) \{\n\s*if \(!startResult\.value\) \{[\s\S]*?a one-off needs its date[\s\S]*?\}\n\s*endDate = endResult\.value \?\? startResult\.value;\n\s*\}/, 'create: the one-off keeps a sent end, its start day when none');
  const patch = code(PATCH_ROUTE);
  const order = patch.indexOf('if (effectiveStart && effectiveEnd && effectiveStart > effectiveEnd) {');
  assert.ok(order > 0 && patch.indexOf(`message: '${ORDER_WORDS}'`, order) > order, 'PATCH: the order rule');
  const block = patch.indexOf('if (isOnceRRule(nextRrule)) {');
  assert.ok(block > order, 'the one-off block after the order rule');
  assert.match(patch.slice(block), /^if \(isOnceRRule\(nextRrule\)\) \{\n\s*if \(!effectiveStart\) \{[\s\S]*?a one-off needs its date[\s\S]*?\}\n\s*if \(effectiveEnd === null\) \{\n\s*data\.end_date = effectiveStart;\n\s*effectiveEnd = effectiveStart;\n\s*\}\n\s*\}/, 'PATCH: an empty end is the start day; a later one stands');
  for (const route of [create, patch]) assert.equal(route.includes(ONE_OFF_END_WORDS), false, 'no refusal of a later end');
  // The gates, in their order: the verified cookie, the user, the row by id AND user_id — else 404 — before the body is read.
  const at = (s: string, needle: string): number => { const i = s.indexOf(needle); assert.ok(i >= 0, needle); return i; };
  const p = patch.slice(patch.indexOf('export async function PATCH('));
  assert.ok(at(p, 'const userEmail = await getVerifiedEmail();') < at(p, 'const user = await prisma.users.findFirst(') && at(p, 'const user = await prisma.users.findFirst(') < at(p, 'const existing = await loadAuthorizedRoutine(id, user.id);') && at(p, 'const existing = await loadAuthorizedRoutine(id, user.id);') < at(p, 'const body = (await request.json())'));
  assert.ok(p.includes("if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });"), 'a row not the caller’s: 404');
  // The registry's cites into the routes stand where the lines are: the POST :145, the PATCH :188, the DELETE :809 (SHEET-03, 2026-11-29: a booking's days grew the PATCH — :786 until then; :789 until this part).
  assert.match(code(CREATE_ROUTE).split('\n')[144] ?? '', /^export async function POST\(/);
  assert.match(code(PATCH_ROUTE).split('\n')[187] ?? '', /^export async function PATCH\(/);
  assert.match(code(PATCH_ROUTE).split('\n')[944] ?? '', /^export async function DELETE\(/); // ROW-02 (2026-11-30) (PART 1): the PATCH's split moved the DELETE :809 → :945 — [808] until then
  const expenses = TOOL_REGISTRY.find((t) => t.name === 'Expenses');
  assert.ok(expenses && expenses.citation.includes('routines/[id]/route.ts:945 (DELETE)') && !expenses.citation.includes(':809 (DELETE)') && !expenses.citation.includes(':786 (DELETE)') && !expenses.citation.includes(':789 (DELETE)'));
});

test('P2-T2 END DATE’s cell: typed on a one-off — a day sends the routines PATCH { end_date }, blank sends its START DATE, a day that is no day refused in the blank row’s words; the box opens with the day it prints; on a day of a repeating plan refused (REPEATING_ROW_WORDS), on a row with no plan in its entry’s words', () => {
  assert.ok((PLAN_CELLS as readonly string[]).includes('endDate') && (TYPED_COLUMNS as readonly string[]).includes('endDate'));
  const L = planOf(LUNCH);
  assert.deepEqual(planCellWrite(LUNCH, L, 'endDate', '2027-04-09'), { ok: true, write: { to: 'routine', routineId: 'lunch', body: { end_date: '2027-04-09' } } }, 'a later day');
  assert.deepEqual(planCellWrite(LUNCH, L, 'endDate', ' 2027-04-07 '), { ok: true, write: { to: 'routine', routineId: 'lunch', body: { end_date: '2027-04-07' } } }, 'trimmed');
  assert.deepEqual(planCellWrite(LUNCH, L, 'endDate', ''), { ok: true, write: { to: 'routine', routineId: 'lunch', body: { end_date: '2027-04-06' } } }, 'blank: its START DATE');
  assert.deepEqual(planCellWrite(LUNCH, L, 'endDate', '2027-04-05'), { ok: true, write: { to: 'routine', routineId: 'lunch', body: { end_date: '2027-04-05' } } }, 'a day before its START DATE is sent — the route’s order rule refuses it, and the sheet says the route’s words');
  assert.deepEqual(planCellWrite(LUNCH, L, 'endDate', 'next tuesday'), { ok: false, words: dayTypedWords('next tuesday') });
  assert.equal(boxTextOf(LUNCH, 'endDate', L), '2027-04-06', 'the box opens with the day the cell prints'); // SHEET-02c (2026-11-29): its length's day — its stored end_date, 2027-04-08, until then
  assert.deepEqual(cellOpens('endDate', LUNCH, ledger.recording[LUNCH.key], L), { refusal: null });
  // A day of a repeating plan: refused before any typing; handed to the write, the rule's error.
  const gym = rowOf('Morning Gym', '2027-04-06');
  assert.deepEqual(cellOpens('endDate', gym, ledger.recording[gym.key], planOf(gym)), { refusal: REPEATING_WHOLE_WORDS('Morning Gym', 'End Date') }); // ROW-02 (2026-11-30) (PART 2): END DATE is the whole plan's — REPEATING_ROW_WORDS until then · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.throws(() => planCellWrite(gym, planOf(gym), 'endDate', '2027-04-09'), /End Date on a day of the plan "Morning Gym" would change every day of it/); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // A row with no plan: its entry's own sentence.
  const kiosk = rowOf('Kiosk', '2027-04-07');
  assert.deepEqual(cellOpens('endDate', kiosk, ledger.recording[kiosk.key], ledger.editing[kiosk.key]), { refusal: NO_PLAN_LINE_WORDS });
  // The section opens it as its box; the box is ColumnBox's date input, labelled END DATE.
  assert.match(code(SECTION), /data-ledger-cell="end-date" title=\{titleOf\(row, 'endDate'\)\} onClick=\{\(e\) => clickCell\(e, row, 'endDate'\)\}>\{boxIn\(row, 'endDate'\) \?\? row\.endDay\}<\/td>/);
  assert.match(code(BOX), /case 'endDate': return <input type="date" value=\{value\} onChange=\{\(e\) => onChange\(e\.target\.value\)\} aria-label=\{EXPENSE_FIELD_WORDS\.endDate\} className=\{box\} data-ledger-expense-box="endDate" \{\.\.\.keys\} \/>;/);
  assert.equal(EXPENSE_FIELD_WORDS.endDate, 'End Date'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
});

test('P2-T3 a one-off’s end keeps its span — ONE function (rruleHelpers.ts oneOffEndKeepsSpan): the new start plus (its stored end − its stored start); a one-off ending on its start unchanged; used by the sheet’s START DATE and by Expenses’ edit form, the one line changed there', () => {
  const span = (start: string, startDate: string | null, endDate: string | null, rrule = LUNCH_RULE): string => oneOffEndKeepsSpan(start, { rrule, startDate, endDate });
  assert.equal(span('2027-04-10', '2027-04-06', '2027-04-08'), '2027-04-12', 'two days on, moved later');
  assert.equal(span('2027-04-01', '2027-04-06', '2027-04-08'), '2027-04-03', 'moved earlier');
  assert.equal(span('2027-04-29', '2027-04-06', '2027-04-08'), '2027-05-01', 'across a month');
  assert.equal(span('2027-12-31', '2027-04-06', '2027-05-06'), '2028-01-30', 'thirty days, across a year');
  assert.equal(span('2027-04-10', '2027-04-06', '2027-04-06'), '2027-04-10', 'a one-off ending on its start: unchanged — its new start');
  assert.equal(span('2027-04-10', '2027-04-06', null), '2027-04-10', 'no stored end: the start day, the routes’ own rule');
  assert.equal(span('2027-04-10', '2027-01-04', '2027-12-31', GYM_RULE), '2027-04-10', 'a plan made a one-off holds no one-off’s span — it ends on its day');
  assert.equal(oneOffEndKeepsSpan('2027-04-10', { rrule: LUNCH_RULE, startDate: new Date('2027-04-06T00:00:00.000Z'), endDate: '2027-04-08T00:00:00.000Z' }), '2027-04-12', 'a Date and a @db.Date’s JSON read for their days');
  assert.throws(() => span('04/10/2027', '2027-04-06', '2027-04-08'), /a one-off's start "04\/10\/2027" is not a 'YYYY-MM-DD' day/);
  assert.throws(() => span('2027-04-10', null, '2027-04-08'), /a stored one-off holds its start date/);
  assert.throws(() => span('2027-04-10', '2027-04-08', '2027-04-06'), /ends 2027-04-06, before its start 2027-04-08/);
  assert.throws(() => span('2027-04-10', '2027-04-06', 'soon'), /a stored one-off's end_date "soon" is not a day/);
  // The sheet's START DATE on the one-off at Harbor Cafe (stored 2027-04-06 → 2027-04-08): its end moves with it.
  assert.deepEqual(planOf(LUNCH).schedule, { rrule: LUNCH_RULE, startDate: '2027-04-06', endDate: '2027-04-08', covers: null, removedDays: [] }, 'the entry holds the routine’s schedule as stored'); // TIDY-01 (2026-11-30): and the days removed from it — none · SHEET-03 (2026-11-29): and the days it covers — none
  assert.deepEqual(planCellWrite(LUNCH, planOf(LUNCH), 'date', '2027-04-10'), { ok: true, write: { to: 'routine', routineId: 'lunch', body: { start_date: '2027-04-10', end_date: '2027-04-12', name: 'Lunch · 2027-04-10 12:30' } } });
  assert.match(code(RULES), /return routine\(\{ start_date: day, end_date: oneOffEndKeepsSpan\(day, editing\.schedule\), name: oneOffNameOf\(row\.description, day, clock\) \}\);/);
  // Expenses' edit form: its PATCH body's one changed line sends what the same function says — a one-off's end no longer pulled back to its start.
  const form = code(EDIT_FORM);
  assert.match(form, /end_date: onceForm \? \(form\.start_date === '' \? null : oneOffEndKeepsSpan\(form\.start_date, \{ rrule: routine\.schedule_rrule, startDate: routine\.start_date, endDate: routine\.end_date \}\)\) : \(form\.end_date \|\| null\),/);
  assert.doesNotMatch(form, /end_date: onceForm \? \(form\.start_date \|\| null\)/, 'the start date alone no more');
  assert.match(form, /import \{ canonicalZone, clockOfRule, clockWords, formOfRule, oneOffEndKeepsSpan, withRole, type RoutineEnd \} from '@\/lib\/operations\/rruleHelpers';/);
  assert.equal((code(HELPERS).match(/export function oneOffEndKeepsSpan\(/g) ?? []).length, 1, 'one function');
  for (const file of [RULES, EDIT_FORM]) assert.equal((code(file).match(/oneOffEndKeepsSpan\(/g) ?? []).length, 1, `${file}: one call`);
});

test('P2-T4 the "+ expense" row’s END DATE: a box after START TIME; blank, its START DATE; a later day stands; a day before START DATE, or no day, refused by name before any write; the one-off’s body says the day it ends; the paste hands it blank', () => {
  assert.deepEqual(EXPENSE_FIELDS.slice(0, 4), ['day', 'time', 'endDate', 'end'], 'END DATE after START TIME');
  const read = (endDate: string) => expenseInput({ ...DRAFT, endDate }, ZONE, NOW);
  const blank = read('');
  assert.ok(blank.ok);
  assert.equal(blank.value.endDate, '2027-04-06', 'blank: its START DATE');
  assert.equal(oneOffBody(blank.value).end_date, '2027-04-06');
  const later = read('2027-04-08');
  assert.ok(later.ok);
  assert.equal(later.value.endDate, '2027-04-08', 'a later day stands');
  assert.equal(oneOffBody(later.value).end_date, '2027-04-08', 'the body says the day it ends');
  const own = read('2027-04-06');
  assert.ok(own.ok);
  assert.equal(own.value.endDate, '2027-04-06', 'its own day');
  assert.deepEqual(read('2027-04-05'), { ok: false, field: 'endDate', message: endDateBeforeWords('2027-04-06', '2027-04-05') });
  assert.equal(endDateBeforeWords('2027-04-06', '2027-04-05'), "End Date 2027-04-05 is before the row's Start Date 2027-04-06"); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(read('6 April'), { ok: false, field: 'endDate', message: dayTypedWords('6 April') });
  // A charge on its date may end later too — a stay booked for a month.
  const stay = expenseInput({ ...DRAFT, time: '', endDate: '2027-05-06' }, ZONE, NOW);
  assert.ok(stay.ok);
  assert.deepEqual([stay.value.allDay, stay.value.endDate, oneOffBody(stay.value).end_date], [true, '2027-05-06', '2027-05-06']);
  // The blank row draws its box; the paste hands END DATE blank and names it, as STARS, a box it never fills — SHEET-03 (2026-11-29) (PART 2): on every row but a booking, whose End Date it reads.
  assert.match(code(FORM), /case 'endDate': return <ColumnBox column="endDate" value=\{draft\.endDate\} onChange=\{set\('endDate'\)\} \/>;/);
  const paste = code(PASTE);
  assert.match(paste, /end: '', tag: '', viaTag: '', why: cells\.whyPicked === null \? '' : cells\.whyPicked, notes: '', what: '', recurring: 'one-time', frequency: '',[ \t]*\n\s*city: parts === null \? '' : parts\.city, [^\n]*\n\s*endDate: cells\.booking === null \|\| cells\.booking\.endDate === null \? '' : cells\.booking\.endDate,/); // VIA-01 (2026-11-30): the paste hands the booked via's tag blank too — set LAST, as the vendor's · SHEET-03 (2026-11-29) (PART 2): END DATE a booking's End Date, blank on any other row — `endDate: ''` among the blanks until then · PART 3 (2026-11-29): RECURRING one-time, FREQUENCY blank · ROWPLACE-01 (2026-11-30): the row's place, its three parts, between them — `frequency: '',` then END DATE until then · PLANWHY-01 (2026-12-04): the paste hands the row's Why in its box // RECWHAT-01 (2026-12-05): the draft says its WHAT — blank: the paste reads no What column in this part
  assert.match(paste, /const EXPENSE_HEADS: Readonly<Record<Exclude<ExpenseField, 'stars' \| 'endDate' \| 'recurring' \| 'frequency' \| 'coversFrom' \| 'coversTo' \| 'city' \| 'region' \| 'country'>, PasteHead>> = \{/); // SHEET-03 (2026-11-29) (PART 1): and COVERS FROM and COVERS TO — the paste reads a booking's days in PART 2 · PART 3 (2026-11-29): and RECURRING and FREQUENCY · ROWPLACE-01 (2026-11-30): and CITY · REGION · COUNTRY — the row's place, read from its Trip Name first // RECWHAT-01 (2026-12-05): (1/2) and WHAT — its box under no column of the paste yet // RECWHAT-01 (2026-12-05) (2/2): WHAT's box under the What column — the Exclude names it no more
  assert.match(paste, /if \(field === 'stars' \|\| field === 'endDate' \|\| field === 'recurring' \|\| field === 'frequency' \|\| field === 'coversFrom' \|\| field === 'coversTo'\) throw new Error\(/); // SHEET-03 (2026-11-29) (PART 1): and COVERS FROM and COVERS TO, handed blank // RECWHAT-01 (2026-12-05): (1/2) and WHAT, handed blank // RECWHAT-01 (2026-12-05) (2/2): WHAT is filled now, under the What column — named here in (1/2)
});

// ── PART 3 · RECURRING + FREQUENCY — A ONE-OFF BECOMES A PLAN (HARD GATE 2) ──

const CELL_SAVES = 'src/components/workbench/operations/ledger/cellSaves.ts';
const WRITERS = 'src/components/workbench/operations/ledger/ledgerWrites.ts';
const FREQUENCY_BOX = 'src/components/workbench/operations/ledger/FrequencyBox.tsx';
const TICKET = rowOf('Ferry Ticket', '2027-04-10');
const pickOf = (over: Partial<FrequencyPick> & { readonly kind: FrequencyPick['kind'] }): FrequencyPick => ({ ...FREQUENCY_PICK_FIELDS, ...over });
type Sent = { readonly url: string; readonly method: string; readonly body: unknown };
/** The writers over a stand-in fetch — each answer queued, each request kept. */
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

test('P3-T1 FREQUENCY’s six choices: each pick a rule with no clock, read back to itself; the rule from the Expenses form’s own compiler at the row’s clock — the four through their own modes (read back through formOfRule), every N months and yearly through its custom path; the sheet’s words for each; refusals by name', () => {
  assert.deepEqual([...FREQUENCY_KINDS], ['daily', 'weekly', 'monthly_day', 'monthly_nth', 'every_months', 'yearly', 'every_days']); // EVERYDAYS-01 (2026-12-10): seven, every N days last (everyDays01.test.ts) — six until then
  const picks: readonly [FrequencyPick, string, string, string][] = [
    [pickOf({ kind: 'daily' }), 'FREQ=DAILY', 'FREQ=DAILY;BYHOUR=12;BYMINUTE=30;BYSECOND=0', dailyWords('FREQ=DAILY;BYHOUR=12;BYMINUTE=30;BYSECOND=0', '2027-04-06')],
    [pickOf({ kind: 'weekly', days: ['TU', 'TH'] }), 'FREQ=WEEKLY;BYDAY=TU,TH', 'FREQ=WEEKLY;BYDAY=TU,TH;BYHOUR=12;BYMINUTE=30;BYSECOND=0', 'weekly · Tue, Thu'],
    [pickOf({ kind: 'monthly_day', monthDay: '6' }), 'FREQ=MONTHLY;BYMONTHDAY=6', 'FREQ=MONTHLY;BYMONTHDAY=6;BYHOUR=12;BYMINUTE=30;BYSECOND=0', 'monthly · 6th'],
    [pickOf({ kind: 'monthly_nth', nth: '3', weekday: 'WE' }), 'FREQ=MONTHLY;BYDAY=3WE', 'FREQ=MONTHLY;BYDAY=3WE;BYHOUR=12;BYMINUTE=30;BYSECOND=0', 'monthly · 3rd Wed'],
    [pickOf({ kind: 'every_months', every: '3', monthDay: '6' }), 'FREQ=MONTHLY;INTERVAL=3;BYMONTHDAY=6;BYSECOND=0', 'FREQ=MONTHLY;INTERVAL=3;BYMONTHDAY=6;BYSECOND=0;BYHOUR=12;BYMINUTE=30', 'every 3 months · 6th'],
    [pickOf({ kind: 'yearly', month: '4', monthDay: '6' }), 'FREQ=YEARLY;BYMONTH=4;BYMONTHDAY=6;BYSECOND=0', 'FREQ=YEARLY;BYMONTH=4;BYMONTHDAY=6;BYSECOND=0;BYHOUR=12;BYMINUTE=30', 'yearly · Apr 6'],
  ];
  for (const [pick, text, rule, words] of picks) {
    assert.equal(frequencyPickRule(pick), text, `${pick.kind}: its text`);
    assert.deepEqual(frequencyPickOf(text), pick, `${pick.kind}: read back to itself`);
    assert.deepEqual(frequencyRuleOf(text, '12:30', '2027-04-06'), { ok: true, rule }, `${pick.kind}: compiled at the row's clock`);
    assert.equal(frequencyWords(rule, '2027-04-06'), words, `${pick.kind}: the sheet's Frequency`); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  }
  // The four read back through the Expenses form's own reader to their modes; the two custom shapes are its custom.
  assert.deepEqual(['FREQ=DAILY;BYHOUR=12;BYMINUTE=30;BYSECOND=0', 'FREQ=WEEKLY;BYDAY=TU,TH;BYHOUR=12;BYMINUTE=30;BYSECOND=0', 'FREQ=MONTHLY;BYMONTHDAY=6;BYHOUR=12;BYMINUTE=30;BYSECOND=0', 'FREQ=MONTHLY;BYDAY=3WE;BYHOUR=12;BYMINUTE=30;BYSECOND=0', 'FREQ=MONTHLY;INTERVAL=3;BYMONTHDAY=6;BYSECOND=0;BYHOUR=12;BYMINUTE=30', 'FREQ=YEARLY;BYMONTH=4;BYMONTHDAY=6;BYSECOND=0;BYHOUR=12;BYMINUTE=30'].map((r) => formOfRule(r, '2027-04-06').cadence_mode), ['daily', 'weekly', 'monthly_day_of_month', 'monthly_nth_weekday', 'custom', 'custom']);
  assert.deepEqual(formOfRule('FREQ=WEEKLY;BYDAY=TU,TH;BYHOUR=12;BYMINUTE=30;BYSECOND=0', '2027-04-06').weekly_byday, ['TU', 'TH']);
  // A charge's clock is the all-day one.
  assert.deepEqual(frequencyRuleOf('FREQ=MONTHLY;BYMONTHDAY=10', clockWords(ALL_DAY_CLOCK), '2027-04-10'), { ok: true, rule: 'FREQ=MONTHLY;BYMONTHDAY=10;BYHOUR=0;BYMINUTE=0;BYSECOND=0' });
  // Refusals — none picked, a text of no shape, N, a day or a month out of range, and the compiler's own.
  assert.deepEqual(frequencyRuleOf(' ', '12:30', '2027-04-06'), { ok: false, words: requiredWords('frequency') });
  assert.equal(requiredWords('frequency'), 'Frequency is required'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(frequencyRuleOf('FREQ=HOURLY', '12:30', '2027-04-06'), { ok: false, words: frequencyUnreadWords('FREQ=HOURLY') });
  assert.deepEqual(frequencyRuleOf('FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=6;BYSECOND=0', '12:30', '2027-04-06'), { ok: false, words: EVERY_MONTHS_WORDS });
  assert.deepEqual(frequencyRuleOf('FREQ=MONTHLY;INTERVAL=3;BYMONTHDAY=32;BYSECOND=0', '12:30', '2027-04-06'), { ok: false, words: MONTH_DAY_WORDS });
  assert.deepEqual(frequencyRuleOf('FREQ=YEARLY;BYMONTH=13;BYMONTHDAY=6;BYSECOND=0', '12:30', '2027-04-06'), { ok: false, words: YEAR_MONTH_WORDS });
  assert.deepEqual(frequencyRuleOf('FREQ=WEEKLY', '12:30', '2027-04-06'), { ok: false, words: 'weekly cadence requires at least one weekday selection' }, 'a week with no day: the compiler’s words');
  assert.deepEqual(frequencyRuleOf('FREQ=MONTHLY;BYMONTHDAY=40', '12:30', '2027-04-06'), { ok: false, words: 'invalid integer: "40" must be between 1 and 31' }, 'monthly on a day out of range: the compiler’s words');
  assert.deepEqual(frequencyRuleOf('FREQ=MONTHLY;BYDAY=6TU', '12:30', '2027-04-06'), { ok: false, words: 'invalid integer: "6" must be between -5 and 5' }, 'an nth out of range: the compiler’s words');
  // The box: its choices in the rule file's words; each choice's fields, as it reads its text back.
  const draw = (value: string): string => renderToStaticMarkup(createElement(FrequencyBox, { value, onChange: () => undefined }));
  const none = draw('');
  assert.deepEqual([...none.matchAll(/<option value="([a-z_]*)"[^>]*>([^<]+)<\/option>/g)].map((m) => [m[1], m[2]]), [['', BLANK], ...FREQUENCY_KINDS.map((k) => [k, FREQUENCY_KIND_WORDS[k]])]);
  assert.match(none, /role="group" aria-label="Frequency"/); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal((draw('FREQ=WEEKLY;BYDAY=TU,TH').match(/type="checkbox"/g) ?? []).length, 7, 'weekly: the seven days');
  assert.equal((draw('FREQ=WEEKLY;BYDAY=TU,TH').match(/checked=""/g) ?? []).length, 2, 'the two picked');
  assert.match(draw('FREQ=MONTHLY;INTERVAL=3;BYMONTHDAY=6;BYSECOND=0'), new RegExp(`aria-label="${FREQUENCY_FIELD_WORDS.every}"[^>]*value="3"|value="3"[^>]*aria-label="${FREQUENCY_FIELD_WORDS.every}"`));
  assert.match(draw('FREQ=YEARLY;BYMONTH=4;BYMONTHDAY=6;BYSECOND=0'), /<option value="4" selected="">Apr<\/option>/);
  const box = code(FREQUENCY_BOX);
  assert.doesNotMatch(box, /\bfetch\b|localStorage|sessionStorage|compileFormToRRule/, 'it reads, writes and compiles nothing');
  assert.match(box, /if \(onBlur !== undefined && !e\.currentTarget\.contains\(e\.relatedTarget as Node \| null\)\) onBlur\(\);/, 'its leaving is the group’s');
});

test('P3-T2 RECURRING on a one-off: one-time or recurring — "recurring" opens FREQUENCY, nothing written; "one-time" changes nothing; the box opens with the word it prints, FREQUENCY with nothing picked; both reach the plan the one-off becomes', () => {
  assert.equal(recurringNextColumn('recurring'), 'frequency');
  assert.equal(recurringNextColumn('one-time'), null);
  assert.throws(() => recurringNextColumn('weekly'), /Recurrence is one-time or recurring — not "weekly"/); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  const L = planOf(LUNCH);
  assert.deepEqual([boxTextOf(LUNCH, 'recurring', L), boxTextOf(LUNCH, 'frequency', L)], ['one-time', '']);
  for (const column of ['recurring', 'frequency'] as const) {
    assert.deepEqual(cellOpens(column, LUNCH, ledger.recording[LUNCH.key], L), { refusal: null }, `${column} opens on a one-off`);
    assert.equal(cellReachWords(column, L, LUNCH.day), FREQUENCY_REACH_WORDS, `${column}: the plan it becomes`);
  }
  assert.equal(cellReachWords('budget', L, LUNCH.day), CELL_REACH_WORDS, 'another cell: this row');
  assert.throws(() => planCellWrite(LUNCH, L, 'recurring', 'recurring'), /Recurrence writes nothing/); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // The section: RECURRING's commit writes nothing — "recurring" opens FREQUENCY on the row, "one-time" closes the cell; both cells open as their boxes.
  const s = code(SECTION);
  assert.match(s, /if \(at\.column === 'recurring'\) \{ const next = recurringNextColumn\(typed\); if \(next === null\) \{ setOpenCell\(null\); return Promise\.resolve\(true\); \} setOpenCell\(\{ key: row\.key, column: next \}, boxTextOf\(row, next, editing\[row\.key\]\), refusalOf\(row, next\)\); return Promise\.resolve\(false\); \}/);
  assert.ok(s.indexOf("if (at.column === 'recurring')") < s.indexOf('const saved = await saveOf(row, at.column, typed);'), 'before any save');
  // The boxes: RECURRING a select — one-time first; FREQUENCY its own box.
  const b = code(BOX);
  assert.match(b, /case 'recurring': return <select value=\{value\} onChange=\{\(e\) => onChange\(e\.target\.value\)\} aria-label=\{EXPENSE_FIELD_WORDS\.recurring\} className=\{box\} data-ledger-expense-box="recurring" \{\.\.\.keys\}><option value=\{ONE_TIME_WORDS\}>\{ONE_TIME_WORDS\}<\/option><option value=\{RECURRING_WORDS\}>\{RECURRING_WORDS\}<\/option><\/select>;/);
  assert.match(b, /case 'frequency': return <FrequencyBox value=\{value\} onChange=\{onChange\} onKeyDown=\{onKeyDown\} onBlur=\{onBlur\} autoFocus=\{autoFocus\} \/>;/);
});

test('P3-T3 FREQUENCY’s Enter on a one-off: the routines PATCH { cadence_mode custom, its compiled rule, the row’s START and END TIME when it has them, end_date null, its name — its TYPE, day and time (re-pointed by PLANNAME-02, 2026-12-02: its TYPE until then) } — the route’s own compile reads it, a timed one and a charge; a charge sends no time and the route makes it repeat by its all-day rule', () => {
  const L = planOf(LUNCH);
  const weekly = planCellWrite(LUNCH, L, 'frequency', 'FREQ=WEEKLY;BYDAY=TU,TH');
  assert.deepEqual(weekly, { ok: true, write: { to: 'plan', routineId: 'lunch', body: { cadence_mode: 'custom', custom_rrule: 'FREQ=WEEKLY;BYDAY=TU,TH;BYHOUR=12;BYMINUTE=30;BYSECOND=0', start_time: '12:30', end_time: '13:30', end_date: null, name: 'Lunch · 2027-04-06 12:30' }, name: 'Lunch · 2027-04-06 12:30' } }); // PLANNAME-02 (2026-12-02): the one-off's TYPE, day and time, sent and carried — `name: 'Lunch'` and `type: 'Lunch'`, its TYPE, until then
  assert.deepEqual(planCellWrite(LUNCH, L, 'frequency', 'FREQ=WEEKLY'), { ok: false, words: (frequencyRuleOf('FREQ=WEEKLY', '12:30', LUNCH.day) as { ok: false; words: string }).words }, 'refused before any write, in the compiler’s words');
  const T = planOf(TICKET);
  assert.ok(T.once && TICKET.id === null && TICKET.allDay, 'a one-off charge');
  const monthly = planCellWrite(TICKET, T, 'frequency', 'FREQ=MONTHLY;BYMONTHDAY=10');
  assert.deepEqual(monthly, { ok: true, write: { to: 'plan', routineId: 'ticket', body: { cadence_mode: 'custom', custom_rrule: 'FREQ=MONTHLY;BYMONTHDAY=10;BYHOUR=0;BYMINUTE=0;BYSECOND=0', end_date: null, name: 'Ferry Ticket · 2027-04-10' }, name: 'Ferry Ticket · 2027-04-10' } }, 'a charge: no start time, no end time — named for its day alone'); // PLANNAME-02 (2026-12-02): `name: 'Ferry Ticket'` and `type: 'Ferry Ticket'` until then
  // The route's own compile over each body, as the PATCH calls it (its effective start date and start time): the rule comes back as sent.
  if (!weekly.ok || weekly.write.to !== 'plan' || !monthly.ok || monthly.write.to !== 'plan') return assert.fail('two plan writes');
  assert.equal(compileFormToRRule({ ...weekly.write.body, start_date: '2027-04-06', start_time: '12:30' } as unknown as RoutineForm), weekly.write.body.custom_rrule);
  assert.equal(compileFormToRRule({ ...monthly.write.body, start_date: '2027-04-10', start_time: clockWords(ALL_DAY_CLOCK) } as unknown as RoutineForm), monthly.write.body.custom_rrule, 'a charge: the all-day clock the route derives');
  // The PATCH, read as text: it compiles from the cadence fields (custom_rrule among them), sees an all-day routine's clock as ALL_DAY_CLOCK's words, and its END TIME rule fires only for a start or an end sent on a routine that is no one-off.
  const patch = code(PATCH_ROUTE);
  assert.match(patch, /body\.custom_rrule !== undefined \|\|/);
  assert.match(patch, /const compiled = compileFormToRRule\(\{ \.\.\.body, start_date: effectiveStartStr, start_time: effectiveStartTimeStr \} as RoutineForm\);/);
  assert.match(patch, /const effectiveStartTimeStr = allDay\.allDay \? allDay\.start_time : /);
  assert.match(patch, /if \(\('start_time' in body \|\| 'end_time' in body\) && effectiveStartTime !== null && effectiveEndTime === null && !isOnceRRule\(nextRrule\)\) \{\n\s*return NextResponse\.json\(\{ error: 'Validation', field: 'end_time', message: END_TIME_REQUIRED_WORDS \}, \{ status: 400 \}\);/);
  // The rekey stays still: the rule's clock is the one-off's own, and a one-off becoming a plan is no date move — its record and vendor stay on its day.
  assert.match(patch, /const dateMoved = isOnceRRule\(existing\.schedule_rrule\) && isOnceRRule\(nextRrule\) && /);
});

test('P3-T4 a name another plan holds: the routines PATCH’s 409 on name said by the name sent (re-pointed by PLANNAME-02, 2026-12-02: by the row’s TYPE until then) — "a plan named … exists — rename this row’s TYPE first"; every other refusal the route’s own words; the other writers’ answers as they were', async () => {
  assert.equal(planNameTakenWords('Lunch · 2027-04-06 12:30'), 'a plan named "Lunch · 2027-04-06 12:30" exists — rename this row\'s Subcategory first'); // PLANNAME-02 (2026-12-02): the name sent — the row's TYPE, 'Lunch', until then · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  const taken: readonly [number, unknown] = [409, { error: 'Duplicate', field: 'name', message: 'a routine with this name already exists' }];
  const write = planCellWrite(LUNCH, planOf(LUNCH), 'frequency', 'FREQ=WEEKLY;BYDAY=TU,TH');
  if (!write.ok || write.write.to !== 'plan') return assert.fail('a plan write');
  const body = write.write.body;
  let run = await standIn([taken], () => makePlan('lunch', body));
  assert.deepEqual(run.result, { ok: false, words: 'a routine with this name already exists', nameTaken: true });
  assert.deepEqual(run.sent, [{ url: '/api/operations/routines/lunch', method: 'PATCH', body: body }], 'one PATCH, the body as planned');
  run = await standIn([[400, { error: 'Validation', field: 'end_time', message: END_TIME_REQUIRED_WORDS }]], () => makePlan('lunch', body));
  assert.deepEqual(run.result, { ok: false, words: END_TIME_REQUIRED_WORDS, nameTaken: false }, 'the route’s own words');
  // A 409 on another field — the route's rekey race — is no taken name: its own words.
  const race: readonly [number, unknown] = [409, { error: 'Conflict', field: 'start_time', message: 'a made-up race on the clock' }];
  run = await standIn([race], () => makePlan('lunch', body));
  assert.deepEqual(run.result, { ok: false, words: 'a made-up race on the clock', nameTaken: false }, 'a 409 on another field: the route’s words');
  assert.deepEqual((await standIn([race], () => savePlanCell(LUNCH, planOf(LUNCH), 'frequency', 'FREQ=WEEKLY;BYDAY=TU,TH'))).result, { ok: false, words: 'a made-up race on the clock' });
  run = await standIn([[200, { routine: { id: 'lunch' } }]], () => makePlan('lunch', body));
  assert.deepEqual(run.result, { ok: true });
  // Through the sheet's own save: the taken name said by the name sent (PLANNAME-02, 2026-12-02 — by the row's TYPE until then).
  const saved = await standIn([taken], () => savePlanCell(LUNCH, planOf(LUNCH), 'frequency', 'FREQ=WEEKLY;BYDAY=TU,TH'));
  assert.deepEqual(saved.result, { ok: false, words: planNameTakenWords('Lunch · 2027-04-06 12:30') }); // PLANNAME-02 (2026-12-02): said by the name sent — the row's TYPE, 'Lunch', until then
  // Every other writer reads its refusal as it always did — the words alone.
  const other = await standIn([taken], () => patchRoutine('lunch', { name: 'Lunch' }));
  assert.deepEqual(other.result, { ok: false, words: 'a routine with this name already exists' });
  const w = code(WRITERS);
  assert.equal((w.match(/\bfetch\s*\(/g) ?? []).length, 1, 'still one request in the file');
  assert.match(code(CELL_SAVES), /case 'plan': \{ const made = await makePlan\(write\.routineId, write\.body\); return made\.ok \? \{ ok: true \} : \{ ok: false, words: made\.nameTaken \? planNameTakenWords\(write\.name\) : made\.words \}; \}/); // PLANNAME-02 (2026-12-02): write.name, the name sent — write.type until then
});

test('P3-T5 on a day of a repeating plan RECURRING and FREQUENCY open and ask which days (ROW-02, 2026-11-30 — refused in REPEATING_ROW_WORDS until then); handed to the write as a one-off’s they are its error, as every plan cell is; on a row with no plan, in its entry’s words', () => {
  assert.ok((PLAN_CELLS as readonly string[]).includes('recurring') && (PLAN_CELLS as readonly string[]).includes('frequency'));
  for (const [name, day] of [['Morning Gym', '2027-04-06'], ['Gym Membership', '2027-04-09'], ['Late Ferry', '2027-04-09']] as const) {
    const row = rowOf(name, day);
    for (const column of ['recurring', 'frequency'] as const) assert.deepEqual(cellOpens(column, row, ledger.recording[row.key], planOf(row)), { refusal: null }, `${name} ${column}`); // ROW-02 (2026-11-30) (PART 2): RECURRING and FREQUENCY open on a day of a repeating plan and ask which days (row02.test.ts) — { refusal: REPEATING_ROW_WORDS(name) } until then
    assert.throws(() => planCellWrite(row, planOf(row), 'frequency', 'FREQ=DAILY'), /Frequency on a day of the plan .* would change every day of it/); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  }
  const kiosk = rowOf('Kiosk', '2027-04-07');
  for (const column of ['recurring', 'frequency'] as const) assert.deepEqual(cellOpens(column, kiosk, ledger.recording[kiosk.key], ledger.editing[kiosk.key]), { refusal: NO_PLAN_LINE_WORDS });
});

test('P3-T6 the "+ expense" row: RECURRING (one-time first) and FREQUENCY after LOCATION; recurring posts the compiled rule, its START DATE, no end, its TYPE, and its END TIME — a START TIME with no END TIME refused before any write in the route’s words; a charge needs none; one-time as it was; the paste hands one-time and no FREQUENCY', () => {
  assert.deepEqual(EXPENSE_FIELDS.slice(7, 10), ['location', 'recurring', 'frequency']); // ROWPLACE-01 (2026-11-30): CITY · REGION · COUNTRY before them — slice(4, 7) until then
  assert.deepEqual([EMPTY_EXPENSE.recurring, EMPTY_EXPENSE.frequency], ['one-time', ''], 'one-time first, nothing picked');
  const read = (over: Partial<typeof DRAFT>) => expenseInput({ ...DRAFT, ...over }, ZONE, NOW);
  const weekly = read({ recurring: 'recurring', frequency: 'FREQ=WEEKLY;BYDAY=TU', end: '13:30' });
  assert.ok(weekly.ok);
  assert.equal(weekly.value.rule, 'FREQ=WEEKLY;BYDAY=TU;BYHOUR=12;BYMINUTE=30;BYSECOND=0');
  const body = oneOffBody(weekly.value);
  assert.deepEqual([body.name, body.cadence_mode, body.days, body.custom_rrule, body.start_date, body.end_date, body.start_time, body.end_time, body.byhour, body.byminute, body.role], ['Lunch · 2027-04-06 12:30', 'custom', 'custom', 'FREQ=WEEKLY;BYDAY=TU;BYHOUR=12;BYMINUTE=30;BYSECOND=0', '2027-04-06', '', '12:30', '13:30', '12', '30', 'place'], 'named as a one-off is, the rule through the custom path, its START DATE, no end, its START and END TIME'); // PLANNAME-01 (2026-12-02): its TYPE, its START DATE and its START TIME — 'Lunch', its bare TYPE, until then
  assert.deepEqual(body.lines, [{ activity: 'Lunch', budget_amount: '18.00', coa_code: '6150' }]);
  assert.equal(compileFormToRRule(body), body.custom_rrule, 'the create route’s own compile reads it back');
  assert.deepEqual(read({ recurring: 'recurring', frequency: 'FREQ=WEEKLY;BYDAY=TU' }), { ok: false, field: 'end', message: END_TIME_REQUIRED_WORDS }, 'no END TIME: refused before any write, in the route’s words');
  // A charge on its date may repeat — no clock, no END TIME; the rule at the all-day clock.
  const charge = read({ time: '', recurring: 'recurring', frequency: 'FREQ=MONTHLY;BYMONTHDAY=6' });
  assert.ok(charge.ok);
  const chargeBody = oneOffBody(charge.value);
  assert.deepEqual([charge.value.rule, chargeBody.start_time, chargeBody.end_time, chargeBody.byhour, chargeBody.byminute, chargeBody.role, chargeBody.end_date], ['FREQ=MONTHLY;BYMONTHDAY=6;BYHOUR=0;BYMINUTE=0;BYSECOND=0', '', '', '', '', 'all_day', '']);
  // One-time as it was; a FREQUENCY on a one-time row, a RECURRING of another word, a recurring row with none picked: each refused by name.
  const once = read({});
  assert.ok(once.ok);
  assert.equal(once.value.rule, null);
  assert.deepEqual([oneOffBody(once.value).cadence_mode, oneOffBody(once.value).name], ['once', 'Lunch · 2027-04-06 12:30']);
  assert.deepEqual(read({ frequency: 'FREQ=DAILY' }), { ok: false, field: 'frequency', message: FREQUENCY_ONE_TIME_WORDS });
  assert.deepEqual(read({ recurring: 'sometimes' }), { ok: false, field: 'recurring', message: recurringTypedWords('sometimes') });
  assert.deepEqual(read({ recurring: 'recurring' }), { ok: false, field: 'frequency', message: requiredWords('frequency') });
  // The blank row draws the two boxes; the paste hands RECURRING one-time and no FREQUENCY, two boxes it never fills.
  const f = code(FORM);
  assert.match(f, /case 'recurring': return <ColumnBox column="recurring" value=\{draft\.recurring\} onChange=\{set\('recurring'\)\} \/>;/);
  assert.match(f, /case 'frequency': return <ColumnBox column="frequency" value=\{draft\.frequency\} onChange=\{set\('frequency'\)\} \/>;/);
  const paste = code(PASTE);
  assert.match(paste, /recurring: 'one-time', frequency: '',/);
  assert.equal('one-time', EMPTY_EXPENSE.recurring, 'the word the paste hands is RECURRING’s first');
});
