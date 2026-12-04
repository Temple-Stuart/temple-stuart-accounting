/**
 * BLOG-LIVE-01 (Alex, 2026-12-04) — A STOP AFTER THE TRIP LOG'S LAST IS DRAWN FROM THE TIME SHEET'S OWN ROWS, IN THE TRIP POST'S OWN FORMAT.
 *
 * PART 1 — THE READER AND THE ONE READ. src/lib/liveStops.ts works the live stops out of the sheet's rows: the privacy list, the seam,
 * a stop and its id, its rows, what a row hands over, the stop's figures. src/lib/liveStopWords.ts holds the page's new words.
 * src/lib/liveStopsRead.ts is the one read — the sheet's own two functions, called as the ledger GET calls them — and
 * src/lib/liveStopsLoad.ts keeps it a minute for the one account. The build law's clause holds all of it by reading the source.
 *
 * The sheet rows are BUILT THE WAY THE SUITE BUILDS THEM: the Time sheet's own answer function (ledgerAnswer.ts taskLedgerAnswerOf)
 * driven over a stand-in client — items01.test.ts P2-I1's and row02.test.ts P3-T3's stand-in, with reads01b.test.ts's record of each
 * call's where — so every row a test reads is a row the sheet really builds. The pure rules are DRIVEN; the loader, the law and the
 * routes are read from source with comments stripped (TEST-TRUTH-01). No database, no request, no clock.
 *
 * Made-up everything: a place ("Port Lark, Gull Coast, Lowland"), vendors ("Harbor Hostel", "Blue Gull Noodles", "Tin Roof Bar"),
 * tags, accounts' names, 2027 days and amounts.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';
import { code, comments } from '../sourceText';
import { specsOf } from './importReader';
import { WAS_HERE, type WasHereRow } from '../wasHere';
import { allSpanAsked, taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import { BOOK_WORDS, EVEN_WORDS, OVER_WORDS, PLANNED_WORD, UNDER_WORDS, WENT_WORD, allSpanOf, type LedgerSheetRow } from '../operations/ledger';
import { NOT_RECORDED_WORDS, SKIPPED_WORD } from '../operations/stopRecord';
import { LOCATION_CLASSES } from '../operations/locationClass';
import { NOT_IN_LOG, STOP_COST_LABELS } from '../tripPostWords';
import { JOIN, REST_LABEL, ROUTINE_INTRO, SECTION_WORDS, TILE_LABELS } from '../tripPostPageWords';
import {
  LIVE_STOP_ACCOUNTS, LIVE_STOP_DAY_ACCOUNTS, LIVE_STOP_FACTS, LIVE_STOP_FLIGHT_ACCOUNT, LIVE_STOP_SAID, LIVE_STOP_STAY_ACCOUNT, LiveStopsError, liveIdTakenWords, liveNoSlugWords,
  livePartOf, livePasses, liveSlug, liveStopsOf, type LiveStop, type LiveStopRow, type LiveStopsAnswer,
} from '../liveStops';
import {
  LIVE_BOOKED_LABEL, LIVE_BROWSER_TITLE_TAIL, LIVE_EVERY_DAY_LABEL, LIVE_MAP_WORDS, LIVE_NOTHING_PICKED, LIVE_NO_AMOUNT, LIVE_NO_ROWS_WORDS, LIVE_REST_TEXT, LIVE_SECTION_KEYS,
  LIVE_SHARE_LABEL, LIVE_SHARE_UNIT, LIVE_STATE_WORDS, LIVE_TILE_LABELS, LIVE_TOTAL_LABEL, LiveStopWordsError, liveChipWords, liveClockWords, liveCostWords, liveCountWords,
  liveDatesWords, liveMapHref, liveMetadataWords, livePartCostWords, livePartKeyWords, livePlaceLine, liveReadDay, liveReadWords, liveRoutineBarWords, liveRowFootWords, liveRowLabel,
  liveRowNameWords, liveRowStateWords, liveRowWhenWords, liveSectionWords, liveShareWords, liveSpanWords, liveStateWords, liveTagHref, liveTileWords, liveTitleWords, liveTotalWords,
  liveWeekWords,
} from '../liveStopWords';
import { readLiveStops } from '../liveStopsRead';

const READER = 'src/lib/liveStops.ts';
const WORDS = 'src/lib/liveStopWords.ts';
const READ = 'src/lib/liveStopsRead.ts';
const LOAD = 'src/lib/liveStopsLoad.ts';
const LAW = 'scripts/assert-tool-registry.ts';
const ANSWER = 'src/lib/operations/ledgerAnswer.ts';
const LEDGER_ROUTE = 'src/app/api/operations/ledger/route.ts';
const HOME_LEDGER_ROUTE = 'src/app/api/home-ledger/route.ts';
const PAGE = 'src/app/my-trip/[id]/page.tsx';
const CALENDAR_GRID = 'src/components/shared/CalendarGrid.tsx';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const thrown = (run: () => unknown): Error => { try { run(); } catch (error) { if (error instanceof Error) return error; return assert.fail(`it threw ${String(error)}, no Error`); } return assert.fail('it did not throw'); };

// ── THE STAND-IN CLIENT, AND THE SHEET IT YIELDS ─────────────────────────────

const OWNER = 'owner-made-up-1';
const ZONE = 'UTC';
const PORT_LARK = 'Port Lark, Gull Coast, Lowland';
const SALT_FLATS = 'Salt Flats, Lowland';
const d0 = (day: string): Date => new Date(`${day}T00:00:00.000Z`);
const clockDate = (clock: string): Date => new Date(`1970-01-01T${clock}:00.000Z`);

/** A one-off (or, with `rule`, a repeating plan) of one line, as the sheet's own tables hold it. */
interface Plan {
  readonly id: string;
  /** The line's activity — the row's TYPE. */
  readonly kind: string;
  /** The line's chart code. */
  readonly account: string;
  readonly day: string;
  /** 'HH:MM'; null — a charge on its date (an all-day line). 10:00 unless said. */
  readonly start?: string | null;
  /** The line's planned minutes. 180 unless said. */
  readonly minutes?: number | null;
  /** The line's budget, in dollars. 10 unless said; null — none. */
  readonly dollars?: number | null;
  readonly place?: string | null;
  readonly location?: string | null;
  /** The book: 'P' Personal unless said; 'B' the made-up shop's; 'X' no book of the owner's — its record is joined to no line. */
  readonly entity?: string;
  readonly covers?: readonly [string, string];
  /** The line's own ITEMS. */
  readonly items?: string | null;
  readonly rule?: string;
  readonly endDay?: string;
  readonly vendor?: { readonly name: string; readonly tag?: string | null; readonly via?: string | null; readonly viaTag?: string | null; readonly why?: string | null; readonly items?: string | null };
  readonly record?: { readonly outcome: 'done' | 'skipped'; readonly cents?: number | null; readonly rating?: number | null; readonly note?: string | null; readonly notes?: string | null; readonly id?: string };
}

const startOfPlan = (p: Plan): string | null => (p.start === undefined ? '10:00' : p.start);
const minutesOfPlan = (p: Plan): number | null => (p.minutes === undefined ? 180 : p.minutes);
const entityOfPlan = (p: Plan): string => (p.entity === undefined ? 'P' : p.entity);
const nameOfPlan = (p: Plan): string => `${p.kind} · ${p.day}`;
const slugOf = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** The routine row — one row serves the loader's read and the roles read, as items01's and row02's stand-ins hold it. */
function routineRowOf(p: Plan) {
  const start = startOfPlan(p);
  const once = start === null ? 'FREQ=DAILY;COUNT=1' : `FREQ=DAILY;COUNT=1;BYHOUR=${Number(start.slice(0, 2))};BYMINUTE=${Number(start.slice(3, 5))}`;
  return {
    id: p.id, entity_id: entityOfPlan(p), name: nameOfPlan(p), role: start === null ? 'all_day' : 'place', location_class: p.location === undefined ? 'travel' : p.location, place: p.place === undefined ? PORT_LARK : p.place, is_active: true,
    start_date: d0(p.day), end_date: d0(p.endDay === undefined ? p.day : p.endDay), removed_days: [], covers_from: p.covers === undefined ? null : d0(p.covers[0]), covers_to: p.covers === undefined ? null : d0(p.covers[1]),
    budget_amount: null, coa_code: null, schedule_rrule: p.rule === undefined ? once : p.rule, timezone: ZONE, start_time: start === null ? null : clockDate(start), end_time: null,
    steps: [{ id: `${p.id}-line`, is_active: true, budget_amount: p.dollars === undefined ? 10 : p.dollars, coa_code: p.account, step_order: 0, activity: p.kind, time_of_day: null, duration_minutes: minutesOfPlan(p), items: p.items === undefined ? null : p.items }],
  };
}

/** The plan-vendor row of a plan that names a vendor — for every occurrence of its line. */
function vendorRowsOf(p: Plan): unknown[] {
  if (p.vendor === undefined) return [];
  const v = p.vendor;
  const via = v.via === undefined || v.via === null ? null : { id: `v-${slugOf(v.via)}`, vendor_name: v.via, instagram_tag: v.viaTag === undefined ? null : v.viaTag };
  return [{
    id: `pv-${p.id}`, routine_id: null, step_id: `${p.id}-line`, task_id: null, occurrence_at: null, items: v.items === undefined ? null : v.items,
    vendor: { id: `v-${slugOf(v.name)}`, vendor_name: v.name, entity_id: entityOfPlan(p), instagram_tag: v.tag === undefined ? null : v.tag }, booked_via_id: via === null ? null : via.id, booked_via: via, why: v.why === undefined ? null : v.why,
    routine: null, step: { activity: p.kind, routine_id: p.id, routine: { name: nameOfPlan(p), timezone: ZONE } }, task: null,
  }];
}

/** The stop record of a plan that has one, at its line's own instant. */
function recordRowsOf(p: Plan): unknown[] {
  if (p.record === undefined) return [];
  const start = startOfPlan(p);
  if (start === null) return assert.fail(`${p.id}: an all-day line takes no record`);
  const r = p.record;
  const at = new Date(`${p.day}T${start}:00.000Z`);
  return [{
    id: r.id === undefined ? `rec-${p.id}` : r.id, routine_id: null, step_id: `${p.id}-line`, occurrence_at: at, outcome: r.outcome, done_at: new Date(at.getTime() + 60 * 60_000),
    actual_cents: r.cents === undefined ? null : r.cents, rating: r.rating === undefined ? null : r.rating, note: r.note === undefined ? null : r.note, notes: r.notes === undefined ? null : r.notes, actual_minutes: null,
    routine: null, step: { activity: p.kind, time_of_day: null, duration_minutes: minutesOfPlan(p), routine_id: p.id, routine: { name: nameOfPlan(p), timezone: ZONE, role: 'place' } },
  }];
}

/** The made-up chart: the five accounts, one more of the Personal book, and one of the shop's. */
const CHART = ([['P', '9100', 'Trip Flights'], ['P', '9200', 'Trip Lodging'], ['P', '9500', 'Trip Meals'], ['P', '9600', 'Trip Rides'], ['P', '9960', 'Trip Outings'], ['P', '6150', 'Pantry'], ['P', '9400', 'Trip Shows'], ['B', '9500', 'Client Meals']] as const)
  .map(([entity, accountCode, name]) => ({ id: `acct-${entity}-${accountCode}`, entity_id: entity, code: accountCode, name, account_type: 'expense', balance_type: 'D' }));
const ENTITIES = [{ id: 'B', name: 'Lark Shop', entity_type: 'sole_prop' }, { id: 'P', name: 'Personal', entity_type: 'personal' }];

type Call = { readonly table: string; readonly method: string; readonly where: unknown };
type Tables = Readonly<Record<string, readonly unknown[]>>;
const tablesOf = (plans: readonly Plan[]): Tables => ({
  entities: ENTITIES, chart_of_accounts: CHART, chart_of_sub_accounts: [], operations_routines: plans.map(routineRowOf), planned_item_vendors: plans.flatMap(vendorRowsOf),
  operations_stop_records: plans.flatMap(recordRowsOf).sort((a, b) => (a as { occurrence_at: Date }).occurrence_at.getTime() - (b as { occurrence_at: Date }).occurrence_at.getTime()), planned_item_links: [],
});

