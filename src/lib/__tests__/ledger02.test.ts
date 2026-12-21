/**
 * LEDGER-02 (Alex, 2026-10-19) — THE TASK LEDGER AS A REAL DATA TABLE. "It's
 * really a Task Ledger, not a City Ledger." Sixteen columns in Alex's order,
 * one fact per cell; the row's two new fields (book, varianceCents); the TOTAL
 * row's VARIANCE and UNDER / OVER from the two totals; a BOOK group in the
 * summary; the rename; and "download CSV" — the rows shown, RFC 4180.
 *
 * The rule (src/lib/operations/ledger.ts) is DRIVEN over a fixture built the
 * Budget's own way, as ledger01.test.ts builds its own; the section, the
 * registry, the law and the comments in the reach are anchored to their source
 * with comments stripped (TEST-TRUTH-01). ledger01.test.ts keeps every pin
 * that did not move; the ones that did carry a dated LEDGER-02 note there.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isOnceRRule } from '../operations/rruleHelpers'; // EDIT-01 (2026-11-28): the fixture states each routine's one-off-ness by the rule's own test
import { code, comments } from '../sourceText';
import { buildRoutineBudgetLines, type RoutinePlanInput } from '../budget/days';
import type { RoutineWords } from '../budget/planLines';
import type { StayRow } from '../operations/stay';
import type { StopRecordRow } from '../operations/stopRecord';
import { TOOL_REGISTRY } from '../toolRegistry';
import {
  routineClocksOf, routineSchedulesOf, BOOK_WORDS, CSV_DOWNLOAD_WORDS, CSV_NO_ROWS_WORDS, EVEN_WORDS, GROUP_KEYS, GROUP_WORDS, LEDGER_HEAD_WORDS, LEDGER_TABLE, LEDGER_TITLE_WORDS, MONEY_HEAD_WORDS,
  NO_BOOK_GROUP_WORDS, OVER_WORDS, SUMMARY_HEAD_WORDS, SUMMARY_TITLE_WORDS, UNDER_WORDS,
  accountCellWords, accountNameCellWords, actualCellWords, bookCellWords, bookGroupWords, bookWordOf, dayLongWords, ledgerCsv, ledgerCsvFileName, ledgerOf, ledgerSummary, ledgerTotals,
  matchCellWords, matchCoverageWords, planMinutesOf, underOverWords, varianceCellWords, varianceCoverageWords, varianceSignWords,
  type LedgerInput, type LedgerRecordInput, type LedgerRow, type LedgerVendorRow,
} from '../operations/ledger';

const RULES = 'src/lib/operations/ledger.ts';
const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';
const REGISTRY = 'src/lib/toolRegistry.ts';
const LAW = 'scripts/assert-tool-registry.ts';
const READS = 'src/components/workbench/operations/ledger/ledgerReads.ts';
const EXPENSE_FORM = 'src/components/workbench/operations/ledger/ExpenseForm.tsx';
const DAY_WRITTEN = 'src/components/workbench/operations/dayWritten.ts';
const TIME_PAGE = 'src/app/time/page.tsx';
const NAV = 'src/lib/nav.ts';
// IDIOM-01 (Alex, 2026-10-24): the shared table the section renders through, and the idiom's CSV rules — the pins on the header, the CSV button and the quoting moved there.
const TABLE = 'src/components/table/DataTable.tsx';
const CSV = 'src/lib/table/csv.ts';

// ── FIXTURES (the Budget's own shapes, as ledger01.test.ts builds them) ─────

const BKK = 'Asia/Bangkok';
const FROM = '2026-10-11';
const TO = '2026-10-13';
const NOW = new Date('2026-10-14T00:00:00.000Z');
/** 07:00 Bangkok on each day — the morning routine's occurrence. */
const MORNING_11 = '2026-10-11T00:00:00.000Z';
const MORNING_12 = '2026-10-12T00:00:00.000Z';
const MORNING_13 = '2026-10-13T00:00:00.000Z';
/** 12:30 Bangkok Oct 13 — the client lunch, the business book's. */
const CLIENT_13 = '2026-10-13T05:30:00.000Z';

const routine = (over: Partial<RoutinePlanInput> & { id: string; name: string; scheduleRrule: string }): RoutinePlanInput => ({
  entityId: 'P', entityType: 'personal', timezone: BKK, startDate: null, endDate: null, covers: null, removedDays: [], budgetAmount: null, coaCode: null, steps: [], startTime: null, endTime: null, role: 'none', ...over, // SUPERSEDE-01c (2026-11-08): the role, stated
});
const ROUTINES: RoutinePlanInput[] = [
  routine({ id: 'morning', name: 'Morning', scheduleRrule: 'FREQ=DAILY;BYHOUR=7;BYMINUTE=0', steps: [
    { id: 'coffee', stepOrder: 1, budgetAmount: 10, coaCode: '5100', durationMinutes: null, timeOfDay: null },
    { id: 'stretch', stepOrder: 2, budgetAmount: 8, coaCode: '5100', durationMinutes: null, timeOfDay: null },
    { id: 'lunch', stepOrder: 3, budgetAmount: 15, coaCode: '5200', durationMinutes: null, timeOfDay: null },
  ] }),
  routine({ id: 'client', name: 'Client lunch', scheduleRrule: 'FREQ=DAILY;BYHOUR=12;BYMINUTE=30', entityId: 'B', entityType: 'sole_prop', budgetAmount: 25, coaCode: '6100' }),
];
const ROLES = new Map([['morning', 'place'], ['client', 'place'], ['yoga', 'place']]);
const WORDS = new Map<string, RoutineWords>([
  ['morning', { name: 'Morning', timezone: BKK, steps: new Map([['coffee', { activity: 'Coffee', timeOfDay: '07:30' }], ['stretch', { activity: 'Stretch', timeOfDay: '06:30' }], ['lunch', { activity: 'Lunch', timeOfDay: '12:00' }]]) }],
  ['client', { name: 'Client lunch', timezone: BKK, steps: new Map() }],
]);
const VENDORS: LedgerVendorRow[] = [ // TIMESHEET-04b (2026-11-27): the ledger's vendor rows carry their planned items and their vendor's Instagram tag (ledger.ts LedgerVendorRow; PlanVendorRow until then) — none in this fixture
  { id: 'pv-every', routine_id: null, step_id: 'coffee', task_id: null, occurrence_at: null, items: null, vendor: { id: 'v1', vendor_name: 'Luka Café', entity_id: 'P', instagram_tag: null }, booked_via_id: null, booked_via: null, why: null, routine: null, step: { activity: 'Coffee', routine_id: 'morning', routine: { name: 'Morning', timezone: BKK } }, task: null }, // VIA-01 (2026-11-30): booked direct — no booked via · PLANWHY-01 (2026-12-04): a vendor row says its why — none here
];
/** Oct 13 only — Oct 11 and 12 have no stay. */
const STAYS: StayRow[] = [{ id: 'cnx', place: 'Chiang Mai, Thailand 🇹🇭', starts_on: '2026-10-13', ends_on: '2026-10-20' }];
const ACCOUNTS = [{ entityId: 'P', code: '5100', name: 'Meals' }, { entityId: 'B', code: '6100', name: 'Client meals' }];
const BOOKS = [{ id: 'P', entityType: 'personal' }, { id: 'B', entityType: 'sole_prop' }];

const record = (over: Partial<StopRecordRow> & { id: string; kind: StopRecordRow['kind']; target_id: string; occurrence_at: string }): StopRecordRow => ({
  outcome: 'done', done_at: `${over.occurrence_at.slice(0, 11)}00:41:00.000Z`, actual_cents: null, rating: null, note: null, notes: null, what: null, actual_minutes: null, ...over, // RECWHAT-01 (2026-12-05): and its what — none here
});
const morningLine = (r: StopRecordRow, activity: string, timeOfDay: string): LedgerRecordInput => ({ record: r, routineId: 'morning', routineName: 'Morning', zone: BKK, role: 'place', activity, timeOfDay, durationMinutes: null }); // TIME-03: the input grows additively — null here, time03.test.ts drives the minutes

const RECORDS: LedgerRecordInput[] = [
  // Oct 13, under a stay: the coffee under its budget by $1.02, with a note holding a comma and quotes.
  morningLine(record({ id: 'r-coffee-13', kind: 'routine_line', target_id: 'coffee', occurrence_at: MORNING_13, actual_cents: 898, rating: 4, note: 'khao soi, "the good one"' }), 'Coffee', '07:30'),
  // Oct 13: the stretch skipped (no actual), the lunch done with no amount — a variance needs both figures.
  morningLine(record({ id: 'r-stretch-13', kind: 'routine_line', target_id: 'stretch', occurrence_at: MORNING_13, outcome: 'skipped', done_at: null, note: 'rain' }), 'Stretch', '06:30'),
  morningLine(record({ id: 'r-lunch-13', kind: 'routine_line', target_id: 'lunch', occurrence_at: MORNING_13, rating: 3 }), 'Lunch', '12:00'),
  // Oct 13: the business book's stop, $5 over.
  { record: record({ id: 'r-client-13', kind: 'routine', target_id: 'client', occurrence_at: CLIENT_13, actual_cents: 3000, rating: 5 }), routineId: 'client', routineName: 'Client lunch', zone: BKK, role: 'place', activity: null, timeOfDay: null, durationMinutes: null },
  // Oct 12, no stay: the coffee $2 over; a routine the loader no longer lists — its record stays with no line, no book.
  morningLine(record({ id: 'r-coffee-12', kind: 'routine_line', target_id: 'coffee', occurrence_at: MORNING_12, actual_cents: 1200, rating: 5, note: 'latte' }), 'Coffee', '07:30'),
  { record: record({ id: 'r-yoga-12', kind: 'routine', target_id: 'yoga', occurrence_at: '2026-10-12T10:00:00.000Z', actual_cents: 500, rating: 2 }), routineId: 'yoga', routineName: 'Yoga', zone: BKK, role: 'place', activity: null, timeOfDay: null, durationMinutes: null },
  // Oct 11: the coffee on plan — a variance of exactly 0 is "even", never blank.
  morningLine(record({ id: 'r-coffee-11', kind: 'routine_line', target_id: 'coffee', occurrence_at: MORNING_11, actual_cents: 1000 }), 'Coffee', '07:30'),
];

