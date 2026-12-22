/**
 * PASTLIVE-01 (Alex, 2026-12-08) — EVERY TRIP IS DRAWN FROM THE TIME TAB: NO SEAM, THE OLD LINKS KEPT, ONE KIND OF PAGE AND CARD.
 *
 *   R1 the reader, with no seam — over a made-up typed log (first-cove [2027-02-01, 2027-02-20), old-quay [2027-02-20, 2027-03-04)) and made-up stays: a stay whose
 *      COVERS FROM falls inside a typed stop's window takes that stop's id; a second stay in one window a made id; a stay in no window a made id; a stay before every
 *      window is a stop; the stops numbered 1 to N by date; a typed stop with no stay has no stop; `unplaced` counts a row of any day;
 *   R2 a made id never wears a typed id — the day form when the month's is a typed stop's, refused by name when the day's is too;
 *   R3 a typed stop with no end has no window — thrown by name, whichever stop it is;
 *   R4 the reader by source — the windows, every typed id taken from the start, the ids given, a stop's number its place; no seam;
 *   A  the stops around a page — the first stop's before is Stop 0's link, the footer's story list's first; between stops the stop beside; the last's after null;
 *   I  one photo map — stopImagesOf: a typed row's photo and a live entry, each under its id, frozen; a row with none holds none; an id in both refused by name;
 *   P  the trip page by source — no typed page, no static params; the one read for every id; the photo by stopImagesOf; `own` for a typed id and null for any other,
 *      ownOf run over made-up rows; a stale experienceId thrown by name;
 *   V  the live page's own parts — TripPostView's markup and classes, its hooks set aside; after the tiles; drawn only when one of the four holds something;
 *   S  Our Story — the read's cards alone, in its order; a failed read: the line alone, no card and no dot; the line word for word; the front door's one photo map;
 *   K  the loader's key 'live-stops-9' on :26; the lines that do not move.
 *
 * Made-up everything: the places ("Port Lark, Gull Coast, Lowland", "Salt Flats, Lowland", "Old Quay, Lowland", "Gull Bay, Lowland", "Tide Pools, Lowland"), the
 * stays, the photos, the event, the lines and the 2027 days. The stays are built by the shared fixture (./liveStopFixture.ts) through the sheet's own answer.
 * Source is read through code() and comments() only (the reader law). No database, no request, no clock.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments } from '../sourceText';
import { FROM, SALT_FLATS, STAY, TO, TRIP, TYPED, liveOf, onlyStop, readAtOf, typedStop, type Plan } from './liveStopFixture';
import { LiveStopsError, liveIdTakenWords, type LiveStop } from '../liveStops';
import { liveStopsAround } from '../liveStopWords';
import { WasHereLawError, stopImagesOf, type WasHereImage, type WasHereRow } from '../wasHere';
import { LIVE_STOPS_UNREAD } from '../wasHereWords';
import { footerStoryLinks } from '../footerWords';
import type { Experience } from '../experiences';
import type { TripCosts } from '../tripCosts';
import { liveStopCardsOf, type LiveStopCard } from '../liveStopCards';
import { frontDoorLiveOf } from '../liveStopsFrontDoor';
import LiveStopView, { type LiveStopOwn } from '@/components/trip/LiveStopView';
import TripPostView from '@/components/trip/TripPostView';
import WasHereSection, { WasHereView } from '@/components/landing/WasHereSection';
import * as PostPage from '@/app/my-trip/[id]/page';

Object.assign(globalThis, { React });

const READER = 'src/lib/liveStops.ts';
const WORDS = 'src/lib/liveStopWords.ts';
const PAGE = 'src/app/my-trip/[id]/page.tsx';
const VIEW = 'src/components/trip/LiveStopView.tsx';
const SECTION = 'src/components/landing/WasHereSection.tsx';
const DOOR = 'src/lib/liveStopsFrontDoor.ts';
const LOAD = 'src/lib/liveStopsLoad.ts';
const LOG_WORDS = 'src/lib/wasHereWords.ts';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const idsOf = (stops: readonly LiveStop[]): [string, number, string][] => stops.map((s) => [s.id, s.number, s.from]);

// ── THE MADE-UP STAYS ────────────────────────────────────────────────────────
// The made-up typed log (liveStopFixture.ts TYPED): first-cove [2027-02-01, 2027-02-20), old-quay [2027-02-20, 2027-03-04).

const GULL_BAY = 'Gull Bay, Lowland';
const OLD_QUAY = 'Old Quay, Lowland';
const TIDE_POOLS = 'Tide Pools, Lowland';
/** A made-up stay: a line on the stay's account, holding its booking days — at Port Lark unless said. */
const stayAt = (id: string, from: string, to: string, place?: string): Plan => ({ id, kind: `${id} rooms`, account: '9200', day: from, start: '15:00', minutes: null, dollars: 100, covers: [from, to], ...(place === undefined ? {} : { place }) });
/** Before every typed window: a stop all the same. */
const EARLY = stayAt('early', '2027-01-10', '2027-01-15', GULL_BAY);
/** Inside first-cove's window. */
const COVE = stayAt('cove', '2027-02-03', '2027-02-10');
/** Inside first-cove's window too, its id given already. */
const COVE_TOO = stayAt('cove-too', '2027-02-10', '2027-02-18', SALT_FLATS);
/** Inside old-quay's window. */
const QUAY = stayAt('quay', '2027-02-21', '2027-03-02', OLD_QUAY);
/** Inside old-quay's window too, at the same place — its month's id is a typed stop's. */
const QUAY_TOO = stayAt('quay-too', '2027-02-25', '2027-03-01', OLD_QUAY);
/** Two rows at a place no stop stands at: one before every stay, one after. */
const STRAYS: Plan[] = [
  { id: 'stray-early', kind: 'Tide Walk', account: '9500', day: '2027-01-05', start: '09:00', place: TIDE_POOLS },
  { id: 'stray-late', kind: 'Tide Supper', account: '9500', day: '2027-03-20', start: '19:00', place: TIDE_POOLS },
];