/** The stand-in client: each table hands its rows — the routines a book's alone when the loader asks by book — and every call's where is kept. */
function standIn(tables: Tables, calls: Call[] = []) {
  const latest = (days: readonly (Date | null)[]): Date | null => days.reduce<Date | null>((max, day) => (day !== null && (max === null || day > max) ? day : max), null);
  const earliest = (days: readonly (Date | null)[]): Date | null => days.reduce<Date | null>((min, day) => (day !== null && (min === null || day < min) ? day : min), null);
  const db: Record<string, unknown> = {};
  for (const table of Object.keys(tables)) {
    db[table] = {
      findMany: async (args: { where?: { entity_id?: unknown; end_date?: unknown } }) => {
        calls.push({ table, method: 'findMany', where: args.where });
        const where = args.where;
        if (table !== 'operations_routines' || where === undefined) return [...tables[table]];
        if (typeof where.entity_id === 'string') return tables[table].filter((row) => (row as { entity_id: string }).entity_id === where.entity_id);
        if (where.end_date === null) return tables[table].filter((row) => (row as { end_date: Date | null }).end_date === null);
        return [...tables[table]];
      },
      findFirst: async (args: { where?: unknown }) => { calls.push({ table, method: 'findFirst', where: args.where }); return tables[table].length === 0 ? null : tables[table][0]; },
      aggregate: async (args: { where?: unknown }) => {
        calls.push({ table, method: 'aggregate', where: args.where });
        const rows = tables[table] as readonly { start_date: Date | null; end_date: Date | null; covers_to: Date | null }[];
        return { _min: { start_date: earliest(rows.map((r) => r.start_date)) }, _max: { end_date: latest(rows.map((r) => r.end_date)), covers_to: latest(rows.map((r) => r.covers_to)) } };
      },
    };
  }
  return db as unknown as Parameters<typeof taskLedgerAnswerOf>[0];
}

/** The sheet of a set of plans, as the ledger GET's all=1 reads it: ALL's span, then the answer — read at 08:00 UTC on `today`. */
async function sheetOf(plans: readonly Plan[], today: string): Promise<readonly LedgerSheetRow[]> {
  const db = standIn(tablesOf(plans));
  const span = await allSpanAsked(db, OWNER, today);
  if (!span.ok) return assert.fail(`the fixture's span was refused: ${span.message}`);
  return (await taskLedgerAnswerOf(db, OWNER, { from: span.from, to: span.to }, new Date(`${today}T08:00:00.000Z`))).sheet;
}

/** A typed stop, made up: its id, its start and its end. */
const typedStop = (id: string, start: string, end: string | null): WasHereRow => ({ id, city: 'Old Quay', country: 'Lowland', countryCode: 'LL', start, end, experienceId: null, line: null, image: null, writtenOn: '2027-01-02', did: [], learned: [], events: [] });
/** The made-up typed log: two stops, the later ending 2027-03-04 — the seam. */
const TYPED: readonly WasHereRow[] = [typedStop('old-quay-2027-02', '2027-02-20', '2027-03-04'), typedStop('first-cove-2027-02', '2027-02-01', '2027-02-20')];
const SEAM = '2027-03-04';
const BEFORE = '2027-03-01';
const readAtOf = (today: string): string => `${today}T08:00:00.000Z`;

async function liveOf(plans: readonly Plan[], today: string = BEFORE, typed: readonly WasHereRow[] = TYPED): Promise<LiveStopsAnswer> {
  return liveStopsOf(await sheetOf(plans, today), typed, { today, readAt: readAtOf(today) });
}
const onlyStop = (answer: LiveStopsAnswer): LiveStop => { assert.equal(answer.stops.length, 1, 'one live stop'); return answer.stops[0]; };

// ── THE MADE-UP TRIP ─────────────────────────────────────────────────────────
// Port Lark, 2027-03-04 → 2027-03-13: nine nights. A flight in the day before, the stay, a shuttle on a date, a pass that holds booking
// days — and four things a day on three of its days.

const FROM = '2027-03-04';
const TO = '2027-03-13';
const STAY: Plan = { id: 'stay', kind: 'Harbor Hostel', account: '9200', day: FROM, start: '15:00', minutes: null, dollars: 360, covers: [FROM, TO], vendor: { name: 'Harbor Hostel', tag: 'made.up_harborhostel', why: 'a bunk by the harbor wall' } };
const FLIGHT: Plan = { id: 'flight', kind: 'Flight', account: '9100', day: '2027-03-03', start: '09:00', minutes: 240, dollars: 420, covers: [FROM, TO], vendor: { name: 'Lowland Air', via: 'Farefinch' } };
const SHUTTLE: Plan = { id: 'shuttle', kind: 'Harbor Shuttle', account: '9600', day: '2027-03-05', start: null, minutes: null, dollars: 15 };
const PASS: Plan = { id: 'pass', kind: 'Reef Pass', account: '9960', day: '2027-03-05', start: '08:00', minutes: 60, dollars: 60, covers: ['2027-03-05', '2027-03-08'], items: 'three days of the reef' };
const dayPlans = (day: string): Plan[] => [
  { id: `brunch-${day}`, kind: 'Brunch', account: '9500', day, start: '10:00', minutes: 180, dollars: 10, vendor: { name: 'Blue Gull Noodles', tag: 'made.up_bluegull', why: 'closest bowl to the ferry', items: 'Noodle bowl' } },
  { id: `outing-${day}`, kind: 'Outing', account: '9960', day, start: '13:00', minutes: 300, dollars: 25 },
  { id: `dinner-${day}`, kind: 'Dinner', account: '9500', day, start: '18:00', minutes: 180, dollars: 15, vendor: { name: 'Tin Roof Bar', why: 'the only kitchen open late' } },
  { id: `night-${day}`, kind: 'Night Out', account: '9960', day, start: '21:00', minutes: 180, dollars: 20 },
];
const THREE_DAYS = ['2027-03-04', '2027-03-05', '2027-03-06'];
const TRIP: readonly Plan[] = [FLIGHT, STAY, SHUTTLE, PASS, ...THREE_DAYS.flatMap(dayPlans)];
const dollars = (plans: readonly Plan[]): number => plans.reduce((sum, p) => sum + (p.dollars === undefined ? 10 : p.dollars === null ? 0 : p.dollars) * 100, 0);

// ═════════════════════════════════════════════════════════════════════════════
// PART 1 — THE READER AND THE ONE READ
// ═════════════════════════════════════════════════════════════════════════════

test('P1-L1 privacy: a row on any other account, on another book, at homebase, with no line or with no place is nowhere in the answer — not handed over, not counted, not named; the five and no other', async () => {
  assert.deepEqual([...LIVE_STOP_ACCOUNTS], ['9100', '9200', '9500', '9600', '9960'], 'exactly these five, in this order');
  assert.equal(LIVE_STOP_STAY_ACCOUNT, '9200');
  assert.ok((LIVE_STOP_ACCOUNTS as readonly string[]).includes(LIVE_STOP_STAY_ACCOUNT) && (LIVE_STOP_ACCOUNTS as readonly string[]).includes(LIVE_STOP_FLIGHT_ACCOUNT));
  assert.match(code(CALENDAR_GRID), /const LODGING_COA_CODE = '9200';/, 'the code the calendar holds privately — the two are equal');
  assert.match(comments(READER), /privacy — 2026-12-04/);
  assert.equal(count(comments(READER), 'privacy — 2026-12-04'), 2, 'the comment on both says privacy and the date');
  // Five rows that fail, each with a string of its own — inside the stay's dates, at its place where they have one.
  const FAILS: readonly Plan[] = [
    { id: 'fail-account', kind: 'Quillmart Run', account: '6150', day: '2027-03-05', vendor: { name: 'Quillmart Grocer', why: 'the pantry was bare' } },
    { id: 'fail-book', kind: 'Client Lunch', account: '9500', day: '2027-03-05', entity: 'B', vendor: { name: 'Ledger House Cafe' } },
    { id: 'fail-homebase', kind: 'Porch Brunch', account: '9500', day: '2027-03-06', location: 'homebase', vendor: { name: 'Back Porch Griddle' } },
    { id: 'fail-noplace', kind: 'Nowhere Brunch', account: '9500', day: '2027-03-06', place: null, vendor: { name: 'Roadside Skillet' } },
    { id: 'fail-noline', kind: 'Loose Supper', account: '9500', day: '2027-03-06', start: '19:00', entity: 'X', record: { outcome: 'done', cents: 777, note: 'Unjoined bowl' } },
  ];
  const sheet = await sheetOf([...TRIP, ...FAILS], BEFORE);
  const failing = sheet.filter((row) => !livePasses(row));
  assert.deepEqual(failing.map((row) => row.description).sort(), ['Client Lunch', 'Loose Supper', 'Nowhere Brunch', 'Porch Brunch', 'Quillmart Run'], 'the sheet holds the five, and each fails');
  assert.deepEqual(failing.map((row) => [row.description, row.book === BOOK_WORDS.personal, row.location, row.segments === null ? null : row.segments.category, row.place === null]).sort(), [
    ['Client Lunch', false, 'travel', '9500', false], ['Loose Supper', false, null, null, false], ['Nowhere Brunch', true, 'travel', '9500', true], ['Porch Brunch', true, 'homebase', '9500', false], ['Quillmart Run', true, 'travel', '6150', false],
  ], 'each fails on its own count: the book, no line at all, no place, the Location, the account');
  const withFails = liveStopsOf(sheet, TYPED, { today: BEFORE, readAt: readAtOf(BEFORE) });
  const text = JSON.stringify(withFails);
  for (const own of ['Quillmart Run', 'Quillmart Grocer', 'the pantry was bare', 'Pantry', 'Client Lunch', 'Ledger House Cafe', 'Client Meals', 'Porch Brunch', 'Back Porch Griddle', 'Nowhere Brunch', 'Roadside Skillet', 'Loose Supper', 'Unjoined bowl']) {
    assert.equal(text.includes(own), false, `${own} is nowhere in the answer`);
  }
  assert.deepEqual(withFails, await liveOf(TRIP), 'not counted, not summed: the answer is the trip’s own, to the last figure');
  assert.equal(withFails.unplaced, 0, 'a row that fails is no unplaced row either');
  // The five and no other: a row passes on each of the five, and on no sixth the chart holds.
  const passOn = async (accountCode: string): Promise<boolean> => (await sheetOf([{ id: 'one', kind: 'One Row', account: accountCode, day: '2027-03-05' }], BEFORE)).every(livePasses);
  for (const five of LIVE_STOP_ACCOUNTS) assert.equal(await passOn(five), true, `${five} passes`);
  for (const sixth of ['9400', '6150']) assert.equal(await passOn(sixth), false, `${sixth} is not one of the five`);
  assert.deepEqual([...LOCATION_CLASSES], ['travel', 'homebase']);
});

test('P1-L2 the seam is the end of the typed log’s last stop: a stay that starts before it is no live stop, one on it is; a last typed stop with no end is thrown by name', async () => {
  const early: Plan = { ...STAY, id: 'early', day: '2027-03-03', covers: ['2027-03-03', '2027-03-09'] };
  assert.deepEqual((await liveOf([early])).stops, [], 'COVERS FROM the day before the seam: no live stop');
  assert.equal((await liveOf([early])).unplaced, 0, 'and it stands before the seam, so it is not counted as unplaced');
  const onSeam = onlyStop(await liveOf([STAY]));
  assert.deepEqual([onSeam.from, SEAM], [FROM, FROM], 'COVERS FROM on the seam: a live stop');
  // the seam follows the typed stops handed in — trip order, not the order given
  const later = [typedStop('gull-rock-2027-03', '2027-03-04', '2027-03-20'), ...TYPED];
  assert.deepEqual((await liveOf([STAY], BEFORE, later)).stops, [], 'a typed log that ends later moves the seam past this stay');
  const open = thrown(() => liveStopsOf([], [typedStop('still-here-2027-03', '2027-03-01', null), ...TYPED], { today: BEFORE, readAt: readAtOf(BEFORE) }));
  assert.ok(open instanceof LiveStopsError);
  assert.equal(open.message, 'liveStopsOf: the typed log\'s last stop, "still-here-2027-03", has no end — there is no seam');
  assert.equal(thrown(() => liveStopsOf([], [], { today: BEFORE, readAt: readAtOf(BEFORE) })).message, 'liveStopsOf: the typed log holds no stop — there is no seam');
  // what is handed in is read, never repaired
  assert.equal(thrown(() => liveStopsOf([], TYPED, { today: '03/01/2027', readAt: readAtOf(BEFORE) })).message, 'liveStopsOf: today "03/01/2027" is not YYYY-MM-DD');
  assert.equal(thrown(() => liveStopsOf([], TYPED, { today: BEFORE, readAt: '2027-03-01 08:00' })).message, 'liveStopsOf: readAt "2027-03-01 08:00" is not an instant in UTC (YYYY-MM-DDTHH:MM:SS.sssZ)');
});

