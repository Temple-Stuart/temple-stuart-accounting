/**
 * BLOG-02 (Alex, 2026-12-20) — PAST & UPCOMING EVENTS, AS AGREED. A stop's events section has one title, whatever it holds; its total
 * stands at the title's right, never inside it; each place the stop's plan holds is a card — been or still ahead — a bubble a kind,
 * each kind's places ordered by their first day; a place been holds what it cost against the plan, a place never gone holds its plan,
 * a place yet to start says so; and a day's JOIN mark opens Join me, whichever bubble was pressed before it.
 *
 *   E1 THE TITLE      "Past & Upcoming Events." with places alone, joins alone, and both
 *   E2 THE PLACES     a planned row not gone is a place, and a row that went; one card a vendor a TYPE; never a flight or another cost
 *                     row; never a row the privacy list keeps off the page
 *   E3 THE CARDS      date order; actual against plan with its chip where a row went; its plan alone, no chip, where none did; "Coming
 *                     up" only where the first day is after the page's day; visits count only rows that went
 *   E4 THE HEAD       the total beside the title, not in the h2; every place counted; the money over the places holding actual against plan
 *   E5 THE JOIN MARK  a JOIN mark's press opens Join me after another bubble was pressed — React state alone
 *   E6 THE INTRO      the place line; Join me's line after it with a join; with joins alone, Join me's line alone; without "Tap one to see its day."
 * BLOG-04 (Alex, 2026-12-21): the events section holds the hosted events alone — each check of the places in it (their cards under their
 * TYPES' bubbles, their tags, the total beside the title, a TYPE's bubble pressed) removed where it stood, and a stop of places alone draws no
 * events section; the reader's places, the title, Join me's line and the JOIN mark kept.
 *
 * Made-up everything: this file's own plans, vendors, TYPES, amounts and days on the live tests' made-up stop (liveStopFixture.ts — Port
 * Lark), and its own made-up hosted event, read through the fixture's stand-in client as blog01.test.ts reads them. Every figure below is
 * worked out by hand. It reads, by source, only this step's own files and pins no line of any file.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code } from '../sourceText';
import { OWNER, TYPED, standIn, tablesOf, type Plan } from './liveStopFixture';
import { allSpanAsked, taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import { PLANNED_WORD, WENT_WORD, type LedgerSheetRow } from '../operations/ledger';
import { SKIPPED_WORD } from '../operations/stopRecord';
import type { HostMode } from '../operations/hostedEvents';
import { livePasses, liveStopsOf, type LiveStop, type LiveStopRow, type LiveStopsAnswer } from '../liveStops';
import { LIVE_EVENTS_INTRO, LIVE_EVENTS_JOIN_INTRO, LIVE_EVENTS_TITLE, LiveStopWordsError, liveEventsIntroWords, liveSectionWords, liveStopsAround } from '../liveStopWords';
import { LIVE_PLACES_JOIN_KEY, livePlacesOf, type LivePlacesWords } from '../livePlaces';
import LiveStopView from '@/components/trip/LiveStopView';
import LivePlaces from '@/components/trip/LivePlaces';

Object.assign(globalThis, { React }); // the pieces' JSX reads React as a global under tsx (blogLive01.test.ts's way)

const BODY = 'src/components/trip/LivePlaces.tsx';
const TITLE = 'Past & Upcoming Events.';
const PLACE_LINE = 'Every place on this stop, one kind at a time, with what it cost against my plan.';
const JOIN_LINE = 'Join me holds what’s coming up that you can join.';

// ── THE MADE-UP STOP ─────────────────────────────────────────────────────────────────────────────────────────────
//
// A stay at Reed Inn, 2027-03-04 → 2027-03-11 (seven nights), read on 2027-03-08 at 08:00 UTC: the days before it lived — rows that went,
// one skipped, one never recorded — and the days after it ahead.

const went = (cents: number | null) => ({ outcome: 'done' as const, cents });
/** A made-up row: one line, a TYPE on its account, its day and clock, 90 minutes unless said, its budget in dollars. */
const row = (id: string, kind: string, account: string, day: string, start: string, dollars: number | null, more: Partial<Plan> = {}): Plan => ({ id, kind, account, day, start, minutes: 90, dollars, ...more });