// ── R · THE READER ───────────────────────────────────────────────────────────

test('R1 the reader, with no seam: a stay inside a typed window takes its id; a second stay in that window, and a stay in no window, a made id; a stay before every window is a stop; numbered 1 to N by date; a typed stop with no stay has no stop; unplaced counts a row of any day', async () => {
  // handed in out of order: the sheet's order is not the trip's
  const answer = await liveOf([STAY, QUAY, COVE_TOO, COVE, EARLY, ...STRAYS]);
  assert.deepEqual(idsOf(answer.stops), [
    ['gull-bay-2027-01', 1, '2027-01-10'],
    ['first-cove-2027-02', 2, '2027-02-03'],
    ['salt-flats-2027-02', 3, '2027-02-10'],
    ['old-quay-2027-02', 4, '2027-02-21'],
    ['port-lark-2027-03', 5, FROM],
  ], 'every stay a stop, in COVERS FROM order, numbered 1 to N: a stay before every window first; a typed window\'s first stay under its id, the second under one made; a stay in no window under one made');
  assert.deepEqual(answer.refused, [], 'nothing refused');
  assert.equal(answer.unplaced, 2, 'the two rows at a place no stop stands at — one before every stay, one after it — each counted');
  assert.deepEqual(answer.stops.map((s) => s.place.city), ['Gull Bay', 'Port Lark', 'Salt Flats', 'Old Quay', 'Port Lark'], 'each stop at its own stay\'s place — a typed id carries no place of the log\'s');
  // a typed stop with no stay has no stop
  const quayOnly = await liveOf([QUAY, STAY]);
  assert.deepEqual(idsOf(quayOnly.stops), [['old-quay-2027-02', 1, '2027-02-21'], ['port-lark-2027-03', 2, FROM]], 'first-cove holds no stay: it has no stop, and the numbers close up');
  // the window is [start, end): a stay on a typed stop's end day is the next window's, or none
  const onTheEnd = await liveOf([stayAt('on-the-end', '2027-02-20', '2027-02-24', OLD_QUAY)]);
  assert.deepEqual(idsOf(onTheEnd.stops), [['old-quay-2027-02', 1, '2027-02-20']], 'first-cove\'s end day opens old-quay\'s window');
  const onTheLastEnd = await liveOf([stayAt('on-the-last-end', '2027-03-04', '2027-03-06', GULL_BAY)]);
  assert.deepEqual(idsOf(onTheLastEnd.stops), [['gull-bay-2027-03', 1, '2027-03-04']], 'the last typed end opens no window: a made id');
  // the stop's own rows go with it, whatever its id
  const typedOne = (await liveOf([COVE, { id: 'cove-dinner', kind: 'Cove Dinner', account: '9500', day: '2027-02-05', start: '19:00' }])).stops[0];
  assert.deepEqual([typedOne.id, typedOne.days.find((d) => d.date === '2027-02-05')?.rows.map((r) => r.kind)], ['first-cove-2027-02', ['Cove Dinner']], 'a typed id\'s stop holds its own rows');
});

