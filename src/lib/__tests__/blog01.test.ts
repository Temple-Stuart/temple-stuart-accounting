/**
 * BLOG-01 (Alex, 2026-12-20) — PAST & UPCOMING EVENTS, AND THE PAGE'S ORDER. A stop's page draws My picks and Join me as one section, the
 * events: a bubble per kind of spending (Join me first when there is a join), one row at a time, a card per place been with what
 * it cost against the plan, and Join me's cards; and the days come before the costs.
 *
 *   P1 THE PLACES     the rows that went and hold a vendor — the day rows and the stay, never a flight or another cost row — one place a
 *                     vendor within its TYPE: its visits (a stay: its nights), its dates, its stars, its money over the rows holding both
 *                     (BLOG-02, 2026-12-20: every row that holds a vendor, went or not — a place none of whose rows went holds its plan)
 *   P2 THE ORDER      a TYPE's places, the most under plan first, then stars, then the first day — over plan after, no money last; the TYPES
 *                     in the grouping's order; Join me first, its cards soonest first (BLOG-02, 2026-12-20: a TYPE's places in date order)
 *   P3 THE WORDS      the three titles and the tab; the intro with and without a join; under, over and on plan; visits and nights
 *                     (BLOG-02, 2026-12-20: one title, the total beside it; Join me's line alone with joins alone; a plan alone, no chip)
 *   P4 THE PAGE       one events section and no join section; the sections and the tabs in their order; the bubbles and the row open first;
 *                     each Join me card and its own join button; the day bars' JOIN mark
 *   P5 THE MAP LINK   the Google Maps search link of the vendor and the city, encoded, with no key; nothing of the events fetches
 *   P6 THE STATE      the open bubble is React state alone — no storage, no cookie, no URL (BLOG-02, 2026-12-20: set by a JOIN mark's press too)
 *
 * Made-up everything: the live tests' own made-up trip (liveStopFixture.ts — Port Lark, its stay and its flight in) and this file's own
 * made-up plans, vendors, TYPES, amounts, ratings and hosted events, read through the fixture's stand-in client as host04.test.ts reads
 * them. Every figure below is worked out by hand. It reads, by source, only this step's own files (src/lib/livePlaces.ts,
 * src/components/trip/LivePlaces.tsx and src/components/trip/LiveStopView.tsx) and pins no line of any file.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code } from '../sourceText';
import { FLIGHT, FROM, OWNER, STAY, TYPED, standIn, tablesOf, type Plan } from './liveStopFixture';
import { allSpanAsked, taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import { PLANNED_WORD, WENT_WORD } from '../operations/ledger';
import { SKIPPED_WORD } from '../operations/stopRecord';
import type { HostMode } from '../operations/hostedEvents';
import { liveStopsOf, type LiveStop, type LiveStopPlaceMoney, type LiveStopRow, type LiveStopsAnswer } from '../liveStops';
import { LIVE_SECTION_KEYS, LiveStopWordsError, liveEventsIntroWords, livePlaceMoneyWords, livePlanWords, liveSectionWords, liveStopsAround, liveVisitsWords } from '../liveStopWords'; // BLOG-02 (2026-12-20): the intro's words, which refuse a section of neither — liveEventsTitleWords, which went, until then
import { nightsWords } from '../tripPostPageWords';
import { LIVE_PLACES_JOIN_KEY, livePlaceMapHref, livePlacesOf, type LivePlacesWords } from '../livePlaces';
import LiveStopView, { LIVE_SECTION_IDS } from '@/components/trip/LiveStopView';
import LiveJoinButton from '@/components/trip/LiveJoinButton';

Object.assign(globalThis, { React }); // the pieces' JSX reads React as a global under tsx (blogLive01.test.ts's way)

const LEAF = 'src/lib/livePlaces.ts';
const BODY = 'src/components/trip/LivePlaces.tsx';
const VIEW = 'src/components/trip/LiveStopView.tsx';
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;

// ── THE MADE-UP STOP ─────────────────────────────────────────────────────────────────────────────────────────────
//
// The fixture's stay at Port Lark, 2027-03-04 → 2027-03-13 (nine nights), and its flight in the day before — each went — and this file's
// plans on its days, read on 2027-03-09 at 08:00 UTC: the four days before it recorded, the days after it ahead, three of them hosting.

const went = (cents: number | null, rating: number | null = null) => ({ outcome: 'done' as const, cents, rating });
/** A made-up day row: one line, a TYPE on its account, its day and clock, 90 minutes unless said, its budget in dollars. */
const row = (id: string, kind: string, account: string, day: string, start: string, dollars: number | null, more: Partial<Plan> = {}): Plan => ({ id, kind, account, day, start, minutes: 90, dollars, ...more });

