/**
 * TIME-03 (Alex, 2026-10-26) — TIME IS LIVE: WHERE THE HOURS WENT.
 *
 * The task ledger gains two columns after STARS, nothing reordered — PLANNED
 * MIN · LOGGED MIN (ruling A): the day card's one rule (a line's
 * duration_minutes; a stepless routine without a window has none — WORK-03b,
 * 2026-10-26: with one, its length, plannedMinutesOf) and the record's
 * actual_minutes; whole minutes, "—" for null, sorted as numbers, bare integers
 * in the CSV; the record read grows additively (durationMinutes, read with the
 * record's plan words). The summary gains PLANNED HOURS · LOGGED HOURS — the
 * sums over the rows shown, hours to one decimal from whole minutes, each with
 * its coverage words; a period with no minutes says so, never 0.0 (ruling B).
 * The registry: Time LIVE, no why, the customer line verbatim; the census
 * 5 · 7 · 13 (ruling C). No schema, no migration, no new route; the journal
 * tables, the day card, the stops route and the minutes input are unchanged
 * (ruling D). The plan row "Projects and routines, each with what it costs" is
 * backed by Tasks and Expenses (ruling E). The pure rules are driven over
 * fixtures; the route, the screen and the registry are pinned to their source
 * with comments stripped (TEST-TRUTH-01). The byte pins idiom01 held on the
 * sixteen-column CSV moved to the new shape there; here the DOM and the CSV are
 * proved to agree on the eighteen — each column's words and its CSV field from
 * the one spec — not to be the old bytes.
 * SHEET-02 (Alex, 2026-11-29 — "not sure that mins logged, mins planned is honestly needed"): the two
 * columns left the sheet — its filters, the TOTAL row and the CSV; the row keeps both fields (END TIME
 * is worked out from the planned; the record form writes the logged). The tests that pinned the
 * columns are re-pointed to their absence; what stands — the read, the row's figures, the totals'
 * sums — keeps its pins.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { code, comments } from '../sourceText';
import { BLANK } from '../budget/format';
import type { RoutineWords } from '../budget/planLines';
import type { StopRecordRow } from '../operations/stopRecord';
import {
  LEDGER_COLUMNS, LEDGER_CSV, LEDGER_HEAD_WORDS, LEDGER_TABLE, MONEY_COLUMNS, NO_COLUMN_FILTERS, NO_VALUE_FILTER, SUMMARY_HEAD_WORDS, VALUE_COLUMNS,
  cellWordsOf, columnKind, endOf, hoursWords, ledgerCsv, ledgerOf, ledgerSummary, ledgerTotals, loggedCoverageWords, minutesCellWords,
  notesCount, plannedCoverageWords, // SHEET-02 (2026-11-29): applyColumnFilters, columnValues, headWordOf, sortKeyOf and sortRows left with the minutes columns' filter and sort tests
  type LedgerInput, type LedgerRecordInput, type LedgerRow, type LedgerSaid,
} from '../operations/ledger';
import { tableCsv } from '../table/csv';
import { EXPECTED_STATUS_COUNTS, TOOL_REGISTRY, registryLaw, statusCounts } from '../toolRegistry';
import { navToolByName } from '../nav';
import { FREE_TOOLS, TOOL_GATE, claimForCockpit, claimForTool, freeSetLine, heroCountsLine } from '../offer';
import { CAPABILITY_GROUPS, PLANS, cellState } from '../offer/plans';
import { verificationEmail } from '../auth/welcomeEmail';

const RULES = 'src/lib/operations/ledger.ts';
const ROUTE = 'src/app/api/operations/ledger/route.ts';
const ANSWER = 'src/lib/operations/ledgerAnswer.ts'; // READS-01b (Alex, 2026-11-07): RECORD_PLAN and the route's body live here; the Time row cites its lines
const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';
const REGISTRY = 'src/lib/toolRegistry.ts';
const PLANS_FILE = 'src/lib/offer/plans.ts';
const DAY_CARD = 'src/components/workbench/operations/day/dayCard.ts';
const STOPS_ROUTE = 'src/app/api/operations/stops/route.ts';
const STOP_FORM = 'src/components/workbench/operations/stops/StopForm.tsx';
const UNCHANGED = [
  DAY_CARD, STOPS_ROUTE, STOP_FORM,
  'src/components/workbench/operations/journal/MorningJournalTable.tsx', 'src/components/workbench/operations/journal/EveningJournalTable.tsx',
  'src/components/workbench/operations/journal/JournalDayTable.tsx', 'src/lib/operations/journalTables.ts', 'src/app/time/page.tsx',
];

const EIGHTEEN = ['Day of Week', 'Start Date', 'Country', 'State / Province', 'City', 'Location Context', 'Entity', 'Category', 'Subcategory', 'Item / Service', 'Vendor', 'Account Code', 'Budgeted Cost', 'Actual Cost', 'Variance', 'Transaction Match', 'Budget Status', 'Rating']; // COALEVELS-01 (2026-11-27): the heads that are neither the minutes' two, the clock's three, the tag nor the notes — eighteen, in his sheet's words and order (REGION and LOCATION among them). This list was SIXTEEN — DAY · DATE · CITY · COUNTRY · BOOK · ACCOUNT · ACCOUNT NAME · SUB ACCOUNT NAME · VENDOR · STARS · BUDGET · ACTUAL · VARIANCE · MATCH · UNDER / OVER · DESCRIPTION — until then · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETGROUPS-01 (2026-12-21): re-pointed — the same eighteen in the seven groups' order (COUNTRY · REGION · CITY, ENTITY before CATEGORY, STARS the last); the old order until then
const THIRTY = ['Day of Week', 'Start Date', 'Start Time', 'End Date', 'End Time', 'Recurrence', 'Frequency', 'Country', 'State / Province', 'City', 'Location Context', 'Entity', 'Category', 'Subcategory', 'Item / Service', 'Vendor', 'Vendor Instagram', 'Booking Platform', 'Platform Instagram', 'Access Type', 'Capacity', 'RSVP Deadline', 'Invitation Text', 'Attendance Status', 'Account Code', 'Budgeted Cost', 'Coverage Start', 'Coverage End', 'Coverage Days', 'Cost per Day', 'Actual Cost', 'Variance', 'Transaction Match', 'Budget Status', 'Description', 'Purpose', 'Reflection', 'Rating']; // VIA-01 (2026-11-30): thirty-two — BOOKED VIA · BOOKED VIA INSTAGRAM TAG after INSTAGRAM TAG · SHEET-03 (2026-11-29): thirty — COVERS FROM · COVERS TO · DAYS · DAILY COST after BUDGET (TWENTY_SIX until then) · SHEET-02 (2026-11-29): twenty-six — DATE, START and END are START DATE, START TIME and END TIME, END DATE between them, RECURRING · FREQUENCY after LOCATION, PLANNED MIN · LOGGED MIN gone (TWENTY_FIVE until then) · TIMESHEET-04b (2026-11-27): the heads are twenty-three — INSTAGRAM TAG after VENDOR, NOTES after DESCRIPTION; this list was TWENTY_ONE (without the two) until then. TIMESHEET-01 (Alex, 2026-11-24): the heads are twenty-one — START · END after DATE, WENT after VENDOR; this list was EIGHTEEN (without the three) until then · COALEVELS-01 (2026-11-27): twenty-five, in his sheet's words and order — REGION after CITY, LOCATION after COUNTRY; CATEGORY · ENTITY · TYPE · ITEMS where ACCOUNT NAME · BOOK · SUB ACCOUNT NAME · DESCRIPTION stood; COA (was ACCOUNT) before BUDGET; NOTES last — twenty-three until then · PLANWHY-01 (2026-12-04): WHY after BOOKED VIA INSTAGRAM TAG — thirty-three // RECWHAT-01 (2026-12-05): WHAT after NOTES — thirty-four head words // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE after WHY — thirty-eight head words; thirty-four until then // SHEETWORDS-01 (2026-12-21): re-pointed — the thirty-eight new names, in the same order; the old capitals until then // SHEETGROUPS-01 (2026-12-21): re-pointed — the seven groups' order, the same thirty-eight; the old order until then
const CUSTOMER = 'You can see every stop you logged, day by day — what each cost — filter and export them; the day itself is entered on the home dashboard.'; // SHEET-02 (2026-11-29): the line names no minutes — "how long it took against its plan, and where the hours went over any period" until then · SHEET-01 (2026-11-28): the customer line names no journal answer — the journal tables are mounted nowhere

// ── FIXTURE: four records over two Bangkok days — a line with both minutes, a stepless routine with logged minutes only, a line planned with nothing logged, a stop with neither ──
const BKK = 'Asia/Bangkok';
const MORNING_13 = '2026-10-13T00:00:00.000Z'; // 07:00 in Bangkok, Oct 13
const GYM_13 = '2026-10-13T13:00:00.000Z'; // 20:00
const GYM_12 = '2026-10-12T13:00:00.000Z';
const record = (over: Partial<StopRecordRow> & { id: string; kind: StopRecordRow['kind']; target_id: string; occurrence_at: string }): StopRecordRow => ({
  outcome: 'done', done_at: `${over.occurrence_at.slice(0, 11)}00:41:00.000Z`, actual_cents: null, rating: null, note: null, notes: null, what: null, actual_minutes: null, ...over, // RECWHAT-01 (2026-12-05): and its what — none here
});
const WORDS = new Map<string, RoutineWords>([
  ['morning', { name: 'Morning', timezone: BKK, steps: new Map([['coffee', { activity: 'Coffee', timeOfDay: '07:30' }], ['lunch', { activity: 'Lunch', timeOfDay: '12:00' }]]) }],
  ['gym', { name: 'Gym', timezone: BKK, steps: new Map() }],
]);
const RECORDS: LedgerRecordInput[] = [
  { record: record({ id: 'r-coffee', kind: 'routine_line', target_id: 'coffee', occurrence_at: MORNING_13, actual_cents: 1200, actual_minutes: 50 }), routineId: 'morning', routineName: 'Morning', zone: BKK, role: 'place', activity: 'Coffee', timeOfDay: '07:30', durationMinutes: 45 },
  { record: record({ id: 'r-lunch', kind: 'routine_line', target_id: 'lunch', occurrence_at: MORNING_13, actual_cents: 900 }), routineId: 'morning', routineName: 'Morning', zone: BKK, role: 'place', activity: 'Lunch', timeOfDay: '12:00', durationMinutes: 60 },
  { record: record({ id: 'r-gym', kind: 'routine', target_id: 'gym', occurrence_at: GYM_13, actual_minutes: 30 }), routineId: 'gym', routineName: 'Gym', zone: BKK, role: 'place', activity: null, timeOfDay: null, durationMinutes: null },
  { record: record({ id: 'r-gym-12', kind: 'routine', target_id: 'gym', occurrence_at: GYM_12, actual_cents: 2000 }), routineId: 'gym', routineName: 'Gym', zone: BKK, role: 'place', activity: null, timeOfDay: null, durationMinutes: null },
];
const INPUT: LedgerInput = {
  from: '2026-10-12', to: '2026-10-13', now: new Date('2026-10-14T00:00:00.000Z'), records: RECORDS, links: [], hosts: [], lines: [], open: [], notPlaced: [], lineItems: new Map([...WORDS.values()].flatMap((w) => [...w.steps.keys()].map((id): [string, null] => [id, null]))) /* ITEMS-01 (2026-12-01): each active line's own ITEMS — none here */, routines: WORDS, // PASTE-03 (2026-11-28): the input says its open occurrences — the lines that name their account and no amount; none here // HOST-03 (2026-12-18): the input says its hosted events — none here
  roles: new Map([['morning', 'place'], ['gym', 'place']]), minutes: new Map(), vendors: [], places: new Map([['morning', null], ['gym', null]]) /* ROWPLACE-01 (2026-11-30): each routine's own place — none here; `stays: []` until then */, accounts: [], books: [{ id: 'P', entityType: 'personal' }], once: new Map(), clocks: new Map(), schedules: new Map(), locations: new Map([['morning', null], ['gym', null]]), subAccounts: [], // COALEVELS-01 (2026-11-27): the input grows additively — every routine's Location (none says one in this fixture) and the caller's sub-accounts (none). TIMESHEET-01 (2026-11-24): the input grows additively — each plan's planned minutes; this fixture hands the rule no plan line, so none is asked; EDIT-01 (2026-11-28): no line here, so no routine's one-off-ness is read — none stated
};
const ledger = ledgerOf(INPUT);
const rowOf = (id: string): LedgerRow => {
  const row = ledger.rows.find((r) => r.id === id);
  assert.ok(row !== undefined, `row ${id}`);
  return row;
};
const ids = (rows: readonly LedgerRow[]): string[] => rows.map((r) => r.id);
const NOTHING_SAID: LedgerSaid = { noLine: 0, doubled: 0, noPlace: 0, unplaced: [], notRecorded: 0, notPlaced: 0, leftOut: { journal: 0, plan: 0, execute: 0, all_day: 0 }, reversed: 0 }; // ROWPLACE-01 (2026-11-30): noPlace — noStay until then