test('R2 a made id never wears a typed id: when the month\'s id is a typed stop\'s, the day form; when the day form is one too, the stay is refused by name', async () => {
  const both = await liveOf([QUAY, QUAY_TOO]);
  assert.deepEqual(idsOf(both.stops), [['old-quay-2027-02', 1, '2027-02-21'], ['old-quay-2027-02-25', 2, '2027-02-25']], 'old-quay\'s window holds two stays: the first its id, the second the day form — old-quay-2027-02 is a typed id');
  assert.equal(new Set(both.stops.map((s) => s.id)).size, both.stops.length, 'no two stops share an id');
  // a stay in no window whose month's id is a typed stop's: the day form too — every typed id is taken from the start
  const elsewhere = await liveOf([EARLY], undefined, [...TYPED, typedStop('gull-bay-2027-01', '2027-06-01', '2027-06-08')]);
  assert.deepEqual(idsOf(elsewhere.stops), [['gull-bay-2027-01-10', 1, '2027-01-10']], 'gull-bay-2027-01 is a typed id (its window in June): the day form');
  // the day form a typed id too: refused by name, and the stop that would have been is none
  const refused = await liveOf([QUAY, QUAY_TOO], undefined, [...TYPED, typedStop('old-quay-2027-02-25', '2027-06-01', '2027-06-08')]);
  assert.deepEqual(idsOf(refused.stops), [['old-quay-2027-02', 1, '2027-02-21']]);
  assert.deepEqual(refused.refused, [{ place: { city: 'Old Quay', region: null, country: 'Lowland' }, from: '2027-02-25', why: liveIdTakenWords('old-quay-2027-02-25') }], 'refused by name: its place, its day, and why');
});

test('R3 a typed stop with no end has no window: thrown by name, whichever stop of the log it is — and an empty typed log is no error', async () => {
  for (const typed of [[...TYPED, typedStop('open-bay-2027-04', '2027-04-01', null)], [typedStop('open-bay-2027-01', '2027-01-01', null), ...TYPED]]) {
    const open = typed.find((stop) => stop.end === null);
    assert.ok(open);
    await assert.rejects(liveOf([STAY], undefined, typed), (error: unknown) => error instanceof LiveStopsError && error.message === `liveStopsOf: the typed log's stop ${JSON.stringify(open.id)} has no end — it has no window`, `${open.id}: thrown by name`);
  }
  assert.deepEqual(idsOf((await liveOf([STAY], undefined, [])).stops), [['port-lark-2027-03', 1, FROM]], 'no typed stop: every stay a stop under a made id');
});

test('R4 the reader by source: the typed log\'s windows, each thrown when it has no end; every typed id taken from the start; the ids given; a stop\'s number its place among the stops; no seam, and no row counted by its day', () => {
  const reader = code(READER);
  for (const line of [
    '  const windows = tripOrder(typedStops).map((stop) => {',
    "    if (stop.end === null) throw new LiveStopsError(`liveStopsOf: the typed log's stop ${JSON.stringify(stop.id)} has no end — it has no window`);",
    '  const taken = new Set(typedStops.map((stop) => stop.id));',
    '  const given = new Set<string>();',
    '    const typedStop = windows.find((window) => window.start <= covers.from && covers.from < window.end && !given.has(window.id));',
    'number: i + 1,',
  ]) assert.equal(count(reader, line), 1, `the reader holds: ${line.trim()}`);
  assert.doesNotMatch(reader, /\bseam\b|typedStops\.length \+ i/, 'no seam, and no number after the log');
  assert.equal(count(reader, '(accountOf(row) === LIVE_STOP_STAY_ACCOUNT && row.covers !== null ? [{ row, order, covers: row.covers }] : [])'), 1, 'every stay, whatever its COVERS FROM');
  assert.equal(count(reader, '    else unplaced += 1;'), 1, 'every row that is no stop\'s, whatever its day');
  assert.match(comments(READER), /THE SEAM {11}PASTLIVE-01 \(2026-12-08\): there is none — every stay is a stop\./, 'the header says so where THE SEAM stood');
});