test('P1-L3 a live stop: its place as typed, its days, its nights, its number after the typed stops; its id — the city’s slug, its year and its month; an accented city; a second stay in one city and month takes its day; an id a typed stop holds takes its day; an empty slug, and an id still taken, are refused by name', async () => {
  const stop = onlyStop(await liveOf(TRIP));
  assert.deepEqual([stop.id, stop.number, stop.place, stop.from, stop.to, stop.nights], ['port-lark-2027-03', 3, { city: 'Port Lark', region: 'Gull Coast', country: 'Lowland' }, FROM, TO, 9]);
  assert.equal(stop.number, TYPED.length + 1, 'the first is one more than the typed count');
  // the slug
  assert.deepEqual(['Port Lark', 'São Tomé', 'Æbleø Nord', '  Tin-Roof  Bay!! ', 'Ünïcödé 9', '東京', '— —'].map(liveSlug), ['port-lark', 'sao-tome', 'ble-nord', 'tin-roof-bay', 'unicode-9', '', ''], 'a mark is dropped from its letter; a letter NFKD does not split is outside a–z, one run with what is beside it');
  const stayAt = (id: string, place: string, from: string, to: string): Plan => ({ id, kind: 'Harbor Hostel', account: '9200', day: from, start: '15:00', minutes: null, dollars: 100, covers: [from, to], place });
  assert.equal(onlyStop(await liveOf([stayAt('s', 'São Tomé, Lowland', '2027-04-02', '2027-04-05')])).id, 'sao-tome-2027-04', 'an accented city');
  // two stays in one city and month, in COVERS FROM order: the second takes its day
  const two = await liveOf([stayAt('b', PORT_LARK, '2027-03-20', '2027-03-25'), stayAt('a', PORT_LARK, FROM, '2027-03-09')]);
  assert.deepEqual(two.stops.map((s) => [s.id, s.number, s.from]), [['port-lark-2027-03', 3, FROM], ['port-lark-2027-03-20', 4, '2027-03-20']]);
  assert.deepEqual(two.refused, []);
  // an id a typed stop holds takes its day too
  const held = [typedStop('port-lark-2027-03', '2027-02-20', '2027-03-04'), TYPED[1]];
  assert.equal(onlyStop(await liveOf([stayAt('a', PORT_LARK, FROM, '2027-03-09')], BEFORE, held)).id, 'port-lark-2027-03-04');
  // still taken: refused by name — in `refused`, not in `stops`, its rows on no page
  const both = [typedStop('port-lark-2027-03', '2027-02-10', '2027-02-20'), typedStop('port-lark-2027-03-04', '2027-02-20', '2027-03-04')];
  const taken = await liveOf([stayAt('a', PORT_LARK, FROM, '2027-03-09'), { id: 'bowl', kind: 'Brunch', account: '9500', day: '2027-03-05' }], BEFORE, both);
  assert.deepEqual(taken.stops, []);
  assert.deepEqual(taken.refused, [{ place: { city: 'Port Lark', region: 'Gull Coast', country: 'Lowland' }, from: FROM, why: liveIdTakenWords('port-lark-2027-03-04') }]);
  assert.equal(liveIdTakenWords('port-lark-2027-03-04'), 'the id "port-lark-2027-03-04" is already a stop\'s, with its day too');
  assert.equal(taken.unplaced, 2, 'the refused stay and the row it would have held: counted, drawn nowhere');
  // an empty slug: refused by name — and a stay after it is numbered as if it were not there
  const noSlug = await liveOf([stayAt('x', '東京, Lowland', FROM, '2027-03-09'), stayAt('a', PORT_LARK, '2027-03-09', '2027-03-12')]);
  assert.deepEqual(noSlug.refused, [{ place: { city: '東京', region: null, country: 'Lowland' }, from: FROM, why: liveNoSlugWords('東京') }]);
  assert.equal(liveNoSlugWords('東京'), 'its city "東京" gives no letter or digit to make an id of');
  assert.deepEqual(noSlug.stops.map((s) => [s.id, s.number]), [['port-lark-2027-03', 3]]);
});

test('P1-L4 a stop’s rows: a row on a day of the stay; a booking that lands the day before; another place’s row inside the dates is not its; a row two stops could claim is the later stop’s; their order — the day, then the clock, a row with no clock after the day’s clocked rows, then the sheet’s own order; a row that is no stop’s is counted in unplaced and drawn nowhere', async () => {
  const stop = onlyStop(await liveOf(TRIP));
  const kindsOn = (s: LiveStop, date: string): string[] => { const day = s.days.find((d) => d.date === date); return day === undefined ? assert.fail(`no day ${date}`) : day.rows.map((row) => row.kind); };
  assert.deepEqual(kindsOn(stop, '2027-03-05'), ['Brunch', 'Outing', 'Dinner', 'Night Out'], 'a day inside: its rows, in clock order');
  assert.deepEqual(stop.costs.map((cost) => [cost.row.kind, cost.row.day]), [['Flight', '2027-03-03'], ['Harbor Hostel', FROM], ['Reef Pass', '2027-03-05'], ['Harbor Shuttle', '2027-03-05']], 'the flight lands the day before and is its stop’s; on 03-05 the pass with its clock, then the shuttle with none');
  // another place's row inside the dates; a row on the last day; a row after it
  const elsewhere: Plan = { id: 'elsewhere', kind: 'Salt Supper', account: '9500', day: '2027-03-06', start: '19:00', place: SALT_FLATS };
  const lastDay: Plan = { id: 'last', kind: 'Farewell Bowl', account: '9500', day: TO, start: '09:00' };
  const after: Plan = { id: 'after', kind: 'Late Bowl', account: '9500', day: '2027-03-14', start: '09:00' };
  const more = await liveOf([...TRIP, elsewhere, lastDay, after]);
  const text = JSON.stringify(more);
  assert.deepEqual([text.includes('Salt Supper'), text.includes('Late Bowl'), text.includes('Farewell Bowl')], [false, false, true], 'another place’s row and a row after the stay are on no page; the last day’s is');
  assert.equal(more.unplaced, 2, 'the two that are no stop’s: counted');
  assert.equal(more.stops[0].places, stop.places + 1);
  // a shared day: two stays at one place, the second starting the day the first ends — that day's row is the later stop's
  const first: Plan = { ...STAY, id: 'first', covers: [FROM, '2027-03-08'] };
  const second: Plan = { ...STAY, id: 'second', day: '2027-03-08', covers: ['2027-03-08', '2027-03-11'], vendor: { name: 'Quay Loft' } };
  const shared: Plan = { id: 'shared', kind: 'Changeover Bowl', account: '9500', day: '2027-03-08', start: '12:00' };
  const twoStops = await liveOf([first, second, shared, FLIGHT]);
  assert.deepEqual(twoStops.stops.map((s) => [s.id, s.days.flatMap((d) => d.rows.map((row) => row.kind)), s.costs.map((cost) => cost.row.kind)]), [
    ['port-lark-2027-03', [], ['Harbor Hostel']],
    ['port-lark-2027-03-08', ['Changeover Bowl'], ['Flight', 'Harbor Hostel']],
  ], 'the shared day’s row, and the flight whose booking days overlap both, are the later stop’s; each stay row is its own stop’s');
  assert.deepEqual(twoStops.stops.map((s) => s.costs.filter((cost) => cost.row.stay).map((cost) => cost.row.vendor)), [['Harbor Hostel'], ['Quay Loft']]);
  // the order within a day: the clock; no clock after the clocked rows; then the sheet's own order
  const ordered = onlyStop(await liveOf([STAY,
    { id: 'z-late', kind: 'Late', account: '9500', day: '2027-03-05', start: '20:00' },
    { id: 'm-charge', kind: 'Charge', account: '9500', day: '2027-03-05', start: null, minutes: null },
    { id: 'a-early', kind: 'Early', account: '9960', day: '2027-03-05', start: '07:30' },
    { id: 'k-same', kind: 'Same Clock B', account: '9500', day: '2027-03-05', start: '07:30' },
  ]));
  assert.deepEqual(kindsOn(ordered, '2027-03-05'), ['Early', 'Same Clock B', 'Late', 'Charge']);
});

test('P1-L5 what a row hands over: its keys are exactly the nineteen and the three, in order; each fact by the sheet’s own rule; a record’s id, its row’s key, its address and its NOTES — each a string of its own — are nowhere in the serialized answer, and its WHY is', async () => {
  assert.deepEqual([...LIVE_STOP_FACTS], ['day', 'endDay', 'start', 'end', 'category', 'kind', 'items', 'vendor', 'tag', 'via', 'viaTag', 'why', 'went', 'stars', 'budgetCents', 'actualCents', 'varianceCents', 'covers', 'dailyCostCents']);
  assert.equal(LIVE_STOP_FACTS.length, 19);
  assert.deepEqual([...LIVE_STOP_SAID], ['booking', 'stay', 'inDay']);
  for (const held of ['notes', 'id', 'key', 'address', 'match', 'account', 'segments', 'book', 'location', 'recurring', 'minutes']) assert.equal((LIVE_STOP_FACTS as readonly string[]).includes(held), false, `${held} is no fact handed over`);
  const secret: Plan = {
    id: 'zzlineid-secret', kind: 'Brunch', account: '9500', day: '2027-03-05', start: '10:00', minutes: 180, dollars: 10,
    vendor: { name: 'Blue Gull Noodles', tag: 'made.up_bluegull', via: 'Table Finch', viaTag: 'made.up_tablefinch', why: 'closest bowl to the ferry' },
    record: { id: 'zzrecordid-secret', outcome: 'done', cents: 1250, rating: 4, note: 'Noodle bowl', notes: 'zznotes-secret the bowl was cold' },
  };
  const sheet = await sheetOf([STAY, secret], BEFORE);
  const source = sheet.find((row) => row.id === 'zzrecordid-secret');
  if (source === undefined) return assert.fail('the fixture’s recorded row');
  assert.deepEqual([source.key.includes('zzlineid-secret'), source.address.id, source.notes], [true, 'zzlineid-secret-line', 'zznotes-secret the bowl was cold'], 'the sheet row holds its key, its address and its notes');
  const answer = liveStopsOf(sheet, TYPED, { today: BEFORE, readAt: readAtOf(BEFORE) });
  const text = JSON.stringify(answer);
  for (const held of ['zzrecordid-secret', 'zzlineid-secret', 'zznotes-secret', 'P-9500', '"9500"', 'Personal', '"travel"', '"TRV"']) assert.equal(text.includes(held), false, `${held} never leaves the reader`);
  assert.ok(text.includes('closest bowl to the ferry'), 'its WHY does');
  const row = onlyStop(answer).days[1].rows[0];
  assert.deepEqual(Object.keys(row), [...LIVE_STOP_FACTS, ...LIVE_STOP_SAID], 'exactly the nineteen and the three');
  assert.deepEqual(row, {
    day: '2027-03-05', endDay: '2027-03-05', start: '10:00', end: '13:00', category: 'Trip Meals', kind: 'Brunch', items: 'Noodle bowl', vendor: 'Blue Gull Noodles', tag: 'made.up_bluegull', via: 'Table Finch', viaTag: 'made.up_tablefinch',
    why: 'closest bowl to the ferry', went: WENT_WORD, stars: 4, budgetCents: 1000, actualCents: 1250, varianceCents: 250, covers: null, dailyCostCents: null, booking: false, stay: false, inDay: true,
  } satisfies LiveStopRow);
  // every row of every stop, and nothing beside the rows, the figures and the four top keys
  const every = (stop: LiveStop): LiveStopRow[] => [...stop.days.flatMap((day) => day.rows), ...stop.costs.map((cost) => cost.row)];
  for (const handed of every(onlyStop(await liveOf(TRIP)))) assert.deepEqual(Object.keys(handed), [...LIVE_STOP_FACTS, ...LIVE_STOP_SAID]);
  assert.deepEqual(Object.keys(answer), ['stops', 'refused', 'unplaced', 'readAt']);
  assert.deepEqual(JSON.parse(text), answer, 'wire-shaped: it round-trips JSON unchanged');
  // the stay's row: its booking days and their count, its cost a night — the sheet's own DAYS and DAILY COST
  const stay = onlyStop(await liveOf(TRIP)).costs.find((cost) => cost.row.stay);
  if (stay === undefined) return assert.fail('the stay’s cost row');
  assert.deepEqual([stay.row.covers, stay.row.dailyCostCents, stay.row.booking, stay.row.inDay, stay.row.why], [{ from: FROM, to: TO, days: 9 }, 4000, true, false, 'a bunk by the harbor wall']);
  // a day of a repeating plan covers its own day (the sheet's rule), and is no booking
  const daily: Plan = { id: 'daily', kind: 'Dinner', account: '9500', day: '2027-03-05', endDay: '2027-03-06', start: '18:00', rule: 'FREQ=DAILY;BYHOUR=18;BYMINUTE=0' };
  const repeated = onlyStop(await liveOf([STAY, daily])).days[1].rows[0];
  assert.deepEqual([repeated.covers, repeated.dailyCostCents, repeated.booking, repeated.inDay], [{ from: '2027-03-05', to: '2027-03-05', days: 1 }, 1000, false, true]);
});