/** The stay and the flight in — each went, each rated: the stay a place, the flight never one. */
const STAY_WENT: Plan = { ...STAY, record: went(34000, 4) };
const FLIGHT_WENT: Plan = { ...FLIGHT, record: went(43150, 5) };
/** One vendor, three breakfasts that went — one with no amount, one with no rating — and one skipped, rated all the same. */
const BREAKFASTS: readonly Plan[] = [
  row('bf-05', 'Breakfast', '9500', '2027-03-05', '08:00', 10, { vendor: { name: 'Saltbox Cafe' }, record: went(900, 3) }),
  row('bf-06', 'Breakfast', '9500', '2027-03-06', '08:00', 10, { vendor: { name: 'Saltbox Cafe' }, record: went(null, 5) }),
  row('bf-07', 'Breakfast', '9500', '2027-03-07', '08:00', 10, { vendor: { name: 'Saltbox Cafe' }, record: { outcome: 'skipped', rating: 1 } }),
  row('bf-08', 'Breakfast', '9500', '2027-03-08', '08:00', 12, { vendor: { name: 'Saltbox Cafe' }, record: went(1400) }),
];
/** The same vendor under another TYPE: two lunches, the second with no budget. */
const LUNCHES: readonly Plan[] = [
  row('ln-07', 'Lunch', '9500', '2027-03-07', '12:00', 15, { vendor: { name: 'Saltbox Cafe' }, record: went(1300, 2) }),
  row('ln-08', 'Lunch', '9500', '2027-03-08', '12:00', null, { vendor: { name: 'Saltbox Cafe' }, record: went(1100, 4) }),
];
/** Eight dinners, each its own place: three $5.00 under with their stars and days, one $1.00 under, one on plan, one over, two with no amount. */
const DINNERS: readonly Plan[] = [
  row('dn-anchor', 'Dinner', '9500', '2027-03-05', '19:00', 30, { vendor: { name: 'Anchor Rooms' }, record: went(2500, 4) }),
  row('dn-gull', 'Dinner', '9500', '2027-03-05', '21:00', 30, { vendor: { name: 'Gull & Fig' }, record: went(3000) }),
  row('dn-cove', 'Dinner', '9500', '2027-03-06', '19:00', 30, { vendor: { name: 'Cove Kitchen' }, record: went(2500, 2) }),
  row('dn-brine', 'Dinner', '9500', '2027-03-06', '21:00', 20, { vendor: { name: 'Brine Bar' }, record: went(2300, 5) }),
  row('dn-driftwood', 'Dinner', '9500', '2027-03-07', '19:00', 30, { vendor: { name: 'Driftwood Grill' }, record: went(2500, 4) }),
  row('dn-quay', 'Dinner', '9500', '2027-03-07', '21:00', 20, { vendor: { name: 'Quay Noodles' }, record: went(null, 5) }),
  row('dn-pebble', 'Dinner', '9500', '2027-03-08', '19:00', 30, { vendor: { name: 'Pebble Bistro' }, record: went(2900, 5) }),
  row('dn-mussel', 'Dinner', '9500', '2027-03-08', '21:00', 20, { vendor: { name: 'Mussel Shack' }, record: went(null, 1) }),
];
/** A booking of its own day alone — a day row, so a place; one of two days — a cost row, so none; ground transport — a cost row; a row with no vendor. */
const FERRY = row('ferry', 'Island Ferry', '9960', '2027-03-06', '10:00', 15, { minutes: 60, covers: ['2027-03-06', '2027-03-07'], vendor: { name: 'Gannet Ferries' }, record: went(1500) });
const KAYAKS = row('kayaks', 'Kayak Hire', '9960', '2027-03-05', '10:00', 40, { minutes: 120, covers: ['2027-03-05', '2027-03-07'], vendor: { name: 'Reed Kayaks' }, record: went(3800, 5) });
const TAXI = row('taxi', 'Water Taxi', '9600', '2027-03-05', '07:00', 12, { minutes: 30, vendor: { name: 'Tern Taxis' }, record: went(1200, 3) });
const WALK = row('walk', 'Beach Walk', '9960', '2027-03-05', '16:00', 0, { minutes: 60, record: went(0) });
/** An account of none of the five — after them, by its code. */
const SHOW = row('show', 'Puppet Show', '9400', '2027-03-08', '16:30', 20, { vendor: { name: 'Lark Theatre' }, record: went(1800) });
/** Three rows ahead, each hosting — listed out of their order: the swim the latest, the sail the soonest; the supper's vendor is a place still ahead (BLOG-02, 2026-12-20: no place, not having gone, until then). */
const SWIM = row('swim', 'Sunrise Swim', '9960', '2027-03-11', '06:30', 0, { minutes: 60 });
const SUPPER = row('supper', 'Supper', '9500', '2027-03-10', '19:00', 25, { vendor: { name: 'Tin Lantern' } });
const SAIL = row('sail', 'Sunset Sail', '9960', '2027-03-10', '17:00', 30);
const PLANS: readonly Plan[] = [FLIGHT_WENT, STAY_WENT, TAXI, KAYAKS, WALK, ...BREAKFASTS, ...DINNERS, ...LUNCHES, FERRY, SHOW, SWIM, SUPPER, SAIL];

/** A hosted event as its table holds it, on its plan's one line at that line's own instant (host04.test.ts's shape) — no guest. */
interface DbEvent { readonly id: string; readonly routine_id: null; readonly step_id: string; readonly occurrence_at: Date; readonly mode: HostMode; readonly spots: number | null; readonly rsvp_by: Date | null; readonly invite: string | null; readonly guests: readonly { readonly status: string }[] }
const eventOf = (plan: Plan, mode: HostMode, invite: string): DbEvent => ({ id: `ev-${plan.id}`, routine_id: null, step_id: `${plan.id}-line`, occurrence_at: new Date(`${plan.day}T${plan.start}:00.000Z`), mode, spots: mode === 'apply' ? 4 : null, rsvp_by: null, invite, guests: [] });
/** Three modes, so each card's button says its own words. */
const EVENTS: readonly DbEvent[] = [eventOf(SWIM, 'idea', 'A swim at first light (made up)'), eventOf(SUPPER, 'apply', 'A table for five (made up)'), eventOf(SAIL, 'open', 'Sail out with me (made up)')];

/** The read: the sheet's span, the sheet's answer, the pure reader — at one instant, with the hosted events handed in. */
async function readWith(plans: readonly Plan[], events: readonly DbEvent[], now: string): Promise<LiveStopsAnswer> {
  const db = standIn({ ...tablesOf(plans), operations_hosted_events: events });
  const today = now.slice(0, 10);
  const span = await allSpanAsked(db, OWNER, today);
  if (!span.ok) return assert.fail(`the made-up sheet's span was refused: ${span.message}`);
  const answer = await taskLedgerAnswerOf(db, OWNER, { from: span.from, to: span.to }, new Date(now));
  return liveStopsOf(answer.sheet, TYPED, { today, readAt: now });
}
const NOW = '2027-03-09T08:00:00.000Z';
/** The stop he is in: places been and joins ahead. */
const BOTH = readWith(PLANS, EVENTS, NOW);
/** The same stop, nothing hosted: places alone. */
const PLACES_ALONE = readWith(PLANS, [], NOW);
/** Before the stop: nothing recorded, the three rows hosting — joins, and the two places on the plan, the stay's and the supper's, still ahead (BLOG-02, 2026-12-20: joins alone until then). */
const JOINS_ALONE = readWith([STAY, FLIGHT, SWIM, SUPPER, SAIL], EVENTS, '2027-03-01T08:00:00.000Z');
/** A stay of one night that went — and nothing else. */
const ONE_NIGHT = readWith([{ ...STAY, covers: [FROM, '2027-03-05'], dollars: 45, record: went(4000) }], [], '2027-03-06T08:00:00.000Z');

