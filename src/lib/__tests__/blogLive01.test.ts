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
 * PART 2 — THE PAGE. src/app/my-trip/[id]/page.tsx: a typed stop first, as it was; any other id a live stop's, on demand, or a 404.
 * src/components/trip/LiveStopView.tsx draws a live stop in the trip post's own format, and LiveStopJournal.tsx its days;
 * src/app/globals.css holds the live stop's own small block. The route's exports are READ and its default export RUN — for every typed
 * stop, for ids of no live stop's shape, and for ids that reach the loader (no Next runs here to keep the read: its throw comes out,
 * uncaught). The view is RENDERED with renderToStaticMarkup — for a stop coming up and for one he is in — and the markup read whole,
 * tag by tag. What a browser must show — the look at a phone's width, a press on a day, a week, an arrow, a pick — cannot be held
 * here; it is in the PR.
 *
 * Made-up everything: a place ("Port Lark, Gull Coast, Lowland"), vendors ("Harbor Hostel", "Blue Gull Noodles", "Tin Roof Bar"),
 * tags, accounts' names, 2027 days and amounts.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { notFound } from 'next/navigation';
import ts from 'typescript';
import { code, comments } from '../sourceText';
import { closureOf, specsOf } from './importReader';
import {
  BEFORE, type Call, d0, dayPlans, dollars, DURING, FLIGHT, FROM, LIVED, liveOf, onlyStop, OWNER, PLACE, type Plan, PORT_LARK, readAtOf, SALT_FLATS, SEAM, sheetOf, slugOf, standIn, STAY, tablesOf, THREE_DAYS, TO, TRIP, TYPED, typedStop,
} from './liveStopFixture';
import { WAS_HERE } from '../wasHere';
import { BOOK_WORDS, PLANNED_WORD, WENT_WORD, allSpanOf } from '../operations/ledger'; // DAYS-03 (2026-12-07): EVEN_WORDS, OVER_WORDS and UNDER_WORDS — a card's foot, over or under — left with the row cards
import { NOT_RECORDED_WORDS, SKIPPED_WORD } from '../operations/stopRecord';
import { LOCATION_CLASSES } from '../operations/locationClass';
import { NOT_IN_LOG, STOP_COST_LABELS, bookLine, dayLabel, postEyebrow, tripPostHref } from '../tripPostWords'; // PASTLIVE-01 (2026-12-08): stopHeading and stopNumber, P2-R2's typed render's, left with it
import { EARLIER_DAY, JOIN, JOURNAL_INTRO, LATER_DAY, PAGER_LABEL, REST_LABEL, ROUTINE_INTRO, SECTION_WORDS, TABS_LABEL, TILE_LABELS, pagerAfterWords, pagerBeforeWords, stopsAround } from '../tripPostPageWords'; // DAYS-03 (2026-12-07): and JOURNAL_INTRO — the days section's line is the typed post's own
import { LIVE_COST_HEADS, LIVE_FIGURE_SAID_WORDS, LIVE_WHOLE_STOP_LABEL, stopWords } from '../wasHereWords'; // ACCTYPE-01 (2026-12-08): and the front door card's two heads and its whole stop's label, the ledger's · BLOG-LIVE-01b (2026-12-06): the said words, read from their one home now — the live words' import until then
// PASTLIVE-01 (2026-12-08): costsOf and motoDaysOf (../tripCosts), postOf (../tripPosts) and EXPERIENCES (../experiences) were imported on these
// three lines for P2-R2's typed render of each typed stop's page; no page draws one now, and they left with it
//
import {
  LIVE_STOP_ACCOUNT_ORDER, LIVE_STOP_COST_ACCOUNTS, LIVE_STOP_FACTS, LIVE_STOP_FLIGHT_ACCOUNT, LIVE_STOP_SAID, LIVE_STOP_STAY_ACCOUNT, LiveStopsError, liveIdTakenWords, liveNoSlugWords, // SHOWALL-01 (2026-12-09): the order's five and the three cost accounts — LIVE_STOP_ACCOUNTS and LIVE_STOP_DAY_ACCOUNTS until the two lists went
  liveDayItemsOf, liveOpenDay, livePartOf, livePasses, liveRowFilled, liveSlug, liveStopsOf, type LiveStop, type LiveStopRow, type LiveStopsAnswer, // ACCTYPE-01 (2026-12-08): livePartCategories went — the reader works the day out by account and TYPE · MYWORDS-01 (2026-12-08): and liveDayItemsOf and liveRowFilled — a day's recorded items, in P1-L12
} from '../liveStops';
import {
  LIVE_BROWSER_TITLE_TAIL, LIVE_NO_AMOUNT_MARK, LIVE_REST_TEXT, LIVE_SECTION_KEYS, // ACCTYPE-01 (2026-12-08): LIVE_BOOKED_LABEL, LIVE_EVERY_DAY_LABEL and LIVE_TOTAL_LABEL went with the old costs card; the ledger's mark came · DAYS-03 (2026-12-07): LIVE_MAP_WORDS, LIVE_NOTHING_PICKED, LIVE_NO_AMOUNT and LIVE_NO_ROWS_WORDS left with the row cards
  LIVE_SHARE_LABEL, LIVE_SHARE_UNIT, LIVE_STATE_WORDS, LIVE_WHY_LABEL, LiveStopWordsError, liveClockWords, liveCountWords, // ITIN-01 (2026-12-20): LIVE_NOTES_LABEL and LIVE_WHAT_LABEL went — a day's item carries its why alone · ACCTYPE-01 (2026-12-08): liveCostWords went · BLOG-LIVE-01b (2026-12-06): LIVE_FIGURE_SAID_WORDS moved to src/lib/wasHereWords.ts, imported above
  liveDatesWords, liveHoursBarWords, liveHoursKeyWords, liveLedgerWords, liveMetadataWords, livePlaceLine, liveReadDay, liveReadWords, liveRowLabel, // ACCTYPE-01 (2026-12-08): the day's and the ledger's words in; livePartCostWords, liveRoutineBarWords, liveRoutineKey and liveRoutineKeyWords out · DAYS-03 (2026-12-07): liveMapHref and liveRowFootWords left with the row cards
  liveRowWhenWords, liveSectionWords, liveShareWords, liveSpanWords, liveStateWords, liveTileWords, liveTitleWords, // ACCTYPE-01 (2026-12-08): liveTotalWords went · DAYS-03 (2026-12-07): liveRowNameWords, liveRowStateWords and liveTagHref too
  liveStopsAround, liveWeekWords, liveWordItemOf, LIVE_EVENTS_INTRO, // BLOG-01 (2026-12-20): and the events' intro, for P2-V7's law of the word stop · MYWORDS-01 (2026-12-08): liveWordItemOf and the three labels in, liveChipWords out — a day's chip, until then
} from '../liveStopWords';
import { readLiveStops } from '../liveStopsRead'; import { livePlacesOf } from '../livePlaces'; // BLOG-01 (2026-12-20): the events' words, held to the law of the long dash in P1-L12
import * as PostPage from '@/app/my-trip/[id]/page';
import * as TypedView from '@/components/trip/TripPostView'; // PASTLIVE-01 (2026-12-08): TripPostView's default, P2-R2's typed render, left the line
import LiveStopView, { LIVE_SECTION_IDS, LIVE_STOP_ACCOUNT_INKS, LIVE_STOP_PART_INKS } from '@/components/trip/LiveStopView'; // ACCTYPE-01 (2026-12-08): an account's ink by its slot, for LIVE_STOP_COST_INKS (a cost row's by its role), which went
import { SummaryPanelView } from '@/components/trip/StopSummaryPanel'; import type { PublishedSummary } from '../stopSummaryRead'; // SUMMARY-02 (2026-12-06): the owner's panel's rows, drawn for P2-V7's census, and a page's published summaries
import LiveStopJournal from '@/components/trip/LiveStopJournal';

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
const { BOOK_BUTTON, BOOK_HREF, POST_BACK, POST_BACK_HREF } = TypedView;

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const thrown = (run: () => unknown): Error => { try { run(); } catch (error) { if (error instanceof Error) return error; return assert.fail(`it threw ${String(error)}, no Error`); } return assert.fail('it did not throw'); };

// ── THE STAND-IN CLIENT, THE SHEET IT YIELDS AND THE MADE-UP TRIP ────────────
// HOME-LIVE-01 (2026-12-05): moved, as written, to ./liveStopFixture.ts — homeLive01.test.ts builds its live stops the same way, so the two tests share one fixture.

// ═════════════════════════════════════════════════════════════════════════════
// PART 1 — THE READER AND THE ONE READ
// ═════════════════════════════════════════════════════════════════════════════

test('P1-L1 privacy: a row on another book, at homebase, with no line or with no place is nowhere in the answer — not handed over, not counted, not named; a row passes on any account (SHOWALL-01, Alex 2026-12-09: a row on any account but the five failed too, and the five and no other passed, until then)', async () => {
  assert.equal(count(code(READER), 'LIVE_STOP_ACCOUNTS'), 0, 'no list of accounts stands on the privacy list'); // SHOWALL-01 (2026-12-09): [...LIVE_STOP_ACCOUNTS], ['9100', '9200', '9500', '9600', '9960'], 'exactly these five, in this order', until then
  assert.equal(LIVE_STOP_STAY_ACCOUNT, '9200');
  assert.ok((LIVE_STOP_COST_ACCOUNTS as readonly string[]).includes(LIVE_STOP_STAY_ACCOUNT) && (LIVE_STOP_COST_ACCOUNTS as readonly string[]).includes(LIVE_STOP_FLIGHT_ACCOUNT)); // SHOWALL-01 (2026-12-09): each one of the three cost accounts — of LIVE_STOP_ACCOUNTS until then
  assert.match(code(CALENDAR_GRID), /const LODGING_COA_CODE = '9200';/, 'the code the calendar holds privately — the two are equal');
  assert.match(comments(READER), /privacy — 2026-12-04/);
  assert.equal(count(comments(READER), 'privacy — 2026-12-04'), 2, 'the comment on both says privacy and the date');
  // Four rows that fail, each with a string of its own — inside the stay's dates, at its place where they have one. SHOWALL-01 (2026-12-09): a fifth, on the chart's other
  // Personal account (6150), failed on its account until then — a row on any account passes now (showAll01.test.ts A1 hands one over)
  const FAILS: readonly Plan[] = [
    { id: 'fail-book', kind: 'Client Lunch', account: '9500', day: '2027-03-05', entity: 'B', vendor: { name: 'Ledger House Cafe' } },
    { id: 'fail-homebase', kind: 'Porch Brunch', account: '9500', day: '2027-03-06', location: 'homebase', vendor: { name: 'Back Porch Griddle' } },
    { id: 'fail-noplace', kind: 'Nowhere Brunch', account: '9500', day: '2027-03-06', place: null, vendor: { name: 'Roadside Skillet' } },
    { id: 'fail-noline', kind: 'Loose Supper', account: '9500', day: '2027-03-06', start: '19:00', entity: 'X', record: { outcome: 'done', cents: 777, note: 'Unjoined bowl' } },
  ];
  const sheet = await sheetOf([...TRIP, ...FAILS], BEFORE);
  const failing = sheet.filter((row) => !livePasses(row));
  assert.deepEqual(failing.map((row) => row.description).sort(), ['Client Lunch', 'Loose Supper', 'Nowhere Brunch', 'Porch Brunch'], 'the sheet holds the four, and each fails'); // SHOWALL-01 (2026-12-09): and 'Quillmart Run', 'the sheet holds the five', until then
  assert.deepEqual(failing.map((row) => [row.description, row.book === BOOK_WORDS.personal, row.location, row.segments === null ? null : row.segments.category, row.place === null]).sort(), [
    ['Client Lunch', false, 'travel', '9500', false], ['Loose Supper', false, null, null, false], ['Nowhere Brunch', true, 'travel', '9500', true], ['Porch Brunch', true, 'homebase', '9500', false],
  ], 'each fails on its own count: the book, no line at all, no place, the Location'); // SHOWALL-01 (2026-12-09): and ['Quillmart Run', true, 'travel', '6150', false] — '… the account' — until then
  const withFails = liveStopsOf(sheet, TYPED, { today: BEFORE, readAt: readAtOf(BEFORE) });
  const text = JSON.stringify(withFails);
  for (const own of ['Client Lunch', 'Ledger House Cafe', 'Client Meals', 'Porch Brunch', 'Back Porch Griddle', 'Nowhere Brunch', 'Roadside Skillet', 'Loose Supper', 'Unjoined bowl']) { // SHOWALL-01 (2026-12-09): the 6150 row's four — 'Quillmart Run', 'Quillmart Grocer', 'the pantry was bare', 'Pantry' — first until then
    assert.equal(text.includes(own), false, `${own} is nowhere in the answer`);
  }
  assert.deepEqual(withFails, await liveOf(TRIP), 'not counted, not summed: the answer is the trip’s own, to the last figure');
  assert.equal(withFails.unplaced, 0, 'a row that fails is no unplaced row either');
  // Any account: a row passes on each of the five, and on each other account the chart holds (SHOWALL-01, Alex 2026-12-09: the five and no other, on no sixth, until then).
  const passOn = async (accountCode: string): Promise<boolean> => (await sheetOf([{ id: 'one', kind: 'One Row', account: accountCode, day: '2027-03-05' }], BEFORE)).every(livePasses);
  for (const five of LIVE_STOP_ACCOUNT_ORDER) assert.equal(await passOn(five), true, `${five} passes`); // SHOWALL-01 (2026-12-09): the order's five — LIVE_STOP_ACCOUNTS' until then
  for (const sixth of ['9400', '6150']) assert.equal(await passOn(sixth), true, `${sixth} passes too`); // SHOWALL-01 (2026-12-09): false, `${sixth} is not one of the five`, until then
  assert.deepEqual([...LOCATION_CLASSES], ['travel', 'homebase', 'fixed']); // FIXED-01 (2026-12-10): ['travel', 'homebase'] until then — the live reader still takes travel alone (liveStops.ts LIVE_STOP_LOCATION)
});

test('P1-L2 the seam is the end of the typed log’s last stop: a stay that starts before it is no live stop, one on it is; a last typed stop with no end is thrown by name (PASTLIVE-01 (2026-12-08): there is no seam — a stay before it is a stop, and takes the id of the typed stop whose window holds its COVERS FROM; every typed stop with no end is thrown by name; an empty typed log is no error)', async () => {
  const early: Plan = { ...STAY, id: 'early', day: '2027-03-03', covers: ['2027-03-03', '2027-03-09'] };
  assert.deepEqual((await liveOf([early])).stops.map((s) => [s.id, s.number, s.from]), [['old-quay-2027-02', 1, '2027-03-03']], 'COVERS FROM the day before the old seam: a stop — inside the typed Old Quay stop’s window [2027-02-20, 2027-03-04), so its id'); // PASTLIVE-01 (2026-12-08): [], 'COVERS FROM the day before the seam: no live stop', until then
  assert.equal((await liveOf([early])).unplaced, 0, 'its rows are its own: none unplaced'); // PASTLIVE-01 (2026-12-08): 'and it stands before the seam, so it is not counted as unplaced' until then
  const onSeam = onlyStop(await liveOf([STAY]));
  assert.deepEqual([onSeam.from, SEAM, onSeam.id], [FROM, FROM, 'port-lark-2027-03'], 'COVERS FROM on the old seam: a stop, in no typed window — its own id'); // PASTLIVE-01 (2026-12-08): 'COVERS FROM on the seam: a live stop' until then
  // PASTLIVE-01 (2026-12-08): a typed stop whose window holds this stay gives it its id — the seam followed the typed stops handed in, and a typed log that ended later moved it past this stay ([]), until then
  const later = [typedStop('gull-rock-2027-03', '2027-03-04', '2027-03-20'), ...TYPED];
  assert.deepEqual((await liveOf([STAY], BEFORE, later)).stops.map((s) => [s.id, s.number]), [['gull-rock-2027-03', 1]], 'its COVERS FROM inside Gull Rock’s window: Gull Rock’s id, the old link kept');
  const open = thrown(() => liveStopsOf([], [typedStop('still-here-2027-03', '2027-03-01', null), ...TYPED], { today: BEFORE, readAt: readAtOf(BEFORE) }));
  assert.ok(open instanceof LiveStopsError);
  assert.equal(open.message, 'liveStopsOf: the typed log\'s stop "still-here-2027-03" has no end — it has no window'); // PASTLIVE-01 (2026-12-08): 'liveStopsOf: the typed log\'s last stop, "still-here-2027-03", has no end — there is no seam' until then
  assert.deepEqual(liveStopsOf([], [], { today: BEFORE, readAt: readAtOf(BEFORE) }), { stops: [], refused: [], unplaced: 0, readAt: readAtOf(BEFORE) }, 'an empty typed log holds no window: no error'); // PASTLIVE-01 (2026-12-08): thrown, 'liveStopsOf: the typed log holds no stop — there is no seam', until then
  // what is handed in is read, never repaired
  assert.equal(thrown(() => liveStopsOf([], TYPED, { today: '03/01/2027', readAt: readAtOf(BEFORE) })).message, 'liveStopsOf: today "03/01/2027" is not YYYY-MM-DD');
  assert.equal(thrown(() => liveStopsOf([], TYPED, { today: BEFORE, readAt: '2027-03-01 08:00' })).message, 'liveStopsOf: readAt "2027-03-01 08:00" is not an instant in UTC (YYYY-MM-DDTHH:MM:SS.sssZ)');
});