test('P1-L6 a day shows two of the five: a row on 9500 or 9960 with no booking days is in its day; a flight, the stay, a ground-transport row and a 9960 row that holds booking days are in the costs and in no day', async () => {
  assert.deepEqual([...LIVE_STOP_DAY_ACCOUNTS], ['9500', '9960']);
  for (const two of LIVE_STOP_DAY_ACCOUNTS) assert.ok((LIVE_STOP_ACCOUNTS as readonly string[]).includes(two), `${two} is one of the five`);
  const stop = onlyStop(await liveOf(TRIP));
  const inDays = stop.days.flatMap((day) => day.rows);
  assert.deepEqual([...new Set(inDays.map((row) => row.category))].sort(), ['Trip Meals', 'Trip Outings'], 'the days hold rows of the two accounts');
  assert.ok(inDays.every((row) => row.inDay && !row.booking && !row.stay));
  assert.deepEqual(stop.costs.map((cost) => [cost.role, cost.row.kind, cost.row.category, cost.row.booking, cost.row.inDay]), [
    ['flight', 'Flight', 'Trip Flights', true, false],
    ['stay', 'Harbor Hostel', 'Trip Lodging', true, false],
    ['other', 'Reef Pass', 'Trip Outings', true, false],
    ['other', 'Harbor Shuttle', 'Trip Rides', false, false],
  ], 'the flight, the stay, a 9960 row that holds booking days and a ground-transport row: cost rows, each with its role');
  for (const kind of ['Flight', 'Harbor Hostel', 'Reef Pass', 'Harbor Shuttle']) assert.equal(inDays.some((row) => row.kind === kind), false, `${kind} is in no day`);
  assert.deepEqual([stop.places, stop.costRows], [12, 4]);
});

test('P1-L7 the stop’s figures, worked out once: places and cost rows; takes and filled; the budget and the rows with none; what is spent — a row that went with no amount said, never 0, a skipped row adding nothing; the budget a day, half up; the four states by today; the stay’s why', async () => {
  const stop = onlyStop(await liveOf(TRIP));
  assert.deepEqual([stop.places, stop.costRows, stop.takes, stop.filled], [12, 4, 15, 0], 'the shuttle is a charge on its date: it takes no record');
  assert.deepEqual([stop.budgetCents, stop.noBudget, dollars(TRIP)], [106500, 0, 106500]);
  assert.deepEqual([stop.spentCents, stop.noAmount], [null, 0], 'nothing spent yet: null, never 0');
  assert.equal(stop.dayShareCents, 11833, '$1,065.00 ÷ 9 nights = 11833.33… → 11833');
  assert.equal(onlyStop(await liveOf([{ ...STAY, dollars: 100.05, covers: [FROM, '2027-03-06'] }])).dayShareCents, 5003, '$100.05 ÷ 2 = 5002.5 → half up, 5003');
  assert.equal(stop.line, 'a bunk by the harbor wall', 'the stay row’s why');
  assert.equal(onlyStop(await liveOf([{ ...STAY, vendor: undefined }])).line, null);
  // rows with no budget; none at all
  const bare: Plan = { id: 'bare', kind: 'Brunch', account: '9500', day: '2027-03-05', dollars: null };
  const some = onlyStop(await liveOf([STAY, bare]));
  assert.deepEqual([some.budgetCents, some.noBudget, some.days[1].budgetCents], [36000, 1, null], 'the budgets that are not null, summed; the day with none says none');
  const none = onlyStop(await liveOf([{ ...STAY, dollars: null }, bare]));
  assert.deepEqual([none.budgetCents, none.noBudget, none.dayShareCents], [null, 2, null], 'no row holds a budget: null, never 0 — and no budget a day');
  // records: went with an amount, went with none, skipped
  const went: Plan = { id: 'went', kind: 'Brunch', account: '9500', day: '2027-03-04', start: '10:00', dollars: 10, record: { outcome: 'done', cents: 1250, rating: 5 } };
  const wentBlank: Plan = { id: 'blank', kind: 'Dinner', account: '9500', day: '2027-03-04', start: '18:00', dollars: 15, record: { outcome: 'done' } };
  const skipped: Plan = { id: 'skipped', kind: 'Outing', account: '9960', day: '2027-03-04', start: '13:00', minutes: 300, dollars: 25, record: { outcome: 'skipped', cents: 900 } };
  const planned: Plan = { id: 'planned', kind: 'Night Out', account: '9960', day: '2027-03-12', start: '21:00', dollars: 20 };
  const recorded = [STAY, went, wentBlank, skipped, planned];
  const during = onlyStop(await liveOf(recorded, '2027-03-08'));
  assert.deepEqual(during.days[0].rows.map((row) => [row.kind, row.went, row.actualCents]), [['Brunch', WENT_WORD, 1250], ['Outing', SKIPPED_WORD, 900], ['Dinner', WENT_WORD, null]]);
  assert.deepEqual([during.takes, during.filled, during.spentCents, during.noAmount], [5, 3, 1250, 1], 'went with no amount is said and adds nothing; skipped adds nothing though its record holds an amount');
  assert.deepEqual([during.days[0].spentCents, during.days[0].budgetCents, during.days[0].places], [1250, 5000, 3]);
  // the four states, by today
  const states = async (plans: readonly Plan[], today: string): Promise<string> => onlyStop(await liveOf(plans, today)).state;
  assert.deepEqual([await states(recorded, '2027-03-03'), await states(recorded, FROM), await states(recorded, '2027-03-12'), await states(recorded, TO), await states(recorded, '2027-04-01')], ['next', 'now', 'now', 'past', 'past'], 'today < from · from ≤ today < to · today ≥ to with a row still open');
  const allIn = [{ ...STAY, record: { outcome: 'done' as const, cents: 36000 } }, went, wentBlank, skipped];
  const final = onlyStop(await liveOf(allIn, TO));
  assert.deepEqual([final.state, final.takes, final.filled], ['final', 4, 4], 'today ≥ to, and every row that takes a record is filled in');
  assert.equal(await states(allIn, '2027-03-12'), 'now', 'everything filled in before he has left: still now');
  assert.deepEqual([during.days[0].rows[0].went, onlyStop(await liveOf(recorded, '2027-03-13')).costs[0].row.went, onlyStop(await liveOf(recorded, '2027-03-03')).costs[0].row.went], [WENT_WORD, NOT_RECORDED_WORDS, PLANNED_WORD], 'the sheet’s own WENT words');
});

test('P1-L8 the days, the weeks and the parts: every date from the first through the last, the last only when a day row falls on it; a date with no day row is still a day; runs of seven; the day rows grouped by kind, start and end, in start order — a part’s minutes, its places, its one budget or none; two parts of one kind labelled by their commonest ITEMS, a tie, none; two parts left with one label take their hours; a row with no hours said', async () => {
  const stop = onlyStop(await liveOf(TRIP));
  assert.deepEqual(stop.days.map((day) => day.date), ['2027-03-04', '2027-03-05', '2027-03-06', '2027-03-07', '2027-03-08', '2027-03-09', '2027-03-10', '2027-03-11', '2027-03-12'], 'nine nights, nine days: the last day itself only when a day row falls on it');
  assert.deepEqual(stop.days.map((day) => [day.n, day.places]), [[1, 4], [2, 4], [3, 4], [4, 0], [5, 0], [6, 0], [7, 0], [8, 0], [9, 0]], 'a date with no day row is still a day');
  assert.deepEqual([stop.days[0].budgetCents, stop.days[0].spentCents, stop.days[3].budgetCents, stop.days[3].rows], [7000, null, null, []]);
  assert.deepEqual(stop.weeks, [{ n: 1, first: '2027-03-04', last: '2027-03-10' }, { n: 2, first: '2027-03-11', last: '2027-03-12' }], 'runs of seven from the first');
  const withLast = onlyStop(await liveOf([...TRIP, { id: 'last', kind: 'Brunch', account: '9500', day: TO, start: '10:00', minutes: 180, dollars: 10 }]));
  assert.deepEqual([withLast.days.length, withLast.days[9].date, withLast.days[9].places, withLast.weeks[1]], [10, TO, 1, { n: 2, first: '2027-03-11', last: TO }]);
  // the parts
  assert.deepEqual(stop.parts, [
    { kind: 'Brunch', start: '10:00', end: '13:00', minutes: 180, places: 3, filled: 0, budgetCents: 3000, spentCents: null, eachCents: 1000, label: 'Brunch' },
    { kind: 'Outing', start: '13:00', end: '18:00', minutes: 300, places: 3, filled: 0, budgetCents: 7500, spentCents: null, eachCents: 2500, label: 'Outing' },
    { kind: 'Dinner', start: '18:00', end: '21:00', minutes: 180, places: 3, filled: 0, budgetCents: 4500, spentCents: null, eachCents: 1500, label: 'Dinner' },
    { kind: 'Night Out', start: '21:00', end: '00:00', minutes: 180, places: 3, filled: 0, budgetCents: 6000, spentCents: null, eachCents: 2000, label: 'Night Out' },
  ], 'four parts, in start order; each labelled by its kind, the one part of that kind; an end at midnight wraps');
  for (const day of stop.days) for (const row of day.rows) assert.equal(stop.parts[livePartOf(stop.parts, row)].kind, row.kind, 'a day row belongs to exactly one part');
  assert.equal(thrown(() => livePartOf(stop.parts, { kind: 'Nap', start: '14:00', end: '15:00' })).message, 'livePartOf: a day row of kind "Nap" is in no part of its stop');
  assert.equal(stop.noHours, 0);
  // two parts of one kind: each by the ITEMS most of its rows hold — a tie by the one seen first; a part none of whose rows holds ITEMS, by its kind
  const act = (id: string, day: string, start: string, minutes: number, items: string | null, money: number | null = 25): Plan => ({ id, kind: 'Activity', account: '9960', day, start, minutes, dollars: money, items });
  const two = onlyStop(await liveOf([STAY,
    act('a1', '2027-03-04', '13:00', 300, 'Reef swim'), act('a2', '2027-03-05', '13:00', 300, 'Reef swim'), act('a3', '2027-03-06', '13:00', 300, 'Cliff walk'),
    act('b1', '2027-03-04', '21:00', 179, 'Pier music', 20), act('b2', '2027-03-05', '21:00', 179, 'Night market', 30),
    act('c1', '2027-03-06', '08:00', 60, null),
  ]));
  assert.deepEqual(two.parts.map((part) => [part.label, part.start, part.end, part.minutes, part.places, part.eachCents, part.budgetCents]), [
    ['Activity', '08:00', '09:00', 60, 1, 2500, 2500],
    ['Reef swim', '13:00', '18:00', 300, 3, 2500, 7500],
    ['Pier music', '21:00', '23:59', 180, 2, null, 5000],
  ], 'the part with no ITEMS by its kind; the commonest ITEMS; a tie by the one seen first; an end of 23:59 is midnight’s (180 minutes from 21:00, not 179); budgets that differ: no one budget');
  // two parts left with one label each take their hours after it
  const same = onlyStop(await liveOf([STAY, act('s1', '2027-03-04', '10:00', 180, 'Reef swim'), act('s2', '2027-03-04', '14:00', 120, 'Reef swim'), act('s3', '2027-03-05', '10:00', 180, 'Reef swim')]));
  assert.deepEqual(same.parts.map((part) => part.label), [`Reef swim${JOIN}10am–1pm`, `Reef swim${JOIN}2–4pm`]);
  // a row with no start or no end: a part of its own kind with no hours, said in noHours; a part one of whose rows holds no budget has no one budget
  const loose = onlyStop(await liveOf([STAY,
    { id: 'charge', kind: 'Market Stall', account: '9500', day: '2027-03-05', start: null, minutes: null, dollars: 5 },
    { id: 'open', kind: 'Brunch', account: '9500', day: '2027-03-05', start: '10:00', minutes: null, dollars: 10 },
    { id: 'p1', kind: 'Dinner', account: '9500', day: '2027-03-05', start: '18:00', minutes: 180, dollars: 15 }, { id: 'p2', kind: 'Dinner', account: '9500', day: '2027-03-06', start: '18:00', minutes: 180, dollars: null },
  ]));
  assert.deepEqual(loose.parts.map((part) => [part.kind, part.start, part.end, part.minutes, part.eachCents]), [['Brunch', '10:00', null, 0, 1000], ['Dinner', '18:00', '21:00', 180, null], ['Market Stall', 'all day', null, 0, 500]], 'a clock before a text that is no clock');
  assert.equal(loose.noHours, 2);
});