const stopOf = (answer: LiveStopsAnswer): LiveStop => { assert.equal(answer.stops.length, 1, 'one live stop'); return answer.stops[0]; };
const eventsOf = (answer: LiveStopsAnswer): LivePlacesWords => { const events = livePlacesOf(stopOf(answer), answer.readAt); /* BLOG-02 (2026-12-20): read when the answer was — livePlacesOf(stopOf(answer)) until then */ if (events === null) return assert.fail('the stop draws its events'); return events; };
/** Every row a stop hands: its days' rows, then its cost rows. */
const rowsOf = (stop: LiveStop): LiveStopRow[] => [...stop.days.flatMap((day) => day.rows), ...stop.costs.map((cost) => cost.row)];
const money = (actualCents: number, budgetCents: number): LiveStopPlaceMoney => ({ actualCents, budgetCents, differenceCents: actualCents - budgetCents });

// ── A RENDERED PAGE, READ ────────────────────────────────────────────────────────────────────────────────────────

/** An element of a rendered page: its tag, its attributes and what it holds — elements and runs of text, in order. */
interface El { readonly tag: string; readonly attrs: Readonly<Record<string, string>>; readonly kids: (El | string)[] }
const plain = (s: string): string => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, '\'').replace(/&amp;/g, '&');
/** Markup read whole: every tag closed by its own, every character accounted for. */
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
  assert.equal(at, html.length, `the markup was read to its end — it stopped at ${at}`);
  assert.equal(open.length, 1, 'every tag is closed');
  return page;
}
const elements = (el: El): El[] => el.kids.filter((kid): kid is El => typeof kid !== 'string');
const under = (el: El, pass: (e: El) => boolean): El[] => elements(el).flatMap((kid) => [...(pass(kid) ? [kid] : []), ...under(kid, pass)]);
const classesOf = (el: El): string[] => (el.attrs.class === undefined ? [] : el.attrs.class.split(' '));
const wearing = (el: El, cls: string): El[] => under(el, (e) => classesOf(e).includes(cls));
const textOf = (node: El | string): string => (typeof node === 'string' ? node : node.kids.map(textOf).join(''));
const only = (els: El[], what: string): El => { assert.equal(els.length, 1, `one ${what}`); return els[0]; };
const sectionsOf = (page: El): El[] => under(page, (e) => e.tag === 'section' && classesOf(e).includes('ts-post-section'));
const pageOf = (answer: LiveStopsAnswer): El => readPage(renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null })));
const eventsSection = (page: El): El => only(sectionsOf(page).filter((s) => s.attrs.id === 'live-picks'), 'events section');
/** The events' rows, each as its head's words and its cards' names — in the order drawn. */
const rowsDrawn = (section: El): { head: string[]; names: string[]; hidden: boolean }[] => wearing(section, 'ts-live-events__row').map((r) => ({
  head: wearing(r, 'ts-live-events__head').flatMap((head) => elements(head).map(textOf)),
  names: wearing(r, 'ts-live-events__card').map((card) => textOf(only([...wearing(card, 'ts-live-events__name'), ...wearing(card, 'ts-live-words__name')], 'name'))),
  hidden: r.attrs.hidden !== undefined,
}));
const bubblesDrawn = (section: El): [string, string, string][] => wearing(section, 'ts-live-events__bubble').map((b) => [textOf(b.kids[0]), textOf(only(wearing(b, 'ts-live-events__count'), 'count')), b.attrs['aria-pressed']]);
/** A place's card, found by its name. */
const cardOf = (section: El, vendor: string, kind: string): El => {
  const r = only(wearing(section, 'ts-live-events__row').filter((one) => wearing(one, 'ts-live-events__kind').some((k) => textOf(k) === kind)), `${kind}'s row`);
  return only(wearing(r, 'ts-live-events__card').filter((card) => wearing(card, 'ts-live-events__name').some((a) => textOf(a) === vendor)), `${vendor}'s card`);
};

// ── P1 · THE PLACES ──────────────────────────────────────────────────────────────────────────────────────────────