// ── RULING A · THE TWO COLUMNS ───────────────────────────────────────────────

test('A the heads in Alex’s order — SHEET-02 (Alex, 2026-11-29): re-pointed to the minutes’ absence — twenty-six heads (thirty since SHEET-03, 2026-11-29: COVERS FROM · COVERS TO · DAYS · DAILY COST after BUDGET): PLANNED MIN · LOGGED MIN gone from the heads, the columns, the VALUE columns, the filters and the CSV header; END DATE, RECURRING and FREQUENCY joined, VALUE columns each (twenty-five since COALEVELS-01, in his sheet’s words; twenty-three since TIMESHEET-04b; twenty-one since TIMESHEET-01; eighteen until then); the spec, the filters map and the CSV header follow', () => {
  assert.deepEqual(LEDGER_HEAD_WORDS, THIRTY);
  assert.equal(LEDGER_HEAD_WORDS.length, 38); // VIA-01 (2026-11-30): 30 until then · SHEET-03 (2026-11-29): 26 until then. SHEET-02 (2026-11-29): 25 until then. COALEVELS-01 (2026-11-27): 23 until then. TIMESHEET-04b (2026-11-27): 21 until then. TIMESHEET-01 (Alex, 2026-11-24): 18 until then · PLANWHY-01 (2026-12-04): 32 until then // RECWHAT-01 (2026-12-05): thirty-four — WHAT after NOTES; 33 until then // HOST-03 (2026-12-18): thirty-eight — HOST · SPOTS · RSVP BY · INVITE after WHY; 34 until then
  assert.deepEqual(LEDGER_COLUMNS, ['day', 'date', 'start', 'endDate', 'end', 'recurring', 'frequency', 'country', 'region', 'city', 'location', 'book', 'accountName', 'subAccountName', 'description', 'vendor', 'instagramTag', 'bookedVia', 'bookedViaTag', 'host', 'spots', 'rsvpBy', 'invite', 'went', 'account', 'budget', 'coversFrom', 'coversTo', 'days', 'dailyCost', 'actual', 'variance', 'match', 'underOver', 'what', 'why', 'notes', 'stars']); // VIA-01 (2026-11-30): bookedVia and bookedViaTag after instagramTag · SHEET-03 (2026-11-29): coversFrom, coversTo, days and dailyCost after budget · SHEET-02 (2026-11-29): endDate between start and end, recurring and frequency after location; plannedMinutes and loggedMinutes after stars until then · PLANWHY-01 (2026-12-04): 'why' after 'bookedViaTag' // RECWHAT-01 (2026-12-05): the thirty-fourth column — 'what' after 'notes' // HOST-03 (2026-12-18): host, spots, rsvpBy and invite after why — thirty-eight keys; thirty-four until then // SHEETGROUPS-01 (2026-12-21): re-pointed — the seven groups' order, the same thirty-eight; the old order until then
  // The minutes' two are gone — no head, no column, no VALUE column, no filter, no CSV field (the row keeps both fields: the next test).
  const heads: readonly string[] = LEDGER_HEAD_WORDS;
  const columns: readonly string[] = LEDGER_COLUMNS;
  assert.ok(!heads.includes('PLANNED MIN') && !heads.includes('LOGGED MIN'), 'no head');
  assert.ok(!columns.includes('plannedMinutes') && !columns.includes('loggedMinutes'), 'no column');
  assert.ok(!(VALUE_COLUMNS as readonly string[]).includes('plannedMinutes') && !(VALUE_COLUMNS as readonly string[]).includes('loggedMinutes'), 'no VALUE column');
  assert.ok(!('plannedMinutes' in NO_COLUMN_FILTERS) && !('loggedMinutes' in NO_COLUMN_FILTERS), 'no filter');
  assert.ok(!('plannedMinutes' in LEDGER_CSV) && !('loggedMinutes' in LEDGER_CSV), 'no CSV field');
  const went = LEDGER_HEAD_WORDS.indexOf('Attendance Status'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETGROUPS-01 (2026-12-21): COA follows WENT, Participation's last; `const stars = LEDGER_HEAD_WORDS.indexOf('Rating')` until then
  assert.deepEqual([LEDGER_HEAD_WORDS[went + 1], LEDGER_HEAD_WORDS[went + 2]], ['Account Code', 'Budgeted Cost'], 'after WENT, the COA, then BUDGET'); // SHEET-02 (2026-11-29): PLANNED MIN · LOGGED MIN stood between STARS and the COA until then · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETGROUPS-01 (2026-12-21): the Financials open after WENT — STARS stands in Experience, the sheet's last; 'after STARS, the COA, then BUDGET' until then
  assert.deepEqual(LEDGER_HEAD_WORDS.filter((h) => h !== 'Start Time' && h !== 'End Time' && h !== 'End Date' && h !== 'Recurrence' && h !== 'Frequency' && h !== 'Attendance Status' && h !== 'Vendor Instagram' && h !== 'Booking Platform' && h !== 'Platform Instagram' && h !== 'Purpose' && h !== 'Reflection' && h !== 'Description' && h !== 'Coverage Start' && h !== 'Coverage End' && h !== 'Coverage Days' && h !== 'Cost per Day' && h !== 'Access Type' && h !== 'Capacity' && h !== 'RSVP Deadline' && h !== 'Invitation Text'), EIGHTEEN, 'the eighteen left stand in the sheet’s order'); // VIA-01 (2026-11-30): BOOKED VIA and its tag set aside with the tag · SHEET-03 (2026-11-29): the booking's four set aside too · SHEET-02 (2026-11-29): its three new heads set aside with the clock's two, WENT, the tag and the notes — the minutes' two were set aside until then · PLANWHY-01 (2026-12-04): WHY set aside with them // RECWHAT-01 (2026-12-05): WHAT set aside with the notes // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE set aside with them — the rest stand as they stood · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual([columnKind('endDate'), columnKind('recurring'), columnKind('frequency')], ['value', 'value', 'value'], 'value columns — a checklist filter each'); // SHEET-02 (2026-11-29): the minutes' two were the value columns pinned here until then
  assert.deepEqual(MONEY_COLUMNS, ['budget', 'dailyCost', 'actual', 'variance', 'match'], 'the money columns — DAILY COST joined them'); // SHEET-03 (2026-11-29): DAILY COST after BUDGET; the four 'unchanged' until then
  assert.deepEqual(LEDGER_TABLE.map((c) => c.key), [...LEDGER_COLUMNS]);
  assert.deepEqual(LEDGER_TABLE.map((c) => c.label), [...LEDGER_HEAD_WORDS]);
  assert.deepEqual(Object.keys(NO_COLUMN_FILTERS).sort(), [...LEDGER_COLUMNS].sort(), 'one filter per column');
  assert.deepEqual([NO_COLUMN_FILTERS.endDate, NO_COLUMN_FILTERS.recurring, NO_COLUMN_FILTERS.frequency], [NO_VALUE_FILTER, NO_VALUE_FILTER, NO_VALUE_FILTER]);
  assert.equal(ledgerCsv([]), `${THIRTY.join(',')}\r\n`, 'the CSV header is the thirty heads'); // SHEET-03 (2026-11-29): thirty — twenty-six until then · SHEET-02 (2026-11-29): twenty-six — the twenty-five until then
  assert.equal(ledgerCsv([]).split('\r\n')[0], 'Day of Week,Start Date,Start Time,End Date,End Time,Recurrence,Frequency,Country,State / Province,City,Location Context,Entity,Category,Subcategory,Item / Service,Vendor,Vendor Instagram,Booking Platform,Platform Instagram,Access Type,Capacity,RSVP Deadline,Invitation Text,Attendance Status,Account Code,Budgeted Cost,Coverage Start,Coverage End,Coverage Days,Cost per Day,Actual Cost,Variance,Transaction Match,Budget Status,Description,Purpose,Reflection,Rating'); // VIA-01 (2026-11-30): the thirty-two head words — BOOKED VIA · BOOKED VIA INSTAGRAM TAG after INSTAGRAM TAG · SHEET-03 (2026-11-29): the booking's four after BUDGET · SHEET-02 (2026-11-29): the header follows the heads — 'DAY,DATE,START,END,…,STARS,PLANNED MIN,LOGGED MIN,COA,…' until then · PLANWHY-01 (2026-12-04): thirty-three fields — WHY after BOOKED VIA INSTAGRAM TAG, an empty field with none said // RECWHAT-01 (2026-12-05): the CSV's thirty-fourth head word — WHAT after NOTES // HOST-03 (2026-12-18): the thirty-eight heads — HOST · SPOTS · RSVP BY · INVITE after WHY; thirty-four until then · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETGROUPS-01 (2026-12-21): re-pointed — the line in the seven groups' order, the same fields; the old order until then
});

test('A PLANNED MIN and LOGGED MIN — SHEET-02 (Alex, 2026-11-29): re-pointed to their absence from the sheet — the row still holds the line’s duration_minutes and the record’s actual_minutes, END TIME is still worked out from the planned, and no column, filter, sort or CSV field prints either; the DOM and the CSV agree on every column (twenty-six)', () => {
  const coffee = rowOf('r-coffee');
  const lunch = rowOf('r-lunch');
  const gym = rowOf('r-gym');
  const gym12 = rowOf('r-gym-12');
  assert.deepEqual(ids(ledger.rows), ['r-coffee', 'r-lunch', 'r-gym', 'r-gym-12'], 'the ledger’s own order: newest day first, the card’s clock within');
  // The row's two figures stand, as copied.
  assert.deepEqual([coffee.plannedMinutes, coffee.loggedMinutes], [45, 50], 'a line planned 45, logged 50');
  assert.deepEqual([gym.plannedMinutes, gym.loggedMinutes], [null, 30], 'a stepless routine without a window has no planned minutes; its logged minutes stand');
  assert.deepEqual([lunch.plannedMinutes, lunch.loggedMinutes], [60, null], 'planned, nothing logged');
  assert.deepEqual([gym12.plannedMinutes, gym12.loggedMinutes], [null, null]);
  // END TIME is worked out from the planned: 07:30 and 45 is 08:15, 12:00 and 60 is 13:00; none planned, END is blank. Every row's END DATE its day — this fixture's records have no plan line.
  assert.deepEqual([endOf(coffee), endOf(lunch), endOf(gym), endOf(gym12)], ['08:15', '13:00', null, null]);
  assert.deepEqual(ledger.rows.map((r) => [r.endDay, r.recurring, r.frequency]), [['2026-10-13', null, null], ['2026-10-13', null, null], ['2026-10-13', null, null], ['2026-10-12', null, null]]);
  // No column prints them, sorts them or filters them: the spec holds no minutes column.
  assert.ok(!LEDGER_TABLE.some((c) => (c.key as string) === 'plannedMinutes' || (c.key as string) === 'loggedMinutes'));
  // The minutes' cell words stand in the rule file — no cell reads them now.
  assert.deepEqual([minutesCellWords(0), minutesCellWords(1440), minutesCellWords(null)], ['0', '1440', BLANK]);
  assert.throws(() => minutesCellWords(1.5), /ledger: minutes are a whole number of minutes, not 1\.5/);
  assert.throws(() => minutesCellWords(-1), /not -1/);
  // The CSV: the whole lines, in the twenty-six's places — END DATE after START TIME, RECURRING and FREQUENCY empty (no plan line), no minutes between STARS and the COA.
  const lines = ledgerCsv(ledger.rows).split('\r\n');
  assert.equal(lines[1], 'Tuesday,2026-10-13,07:30,2026-10-13,08:15,,,,,,,,,Coffee,,,,,,,,,,went,,,,,,,12.00,,,,,,,', 'the whole line'); // VIA-01 (2026-11-30): BOOKED VIA and its tag, two empty fields after INSTAGRAM TAG · SHEET-03 (2026-11-29): four empty fields after BUDGET — the row covers no days · SHEET-02 (2026-11-29): 'Tuesday,2026-10-13,07:30,08:15,,,,,,,Coffee,,,,went,,45,50,,,12.00,,,,' until then — the minutes between STARS and the COA · PLANWHY-01 (2026-12-04): thirty-three fields — WHY after BOOKED VIA INSTAGRAM TAG, an empty field with none said // RECWHAT-01 (2026-12-05): thirty-four fields — WHAT after NOTES, an empty field with none said // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE, four empty fields after WHY's — the row hosts no event // SHEETGROUPS-01 (2026-12-21): re-pointed — the line in the seven groups' order, the same fields; the old order until then
  assert.equal(lines[3], 'Tuesday,2026-10-13,20:00,2026-10-13,,,,,,,,,,Gym,,,,,,,,,,went,,,,,,,,,,,,,,', 'a stepless routine: END TIME empty'); // VIA-01 (2026-11-30): BOOKED VIA and its tag, two empty fields after INSTAGRAM TAG · SHEET-03 (2026-11-29): four empty fields after BUDGET · SHEET-02 (2026-11-29): 'Tuesday,2026-10-13,20:00,,,,,,,,Gym,,,,went,,,30,,,,,,,' until then · PLANWHY-01 (2026-12-04): thirty-three fields — WHY after BOOKED VIA INSTAGRAM TAG, an empty field with none said // RECWHAT-01 (2026-12-05): thirty-four fields — WHAT after NOTES, an empty field with none said // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE, four empty fields after WHY's — the row hosts no event // SHEETGROUPS-01 (2026-12-21): re-pointed — the line in the seven groups' order, the same fields; the old order until then
  assert.doesNotMatch(ledgerCsv(ledger.rows), /—/, 'no "—" in the file');
  // IDIOM-01's byte proof, re-proved on the twenty-six: the DOM's words and the CSV's field come from the one spec, column by column, and agree.
  assert.equal(ledgerCsv(ledger.rows), tableCsv(LEDGER_TABLE, ledger.rows));
  for (const r of ledger.rows) {
    for (const c of LEDGER_TABLE) {
      assert.equal(c.words(r), cellWordsOf(r, c.key), `${c.key} words of ${r.id}`);
      assert.equal(c.csv(r), LEDGER_CSV[c.key](r), `${c.key} csv of ${r.id}`);
    }
  }
});

test('A the read grows additively: the route selects the line’s duration_minutes with the record’s plan words (no new query) and hands it to the rule as durationMinutes by the one planned-minutes rule (WORK-03b: a stepless routine’s window length, null without one); the rule copies the two figures onto the row — SHEET-02 (2026-11-29): it still does; no column case reads them', () => {
  // READS-01b (Alex, 2026-11-07): RECORD_PLAN, the row type and recordInputOf moved with the route's body to the answer file — the pins followed; the header's TIME-03 words stay on the route.
  const route = code(ANSWER);
  assert.match(route, /step: \{ select: \{ activity: true, time_of_day: true, duration_minutes: true, routine_id: true, routine: \{ select: \{ name: true, timezone: true, role: true \} \} \} \},/, 'RECORD_PLAN reads the duration with the step');
  assert.match(route, /readonly duration_minutes: number \| null; readonly routine_id: string;/, 'the row type');
  // WORK-03b (Alex, 2026-10-26): both kinds through the ONE rule (dayCard.ts plannedMinutesOf) — a line's duration_minutes; a stepless routine's start_time and end_time, read with its plan words (work03b.test.ts pins the routine select).
  assert.match(route, /timeOfDay: row\.step\.time_of_day === null \? null : row\.step\.time_of_day\.toISOString\(\)\.slice\(11, 16\), durationMinutes: plannedMinutesOf\(\{ kind: 'line', duration_minutes: row\.step\.duration_minutes \}\) \};/);
  assert.match(route, /activity: null, timeOfDay: null, durationMinutes: plannedMinutesOf\(\{ kind: 'routine', start_time: row\.routine\.start_time, end_time: row\.routine\.end_time \}\) \};/, 'a stepless routine: its window by the one rule, none without one');
  assert.equal((route.match(/db\.[a-z_]+\.(findMany|findFirst)\(/g) ?? []).length, 10, 'the duration rides the record include — no query was added for it (the gate’s users read stays on the route); the ninth is ALL’s (allSpanAsked)'); // SHEET-04b (2026-12-02): nine — ALL’s one read of the open-ended plans starting after its TO (allSpanAsked) joined the answer’s eight; 8 until then · ROWPLACE-01 (2026-11-30): eight — the stays read gone · COALEVELS-01 (2026-11-27): nine — the caller's active sub-accounts joined the eight; eight, 'the same queries as before', until then // HOST-03 (2026-12-18): ten — the caller's hosted events in the records' window joined the answer's reads (nine of its own, and ALL's one); 9 until then
  assert.equal((code(ROUTE).match(/prisma\.[a-z_]+\.(findMany|findFirst)\(/g) ?? []).length, 1, 'the route reads the users row and nothing else');
  for (const f of [ROUTE, ANSWER]) assert.doesNotMatch(code(f), /actual_minutes/, `${f}: the record’s minutes were always in the row (stopRecordRowOf) — nothing added for them`);
  assert.match(comments(ROUTE), /TIME-03 \(Alex, 2026-10-26\): the line's duration_minutes, read WITH the\s*\n?\s*\*?\s*record's plan words/);
  const rules = code(RULES);
  assert.match(rules, /readonly timeOfDay: string \| null;\n\s*readonly durationMinutes: number \| null;\n\}/, 'LedgerRecordInput grew by one field');
  assert.match(rules, /readonly varianceCents: number \| null;\n\s*readonly plannedMinutes: number \| null;\n\s*readonly loggedMinutes: number \| null;\n\s*readonly endDay: string;\n\s*readonly recurring: RecurringWord \| null;\n\s*readonly frequency: string \| null;\n\s*readonly covers: LedgerCovers \| null;\n\}/, 'LedgerRow holds the two still — SHEET-02’s three follow, then SHEET-03’s covers'); // SHEET-03 (2026-11-29): the booking's days close the row · SHEET-02 (2026-11-29): the two closed the row until then
  assert.match(rules, /plannedMinutes: r\.durationMinutes,\n\s*loggedMinutes: r\.record\.actual_minutes,/, 'copied, nothing computed');
  assert.doesNotMatch(rules, /case 'plannedMinutes'|case 'loggedMinutes'/, 'no column case prints or sorts them'); // SHEET-02 (2026-11-29): cellWordsOf printed them and sortKeyOf sorted them as numbers until then
  assert.doesNotMatch(rules, /plannedMinutes: \(row\) =>|loggedMinutes: \(row\) =>/, 'no CSV field writes them'); // SHEET-02 (2026-11-29): the CSV's own null path wrote them until then
  // The day card's rules are the ledger's: the same two columns of the same tables.
  assert.match(code(DAY_CARD), /minutes: plannedMinutesOf\(\{ kind: 'line', duration_minutes: step\.duration_minutes \}\),/); // WORK-03b (2026-10-26): the one rule at the line's site
  assert.match(code(DAY_CARD), /actualMinutes: record\.actual_minutes,/);
});