// ── THE WORDS ────────────────────────────────────────────────────────────────

const PLACE = { city: 'Port Lark', region: 'Gull Coast', country: 'Lowland' };
/** A trip he is in the middle of: the first day's four are recorded — one over, one skipped, one with no amount, one under. */
const recordedDay = (day: string): Plan[] => [
  { id: `brunch-${day}`, kind: 'Brunch', account: '9500', day, start: '10:00', minutes: 180, dollars: 10, vendor: { name: 'Blue Gull Noodles', tag: 'made.up_bluegull', why: 'closest bowl to the ferry' }, record: { outcome: 'done', cents: 1250, rating: 4, note: 'Noodle bowl' } },
  { id: `outing-${day}`, kind: 'Outing', account: '9960', day, start: '13:00', minutes: 300, dollars: 25, record: { outcome: 'skipped' } },
  { id: `dinner-${day}`, kind: 'Dinner', account: '9500', day, start: '18:00', minutes: 180, dollars: 15, vendor: { name: 'Lantern Deck', tag: 'lantern/deck' }, record: { outcome: 'done' } },
  { id: `night-${day}`, kind: 'Night Out', account: '9960', day, start: '21:00', minutes: 180, dollars: 20, vendor: { name: 'Pier & Co / Late Room' }, record: { outcome: 'done', cents: 1527, rating: 5 } },
];
const DURING = '2027-03-06';
const LIVED: readonly Plan[] = [{ ...FLIGHT, record: { outcome: 'done', cents: 43150 } }, { ...STAY, record: { outcome: 'done', cents: 36000 } }, SHUTTLE, PASS, ...recordedDay('2027-03-04'), ...dayPlans('2027-03-05'), ...dayPlans('2027-03-06')];

test('P1-L9 the words — the head and the four figures: a count in words at 1, 13, 21, 100, 999, and 0 and 1,000 thrown by name; the title worked out — with a region, with none, with the city’s own word as its region, at one night; the place line and the dates; the state’s line and its count; each figure and its note — a figure that cannot be worked out says so in words, never $0', async () => {
  assert.deepEqual([1, 9, 10, 13, 19, 20, 21, 40, 99, 100, 104, 110, 121, 999].map(liveCountWords), ['one', 'nine', 'ten', 'thirteen', 'nineteen', 'twenty', 'twenty-one', 'forty', 'ninety-nine', 'one hundred', 'one hundred four', 'one hundred ten', 'one hundred twenty-one', 'nine hundred ninety-nine']);
  for (const bad of [0, 1000, -3, 1.5, Number.NaN]) assert.ok(thrown(() => liveCountWords(bad)) instanceof LiveStopWordsError, `${bad} is refused by name`);
  assert.equal(thrown(() => liveCountWords(0)).message, 'liveCountWords: 0 is not a whole number from 1 to 999');
  assert.equal(thrown(() => liveCountWords(1000)).message, 'liveCountWords: 1000 is not a whole number from 1 to 999');
  // the title
  assert.equal(liveTitleWords({ nights: 9, place: PLACE }), 'Nine days in Port Lark, Gull Coast.');
  assert.equal(liveTitleWords({ nights: 21, place: { ...PLACE, region: null } }), 'Twenty-one days in Port Lark.', 'no region');
  assert.equal(liveTitleWords({ nights: 104, place: { ...PLACE, region: 'Port Lark' } }), 'One hundred four days in Port Lark.', 'the city’s own word as its region: said once');
  assert.equal(liveTitleWords({ nights: 1, place: PLACE }), 'One day in Port Lark, Gull Coast.', 'at one night');
  assert.deepEqual([livePlaceLine(PLACE), livePlaceLine({ city: 'Salt Flats', region: null, country: 'Lowland' }), livePlaceLine({ city: 'Salt Flats', region: null, country: null })], ['Port Lark, Gull Coast, Lowland', 'Salt Flats, Lowland', 'Salt Flats']);
  const stop = onlyStop(await liveOf(TRIP));
  assert.equal(liveTitleWords(stop), 'Nine days in Port Lark, Gull Coast.');
  assert.equal(liveDatesWords(stop), 'Mar 4–13, 2027');
  // the state's line, then the count
  assert.deepEqual(LIVE_STATE_WORDS, { next: 'Coming up. This fills in as I go.', now: 'I’m here now. This fills in as I go.', past: 'I’ve left. I’m still filling this one in.', final: 'Final. Everything is filled in.' });
  assert.deepEqual(liveStateWords(stop), { line: 'Coming up. This fills in as I go.', count: '0 of 15 filled in.' });
  const lived = onlyStop(await liveOf(LIVED, DURING));
  assert.deepEqual(liveStateWords(lived), { line: 'I’m here now. This fills in as I go.', count: '6 of 15 filled in.' });
  // the four figures
  assert.deepEqual(LIVE_TILE_LABELS, { duration: TILE_LABELS.duration, places: 'Places', budget: 'Budget', budgetDay: 'Budget / day' });
  assert.deepEqual(liveTileWords(stop), [
    { label: 'Duration', value: { kind: 'figure', text: '9', unit: 'nights' }, note: 'Mar 4–13, 2027' },
    { label: 'Places', value: { kind: 'figure', text: '12', unit: 'places' }, note: '4 a day' },
    { label: 'Budget', value: { kind: 'figure', text: '$1,065.00', unit: null }, note: '12 places + 4 bookings' },
    { label: 'Budget / day', value: { kind: 'figure', text: '$118.33', unit: null }, note: '$1,065.00 ÷ 9 days' },
  ]);
  assert.equal(lived.spentCents, 43150 + 36000 + 1250 + 1527, 'the flight, the stay, a brunch and a night out went with an amount');
  assert.equal(liveTileWords(lived)[2].note, `12 places + 4 bookings${JOIN}spent so far $819.27`, 'something is spent: said after the counts');
  // singular at one; a side of none left out; some rows with no budget; no budget at all; days that differ
  const one = onlyStop(await liveOf([{ ...STAY, covers: [FROM, '2027-03-05'] }, { id: 'one', kind: 'Brunch', account: '9500', day: FROM, dollars: null }]));
  assert.deepEqual(liveTileWords(one).map((tile) => [tile.value, tile.note]), [
    [{ kind: 'figure', text: '1', unit: 'night' }, 'Mar 4–5, 2027'],
    [{ kind: 'figure', text: '1', unit: 'place' }, '1 a day'],
    [{ kind: 'figure', text: '$360.00', unit: null }, `1 place + 1 booking${JOIN}1 with no budget`],
    [{ kind: 'figure', text: '$360.00', unit: null }, '$360.00 ÷ 1 day'],
  ]);
  const alone = onlyStop(await liveOf([{ ...STAY, dollars: null }]));
  assert.deepEqual(liveTileWords(alone).map((tile) => [tile.value, tile.note]), [
    [{ kind: 'figure', text: '9', unit: 'nights' }, 'Mar 4–13, 2027'],
    [{ kind: 'figure', text: '0', unit: 'places' }, null],
    [{ kind: 'words', text: NOT_IN_LOG }, '1 booking'],
    [{ kind: 'words', text: NOT_IN_LOG }, null],
  ], 'no row holds a budget: the two figures say so in words, never $0; no place — that side is left out, and no "a day"');
  const uneven = onlyStop(await liveOf([STAY, ...dayPlans('2027-03-04'), ...dayPlans('2027-03-05').slice(0, 2)]));
  assert.equal(liveTileWords(uneven)[1].note, null, 'the days do not all hold the parts’ count: no note');
});