test('P1 THE PLACES: every row that holds a vendor, went or not (BLOG-02, 2026-12-20: only rows that went and hold a vendor until then) — the day rows and the stay, never the flight, a booking of two days or ground transport, however rated — one place a vendor within its TYPE (the same vendor under two TYPES is two places); its visits — its rows that went —, a stay its nights (its booking days), its first and last days; its stars from its newest went row that holds a rating; its money over its rows that went and hold both a budget and an actual, none when none does — and then its plan, summed over its rows that hold one (BLOG-02, 2026-12-20)', async () => {
  const stop = stopOf(await BOTH);
  const been = Object.fromEntries(stop.places.flatMap((type) => type.places.map((place) => [`${type.kind} · ${place.vendor}`, [place.visits, place.nights, place.first, place.last, place.stars, place.money]])));
  assert.deepEqual(been, {
    'Harbor Hostel · Harbor Hostel': [1, 9, '2027-03-04', '2027-03-04', 4, money(34000, 36000)],
    'Breakfast · Saltbox Cafe': [3, null, '2027-03-05', '2027-03-08', 5, money(2300, 2200)],
    'Lunch · Saltbox Cafe': [2, null, '2027-03-07', '2027-03-08', 4, money(1300, 1500)],
    'Dinner · Anchor Rooms': [1, null, '2027-03-05', '2027-03-05', 4, money(2500, 3000)],
    'Dinner · Gull & Fig': [1, null, '2027-03-05', '2027-03-05', null, money(3000, 3000)],
    'Dinner · Cove Kitchen': [1, null, '2027-03-06', '2027-03-06', 2, money(2500, 3000)],
    'Dinner · Brine Bar': [1, null, '2027-03-06', '2027-03-06', 5, money(2300, 2000)],
    'Dinner · Driftwood Grill': [1, null, '2027-03-07', '2027-03-07', 4, money(2500, 3000)],
    'Dinner · Quay Noodles': [1, null, '2027-03-07', '2027-03-07', 5, null],
    'Dinner · Pebble Bistro': [1, null, '2027-03-08', '2027-03-08', 5, money(2900, 3000)],
    'Dinner · Mussel Shack': [1, null, '2027-03-08', '2027-03-08', 1, null],
    'Island Ferry · Gannet Ferries': [1, null, '2027-03-06', '2027-03-06', null, money(1500, 1500)],
    'Puppet Show · Lark Theatre': [1, null, '2027-03-08', '2027-03-08', null, money(1800, 2000)],
    'Supper · Tin Lantern': [0, null, '2027-03-10', '2027-03-10', null, null], // BLOG-02 (2026-12-20): a place still ahead — no visit, no money; its plan below
  }, 'each place on the plan, been or still ahead, and nothing else'); // BLOG-02 (2026-12-20): 'each place I have been, and nothing else' until then
  assert.deepEqual(stop.places.flatMap((type) => type.places.filter((place) => place.planCents !== null).map((place) => [type.kind, place.vendor, place.planCents])), [['Dinner', 'Quay Noodles', 2000], ['Dinner', 'Mussel Shack', 2000], ['Supper', 'Tin Lantern', 2500]], 'BLOG-02 (2026-12-20): a place with no money against its plan holds its plan, summed over its rows that hold one; every other place none');
  // what was left out, and why: each row below holds a vendor — or went — and is no place
  const rows = rowsOf(stop);
  const rowOf = (kind: string, day: string): LiveStopRow => { const found = rows.filter((r) => r.kind === kind && r.day === day); assert.equal(found.length, 1, `one ${kind} on ${day}`); return found[0]; };
  for (const [kind, day, vendor, why] of [['Flight', '2027-03-03', 'Lowland Air', 'a flight'], ['Kayak Hire', '2027-03-05', 'Reed Kayaks', 'a booking of two days — a cost row'], ['Water Taxi', '2027-03-05', 'Tern Taxis', 'ground transport — a cost row']] as const) {
    const r = rowOf(kind, day);
    assert.deepEqual([r.went, r.vendor, r.inDay, r.stay, r.stars !== null], [WENT_WORD, vendor, false, false, true], `${kind}: it went, rated, at a vendor — ${why}`);
    assert.ok(!stop.places.some((type) => type.places.some((place) => place.vendor === vendor)), `${vendor}: no place — ${why}`);
  }
  const ferry = rowOf('Island Ferry', '2027-03-06');
  assert.deepEqual([ferry.covers === null ? null : ferry.covers.days, ferry.inDay], [1, true], 'a booking of its own day alone is a day row, so a place');
  assert.deepEqual([rowOf('Breakfast', '2027-03-07').went, rowOf('Breakfast', '2027-03-07').stars], [SKIPPED_WORD, 1], 'the skipped breakfast, rated: no visit, and its rating no star of the place');
  assert.deepEqual([rowOf('Supper', '2027-03-10').went, rowOf('Supper', '2027-03-10').vendor], [PLANNED_WORD, 'Tin Lantern'], 'the supper ahead, at a vendor: a place, still ahead'); // BLOG-02 (2026-12-20): 'the supper ahead, at a vendor: no place, not having gone' until then
  assert.deepEqual([rowOf('Beach Walk', '2027-03-05').went, rowOf('Beach Walk', '2027-03-05').vendor], [WENT_WORD, null], 'the walk went with no vendor: no place');
  assert.deepEqual(stop.places.map((type) => type.kind).filter((kind) => ['Flight', 'Kayak Hire', 'Water Taxi', 'Beach Walk', 'Sunrise Swim', 'Sunset Sail'].includes(kind)), [], 'a TYPE that holds no place is left out'); // BLOG-02 (2026-12-20): the supper's TYPE holds a place — 'Supper' among them until then
  // a stay's nights are its booking days: the stay of one night
  const oneNight = stopOf(await ONE_NIGHT);
  assert.deepEqual(oneNight.places.map((type) => [type.kind, type.places.map((place) => [place.vendor, place.visits, place.nights, place.money])]), [['Harbor Hostel', [['Harbor Hostel', 1, 1, money(4000, 4500)]]]]);
  // a TYPE's money: its places' that hold money, summed — none when none does
  const dinner = stop.places.filter((type) => type.kind === 'Dinner');
  assert.deepEqual(dinner.map((type) => type.money), [money(15700, 17000)], 'the dinners with an amount, summed: Quay Noodles and Mussel Shack hold none');
});

// ── P2 · THE ORDER ───────────────────────────────────────────────────────────────────────────────────────────────