/** The stay — it went, $10.00 under its plan. */
const STAY: Plan = { id: 'b2-stay', kind: 'Reed Inn', account: '9200', day: '2027-03-04', start: '15:00', minutes: null, dollars: 280, covers: ['2027-03-04', '2027-03-11'], vendor: { name: 'Reed Inn' }, record: went(27000) };
/** Cost rows that hold a vendor, each went: the flight in, ground transport, and a booking of two days. Never a place. */
const FLIGHT: Plan = { id: 'b2-flight', kind: 'Flight', account: '9100', day: '2027-03-03', start: '09:00', minutes: 180, dollars: 300, covers: ['2027-03-04', '2027-03-11'], vendor: { name: 'Heron Air' }, record: went(29000) };
const BUS = row('b2-bus', 'Water Bus', '9600', '2027-03-05', '07:30', 6, { minutes: 30, vendor: { name: 'Wake Boats' }, record: went(600) });
const CANOES = row('b2-canoes', 'Canoe Hire', '9960', '2027-03-05', '11:00', 40, { minutes: 120, covers: ['2027-03-05', '2027-03-07'], vendor: { name: 'Bramble Canoes' }, record: went(4000) });
/** Breakfasts at one vendor: two that went (one with no amount), one skipped, one ahead; and another vendor's, ahead. */
const BREAKFASTS: readonly Plan[] = [
  row('b2-fern-05', 'Breakfast', '9500', '2027-03-05', '08:00', 8, { vendor: { name: 'Fern Bakery' }, record: went(650) }),
  row('b2-fern-06', 'Breakfast', '9500', '2027-03-06', '08:00', 8, { vendor: { name: 'Fern Bakery' }, record: went(null) }),
  row('b2-fern-07', 'Breakfast', '9500', '2027-03-07', '08:00', 8, { vendor: { name: 'Fern Bakery' }, record: { outcome: 'skipped' } }),
  row('b2-fern-09', 'Breakfast', '9500', '2027-03-09', '08:00', 8, { vendor: { name: 'Fern Bakery' } }),
  row('b2-moth-10', 'Breakfast', '9500', '2027-03-10', '08:00', 9, { vendor: { name: 'Moth Cafe' } }),
];
/** Dinners — listed out of their order: one $7.00 under, one $6.00 over and again ahead, one gone by never recorded. */
const DINNERS: readonly Plan[] = [
  row('b2-kiln-07', 'Dinner', '9500', '2027-03-07', '19:00', 25, { vendor: { name: 'Kiln Kitchen' }, record: went(1800) }),
  row('b2-ash-05', 'Dinner', '9500', '2027-03-05', '19:00', 25, { vendor: { name: 'Ash Grill' }, record: went(3100) }),
  row('b2-pine-06', 'Dinner', '9500', '2027-03-06', '19:00', 20, { vendor: { name: 'Pine Hall' } }),
  row('b2-ash-10', 'Dinner', '9500', '2027-03-10', '19:00', 25, { vendor: { name: 'Ash Grill' } }),
];
/** The same vendor under another TYPE, ahead; a place on the page's own day; a place ahead with no budget; a row with no vendor, hosting. */
const LUNCH = row('b2-ash-lunch', 'Lunch', '9500', '2027-03-09', '12:30', 12, { vendor: { name: 'Ash Grill' } });
const GALLERY = row('b2-slate', 'Gallery', '9960', '2027-03-08', '15:00', 14, { vendor: { name: 'Slate Gallery' } });
const PICNIC = row('b2-clover', 'Picnic', '9960', '2027-03-10', '13:00', null, { vendor: { name: 'Clover Field' } });
const TOUR = row('b2-tour', 'Boat Tour', '9960', '2027-03-09', '14:00', 30);
/** Three rows the privacy list keeps off every page, each at a vendor: a Homebase row, a row of the shop's book, a row with no place. */
const KEPT_OFF: readonly Plan[] = [
  row('b2-home', 'Sun Salute', '9960', '2027-03-06', '06:30', 5, { location: 'homebase', vendor: { name: 'Sun Deck' } }),
  row('b2-shop', 'Shop Talk', '9500', '2027-03-06', '11:00', 30, { entity: 'B', vendor: { name: 'Ledger Cafe' } }),
  row('b2-dive', 'Night Dive', '9960', '2027-03-06', '21:00', 40, { place: null, vendor: { name: 'Deep Reef' } }),
];
const PLANS: readonly Plan[] = [FLIGHT, STAY, BUS, CANOES, ...BREAKFASTS, ...DINNERS, LUNCH, GALLERY, PICNIC, TOUR, ...KEPT_OFF];
/** The same stay with no vendor, and the hosting row: a stop that holds joins and no place. */
const BARE: readonly Plan[] = [{ ...STAY, vendor: undefined }, TOUR];