test('P1-L10 the words — the sections and the clock: the four tabs; each section’s small heading, title and line, the day’s title counting the parts in words; a clock, short — noon, midnight, a half hour; a span — two halves, one half said once, an end at midnight; a start that is no clock; one clock alone; none', async () => {
  const stop = onlyStop(await liveOf(TRIP));
  assert.deepEqual([...LIVE_SECTION_KEYS], ['routine', 'picks', 'costs', 'journal']);
  assert.deepEqual(LIVE_SECTION_KEYS.map((key) => liveSectionWords(key, stop).tab), ['Daily routine', 'My picks', 'Costs', 'Daily plan']);
  assert.deepEqual(liveSectionWords('routine', stop), { tab: SECTION_WORDS.routine.tab, eyebrow: SECTION_WORDS.routine.eyebrow, title: 'Four things a day.', intro: ROUTINE_INTRO });
  assert.deepEqual([SECTION_WORDS.routine.tab, SECTION_WORDS.routine.eyebrow], ['Daily routine', 'How I structure my day'], 'read from the trip post’s own section words, key `routine`');
  assert.equal(liveSectionWords('routine', { parts: stop.parts.slice(0, 1), state: 'next' }).title, 'One thing a day.');
  assert.ok(thrown(() => liveSectionWords('routine', { parts: [], state: 'next' })) instanceof LiveStopWordsError, 'a stop with no part has no such heading: asked, it is refused by name');
  assert.deepEqual(liveSectionWords('picks', stop), { tab: 'My picks', eyebrow: 'The places', title: 'Places I picked.', intro: 'Every place on the plan. Tap a place to see its day.' });
  assert.deepEqual(liveSectionWords('costs', stop), { tab: 'Costs', eyebrow: SECTION_WORDS.costs.eyebrow, title: 'What I think it’ll cost.', intro: 'Budget is what I plan to spend. Spent is what I really paid, once I’ve been.' });
  for (const state of ['now', 'past', 'final'] as const) assert.equal(liveSectionWords('costs', { parts: stop.parts, state }).title, 'What it costs.', state);
  assert.deepEqual(liveSectionWords('journal', stop), { tab: 'Daily plan', eyebrow: SECTION_WORDS.journal.eyebrow, title: 'The daily plan.', intro: 'Pick a day to see where I’m going, when, and what it costs.' });
  // a clock, short
  assert.deepEqual(['18:00', '18:30', '12:00', '00:00', '00:05', '09:07', '23:59', '13:00'].map(liveClockWords), ['6pm', '6:30pm', '12pm', '12am', '12:05am', '9:07am', '11:59pm', '1pm']);
  for (const bad of ['6pm', '24:00', '9:00', '12:60', 'all day']) assert.ok(thrown(() => liveClockWords(bad)) instanceof LiveStopWordsError, `${bad} is no clock`);
  // a span
  assert.deepEqual([liveSpanWords('10:00', '13:00'), liveSpanWords('13:00', '18:00'), liveSpanWords('21:00', '00:00'), liveSpanWords('21:00', '23:59')], ['10am–1pm', '1–6pm', '9pm–midnight', '9pm–midnight']);
  assert.deepEqual([liveSpanWords('08:00', '09:30'), liveSpanWords('11:30', '12:00'), liveSpanWords('12:00', '13:15'), liveSpanWords('00:00', '06:00')], ['8–9:30am', '11:30am–12pm', '12–1:15pm', '12–6am']);
  assert.deepEqual([liveSpanWords('all day', null), liveSpanWords('10:00', null), liveSpanWords(null, '13:00'), liveSpanWords(null, '00:00'), liveSpanWords(null, null)], ['all day', '10am', '1pm', 'midnight', null], 'a start that is no clock prints as it is; one clock says it alone; none, nothing');
  assert.doesNotMatch(String(liveSpanWords('10:00', '13:00')), / /, 'an en dash, no spaces');
  // a part's key line, and the bar's words
  assert.deepEqual(stop.parts.map(livePartKeyWords), [`Brunch${JOIN}10am–1pm`, `Outing${JOIN}1–6pm`, `Dinner${JOIN}6–9pm`, `Night Out${JOIN}9pm–midnight`]);
  assert.equal(liveRoutineBarWords(stop.parts), `Brunch${JOIN}10am–1pm, Outing${JOIN}1–6pm, Dinner${JOIN}6–9pm, Night Out${JOIN}9pm–midnight`);
  assert.equal(livePartKeyWords({ label: 'Market Stall', start: 'all day', end: null }), `Market Stall${JOIN}all day`);
  assert.equal(livePartKeyWords({ label: 'Brunch', start: null, end: null }), 'Brunch', 'no hours: the label alone');
});

test('P1-L11 the words — a day row’s card: its label — its ITEMS, else its kind; its when-line; its name, or that nothing is picked yet; its state — the sheet’s own WENT word and its stars; its foot — Budget, Spent and how far over or under by the sheet’s own word, or that no amount was typed; the tag with its @ and its link, a tag with a slash getting none; the map’s link, its text only inside the encoded query; a day’s chip; a week’s line; a day with no row', async () => {
  const lived = onlyStop(await liveOf(LIVED, DURING));
  const [brunch, outing, dinner, night] = lived.days[0].rows;
  const planned = lived.days[1].rows[1];
  assert.deepEqual([brunch, outing, dinner, night, planned].map(liveRowLabel), ['Noodle bowl', 'Outing', 'Dinner', 'Night Out', 'Outing'], 'its ITEMS, else its kind');
  assert.deepEqual([brunch, outing, night].map(liveRowWhenWords), [`Noodle bowl${JOIN}10am–1pm`, `Outing${JOIN}1–6pm`, `Night Out${JOIN}9pm–midnight`]);
  assert.deepEqual([brunch, outing].map(liveRowNameWords), ['Blue Gull Noodles', LIVE_NOTHING_PICKED]);
  assert.equal(LIVE_NOTHING_PICKED, 'Nothing picked yet');
  assert.deepEqual([brunch, outing, dinner, night, planned].map(liveRowStateWords), [`${WENT_WORD} ★★★★`, SKIPPED_WORD, WENT_WORD, `${WENT_WORD} ★★★★★`, NOT_RECORDED_WORDS], 'the sheet’s own WENT word, its stars after it when it has them');
  assert.equal(liveRowStateWords({ went: null, stars: null }), null, 'a row that takes no record draws no state');
  // the foot
  const placeLine = livePlaceLine(lived.place);
  assert.deepEqual(liveRowFootWords(brunch, placeLine), {
    budget: 'Budget $10.00', spent: 'Spent $12.50', delta: `$2.50 ${OVER_WORDS}`, noAmount: null,
    tag: { words: '@made.up_bluegull', href: 'https://www.instagram.com/made.up_bluegull/' },
    map: { words: LIVE_MAP_WORDS, href: 'https://www.google.com/maps/search/?api=1&query=Blue%20Gull%20Noodles%2C%20Port%20Lark%2C%20Gull%20Coast%2C%20Lowland' },
  });
  assert.deepEqual(liveRowFootWords(outing, placeLine), { budget: 'Budget $25.00', spent: null, delta: null, noAmount: null, tag: null, map: null }, 'skipped: no Spent; no vendor: no Map');
  const dinnerFoot = liveRowFootWords(dinner, placeLine);
  assert.deepEqual([dinnerFoot.spent, dinnerFoot.delta, dinnerFoot.noAmount, dinnerFoot.tag], [null, null, LIVE_NO_AMOUNT, { words: '@lantern/deck', href: null }], 'went with no amount: said, never $0; a tag with a slash prints with no link');
  assert.equal(LIVE_NO_AMOUNT, 'no amount typed');
  const nightFoot = liveRowFootWords(night, placeLine);
  assert.deepEqual([nightFoot.spent, nightFoot.delta], ['Spent $15.27', `$4.73 ${UNDER_WORDS}`], 'the amount without its sign, then the sheet’s own word');
  assert.equal(liveRowFootWords({ ...brunch, actualCents: 1000, varianceCents: 0 }, placeLine).delta, EVEN_WORDS, 'at zero the word alone');
  assert.equal(liveRowFootWords({ ...brunch, budgetCents: null, varianceCents: null }, placeLine).delta, null, 'no budget to be over or under');
  assert.equal(liveRowFootWords({ ...brunch, budgetCents: null, varianceCents: null }, placeLine).budget, null);
  assert.deepEqual(liveRowFootWords(planned, placeLine), { budget: 'Budget $25.00', spent: null, delta: null, noAmount: null, tag: null, map: null });
  assert.deepEqual([UNDER_WORDS, OVER_WORDS, EVEN_WORDS, LIVE_MAP_WORDS], ['under', 'over', 'even', 'Map']);
  // the tag's link: 1 to 30 of A–Z a–z 0–9 . _ and nothing else
  assert.deepEqual(['made.up_bluegull', 'A', 'a'.repeat(30)].map(liveTagHref), ['https://www.instagram.com/made.up_bluegull/', 'https://www.instagram.com/A/', `https://www.instagram.com/${'a'.repeat(30)}/`]);
  for (const bad of ['lantern/deck', '', 'a'.repeat(31), 'a b', 'a?b=c', '../x', 'a#b', 'é', 'a@b', 'https://x.example']) assert.equal(liveTagHref(bad), null, `${JSON.stringify(bad)} gets no link`);
  // the map's link: the host and path fixed, the text only inside the encoded query
  const map = liveMapHref('Pier & Co / Late Room', placeLine);
  assert.equal(map, 'https://www.google.com/maps/search/?api=1&query=Pier%20%26%20Co%20%2F%20Late%20Room%2C%20Port%20Lark%2C%20Gull%20Coast%2C%20Lowland');
  const url = new URL(map);
  assert.deepEqual([url.origin, url.pathname, [...url.searchParams.keys()], url.searchParams.get('api'), url.searchParams.get('query'), url.hash], ['https://www.google.com', '/maps/search/', ['api', 'query'], '1', 'Pier & Co / Late Room, Port Lark, Gull Coast, Lowland', '']);
  const hostile = new URL(liveMapHref('x&api=2#frag?query=y/../z', 'a\nb'));
  assert.deepEqual([hostile.origin, hostile.pathname, [...hostile.searchParams.keys()], hostile.searchParams.get('api'), hostile.hash], ['https://www.google.com', '/maps/search/', ['api', 'query'], '1', ''], 'whatever the vendor holds, it stays inside the one query');
  assert.equal(nightFoot.map === null ? null : nightFoot.map.href, map);
  // a chip, a week, a day with no row
  assert.deepEqual([liveChipWords(brunch), liveChipWords(outing), liveChipWords(night)], [{ kind: 'Noodle bowl', value: 'Blue Gull Noodles' }, null, { kind: 'Night Out', value: 'Pier & Co / Late Room' }], 'a row with no vendor draws no chip');
  assert.deepEqual(lived.weeks.map(liveWeekWords), [`Week 1${JOIN}Mar 4–10, 2027`, `Week 2${JOIN}Mar 11–12, 2027`]);
  assert.equal(LIVE_NO_ROWS_WORDS, 'Nothing planned for this day yet.');
});