test('P2 THE ORDER: a TYPE’s places in date order, the earliest first day first, a tie as first seen (BLOG-02, 2026-12-20: the most under plan first, then more stars, then the first day — on plan and over plan after, a place with no money last, more stars first among them — until then); the TYPES in the grouping’s account order, within an account the TYPE with the most places first, a tie in first-seen order, an account of none of the five after them; the bubbles Join me first, then each TYPE; Join me’s cards soonest first, however the rows were listed', async () => {
  const stop = stopOf(await BOTH);
  assert.deepEqual(stop.places.find((type) => type.kind === 'Dinner')?.places.map((place) => place.vendor), ['Anchor Rooms', 'Gull & Fig', 'Cove Kitchen', 'Brine Bar', 'Driftwood Grill', 'Quay Noodles', 'Pebble Bistro', 'Mussel Shack'], 'the 5th at 7pm and 9pm, the 6th, the 7th, the 8th, each day’s as first seen'); // BLOG-02 (2026-12-20): date order — ['Anchor Rooms', 'Driftwood Grill', 'Cove Kitchen', 'Pebble Bistro', 'Gull & Fig', 'Brine Bar', 'Quay Noodles', 'Mussel Shack'], the most under plan first, until then
  assert.deepEqual(stop.places.map((type) => [type.category, type.kind, type.places.length]), [
    ['Trip Lodging', 'Harbor Hostel', 1],
    ['Trip Meals', 'Dinner', 8], ['Trip Meals', 'Breakfast', 1], ['Trip Meals', 'Lunch', 1], ['Trip Meals', 'Supper', 1], // BLOG-02 (2026-12-20): and the supper's, a place still ahead, after Lunch, as first seen
    ['Trip Outings', 'Island Ferry', 1],
    ['Trip Shows', 'Puppet Show', 1],
  ], 'the stay’s account, then the meals’ — Dinner first, its eight places, though Breakfast was seen before it; Breakfast before Lunch, one place each, as first seen — then the outings’, then Trip Shows, of none of the five');
  const events = eventsOf(await BOTH);
  assert.deepEqual(events.bubbles.map((bubble) => [bubble.key, bubble.label, bubble.count]), [[LIVE_PLACES_JOIN_KEY, 'Join me', 3], ['type-0', 'Harbor Hostel', 1], ['type-1', 'Dinner', 8], ['type-2', 'Breakfast', 1], ['type-3', 'Lunch', 1], ['type-4', 'Supper', 1], ['type-5', 'Island Ferry', 1], ['type-6', 'Puppet Show', 1]], 'Join me first, then each TYPE, each with its count'); // BLOG-02 (2026-12-20): and Supper's — six TYPES until then
  assert.deepEqual(events.joins.map((join) => [join.item.date, join.kind, join.facts.eventId]), [['2027-03-10', 'Sunset Sail', 'ev-sail'], ['2027-03-10', 'Supper', 'ev-supper'], ['2027-03-11', 'Sunrise Swim', 'ev-swim']], 'soonest first: the sail at 5pm, the supper at 7pm, the swim the next morning');
  // the page draws them so
  const section = eventsSection(pageOf(await BOTH));
  assert.deepEqual(bubblesDrawn(section).map(([label, n]) => [label, n]), [['Join me', '3'], ['Harbor Hostel', '1'], ['Dinner', '8'], ['Breakfast', '1'], ['Lunch', '1'], ['Supper', '1'], ['Island Ferry', '1'], ['Puppet Show', '1']]); // BLOG-02 (2026-12-20): and Supper's
  assert.deepEqual(rowsDrawn(section).map((r) => r.names), [events.joins.map((join) => join.item.name), ['Harbor Hostel'], ['Anchor Rooms', 'Gull & Fig', 'Cove Kitchen', 'Brine Bar', 'Driftwood Grill', 'Quay Noodles', 'Pebble Bistro', 'Mussel Shack'], ['Saltbox Cafe'], ['Saltbox Cafe'], ['Tin Lantern'], ['Gannet Ferries'], ['Lark Theatre']]); // BLOG-02 (2026-12-20): the dinners in date order, and Supper's row — the most under plan first, and no Supper, until then
  assert.deepEqual(under(section, (e) => e.attrs['data-live-join'] !== undefined).map((card) => card.attrs['data-live-join']), ['2027-03-10', '2027-03-10', '2027-03-11'], 'Join me’s cards, soonest first');
});

// ── P3 · THE WORDS ───────────────────────────────────────────────────────────────────────────────────────────────

const INTRO = 'Every place on this stop, one kind at a time, with what it cost against my plan.'; // BLOG-02 (2026-12-20): every place on the plan, without “Tap one to see its day.” — 'Every place I’ve been on this stop, one kind at a time, with what it cost against my plan. Tap one to see its day.' until then
const JOIN_LINE = 'Join me holds what’s coming up that you can join.'; // BLOG-02 (2026-12-20): a line of its own, joined after the place line by a space — ' Join me holds …', its space first, until then