// ── A · THE STOPS AROUND A PAGE ──────────────────────────────────────────────

test('A the stops around a page: before the first stands Stop 0 — the footer\'s story list\'s first link, split as the typed pages split it; between stops the stop beside; after the last, none', async () => {
  const { stops } = await liveOf([EARLY, COVE, STAY]);
  const first = footerStoryLinks([])[0]; // FOOTER-03 (2026-12-09): the footer's list takes the read's cards; its first link is Stop 0, whatever it is handed — footerStoryLinks(TYPED)[0] until then
  assert.deepEqual(first, { label: 'Stop 0 | Los Angeles', href: '/about' }, 'the story list\'s first link');
  assert.deepEqual(liveStopsAround(TYPED, stops, 0), { before: { stop: 'Stop 0', place: 'Los Angeles', href: '/about' }, after: { stop: 'Stop 2', place: 'Port Lark, Gull Coast, Lowland', href: '/my-trip/first-cove-2027-02' } });
  assert.deepEqual(liveStopsAround(TYPED, stops, 1).before?.href, '/my-trip/gull-bay-2027-01', 'between stops: the stop before');
  assert.equal(liveStopsAround(TYPED, stops, 2).after, null, 'after the last: none');
  assert.equal(liveStopsAround(TYPED, [stops[0]], 0).after, null, 'a lone stop: Stop 0 before it, none after');
  assert.equal(count(code(WORDS), 'const first = footerStoryLinks([])[0];'), 1, 'the first link, by source'); // FOOTER-03 (2026-12-09): handed no card — 'const first = footerStoryLinks(typed)[0];' until then
});

// ── I · ONE PHOTO MAP ────────────────────────────────────────────────────────

const ROW_PHOTO: WasHereImage = { src: '/was-here/made-up-cove.webp', alt: 'A made-up cove at dawn', credit: 'Photo: made up' };
const LIVE_PHOTO: WasHereImage = { src: '/was-here/made-up-harbor.webp', alt: 'A made-up harbor at night', credit: 'Photo: made up' };

test('I one photo map: stopImagesOf holds each typed row\'s photo under its id and each live entry under its own, one frozen map; a row with no photo holds no entry; an id in both is refused by name', () => {
  const rows: WasHereRow[] = [{ ...typedStop('first-cove-2027-02', '2027-02-01', '2027-02-20'), image: ROW_PHOTO }, typedStop('old-quay-2027-02', '2027-02-20', '2027-03-04')];
  const images = stopImagesOf(rows, { 'port-lark-2027-03': LIVE_PHOTO });
  assert.deepEqual(images, { 'first-cove-2027-02': ROW_PHOTO, 'port-lark-2027-03': LIVE_PHOTO }, 'the typed photo and the live one, each by its id');
  assert.ok(Object.isFrozen(images), 'frozen');
  assert.equal(Object.keys(images).includes('old-quay-2027-02'), false, 'a row with no photo holds no entry — never a stand-in');
  assert.deepEqual(stopImagesOf([], {}), {}, 'nothing in, nothing out');
  assert.throws(() => stopImagesOf(rows, { 'first-cove-2027-02': LIVE_PHOTO }), (error: unknown) => error instanceof WasHereLawError && error.message === 'stopImagesOf: "first-cove-2027-02" holds a typed stop\'s photo and a live one — a typed stop\'s photo is its row\'s', 'an id in both: refused by name');
});

// ── P · THE TRIP PAGE ────────────────────────────────────────────────────────

/** A made-up event, and a made-up typed row around it with its own parts. */
const REGATTA: Experience = { id: 'gull-coast-regatta-2027', category: 'sailing', series: 'Lowland Cup', name: 'Gull Coast Regatta', venue: 'Port Lark Harbour', city: 'Port Lark', country: 'Lowland', countryCode: 'LW', start: '2027-03-05', end: '2027-03-07', windowKind: 'fixed', status: 'announced', sourceKind: 'official', sourceName: 'Lowland Sailing', sourceUrl: 'https://example.test/regatta', checkedOn: '2027-03-01', notes: null };
const OWN_ROW: WasHereRow = { ...typedStop('old-quay-2027-02', '2027-02-20', '2027-03-04'), experienceId: REGATTA.id, line: 'A made-up line about the quay.', did: ['the harbor wall', 'a ferry out'], learned: ['Go early.', 'The tide turns at noon.'] };