test('P1-L12 the words — the costs, the read line and the browser title: a booking’s name and its two lines, the stay’s nights at their cost a night, the amount paid once it went; a part’s line; the total; the budget by category and its rows, the rest while it is coming up; when the sheet was read; the metadata; no long dash in any word of the leaf but the browser title’s', async () => {
  const stop = onlyStop(await liveOf(TRIP));
  assert.deepEqual([LIVE_BOOKED_LABEL, LIVE_EVERY_DAY_LABEL, LIVE_TOTAL_LABEL, LIVE_SHARE_LABEL, LIVE_SHARE_UNIT], ['Booked for the whole stay', 'Every day', 'Budget for the whole stop', 'Budget by category', 'a day, on average']);
  assert.deepEqual(stop.costs.map(liveCostWords), [
    { name: STOP_COST_LABELS.flightIn, detail: `Lowland Air${JOIN}booked via Farefinch`, amount: '$420.00', figure: true },
    { name: STOP_COST_LABELS.stay, detail: `Booked via Harbor Hostel${JOIN}9 nights × $40.00`, amount: '$360.00', figure: true },
    { name: 'Reef Pass', detail: 'three days of the reef', amount: '$60.00', figure: true },
    { name: 'Harbor Shuttle', detail: null, amount: '$15.00', figure: true },
  ], 'the flight in and the stay by the trip post’s own labels, any other by its kind; a vendor and who it was booked via; its ITEMS; on the stay alone its nights at their cost; neither vendor nor ITEMS — no detail');
  assert.deepEqual([STOP_COST_LABELS.flightIn, STOP_COST_LABELS.stay], ['Flight in', 'Stay']);
  const viaOnly = onlyStop(await liveOf([{ ...STAY, vendor: undefined }, { ...FLIGHT, dollars: null, vendor: undefined }])).costs.map(liveCostWords);
  assert.deepEqual(viaOnly, [{ name: 'Flight in', detail: null, amount: NOT_IN_LOG, figure: false }, { name: 'Stay', detail: '9 nights × $40.00', amount: '$360.00', figure: true }], 'no budget: said in words, never $0');
  // once it went with an amount: the amount paid, and the budget joined to its detail
  const lived = onlyStop(await liveOf(LIVED, DURING));
  assert.deepEqual(lived.costs.slice(0, 2).map(liveCostWords), [
    { name: 'Flight in', detail: `Lowland Air${JOIN}booked via Farefinch${JOIN}of $420.00 budget`, amount: '$431.50', figure: true },
    { name: 'Stay', detail: `Booked via Harbor Hostel${JOIN}9 nights × $40.00${JOIN}of $360.00 budget`, amount: '$360.00', figure: true },
  ]);
  // "Every day"
  assert.deepEqual(stop.parts.map(livePartCostWords), [
    { name: 'Brunch', detail: '3 × $10.00', amount: '$30.00', figure: true }, { name: 'Outing', detail: '3 × $25.00', amount: '$75.00', figure: true },
    { name: 'Dinner', detail: '3 × $15.00', amount: '$45.00', figure: true }, { name: 'Night Out', detail: '3 × $20.00', amount: '$60.00', figure: true },
  ]);
  assert.deepEqual(lived.parts.map(livePartCostWords).map((line) => line.detail), [`3 × $10.00${JOIN}spent $12.50 so far`, '3 × $25.00', '3 × $15.00', `3 × $20.00${JOIN}spent $15.27 so far`], 'what is spent of a part, so far; a skipped row and a row with no amount add nothing');
  assert.deepEqual(livePartCostWords({ label: 'Brunch', places: 1, eachCents: null, spentCents: null, budgetCents: null }), { name: 'Brunch', detail: '1 place', amount: NOT_IN_LOG, figure: false });
  assert.equal(livePartCostWords({ label: 'Brunch', places: 2, eachCents: null, spentCents: null, budgetCents: 2500 }).detail, '2 places');
  assert.deepEqual(liveTotalWords(stop), { label: 'Budget for the whole stop', note: '12 places + 4 bookings', amount: '$1,065.00' });
  assert.equal(liveTotalWords(stop).note, liveTileWords(stop)[2].note, 'its note is the Budget figure’s');
  // "Budget by category"
  const share = liveShareWords(stop);
  if (share === null) return assert.fail('the trip has a budget a day');
  assert.deepEqual([share.label, share.rate, share.unit, share.note, share.rest], ['Budget by category', '$118.33', 'a day, on average', '$1,065.00 spread over 9 days.', { label: REST_LABEL, text: LIVE_REST_TEXT }]);
  assert.deepEqual([REST_LABEL, LIVE_REST_TEXT], ['The rest', 'Every number is a budget, not a bill. What I really spend shows up here after I’ve been.']);
  assert.deepEqual(share.rows, [
    { from: 'cost', at: 0, name: 'Flight in', sum: '$420.00 ÷ 9 days', rate: '$46.67', budgetCents: 42000 },
    { from: 'cost', at: 1, name: 'Stay', sum: '$360.00 ÷ 9 days', rate: '$40.00', budgetCents: 36000 },
    { from: 'cost', at: 2, name: 'Reef Pass', sum: '$60.00 ÷ 9 days', rate: '$6.67', budgetCents: 6000 },
    { from: 'cost', at: 3, name: 'Harbor Shuttle', sum: '$15.00 ÷ 9 days', rate: '$1.67', budgetCents: 1500 },
    { from: 'part', at: 0, name: 'Brunch', sum: '$30.00 ÷ 9 days', rate: '$3.33', budgetCents: 3000 },
    { from: 'part', at: 1, name: 'Outing', sum: '$75.00 ÷ 9 days', rate: '$8.33', budgetCents: 7500 },
    { from: 'part', at: 2, name: 'Dinner', sum: '$45.00 ÷ 9 days', rate: '$5.00', budgetCents: 4500 },
    { from: 'part', at: 3, name: 'Night Out', sum: '$60.00 ÷ 9 days', rate: '$6.67', budgetCents: 6000 },
  ], 'a row for each cost row and each part: its budget over the stay’s days, half up');
  assert.equal(share.bar, share.rows.map((row) => `${row.name}${JOIN}${row.rate}`).join(', '));
  const livedShare = liveShareWords(lived);
  if (livedShare === null) return assert.fail('the lived trip has a budget a day');
  assert.equal(livedShare.rest, null, 'any state but coming up: the foot is not drawn');
  assert.deepEqual([livedShare.rows[0].sum, livedShare.rows[4].sum, livedShare.rows[5].sum], [`$420.00 ÷ 9 days${JOIN}spent $431.50 so far`, `$30.00 ÷ 9 days${JOIN}spent $12.50 so far`, '$75.00 ÷ 9 days']);
  const partial = liveShareWords(onlyStop(await liveOf([STAY, { id: 'bare', kind: 'Brunch', account: '9500', day: '2027-03-05', dollars: null }])));
  assert.deepEqual(partial === null ? null : partial.rows.map((row) => row.name), ['Stay'], 'a row with no budget is not drawn');
  assert.equal(liveShareWords(onlyStop(await liveOf([{ ...STAY, dollars: null }]))), null, 'no budget a day: no card');
  // the read line; the metadata
  assert.equal(liveReadDay('2027-03-02T23:59:59.999Z'), '2027-03-02');
  assert.equal(liveReadWords('2027-03-02T08:00:00.000Z'), 'Read from my trip sheet Mar 2, 2027. It updates by itself as I fill the sheet in.');
  for (const bad of ['2027-03-02', '2027-03-02T08:00:00Z', '2027-03-02T08:00:00.000+08:00', 'now']) assert.ok(thrown(() => liveReadWords(bad)) instanceof LiveStopWordsError, `${bad} is no instant in UTC`);
  assert.deepEqual(liveMetadataWords(stop), { title: 'Nine days in Port Lark, Gull Coast. — my trip — Temple Stuart', description: 'Stop 3 of my trip: the plan day by day, and what it costs.' });
  assert.equal(LIVE_BROWSER_TITLE_TAIL, ' — my trip — Temple Stuart');
  assert.ok(code(PAGE).includes('} — my trip — Temple Stuart`'), 'the typed stops’ own form, as the page writes it');
  // no long dash in any word of the leaf but the browser title's
  const leaf = code(WORDS);
  const dashed = leaf.split('\n').filter((line) => line.includes('—'));
  assert.deepEqual(dashed, ["export const LIVE_BROWSER_TITLE_TAIL = ' — my trip — Temple Stuart';"], 'the one line of the leaf’s code that holds a long dash');
  const drawn = JSON.stringify([
    liveTitleWords(stop), livePlaceLine(stop.place), liveDatesWords(stop), Object.values(LIVE_STATE_WORDS), liveStateWords(lived), liveTileWords(stop), liveTileWords(lived), LIVE_SECTION_KEYS.map((key) => liveSectionWords(key, stop)),
    LIVE_SECTION_KEYS.map((key) => liveSectionWords(key, lived)), stop.parts.map(livePartKeyWords), liveRoutineBarWords(stop.parts), lived.days.flatMap((day) => day.rows.map((row) => [liveRowWhenWords(row), liveRowNameWords(row), liveRowStateWords(row), liveRowFootWords(row, 'Port Lark'), liveChipWords(row)])),
    lived.weeks.map(liveWeekWords), stop.costs.map(liveCostWords), lived.costs.map(liveCostWords), stop.parts.map(livePartCostWords), liveTotalWords(stop), share, livedShare, liveReadWords('2027-03-02T08:00:00.000Z'), liveMetadataWords(stop).description,
    LIVE_NO_ROWS_WORDS, LIVE_NOTHING_PICKED, LIVE_NO_AMOUNT, LIVE_BOOKED_LABEL, LIVE_EVERY_DAY_LABEL,
  ]);
  assert.equal(drawn.includes('—'), false, 'no word drawn on the page holds a long dash');
});

// ── THE ONE READ ─────────────────────────────────────────────────────────────