test('A the section — SHEET-02 (2026-11-29): re-pointed to the minutes’ absence: no minutes cell, the COA after STARS, END DATE · RECURRING · FREQUENCY drawn; the TOTAL row’s label spans every column before COA, and sums no minutes. Until then: the two cells after STARS, each its words and the blank class when null; the TOTAL row spans the nineteen columns before BUDGET (COALEVELS-01; sixteen since TIMESHEET-04b; fifteen since TIMESHEET-01; twelve until then — the minutes are the summary’s hours, not the TOTAL row’s)', () => {
  const s = code(SECTION);
  const cells = [...s.matchAll(/data-ledger-cell="([a-z-]+)"/g)].map((m) => m[1]);
  assert.deepEqual(cells, ['day', 'date', 'start', 'end-date', 'end', 'recurring', 'frequency', 'country', 'region', 'city', 'location', 'book', 'account-name', 'sub-account-name', 'description', 'vendor', 'instagram-tag', 'booked-via', 'booked-via-tag', 'host', 'spots', 'rsvp-by', 'invite', 'went', 'account', 'budget', 'covers-from', 'covers-to', 'days', 'daily-cost', 'actual', 'variance', 'match', 'under-over', 'what', 'why', 'notes', 'stars']); // VIA-01 (2026-11-30): booked-via and booked-via-tag after instagram-tag · SHEET-03 (2026-11-29): covers-from, covers-to, days and daily-cost after budget · SHEET-02 (2026-11-29): end-date, recurring and frequency drawn; planned-minutes and logged-minutes gone · TIMESHEET-01 (Alex, 2026-11-24): start and end after date, went after vendor — eighteen cells until then · TIMESHEET-04b (2026-11-27): the instagram-tag cell after vendor's, the notes cell after description's — twenty-three cells · COALEVELS-01 (2026-11-27): twenty-five cells in the head's new order — region and location new; account-name, book, sub-account-name, description; the account before the budget; the notes last · PLANWHY-01 (2026-12-04): the why cell after booked-via-tag's // RECWHAT-01 (2026-12-05): the what cell after notes' — thirty-four cells // HOST-03 (2026-12-18): host, spots, rsvp-by and invite after why — thirty-eight cells; thirty-four until then // SHEETGROUPS-01 (2026-12-21): re-pointed — the cells in the seven groups' order; the old order until then
  assert.match(s, /\{RECORD_WORDS\}<\/button>\}\n\s*<\/td>\n(?:\s*\{\s*\}\n)*\s*<td className=\{withGroupLine\('account', `\$\{cell\} whitespace-nowrap \$\{row\.segments === null \? BLANK_CLASS : '[^']*'\}`\)\} data-ledger-cell="account"/, 'the COA follows WENT — no cell between them'); // SHEET-02 (2026-11-29): the two minutes cells followed STARS until then // SHEETGROUPS-01 (2026-12-21): COA opens the Financials straight after WENT, Participation's last — two notes between them, no cell — and carries its group's line (withGroupLine); 'the COA follows STARS' until then
  assert.match(s, /<th scope="row" colSpan=\{LEDGER_COLUMNS\.indexOf\('account'\)\} className=\{`\$\{cell\} text-left`\}>\{TOTAL_WORDS\}<\/th>/); // SHEET-02 (2026-11-29): every column before COA — before PLANNED MIN since SHEET-01 · COALEVELS-01 (2026-11-27): nineteen — REGION, LOCATION, ITEMS and the COA sit among the columns before BUDGET; `16 - dayFoldCount(period)` until then. TIMESHEET-04b (2026-11-27): sixteen — INSTAGRAM TAG sits among the columns before BUDGET; `15 - dayFoldCount(period)` until then. TIMEDAY-01 (Alex, 2026-11-24): the label spans the columns before BUDGET less the four a single day folds — fifteen on every other period, eleven on one day (ledger.ts dayFoldCount; timeday01.test.ts); `colSpan={15}` until then. TIMESHEET-01 (Alex, 2026-11-24): colSpan={12} until then; SHEET-01 (2026-11-28): the label spans the columns before PLANNED MIN, worked out — nineteen less the fold until then
  assert.equal(LEDGER_HEAD_WORDS.indexOf('Budgeted Cost'), 25); // VIA-01 (2026-11-30): 20 until then · SHEET-02 (2026-11-29): 19 until then. COALEVELS-01 (2026-11-27): 16 until then. TIMESHEET-04b (2026-11-27): 15 until then · PLANWHY-01 (2026-12-04): 22 until then // HOST-03 (2026-12-18): 27 — HOST · SPOTS · RSVP BY · INVITE before it; 23 until then · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETGROUPS-01 (2026-12-21): 25 — WHY and STARS stand after it now, in Experience; 27 until then
  assert.doesNotMatch(s, /data-ledger-(?:cell|total)-(?:planned|logged)-minutes|minutesCellWords/, 'no minutes cell, no minutes sum'); // SHEET-02 (2026-11-29): the TOTAL row summed PLANNED MIN and LOGGED MIN under their own columns since SHEET-01 (2026-11-28)
  assert.match(comments(SECTION), /TIME-03 \(Alex, 2026-10-26\): WHERE THE HOURS WENT — Time is LIVE/);
  // PINS-01 (SHEETGROUPS-01, 2026-12-21): the match of DataTable.tsx's head cell, 'a VALUE head is left-aligned, as the others' — a file TIME-03 never changed — removed
});

