/**
 * LEDGER-01 (Alex, 2026-10-16) — THE CITY LEDGER ON THE TASKS PAGE: every stop
 * recorded, by date, city, country, COA and vendor, with totals and a summary
 * over time and by place.
 *
 * The rule (src/lib/operations/ledger.ts ledgerOf), the period, the filters,
 * the totals (the card's dayTotals, reused) and the summary are pure and DRIVEN
 * over fixtures built the Budget's own way (buildRoutineBudgetLines, the plan's
 * vendor rows, the stays); the one place split (stay.ts placeParts) is driven
 * with captionTags; the route, the reads, the section, the page and the law are
 * anchored to their source with comments stripped (TEST-TRUTH-01).
 *
 * LEDGER-02 (Alex, 2026-10-19): the city ledger is the TASK LEDGER — sixteen
 * columns, one fact each; the ACTUAL cell the amount alone (the delta is the
 * VARIANCE column's); a BOOK group; a CSV. The pins below that moved say so,
 * dated; ledger02.test.ts drives the new rules.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isOnceRRule } from '../operations/rruleHelpers'; // EDIT-01 (2026-11-28): the fixture states each routine's one-off-ness by the rule's own test
import { code, comments } from '../sourceText';
import { buildRoutineBudgetLines, occurrenceKey, type RoutinePlanInput } from '../budget/days';
import type { BudgetLine } from '../budget/report';
import type { RoutineWords } from '../budget/planLines';
import { placeParts, type StayRow } from '../operations/stay';
import type { StopRecordRow } from '../operations/stopRecord';
import {
  routineClocksOf, routineSchedulesOf, ALL_WORDS, EVERY_BOOK_WORDS, GROUP_KEYS, GROUP_WORDS, LEDGER_HEAD_WORDS, LEDGER_LOADING_WORDS, LEDGER_SPAN_MAX_DAYS, LEDGER_TITLE_WORDS,
  NO_ROWS_SHOWN_WORDS, PERIOD_KINDS, PERIOD_WORDS, SUMMARY_HEAD_WORDS, SUMMARY_TITLE_WORDS, TODAY_RULE_WORDS, TOTAL_WORDS, // SHEET-04 (2026-11-30): NO_FIRST_RECORD_WORDS stood first — gone with the time sheet's no-first lines
  actualCellWords, averageStarsWords, budgetCellWords, coaWords, daysWords, dayParamWords, ledgerFailedWords, ledgerOf, // SHEET-04 (2026-11-30): firstRecordUnplacedWords stood here
  ledgerStarsWords, ledgerSummary, ledgerTotals, mondayOf, monthOf, monthWords, noLineWords, noRowsWords, noPlaceWords, notPlacedWords, notRecordedWords, orderWords, // ROWPLACE-01 (2026-11-30): noPlaceWords — noStayWords until then
  perDayWords, periodOf, periodWords, planMinutesOf, spanDays, spanInput, spanWords, starsCellWords, stepAnchor, unplacedWords, weekWords,
  type LedgerInput, type LedgerRecordInput, type LedgerRow, type LedgerVendorRow,
} from '../operations/ledger';
import { captionTags, CAPTION_TAGS, dayTotals } from '@/components/workbench/operations/day/dayCard';
import { readLedger } from '@/components/workbench/operations/ledger/ledgerReads';

const RULES = 'src/lib/operations/ledger.ts';
const STAY = 'src/lib/operations/stay.ts';
const CARD_RULES = 'src/components/workbench/operations/day/dayCard.ts';
const ROUTE = 'src/app/api/operations/ledger/route.ts';
// READS-01b (Alex, 2026-11-07): the route's body after the gate — its reads, rules and answer object — lives here.
const ANSWER = 'src/lib/operations/ledgerAnswer.ts';
const READS = 'src/components/workbench/operations/ledger/ledgerReads.ts';
const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';
const PAGE = 'src/app/tasks/page.tsx';
const LAW = 'scripts/assert-tool-registry.ts';
const MIDDLEWARE = 'src/middleware.ts';
// IDIOM-01 (Alex, 2026-10-24): the shared table the section renders through — the pins on the headers, the table element, the CSV button
// and the empty state moved here from the section (behaviour identical, proven by the DOM and CSV byte proofs in the PR).
const TABLE = 'src/components/table/DataTable.tsx';

// ── FIXTURES (the Budget's own shapes) ──────────────────────────────────────

const BKK = 'Asia/Bangkok';
const FROM = '2026-10-12';
const TO = '2026-10-13';
/** Oct 12, 19:00 Bangkok — the morning's Oct 12 stop is past, the gym's (20:00) and every Oct 13 stop are not. */
const NOW = new Date('2026-10-12T12:00:00.000Z');
const MORNING_12 = '2026-10-12T00:00:00.000Z';
const MORNING_13 = '2026-10-13T00:00:00.000Z';
const GYM_12 = '2026-10-12T13:00:00.000Z';
const GYM_13 = '2026-10-13T13:00:00.000Z';

const routine = (over: Partial<RoutinePlanInput> & { id: string; name: string; scheduleRrule: string }): RoutinePlanInput => ({
  entityId: 'P', entityType: 'personal', timezone: BKK, startDate: null, endDate: null, covers: null, removedDays: [], budgetAmount: null, coaCode: null, steps: [], startTime: null, endTime: null, role: 'none', ...over, // SUPERSEDE-01c (2026-11-08): the role, stated
});
const ROUTINES: RoutinePlanInput[] = [
  routine({ id: 'morning', name: 'Morning', scheduleRrule: 'FREQ=DAILY;BYHOUR=7;BYMINUTE=0', steps: [
    { id: 'coffee', stepOrder: 1, budgetAmount: 10, coaCode: '5100', durationMinutes: null, timeOfDay: null },
    { id: 'stretch', stepOrder: 2, budgetAmount: 8, coaCode: '5100', durationMinutes: null, timeOfDay: null },
    { id: 'lunch', stepOrder: 3, budgetAmount: 15, coaCode: '5200', durationMinutes: null, timeOfDay: null },
  ] }),
  routine({ id: 'gym', name: 'Gym', scheduleRrule: 'FREQ=DAILY;BYHOUR=20;BYMINUTE=0', budgetAmount: 20, coaCode: '5300' }),
  routine({ id: 'netflix', name: 'Netflix', scheduleRrule: 'FREQ=DAILY;BYHOUR=0;BYMINUTE=0', budgetAmount: 5, coaCode: '5400' }),
];
const ROLES = new Map([['morning', 'place'], ['gym', 'place'], ['netflix', 'all_day'], ['yoga', 'place']]);
const WORDS = new Map<string, RoutineWords>([
  ['morning', { name: 'Morning', timezone: BKK, steps: new Map([['coffee', { activity: 'Coffee', timeOfDay: '07:30' }], ['stretch', { activity: 'Stretch', timeOfDay: '06:30' }], ['lunch', { activity: 'Lunch', timeOfDay: '12:00' }]]) }],
  ['gym', { name: 'Gym', timezone: BKK, steps: new Map() }],
  ['netflix', { name: 'Netflix', timezone: BKK, steps: new Map() }],
]);
const VENDORS: LedgerVendorRow[] = [ // TIMESHEET-04b (2026-11-27): the ledger's vendor rows carry their planned items and their vendor's Instagram tag (ledger.ts LedgerVendorRow; PlanVendorRow until then) — none in this fixture
  { id: 'pv-every', routine_id: null, step_id: 'coffee', task_id: null, occurrence_at: null, items: null, vendor: { id: 'v1', vendor_name: 'Luka Café', entity_id: 'P', instagram_tag: null }, booked_via_id: null, booked_via: null, why: null, routine: null, step: { activity: 'Coffee', routine_id: 'morning', routine: { name: 'Morning', timezone: BKK } }, task: null }, // VIA-01 (2026-11-30): booked direct — no booked via · PLANWHY-01 (2026-12-04): a vendor row says its why — none here
  { id: 'pv-once', routine_id: 'gym', step_id: null, task_id: null, occurrence_at: new Date(GYM_13), items: null, vendor: { id: 'v2', vendor_name: 'Fitness First', entity_id: 'P', instagram_tag: null }, booked_via_id: null, booked_via: null, why: null, routine: { name: 'Gym', timezone: BKK }, step: null, task: null }, // VIA-01 (2026-11-30): booked direct — no booked via
];
const STAYS: StayRow[] = [{ id: 'cnx', place: 'Chiang Mai, Thailand 🇹🇭', starts_on: '2026-10-13', ends_on: '2026-10-20' }];
const ACCOUNTS = [{ entityId: 'P', code: '5100', name: 'Meals' }, { entityId: 'P', code: '5300', name: 'Fitness' }];
const BOOKS = [{ id: 'P', entityType: 'personal' }];

const record = (over: Partial<StopRecordRow> & { id: string; kind: StopRecordRow['kind']; target_id: string; occurrence_at: string }): StopRecordRow => ({
  outcome: 'done', done_at: `${over.occurrence_at.slice(0, 11)}00:41:00.000Z`, actual_cents: null, rating: null, note: null, notes: null, what: null, actual_minutes: null, ...over, // RECWHAT-01 (2026-12-05): and its what — none here
});
const morningLine = (r: StopRecordRow, activity: string, timeOfDay: string): LedgerRecordInput => ({ record: r, routineId: 'morning', routineName: 'Morning', zone: BKK, role: 'place', activity, timeOfDay, durationMinutes: null }); // TIME-03: the input grows additively — null here, time03.test.ts drives the minutes
const gymStop = (r: StopRecordRow, zone = BKK): LedgerRecordInput => ({ record: r, routineId: 'gym', routineName: 'Gym', zone, role: 'place', activity: null, timeOfDay: null, durationMinutes: null });

const RECORDS: LedgerRecordInput[] = [
  morningLine(record({ id: 'r-coffee-13', kind: 'routine_line', target_id: 'coffee', occurrence_at: MORNING_13, actual_cents: 1200, rating: 4, note: 'khao soi' }), 'Coffee', '07:30'),
  morningLine(record({ id: 'r-stretch-13', kind: 'routine_line', target_id: 'stretch', occurrence_at: MORNING_13, outcome: 'skipped', done_at: null, note: 'rain' }), 'Stretch', '06:30'),
  gymStop(record({ id: 'r-gym-13', kind: 'routine', target_id: 'gym', occurrence_at: GYM_13, rating: 3 })),
  morningLine(record({ id: 'r-coffee-12', kind: 'routine_line', target_id: 'coffee', occurrence_at: MORNING_12, actual_cents: 900, rating: 5, note: 'latte' }), 'Coffee', '07:30'),
  gymStop(record({ id: 'r-gym-12', kind: 'routine', target_id: 'gym', occurrence_at: GYM_12, actual_cents: 2000 })),
  // A routine the loader no longer lists (inactive now): its record stays, with no line.
  { record: record({ id: 'r-yoga-12', kind: 'routine', target_id: 'yoga', occurrence_at: '2026-10-12T10:00:00.000Z', actual_cents: 500, rating: 2 }), routineId: 'yoga', routineName: 'Yoga', zone: BKK, role: 'place', activity: null, timeOfDay: null, durationMinutes: null },
  // A zone the clock cannot read: named, never placed in UTC.
  gymStop(record({ id: 'r-mars', kind: 'routine', target_id: 'gym', occurrence_at: '2026-10-12T05:00:00.000Z', actual_cents: 100 }), 'Mars/Olympus'),
  // In the any-zone window the route reads, but on Oct 11 in Bangkok: dropped by the placing, not a row.
  morningLine(record({ id: 'r-coffee-11', kind: 'routine_line', target_id: 'coffee', occurrence_at: '2026-10-11T16:30:00.000Z', actual_cents: 100 }), 'Coffee', '07:30'),
];

