/**
 * DAYCOST-01 (2026-12-07) — A STAY, A BIKE OR A FLIGHT COUNTS ON THE DAY IT HAPPENS. A cost row happens on ONE day of its stop: a flight on
 * the day it lands, a stay, ground transport and any other on the day it starts (src/lib/liveStops.ts liveDayItemsOf). On that day the page
 * draws its chip under the page's own cost word, once it went with a vendor, in clock order with the day's own (src/components/trip/
 * LiveStopView.tsx); and Write hands Claude its went, why, how it went and what got done with that day (src/lib/stopDays.ts daysEntriesOf),
 * so a day recorded only through one counts as recorded. Its notes and its what are drawn nowhere. Made-up everything, built with the
 * suite's live stop fixture (liveStopFixture.ts).
 *
 *   I · THE DAY'S ITEMS   each cost row on its one day; a row outside the stop's days on none; the rows of a day with none as they were;
 *                         the clock order — no clock first, a cost row first on an equal clock.
 *   C · THE CHIPS         the page: a stay, a rental and a dinner in clock order; planned, skipped or vendorless gives none; no notes or what.
 *   E · THE ENTRIES       a cost row's when word for word and its four fields; a planned one adds nothing; a day recorded through one alone
 *                         is listed and asked until published; the message holds them in the day's order.
 *   R · THE ROUTE         its GET's recorded days and its POST's entries read daysEntriesOf as they did.
 *   B · WHAT STAYS        liveStops.ts's first 588 lines, entryOfRow, the two routes, the day card, the two journals and the styles: main's.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments, rejoin } from '../sourceText';
import { liveDayItemsOf, type LiveStop, type LiveStopsAnswer } from '../liveStops';
import { liveCostName, liveStopsAround } from '../liveStopWords';
import { daysAskOf, daysEntriesOf, daysUserMessage, type DayEntries } from '../stopDays';
import { SKIPPED_WORD } from '../operations/stopRecord'; import { PLANNED_WORD } from '../operations/ledger'; // SHOWALL-01 (2026-12-09): and the planned word, an item not recorded // MYWORDS-01 (2026-12-08): a skipped item's state — PublishedDays, the view's `journal`, until then
import { TYPED, liveOf, onlyStop, type Plan } from './liveStopFixture';
import LiveStopView from '@/components/trip/LiveStopView';

/** The views' JSX compiles to React.createElement: React in scope, as days03.test.ts puts it. */
Object.assign(globalThis, { React });

const READER = 'src/lib/liveStops.ts';
const VIEW = 'src/components/trip/LiveStopView.tsx';
const WORDS = 'src/lib/stopDays.ts';
const ROUTE = 'src/app/api/operations/stop-days/route.ts';

const count = (text: string, needle: string): number => text.split(needle).length - 1;
const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
const whole = (file: string): string => rejoin(code(file), comments(file));
const filesUnder = (dir: string): string[] => readdirSync(resolve(process.cwd(), dir)).flatMap((name) => {
  const path = join(dir, name);
  return statSync(resolve(process.cwd(), path)).isDirectory() ? filesUnder(path) : [path];
});

// ── THE MADE-UP STOP ─────────────────────────────────────────────────────────
// Port Lark, 2027-03-04 → 2027-03-13, read on 2027-03-10. The 4th: a night flight in that left on the 3rd lands at 2am, the stay starts at
// 2pm, a bike is picked up at 4:30pm, dinner at 7pm — all went. The 5th: an island hop with no hour, a ferry and a brunch both at 10am, a
// scooter skipped, a bus pass that went with no vendor, an all-day tip jar. The 6th: a swim and a reading, no cost row. The 7th: a boat tour
// that went — and a market not recorded: the day's one entry is a cost row's. The 11th: a kayak tour and a supper, still planned. A coast
// train on the 3rd and an airport taxi on the 13th: cost rows of the stop on no day of it.

const D1 = '2027-03-04';
const D2 = '2027-03-05';
const D3 = '2027-03-06';
const D4 = '2027-03-07';
const D5 = '2027-03-11';
const LAST = '2027-03-12';
const CHECK_OUT = '2027-03-13';
const TODAY = '2027-03-10';