const built = buildRoutineBudgetLines(ROUTINES, FROM, TO);
const input = (over: Partial<LedgerInput> = {}): LedgerInput => ({
  from: FROM, to: TO, now: NOW, records: RECORDS, links: [], hosts: [], lines: built.lines, open: [], notPlaced: built.notPlaced, lineItems: new Map([...WORDS.values()].flatMap((w) => [...w.steps.keys()].map((id): [string, null] => [id, null]))) /* ITEMS-01 (2026-12-01): each active line's own ITEMS — none here */, routines: WORDS, roles: ROLES, minutes: planMinutesOf(ROUTINES), vendors: VENDORS, places: new Map([['morning', null], ['gym', STAYS[0].place], ['client', STAYS[0].place], ['netflix', null], ['yoga', null]]) /* ROWPLACE-01 (2026-11-30): each routine's own place — the gym's and the client's the trip's (STAYS, kept for its words), the morning's, Netflix's and Yoga's none; `stays: STAYS` until then, and a row took the trip covering its day */, accounts: ACCOUNTS, books: BOOKS, once: new Map(ROUTINES.map((r): [string, boolean] => [r.id, isOnceRRule(r.scheduleRrule)])), clocks: routineClocksOf(ROUTINES), schedules: routineSchedulesOf(ROUTINES), locations: new Map([...ROLES.keys()].map((id): [string, null] => [id, null])), subAccounts: [], ...over, // COALEVELS-01 (2026-11-27): the input grows additively — every routine's Location (none says one in this fixture) and the caller's sub-accounts (none). TIMESHEET-01 (2026-11-24): the input grows additively — each plan's planned minutes, stated (planMinutesOf over this fixture's routines; none states any) · PASTE-03 (2026-11-28): the input says its open occurrences — the lines that name their account and no amount; none here; EDIT-01 (2026-11-28): and each routine's one-off-ness — isOnceRRule over its own rule, as the answer builds it // HOST-03 (2026-12-18): the input says its hosted events — none here
});
const ledger = ledgerOf(input());
const rowOf = (id: string): LedgerRow => {
  const row = ledger.rows.find((r) => r.id === id);
  assert.ok(row !== undefined, `row ${id}`);
  return row;
};

/** Each step found AFTER the one before it — a step that is missing, or out of order, fails by name. */
function inOrder(body: string, steps: readonly string[], what: string): void {
  let at = 0;
  for (const stepText of steps) {
    const i = body.indexOf(stepText, at);
    assert.notEqual(i, -1, `${what}: ${JSON.stringify(stepText)} comes after the step before it`);
    at = i + stepText.length;
  }
}

// ── R1 · THE ROW ────────────────────────────────────────────────────────────