// ── RULING B · THE SUMMARY ───────────────────────────────────────────────────

test('B the summary gains PLANNED HOURS · LOGGED HOURS — Σ minutes over the group’s rows that carry them, printed as hours to one decimal (minutes ÷ 60), whole minutes underneath; null when none does; each with its coverage words; a period with no minutes says so, never 0.0', () => {
  assert.deepEqual(SUMMARY_HEAD_WORDS, ['DAYS', 'BUDGET', 'ACTUAL', 'UNDER / OVER', 'ACTUAL PER RECORDED DAY', 'STARS', 'PLANNED HOURS', 'LOGGED HOURS']);
  const t = ledgerTotals(ledger.rows);
  assert.deepEqual([t.plannedMinutes, t.withPlanned, t.loggedMinutes, t.withLogged], [105, 2, 80, 2], '45 + 60 planned over 2 of 4 rows; 50 + 30 logged over 2 of 4');
  assert.deepEqual([hoursWords(t.plannedMinutes), hoursWords(t.loggedMinutes)], ['1.8', '1.3'], 'hours to one decimal — the screen’s formatting only');
  assert.deepEqual([hoursWords(45), hoursWords(60), hoursWords(30), hoursWords(90), hoursWords(0), hoursWords(null)], ['0.8', '1.0', '0.5', '1.5', '0.0', BLANK]);
  // By day: Oct 13 carries both; Oct 12 carries neither — null, never 0.
  const byDay = ledgerSummary(ledger.rows, 'day');
  assert.deepEqual(byDay.map((g) => [g.key, g.totals.plannedMinutes, g.totals.withPlanned, g.totals.loggedMinutes, g.totals.withLogged]), [['2026-10-13', 105, 2, 80, 2], ['2026-10-12', null, 0, null, 0]]);
  assert.deepEqual([hoursWords(byDay[1].totals.plannedMinutes), hoursWords(byDay[1].totals.loggedMinutes)], [BLANK, BLANK], 'a group with no minutes prints "—"');
  // A period with no minutes at all: null, the words say so, nothing is 0.0.
  const none = ledgerTotals([rowOf('r-gym-12')]);
  assert.deepEqual([none.plannedMinutes, none.withPlanned, none.loggedMinutes, none.withLogged], [null, 0, null, 0]);
  assert.deepEqual([hoursWords(none.plannedMinutes), hoursWords(none.loggedMinutes)], [BLANK, BLANK]);
  assert.deepEqual([plannedCoverageWords(none.withPlanned, 1), loggedCoverageWords(none.withLogged, 1)], ['PLANNED HOURS totals none of the 1 row — no row carries planned minutes', 'LOGGED HOURS totals none of the 1 row — no row carries logged minutes']);
  assert.deepEqual(ledgerTotals([]).plannedMinutes, null);
  // The coverage words — the one idiom the VARIANCE and MATCH lines use.
  assert.equal(plannedCoverageWords(t.withPlanned, ledger.rows.length), 'PLANNED HOURS totals the 2 of 4 rows that carry planned minutes');
  assert.equal(loggedCoverageWords(t.withLogged, ledger.rows.length), 'LOGGED HOURS totals the 2 of 4 rows that carry logged minutes');
  assert.equal(plannedCoverageWords(4, 4), 'PLANNED HOURS totals all 4 rows');
  assert.equal(loggedCoverageWords(0, 4), 'LOGGED HOURS totals none of the 4 rows — no row carries logged minutes');
  assert.throws(() => plannedCoverageWords(5, 4), /is no coverage/);
  const rules = code(RULES);
  assert.match(rules, /export const plannedCoverageWords = \(n: number, m: number\): string => coverageWordsOf\('PLANNED HOURS', \{ rows: 'that carry planned minutes', none: 'no row carries planned minutes' \}, n, m\);/);
  assert.match(rules, /export const loggedCoverageWords = \(n: number, m: number\): string => coverageWordsOf\('LOGGED HOURS', \{ rows: 'that carry logged minutes', none: 'no row carries logged minutes' \}, n, m\);/);
  assert.match(rules, /export const hoursWords = \(minutes: number \| null\): string => \(minutes === null \? BLANK : \(minutes \/ 60\)\.toFixed\(1\)\);/);
  assert.match(rules, /plannedMinutes: planned\.length === 0 \? null : planned\.reduce\(\(sum, m\) => sum \+ m, 0\),\n\s*withPlanned: planned\.length,\n\s*loggedMinutes: logged\.length === 0 \? null : logged\.reduce\(\(sum, m\) => sum \+ m, 0\),\n\s*withLogged: logged\.length,/, 'cents-style integers underneath — never 0 for none');
  // The notes count the four coverage lines while a row is shown.
  assert.equal(notesCount(NOTHING_SAID, 3), 4);
  assert.equal(notesCount(NOTHING_SAID, 0), 0);
  // The section: the two heads through the one list, the two cells after STARS in the money class (right-aligned, as the heads), the two coverage lines after the MATCH line.
  const s = code(SECTION);
  assert.doesNotMatch(s, /\{SUMMARY_HEAD_WORDS\.map\(\(h\) => <th key=\{h\} className=\{h === 'STARS' \|\| h === 'DAYS' \? head : `\$\{head\} text-right`\}>\{h\}<\/th>\)\}/, 'no summary heads — the summary is gone; the words stay in the rule file, uncalled'); // SHEET-01 (2026-11-28): re-pointed to its absence — the notes and the summary under the table are gone
  assert.doesNotMatch(s, /data-ledger-group-stars>\{g\.stars === null \? starsCellWords\(null\) : averageStarsWords\(g\.stars\)\}<\/td>\n(?:\s*\{\s*\}\n)?\s*<td className=\{`\$\{money\} \$\{g\.totals\.plannedMinutes === null \? BLANK_CLASS : ''\}`\} data-ledger-group-planned-hours>\{hoursWords\(g\.totals\.plannedMinutes\)\}<\/td>\n\s*<td className=\{`\$\{money\} \$\{g\.totals\.loggedMinutes === null \? BLANK_CLASS : ''\}`\} data-ledger-group-logged-hours>\{hoursWords\(g\.totals\.loggedMinutes\)\}<\/td>/, 'no group hours — the summary is gone'); // SHEET-01 (2026-11-28): re-pointed to its absence — the notes and the summary under the table are gone
  assert.doesNotMatch(s, /\{shown\.length > 0 && <p data-ledger-said-match>\{matchCoverageWords\(totals\.withMatch, shown\.length\)\}<\/p>\}\n\s*\{shown\.length > 0 && <p data-ledger-said-planned>\{plannedCoverageWords\(totals\.withPlanned, shown\.length\)\}<\/p>\}\n\s*\{shown\.length > 0 && <p data-ledger-said-logged>\{loggedCoverageWords\(totals\.withLogged, shown\.length\)\}<\/p>\}/, 'no coverage under the table — the notes are gone'); // SHEET-01 (2026-11-28): re-pointed to its absence — the notes and the summary under the table are gone
  assert.doesNotMatch(s, /toFixed|\/ 60/, 'the section computes no hours — ledger.ts does');
});