const built = buildRoutineBudgetLines(ROUTINES, FROM, TO);
/** The gym's Oct 12 line twice — two plan lines at one stop, which the card names and never picks from. */
const doubled: BudgetLine[] = [...built.lines, built.lines.find((l) => l.sourceId === occurrenceKey({ routineId: 'gym', lineId: null, instant: new Date(GYM_12) })) as BudgetLine];

const input = (over: Partial<LedgerInput> = {}): LedgerInput => ({
  from: FROM, to: TO, now: NOW, records: RECORDS, links: [], hosts: [], lines: doubled, open: [], notPlaced: built.notPlaced, lineItems: new Map([...WORDS.values()].flatMap((w) => [...w.steps.keys()].map((id): [string, null] => [id, null]))) /* ITEMS-01 (2026-12-01): each active line's own ITEMS — none here */, routines: WORDS, roles: ROLES, minutes: planMinutesOf(ROUTINES), vendors: VENDORS, places: new Map([['morning', null], ['gym', STAYS[0].place], ['client', STAYS[0].place], ['netflix', null], ['yoga', null]]) /* ROWPLACE-01 (2026-11-30): each routine's own place — the gym's and the client's the trip's (STAYS, kept for its words), the morning's, Netflix's and Yoga's none; `stays: STAYS` until then, and a row took the trip covering its day */, accounts: ACCOUNTS, books: BOOKS, once: new Map(ROUTINES.map((r): [string, boolean] => [r.id, isOnceRRule(r.scheduleRrule)])), clocks: routineClocksOf(ROUTINES), schedules: routineSchedulesOf(ROUTINES), locations: new Map([...ROLES.keys()].map((id): [string, null] => [id, null])), subAccounts: [], ...over, // COALEVELS-01 (2026-11-27): the input grows additively — every routine's Location (none says one in this fixture) and the caller's sub-accounts (none). TIMESHEET-01 (2026-11-24): the input grows additively — each plan's planned minutes, stated (planMinutesOf over this fixture's routines; none states any) · PASTE-03 (2026-11-28): the input says its open occurrences — the lines that name their account and no amount; none here; EDIT-01 (2026-11-28): and each routine's one-off-ness — isOnceRRule over its own rule, as the answer builds it // HOST-03 (2026-12-18): the input says its hosted events — none here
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

// ── T1 · THE ONE PLACE SPLIT ────────────────────────────────────────────────

test('T1 placeParts: the city before the first comma, the country after the LAST, the region between (COALEVELS-01; the country after the first, and no region, until then), trimmed; no comma — the whole place, no region, no country; captionTags reads it', () => {
  assert.deepEqual(placeParts('Chiang Mai, Thailand 🇹🇭'), { city: 'Chiang Mai', region: null, country: 'Thailand 🇹🇭' });
  assert.deepEqual(placeParts('Bali'), { city: 'Bali', region: null, country: null }, 'no comma: no country, never a guessed one');
  assert.deepEqual(placeParts('Ho Chi Minh City, Vietnam, Asia'), { city: 'Ho Chi Minh City', region: 'Vietnam', country: 'Asia' }, 'three parts: the city before the first comma, the country after the last, the region between'); // COALEVELS-01 (2026-11-27): the place has three parts — { city, country: 'Vietnam, Asia' }, 'only the first comma splits', until then; every place of one or two parts above and below gains region: null
  assert.deepEqual(placeParts('  Lisbon ,  Portugal  '), { city: 'Lisbon', region: null, country: 'Portugal' }, 'each part trimmed');
  assert.deepEqual(placeParts('🇹🇭, Thailand'), { city: '🇹🇭', region: null, country: 'Thailand' });
  assert.deepEqual(placeParts(' A ,  B , C ,D '), { city: 'A', region: 'B , C', country: 'D' }, `COALEVELS-01 (2026-11-27): four parts — the two middle ones stay together, as written between the first comma and the last`);
  // REEL-01's tags, word for word (reel01.test.ts pins them too) — the split moved, the output did not.
  assert.deepEqual(captionTags('Chiang Mai, Thailand 🇹🇭'), ['#chiangmai', '#thailand', ...CAPTION_TAGS]);
  assert.deepEqual(captionTags('Bali'), ['#bali', ...CAPTION_TAGS]);
  assert.deepEqual(captionTags('Ho Chi Minh City, Vietnam, Asia'), ['#hochiminhcity', '#vietnam', '#asia', ...CAPTION_TAGS]); // COALEVELS-01 (2026-11-27): the region is tagged too — one tag '#vietnamasia' for the two until then; a place of one or two parts tags what it always did
  assert.deepEqual(captionTags('🇹🇭, Thailand'), ['#thailand', ...CAPTION_TAGS]);
  const card = code(CARD_RULES);
  assert.match(card, /export function captionTags\(stayPlace: string\): string\[\] \{\n\s*const place = placeParts\(stayPlace\);\n\s*const parts = \[place\.city, place\.region, place\.country\]\.filter\(\(part\): part is string => part !== null\);/, 'the caption reads the one split'); // COALEVELS-01 (2026-11-27): the three parts, those that are not null — "place.country === null ? [place.city] : [place.city, place.country]" until then
  assert.doesNotMatch(card, /indexOf\(','\)/, 'no second split on the card');
  assert.doesNotMatch(code(RULES), /indexOf\(','\)|split\(','\)/, 'no second split in the ledger');
  assert.match(code(STAY), /export function placeParts\(place: string\): PlaceParts \{\n\s*const first = place\.indexOf\(','\);\n\s*if \(first < 0\) return \{ city: place\.trim\(\), region: null, country: null \};\n\s*const last = place\.lastIndexOf\(','\);\n\s*return \{ city: place\.slice\(0, first\)\.trim\(\), region: last === first \? null : place\.slice\(first \+ 1, last\)\.trim\(\), country: place\.slice\(last \+ 1\)\.trim\(\) \};\n\}/); // COALEVELS-01 (2026-11-27): the split in three — the first comma, the last, and what stands between; the two-part body ("const comma = place.indexOf(',')") until then
});

// ── T2 · THE RULE ───────────────────────────────────────────────────────────

test('T2 ledgerOf: one row per record in the span, newest day first then the card’s clock; the record outside the span dropped, the unreadable zone named', () => {
  assert.deepEqual(ledger.rows.map((r) => r.id), ['r-stretch-13', 'r-coffee-13', 'r-gym-13', 'r-coffee-12', 'r-yoga-12', 'r-gym-12'], 'Oct 13 first; within a day 06:30, 07:30, 20:00 — a stop with no line keeps its occurrence’s clock (17:00)');
  assert.deepEqual(ledger.rows.map((r) => r.time), ['06:30', '07:30', '20:00', '07:30', '17:00', '20:00']);
  assert.deepEqual(ledger.rows.map((r) => r.day), ['2026-10-13', '2026-10-13', '2026-10-13', '2026-10-12', '2026-10-12', '2026-10-12']);
  assert.equal(ledger.rows.some((r) => r.id === 'r-coffee-11'), false, 'Oct 11 in Bangkok, though in the window — not in the span');
  assert.equal(ledger.rows.some((r) => r.id === 'r-mars'), false);
  assert.equal(ledger.said.unplaced.length, 1);
  assert.equal(ledger.said.unplaced[0].record.id, 'r-mars');
  assert.match(ledger.said.unplaced[0].detail, /^the routine's day cannot be read — timezone not recognised: "Mars\/Olympus": /, 'the stops GET’s own words (stopRecord.ts refusedWords)');
  assert.deepEqual([ledger.from, ledger.to], [FROM, TO]);
  assert.equal(rowOf('r-coffee-13').key, `line:coffee:${MORNING_13}`, 'the card’s key (recordKey)');
});

test('T2 each row: BUDGET the card’s matched line (one, at the exact instant), COA with the chart’s name, VENDOR by the plan’s grain, DESCRIPTION the card’s bold name, STARS, NOTES, ACTUAL', () => {
  const coffee = rowOf('r-coffee-13');
  assert.equal(coffee.cents, 1000, 'the matched line’s cents — the card’s BUDGET cell');
  assert.equal(coffee.budgetState, 'matched');
  assert.deepEqual(coffee.coa, { account: 'P-5100', name: 'Meals' }, 'the code with its book’s letter, and the chart’s name');
  assert.equal(coffee.vendor, 'Luka Café', 'the every-occurrence vendor');
  assert.equal(coffee.description, 'Coffee', 'the line’s activity');
  assert.deepEqual([coffee.rating, coffee.note, coffee.actualCents, coffee.outcome], [4, 'khao soi', 1200, 'done']);
  assert.equal(coffee.place, null, 'its routine’s own place — the morning names none'); // ROWPLACE-01 (2026-11-30): the trip covering Oct 13 gave it its CITY until then
  const gym13 = rowOf('r-gym-13');
  assert.equal(gym13.cents, 2000);
  assert.deepEqual(gym13.coa, { account: 'P-5300', name: 'Fitness' });
  assert.equal(gym13.vendor, 'Fitness First', 'the occurrence vendor at the exact instant');
  assert.equal(gym13.description, 'Gym', 'a stepless routine’s name');
  assert.equal(gym13.actualCents, null, 'done without an amount');
  const stretch = rowOf('r-stretch-13');
  assert.deepEqual([stretch.cents, stretch.vendor, stretch.outcome, stretch.note], [800, null, 'skipped', 'rain']);
  const lunchless = rowOf('r-coffee-12');
  assert.deepEqual([lunchless.cents, lunchless.vendor, lunchless.place], [1000, 'Luka Café', null], 'the morning names no place — Oct 12 as Oct 13'); // ROWPLACE-01 (2026-11-30): 'Oct 12: no stay covers it' until then
  const gym12 = rowOf('r-gym-12');
  assert.deepEqual([gym12.cents, gym12.budgetState, gym12.coa, gym12.vendor], [null, 'doubled', null, null], 'two plan lines at one stop: neither taken — BUDGET "—", never one picked');
  assert.equal(gym12.description, 'Gym');
  const yoga = rowOf('r-yoga-12');
  assert.deepEqual([yoga.cents, yoga.budgetState, yoga.coa, yoga.vendor, yoga.description, yoga.actualCents], [null, 'none', null, null, 'Yoga', 500], 'no line: the routine’s own name from the record, BUDGET "—"');
  // A line of the user's whose code the chart has no name for prints the account alone.
  const unnamed = ledgerOf(input({ accounts: [] }));
  assert.deepEqual(unnamed.rows.find((r) => r.id === 'r-coffee-13')?.coa, { account: 'P-5100', name: null });
});

test('T2 the cells’ words: the ACTUAL amount alone (LEDGER-02; the delta was in it until then), "skipped" adds nothing, "—" for the unknown; ★ × rating; the place cells', () => {
  // LEDGER-02 (Alex, 2026-10-19): the ACTUAL cell is the amount alone — the delta moved to the VARIANCE column (one fact per cell); until then '$12 ▲ $2' and '$9 ▼ $1' (rowActualWords).
  assert.equal(actualCellWords(rowOf('r-coffee-13')), '$12', 'the amount alone (planDollars) — the delta is the VARIANCE cell’s since LEDGER-02');
  assert.equal(actualCellWords(rowOf('r-coffee-12')), '$9');
  assert.equal(actualCellWords(rowOf('r-stretch-13')), 'skipped');
  assert.equal(actualCellWords(rowOf('r-gym-13')), '—', 'done without an amount');
  assert.equal(actualCellWords(rowOf('r-gym-12')), '$20', 'an actual with no budget to compare: the amount alone');
  assert.equal(starsCellWords(4), '★★★★');
  assert.equal(starsCellWords(null), '—');
  assert.equal(ledgerStarsWords(1), '★');
  assert.throws(() => ledgerStarsWords(6), /a rating is 1 to 5/);
  assert.equal(budgetCellWords(1000), '$10');
  assert.equal(budgetCellWords(null), '—');
  assert.equal(coaWords(rowOf('r-coffee-13')), 'P-5100 · Meals');
  assert.equal(coaWords(rowOf('r-yoga-12')), '—');
  // LEDGER-04 (Alex, 2026-10-20): FILTER_KEYS went with the three dropdowns — every column filters now (ledger04.test.ts). The place cells stand.
  const [city, country] = [rowOf('r-gym-13'), rowOf('r-coffee-12')]; // ROWPLACE-01 (2026-11-30): the gym names the trip's place, the morning none — r-coffee-13 stood first until then
  assert.deepEqual([city.place?.city, country.place], ['Chiang Mai', null]);
});

test('T2 said, not hidden: no line (the doubled named), no stay, the zone, the priced stops past with no record (an all-day line is not a stop), the lines not placed', () => {
  // RETRO-01 (Alex, 2026-10-16): what is said gains the records left out by role (none here — every fixture is a place stop; retro01.test.ts drives it).
  // LINK-LAW-01 (Alex, 2026-10-28, ruling C): and the linked postings MATCH left out because they were reversed (none here; linkLaw01.test.ts drives it).
  // TIMESHEET-02 (Alex, 2026-11-24, ruling F.2): the notes that count rows count the rows the table lists. ROWPLACE-01 (2026-11-30): noPlace — the rows with no place of their own:
  // the morning's, Netflix's and Yoga's, both days (`noStay: 8`, the rows on Oct 12, the day no stay covered, until then; `noStay: 3` before). notRecorded stands at 2.
  assert.deepEqual(ledger.said, {
    noLine: 2, doubled: 1, noPlace: 9, unplaced: ledger.said.unplaced, notRecorded: 2, notPlaced: 0, leftOut: { journal: 0, plan: 0, execute: 0, all_day: 0 }, reversed: 0,
  });
  assert.equal(ledger.sheet.filter((row) => row.place === null).length, 9, 'the note is the count of the rows shown with no place'); // ROWPLACE-01 (2026-11-30): 8 until then
  assert.deepEqual([...new Set(ledger.sheet.filter((row) => row.place === null).map((row) => row.description))], ['Netflix', 'Stretch', 'Coffee', 'Lunch', 'Yoga'], 'every one of them a row of a routine with no place of its own'); // ROWPLACE-01 (2026-11-30): ['2026-10-12'], 'every one of them on the day no stay covers', until then
  // Past NOW (Oct 12, 19:00 Bangkok): the morning's Oct 12 stops — coffee recorded, stretch and lunch not; the gym at 20:00 and every
  // Oct 13 stop are not past; Netflix's line is all day — in the plan, not a stop, never counted.
  const later = ledgerOf(input({ now: new Date('2026-10-14T00:00:00.000Z') }));
  assert.equal(later.said.notRecorded, 3, 'by Oct 14 the lunch on both days and the stretch on Oct 12 are missing; the gym on neither (both recorded) and the Oct 13 stretch is recorded (skipped is a record)');
  const allDayOnly = ledgerOf(input({ now: new Date('2026-10-14T00:00:00.000Z'), roles: new Map([...ROLES].map(([id]) => [id, 'all_day'])) }));
  assert.equal(allDayOnly.said.notRecorded, 0, 'an all-day routine takes no record');
  assert.throws(() => ledgerOf(input({ roles: new Map([['morning', 'place']]) })), /whose role was not read/, 'a line whose routine’s role was not read is the route’s error, never guessed');
  assert.throws(() => ledgerOf(input({ roles: new Map([...ROLES, ['gym', 'sometimes']]) })), /not one of the six/);
  assert.throws(() => ledgerOf(input({ books: [] })), /not one of the user's books/);
  assert.throws(() => ledgerOf(input({ records: [...RECORDS, RECORDS[0]] })), /two records at line:coffee/);
  assert.throws(() => ledgerOf(input({ from: TO, to: FROM })), /is not a span of days/);
  assert.equal(noLineWords(2, 1), '2 records no budget line matches (1 with two plan lines at one stop — neither taken)');
  assert.equal(noLineWords(1, 0), '1 record no budget line matches');
  assert.equal(noPlaceWords(3), '3 rows with no City'); // ROWPLACE-01 (2026-11-30): the rows with no place of their own — noStayWords(3), '3 rows on days no stay covers', until then · TIMESHEET-02 (Alex, 2026-11-24, ruling F.2): the note counts the sheet's rows and says "row" // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(noPlaceWords(1), '1 row with no City'); // ROWPLACE-01 (2026-11-30): noStayWords(1), '1 row on days no stay covers', until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(unplacedWords([]), '0 records whose routine\'s zone could not be read');
  assert.match(unplacedWords(ledger.said.unplaced), /^1 record whose routine's zone could not be read — r-mars: the routine's day cannot be read — timezone not recognised/);
  assert.equal(notRecordedWords(2), '2 stops planned in the period, already past, with no record'); // PASTE-03 (2026-11-28): a stop with no budget is counted too — '2 priced stops …' until then
  assert.equal(notRecordedWords(1), '1 stop planned in the period, already past, with no record'); // PASTE-03 (2026-11-28): a stop with no budget is counted too — '1 priced stop …' until then
  assert.equal(notPlacedWords(1), '1 routine line the Budget could not place in the period (no budget here for its stops)');
  assert.equal(TODAY_RULE_WORDS, "budgets and COAs are the routines' as they stand today — editing a routine changes past rows until budget history exists");
  assert.equal(EVERY_BOOK_WORDS, 'every book — the Account Code says which; the entity selector does not filter the ledger'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
});

// ── T3 · THE TOTALS AND THE SUMMARY ─────────────────────────────────────────

test('T3 ledgerTotals is the card’s TOTAL-row rule (dayTotals) over the rows shown: the BUDGET cells summed, the actuals summed, the tone and the words against the recorded rows’ budgets', () => {
  const t = ledgerTotals(ledger.rows);
  assert.equal(t.budgetCents, 4800, '$10 + $8 + $20 (Oct 13) + $10 (Oct 12) — the doubled and the lineless rows add nothing');
  assert.equal(t.actualCents, 4600, '$12 + $9 + $20 + $5');
  assert.equal(t.over, true);
  assert.equal(t.words, '▲ $26 over', 'against the budgets of the rows that carry an actual: $10 + $10');
  // LEDGER-02 (Alex, 2026-10-19): the totals carry varianceCents — null whenever either total is, never 0 (ledger02.test.ts drives it).
  // LEDGER-02 AMENDMENT (Alex, 2026-10-19): varianceCents is the column's sum over the rows that carry both, with withVariance counting them.
  // LEDGER-03 (Alex, 2026-10-19): the totals carry matchCents and withMatch — the MATCH column's sum over the rows with a readable sum (ledger03.test.ts drives it).
  // TIME-03 (Alex, 2026-10-26): Time is LIVE — PLANNED MIN · LOGGED MIN after STARS, nothing reordered; the summary adds up the hours; 4 · 8 · 13 → 5 · 7 · 13. The totals carry the minutes too — null, never 0, when no row carries them (time03.test.ts drives the sums).
  assert.deepEqual(ledgerTotals([]), { budgetCents: null, actualCents: null, over: null, words: '—', varianceCents: null, withVariance: 0, matchCents: null, withMatch: 0, plannedMinutes: null, withPlanned: 0, loggedMinutes: null, withLogged: 0 }, 'unknown is "—", never $0');
  assert.deepEqual(ledgerTotals([rowOf('r-gym-13')]), { budgetCents: 2000, actualCents: null, over: null, words: '—', varianceCents: null, withVariance: 0, matchCents: null, withMatch: 0, plannedMinutes: null, withPlanned: 0, loggedMinutes: null, withLogged: 0 }, 'a budget with no actual');
  assert.deepEqual(ledgerTotals([rowOf('r-yoga-12')]), { budgetCents: null, actualCents: 500, over: null, words: '—', varianceCents: null, withVariance: 0, matchCents: null, withMatch: 0, plannedMinutes: null, withPlanned: 0, loggedMinutes: null, withLogged: 0 }, 'an actual with no budget');
  assert.deepEqual(ledgerTotals([rowOf('r-coffee-12')]).words, '▼ $1 under');
  // The same numbers the card's own rule gives these rows — one rule, reused.
  const mirror = dayTotals({ stops: ledger.rows, spentCents: 4600, withActual: 4 }, null);
  assert.deepEqual([mirror.budgetCents, mirror.actualCents, mirror.over, mirror.recordedBudgetCents], [4800, 4600, true, 2000]);
  const rules = code(RULES);
  // LEDGER-02 (Alex, 2026-10-19): the return gained varianceCents — the four fields the card's, as before.
  // LEDGER-02 AMENDMENT (Alex, 2026-10-19): varianceCents is the column's sum (and withVariance its count), not the two totals' difference.
  assert.match(rules, /const totals = dayTotals\(\{ stops: rows, spentCents: actuals\.reduce\(\(sum, c\) => sum \+ c, 0\), withActual: actuals\.length \}, null\);\n\s*const variances = rows\.map\(\(r\) => r\.varianceCents\)\.filter\(\(c\): c is number => c !== null\);\n\s*const matches = rows\.map\(\(r\) => readableMatchCents\(r\.match\)\)\.filter\(\(c\): c is number => c !== null\);\n\s*const planned = rows\.map\(\(r\) => r\.plannedMinutes\)\.filter\(\(m\): m is number => m !== null\);\n\s*const logged = rows\.map\(\(r\) => r\.loggedMinutes\)\.filter\(\(m\): m is number => m !== null\);\n\s*return \{\n\s*budgetCents: totals\.budgetCents,\n\s*actualCents: totals\.actualCents,\n\s*over: totals\.over,\n\s*words: deltaWords\(totals\.actualCents, totals\.recordedBudgetCents\)\.text,\n\s*varianceCents: variances\.length === 0 \? null : variances\.reduce\(\(sum, c\) => sum \+ c, 0\),\n\s*withVariance: variances\.length,\n\s*matchCents: matches\.length === 0 \? null : matches\.reduce\(\(sum, c\) => sum \+ c, 0\),\n\s*withMatch: matches\.length,\n\s*plannedMinutes: planned\.length === 0 \? null : planned\.reduce\(\(sum, m\) => sum \+ m, 0\),\n\s*withPlanned: planned\.length,\n\s*loggedMinutes: logged\.length === 0 \? null : logged\.reduce\(\(sum, m\) => sum \+ m, 0\),\n\s*withLogged: logged\.length,\n\s*\};/, 'reused, not rewritten'); // TIME-03 (Alex, 2026-10-26): the minutes summed beside the money, by the same shape — null, never 0, for none
  assert.doesNotMatch(rules.slice(rules.indexOf('export function ledgerTotals'), rules.indexOf('export const GROUP_KEYS')), /filter\(\(s\) => s\.actualCents !== null\)/, 'the recorded budget is the card’s, not summed again here');
  // LEDGER-01: the card's rule reads what it reads (TotalsInput) and returns the recorded budget — the arithmetic unchanged (totals01 drives it).
  const card = code(CARD_RULES);
  assert.match(card, /export function dayTotals\(result: TotalsInput, plannedCents: number \| null\): DayTotals \{/);
  assert.match(card, /export interface TotalsInput \{\n\s*readonly stops: readonly Pick<Stop, 'cents' \| 'actualCents'>\[\];\n\s*readonly spentCents: number \| null;\n\s*readonly withActual: number;\n\}/);
  assert.match(card, /over: deltaWords\(actualCents, recordedBudget\)\.over,\n\s*recordedBudgetCents: recordedBudget,/);
  // TRAVEL-01c (Alex, 2026-10-31), ruling D: the card hands it the DayStops less the superseded stops (withoutSuperseded — still a DayStops). Moved, not loosened.
  assert.match(code('src/components/workbench/operations/day/DayCard.tsx'), /const totals = dayTotals\(withoutSuperseded\(result\), plannedCents\);/, 'the card still hands it a DayStops');
});

test('T3 ledgerSummary: one group per selector value — the days it has records on, the totals by the same rule, the actual per recorded day, the average stars with how many were rated', () => {
  const byCity = ledgerSummary(ledger.rows, 'city');
  assert.deepEqual(byCity.map((g) => g.key), ['—', 'Chiang Mai'], 'the words’ order');
  const cnx = byCity[1];
  assert.deepEqual([cnx.label, cnx.days, cnx.totals.budgetCents, cnx.totals.actualCents, cnx.totals.words, cnx.perDayCents, cnx.stars], [placeParts(STAYS[0].place).city, 2, 2000, 2000, '—', 1000, { average: 3, rated: 1 }]); // ROWPLACE-01 (2026-11-30): the gym's records alone, both days — its own place; 1 day, 3800, 1200, '▲ $2 over', 1200, 3.5 of 2 (the trip's Oct 13) until then
  const none = byCity[0];
  assert.deepEqual([none.label, none.days, none.totals.budgetCents, none.totals.actualCents, none.totals.words, none.perDayCents, none.stars], ['—', 2, 2800, 2600, '▲ $6 over', 1300, { average: 11 / 3, rated: 3 }]); // ROWPLACE-01 (2026-11-30): the morning's and Yoga's records, both days; 1 day, 1000, 3400, '▲ $24 over', 3400, 3.5 of 2 (Oct 12) until then
  const byWeek = ledgerSummary(ledger.rows, 'week');
  assert.equal(byWeek.length, 1);
  assert.deepEqual([byWeek[0].key, byWeek[0].label, byWeek[0].days, byWeek[0].perDayCents], ['2026-10-12', 'week of Mon Oct 12', 2, 2300], '$46 over 2 recorded days');
  const byDay = ledgerSummary(ledger.rows, 'day');
  assert.deepEqual(byDay.map((g) => [g.key, g.label, g.days]), [['2026-10-13', 'Tue Oct 13', 1], ['2026-10-12', 'Mon Oct 12', 1]], 'newest first');
  const byMonth = ledgerSummary(ledger.rows, 'month');
  assert.deepEqual(byMonth.map((g) => [g.key, g.label]), [['2026-10', 'Oct 2026']]);
  const byCoa = ledgerSummary(ledger.rows, 'coa');
  assert.deepEqual(byCoa.map((g) => g.key), ['—', 'P-5100 · Meals', 'P-5300 · Fitness']);
  assert.deepEqual(byCoa[1].stars, { average: 4.5, rated: 2 }, 'the coffees: 4 and 5');
  assert.deepEqual(ledgerSummary(ledger.rows, 'country').map((g) => g.key), ['—', 'Thailand 🇹🇭']);
  assert.deepEqual(ledgerSummary([], 'city'), []);
  const noActual = ledgerSummary([rowOf('r-gym-13')], 'city')[0];
  assert.deepEqual([noActual.perDayCents, noActual.stars], [null, { average: 3, rated: 1 }], 'no actual: per day unknown — never $0');
  assert.equal(averageStarsWords({ average: 3.5, rated: 2 }), '★ 3.5 (2 rated)');
  assert.equal(averageStarsWords({ average: 3, rated: 1 }), '★ 3.0 (1 rated)');
  assert.equal(perDayWords(2300), '$23');
  assert.equal(perDayWords(null), '—');
  assert.equal(daysWords(1), '1 day');
  assert.equal(daysWords(2), '2 days');
  assert.equal(weekWords('2026-10-12'), 'week of Mon Oct 12');
  assert.equal(monthWords('2026-10'), 'Oct 2026');
  assert.equal(monthOf('2026-10-13'), '2026-10');
  // LEDGER-02 (Alex, 2026-10-19): a seventh group, BOOK, after COA (ledger02.test.ts drives it). COALEVELS-01 (2026-11-27): TEN — region after city, location after country, type after the category; the chips say his sheet's words (Category, Entity) — the keys keep their names.
  assert.deepEqual(GROUP_KEYS, ['day', 'week', 'month', 'city', 'region', 'country', 'location', 'coa', 'type', 'book']);
  assert.deepEqual(GROUP_WORDS, { day: 'Day', week: 'Week', month: 'Month', city: 'City', region: 'Region', country: 'Country', location: 'Location', coa: 'Category', type: 'Type', book: 'Entity' });
});

// ── T4 · THE PERIOD AND THE FILTERS ─────────────────────────────────────────

test('T4 periodOf: the calendar month, Monday to Sunday, the day, ALL from the first record to today (none: null); ‹ › steps; the span cap, refused by name', () => {
  assert.deepEqual(periodOf('month', '2026-10-16', '2026-10-16', null), { from: '2026-10-01', to: '2026-10-31' });
  assert.deepEqual(periodOf('month', '2026-02-10', '2026-10-16', null), { from: '2026-02-01', to: '2026-02-28' });
  assert.deepEqual(periodOf('week', '2026-10-16', '2026-10-16', null), { from: '2026-10-12', to: '2026-10-18' }, 'Friday Oct 16: Mon Oct 12 to Sun Oct 18');
  assert.deepEqual(periodOf('week', '2026-10-18', '2026-10-16', null), { from: '2026-10-12', to: '2026-10-18' }, 'a Sunday ends its week');
  assert.deepEqual(periodOf('week', '2026-10-12', '2026-10-16', null), { from: '2026-10-12', to: '2026-10-18' }, 'a Monday starts it');
  assert.deepEqual(periodOf('day', '2026-10-16', '2026-10-16', null), { from: '2026-10-16', to: '2026-10-16' });
  assert.deepEqual(periodOf('all', '2026-10-16', '2026-10-16', '2026-10-02'), { from: '2026-10-02', to: '2026-10-16' });
  assert.equal(periodOf('all', '2026-10-16', '2026-10-16', null), null, 'nothing recorded: no first day to start from');
  assert.throws(() => periodOf('day', 'today', '2026-10-16', null), /is not a 'YYYY-MM-DD' day/);
  assert.deepEqual([mondayOf('2026-10-16'), mondayOf('2026-10-18'), mondayOf('2026-10-12')], ['2026-10-12', '2026-10-12', '2026-10-12']);
  assert.equal(stepAnchor('day', '2026-10-16', 1), '2026-10-17');
  assert.equal(stepAnchor('day', '2026-10-01', -1), '2026-09-30');
  assert.equal(stepAnchor('week', '2026-10-16', 1), '2026-10-19', 'the next Monday');
  assert.equal(stepAnchor('week', '2026-10-16', -1), '2026-10-05');
  assert.equal(stepAnchor('month', '2026-10-16', 1), '2026-11-01');
  assert.equal(stepAnchor('month', '2026-01-16', -1), '2025-12-01');
  assert.equal(stepAnchor('all', '2026-10-16', 1), '2026-10-16', 'ALL does not step');
  assert.deepEqual(PERIOD_KINDS, ['month', 'week', 'day', 'all']);
  assert.deepEqual(PERIOD_WORDS, { month: 'Month', week: 'Week', day: 'Day', all: 'All' });
  assert.equal(periodWords({ from: '2026-10-01', to: '2026-10-31' }), 'Thu Oct 1 – Sat Oct 31');
  assert.equal(periodWords({ from: '2026-10-16', to: '2026-10-16' }), 'Fri Oct 16');
  assert.equal(noRowsWords({ from: '2026-10-16', to: '2026-10-16' }), 'nothing planned or recorded Fri Oct 16'); // TIMESHEET-01 (Alex, 2026-11-24): the sheet lists the plan too — 'no stop recorded Fri Oct 16' until then
  // The route's two parameters.
  assert.equal(LEDGER_SPAN_MAX_DAYS, 400);
  assert.equal(spanDays('2026-10-01', '2026-10-31'), 31);
  assert.deepEqual(spanInput('2026-10-01', '2026-10-31'), { ok: true, from: '2026-10-01', to: '2026-10-31' });
  assert.deepEqual(spanInput('2025-09-27', '2026-10-31'), { ok: true, from: '2025-09-27', to: '2026-10-31' }, '400 days exactly');
  assert.deepEqual(spanInput('2025-09-26', '2026-10-31'), { ok: false, field: 'to', message: 'from and to span 401 days — at most 400' });
  assert.deepEqual(spanInput(null, '2026-10-31'), { ok: false, field: 'from', message: dayParamWords('from', null) });
  assert.deepEqual(spanInput('2026-10-01', '2026-13-01'), { ok: false, field: 'to', message: dayParamWords('to', '2026-13-01') });
  assert.deepEqual(spanInput('2026-10-31', '2026-10-01'), { ok: false, field: 'to', message: orderWords('2026-10-31', '2026-10-01') });
  assert.equal(dayParamWords('from', null), "from null is not a 'YYYY-MM-DD' day");
  assert.equal(orderWords('2026-10-31', '2026-10-01'), 'to 2026-10-01 is before from 2026-10-31');
  assert.equal(spanWords(401), 'from and to span 401 days — at most 400');
  // SHEET-04 (Alex, 2026-11-30): NO_FIRST_RECORD_WORDS ('no stop recorded yet — ALL starts at the first record') and firstRecordUnplacedWords ('ALL has no first day — …') stood here — the no-first lines were their only readers; ALL's span is the caller's rows' now (sheet04.test.ts).
  for (const gone of ['NO_FIRST_RECORD_WORDS', 'firstRecordUnplacedWords']) assert.doesNotMatch(code('src/lib/operations/ledger.ts'), new RegExp(`\\b${gone}\\b`), `${gone} is gone with the no-first lines`);
});

test('T4 the filters: LEDGER-04 (Alex, 2026-10-20) retired the three dropdowns and their rule — every column filters and sorts now; ledger04.test.ts drives applyColumnFilters, columnValues and sortRows', () => {
  // Until LEDGER-04: FILTER_KEYS ['city', 'country', 'coa'], NO_FILTERS, choicesOf (the values present, "—" among them) and filterRows (every set filter must match) — pinned here, now gone.
  const rules = code(RULES);
  for (const name of ['FILTER_KEYS', 'NO_FILTERS', 'choicesOf', 'filterRows', 'FILTER_WORDS']) assert.doesNotMatch(rules, new RegExp(`export (const|type|function) ${name}\\b`), `${name} is gone`);
  assert.doesNotMatch(code(SECTION), /<select|choicesOf|filterRows|FILTER_KEYS|FILTER_WORDS/, 'no dropdown on the section');
  // The cell words the summary groups by stand — the column filters match the same words (ledger04.test.ts).
  assert.deepEqual([coaWords(rowOf('r-coffee-13')), coaWords(rowOf('r-yoga-12'))], ['P-5100 · Meals', '—']);
  assert.equal(ALL_WORDS, 'all');
});

// ── T5 · THE ROUTE ──────────────────────────────────────────────────────────

test('T5 the route: GET only, the stops GET’s gate first, from and to by the one rule, the clock once into the answer function — whose reads are every one by user_id, through the one loader and the day rules, nothing written; not public', () => {
  // READS-01b (Alex, 2026-11-07, ruling B): the body after the gate and the span is src/lib/operations/ledgerAnswer.ts
  // taskLedgerAnswerOf(db, userId, span, now) — the read pins moved there with the code (db., userId); the route keeps the
  // gate, the span, the one return (the clock read once, handed in) and the same catch.
  const r = code(ROUTE);
  assert.match(r, /export async function GET\(request: NextRequest\)/);
  assert.doesNotMatch(r, /export (const|function|async function) (?!GET\b)/, 'a route file exports its handler only');
  inOrder(r, [
    'const userEmail = await getVerifiedEmail();', "if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });",
    "const user = await prisma.users.findFirst({ where: { email: userEmail } });", "if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });", // LOOKUP-EXACT-01 (2026-12-24): re-pointed — the user is found by equality on its address (a case-insensitive equals on it until then)
    "const asked = allAskInput(request.nextUrl.searchParams.get('all'), request.nextUrl.searchParams.get('today'), request.nextUrl.searchParams.get('from'), request.nextUrl.searchParams.get('to'));", "if (!asked.ok) return NextResponse.json({ error: 'Validation', field: asked.field, message: asked.message }, { status: 400 });", "const span = asked.all ? await allSpanAsked(prisma, user.id, asked.today) : spanInput(request.nextUrl.searchParams.get('from'), request.nextUrl.searchParams.get('to'));", // SHEET-04 (2026-11-30): ALL's ask, then the span — ALL's or spanInput's; `const span = spanInput(…)` alone until then
    "if (!span.ok) return NextResponse.json({ error: 'Validation', field: span.field, message: span.message }, { status: 400 });",
    'const { from, to } = span;',
    'return NextResponse.json(await taskLedgerAnswerOf(prisma, user.id, { from, to }, new Date()));',
  ], 'the cookie, the user, the span, the clock once into the answer function');
  assert.equal((r.match(/new Date\(\)/g) ?? []).length, 1, 'the clock is read once, in the route');
  const a = code(ANSWER);
  assert.equal((a.match(/new Date\(\)/g) ?? []).length, 0, 'the clock is never read in the function — now is its parameter');
  inOrder(a, [
    'export async function taskLedgerAnswerOf(db: Db, userId: string, span: { from: string; to: string }, now: Date) {',
    'const { from, to } = span;',
    'db.entities.findMany({ where: { userId: userId }',
    'db.chart_of_accounts.findMany({', 'where: { entity_id: { in: entityIds }, entity: { userId: userId } }',
    'await loadRoutineBudgetInputs(db, userId, e.id)',
    'db.operations_routines.findMany({ where: { user_id: userId }, select: { id: true, role: true, location_class: true, place: true, steps: { where: { is_active: true }, select: { id: true, items: true } } } })', 'db.chart_of_sub_accounts.findMany({ where: { userId: userId, is_archived: false }', // ROWPLACE-01 (2026-11-30): the roles read selects the routine's own place too · COALEVELS-01 (2026-11-27): the roles read selects the routine's Location too, and the one read added stands after it · ITEMS-01 (2026-12-01): and each active line's id and its own ITEMS, in the same read — `place: true } }` until then
    'db.planned_item_vendors.findMany({', 'where: { user_id: userId, OR: [{ occurrence_at: null }, { occurrence_at: { gte: vendorsFrom, lt: vendorsTo } }] }',
    // ROWPLACE-01 (2026-11-30): 'db.operations_stays.findMany({ where: { user_id: userId }' stood here — the stays read is gone; a row's place is its routine's own
    // SUPERSEDE-01c (Alex, 2026-11-08, ruling D): the records' window by its one owner, stopRecord.ts recordsWindowOf (pin moved).
    'db.operations_stop_records.findMany({', 'where: { user_id: userId, occurrence_at: recordsWindowOf(from, to) }', 'include: RECORD_PLAN,',
    'db.operations_stop_records.findFirst({ where: { user_id: userId }, include: RECORD_PLAN, orderBy: { occurrence_at: \'asc\' } })',
    'const built = buildRoutineBudgetLines(routineInputs, from, to);',
    'toReportAccount(row, bookOf(row.entity_id',
    'const ledger = ledgerOf({',
    'return { from, to, as_of: now.toISOString(), first_record: firstRecord, rows: ledger.rows, sheet: ledger.sheet, tones: accountPlacesOf(routineInputs), recording: ledger.recording, editing: ledger.editing, said: ledger.said, bookings };', // TIMESHEET-01 (Alex, 2026-11-24): the answer gains ONE list, `sheet`, between rows and said — `rows: ledger.rows, said: ledger.said` until then. TIMESHEET-03 (Alex, 2026-11-24): and ONE key, `tones`, after `sheet` — `sheet: ledger.sheet, said: ledger.said` until then. TIMESHEET-02 (Alex, 2026-11-24): and ONE key, `recording`, after `tones` — `tones: accountPlacesOf(routineInputs), said: ledger.said` until then; EDIT-01 (2026-11-28): and ONE key, `editing`, after `recording` · ROW-02 (2026-11-30) (PART 3): `bookings` last — each booking's share, named on the return's line (`said: ledger.said };` until then)
  ], 'the reads, the rules, the answer — in the route’s order, every one by the caller’s id');
  for (const [f, src] of [[ROUTE, r], [ANSWER, a]] as const) {
    assert.doesNotMatch(src, /\.(create|createMany|update|updateMany|delete|deleteMany|upsert)\s*\(|\$executeRaw|\$queryRaw|writeAuditLog/, `${f}: read only — nothing is written`);
    // LEDGER-03 (Alex, 2026-10-19): the caller's planned_item_links — the books' link, by ruling — and the postings' lines through the one leaf (postingAmount.ts); nothing else of the books, no travel, no paid call.
    assert.doesNotMatch(src, /ledger_entries|journal_entries\.|transactions\b|budget_line_items|trip_itinerary|calendar_events|fetch\(/, `${f}: nothing of the books but the link, no travel, no paid call`);
    assert.doesNotMatch(src, /requireTier|selectedEntityId|entity_id: selected/, `${f}: every entity of the caller — the COA says which book`);
  }
  assert.equal((a.match(/db\.planned_item_links\.findMany\(/g) ?? []).length, 1, 'the one read of the link (LEDGER-03)');
  assert.doesNotMatch(r, /findMany\(|planned_item_links/, 'the route reads no list of its own — the users row is its only read');
  // SUPERSEDE-01c (Alex, 2026-11-08, ruling D): the records' window by its one owner, stopRecord.ts recordsWindowOf — the records and their links read by it; no inline copy left (pin moved).
  assert.equal((a.match(/recordsWindowOf\(from, to\)/g) ?? []).length, 3, 'the any-zone window (recordWindow’s rule) over the span — the records, the links and the hosted events'); // HOST-03 (2026-12-18): three — the caller's hosted events are read by the same window; 2, 'the records and the links', until then
  assert.doesNotMatch(a, /14 \* HOUR_MS|36 \* HOUR_MS|recordsFrom|recordsTo/, 'no second copy of the rule');
  assert.match(a, /const vendorsFrom = new Date\(Date\.parse\(`\$\{from\}T00:00:00\.000Z`\) - DAY_MS\);\n\s*const vendorsTo = new Date\(Date\.parse\(`\$\{to\}T00:00:00\.000Z`\) \+ 2 \* DAY_MS\);/, 'the vendors’ window (vendorWindow’s rule) over the span');
  assert.match(r, /if \(error instanceof BudgetDaysError \|\| error instanceof BudgetInputError\) \{\n\s*return NextResponse\.json\(\{ error: error\.code, message: error\.message \}, \{ status: 500 \}\);/, 'the day rules’ and the inputs’ refusals, by code — as the report answers them');
  assert.match(r, /return failClosedResponse\('Ledger GET', 'Failed to load the ledger', error\);/);
  assert.match(a, /firstRecord = \{ words: refusedWords\('timezone not recognised'/, 'ALL’s first day: its zone unreadable is said, never UTC');
  const mw = code(MIDDLEWARE);
  const publicList = /const PUBLIC_PATHS = \[([\s\S]*?)\];/.exec(mw);
  assert.ok(publicList !== null);
  for (const m of publicList![1].matchAll(/'([^']+)'/g)) assert.ok(!('/api/operations/ledger' === m[1] || '/api/operations/ledger'.startsWith(`${m[1]}/`)), `not public (${m[1]})`);
  assert.match(comments(ROUTE), /LEDGER-01, Alex, 2026-10-16/);
  assert.match(comments(ANSWER), /READS-01b \(Alex, 2026-11-07, ruling A\)/);
});

// ── T6 · THE READ, THE SECTION, THE PAGE, THE LAW ───────────────────────────

test('T6 the read: one URL through the one reader; an answer without its rows is a failure in words', async () => {
  const reads = code(READS);
  assert.match(reads, /import \{ readJson, type Read \} from '\.\.\/week\/weekReads';/);
  assert.match(reads, /await readJson\(`\/api\/operations\/ledger\?\$\{new URLSearchParams\(\{ from, to \}\)\.toString\(\)\}`\)/);
  assert.equal((reads.match(/\bfetch\s*\(/g) ?? []).length, 0);
  const calls: string[] = [];
  const g = globalThis as unknown as { fetch: unknown };
  const real = g.fetch;
  g.fetch = async (url: string) => { calls.push(url); return new Response(JSON.stringify({ from: '2026-10-01', to: '2026-10-31', as_of: 'x', first_record: null, rows: [], sheet: [], tones: {}, recording: {}, editing: {}, said: {}, bookings: [] }), { status: 200, headers: { 'content-type': 'application/json' } }); }; // TIMESHEET-02 (Alex, 2026-11-24): and its `recording` — one without it is a failure in words (timesheet02.test.ts); `tones: {}, said: {}` until then. TIMESHEET-03 (Alex, 2026-11-24): and its `tones` — one without them is a failure in words (timesheet03.test.ts); `sheet: [], said: {}` until then. TIMESHEET-01 (Alex, 2026-11-24): the answer carries its `sheet` — one without it is a failure in words (timesheet01.test.ts); `rows: [], said: {}` until then; EDIT-01 (2026-11-28): and its `editing` — an answer without it is a failure in words · ROW-02 (2026-11-30) (PART 3): and its `bookings`
  try {
    const read = await readLedger('2026-10-01', '2026-10-31');
    assert.ok(read.ok);
    assert.deepEqual(calls, ['/api/operations/ledger?from=2026-10-01&to=2026-10-31']);
    g.fetch = async () => new Response(JSON.stringify({ hello: 1 }), { status: 200, headers: { 'content-type': 'application/json' } });
    const bad = await readLedger('2026-10-01', '2026-10-31');
    assert.deepEqual(bad, { ok: false, words: ledgerFailedWords('the ledger came back without its rows') });
    g.fetch = async () => new Response(JSON.stringify({ error: 'Validation', message: spanWords(401) }), { status: 400, headers: { 'content-type': 'application/json' } });
    const refused = await readLedger('2025-09-26', '2026-10-31');
    assert.deepEqual(refused, { ok: false, words: ledgerFailedWords(`Validation: ${spanWords(401)}`) }, 'the route’s own words');
  } finally {
    g.fetch = real;
  }
});

test('T6 the section: the columns (thirty since SHEET-03 (2026-11-29); twenty-six since SHEET-02 (2026-11-29); twenty-five since COALEVELS-01; twenty-three since TIMESHEET-04b; twenty-one since TIMESHEET-01; eighteen since TIME-03; sixteen from LEDGER-02; ten until then), the period and the filters, the TOTAL row, what is said, the summary — every sentence the rules file’s; reads through the one read; no entity, nothing written, nothing stored', () => {
  const s = code(SECTION);
  assert.match(s, /^'use client';/m);
  assert.match(s, /import \{ readLedgerAll, type LedgerAnswer \} from '\.\/ledgerReads';/); // SHEET-04 (2026-11-30): ALL, always — `readLedger` until then
  assert.doesNotMatch(s, /\bfetch\s*\(|\/api\/|localStorage|sessionStorage|document\.cookie|selectedEntityId|setSelectedEntityId|method:/, 'no fetch of its own, nothing stored, the entity selector not read, nothing written'); // EDIT-02 (2026-11-28) (PART 1): ENTITY's box lists the provider's books (useOperationsEntity — its list), never its selection; the selection stays unread
  assert.doesNotMatch(s, /useState<PeriodKind>|setKind|setAnchor|periodOf\(/, 'no period to choose — the sheet reads ALL'); // SHEET-04 (Alex, 2026-11-30): EVERY ROW, ALWAYS — `useState<PeriodKind>('day')`, 'Day is the default', until then (TIMESHEET-03; 'month' before that)
  assert.match(s, /const t = localToday\(\);\n\s*setToday\(t\);\n\s*\}, \[\]\);/, 'today, on mount (localToday) — what ALL is asked with'); // SHEET-04 (2026-11-30): `setAnchor(t)` followed, until then
  assert.match(s, /const span: Period \| null = answer !== null && answer\.read\.ok \? \{ from: answer\.read\.value\.from, to: answer\.read\.value\.to \} : null;/, 'the span is the answer’s own from and to'); // SHEET-04 (2026-11-30): the period of the kind and the anchor (periodOf) until then
  assert.match(s, /const read = await readLedgerAll\(today\);/); // SHEET-04 (2026-11-30): `readLedger(period.from, period.to)` until then
  // LEDGER-04 (Alex, 2026-10-20): the rows filtered by every column (applyColumnFilters) then sorted (sortRows) — the totals and the summary still follow the rows shown.
  assert.match(s, /const shown = sortRows\(applyColumnFilters\(rows, filters\), sort\);\n\s*const totals = ledgerTotals\(shown\);\n/, 'the totals and the summary follow the rows shown'); // SHEET-01 (2026-11-28): the totals follow the rows shown; the summary's groups are gone (no ledgerSummary, no `by`)
  // IDIOM-01 (Alex, 2026-10-24): the headers are the shared DataTable's — one per column of the spec the section hands it (ledger.ts LEDGER_TABLE, the sixteen).
  const t = code(TABLE);
  // PINS-01 (SHEETGROUPS-01, 2026-12-21): the match of DataTable.tsx's heads map, '{columns.map((c) => {' — a file LEDGER-01 never changed — removed
  assert.match(s, /<DataTable\n\s*name="ledger"\n\s*columns=\{LEDGER_TABLE\}/, 'the section hands the shared table its name and its sixteen columns');
  // LEDGER-02 (Alex, 2026-10-19): sixteen columns in Alex's order — one fact each; until then the ten: DATE · CITY · COUNTRY · COA · VENDOR · DESCRIPTION · STARS · NOTES · BUDGET · ACTUAL.
  // LEDGER-04 (Alex, 2026-10-20): the stop's name is the SUB ACCOUNT NAME (was DESCRIPTION) and the note is the DESCRIPTION (was NOTES).
  // TIME-03 (Alex, 2026-10-26): Time is LIVE — PLANNED MIN · LOGGED MIN after STARS, nothing reordered; the summary adds up the hours; 4 · 8 · 13 → 5 · 7 · 13.
  assert.deepEqual(LEDGER_HEAD_WORDS, ['Day of Week', 'Start Date', 'Start Time', 'End Date', 'End Time', 'Recurrence', 'Frequency', 'Country', 'State / Province', 'City', 'Location Context', 'Entity', 'Category', 'Subcategory', 'Item / Service', 'Vendor', 'Vendor Instagram', 'Booking Platform', 'Platform Instagram', 'Access Type', 'Capacity', 'RSVP Deadline', 'Invitation Text', 'Attendance Status', 'Account Code', 'Budgeted Cost', 'Coverage Start', 'Coverage End', 'Coverage Days', 'Cost per Day', 'Actual Cost', 'Variance', 'Transaction Match', 'Budget Status', 'Description', 'Purpose', 'Reflection', 'Rating']); // VIA-01 (2026-11-30): thirty-two — BOOKED VIA · BOOKED VIA INSTAGRAM TAG after INSTAGRAM TAG · SHEET-03 (2026-11-29): thirty — COVERS FROM · COVERS TO · DAYS · DAILY COST after BUDGET · SHEET-02 (2026-11-29): twenty-six — START DATE · START TIME · END DATE · END TIME, RECURRING · FREQUENCY; PLANNED MIN · LOGGED MIN gone · // TIMESHEET-01 (Alex, 2026-11-24): twenty-one — START · END after DATE, WENT after VENDOR, nothing else moved; eighteen until then · TIMESHEET-04b (2026-11-27): twenty-three — INSTAGRAM TAG after VENDOR, NOTES after DESCRIPTION, nothing else moved; twenty-one until then · COALEVELS-01 (2026-11-27): twenty-five, in his sheet's words and order — REGION after CITY, LOCATION after COUNTRY; CATEGORY · ENTITY · TYPE · ITEMS where ACCOUNT NAME · BOOK · SUB ACCOUNT NAME · DESCRIPTION stood; COA (was ACCOUNT) before BUDGET; NOTES last — twenty-three until then // PLANWHY-01 (2026-12-04): WHY after BOOKED VIA INSTAGRAM TAG — thirty-three // RECWHAT-01 (2026-12-05): WHAT after NOTES — thirty-four head words // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE after WHY — thirty-eight head words; thirty-four until then // SHEETWORDS-01 (2026-12-21): re-pointed — the thirty-eight new names, in the same order; the old capitals until then // SHEETGROUPS-01 (2026-12-21): re-pointed — the seven groups' order, the same thirty-eight names; the old order until then
  // IDIOM-01 (Alex, 2026-10-24): eight attributes left for the shared table — written there with the caller's name (dataAttr), "ledger" here; the loop after this one holds them there.
  for (const attr of ['data-ledger', 'data-ledger-row={row.key}', 'data-ledger-cell="day"', 'data-ledger-cell="date"', 'data-ledger-cell="end-date"', 'data-ledger-cell="city"', 'data-ledger-cell="region"', 'data-ledger-cell="country"', 'data-ledger-cell="location"', 'data-ledger-cell="recurring"', 'data-ledger-cell="frequency"', 'data-ledger-cell="book"', 'data-ledger-cell="account"', 'data-ledger-cell="account-name"', 'data-ledger-cell="vendor"', 'data-ledger-cell="instagram-tag"', 'data-ledger-cell="sub-account-name"', 'data-ledger-cell="stars"', 'data-ledger-cell="description"', 'data-ledger-cell="notes"', 'data-ledger-total-notes', 'data-ledger-cell="budget"', 'data-ledger-cell="actual"', 'data-ledger-cell="variance"', 'data-ledger-cell="match"', 'data-ledger-cell="under-over"', 'data-ledger-total', 'data-ledger-total-account', 'data-ledger-total-budget', 'data-ledger-total-actual', 'data-ledger-total-variance', 'data-ledger-total-match', 'data-ledger-total-under-over', 'data-ledger-none', 'data-ledger-loading', 'data-ledger-failed']) { // SHEET-02 (2026-11-29): the END DATE, RECURRING and FREQUENCY cells; the minutes' two cells and the TOTAL row's two sums gone (data-ledger-cell="planned-minutes" · "logged-minutes" · data-ledger-total-planned-minutes · -logged-minutes until then) · TIMESHEET-04b (2026-11-27): the section carries the two new cells · COALEVELS-01 (2026-11-27): and the region's and the location's and the TOTAL row's cell under NOTES; SHEET-01 (2026-11-28): the TOTAL row's two sums and COA's cell; the notes' and the summary's attributes left with them (pinned gone below) · SHEET-04 (2026-11-30): data-ledger-period={k}, data-ledger-previous, data-ledger-anchor and data-ledger-next left with the period's controls, and data-ledger-no-first with the no-first lines (pinned gone below)
    assert.ok(s.includes(attr), `the section carries ${attr}`);
  }
  for (const attr of [`dataAttr(name, 'controls')`, `dataAttr(name, 'filter', c.key)`, `dataAttr(name, 'sort', c.key)`, `dataAttr(name, 'clear-filters')`, `dataAttr(name, 'table')`, `dataAttr(name, 'csv')`, `dataAttr(name, 'csv-why')`, `dataAttr(name, 'none-shown')`]) {
    assert.ok(t.includes(`{...${attr}}`), `the shared table carries ${attr}`);
  }
  // LEDGER-02 (Alex, 2026-10-19): sixteen cells in the head's order (ledger02.test.ts holds each against LEDGER_HEAD_WORDS); until then ten, DATE printing dayShortWords and COA the combined cell.
  inOrder(s, ['data-ledger-cell="day" title={titleOf(row, \'day\')}>', '>✕</button>}{dayLongWords(row.day)}', 'data-ledger-cell="date" title={titleOf(row, \'date\')} onClick={(e) => clickCell(e, row, \'date\')}>{boxIn(row, \'date\') ?? row.day}', 'data-ledger-cell="end-date" title={titleOf(row, \'endDate\')} onClick={(e) => clickCell(e, row, \'endDate\')}>{boxIn(row, \'endDate\') ?? row.endDay}', 'data-ledger-cell="recurring" title={titleOf(row, \'recurring\')} onClick={(e) => clickCell(e, row, \'recurring\')}>{boxIn(row, \'recurring\') ?? recurringCellWords(row)}', 'data-ledger-cell="frequency" title={titleOf(row, \'frequency\')} onClick={(e) => clickCell(e, row, \'frequency\')}>{boxIn(row, \'frequency\') ?? frequencyCellWords(row)}', 'data-ledger-cell="country" title={titleOf(row, \'country\')} onClick={(e) => clickCell(e, row, \'country\')}>{boxIn(row, \'country\') ?? CELL_WORDS.country(row)}', 'data-ledger-cell="region" title={titleOf(row, \'region\')} onClick={(e) => clickCell(e, row, \'region\')}>{boxIn(row, \'region\') ?? regionWords(row)}', 'data-ledger-cell="city" title={titleOf(row, \'city\')} onClick={(e) => clickCell(e, row, \'city\')}>{boxIn(row, \'city\') ?? CELL_WORDS.city(row)}', 'data-ledger-cell="location" title={titleOf(row, \'location\')} onClick={(e) => clickCell(e, row, \'location\')}>{boxIn(row, \'location\') ?? <>{row.segments !== null && row.segments.location !== null && <span className={CODE_CLASS}>{row.segments.location}</span>}{locationCellWords(row)}</>}', 'data-ledger-cell="book" title={titleOf(row, \'book\')} onClick={(e) => clickCell(e, row, \'book\')}>{boxIn(row, \'book\') ?? <>{row.segments !== null && row.segments.entity !== null && <span className={CODE_CLASS}>{row.segments.entity}</span>}{bookPill === null ? bookCellWords(row) : <span className={bookPill} data-ledger-pill="book">{bookCellWords(row)}</span>}</>}', 'data-ledger-cell="account-name" title={titleOf(row, \'accountName\')} onClick={(e) => clickCell(e, row, \'accountName\')}>{boxIn(row, \'accountName\') ?? <>{row.segments !== null && <span className={CODE_CLASS}>{row.segments.category}</span>}{accountPill === null ? accountNameCellWords(row) : <span className={accountPill} data-ledger-pill="account-name">{accountNameCellWords(row)}</span>}</>}', 'data-ledger-cell="sub-account-name" title={titleOf(row, \'subAccountName\', row.description)} onClick={(e) => clickCell(e, row, \'subAccountName\')}>{boxIn(row, \'subAccountName\') ?? <>{row.segments !== null && row.segments.type !== null && <span className={CODE_CLASS}>{row.segments.type}</span>}{row.description}</>}', 'data-ledger-cell="description" data-ledger-planned={plannedDescription(row) ? \'\' : undefined} title={titleOf(row, \'description\', plannedDescription(row) ? `${PLANNED_ITEMS_TITLE_WORDS} — ${noteCellWords(descriptionOf(row))}` : descriptionOf(row) ?? undefined)} onClick={(e) => clickCell(e, row, \'description\')}>{boxIn(row, \'description\') ?? noteCellWords(descriptionOf(row))}', 'data-ledger-cell="vendor" title={titleOf(row, \'vendor\', row.vendor ?? undefined)} onClick={(e) => clickCell(e, row, \'vendor\')}>{boxIn(row, \'vendor\') ?? vendorCellWords(row.vendor)}', 'data-ledger-cell="instagram-tag" title={titleOf(row, \'instagramTag\')} onClick={(e) => clickCell(e, row, \'instagramTag\')}>{boxIn(row, \'instagramTag\') ?? tagCellWords(row.instagramTag)}', 'data-ledger-cell="account" title={titleOf(row, \'account\')}>{codeCellWords(row)}', 'data-ledger-cell="budget" title={titleOf(row, \'budget\')} onClick={(e) => clickCell(e, row, \'budget\')}>{boxIn(row, \'budget\') ?? budgetCellWords(row.cents)}', 'data-ledger-cell="actual" title={titleOf(row, \'actual\')} onClick={(e) => clickCell(e, row, \'actual\')}>{boxIn(row, \'actual\') ?? actualCellWords(row)}', 'data-ledger-cell="variance" title={titleOf(row, \'variance\')}>{varianceCellWords(row.varianceCents)}', 'data-ledger-cell="match" title={titleOf(row, \'match\', matchCellTitle(row.match) ?? undefined)}>', '<span data-ledger-match>{matchCellWords(row.match)}</span>', 'data-ledger-link={row.key}', 'data-ledger-cell="under-over" title={titleOf(row, \'underOver\')}>{underOverWords(row.varianceCents)}', 'data-ledger-cell="notes" title={titleOf(row, \'notes\', row.notes ?? undefined)} onClick={(e) => clickCell(e, row, \'notes\')}>{boxIn(row, \'notes\') ?? noteCellWords(row.notes)}', 'data-ledger-cell="stars" title={titleOf(row, \'stars\')} onClick={(e) => clickCell(e, row, \'stars\')}>{boxIn(row, \'stars\') ?? starsCellWords(row.rating)}'], 'the cells, each its words, in the sheet’s order'); // SHEET-02 (2026-11-29) (PART 2): END DATE's cell opens as its box · SHEET-02 (2026-11-29): END DATE after DATE (START TIME and END TIME pinned in timesheet01); RECURRING and FREQUENCY after LOCATION; the minutes' two cells gone — COA follows STARS (PLANNED MIN · LOGGED MIN between them until then) · COALEVELS-01 (2026-11-27): the sheet's order — CITY · REGION · COUNTRY · LOCATION, then CATEGORY · ENTITY · TYPE · ITEMS, the COA after LOGGED MIN, NOTES last; a level's code before its word in four cells; a cut cell says itself whole in its title — 'the eighteen cells, each its words', in the app's order, until then. LEDGER-04: row.description under SUB ACCOUNT NAME, row.note under DESCRIPTION. TIME-03: the minutes after STARS. TIMESHEET-03 (Alex, 2026-11-24): BOOK and ACCOUNT NAME print the same words in a pill, or bare when blank — `data-ledger-cell="book" title={titleOf(row, \'book\')}>{bookCellWords(row)}` and `data-ledger-cell="account-name">{accountNameCellWords(row)}` until then · TIMESHEET-04b (2026-11-27): the tag's cell after vendor's; DESCRIPTION prints what descriptionOf says of the row (a plan row's planned items, a recorded row's note — `{noteCellWords(row.note)}` until then), marked and titled when planned; the notes cell after it; EDIT-01 (2026-11-28): every cell carries a title now — why it never opens, why it does not open here, or its own — and a cell he types its click and its box; EDIT-01 (2026-11-28) (PART 4): the DAY cell starts with the row's ✕ (none on a row with nothing to delete) — the weekday after it; EDIT-02 (2026-11-28) (PART 1): the cell opens as its box — its click, and its box before what it prints // SHEETGROUPS-01 (2026-12-21): re-pointed — the same cells, each with its words, in the seven groups' order (ledgerColumns.ts LEDGER_GROUPS); the old order until then
  assert.match(s, /actualTone\(delta\.over\)/, 'the ACTUAL cell in the row’s tone (deltaWords), as the card');
  // LEDGER-02 (Alex, 2026-10-19): the TOTAL row's ACTUAL cell is the amount alone — the words span (totals.words, against the recorded rows' budgets) left it; VARIANCE and UNDER / OVER follow, from the two totals.
  inOrder(s, ['<tfoot>', '{TOTAL_WORDS}', 'budgetCellWords(total.cents)', 'budgetCellWords(totals.actualCents)}</td>', 'varianceCellWords(totals.varianceCents)', 'data-ledger-total-match', 'underOverWords(totals.varianceCents)'], 'the TOTAL row under the table'); // ROW-02 (2026-11-30) (PART 3): TOTAL’s BUDGET by the booking rule (totalBudgetOf) — `totals.budgetCents` until then
  assert.doesNotMatch(s, /data-ledger-total-words|\{totals\.words\}/, 'the TOTAL row prints no delta words since LEDGER-02 (the summary still prints each group’s)');
  // LEDGER-04 (Alex, 2026-10-20): the lines sit inside the notes toggle's open state (data-ledger-notes-toggle, then {notesOpen && (), each shown when its count is above 0 — the same words, in the same order. Moved, not loosened.
  for (const gone of ['data-ledger-notes', 'data-ledger-said', 'data-ledger-summary', 'data-ledger-by=', 'data-ledger-group', 'data-ledger-notes-toggle', '{notesOpen && (', 'data-ledger-said', 'noLineWords(answer.read.value.said.noLine, answer.read.value.said.doubled)', 'noStayWords(answer.read.value.said.noStay)', 'unplacedWords(answer.read.value.said.unplaced)', 'notRecordedWords(answer.read.value.said.notRecorded)', 'answer.read.value.said.notPlaced > 0 && <p', 'notPlacedWords(answer.read.value.said.notPlaced)', '{TODAY_RULE_WORDS}', '{EVERY_BOOK_WORDS}']) assert.equal(s.includes(gone), false, `${gone} — nothing is said under the table`); // SHEET-01 (2026-11-28): re-pointed to its absence — the notes and the summary under the table are gone
  for (const gone of ['{SUMMARY_TITLE_WORDS}', 'GROUP_KEYS.map((g)', '<th className={head}>{GROUP_WORDS[by]}</th>', 'SUMMARY_HEAD_WORDS.map', 'daysWords(g.days)', 'budgetCellWords(g.totals.budgetCents)', 'budgetCellWords(g.totals.actualCents)', '{g.totals.words}', 'perDayWords(g.perDayCents)', 'averageStarsWords(g.stars)', 'hoursWords(g.totals.plannedMinutes)', 'hoursWords(g.totals.loggedMinutes)']) assert.equal(s.includes(gone), false, `${gone} — the summary is gone`); // TIME-03: the hours after STARS; SHEET-01 (2026-11-28): re-pointed to its absence — the notes and the summary under the table are gone
  assert.doesNotMatch(s, /setBy|useState<GroupKey>/, 'no grouping — the summary is gone'); // SHEET-01 (2026-11-28): re-pointed to its absence — the notes and the summary under the table are gone
  assert.doesNotMatch(s, /PERIOD_KINDS|data-ledger-period=|data-ledger-previous|data-ledger-anchor|data-ledger-next|type="date"|data-ledger-no-first/, 'no period chips, no ‹ ›, no date box, no no-first line'); // SHEET-04 (Alex, 2026-11-30): the chips (`{PERIOD_KINDS.map((k) => (`) until then
  // LEDGER-04 (Alex, 2026-10-20): the three dropdowns are gone — a ▾ on every header opens the column's popover (ledger04.test.ts); a new period still starts with every filter off (SHEET-04, 2026-11-30: no period now — no reset, below).
  assert.doesNotMatch(s, /<select|<option/, 'no dropdown');
  assert.doesNotMatch(s, /setFilters\(NO_COLUMN_FILTERS\);\n\s*setOpenFilter\(null\);\n\s*\}, \[period/, 'no new period, so no reset on one — a re-read keeps the filters'); // SHEET-04 (2026-11-30): 'a new period starts with every filter off' until then
  assert.doesNotMatch(s, /disabled=\{kind === 'all'/, 'nothing steps — ALL is the one span'); // SHEET-04 (2026-11-30): 'ALL does not step' (‹ › disabled on ALL) until then
  // No sentence of its own: every string the section prints is a constant or a words function of the rules file, or the card's own day words.
  const printed = [...s.matchAll(/>\{([^}]+)\}<\//g)].map((m) => m[1]);
  assert.ok(printed.length > 20);
  for (const p of printed) assert.doesNotMatch(p, /^'[^']*'$|^"[^"]*"$|^`[^`]*`$/, `${p} is not a literal sentence`);
  assert.doesNotMatch(s, />[A-Za-z][^<>{}]*[a-z][^<>{}]*</, 'no bare prose between tags');
  assert.doesNotMatch(s, /<StageStrip|<ProofStrip|HubCalendar/, 'no strip, no grid (the two-lists law walks this tree)');
  assert.equal(LEDGER_TITLE_WORDS, 'Time sheet'); // TIMESHEET-01 (Alex, 2026-11-24): 'Task ledger' until then; LEDGER-02 (Alex, 2026-10-19): 'City ledger' before that — "it's really a Task Ledger, not a City Ledger"
  assert.equal(LEDGER_LOADING_WORDS, 'reading the ledger…');
  assert.equal(ledgerFailedWords('x'), 'The ledger could not be read — x');
  assert.equal(NO_ROWS_SHOWN_WORDS, 'no row matches the filters');
  assert.equal(SUMMARY_TITLE_WORDS, 'over time, by place and by entity'); // COALEVELS-01 (2026-11-27): his sheet's word for the book — 'over time, by place and by book' until then. LEDGER-02: 'over time and by place' before that
  assert.deepEqual(SUMMARY_HEAD_WORDS, ['DAYS', 'BUDGET', 'ACTUAL', 'UNDER / OVER', 'ACTUAL PER RECORDED DAY', 'STARS', 'PLANNED HOURS', 'LOGGED HOURS']); // TIME-03: PLANNED HOURS · LOGGED HOURS
  assert.equal(TOTAL_WORDS, 'TOTAL');
  assert.doesNotMatch(s, /\b(bg-black|bg-panel|bg-brand-red|bg-brand-gold|bg-brand-green)\b/, 'no dark fill (the repaint law)');
});

// TIME-01 (Alex, 2026-10-19): the ledger moved to /time with the day card — under the card, above the pipeline; the Tasks page
// keeps the LEDGER-01 ruling in its history and mounts it no more (time01.test.ts holds the split).
// TIME-02 (2026-10-19): the content pipeline beneath the ledger is retired — the ledger is the last section of /time.
test('T6 the ledger mounts first on /time (HOME-01: the day card is on the dashboard); the two-lists law holds both containers, with the dated rulings', () => {
  const page = code('src/app/time/page.tsx');
  assert.match(page, /import LedgerSection from '@\/components\/workbench\/operations\/ledger\/LedgerSection';/);
  // JOURNAL-07 (Alex, 2026-10-24): the two journal tables mount under the ledger — the /time container is four (TIME_MOUNTS), the ledger still the section after the card.
  // HOME-01 (Alex, 2026-10-24): the card left for the dashboard — the ledger is the first mount of /time.
  assert.match(page, /data-tool-page="Time">\n\s*<LedgerSection \/>\n\s*<\/div>/); // SHEET-01 (2026-11-28): the page mounts the ledger alone — the two journal tables after it until then
  assert.equal((page.match(/<LedgerSection \/>/g) ?? []).length, 1, 'mounted once');
  assert.match(comments(PAGE), /LEDGER-01 \(Alex, 2026-10-16\) — THE CITY LEDGER is the fourth section, under\s*\n\s*\* Routines/);
  assert.doesNotMatch(code(PAGE), /LedgerSection/, 'the Tasks page mounts it no more');
  const law = code(LAW);
  assert.match(law, /const WORK_LOG_MOUNT = '<WorkLogTable \/>';/); // WORK-01d (2026-10-25): three tables on /tasks; EXPENSES-01 (2026-10-25): two — ROUTINE EXPENSES is /expenses' · WORKLOG-01b (2026-12-22): re-pointed — the Tasks container mounts the work log alone; THE WORK and PROJECTS left the page (TWO_LISTS_MOUNTS ['<SectionE_Work />', '<SectionD_ProjectBacklog />'] until then)
  // HOME-01 (Alex, 2026-10-24): TIME_MOUNTS is the three — the ledger, then the morning and the evening journal tables; the card is the Runway panel's.
  assert.match(law, /const TIME_MOUNTS = \['<LedgerSection \/>'\];/); // SHEET-01 (2026-11-28): the page is the table — the ledger alone; the two journal tables after it until then
  assert.match(law, /timeMounts\.join\(' '\) !== 'LedgerSection'/, 'exactly the ledger on /time (SHEET-01; the three until then — HOME-01; TIME-02; JOURNAL-07)'); // SHEET-01 (2026-11-28): exactly the ledger
  assert.match(comments(LAW), /LEDGER-01 — the ruling \(Alex, 2026-10-16\): the city ledger is a fourth section, under Routines/);
  // The rules file is pure: no fetch, no clock of its own, no Prisma, no React; the clock is handed in.
  const rules = code(RULES);
  assert.doesNotMatch(rules, /\bfetch\b|new Date\(\)|Date\.now\(|@prisma\/client|from 'react'|from 'next/, 'pure');
  assert.match(rules, /readonly now: Date;/);
  // TIMESHEET-02 (Alex, 2026-11-24, ruling F.2): the note that counted the stops not recorded had a loop of its own over the budget lines — its two gates,
  // `if (read.address.instant.getTime() >= input.now.getTime()) continue;` and `if (!isStop(role)) continue;`, were pinned here until then. The note now counts the
  // rows that read "not recorded" on the sheet, so the same two rules are the sheet's: WENT against the clock handed in, and an all-day line taking no record.
  assert.match(rules, /went: noRecordWords !== null \? null : Date\.parse\(instant\) >= input\.now\.getTime\(\) \? PLANNED_WORD : NOT_RECORDED_WORDS,/, '"already past" against the clock handed in');
  assert.match(rules, /notRecorded: sheet\.filter\(\(row\) => wentOf\(row\) === NOT_RECORDED_WORDS\)\.length,/, 'the note is the count of those rows');
  assert.match(rules, /const allDay = !isStop\(role\);/);
  assert.match(rules, /const noRecordWords = allDay \? NOT_A_STOP_RECORD_WORDS\s*\n/, 'an all-day line is in the plan, not a stop');
  assert.doesNotMatch(rules, /read\.address\.instant\.getTime\(\) >= input\.now\.getTime\(\)|if \(!isStop\(role\)\) continue;/, 'the loop that counted apart is gone');
  // SUPERSEDE-01b (2026-11-08): the plan takes marked lines — the task ledger states its lines unmarked (markLines over no marks).
  assert.match(rules, /const plan = dayPlanOf\(\{ view: \{ kind: 'day', day \}, lines: markLines\(\[\.\.\.input\.lines, \.\.\.opened\], new Map\(\)\), notPlaced: input\.notPlaced, open: input\.open, routines: input\.routines, tasks: new Map\(\), vendors: input\.vendors \}\);/, 'the vendor by the plan’s grain — planLines.ts’s rule, reused'); assert.match(rules, /const opened: readonly BudgetLine\[\] = input\.open\.map\(\(o\) => \(\{ entityId: o\.entityId, code: o\.code, day: o\.day, cents: OPEN_LINE_CENTS, source: o\.source, sourceId: o\.sourceId \}\)\);/); // PASTE-03 (2026-11-28): the one reader is handed BOTH — the Budget's lines and each occurrence that carries no money as a line of its own shape — and is told the open ones (a vendor at one is not stranded); the lines alone until then
  assert.match(rules, /const exact = linesByDay\.get\(day\)\?\.get\(key\) \?\? \[\];\n\s*const line = exact\.length === 1 \? exact\[0\] : null;/, 'the card’s match: one line at the exact instant');
  assert.match(rules, /description: line !== null \? stopName\(\{ line: line\.line, label: line\.label \}\) : stopName\(\{ line: r\.activity, label: r\.routineName \}\),/, 'the card’s bold name, either way');
  assert.ok(rules.includes('const place = placeOf(r.routineId, key);') && rules.includes('place: placeOf(routineId, key),'), 'a row’s place is its routine’s own — a record’s and a plan line’s'); // ROWPLACE-01 (2026-11-30): `place: stay === null ? null : placeParts(stay.place),` — the covering trip's — until then
  // LEDGER-02 (Alex, 2026-10-19): the ACTUAL cell is the amount alone (planDollars) — until then rowActualWords(row.actualCents, row.cents), the card's words with the delta.
  assert.match(rules, /row\.actualCents === null \? BLANK : planDollars\(row\.actualCents\)/, 'the ACTUAL amount in the card’s dollars');
  assert.doesNotMatch(rules, /rowActualWords\(/, 'no delta in the ACTUAL cell since LEDGER-02');
});