/** The page's ownOf, its body read from the page's code and run over made-up rows and events. */
function ownOfRun(rows: readonly WasHereRow[], events: readonly Experience[], id: string): unknown {
  const page = code(PAGE);
  const signature = 'function ownOf(id: string): LiveStopOwn | null {';
  assert.equal(count(page, signature), 1, 'ownOf, once');
  const open = page.indexOf(signature) + signature.length;
  let depth = 1;
  let end = open;
  for (; end < page.length && depth > 0; end += 1) {
    if (page[end] === '{') depth += 1;
    else if (page[end] === '}') depth -= 1;
  }
  const run = new Function('WAS_HERE', 'EXPERIENCES', 'id', page.slice(open, end - 1)) as (rows: readonly WasHereRow[], events: readonly Experience[], id: string) => unknown;
  return run(rows, events, id);
}

test('P the trip page by source: no typed page and no static params; the one read for every id, in the page and its metadata; the photo by stopImagesOf under the found stop\'s id; `own` for a typed id and null for any other; a stale experienceId thrown by name', () => {
  const page = code(PAGE);
  assert.doesNotMatch(page, /TripPostView|generateStaticParams|\bentryOf\b|tripCosts|tripPosts/, 'no typed page, no static params, no typed entry, no costs or posts');
  assert.equal('generateStaticParams' in PostPage, false, 'none exported');
  assert.deepEqual([PostPage.dynamicParams, PostPage.revalidate], [true, 60], 'every id drawn on demand, kept a minute');
  assert.equal(count(page, 'await liveEntryOf(id)'), 2, 'the metadata and the page — each the one read, for every id');
  assert.equal(count(page, "await import('@/lib/liveStopsLoad')"), 1, 'the one loader, reached on demand');
  assert.equal(count(page, '  const stop = read.stops[at]; const images = stopImagesOf(WAS_HERE, LIVE_STOP_IMAGES); return { stop,'), 1, 'the photo map, made where the stop is found');
  assert.equal(count(page, 'image: Object.keys(images).includes(stop.id) ? images[stop.id] : null,'), 1, 'the photo under the found stop\'s own id, or none');
  assert.equal(count(page, 'own: ownOf(stop.id), reels: Object.keys(read.reels).includes(stop.id) ? read.reels[stop.id] : [], footer: await frontDoorLiveOf(async () => read) };'), 1, 'its own parts, by the found stop\'s id — then its reel series, then the footer\'s read, over the read already made'); // REELS-01 (2026-12-22): and the found stop's reel series — the entry under its own id, or an empty list — before the footer's read; '… own: ownOf(stop.id), footer: …' until then, and its message '… — then the footer\'s read, …' // FOOTER-03 (2026-12-09): 'own: ownOf(stop.id) };' closed the entry until then
  assert.equal(count(page, '<LiveStopView stop={live.stop} readAt={live.readAt} around={live.around} image={live.image} summary={live.summary} own={live.own} reels={live.reels} />'), 1, 'one mount, handed its own parts'); // REELS-01 (2026-12-22): the one mount hands the stop's reel series too — '… own={live.own} />' until then
  // ownOf, run over made-up rows and events
  assert.deepEqual(ownOfRun([OWN_ROW], [REGATTA], OWN_ROW.id), { line: OWN_ROW.line, event: REGATTA, did: OWN_ROW.did, learned: OWN_ROW.learned }, 'a typed id: its row\'s line, its event, what it did and what it learned');
  assert.equal(ownOfRun([OWN_ROW], [REGATTA], 'port-lark-2027-03'), null, 'any other id: null');
  assert.deepEqual(ownOfRun([{ ...OWN_ROW, experienceId: null }], [], OWN_ROW.id), { line: OWN_ROW.line, event: null, did: OWN_ROW.did, learned: OWN_ROW.learned }, 'no event: null in its place');
  assert.throws(() => ownOfRun([{ ...OWN_ROW, experienceId: 'no-such-regatta' }], [REGATTA], OWN_ROW.id), { message: 'my trip: stop "old-quay-2027-02" names experienceId "no-such-regatta", which is not an EXPERIENCES id' }, 'a stale experienceId: thrown by name');
});