const FLIGHT_IN: Plan = { id: 'night-flight', kind: 'Night flight', account: '9100', day: '2027-03-03', start: '20:00', minutes: 360, dollars: 300, covers: [D1, CHECK_OUT], vendor: { name: 'Lowland Air', why: 'the one night flight' }, record: { outcome: 'done', cents: 29000, notes: 'Slept through the dark', what: 'Read the ferry guide' } };
const SEA_ROOM: Plan = { id: 'sea-room', kind: 'Sea room', account: '9200', day: D1, endDay: LAST, start: '14:00', minutes: null, dollars: 400, covers: [D1, CHECK_OUT], vendor: { name: 'Driftwood Inn', why: 'a room over the dunes' }, record: { outcome: 'done', cents: 39000, notes: 'Gulls at the window all night', what: 'Unpacked the maps' } };
const BIKE: Plan = { id: 'bike-hire', kind: 'Bike hire', account: '9600', day: D1, start: '16:30', minutes: 30, dollars: 45, covers: [D1, D4], vendor: { name: 'Spoke Shed', why: 'the closest bikes to the pier' }, record: { outcome: 'done', cents: 4500, note: 'Step-through bike', notes: 'One gear stuck', what: 'Rode to the lighthouse' } };
const DINNER: Plan = { id: 'dinner-1', kind: 'Dinner', account: '9500', day: D1, start: '19:00', minutes: 90, dollars: 20, vendor: { name: 'Kelp Kitchen', why: 'grilled fish by the water' }, record: { outcome: 'done', cents: 2200, notes: 'Too much lemon', what: 'Wrote the day down' } };
const HOP: Plan = { id: 'island-hop', kind: 'Island hop', account: '9100', day: D2, start: '07:00', minutes: null, dollars: 80, vendor: { name: 'Puffin Air' }, record: { outcome: 'done' } };
const FERRY: Plan = { id: 'ferry-2', kind: 'Ferry', account: '9600', day: D2, start: '10:00', minutes: 45, dollars: 9, vendor: { name: 'Gull Ferries' }, record: { outcome: 'done', notes: 'A rough crossing' } };
const BRUNCH: Plan = { id: 'brunch-2', kind: 'Brunch', account: '9500', day: D2, start: '10:00', minutes: 60, dollars: 12, vendor: { name: 'Salt Cafe' }, record: { outcome: 'done' } };
const SCOOTER: Plan = { id: 'scooter-2', kind: 'Scooter', account: '9600', day: D2, start: '12:00', minutes: 120, dollars: 30, vendor: { name: 'Zip Rentals' }, record: { outcome: 'skipped', notes: 'Rained all noon' } };
const BUS: Plan = { id: 'bus-2', kind: 'Bus pass', account: '9600', day: D2, start: '13:00', minutes: 30, dollars: 3, record: { outcome: 'done' } };
const TIP_JAR: Plan = { id: 'tips-2', kind: 'Tip Jar', account: '9960', day: D2, start: null, minutes: null, dollars: 2 };
const SWIM: Plan = { id: 'swim-3', kind: 'Swim', account: '9960', day: D3, start: '07:00', minutes: 60, dollars: 5, vendor: { name: 'Cove Club' }, record: { outcome: 'done' } };
const READING: Plan = { id: 'reading-3', kind: 'Reading', account: '9960', day: D3, start: '09:00', minutes: 60, dollars: null, record: { outcome: 'done' } };
// ACCTYPE-01 (2026-12-08): BOAT's and KAYAK's COVERS TO widened by a day each — [D4, '2027-03-09'] and [D5, CHECK_OUT]; [D4, '2027-03-08'] and [D5, LAST] until then. An activity booked for its own day alone is a day row now, a place on its day (src/lib/liveStops.ts handOver's inDay), and this file tests a booked activity: booked for two days, each stays one — a cost row, its role 'other'
const BOAT: Plan = { id: 'boat-tour', kind: 'Boat tour', account: '9960', day: D4, start: '09:00', minutes: 120, dollars: 55, covers: [D4, '2027-03-09'], vendor: { name: 'Seal Boats', why: 'the only boat out to the seals' }, record: { outcome: 'done', note: 'Two hours out to the seal rocks', notes: 'Seals on every rock', what: 'Counted forty seals' } };
const MARKET: Plan = { id: 'market-4', kind: 'Market', account: '9500', day: D4, start: '12:00', minutes: 60, dollars: 8 };
const KAYAK: Plan = { id: 'kayak-tour', kind: 'Kayak tour', account: '9960', day: D5, start: '09:00', minutes: 180, dollars: 70, covers: [D5, CHECK_OUT], vendor: { name: 'Paddle Hut', why: 'calm water in the bay' } };
const SUPPER: Plan = { id: 'supper-5', kind: 'Supper', account: '9500', day: D5, start: '19:00', minutes: 90, dollars: 18, vendor: { name: 'Tin Roof Bar' } };
const RAIL: Plan = { id: 'coast-rail', kind: 'Coast train', account: '9600', day: '2027-03-03', start: '08:00', minutes: 240, dollars: 40, covers: ['2027-03-03', D2], vendor: { name: 'Coast Rail' }, record: { outcome: 'done', notes: 'Window seat the whole way' } };
const TAXI: Plan = { id: 'airport-taxi', kind: 'Airport taxi', account: '9600', day: CHECK_OUT, start: '10:00', minutes: 40, dollars: 25, vendor: { name: 'Kerb Cabs' } };
const PLANS: readonly Plan[] = [TAXI, SUPPER, KAYAK, MARKET, BOAT, READING, SWIM, TIP_JAR, BUS, SCOOTER, BRUNCH, FERRY, HOP, DINNER, BIKE, SEA_ROOM, RAIL, FLIGHT_IN];
/** Every cost row's notes and what — handed by the rows; MYWORDS-01 (2026-12-08): drawn on their day, the coast train's on no day of the stop — drawn nowhere until then. */
const COST_SAID = ['Slept through the dark', 'Read the ferry guide', 'Gulls at the window all night', 'Unpacked the maps', 'One gear stuck', 'Rode to the lighthouse', 'A rough crossing', 'Rained all noon', 'Seals on every rock', 'Counted forty seals', 'Window seat the whole way'];

const LIVED = liveOf(PLANS, TODAY);
/** The same stop coming up: read before it starts, nothing recorded — every row planned. */
const COMING = liveOf(PLANS.map((plan) => ({ ...plan, record: undefined })), '2027-03-01');
const stopOf = async (answer: Promise<LiveStopsAnswer>): Promise<LiveStop> => onlyStop(await answer);

// ── THE PAGE AS THE TESTS READ IT ────────────────────────────────────────────

const pageOf = (answer: LiveStopsAnswer): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null })); // PASTLIVE-01 (2026-12-08): the view's required `own` — a typed stop's own parts; none here // MYWORDS-01 (2026-12-08): no `journal` — NOTHING, two empty lists, until then
/** An element of the markup, whole: from its opening tag to the close that answers it — as days03.test.ts reads one. */
const elementAt = (html: string, open: string): string => {
  const at = html.indexOf(open);
  assert.ok(at > -1, `found: ${open}`);
  const tag = /^<([a-z]+)/.exec(open)?.[1] ?? assert.fail('a tag');
  const re = new RegExp(`<${tag}[\\s>]|</${tag}>`, 'g');
  re.lastIndex = at;
  let depth = 0;
  for (let m = re.exec(html); m !== null; m = re.exec(html)) {
    depth += m[0].startsWith('</') ? -1 : 1;
    if (depth === 0) return html.slice(at, m.index + m[0].length);
  }
  return assert.fail(`no close for ${open}`);
};
/** A day of the journal, whole. */
const entryIn = (page: string, date: string): string => elementAt(page, `<div class="ts-post-entry" data-live-day="${date}"`);
/** MYWORDS-01 (2026-12-08): a day's items as drawn — each its kind, its name, its clock and its state, null where none is drawn — in the page's order. Its chips, chipsOn (each its kind and its value), until then. DAYCAL-01 (2026-12-19): an item is a bar on its day's hours — its <li> wears the bar's class, its shape's and its ink's after the words' own, and its rows and columns inline; /<li class="ts-live-words__item" data-live-word="true">…/ until then. */
const itemsOn = (page: string, date: string): (string | null)[][] => [...entryIn(page, date).matchAll(/<li class="ts-live-words__item ts-live-bars__bar[^"]*" data-live-word="true" style="[^"]*"><p class="ts-live-words__head"><span class="ts-post-chip__kind">([^<]*)<\/span><span class="ts-live-words__name">([^<]*)<\/span>(?:<span class="ts-live-words__when">([^<]*)<\/span>)?(?:<span class="ts-live-words__state">([^<]*)<\/span>)?<\/p>/g)].map((m) => [m[1], m[2], m[3] ?? null, m[4] ?? null]);
/** Where a row stands among the stop's days' items: each day it is on, its role ('day' for a day row) and its clock. */
const itemsOf = (stop: LiveStop, kind: string): (string | null)[][] => stop.days.flatMap((day) => liveDayItemsOf(stop, day).filter((item) => item.row.kind === kind).map((item) => [day.date, item.cost === null ? 'day' : item.cost.role, item.clock]));
const dayOf = (stop: LiveStop, date: string) => stop.days.find((day) => day.date === date) ?? assert.fail(`${date}: a day of the stop`);