test('P3 THE WORDS: the section’s tab “Events” and its one title, “Past & Upcoming Events.”, whatever it holds (BLOG-02, 2026-12-20: its three titles by what it holds — “Past & Upcoming Events.”, “Past Events.”, “Upcoming Events.” — until then); the total beside the title, never in it (BLOG-02, 2026-12-20: on the title’s line until then); its intro, and Join me’s line after it with a join — with joins alone, Join me’s alone (BLOG-02, 2026-12-20); a card’s money, “$X under”, “$X over” or “on plan” — and with no money against its plan, “plan $X” alone, no chip (BLOG-02, 2026-12-20) —, a TYPE’s and the section’s “$X under plan”, “$X over plan” or “on plan”; “1 visit” and “N visits”, “1 night” and “N nights”', async () => {
  const stop = stopOf(await BOTH);
  assert.deepEqual(liveSectionWords('picks', stop, { places: true, joins: true }), { tab: 'Events', eyebrow: 'The events', title: 'Past & Upcoming Events.', intro: `${INTRO} ${JOIN_LINE}` }); // BLOG-02 (2026-12-20): the two lines joined by a space — `${INTRO}${JOIN_LINE}` until then
  assert.deepEqual(liveSectionWords('picks', stop, { places: true, joins: false }), { tab: 'Events', eyebrow: 'The events', title: 'Past & Upcoming Events.', intro: INTRO }); // BLOG-02 (2026-12-20): the one title — 'Past Events.' until then
  assert.deepEqual(liveSectionWords('picks', stop, { places: false, joins: true }), { tab: 'Events', eyebrow: 'The events', title: 'Past & Upcoming Events.', intro: JOIN_LINE }); // BLOG-02 (2026-12-20): the one title, and Join me's line alone — 'Upcoming Events.' and `${INTRO}${JOIN_LINE}` until then
  assert.throws(() => liveEventsIntroWords({ places: false, joins: false }), (e: unknown) => e instanceof LiveStopWordsError && e.message === 'liveEventsIntroWords: the events section holds no place and no join, and is not drawn', 'a section that holds neither is not drawn: asked all the same, it is refused by name'); // BLOG-02 (2026-12-20): by the intro's words — the title is one — liveEventsTitleWords, 'liveEventsTitleWords: …', until then
  // as each page draws them: its tab, its title and the total beside it, its intro — BLOG-02 (2026-12-20): the title alone in the h2, the total a line of its own after it (its title with the total on its line until then); every place on the plan counted — the supper ahead among them, and before the stop the stay and the supper (13 and none until then)
  for (const [answer, total, intro] of [
    [BOTH, '14 places · $36.00 under plan', `${INTRO} ${JOIN_LINE}`],
    [PLACES_ALONE, '14 places · $36.00 under plan', INTRO],
    [JOINS_ALONE, '2 places', `${INTRO} ${JOIN_LINE}`],
  ] as const) {
    const page = pageOf(await answer);
    const section = eventsSection(page);
    assert.deepEqual([section.attrs['aria-label'], wearing(section, 'ts-post-section__title').map(textOf), wearing(section, 'ts-live-events__total').map(textOf), wearing(section, 'ts-post-section__intro').map(textOf)], ['Events', ['Past & Upcoming Events.'], [total], [intro]], total);
    assert.deepEqual(wearing(page, 'ts-post-tab').filter((a) => a.attrs.href === '#live-picks').map(textOf), ['Events'], `${total}: its tab`);
  }
  // money: a card's line and chip — the chip's class its sign — and a TYPE's head
  assert.deepEqual(livePlaceMoneyWords(money(2300, 2200)), { line: '$23.00 · plan $22.00', chip: '$1.00 over', sign: 'over' });
  assert.deepEqual(livePlaceMoneyWords(money(34000, 36000)), { line: '$340.00 · plan $360.00', chip: '$20.00 under', sign: 'under' });
  assert.deepEqual(livePlaceMoneyWords(money(3000, 3000)), { line: '$30.00 · plan $30.00', chip: 'on plan', sign: 'even' }, 'at the plan exactly: on plan, and no colour of under or over');
  assert.deepEqual([livePlanWords(money(15700, 17000)), livePlanWords(money(2300, 2200)), livePlanWords(money(1500, 1500))], ['$13.00 under plan', '$1.00 over plan', 'on plan']);
  const section = eventsSection(pageOf(await BOTH));
  const moneyOf = (card: El): (string | undefined)[][][] => wearing(card, 'ts-live-events__money').map((line) => elements(line).map((e) => [e.attrs.class, textOf(e)]));
  assert.deepEqual(moneyOf(cardOf(section, 'Saltbox Cafe', 'Breakfast')), [[[undefined, '$23.00 · plan $22.00'], ['ts-live-events__chip ts-live-events__chip--over', '$1.00 over']]]);
  assert.deepEqual(moneyOf(cardOf(section, 'Harbor Hostel', 'Harbor Hostel')), [[[undefined, '$340.00 · plan $360.00'], ['ts-live-events__chip ts-live-events__chip--under', '$20.00 under']]]);
  assert.deepEqual(moneyOf(cardOf(section, 'Gull & Fig', 'Dinner')), [[[undefined, '$30.00 · plan $30.00'], ['ts-live-events__chip ts-live-events__chip--even', 'on plan']]]);
  assert.deepEqual(moneyOf(cardOf(section, 'Quay Noodles', 'Dinner')), [[[undefined, 'plan $20.00']]], 'a place with no money against its plan draws its plan alone, no chip'); // BLOG-02 (2026-12-20): [], 'a place with no money draws no money line', until then
  const heads = rowsDrawn(section).map((r) => r.head);
  assert.deepEqual(heads, [[], ['Trip Lodging', 'Harbor Hostel', '1 place', '$20.00 under plan'], ['Trip Meals', 'Dinner', '8 places', '$13.00 under plan'], ['Trip Meals', 'Breakfast', '1 place', '$1.00 over plan'], ['Trip Meals', 'Lunch', '1 place', '$2.00 under plan'], ['Trip Meals', 'Supper', '1 place'], ['Trip Outings', 'Island Ferry', '1 place', 'on plan'], ['Trip Shows', 'Puppet Show', '1 place', '$2.00 under plan']], 'Join me’s row has no head; a TYPE’s says its account, its TYPE, its places counted and its money against the plan'); // BLOG-02 (2026-12-20): and Supper's, its place still ahead, no money against the plan
  // visits and nights, and the dates beside them
  assert.deepEqual([liveVisitsWords(1), liveVisitsWords(3), nightsWords(1), nightsWords(9)], ['1 visit', '3 visits', '1 night', '9 nights']);
  const lineOf = (card: El): string[][] => wearing(card, 'ts-live-events__line').map((line) => elements(line).map(textOf));
  assert.deepEqual(lineOf(cardOf(section, 'Saltbox Cafe', 'Breakfast')), [['Mar 5–8, 2027', '3 visits']]);
  assert.deepEqual(lineOf(cardOf(section, 'Saltbox Cafe', 'Lunch')), [['Mar 7–8, 2027', '2 visits']]);
  assert.deepEqual(lineOf(cardOf(section, 'Anchor Rooms', 'Dinner')), [['Mar 5, 2027', '1 visit']]);
  assert.deepEqual(lineOf(cardOf(section, 'Harbor Hostel', 'Harbor Hostel')), [['Mar 4, 2027', '9 nights']]);
  assert.deepEqual(lineOf(cardOf(eventsSection(pageOf(await ONE_NIGHT)), 'Harbor Hostel', 'Harbor Hostel')), [['Mar 4, 2027', '1 night']]);
  // stars: the newest rated went row's, in the sheet's own stars; none drawn where none
  assert.deepEqual([wearing(cardOf(section, 'Saltbox Cafe', 'Breakfast'), 'ts-live-events__stars').map(textOf), wearing(cardOf(section, 'Gull & Fig', 'Dinner'), 'ts-live-events__stars').map(textOf)], [['★★★★★'], []]);
});