test('R1 the row: book from the matched line’s book (personal → Personal, sole_prop → Business), null with no line; varianceCents = actual − budget only when both are known, else null — never 0', () => {
  assert.deepEqual(ledger.rows.map((r) => r.id), ['r-stretch-13', 'r-coffee-13', 'r-lunch-13', 'r-client-13', 'r-coffee-12', 'r-yoga-12', 'r-coffee-11'], 'newest day first, then the clock');
  const coffee = rowOf('r-coffee-13');
  assert.deepEqual([coffee.book, coffee.coa, coffee.cents, coffee.actualCents, coffee.varianceCents], ['Personal', { account: 'P-5100', name: 'Meals' }, 1000, 898, -102], 'under by $1.02');
  assert.equal(coffee.place, null, 'its routine’s own place — the morning names none'); // ROWPLACE-01 (2026-11-30): the trip covering Oct 13 gave it its CITY until then
  const client = rowOf('r-client-13');
  assert.deepEqual([client.book, client.coa, client.cents, client.actualCents, client.varianceCents], ['Business', { account: 'B-6100', name: 'Client meals' }, 2500, 3000, 500], 'the business book, over by $5');
  const over = rowOf('r-coffee-12');
  assert.deepEqual([over.book, over.varianceCents, over.place], ['Personal', 200, null], 'over by $2 — the morning names no place'); // ROWPLACE-01 (2026-11-30): '… on a day no stay covers' until then
  assert.deepEqual([rowOf('r-coffee-11').varianceCents], [0], 'on plan is 0 — a known difference, not a blank');
  const yoga = rowOf('r-yoga-12');
  assert.deepEqual([yoga.book, yoga.coa, yoga.cents, yoga.actualCents, yoga.varianceCents], [null, null, null, 500, null], 'no line: no book, no budget — the variance is null, never 0 or −$5');
  const stretch = rowOf('r-stretch-13');
  assert.deepEqual([stretch.book, stretch.cents, stretch.outcome, stretch.actualCents, stretch.varianceCents], ['Personal', 800, 'skipped', null, null], 'skipped: a budget but no actual — null');
  const lunch = rowOf('r-lunch-13');
  assert.deepEqual([lunch.cents, lunch.actualCents, lunch.varianceCents], [1500, null, null], 'done without an amount — null');
  // The map is the letter's (accountString.ts ENTITY_LETTER): personal P, sole_prop B, trading T.
  assert.deepEqual(BOOK_WORDS, { personal: 'Personal', sole_prop: 'Business', trading: 'Trading' });
  assert.equal(bookWordOf('trading'), 'Trading');
  assert.throws(() => bookWordOf('corporation'), /entity type "corporation" is not one of personal, sole_prop, trading — no book word for it/, 'any other type stops the build by name — never mapped to a guess');
  assert.throws(() => ledgerOf(input({ books: [{ id: 'P', entityType: 'llc' }, BOOKS[1]] })), /entity type "llc" is not one of personal, sole_prop, trading/, 'through the rule too');
  // In the source: the two fields, each from the row's own figures.
  const rules = code(RULES);
  assert.match(rules, /readonly book: BookWord \| null;/);
  assert.match(rules, /readonly varianceCents: number \| null;/);
  assert.match(rules, /bookWord = bookWordOf\(book\.entityType\);/, 'the word from the same entity type the letter is drawn from');
  assert.match(rules, /varianceCents: cents === null \|\| actualCents === null \? null : actualCents - cents,/, 'arithmetic on the row’s own two figures, only when both are known');
  assert.match(rules, /export function bookWordOf\(entityType: string\): BookWord \{\n\s*const word = \(BOOK_WORDS as Readonly<Record<string, BookWord \| undefined>>\)\[entityType\];\n\s*if \(word === undefined\) throw new Error\(/, 'the throw, by name');
});

// ── R2 · THE COLUMNS AND THE CELLS ──────────────────────────────────────────

test('R2 the thirty head words in Alex’s order (SHEET-03 (2026-11-29): COVERS FROM · COVERS TO · DAYS · DAILY COST after BUDGET; SHEET-02 (2026-11-29): START DATE · START TIME · END DATE · END TIME, RECURRING · FREQUENCY after LOCATION, PLANNED MIN · LOGGED MIN gone; COALEVELS-01: his sheet’s words and order — REGION, LOCATION, CATEGORY, ENTITY, TYPE, ITEMS, COA; TIMESHEET-04b: INSTAGRAM TAG after VENDOR, NOTES; TIMESHEET-01: START · END after DATE, WENT after VENDOR; TIME-03: PLANNED MIN · LOGGED MIN after STARS); the cells each one fact: DAY the full weekday, DATE the day, ENTITY the book’s word, COA the row’s whole code, CATEGORY the chart’s name, ACTUAL the amount alone, VARIANCE signed dollars or EMPTY, MATCH empty, UNDER / OVER the word or EMPTY', () => {
  // LEDGER-04 (Alex, 2026-10-20): SUB ACCOUNT NAME where DESCRIPTION stood (the stop's name IS the sub-account's) and DESCRIPTION where NOTES stood (the record's note). Moved, not loosened.
  // TIME-03 (Alex, 2026-10-26): Time is LIVE — PLANNED MIN · LOGGED MIN after STARS, nothing reordered; the summary adds up the hours; 4 · 8 · 13 → 5 · 7 · 13.
  assert.deepEqual(LEDGER_HEAD_WORDS, ['Day of Week', 'Start Date', 'Start Time', 'End Date', 'End Time', 'Recurrence', 'Frequency', 'Country', 'State / Province', 'City', 'Location Context', 'Entity', 'Category', 'Subcategory', 'Item / Service', 'Vendor', 'Vendor Instagram', 'Booking Platform', 'Platform Instagram', 'Access Type', 'Capacity', 'RSVP Deadline', 'Invitation Text', 'Attendance Status', 'Account Code', 'Budgeted Cost', 'Coverage Start', 'Coverage End', 'Coverage Days', 'Cost per Day', 'Actual Cost', 'Variance', 'Transaction Match', 'Budget Status', 'Description', 'Purpose', 'Reflection', 'Rating']); // VIA-01 (2026-11-30): thirty-two — BOOKED VIA · BOOKED VIA INSTAGRAM TAG after INSTAGRAM TAG · SHEET-03 (2026-11-29): thirty — COVERS FROM · COVERS TO · DAYS · DAILY COST after BUDGET · SHEET-02 (2026-11-29): twenty-six — START DATE · START TIME · END DATE · END TIME, RECURRING · FREQUENCY after LOCATION, PLANNED MIN · LOGGED MIN gone · TIMESHEET-01 (Alex, 2026-11-24): twenty-one — START · END after DATE, WENT after VENDOR, nothing else moved; eighteen until then · TIMESHEET-04b (2026-11-27): twenty-three — INSTAGRAM TAG after VENDOR, NOTES after DESCRIPTION, nothing else moved; twenty-one until then · COALEVELS-01 (2026-11-27): twenty-five, in his sheet's words and order — REGION after CITY, LOCATION after COUNTRY; CATEGORY · ENTITY · TYPE · ITEMS where ACCOUNT NAME · BOOK · SUB ACCOUNT NAME · DESCRIPTION stood; COA (was ACCOUNT) before BUDGET; NOTES last — twenty-three until then · PLANWHY-01 (2026-12-04): WHY after BOOKED VIA INSTAGRAM TAG — thirty-three // RECWHAT-01 (2026-12-05): WHAT after NOTES — thirty-four head words // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE after WHY — thirty-eight head words; thirty-four until then · SHEETWORDS-01 (2026-12-21): re-pointed — the thirty-eight new names, in the same order; the old capitals until then // SHEETGROUPS-01 (2026-12-21): re-pointed — the seven groups' order, the same thirty-eight; the old order until then
  assert.equal(LEDGER_HEAD_WORDS.length, 38); // VIA-01 (2026-11-30): thirty-two — BOOKED VIA and its tag after INSTAGRAM TAG; thirty until then · SHEET-03 (2026-11-29): thirty — a booking's four after BUDGET; twenty-six until then · SHEET-02 (2026-11-29): twenty-six — END DATE, RECURRING and FREQUENCY in, the minutes' two out; twenty-five until then · TIMESHEET-04b (2026-11-27): twenty-three — INSTAGRAM TAG after VENDOR, NOTES after DESCRIPTION; twenty-one until then · COALEVELS-01 (2026-11-27): twenty-five — REGION and LOCATION; twenty-three until then · PLANWHY-01 (2026-12-04): thirty-three — WHY after BOOKED VIA INSTAGRAM TAG; 32 until then // RECWHAT-01 (2026-12-05): thirty-four — WHAT after NOTES; 33 until then // HOST-03 (2026-12-18): thirty-eight — HOST · SPOTS · RSVP BY · INVITE after WHY; 34 until then
  assert.equal(new Set(LEDGER_HEAD_WORDS).size, 38, 'no head word twice'); // VIA-01 (2026-11-30): thirty-two — 30 until then · SHEET-03 (2026-11-29): thirty — 26 until then · SHEET-02 (2026-11-29): twenty-six — 25 until then · PLANWHY-01 (2026-12-04): thirty-three — 32 until then // RECWHAT-01 (2026-12-05): thirty-four — WHAT after NOTES; 33 until then // HOST-03 (2026-12-18): thirty-eight — 34 until then
  assert.deepEqual(MONEY_HEAD_WORDS, ['Budgeted Cost', 'Cost per Day', 'Actual Cost', 'Variance', 'Transaction Match'], 'the money columns, right-aligned'); // SHEET-03 (2026-11-29): DAILY COST is money, after BUDGET — the four until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(dayLongWords('2026-10-13'), 'Tuesday');
  assert.equal(dayLongWords('2026-10-11'), 'Sunday');
  assert.equal(dayLongWords('2026-10-17'), 'Saturday');
  const coffee = rowOf('r-coffee-13');
  assert.equal(bookCellWords(coffee), 'Personal');
  assert.equal(bookCellWords(rowOf('r-yoga-12')), '—', 'no line: the text blank, as the other text cells');
  assert.equal(accountCellWords(coffee), 'P-5100', 'the code with its letter — the ACCOUNT NAME is its own cell');
  assert.equal(accountNameCellWords(coffee), 'Meals');
  assert.equal(accountCellWords(rowOf('r-client-13')), 'B-6100');
  assert.equal(accountNameCellWords(rowOf('r-client-13')), 'Client meals');
  assert.equal(accountCellWords(rowOf('r-yoga-12')), '—');
  assert.equal(accountNameCellWords(rowOf('r-yoga-12')), '—');
  assert.equal(accountNameCellWords(ledgerOf(input({ accounts: [] })).rows.find((r) => r.id === 'r-coffee-13') as LedgerRow), '—', 'a code the chart has no name for: the name cell blank, the code still in its own cell');
  assert.equal(actualCellWords(coffee), '$8.98', 'the amount alone — no delta in the cell');
  assert.equal(actualCellWords(rowOf('r-stretch-13')), 'skipped');
  assert.equal(actualCellWords(rowOf('r-lunch-13')), '—');
  assert.equal(varianceCellWords(-102), '−$1.02', 'dollars with its sign, two decimals (formatCents: U+2212 for the minus)');
  assert.equal(varianceCellWords(200), '+$2.00');
  assert.equal(varianceCellWords(0), '$0.00');
  assert.equal(varianceCellWords(null), '—', 'LEDGER-02 amended: "—" when unknown — one marker on screen, never 0 (the CSV keeps its empty field)');
  assert.deepEqual([UNDER_WORDS, OVER_WORDS, EVEN_WORDS], ['under', 'over', 'even']);
  assert.equal(underOverWords(-102), 'under');
  assert.equal(underOverWords(200), 'over');
  assert.equal(underOverWords(0), 'even');
  assert.equal(underOverWords(null), '—', 'LEDGER-02 amended: "—" with VARIANCE');
  // LEDGER-03 (Alex, 2026-10-19): the MATCH note is gone — the coverage line (matchCoverageWords) replaced it; ledger03.test.ts pins it.
  assert.equal(matchCoverageWords(0, 25), 'Transaction Match totals none of the 25 rows — no row is linked to the books'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // The section: sixteen cells in the head's order, each printing its one fact; the money heads right-aligned; the MATCH note first under the table.
  const s = code(SECTION);
  const cells = [...s.matchAll(/data-ledger-cell="([a-z-]+)"/g)].map((m) => m[1]);
  // LEDGER-04 (Alex, 2026-10-20): the cells carry the column's name — sub-account-name prints row.description, description prints row.note.
  // TIME-03 (Alex, 2026-10-26): Time is LIVE — PLANNED MIN · LOGGED MIN after STARS, nothing reordered; the summary adds up the hours; 4 · 8 · 13 → 5 · 7 · 13.
  assert.deepEqual(cells, ['day', 'date', 'start', 'end-date', 'end', 'recurring', 'frequency', 'country', 'region', 'city', 'location', 'book', 'account-name', 'sub-account-name', 'description', 'vendor', 'instagram-tag', 'booked-via', 'booked-via-tag', 'host', 'spots', 'rsvp-by', 'invite', 'went', 'account', 'budget', 'covers-from', 'covers-to', 'days', 'daily-cost', 'actual', 'variance', 'match', 'under-over', 'what', 'why', 'notes', 'stars'], 'one cell per head word, in its order'); // VIA-01 (2026-11-30): booked-via and booked-via-tag after instagram-tag · SHEET-03 (2026-11-29): thirty cells — covers-from, covers-to, days and daily-cost after budget · SHEET-02 (2026-11-29): twenty-six cells — end-date after start, recurring and frequency after location; planned-minutes and logged-minutes gone · TIMESHEET-01 (Alex, 2026-11-24): start and end after date, went after vendor — eighteen cells until then · TIMESHEET-04b (2026-11-27): the instagram-tag cell after vendor's, the notes cell after description's — twenty-three cells · COALEVELS-01 (2026-11-27): twenty-five cells in the head's new order — region and location new; account-name, book, sub-account-name, description; the account before the budget; the notes last · PLANWHY-01 (2026-12-04): the why cell after booked-via-tag's // RECWHAT-01 (2026-12-05): the what cell after notes' — thirty-four cells // HOST-03 (2026-12-18): host, spots, rsvp-by and invite after why — thirty-eight cells; thirty-four until then // SHEETGROUPS-01 (2026-12-21): re-pointed — the cells in the seven groups' order, one per head word; the old order until then
  assert.equal(cells.length, LEDGER_HEAD_WORDS.length);
  assert.match(s, /data-ledger-cell="day" title=\{titleOf\(row, 'day'\)\}>\{questionOf\(row\) !== null && <button [^\n]*>✕<\/button>\}\{dayLongWords\(row\.day\)\}/, 'DAY the full weekday, after the row’s ✕'); // EDIT-01 (2026-11-28): every cell carries a title now — why it never opens, why it does not open here, or its own — and a cell he types its click and its box; EDIT-01 (2026-11-28) (PART 4): the DAY cell starts with the row's ✕ (none on a row with nothing to delete) — the weekday after it
  assert.match(s, /data-ledger-cell="date" title=\{titleOf\(row, 'date'\)\} onClick=\{\(e\) => clickCell\(e, row, 'date'\)\}>\{boxIn\(row, 'date'\) \?\? row\.day\}/, 'DATE the day alone — the weekday left the cell'); // EDIT-01 (2026-11-28): every cell carries a title now — why it never opens, why it does not open here, or its own — and a cell he types its click and its box; EDIT-02 (2026-11-28) (PART 1): the cell opens as its box — its click, and its box before what it prints
  assert.doesNotMatch(s, /dayShortWords/, 'no short weekday in any cell');
  assert.match(s, /data-ledger-cell="book" title=\{titleOf\(row, 'book'\)\} onClick=\{\(e\) => clickCell\(e, row, 'book'\)\}>\{boxIn\(row, 'book'\) \?\? <>\{row\.segments !== null && row\.segments\.entity !== null && <span className=\{CODE_CLASS\}>\{row\.segments\.entity\}<\/span>\}\{bookPill === null \? bookCellWords\(row\) : <span className=\{bookPill\} data-ledger-pill="book">\{bookCellWords\(row\)\}<\/span>\}<\/>\}/); // COALEVELS-01 (2026-11-27): the entity's letter before the pill, in the code's class, where the row's levels hold one. TIMESHEET-03 (Alex, 2026-11-24): the word in a pill toned by the book, bare when there is none — `data-ledger-cell="book" title=\{titleOf\(row, 'book'\)\}>{bookCellWords(row)}` until then; EDIT-01 (2026-11-28): every cell carries a title now — why it never opens, why it does not open here, or its own — and a cell he types its click and its box; EDIT-02 (2026-11-28) (PART 1): the cell opens as its box — its click, and its box before what it prints
  assert.match(s, /data-ledger-cell="account" title=\{titleOf\(row, 'account'\)\}>\{codeCellWords\(row\)\}/); // COALEVELS-01 (2026-11-27): the COA cell prints the row's WHOLE code (codeCellWords) — accountCellWords, the entity and the code alone, until then; EDIT-01 (2026-11-28): every cell carries a title now — why it never opens, why it does not open here, or its own — and a cell he types its click and its box
  assert.match(s, /data-ledger-cell="account-name" title=\{titleOf\(row, 'accountName'\)\} onClick=\{\(e\) => clickCell\(e, row, 'accountName'\)\}>\{boxIn\(row, 'accountName'\) \?\? <>\{row\.segments !== null && <span className=\{CODE_CLASS\}>\{row\.segments\.category\}<\/span>\}\{accountPill === null \? accountNameCellWords\(row\) : <span className=\{accountPill\} data-ledger-pill="account-name">\{accountNameCellWords\(row\)\}<\/span>\}<\/>\}/); // COALEVELS-01 (2026-11-27): the category's code before the pill, in the code's class, on every row that has a line. TIMESHEET-03 (Alex, 2026-11-24): the name in a pill toned by the account, bare when there is none — `data-ledger-cell="account-name">{accountNameCellWords(row)}` until then; EDIT-01 (2026-11-28): every cell carries a title now — why it never opens, why it does not open here, or its own — and a cell he types its click and its box
  assert.doesNotMatch(s, /CELL_WORDS\.coa\(row\)|data-ledger-cell="coa"/, 'the combined COA cell is gone');
  assert.match(s, /data-ledger-cell="actual" title=\{titleOf\(row, 'actual'\)\} onClick=\{\(e\) => clickCell\(e, row, 'actual'\)\}>\{boxIn\(row, 'actual'\) \?\? actualCellWords\(row\)\}/); // EDIT-01 (2026-11-28): every cell carries a title now — why it never opens, why it does not open here, or its own — and a cell he types its click and its box
  assert.match(s, /className=\{`\$\{money\} \$\{NOT_TYPED_TINT\} \$\{row\.varianceCents === null \? BLANK_CLASS : `font-semibold \$\{actualTone\(delta\.over\)\}`\}`\} data-ledger-cell="variance" title=\{titleOf\(row, 'variance'\)\}>\{varianceCellWords\(row\.varianceCents\)\}/, 'VARIANCE in the row’s tone, the blank class when null (amended)'); // TIMESHEET-03 (Alex, 2026-11-24): the cell carries the tint of the cells nobody types on a row — `${money} ${row.varianceCents === null ? …` until then; EDIT-01 (2026-11-28): every cell carries a title now — why it never opens, why it does not open here, or its own — and a cell he types its click and its box
  // LEDGER-03 (Alex, 2026-10-19): the MATCH cell prints the row's match (matchCellWords) — "—" with no link, as every cell was until then; ledger03.test.ts pins the cell.
  assert.match(s, /data-ledger-cell="match" title=\{titleOf\(row, 'match', matchCellTitle\(row\.match\) \?\? undefined\)\}>\n\s*<span data-ledger-match>\{matchCellWords\(row\.match\)\}<\/span>/, 'MATCH: the row’s match, "—" with no link (LEDGER-03)'); // EDIT-01 (2026-11-28): every cell carries a title now — why it never opens, why it does not open here, or its own — and a cell he types its click and its box
  assert.equal(matchCellWords(null), '—');
  assert.match(s, /data-ledger-cell="under-over" title=\{titleOf\(row, 'underOver'\)\}>\{underOverWords\(row\.varianceCents\)\}/); // EDIT-01 (2026-11-28): every cell carries a title now — why it never opens, why it does not open here, or its own — and a cell he types its click and its box
  // LEDGER-04 (Alex, 2026-10-20): one header per column (LEDGER_COLUMNS, its word by headWordOf), the money heads still right-aligned by the one list; the word is the sort button (ledger04.test.ts).
  // IDIOM-01 (Alex, 2026-10-24): the header is the shared DataTable's — a money head is right-aligned by the column's KIND; the ledger's money kinds are exactly MONEY_HEAD_WORDS' columns, pinned so the one list and the spec cannot drift.
  // PINS-01 (SHEETGROUPS-01, 2026-12-21): the match of DataTable.tsx's head cell, the money heads right-aligned by the kind — a file LEDGER-02 never changed — removed
  assert.deepEqual(LEDGER_TABLE.filter((c) => c.kind === 'money').map((c) => c.label), [...MONEY_HEAD_WORDS], 'the money kinds are the one list');
  // LEDGER-02 AMENDMENT (Alex, 2026-10-19): the coverage line comes first; the MATCH line is second (A2 pins the pair).
  // LEDGER-03 (Alex, 2026-10-19): the MATCH line is its coverage now, in the same place.
  // LEDGER-04 (Alex, 2026-10-20): both lines inside the notes toggle's open state — still adjacent, the coverage line first.
  assert.doesNotMatch(s, /data-ledger-said-variance>[^\n]*<\/p>\}\n\s*\{shown\.length > 0 && <p data-ledger-said-match>\{matchCoverageWords\(totals\.withMatch, shown\.length\)\}<\/p>\}/, 'no MATCH line and no coverage line under the table'); // SHEET-01 (2026-11-28): re-pointed to its absence — the notes and the summary under the table are gone
  assert.match(s, /<h2 className="text-sm font-bold text-brand-purple" data-ledger-title>\{LEDGER_TITLE_WORDS\}<\/h2>/); // COALEVELS-01 (2026-11-27): the title stands at the head of the controls row, one size down, named by its attribute — `text-lg` on a line of its own above the table until then
});

// ── R3 · THE TOTAL ROW ──────────────────────────────────────────────────────

test('R3 the TOTAL row: colSpan the columns before BUDGET; VARIANCE the two totals’ difference only when both are known; UNDER / OVER its sign; MATCH blank; nothing summed from a blank', () => {
  const t = ledgerTotals(ledger.rows);
  // LEDGER-02 AMENDMENT (Alex, 2026-10-19): the column's sum — not the two totals' difference (which would be 6598 − 7800 = −1202).
  assert.deepEqual([t.budgetCents, t.actualCents, t.varianceCents, t.withVariance], [7800, 6598, 598, 4], '$10 + $8 + $15 + $25 + $10 + $10 budgets; $8.98 + $30 + $12 + $5 + $10 actuals; −$1.02 + $5 + $2 + $0 over the 4 rows that carry both');
  assert.equal(underOverWords(t.varianceCents), 'over');
  assert.equal(varianceCellWords(t.varianceCents), '+$5.98');
  assert.equal(ledgerTotals([rowOf('r-yoga-12')]).varianceCents, null, 'an actual with no budget: null — the $5 is not a variance');
  assert.equal(ledgerTotals([rowOf('r-lunch-13')]).varianceCents, null, 'a budget with no actual: null');
  assert.equal(ledgerTotals([]).varianceCents, null);
  assert.equal(ledgerTotals([rowOf('r-coffee-11')]).varianceCents, 0, 'on plan: 0, "even"');
  // A shown set with one row lacking a budget: the VARIANCE total is the sum of the other rows' variances, NOT ACTUAL total − BUDGET total (amended).
  const mixed = ledgerTotals([rowOf('r-coffee-13'), rowOf('r-yoga-12')]);
  assert.deepEqual([mixed.budgetCents, mixed.actualCents, mixed.varianceCents, mixed.withVariance], [1000, 1398, -102, 1], 'the yoga’s $5 is in the ACTUAL total but not in the VARIANCE total — its row has no variance (1398 − 1000 = 398 is NOT the answer)');
  const s = code(SECTION);
  // TIME-03 (Alex, 2026-10-26): Time is LIVE — PLANNED MIN · LOGGED MIN after STARS, nothing reordered; the summary adds up the hours; 4 · 8 · 13 → 5 · 7 · 13. The span grows by two; the minutes are summed in the summary as hours, not in the TOTAL row.
  assert.match(s, /<th scope="row" colSpan=\{LEDGER_COLUMNS\.indexOf\('account'\)\} className=\{`\$\{cell\} text-left`\}>\{TOTAL_WORDS\}<\/th>/); // SHEET-02 (2026-11-29): the label spans every column before COA — the minutes' sums left the row (`indexOf('plannedMinutes')` until then) · COALEVELS-01 (2026-11-27): nineteen — REGION, LOCATION and ITEMS sit among the columns before BUDGET now, and the COA (`16 - dayFoldCount(period)` until then; a single day folds five). TIMEDAY-01 (Alex, 2026-11-24): the label spans the columns before BUDGET less the four a single day folds — fifteen on every other period, eleven on one day (ledger.ts dayFoldCount; timeday01.test.ts); `colSpan={15}` until then. TIMESHEET-01 (Alex, 2026-11-24): the label spans fifteen — START, END and WENT sit before BUDGET too; colSpan={12} until then · TIMESHEET-04b (2026-11-27): sixteen — INSTAGRAM TAG sits among the columns before BUDGET (`15 - dayFoldCount(period)` until then); SHEET-01 (2026-11-28): the label spans the columns before PLANNED MIN, worked out — nineteen less the fold until then
  assert.equal(LEDGER_HEAD_WORDS.indexOf('Budgeted Cost'), 25, 'BUDGET the twenty-sixth head'); // VIA-01 (2026-11-30): twenty-two — BOOKED VIA and its tag before it (20 until then) · SHEET-02 (2026-11-29): twenty — END DATE, RECURRING and FREQUENCY before it, the minutes' two gone (19 until then; the label spans to COA since SHEET-01, the twentieth now) · PLANWHY-01 (2026-12-04): twenty-three — WHY before it (22 until then) // HOST-03 (2026-12-18): twenty-seven — HOST · SPOTS · RSVP BY · INVITE before it (23, 'the twenty-fourth head', until then) · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETGROUPS-01 (2026-12-21): twenty-five — Experience's four after the Financials now; 27, 'the twenty-eighth head', until then
  inOrder(s, ['data-ledger-total>', 'data-ledger-total-budget>{budgetCellWords(total.cents)}', 'data-ledger-total-actual>{budgetCellWords(totals.actualCents)}</td>', "data-ledger-total-variance>{varianceCellWords(totals.varianceCents)}", 'data-ledger-total-match>{matchTotalWords(totals.matchCents)}</td>', 'data-ledger-total-under-over>{underOverWords(totals.varianceCents)}', '<td className={withGroupLine(\'what\', cell)} data-ledger-total-what />', '<td className={cell} data-ledger-total-notes />'], 'the TOTAL row’s cells, under their columns'); // LEDGER-04: the last cell is DESCRIPTION's · TIMESHEET-04b (2026-11-27): and one more after it, under NOTES · COALEVELS-01 (2026-11-27): the description's cell left the row — ITEMS stands before BUDGET, under the label's span; the one cell after the five is NOTES' · ROW-02 (2026-11-30) (PART 3): BUDGET by the booking rule (totalBudgetOf) — `totals.budgetCents` until then; the TOTAL row's own cells below — the line under it is a row of its own // RECWHAT-01 (2026-12-05): and one more after it, under WHAT // SHEETGROUPS-01 (2026-12-21): WHAT's blank, Experience's first with its group's line (withGroupLine), then WHY's, NOTES' and STARS' — NOTES' then WHAT's until then
  assert.match(s, /const varianceTone = \(cents: number \| null\): string => \(cents === null \? BLANK_CLASS : actualTone\(cents > 0\)\);/, 'the sign’s tone (amended)');
  const tfoot = s.slice(s.indexOf('<tfoot>'), s.indexOf('</tfoot>'));
  assert.equal((tfoot.slice(0, tfoot.indexOf('</tr>')).match(/<td\b/g) ?? []).length, 14, 'COA · BUDGET · COVERS FROM · COVERS TO · DAYS · DAILY COST · ACTUAL · VARIANCE · MATCH · UNDER / OVER · WHAT · WHY · NOTES · STARS — fourteen cells after the span (SHEETGROUPS-01 (2026-12-21); twelve since RECWHAT-01 (2026-12-05); eleven since SHEET-03 (2026-11-29); seven since SHEET-02 (2026-11-29); nine after sixteen since SHEET-01; six after nineteen since COALEVELS-01; seven after sixteen since TIMESHEET-04b; six after fifteen since TIMESHEET-01; twelve since TIME-03)'); // TIMESHEET-04b (2026-11-27): one more cell, under NOTES — six until then · COALEVELS-01 (2026-11-27): six again — the description's cell left the row; seven until then; SHEET-01 (2026-11-28): nine — PLANNED MIN and LOGGED MIN, each its sum, and COA's empty cell before the six; the label spans sixteen // RECWHAT-01 (2026-12-05): twelve — one more cell, under WHAT; eleven until then // SHEETGROUPS-01 (2026-12-21): fourteen — Experience's four close the row, WHY and STARS under the label until then; twelve until then
  assert.doesNotMatch(tfoot, /totals\.words|totals\.over/, 'no delta words and no recorded-rows tone in the TOTAL row (amended: one truth per row)');
});

// ── R4 · THE SUMMARY ────────────────────────────────────────────────────────

test('R4 the summary: ten groups (COALEVELS-01, 2026-11-27 — region, location and type joined the seven), the book’s — its chip reads Entity — last, after the category and the type; rows with no book under "no account"; the title says by entity; the math unchanged', () => {
  assert.deepEqual(GROUP_KEYS, ['day', 'week', 'month', 'city', 'region', 'country', 'location', 'coa', 'type', 'book']); // COALEVELS-01 (2026-11-27): ten — region after city, location after country, type after the category; seven until then
  assert.equal(GROUP_WORDS.book, 'Entity'); // COALEVELS-01 (2026-11-27): the chip says his sheet's word — 'Book' until then; the key keeps its name
  assert.equal(SUMMARY_TITLE_WORDS, 'over time, by place and by entity'); // COALEVELS-01 (2026-11-27): 'over time, by place and by book' until then
  assert.equal(NO_BOOK_GROUP_WORDS, 'no account');
  assert.equal(bookGroupWords(rowOf('r-yoga-12')), 'no account');
  assert.equal(bookGroupWords(rowOf('r-client-13')), 'Business');
  const byBook = ledgerSummary(ledger.rows, 'book');
  assert.deepEqual(byBook.map((g) => [g.key, g.label, g.days]), [['Business', 'Business', 1], ['no account', 'no account', 1], ['Personal', 'Personal', 3]], 'the words’ order (localeCompare, as the place and COA groups)');
  const personal = byBook[2];
  assert.deepEqual([personal.totals.budgetCents, personal.totals.actualCents, personal.totals.varianceCents, personal.totals.withVariance, personal.perDayCents], [5300, 3098, 98, 3, 1033], 'the same rule as every group (ledgerTotals): −$1.02 + $2 + $0 over the three Personal rows that carry both');
  assert.deepEqual([byBook[0].totals.budgetCents, byBook[0].totals.actualCents, byBook[0].totals.words], [2500, 3000, '▲ $5 over']);
  assert.deepEqual([byBook[1].totals.budgetCents, byBook[1].totals.actualCents, byBook[1].totals.varianceCents], [null, 500, null], 'no book, no budget — nothing summed from a blank');
  assert.deepEqual(SUMMARY_HEAD_WORDS, ['DAYS', 'BUDGET', 'ACTUAL', 'UNDER / OVER', 'ACTUAL PER RECORDED DAY', 'STARS', 'PLANNED HOURS', 'LOGGED HOURS'], 'the summary’s columns — TIME-03: PLANNED HOURS · LOGGED HOURS after STARS'); // TIME-03 (Alex, 2026-10-26): Time is LIVE — PLANNED MIN · LOGGED MIN after STARS, nothing reordered; the summary adds up the hours; 4 · 8 · 13 → 5 · 7 · 13.
  const rules = code(RULES);
  assert.match(rules, /by === 'book' \? bookGroupWords\(row\) : by === 'region' \? regionWords\(row\) : by === 'location' \? locationCellWords\(row\) : by === 'type' \? typeGroupWords\(row\) : CELL_WORDS\[by\]\(row\)/, 'the group key'); // COALEVELS-01 (2026-11-27): a row's key by region, by location and by type, each its own words — then the place's and the account's as they were
  const s = code(SECTION);
  assert.doesNotMatch(s, /\{GROUP_KEYS\.map\(\(g\) => \(/, 'no chips — the summary is gone'); // SHEET-01 (2026-11-28): re-pointed to its absence — the notes and the summary under the table are gone
  assert.doesNotMatch(s, /data-ledger-group-words>\{g\.totals\.words\}/, 'no group prints — the summary is gone'); // SHEET-01 (2026-11-28): re-pointed to its absence — the notes and the summary under the table are gone
});

// ── R5 · THE RENAME ─────────────────────────────────────────────────────────

test('R5 the rename: "Task ledger" (TIMESHEET-01: the title reads "Time sheet" now — nothing else renamed); the Time row’s why and customer say "the task ledger"; the two-lists law’s messages say so; every comment in the reach carries a dated LEDGER-02 note, the history lines their words', () => {
  assert.equal(LEDGER_TITLE_WORDS, 'Time sheet'); // TIMESHEET-01 (Alex, 2026-11-24): the title alone — 'Task ledger' until then; the files, the component, the route and the law's messages below keep their names
  const time = TOOL_REGISTRY.find((t) => t.name === 'Time')!;
  // LEDGER-02 AMENDMENT (Alex, 2026-10-19): "the task ledger of every stop … by city, account and book" — "every stop" kept, the book added.
  // HOME-01 (Alex, 2026-10-24, ruling C): the row's words are the tables' — "the task ledger" and "every stop" kept, the card's narration gone with the card (time02.test.ts pins the words).
  assert.equal(time.why, undefined); // TIME-03 (Alex, 2026-10-26): Time is LIVE — PLANNED MIN · LOGGED MIN after STARS, nothing reordered; the summary adds up the hours; 4 · 8 · 13 → 5 · 7 · 13. A LIVE row carries no why — the tables' line left with the status (time03.test.ts pins the row).
  // TIME-03 (Alex, 2026-10-26): the customer line gained the cost, the time against its plan and the hours — "every stop" kept; the why is gone, so "the task ledger" is the title's (LEDGER_TITLE_WORDS above) and the registry comment's.
  assert.equal(time.customer, 'You can see every stop you logged, day by day — what each cost — filter and export them; the day itself is entered on the home dashboard.'); // SHEET-02 (2026-11-29): the line names no minutes — "how long it took against its plan, and where the hours went over any period" until then · SHEET-01 (2026-11-28): the customer line names no journal answer — the journal tables are mounted nowhere
  assert.match(time.customer, /every stop/);
  assert.doesNotMatch(time.customer, /the ledger of every stop|city ledger/i);
  assert.match(comments(REGISTRY), /LEDGER-02 \(Alex, 2026-10-19\): THE CITY LEDGER IS THE TASK LEDGER/);
  const law = code(LAW);
  // JOURNAL-07 (Alex, 2026-10-24): the messages name the two journal tables too — the container is four; LEDGER-02's words stay inside them.
  // HOME-01 (Alex, 2026-10-24): the day card left the messages with the page — LEDGER-02's words stay inside them.
  assert.match(law, /the page is the table: the task ledger alone \(SHEET-01, 2026-11-28; the two journal tables until then — HOME-01 moved the day card to the dashboard; TIME-01; TIME-02; LEDGER-02 renamed it; JOURNAL-07 added the tables\)/); // SHEET-01 (2026-11-28): the message says the page is the table
  assert.match(law, /the page is the table: exactly the task ledger, nothing else \(SHEET-01, 2026-11-28; the two journal tables beside it until then — HOME-01; TIME-01; TIME-02 retired the content pipeline; LEDGER-02 renamed it; JOURNAL-07 added the tables\)/); // SHEET-01 (2026-11-28): the message says the page is the table
  assert.doesNotMatch(law, /city ledger/, 'no message of the law names the old name (the comments keep the history)');
  assert.match(comments(LAW), /LEDGER-02 \(Alex, 2026-10-19\): the city ledger is the TASK LEDGER — renamed; the mount is the same component/);
  assert.match(comments(LAW), /LEDGER-01 — the ruling \(Alex, 2026-10-16\): the city ledger is a fourth section, under Routines/, 'the history line keeps its words');
  assert.match(law, /const TIME_MOUNTS = \['<LedgerSection \/>'\];/, 'the mount unchanged; JOURNAL-07 (2026-10-24) added the two journal tables after it; HOME-01 (2026-10-24) moved the day card to the dashboard');  // SHEET-01 (2026-11-28): the page is the table — the ledger alone; the two journal tables after it until then
  for (const [file, note] of [
    [RULES, /LEDGER-02, Alex, 2026-10-19: renamed — it is a task ledger/],
    [SECTION, /LEDGER-02, Alex, 2026-10-19: renamed — it is a task ledger/],
    [READS, /the task ledger's one read \(LEDGER-01, Alex, 2026-10-16: the city ledger; LEDGER-02, Alex, 2026-10-19: renamed — it is a task ledger\)/],
    [EXPENSE_FORM, /"\+ expense" on the task ledger \(RETRO-01, Alex, 2026-10-16: the city ledger; LEDGER-02, Alex, 2026-10-19: renamed — it is a task ledger\)/],
    [DAY_WRITTEN, /"\+ expense" on the task ledger \(the city ledger until LEDGER-02, Alex,\s*\n\s*\* 2026-10-19, renamed it\)/],
    [TIME_PAGE, /then the task ledger\s*\n\s*\* \(ledger\/LedgerSection\.tsx — the record of the day's stops, LEDGER-01; the\s*\n\s*\* city ledger until LEDGER-02, Alex, 2026-10-19, renamed it\)/],
    [NAV, /\/time is the day card\s*\n\s*\/\/ and the task ledger \(the city ledger until LEDGER-02, 2026-10-19, renamed it\), and draws no strip/],
    [NAV, /\/time is the day card and the task ledger \(the city ledger\s*\n\s*\/\/ until LEDGER-02, 2026-10-19, renamed it\) and draws no strip/],
  ] as const) {
    assert.match(comments(file), note, `${file} carries the dated note`);
  }
  // The section prints the rules file's title — no sentence of its own.
  assert.doesNotMatch(code(SECTION), /City ledger|Task ledger/, 'the title is LEDGER_TITLE_WORDS, not typed in the section');
});

// ── R6 · THE CSV ────────────────────────────────────────────────────────────

test('R6 ledgerCsv: the thirty head words (SHEET-03 (2026-11-29); twenty-six since SHEET-02 (2026-11-29); twenty-five since COALEVELS-01; twenty-three since TIMESHEET-04b; twenty-one since TIMESHEET-01; eighteen since TIME-03), one line per row in table order, RFC 4180 minimal quoting with doubled quotes, money as dollars with two decimals, null an EMPTY field, stars a number, dates YYYY-MM-DD, CRLF on every line, no BOM', () => {
  const csv = ledgerCsv(ledger.rows);
  const lines = csv.split('\r\n');
  assert.equal(lines[lines.length - 1], '', 'the last line ends CRLF too');
  lines.pop();
  assert.equal(lines.length, ledger.rows.length + 1, 'the header and one line per row');
  // LEDGER-04 (Alex, 2026-10-20): the header follows the heads — SUB ACCOUNT NAME and DESCRIPTION; the fields under them are as they were (row.description, row.note).
  // TIME-03 (Alex, 2026-10-26): Time is LIVE — PLANNED MIN · LOGGED MIN after STARS, nothing reordered; the summary adds up the hours; 4 · 8 · 13 → 5 · 7 · 13. Two bare fields after STARS; empty here (no fixture states minutes — time03.test.ts does).
  assert.equal(lines[0], 'Day of Week,Start Date,Start Time,End Date,End Time,Recurrence,Frequency,Country,State / Province,City,Location Context,Entity,Category,Subcategory,Item / Service,Vendor,Vendor Instagram,Booking Platform,Platform Instagram,Access Type,Capacity,RSVP Deadline,Invitation Text,Attendance Status,Account Code,Budgeted Cost,Coverage Start,Coverage End,Coverage Days,Cost per Day,Actual Cost,Variance,Transaction Match,Budget Status,Description,Purpose,Reflection,Rating'); // VIA-01 (2026-11-30): the thirty-two heads — BOOKED VIA · BOOKED VIA INSTAGRAM TAG after INSTAGRAM TAG, two empty fields on a row booked direct · SHEET-03 (2026-11-29): the thirty heads — COVERS FROM · COVERS TO · DAYS · DAILY COST after BUDGET, four empty fields on a row that covers no days · SHEET-02 (2026-11-29): the twenty-six heads — END DATE after START TIME, RECURRING · FREQUENCY after LOCATION, no PLANNED MIN · LOGGED MIN · TIMESHEET-01 (Alex, 2026-11-24): three fields more in each line — START and END after DATE (END empty: no fixture here states minutes), WENT after VENDOR; the other eighteen as they were · TIMESHEET-04b (2026-11-27): the header gains INSTAGRAM TAG after VENDOR and NOTES at its end; every line below an empty field after VENDOR and one at its end — no vendor of this fixture holds a tag, no record notes · COALEVELS-01 (2026-11-27): the header is the twenty-five head words · PLANWHY-01 (2026-12-04): thirty-three fields — WHY after BOOKED VIA INSTAGRAM TAG, an empty field with none said // RECWHAT-01 (2026-12-05): the CSV's thirty-fourth head word — WHAT after NOTES // HOST-03 (2026-12-18): the thirty-eight heads — HOST · SPOTS · RSVP BY · INVITE after WHY; thirty-four until then · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETGROUPS-01 (2026-12-21): re-pointed — the line in the seven groups' order, the same fields; the old order until then
  assert.equal(lines[0], LEDGER_HEAD_WORDS.join(','), 'the head words, none needing quotes');
  assert.deepEqual(lines.slice(1), [ // RECWHAT-01 (2026-12-05): each line below gained one empty field at its end — WHAT, after NOTES; no record of this fixture holds a what
    'Tuesday,2026-10-13,06:30,2026-10-13,,recurring,daily · —,,,,,Personal,Meals,Stretch,rain,,,,,,,,,skipped,P-5100,8.00,2026-10-13,2026-10-13,1,8.00,,,,,,,,', // RECUR-03 (2026-12-02), this line and each recurring line below it: a recurring row covers its own day — COVERS FROM and COVERS TO its date, DAYS 1, DAILY COST its BUDGET (four empty fields until then) · VIA-01 (2026-11-30): two empty fields after INSTAGRAM TAG — booked direct · SHEET-02 (2026-11-29): this line and each below it — END DATE the row's day after START TIME; RECURRING and FREQUENCY after LOCATION, the plan's words where the row has a line ("daily · —": Expenses' own words for these rules, which carry no BYSECOND=0), empty where it has none (Yoga); no minutes after STARS · COALEVELS-01 (2026-11-27): this line and each below it — the fields follow the columns' new order: an empty REGION after CITY and an empty LOCATION after COUNTRY (no place of this fixture names a region, no routine says a Location); CATEGORY · ENTITY · TYPE · ITEMS; the COA before BUDGET; NOTES last // ROWPLACE-01 (2026-11-30): the morning names no place — its CITY and COUNTRY the trip's until then // PLANWHY-01 (2026-12-04): thirty-three fields — WHY after BOOKED VIA INSTAGRAM TAG, an empty field with none said // HOST-03 (2026-12-18): thirty-eight fields — HOST · SPOTS · RSVP BY · INVITE after WHY, four empty fields: no row of this fixture hosts an event // SHEETGROUPS-01 (2026-12-21): re-pointed — the line in the seven groups' order, the same fields; the old order until then
    'Tuesday,2026-10-13,07:30,2026-10-13,,recurring,daily · —,,,,,Personal,Meals,Coffee,"khao soi, ""the good one""",Luka Café,,,,,,,,went,P-5100,10.00,2026-10-13,2026-10-13,1,10.00,8.98,-1.02,,under,,,,4', // ROWPLACE-01 (2026-11-30): the morning names no place — its CITY and COUNTRY the trip's until then · PLANWHY-01 (2026-12-04): thirty-three fields — WHY after BOOKED VIA INSTAGRAM TAG, an empty field with none said // HOST-03 (2026-12-18): thirty-eight fields — HOST · SPOTS · RSVP BY · INVITE after WHY, four empty fields: no row of this fixture hosts an event // SHEETGROUPS-01 (2026-12-21): re-pointed — the line in the seven groups' order, the same fields; the old order until then
    'Tuesday,2026-10-13,12:00,2026-10-13,,recurring,daily · —,,,,,Personal,,Lunch,,,,,,,,,,went,P-5200,15.00,2026-10-13,2026-10-13,1,15.00,,,,,,,,3', // ROWPLACE-01 (2026-11-30): the morning names no place — its CITY and COUNTRY the trip's until then · PLANWHY-01 (2026-12-04): thirty-three fields — WHY after BOOKED VIA INSTAGRAM TAG, an empty field with none said // HOST-03 (2026-12-18): thirty-eight fields — HOST · SPOTS · RSVP BY · INVITE after WHY, four empty fields: no row of this fixture hosts an event // SHEETGROUPS-01 (2026-12-21): re-pointed — the line in the seven groups' order, the same fields; the old order until then
    'Tuesday,2026-10-13,12:30,2026-10-13,,recurring,daily · —,Thailand 🇹🇭,,Chiang Mai,,Business,Client meals,Client lunch,,,,,,,,,,went,B-6100,25.00,2026-10-13,2026-10-13,1,25.00,30.00,5.00,,over,,,,5', // PLANWHY-01 (2026-12-04): thirty-three fields — WHY after BOOKED VIA INSTAGRAM TAG, an empty field with none said // HOST-03 (2026-12-18): thirty-eight fields — HOST · SPOTS · RSVP BY · INVITE after WHY, four empty fields: no row of this fixture hosts an event // SHEETGROUPS-01 (2026-12-21): re-pointed — the line in the seven groups' order, the same fields; the old order until then
    'Monday,2026-10-12,07:30,2026-10-12,,recurring,daily · —,,,,,Personal,Meals,Coffee,latte,Luka Café,,,,,,,,went,P-5100,10.00,2026-10-12,2026-10-12,1,10.00,12.00,2.00,,over,,,,5', // PLANWHY-01 (2026-12-04): thirty-three fields — WHY after BOOKED VIA INSTAGRAM TAG, an empty field with none said // HOST-03 (2026-12-18): thirty-eight fields — HOST · SPOTS · RSVP BY · INVITE after WHY, four empty fields: no row of this fixture hosts an event // SHEETGROUPS-01 (2026-12-21): re-pointed — the line in the seven groups' order, the same fields; the old order until then
    'Monday,2026-10-12,17:00,2026-10-12,,,,,,,,,,Yoga,,,,,,,,,,went,,,,,,,5.00,,,,,,,2', // PLANWHY-01 (2026-12-04): thirty-three fields — WHY after BOOKED VIA INSTAGRAM TAG, an empty field with none said // HOST-03 (2026-12-18): thirty-eight fields — HOST · SPOTS · RSVP BY · INVITE after WHY, four empty fields: no row of this fixture hosts an event // SHEETGROUPS-01 (2026-12-21): re-pointed — the line in the seven groups' order, the same fields; the old order until then
    'Sunday,2026-10-11,07:30,2026-10-11,,recurring,daily · —,,,,,Personal,Meals,Coffee,,Luka Café,,,,,,,,went,P-5100,10.00,2026-10-11,2026-10-11,1,10.00,10.00,0.00,,even,,,,', // PLANWHY-01 (2026-12-04): thirty-three fields — WHY after BOOKED VIA INSTAGRAM TAG, an empty field with none said // HOST-03 (2026-12-18): thirty-eight fields — HOST · SPOTS · RSVP BY · INVITE after WHY, four empty fields: no row of this fixture hosts an event // SHEETGROUPS-01 (2026-12-21): re-pointed — the line in the seven groups' order, the same fields; the old order until then
  ], 'each field the table’s fact: the weekday, the day, the place (empty with no stay), the book, the code and the name, the stars as a number, the money, Transaction Match empty, the sign, the note'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.doesNotMatch(csv, /(^|[^\r])\n/, 'no bare LF');
  assert.doesNotMatch(csv.split(' · —,').join(' · ,'), /—/, 'no "—" in the file — a null is an empty field'); // SHEET-02 (2026-11-29): the one "—" in the file stands after FREQUENCY's " · " — the Expenses table's own words for days daysWords cannot read (these fixture rules carry no BYSECOND=0), never a null; `assert.doesNotMatch(csv, /—/, …)` until then
  assert.doesNotMatch(csv, /−/, 'an ASCII minus in money');
  assert.notEqual(csv.charCodeAt(0), 0xfeff, 'no BOM');
  assert.ok(csv.startsWith('Day of Week,')); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // The comma and the quotes in a NOTES value survive: the field is quoted, its quotes doubled — read back, it is the note.
  // COALEVELS-01 (2026-11-27): the quoted field — ITEMS, the description — stands after the TYPE now, mid-line, before the VENDOR; the quoted field itself is as it was. TIMESHEET-04b (2026-11-27): DESCRIPTION is the field before the last now — the line ends with the empty NOTES field after it; the quoted field itself is as it was.
  assert.ok(lines[2].includes(',Coffee,"khao soi, ""the good one""",Luka Café,'), 'the quoted ITEMS field, between the TYPE and the VENDOR');
  const quoted = lines[2].slice(lines[2].indexOf('"khao'), lines[2].indexOf(',Luka Café'));
  assert.equal(quoted, '"khao soi, ""the good one"""');
  assert.equal(quoted.slice(1, -1).replace(/""/g, '"'), 'khao soi, "the good one"');
  // A CR or an LF in a field is quoted too; a bare field is written bare.
  const cr = ledgerCsv([{ ...rowOf('r-coffee-11'), note: 'line one\r\nline two', description: 'plain' }]).split('\r\n');
  assert.equal(cr[1], 'Sunday,2026-10-11,07:30,2026-10-11,,recurring,daily · —,,,,,Personal,Meals,plain,"line one'); // SHEET-02 (2026-11-29): the quoted ITEMS field is the fifteenth — END DATE, RECURRING and FREQUENCY before it · COALEVELS-01 (2026-11-27): the line is cut inside its quoted ITEMS field, the twelfth — the fields before it in the columns' new order ('…,even,"line one', the field before the last, until then) · TIME-03: the two empty minutes fields. TIMESHEET-01: START, an empty END, WENT · TIMESHEET-04b (2026-11-27): an empty INSTAGRAM TAG after VENDOR // SHEETGROUPS-01 (2026-12-21): re-pointed — the line in the seven groups' order, the same fields; the old order until then
  assert.equal(cr[2], 'line two",Luka Café,,,,,,,,went,P-5100,10.00,2026-10-11,2026-10-11,1,10.00,10.00,0.00,,even,,,,'); // RECUR-03 (2026-12-02): a recurring row covers its own day — its date twice, 1 and its BUDGET (four empty fields until then) · VIA-01 (2026-11-30): BOOKED VIA and its tag, two empty fields after INSTAGRAM TAG · SHEET-03 (2026-11-29): four empty fields after BUDGET — a row that covers no days · SHEET-02 (2026-11-29): no minutes' two empty fields after STARS · COALEVELS-01 (2026-11-27): the quoted field closes, then the rest of the line — the VENDOR to the empty NOTES · TIMESHEET-04b (2026-11-27): the quoted field closes, then the empty NOTES field ('line two"' until then) · PLANWHY-01 (2026-12-04): WHY, one empty field more after BOOKED VIA INSTAGRAM TAG's // RECWHAT-01 (2026-12-05): then the empty WHAT — one field more at the line's end // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE, four empty fields more before WENT // SHEETGROUPS-01 (2026-12-21): re-pointed — the line in the seven groups' order, the same fields; the old order until then
  assert.equal(ledgerCsv([]), `${LEDGER_HEAD_WORDS.join(',')}\r\n`, 'no rows: the header alone');
  assert.equal(ledgerCsvFileName('2026-10-01', '2026-10-31'), 'time-sheet_2026-10-01_2026-10-31.csv'); // TIMESHEET-01 (Alex, 2026-11-24): the file is named for the sheet — 'task-ledger_2026-10-01_2026-10-31.csv' until then
  assert.equal(CSV_DOWNLOAD_WORDS, 'download CSV');
  assert.equal(CSV_NO_ROWS_WORDS, 'no row shown — nothing to download');
  // Pure: the CSV block of the rules file knows no React, no DOM, no Blob.
  const rules = code(RULES);
  const block = rules.slice(rules.indexOf('export const dayLongWords'), rules.indexOf('export const EXPENSE_FIELDS'));
  assert.doesNotMatch(block, /document\.|window\.|Blob|createObjectURL|from 'react'/, 'pure');
  // IDIOM-01 (Alex, 2026-10-24): the quoting and the CRLF lines are src/lib/table/csv.ts's (csvField, csvText) — the same text, moved; pure there too.
  const csvRules = code(CSV);
  assert.doesNotMatch(csvRules, /document\.|window\.|Blob|createObjectURL|from 'react'/, 'pure');
  assert.match(csvRules, /export const csvField = \(text: string\): string => \(\/\[",\\r\\n\]\/\.test\(text\) \? `"\$\{text\.replace\(\/"\/g, '""'\)\}"` : text\);/, 'minimal quoting: a comma, a quote, a CR or an LF');
  assert.match(csvRules, /return `\$\{lines\.join\('\\r\\n'\)\}\\r\\n`;/, 'CRLF, the last line too');
  // The section: one button beside the period controls, the rows SHOWN, a Blob and an object URL, the file named by the period, the URL revoked; disabled with the reason when no row is shown.
  const s = code(SECTION);
  // LEDGER-04 (Alex, 2026-10-20): "clear filters" sits beside the CSV button (shown while a filter is on); the three dropdowns that followed are gone.
  // IDIOM-01 (Alex, 2026-10-24): the controls row is the shared DataTable's — the section hands it its period controls (controls), its no-first lines
  // (trailing) and the file's name (csv) — SHEET-04 (2026-11-30): the controls are the span's words alone now, and the trailing holds no no-first line; the button, "clear filters" and the reason follow the controls there, in the order they always had.
  const t = code(TABLE);
  inOrder(s, ['controls={(', 'data-ledger-period-words>{periodWords(span)}</span>}', 'trailing={('], 'the span’s words end the controls the section hands over'); // SHEET-04 (2026-11-30): over the answer's span (`periodWords(period)`; and 'the no-first lines follow the CSV') until then
  inOrder(t, ['{controls}', '<button type="button" className={chipClass} disabled={csv === null} title={csv === null ? CSV_NO_ROWS_WORDS : undefined} onClick={() => csv !== null && downloadCsv(csv.name)} {...dataAttr(name, \'csv\')}>{CSV_DOWNLOAD_WORDS}</button>', '{anyFilterOn(columns, filters) && <button type="button" className={chipClass} onClick={() => onFilters(noFilters)} {...dataAttr(name, \'clear-filters\')}>{CLEAR_FILTERS_WORDS}</button>}', "{loaded && shown.length === 0 && <span className=\"text-text-faint\" {...dataAttr(name, 'csv-why')}>{CSV_NO_ROWS_WORDS}</span>}", '{trailing}'], 'the button after the caller’s controls, then clear filters, then the reason');
  assert.match(s, /const csvPeriod: Period \| null = shown\.length > 0 \? span : null;/, 'nothing to download until a row is shown'); // SHEET-04 (2026-11-30): the span read is the answer's own from and to — `answer !== null && answer.read.ok && shown.length > 0 ? answer.period : null` until then
  assert.match(s, /const csv = csvPeriod === null \? null : \{ name: ledgerCsvFileName\(csvPeriod\.from, csvPeriod\.to\) \};/, 'the file named by the period read');
  assert.match(t, /const downloadCsv = \(fileName: string\): void => \{\n\s*const url = URL\.createObjectURL\(new Blob\(\[tableCsv\(columns, shown\)\], \{ type: 'text\/csv;charset=utf-8;' \}\)\);\n\s*const a = document\.createElement\('a'\);\n\s*a\.href = url;\n\s*a\.download = fileName;\n\s*a\.click\(\);\n\s*URL\.revokeObjectURL\(url\);\n\s*\};/, 'the rows shown, the GeneralLedger shape, the URL revoked');
  assert.equal((t.match(/dataAttr\(name, 'csv'\)/g) ?? []).length, 1, 'one button');
  assert.equal((s.match(/csv=\{csv\}/g) ?? []).length, 1, 'one name handed over');
  assert.match(code('src/components/dashboard/GeneralLedger.tsx'), /const blob = new Blob\(\[csv\], \{ type: 'text\/csv;charset=utf-8;' \}\);\n\s*const url = URL\.createObjectURL\(blob\);/, 'the precedent');
});

// ── R7 · NOTHING ELSE ───────────────────────────────────────────────────────

test('R7 nothing else: the route still answers ledgerOf’s rows whole; the said block, the filters and the period controls are as LEDGER-01 left them; the section fetches nothing itself', () => {
  // READS-01b (Alex, 2026-11-07): the route's body is src/lib/operations/ledgerAnswer.ts taskLedgerAnswerOf — ledgerOf is called there; neither file holds code for the two fields.
  const answer = code('src/lib/operations/ledgerAnswer.ts');
  assert.match(answer, /ledgerOf\(/, 'the answer function answers the rule’s rows — the two fields ride the payload without a route change');
  for (const f of ['src/app/api/operations/ledger/route.ts', 'src/lib/operations/ledgerAnswer.ts']) assert.doesNotMatch(code(f), /varianceCents|bookWordOf|BOOK_WORDS/, `${f}: no route code for the two fields`);
  const s = code(SECTION);
  // LEDGER-04 (Alex, 2026-10-20): the same lines, in the same order, inside the notes toggle; the rows shown are filtered by every column then sorted.
  for (const gone of ['data-ledger-notes-toggle', 'data-ledger-said-match', 'data-ledger-said-no-line', 'data-ledger-said-no-stay', 'data-ledger-said-unplaced', 'data-ledger-said-not-recorded', 'data-ledger-said-left-out', 'data-ledger-said-not-placed', 'data-ledger-said-today-rule', 'data-ledger-said-every-book']) assert.equal(s.includes(gone), false, `${gone} — nothing is said under the table`); // SHEET-01 (2026-11-28): re-pointed to its absence — the notes and the summary under the table are gone
  assert.match(s, /const shown = sortRows\(applyColumnFilters\(rows, filters\), sort\);\n\s*const totals = ledgerTotals\(shown\);\n/); // SHEET-01 (2026-11-28): the totals follow the rows shown; the summary's groups are gone (no ledgerSummary, no `by`)
  assert.doesNotMatch(s, /\bfetch\s*\(|\/api\/|localStorage|sessionStorage|document\.cookie/, 'no fetch of its own, nothing stored');
  assert.match(s, /<ExpenseOpen open=\{adding\}[\s\S]*first=\{adding \? <ExpenseRow onWritten=|first=\{adding \? <ExpenseRow onWritten=[\s\S]*<ExpenseOpen open=\{adding\}/, 'the "+ expense" chip and its blank row stand'); // SHEET-01 (2026-11-28): "+ expense" is the sheet's blank row (ExpenseForm.tsx ExpenseRow)
});

// ── THE AMENDMENT (Alex, 2026-10-19): one marker, one truth, "every stop" ───

test('A1 one marker: on screen every null cell prints "—" — VARIANCE, MATCH and UNDER / OVER as BOOK, ACCOUNT, ACCOUNT NAME, BUDGET and ACTUAL; the CSV keeps an empty field for each, through its own path', () => {
  const yoga = rowOf('r-yoga-12');
  assert.deepEqual([bookCellWords(yoga), accountCellWords(yoga), accountNameCellWords(yoga), varianceCellWords(yoga.varianceCents), matchCellWords(yoga.match), underOverWords(yoga.varianceCents)], ['—', '—', '—', '—', '—', '—'], 'the one marker, six cells of a row with no line (LEDGER-03: the MATCH cell through matchCellWords, no link)');
  assert.equal(varianceCellWords(null), '—');
  assert.equal(underOverWords(null), '—');
  assert.equal(matchCellWords(null), '—'); // LEDGER-03: no link is "—"
  // The CSV of the same row: empty fields where the screen prints "—".
  const line = ledgerCsv([yoga]).split('\r\n')[1];
  assert.equal(line, 'Monday,2026-10-12,17:00,2026-10-12,,,,,,,,,,Yoga,,,,,,,,,,went,,,,,,,5.00,,,,,,,2', 'END TIME · RECURRING · FREQUENCY · ENTITY · COA · CATEGORY · BUDGET · COVERS FROM · COVERS TO · DAYS · DAILY COST · VARIANCE · MATCH · UNDER / OVER each an empty field'); // VIA-01 (2026-11-30): BOOKED VIA and its tag, two empty fields after INSTAGRAM TAG · SHEET-02 (2026-11-29): END DATE its day; RECURRING and FREQUENCY empty (no plan line); no minutes' two fields · TIME-03: the two minutes fields, empty. TIMESHEET-01: START 17:00, END empty, WENT went · TIMESHEET-04b (2026-11-27): INSTAGRAM TAG and NOTES each an empty field too · COALEVELS-01 (2026-11-27): the line's fields follow the columns' new order — an empty REGION after CITY and an empty LOCATION after COUNTRY (no place of this fixture names a region, no routine says a Location); CATEGORY · ENTITY · TYPE · ITEMS; the COA before BUDGET; NOTES last · PLANWHY-01 (2026-12-04): thirty-three fields — WHY after BOOKED VIA INSTAGRAM TAG, an empty field with none said // RECWHAT-01 (2026-12-05): WHAT an empty field too, the line's last // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE, four empty fields after WHY's — the row hosts no event // SHEETGROUPS-01 (2026-12-21): re-pointed — the line in the seven groups' order, the same fields; the old order until then
  assert.doesNotMatch(ledgerCsv(ledger.rows).split(' · —,').join(' · ,'), /—/, 'no "—" anywhere in the file'); // SHEET-02 (2026-11-29): but inside FREQUENCY's words — the Expenses table's own "—" for a rule whose days daysWords cannot read — never a null; the whole file until then
  // The sign rule is one function the screen and the CSV both call; the CSV calls it directly, never a screen helper.
  assert.deepEqual([varianceSignWords(-1), varianceSignWords(1), varianceSignWords(0)], ['under', 'over', 'even']);
  const rules = code(RULES);
  assert.match(rules, /export const underOverWords = \(varianceCents: number \| null\): string => \(varianceCents === null \? BLANK : varianceSignWords\(varianceCents\)\);/);
  assert.match(rules, /export const varianceCellWords = \(cents: number \| null\): string => \(cents === null \? BLANK : /);
  assert.match(rules, /export const matchCellWords = \(match: LedgerMatch \| null\): string => planDollars\(readableMatchCents\(match\)\);/, 'LEDGER-03: the MATCH cell through the one dollars rule — null is "—"');
  // IDIOM-01 (Alex, 2026-10-24): the CSV's fields are LEDGER_CSV — one reader per column, the same sixteen expressions ledgerCsv listed; ledgerCsv is the idiom's tableCsv over the spec. The block pinned is LEDGER_CSV.
  const block = rules.slice(rules.indexOf('export const LEDGER_CSV'), rules.indexOf('export const LEDGER_TABLE'));
  assert.match(block, /row\.varianceCents === null \? '' : varianceSignWords\(row\.varianceCents\),/, 'the CSV’s own null path for the sign');
  assert.doesNotMatch(block, /underOverWords|varianceCellWords|bookCellWords|accountCellWords|accountNameCellWords|budgetCellWords|actualCellWords|BLANK/, 'the CSV never calls a screen helper');
  // The section: the blank class on each of the three when null; the MATCH cell prints the one marker in every row and in the TOTAL row.
  const s = code(SECTION);
  assert.match(s, /row\.varianceCents === null \? BLANK_CLASS : `font-semibold \$\{actualTone\(delta\.over\)\}`\}`\} data-ledger-cell="variance"/);
  assert.match(s, /row\.varianceCents === null \? BLANK_CLASS : actualTone\(delta\.over\)\}`\} data-ledger-cell="under-over"/);
  // LEDGER-03 (Alex, 2026-10-19): the MATCH cell and the MATCH total print their match through matchCellWords / matchTotalWords — "—" when nothing is linked.
  assert.equal((s.match(/\{matchCellWords\(row\.match\)\}/g) ?? []).length, 1, 'the MATCH cell');
  assert.equal((s.match(/\{matchTotalWords\(totals\.matchCents\)\}/g) ?? []).length, 1, 'the MATCH total');
  assert.doesNotMatch(s, /data-ledger-cell="match" \/>|data-ledger-total-match \/>/, 'no empty MATCH cell');
});

test('A2 one truth: the VARIANCE total is the column’s sum over the rows that carry both; the TOTAL row’s ACTUAL tone and UNDER / OVER follow its sign; over and words stay for the summary; the coverage is said under the table', () => {
  const t = ledgerTotals(ledger.rows);
  assert.deepEqual([t.varianceCents, t.withVariance], [598, 4], 'Σ over the 4 of 7 rows: −102 + 500 + 200 + 0');
  assert.equal(t.varianceCents, ledger.rows.map((r) => r.varianceCents).filter((v): v is number => v !== null).reduce((sum, v) => sum + v, 0), 'the column’s sum, exactly');
  assert.notEqual(t.varianceCents, (t.actualCents as number) - (t.budgetCents as number), 'NOT the two totals’ difference (−1202)');
  assert.deepEqual([t.over, t.words], [true, '▲ $10.98 over'], 'the recorded-rows comparison stays as fields: $65.98 against the $55 budgeted on the rows that carry an actual (the yoga row has none) — a different figure from the column’s sum, which is why the TOTAL row prints only the one');
  // One row lacking a budget: the sum of the others, not ACTUAL − BUDGET; the recorded-rows words can disagree with the sign and the TOTAL row no longer prints them.
  const mixed = ledgerTotals([rowOf('r-coffee-13'), rowOf('r-yoga-12')]);
  assert.deepEqual([mixed.varianceCents, mixed.withVariance, mixed.over, mixed.words], [-102, 1, true, '▲ $3.98 over'], 'the VARIANCE total says under (−$1.02) while the recorded-rows words say over — the row prints the one truth');
  assert.equal(underOverWords(mixed.varianceCents), 'under');
  const none = ledgerTotals([rowOf('r-yoga-12'), rowOf('r-lunch-13')]);
  assert.deepEqual([none.budgetCents, none.actualCents, none.varianceCents, none.withVariance], [1500, 500, null, 0], 'a budget total and an actual total, but no row carries both: the VARIANCE total is null — "—", never 500 − 1500');
  assert.equal(varianceCellWords(none.varianceCents), '—');
  assert.equal(underOverWords(none.varianceCents), '—');
  // The coverage words.
  assert.equal(varianceCoverageWords(4, 7), 'Variance totals the 4 of 7 rows that carry both a budget and an actual'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(varianceCoverageWords(7, 7), 'Variance totals all 7 rows'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(varianceCoverageWords(1, 1), 'Variance totals all 1 row'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(varianceCoverageWords(0, 2), 'Variance totals none of the 2 rows — no row carries both a budget and an actual'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(varianceCoverageWords(0, 1), 'Variance totals none of the 1 row — no row carries both a budget and an actual'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.throws(() => varianceCoverageWords(3, 2), /3 of 2 rows is no coverage/);
  assert.throws(() => varianceCoverageWords(-1, 2), /is no coverage/);
  // The section: the Actual Cost total toned by the variance's sign (not totals.over), the Variance and UNDER / OVER totals by the same; the coverage line first under the table, only while rows are shown. // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  const s = code(SECTION);
  assert.match(s, /data-ledger-total-actual>\{budgetCellWords\(totals\.actualCents\)\}<\/td>/);
  assert.match(s, /className=\{`\$\{money\} \$\{totals\.actualCents === null \? BLANK_CLASS : totals\.varianceCents === null \? '' : varianceTone\(totals\.varianceCents\)\}`\} data-ledger-total-actual/, 'the ACTUAL total’s tone is the variance’s sign; no tone while the variance is unknown');
  assert.match(s, /className=\{`\$\{money\} \$\{varianceTone\(totals\.varianceCents\)\}`\} data-ledger-total-variance>\{varianceCellWords\(totals\.varianceCents\)\}/);
  assert.match(s, /className=\{`\$\{cell\} whitespace-nowrap \$\{varianceTone\(totals\.varianceCents\)\}`\} data-ledger-total-under-over>\{underOverWords\(totals\.varianceCents\)\}/);
  const tfoot = s.slice(s.indexOf('<tfoot>'), s.indexOf('</tfoot>'));
  assert.doesNotMatch(tfoot, /totals\.over|totals\.words|delta\b/, 'nothing in the TOTAL row from the recorded-rows comparison');
  assert.doesNotMatch(s, /data-ledger-group-actual>\{budgetCellWords\(g\.totals\.actualCents\)\}/, 'the summary is gone'); // SHEET-01 (2026-11-28): re-pointed to its absence — the notes and the summary under the table are gone
  assert.doesNotMatch(s, /actualTone\(g\.totals\.over\)\}`\} data-ledger-group-words>\{g\.totals\.words\}/, 'the summary is gone'); // SHEET-01 (2026-11-28): re-pointed to its absence — the notes and the summary under the table are gone
  assert.doesNotMatch(s, /data-ledger-said>\n\s*\{shown\.length > 0 && <p data-ledger-said-variance>\{varianceCoverageWords\(totals\.withVariance, shown\.length\)\}<\/p>\}\n\s*\{shown\.length > 0 && <p data-ledger-said-match>/, 'no coverage line and no MATCH line — the notes are gone'); // SHEET-01 (2026-11-28): re-pointed to its absence — the notes and the summary under the table are gone
});

test('A3 the registry words keep "every stop": the why and the customer line say "the task ledger of every stop … by city, account and book", the rest unchanged', () => {
  const time = TOOL_REGISTRY.find((t) => t.name === 'Time')!;
  // HOME-01 (Alex, 2026-10-24, ruling C): the row's words are the tables' — "the task ledger" and "every stop" kept, the card's narration gone with the card (time02.test.ts pins the words).
  assert.equal(time.why, undefined); // TIME-03 (Alex, 2026-10-26): Time is LIVE — PLANNED MIN · LOGGED MIN after STARS, nothing reordered; the summary adds up the hours; 4 · 8 · 13 → 5 · 7 · 13. A LIVE row carries no why — the tables' line left with the status (time03.test.ts pins the row).
  // TIME-03 (Alex, 2026-10-26): the customer line gained the cost, the time against its plan and the hours — "every stop" kept; the why is gone, so "the task ledger" is the title's (LEDGER_TITLE_WORDS above) and the registry comment's.
  assert.equal(time.customer, 'You can see every stop you logged, day by day — what each cost — filter and export them; the day itself is entered on the home dashboard.'); // SHEET-02 (2026-11-29): the line names no minutes — "how long it took against its plan, and where the hours went over any period" until then · SHEET-01 (2026-11-28): the customer line names no journal answer — the journal tables are mounted nowhere
  assert.match(time.customer, /every stop/);
  assert.match(comments(REGISTRY), /the amendment\s*\n\s*\/\/ kept "every stop" and added the book/);
});