// ── I · THE DAY'S ITEMS ──────────────────────────────────────────────────────

test('I1 a stay and a ground rental on the day each starts alone — never the days they cover, nor the stay’s last day; a flight in on the day it lands, at the hour it lands', async () => {
  const stop = await stopOf(LIVED);
  const row = (kind: string) => stop.costs.find((cost) => cost.row.kind === kind)?.row ?? assert.fail(kind);
  assert.deepEqual([row('Sea room').day, row('Sea room').endDay, row('Sea room').covers], [D1, LAST, { from: D1, to: CHECK_OUT, days: 9 }], 'the stay: from the 4th, its last day the 12th');
  assert.deepEqual([row('Bike hire').day, row('Bike hire').covers], [D1, { from: D1, to: D4, days: 3 }], 'the bike: the 4th, three days');
  assert.deepEqual([row('Night flight').day, row('Night flight').start, row('Night flight').endDay, row('Night flight').end], ['2027-03-03', '20:00', D1, '02:00'], 'the flight in: left the 3rd at 8pm, landed the 4th at 2am');
  assert.deepEqual(itemsOf(stop, 'Sea room'), [[D1, 'stay', '14:00']], 'the stay: on the day it starts, its clock its start');
  assert.deepEqual(itemsOf(stop, 'Bike hire'), [[D1, 'ground', '16:30']], 'the bike: on the day it is picked up alone');
  assert.deepEqual(itemsOf(stop, 'Night flight'), [[D1, 'flight', '02:00']], 'the flight in: on the day it lands, its clock its end');
  assert.deepEqual(itemsOf(stop, 'Boat tour'), [[D4, 'other', '09:00']], 'any other cost row: on the day it starts');
});

test('I2 a cost row whose day is no day of the stop is on none — a coast train on the 3rd, an airport taxi on the 13th, the day he leaves', async () => {
  const stop = await stopOf(LIVED);
  assert.deepEqual([stop.days[0].date, stop.days[stop.days.length - 1].date, stop.days.length], [D1, LAST, 9], 'the stop’s days: the 4th to the 12th');
  for (const kind of ['Coast train', 'Airport taxi']) {
    const cost = stop.costs.find((c) => c.row.kind === kind) ?? assert.fail(`${kind}: a cost row of the stop`);
    assert.ok(!stop.days.some((day) => day.date === cost.row.day), `${kind}: its day ${cost.row.day} is no day of the stop`);
    assert.deepEqual(itemsOf(stop, kind), [], `${kind}: on no day`);
  }
});

test('I3 a day with no cost row gives its rows as they were — each its cost null and its clock its start', async () => {
  const stop = await stopOf(LIVED);
  const day = dayOf(stop, D3);
  assert.deepEqual(day.rows.map((row) => row.kind), ['Swim', 'Reading']);
  assert.deepEqual(liveDayItemsOf(stop, day), day.rows.map((row) => ({ row, cost: null, clock: row.start })));
});

test('I4 the clock order, as text: no clock first; on an equal clock a cost row before a day row; an all-day word after every clock', async () => {
  const stop = await stopOf(LIVED);
  const items = liveDayItemsOf(stop, dayOf(stop, D2));
  assert.deepEqual(items.map((item) => [item.row.kind, item.cost === null ? 'day' : item.cost.role, item.clock]), [
    ['Island hop', 'flight', null],
    ['Ferry', 'ground', '10:00'],
    ['Brunch', 'day', '10:00'],
    ['Scooter', 'ground', '12:00'],
    ['Bus pass', 'ground', '13:00'],
    ['Tip Jar', 'day', 'all day'],
  ]);
  for (const item of items) if (item.cost !== null) assert.equal(item.cost.row, item.row, `${item.row.kind}: a cost row's item holds its own row`);
});