// ── RULING C · THE REGISTRY ──────────────────────────────────────────────────

test('C Time is LIVE with four beats, no why, the customer line verbatim; the note’s "not done" sentence left; SHEET-02 (2026-11-29): the citation names the minutes lines no more (it named them, each what it said, until then); the census is 5 · 7 · 13; the claim "built and running"; the opener prints no line', () => {
  const time = TOOL_REGISTRY.find((x) => x.name === 'Time');
  assert.ok(time);
  assert.equal(time.status, 'LIVE');
  assert.deepEqual(time.beats, { discover: true, decide: true, commit: true, record: true });
  assert.equal(time.home, '/time');
  assert.equal(time.why, undefined, 'a LIVE row carries no why');
  assert.equal(time.customer, CUSTOMER);
  assert.doesNotMatch(time.customer ?? '', /not yet|\.tsx?:|src\/|\b(discover|decide|commit|record)\b|founder|module|registry|beat|loop|_/i, 'the plan law’s words');
  assert.match(time.note ?? '', /^HOME-03 \(2026-10-27\): the day itself is entered on the day card/); // HOME-03 (Alex, 2026-10-27): the note opens with the card's move to /home
  assert.doesNotMatch(time.note ?? '', /Not done for a customer|nothing yet adds up/, 'the sentence left with the status');
  // SHEET-02 (2026-11-29) (Alex — "not sure that mins logged, mins planned is honestly needed"): the minutes left the sheet, and their three cites left the citation — the head words' line (with the two reads of
  // ledgerAnswer.ts it named), the two cells, the TOTAL row's two sums; the row's dated note says so. Until then the citation added the minutes columns' lines, each what it said.
  assert.doesNotMatch(time.citation, /TIME-03 \(2026-10-26\) the minutes|ledger\.ts:\d+ \(LEDGER_HEAD_WORDS|LedgerSection\.tsx:\d+ \(the two cells\)|the TOTAL row's two sums|ledgerAnswer\.ts:\d+/, 'no minutes cite stands');
  assert.match(comments(REGISTRY), /SHEET-02 \(Alex, 2026-11-29 — "not sure that mins logged, mins planned is honestly needed"\): the minutes leave the sheet — PLANNED MIN · LOGGED MIN, their two cells and the TOTAL row's two sums — so the record beat's three minutes cites leave the citation/);
  assert.doesNotMatch(time.citation, /the summary's sums|SUMMARY_HEAD_WORDS/, 'the summary’s words left the citation with the summary — they stay in the rule file, uncalled'); // SHEET-01 (2026-11-28): re-pointed to its absence
  assert.doesNotMatch(time.citation, /their coverage said at/, 'the coverage left with the notes'); // SHEET-01 (2026-11-28): re-pointed to its absence
  for (const beat of ['discover: src/components/workbench/operations/ledger/ledgerReads.ts:28', 'decide: src/app/api/operations/journal/route.ts:61 (PUT', 'commit: src/app/api/operations/stops/route.ts (POST', 'record: src/components/workbench/operations/ledger/LedgerSection.tsx']) { // REGISTRY-TRUTH-01 (2026-11-10): the PUT re-cited, :51 → :61. TIMESHEET-02 (Alex, 2026-11-24): the ledger's read re-cited, :27 → :28 — the answer's interface gained its `recording` line above it
    assert.ok(time.citation.includes(beat), `the citation keeps ${beat.split(':')[0]}`);
  }
  // The census.
  assert.match(comments(REGISTRY), /TIME-03 census \(Alex, 2026-10-26\): Time LIVE — the ledger prints planned and logged minutes and adds up the hours\./);
  assert.match(comments(REGISTRY), /4 · 8 · 13 → 5 · 7 · 13/);
  assert.match(comments(REGISTRY), /5 LIVE · 7 PARTIAL · 13 NOT_BUILT/);
  assert.match(comments(REGISTRY), /TIME-03 \(Alex, 2026-10-26\): TIME IS LIVE/);
  // BILLPAY-01 (Alex, 2026-10-28): the census moved on — Bill Pay PARTIAL, 5 · 7 · 13 → 5 · 8 · 12; TIME-03's dated line stays in the record (above).
  // CRM-01a census (Alex, 2026-11-07): CRM NOT_BUILT → PARTIAL — 5 · 8 · 12 → 5 · 9 · 11; the dated lines above stay in the record.
  assert.deepEqual(EXPECTED_STATUS_COUNTS, { LIVE: 5, PARTIAL: 9, NOT_BUILT: 11 });
  assert.deepEqual(statusCounts(), { LIVE: 5, PARTIAL: 9, NOT_BUILT: 11 });
  assert.deepEqual(TOOL_REGISTRY.filter((t) => t.status === 'LIVE').map((t) => t.name), ['Tasks', 'Time', 'Expenses', 'Travel', 'Bookkeeping']);
  assert.deepEqual(registryLaw({ throwOnFail: false }), []);
  // The law would refuse the row as LIVE with a why, or short of a beat, or a census left at 4.
  assert.match(registryLaw({ throwOnFail: false, registry: TOOL_REGISTRY.map((x) => (x.name === 'Time' ? { ...x, why: 'x' } : x)) }).join('\n'), /Time: why belongs only to a PARTIAL tool/);
  assert.match(registryLaw({ throwOnFail: false, registry: TOOL_REGISTRY.map((x) => (x.name === 'Time' ? { ...x, beats: { ...x.beats, record: false } } : x)) }).join('\n'), /Time: LIVE needs four beats and a home/);
  assert.match(registryLaw({ throwOnFail: false, registry: TOOL_REGISTRY.map((x) => (x.name === 'Time' ? { ...x, status: 'PARTIAL' as const, why: 'x' } : x)) }).join('\n'), /LIVE count 4 ≠ census 5/);
  assert.equal(claimForTool('Time'), 'built and running');
  assert.equal(claimForCockpit('content'), 'built and running');
  assert.equal(navToolByName('Time', TOOL_GATE).line, null);
  assert.equal(navToolByName('Time', TOOL_GATE).status, 'LIVE');
  assert.equal(navToolByName('Time', TOOL_GATE).href, '/time');
});

test('C the derived surfaces follow: Time joins the free set after Tasks; the hero counts five live, seven partial; the verification email names it', () => {
  assert.equal(TOOL_GATE.Time, null);
  assert.deepEqual(FREE_TOOLS.map((t) => t.name), ['Tasks', 'Time', 'Expenses', 'Travel']);
  assert.equal(freeSetLine(), "Free with an account, no module to buy: Tasks, Time, Expenses, Travel — the registry's live tools with no tab gate.");
  // BILLPAY-01 (Alex, 2026-10-28): Bill Pay NOT_BUILT → PARTIAL — eight partial, twelve on the blueprint (seven and thirteen until then).
  // CRM-01a census (Alex, 2026-11-07): CRM NOT_BUILT → PARTIAL — nine partial, eleven on the blueprint (eight and twelve until then).
  assert.equal(heroCountsLine(), 'Twenty-five tools, counted: five live, nine partial, eleven on the blueprint.');
  const mail = verificationEmail({ name: 'Ada', verifyUrl: 'https://templestuart.com/api/auth/verify?token=t', baseUrl: 'https://templestuart.com/' });
  assert.ok(mail.text.includes('Free with your account: Tasks, Time, Expenses, Travel.'));
});

test('C (re-pointed by TIDY-01, 2026-11-30: the row reads "What each day cost" — "Where the hours went" until then, the minutes having left the sheet) the plan surfaces flip the one row standing on Time — "What each day cost" — to ✓ by derivation, in every plan; no other cell changes; nothing typed', () => {
  const rows = CAPABILITY_GROUPS.flatMap((g) => g.rows.map((row) => ({ group: g.id, row })));
  const hours = rows.filter((r) => r.row.tools.includes('Time'));
  assert.equal(hours.length, 1, 'one row stands on Time');
  assert.deepEqual([hours[0].group, hours[0].row.label, hours[0].row.tools, hours[0].row.module], ['days', 'What each day cost', ['Time'], 'personal']); // TIDY-01 (2026-11-30): its label — 'Where the hours went' until then; its group, tools and module unchanged
  for (const plan of PLANS) assert.equal(cellState(plan, hours[0].row), 'ready', `${plan.id} reads ✓`);
  // Until TIME-03 the cell read ◐ — the same mapping over the old status.
  const before = TOOL_REGISTRY.map((x) => (x.name === 'Time' ? { ...x, status: 'PARTIAL' as const, why: 'x' } : x));
  assert.equal(cellState(PLANS[0], hours[0].row, before), 'partial');
  const changed = rows.filter((r) => PLANS.some((plan) => cellState(plan, r.row) !== cellState(plan, r.row, before))).map((r) => r.row.label);
  assert.deepEqual(changed, ['What each day cost'], 'the one row whose cells flipped, in all four plans'); // TIDY-01 (2026-11-30): 'Where the hours went' until then
});

// ── RULING D · UNCHANGED ─────────────────────────────────────────────────────

test('D the journal tables, the day card, the stops route and the minutes input are unchanged; no schema, no migration, no new route', () => {
  // WORK-03b (Alex, 2026-10-26): the day card holds the ONE planned-minutes rule now (plannedMinutesOf, PlannedMinutesPlan — the ledger route reads it); none of these carries TIME-03's columns.
  for (const f of UNCHANGED) assert.doesNotMatch(code(f) + comments(f), /TIME-03|plannedMinutes(?!Of|Plan)|loggedMinutes|hoursWords/, `${f} is untouched`);
  assert.match(code(STOPS_ROUTE), /actual_minutes: v\.actualMinutes \};/, 'the record stores its minutes as before');
  assert.match(code(STOP_FORM), /actualMinutes = Number\(d\.minutes\.trim\(\)\);/, 'the minutes input as before');
  assert.match(code(STOP_FORM), /minutes: r === null \|\| r\.actual_minutes === null \? '' : String\(r\.actual_minutes\),/);
  assert.doesNotMatch(code(RULES) + code(ROUTE) + code(ANSWER) + code(SECTION), /prisma\.\$executeRaw|ALTER TABLE|migrations/, 'no migration, no raw SQL'); // READS-01b (2026-11-07): the answer file too
  assert.doesNotMatch(code(RULES), /from 'react'|from 'next|\bfetch\b|@prisma\/client/, 'the rule stays pure');
});

// ── RULING E · THE PLAN ROW ──────────────────────────────────────────────────

test('E "Projects and routines, each with what it costs" is backed by Tasks and Expenses — both LIVE, so its ✓ is unchanged; the label is unchanged; a dated comment says why', () => {
  const rows = CAPABILITY_GROUPS.flatMap((g) => g.rows.map((row) => ({ group: g.id, row })));
  const days = rows.filter((r) => r.row.label === 'Projects and routines, each with what it costs');
  assert.equal(days.length, 1);
  assert.deepEqual([days[0].group, days[0].row.tools, days[0].row.module], ['days', ['Tasks', 'Expenses'], 'personal']);
  for (const plan of PLANS) assert.equal(cellState(plan, days[0].row), 'ready', `${plan.id} reads ✓`);
  // The weakest tool wins: Expenses PARTIAL would read ◐ now, where ['Tasks'] alone would not have.
  assert.equal(cellState(PLANS[0], days[0].row, TOOL_REGISTRY.map((x) => (x.name === 'Expenses' ? { ...x, status: 'PARTIAL' as const, why: 'x' } : x))), 'partial');
  assert.equal(cellState(PLANS[0], days[0].row, TOOL_REGISTRY.map((x) => (x.name === 'Tasks' ? { ...x, status: 'PARTIAL' as const, why: 'x' } : x))), 'partial');
  assert.match(comments(PLANS_FILE), /TIME-03 \(Alex, 2026-10-26; TASKS-03 call 1, ruled in chat\): half this claim stands on Expenses/);
  assert.equal(rows.filter((r) => r.row.tools.includes('Expenses')).length, 2, 'Expenses backs two rows now — its own, and this one');
});