/** A hosted event as its table holds it, on its plan's one line at that line's own instant (blog01.test.ts's shape) — no guest. */
interface DbEvent { readonly id: string; readonly routine_id: null; readonly step_id: string; readonly occurrence_at: Date; readonly mode: HostMode; readonly spots: number | null; readonly rsvp_by: Date | null; readonly invite: string | null; readonly guests: readonly { readonly status: string }[] }
const eventOf = (plan: Plan, mode: HostMode, invite: string): DbEvent => ({ id: `ev-${plan.id}`, routine_id: null, step_id: `${plan.id}-line`, occurrence_at: new Date(`${plan.day}T${plan.start}:00.000Z`), mode, spots: null, rsvp_by: null, invite, guests: [] });
const EVENTS: readonly DbEvent[] = [eventOf(TOUR, 'open', 'Out on the reed beds (made up)')];

const NOW = '2027-03-08T08:00:00.000Z';
/** The read: the sheet's span, the sheet's answer, the pure reader — at one instant, with the hosted events handed in. */
async function readWith(plans: readonly Plan[], events: readonly DbEvent[]): Promise<{ sheet: readonly LedgerSheetRow[]; live: LiveStopsAnswer }> {
  const db = standIn({ ...tablesOf(plans), operations_hosted_events: events });
  const today = NOW.slice(0, 10);
  const span = await allSpanAsked(db, OWNER, today);
  if (!span.ok) return assert.fail(`the made-up sheet's span was refused: ${span.message}`);
  const answer = await taskLedgerAnswerOf(db, OWNER, { from: span.from, to: span.to }, new Date(NOW));
  return { sheet: answer.sheet, live: liveStopsOf(answer.sheet, TYPED, { today, readAt: NOW }) };
}
/** Places and a join; places alone; a join alone. */
const BOTH = readWith(PLANS, EVENTS);
const PLACES_ALONE = readWith(PLANS, []);
const JOINS_ALONE = readWith(BARE, EVENTS);

const stopOf = (answer: LiveStopsAnswer): LiveStop => { assert.equal(answer.stops.length, 1, 'one live stop'); return answer.stops[0]; };
const eventsOf = (answer: LiveStopsAnswer): LivePlacesWords => { const events = livePlacesOf(stopOf(answer)); /* BLOG-04 (2026-12-21): the stop alone — each row says whether its event already happened — livePlacesOf(stopOf(answer), answer.readAt) until then */ if (events === null) return assert.fail('the stop draws its events'); return events; };
const rowsOf = (stop: LiveStop): LiveStopRow[] => [...stop.days.flatMap((day) => day.rows), ...stop.costs.map((cost) => cost.row)];
const propsOf = (answer: LiveStopsAnswer) => ({ stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null, reels: [] }); // REELS-01 (2026-12-22): `reels: []` — the stop's reel series, none; a required prop of the view

// ── A RENDERED PAGE, READ (blog01.test.ts's reader) ──────────────────────────────────────────────────────────────