test('I5 liveDayItemsOf is appended at the end of liveStops.ts — ACCTYPE-01 (2026-12-08): the file above LiveStop is main’s, byte for byte but for the three lines it re-said in place (MYTIME-01 (2026-12-08): and the six it re-said; PASTLIVE-01 (2026-12-08): and the seven it re-said), and the items block at its end is main’s; its first 588 lines were main’s, but for MYWORDS-01’s words in place (2026-12-08), until then — and only the items and the entries ask it (MYWORDS-01: the items; the chips until then): the reader and the loader never do, so a stop’s answer does not change (HOST-04, 2026-12-18: liveJoinsOf, set on a blank line of the items block, asks it at render too — liveStopsOf and the loader still never do)', () => {
  const lines = whole(READER).split('\n');
  // ACCTYPE-01 (2026-12-08): the reader gained its order, its three shapes, its grouping and its three figures below LiveStop (:179), and lost livePartCategories — so main's first 588 lines ([33099, 'ef384ed079f8da7b2d4a0825d7ba5168b2fcbe931983a10d6ca341e65fbfaf85'], with MYWORDS-01's words, 5cd8201c) are not its first 588 now. What stands: the 178 lines above LiveStop, but for :22, :109 and :175, re-said in place; and the items block, from its section line to the end
  const head = `${lines.slice(0, 178).filter((_, i) => ![1, 6, 9, 10, 11, 12, 14, 15, 17, 19, 21, 32, 43, 44, 47, 48, 61, 62, 79, 80, 108, 109, 166, 170, 172, 174, 175].includes(i)).join('\n')}\n`; // HOST-04 (2026-12-18): and :18, :33, :62–:63, :80–:81 and :110, re-said or joined in place — without 17, 32, 61, 62, 79, 80 and 109 until then // SHOWALL-01 (2026-12-09): and :7, :44–:45 and :48–:49, re-said in place (:109 among the three already) — without 6, 43, 44, 47 and 48 until then // PASTLIVE-01 (2026-12-08): and :2, :10–:13, :15 and :16, re-said in place — [19, 21, 108, 166, 170, 172, 174, 175] until then · MYTIME-01 (2026-12-08): and :20, :167, :171, :173, :175 and :176, re-said in place — [21, 108, 174] until then
  assert.deepEqual([head.length, sha256(head)], [6974, '787187e99717a95b6d9a0cb65462b95ebcf2e2b8192830f8566e4280c5fcb573'], 'main’s 178 lines above LiveStop (5cd8201c), but for the three re-said in place, MYTIME-01’s six, PASTLIVE-01’s seven, SHOWALL-01’s five and HOST-04’s seven'); // HOST-04 (2026-12-18): [7733, '3c137ac9369dec485f0de408640b18ce70e39e0554ae337b65c8d409e1fdaf81'], HOST-04's seven held, until then — the new value is what main's own file answers with the same seven set aside // SHOWALL-01 (2026-12-09): [8121, '1ff5a60da1157fc4e3c3b641a1ff9d4100cde113f9061f73dca6674c92bf7535'], SHOWALL-01's five held, until then // PASTLIVE-01 (2026-12-08): [8994, '98d8e98361a9cf7559c13505bcdff2a02473d6b790d5686b486ace6b8c7bfd8c'], PASTLIVE-01's seven held, until then // MYTIME-01 (2026-12-08): [9594, 'b0508bd61f2225d52149c9cc58d1ea01cd63ed60accd5d97f41fe72a2cd2515e'], the three set aside, until then
  const items = whole(READER).slice(whole(READER).indexOf("// ── A DAY'S ITEMS")).split('\n').map((line) => (line.includes('export function liveJoinsOf(') ? '' : line)).join('\n'); // HOST-04 (2026-12-18): liveJoinsOf is set on the one blank line that stood before liveDayItemsOf's note — put back blank, the block is main's, to the byte; the slice alone until then
  assert.deepEqual([items.length, sha256(items)], [2228, 'b33ec30a7be4872428a65b52ce42d2ec8e49499ac061d517f41543b5af7c6aee'], 'and the items block, at its end, as main held it'); // MYWORDS-01 (2026-12-08): the header (:18), the notes doc (:102), liveJournalOpenDay's doc (:420–:422) and its parameter, `recorded` (:424, :426), re-said in place, no line moved — [32722, '0564659af8fe7e86bb85193393c1e0a333b73672ddd2bbe46d1bbb18874195fd'] until then
  assert.match(lines.slice(lines.indexOf("// ── A DAY'S ITEMS ───────────────────────────────────────────────────────────────────────────────────────────────")).join('\n'), /export interface LiveDayItem \{\n {2}row: LiveStopRow;\n {2}cost: LiveStopCost \| null;\n {2}clock: string \| null;\n\}/);
  assert.match(code(READER), /export function liveDayItemsOf\(stop: Pick<LiveStop, 'costs'>, day: LiveStopDay\): LiveDayItem\[\] \{/);
  assert.equal(count(code(READER), 'liveDayItemsOf('), 2, 'the reader defines it, and liveJoinsOf alone calls it'); assert.equal(count(code(READER).split('\n').filter((line) => line.includes('export function liveJoinsOf(')).join('\n'), 'liveDayItemsOf('), 1, 'the one call stands in liveJoinsOf — asked at render, as it is'); // HOST-04 (2026-12-18): the stop's joins ask it; liveStopsOf and the loader never do — 1, 'the reader defines it and never calls it', until then
  const callers = filesUnder('src').filter((file) => /\.(ts|tsx)$/.test(file) && !file.startsWith('src/lib/__tests__/') && file !== READER && code(file).includes('liveDayItemsOf('));
  assert.deepEqual(callers.sort(), [VIEW, WORDS].sort(), 'the page’s chips and the days’ entries');
});

// ── C · THE CHIPS ────────────────────────────────────────────────────────────

test('C1 a day with a flight in, a stay, a rental and a dinner, all went: each an item in its own words — its TYPE, never the page’s cost word, its vendor and its clock — in clock order; a row not recorded beside them an item too, planned (SHOWALL-01, 2026-12-09) (MYWORDS-01, 2026-12-08; FLIGHT IN, STAY, GROUND TRANSPORT and DINNER chips, each with its vendor, the cost words the page’s own, until then)', async () => {
  const answer = await LIVED;
  const stop = onlyStop(answer);
  const page = pageOf(answer);
  assert.deepEqual(itemsOn(page, D1), [['Night flight', 'Lowland Air', '2am', null], ['Sea room', 'Driftwood Inn', '2pm', null], ['Bike hire', 'Spoke Shed', '4:30–5pm', null], ['Dinner', 'Kelp Kitchen', '7–8:30pm', null]], 'the 4th: the flight by its landing'); // DAYCAL-01 (2026-12-19): an exact extent says both its clocks — the bike, picked up and back on its own day, 4:30–5pm, and the dinner 7–8:30pm; the flight (a mark where it lands) and the stay (a mark where it starts: it ends on a later day) say one clock, as they did; '4:30pm' and '7pm' until then // MYWORDS-01 (2026-12-08): chipsOn(page, D1) → [['Flight in', 'Lowland Air'], ['Stay', 'Driftwood Inn'], ['Ground transport', 'Spoke Shed'], ['Dinner', 'Kelp Kitchen']] until then
  assert.deepEqual(itemsOn(page, D2), [['Island hop', 'Puffin Air', null, null], ['Ferry', 'Gull Ferries', '10–10:45am', null], ['Brunch', 'Salt Cafe', '10–11am', null], ['Scooter', 'Zip Rentals', '12–2pm', SKIPPED_WORD], ['Bus pass', 'Bus pass', '1–1:30pm', null], ['Tip Jar', 'Tip Jar', 'all day', PLANNED_WORD]], 'the 5th: the hop with no hour first, the ferry before the brunch at the same hour; the skipped scooter and the bus pass with no vendor are items too; the tip jar, a charge with no record, all day and planned'); // DAYCAL-01 (2026-12-19): the four with both clocks say both; the hop, with no landing hour, and the tip jar, all day, stand on top and say what they said; '10am', '10am', '12pm' and '1pm' until then // SHOWALL-01 (2026-12-09): and the tip jar, none until then // MYWORDS-01 (2026-12-08): [['Flight in', 'Puffin Air'], ['Ground transport', 'Gull Ferries'], ['Brunch', 'Salt Cafe']] until then
  assert.deepEqual(itemsOn(page, D3), [['Swim', 'Cove Club', '7–8am', null], ['Reading', 'Reading', '9–10am', null]], 'the 6th: its rows’ alone — the reading, with no vendor, by its label'); // DAYCAL-01 (2026-12-19): both clocks; '7am' and '9am' until then // MYWORDS-01 (2026-12-08): [['Swim', 'Cove Club']] until then
  assert.deepEqual(itemsOn(page, D4), [['Boat tour', 'Seal Boats', '9–11am', null], ['Market', 'Market', '12–1pm', PLANNED_WORD]], 'the 7th: any other cost row by its TYPE; the market not recorded, an item planned'); // DAYCAL-01 (2026-12-19): both clocks — the boat tour, a booking that starts and ends on its own day, a bar like any row; '9am' and '12pm' until then // SHOWALL-01 (2026-12-09): [['Boat tour', 'Seal Boats', '9am', null]], '… the market not recorded is none', until then // MYWORDS-01 (2026-12-08): [['Boat tour', 'Seal Boats']], under its kind, until then
  const cost = (kind: string) => stop.costs.find((c) => c.row.kind === kind) ?? assert.fail(kind);
  assert.deepEqual(['Night flight', 'Sea room', 'Bike hire', 'Boat tour'].map((kind) => liveCostName(cost(kind))), ['Flight in', 'Stay', 'Ground transport', 'Boat tour'], 'the page’s own cost words — the costs section’s, never an item’s kind (MYWORDS-01, 2026-12-08)');
  assert.match(code('src/app/globals.css'), /\.ts-post-chip__kind \{[^}]*text-transform: uppercase;/, 'drawn in capitals by the page’s own rule');
});

test('C2 a cost row planned is an item, planned — on any day, and on a stop still coming up its planned stay and rental are items, planned (SHOWALL-01, 2026-12-09; no item until then); one skipped is an item with the skipped word, one with no vendor is named by its label (MYWORDS-01, 2026-12-08: planned, skipped or with no vendor gave no chip until then)', async () => {
  const page = pageOf(await LIVED);
  assert.deepEqual(itemsOn(page, D5), [['Kayak tour', 'Paddle Hut', '9am–12pm', PLANNED_WORD], ['Supper', 'Tin Roof Bar', '7–8:30pm', PLANNED_WORD]], 'the 11th: the kayak tour still planned, and the supper — each an item, planned'); // DAYCAL-01 (2026-12-19): both clocks; '9am' and '7pm' until then // SHOWALL-01 (2026-12-09): entryIn(page, D5).includes('ts-live-words') === false, 'the 11th: the kayak tour still planned — none', until then // MYWORDS-01 (2026-12-08): no item — 'ts-post-chip' until then
  assert.deepEqual(itemsOn(page, D2).filter(([kind]) => kind === 'Scooter'), [['Scooter', 'Zip Rentals', '12–2pm', SKIPPED_WORD]], 'the skipped scooter: an item, skipped'); // DAYCAL-01 (2026-12-19): both clocks; '12pm' until then // MYWORDS-01 (2026-12-08): entryIn(page, D2).includes('Zip Rentals') === false, 'the skipped scooter: none', until then
  assert.deepEqual(itemsOn(page, D2).filter(([kind]) => ['Ferry', 'Scooter', 'Bus pass'].includes(kind ?? '')).map(([kind, name]) => [kind, name]), [['Ferry', 'Gull Ferries'], ['Scooter', 'Zip Rentals'], ['Bus pass', 'Bus pass']], 'the 5th’s ground transport: the ferry, the skipped scooter and the bus pass that went with no vendor, by its label'); // MYWORDS-01 (2026-12-08): chipsOn(page, D2).filter(([kind]) => kind === 'Ground transport') → [['Ground transport', 'Gull Ferries']], the ferry alone, until then
  const coming = pageOf(await COMING);
  assert.deepEqual(onlyStop(await COMING).costs.filter((c) => ['Sea room', 'Bike hire'].includes(c.row.kind)).map((c) => [c.row.kind, c.row.went, c.row.vendor]), [['Sea room', 'planned', 'Driftwood Inn'], ['Bike hire', 'planned', 'Spoke Shed']], 'planned, each with its vendor');
  assert.deepEqual(itemsOn(coming, D1), [['Night flight', 'Lowland Air', '2am', PLANNED_WORD], ['Sea room', 'Driftwood Inn', '2pm', PLANNED_WORD], ['Bike hire', 'Spoke Shed', '4:30–5pm', PLANNED_WORD], ['Dinner', 'Kelp Kitchen', '7–8:30pm', PLANNED_WORD]], 'a stop coming up: every row an item, planned — its stay and its rental among them'); // DAYCAL-01 (2026-12-19): the bike and the dinner say both clocks; the flight and the stay, marks, one; '4:30pm' and '7pm' until then // SHOWALL-01 (2026-12-09): coming.includes('ts-live-words') === false, 'a stop coming up: no item', until then // MYWORDS-01 (2026-12-08): 'ts-post-chip', 'no chip', until then
});

test('C3 a cost row’s notes and its what are handed by the row and drawn on its day, as typed — the coast train’s, on no day of the stop, nowhere (MYWORDS-01, 2026-12-08; drawn nowhere in the markup until then)', async () => {
  const answer = await LIVED;
  const handed = onlyStop(answer).costs.flatMap((cost) => [cost.row.notes, cost.row.what]).filter((said): said is string => said !== null);
  assert.deepEqual([...handed].sort(), [...COST_SAID].sort(), 'every one handed');
  const page = pageOf(answer);
  const ON_ITS_DAY: Readonly<Record<string, string>> = { 'Slept through the dark': D1, 'Read the ferry guide': D1, 'Gulls at the window all night': D1, 'Unpacked the maps': D1, 'One gear stuck': D1, 'Rode to the lighthouse': D1, 'A rough crossing': D2, 'Rained all noon': D2, 'Seals on every rock': D4, 'Counted forty seals': D4 };
  for (const said of COST_SAID) {
    if (!Object.keys(ON_ITS_DAY).includes(said)) assert.equal(page.includes(said), false, `${said}: its row is on no day of the stop — nowhere`);
    else assert.equal(count(entryIn(page, ON_ITS_DAY[said]), `<p class="ts-live-words__text">${said}</p>`), 1, `${said}: on its day, once, as typed`);
  } // MYWORDS-01 (2026-12-08): every one on its day — for (const said of COST_SAID) assert.equal(page.includes(said), false, `${said}: nowhere`) until then
});

test('C4 the view asks the day’s items and draws them all in their own words (SHOWALL-01, 2026-12-09; the ones that hold a record until then) — it types no cost word, and reads no notes or what (MYWORDS-01, 2026-12-08; the day’s items and the page’s cost word, for the chips, until then)', () => {
  const view = code(VIEW);
  assert.match(view, /\.\.\.liveDayBarsOf\(liveDayItemsOf\(stop, day\), typeInkOf, \{ tab: liveSectionWords\('join', stop\)\.tab, href: `#\$\{LIVE_SECTION_IDS\.join\}` \}\),/); // DAYCAL-01 (2026-12-19): the day's items are still asked here, every one, and handed to the day's bars (src/lib/liveDayBars.ts), which says each in its own words and places it — /items: liveDayItemsOf\(stop, day\)\.map\(liveWordItemOf\),/ until then // SHOWALL-01 (2026-12-09): every item — /items: liveDayItemsOf\(stop, day\)\.filter\(\(item\) => liveRowFilled\(item\.row\)\)\.map\(liveWordItemOf\),/ until then // MYWORDS-01 (2026-12-08): /chips: liveDayItemsOf\(stop, day\)\.flatMap\(\(item\) => \{ const chip = item\.cost === null \? liveChipWords\(item\.row, stop\.parts\[livePartOf\(stop\.parts, item\.row\)\]\) : liveChipWords\(item\.row, \{ label: liveCostName\(item\.cost\) \}\); return chip === null \? \[\] : \[chip\]; \}\),/);
  for (const word of ['Stay', 'Ground transport', 'Flight in', 'Flight']) assert.equal(view.includes(`'${word}'`), false, `${word}: not typed`);
  assert.doesNotMatch(view, /\.notes\b|\.what\b/, 'no notes, no what');
});

// ── E · THE ENTRIES ──────────────────────────────────────────────────────────

/** The stop's entries: the 4th's four, the 5th's five, the 6th's two and the 7th's one — the cost rows' in clock order with the day's rows'. */
const ENTRIES: readonly DayEntries[] = [
  { date: D1, entries: [
    { day: D1, when: 'Thu Mar 4 · Flight in · Night flight · 2am · Lowland Air', went: 'went', why: 'the one night flight', notes: 'Slept through the dark', what: 'Read the ferry guide' },
    { day: D1, when: 'Thu Mar 4 · Stay · Sea room · 2pm · Driftwood Inn', went: 'went', why: 'a room over the dunes', notes: 'Gulls at the window all night', what: 'Unpacked the maps' },
    { day: D1, when: 'Thu Mar 4 · Ground transport · Step-through bike · 4:30pm · Spoke Shed', went: 'went', why: 'the closest bikes to the pier', notes: 'One gear stuck', what: 'Rode to the lighthouse' },
    { day: D1, when: 'Thu Mar 4 · Dinner · 7–8:30pm · Kelp Kitchen', went: 'went', why: 'grilled fish by the water', notes: 'Too much lemon', what: 'Wrote the day down' },
  ] },
  { date: D2, entries: [
    { day: D2, when: 'Fri Mar 5 · Flight in · Island hop · Puffin Air', went: 'went', why: null, notes: null, what: null },
    { day: D2, when: 'Fri Mar 5 · Ground transport · Ferry · 10am · Gull Ferries', went: 'went', why: null, notes: 'A rough crossing', what: null },
    { day: D2, when: 'Fri Mar 5 · Brunch · 10–11am · Salt Cafe', went: 'went', why: null, notes: null, what: null },
    { day: D2, when: 'Fri Mar 5 · Ground transport · Scooter · 12pm · Zip Rentals', went: 'skipped', why: null, notes: 'Rained all noon', what: null },
    { day: D2, when: 'Fri Mar 5 · Ground transport · Bus pass · 1pm', went: 'went', why: null, notes: null, what: null },
  ] },
  { date: D3, entries: [
    { day: D3, when: 'Sat Mar 6 · Swim · 7–8am · Cove Club', went: 'went', why: null, notes: null, what: null },
    { day: D3, when: 'Sat Mar 6 · Reading · 9–10am', went: 'went', why: null, notes: null, what: null },
  ] },
  { date: D4, entries: [
    { day: D4, when: 'Sun Mar 7 · Boat tour · Two hours out to the seal rocks · 9am · Seal Boats', went: 'went', why: 'the only boat out to the seals', notes: 'Seals on every rock', what: 'Counted forty seals' },
  ] },
];

test('E1 a cost row’s entry on its one day: its when — the day, the page’s cost word, its label, its clock in words (a flight’s, the hour it lands; none with none) and its vendor, each one present — and its WENT, WHY, NOTES and WHAT as the row holds them', async () => {
  assert.deepEqual(daysEntriesOf(await stopOf(LIVED)), ENTRIES);
});

test('E2 a planned cost row adds nothing, and one outside the stop’s days joins none; a day recorded only through a cost row is listed — the 7th, its market not recorded', async () => {
  const stop = await stopOf(LIVED);
  const entries = daysEntriesOf(stop);
  assert.deepEqual(entries.map((day) => day.date), [D1, D2, D3, D4], 'the 11th — the kayak tour planned — left out');
  assert.equal(JSON.stringify(entries).includes('Paddle Hut'), false, 'the planned kayak tour: nothing');
  for (const words of ['Coast Rail', 'Window seat the whole way', 'Kerb Cabs']) assert.equal(JSON.stringify(entries).includes(words), false, `on no day of the stop: ${words}`);
  assert.deepEqual(dayOf(stop, D4).rows.map((row) => [row.kind, row.went]), [['Market', 'not recorded']], 'the 7th’s one day row holds no record');
  assert.deepEqual(entries[3].entries.map((entry) => entry.when), ['Sun Mar 7 · Boat tour · Two hours out to the seal rocks · 9am · Seal Boats'], 'its one entry, a cost row’s');
});

test('E3 daysAskOf asks the day recorded only through a cost row while it is unpublished, and never once it is published', async () => {
  const stop = await stopOf(LIVED);
  assert.deepEqual(daysAskOf(stop, [], []), { dates: [D1, D2, D3, D4], weeks: [1] }, 'unpublished: asked');
  assert.deepEqual(daysAskOf(stop, [{ date: D4, story: 'Out to the seal rocks and back by noon.' }], []), { dates: [D1, D2, D3], weeks: [1] }, 'published: never asked again');
  assert.deepEqual(daysAskOf(stop, ENTRIES.map((day) => ({ date: day.date, story: `A made-up paragraph for ${day.date}.` })), [{ n: 1, title: 'Dunes and boats' }]), { dates: [], weeks: [] }, 'every day told, the week titled: nothing to ask');
});

test('E4 daysUserMessage holds a day’s cost rows’ entries with its rows’, in the day’s order', async () => {
  const stop = await stopOf(LIVED);
  assert.equal(daysUserMessage(stop, { dates: [D1], weeks: [] }, daysEntriesOf(stop)), [
    'Place: Port Lark, Gull Coast',
    'Dates: Mar 4–13, 2027',
    'Paragraphs for: 2027-03-04',
    'Titles for weeks: none',
    '',
    '2027-03-04 · Thu Mar 4 · Week 1',
    '1. Thu Mar 4 · Flight in · Night flight · 2am · Lowland Air',
    'WENT: went',
    'WHY: the one night flight',
    'NOTES: Slept through the dark',
    'WHAT: Read the ferry guide',
    '',
    '2. Thu Mar 4 · Stay · Sea room · 2pm · Driftwood Inn',
    'WENT: went',
    'WHY: a room over the dunes',
    'NOTES: Gulls at the window all night',
    'WHAT: Unpacked the maps',
    '',
    '3. Thu Mar 4 · Ground transport · Step-through bike · 4:30pm · Spoke Shed',
    'WENT: went',
    'WHY: the closest bikes to the pier',
    'NOTES: One gear stuck',
    'WHAT: Rode to the lighthouse',
    '',
    '4. Thu Mar 4 · Dinner · 7–8:30pm · Kelp Kitchen',
    'WENT: went',
    'WHY: grilled fish by the water',
    'NOTES: Too much lemon',
    'WHAT: Wrote the day down',
  ].join('\n'));
});

test('E5 daysEntriesOf and daysAskOf read the stop’s costs; a day row’s entry is entryOfRow’s, byte for byte main’s', () => {
  const words = code(WORDS);
  assert.match(words, /export function daysEntriesOf\(stop: Pick<LiveStop, 'days' \| 'costs'>\): DayEntries\[\] \{\n {2}return stop\.days\.flatMap\(\(day\) => \{\n {4}const entries = liveDayItemsOf\(stop, day\)\.flatMap\(\(item\) => \(item\.cost === null \? entryOfRow\(day\.date, item\.row\) : entryOfCost\(day\.date, item\.cost\)\)\);/);
  assert.match(words, /export function daysAskOf\(stop: Pick<LiveStop, 'days' \| 'weeks' \| 'costs'>, publishedDays: readonly DayStory\[\], publishedTitles: readonly WeekTitle\[\]\): DaysAsk \{/);
  const start = words.indexOf('function entryOfRow(');
  const entryOfRow = words.slice(start, words.indexOf('\n}\n', start) + 2);
  assert.deepEqual([entryOfRow.length, sha256(entryOfRow)], [306, 'be806a1736dc0200e15508c1d82de6cc52ed5bc19bfb884844cdc7f034d32ca0'], 'entryOfRow: main’s (4307d00b)');
  assert.match(words, /when: \[dayLabel\(day\), liveCostName\(cost\), liveRowLabel\(row\), \.\.\.\(clock === null \? \[\] : \[clock\]\), \.\.\.\(row\.vendor === null \? \[\] : \[row\.vendor\]\)\]\.join\(JOIN\),/, 'a cost row’s when, in its order');
  assert.match(words, /const clock = cost\.role === 'flight' \? liveSpanWords\(null, row\.end\) : liveSpanWords\(row\.start, null\);/, 'its clock: a flight’s end, any other’s start');
});

// ── R · THE ROUTE ────────────────────────────────────────────────────────────

test('R1 the stop-days route reads daysEntriesOf as it did — its GET’s recorded days and its POST’s entries — and is main’s, byte for byte', () => {
  const route = code(ROUTE);
  assert.equal(count(route, 'recorded: daysEntriesOf(stop).map((day) => day.date),'), 1, 'GET: the recorded days');
  assert.equal(count(route, 'const entries = daysEntriesOf(stop);'), 1, 'POST: the entries');
  assert.equal(count(route, 'daysEntriesOf('), 2);
  assert.deepEqual([whole(ROUTE).length, sha256(whole(ROUTE))], [17064, '5cb8c0415952d8cc092618d684c42dbe81a596fdfbd59b7c8d0ed969bc563bc9']);
});

// ── B · WHAT STAYS ───────────────────────────────────────────────────────────

test('B1 the stop-summary route, the day card and the typed journal are main’s (4307d00b), byte for byte; the live journal as MYWORDS-01 (2026-12-08) leaves it, SHOWALL-01’s two doc lines (2026-12-09) put back, and the styles too, with ACCTYPE-01’s three changes (2026-12-08) undone and HOME-LIVE-03’s three lines (2026-12-09) put back — and, in both, DAYCAL-01’s lines (2026-12-19) put back: the journal’s eight and the styles’ rule line', () => {
  const MAIN: Readonly<Record<string, readonly [number, string]>> = {
    'src/app/api/operations/stop-summary/route.ts': [13186, '1c61168e4c3361e0e3a5d91bc00a328c338c8ac0bb3b037c15ffe8e5d82ea4da'],
    'src/components/hub/CalendarDayStory.tsx': [22204, 'e583664a754acb928d062ce684122089b94ea73e43d53393a2df7f0b5e24d50b'],
    'src/components/trip/LiveStopJournal.tsx': [8948, 'c3c8427634926c543d8b2227d9067458937bd204d069c60d53313d0c63b4bc84'], // MYWORDS-01 (2026-12-08): an open day's items in their own words for its title, paragraph and chips — [8273, '29a2e0856053d9c95e031675a672628de1863cac70b767e9cf4ab40267792e40'] until then
    'src/components/trip/TripPostJournal.tsx': [7554, 'f80fb5ae409dd97389ffc7ec6a303f55ed9b345e2c31f4a5f183b1c2d13937a7'],
    'src/app/globals.css': [203867, '4a4cd005ef11c931be07151eec378d55f283d1bc949bd3d41dd0d621136c0c7a'], // MYWORDS-01 (2026-12-08): a day's items' eight rules, and the live block's header — [202469, '6d65bd911d13f5810a03382a32f3bede1d692b0942f08c63ff7215bab677d96a'] until then
  };
  // HOME-LIVE-03 (2026-12-09): and the styles changed in three lines alone, each in place — the seventh difference's note (:445–:446) re-said for the card's three lines, and the type's rule
  // (:535) a dated note in its line — so with those three put back as they stood, and ACCTYPE-01's three undone, the styles are MYWORDS-01's still
  const HOME_LIVE_03: readonly (readonly [string, string])[] = [
    ['        reference\'s three lines. HOME-LIVE-03 (2026-12-09): a live stop\'s card lists its three lines, Stay, Ground transport and\n        Flight in — each booking by its category and its type under it until then — then two columns, Budget and Actual (.ts-story-cost--two; its head row .ts-story-cost--head and the',
     '        reference\'s three lines. A live stop\'s card lists each booking by its category, its type under it, cut with "…" when long\n        (.ts-story-cost__sub), then two columns, Budget and Actual (.ts-story-cost--two; its head row .ts-story-cost--head and the'],
    ['/* HOME-LIVE-03 (2026-12-09): the .ts-story-cost__sub rule stood here — a live card\'s booking TYPE under its category, cut with "…" when long; no card draws a type now. */',
     '.ts-story-cost__sub { display: block; margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--font-sans); font-size: 12.5px; line-height: 1.4; font-weight: 400; letter-spacing: 0; text-transform: none; color: var(--ts-fs-ink); }'],
  ];
  // SHOWALL-01 (2026-12-09): the live journal changed in two doc lines alone, each in place — an item's (:29) and a day's items' (:43) — so with those put back it is MYWORDS-01's still
  const SHOWALL_01: readonly (readonly [string, string])[] = [
    ['/** MYWORDS-01 (2026-12-08): an item of a day — SHOWALL-01 (2026-12-09): any, recorded or not (a recorded one until then) — its TYPE, its name, its clock in words and its state (null when it went, else the skipped word or the planned word; null but on a skipped row until then), and its lines. A chip — its part of the day\'s label, then the place (DAYS-03, 2026-12-07) — until then. */',
     '/** MYWORDS-01 (2026-12-08): a recorded item of a day — its TYPE, its name, its clock in words and its state (null when it has none), and its lines. A chip — its part of the day\'s label, then the place (DAYS-03, 2026-12-07) — until then. */'],
    ['  /** MYWORDS-01 (2026-12-08): its items in clock order — SHOWALL-01 (2026-12-09): every row of the day, each with its state (each a row of the day that holds a record until then) — an empty list draws none. Its week\'s published title, its published paragraph and its chips (DAYS-03, 2026-12-07) until then. */',
     '  /** MYWORDS-01 (2026-12-08): its items in clock order, each a row of the day that holds a record — an empty list draws none. Its week\'s published title, its published paragraph and its chips (DAYS-03, 2026-12-07) until then. */'],
  ]; const DAYCAL_01 = new Map<string, ReadonlyMap<number, string>>([['src/components/trip/LiveStopJournal.tsx', new Map([[10, ' * among the days; its week\'s line alone; then, only when it has some, its items in a list — each its TYPE, its name, its clock and its'], [11, ' * state when it has them, then its own words, each line its label and its text as typed; every word a text child, nothing set as HTML.'], [30, 'export interface LiveJournalItem { kind: string; name: string; when: string | null; state: string | null; lines: LiveJournalLine[] }'], [44, '  items: LiveJournalItem[];'], [125, '              <ol className="ts-live-words">'], [126, '                {day.items.map((item, at) => ('], [127, '                  <li key={at} className="ts-live-words__item" data-live-word>'], [128, '                    <p className="ts-live-words__head"><span className="ts-post-chip__kind">{item.kind}</span><span className="ts-live-words__name">{item.name}</span>{item.when !== null && <span className="ts-live-words__when">{item.when}</span>}{item.state !== null && <span className="ts-live-words__state">{item.state}</span>}</p>']])], ['src/app/globals.css', new Map([[259, '.ts-live .ts-live-words__text { margin: 0; max-width: 660px; font-size: 15.5px; line-height: 1.65; color: var(--ts-fs-ink); white-space: pre-line; overflow-wrap: anywhere; }']])]]); // DAYCAL-01 (2026-12-19): the live journal changed in eight lines alone, each in place — its header's two (:10–:11), an item's shape (:30), a day's hour lines and columns (:44) and the list's four (:125–:128) — and the styles in one: the nine rules of the open day as bars, joined to the line of the words' last rule (:259). So with each of the nine lines here put back as main held it, by its number, both are what they were
  // ACCTYPE-01 (2026-12-08): the styles changed in three places alone — the live block's header gained a sentence, the total's margin rule went, and eighteen rules came after a day's items' — so the styles with those three undone are MYWORDS-01's
  const undone = (file: string): string => {
    const back = DAYCAL_01.get(file); const text = back === undefined ? whole(file) : whole(file).split('\n').map((line, at) => { const was = back.get(at + 1); if (was === undefined) return line; assert.notEqual(line, was, `${file} :${at + 1}: DAYCAL-01 changed it`); return was; }).join('\n'); // DAYCAL-01 (2026-12-19): its lines put back first, each by its number — `const text = whole(file);` until then
    if (file === 'src/components/trip/LiveStopJournal.tsx') return SHOWALL_01.reduce((src, [now, was]) => { assert.equal(count(src, now), 1, `SHOWALL-01's line, once: ${now.slice(0, 60)}`); return src.replace(now, () => was); }, text); // SHOWALL-01 (2026-12-09): its two doc lines put back — the journal whole until then
    if (file !== 'src/app/globals.css') return text;
    const said = text.indexOf(' ACCTYPE-01 (2026-12-08): and the day by account and TYPE');
    const close = text.indexOf(' */', said);
    const first = text.indexOf('.ts-live .ts-live-key__account {');
    const after = text.indexOf('@media (hover: hover) {\n  .ts-live .ts-live-pick__link:hover');
    assert.ok(said > -1 && close > said && first > close && after > first && count(text, '.ts-live .ts-live-key__account {') === 1, 'the three changes, found');
    const spent = '.ts-live .ts-live-split__spent { display: block; margin-top: 2px; }';
    return HOME_LIVE_03.reduce((css, [now, was]) => { assert.equal(count(css, now), 1, `HOME-LIVE-03's line, once: ${now.slice(0, 60)}`); return css.replace(now, () => was); }, `${text.slice(0, said)}${text.slice(close, first)}${text.slice(after)}`.replace(spent, `.ts-live .ts-post-cost--own + .ts-post-total { margin-top: 12px; }\n${spent}`)); // HOME-LIVE-03 (2026-12-09): and its three lines put back — the ACCTYPE-01 undo alone until then
  };
  for (const [file, pin] of Object.entries(MAIN)) assert.deepEqual([undone(file).length, sha256(undone(file))], [...pin], file);
});