// ── V · THE LIVE PAGE'S OWN PARTS ────────────────────────────────────────────

/** A page's own block: from its <div class="ts-post-own"> to the </div> that closes it; null when none is drawn. */
function ownBlockOf(html: string): string | null {
  const at = html.indexOf('<div class="ts-post-own">');
  if (at === -1) return null;
  let depth = 0;
  for (const m of html.slice(at).matchAll(/<div\b|<\/div>/g)) {
    depth += m[0] === '</div>' ? -1 : 1;
    if (depth === 0) return html.slice(at, at + (m.index ?? 0) + '</div>'.length);
  }
  return assert.fail('the own block closes');
}

test('V the live page\'s own parts: drawn after the tiles exactly as TripPostView draws a typed stop\'s — its markup and classes, its hooks set aside — and only when one of the four holds something', async () => {
  const answer = await liveOf(TRIP);
  const stop = onlyStop(answer);
  const livePage = (own: LiveStopOwn | null): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop, readAt: answer.readAt, around: { before: null, after: null }, image: null, summary: { why: null, focus: null, life: null }, own, reels: [] })); // REELS-01 (2026-12-22): `reels: []` — the stop's reel series, none; a required prop of the view
  const OWN: LiveStopOwn = { line: OWN_ROW.line, event: REGATTA, did: OWN_ROW.did, learned: OWN_ROW.learned };
  const live = livePage(OWN);
  const costs: TripCosts = { stopId: OWN_ROW.id, stay: { kind: 'paid', name: 'Quay Rooms', amountCents: 28000 }, moto: { kind: 'none' }, flightIn: { kind: 'unknown' } };
  const typed = renderToStaticMarkup(React.createElement(TripPostView, { row: OWN_ROW, costs, post: null, event: REGATTA, stop: 1, motoDays: null, around: { before: null, after: null } }));
  const liveOwn = ownBlockOf(live) ?? assert.fail('the live page draws the own parts');
  const typedOwn = ownBlockOf(typed) ?? assert.fail('the typed page draws them');
  assert.match(typedOwn, / data-trip-post-/, '(the typed page\'s block carries its hooks)');
  assert.equal(liveOwn, typedOwn.replace(/ data-trip-post-[a-z-]+="[^"]*"/g, ''), 'the same markup, classes and words — the typed page\'s hooks set aside');
  for (const part of ['<p class="ts-post-line">A made-up line about the quay.</p>', '<p class="ts-post-event__name">Gull Coast Regatta</p>', '<p class="ts-post-event__venue">Port Lark Harbour</p>', '<p class="ts-post-list__label">DID</p>', '<p class="ts-post-list__label">LEARNED</p>', '<p class="ts-post-list__text">Go early.</p>', '<p class="ts-post-list__text">The tide turns at noon.</p>']) assert.equal(count(liveOwn, part), 1, part);
  assert.ok(live.indexOf('<div class="ts-post-tiles">') > -1 && live.indexOf('<div class="ts-post-tiles">') < live.indexOf('<div class="ts-post-own">'), 'after the tiles');
  // only when one of the four holds something
  const NONE: LiveStopOwn = { line: null, event: null, did: [], learned: [] };
  assert.equal(ownBlockOf(livePage(null)), null, 'no own parts: nothing drawn');
  assert.equal(ownBlockOf(livePage(NONE)), null, 'four empty: nothing drawn — no empty frame');
  assert.equal(livePage(NONE), livePage(null), 'and the page is the page with none');
  for (const [name, one, parts] of [['line', { ...NONE, line: 'Only a line.' }, [1, 0, 0]], ['event', { ...NONE, event: REGATTA }, [0, 1, 0]], ['did', { ...NONE, did: ['only a walk'] }, [0, 0, 1]], ['learned', { ...NONE, learned: ['Only a lesson.'] }, [0, 0, 1]]] as const) {
    const block = ownBlockOf(livePage(one)) ?? assert.fail(`${name} alone: drawn`);
    assert.deepEqual(['class="ts-post-line"', 'class="ts-post-event"', 'class="ts-post-list"'].map((mark) => count(block, mark)), parts, `${name} alone: its part, and no other`);
  }
  // no word typed in the view's JSX: the words come from their homes
  assert.doesNotMatch(code(VIEW), />\s*(?:DID|LEARNED)\s*</, 'DID and LEARNED read, never typed');
});