// ── P4 · THE PAGE ────────────────────────────────────────────────────────────────────────────────────────────────

test('P4 THE PAGE: one events section (id live-picks, its tab Events) and no join section; no Join me and no My picks tab; the sections in the order routine, the events, the days, the costs, each numbered so, and the tabs in that order; the bubbles; Join me open first when there is a join, else the first TYPE, every other row hidden; each Join me card its TYPE’s band, what a join entry draws and its own join button; the day bars’ JOIN mark says Join me and links #live-picks, and carries data-live-join-mark (BLOG-02, 2026-12-20); every place on the plan a TYPE’s bubble and row — Supper’s among them, and before the stop the stay’s and the supper’s beside Join me (BLOG-02, 2026-12-20); the days’ tab and small heading the itinerary’s own (ITIN-01, 2026-12-20: the typed post’s until then)', async () => {
  assert.deepEqual(LIVE_SECTION_KEYS, ['routine', 'picks', 'journal', 'costs'], 'the days before the costs; no join');
  assert.deepEqual(LIVE_SECTION_IDS, { routine: 'live-routine', picks: 'live-picks', costs: 'live-costs', journal: 'live-journal' });
  const page = pageOf(await BOTH);
  assert.deepEqual(sectionsOf(page).map((s) => [s.attrs.id, s.attrs['aria-label'], s.attrs['data-trip-post-section'], wearing(s, 'ts-post-section__eyebrow').map(textOf)[0]]), [
    ['live-routine', 'Daily routine', 'routine', '01 / How I structure my day'],
    ['live-picks', 'Events', 'picks', '02 / The events'],
    ['live-journal', 'Trip itinerary', 'days', '03 / The itinerary'], // ITIN-01 (2026-12-20): the itinerary's own tab and small heading — 'Daily journal' and '03 / Day by day', the typed post's, until then
    ['live-costs', 'Costs', 'cost', '04 / Transparent spending'],
  ], 'routine, the events, the days, the costs');
  assert.deepEqual(wearing(page, 'ts-post-tab').map((a) => [a.attrs.href, textOf(a)]), [['#live-routine', 'Daily routine'], ['#live-picks', 'Events'], ['#live-journal', 'Trip itinerary'], ['#live-costs', 'Costs']], 'the tabs in that order'); // ITIN-01 (2026-12-20): the days' tab the itinerary's own, 'Trip itinerary' — 'Daily journal', the typed post's, until then
  assert.deepEqual(under(page, (e) => e.attrs.id === 'live-join' || e.attrs['data-trip-post-section'] === 'join' || e.attrs.href === '#live-join'), [], 'no join section, and nothing that opens one');
  assert.deepEqual(wearing(page, 'ts-post-tab').map(textOf).filter((tab) => tab === 'Join me' || tab === 'My picks'), [], 'no Join me tab and no My picks tab');
  // the bubbles, and the row open first
  const section = eventsSection(page);
  assert.deepEqual(bubblesDrawn(section), [['Join me', '3', 'true'], ['Harbor Hostel', '1', 'false'], ['Dinner', '8', 'false'], ['Breakfast', '1', 'false'], ['Lunch', '1', 'false'], ['Supper', '1', 'false'], ['Island Ferry', '1', 'false'], ['Puppet Show', '1', 'false']], 'Join me open first when there is a join'); // BLOG-02 (2026-12-20): and Supper's
  assert.deepEqual(wearing(section, 'ts-live-events__bubble').map((b) => [b.tag, b.attrs.type, b.attrs.class]), [['button', 'button', 'ts-live-events__bubble ts-live-events__bubble--on'], ...Array.from({ length: 7 }, () => ['button', 'button', 'ts-live-events__bubble'])]); // BLOG-02 (2026-12-20): seven TYPES — six until then
  assert.deepEqual(rowsDrawn(section).map((r) => r.hidden), [false, true, true, true, true, true, true, true], 'its row shown, every other row hidden'); // BLOG-02 (2026-12-20): and Supper's, hidden
  const alone = eventsSection(pageOf(await PLACES_ALONE));
  assert.deepEqual(bubblesDrawn(alone).map(([label, , pressed]) => [label, pressed]), [['Harbor Hostel', 'true'], ['Dinner', 'false'], ['Breakfast', 'false'], ['Lunch', 'false'], ['Supper', 'false'], ['Island Ferry', 'false'], ['Puppet Show', 'false']], 'nothing to join: no Join me, and the first TYPE open'); // BLOG-02 (2026-12-20): and Supper's
  assert.deepEqual(rowsDrawn(alone).map((r) => r.hidden), [false, true, true, true, true, true, true]); // BLOG-02 (2026-12-20): and Supper's, hidden
  assert.deepEqual(under(alone, (e) => e.attrs['data-live-joins'] !== undefined || e.attrs['data-live-join'] !== undefined), [], 'and no Join me card');
  const ahead = eventsSection(pageOf(await JOINS_ALONE));
  assert.deepEqual([bubblesDrawn(ahead), rowsDrawn(ahead).map((r) => r.hidden)], [[['Join me', '3', 'true'], ['Harbor Hostel', '1', 'false'], ['Supper', '1', 'false']], [false, true, true]], 'before the stop: Join me, open, and the two places still ahead, hidden'); // BLOG-02 (2026-12-20): the stay and the supper are places on the plan — [[['Join me', '3', 'true']], [false]], 'joins alone: Join me, open', until then
  // each Join me card: its TYPE's band, what a join entry draws, and its own join button
  const events = eventsOf(await BOTH);
  const list = only(under(section, (e) => e.attrs['data-live-joins'] !== undefined), 'Join me’s list');
  assert.deepEqual([list.tag, list.attrs.class, list.attrs['aria-label'], list.attrs['data-live-joins']], ['ul', 'ts-live-events__cards', 'Join me', 'true']);
  const cards = elements(list);
  assert.equal(cards.length, 3);
  cards.forEach((card, at) => {
    const join = events.joins[at];
    const [band, head, ...rest] = elements(card);
    const button = rest[rest.length - 1];
    assert.deepEqual([card.tag, card.attrs.class, card.attrs['data-live-join']], ['li', 'ts-live-events__card', join.item.date], `${join.kind}: a card of the list`);
    assert.deepEqual([band.tag, classesOf(band)[0], band.attrs['aria-hidden'], band.kids], ['span', 'ts-live-events__band', 'true', []], `${join.kind}: its band first, its TYPE's ink`);
    assert.deepEqual(elements(head).map((e) => [e.tag, e.attrs.class, e.attrs.href, e.attrs['data-live-pick'], textOf(e)]), [['span', 'ts-post-chip__kind', undefined, undefined, join.item.kind], ['a', 'ts-live-words__name', '#live-journal', join.item.date, join.item.name], ['span', 'ts-live-words__when', undefined, undefined, join.item.when], ['span', 'ts-live-words__state', undefined, undefined, join.item.mode]], `${join.kind}: its TYPE, its name opening its day, when, its mode`);
    assert.deepEqual(rest.slice(0, -1).map((line) => [line.attrs['data-live-join-line'], ...elements(line).map(textOf)]), join.item.lines.map((line) => [line.key, line.label, line.text]), `${join.kind}: its lines`);
    assert.deepEqual(button, elements(readPage(renderToStaticMarkup(React.createElement(LiveJoinButton, join.facts))))[0], `${join.kind}: its own join button, last`);
  });
  assert.equal(new Set(cards.map((card) => textOf(elements(card)[elements(card).length - 1]))).size, 3, 'three modes: each button says its own words');
  // the day bars' JOIN mark: Join me, opening the events
  const marks = under(only(sectionsOf(page).filter((s) => s.attrs.id === 'live-journal'), 'days'), (e) => e.tag === 'a' && classesOf(e).includes('ts-post-chip'));
  assert.equal(marks.length, 3, 'a mark a hosting row');
  for (const mark of marks) assert.deepEqual([mark.attrs.href, mark.attrs['data-live-join-mark'], textOf(mark).endsWith(' · Join me')], ['#live-picks', 'true', true], `${textOf(mark)}: says Join me and opens the events — on Join me`); // BLOG-02 (2026-12-20): and data-live-join-mark, by which the events open on Join me — its href and its words until then
});