interface El { readonly tag: string; readonly attrs: Readonly<Record<string, string>>; readonly kids: (El | string)[] }
const plain = (s: string): string => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, '\'').replace(/&amp;/g, '&');
/** Markup read whole: every tag closed by its own, every character accounted for. */
function readPage(html: string): El {
  const page: El = { tag: '#page', attrs: {}, kids: [] };
  const open: El[] = [page];
  const token = /<\/([a-z0-9]+)>|<([a-z0-9]+)((?:\s[A-Za-z-]+="[^"]*")*)\/?>|([^<]+)/gy; // CARDS-01 (2026-12-21): `\/?` — an <img/>, a Join me button's crest, closes itself; no tag did until then
  let at = 0;
  for (let m = token.exec(html); m !== null; m = token.exec(html)) {
    at = token.lastIndex;
    const top = open[open.length - 1];
    if (m[1] !== undefined) { assert.equal(top.tag, m[1], `</${m[1]}> closes <${top.tag}>`); open.pop(); continue; }
    if (m[2] !== undefined) {
      const el: El = { tag: m[2], attrs: Object.fromEntries([...m[3].matchAll(/\s([A-Za-z-]+)="([^"]*)"/g)].map((a) => [a[1], plain(a[2])])), kids: [] };
      top.kids.push(el);
      if (m[0].endsWith('/>')) { assert.equal(m[2], 'img', `<${m[2]}/> closes itself: an <img> alone`); continue; } open.push(el); // CARDS-01 (2026-12-21): an <img/> closes itself, and no other tag; every tag was pushed here until then
      continue;
    }
    top.kids.push(plain(m[4]));
  }
  assert.equal(at, html.length, `the markup was read to its end — it stopped at ${at}`);
  assert.equal(open.length, 1, 'every tag is closed');
  return page;
}
const elements = (el: El): El[] => el.kids.filter((kid): kid is El => typeof kid !== 'string');
const under = (el: El, pass: (e: El) => boolean): El[] => elements(el).flatMap((kid) => [...(pass(kid) ? [kid] : []), ...under(kid, pass)]);
const textOf = (node: El | string): string => (typeof node === 'string' ? node : node.kids.map(textOf).join(''));
const only = (els: El[], what: string): El => { assert.equal(els.length, 1, `one ${what}`); return els[0]; };
const markupOf = (answer: LiveStopsAnswer): string => renderToStaticMarkup(React.createElement(LiveStopView, propsOf(answer)));
const eventsSection = (page: El): El => only(under(page, (e) => e.tag === 'section' && e.attrs.id === 'live-picks'), 'events section');
// BLOG-04 (2026-12-21): cardsDrawn — each TYPE's row as drawn, its cards' names, lines and money — went with the checks that read it

// ── E1 · THE TITLE ───────────────────────────────────────────────────────────────────────────────────────────────

test('E1 THE TITLE: “Past & Upcoming Events.” — the section’s one title, whatever it holds: places alone, joins alone, and both; as the words leaf says it and as each page draws it (BLOG-04, 2026-12-21: a stop of places alone draws no events section, and a stop of both holds its joins alone)', async () => {
  assert.equal(LIVE_EVENTS_TITLE, TITLE);
  const stop = stopOf((await BOTH).live);
  for (const holds of [{ places: true, joins: false }, { places: false, joins: true }, { places: true, joins: true }]) assert.equal(liveSectionWords('picks', stop, holds).title, TITLE, `${JSON.stringify(holds)}: the one title`);
  for (const [what, answer, holds] of [ // BLOG-04 (2026-12-21): one row a line
    // BLOG-04 (2026-12-21): the events section holds the hosted events alone — removed
    ['joins alone', JOINS_ALONE, { places: false, joins: true }],
    ['both', BOTH, { places: false, joins: true }], // BLOG-04 (2026-12-21): the hosted events alone — { places: true, joins: true } until then
  ] as const) {
    const live = (await answer).live;
    assert.deepEqual(eventsOf(live).holds, holds, `${what}: what the section holds`);
    const section = eventsSection(readPage(markupOf(live)));
    assert.deepEqual(under(section, (e) => e.tag === 'h2').map(textOf), [TITLE], `${what}: the h2, the title alone`);
  }
  for (const answer of [BOTH, PLACES_ALONE, JOINS_ALONE]) for (const other of ['Past Events.', 'Upcoming Events.']) assert.ok(!markupOf((await answer).live).includes(`>${other}<`), `never “${other}” alone`);
});

// ── E2 · THE PLACES ──────────────────────────────────────────────────────────────────────────────────────────────

test('E2 THE PLACES: every row of the stop that holds a vendor — the day rows and the stay, went or not — one place a vendor within its TYPE; a planned row not gone is a place, a row that went is one; never a flight or another cost row; never a row the privacy list keeps off the page (BLOG-04, 2026-12-21: the reader’s places kept; their cards drawn under their TYPES’ bubbles removed — the events section holds the hosted events alone)', async () => {
  const { sheet, live } = await BOTH;
  const stop = stopOf(live);
  assert.deepEqual(stop.places.map((type) => [type.category, type.kind, type.places.map((place) => place.vendor)]), [
    ['Trip Lodging', 'Reed Inn', ['Reed Inn']],
    ['Trip Meals', 'Dinner', ['Ash Grill', 'Pine Hall', 'Kiln Kitchen']],
    ['Trip Meals', 'Breakfast', ['Fern Bakery', 'Moth Cafe']],
    ['Trip Meals', 'Lunch', ['Ash Grill']],
    ['Trip Outings', 'Gallery', ['Slate Gallery']],
    ['Trip Outings', 'Picnic', ['Clover Field']],
  ], 'every place on the plan, a card a vendor a TYPE: Ash Grill once among the dinners, though it holds two of them, and again under Lunch');
  const rows = rowsOf(stop);
  const rowAt = (kind: string, day: string): LiveStopRow => { const found = rows.filter((r) => r.kind === kind && r.day === day); assert.equal(found.length, 1, `one ${kind} on ${day}`); return found[0]; };
  // a planned row not gone is a place, and a row that went
  for (const [kind, day, vendor, word] of [['Breakfast', '2027-03-10', 'Moth Cafe', PLANNED_WORD], ['Lunch', '2027-03-09', 'Ash Grill', PLANNED_WORD], ['Gallery', '2027-03-08', 'Slate Gallery', PLANNED_WORD], ['Picnic', '2027-03-10', 'Clover Field', PLANNED_WORD], ['Dinner', '2027-03-07', 'Kiln Kitchen', WENT_WORD], ['Reed Inn', '2027-03-04', 'Reed Inn', WENT_WORD]] as const) {
    const r = rowAt(kind, day);
    assert.deepEqual([r.went, r.vendor], [word, vendor], `${kind} on ${day}: ${word}, at ${vendor}`);
    assert.ok(stop.places.some((type) => type.kind === kind && type.places.some((place) => place.vendor === vendor)), `${vendor}: a place under ${kind}`);
  }
  assert.notEqual(rowAt('Dinner', '2027-03-06').went, WENT_WORD, 'Pine Hall’s dinner never recorded: no row of it went, and it is a place all the same');
  // a flight or another cost row, each at a vendor and each gone: never a place
  for (const [kind, day, vendor, why] of [['Flight', '2027-03-03', 'Heron Air', 'a flight'], ['Water Bus', '2027-03-05', 'Wake Boats', 'ground transport'], ['Canoe Hire', '2027-03-05', 'Bramble Canoes', 'a booking of two days']] as const) {
    const r = rowAt(kind, day);
    assert.deepEqual([r.went, r.vendor, r.inDay, r.stay], [WENT_WORD, vendor, false, false], `${kind}: a cost row at a vendor, gone — ${why}`);
    assert.ok(!stop.places.some((type) => type.places.some((place) => place.vendor === vendor)), `${vendor}: no place — ${why}`);
  }
  // a row the privacy list keeps off the page: in the sheet, at its vendor — and on no page
  for (const vendor of ['Sun Deck', 'Ledger Cafe', 'Deep Reef']) {
    const held = sheet.filter((r) => r.vendor === vendor);
    assert.equal(held.length, 1, `${vendor}: a row of the sheet`);
    assert.equal(livePasses(held[0]), false, `${vendor}: the privacy list keeps it off the page`);
    assert.ok(!rows.some((r) => r.vendor === vendor) && !stop.places.some((type) => type.places.some((place) => place.vendor === vendor)), `${vendor}: no row of the stop, no place`);
    assert.ok(!markupOf(live).includes(vendor), `${vendor}: nowhere on the page`);
  }
  // a row with no vendor is no place, hosting or not
  assert.equal(rowAt('Boat Tour', '2027-03-09').vendor, null);
  assert.ok(!stop.places.some((type) => type.kind === 'Boat Tour'), 'the tour, at no vendor: no place');
  // as the page draws them: a card a place, each under its TYPE's bubble (BLOG-04, 2026-12-21: no place card drawn now)
  // BLOG-04 (2026-12-21): the events section holds the hosted events alone — removed
});

// ── E3 · THE CARDS ───────────────────────────────────────────────────────────────────────────────────────────────

// BLOG-04 (2026-12-21): UNDER, OVER and TAG — a place card's chips and its tag, by class — went with the checks that read them

test('E3 THE CARDS: each TYPE’s cards in date order, the earliest first day first; a place that went holds its actual against its plan with its under or over chip; a place none of whose rows went holds its plan alone — summed over its rows that hold one — and no chip, and with no plan no money line; “Coming up” only on a place whose first day is after the page’s day; its visits count only its rows that went (BLOG-04, 2026-12-21: the cards drawn and their tags removed — the events section holds the hosted events alone; the reader’s own figures kept)', async () => {
  const live = (await BOTH).live;
  // BLOG-04 (2026-12-21): the events section holds the hosted events alone — removed
  // the reader's own figures behind them
  const place = (kind: string, vendor: string) => { const found = stopOf(live).places.find((type) => type.kind === kind)?.places.find((p) => p.vendor === vendor); if (found === undefined) return assert.fail(`${vendor} under ${kind}`); return found; };
  assert.deepEqual([place('Breakfast', 'Fern Bakery').visits, place('Breakfast', 'Fern Bakery').first, place('Breakfast', 'Fern Bakery').last], [2, '2027-03-05', '2027-03-09'], 'Fern Bakery: four rows — two went, one skipped, one ahead — two visits; its dates every row’s');
  assert.deepEqual([place('Breakfast', 'Fern Bakery').money, place('Breakfast', 'Fern Bakery').planCents], [{ actualCents: 650, budgetCents: 800, differenceCents: -150 }, null], 'its money over the one row that went and holds both; no plan line beside it');
  assert.deepEqual([place('Dinner', 'Ash Grill').money, place('Dinner', 'Ash Grill').planCents], [{ actualCents: 3100, budgetCents: 2500, differenceCents: 600 }, null], 'Ash Grill: the dinner that went, against its plan — the one ahead not in it');
  assert.deepEqual([place('Dinner', 'Pine Hall').visits, place('Dinner', 'Pine Hall').money, place('Dinner', 'Pine Hall').planCents], [0, null, 2000], 'Pine Hall: never recorded — no visit, no money, its plan');
  assert.deepEqual([place('Picnic', 'Clover Field').money, place('Picnic', 'Clover Field').planCents], [null, null], 'Clover Field: no plan, so no money line');
  assert.equal(stopOf(live).days.find((day) => day.date === '2027-03-07')?.rows.find((r) => r.kind === 'Breakfast')?.went, SKIPPED_WORD, 'the skipped breakfast is no visit');
  // "Coming up" against the page's day — the instant the sheet was read: the same stop read on another day says it of other places (BLOG-04, 2026-12-21: a place card's tag, gone with the cards)
  // BLOG-04 (2026-12-21): the events section holds the hosted events alone — removed
  // BLOG-04 (2026-12-21): the events section holds the hosted events alone — removed
  // BLOG-04 (2026-12-21): the events section holds the hosted events alone — removed
  // BLOG-04 (2026-12-21): the events section holds the hosted events alone — removed
});

// ── E4 · THE HEAD ────────────────────────────────────────────────────────────────────────────────────────────────

test('E4 THE HEAD: the total stands beside the title, on its own line after the h2 in the head’s row — never inside the h2; it counts every place, been or ahead; its money is over the places that hold an actual against their plan (BLOG-04, 2026-12-21: the total left with the places — its checks removed; the title drawn alone, kept)', async () => {
  const live = (await BOTH).live;
  // BLOG-04 (2026-12-21): the events section holds the hosted events alone — removed
  assert.equal(stopOf(live).places.reduce((sum, type) => sum + type.places.length, 0), 9);
  const section = eventsSection(readPage(markupOf(live)));
  // BLOG-04 (2026-12-21): the events section holds the hosted events alone — removed
  assert.deepEqual(elements(only(under(section, (e) => e.tag === 'h2'), 'h2')), [], 'nothing inside the h2 but its words');
  // STOPPAGE-01 (2026-12-21): the head's small heading first and its intro third (['ts-post-section__eyebrow', 'ts-post-section__intro']) go — the live page draws neither now, lines BLOG-02 never changed (LiveStopView.tsx :105, PINS-01).
  // places alone: the same total; joins alone: no place, no total, the h2 alone (BLOG-04, 2026-12-21: no total on any stop now — the title drawn alone)
  // BLOG-04 (2026-12-21): the events section holds the hosted events alone — removed
  // STOPPAGE-01 (2026-12-21): with joins alone, the head's three — small heading, title, intro (`elements(bare).slice(0, 3)`, the section read as `bare`) — go: the live page draws no small heading and no intro now, lines BLOG-02 never changed (LiveStopView.tsx :105, PINS-01). // BLOG-04 (2026-12-21): the total, none and none drawn, removed — [eventsOf((await JOINS_ALONE).live).total, …, wearing(bare, 'ts-live-events__total')], [null, …, []], 'no place: no total, and the title drawn alone', until then
});

// ── E5 · THE JOIN MARK ───────────────────────────────────────────────────────────────────────────────────────────

/** A stand-in for an element a press lands on: what closest() answers — the JOIN mark, or nothing. */
class Landed { constructor(private readonly onMark: boolean) {} closest(selector: string): unknown { return this.onMark && selector === 'a[data-live-join-mark]' ? this : null; } }
/** Every React element of a tree, its children walked. */
const elementsIn = (node: React.ReactNode): React.ReactElement<Record<string, unknown>>[] => {
  if (Array.isArray(node)) return node.flatMap((kid: React.ReactNode) => elementsIn(kid));
  if (!React.isValidElement(node)) return [];
  const el = node as React.ReactElement<Record<string, unknown>>;
  return [el, ...elementsIn(el.props.children as React.ReactNode)];
};
/** The events' body as the view hands it its props, driven: rendered under a dispatcher that keeps its one state, its effect run against a stand-in document. */
function drive(answer: LiveStopsAnswer) {
  const handed = elementsIn(LiveStopView(propsOf(answer)) as React.ReactNode).filter((el) => el.type === LivePlaces);
  assert.equal(handed.length, 1, 'the view hands the events’ body once');
  const props = handed[0].props as Parameters<typeof LivePlaces>[0];
  let open: unknown;
  let set = false;
  const effects: { run: () => unknown; deps: unknown[] }[] = [];
  const render = () => {
    effects.length = 0;
    let states = 0;
    const dispatcher = {
      useState: (first: unknown) => { states += 1; if (!set) { open = first; set = true; } return [open, (next: unknown) => { open = next; }]; },
      useEffect: (run: () => unknown, deps: unknown[]) => { effects.push({ run, deps }); }, useReducer: (_rule: unknown, first: unknown) => [first, () => undefined], // EVENTGUESTS-01 (2026-12-24): and the reducer that counts each event's answers — none held here, and nothing of what this drives; the one state and the one effect alone until then
    };
    const internals = (React as unknown as { __SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED: { ReactCurrentDispatcher: { current: unknown } } }).__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;
    const prev = internals.current;
    internals.current = dispatcher;
    let tree: React.ReactNode;
    try { tree = LivePlaces(props); } finally { internals.current = prev; }
    assert.equal(states, 1, 'one state');
    const els = elementsIn(tree);
    const bubbles = els.filter((el) => el.type === 'button' && String(el.props.className).includes('ts-live-events__bubble'));
    const rows = els.filter((el) => typeof el.type === 'function' && 'hidden' in el.props);
    return { bubbles, pressed: bubbles.filter((b) => b.props['aria-pressed'] === true).map((b) => String((b.props.children as React.ReactNode[])[0])), shown: rows.filter((r) => r.props.hidden === false).map((r) => String(r.props.label)) };
  };
  const listeners: { type: string; fn: (event: unknown) => void }[] = [];
  const removed: { type: string; fn: unknown }[] = [];
  const doc = { addEventListener: (type: string, fn: (event: unknown) => void) => { listeners.push({ type, fn }); }, removeEventListener: (type: string, fn: unknown) => { removed.push({ type, fn }); } };
  const g = globalThis as unknown as { document?: unknown; Element?: unknown };
  const inBrowser = <T,>(f: () => T): T => {
    const had = { document: Object.prototype.hasOwnProperty.call(g, 'document'), Element: Object.prototype.hasOwnProperty.call(g, 'Element') };
    const saved = { document: g.document, Element: g.Element };
    g.document = doc; g.Element = Landed;
    try { return f(); } finally { if (had.document) g.document = saved.document; else delete g.document; if (had.Element) g.Element = saved.Element; else delete g.Element; }
  };
  const runEffect = (): unknown => { assert.equal(effects.length, 1, 'one effect'); return inBrowser(() => effects[0].run()); };
  const press = (target: unknown): void => inBrowser(() => { for (const { type, fn } of listeners) if (type === 'click') fn({ target }); });
  /** The effect's cleanup, run as React runs it when the body goes. */
  const clean = (cleanup: unknown): void => inBrowser(() => { if (typeof cleanup !== 'function') return assert.fail('the effect hands back its cleanup'); (cleanup as () => void)(); });
  return { props, render, runEffect, press, clean, listeners, removed, open: () => open };
}

test('E5 THE JOIN MARK: a day’s JOIN mark — a link that wears data-live-join-mark — opens Join me, whichever bubble was pressed before it: the body listens for its press on the page and sets its one state to Join me’s, a press anywhere else changing nothing; a section with no join listens for none; still React state alone — nothing stored, no cookie, nothing written to the address (BLOG-04, 2026-12-21: Join me’s the one bubble — another bubble pressed before the mark, and a section with no join, removed; the mark’s press, heard on the page, kept)', async () => {
  const live = (await BOTH).live;
  // the marks, as the page draws them: on the day's bar of the hosting row, a link to the events that wears the mark
  const page = readPage(markupOf(live));
  const marks = under(page, (e) => e.attrs['data-live-join-mark'] !== undefined);
  assert.deepEqual(marks.map((a) => [a.tag, a.attrs.href, a.attrs.class, a.attrs['data-live-join-mark'], textOf(a)]), [['a', '#live-picks', 'ts-post-chip', 'true', 'Open · Join me']], 'one mark, the hosting row’s: a link to the events');
  const body = drive(live);
  assert.equal(body.props.opens, LIVE_PLACES_JOIN_KEY, 'Join me opens first');
  const first = body.render();
  assert.deepEqual([first.pressed, first.shown], [['Join me'], ['Join me']]);
  // another bubble pressed: Dinner's row opens — BLOG-04 (2026-12-21): Join me's the one bubble
  // BLOG-04 (2026-12-21): the events section holds the hosted events alone — removed
  // the JOIN mark's press, heard on the page
  const cleanup = body.runEffect();
  assert.deepEqual(body.listeners.map(({ type }) => type), ['click'], 'one listener, for a press');
  body.press(new Landed(false));
  body.press({ closest: () => ({}) });
  assert.deepEqual([body.render().pressed, body.render().shown], [['Join me'], ['Join me']], 'a press elsewhere — or on nothing that is an element — changes nothing'); // BLOG-04 (2026-12-21): Join me's, the one bubble — [['Dinner'], ['Dinner']], Dinner's pressed before, until then
  body.press(new Landed(true));
  assert.equal(body.open(), LIVE_PLACES_JOIN_KEY, 'the JOIN mark’s press sets the one state to Join me’s');
  const joined = body.render();
  assert.deepEqual([joined.pressed, joined.shown], [['Join me'], ['Join me']], 'the JOIN mark’s press: Join me open'); // BLOG-04 (2026-12-21): Join me's the one bubble — 'the JOIN mark’s press: Join me open again, Dinner’s row hidden' until then
  // the listener goes when the body does
  body.clean(cleanup);
  assert.deepEqual(body.removed.map(({ type, fn }) => [type, fn === body.listeners[0].fn]), [['click', true]], 'its own listener taken away');
  // no join: no mark to hear, and no listener (BLOG-04, 2026-12-21: such a stop draws no events section)
  // BLOG-04 (2026-12-21): the events section holds the hosted events alone — removed
  // BLOG-04 (2026-12-21): the events section holds the hosted events alone — removed
  // BLOG-04 (2026-12-21): the events section holds the hosted events alone — removed
  // React state alone
  assert.doesNotMatch(code(BODY), /localStorage|sessionStorage|indexedDB|document\.cookie|cookies\(|history\.(?:push|replace)State|location\.(?:hash|href|search|pathname)\s*=|location\.(?:assign|replace)\(|useRouter|useSearchParams|usePathname|next\/navigation|URLSearchParams/, 'nothing stored, no cookie, nothing written to the address');
});

// ── E6 · THE INTRO ───────────────────────────────────────────────────────────────────────────────────────────────

test('E6 THE INTRO: a section that holds a place opens with “Every place on this stop, one kind at a time, with what it cost against my plan.”; one that holds a join has “Join me holds what’s coming up that you can join.” after it; with joins alone, Join me’s line alone; never “Tap one to see its day.” (BLOG-04, 2026-12-21: as each page draws it, Join me’s intro alone — the place line drawn no more, and a stop of places alone draws no events section) (STOPPAGE-01, 2026-12-21: the words alone held — the page draws no intro, PINS-01)', async () => {
  assert.deepEqual([LIVE_EVENTS_INTRO, LIVE_EVENTS_JOIN_INTRO], [PLACE_LINE, JOIN_LINE]);
  assert.deepEqual([liveEventsIntroWords({ places: true, joins: false }), liveEventsIntroWords({ places: true, joins: true }), liveEventsIntroWords({ places: false, joins: true })], [PLACE_LINE, `${PLACE_LINE} ${JOIN_LINE}`, JOIN_LINE]);
  assert.throws(() => liveEventsIntroWords({ places: false, joins: false }), (e: unknown) => e instanceof LiveStopWordsError && e.message === 'liveEventsIntroWords: the events section holds no place and no join, and is not drawn', 'a section of neither is not drawn: asked all the same, refused by name');
  for (const [what, answer] of [ // STOPPAGE-01 (2026-12-21): each page's intro out — `[what, answer, intro]` until then // BLOG-04 (2026-12-21): one row a line
    // BLOG-04 (2026-12-21): the events section holds the hosted events alone — removed
    ['both', BOTH], // STOPPAGE-01 (2026-12-21): its intro, JOIN_LINE, out // BLOG-04 (2026-12-21): Join me's intro alone — `${PLACE_LINE} ${JOIN_LINE}` until then
    ['joins alone', JOINS_ALONE], // STOPPAGE-01 (2026-12-21): its intro, JOIN_LINE, out
  ] as const) {
    const markup = markupOf((await answer).live);
    // STOPPAGE-01 (2026-12-21): each page's intro, as drawn ([intro]), goes, with `wearing` and `classesOf`, read there alone — the live page draws none now, a line BLOG-02 never changed (LiveStopView.tsx :105, PINS-01); its words, above, stand.
    assert.ok(!markup.includes('Tap one'), `${what}: without “Tap one to see its day.”`);
  }
});