// ── S · OUR STORY ────────────────────────────────────────────────────────────

/** A second made-up stay after the first, at Salt Flats. */
const CAMP: Plan = stayAt('camp', TO, '2027-03-17', SALT_FLATS);
const LINE = '<p class="ts-story__lede" data-was-here-unread="true">My trip could not be read just now.</p>';

test('S Our Story: the read\'s cards alone, in the order handed in; a failed read draws the line alone — no card, no dot — in its words, word for word; the front door hands the cards the one photo map', async () => {
  const cards: LiveStopCard[] = liveStopCardsOf((await liveOf([...TRIP, CAMP])).stops, { 'port-lark-2027-03': LIVE_PHOTO });
  const drawn = (live: Parameters<typeof WasHereView>[0]['live']): string => renderToStaticMarkup(React.createElement(WasHereView, { today: '2027-03-01', live }));
  const read = drawn({ read: true, cards });
  assert.deepEqual([...read.matchAll(/<article class="ts-story-card" data-was-here="([^"]+)" data-was-here-live="true"/g)].map((m) => m[1]), ['port-lark-2027-03', 'salt-flats-2027-03'], 'the read\'s cards, in its order — each its live hook');
  assert.deepEqual([count(read, '<article '), count(read, '<span class="ts-story-dot"')], [2, 2], 'no other card, and a dot each');
  assert.equal(count(read, 'data-was-here-unread'), 0, 'a read draws no line');
  assert.deepEqual([...drawn({ read: true, cards: [cards[1], cards[0]] }).matchAll(/data-was-here="([^"]+)"/g)].map((m) => m[1]), ['salt-flats-2027-03', 'port-lark-2027-03'], 'never re-sorted');
  assert.equal(count(drawn({ read: true, cards: [] }), '<article '), 0, 'no card handed in: none drawn — no typed stop stands in');
  // a failed read: the line alone
  const unread = drawn({ read: false });
  assert.deepEqual([count(unread, '<article '), count(unread, 'ts-story-dot"'), count(unread, LINE)], [0, 0, 1], 'no card, no dot — the line, once');
  assert.equal(LIVE_STOPS_UNREAD, 'My trip could not be read just now.', 'the line, word for word');
  assert.equal(count(code(LOG_WORDS), "export const LIVE_STOPS_UNREAD = 'My trip could not be read just now.';"), 1, 'typed once, in the trip log\'s words leaf');
  assert.equal(renderToStaticMarkup(React.createElement(WasHereSection, { today: '2027-03-01', live: { read: false } })), unread, 'the default export draws the same');
  // the front door: the one catch, then the line alone
  const real = console.error;
  const logged: unknown[][] = [];
  console.error = (...args: unknown[]): void => { logged.push(args); };
  try {
    assert.deepEqual(await frontDoorLiveOf(async () => { throw new Error('the made-up sheet is closed'); }), { read: false }, 'a read that throws: { read: false }');
  } finally {
    console.error = real;
  }
  assert.equal(logged.length, 1, 'logged once — never silent');
  // by source: the view takes the read alone; the front door hands liveStopCardsOf the one photo map
  const section = code(SECTION);
  assert.ok(section.replace(/ +$/gm, '').includes('export function WasHereView({ today, live }: { today: string; live: FrontDoorLive }) {\n'), 'WasHereView takes { today, live } alone');
  assert.doesNotMatch(section, /\bWAS_HERE\b|\bTRIP_COSTS\b|\btripOrder\b|\bcostsFor\b|<Entry\b|function Entry\b|function Costs\b/, 'no typed row, no costs table, no typed card');
  assert.equal(count(section, '{!live.read && <p className={TRIP.sub} data-was-here-unread>{LIVE_STOPS_UNREAD}</p>}'), 1, 'the line, drawn only when the read failed');
  assert.equal(count(code(DOOR), 'cards: liveStopCardsOf(answer.stops, stopImagesOf(WAS_HERE, LIVE_STOP_IMAGES))'), 1, 'the front door: every stop\'s photo by its id, through the one map');
  assert.match(comments(DOOR), /PASTLIVE-01 \(2026-12-08\), re-ruled \(Alex: "Yes, line only"\): the line alone, that my trip could not be read, with no card, no dot and no typed stand-in/, 'HARD GATE 2, re-said in place');
});

// ── K · THE KEY, AND THE LINES THAT DO NOT MOVE ──────────────────────────────

test('K the loader\'s key is \'live-stops-17\', on :26 (REELS-01, 2026-12-22: the owner\'s reel series, by stop id; \'live-stops-16\' until then — STOPPAGE-01, 2026-12-21: each of a stop\'s four figures its budget, what it paid and its difference, and a hosted event its TYPE\'s WhatsApp link; \'live-stops-15\' until then — BLOG-04, 2026-12-21: a row\'s hosted event handed past as well as ahead, with `past`; \'live-stops-14\' until then — ITIN-01, 2026-12-20: no row marked Skipped among a stop\'s places or in a place\'s plan; \'live-stops-13\' until then — BLOG-02, 2026-12-20: every place on a stop\'s plan, been or still ahead; \'live-stops-12\' until then — BLOG-01, 2026-12-20: a stop carries the places he has been; \'live-stops-11\' until then — HOST-05a, 2026-12-19: a row\'s hosted event carries its id and its guests counted; \'live-stops-10\' until then — HOST-04, 2026-12-18: a row hands its hosted event; \'live-stops-9\', this step\'s own, before that) — an answer kept under \'live-stops-8\' holds only the stops after the seam; the four lines that do not move stand where they stood', () => {
  const at = (file: string, n: number): string => code(file).split('\n')[n - 1].trimEnd();
  assert.equal(at(LOAD, 26), "const LIVE_STOPS_KEY = 'live-stops-17';", ':26, the key'); // REELS-01 (2026-12-22): 'live-stops-17' — the answer carries the owner's reel series, `reels`, by stop id; 'live-stops-16' until then // STOPPAGE-01 (2026-12-21): 'live-stops-16' — each of a stop's four figures holds its budget, what it paid and its difference, and a row's hosted event its TYPE's WhatsApp link; 'live-stops-15' until then // BLOG-04 (2026-12-21): 'live-stops-15' — a row's hosted event is handed past as well as ahead, with `past`; 'live-stops-14' until then // ITIN-01 (2026-12-20): 'live-stops-14' — a stop's places leave out every row marked Skipped, and a place's plan its budget; 'live-stops-13' until then // BLOG-02 (2026-12-20): 'live-stops-13' — a stop's places are every place on its plan, been or still ahead; 'live-stops-12' until then // BLOG-01 (2026-12-20): 'live-stops-12' — a stop carries the places he has been, in the places picked's stead, and its day rows' count as dayRows; 'live-stops-11' until then // HOST-05a (2026-12-19): 'live-stops-11' — a row's hosted event carries its id and its guests counted; 'live-stops-10' until then // HOST-04 (2026-12-18): 'live-stops-10' — a row hands its hosted event while it is still ahead; 'live-stops-9' until then
  assert.doesNotMatch(code(LOAD), /live-stops-8/, 'the old key is named in no code');
  assert.match(comments(LOAD), /'live-stops-8' until the answer meant every trip — no seam, the typed log's ids kept \(PASTLIVE-01, 2026-12-08\)/, 'its note, dated');
  assert.equal(at(READER, 31), "import { JOIN } from './tripPostPageWords';", 'src/lib/liveStops.ts :31');
  const words37 = at(WORDS, 37);
  assert.ok(words37.startsWith('import { JOIN, REST_LABEL, ROUTINE_INTRO, SECTION_WORDS, TILE_LABELS,') && words37.endsWith("} from './tripPostPageWords';"), 'src/lib/liveStopWords.ts :37'); // ITIN-01 (2026-12-20): JOURNAL_INTRO left it in place — the itinerary's own words; 'import { JOIN, JOURNAL_INTRO, REST_LABEL, ROUTINE_INTRO, SECTION_WORDS, TILE_LABELS,' until then
  const view46 = at(VIEW, 46);
  assert.ok(view46.startsWith('import { EARLIER_DAY, JOIN, LATER_DAY, PAGER_LABEL, TABS_LABEL,') && view46.includes(' eventKindWords,') && view46.endsWith("} from '@/lib/tripPostPageWords';"), 'src/components/trip/LiveStopView.tsx :46 — eventKindWords joined it in place');
  assert.equal(readAtOf('2027-03-01'), '2027-03-01T08:00:00.000Z', '(the fixture\'s read instant)');
});