// ── P5 · THE MAP LINK ────────────────────────────────────────────────────────────────────────────────────────────

test('P5 THE MAP LINK: Google Maps’ search URL with the vendor and the stop’s city, encoded — nothing but api and the query, no key — on every card, in a new tab with rel noopener noreferrer; nothing in livePlaces.ts or LivePlaces.tsx fetches', async () => {
  assert.equal(livePlaceMapHref('Gull & Fig', 'Port Lark'), 'https://www.google.com/maps/search/?api=1&query=Gull%20%26%20Fig%2C%20Port%20Lark');
  const stop = stopOf(await BOTH);
  assert.equal(stop.place.city, 'Port Lark');
  const maps = wearing(eventsSection(pageOf(await BOTH)), 'ts-live-events__map');
  const vendors = stop.places.flatMap((type) => type.places.map((place) => place.vendor));
  assert.equal(maps.length, 14, 'a map link a place, none on a Join me card'); // BLOG-02 (2026-12-20): and the supper's, a place still ahead — 13 until then
  assert.deepEqual(maps.map((a) => a.attrs.href), vendors.map((vendor) => livePlaceMapHref(vendor, 'Port Lark')));
  maps.forEach((a, at) => {
    const url = new URL(a.attrs.href);
    assert.deepEqual([url.origin, url.pathname, [...url.searchParams.keys()], url.searchParams.get('api'), url.searchParams.get('query')], ['https://www.google.com', '/maps/search/', ['api', 'query'], '1', `${vendors[at]}, Port Lark`], `${vendors[at]}: the search, its query the vendor and the city — no key`);
    assert.match(a.attrs.href, /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=[A-Za-z0-9%\-_.!~*'()]+$/, 'the text only ever inside the encoded query');
    assert.deepEqual([a.attrs.target, a.attrs.rel, textOf(a)], ['_blank', 'noopener noreferrer', 'Map ↗'], 'a new tab, nothing of this page handed to it');
  });
  for (const file of [LEAF, BODY]) assert.doesNotMatch(code(file), /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|axios|process\.env|from '(?:next\/|@prisma|prisma)/, `${file}: no request, no key, no read`);
  assert.doesNotMatch(code(LEAF), /[?&](?:key|api_?key)=/i, 'the link holds no key');
});

// ── P6 · THE STATE ───────────────────────────────────────────────────────────────────────────────────────────────

test('P6 THE STATE: the open bubble is React state alone — one state, opening on the bubble handed in, set by a bubble’s press and by a JOIN mark’s, which opens Join me, and nowhere else (BLOG-02, 2026-12-20: by a bubble’s press alone until then); nothing stored, no cookie, nothing written to the address, in the body, its leaf or the view', () => {
  const body = code(BODY);
  assert.match(body, /^\s*'use client';/, 'the body is a client piece');
  assert.deepEqual([count(body, 'useState('), count(body, 'const [open, setOpen] = useState(opens);'), count(body, 'setOpen('), count(body, 'onClick={() => setOpen(bubble.key)}'), count(body, 'setOpen(joinKey);')], [1, 1, 2, 1, 1], 'one state, the open bubble, set by a bubble’s press and by a JOIN mark’s'); // BLOG-02 (2026-12-20): and the JOIN mark's press, setOpen(joinKey) — [1, 1, 1, 1], 'set by a bubble’s press alone', until then
  for (const file of [BODY, LEAF, VIEW]) assert.doesNotMatch(code(file), /localStorage|sessionStorage|indexedDB|document\.cookie|cookies\(|history\.(?:push|replace)State|location\.(?:hash|href|search|pathname)\s*=|location\.(?:assign|replace)\(|useRouter|useSearchParams|usePathname|next\/navigation|URLSearchParams/, `${file}: nothing stored, no cookie, nothing written to the address`);
});