test('P1-L3 a live stop: its place as typed, its days, its nights, its number after the typed stops (PASTLIVE-01 (2026-12-08): its place among the stops, 1 to N); its id — the city’s slug, its year and its month; an accented city; a second stay in one city and month takes its day; an id a typed stop holds takes its day; an empty slug, and an id still taken, are refused by name', async () => {
  const stop = onlyStop(await liveOf(TRIP));
  assert.deepEqual([stop.id, stop.number, stop.place, stop.from, stop.to, stop.nights], ['port-lark-2027-03', 1, { city: 'Port Lark', region: 'Gull Coast', country: 'Lowland' }, FROM, TO, 9]); // PASTLIVE-01 (2026-12-08): 1 — 3, after the two typed stops, until then
  assert.equal(stop.number, 1, 'the first is 1, its place among the stops'); // PASTLIVE-01 (2026-12-08): TYPED.length + 1, 'the first is one more than the typed count', until then
  // the slug
  assert.deepEqual(['Port Lark', 'São Tomé', 'Æbleø Nord', '  Tin-Roof  Bay!! ', 'Ünïcödé 9', '東京', '— —'].map(liveSlug), ['port-lark', 'sao-tome', 'ble-nord', 'tin-roof-bay', 'unicode-9', '', ''], 'a mark is dropped from its letter; a letter NFKD does not split is outside a–z, one run with what is beside it');
  const stayAt = (id: string, place: string, from: string, to: string): Plan => ({ id, kind: 'Harbor Hostel', account: '9200', day: from, start: '15:00', minutes: null, dollars: 100, covers: [from, to], place });
  assert.equal(onlyStop(await liveOf([stayAt('s', 'São Tomé, Lowland', '2027-04-02', '2027-04-05')])).id, 'sao-tome-2027-04', 'an accented city');
  // two stays in one city and month, in COVERS FROM order: the second takes its day
  const two = await liveOf([stayAt('b', PORT_LARK, '2027-03-20', '2027-03-25'), stayAt('a', PORT_LARK, FROM, '2027-03-09')]);
  assert.deepEqual(two.stops.map((s) => [s.id, s.number, s.from]), [['port-lark-2027-03', 1, FROM], ['port-lark-2027-03-20', 2, '2027-03-20']]); // PASTLIVE-01 (2026-12-08): 1 and 2 — 3 and 4 until then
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
  assert.deepEqual(noSlug.stops.map((s) => [s.id, s.number]), [['port-lark-2027-03', 1]]); // PASTLIVE-01 (2026-12-08): 1 — 3 until then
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
  assert.equal(more.stops[0].dayRows, stop.dayRows + 1); // BLOG-01 (2026-12-20): the day rows' count is dayRows — `places` until then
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

test('P1-L5 what a row hands over: its keys are exactly the twenty-one and the four (HOST-04, 2026-12-18: `host`, its hosted event while it is still ahead, joined the three), in order; each fact by the sheet’s own rule; a record’s id, its row’s key and its address — each a string of its own — are nowhere in the serialized answer, and its WHY and its NOTES are', async () => { // DAYNOTES-01 (2026-12-05): re-pointed by the owner's word — the row's notes and its what are facts now, twenty-one; the nineteen, and its NOTES held back, until then
  assert.deepEqual([...LIVE_STOP_FACTS], ['day', 'endDay', 'start', 'end', 'category', 'kind', 'items', 'vendor', 'tag', 'via', 'viaTag', 'why', 'went', 'stars', 'budgetCents', 'actualCents', 'varianceCents', 'covers', 'dailyCostCents', 'notes', 'what']); // DAYNOTES-01 (2026-12-05): the notes and the what, last — twenty-one
  assert.equal(LIVE_STOP_FACTS.length, 21); // DAYNOTES-01 (2026-12-05): 21 — 19 until then
  assert.deepEqual([...LIVE_STOP_SAID], ['booking', 'stay', 'inDay', 'host']); // HOST-04 (2026-12-18): and 'host', the fourth thing said — the row's hosted event while it is still ahead; ['booking', 'stay', 'inDay'] until then
  for (const held of ['id', 'key', 'address', 'match', 'account', 'segments', 'book', 'location', 'recurring', 'minutes']) assert.equal((LIVE_STOP_FACTS as readonly string[]).includes(held), false, `${held} is no fact handed over`); // DAYNOTES-01 (2026-12-05): notes leaves the held names — every other stays held back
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
  for (const held of ['zzrecordid-secret', 'zzlineid-secret', 'P-9500', '"9500"', 'Personal', '"travel"', '"TRV"']) assert.equal(text.includes(held), false, `${held} never leaves the reader`); // DAYNOTES-01 (2026-12-05): the record's id, the line's key, the account and the book stay held; the notes are handed now (below)
  assert.ok(text.includes('closest bowl to the ferry'), 'its WHY does'); assert.ok(text.includes('zznotes-secret the bowl was cold'), 'and its NOTES do — handed now'); // DAYNOTES-01 (2026-12-05): the notes ARE handed
  const row = onlyStop(answer).days[1].rows[0];
  assert.deepEqual(Object.keys(row), [...LIVE_STOP_FACTS, ...LIVE_STOP_SAID], 'exactly the twenty-one and the four'); // HOST-04 (2026-12-18): the four — 'exactly the twenty-one and the three' until then // DAYNOTES-01 (2026-12-05): twenty-one
  assert.deepEqual(row, {
    day: '2027-03-05', endDay: '2027-03-05', start: '10:00', end: '13:00', category: 'Trip Meals', kind: 'Brunch', items: 'Noodle bowl', vendor: 'Blue Gull Noodles', tag: 'made.up_bluegull', via: 'Table Finch', viaTag: 'made.up_tablefinch',
    why: 'closest bowl to the ferry', went: WENT_WORD, stars: 4, budgetCents: 1000, actualCents: 1250, varianceCents: 250, covers: null, dailyCostCents: null, notes: 'zznotes-secret the bowl was cold', what: null, booking: false, stay: false, inDay: true, host: null, // HOST-04 (2026-12-18): and `host`, its hosted event — this row holds none // DAYNOTES-01 (2026-12-05): the row's notes as the sheet holds them, and its what — none here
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

test('P1-L6 a day shows every account but the three cost accounts (SHOWALL-01, Alex 2026-12-09; two of the five until then): a row on 9500 or 9960 with no booking days is in its day; a flight, the stay, a ground-transport row and a 9960 row that holds booking days are in the costs and in no day', async () => {
  assert.deepEqual([...LIVE_STOP_COST_ACCOUNTS], ['9100', '9200', '9600'], 'the flight’s, the stay’s and ground transport’s accounts'); // SHOWALL-01 (2026-12-09): [...LIVE_STOP_DAY_ACCOUNTS], ['9500', '9960'], until then
  for (const two of ['9500', '9960']) assert.ok(!(LIVE_STOP_COST_ACCOUNTS as readonly string[]).includes(two), `${two} is no cost account`); // SHOWALL-01 (2026-12-09): each one of LIVE_STOP_DAY_ACCOUNTS and of LIVE_STOP_ACCOUNTS, `${two} is one of the five`, until then
  const stop = onlyStop(await liveOf(TRIP));
  const inDays = stop.days.flatMap((day) => day.rows);
  assert.deepEqual([...new Set(inDays.map((row) => row.category))].sort(), ['Trip Meals', 'Trip Outings'], 'the days hold rows of the two accounts');
  assert.ok(inDays.every((row) => row.inDay && !row.booking && !row.stay));
  assert.deepEqual(stop.costs.map((cost) => [cost.role, cost.row.kind, cost.row.category, cost.row.booking, cost.row.inDay]), [
    ['flight', 'Flight', 'Trip Flights', true, false],
    ['stay', 'Harbor Hostel', 'Trip Lodging', true, false],
    ['other', 'Reef Pass', 'Trip Outings', true, false],
    ['ground', 'Harbor Shuttle', 'Trip Rides', false, false], // BLOG-FORMAT-01 (Alex, 2026-12-05): re-pointed — GROUND TRANSPORT IS A ROLE: a cost row on the ground account says so; 'other' until then
  ], 'the flight, the stay, a 9960 row that holds booking days and a ground-transport row: cost rows, each with its role');
  for (const kind of ['Flight', 'Harbor Hostel', 'Reef Pass', 'Harbor Shuttle']) assert.equal(inDays.some((row) => row.kind === kind), false, `${kind} is in no day`);
  assert.deepEqual([stop.dayRows, stop.costRows], [12, 4]); // BLOG-01 (2026-12-20): dayRows — `stop.places` until then
});

test('P1-L7 the stop’s figures, worked out once: places and cost rows; takes and filled; the budget and the rows with none; what is spent — a row that went with no amount said, never 0, a skipped row adding nothing; the budget a day, half up; the four states by today; the stay’s why', async () => {
  const stop = onlyStop(await liveOf(TRIP));
  assert.deepEqual([stop.dayRows, stop.costRows, stop.takes, stop.filled], [12, 4, 15, 0], 'the shuttle is a charge on its date: it takes no record'); // BLOG-01 (2026-12-20): dayRows — `stop.places` until then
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

// HOME-LIVE-01 (2026-12-05): PLACE, recordedDay, DURING and LIVED — the trip he is in the middle of — moved to ./liveStopFixture.ts with the rest.

test('P1-L9 the words — the head and the four figures: a count in words at 1, 13, 21, 100, 999, and 0 and 1,000 thrown by name; the title worked out — with a region, with none, with the city’s own word as its region, at one night; the place line and the dates; the state’s line and its count; each figure and its note — a figure that cannot be worked out says so in words, never $0', async () => {
  assert.deepEqual([1, 9, 10, 13, 19, 20, 21, 40, 99, 100, 104, 110, 121, 999].map(liveCountWords), ['one', 'nine', 'ten', 'thirteen', 'nineteen', 'twenty', 'twenty-one', 'forty', 'ninety-nine', 'one hundred', 'one hundred four', 'one hundred ten', 'one hundred twenty-one', 'nine hundred ninety-nine']);
  for (const bad of [0, 1000, -3, 1.5, Number.NaN]) assert.ok(thrown(() => liveCountWords(bad)) instanceof LiveStopWordsError, `${bad} is refused by name`);
  assert.equal(thrown(() => liveCountWords(0)).message, 'liveCountWords: 0 is not a whole number from 1 to 999');
  assert.equal(thrown(() => liveCountWords(1000)).message, 'liveCountWords: 1000 is not a whole number from 1 to 999');
  const daysOf = (n: number): LiveStop['days'] => Array.from({ length: n }, (_, i) => ({ date: FROM, n: i + 1, rows: [], places: 0, budgetCents: null, spentCents: null })); // the title — BLOG-FORMAT-01 (Alex, 2026-12-05): re-pointed — A LIVE STOP'S TITLE COUNTS THE DAYS ITS JOURNAL SHOWS (stop.days — only their count is read), not its nights. Until then each of the four below handed in { nights: n, place }, and the last read 'at one night'
  assert.equal(liveTitleWords({ days: daysOf(9), place: PLACE }), 'Nine days in Port Lark, Gull Coast.');
  assert.equal(liveTitleWords({ days: daysOf(21), place: { ...PLACE, region: null } }), 'Twenty-one days in Port Lark.', 'no region');
  assert.equal(liveTitleWords({ days: daysOf(104), place: { ...PLACE, region: 'Port Lark' } }), 'One hundred four days in Port Lark.', 'the city’s own word as its region: said once');
  assert.equal(liveTitleWords({ days: daysOf(1), place: PLACE }), 'One day in Port Lark, Gull Coast.', 'at one day');
  assert.deepEqual([livePlaceLine(PLACE), livePlaceLine({ city: 'Salt Flats', region: null, country: 'Lowland' }), livePlaceLine({ city: 'Salt Flats', region: null, country: null })], ['Port Lark, Gull Coast, Lowland', 'Salt Flats, Lowland', 'Salt Flats']);
  const stop = onlyStop(await liveOf(TRIP));
  assert.equal(liveTitleWords(stop), 'Nine days in Port Lark, Gull Coast.');
  assert.equal(liveDatesWords(stop), 'Mar 4–13, 2027');
  // the state's line, then the count
  assert.deepEqual(LIVE_STATE_WORDS, { next: 'Coming up. This fills in as I go.', now: 'I’m here now. This fills in as I go.', past: 'I’ve left. I’m still filling this one in.', final: 'Final. Everything is filled in.' });
  assert.deepEqual(liveStateWords(stop), { line: 'Coming up. This fills in as I go.', count: '0 of 15 filled in.' });
  const lived = onlyStop(await liveOf(LIVED, DURING));
  assert.deepEqual(liveStateWords(lived), { line: 'I’m here now. This fills in as I go.', count: '6 of 15 filled in.' });
  // the four figures — BLOG-FORMAT-01 (Alex, 2026-12-05): re-pointed — the typed pages' four, under their labels (TILE_LABELS), each note opening with what its cents are. Until then: LIVE_TILE_LABELS { duration: TILE_LABELS.duration, places: 'Places', budget: 'Budget', budgetDay: 'Budget / day' } and Duration ('9 nights', 'Mar 4–13, 2027') · Places ('12 places', '4 a day') · Budget ('$1,065.00', '12 places + 4 bookings') · Budget / day ('$118.33', '$1,065.00 ÷ 9 days')
  assert.deepEqual([TILE_LABELS, LIVE_FIGURE_SAID_WORDS], [{ flight: 'Flight', stay: 'Stay / night', moto: 'Ground transport / day', fixed: 'Fixed bookings' }, { budget: 'Budget', paid: 'Paid', part: 'Part paid' }]);
  assert.deepEqual(liveTileWords(stop), [
    { label: 'Flight', value: { kind: 'figure', text: '$420.00', unit: null }, note: `Budget${JOIN}Lowland Air` },
    { label: 'Stay', value: { kind: 'figure', text: '$360.00', unit: null }, note: `Budget${JOIN}$40.00 a night${JOIN}9 nights` },
    { label: 'Ground transport', value: { kind: 'figure', text: '$15.00', unit: null }, note: `Budget${JOIN}$1.67 a day, averaged over 9 days` },
    { label: 'Fixed bookings', value: { kind: 'figure', text: '$855.00', unit: null }, note: `Budget${JOIN}$95.00 a day${JOIN}flight in + stay + reef pass + ground transport` },
  ]); // MYTIME-01 (2026-12-08): the live page's own labels, each figure its total and its daily amount under it — Stay / night $40.00 ($360.00 ÷ 9 nights) and Ground transport / day $1.67 ($15.00 ÷ 9 days), the fixed bookings' names alone, until then
  assert.equal(lived.spentCents, 43150 + 36000 + 1250 + 1527, 'the flight, the stay, a brunch and a night out went with an amount');
  assert.deepEqual([liveLedgerWords(lived).whole, liveTileWords(lived).map((tile) => tile.note)], [{ name: 'Whole stop', budget: { text: '$1,065.00', none: false }, actual: { text: '$819.27', none: false } }, [`Paid${JOIN}Lowland Air`, `Paid${JOIN}$40.00 a night${JOIN}9 nights`, `Budget${JOIN}$1.67 a day, averaged over 9 days`, `Part paid${JOIN}$96.28 a day${JOIN}flight in + stay + reef pass + ground transport`]] /* MYTIME-01 (2026-12-08): each note its daily amount */, 'something is spent: said in the whole stop’s line of the ledger, and each figure says what its cents are'); // ACCTYPE-01 (2026-12-08): the ledger's whole stop line — the total's note, `12 places + 4 bookings · spent so far $819.27` (liveTotalWords, gone with the old costs card), until then // until then: liveTileWords(lived)[2].note — the Budget figure's, which is the total's note
  // singular at one; no flight and no ground row; a row with no budget; no amount at all — the counts and "with no budget" are the total's note (the Budget figure's too, until then); the Places figure's "a day" left with the figure
  const one = onlyStop(await liveOf([{ ...STAY, covers: [FROM, '2027-03-05'] }, { id: 'one', kind: 'Brunch', account: '9500', day: FROM, dollars: null }]));
  assert.deepEqual(liveTileWords(one).map((tile) => [tile.value, tile.note]), [
    [{ kind: 'words', text: NOT_IN_LOG }, null],
    [{ kind: 'figure', text: '$360.00', unit: null }, `Budget${JOIN}$360.00 a night${JOIN}1 night`], // MYTIME-01 (2026-12-08): its total, a night's amount and its one night — `Budget · $360.00 ÷ 1 night` under its rate until then
    [{ kind: 'words', text: NOT_IN_LOG }, null],
    [{ kind: 'figure', text: '$360.00', unit: null }, `Budget${JOIN}$360.00 a day${JOIN}stay`], // MYTIME-01 (2026-12-08): its daily amount first
  ]); assert.deepEqual(liveLedgerWords(one).accounts.map((account) => [account.category, account.lines.map((line) => [line.name, line.budget.text, line.budget.none])]), [['Trip Lodging', [['Harbor Hostel', '$360.00', false]]], ['Trip Meals', [['Brunch', LIVE_NO_AMOUNT_MARK, true]]]], 'a row with no budget: its type\'s budget the mark, never $0'); // ACCTYPE-01 (2026-12-08): the total's note, `1 place + 1 booking · 1 with no budget`, until then
  const alone = onlyStop(await liveOf([{ ...STAY, dollars: null }]));
  assert.deepEqual(liveTileWords(alone).map((tile) => [tile.value, tile.note]), [
    [{ kind: 'words', text: NOT_IN_LOG }, null],
    [{ kind: 'words', text: NOT_IN_LOG }, null],
    [{ kind: 'words', text: NOT_IN_LOG }, null],
    [{ kind: 'words', text: NOT_IN_LOG }, null],
  ], 'no row holds an amount: each of the four says so in words, never $0, with no note'); assert.deepEqual(liveLedgerWords(alone).whole, { name: 'Whole stop', budget: { text: LIVE_NO_AMOUNT_MARK, none: true }, actual: { text: LIVE_NO_AMOUNT_MARK, none: true } }, 'and the whole stop\'s line says so with the mark, never $0'); // ACCTYPE-01 (2026-12-08): the total's note, '1 booking' — no place, that side left out — until then
  const uneven = onlyStop(await liveOf([STAY, ...dayPlans('2027-03-04'), ...dayPlans('2027-03-05').slice(0, 2)]));
  assert.deepEqual(liveTileWords(uneven).map((tile) => tile.label), ['Flight', 'Stay', 'Ground transport', 'Fixed bookings'], 'the four, whatever its days hold'); // MYTIME-01 (2026-12-08): the live page's own four — Object.values(TILE_LABELS) until then // until then: liveTileWords(uneven)[1].note was null, 'the days do not all hold the parts’ count: no note' — the Places figure's note, which left with the figure
});

test('P1-L10 the words — the sections and the clock: the five tabs, `Join me` first (HOST-04, 2026-12-18; the four until then); each section’s small heading, title and line, the day’s title — its hours and the typed post’s tail, or the count of its parts in words when they hold no minutes (DAYBAR-01; MYTIME-01 (2026-12-08): "How I spend my time." and its own line when a day holds hours); a clock, short — noon, midnight, a half hour; a span — two halves, one half said once, an end at midnight; a start that is no clock; one clock alone; none (BLOG-01, 2026-12-20: four tabs again — `Join me` and `My picks` are one, `Events`, its words by what it holds; the days before the costs) (BLOG-02, 2026-12-20: the events’ one title whatever they hold, their intro by what they hold) (ITIN-01, 2026-12-20: the days’ own tab, small heading, title and line — the typed post’s, read, until then)', async () => {
  const stop = onlyStop(await liveOf(TRIP));
  assert.deepEqual([...LIVE_SECTION_KEYS], ['routine', 'picks', 'journal', 'costs']); // BLOG-01 (2026-12-20): 'join' went into the events, and the days come before what it costs — ['join', 'routine', 'picks', 'costs', 'journal'] until then // HOST-04 (2026-12-18): 'join', first — the stop's rows that hold a hosted event still ahead; ['routine', 'picks', 'costs', 'journal'] until then
  assert.deepEqual(LIVE_SECTION_KEYS.map((key) => liveSectionWords(key, stop, { places: true, joins: false }).tab), ['Daily routine', 'Events', 'Trip itinerary', 'Costs']); // ITIN-01 (2026-12-20): the days' tab the itinerary's own, 'Trip itinerary' — 'Daily journal', the typed post's, until then // BLOG-01 (2026-12-20): the events' tab, its words asked with what the section holds — the made-up stop's places, no join — liveSectionWords(key, stop).tab, ['Join me', 'Daily routine', 'My picks', 'Costs', 'Daily journal'], until then // HOST-04 (2026-12-18): and the first section's tab, 'Join me' — the four until then // DAYS-03 (2026-12-07): the days' tab is the typed post's own, 'Daily journal'; 'Daily plan' until then
  assert.deepEqual(liveSectionWords('routine', stop), { tab: SECTION_WORDS.routine.tab, eyebrow: SECTION_WORDS.routine.eyebrow, title: 'How I spend my time.', intro: 'Where my hours go across the whole stay, by type.' }); // MYTIME-01 (2026-12-08): the time's own title and line — '14 hours. Intentionally spent.' and ROUTINE_INTRO until then // DAYBAR-01 (2026-12-07): its parts' 840 minutes and the typed post's tail; 'Four things a day.' until then
  assert.deepEqual([SECTION_WORDS.routine.tab, SECTION_WORDS.routine.eyebrow], ['Daily routine', 'How I structure my day'], 'read from the trip post’s own section words, key `routine`');
  assert.equal(liveSectionWords('routine', { parts: stop.parts.slice(0, 1), hours: [{ category: 'Trip Meals', types: [{ kind: 'Brunch', minutes: 180, percent: 100 }] }], state: 'next' }).title, 'How I spend my time.'); // MYTIME-01 (2026-12-08): no hour count — '3 hours. Intentionally spent.' until then // ACCTYPE-01 (2026-12-08): one type of 180 minutes a day — the title reads the hours, not the parts // DAYBAR-01 (2026-12-07): one part of 180 minutes; 'One thing a day.' until then
  assert.deepEqual((({ title, intro }) => [title, intro])(liveSectionWords('routine', { parts: stop.parts.slice(0, 1).map((part) => ({ ...part, minutes: 0 })), hours: [], state: 'next' })), ['One thing a day.', ROUTINE_INTRO], 'no day that holds hours: the count of the parts, as it was — and the typed post’s line under it'); // MYTIME-01 (2026-12-08): and its line, ROUTINE_INTRO still — the title alone was read until then // ACCTYPE-01 (2026-12-08): hours [] — parts that held no minutes until then // DAYBAR-01 (2026-12-07)
  assert.ok(thrown(() => liveSectionWords('routine', { parts: [], hours: [], state: 'next' })) instanceof LiveStopWordsError, 'a stop with no part has no such heading: asked, it is refused by name'); // ACCTYPE-01 (2026-12-08): and no hours
  assert.deepEqual(liveSectionWords('picks', stop, { places: true, joins: false }), { tab: 'Events', eyebrow: 'The events', title: 'Past & Upcoming Events.', intro: 'Every place on this stop, one kind at a time, with what it cost against my plan.' }); // BLOG-02 (2026-12-20): one title whatever the section holds, and the places' line without "Tap one to see its day." — title: 'Past Events.', intro: 'Every place I’ve been on this stop, one kind at a time, with what it cost against my plan. Tap one to see its day.', until then // BLOG-01 (2026-12-20): the events' words, by what the section holds — liveSectionWords('picks', stop), { tab: 'My picks', eyebrow: 'The places', title: 'Places I picked.', intro: 'Every place on the plan. Tap a place to see its day.' }, until then
  assert.deepEqual(liveSectionWords('costs', stop), { tab: 'Costs', eyebrow: SECTION_WORDS.costs.eyebrow, title: 'What I think it’ll cost.', intro: 'Budget is what I plan to spend. Spent is what I really paid, once I’ve been.' });
  for (const state of ['now', 'past', 'final'] as const) assert.equal(liveSectionWords('costs', { parts: stop.parts, hours: stop.hours, state }).title, 'What it costs.', state); // ACCTYPE-01 (2026-12-08): the words read the hours too
  assert.deepEqual(liveSectionWords('journal', stop), { tab: 'Trip itinerary', eyebrow: 'The itinerary', title: 'Trip itinerary.', intro: 'Tap a day. Each plan says why I picked it, nothing else.' }); // ITIN-01 (2026-12-20): the itinerary's own words — { tab: SECTION_WORDS.journal.tab, eyebrow: SECTION_WORDS.journal.eyebrow, title: SECTION_WORDS.journal.title, intro: JOURNAL_INTRO }, the typed post's, read, until then // DAYS-03 (2026-12-07): the typed post's own tab, title and intro, read from its words; { tab: 'Daily plan', title: 'The daily plan.', intro: 'Pick a day to see where I’m going, when, and what it costs.' } until then
  assert.deepEqual([SECTION_WORDS.journal.tab, SECTION_WORDS.journal.title], ['Daily journal', 'The daily journal.'], 'read from the trip post’s own section words, key `journal`'); // DAYS-03 (2026-12-07)
  // a clock, short
  assert.deepEqual(['18:00', '18:30', '12:00', '00:00', '00:05', '09:07', '23:59', '13:00'].map(liveClockWords), ['6pm', '6:30pm', '12pm', '12am', '12:05am', '9:07am', '11:59pm', '1pm']);
  for (const bad of ['6pm', '24:00', '9:00', '12:60', 'all day']) assert.ok(thrown(() => liveClockWords(bad)) instanceof LiveStopWordsError, `${bad} is no clock`);
  // a span
  assert.deepEqual([liveSpanWords('10:00', '13:00'), liveSpanWords('13:00', '18:00'), liveSpanWords('21:00', '00:00'), liveSpanWords('21:00', '23:59')], ['10am–1pm', '1–6pm', '9pm–midnight', '9pm–midnight']);
  assert.deepEqual([liveSpanWords('08:00', '09:30'), liveSpanWords('11:30', '12:00'), liveSpanWords('12:00', '13:15'), liveSpanWords('00:00', '06:00')], ['8–9:30am', '11:30am–12pm', '12–1:15pm', '12–6am']);
  assert.deepEqual([liveSpanWords('all day', null), liveSpanWords('10:00', null), liveSpanWords(null, '13:00'), liveSpanWords(null, '00:00'), liveSpanWords(null, null)], ['all day', '10am', '1pm', 'midnight', null], 'a start that is no clock prints as it is; one clock says it alone; none, nothing');
  assert.doesNotMatch(String(liveSpanWords('10:00', '13:00')), / /, 'an en dash, no spaces');
  // the day's key and the bar's words — DAYBAR-01 (2026-12-07): one line per category, its parts' minutes summed, and the bar's words the key's lines; a part's key line (livePartKeyWords: Brunch · 10am–1pm, Outing · 1–6pm, Dinner · 6–9pm, Night Out · 9pm–midnight) until then, gone now
  // ACCTYPE-01 (2026-12-08): the key by account and TYPE — a line a type, its minutes a day — and the bar's words the key's lines, every account's in turn; one line per category (liveRoutineKey of livePartCategories: Trip Meals · 6h, Trip Outings · 8h) until then
  assert.deepEqual(stop.hours.flatMap((account) => account.types.map(liveHoursKeyWords)), [`Brunch${JOIN}21%`, `Dinner${JOIN}21%`, `Outing${JOIN}36%`, `Night Out${JOIN}21%`]); // MYTIME-01 (2026-12-08): a line its TYPE and its percent of the stay's hours — 3h, 3h, 5h, 3h until then
  assert.equal(liveHoursBarWords(stop.hours), `Brunch${JOIN}21%, Dinner${JOIN}21%, Outing${JOIN}36%, Night Out${JOIN}21%`); // MYTIME-01 (2026-12-08)
  assert.doesNotMatch(code(WORDS), /\blivePartKeyWords\b/, 'a part’s key line is gone'); // DAYBAR-01 (2026-12-07)
  // DAYBAR-01 (2026-12-07): a label and its hours, the label alone with none — said now by the one reader of withSpan, a day row's when-line; by livePartKeyWords until then
  assert.equal(liveRowWhenWords({ items: null, kind: 'Market Stall', start: 'all day', end: null }), `Market Stall${JOIN}all day`);
  assert.equal(liveRowWhenWords({ items: null, kind: 'Brunch', start: null, end: null }), 'Brunch', 'no hours: the label alone');
});

test('P1-L11 the words — a day row: its label — its ITEMS, else its kind; its when-line; a row in its own words — its TYPE, its vendor else its label, its clock, its state — none when it went, skipped, else planned (SHOWALL-01, Alex 2026-12-09; skipped on a skipped row alone until then) — its typed lines (MYWORDS-01, 2026-12-08; a day’s chip — a place marked went, under its part of the day’s label, DAYS-03, 2026-12-07 — until then); a week’s line. DAYS-03 (2026-12-07): the card’s own words are gone — its name, its state, its foot, the tag’s and the map’s links, and the line for a day with no row, each held here until then', async () => {
  const lived = onlyStop(await liveOf(LIVED, DURING));
  const [brunch, outing, dinner, night] = lived.days[0].rows;
  const planned = lived.days[1].rows[1];
  assert.deepEqual([brunch, outing, dinner, night, planned].map(liveRowLabel), ['Noodle bowl', 'Outing', 'Dinner', 'Night Out', 'Outing'], 'its ITEMS, else its kind');
  assert.deepEqual([brunch, outing, night].map(liveRowWhenWords), [`Noodle bowl${JOIN}10am–1pm`, `Outing${JOIN}1–6pm`, `Night Out${JOIN}9pm–midnight`]);
  // an item, a week — MYWORDS-01 (2026-12-08): a row in its own words (liveWordItemOf), as the view hands it for a row that holds a record; the chip below until then, liveChipWords(row, partOf(row)) with partOf = (row) => lived.parts[livePartOf(lived.parts, row)]: [{ kind: 'Brunch', value: 'Blue Gull Noodles' }, null, { kind: 'Dinner', value: 'Lantern Deck' }, { kind: 'Night Out', value: 'Pier & Co / Late Room' }, null] // a chip, a week — DAYS-03 (2026-12-07): a place marked went, under its part of the day's label (the row's part found by livePartOf over the stop's parts); a row with no vendor, or not marked went, gives none. [{ kind: 'Noodle bowl', value: 'Blue Gull Noodles' }, null, { kind: 'Night Out', value: 'Pier & Co / Late Room' }] for brunch, the outing and the night, the row's label and its vendor, until then
  assert.deepEqual([brunch, outing, dinner, night, planned].map((row) => [row.went, row.vendor]), [[WENT_WORD, 'Blue Gull Noodles'], [SKIPPED_WORD, null], [WENT_WORD, 'Lantern Deck'], [WENT_WORD, 'Pier & Co / Late Room'], [NOT_RECORDED_WORDS, null]], 'the rows, as the sheet holds them');
  assert.deepEqual([brunch, outing, dinner, night, planned].map((row) => liveWordItemOf({ row, cost: null, clock: row.start })), [
    { kind: 'Brunch', name: 'Blue Gull Noodles', when: '10am', state: null, lines: [{ key: 'why', label: LIVE_WHY_LABEL, text: 'closest bowl to the ferry' }] },
    { kind: 'Outing', name: 'Outing', when: '1pm', state: SKIPPED_WORD, lines: [] },
    { kind: 'Dinner', name: 'Lantern Deck', when: '6pm', state: null, lines: [] },
    { kind: 'Night Out', name: 'Pier & Co / Late Room', when: '9pm', state: null, lines: [] },
    { kind: 'Outing', name: 'Outing', when: '1pm', state: PLANNED_WORD, lines: [] }, // SHOWALL-01 (2026-12-09): the row not recorded says planned — state: null until then
  ], 'its TYPE; its vendor, else its label; its clock; skipped on the skipped row, planned on the row not recorded, none on a row that went; its WHY as typed, and no line it holds none of'); // SHOWALL-01 (2026-12-09): '… skipped on the skipped row alone …' until then
  assert.deepEqual(lived.weeks.map(liveWeekWords), [`Week 1${JOIN}Mar 4–10, 2027`, `Week 2${JOIN}Mar 11–12, 2027`]);
  // DAYS-03 (2026-12-07): the card's words are gone from the leaf — held here until then: its name (or "Nothing picked yet"), its state (the WENT word and its stars), its foot (Budget, Spent, over or under, "no amount typed", the tag with its link, the "Map" link) and "Nothing planned for this day yet."
  for (const gone of ['liveRowNameWords', 'liveRowStateWords', 'liveRowFootWords', 'LiveRowFootWords', 'liveTagHref', 'liveMapHref', 'LIVE_NOTHING_PICKED', 'LIVE_NO_AMOUNT', 'LIVE_MAP_WORDS', 'LIVE_NO_ROWS_WORDS']) assert.doesNotMatch(code(WORDS), new RegExp(`\\b${gone}\\b`), `${gone} is gone`);
});

test('P1-L12 the words — the costs, the read line and the browser title: the ledger, each account by its category and each TYPE with its budget and its actual, the mark where none, the whole stop’s line (ACCTYPE-01, 2026-12-08: a booking’s name and its two lines, the stay’s nights at their cost a night, the amount paid once it went, a part’s line and the total until then); the budget by category, by account, and its rows, the rest while it is coming up; when the sheet was read; the metadata; no long dash in any word of the leaf but the browser title’s', async () => {
  const stop = onlyStop(await liveOf(TRIP));
  // ACCTYPE-01 (2026-12-08): THE LEDGER took the old costs card's place — LIVE_BOOKED_LABEL ('Booked for the whole stay'), LIVE_EVERY_DAY_LABEL ('Every day') and LIVE_TOTAL_LABEL ('Budget for the whole stop') went with it, and its lines (liveCostWords: a booking's name by the trip post's labels, its vendor, who it was booked via, its ITEMS, the stay's nights at their cost; livePartCostWords: a part's count at its each, '1 place'; liveTotalWords: the total and its note). The ledger draws no vendor and no detail: each account by its category, each TYPE with its budget and its actual, the mark where none, then the whole stop's
  assert.deepEqual([LIVE_SHARE_LABEL, LIVE_SHARE_UNIT, LIVE_NO_AMOUNT_MARK], ['Budget by category', 'a day, on average', '–']);
  assert.deepEqual(liveLedgerWords(stop), {
    heads: LIVE_COST_HEADS,
    accounts: [
      { category: 'Trip Flights', lines: [{ name: 'Flight', budget: { text: '$420.00', none: false }, actual: { text: LIVE_NO_AMOUNT_MARK, none: true } }] },
      { category: 'Trip Lodging', lines: [{ name: 'Harbor Hostel', budget: { text: '$360.00', none: false }, actual: { text: LIVE_NO_AMOUNT_MARK, none: true } }] },
      { category: 'Trip Rides', lines: [{ name: 'Harbor Shuttle', budget: { text: '$15.00', none: false }, actual: { text: LIVE_NO_AMOUNT_MARK, none: true } }] },
      { category: 'Trip Meals', lines: [{ name: 'Dinner', budget: { text: '$45.00', none: false }, actual: { text: LIVE_NO_AMOUNT_MARK, none: true } }, { name: 'Brunch', budget: { text: '$30.00', none: false }, actual: { text: LIVE_NO_AMOUNT_MARK, none: true } }] },
      { category: 'Trip Outings', lines: [{ name: 'Outing', budget: { text: '$75.00', none: false }, actual: { text: LIVE_NO_AMOUNT_MARK, none: true } }, { name: 'Night Out', budget: { text: '$60.00', none: false }, actual: { text: LIVE_NO_AMOUNT_MARK, none: true } }, { name: 'Reef Pass', budget: { text: '$60.00', none: false }, actual: { text: LIVE_NO_AMOUNT_MARK, none: true } }] },
    ],
    whole: { name: 'Whole stop', budget: { text: '$1,065.00', none: false }, actual: { text: LIVE_NO_AMOUNT_MARK, none: true } },
  }, 'each account in its slot by its category, each TYPE by its budget, largest first, a tie first seen; nothing spent before the stop: every actual the mark, never $0');
  assert.deepEqual([STOP_COST_LABELS.flightIn, STOP_COST_LABELS.stay], ['Flight in', 'Stay']);
  const viaOnly = liveLedgerWords(onlyStop(await liveOf([{ ...STAY, vendor: undefined }, { ...FLIGHT, dollars: null, vendor: undefined }])));
  assert.deepEqual(viaOnly.accounts, [{ category: 'Trip Flights', lines: [{ name: 'Flight', budget: { text: LIVE_NO_AMOUNT_MARK, none: true }, actual: { text: LIVE_NO_AMOUNT_MARK, none: true } }] }, { category: 'Trip Lodging', lines: [{ name: 'Harbor Hostel', budget: { text: '$360.00', none: false }, actual: { text: LIVE_NO_AMOUNT_MARK, none: true } }] }], 'no budget: the mark, never $0');
  // once it went with an amount: the actual beside the budget — a skipped row and a row with no amount add nothing to it
  const lived = onlyStop(await liveOf(LIVED, DURING));
  const livedLedger = liveLedgerWords(lived);
  assert.deepEqual(livedLedger.accounts.slice(0, 2), [{ category: 'Trip Flights', lines: [{ name: 'Flight', budget: { text: '$420.00', none: false }, actual: { text: '$431.50', none: false } }] }, { category: 'Trip Lodging', lines: [{ name: 'Harbor Hostel', budget: { text: '$360.00', none: false }, actual: { text: '$360.00', none: false } }] }]);
  assert.deepEqual(livedLedger.accounts.slice(3), [{ category: 'Trip Meals', lines: [{ name: 'Dinner', budget: { text: '$45.00', none: false }, actual: { text: LIVE_NO_AMOUNT_MARK, none: true } }, { name: 'Brunch', budget: { text: '$30.00', none: false }, actual: { text: '$12.50', none: false } }] }, { category: 'Trip Outings', lines: [{ name: 'Outing', budget: { text: '$75.00', none: false }, actual: { text: LIVE_NO_AMOUNT_MARK, none: true } }, { name: 'Night Out', budget: { text: '$60.00', none: false }, actual: { text: '$15.27', none: false } }, { name: 'Reef Pass', budget: { text: '$60.00', none: false }, actual: { text: LIVE_NO_AMOUNT_MARK, none: true } }] }], 'what each TYPE spent, so far; the skipped outing and the dinner that went with no amount add nothing');
  assert.deepEqual(liveLedgerWords(stop).whole, { name: 'Whole stop', budget: { text: '$1,065.00', none: false }, actual: { text: LIVE_NO_AMOUNT_MARK, none: true } }, 'the whole stop: the stop\'s budget, and nothing spent');
  // "Budget by category"
  const share = liveShareWords(stop);
  if (share === null) return assert.fail('the trip has a budget a day');
  assert.deepEqual([share.label, share.rate, share.unit, share.note, share.rest], ['Budget by category', '$118.33', 'a day, on average', '$1,065.00 spread over 9 days.', { label: REST_LABEL, text: LIVE_REST_TEXT }]);
  assert.deepEqual([REST_LABEL, LIVE_REST_TEXT], ['The rest', 'Every number is a budget, not a bill. What I really spend shows up here after I’ve been.']);
  assert.deepEqual(share.rows, [
    { slot: 0, name: 'Trip Flights', sum: '$420.00 ÷ 9 days', spent: null, rate: '$46.67', budgetCents: 42000 }, // BLOG-LIVE-01b (2026-12-06): nothing spent before the stop: spent null, a line of its own
    { slot: 1, name: 'Trip Lodging', sum: '$360.00 ÷ 9 days', spent: null, rate: '$40.00', budgetCents: 36000 },
    { slot: 2, name: 'Trip Rides', sum: '$15.00 ÷ 9 days', spent: null, rate: '$1.67', budgetCents: 1500 },
    { slot: 3, name: 'Trip Meals', sum: '$75.00 ÷ 9 days', spent: null, rate: '$8.33', budgetCents: 7500 },
    { slot: 4, name: 'Trip Outings', sum: '$195.00 ÷ 9 days', spent: null, rate: '$21.67', budgetCents: 19500 },
  ], 'a row for each account that holds a budget, in its slot: its budget over the stay’s days, half up'); // ACCTYPE-01 (2026-12-08): by account — a row for each cost row and each part (`from`, `at`: Flight in, Stay, Reef Pass, Ground transport, Brunch, Outing, Dinner, Night Out) until then
  assert.equal(share.bar, share.rows.map((row) => `${row.name}${JOIN}${row.rate}`).join(', '));
  const livedShare = liveShareWords(lived);
  if (livedShare === null) return assert.fail('the lived trip has a budget a day');
  assert.equal(livedShare.rest, null, 'any state but coming up: the foot is not drawn');
  assert.deepEqual([livedShare.rows[0].sum, livedShare.rows[0].spent, livedShare.rows[3].sum, livedShare.rows[3].spent, livedShare.rows[2].sum, livedShare.rows[2].spent], ['$420.00 ÷ 9 days', 'spent $431.50 of $420.00 so far', '$75.00 ÷ 9 days', 'spent $12.50 of $75.00 so far', '$15.00 ÷ 9 days', null]); // ACCTYPE-01 (2026-12-08): by account — the flight's, the meals' (a brunch paid $12.50) and ground transport's (nothing paid: no spent line), each "spent $A of $B so far"; the flight in's, the brunches' and the outings' parts, each "spent $A so far", until then // BLOG-LIVE-01b (2026-12-06): the sum is the spread alone, and what is spent so far a separate line; joined into the sum by JOIN until then
  const partial = liveShareWords(onlyStop(await liveOf([STAY, { id: 'bare', kind: 'Brunch', account: '9500', day: '2027-03-05', dollars: null }])));
  assert.deepEqual(partial === null ? null : partial.rows.map((row) => row.name), ['Trip Lodging'], 'an account with no budget is not drawn'); // ACCTYPE-01 (2026-12-08): by account — ['Stay'], 'a row with no budget is not drawn', until then
  assert.equal(liveShareWords(onlyStop(await liveOf([{ ...STAY, dollars: null }]))), null, 'no budget a day: no card');
  // the read line; the metadata
  assert.equal(liveReadDay('2027-03-02T23:59:59.999Z'), '2027-03-02');
  assert.equal(liveReadWords('2027-03-02T08:00:00.000Z'), 'Read from my trip sheet Mar 2, 2027. It updates by itself as I fill the sheet in.');
  for (const bad of ['2027-03-02', '2027-03-02T08:00:00Z', '2027-03-02T08:00:00.000+08:00', 'now']) assert.ok(thrown(() => liveReadWords(bad)) instanceof LiveStopWordsError, `${bad} is no instant in UTC`);
  assert.deepEqual(liveMetadataWords(stop), { title: 'Nine days in Port Lark, Gull Coast. — my trip — Temple Stuart', description: 'Stop 1 of my trip: the plan day by day, and what it costs.' }); // PASTLIVE-01 (2026-12-08): Stop 1 — Stop 3 until then
  assert.equal(LIVE_BROWSER_TITLE_TAIL, ' — my trip — Temple Stuart');
  assert.equal(count(code(PAGE), 'Temple Stuart'), 0, 'the page types no title of its own: every id’s is liveMetadataWords'); // PASTLIVE-01 (2026-12-08): the typed stops’ own form, as the page wrote it — code(PAGE).includes('} — my trip — Temple Stuart`') — until then
  // no long dash in any word of the leaf but the browser title's
  const leaf = code(WORDS);
  const dashed = leaf.split('\n').filter((line) => line.includes('—'));
  assert.deepEqual(dashed, ["export const LIVE_SUMMARY_SIGNED_OUT = 'signed out — sign in again';", "export const LIVE_BROWSER_TITLE_TAIL = ' — my trip — Temple Stuart';"], 'the two lines of the leaf’s code that hold a long dash'); // SUMMARY-02 (2026-12-06): and the owner's panel's signed-out words, his own (his ruling, 2026-12-06) — drawn in the panel alone, never on the page; 'the one line …', the browser title's, until then
  const EVERY_HOLDS = [{ places: true, joins: true }, { places: true, joins: false }, { places: false, joins: true }]; // BLOG-01 (2026-12-20): what the events section can hold — BLOG-02 (2026-12-20): and the events' words below asked with the instant each page was read, its day the one a place still ahead is told by (livePlacesOf(stop) and livePlacesOf(lived) until then)
  const drawn = JSON.stringify([
    liveTitleWords(stop), livePlaceLine(stop.place), liveDatesWords(stop), Object.values(LIVE_STATE_WORDS), liveStateWords(lived), liveTileWords(stop), liveTileWords(lived), EVERY_HOLDS.map((holds) => LIVE_SECTION_KEYS.map((key) => liveSectionWords(key, stop, holds))), // BLOG-01 (2026-12-20): each section's words by each thing the events can hold, and the events' own words below — LIVE_SECTION_KEYS.map((key) => liveSectionWords(key, stop)) and liveSectionWords(key, lived), and stop.picks, lived.picks, until then
    EVERY_HOLDS.map((holds) => LIVE_SECTION_KEYS.map((key) => liveSectionWords(key, lived, holds))), stop.hours.flatMap((account) => [account.category, ...account.types.map(liveHoursKeyWords)]), liveHoursBarWords(stop.hours), livePlacesOf(stop, readAtOf(BEFORE)), livePlacesOf(lived, readAtOf(DURING)), lived.days.flatMap((day) => liveDayItemsOf(lived, day).filter((item) => liveRowFilled(item.row)).map(liveWordItemOf)), LIVE_WHY_LABEL, // ITIN-01 (2026-12-20): the WHY's label alone — a day's item carries its why alone; LIVE_NOTES_LABEL and LIVE_WHAT_LABEL beside it until then // MYWORDS-01 (2026-12-08): a day's recorded items in their own words, and the three labels — a line's text is the row's as typed, and these made-up rows' hold no long dash; the chips, lived.days.flatMap((day) => day.rows.map((row) => liveChipWords(row, lived.parts[livePartOf(lived.parts, row)]))), until then // DAYS-03 (2026-12-07): a day's chips alone — the cards' when-line, name, state and foot, drawn no more, until then // DAYBAR-01 (2026-12-07): the key's words and the bar's — stop.parts.map(livePartKeyWords) and liveRoutineBarWords(stop.parts) until then
    lived.weeks.map(liveWeekWords), liveLedgerWords(stop), livedLedger, share, livedShare, liveReadWords('2027-03-02T08:00:00.000Z'), liveMetadataWords(stop).description, // ACCTYPE-01 (2026-12-08): the day by account and TYPE and the ledger's words; the key by category, the cost rows' and the parts' lines and the total, with LIVE_BOOKED_LABEL and LIVE_EVERY_DAY_LABEL, until then
    LIVE_NO_AMOUNT_MARK, // ACCTYPE-01 (2026-12-08): the ledger's mark, an en dash · DAYS-03 (2026-12-07): LIVE_NO_ROWS_WORDS, LIVE_NOTHING_PICKED and LIVE_NO_AMOUNT left with the row cards
  ]);
  assert.equal(drawn.includes('—'), false, 'no word drawn on the page holds a long dash');
});

// ── THE ONE READ ─────────────────────────────────────────────────────────────

test('P1-L13 the one read: readLiveStops over the stand-in client calls the sheet’s own two functions as the ledger GET does — ALL’s span, then the answer — and every query names the owner’s id; today is the clock’s UTC day; the typed log is the trip log’s own; a stay that is refused is logged once and drawn nowhere; a span the sheet refuses is thrown by name; the file imports nothing of next', async () => {
  const calls: Call[] = [];
  const now = new Date('2027-03-01T23:30:00.000Z');
  const answer = await readLiveStops(standIn(tablesOf(TRIP), calls), OWNER, now);
  const stop = onlyStop(answer);
  assert.deepEqual([answer.readAt, stop.id, stop.number, stop.state, stop.dayRows /* BLOG-01 (2026-12-20): `stop.places` until then */, stop.budgetCents], ['2027-03-01T23:30:00.000Z', 'port-lark-2027-03', 1, 'next', 12, 106500], 'the trip log’s own stops are the typed stops — no window of theirs holds this stay: its own id, and its place among the stops, 1'); // PASTLIVE-01 (2026-12-08): WAS_HERE.length + 1, 'the first live stop is one more than its count', until then
  assert.deepEqual(answer, liveStopsOf(await sheetOf(TRIP, '2027-03-01'), WAS_HERE, { today: '2027-03-01', readAt: '2027-03-01T23:30:00.000Z' }), 'the reader’s answer over the sheet’s own rows');
  // every query names the owner's id — the aggregate, ALL's one read and the answer's
  assert.deepEqual(calls.slice(0, 2).map((call) => `${call.table}.${call.method}`), ['operations_routines.aggregate', 'operations_routines.findMany'], 'ALL’s span first: one aggregate, one read');
  assert.deepEqual([...new Set(calls.map((call) => call.table))].sort(), ['chart_of_accounts', 'chart_of_sub_accounts', 'entities', 'operations_hosted_events', 'operations_routines', 'operations_stop_records', 'planned_item_links', 'planned_item_vendors']); // HOST-03 (2026-12-18): the hosted events' table among them — the answer's ninth read, by the owner's id as every one (the loop below reads each where); seven tables until then
  assert.equal(calls.length, 13, 'two for the span; then the entities, the chart, the loader once a book, the roles, the sub-accounts, the vendors, the records, the first record, the links, the hosted events'); // HOST-03 (2026-12-18): 13 — the hosted events' read after the links'; 12 until then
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
  assert.match(load, /const LIVE_STOPS_KEY = 'live-stops-14';/); // ITIN-01 (2026-12-20): 'live-stops-14' — a stop's places leave out every row marked Skipped, and a place's plan its budget; 'live-stops-13' until then // BLOG-02 (2026-12-20): 'live-stops-13' — a stop's places are every place on its plan, been or still ahead; 'live-stops-12' until then // BLOG-01 (2026-12-20): 'live-stops-12' — a stop carries the places he has been, in the places picked's stead, and its day rows' count as dayRows; 'live-stops-11' until then // HOST-05a (2026-12-19): 'live-stops-11' — a row's hosted event carries its id and its guests counted; 'live-stops-10' until then // HOST-04 (2026-12-18): 'live-stops-10' — a row hands its hosted event while it is still ahead; 'live-stops-9' until then // PASTLIVE-01 (2026-12-08): 'live-stops-9' — the answer means every trip, no seam, the typed log's ids kept; 'live-stops-8' until then // MYTIME-01 (2026-12-08): 'live-stops-8' — a stop's types carry their share of its hours, its fixed bookings their daily amount; 'live-stops-7' until then // ACCTYPE-01 (2026-12-08): 'live-stops-7' — a stop carries its hours, its places picked and its ledger by account and TYPE; 'live-stops-6' until then // DAYS-03 (2026-12-07): 'live-stops-6' — the answer carries the owner's published days; 'live-stops-5' until then // BLOG-FORMAT-01 (Alex, 2026-12-05): re-pointed — THE KEPT ANSWER'S KEY CHANGES WITH ITS SHAPE (a stop holds its four figures now); /const LIVE_STOPS_KEY = 'live-stops';/ until then // DAYNOTES-01 (2026-12-05): the key changes with the answer's shape again — a row hands its notes and its what; 'live-stops-2' until then // HOME-LIVE-02 (2026-12-06): a cost row gained what it paid; 'live-stops-3' until then // SUMMARY-02 (2026-12-06): 'live-stops-5' — the answer carries the owner's published summaries; 'live-stops-4' until then
  assert.ok(load.includes('const kept = unstable_cache(async (): Promise<LiveStopsLoaded> => {\n  const ownerId = adminUserId();\n  const [live, summaries, days] = await Promise.all([readLiveStops(prisma, ownerId, new Date()), readPublishedSummaries(prisma, ownerId), readPublishedDays(prisma, ownerId)]);\n  return { ...live, summaries, days };\n}, [LIVE_STOPS_KEY], { revalidate: LIVE_STOPS_SECONDS });'), 'the whole read inside the cache: one fixed key, kept the sixty seconds'); // DAYS-03 (2026-12-07): and the published days, the third read in the one Promise.all — `const [live, summaries] = …readPublishedSummaries(prisma, ownerId)]);` and `return { ...live, summaries };` until then // SUMMARY-02 (2026-12-06): the whole read inside the cache, the published summaries beside the sheet's, for the one account; `async (): Promise<LiveStopsAnswer> => readLiveStops(prisma, adminUserId(), new Date())` until then
  assert.match(load, /export function loadLiveStops\(\): Promise<LiveStopsLoaded> \{\s*return kept\(\);\s*\}/, 'no parameter'); // SUMMARY-02 (2026-12-06): Promise<LiveStopsLoaded> — the live answer and `summaries`; Promise<LiveStopsAnswer> until then
  assert.deepEqual([count(load, 'new Date('), count(load, 'adminUserId('), count(load, 'unstable_cache(')], [1, 1, 1], 'the clock read once; the one account; one cache');
  assert.doesNotMatch(load, /\b(cookies|headers|searchParams|params|NextRequest|request)\b/);
  assert.doesNotMatch(load, /\btry\b|\bcatch\b/, 'a throw is not caught');
  assert.deepEqual(specsOf(load, LOAD).sort(), ['./admin', './liveStops', './liveStopsRead', './prisma', './stopDaysRead', './stopSummaryRead', 'next/cache']); // DAYS-03 (2026-12-07): and './stopDaysRead' — the published days, read beside the summaries // SUMMARY-02 (2026-12-06): and './stopSummaryRead' — the published summaries, read beside the sheet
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
  assert.ok(clean.said[0].includes('a row passes on its book, its Location, an account and a place — any account (SHOWALL-01, Alex 2026-12-09; five until then); the flight\'s, the stay\'s and ground transport\'s rows are cost rows, any other account\'s a day row; a row hands over 21 facts')); // SHOWALL-01 (2026-12-09): 'a row passes on 5 accounts — a sixth is a ruling, not an entry — and a day draws 2 of them; …' until then // DAYNOTES-01 (2026-12-05): 21 — 19 until then
  // each hand-made break: the broken source in, the law's own refusal out
  const reader = code(READER);
  const words = code(WORDS);
  const read = code(READ);
  const load2 = code(LOAD);
  const page = code(PAGE);
  const swap = (source: string, from: string, to: string): string => { assert.equal(count(source, from), 1, `the anchor stands once: ${from}`); return source.replace(from, to); };
  const PASSES = '  return row.book === BOOK_WORDS.personal && row.location === LIVE_STOP_LOCATION && account !== null && row.place !== null;'; // SHOWALL-01 (2026-12-09): livePasses' return, the list's four — LIVE_STOP_ACCOUNTS' line, FIVE, the anchor until then
  const THREE = "export const LIVE_STOP_COST_ACCOUNTS = ['9100', '9200', '9600'] as const;"; // SHOWALL-01 (2026-12-09): the three cost accounts — LIVE_STOP_DAY_ACCOUNTS' line the anchor until then
  const FACTS_TAIL = "'budgetCents', 'actualCents', 'varianceCents', 'covers', 'dailyCostCents', 'notes', 'what',\n] as const;"; // DAYNOTES-01 (2026-12-05): the list's tail is the what now
  const breaks: readonly (readonly [what: string, broken: Readonly<Record<string, string>>, says: RegExp, walked?: readonly { file: string; src: string }[]])[] = [
    // SHOWALL-01 (2026-12-09): the list's four conditions and the three cost accounts — a sixth account, the five out of order, one of the five gone (LIVE_STOP_ACCOUNTS), a stay account not one of the five and a third account in a day (LIVE_STOP_DAY_ACCOUNTS) until then
    ['the account list back in livePasses', { [READER]: swap(reader, PASSES, '  return row.book === BOOK_WORDS.personal && row.location === LIVE_STOP_LOCATION && account !== null && inList(LIVE_STOP_ACCOUNTS, account) && row.place !== null;') }, /^live stop law: src\/lib\/liveStops\.ts: livePasses returns row\.book === BOOK_WORDS\.personal && row\.location === LIVE_STOP_LOCATION && account !== null && inList\(LIVE_STOP_ACCOUNTS, account\) && row\.place !== null — exactly row\.book === BOOK_WORDS\.personal && row\.location === LIVE_STOP_LOCATION && account !== null && row\.place !== null, in that order: one more, one fewer or another is a ruling, not an entry$/],
    ['the list out of order', { [READER]: swap(reader, PASSES, '  return row.location === LIVE_STOP_LOCATION && row.book === BOOK_WORDS.personal && account !== null && row.place !== null;') }, /livePasses returns row\.location === LIVE_STOP_LOCATION && row\.book === BOOK_WORDS\.personal && account !== null && row\.place !== null — exactly/],
    ['the place’s condition gone', { [READER]: swap(reader, PASSES, '  return row.book === BOOK_WORDS.personal && row.location === LIVE_STOP_LOCATION && account !== null;') }, /livePasses returns row\.book === BOOK_WORDS\.personal && row\.location === LIVE_STOP_LOCATION && account !== null — exactly/],
    ['a stay account that is not 9200', { [READER]: swap(reader, "export const LIVE_STOP_STAY_ACCOUNT = '9200';", "export const LIVE_STOP_STAY_ACCOUNT = '9300';") }, /LIVE_STOP_STAY_ACCOUNT is 9300 — 9200, one of the three$/],
    ['a fourth cost account', { [READER]: swap(reader, THREE, "export const LIVE_STOP_COST_ACCOUNTS = ['9100', '9200', '9600', '9500'] as const;") }, /LIVE_STOP_COST_ACCOUNTS is \[9100, 9200, 9600, 9500\] — exactly 9100, 9200, 9600, in that order: a fourth account is a ruling, not an entry$/],
    ['a twenty-second fact — the record’s id', { [READER]: swap(reader, FACTS_TAIL, "'budgetCents', 'actualCents', 'varianceCents', 'covers', 'dailyCostCents', 'notes', 'what', 'id',\n] as const;") }, /LIVE_STOP_FACTS names id — it never leaves the server$/], // DAYNOTES-01 (2026-12-05): a held name the law must still refuse — the notes are a fact now; 'a twentieth fact — the notes' until then
    ['a fact renamed to the row’s key', { [READER]: swap(reader, "  'day', 'endDay', 'start', 'end', 'category',", "  'key', 'endDay', 'start', 'end', 'category',") }, /LIVE_STOP_FACTS names key — it never leaves the server$/],
    ['a fact dropped', { [READER]: swap(reader, "'why', 'went', 'stars',", "'went', 'stars',") }, /LIVE_STOP_FACTS is \[[^\]]*\] — exactly the twenty-one, in order: day, endDay, start, end, category, kind, items, vendor, tag, via, viaTag, why, went, stars, budgetCents, actualCents, varianceCents, covers, dailyCostCents, notes, what$/], // DAYNOTES-01 (2026-12-05): the twenty-one in the law's message
    ['the reader importing prisma', { [READER]: `import { prisma } from './prisma';\n${reader}` }, /^live stop law: src\/lib\/liveStops\.ts imports \.\/prisma — the reader and its words are pure: no prisma, no next, no react$/],
    ['the words importing react', { [WORDS]: `import { createElement } from 'react';\n${words}` }, /src\/lib\/liveStopWords\.ts imports react — the reader and its words are pure/],
    ['the words importing next', { [WORDS]: `import { headers } from 'next/headers';\n${words}` }, /src\/lib\/liveStopWords\.ts imports next\/headers — the reader and its words are pure/],
    ['the read importing next', { [READ]: `import { cookies } from 'next/headers';\n${read}` }, /^live stop law: src\/lib\/liveStopsRead\.ts imports next\/headers — the one read imports nothing of next$/],
    ['a loader for some other account', { [LOAD]: swap(load2, 'const ownerId = adminUserId();', "const ownerId = 'someone';") }, /src\/lib\/liveStopsLoad\.ts does not name adminUserId\(\) — the read is the one account alone$/], // SUMMARY-02 (2026-12-06): the one account is read once, into ownerId, for both reads — `readLiveStops(prisma, adminUserId(), new Date())` the anchor until then
    ['a loader that reads a cookie', { [LOAD]: `import { cookies } from 'next/headers';\n${load2}` }, /src\/lib\/liveStopsLoad\.ts names cookies — nothing of a request reaches the read$/],
    ['a loader handed the route’s params', { [LOAD]: swap(load2, 'export function loadLiveStops(): Promise<LiveStopsLoaded> {', 'export function loadLiveStops(params?: unknown): Promise<LiveStopsLoaded> {') }, /* SUMMARY-02 (2026-12-06): Promise<LiveStopsLoaded>; Promise<LiveStopsAnswer> until then */ /src\/lib\/liveStopsLoad\.ts names params — nothing of a request reaches the read$/],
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

// ══ PART 2 — THE PAGE ════════════════════════════════════════════════════════

Object.assign(globalThis, { React });
const VIEW = 'src/components/trip/LiveStopView.tsx';
const JOURNAL = 'src/components/trip/LiveStopJournal.tsx';
const TYPED_VIEW = 'src/components/trip/TripPostView.tsx';
const POST_WORDS = 'src/lib/tripPostWords.ts';
const MIDDLEWARE = 'src/middleware.ts';
const GLOBALS = 'src/app/globals.css';

// ── a rendered page, read ────────────────────────────────────────────────────

/** An element of a rendered page: its tag, its attributes, and what it holds — elements and runs of text, in order. */
interface El { readonly tag: string; readonly attrs: Readonly<Record<string, string>>; readonly kids: (El | string)[] }
/** A run of the markup's text, or an attribute's value, as it reads. */
const plain = (s: string): string => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, '\'').replace(/&amp;/g, '&');
/** A rendered page, read whole: every tag closed by its own, and every character of the markup accounted for. */
function readPage(html: string): El {
  const page: El = { tag: '#page', attrs: {}, kids: [] };
  const open: El[] = [page];
  const token = /<\/([a-z0-9]+)>|<([a-z0-9]+)((?:\s[A-Za-z-]+="[^"]*")*)>|([^<]+)/gy;
  let at = 0;
  for (let m = token.exec(html); m !== null; m = token.exec(html)) {
    at = token.lastIndex;
    const top = open[open.length - 1];
    if (m[1] !== undefined) { assert.equal(top.tag, m[1], `</${m[1]}> closes <${top.tag}>`); open.pop(); continue; }
    if (m[2] !== undefined) {
      const el: El = { tag: m[2], attrs: Object.fromEntries([...m[3].matchAll(/\s([A-Za-z-]+)="([^"]*)"/g)].map((a) => [a[1], plain(a[2])])), kids: [] };
      top.kids.push(el);
      open.push(el);
      continue;
    }
    top.kids.push(plain(m[4]));
  }
  assert.equal(at, html.length, `the markup was read to its end — it stopped at ${at}: ${JSON.stringify(html.slice(at, at + 80))}`);
  assert.equal(open.length, 1, 'every tag is closed');
  return page;
}
const textOf = (node: El | string): string => (typeof node === 'string' ? node : node.kids.map(textOf).join(''));
const classesOf = (el: El): string[] => (el.attrs.class === undefined ? [] : el.attrs.class.split(' '));
const elements = (el: El): El[] => el.kids.filter((kid): kid is El => typeof kid !== 'string');
/** Every element under one that passes, in the page's order. */
function under(el: El, pass: (e: El) => boolean): El[] {
  return elements(el).flatMap((kid) => [...(pass(kid) ? [kid] : []), ...under(kid, pass)]);
}
const wearing = (el: El, cls: string): El[] => under(el, (e) => classesOf(e).includes(cls));
const only = (els: El[], what: string): El => { assert.equal(els.length, 1, `one ${what}`); return els[0]; };
const texts = (el: El, cls: string): string[] => wearing(el, cls).map(textOf);
/** Every value of one attribute, in the page's order. */
const valuesOf = (el: El, name: string): string[] => under(el, (e) => Object.keys(e.attrs).includes(name)).map((e) => e.attrs[name]);
/** An element's own children, each as its class and its text. */
const drawn = (el: El): [string | undefined, string][] => elements(el).map((kid) => [kid.attrs.class, textOf(kid)]);
const sectionsOf = (page: El): El[] => under(page, (e) => e.tag === 'section' && classesOf(e).includes('ts-post-section'));
const sectionFacts = (page: El): (string | undefined)[][] => sectionsOf(page).map((s) => [s.attrs.id, s.attrs['aria-label'], texts(s, 'ts-post-section__eyebrow')[0], texts(s, 'ts-post-section__title')[0], s.attrs.class]);
const tabFacts = (page: El): (string | undefined)[][] => wearing(page, 'ts-post-tab').map((a) => [a.attrs.href, textOf(a)]);
const sectionOf = (page: El, id: string): El => only(sectionsOf(page).filter((s) => s.attrs.id === id), `section ${id}`);
const dayOf = (page: El, date: string): El => only(under(page, (e) => e.attrs['data-live-day'] === date), `day ${date}`);
/** A day's cards, each as what it draws: its number, its dot, its when-line, its state and how the state is dressed, its name, its WHY, its foot's pieces. */
const cardsOf = (day: El) => wearing(day, 'ts-live-stop').map((card) => {
  const when = elements(only(wearing(card, 'ts-live-stop__when'), 'when-line'));
  const state = wearing(card, 'ts-live-stop__state');
  return {
    n: card.attrs['data-live-row'], dot: when[0].attrs.class, when: textOf(when[1]), state: state.map((s) => [s.attrs.class, textOf(s)]), name: texts(card, 'ts-live-stop__name'), why: texts(card, 'ts-live-stop__why'),
    foot: wearing(card, 'ts-live-stop__foot').flatMap((foot) => elements(foot).map((piece) => [piece.tag, piece.attrs.class, textOf(piece)])),
  };
});

// ── the made-up pages ────────────────────────────────────────────────────────

/** A live stop's page as the route draws its body: the stop at its place among the answer's, read when the answer was. */
const markupOf = (answer: LiveStopsAnswer, at: number = 0): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[at], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, at), image: null, summary: { why: null, focus: null, life: null }, own: null })); // PASTLIVE-01 (2026-12-08): the view's required `own` — a typed stop's own parts; none here // MYWORDS-01 (2026-12-08): the view takes no `journal` — DAYS-03 (2026-12-07): the view's required `journal` — none published here (days03.test.ts draws the published ones) // HOME-LIVE-01 (2026-12-05): the view's required `image` — null here: these made-up stops hold no photo, and the page draws none (homeLive01.test.ts holds the figure). Until then: { stop, readAt, around } alone // SUMMARY-02 (2026-12-06): the view's required `summary` — none published here (summary02.test.ts draws the published ones)
const pageOf = (answer: LiveStopsAnswer, at: number = 0): El => readPage(markupOf(answer, at));
/** SUMMARY-02 (2026-12-06): a page with its summaries published — the line under the title, The focus and The life — made up. */
const PUBLISHED: PublishedSummary = { why: 'I came for the harbor and the reef.', focus: { title: 'Harbor Days', text: 'I mapped the north cove and wrote the ferry page.' }, life: { title: 'Slow Mornings', text: 'Cold water and warm sun, and long talks by the window.' } };
const publishedMarkupOf = (answer: LiveStopsAnswer): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: PUBLISHED, own: null })); // PASTLIVE-01 (2026-12-08): the view's required `own` — a typed stop's own parts; none here // MYWORDS-01 (2026-12-08): the view takes no `journal` — DAYS-03 (2026-12-07): the view's required `journal` — none published here (days03.test.ts draws the published ones)

/** A stop coming up — the made-up trip, read three days before it. */
const COMING = liveOf(TRIP);
/** A stop he is in — its first day recorded, read on its third day. */
const HERE = liveOf(LIVED, DURING);
/** The three days with no vendor on any day row; the stay keeps its vendor and holds no WHY. */
const bareDay = (day: string): Plan[] => dayPlans(day).map((p): Plan => ({ id: p.id, kind: p.kind, account: p.account, day: p.day, start: p.start, minutes: p.minutes, dollars: p.dollars }));
const NO_VENDOR: readonly Plan[] = [{ ...STAY, vendor: { name: 'Harbor Hostel' } }, ...THREE_DAYS.flatMap(bareDay)];
/** A stay and nothing in it. */
const STAY_ALONE: readonly Plan[] = [STAY];
/** A stay with no budget, and nothing in it. */
const NO_BUDGET: readonly Plan[] = [{ ...STAY, dollars: null }];
/** A stay whose day rows are charges on their date: no part of the day has hours. */
const NO_HOURS: readonly Plan[] = [STAY, ...THREE_DAYS.map((day): Plan => ({ id: `market-${day}`, kind: 'Market', account: '9500', day, start: null, minutes: null, dollars: 8, vendor: { name: 'Blue Gull Noodles' } }))];
/** A day of seven parts. */
const SEVEN: readonly Plan[] = [STAY, ...([['07:00', 'Walk', '9960'], ['08:00', 'Breakfast', '9500'], ['10:00', 'Swim', '9960'], ['12:00', 'Lunch', '9500'], ['14:00', 'Gallery', '9960'], ['18:00', 'Supper', '9500'], ['21:00', 'Show', '9960']] as const)
  .map(([start, kind, account]): Plan => ({ id: `seven-${slugOf(kind)}`, kind, account, day: '2027-03-05', start, minutes: 60, dollars: 5 }))];
/** Two live stops, one after the other. */
const DUNE_STAY: Plan = { id: 'stay-dunes', kind: 'Dune Lodge', account: '9200', day: TO, start: '15:00', minutes: null, dollars: 90, place: SALT_FLATS, covers: [TO, '2027-03-16'], vendor: { name: 'Dune Lodge' } };
const TWO_STOPS: readonly Plan[] = [STAY, DUNE_STAY];

// ── P2 · THE ROUTE ───────────────────────────────────────────────────────────

test('P2-R1 the route: dynamicParams true; revalidate 60, a literal, and equal to LIVE_STOPS_SECONDS; generateStaticParams, entryOf and the typed render as they were; the loader reached by the ONE dynamic import, inside liveEntryOf, after the id’s shape is held, and only where the id is no typed stop; the id only compared; no prisma named; the one frame; the header says what is true now (PASTLIVE-01 (2026-12-08): generateStaticParams, entryOf and the typed render went — one kind of trip page; the loader reached for every id)', () => {
  assert.equal(PostPage.dynamicParams, true);
  assert.equal(PostPage.revalidate, 60);
  const seconds = /export const LIVE_STOPS_SECONDS = (\d+);/.exec(code(LOAD));
  if (seconds === null) return assert.fail('the loader declares LIVE_STOPS_SECONDS as a number');
  assert.equal(PostPage.revalidate, Number(seconds[1]), 'the page is kept as long as the read is');
  const page = code(PAGE);
  assert.ok(page.includes('export const dynamicParams = true;') && page.includes('export const revalidate = 60;'), 'each a literal, as a segment config must be');
  // PASTLIVE-01 (2026-12-08): no stop is prerendered from the leaves — every trip page is read on demand, one kind of page. Until then the typed stops were prerendered as before
  // (generateStaticParams: the trip log's every id, letter for letter) and drawn as before — each of these lines once, entryOf's and the typed render's
  assert.equal(Object.keys(PostPage).includes('generateStaticParams'), false, 'no page is prerendered: generateStaticParams went');
  assert.equal(count(page, 'generateStaticParams'), 0, 'and the page names it nowhere');
  for (const line of [
    'function entryOf(id: string): { row: WasHereRow; costs: TripCosts; post: TripPost | null; event: Experience | null } | null {',
    '  const row = WAS_HERE.find((r) => r.id === id);\n  if (row === undefined) return null;\n  const costs = costsOf(id);',
    '  return { row, costs, post: postOf(id), event };',
    '        <TripPostView row={entry.row} costs={entry.costs} post={entry.post} event={entry.event} stop={stopNumber(WAS_HERE, id)} motoDays={motoDaysOf(id)} around={stopsAround(WAS_HERE, id)} />', // TIMESTOP-01 (2026-12-05): the mount hands the view no count — the corner says its number alone; ' stops={WAS_HERE.length}' stood in it until then
    '  const title = entry.post === null ? `${stopHeading(entry.row)} — my trip — Temple Stuart` : `${entry.post.title} — Temple Stuart`;',
    '  const description = entry.post === null ? `Stop ${stopNumber(WAS_HERE, id)} of my trip: where I stayed and what it cost.` : entry.post.dek;',
  ]) assert.equal(count(page, line), 0, `gone: ${line.trim().slice(0, 60)}`); // PASTLIVE-01 (2026-12-08): 1, `as it was`, until then
  // the loader: ONE dynamic import in the file, inside liveEntryOf; no import declaration names it
  const tree = ts.createSourceFile(PAGE, page, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const dynamic: { spec: string; inside: string }[] = [];
  const visit = (node: ts.Node, inside: string): void => {
    const here = ts.isFunctionDeclaration(node) && node.name !== undefined ? node.name.text : inside;
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) dynamic.push({ spec: ts.isStringLiteralLike(node.arguments[0]) ? node.arguments[0].text : '(no literal)', inside: here });
    ts.forEachChild(node, (child) => visit(child, here));
  };
  visit(tree, '(the module)');
  assert.deepEqual(dynamic, [{ spec: '@/lib/liveStopsLoad', inside: 'liveEntryOf' }], 'the one dynamic import: the loader’s, inside liveEntryOf');
  const declared = tree.statements.filter(ts.isImportDeclaration).map((node) => (ts.isStringLiteral(node.moduleSpecifier) ? node.moduleSpecifier.text : '(no literal)'));
  assert.ok(declared.length >= 10 && declared.includes('@/components/trip/LiveStopView') && declared.includes('@/lib/liveStopWords'), 'its import declarations were read');
  assert.ok(!declared.some((spec) => spec.includes('liveStopsLoad')), 'no import declaration names the loader');
  assert.doesNotMatch(page, /prisma/i, 'the page names no database client');
  assert.doesNotMatch(page, /\bcookies\b|\bheaders\b|searchParams|process\.env|\bfetch\s*\(/, 'nor anything else of a request, the env or the network');
  // inside liveEntryOf: the shape first, with no read; then the import, the one read, the id compared
  const from = page.indexOf('async function liveEntryOf(id: string)');
  const body = page.slice(from, page.indexOf('export async function generateMetadata('));
  assert.ok(from > -1 && body.length > 200, 'liveEntryOf was read');
  const steps = ['if (id.length > LIVE_ID_MAX || !LIVE_ID.test(id)) notFound();', 'const { loadLiveStops } = await import(\'@/lib/liveStopsLoad\');', 'const read = await loadLiveStops();', 'const at = read.stops.findIndex((stop) => stop.id === id);', 'if (at === -1) notFound();', 'const stop = read.stops[at]; const images = stopImagesOf(WAS_HERE, LIVE_STOP_IMAGES); return { stop, readAt: read.readAt, around: liveStopsAround(WAS_HERE, read.stops, at), image: Object.keys(images).includes(stop.id) ? images[stop.id] : null, summary: Object.keys(read.summaries).includes(stop.id) ? read.summaries[stop.id] : { why: null, focus: null, life: null }, own: ownOf(stop.id), footer: await frontDoorLiveOf(async () => read) };']; // FOOTER-03 (2026-12-09): and the footer's read, over the read already made — `own: ownOf(stop.id) };` closed it until then. PASTLIVE-01 (2026-12-08): its photo from the one map of the typed rows' and the live ones (stopImagesOf), and its own parts (ownOf) — `image: Object.keys(LIVE_STOP_IMAGES).includes(stop.id) ? LIVE_STOP_IMAGES[stop.id] : null, summary: … }` until then // MYWORDS-01 (2026-12-08): no `journal` — the found stop's published days, or two empty lists, the last step's tail until then (`… life: null }, journal: Object.keys(read.days).includes(stop.id) ? read.days[stop.id] : { days: [], weeks: [] } };`) // DAYS-03 (2026-12-07): and its published days, under the FOUND stop's own id, or two empty lists — `… life: null } };` until then // SUMMARY-02 (2026-12-06): and its published summaries, under the FOUND stop's own id, or all three null — the last step's tail // HOME-LIVE-01 (2026-12-05): where the stop is found its photo is resolved too — the last step. Until then: 'return { stop: read.stops[at], readAt: read.readAt, around: liveStopsAround(WAS_HERE, read.stops, at) };'
  assert.deepEqual(steps.map((step) => count(body, step)), [1, 1, 1, 1, 1, 1]);
  assert.deepEqual([...steps].sort((a, b) => body.indexOf(a) - body.indexOf(b)), steps, 'in this order: a 404 for an id of no live stop’s shape BEFORE the loader is imported');
  assert.deepEqual([body.match(/(?<![.\w])id\b/g), body.match(/\bstop\.id\b/g)], [['id', 'id', 'id', 'id'], ['stop.id', 'stop.id', 'stop.id', 'stop.id', 'stop.id', 'stop.id']], 'the path’s id: its parameter, its length, its shape, and stop.id === id — compared, and nothing more; a stop’s own id: compared once, then read twice for its photo, twice for its summaries and once for its own parts'); // PASTLIVE-01 (2026-12-08): six — once more, for its own parts; five until then // MYWORDS-01 (2026-12-08): five — the two reads for its published days left with them; seven until then // DAYS-03 (2026-12-07): twice more, for its published days; five until then // SUMMARY-02 (2026-12-06): twice more, for its summaries; three until then // HOME-LIVE-01 (2026-12-05): the photo is looked up under the FOUND stop’s id (an id the reader worked out), so the path’s id is still only measured, shaped and compared. Until then: assert.deepEqual(body.match(/\bid\b/g), ['id', 'id', 'id', 'id', 'id'], …)
  assert.ok(page.includes('const LIVE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;\nconst LIVE_ID_MAX = 80;'), 'a–z, 0–9 and single \'-\' between them; 80 at most');
  // PASTLIVE-01 (2026-12-08): reached for every id — only where the id was no typed stop until then
  assert.equal(count(page, 'liveEntryOf('), 3, 'its declaration and its two calls');
  assert.ok(page.includes('  const live = liveMetadataWords((await liveEntryOf(id)).stop);'), 'generateMetadata: every id the same way'); // PASTLIVE-01 (2026-12-08): '  if (entry === null) {\n    const live = …' until then
  assert.ok(page.includes('  const live = await liveEntryOf(id);'), 'the page: every id a stop of the one read'); // PASTLIVE-01 (2026-12-08): '  const entry = entryOf(id);\n  const live = entry === null ? await liveEntryOf(id) : null;', a typed stop first, until then
  // the one frame
  const frame = ['<LandingHeader />', '<main data-trip-post-page>', '<LiveStopView stop={live.stop} readAt={live.readAt} around={live.around} image={live.image} summary={live.summary} own={live.own} />', '</main>', '<LandingFooter live={live.footer} />']; // FOOTER-03 (2026-12-09): the footer handed the entry's footer, the cards of the read the page already made — '<LandingFooter />' until then. PASTLIVE-01 (2026-12-08): the one view, handed its own parts too — '{entry !== null && (', '<TripPostView row={entry.row}' and '{live !== null && <LiveStopView … summary={live.summary} />}' until then // MYWORDS-01 (2026-12-08): the view's mount hands no published days — ` journal={live.journal} />}` until then // DAYS-03 (2026-12-07): and its published days — `summary={live.summary} />}` until then // HOME-LIVE-01 (2026-12-05): the live view is handed its photo too. Until then: '… around={live.around} />}'
  assert.deepEqual(frame.map((piece) => count(page, piece)), [1, 1, 1, 1, 1]); // PASTLIVE-01 (2026-12-08): five pieces — seven until then // SUMMARY-02 (2026-12-06): the view's mount hands it the stop's summaries too — `image={live.image} />}` until then
  assert.deepEqual([...frame].sort((a, b) => page.indexOf(a) - page.indexOf(b)), frame, 'every stop stands in the one frame: the top bar above, the same <main>, the footer below'); // PASTLIVE-01 (2026-12-08): 'a live stop stands in the frame a typed one does' until then
  assert.doesNotMatch(page, /'use client'/, 'the page stays a server component');
  const said = comments(PAGE);
  assert.match(said, /BLOG-LIVE-01 \(Alex, 2026-12-04\) — THE STATIC RULING CHANGED\./);
  assert.match(said, /THE ONE READ is src\/lib\/liveStopsLoad\.ts, reached by ONE dynamic import inside liveEntryOf — PASTLIVE-01 \(2026-12-08\): for every id/); // PASTLIVE-01 (2026-12-08): '…, so a typed stop never loads it' until then
  assert.match(said, /PASTLIVE-01 \(Alex, 2026-12-08\) — ONE KIND OF TRIP PAGE/, 'the header says it, dated'); // PASTLIVE-01 (2026-12-08)
});

test('P2-R2 the route at work: every typed stop’s page holds the typed view, whole, and nothing of a live stop — and loads no loader; its browser title as it was; an id that could be no live stop’s is a 404 with no read; an id that could be one reaches the loader, whose throw is not caught (PASTLIVE-01 (2026-12-08): a typed stop’s id is one too — its page and its browser title reach the loader, and no typed view is drawn)', async () => {
  const loaded = (file: string): boolean => Object.keys(require.cache).some((name) => name.split('\\').join('/').endsWith(file));
  assert.ok(loaded('/src/app/my-trip/[id]/page.tsx') && loaded('/src/lib/liveStops.ts') && loaded('/src/components/trip/LiveStopView.tsx'), 'the list read here is the list the modules this file runs are on');
  assert.equal(loaded('/src/lib/liveStopsLoad.ts'), false, 'the page module does not load the loader');
  const paramsOf = (id: string): { params: Promise<{ id: string }> } => ({ params: Promise.resolve({ id }) });
  assert.equal(WAS_HERE.length, 9, 'the nine typed stops'); // TIMESTOP-01 (2026-12-05): Pererenan's row retired — the Time sheet draws that stop; 10, 'the ten typed stops' until then
  // an id that could be no live stop's: a 404, and no read — PASTLIVE-01 (2026-12-08): asked first now, before any id that reaches the loader
  const reference = thrown(() => notFound());
  const is404 = (error: unknown): boolean => error instanceof Error && 'digest' in error && 'digest' in reference && error.digest === reference.digest && typeof error.digest === 'string' && error.digest.length > 0;
  const noShape = ['', 'Port-Lark-2027-03', 'port--lark', '-port-lark', 'port-lark-', 'port lark', 'port_lark', 'port.lark', 'port/lark', '../port-lark', 'pørt-lark', 'port-lark-2027-03\n', '%70ort-lark', 'a'.repeat(81)];
  for (const id of noShape) {
    await assert.rejects(PostPage.default(paramsOf(id)), is404, `${JSON.stringify(id)}: the page is a 404`);
    await assert.rejects(PostPage.generateMetadata(paramsOf(id)), is404, `${JSON.stringify(id)}: its metadata too`);
  }
  assert.equal(loaded('/src/lib/liveStopsLoad.ts'), false, `${noShape.length} ids of no live stop’s shape: none loaded the loader — a 404 with no read`);
  // PASTLIVE-01 (2026-12-08): every typed stop's id is a stop of the one read — its page and its browser title reach the loader, whose throw (no Next runs here to keep
  // the read) is not caught, and no typed view is drawn. Until then each typed stop's <main> held the typed view, whole (TripPostView, from its row, its costs,
  // its post, its event, its number, its rental's days and the stops around it), and nothing of a live stop; its browser title its post's, or its heading's;
  // and the nine, drawn and titled, never loaded the loader
  for (const row of WAS_HERE) {
    await assert.rejects(PostPage.default(paramsOf(row.id)), (error: unknown) => error instanceof Error && !is404(error), `${row.id}: no 404 and no typed page — the read’s own throw`);
    await assert.rejects(PostPage.generateMetadata(paramsOf(row.id)), (error: unknown) => error instanceof Error && !is404(error), `${row.id}: its browser title too — the read’s own throw`);
  }
  assert.equal(loaded('/src/lib/liveStopsLoad.ts'), true, 'the nine typed ids reached the loader: on demand, by the dynamic import'); // PASTLIVE-01 (2026-12-08): false, 'nine typed stops drawn and titled: the loader was never loaded', until then
  // an id that could be a live stop's: the loader is reached. No Next runs here to keep the read, so the read throws — and the page lets it be thrown
  for (const id of ['port-lark-2027-03', 'a', '7', 'a'.repeat(80)]) {
    await assert.rejects(PostPage.default(paramsOf(id)), (error: unknown) => error instanceof Error && !is404(error), `${id.slice(0, 20)}: no 404 and no page — the read’s own throw`);
  }
  assert.equal(loaded('/src/lib/liveStopsLoad.ts'), true, 'and the loader is loaded: on demand, by the dynamic import');
});

test('P2-R3 the middleware’s note and the door: the entry and isPublic’s rule as they were; the note above \'/my-trip\' says, dated, what makes the prefix safe now; middleware.ts keeps its 312 lines; the route keeps its door, whose why gained one dated sentence, and no route is added', () => {
  const mw = code(MIDDLEWARE);
  assert.ok(mw.includes('  \'/my-trip\',\n];\n\nfunction isPublic(pathname: string): boolean {\n  return PUBLIC_PATHS.some(p => pathname === p || pathname.startsWith(p + \'/\'));\n}'), 'the entry — the list’s last — and isPublic’s rule, as they were');
  assert.equal(count(mw, '\'/my-trip\''), 1);
  assert.equal(mw.split('\n').length - 1, 312, 'middleware.ts keeps its 312 lines');
  const said = comments(MIDDLEWARE);
  const at = said.indexOf('// TRIPPOST-01 (2026-11-05): Alex\'s trip posts, /my-trip/<stop id>. BLOG-LIVE-01 (Alex, 2026-12-04) re-says why the prefix is safe:');
  assert.ok(at > -1, 'the note, dated');
  const note = said.slice(at, at + 1100).split('\n').slice(0, 7).map((line) => line.trim().replace(/^\/\/ ?/, '')).join(' ');
  for (const piece of [
    'a typed stop is a page prerendered from the trip\'s pure leaves, with no read',
    'ONE account\'s rows (adminUserId(): no cookie, header, query or param reaches the read, and the path\'s id is only compared with the ids the reader worked out)',
    'through the Time sheet\'s own two functions',
    'only rows on the privacy list leave the server, nineteen facts each',
    'the read is kept 60 seconds under one fixed key',
    'It writes nothing and calls no paid service, and an id that is no stop\'s is a 404',
    'isPublic\'s rule is p or p + \'/\', so this entry covers nothing else: the signed-in /trips stays private.',
  ]) assert.ok(note.includes(piece), `the note says: ${piece}`);
  // the door
  const law = code(LAW);
  const door = /\{ route: '\/my-trip\/\[id\]', why: '([^']*)' \}/.exec(law);
  if (door === null) return assert.fail('the route keeps its door');
  assert.equal(count(law, 'route: \'/my-trip/[id]\''), 1, 'listed once');
  assert.ok(door[1].startsWith('TRIPPOST-01: a stop\\u2019s page — its door is that stop\\u2019s card on the front door (WasHereSection.tsx: Read the post, on every card since TRIPCARDS-01), PUBLIC_PATHS.'), 'its why, as it was');
  assert.ok(door[1].endsWith(' BLOG-LIVE-01 (2026-12-04): a live stop — a stop after the trip log\\u2019s last, drawn from the Time sheet\\u2019s rows — is reached by its own link until the front door lists it'), 'and one dated sentence more');
  assert.equal(count(law, 'route: \'/my-trip'), 1, 'no route is added under /my-trip');
  assert.equal(law.split('\n').length - 1, 11254, 'the law keeps its 11,254 lines');
});

// ── P2 · THE VIEW ────────────────────────────────────────────────────────────

test('P2-V1 the view — the head: its two hooks; the way back and the stop’s number, with no "of"; the eyebrow, the title worked out, the line under it only when a why summary is published (SUMMARY-02, 2026-12-06: the stay’s WHY until then); the place and the dates; the state’s line with its count; no photo and no frame; the four figures — one that cannot be worked out says so in words, never $0', async () => {
  const coming = await COMING;
  const stop = onlyStop(coming);
  const page = pageOf(coming);
  const root = only(elements(page), 'root');
  assert.deepEqual([root.tag, root.attrs.class, root.attrs['data-live-stop'], root.attrs['data-live-stop-state']], ['div', 'ts-post ts-live', 'port-lark-2027-03', 'next']);
  assert.deepEqual(elements(only(wearing(page, 'ts-post__crumb'), 'crumb')).map((e) => [e.tag, e.attrs.class, e.attrs.href, textOf(e)]), [['a', 'ts-post__back', POST_BACK_HREF, POST_BACK], ['p', 'ts-post__count', undefined, 'Stop 1']]); // PASTLIVE-01 (2026-12-08): Stop 1 — Stop 3 until then
  assert.equal(stopWords(stop.number), 'Stop 1', 'the trip’s own words for a stop’s number — no "of": the typed pages cannot count a live stop yet');
  const hero = only(wearing(page, 'ts-post__hero'), 'hero');
  assert.deepEqual(elements(hero).map((e) => [e.tag, e.attrs.class]), [['header', 'ts-post__head']], 'the head, and nothing beside it: no photo, no frame');
  assert.deepEqual(under(page, (e) => ['img', 'picture', 'figure', 'video'].includes(e.tag)), []);
  assert.deepEqual(drawn(elements(hero)[0]), [
    ['ts-post__eyebrow', 'My trip · Stop 1'], // PASTLIVE-01 (2026-12-08): Stop 1 — Stop 3 until then
    ['ts-post__title', 'Nine days in Port Lark, Gull Coast.'],
    ['ts-post__meta', 'Port Lark, Gull Coast, LowlandMar 4–13, 2027'],
    ['ts-post__unwritten', 'Coming up. This fills in as I go. 0 of 15 filled in.'],
  ]); // SUMMARY-02 (2026-12-06): no line under the title — none is published here, and the stay's own WHY is drawn there no more (['ts-post__dek', 'a bunk by the harbor wall'] until then; summary02.test.ts draws a published one)
  assert.deepEqual([only(wearing(page, 'ts-post__title'), 'title').tag, texts(page, 'ts-post__eyebrow')[0], texts(page, 'ts-post__title')[0], texts(page, 'ts-post__dek')], ['h1', postEyebrow(stop.number), liveTitleWords(stop), []], 'each the leaf’s: the title worked out — and no line under it'); assert.equal(stop.line, 'a bunk by the harbor wall', 'the stay row’s WHY is still the stop’s line — drawn under the title no more'); // SUMMARY-02 (2026-12-06): texts(page, 'ts-post__dek')[0] === stop.line, the stay row’s WHY as typed, until then
  assert.deepEqual(elements(only(wearing(page, 'ts-post__meta'), 'meta')).map((e) => [e.tag, textOf(e)]), [['span', livePlaceLine(stop.place)], ['span', liveDatesWords(stop)]], 'two spans: the place line, the dates');
  assert.deepEqual(elements(only(wearing(page, 'ts-post__unwritten'), 'state line')).map((e) => [e.tag, e.attrs.class, textOf(e)]), [['b', 'ts-live-count', '0 of 15 filled in.']], 'the count in a <b> of the live block’s own class');
  assert.deepEqual(liveStateWords(stop), { line: 'Coming up. This fills in as I go.', count: '0 of 15 filled in.' });
  // the four figures
  const tiles = (el: El): [string | undefined, string][][] => wearing(el, 'ts-post-tile').map(drawn);
  assert.deepEqual(tiles(page), [
    [['ts-post-tile__label', 'Flight'], ['ts-post-tile__value', '$420.00'], ['ts-post-tile__note', 'Budget · Lowland Air']], // BLOG-FORMAT-01 (Alex, 2026-12-05): re-pointed — the four are the typed pages' — Duration ('9 nights', 'Mar 4–13, 2027') · Places ('12 places', '4 a day') · Budget ('$1,065.00', '12 places + 4 bookings') · Budget / day ('$118.33', '$1,065.00 ÷ 9 days') until then
    [['ts-post-tile__label', 'Stay'], ['ts-post-tile__value', '$360.00'], ['ts-post-tile__note', 'Budget · $40.00 a night · 9 nights']],
    [['ts-post-tile__label', 'Ground transport'], ['ts-post-tile__value', '$15.00'], ['ts-post-tile__note', 'Budget · $1.67 a day, averaged over 9 days']],
    [['ts-post-tile__label', 'Fixed bookings'], ['ts-post-tile__value', '$855.00'], ['ts-post-tile__note', 'Budget · $95.00 a day · flight in + stay + reef pass + ground transport']],
  ]); // MYTIME-01 (2026-12-08): each its total, its daily amount under it — Stay / night $40.00 and Ground transport / day $1.67, each over its sum ÷ its nights or days, until then
  assert.deepEqual(texts(page, 'ts-post-tile__unit'), [], 'no figure carries a unit'); // until then: ['nights', 'places'], 'a count’s unit in its own span'
  assert.equal(only(wearing(page, 'ts-post-tiles'), 'tiles').kids.length, 4);
  // a stop he is in
  const here = await HERE;
  const pageHere = pageOf(here);
  assert.equal(only(elements(pageHere), 'root').attrs['data-live-stop-state'], 'now');
  assert.equal(texts(pageHere, 'ts-post__unwritten')[0], 'I’m here now. This fills in as I go. 6 of 15 filled in.');
  assert.deepEqual([tiles(pageHere)[0], tiles(pageHere)[3]], [[['ts-post-tile__label', 'Flight'], ['ts-post-tile__value', '$431.50'], ['ts-post-tile__note', 'Paid · Lowland Air']], [['ts-post-tile__label', 'Fixed bookings'], ['ts-post-tile__value', '$866.50'], ['ts-post-tile__note', 'Part paid · $96.28 a day · flight in + stay + reef pass + ground transport']]]); // MYTIME-01 (2026-12-08): its daily amount first // BLOG-FORMAT-01 (Alex, 2026-12-05): re-pointed — what was paid, and the word for it. Until then: tiles(pageHere)[2], the Budget figure with 'spent so far $819.27' in its note (the total's note holds it still)
  // with no WHY on the stay: no line, and nothing in its place — SUMMARY-02 (2026-12-06): as with any stop with no why published
  const bare = pageOf(await liveOf(NO_VENDOR));
  assert.deepEqual(wearing(bare, 'ts-post__dek'), []);
  assert.deepEqual(drawn(only(wearing(bare, 'ts-post__head'), 'head')).map(([cls]) => cls), ['ts-post__eyebrow', 'ts-post__title', 'ts-post__meta', 'ts-post__unwritten']);
  // a figure that cannot be worked out: in words, never $0
  const noBudget = markupOf(await liveOf(NO_BUDGET));
  const unbudgeted = wearing(readPage(noBudget), 'ts-post-tile').map(drawn);
  assert.deepEqual(unbudgeted, ['Flight', 'Stay', 'Ground transport', 'Fixed bookings'].map((label) => [['ts-post-tile__label', label], ['ts-post-tile__value ts-post-tile__value--words', NOT_IN_LOG]]), 'no row holds an amount: each of the four says so in words, with no note'); // MYTIME-01 (2026-12-08): the live page's own four — Object.values(TILE_LABELS) until then // BLOG-FORMAT-01 (Alex, 2026-12-05): re-pointed — until then: unbudgeted[2] and [3], Budget and Budget / day, in words
  assert.deepEqual(Object.values(TILE_LABELS), ['Flight', 'Stay / night', 'Ground transport / day', 'Fixed bookings']); // MYTIME-01 (2026-12-08): the typed pages' four, as they were
  assert.doesNotMatch(noBudget, /\$0(?:\.00)?\b/, 'no $0 anywhere on a page with no budget');
});

test('P2-V2 the view — the sections and the tabs (BLOG-01, 2026-12-20: four ids, `live-join` gone with its section — its entries are Join me’s cards in the events — and the events drawn only where the stop holds a place he has been or a row hands a hosted event, and on these stops, coming up, none is and none does: three sections, the days before the costs; four, the picks among them and the costs before the days, until then) (HOST-04, 2026-12-18: five ids, `live-join` the first — its section drawn only where a row hands a hosted event, and no row of these stops does): three sections in the page’s order, each numbered by its place among the sections drawn, each with the id its tab opens; three too when no day row holds a vendor; a day with no hours draws no routine; a stay alone draws two; a tab whose section is not drawn is not drawn (BLOG-02, 2026-12-20: the events drawn wherever the stop holds a place on its plan, been or not, or a join — and every stop here holds its stay’s: four sections, the events second; four too when no day row holds a vendor, the stay the one place; with no routine, the events first; a stay alone draws three) (ITIN-01, 2026-12-20: the days section in the itinerary’s own words — its tab, small heading, title and line; the typed post’s until then)', async () => {
  assert.deepEqual(LIVE_SECTION_IDS, { routine: 'live-routine', picks: 'live-picks', costs: 'live-costs', journal: 'live-journal' }); // BLOG-01 (2026-12-20): 'live-join' went with its section — the events keep 'live-picks'; and the first section's, 'live-join', until then // HOST-04 (2026-12-18): and the first section's, 'live-join' — the four until then
  assert.deepEqual(LIVE_SECTION_KEYS.map((key) => LIVE_SECTION_IDS[key]), ['live-routine', 'live-picks', 'live-journal', 'live-costs'], 'the page’s order'); // BLOG-01 (2026-12-20): the days before the costs, and no join first — ['live-join', 'live-routine', 'live-picks', 'live-costs', 'live-journal'] until then // HOST-04 (2026-12-18): 'live-join' first — the four until then
  const page = pageOf(await COMING);
  assert.deepEqual(sectionFacts(page), [
    ['live-routine', 'Daily routine', '01 / How I structure my day', 'How I spend my time.', 'ts-post-section ts-post-section--first'], // MYTIME-01 (2026-12-08): the time's own title — '14 hours. Intentionally spent.' until then // DAYBAR-01 (2026-12-07): the day's title is its hours and the typed post's tail; 'Four things a day.' until then
    ['live-picks', 'Events', '02 / The events', 'Past & Upcoming Events.', 'ts-post-section'], // BLOG-02 (2026-12-20): the events, second — the places on the plan, been or not: the stay's, Brunch's and Dinner's vendors; none on a stop coming up until then
    ['live-journal', 'Trip itinerary', '03 / The itinerary', 'Trip itinerary.', 'ts-post-section'], // ITIN-01 (2026-12-20): the itinerary's own tab, small heading and title — 'Daily journal', '03 / Day by day' and 'The daily journal.', the typed post's, until then // BLOG-02 (2026-12-20): 03 — 02 until then // DAYS-03 (2026-12-07): the typed post's own tab and title; 'Daily plan' and 'The daily plan.' until then
    ['live-costs', 'Costs', '04 / Transparent spending', 'What I think it’ll cost.', 'ts-post-section'], // BLOG-02 (2026-12-20): 04 — 03 until then
  ]); // BLOG-01 (2026-12-20): nothing been and nothing to join, so no events, and the days before the costs — ['live-picks', 'My picks', '02 / The places', 'Places I picked.', 'ts-post-section'] second, the costs '03 / Transparent spending' third and the days '04 / Day by day' last, until then
  assert.deepEqual(texts(page, 'ts-post-section__intro'), ['Where my hours go across the whole stay, by type.' /* MYTIME-01 (2026-12-08): the time's own line — ROUTINE_INTRO until then */, LIVE_EVENTS_INTRO /* BLOG-02 (2026-12-20): the events' line, second — none until then */, 'Tap a day. Each plan says why I picked it, nothing else.' /* ITIN-01 (2026-12-20): the itinerary's own line — JOURNAL_INTRO, the typed post's, until then */, 'Budget is what I plan to spend. Spent is what I really paid, once I’ve been.']); // BLOG-01 (2026-12-20): no events, and the days before the costs — the picks' 'Every place on the plan. Tap a place to see its day.' second and JOURNAL_INTRO last until then // DAYS-03 (2026-12-07): the days' line is the typed post's own; 'Pick a day to see where I’m going, when, and what it costs.' until then
  assert.deepEqual(sectionsOf(page).map((s) => elements(s).slice(0, 3).map((e) => [e.tag, e.attrs.class])), [0, 1, 2, 3].map((at) => [['p', 'ts-post-section__eyebrow'], at === 1 ? ['div', 'ts-live-events__headline'] : ['h2', 'ts-post-section__title'], ['p', 'ts-post-section__intro']]), 'the one component draws each: its small heading, its heading — the events’ in its head, its total beside it — its line'); // BLOG-02 (2026-12-20): four, the events' heading beside its total (PostSection's `beside`) — Array.from({ length: 3 }, …), each its h2, until then // BLOG-01 (2026-12-20): three — four until then
  const tabs = only(wearing(page, 'ts-post-tabs'), 'tabs');
  assert.deepEqual([tabs.tag, tabs.attrs['aria-label']], ['nav', TABS_LABEL]);
  assert.deepEqual(tabFacts(page), [['#live-routine', 'Daily routine'], ['#live-picks', 'Events'], ['#live-journal', 'Trip itinerary'], ['#live-costs', 'Costs']], 'a tab opens its section'); // ITIN-01 (2026-12-20): the days' tab the itinerary's own, 'Trip itinerary' — 'Daily journal', the typed post's, until then // BLOG-02 (2026-12-20): the events' tab, second — none until then // BLOG-01 (2026-12-20): no events, and the days before the costs — ['#live-picks', 'My picks'] second and the days' tab last until then // DAYS-03 (2026-12-07): the days' tab is the typed post's own, 'Daily journal'; 'Daily plan' until then
  assert.deepEqual(wearing(page, 'ts-post-tab').map((a) => [a.attrs.class, a.attrs['aria-current']]), [['ts-post-tab ts-post-tab--on', 'true'], ['ts-post-tab', undefined], ['ts-post-tab', undefined], ['ts-post-tab', undefined]], 'the first is lit at rest'); // BLOG-02 (2026-12-20): four tabs — three until then // BLOG-01 (2026-12-20): three tabs — four until then
  // the state changes one title
  assert.equal(sectionFacts(pageOf(await HERE))[3][3], 'What it costs.'); // BLOG-01 (2026-12-20): the costs last of four — the events second, the places he has been, and the days third; [2], the costs third, before the days, until then
  // no day row holds a vendor: no picks, and the numbers close up — BLOG-01 (2026-12-20): nothing been, so no events — BLOG-02 (2026-12-20): the stay's vendor is a place on the plan, so the events stand second, holding the stay alone
  const bare = pageOf(await liveOf(NO_VENDOR));
  assert.deepEqual(sectionFacts(bare).map((s) => s.slice(0, 3)), [['live-routine', 'Daily routine', '01 / How I structure my day'], ['live-picks', 'Events', '02 / The events'], ['live-journal', 'Trip itinerary', '03 / The itinerary'], ['live-costs', 'Costs', '04 / Transparent spending']]); // ITIN-01 (2026-12-20): the itinerary's own tab and small heading — 'Daily journal' and '03 / Day by day', the typed post's, until then // BLOG-02 (2026-12-20): the events second, the stay's — [['live-routine', …, '01 / How I structure my day'], ['live-journal', …, '02 / Day by day'], ['live-costs', …, '03 / Transparent spending']] until then // BLOG-01 (2026-12-20): the days before the costs — the costs '02 / Transparent spending' and the days '03 / Day by day' until then // DAYS-03 (2026-12-07): the days' tab is the typed post's own, 'Daily journal'; 'Daily plan' until then
  assert.deepEqual(tabFacts(bare), [['#live-routine', 'Daily routine'], ['#live-picks', 'Events'], ['#live-journal', 'Trip itinerary'], ['#live-costs', 'Costs']]); // ITIN-01 (2026-12-20): the days' tab the itinerary's own, 'Trip itinerary' — 'Daily journal', the typed post's, until then // BLOG-02 (2026-12-20): and the events' tab, second // BLOG-01 (2026-12-20): the days' tab before the costs' — after it until then // DAYS-03 (2026-12-07): the days' tab is the typed post's own, 'Daily journal'; 'Daily plan' until then
  assert.deepEqual(texts(bare, 'ts-live-events__name'), ['Harbor Hostel'], 'nothing went, and no day row holds a vendor — the stay with its vendor is the one place on the plan'); // BLOG-02 (2026-12-20): a place been or not — wearing(bare, 'ts-live-events'), [], 'nothing went — the stay with its vendor neither: no place he has been, and no events', until then // BLOG-01 (2026-12-20): a stay that went is a place now — wearing(bare, 'ts-post-picks'), 'the stay’s own vendor is no pick: a pick is a day row’s', until then
  // no part of the day has hours: no routine; the days stand first — BLOG-01 (2026-12-20): nothing been, so no events; the picks stood first until then — BLOG-02 (2026-12-20): the events first, the stay and the market's vendor places on the plan
  const noHours = pageOf(await liveOf(NO_HOURS));
  assert.deepEqual(sectionFacts(noHours).map((s) => [s[0], s[2], s[4]]), [['live-picks', '01 / The events', 'ts-post-section ts-post-section--first'], ['live-journal', '02 / The itinerary', 'ts-post-section'], ['live-costs', '03 / Transparent spending', 'ts-post-section']]); // ITIN-01 (2026-12-20): the itinerary's own small heading — '02 / Day by day', the typed post's, until then // BLOG-02 (2026-12-20): the events first — [['live-journal', '01 / Day by day', 'ts-post-section ts-post-section--first'], ['live-costs', '02 / Transparent spending', 'ts-post-section']] until then // BLOG-01 (2026-12-20): [['live-picks', '01 / The places', 'ts-post-section ts-post-section--first'], ['live-costs', '02 / Transparent spending', 'ts-post-section'], ['live-journal', '03 / Day by day', 'ts-post-section']] until then
  assert.deepEqual(tabFacts(noHours).map((t) => t[1]), ['Events', 'Trip itinerary', 'Costs']); // ITIN-01 (2026-12-20): the days' tab the itinerary's own, 'Trip itinerary' — 'Daily journal', the typed post's, until then // BLOG-02 (2026-12-20): the events' tab first — ['Daily journal', 'Costs'] until then // BLOG-01 (2026-12-20): ['My picks', 'Costs', 'Daily journal'] until then // DAYS-03 (2026-12-07): the days' tab is the typed post's own, 'Daily journal'; 'Daily plan' until then
  assert.deepEqual([wearing(noHours, 'ts-post-bar').length, wearing(noHours, 'ts-post-key').length], [1, 0], 'no bar of the day and no key — the one bar left is the budget’s');
  // a stay alone: what it costs, and its days — BLOG-02 (2026-12-20): and, first, the events, the stay its one place
  const alone = pageOf(await liveOf(STAY_ALONE));
  assert.deepEqual(sectionFacts(alone).map((s) => [s[0], s[2]]), [['live-picks', '01 / The events'], ['live-journal', '02 / The itinerary'], ['live-costs', '03 / Transparent spending']]); // ITIN-01 (2026-12-20): the itinerary's own small heading — '02 / Day by day', the typed post's, until then // BLOG-02 (2026-12-20): the events first — [['live-journal', '01 / Day by day'], ['live-costs', '02 / Transparent spending']] until then // BLOG-01 (2026-12-20): the days before the costs — [['live-costs', '01 / Transparent spending'], ['live-journal', '02 / Day by day']] until then
  assert.deepEqual(tabFacts(alone), [['#live-picks', 'Events'], ['#live-journal', 'Trip itinerary'], ['#live-costs', 'Costs']]); // ITIN-01 (2026-12-20): the days' tab the itinerary's own, 'Trip itinerary' — 'Daily journal', the typed post's, until then // BLOG-02 (2026-12-20): the events' tab first — [['#live-journal', 'Daily journal'], ['#live-costs', 'Costs']] until then // BLOG-01 (2026-12-20): [['#live-costs', 'Costs'], ['#live-journal', 'Daily journal']] until then // DAYS-03 (2026-12-07): the days' tab is the typed post's own, 'Daily journal'; 'Daily plan' until then
  // seven parts of an hour each: the title says their hours — DAYBAR-01 (2026-12-07); the title counted them in words ('Seven things a day.') until then — MYTIME-01 (2026-12-08): the time's own title, no hours ('7 hours. Intentionally spent.' until then)
  assert.equal(sectionFacts(pageOf(await liveOf(SEVEN)))[0][3], 'How I spend my time.');
});

test('P2-V3 the view — the day he aims for and the places he has been (BLOG-01, 2026-12-20: the places he picked until then): ACCTYPE-01 (2026-12-08): the bar’s TYPES, every account’s in turn, each as wide as its minutes a day, each in its own ink; under it each account’s name and its key, a line a type; the same ink on a type’s block and its key line; the places he has been, a TYPE a row that says its account, each place once, the stay too, none on a stop coming up (BLOG-02, 2026-12-20: every place on the plan, been or not — a stop coming up draws its own; none until then) (BLOG-01, 2026-12-20: the picks by account and TYPE, each place once, until then) (the bar’s parts in their category’s ink, the key a line per category, a part’s ink on its split row too, and the picks under their part, until then) — the days draw no dot (DAYS-03, 2026-12-07: and its rows’ dots on their day cards until then); a part with no hours adds nothing to its category’s line and is not on the bar; a place’s name a link that opens its first day (BLOG-01, 2026-12-20: the picks under their part of the day, each a link that opens its day, until then) (MYTIME-01 (2026-12-08): a key line its TYPE and its percent)', async () => {
  assert.deepEqual([...LIVE_STOP_PART_INKS], ['meals', 'activity', 'focus', 'sleep', 'entertainment', 'moto']);
  assert.deepEqual(LIVE_STOP_ACCOUNT_INKS, ['flight', 'stay', 'entertainment', 'meals', 'sleep']); // ACCTYPE-01 (2026-12-08): an account's ink by its slot — LIVE_STOP_COST_INKS, a cost row's by its role ({ flight: 'flight', stay: 'stay', ground: 'moto', other: 'moto' }), until then // BLOG-FORMAT-01 (Alex, 2026-12-05): re-pointed — 'ground' wears the ink 'other' wears; { flight: 'flight', stay: 'stay', other: 'moto' } until then
  const coming = await COMING;
  const stop = onlyStop(coming);
  const page = pageOf(coming);
  const routine = sectionOf(page, 'live-routine');
  assert.deepEqual(elements(routine).slice(3).map((e) => e.attrs.class), ['ts-post-stack']);
  assert.deepEqual(elements(only(wearing(routine, 'ts-post-stack'), 'stack')).map((card) => [card.attrs.class, elements(card).map((e) => [e.tag, e.attrs.class])]), [['ts-post-card', [['div', 'ts-post-bar'], ['div', undefined], ['div', undefined]]]]); // ACCTYPE-01 (2026-12-08): the bar, then each account's name and key in a wrapper that wears no class — ['ul', 'ts-post-key'], the one key, until then
  assert.deepEqual(texts(routine, 'ts-live-key__account'), ['Trip Meals', 'Trip Outings'], 'each account by its category, in its slot');
  const bar = only(wearing(routine, 'ts-post-bar'), 'bar');
  assert.deepEqual([bar.attrs.role, bar.attrs['aria-label']], ['img', 'Brunch · 21%, Dinner · 21%, Outing · 36%, Night Out · 21%']); // MYTIME-01 (2026-12-08): each TYPE's percent — 'Brunch · 3h, Dinner · 3h, Outing · 5h, Night Out · 3h' until then // ACCTYPE-01 (2026-12-08): the key's lines, a line a type — 'Trip Meals · 6h, Trip Outings · 8h', a line per category (DAYBAR-01), until then
  assert.equal(bar.attrs['aria-label'], liveHoursBarWords(stop.hours), 'its words are the key’s lines'); // ACCTYPE-01 (2026-12-08): liveRoutineBarWords(liveRoutineKey(stop.parts, livePartCategories(stop))) until then
  assert.deepEqual(elements(bar).map((e) => [e.tag, e.attrs.class, e.attrs.style]), [['span', 'ts-post-bar__part ts-post-ink--meals', 'flex-grow:180'], ['span', 'ts-post-bar__part ts-post-ink--activity', 'flex-grow:180'], ['span', 'ts-post-bar__part ts-post-ink--focus', 'flex-grow:300'], ['span', 'ts-post-bar__part ts-post-ink--sleep', 'flex-grow:180']]); // ACCTYPE-01 (2026-12-08): the meals' two types, then the outings' two, each its own ink by its place among the day's types; the parts in clock order, each in its category's ink, until then
  assert.deepEqual(stop.hours.flatMap((account) => account.types.map((type) => type.minutes)), [180, 180, 300, 180], 'a type is as wide as its minutes a day'); // ACCTYPE-01 (2026-12-08): the parts' minutes, [180, 300, 180, 180], until then
  const keyOf = (section: El): (string | undefined)[][] => wearing(section, 'ts-post-key__item').map((li) => [li.tag, elements(li)[0].attrs.class, elements(li)[0].attrs['aria-hidden'], textOf(li)]);
  assert.deepEqual(keyOf(routine), [['li', 'ts-post-dot ts-post-ink--meals', 'true', 'Brunch · 21%'], ['li', 'ts-post-dot ts-post-ink--activity', 'true', 'Dinner · 21%'], ['li', 'ts-post-dot ts-post-ink--focus', 'true', 'Outing · 36%'], ['li', 'ts-post-dot ts-post-ink--sleep', 'true', 'Night Out · 21%']]); // MYTIME-01 (2026-12-08): its percent — 3h, 3h, 5h, 3h until then // ACCTYPE-01 (2026-12-08): a line a type, its minutes a day — one line per category, its parts' minutes summed (DAYBAR-01), until then
  // one ink a type — its place among the day's types (ACCTYPE-01, 2026-12-08): its block on the bar and its key line; a part's was its category's, on its bar, its category's key line and its split row, until then — DAYS-03 (2026-12-07): and its rows' dots in a day, on their cards, before that
  const inkOf = (el: El): string => { const inks = classesOf(el).filter((cls) => cls.startsWith('ts-post-ink--')); assert.equal(inks.length, 1, 'one ink'); return inks[0]; };
  const splitDots = wearing(only(wearing(page, 'ts-post-split'), 'split'), 'ts-post-dot').map(inkOf);
  assert.deepEqual([wearing(sectionOf(page, 'live-journal'), 'ts-post-dot'), cardsOf(dayOf(page, '2027-03-05'))], [[], []], 'the days draw no dot: a row’s dot stood on its card, and the cards are gone'); // DAYS-03 (2026-12-07): const dayDots = cardsOf(dayOf(page, '2027-03-05')).map((card) => card.dot) until then
  stop.hours.flatMap((account) => account.types).forEach((type, i) => {
    const ink = `ts-post-ink--${LIVE_STOP_PART_INKS[i % LIVE_STOP_PART_INKS.length]}`;
    assert.deepEqual([inkOf(elements(bar)[i]), keyOf(routine)[i][1]], [ink, `ts-post-dot ${ink}`], `${type.kind}: one ink, its place among the day's types`);
  });
  assert.deepEqual(splitDots, ['ts-post-ink--flight', 'ts-post-ink--stay', 'ts-post-ink--entertainment', 'ts-post-ink--meals', 'ts-post-ink--sleep'], 'an account wears its slot’s ink in the split: the flight, the stay, ground transport, meals, activities'); // ACCTYPE-01 (2026-12-08): a cost row wore its role's ink — the flight, the stay, and moto for any other — and a part its category's, until then
  assert.deepEqual(stop.costs.map((cost) => cost.role), ['flight', 'stay', 'other', 'ground']); // BLOG-FORMAT-01 (Alex, 2026-12-05): re-pointed — the shuttle's row is on the ground account; ['flight', 'stay', 'other', 'other'] until then
  // ACCTYPE-01 (2026-12-08): seven TYPES of two accounts — the meals' three, then the outings' four, each its own ink by its place among the day's types, the seventh wearing the first again; the key a line a type under its account // seven parts of two categories: each wears its category's ink — the outings, held first, the first ink — and the key holds the two — DAYBAR-01 (2026-12-07); until then the seven inks in order, the seventh part wearing the first again, and a line per part (Walk · 7–8am, Breakfast · 8–9am, Swim · 10–11am, Lunch · 12–1pm, Gallery · 2–3pm, Supper · 6–7pm, Show · 9–10pm). A seventh category wearing the first again is daybar01.test.ts's: a stop's day rows hold two categories at most (LIVE_STOP_DAY_ACCOUNTS)
  const seven = pageOf(await liveOf(SEVEN));
  const sevenBar = only(wearing(sectionOf(seven, 'live-routine'), 'ts-post-bar'), 'bar');
  assert.deepEqual(elements(sevenBar).map((e) => [e.attrs.class, e.attrs.style]), ['meals', 'activity', 'focus', 'sleep', 'entertainment', 'moto', 'meals'].map((ink) => [`ts-post-bar__part ts-post-ink--${ink}`, 'flex-grow:60'])); // ACCTYPE-01 (2026-12-08): by place among the day's types; the two categories' inks, alternating, until then
  assert.deepEqual(keyOf(sectionOf(seven, 'live-routine')).map((item) => [item[1], item[3]]), [['ts-post-dot ts-post-ink--meals', 'Breakfast · 14%'], ['ts-post-dot ts-post-ink--activity', 'Lunch · 14%'], ['ts-post-dot ts-post-ink--focus', 'Supper · 14%'], ['ts-post-dot ts-post-ink--sleep', 'Walk · 14%'], ['ts-post-dot ts-post-ink--entertainment', 'Swim · 14%'], ['ts-post-dot ts-post-ink--moto', 'Gallery · 14%'], ['ts-post-dot ts-post-ink--meals', 'Show · 14%']]); // MYTIME-01 (2026-12-08): each 60 of the 420 minutes, 14% — '1h' each until then // ACCTYPE-01 (2026-12-08): a line a type, the meals' first — [Trip Outings · 4h, Trip Meals · 3h], a line per category, until then
  assert.deepEqual(texts(sectionOf(seven, 'live-routine'), 'ts-live-key__account'), ['Trip Meals', 'Trip Outings'], 'the meals before the outings: the accounts in their slots'); // ACCTYPE-01 (2026-12-08)
  // a part with no hours beside one with hours: in the key, not on the bar
  const mixed = pageOf(await liveOf([STAY, { id: 'market', kind: 'Market', account: '9500', day: '2027-03-05', start: null, minutes: null, dollars: 8 }, { id: 'brunch', kind: 'Brunch', account: '9500', day: '2027-03-05', start: '10:00', minutes: 180, dollars: 10 }]));
  const mixedRoutine = sectionOf(mixed, 'live-routine');
  const mixedBar = elements(only(wearing(mixedRoutine, 'ts-post-bar'), 'bar')).map((e) => [e.attrs.class, e.attrs.style]);
  const mixedKey = keyOf(mixedRoutine).map((item) => [item[1], item[3]]);
  assert.equal(mixedBar.length, 1, 'the bar holds the one part with hours');
  assert.deepEqual(mixedKey, [['ts-post-dot ts-post-ink--meals', 'Brunch · 100%']], 'the key holds the one type with hours; a type with none is left out'); // MYTIME-01 (2026-12-08): the whole of the hours, 100% — 'Brunch · 3h' until then // ACCTYPE-01 (2026-12-08): by TYPE — 'Trip Meals · 3h', their one category, until then // DAYBAR-01 (2026-12-07): a line per part — 2, 'the key lists both' — until then
  assert.equal(`ts-post-bar__part ${String(mixedKey[0][0]).replace('ts-post-dot ', '')}`, mixedBar[0][0], 'the type with hours wears one ink on the bar and the key'); // ACCTYPE-01 (2026-12-08): its type's ink; its category's until then // DAYBAR-01 (2026-12-07): matched by its own key line, 'Brunch · 10am–1pm', until then
  assert.deepEqual(mixedBar[0][1], 'flex-grow:180');
  // the places he has been — BLOG-01 (2026-12-20): the events, a row a TYPE, a card a place he has been; on a stop coming up none was and no row hands an event, so no events (the picks, a TYPE a list of the places picked, the coming stop's and the stop he is in, until then)
  assert.deepEqual(sectionsOf(page).filter((s) => s.attrs.id === 'live-picks').map((s) => texts(s, 'ts-live-events__name')), [['Harbor Hostel', 'Blue Gull Noodles', 'Tin Roof Bar']], 'nothing been, nothing to join: the events hold the places on the plan — the stay, then Brunch’s and Dinner’s vendors, each once'); // BLOG-02 (2026-12-20): every place on the plan, been or not — sectionsOf(page).filter((s) => s.attrs.id === 'live-picks'), [], 'nothing been and nothing to join: no events', until then // BLOG-01 (2026-12-20): const picks = sectionOf(page, 'live-picks') — Brunch's Blue Gull Noodles and Dinner's Tin Roof Bar, each picked — until then
  const here = pageOf(await HERE);
  const picks = sectionOf(here, 'live-picks'); // BLOG-01 (2026-12-20): the stop he is in, its first day been
  const picksOf = (section: El) => wearing(section, 'ts-live-events__row').map((row) => ({
    heading: texts(row, 'ts-live-events__kind'),
    items: wearing(row, 'ts-live-events__card').map((li) => { const a = only(wearing(li, 'ts-live-events__name'), 'link'); return [li.tag, li.attrs.class, a.tag, a.attrs.href, a.attrs.class, a.attrs['data-live-pick'], textOf(a)]; }),
  })); // BLOG-01 (2026-12-20): a TYPE's row and its cards, each by its name's link — a pick (ts-post-pick), its heading and its items, each its one link, until then
  const link = (day: string, vendor: string): string[] => ['li', 'ts-live-events__card', 'a', '#live-journal', 'ts-live-events__name', day, vendor]; // BLOG-01 (2026-12-20): ['li', 'ts-live-pick', 'a', '#live-journal', 'ts-post-pick__item ts-live-pick__link', day, vendor] until then
  assert.deepEqual(picksOf(picks), [
    { heading: ['Harbor Hostel'], items: [link('2027-03-04', 'Harbor Hostel')] },
    { heading: ['Dinner'], items: [link('2027-03-04', 'Lantern Deck'), link('2027-03-05', 'Tin Roof Bar')] },
    { heading: ['Brunch'], items: [link('2027-03-04', 'Blue Gull Noodles')] },
    { heading: ['Night Out'], items: [link('2027-03-04', 'Pier & Co / Late Room')] },
  ], 'a TYPE that holds a place on the plan: its name, then each place once, in date order, a link to its first day; a type with none is not drawn'); // BLOG-02 (2026-12-20): every place on the plan, been or not — Tin Roof Bar, ahead, after Lantern Deck, and Dinner, two places, before Brunch's one; Brunch, then Dinner (Lantern Deck alone), until then // BLOG-01 (2026-12-20): the places been, the stay among them — Tin Roof Bar, ahead, is none — in the picks' stead: Brunch (Blue Gull Noodles), Dinner (Lantern Deck, then Tin Roof Bar on the 5th) and Night Out (Pier & Co / Late Room), each place picked once, on its first day, until then // ACCTYPE-01 (2026-12-08): each place once, on its first day — every row with a vendor under its part of the day (Blue Gull Noodles and Tin Roof Bar on each of the three days) until then
  assert.deepEqual(elements(picks).slice(3).map((e) => [e.attrs.class, elements(e).map((kid) => kid.attrs.class)]), [['ts-live-events', ['ts-live-events__bubbles', 'ts-live-events__row', 'ts-live-events__row', 'ts-live-events__row', 'ts-live-events__row']]]); // BLOG-01 (2026-12-20): the bubbles, then a row a TYPE — [['ts-post-picks', [undefined]]], an account a wrapper that wears no class, until then // ACCTYPE-01 (2026-12-08): the parts' picks, ['ts-post-pick', 'ts-post-pick'], until then
  assert.deepEqual(texts(picks, 'ts-live-events__account'), ['Trip Lodging', 'Trip Meals', 'Trip Meals', 'Trip Outings'], 'each TYPE’s row says its account, by its category'); // BLOG-01 (2026-12-20): texts(picks, 'ts-live-picks__account'), ['Trip Meals'], 'each account that holds a pick, by its category' — ['Trip Meals', 'Trip Outings'] on the stop he is in — until then // ACCTYPE-01 (2026-12-08)
  const days = valuesOf(here, 'data-live-day'); // BLOG-01 (2026-12-20): the days of the stop he is in — valuesOf(page, 'data-live-day') until then
  for (const day of valuesOf(picks, 'data-live-pick')) assert.ok(days.includes(day), `${day} is a day of the days below`);
  assert.equal(`#${LIVE_SECTION_IDS.journal}`, '#live-journal', 'a pick’s href is the days’ section');
  assert.deepEqual(wearing(picks, 'ts-live-events__name').map((a) => [a.attrs.target, a.attrs.rel]), Array.from({ length: 5 }, () => [undefined, undefined]), 'a link within the page'); // BLOG-02 (2026-12-20): five places' names — Tin Roof Bar's too; four until then // BLOG-01 (2026-12-20): four places' names — the picks' two links (ts-live-pick__link) until then // ACCTYPE-01 (2026-12-08): two places, each once — six links until then
});

test('P2-V4 the view — what it costs: the left card — ACCTYPE-01 (2026-12-08): the ledger, its head row hidden from a screen reader, each account under its category, each TYPE’s budget and actual named by its column, the mark where none, the whole stop’s row (the bookings under their label, a booking’s two lines, the day’s parts under theirs and the total until then) — and the right card — the budget a day, its bar an account a block as wide as its budget, in its slot’s ink, its rows, the spent line only where an account spent, the foot only while the stop is coming up; no budget a day, no right card', async () => {
  const coming = await COMING;
  const stop = onlyStop(coming);
  const page = pageOf(coming);
  const costs = only(wearing(sectionOf(page, 'live-costs'), 'ts-post-costs'), 'costs');
  const [left, right] = elements(costs);
  assert.deepEqual(elements(costs).map((card) => card.attrs.class), ['ts-post-card', 'ts-post-card ts-post-card--stack']);
  // the left card — ACCTYPE-01 (2026-12-08): the ledger, where the bookings under LIVE_BOOKED_LABEL, the day's parts under LIVE_EVERY_DAY_LABEL ('ts-post-cost' lines, a booking's name and its detail, a part's count at its each) and the total under LIVE_TOTAL_LABEL with its note ('12 places + 4 bookings') stood until then
  assert.deepEqual(elements(left).map((e) => [e.tag, e.attrs.class]), [
    ['div', 'ts-live-ledger__row ts-live-ledger__row--head'], ['div', undefined], ['div', undefined], ['div', undefined], ['div', undefined], ['div', undefined], ['div', 'ts-live-ledger__row ts-live-ledger__row--whole'],
  ], 'the head row, an account a wrapper that wears no class, then the whole stop’s row — nothing else in the card');
  const head = only(wearing(left, 'ts-live-ledger__row--head'), 'head row');
  assert.deepEqual([head.attrs['aria-hidden'], elements(head).map((e) => [e.tag, e.attrs.class, textOf(e)])], ['true', [['p', 'ts-live-ledger__col ts-live-ledger__col--budget', 'Budget'], ['p', 'ts-live-ledger__col', 'Actual']]], 'the two heads alone, hidden from a screen reader: no empty cell');
  assert.deepEqual([LIVE_COST_HEADS.budget, LIVE_COST_HEADS.actual], ['Budget', 'Actual'], 'the front door card’s own two heads');
  assert.deepEqual(texts(left, 'ts-live-ledger__label'), ['Trip Flights', 'Trip Lodging', 'Trip Rides', 'Trip Meals', 'Trip Outings'], 'each account by its category, in its slot');
  assert.deepEqual(wearing(left, 'ts-post-card__label').map((label) => label.attrs.class), ['ts-post-card__label ts-live-ledger__label ts-live-ledger__label--first', ...Array.from({ length: 4 }, () => 'ts-post-card__label ts-live-ledger__label')], 'the first account’s label wears --first');
  /** A ledger row: its TYPE, then each amount — its class, its text, and its name for a screen reader. */
  const ledgerRows = (card: El): unknown[][] => wearing(card, 'ts-live-ledger__row').filter((r) => !classesOf(r).includes('ts-live-ledger__row--head')).map((r) => { const [type, budget, actual] = elements(r); return [textOf(type), ...[budget, actual].map((amount) => [amount.attrs.class, textOf(amount), amount.attrs['aria-label']])]; });
  assert.deepEqual(ledgerRows(left), [
    ['Flight', ['ts-live-ledger__amount ts-live-ledger__amount--budget', '$420.00', 'Budget $420.00'], ['ts-live-ledger__amount ts-live-ledger__amount--actual ts-live-ledger__amount--none', '–', 'Actual –']], ['Harbor Hostel', ['ts-live-ledger__amount ts-live-ledger__amount--budget', '$360.00', 'Budget $360.00'], ['ts-live-ledger__amount ts-live-ledger__amount--actual ts-live-ledger__amount--none', '–', 'Actual –']], ['Harbor Shuttle', ['ts-live-ledger__amount ts-live-ledger__amount--budget', '$15.00', 'Budget $15.00'], ['ts-live-ledger__amount ts-live-ledger__amount--actual ts-live-ledger__amount--none', '–', 'Actual –']],
    ['Dinner', ['ts-live-ledger__amount ts-live-ledger__amount--budget', '$45.00', 'Budget $45.00'], ['ts-live-ledger__amount ts-live-ledger__amount--actual ts-live-ledger__amount--none', '–', 'Actual –']], ['Brunch', ['ts-live-ledger__amount ts-live-ledger__amount--budget', '$30.00', 'Budget $30.00'], ['ts-live-ledger__amount ts-live-ledger__amount--actual ts-live-ledger__amount--none', '–', 'Actual –']],
    ['Outing', ['ts-live-ledger__amount ts-live-ledger__amount--budget', '$75.00', 'Budget $75.00'], ['ts-live-ledger__amount ts-live-ledger__amount--actual ts-live-ledger__amount--none', '–', 'Actual –']], ['Night Out', ['ts-live-ledger__amount ts-live-ledger__amount--budget', '$60.00', 'Budget $60.00'], ['ts-live-ledger__amount ts-live-ledger__amount--actual ts-live-ledger__amount--none', '–', 'Actual –']], ['Reef Pass', ['ts-live-ledger__amount ts-live-ledger__amount--budget', '$60.00', 'Budget $60.00'], ['ts-live-ledger__amount ts-live-ledger__amount--actual ts-live-ledger__amount--none', '–', 'Actual –']],
    ['Whole stop', ['ts-live-ledger__amount ts-live-ledger__amount--budget', '$1,065.00', 'Budget $1,065.00'], ['ts-live-ledger__amount ts-live-ledger__amount--actual ts-live-ledger__amount--none', '–', 'Actual –']],
  ], 'each TYPE’s budget and actual, each named by its column; the mark where none, never $0');
  assert.deepEqual(stop.ledger.map((account) => account.category), ['Trip Flights', 'Trip Lodging', 'Trip Rides', 'Trip Meals', 'Trip Outings'], 'each the reader’s');
  // the right card
  assert.deepEqual(elements(right).map((e) => [e.tag, e.attrs.class]), [['p', 'ts-post-card__label'], ['p', 'ts-post-rate'], ['p', 'ts-post-rate__note'], ['div', 'ts-post-bar ts-post-bar--split'], ['div', 'ts-post-split'], ['div', 'ts-post-rest ts-post-rest--foot']]);
  assert.deepEqual([texts(right, 'ts-post-card__label'), texts(right, 'ts-post-rate'), texts(right, 'ts-post-rate__unit'), texts(right, 'ts-post-rate__note')], [[LIVE_SHARE_LABEL], ['$118.33 a day, on average'], [LIVE_SHARE_UNIT], ['$1,065.00 spread over 9 days.']]);
  const split = only(wearing(right, 'ts-post-bar--split'), 'split bar');
  assert.deepEqual([split.attrs.role, split.attrs['aria-label']], ['img', 'Trip Flights · $46.67, Trip Lodging · $40.00, Trip Rides · $1.67, Trip Meals · $8.33, Trip Outings · $21.67']); // ACCTYPE-01 (2026-12-08): an account a line — a cost row's and a part's ('Flight in · $46.67, Stay · $40.00, Reef Pass · $6.67, Ground transport · $1.67, Brunch · $3.33, Outing · $8.33, Dinner · $5.00, Night Out · $6.67') until then // BLOG-FORMAT-01 (Alex, 2026-12-05): re-pointed — the ground row's name in the bar's words; 'Harbor Shuttle · $1.67' until then
  assert.deepEqual(elements(split).map((e) => [e.attrs.class, e.attrs.style]), [
    ['ts-post-bar__part ts-post-ink--flight', 'flex-grow:42000'], ['ts-post-bar__part ts-post-ink--stay', 'flex-grow:36000'], ['ts-post-bar__part ts-post-ink--entertainment', 'flex-grow:1500'], ['ts-post-bar__part ts-post-ink--meals', 'flex-grow:7500'], ['ts-post-bar__part ts-post-ink--sleep', 'flex-grow:19500'],
  ], 'an account a block, as wide as its budget, in its slot’s ink'); // ACCTYPE-01 (2026-12-08): a cost row or a part a block, each in its role's or its category's ink, until then
  const rows = (card: El): (string | undefined)[][] => wearing(card, 'ts-post-split__row').map((row) => [elements(row)[0].attrs.class, texts(row, 'ts-post-split__name')[0], texts(row, 'ts-post-split__sum')[0], texts(row, 'ts-post-split__rate')[0]]);
  assert.deepEqual(rows(right), [
    ['ts-post-dot ts-live-split__dot ts-post-ink--flight', 'Trip Flights', '$420.00 ÷ 9 days', '$46.67'], ['ts-post-dot ts-live-split__dot ts-post-ink--stay', 'Trip Lodging', '$360.00 ÷ 9 days', '$40.00'], ['ts-post-dot ts-live-split__dot ts-post-ink--entertainment', 'Trip Rides', '$15.00 ÷ 9 days', '$1.67'],
    ['ts-post-dot ts-live-split__dot ts-post-ink--meals', 'Trip Meals', '$75.00 ÷ 9 days', '$8.33'], ['ts-post-dot ts-live-split__dot ts-post-ink--sleep', 'Trip Outings', '$195.00 ÷ 9 days', '$21.67'],
  ]); // ACCTYPE-01 (2026-12-08): by account — the cost rows' and the parts' eight rows (Flight in, Stay, Reef Pass, Ground transport, Brunch, Outing, Dinner, Night Out) until then
  assert.deepEqual(wearing(right, 'ts-post-split__row').map((row) => [row.attrs.class, ...elements(row).map((e) => [e.tag, classesOf(e)[0]])]), Array.from({ length: 5 }, () => ['ts-post-split__row ts-live-split__row', ['span', 'ts-post-dot'], ['p', 'ts-post-split__what'], ['p', 'ts-post-split__rate']])); // ACCTYPE-01 (2026-12-08): five rows, each wearing ts-live-split__row too; eight until then
  assert.deepEqual(wearing(right, 'ts-live-split__sum').map((sum) => sum.attrs.class), Array.from({ length: 5 }, () => 'ts-post-split__sum ts-live-split__sum'), 'each sum on a line of its own'); // ACCTYPE-01 (2026-12-08)
  assert.deepEqual(drawn(only(wearing(right, 'ts-post-rest'), 'the rest')), [['ts-post-rest__label', REST_LABEL], ['ts-post-rest__text', LIVE_REST_TEXT]], 'the foot, while the stop is coming up');
  // a stop he is in: what was paid, and no foot
  const here = sectionOf(pageOf(await HERE), 'live-costs');
  assert.deepEqual(ledgerRows(here), [
    ['Flight', ['ts-live-ledger__amount ts-live-ledger__amount--budget', '$420.00', 'Budget $420.00'], ['ts-live-ledger__amount ts-live-ledger__amount--actual', '$431.50', 'Actual $431.50']], ['Harbor Hostel', ['ts-live-ledger__amount ts-live-ledger__amount--budget', '$360.00', 'Budget $360.00'], ['ts-live-ledger__amount ts-live-ledger__amount--actual', '$360.00', 'Actual $360.00']], ['Harbor Shuttle', ['ts-live-ledger__amount ts-live-ledger__amount--budget', '$15.00', 'Budget $15.00'], ['ts-live-ledger__amount ts-live-ledger__amount--actual ts-live-ledger__amount--none', '–', 'Actual –']],
    ['Dinner', ['ts-live-ledger__amount ts-live-ledger__amount--budget', '$45.00', 'Budget $45.00'], ['ts-live-ledger__amount ts-live-ledger__amount--actual ts-live-ledger__amount--none', '–', 'Actual –']], ['Brunch', ['ts-live-ledger__amount ts-live-ledger__amount--budget', '$30.00', 'Budget $30.00'], ['ts-live-ledger__amount ts-live-ledger__amount--actual', '$12.50', 'Actual $12.50']],
    ['Outing', ['ts-live-ledger__amount ts-live-ledger__amount--budget', '$75.00', 'Budget $75.00'], ['ts-live-ledger__amount ts-live-ledger__amount--actual ts-live-ledger__amount--none', '–', 'Actual –']], ['Night Out', ['ts-live-ledger__amount ts-live-ledger__amount--budget', '$60.00', 'Budget $60.00'], ['ts-live-ledger__amount ts-live-ledger__amount--actual', '$15.27', 'Actual $15.27']], ['Reef Pass', ['ts-live-ledger__amount ts-live-ledger__amount--budget', '$60.00', 'Budget $60.00'], ['ts-live-ledger__amount ts-live-ledger__amount--actual ts-live-ledger__amount--none', '–', 'Actual –']],
    ['Whole stop', ['ts-live-ledger__amount ts-live-ledger__amount--budget', '$1,065.00', 'Budget $1,065.00'], ['ts-live-ledger__amount ts-live-ledger__amount--actual', '$819.27', 'Actual $819.27']],
  ], 'once a row went with an amount: its TYPE\'s actual beside its budget — the skipped outing and the dinner that went with no amount add nothing'); // ACCTYPE-01 (2026-12-08): the cost lines (the amount paid, the budget in the second line), the parts' details ('3 × $10.00 · spent $12.50 so far', …) and the total's note ('12 places + 4 bookings · spent so far $819.27') until then
  assert.deepEqual(rows(here).map((row) => row[2]).filter((sum) => String(sum).includes('spent')), [], 'the sum is the spread alone'); assert.deepEqual(texts(here, 'ts-live-split__spent'), ['spent $431.50 of $420.00 so far', 'spent $360.00 of $360.00 so far', 'spent $12.50 of $75.00 so far', 'spent $15.27 of $195.00 so far'], 'what an account spent of its budget, a separate line below the sum — none where it spent nothing'); // ACCTYPE-01 (2026-12-08): by account, "spent $A of $B so far" — the flight in's, the stay's, the brunches' and the nights out's "spent $A so far" until then // BLOG-LIVE-01b (2026-12-06): the spent left the sum for a line of its own; the four sums with ' · spent … so far' until then
  assert.deepEqual(wearing(here, 'ts-post-rest'), [], 'no foot once he is there');
  // a stay alone: one account, and no other is drawn — ACCTYPE-01 (2026-12-08): the booking under LIVE_BOOKED_LABEL and the total, no day's parts and no label of theirs, until then
  const alone = only(wearing(sectionOf(pageOf(await liveOf(STAY_ALONE)), 'live-costs'), 'ts-post-costs'), 'costs');
  assert.deepEqual(elements(elements(alone)[0]).map((e) => e.attrs.class), ['ts-live-ledger__row ts-live-ledger__row--head', undefined, 'ts-live-ledger__row ts-live-ledger__row--whole']);
  assert.deepEqual(texts(alone, 'ts-post-card__label'), ['Trip Lodging', LIVE_SHARE_LABEL]);
  // no budget: no budget a day, no right card; the amounts say so in words and wear no figure's class
  const unbudgeted = only(wearing(sectionOf(pageOf(await liveOf(NO_BUDGET)), 'live-costs'), 'ts-post-costs'), 'costs');
  assert.deepEqual(elements(unbudgeted).map((card) => card.attrs.class), ['ts-post-card'], 'the right card is not drawn when there is no budget a day');
  assert.deepEqual(ledgerRows(unbudgeted), [['Harbor Hostel', ['ts-live-ledger__amount ts-live-ledger__amount--budget ts-live-ledger__amount--none', '–', 'Budget –'], ['ts-live-ledger__amount ts-live-ledger__amount--actual ts-live-ledger__amount--none', '–', 'Actual –']], ['Whole stop', ['ts-live-ledger__amount ts-live-ledger__amount--budget ts-live-ledger__amount--none', '–', 'Budget –'], ['ts-live-ledger__amount ts-live-ledger__amount--actual ts-live-ledger__amount--none', '–', 'Actual –']]], 'no budget and nothing spent: the mark, never $0, and no figure\'s ink'); // ACCTYPE-01 (2026-12-08): the booking's amount and the total's, NOT_IN_LOG in words, until then
});

test('P2-V5 the view — the days: every day in the markup with one shown — the first, or, while he is there, the first that is not before the day the sheet was read; the calendar, the arrows and the weeks, the open day’s week lit; an open day’s name, its place among the days, its week’s line and its chips — the places marked went, each under its part of the day; no card, no WHY, no foot and no link out (DAYS-03, 2026-12-07: its rows as cards in clock order, each with its WHY exactly as typed; a row that went — its state, Spent and how far over or under; a day with no row saying so — until then); the days’ own refusals', async () => {
  const coming = await COMING;
  const stop = onlyStop(coming);
  const page = pageOf(coming);
  const journal = only(wearing(sectionOf(page, 'live-journal'), 'ts-post-journal'), 'journal');
  assert.deepEqual(elements(journal).map((e) => e.attrs.class), ['ts-post-cal', 'ts-post-entries ts-live-days', 'ts-post-weeks'], 'the calendar, the days, the weeks — the days’ box on a class of its own beside the port’s');
  const dates = stop.days.map((day) => day.date);
  assert.deepEqual(dates, ['2027-03-04', '2027-03-05', '2027-03-06', '2027-03-07', '2027-03-08', '2027-03-09', '2027-03-10', '2027-03-11', '2027-03-12']);
  // the calendar
  const calendarOf = (el: El) => {
    const cal = only(wearing(el, 'ts-post-cal'), 'calendar');
    return {
      head: drawn(only(wearing(cal, 'ts-post-cal__head'), 'head')),
      weekdays: elements(only(wearing(cal, 'ts-post-cal__weekdays'), 'weekdays')).map(textOf),
      seats: elements(only(wearing(cal, 'ts-post-cal__grid'), 'grid')).map((seat) => [seat.tag, seat.attrs.class, seat.attrs['aria-label'], seat.attrs['aria-pressed'], seat.attrs['data-live-pick'], textOf(seat)]),
    };
  };
  const seatsWith = (open: number): (string | undefined)[][] => dates.map((date, i) => ['button', i === open ? 'ts-post-day ts-post-day--on' : 'ts-post-day', dayLabel(date), i === open ? 'true' : 'false', date, date.slice(8)]);
  assert.deepEqual(calendarOf(page), { head: [['ts-post-cal__span', 'Mar 4–12, 2027'], ['ts-post-cal__count', '9 days']], weekdays: ['Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed'], seats: seatsWith(0) }, 'seven across, from the weekday of its first day; a seat a day');
  assert.equal(dayLabel('2027-03-04'), 'Thu Mar 4');
  // every day in the markup, one shown
  const shown = (el: El): (string | boolean)[][] => wearing(el, 'ts-post-entry').map((entry) => [entry.attrs['data-live-day'], !Object.keys(entry.attrs).includes('hidden')]);
  assert.deepEqual(shown(page), dates.map((date, i) => [date, i === 0]), 'a stop coming up opens on its first day');
  assert.deepEqual(valuesOf(page, 'data-live-day'), dates);
  // the arrows
  const arrows = (el: El): (string | undefined)[][] => elements(only(wearing(el, 'ts-post-steps'), 'arrows')).map((b) => [b.tag, b.attrs.class, b.attrs['aria-label'], b.attrs['aria-disabled']]);
  assert.deepEqual(arrows(page), [['button', 'ts-post-step ts-post-step--off', EARLIER_DAY, 'true'], ['button', 'ts-post-step', LATER_DAY, 'false']], 'at an end an arrow says so');
  // the weeks
  const weeks = (el: El): unknown[][] => elements(only(wearing(el, 'ts-post-weeks'), 'weeks')).map((b) => [b.tag, b.attrs.class, b.attrs['aria-pressed'], b.attrs['data-live-pick'], drawn(b)]);
  assert.deepEqual(weeks(page), [['button', 'ts-post-week ts-post-week--on', 'true', '2027-03-04', [['ts-post-week__when', 'Week 1 · Mar 4–10, 2027']]], ['button', 'ts-post-week', 'false', '2027-03-11', [['ts-post-week__when', 'Week 2 · Mar 11–12, 2027']]]], 'a week: its line, no title; the open day’s week lit');
  assert.deepEqual(stop.weeks.map(liveWeekWords), ['Week 1 · Mar 4–10, 2027', 'Week 2 · Mar 11–12, 2027']);
  // an open day: its name and its place among the days, its week's line — DAYS-03 (2026-12-07): in the typed post's entry markup; with nothing published, no paragraph and no week title (days03.test.ts draws them); its chips, the places marked went — none while the stop is coming up, every row planned. Its chips, a row with a vendor's, then its rows as cards, until then
  const first = dayOf(page, '2027-03-04');
  assert.deepEqual(elements(first).map((e) => [e.tag, e.attrs.class]), [['p', 'ts-post-entry__day'], ['p', 'ts-post-entry__week'], ['ol', 'ts-live-words ts-live-bars']]); // DAYCAL-01 (2026-12-19): the list wears the bars' class beside the words' — the open day's items stand as bars on its hours; ['ol', 'ts-live-words'] until then // SHOWALL-01 (2026-12-09): and its items, every row of the day, each planned — the day line and the week line alone, no row of it holding a record, until then // DAYS-03 (2026-12-07): the day line and the week line alone — […, ['div', 'ts-post-entry__chips ts-live-chips'], ['div', 'ts-live-stops']] until then
  assert.deepEqual([texts(first, 'ts-post-entry__day')[0], texts(first, 'ts-post-entry__week')[0]], ['Thu Mar 4 · Day 1 of 9', 'Week 1 · Mar 4–10, 2027']);
  assert.deepEqual(texts(page, 'ts-post-entry__week').slice(6), ['Week 1 · Mar 4–10, 2027', 'Week 2 · Mar 11–12, 2027', 'Week 2 · Mar 11–12, 2027'], 'the eighth day is the second week’s');
  assert.deepEqual(wearing(first, 'ts-post-chip'), [], 'no chip: no row of a stop coming up is marked went'); // DAYS-03 (2026-12-07): a chip a row with a vendor — Noodle bowl · Blue Gull Noodles, Dinner · Tin Roof Bar — until then
  // DAYS-03 (2026-12-07): THE ROW CARDS ARE GONE — no card on any day: no when-line and state, no name line ("Nothing picked yet" among them), no WHY, no foot (Budget, its tag, its Map link), no hook of a row; held here, card by card, until then
  const markup = markupOf(coming);
  for (const date of dates) assert.deepEqual(cardsOf(dayOf(page, date)), [], `${date}: no card`);
  assert.doesNotMatch(markup, /ts-live-stop|ts-live-chips|data-live-row|data-live-said/, 'no card’s class or hook anywhere on the page');
  assert.deepEqual(['@made.up_bluegull', 'Budget $10.00', 'Nothing picked yet'].filter((said) => markup.includes(said)), [], 'a row’s tag and its foot are drawn nowhere now'); // SHOWALL-01 (2026-12-09): a planned row's WHY is drawn on its day, under its label — 'closest bowl to the ferry' and 'the only kitchen open late' were held drawn nowhere until then
  assert.deepEqual(['closest bowl to the ferry', 'the only kitchen open late'].filter((said) => markup.includes(said)), ['closest bowl to the ferry', 'the only kitchen open late'], 'a planned row’s WHY, on its day'); // SHOWALL-01 (2026-12-09)
  // a day with no row: its name and its week, as any day — DAYS-03 (2026-12-07): the line that said it had none left with the cards
  const empty = dayOf(page, '2027-03-07');
  assert.deepEqual(elements(empty).map((e) => [e.tag, e.attrs.class, textOf(e)]), [['p', 'ts-post-entry__day', 'Sun Mar 7 · Day 4 of 9'], ['p', 'ts-post-entry__week', 'Week 1 · Mar 4–10, 2027']]); // DAYS-03 (2026-12-07): and ['p', 'ts-post-entry__story', LIVE_NO_ROWS_WORDS] — "Nothing planned for this day yet." — until then
  assert.equal(markup.includes('Nothing planned for this day yet.'), false);
  // DAYS-03 (2026-12-07): a WHY is drawn nowhere — its card is gone ("drawn exactly as typed, his own words, letter for letter" until then)
  const typedWhy = 'Ask for the <window> seat & say "hi" — it’s Ana\'s table';
  const whyMarkup = markupOf(await liveOf([STAY, { id: 'brunch', kind: 'Brunch', account: '9500', day: '2027-03-05', start: '10:00', minutes: 180, dollars: 10, vendor: { name: 'Blue Gull Noodles', why: typedWhy } }]));
  assert.deepEqual(['Ask for the', 'seat &amp; say', 'Ana&#x27;s table'].filter((said) => whyMarkup.includes(said)), ['Ask for the', 'seat &amp; say', 'Ana&#x27;s table'], 'the WHY typed for a planned row is on its day, as typed'); // SHOWALL-01 (2026-12-09): [], 'the WHY typed for a row is on no line of the page', until then — no row not recorded was drawn
  // a stop he is in: the day it opens on, and a row that went — MYWORDS-01 (2026-12-08): it opens on the newest day that holds a recorded item, the 4th, his one recorded day; with no day recorded, on liveOpenDay's day, read on its third day (the page with no record). On liveOpenDay's day here too until then: [date, i === 2], seatsWith(2), both arrows live
  const here = await HERE;
  const pageHere = pageOf(here);
  assert.deepEqual(shown(pageHere), dates.map((date, i) => [date, i === 0]), 'it opens on the newest day that holds a recorded item');
  assert.deepEqual([calendarOf(pageHere).seats, arrows(pageHere).map((arrow) => arrow[1])], [seatsWith(0), ['ts-post-step ts-post-step--off', 'ts-post-step']]);
  assert.deepEqual(shown(pageOf(await liveOf(TRIP, DURING))), dates.map((date, i) => [date, i === 2]), 'with no day recorded, read on its third day: the first day that is not before that day');
  // DAYS-03 (2026-12-07): the day's chips — the places marked went, each under its part of the day: Brunch's noodles, Dinner's deck, the Night Out's room; the skipped outing, which holds no vendor, gives none. Its rows as cards until then: a row that went — its state dressed as gone, Spent and how far over or under, a tag and its Map link; one skipped, its state plain; one that went with no amount saying so
  // MYWORDS-01 (2026-12-08): the day's items in their own words — each row that holds a record, went or skipped, a day row or the stay, in clock order: its TYPE, its name, its clock, skipped on the skipped outing; a WHY typed is drawn under its label. The chips until then (DAYS-03; DAYCOST-01: the stay under the page's cost word): [Brunch · Blue Gull Noodles], [Stay · Harbor Hostel], [Dinner · Lantern Deck], [Night Out · Pier & Co / Late Room], in the typed post's own chips row (ts-post-entry__chips)
  const itemsOf = (day: El): unknown[][] => wearing(day, 'ts-live-words__item').map((item) => [elements(only(wearing(item, 'ts-live-words__head'), 'head')).map((e) => [e.attrs.class, textOf(e)]), under(item, (e) => Object.keys(e.attrs).includes('data-live-word-line')).map((line) => [line.attrs['data-live-word-line'], ...elements(line).map(textOf)])]);
  assert.deepEqual(itemsOf(dayOf(pageHere, '2027-03-04')), [
    [[['ts-post-chip__kind', 'Brunch'], ['ts-live-words__name', 'Blue Gull Noodles'], ['ts-live-words__when', '10am–1pm']], [['why', LIVE_WHY_LABEL, 'closest bowl to the ferry']]],
    [[['ts-post-chip__kind', 'Outing'], ['ts-live-words__name', 'Outing'], ['ts-live-words__when', '1–6pm'], ['ts-live-words__state', SKIPPED_WORD]], []],
    [[['ts-post-chip__kind', 'Harbor Hostel'], ['ts-live-words__name', 'Harbor Hostel'], ['ts-live-words__when', '3pm']], [['why', LIVE_WHY_LABEL, 'a bunk by the harbor wall']]],
    [[['ts-post-chip__kind', 'Dinner'], ['ts-live-words__name', 'Lantern Deck'], ['ts-live-words__when', '6–9pm']], []],
    [[['ts-post-chip__kind', 'Night Out'], ['ts-live-words__name', 'Pier & Co / Late Room'], ['ts-live-words__when', '9pm–midnight']], []],
  ], 'an item a row of the day: its TYPE, its name, its clock, its state; then its own words'); // DAYCAL-01 (2026-12-19): an item whose extent is exact says both its clocks — 10am–1pm, 1–6pm, 6–9pm, 9pm–midnight — and the stay, a mark where it starts, its start alone, as it did; each its start alone ('10am', '1pm', '6pm', '9pm') until then // SHOWALL-01 (2026-12-09): every row of it holds a record here — 'an item a row that holds a record' until then
  assert.deepEqual([wearing(dayOf(pageHere, '2027-03-04'), 'ts-post-entry__chips'), wearing(pageHere, 'ts-post-chip')], [[], []], 'no chips row and no chip');
  assert.deepEqual(cardsOf(dayOf(pageHere, '2027-03-04')), [], 'no card');
  assert.deepEqual(under(pageHere, (e) => e.tag === 'a' && /^https?:/.test(e.attrs.href)).map((a) => a.attrs.class), Array.from({ length: 5 }, () => 'ts-live-events__map'), 'no link out but the events’ map links, one a place on the plan: the tag’s and the map’s left with the cards'); // BLOG-02 (2026-12-20): five — Tin Roof Bar, ahead, a place too; four, one a place he has been, until then // BLOG-01 (2026-12-20): the four places' Map links, in the events — [], none, until then // DAYS-03 (2026-12-07): the Instagram and the three map links, each a new tab, until then
  assert.deepEqual(itemsOf(dayOf(pageHere, '2027-03-05')), [
    [[['ts-post-chip__kind', 'Reef Pass'], ['ts-live-words__name', 'three days of the reef'], ['ts-live-words__when', '8–9am'], ['ts-live-words__state', PLANNED_WORD]], []],
    [[['ts-post-chip__kind', 'Brunch'], ['ts-live-words__name', 'Blue Gull Noodles'], ['ts-live-words__when', '10am–1pm'], ['ts-live-words__state', PLANNED_WORD]], [['why', LIVE_WHY_LABEL, 'closest bowl to the ferry']]],
    [[['ts-post-chip__kind', 'Outing'], ['ts-live-words__name', 'Outing'], ['ts-live-words__when', '1–6pm'], ['ts-live-words__state', PLANNED_WORD]], []],
    [[['ts-post-chip__kind', 'Dinner'], ['ts-live-words__name', 'Tin Roof Bar'], ['ts-live-words__when', '6–9pm'], ['ts-live-words__state', PLANNED_WORD]], [['why', LIVE_WHY_LABEL, 'the only kitchen open late']]],
    [[['ts-post-chip__kind', 'Night Out'], ['ts-live-words__name', 'Night Out'], ['ts-live-words__when', '9pm–midnight'], ['ts-live-words__state', PLANNED_WORD]], []],
    [[['ts-post-chip__kind', 'Harbor Shuttle'], ['ts-live-words__name', 'Harbor Shuttle'], ['ts-live-words__when', 'all day'], ['ts-live-words__state', PLANNED_WORD]], []],
  ], 'yesterday’s rows hold no record: each an item, planned, in clock order — the pass at 8am, the day’s four, the shuttle all day'); // DAYCAL-01 (2026-12-19): each exact extent says both its clocks — the pass 8–9am, a booking with both clocks on its own day; the day's four; the shuttle, on top, all day as it did; '8am', '10am', '1pm', '6pm' and '9pm' until then // SHOWALL-01 (2026-12-09): [], 'yesterday’s rows hold no record: no item', until then // MYWORDS-01 (2026-12-08): no item — no chip until then // DAYS-03 (2026-12-07): four cards whose state said the sheet's own not-recorded word until then
  // the open day, by the reader: the first day, or — while he is there — the first not before today
  assert.deepEqual([liveOpenDay(stop, BEFORE), liveOpenDay(onlyStop(here), DURING), liveOpenDay(onlyStop(here), '2027-03-12'), liveOpenDay({ state: 'past', days: stop.days }, '2027-03-20'), liveOpenDay({ state: 'final', days: stop.days }, '2027-03-20')], [0, 2, 8, 0, 0]);
  assert.equal(thrown(() => liveOpenDay({ state: 'now', days: [] }, DURING)).message, 'liveOpenDay: a stop he is in holds no day on or after 2027-03-06');
  assert.equal(thrown(() => liveOpenDay(stop, 'Mar 6')).message, 'liveOpenDay: today "Mar 6" is not YYYY-MM-DD');
  assert.ok(thrown(() => liveOpenDay(stop, 'Mar 6')) instanceof LiveStopsError);
  // late in the stay: the second week is lit, and the later arrow is at its end on the last day
  const late = pageOf(await liveOf(TRIP, '2027-03-12'));
  assert.deepEqual([shown(late).filter((day) => day[1]).map((day) => day[0]), weeks(late).map((week) => week[1]), arrows(late).map((arrow) => [arrow[1], arrow[3]])], [['2027-03-12'], ['ts-post-week', 'ts-post-week ts-post-week--on'], [['ts-post-step', 'false'], ['ts-post-step ts-post-step--off', 'true']]]);
  // once he has left, it opens on its first day again
  assert.deepEqual(shown(pageOf(await liveOf(TRIP, '2027-03-20'))).filter((day) => day[1]).map((day) => day[0]), ['2027-03-04']);
  // the days' own refusals, by name
  const props = { span: 'a span', count: 'a count', weekdays: ['Thu'], seats: [], days: [{ date: '2027-03-04', label: 'Thu Mar 4', seat: '04', place: 'Day 1 of 1', week: 'Week 1', items: [], hours: [], columns: 1 }], weeks: [{ n: 1, when: 'Week 1', first: '2027-03-04' }], earlier: EARLIER_DAY, later: LATER_DAY, join: JOIN, opens: 0 }; // DAYCAL-01 (2026-12-19): and a day's hour lines and its columns, which a day holds beside its items now — none and one here: a day with no item holds no hour line; `items: [] }` alone until then // MYWORDS-01 (2026-12-08): a day's items, none here, for its week title, paragraph and chips — weekTitle: null, story: null, chips: [] — and a week's title: null, until then // DAYS-03 (2026-12-07): a day's week title and paragraph and a week's title — none published; and no `cards: [null]`, a prop no more
  const days = (over: Partial<typeof props>): string => renderToStaticMarkup(React.createElement(LiveStopJournal, { ...props, ...over }));
  assert.deepEqual(shown(readPage(days({}))), [['2027-03-04', true]]);
  assert.doesNotMatch(code(JOURNAL), /\bcards\b|card list/, 'no cards prop, and no refusal of its length'); // DAYS-03 (2026-12-07): the cards prop is gone, and with it its refusal — thrown(() => days({ cards: [] })).message === 'LiveStopJournal: 0 card list(s) for 1 day(s)' until then
  assert.equal(thrown(() => days({ opens: 1 })).message, 'LiveStopJournal: it opens on day 1, no day of 1');
  assert.equal(thrown(() => days({ opens: 0.5 })).message, 'LiveStopJournal: it opens on day 0.5, no day of 1');
  assert.equal(thrown(() => days({ weeks: [{ n: 1, when: 'Week 1', first: '2027-03-09' }] })).message, 'LiveStopJournal: a week whose first day is no day of the stay'); // MYWORDS-01 (2026-12-08): a week holds no title — title: null until then // DAYS-03 (2026-12-07): a week's title — none published; { n, when, first } until then
});

test('P2-V6 the view — the foot of the page: the stop before and the stop after — before the first live stop the trip log’s last, as the footer lists it (PASTLIVE-01 (2026-12-08): Stop 0, the footer’s first); between live stops, the live stop beside it; none after the last; the band, its line naming the city; the line that says when the sheet was read; the page’s order', async () => {
  const two = await liveOf(TWO_STOPS);
  assert.deepEqual(two.stops.map((stop) => [stop.id, stop.number]), [['port-lark-2027-03', 1], ['salt-flats-2027-03', 2]]); // PASTLIVE-01 (2026-12-08): 1 and 2 — 3 and 4 until then
  const pagerOf = (page: El): unknown[][] => wearing(page, 'ts-post-pager').map((nav) => [nav.tag, nav.attrs['aria-label'], elements(nav).map((a) => [a.tag, a.attrs.href, a.attrs.class, drawn(a)])]);
  assert.deepEqual(pagerOf(pageOf(two, 0)), [['nav', PAGER_LABEL, [
    ['a', '/about', 'ts-post-pager__card', [['ts-post-pager__stop', '← Stop 0'], ['ts-post-pager__place', 'Los Angeles']]],
    ['a', '/my-trip/salt-flats-2027-03', 'ts-post-pager__card ts-post-pager__card--next', [['ts-post-pager__stop', 'Stop 2 →'], ['ts-post-pager__place', 'Salt Flats, Lowland']]],
  ]]], 'before the first stop stands Stop 0, the footer’s first; after it, the next stop — its stop’s words, its place line, its page'); // PASTLIVE-01 (2026-12-08): the trip log’s last — ← Stop 2, Old Quay, /my-trip/old-quay-2027-02 — and Stop 4 → until then
  assert.deepEqual(pagerOf(pageOf(two, 1)), [['nav', PAGER_LABEL, [['a', '/my-trip/port-lark-2027-03', 'ts-post-pager__card', [['ts-post-pager__stop', '← Stop 1'], ['ts-post-pager__place', 'Port Lark, Gull Coast, Lowland']]]]]], 'between live stops the live stop before; none after the last'); // PASTLIVE-01 (2026-12-08): ← Stop 1 — ← Stop 3 until then
  assert.deepEqual(liveStopsAround(TYPED, two.stops, 0), { before: { stop: 'Stop 0', place: 'Los Angeles', href: '/about' }, after: { stop: stopWords(2), place: 'Salt Flats, Lowland', href: tripPostHref('salt-flats-2027-03') } }); // PASTLIVE-01 (2026-12-08): Stop 0 before the first — { stop: 'Stop 2', place: 'Old Quay', href: '/my-trip/old-quay-2027-02' }, the typed log's last, and stopWords(4) after, until then
  assert.deepEqual(liveStopsAround(TYPED, two.stops, 0).before, stopsAround(TYPED, 'first-cove-2027-02').before, 'Stop 0, as the typed pages’ own reader gave the typed log’s first stop from the footer’s list'); // PASTLIVE-01 (2026-12-08): the trip log’s last, stopsAround(TYPED, 'first-cove-2027-02').after, until then
  assert.deepEqual([pagerBeforeWords('Stop 0'), pagerAfterWords(stopWords(2)), tripPostHref('salt-flats-2027-03')], ['← Stop 0', 'Stop 2 →', '/my-trip/salt-flats-2027-03']); // PASTLIVE-01 (2026-12-08): ['← Stop 2', 'Stop 4 →', …] until then
  const refused = thrown(() => liveStopsAround(TYPED, two.stops, 2));
  assert.ok(refused instanceof LiveStopWordsError && refused.message === 'liveStopsAround: 2 is no place among 2 live stop(s)', 'a place that is no live stop’s is refused by name');
  // the band
  const coming = await COMING;
  const page = pageOf(coming);
  const band = only(wearing(page, 'ts-post-band'), 'band');
  assert.deepEqual([band.tag, band.attrs['aria-label'], elements(band).map((e) => [e.tag, e.attrs.class, e.attrs.href, textOf(e)])], ['section', BOOK_BUTTON, [['p', 'ts-post-band__line', undefined, 'Going to Port Lark? Book the stay and the flight here.'], ['a', 'ts-post-band__go', BOOK_HREF, BOOK_BUTTON]]]);
  assert.equal(bookLine({ city: 'Port Lark' }), 'Going to Port Lark? Book the stay and the flight here.', 'its line by the trip post’s own function, which reads the city alone');
  assert.equal(texts(pageOf(two, 1), 'ts-post-band__line')[0], 'Going to Salt Flats? Book the stay and the flight here.');
  // the read line
  const read = only(wearing(page, 'ts-live-read'), 'read line');
  assert.deepEqual([read.tag, read.attrs.class, textOf(read)], ['p', 'ts-post__written ts-live-read', 'Read from my trip sheet Mar 1, 2027. It updates by itself as I fill the sheet in.']);
  assert.equal(textOf(read), liveReadWords(coming.readAt));
  assert.equal(texts(pageOf(await HERE), 'ts-live-read')[0], 'Read from my trip sheet Mar 6, 2027. It updates by itself as I fill the sheet in.');
  // the page, top down
  const root = only(elements(page), 'root');
  assert.deepEqual(elements(root).map((e) => [e.tag, e.attrs.class]), [['div', 'ts-post__inner ts-post__top'], ['nav', 'ts-post-tabs'], ['div', 'ts-post__inner ts-post__body']]);
  assert.deepEqual(elements(elements(root)[0]).map((e) => e.attrs.class), ['ts-post__crumb', 'ts-post__hero', 'ts-post-tiles']);
  assert.deepEqual(elements(elements(root)[2]).map((e) => [e.tag, classesOf(e)[0]]), [['section', 'ts-post-section'], ['section', 'ts-post-section'], ['section', 'ts-post-section'], ['section', 'ts-post-section'], ['nav', 'ts-post-pager'], ['section', 'ts-post-band'], ['p', 'ts-post__written']]); // BLOG-02 (2026-12-20): four sections — the stop coming up draws its events, its places on the plan; three until then // BLOG-01 (2026-12-20): three sections — nothing been and nothing to join on the stop coming up, so no events; four until then
});

/** The live stop's block in globals.css, its comments removed: from its first rule to body's. ACCTYPE-01 (2026-12-08): its first rule is a share row's spent line now — the total's margin, '.ts-live .ts-post-cost--own + .ts-post-total {', stood first until then, and went: nothing wore it. DAYS-03 (2026-12-07): the total's margin was first — the chips' row, '.ts-live .ts-live-chips {', stood first until then, and left with the row cards. */
const LIVE_OPEN = '.ts-live .ts-live-split__spent {';
function liveBlock(): string {
  const css = code(GLOBALS);
  const at = css.indexOf(LIVE_OPEN);
  const end = css.indexOf('\nbody {', at);
  assert.ok(at > -1 && end > at && count(css, LIVE_OPEN) === 1, 'one block, from its first rule to body’s');
  return css.slice(at, end);
}

/** FOCUS-01 (2026-12-06): four made-up whats typed on the lived trip's day rows — one more than a card shows before its fold. */
const FOCUS_FOUR: Readonly<Record<string, string>> = { 'dinner-2027-03-04': 'drafted the harbor map', 'night-2027-03-04': 'sorted the reef photos', 'outing-2027-03-05': 'wrote up the ferry notes', 'dinner-2027-03-05': 'planned the cliff walk' };

test('P2-V7 the view — the whole page, over every made-up page: its hooks are its own, and the one data-trip-post it carries is the shared section hook; nothing is drawn empty; no long dash in the page’s own words, and no "stop" but the trip’s; a link out opens a new tab, with rel, at one of two fixed places; every class it wears is ruled — the port’s or the live block’s — and every class the live block rules is worn', async () => {
  const two = await liveOf(TWO_STOPS);
  const markups = [...[await COMING, await HERE, await liveOf(NO_VENDOR), await liveOf(STAY_ALONE), await liveOf(NO_BUDGET), await liveOf(NO_HOURS), await liveOf(SEVEN), await liveOf(TRIP, '2027-03-20'), await liveOf(LIVED.map((p) => (p.id === 'brunch-2027-03-04' && p.record !== undefined ? { ...p, record: { ...p.record, notes: 'sat by the harbor window', what: 'fixed the ferry timetable' } } : p)), DURING), await liveOf(LIVED.map((p) => (FOCUS_FOUR[p.id] === undefined ? p : { ...p, record: { ...(p.record ?? { outcome: 'done' as const }), what: FOCUS_FOUR[p.id] } })), DURING)].map((answer) => markupOf(answer)), markupOf(two, 0), markupOf(two, 1), publishedMarkupOf(await COMING)]; // DAYS-03 (2026-12-07): the page whose day row holds notes and a what stays — the two said lines it wore are drawn nowhere now, their rules gone with the cards // SUMMARY-02 (2026-12-06): and a page with its summaries published — the line under the title and the two cards, so their hook is worn // DAYNOTES-01 (2026-12-05): and a page whose day row holds notes and a what — so the block's two new rules are worn // FOCUS-01 (2026-12-06): and a page whose focus card holds four entries — so the fold's rules are worn
  assert.equal(markups.length, 13); // DAYNOTES-01 (2026-12-05): eleven — the page with a day row's two said lines; ten until then // FOCUS-01 (2026-12-06): twelve — the page with four whats typed; eleven until then // SUMMARY-02 (2026-12-06): thirteen — the page with its summaries published; twelve until then
  const worn = new Set<string>();
  const hooked = new Set<string>();
  for (const markup of markups) {
    const page = readPage(markup);
    const all = under(page, () => true);
    assert.ok(all.length > 100, 'the page was read');
    // its hooks
    const hooks = [...new Set(all.flatMap((e) => Object.keys(e.attrs).filter((name) => name.startsWith('data-'))))].sort();
    for (const hook of hooks) hooked.add(hook);
    assert.deepEqual(hooks.filter((name) => !name.startsWith('data-live-')), ['data-trip-post-section'], 'no data-trip-post but the one hook the two shared components carry (Alex’s answer, 2026-12-05: both stay as they are)');
    assert.deepEqual(under(page, (e) => Object.keys(e.attrs).includes('data-trip-post-section')).map((e) => [e.tag, classesOf(e)[0]]), [['nav', 'ts-post-tabs'], ...sectionsOf(page).map(() => ['section', 'ts-post-section'])], 'on the tabs and on each section, and nowhere else');
    assert.doesNotMatch(markup, /data-live-section/, 'a section’s hook is the shared one: no second hook beside it');
    // nothing drawn empty
    for (const el of all) {
      for (const [name, value] of Object.entries(el.attrs)) assert.ok(value !== '' || name === 'hidden', `<${el.tag}> ${name} holds a value`);
      if (el.kids.some((kid) => typeof kid !== 'string' || kid.trim() !== '')) continue;
      const mark = el.tag === 'path' || (el.tag === 'span' && ['ts-post-dot', 'ts-post-bar__part', 'ts-post-day--none', 'ts-live-events__band'].some((cls) => classesOf(el).includes(cls))); // BLOG-01 (2026-12-20): and a card's band — its TYPE's ink, a block of colour, hidden from a screen reader
      assert.ok(mark, `nothing is drawn empty: <${el.tag} class="${String(el.attrs.class)}"> holds nothing`);
    }
    // the page's own words
    const words = all.flatMap((e) => [...e.kids.filter((kid): kid is string => typeof kid === 'string'), ...(e.attrs['aria-label'] === undefined ? [] : [e.attrs['aria-label']])]);
    assert.ok(words.length > 60, 'its words were read');
    assert.doesNotMatch(words.join('\n'), /—/, 'no word drawn on the page holds a long dash');
    const tripsOwn = [...texts(page, 'ts-post__count'), ...texts(page, 'ts-post__eyebrow'), ...wearing(page, 'ts-live-ledger__row--whole').flatMap((whole) => texts(whole, 'ts-live-ledger__type')), ...valuesOf(page, 'aria-label').filter((label) => label === PAGER_LABEL), ...texts(page, 'ts-post-pager__stop')];
    const numbered = /^Stop (\d+)$/.exec(texts(page, 'ts-post__count')[0]);
    if (numbered === null) return assert.fail('the stop’s number is drawn');
    const number = Number(numbered[1]);
    assert.deepEqual(tripsOwn.slice(0, 3), [stopWords(number), postEyebrow(number), LIVE_WHOLE_STOP_LABEL], 'a stop of the trip: its number, twice, and the whole stop’s line of the ledger'); // ACCTYPE-01 (2026-12-08): the ledger's "Whole stop" row — LIVE_TOTAL_LABEL, the total's label ('Budget for the whole stop'), until then
    assert.ok(tripsOwn.length >= 5 && tripsOwn[3] === PAGER_LABEL && tripsOwn.slice(4).every((said) => /^(?:← Stop \d+|Stop \d+ →)$/.test(said)), 'and the stops beside it, under the trip post’s own name for them');
    const eventsOwn = sectionsOf(page).filter((s) => s.attrs.id === 'live-picks').flatMap((s) => texts(s, 'ts-post-section__intro')); // BLOG-01 (2026-12-20): the events' intro — "Every place I’ve been on this stop", Alex's own words — says the stop of the trip too
    assert.ok(eventsOwn.every((intro) => intro.startsWith(LIVE_EVENTS_INTRO)), 'the events’ intro, the words leaf’s own'); // BLOG-01 (2026-12-20)
    const others = [...words];
    for (const said of [...tripsOwn, ...eventsOwn]) { const at = others.indexOf(said); assert.ok(at > -1, `"${said}" is a word of the page`); others.splice(at, 1); } // BLOG-01 (2026-12-20): and the events' intro — tripsOwn alone until then
    assert.equal(words.filter((word) => /stop/i.test(word)).length, tripsOwn.length + eventsOwn.length, '"stop" on this page means a stop of the trip'); // BLOG-01 (2026-12-20): and the events' intro — tripsOwn.length until then
    assert.doesNotMatch(others.join('\n'), /stop/i, 'and nothing else: a day’s meals and outings are places or things');
    // links
    for (const a of under(page, (e) => e.tag === 'a')) {
      const href = a.attrs.href;
      if (href.startsWith('#') || href.startsWith('/')) { assert.deepEqual([a.attrs.target, a.attrs.rel], [undefined, undefined], `${href}: a link within the site`); continue; }
      assert.match(href, /^https:\/\/www\.instagram\.com\/[A-Za-z0-9._]{1,30}\/$|^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=[A-Za-z0-9%\-_.!~*'()]+$/, `${href}: the host and the path fixed, the text only ever inside the encoded query`);
      assert.deepEqual([a.attrs.target, a.attrs.rel], ['_blank', 'noopener noreferrer'], `${href}: a new tab, and nothing of this page handed to it`);
    }
    for (const cls of all.flatMap(classesOf)) worn.add(cls);
  }
  assert.deepEqual([...hooked].sort(), ['data-live-day', 'data-live-pick', 'data-live-stop', 'data-live-stop-state', 'data-live-summary', 'data-live-word', 'data-live-word-line', 'data-trip-post-section'], 'its hooks, all told'); // MYWORDS-01 (2026-12-08): data-live-word, a day's item, and data-live-word-line, each of its typed lines // DAYS-03 (2026-12-07): data-live-row, a card's, and data-live-said, its said lines', left with the cards // SUMMARY-02 (2026-12-06): data-live-summary, each published card — FOCUS-01's data-live-said-card is gone with its cards // FOCUS-01 (2026-12-06): and data-live-said-card, each of the stop's two cards // DAYNOTES-01 (2026-12-05): and data-live-said, on a day row's two said lines
  // SUMMARY-02 (2026-12-06): the owner's panel is drawn in the browser alone, for him (StopSummaryPanel.tsx) — the server page holds none of it; its classes are read from its own rows, drawn as it draws them; its words are its own, held by summary02.test.ts
  const panel = renderToStaticMarkup(React.createElement(SummaryPanelView, { draw: { draw: 'rows', rows: { why: { entries: 0, draft: null, published: null }, focus: { entries: 3, draft: { title: 'Harbor Days', text: 'I mapped the north cove.', at: '2027-03-05T09:00:00.000Z' }, published: { title: 'Harbor Days', text: 'I mapped the north cove.', at: '2027-03-05T10:00:00.000Z' } }, life: { entries: 2, draft: null, published: null } } }, boxes: { why: null, focus: { title: 'Harbor Days', text: 'I mapped the north cove.' }, life: null }, busy: null, said: { why: null, focus: null, life: 'the reply is not a JSON object' }, onWrite: () => undefined, onPublish: () => undefined, onEdit: () => undefined })); // SUMMARY-03 (2026-12-07): the row's published words beside their instant, as the route answers them; published: { at } alone until then
  for (const cls of [...panel.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(' '))) worn.add(cls);
  // every class worn is ruled, and every class the live block rules is worn
  const css = code(GLOBALS);
  const port = css.slice(css.indexOf('.ts-post {'), css.indexOf('.ts-about {'));
  const portRuled = new Set([...port.matchAll(/\.(ts-post[\w-]*)/g)].map((m) => m[1]));
  const liveRuled = new Set([...liveBlock().matchAll(/\.(ts-live[\w-]*)/g)].map((m) => m[1]));
  assert.ok(portRuled.size > 100 && liveRuled.size > 15, `the two lists were read (${portRuled.size}, ${liveRuled.size})`);
  assert.deepEqual([...worn].filter((cls) => !portRuled.has(cls) && !liveRuled.has(cls)).sort(), [], 'every class the page wears is ruled — by the trip post’s port, or by the live stop’s own block');
  assert.deepEqual([...liveRuled].filter((cls) => !worn.has(cls)).sort(), [], 'and every class the live block rules is worn');
  assert.deepEqual([...worn].filter((cls) => !cls.startsWith('ts-post') && !cls.startsWith('ts-live')).sort(), [], 'no third family of classes');
});

test('P2-V8 the view and the days, by source: the view a server component — no state, no clock, no read, no word typed in its JSX — drawn with the trip post’s one section component and its tabs; the days a client piece whose one state is the open day — nothing stored, nothing in the address, no clock, no leaf imported as a value — that answers a press on data-live-pick (HOST-05c, 2026-12-20: the view mounts one client piece more, the join button — its component alone, and an entry’s facts by name); TripPostView’s one change (BLOG-02, 2026-12-20: and PostSection’s `beside`, what stands beside a heading); bookLine’s parameter', () => {
  const view = code(VIEW);
  assert.doesNotMatch(view, /'use client'|useState|useEffect|useRef|useMemo/, 'the view is a server component, with no state of its own');
  assert.doesNotMatch(view, /toLocale|new Date\(|Date\.now|Intl\.|Math\.random/, 'no clock, no locale');
  assert.doesNotMatch(view, /prisma|['"]next\/|process\.env|\bfetch\s*\(|liveStopsLoad|liveStopsRead/, 'no read: props in, markup out');
  assert.deepEqual(specsOf(view, VIEW).sort(), ['./LivePlaces', './LiveStopJournal', './StopSummaryPanel', './TripPostTabs', './TripPostView', '@/lib/experienceWords', '@/lib/experiences', '@/lib/liveDayBars', '@/lib/livePlaces', '@/lib/liveStopWords', '@/lib/liveStops', '@/lib/stopSummaryRead', '@/lib/tripFigures', '@/lib/tripPostPageWords', '@/lib/tripPostWords', '@/lib/wasHere', '@/lib/wasHereWords']); // BLOG-01 (2026-12-20): './LivePlaces' and '@/lib/livePlaces' join — the events' body and its leaf — and './LiveJoinButton', '@/lib/liveJoinAct' and '@/lib/liveJoinWords' leave, with the second '@/lib/liveStops': a join entry's button, its facts, its words and liveJoinsOf are the events' body's and leaf's now; nineteen until then // HOST-05c (2026-12-20): './LiveJoinButton' and '@/lib/liveJoinAct' join — an entry's join button, and the facts it is handed (joinFactsOf), on the line of the joins' imports; seventeen until then // DAYCAL-01 (2026-12-19): '@/lib/liveDayBars' joins — a day's items as bars on its hours; sixteen until then // HOST-04 (2026-12-18): '@/lib/liveJoinWords' joins — an entry's words — and '@/lib/liveStops' stands twice: liveJoinsOf is imported on another line, so the reader's first import stands as it stood; fourteen, the reader once, until then // PASTLIVE-01 (2026-12-08): '@/lib/experiences' joins — the event's type, for a typed stop's own parts // MYWORDS-01 (2026-12-08): '@/lib/stopDaysRead' leaves — the view takes no published days // DAYS-03 (2026-12-07): '@/lib/stopDaysRead' joins — the published days' type — and 'react' leaves: its ReactNode was the row cards' alone // HOME-LIVE-01 (2026-12-05): '@/lib/wasHere' joins — the photo's type, and nothing of the leaf as a value. Until then the list held eleven // SUMMARY-02 (2026-12-06): and './StopSummaryPanel', the owner's panel, and '@/lib/stopSummaryRead', its summaries' type
  assert.match(view, /^import type \{ WasHereImage \} from '@\/lib\/wasHere'; import type \{ Experience \} from '@\/lib\/experiences';/m, 'the trip log leaf: a type alone — and the events leaf, a type alone'); // PASTLIVE-01 (2026-12-08): the event's type on the same line; /…wasHere';$/m until then
  assert.doesNotMatch(view, /stopDaysRead|PublishedDays/, 'no published days, not even a type'); assert.doesNotMatch(view, /from 'react'/, 'nothing of react'); // MYWORDS-01 (2026-12-08): /^import type \{ PublishedDays \} from '@\/lib\/stopDaysRead';/m, 'the published days: a type alone', until then // DAYS-03 (2026-12-07): /^import type \{ ReactNode \} from 'react';$/m — the row cards' type — until then
  assert.match(view, /^import TripPostTabs from '\.\/TripPostTabs';$/m, 'the tabs, as they are');
  assert.match(view, /^import \{ BOOK_BUTTON, BOOK_HREF, DID, LEARNED, POST_BACK, POST_BACK_HREF, PostSection \} from '\.\/TripPostView';$/m, 'the one section component, and the trip post’s own six words'); // PASTLIVE-01 (2026-12-08): and DID and LEARNED, the own parts' two labels — four words until then
  assert.deepEqual([count(view, '<PostSection {...head('), count(view, '<section'), count(view, '<TripPostTabs label={TABS_LABEL} ')], [4, 3, 1], 'each of the four sections by the one component; the <section>s typed here are the band and a typed stop’s two lists, DID and LEARNED, as TripPostView types them'); // BLOG-01 (2026-12-20): [4, 3, 1], 'each of the four sections …' — the join section went, its entries Join me's cards in the events; [5, 3, 1], 'each of the five sections …', until then // HOST-04 (2026-12-18): [5, 3, 1] — the first section, the stop's joins, is drawn by the one component too; [4, 3, 1], 'each of the four sections …', until then // PASTLIVE-01 (2026-12-08): [4, 1, 1], the band alone, until then
  assert.doesNotMatch(view, /data-trip-post/, 'this file types no data-trip-post attribute');
  // nothing the server works a stop out with stands behind a client boundary — what no build here can show: the reader, its words, the read and the
  // loader reach no client module, to the end of their imports; the view mounts three, and takes of each its component (and types) alone — SUMMARY-02 (2026-12-06): four, the owner's panel the fourth · HOST-05c (2026-12-20): five, the join button the fifth — its component alone · BLOG-01 (2026-12-20): six, the events' body the sixth — its component alone — which mounts the join button now, under each Join me card
  const isClient = (file: string): boolean => /^\s*(['"])use client\1/.test(code(file));
  assert.ok(isClient(JOURNAL) && !isClient(VIEW) && !isClient(PAGE), 'a client module is told by its first line');
  for (const entry of [READER, WORDS, READ, LOAD]) {
    const reached = closureOf([entry]).files;
    assert.ok(reached.length > 50 && reached.includes('src/lib/operations/ledger.ts'), `${entry}: its imports were followed to the end (${reached.length} files)`);
    assert.deepEqual(reached.filter(isClient), [], `${entry}: no client module is reached`);
  }
  assert.deepEqual(closureOf([VIEW]).files.filter(isClient), ['src/components/trip/LiveJoinButton.tsx', 'src/components/trip/LivePlaces.tsx', 'src/components/trip/LiveStopJournal.tsx', 'src/components/trip/StopSummaryPanel.tsx', 'src/components/trip/TripPostJournal.tsx', 'src/components/trip/TripPostTabs.tsx']); // SUMMARY-02 (2026-12-06): and the owner's panel · HOST-05c (2026-12-20): and the join button, which the view mounts under each entry · BLOG-01 (2026-12-20): and the events' body, which mounts the join button under each Join me card
  assert.match(view, /^import StopSummaryPanel from '\.\/StopSummaryPanel';$/m, 'the panel: its component alone'); // SUMMARY-02 (2026-12-06)
  assert.match(view, /^import LiveStopJournal, \{ type LiveJournalDay, type LiveJournalWeek \} from '\.\/LiveStopJournal'; import \{ liveDayBarsOf \} from '@\/lib\/liveDayBars'; *$/m, 'the days: the component and two types — and, on its line, the day’s bars: one function'); // DAYCAL-01 (2026-12-19): the bars' import rides the journal's line, so no line of the view moves; /…from '\.\/LiveStopJournal';$/m, 'the days: the component and two types', until then
  assert.ok(!specsOf(view, VIEW).includes('./TripPostJournal'), 'the typed days are reached through the live days alone, client to client');
  assert.deepEqual([...new Set([...view.matchAll(/\b(data-live-[a-z-]+)(?=[=\]>\s])/g)].map((m) => m[1]))].sort(), ['data-live-stop', 'data-live-stop-state', 'data-live-summary']); // BLOG-01 (2026-12-20): the join section's three and a pick's data-live-pick went with them — the events' body wears them now — ['data-live-join', 'data-live-join-line', 'data-live-joins', 'data-live-pick', 'data-live-stop', 'data-live-stop-state', 'data-live-summary'] until then // HOST-04 (2026-12-18): the first section's three — data-live-joins on its list, worn bare, data-live-join on an entry and data-live-join-line on each of its lines — read with the hook that stands bare too, as the days' are below; /\b(data-live-[a-z-]+)=/g and the four until then // DAYS-03 (2026-12-07): data-live-row and data-live-said left with the row cards // SUMMARY-02 (2026-12-06): data-live-summary, each published card, for FOCUS-01's data-live-said-card // FOCUS-01 (2026-12-06): and data-live-said-card // DAYNOTES-01 (2026-12-05): and data-live-said — the view's own hook for a said line
  const days = code(JOURNAL);
  assert.deepEqual([...new Set([...days.matchAll(/\b(data-live-[a-z-]+)(?=[=\]>\s])/g)].map((m) => m[1]))].sort(), ['data-live-day', 'data-live-join-mark', 'data-live-pick', 'data-live-word', 'data-live-word-line']); // BLOG-02 (2026-12-20): and data-live-join-mark, worn bare on a day's JOIN mark — the events' body answers its press, opening Join me // MYWORDS-01 (2026-12-08): and data-live-word, worn bare, and data-live-word-line — a day's items; read with a hook that stands bare too; /\b(data-live-[a-z-]+)[=\]]/g and the two until then
  assert.doesNotMatch(days, /data-trip-post/);
  // no word typed in either file's JSX, and none of the leaf's fixed words retyped
  const WORDY = new Set(['aria-label', 'alt', 'title', 'placeholder']);
  const fixed = [LIVE_COST_HEADS.actual, LIVE_WHOLE_STOP_LABEL, LIVE_NO_AMOUNT_MARK, LIVE_SHARE_LABEL, // ACCTYPE-01 (2026-12-08): the ledger's own fixed words — its actual head (its budget head is LIVE_FIGURE_SAID_WORDS.budget, below, the one word), the whole stop's label and its mark — for LIVE_BOOKED_LABEL, LIVE_EVERY_DAY_LABEL and LIVE_TOTAL_LABEL, which went
    LIVE_SHARE_UNIT, LIVE_REST_TEXT, SECTION_WORDS.journal.tab, SECTION_WORDS.journal.title, JOURNAL_INTRO, ...Object.values(LIVE_STATE_WORDS), ...Object.values(LIVE_FIGURE_SAID_WORDS), ...Object.values(TILE_LABELS)]; // DAYS-03 (2026-12-07): the days section's tab, title and intro — the typed post's own, read — in place of LIVE_NO_ROWS_WORDS, LIVE_NOTHING_PICKED, LIVE_NO_AMOUNT and LIVE_MAP_WORDS, gone with the row cards // BLOG-FORMAT-01 (Alex, 2026-12-05): re-pointed — the figures' labels are the typed pages' (TILE_LABELS) and their three words the leaf's; ...Object.values(LIVE_TILE_LABELS) until then
  assert.equal(new Set(fixed).size, fixed.length);
  for (const file of [VIEW, JOURNAL]) {
    const text = code(file);
    const tree = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const typed: string[] = [];
    let elementsSeen = 0;
    const visit = (node: ts.Node): void => {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) elementsSeen += 1;
      if (ts.isJsxText(node) && /[A-Za-z]/.test(node.text)) typed.push(`text ${node.text.trim()}`);
      if (ts.isJsxAttribute(node) && WORDY.has(node.name.getText(tree)) && node.initializer !== undefined && ts.isStringLiteral(node.initializer)) typed.push(`${node.name.getText(tree)}="${node.initializer.text}"`);
      if (ts.isJsxExpression(node) && node.expression !== undefined && (ts.isStringLiteral(node.expression) || ts.isNoSubstitutionTemplateLiteral(node.expression)) && /[A-Za-z]/.test(node.expression.text) && (ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent))) typed.push(`child ${node.expression.text}`);
      ts.forEachChild(node, visit);
    };
    visit(tree);
    assert.ok(elementsSeen > 15, `${file}: its JSX was read (${elementsSeen} elements)`);
    assert.deepEqual(typed, [], `${file}: no word typed in its JSX`);
    for (const word of fixed) assert.ok(![`'${word}'`, `"${word}"`, `\`${word}\``].some((quoted) => text.includes(quoted)), `${file}: "${word}" is the leaf’s, not typed here`);
  }
  // the days: a client piece, its one state the open day
  assert.match(days, /^\s*'use client';/, 'a client module');
  assert.doesNotMatch(days, /localStorage|sessionStorage|indexedDB|document\.cookie|history\.(?:push|replace)State|location\.(?:hash|href|search)\s*=|location\.(?:assign|replace)\(/, 'nothing stored, nothing written to the address');
  assert.doesNotMatch(days, /toLocale|new Date\(|Date\.now|Intl\.|performance\.now|setTimeout|setInterval/, 'no clock');
  assert.deepEqual([count(days, 'useState('), count(days, 'const [open, setOpen] = useState(opens);')], [1, 1], 'its one state: the open day, opening on the day handed in');
  const tree = ts.createSourceFile(JOURNAL, days, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const imports = tree.statements.filter(ts.isImportDeclaration).map((node) => {
    const clause = node.importClause;
    const typeOnly = clause !== undefined && (clause.isTypeOnly || (clause.name === undefined && clause.namedBindings !== undefined && ts.isNamedImports(clause.namedBindings) && clause.namedBindings.elements.every((e) => e.isTypeOnly)));
    return [ts.isStringLiteral(node.moduleSpecifier) ? node.moduleSpecifier.text : '(no literal)', typeOnly ? 'types' : 'values'];
  });
  assert.deepEqual(imports, [['react', 'values'], ['@/lib/tripFigures', 'types'], ['./TripPostJournal', 'values']], 'no leaf imported as a value: React, the calendar seat’s type, and the typed days’ own two pure functions');
  assert.match(days, /^import \{ arrowEnds, weekOfDay \} from '\.\/TripPostJournal';$/m);
  for (const piece of ['const link = event.target.closest(\'a[data-live-pick]\');', 'event.preventDefault();', 'setOpen(day);', 'document.addEventListener(\'click\', onPress);', 'return () => document.removeEventListener(\'click\', onPress);', 'window.matchMedia(\'(prefers-reduced-motion: reduce)\').matches ? \'auto\' : \'smooth\'']) assert.equal(count(days, piece), 1, `the press on a link that names a day: ${piece}`);
  assert.ok(code('src/components/trip/TripPostJournal.tsx').includes('a[data-trip-post-pick]'), 'the typed days listen on their own attribute, as they did');
  // TripPostView's one change, and bookLine's parameter
  assert.equal(count(code(TYPED_VIEW), 'export function PostSection({ id, label, first, hook, eyebrow, title, intro, beside, children }: {'), 1, 'PostSection is exported'); // BLOG-02 (2026-12-20): and `beside` — what stands beside the heading, a live page's events' total; '…, intro, children }: {' until then
  assert.deepEqual(Object.keys(TypedView).sort(), ['BOOK_BUTTON', 'BOOK_HREF', 'DID', 'LEARNED', 'POST_BACK', 'POST_BACK_HREF', 'PostSection', 'default'], 'and nothing else of the file is new');
  assert.equal(code(TYPED_VIEW).split('\n').length - 1, 364, 'TripPostView.tsx: 364 lines'); // BLOG-02 (2026-12-20): 364 — PostSection's `beside`, its doc, and its heading held once to stand alone or beside it (three lines, inside PostSection); 361, 'TripPostView.tsx: 361 lines', until then // BLOG-FORMAT-01 (Alex, 2026-12-05): re-pointed — "What was on" is cut from the typed page: its section, its tab, its id and its hook left the file (fourteen lines), and nothing of BLOG-LIVE-01's one change moved. Until then: 377, 'TripPostView.tsx keeps its 377 lines' // TIMESTOP-01 (2026-12-05): the count prop and its doc left the file (two lines); 363 until then
  assert.equal(count(code(POST_WORDS), 'export function bookLine(row: Pick<WasHereRow, \'city\'>): string {'), 1, 'bookLine’s parameter narrows to what it reads: the city');
  assert.equal(code(POST_WORDS).split('\n').length - 1, 185, 'tripPostWords.ts: 185 lines'); // HOME-LIVE-03 (2026-12-09): 185 — the line's shape lost its name, the card's line gained a shape of its own (its doc and its type), and the builder reads three lines, its doc re-said; 184 until then // HOME-LIVE-01 (Alex, 2026-12-05): re-pointed — liveStopCostRows, a live stop’s card’s cost lines, stands at the foot of the file (seventeen lines; no line above it moved — its import of the one new label rides the wasHereWords import, and one header line gained a dated sentence). Until then: 159, "tripPostWords.ts keeps its 159 lines" // BLOG-LIVE-01b (2026-12-06): 182 — the card's lines read the stop's four figures: the said key's type and its doc (three lines), the builder's doc (two) and its ground line (one); 176 until then // HOME-LIVE-02 (2026-12-06): 184 — LiveSaid gave way to the live lines' own shape, LiveCostRowWords, and the builder's doc and body changed length; 182 until then
  assert.equal(bookLine(WAS_HERE[0]), bookLine({ city: WAS_HERE[0].city }), 'a typed stop’s line is what it was');
});

// ── P2 · THE LOOK ────────────────────────────────────────────────────────────

/** A block's rules, read whole: each as its @media (or none), its selector and its declarations. */
function rulesOf(block: string): { media: string; selector: string; decls: string[] }[] {
  const rules: { media: string; selector: string; decls: string[] }[] = [];
  const token = /\s*(?:(@media[^{]+)\{|([^{}@]+)\{([^{}]*)\}|(\}))/gy;
  let media = '';
  let at = 0;
  for (let m = token.exec(block); m !== null; m = token.exec(block)) {
    at = token.lastIndex;
    if (m[1] !== undefined) { assert.equal(media, '', 'no @media inside another'); media = m[1].trim(); continue; }
    if (m[4] !== undefined) { assert.notEqual(media, '', 'a brace closes an @media'); media = ''; continue; }
    rules.push({ media, selector: m[2].trim(), decls: m[3].split(';').map((decl) => decl.trim()).filter((decl) => decl !== '') });
  }
  assert.equal(block.slice(at).trim(), '', `the block was read to its end — left: ${JSON.stringify(block.slice(at, at + 80))}`);
  assert.equal(media, '', 'every @media is closed');
  return rules;
}

/** The live stop's block, rule by rule, as the mock drew it. DAYS-03 (2026-12-07): the sixteen rules only the row cards wore are gone — the chips' row (.ts-live .ts-live-chips), the cards' list and each card (.ts-live-stops, .ts-live-stop and its :last-child), its when-line, its state and its went state, its name, its WHY, its said line and the said label, its foot, budget, spent and link, and the link's hover; they stood first, between the panel's rules and the pick's, and in the hover block, until then. */
const LIVE_RULES = [
  '.ts-live .ts-live-split__spent { display: block; margin-top: 2px; }', // ACCTYPE-01 (2026-12-08): the total's margin after the parts, '.ts-live .ts-post-cost--own + .ts-post-total { margin-top: 12px; }', stood first and went — nothing wears it now // BLOG-LIVE-01b (2026-12-06): the total's margin after the parts, and the spent line under a share row's sum, after the said label
  '.ts-live .ts-live-summary { margin-top: clamp(20px, 2.4vw, 32px); padding: 18px 20px 20px; border: 1.5px dashed var(--ts-hero-violet-2); border-radius: 14px; background-color: var(--ts-ps-wash); }', '.ts-live .ts-live-summary__note { margin: 0; font-family: var(--font-mono); font-size: 11px; line-height: 1.4; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ts-hero-violet-2); }', '.ts-live .ts-live-summary__row { margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--ts-fs-rule); }', '.ts-live .ts-live-summary__label { margin: 0; font-family: var(--font-mono); font-size: 11px; line-height: 1.4; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ts-fs-ink-muted); }', '.ts-live .ts-live-summary__sums { margin: 4px 0 0; font-size: 15px; line-height: 1.5; color: var(--ts-fs-ink); }', '.ts-live .ts-live-summary__state { margin: 2px 0 0; font-family: var(--font-mono); font-size: 12px; line-height: 1.4; color: var(--ts-fs-ink-soft); }', '.ts-live .ts-live-summary__box { display: block; box-sizing: border-box; width: 100%; margin-top: 10px; padding: 8px 10px; border: 1px solid var(--ts-fs-chip-line); border-radius: 8px; background-color: rgb(var(--ts-fs-white)); font: inherit; font-size: 15px; line-height: 1.5; color: var(--ts-fs-ink); }', '.ts-live .ts-live-summary__box--text { resize: vertical; }', '.ts-live .ts-live-summary__buttons { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }', '.ts-live .ts-live-summary__button { min-height: 36px; padding: 6px 16px; border: 1px solid var(--ts-hero-violet-2); border-radius: 999px; background-color: transparent; font-family: var(--font-mono); font-size: 12px; font-weight: 600; letter-spacing: 0.06em; color: var(--ts-hero-violet-2); cursor: pointer; }', '.ts-live .ts-live-summary__button--primary { background-color: var(--ts-hero-violet-2); color: rgb(var(--ts-fs-white)); }', '.ts-live .ts-live-summary__button:disabled { opacity: 0.45; cursor: not-allowed; }', '.ts-live .ts-live-summary__said { margin: 10px 0 0; font-size: 14px; line-height: 1.5; color: rgb(var(--ts-red)); overflow-wrap: anywhere; }', // SUMMARY-02 (2026-12-06): the owner's panel's thirteen, where FOCUS-01's five stood — its two cards' entries and their fold are gone
  // BLOG-01 (2026-12-20): the events' twenty, after the panel's, in the pick's two's place — '.ts-live-pick { display: flex; }' and '.ts-live .ts-live-pick__link { min-height: 36px; text-decoration: none; cursor: pointer; transition: border-color 0.16s ease; }' until then
  '.ts-live .ts-live-events { margin-top: 18px; }',
  '.ts-live .ts-live-events__bubbles { display: flex; flex-wrap: wrap; gap: 8px; }',
  '.ts-live .ts-live-events__bubble { display: inline-flex; align-items: center; gap: 6px; min-height: 34px; padding: 0 14px; border: 1px solid var(--ts-fs-chip-line); border-radius: 999px; background-color: rgb(var(--ts-fs-white)); font: inherit; font-size: 13px; line-height: 1.2; font-weight: 600; color: var(--ts-hero-violet-3); cursor: pointer; transition: border-color 0.16s ease; }',
  '.ts-live .ts-live-events__bubble--on { border-color: var(--ts-hero-violet-2); background-color: var(--ts-ps-wash); color: var(--ts-hero-violet-2); }',
  '.ts-live .ts-live-events__count { font-family: var(--font-mono); font-size: 11px; font-weight: 600; color: var(--ts-fs-ink-muted); }',
  '.ts-live .ts-live-events__row { margin-top: 16px; }',
  '.ts-live .ts-live-events__head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; margin: 0; }',
  '.ts-live .ts-live-events__account { font-family: var(--font-mono); font-size: 10px; line-height: 1.4; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ts-fs-ink-muted); }',
  '.ts-live .ts-live-events__kind { font-size: 16px; line-height: 1.35; font-weight: 600; color: var(--ts-fs-ink); }',
  '.ts-live .ts-live-events__said { font-family: var(--font-mono); font-size: 12px; line-height: 1.4; color: var(--ts-fs-ink-muted); }',
  '.ts-live .ts-live-events__rail { display: flex; align-items: center; gap: 8px; margin-top: 12px; }',
  '.ts-live .ts-live-events__cards { display: flex; flex: 1 1 auto; min-width: 0; gap: 12px; margin: 0; padding: 2px 2px 10px; list-style: none; overflow-x: auto; overscroll-behavior-x: contain; scroll-snap-type: x mandatory; }',
  '.ts-live .ts-live-events__card { position: relative; flex: 0 0 min(260px, 82%); box-sizing: border-box; overflow: hidden; padding: 0 16px 16px; border: 1px solid var(--ts-fs-chip-line); border-radius: 14px; background-color: rgb(var(--ts-fs-white)); scroll-snap-align: start; }',
  '.ts-live .ts-live-events__band { display: block; height: 64px; margin: 0 -16px 14px; }',
  '.ts-live .ts-live-events__band--plain { background-color: var(--ts-fs-chip-line); }',
  '.ts-live .ts-live-events__name { display: block; font-size: 16px; line-height: 1.35; font-weight: 600; color: var(--ts-fs-ink); text-decoration: none; overflow-wrap: anywhere; }',
  '.ts-live .ts-live-events__name::after { content: \'\'; position: absolute; inset: 0; }',
  '.ts-live .ts-live-events__stars { margin: 4px 0 0; font-size: 13px; line-height: 1.4; letter-spacing: 0.08em; color: var(--ts-fs-gold-text); }',
  '.ts-live .ts-live-events__line { display: flex; flex-wrap: wrap; gap: 2px 10px; margin: 6px 0 0; font-family: var(--font-mono); font-size: 12px; line-height: 1.4; color: var(--ts-fs-ink-muted); }',
  '@media (hover: none) | .ts-live .ts-live-events__step { display: none; }',
  '.ts-live-days { scroll-margin-top: 76px; }',
  '.ts-live .ts-live-read { max-width: 720px; line-height: 1.6; }',
  '.ts-live-count { font-weight: 600; color: var(--ts-hero-violet-3); }',
  // MYWORDS-01 (2026-12-08): the eight rules of a day's items in their own words, after the count
  '.ts-live .ts-live-words { margin: 18px 0 0; padding: 0; list-style: none; }',
  '.ts-live .ts-live-words__item { padding: 16px 0 18px; border-top: 1px solid var(--ts-fs-rule); }',
  '.ts-live .ts-live-words__item:first-child { padding-top: 4px; border-top: 0; }',
  '.ts-live .ts-live-words__head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 10px; margin: 0; }',
  '.ts-live .ts-live-words__name { font-size: 16px; font-weight: 600; color: var(--ts-fs-ink); }',
  '.ts-live .ts-live-words__when, .ts-live .ts-live-words__state { font-family: var(--font-mono); font-size: 12px; color: var(--ts-fs-ink-muted); }',
  '.ts-live .ts-live-words__label { margin: 10px 0 2px; font-family: var(--font-mono); font-size: 10px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ts-fs-ink-muted); }',
  '.ts-live .ts-live-words__text { margin: 0; max-width: 660px; font-size: 15.5px; line-height: 1.65; color: var(--ts-fs-ink); white-space: pre-line; overflow-wrap: anywhere; }', '.ts-live .ts-live-bars { --ts-live-hours: clamp(44px, 12vw, 52px); display: grid; grid-auto-rows: minmax(calc(44px / 60), auto); column-gap: 6px; padding-top: 8px; }', '.ts-live .ts-live-bars__hour { position: relative; grid-column: 1 / -1; pointer-events: none; font-family: var(--font-mono); font-size: 11px; line-height: 1; color: var(--ts-fs-ink-muted); }', '.ts-live .ts-live-bars__hour::after { content: \'\'; position: absolute; top: 0; right: 0; left: var(--ts-live-hours); border-top: 1px solid var(--ts-fs-rule); }', '.ts-live .ts-live-bars__hour span { display: block; width: var(--ts-live-hours); text-align: right; transform: translateY(-50%); padding-right: 6px; box-sizing: border-box; }', '.ts-live .ts-live-bars .ts-live-bars__bar { position: relative; z-index: 1; margin: 2px 0 3px; padding: 9px 14px 11px 19px; border-top: 0; border-radius: 12px; background-image: linear-gradient(rgb(var(--ts-fs-white) / 0.85), rgb(var(--ts-fs-white) / 0.85)); background-position: 5px 0; background-repeat: no-repeat; min-width: 0; overflow-wrap: anywhere; }', '.ts-live .ts-live-bars .ts-live-bars__bar--top { margin-bottom: 8px; }', '.ts-live .ts-live-bars .ts-live-bars__bar--mark { background-image: linear-gradient(rgb(var(--ts-fs-white) / 0.93), rgb(var(--ts-fs-white) / 0.93)); }', '.ts-live-bars__ink--plain { background-color: var(--ts-fs-ink-muted); }', '.ts-live .ts-live-bars .ts-live-words__label { margin-top: 8px; }', // DAYCAL-01 (2026-12-19): the nine rules of the open day as bars on its hours, after a day's items' eight — on this one line, as the sheet holds them on the line of the words' last rule · HOST-05c (2026-12-20): the bar gains min-width: 0 and overflow-wrap: anywhere, and the hour's label padding-right: 6px and box-sizing: border-box — the bar fixes, each in its rule as the sheet holds it; without them until then
  // ACCTYPE-01 (2026-12-08): the eighteen rules of the day by account and TYPE, the ledger and a share row by account, after a day's items' — byte for byte as the owner's prompt gave them
  '.ts-live .ts-live-key__account { margin: 16px 0 0; font-family: var(--font-mono); font-size: 10px; line-height: 1.4; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ts-fs-ink-muted); }',
  // BLOG-01 (2026-12-20): a card's money line, its chip and the chip's three signs, and its map link, in the account head's place — '.ts-live .ts-live-picks__account { margin: 18px 0 0; padding-top: 14px; font-family: var(--font-mono); font-size: 11px; line-height: 1.5; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ts-fs-ink); }' until then
  '.ts-live .ts-live-events__money { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; margin: 10px 0 0; font-family: var(--font-mono); font-size: 12.5px; line-height: 1.4; font-weight: 600; color: var(--ts-fs-ink); }',
  '.ts-live .ts-live-events__chip { padding: 2px 8px; border: 1px solid var(--ts-fs-chip-line); border-radius: 999px; font-size: 11px; white-space: nowrap; }',
  '.ts-live .ts-live-events__chip--under { border-color: rgb(var(--ts-green) / 0.35); background-color: rgb(var(--ts-green) / 0.08); color: rgb(var(--ts-green)); }',
  '.ts-live .ts-live-events__chip--over { border-color: rgb(var(--ts-red) / 0.35); background-color: rgb(var(--ts-red) / 0.08); color: rgb(var(--ts-red)); }',
  '.ts-live .ts-live-events__chip--even { color: var(--ts-fs-ink-muted); }',
  '.ts-live .ts-live-events__map { position: relative; z-index: 1; display: inline-block; margin-top: 12px; font-family: var(--font-mono); font-size: 12px; font-weight: 600; color: var(--ts-hero-violet-2); text-decoration: none; }',
  // BLOG-02 (2026-12-20): the events' head — its title, its total beside it, never inside it — and a card's Coming up tag, after a card's map link, on its line
  '.ts-live .ts-live-events__headline { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 16px; }',
  '.ts-live .ts-live-events__total { margin: 0; font-family: var(--font-mono); font-size: 13px; line-height: 1.4; font-weight: 600; color: var(--ts-fs-ink-muted); }',
  '.ts-live .ts-live-events__tag { padding: 0 8px; border: 1px solid var(--ts-hero-violet-2); border-radius: 999px; background-color: var(--ts-ps-wash); font-size: 11px; font-weight: 600; color: var(--ts-hero-violet-2); white-space: nowrap; }',
  '.ts-live .ts-live-ledger__row { display: grid; grid-template-columns: minmax(0, 1fr) 96px 96px; align-items: baseline; column-gap: 14px; padding: 9px 0; border-bottom: 1px solid var(--ts-fs-rule); }',
  '.ts-live .ts-live-ledger__row--head { padding: 0 0 4px; border-bottom: 0; }',
  '.ts-live .ts-live-ledger__col { margin: 0; font-family: var(--font-mono); font-size: 10px; line-height: 1.4; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ts-fs-ink-muted); text-align: right; }',
  '.ts-live .ts-live-ledger__col--budget { grid-column: 2; }',
  '.ts-live .ts-live-ledger__label { margin-top: 20px; }',
  '.ts-live .ts-live-ledger__label--first { margin-top: 6px; }',
  '.ts-live .ts-live-ledger__type { margin: 0; min-width: 0; font-size: 15px; line-height: 1.4; font-weight: 600; color: var(--ts-hero-violet-4); overflow-wrap: anywhere; }',
  '.ts-live .ts-live-ledger__amount { margin: 0; font-family: var(--font-mono); font-size: 13.5px; line-height: 1.4; font-weight: 600; text-align: right; white-space: nowrap; }',
  '.ts-live .ts-live-ledger__amount--budget { color: var(--ts-fs-gold-text); }',
  '.ts-live .ts-live-ledger__amount--actual { color: var(--ts-hero-violet-2); }',
  '.ts-live .ts-live-ledger__amount--none { font-weight: 500; color: var(--ts-fs-ink-muted); }',
  '.ts-live .ts-live-ledger__row--whole { margin-top: 12px; padding-top: 14px; border-top: 2px solid var(--ts-fs-rule); border-bottom: 0; }',
  '.ts-live .ts-live-ledger__row--whole .ts-live-ledger__type { font-size: 16px; }',
  '.ts-live .ts-live-split__row { align-items: start; }',
  '.ts-live .ts-live-split__dot { margin-top: 6px; }',
  '.ts-live .ts-live-split__sum { display: block; margin-top: 2px; }',
  // BLOG-01 (2026-12-20): a bubble's hover and a map link's, and a bubble at rest for a reader who asks for less motion — the pick link's hover and its reduced motion, '@media (hover: hover) | .ts-live .ts-live-pick__link:hover { border-color: var(--ts-hero-violet-2); }' and '@media (prefers-reduced-motion: reduce) | .ts-live .ts-live-pick__link { transition: none; }', until then
  '@media (hover: hover) | .ts-live .ts-live-events__bubble:hover { border-color: var(--ts-hero-violet-2); }',
  '@media (hover: hover) | .ts-live .ts-live-events__map:hover { text-decoration: underline; }',
  '@media (prefers-reduced-motion: reduce) | .ts-live .ts-live-events__bubble { transition: none; }',
];

test('P2-S1 the look: the live stop’s own block in globals.css, rule for rule as the mock drew it; every selector begins with a class of its own; it names no class of the trip post’s port (ACCTYPE-01, 2026-12-08: but in its one rule for the total’s margin, BLOG-LIVE-01b’s, until then — the rule went); it types no hex and no rgb value — every colour a token :root already holds; it declares no token (HOST-05c, 2026-12-20: two of its rules, the bar and the hour’s label, gain the bar fixes — and the block gains no rule) (DAYCAL-01, 2026-12-19: but one property of its own, the hours’ column’s width, which is no colour — and it lays one colour as an image, the bars’ veil, the page’s white; nothing declared and no gradient until then); its seat — among the base rules, directly under the sheet box’s, above body and above the port — and no rule outside it names one of its classes', () => {
  const block = liveBlock();
  const rules = rulesOf(block);
  assert.deepEqual(rules.map((rule) => `${rule.media === '' ? '' : `${rule.media} | `}${rule.selector} { ${rule.decls.join('; ')}; }`), LIVE_RULES);
  assert.equal(rules.length, 83); const TOTAL_MARGIN = '.ts-live .ts-post-cost--own + .ts-post-total'; // BLOG-02 (2026-12-20): 83 — the events' head, its total and a card's tag; 80 until then // BLOG-01 (2026-12-20): 80 — the events' twenty-nine in, the picks' five out; 56 until then // DAYCAL-01 (2026-12-19): 56 — the nine rules of the open day as bars on its hours; 47 until then // ACCTYPE-01 (2026-12-08): 47 — the eighteen rules of the day by account and TYPE, the ledger and a share row by account, in; the total's margin out; 30 until then // MYWORDS-01 (2026-12-08): 30 — a day's items' eight; 22 until then // DAYNOTES-01 (2026-12-05): 23 — the two said lines' rules; 21 until then // BLOG-LIVE-01b (2026-12-06): 25 — the two rules; 23 until then // FOCUS-01 (2026-12-06): 30 — the two cards' five; 25 until then // SUMMARY-02 (2026-12-06): 38 — the panel's thirteen for FOCUS-01's five; 30 until then // DAYS-03 (2026-12-07): 22 — the row cards' sixteen gone; 38 until then
  for (const rule of rules) {
    for (const one of rule.selector.split(',')) assert.match(one.trim(), /^\.ts-live(?:[-_][\w-]*)?(?=$|[\s:.>])/, `${one.trim()}: begins with a class of its own`);
    for (const m of rule.selector.matchAll(/\.([A-Za-z][\w-]*)/g)) assert.match(m[1], /^ts-live(?:$|[-_])/, `${rule.selector}: .${m[1]} is the live stop’s`); // ACCTYPE-01 (2026-12-08): every selector, the live stop's alone — the total's margin rule, which named two of the port's classes behind the page's own, went // BLOG-LIVE-01b (2026-12-06): the total's margin rule names two of the port's classes behind the page's own — every other selector, the live stop's alone
    assert.ok(!rule.selector.includes('[') && !rule.selector.includes('#'), `${rule.selector}: no attribute selector, no id`);
  }
  assert.doesNotMatch(block, /\.ts-post\b|\.ts-post[-_]/, 'it names no class of the port'); assert.equal(count(block, `${TOTAL_MARGIN} {`), 0, 'the total’s margin rule is gone'); // ACCTYPE-01 (2026-12-08): the block whole, and the rule gone — the one rule set aside, held once, until then // BLOG-LIVE-01b (2026-12-06): the one rule set aside, held once; the whole block named none until then
  assert.doesNotMatch(block, /#[0-9a-fA-F]{3,8}\b/, 'no hex typed');
  assert.doesNotMatch(block, /rgba?\(\s*[\d.]/, 'no rgb value typed: its one rgb() reads a token');
  assert.equal(count(block, 'rgb('), 15); // BLOG-01 (2026-12-20): fifteen — a bubble's and a card's white, and the under and over chips' green and red, three each, each rgb() reading the token as :root holds it; seven until then // DAYCAL-01 (2026-12-19): seven — the bars' two veils, each the page's white laid twice in one image, each rgb() reading the token as :root holds it; three until then // DAYS-03 (2026-12-07): three — the state chip's white left with the cards; four until then // SUMMARY-02 (2026-12-06): four — the owner's panel's box and its filled button wear the same three-number white, and its refusal words the red, each read as :root holds it; one, the mock's own white, until then
  assert.ok(block.includes('background-color: rgb(var(--ts-fs-white));'), 'the panel box’s white: the token is three numbers, as :root holds it'); // DAYS-03 (2026-12-07): the white the state chip wore — 'the mock’s own white' — left with the cards; the panel's box wears it still
  assert.deepEqual([...block.matchAll(/(^|[\s;{])(--[\w-]+)\s*:/gm)].map((m) => m[2]), ['--ts-live-hours'], 'the block declares one custom property, its own — the hours’ column’s width, on the bars’ list — and no token of :root'); // DAYCAL-01 (2026-12-19): one — --ts-live-hours, read by the list's columns (set on the list itself), by an hour line's rule and by its label; assert.doesNotMatch(block, /(^|[\s;{])--[\w-]+\s*:/m, 'the block declares no custom property') until then
  assert.doesNotMatch(block, /!important|url\(/, 'no !important, no file'); const veil = (alpha: string): string => `linear-gradient(rgb(var(--ts-fs-white) / ${alpha}), rgb(var(--ts-fs-white) / ${alpha}))`; assert.deepEqual([...block.matchAll(/([\w-]+): ([^;{}]*gradient\([^;{}]*);/g)].map((m) => [m[1], m[2]]), [['background-image', veil('0.85')], ['background-image', veil('0.93')]], 'its one kind of gradient: one colour laid as an image — the bars’ veil, the page’s white, the same at both ends, so nothing fades'); assert.equal(count(block, 'gradient('), 2); // DAYCAL-01 (2026-12-19): a bar's tint is its ink's own background colour under a veil of the page's white, and a veil over a colour can only be an image — a bar's at 0.85, a mark's at 0.93; /!important|gradient\(|url\(/, 'no !important, no gradient, no file', until then
  // every token it reads is one :root already holds
  const css = code(GLOBALS);
  const rootAt = css.indexOf(':root {');
  const root = css.slice(rootAt, css.indexOf('\n}', rootAt));
  const read = [...new Set([...block.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]))].sort();
  assert.deepEqual(read, ['--font-mono', '--ts-fs-chip-line', '--ts-fs-gold-text', '--ts-fs-ink', '--ts-fs-ink-muted', '--ts-fs-ink-soft', '--ts-fs-rule', '--ts-fs-white', '--ts-green', '--ts-hero-violet-2', '--ts-hero-violet-3', '--ts-hero-violet-4', '--ts-live-hours', '--ts-ps-wash', '--ts-red']); // BLOG-01 (2026-12-20): and --ts-green — the under chip's, as the over chip's is --ts-red — :root's once // DAYCAL-01 (2026-12-19): and --ts-live-hours — the block's own property, declared in it once and not in :root (held on the next line) // ACCTYPE-01 (2026-12-08): and --ts-fs-gold-text (a ledger budget) and --ts-hero-violet-4 (a ledger TYPE), each :root's once // DAYS-03 (2026-12-07): --ts-fs-button-line (the went state), --ts-fs-gold-text (the budget) and --ts-hero-violet-4 (the name) were the row cards' alone, and left with them // SUMMARY-02 (2026-12-06): and --ts-red, the panel's refusal words — a token :root holds once
  for (const token of read.filter((name) => name !== '--font-mono' && name !== '--ts-live-hours')) assert.equal([...root.matchAll(new RegExp(`(^|[\\s;{])${token}\\s*:`, 'gm'))].length, 1, `${token} is declared in :root, once`); assert.deepEqual([count(block, '--ts-live-hours:'), count(css, '--ts-live-hours:'), root.includes('--ts-live-hours')], [1, 1, false], 'the hours’ column’s width: declared once in the whole sheet, in this block, and never in :root'); // DAYCAL-01 (2026-12-19): the block's own property is set aside from :root's tokens and held on its own; read.filter((name) => name !== '--font-mono') alone until then
  assert.match(root, /(^|[\s;{])--ts-fs-white:\s*255 255 255;/m, 'the white is three numbers there');
  const port = css.slice(css.indexOf('.ts-post {'), css.indexOf('.ts-about {'));
  assert.ok(port.includes('var(--font-mono)') && !root.includes('--font-mono'), 'the mono face is the site’s own variable (src/app/layout.tsx), read as the port reads it');
  // its seat
  const at = css.indexOf(LIVE_OPEN);
  assert.match(css.slice(css.lastIndexOf('[data-ledger]', at), at), /^\[data-ledger\] div:has\(> \[data-ledger-table\]\)::-webkit-scrollbar-corner \{[^{}]*\}\s*$/, 'directly under the sheet box’s last rule (BOX-01): comments between and nothing else');
  assert.ok(at < css.indexOf('\nbody {') && css.indexOf('\nbody {') < css.indexOf('.ts-post {'), 'among the base rules: above body, and so above the trip post’s port');
  assert.match(block.slice(block.lastIndexOf('@media')), /^@media \(prefers-reduced-motion: reduce\) \{\s*\.ts-live \.ts-live-events__bubble \{[^{}]*\}\s*\}\s*$/, 'its last rule directly above body’s: comments between and nothing else'); // BLOG-01 (2026-12-20): a bubble's, for a reader who asks for less motion — the pick link's (\.ts-live \.ts-live-pick__link) until then
  assert.doesNotMatch(css.slice(0, at) + css.slice(css.indexOf('\nbody {', at)), /\.ts-live/, 'no rule outside the block names one of its classes');
  // the rules that begin at the page's root class: the five that answer an element that wears a class of the port too, and FOCUS-01's five (2026-12-06), which all begin there — one of them on a paragraph that wears the port's text class — SUMMARY-02 (2026-12-06): the owner's panel's thirteen in FOCUS-01's place, which all begin there and answer no element of the port // BLOG-LIVE-01b (2026-12-06): five — the total's margin (on the port's total) and a share row's spent line (on a span that wears the port's sum class too) join; three until then
  assert.deepEqual(rules.filter((rule) => rule.selector.startsWith('.ts-live ')).map((rule) => `${rule.media}|${rule.selector}`), ['|.ts-live .ts-live-split__spent', '|.ts-live .ts-live-summary', '|.ts-live .ts-live-summary__note', '|.ts-live .ts-live-summary__row', '|.ts-live .ts-live-summary__label', '|.ts-live .ts-live-summary__sums', '|.ts-live .ts-live-summary__state', '|.ts-live .ts-live-summary__box', '|.ts-live .ts-live-summary__box--text', '|.ts-live .ts-live-summary__buttons', '|.ts-live .ts-live-summary__button', '|.ts-live .ts-live-summary__button--primary', '|.ts-live .ts-live-summary__button:disabled', '|.ts-live .ts-live-summary__said', '|.ts-live .ts-live-events', '|.ts-live .ts-live-events__bubbles', '|.ts-live .ts-live-events__bubble', '|.ts-live .ts-live-events__bubble--on', '|.ts-live .ts-live-events__count', '|.ts-live .ts-live-events__row', '|.ts-live .ts-live-events__head', '|.ts-live .ts-live-events__account', '|.ts-live .ts-live-events__kind', '|.ts-live .ts-live-events__said', '|.ts-live .ts-live-events__rail', '|.ts-live .ts-live-events__cards', '|.ts-live .ts-live-events__card', '|.ts-live .ts-live-events__band', '|.ts-live .ts-live-events__band--plain', '|.ts-live .ts-live-events__name', '|.ts-live .ts-live-events__name::after', '|.ts-live .ts-live-events__stars', '|.ts-live .ts-live-events__line', '@media (hover: none)|.ts-live .ts-live-events__step', '|.ts-live .ts-live-read', '|.ts-live .ts-live-words', '|.ts-live .ts-live-words__item', '|.ts-live .ts-live-words__item:first-child', '|.ts-live .ts-live-words__head', '|.ts-live .ts-live-words__name', '|.ts-live .ts-live-words__when, .ts-live .ts-live-words__state', '|.ts-live .ts-live-words__label', '|.ts-live .ts-live-words__text', '|.ts-live .ts-live-bars', '|.ts-live .ts-live-bars__hour', '|.ts-live .ts-live-bars__hour::after', '|.ts-live .ts-live-bars__hour span', '|.ts-live .ts-live-bars .ts-live-bars__bar', '|.ts-live .ts-live-bars .ts-live-bars__bar--top', '|.ts-live .ts-live-bars .ts-live-bars__bar--mark', '|.ts-live .ts-live-bars .ts-live-words__label', '|.ts-live .ts-live-key__account', '|.ts-live .ts-live-events__money', '|.ts-live .ts-live-events__chip', '|.ts-live .ts-live-events__chip--under', '|.ts-live .ts-live-events__chip--over', '|.ts-live .ts-live-events__chip--even', '|.ts-live .ts-live-events__map', '|.ts-live .ts-live-events__headline', '|.ts-live .ts-live-events__total', '|.ts-live .ts-live-events__tag', '|.ts-live .ts-live-ledger__row', '|.ts-live .ts-live-ledger__row--head', '|.ts-live .ts-live-ledger__col', '|.ts-live .ts-live-ledger__col--budget', '|.ts-live .ts-live-ledger__label', '|.ts-live .ts-live-ledger__label--first', '|.ts-live .ts-live-ledger__type', '|.ts-live .ts-live-ledger__amount', '|.ts-live .ts-live-ledger__amount--budget', '|.ts-live .ts-live-ledger__amount--actual', '|.ts-live .ts-live-ledger__amount--none', '|.ts-live .ts-live-ledger__row--whole', '|.ts-live .ts-live-ledger__row--whole .ts-live-ledger__type', '|.ts-live .ts-live-split__row', '|.ts-live .ts-live-split__dot', '|.ts-live .ts-live-split__sum', '@media (hover: hover)|.ts-live .ts-live-events__bubble:hover', '@media (hover: hover)|.ts-live .ts-live-events__map:hover', '@media (prefers-reduced-motion: reduce)|.ts-live .ts-live-events__bubble']); // BLOG-02 (2026-12-20): and the events' three more — its head, its total and a card's tag — which begin there too, after the map link's // BLOG-01 (2026-12-20): the events' twenty-nine, which all begin there, each in its place — twenty after the panel's, the steps hidden where nothing hovers among them (the pick link's alone until then; the pick's own, .ts-live-pick, a class alone), six after the key's account (the picks' account until then) and, in the last media blocks, a bubble's hover, a map link's and a bubble's reduced motion (the pick link's two until then) // DAYCAL-01 (2026-12-19): eight of the bars' nine, which begin there, after a day's items' — the ninth, the plain ink (.ts-live-bars__ink--plain), is a class alone, as the port's inks are // ACCTYPE-01 (2026-12-08): the eighteen new rules, which all begin there, after a day's items'; the total's margin, first, went // MYWORDS-01 (2026-12-08): a day's items' eight, which all begin there, after the count // BLOG-LIVE-01b (2026-12-06): the two new rules, in place after the said label's; the chips', the pick link's and the read's alone until then // FOCUS-01 (2026-12-06): the two cards' five, after the spent line's // DAYS-03 (2026-12-07): the chips' row, first until then, left with the cards
  const said = comments(GLOBALS);
  assert.ok(said.includes('BLOG-LIVE-01 (Alex, 2026-12-04): A LIVE STOP\'S PAGE'), 'its header, dated');
  assert.ok(said.includes('Its seat: among the base rules, above body, beside BOX-01\'s'), 'which says its seat');
});