test('P1-L13 the one read: readLiveStops over the stand-in client calls the sheet’s own two functions as the ledger GET does — ALL’s span, then the answer — and every query names the owner’s id; today is the clock’s UTC day; the typed log is the trip log’s own; a stay that is refused is logged once and drawn nowhere; a span the sheet refuses is thrown by name; the file imports nothing of next', async () => {
  const calls: Call[] = [];
  const now = new Date('2027-03-01T23:30:00.000Z');
  const answer = await readLiveStops(standIn(tablesOf(TRIP), calls), OWNER, now);
  const stop = onlyStop(answer);
  assert.deepEqual([answer.readAt, stop.id, stop.number, stop.state, stop.places, stop.budgetCents], ['2027-03-01T23:30:00.000Z', 'port-lark-2027-03', WAS_HERE.length + 1, 'next', 12, 106500], 'the trip log’s own stops are the typed stops: the first live stop is one more than its count');
  assert.deepEqual(answer, liveStopsOf(await sheetOf(TRIP, '2027-03-01'), WAS_HERE, { today: '2027-03-01', readAt: '2027-03-01T23:30:00.000Z' }), 'the reader’s answer over the sheet’s own rows');
  // every query names the owner's id — the aggregate, ALL's one read and the answer's
  assert.deepEqual(calls.slice(0, 2).map((call) => `${call.table}.${call.method}`), ['operations_routines.aggregate', 'operations_routines.findMany'], 'ALL’s span first: one aggregate, one read');
  assert.deepEqual([...new Set(calls.map((call) => call.table))].sort(), ['chart_of_accounts', 'chart_of_sub_accounts', 'entities', 'operations_routines', 'operations_stop_records', 'planned_item_links', 'planned_item_vendors']);
  assert.equal(calls.length, 12, 'two for the span; then the entities, the chart, the loader once a book, the roles, the sub-accounts, the vendors, the records, the first record, the links');
  for (const call of calls) assert.ok(JSON.stringify(call.where).includes(`"${OWNER}"`), `${call.table}.${call.method} names the owner’s id`);
  for (const call of calls) assert.equal(JSON.stringify(call.where).includes('port-lark'), false, 'no id of a page reaches a where');
  // today is the clock's UTC day
  const dayOne = await readLiveStops(standIn(tablesOf(TRIP)), OWNER, new Date('2027-03-04T00:00:00.000Z'));
  const eve = await readLiveStops(standIn(tablesOf(TRIP)), OWNER, new Date('2027-03-03T23:59:59.000Z'));
  assert.deepEqual([onlyStop(dayOne).state, onlyStop(eve).state], ['now', 'next']);
  // a stay that is refused: logged once, drawn nowhere
  const said: string[] = [];
  const original = console.error;
  console.error = (...args: unknown[]): void => { said.push(args.map(String).join(' ')); };
  try {
    const refusing = await readLiveStops(standIn(tablesOf([{ ...STAY, place: '東京, Lowland' }])), OWNER, now);
    assert.deepEqual([refusing.stops, refusing.refused.length], [[], 1]);
  } finally {
    console.error = original;
  }
  assert.deepEqual(said, ['live stops: the stay at 東京, Lowland from 2027-03-04 has no page — its city "東京" gives no letter or digit to make an id of']);
  // a span the sheet refuses: thrown by name, with the sheet's own message
  const first = '2027-06-01';
  const refusal = allSpanOf({ firstStart: first, lastEnd: null, lastCoversTo: null, firstDays: [] }, '2027-03-01');
  if (refusal.ok) return assert.fail('a first start after today with nothing later is refused');
  const db = { operations_routines: { aggregate: async () => ({ _min: { start_date: d0(first) }, _max: { end_date: null, covers_to: null } }), findMany: async () => [] } } as unknown as Parameters<typeof readLiveStops>[0];
  await assert.rejects(readLiveStops(db, OWNER, now), (error: unknown) => error instanceof LiveStopsError && error.message === `readLiveStops: the sheet's span was refused — ${refusal.message}`);
  // the source: the two functions, unchanged, called the ledger GET's way; nothing of next
  const read = code(READ);
  assert.ok(read.includes('const span = await allSpanAsked(db, ownerId, today);'));
  assert.ok(read.includes('const answer = await taskLedgerAnswerOf(db, ownerId, { from: span.from, to: span.to }, now);'));
  assert.ok(read.includes('const read = liveStopsOf(answer.sheet, WAS_HERE, { today, readAt: now.toISOString() });'));
  assert.ok(read.includes('const today = utcDay(now);'));
  assert.ok(read.includes('type Db = Parameters<typeof taskLedgerAnswerOf>[0];'), 'db is what those two take');
  assert.deepEqual(specsOf(read, READ).sort(), ['./budget/reportInputs', './liveStopWords', './liveStops', './operations/ledgerAnswer', './wasHere']);
  assert.doesNotMatch(read, /new Date|Date\.now|process\.env|\.(create|createMany|update|updateMany|upsert|delete|deleteMany)\s*\(|\$executeRaw|\$queryRaw|\bfetch\s*\(/, 'no clock of its own, no env, no write, no paid call');
  assert.ok(code(LEDGER_ROUTE).includes('const span = asked.all ? await allSpanAsked(prisma, user.id, asked.today) : spanInput('), 'as the ledger GET calls the first');
  assert.ok(code(LEDGER_ROUTE).includes('return NextResponse.json(await taskLedgerAnswerOf(prisma, user.id, { from, to }, new Date()));'), 'and the second');
  assert.match(comments(ANSWER), /The caller's id is the parameter: every where names it/);
});

// ── THE LOADER, AND THE LAW ──────────────────────────────────────────────────

/** Every source file under src, tests apart, with its code — what the build law walks (its srcFiles). */
function sourceFiles(dir: string = 'src'): { file: string; src: string }[] {
  return readdirSync(resolve(process.cwd(), dir)).flatMap((name) => {
    const rel = `${dir}/${name}`;
    if (statSync(resolve(process.cwd(), rel)).isDirectory()) return name === '__tests__' || name === 'node_modules' ? [] : sourceFiles(rel);
    return name.endsWith('.ts') || name.endsWith('.tsx') ? [{ file: rel, src: code(rel) }] : [];
  });
}

test('P1-L14 the loader and the law: loadLiveStops takes nothing, asks for adminUserId(), keeps the whole read 60 seconds under one fixed key and names nothing of a request; the reader and its words are pure; the live stop law stands on the trip post law’s line (11,254 lines kept) — and its own code, run over each hand-made break, fails by name', () => {
  // the loader
  const load = code(LOAD);
  assert.match(load, /export const LIVE_STOPS_SECONDS = 60;/);
  assert.match(load, /const LIVE_STOPS_KEY = 'live-stops';/);
  assert.ok(load.includes('const kept = unstable_cache(async (): Promise<LiveStopsAnswer> => readLiveStops(prisma, adminUserId(), new Date()), [LIVE_STOPS_KEY], { revalidate: LIVE_STOPS_SECONDS });'), 'the whole read inside the cache: one fixed key, kept the sixty seconds');
  assert.match(load, /export function loadLiveStops\(\): Promise<LiveStopsAnswer> \{\s*return kept\(\);\s*\}/, 'no parameter');
  assert.deepEqual([count(load, 'new Date('), count(load, 'adminUserId('), count(load, 'unstable_cache(')], [1, 1, 1], 'the clock read once; the one account; one cache');
  assert.doesNotMatch(load, /\b(cookies|headers|searchParams|params|NextRequest|request)\b/);
  assert.doesNotMatch(load, /\btry\b|\bcatch\b/, 'a throw is not caught');
  assert.deepEqual(specsOf(load, LOAD).sort(), ['./admin', './liveStops', './liveStopsRead', './prisma', 'next/cache']);
  // the reader and its words: pure
  for (const file of [READER, WORDS]) {
    for (const spec of specsOf(code(file), file)) assert.doesNotMatch(spec, /prisma|^next(\/|$)|^react/, `${file} imports ${spec}`);
    assert.doesNotMatch(code(file), /new Date|Date\.now|process\.env|\bfetch\s*\(/, `${file}: no clock, no env, no fetch`);
  }
  // the callers of the sheet's answer function, tests apart
  const files = sourceFiles();
  assert.ok(files.length > 1000, `the walk found the source (${files.length} files)`);
  assert.deepEqual(files.filter((f) => /(?<!function )\btaskLedgerAnswerOf\(/.test(f.src)).map((f) => f.file).sort(), [HOME_LEDGER_ROUTE, LEDGER_ROUTE, READ].sort(), 'exactly three files call it');
  assert.deepEqual(files.filter((f) => /(?<!function )\ballSpanAsked\(/.test(f.src)).map((f) => f.file).sort(), [LEDGER_ROUTE, READ].sort());
  // THE LAW: one clause, on the trip post law's line
  const lawLines = code(LAW).split('\n');
  assert.equal(lawLines.length - 1, 11254, 'the law keeps its 11,254 lines');
  const at = lawLines.findIndex((line) => line.includes('✔ The live stop law passed'));
  assert.equal(at + 1, 733, 'on the trip post law’s own line');
  const line = lawLines[at];
  assert.ok(line.indexOf('✔ The trip post law passed') > -1 && line.indexOf('✔ The trip post law passed') < line.indexOf('✔ The live stop law passed'), 'after the trip post law’s block');
  const head = "{ const before = violations.length; const LS = 'src/lib/liveStops.ts';";
  const tail = '✖ The live stop law FAILED — ${violations.length - before} violation(s).`); }';
  assert.deepEqual([count(line, head), count(line, tail)], [1, 1]);
  const clause = line.slice(line.indexOf(head), line.indexOf(tail) + tail.length);
  // its own code, run: the law's clause compiled as it stands, handed the sources
  const compiled = ts.transpileModule(clause, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const run = (broken: Readonly<Record<string, string>> = {}, walked: readonly { file: string; src: string }[] = files): { violations: string[]; said: string[] } => {
    const violations: string[] = [];
    const said: string[] = [];
    const codeOf = (file: string): string => (file in broken ? broken[file] : code(file));
    new Function('violations', 'codeOf', 'srcFiles', 'console', compiled)(violations, codeOf, walked, { log: (words: string): void => { said.push(words); } });
    return { violations, said };
  };
  const clean = run();
  assert.deepEqual(clean.violations, [], 'as it stands, the law passes');
  assert.equal(clean.said.length, 1);
  assert.ok(clean.said[0].startsWith('✔ The live stop law passed — '));
  assert.ok(clean.said[0].includes('a row passes on 5 accounts — a sixth is a ruling, not an entry — and a day draws 2 of them; a row hands over 19 facts'));
  // each hand-made break: the broken source in, the law's own refusal out
  const reader = code(READER);
  const words = code(WORDS);
  const read = code(READ);
  const load2 = code(LOAD);
  const page = code(PAGE);
  const swap = (source: string, from: string, to: string): string => { assert.equal(count(source, from), 1, `the anchor stands once: ${from}`); return source.replace(from, to); };
  const FIVE = "export const LIVE_STOP_ACCOUNTS = ['9100', '9200', '9500', '9600', '9960'] as const;";
  const FACTS_TAIL = "'budgetCents', 'actualCents', 'varianceCents', 'covers', 'dailyCostCents',\n] as const;";
  const breaks: readonly (readonly [what: string, broken: Readonly<Record<string, string>>, says: RegExp, walked?: readonly { file: string; src: string }[]])[] = [
    ['a sixth account', { [READER]: swap(reader, FIVE, "export const LIVE_STOP_ACCOUNTS = ['9100', '9200', '9500', '9600', '9960', '9400'] as const;") }, /^live stop law: src\/lib\/liveStops\.ts: LIVE_STOP_ACCOUNTS is \[9100, 9200, 9500, 9600, 9960, 9400\] — exactly 9100, 9200, 9500, 9600, 9960, in that order: a sixth account is a ruling, not an entry$/],
    ['the five out of order', { [READER]: swap(reader, FIVE, "export const LIVE_STOP_ACCOUNTS = ['9200', '9100', '9500', '9600', '9960'] as const;") }, /LIVE_STOP_ACCOUNTS is \[9200, 9100, 9500, 9600, 9960\]/],
    ['one of the five gone', { [READER]: swap(reader, FIVE, "export const LIVE_STOP_ACCOUNTS = ['9100', '9200', '9500', '9960'] as const;") }, /LIVE_STOP_ACCOUNTS is \[9100, 9200, 9500, 9960\]/],
    ['a stay account that is not one of the five', { [READER]: swap(reader, "export const LIVE_STOP_STAY_ACCOUNT = '9200';", "export const LIVE_STOP_STAY_ACCOUNT = '9300';") }, /LIVE_STOP_STAY_ACCOUNT is 9300 — one of the five$/],
    ['a third account in a day', { [READER]: swap(reader, "export const LIVE_STOP_DAY_ACCOUNTS = ['9500', '9960'] as const;", "export const LIVE_STOP_DAY_ACCOUNTS = ['9500', '9960', '9600'] as const;") }, /LIVE_STOP_DAY_ACCOUNTS is \[9500, 9960, 9600\] — exactly 9500, 9960, each one of the five$/],
    ['a twentieth fact — the notes', { [READER]: swap(reader, FACTS_TAIL, "'budgetCents', 'actualCents', 'varianceCents', 'covers', 'dailyCostCents', 'notes',\n] as const;") }, /LIVE_STOP_FACTS names notes — it never leaves the server$/],
    ['a fact renamed to the row’s key', { [READER]: swap(reader, "  'day', 'endDay', 'start', 'end', 'category',", "  'key', 'endDay', 'start', 'end', 'category',") }, /LIVE_STOP_FACTS names key — it never leaves the server$/],
    ['a fact dropped', { [READER]: swap(reader, "'why', 'went', 'stars',", "'went', 'stars',") }, /LIVE_STOP_FACTS is \[[^\]]*\] — exactly the nineteen, in order: day, endDay, start, end, category, kind, items, vendor, tag, via, viaTag, why, went, stars, budgetCents, actualCents, varianceCents, covers, dailyCostCents$/],
    ['the reader importing prisma', { [READER]: `import { prisma } from './prisma';\n${reader}` }, /^live stop law: src\/lib\/liveStops\.ts imports \.\/prisma — the reader and its words are pure: no prisma, no next, no react$/],
    ['the words importing react', { [WORDS]: `import { createElement } from 'react';\n${words}` }, /src\/lib\/liveStopWords\.ts imports react — the reader and its words are pure/],
    ['the words importing next', { [WORDS]: `import { headers } from 'next/headers';\n${words}` }, /src\/lib\/liveStopWords\.ts imports next\/headers — the reader and its words are pure/],
    ['the read importing next', { [READ]: `import { cookies } from 'next/headers';\n${read}` }, /^live stop law: src\/lib\/liveStopsRead\.ts imports next\/headers — the one read imports nothing of next$/],
    ['a loader for some other account', { [LOAD]: swap(load2, 'readLiveStops(prisma, adminUserId(), new Date())', "readLiveStops(prisma, 'someone', new Date())") }, /src\/lib\/liveStopsLoad\.ts does not name adminUserId\(\) — the read is the one account alone$/],
    ['a loader that reads a cookie', { [LOAD]: `import { cookies } from 'next/headers';\n${load2}` }, /src\/lib\/liveStopsLoad\.ts names cookies — nothing of a request reaches the read$/],
    ['a loader handed the route’s params', { [LOAD]: swap(load2, 'export function loadLiveStops(): Promise<LiveStopsAnswer> {', 'export function loadLiveStops(params?: unknown): Promise<LiveStopsAnswer> {') }, /src\/lib\/liveStopsLoad\.ts names params — nothing of a request reaches the read$/],
    ['a fourth caller of the sheet’s answer', {}, /^live stop law: taskLedgerAnswerOf is called by \[src\/app\/api\/home-ledger\/route\.ts, src\/app\/api\/operations\/ledger\/route\.ts, src\/app\/api\/other\/route\.ts, src\/lib\/liveStopsRead\.ts\] — exactly three files/, [...files, { file: 'src/app/api/other/route.ts', src: 'const a = await taskLedgerAnswerOf(prisma, id, span, now);' }]],
    ['the read no longer calling it', {}, /taskLedgerAnswerOf is called by \[src\/app\/api\/home-ledger\/route\.ts, src\/app\/api\/operations\/ledger\/route\.ts\] — exactly three files/, files.filter((f) => f.file !== READ)],
    ['a page that names prisma', { [PAGE]: `import { prisma } from '@/lib/prisma';\n${page}` }, /src\/app\/my-trip\/\[id\]\/page\.tsx names prisma — the page reads through the loader alone$/],
    ['a page importing the loader statically', { [PAGE]: `import { loadLiveStops } from '@/lib/liveStopsLoad';\n${page}` }, /src\/app\/my-trip\/\[id\]\/page\.tsx imports liveStopsLoad statically — any import of the loader it holds is a dynamic one$/],
  ];
  for (const [what, broken, says, walked] of breaks) {
    const result = walked === undefined ? run(broken) : run(broken, walked);
    assert.ok(result.violations.some((violation) => says.test(violation)), `${what}: the law says ${says} — it said ${JSON.stringify(result.violations)}`);
    assert.ok(result.said[0].startsWith('✖ The live stop law FAILED — '), `${what}: the ✖ line`);
  }
  assert.equal(breaks.length, 19);
  assert.match(comments(LAW), /BLOG-LIVE-01 \(Alex, 2026-12-04\): THE LIVE STOP LAW stands on this line too, after the trip post block/);
});
