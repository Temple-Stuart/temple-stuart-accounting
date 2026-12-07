/**
 * BLOG-FORMAT-01 (Alex, 2026-12-05) — THE STOP PAGE: THE TITLE, THE FOUR FIGURES, "GROUND TRANSPORT"; "WHAT WAS ON" IS CUT.
 *
 * PART 1 — THE WORDS.
 *   1 THE TITLE. The one written post is titled "Thirty days in Canggu." (src/lib/tripPosts.ts); the line under it is byte for byte
 *     what it was. The page's h1 and the browser title read that one field.
 *   2 ONE NAME. A stop's middle cost line reads "Ground transport" (STOP_COST_LABELS.moto, src/lib/tripPostWords.ts), and everything
 *     that says the line says it by READING that label: the home card, the page's breakdown, the figures' note, the day's share, its
 *     bar and its note, and the note under an unwritten stop's costs. The keys keep their names; src/lib/tripCosts.ts is not touched,
 *     so a line that is 'none' stays 'none' — n/a under the new name, its day's share still drawn.
 *   3 "WHAT WAS ON" IS CUT. No stop page draws the section or its tab, written up or not; what only the section read left with it.
 *     Kept: a row's `events` and the log's law on them, the event block in the page's head, and src/app/globals.css whole.
 *
 * PART 2 — THE FOUR FIGURES, ON BOTH PAGES.
 *   4 THE LABELS, typed once (TILE_LABELS, src/lib/tripPostPageWords.ts) and read by both pages: Flight · Stay / night · Ground transport / day ·
 *     Fixed bookings. The live page's own list is gone.
 *   5 THE TYPED PAGE'S FOUR (tileWords): the flight in — its amount and, under it, the name its cost line holds, handed in — then the stay a
 *     night, ground transport a day and the fixed bookings as they were. No Duration figure; the dates stand where they stood.
 *   6 A LIVE STOP'S TITLE counts the days its journal shows (stop.days), not its nights.
 *   7 A COST ROW'S AMOUNT — ONE RULE (src/lib/liveStopWords.ts liveRowAmount): what it paid once it went with an amount; its budget until then;
 *     null when it holds neither. The reader's four figures and the words read the one rule.
 *   8 GROUND TRANSPORT IS A ROLE: a cost row on LIVE_STOP_GROUND_ACCOUNT; named by the typed pages' label in both costs cards.
 *   9 A LIVE STOP'S FOUR, worked out once in the reader (stop.four) — each its cents or null and ONE word for what the cents are — and worded
 *     by liveTileWords: Budget · Paid · Part paid, then what it came from. A figure with no cents says so in words, with no note.
 *  10 THE KEPT ANSWER'S KEY changes with its shape: 'live-stops-2'.
 *
 * EVERYTHING HERE IS MADE-UP — the place (Port Lark, Gull Coast, Lowland), the vendors (Harbor Hostel, Lowland Air, Quay Scooters, Harbor Cab,
 * Quay Tram, Gull Hopper), the days and the amounts — the title of rule 1 apart: it is the trip log's own, public as the page shows it. The line
 * under it is held by its length and its sha256, taken on main before the title changed, and is typed nowhere here. The live stops are built
 * by the shared fixture (./liveStopFixture.ts), with the flight's and the stay's budgets set here.
 *
 *   P1-T1 the title and the line under it; the h1 and the browser title read the one field; no other file types it;
 *   P1-T2 the label, and every sentence that says the line — each as it reads, and each built from the label (so a changed label
 *         changes every one of them, and none types the word itself); the keys keep their names;
 *   P1-T3 a line that is 'none': n/a under the new name on its card and its page, its day's share still drawn — on a made-up stop and
 *         on every row of the costs table that holds one; an 'unknown' line would draw no share, which is why they stay 'none';
 *   P1-T4 a page for a stop with events, written up and not: no tab, no section, no hook, no id, no class and no word of "What was
 *         on", nothing of the event — and the head's event block still drawn; the leaves hold none of what only the section read.
 *
 *   P2-T1 the labels' four keys, typed once and read by both pages; the typed page's four in order; Flight in each kind (paid with its name;
 *         none; unknown); a flight line that is not the figures' own refused by name; no Duration — no label, no unit, the dates in the head;
 *   P2-T2 a live stop's title: a stay whose last day holds a row says its days, one more than its nights; the browser title follows;
 *   P2-T3 the amount rule in each case — went with an amount (0 too); went with none; planned; skipped; neither — typed once, and no cycle;
 *   P2-T4 the role: a row on the ground account (with a clock or none), the stay's own row, the flight, another account; the list untouched;
 *   P2-T5 each live figure — budgets only, all paid, part paid, nothing typed; two ground rows summed; a ground row with no amount adding
 *         nothing; the fixed bookings' note with and without "N with no amount"; the flight's vendor or the word alone; the first flight
 *         row, as the front door's card holds it; no night;
 *   P2-T6 the live page rendered: the four labels in order, each note; none of the four old labels as a figure; the costs section byte for
 *         byte what it was on main for a stop with no ground row, and a ground row named by the label in both of its cards — and nothing else;
 *   P2-T7 the loader's key, its comment, and every other line of the loader as it stood on main.
 *
 * Source is read through code() and comments() only (the reader law). No clock, no database, no request.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments, functionBody, rejoin } from '../sourceText';
import { DURING, FLIGHT, FROM, PASS, SHUTTLE, STAY, THREE_DAYS, TO, TYPED, dayPlans, liveOf, onlyStop, recordedDay, type Plan } from './liveStopFixture';
import { WAS_HERE, WAS_HERE_FIELDS, type StopEvent, type WasHereRow } from '../wasHere';
import { TRIP_COSTS, TRIP_COST_FIELDS, TRIP_MOTO_DAYS, type TripCostLine, type TripCosts, type TripMotoDays } from '../tripCosts';
import { TRIP_POSTS, type TripPost } from '../tripPosts';
import type { Experience } from '../experiences';
import { experienceWindowLine } from '../experienceWords';
import { stopFigures } from '../tripFigures';
import * as WasHereWords from '../wasHereWords';
import { NOT_APPLICABLE, NOT_IN_LOG, STOP_COST_LABELS, UNWRITTEN_COST_NOTE, costRows, stopCostRows } from '../tripPostWords';
import * as PageWords from '../tripPostPageWords';
import { JOIN, SECTION_WORDS, SHARE_LABEL, TILE_LABELS, TripPostPageWordsError, eventKindWords, fixedNoteWords, shareNoteWords, splitBarWords, splitRows, tileWords } from '../tripPostPageWords';
import { LIVE_STOP_ACCOUNTS, LIVE_STOP_FLIGHT_ACCOUNT, LIVE_STOP_GROUND_ACCOUNT, LIVE_STOP_STAY_ACCOUNT, type LiveStop, type LiveStopsAnswer } from '../liveStops';
import * as LiveWords from '../liveStopWords';
import { liveCostName, liveCostWords, liveMetadataWords, liveRowAmount, liveShareWords, liveStopsAround, liveTileWords, liveTitleWords } from '../liveStopWords'; // BLOG-LIVE-01b (2026-12-06): LIVE_FIGURE_SAID_WORDS moved to src/lib/wasHereWords.ts — read below through WasHereWords
import { liveStopCardsOf } from '../liveStopCards';
import { WENT_WORD } from '../operations/ledger';
import { SKIPPED_WORD } from '../operations/stopRecord';
import { WasHereView } from '@/components/landing/WasHereSection';
import TripPostView from '@/components/trip/TripPostView';
import LiveStopView, { LIVE_STOP_COST_INKS, LIVE_STOP_PART_INKS } from '@/components/trip/LiveStopView'; // DAYBAR-01 (2026-12-07): and the part inks, to put a part row's ink back as main drew it
import * as PostPage from '@/app/my-trip/[id]/page';

// The components are compiled for the classic JSX runtime here: React in scope (homeLive01.test.ts's and tripPost02.test.ts's line).
Object.assign(globalThis, { React });

const POSTS = 'src/lib/tripPosts.ts';
const POST_WORDS = 'src/lib/tripPostWords.ts';
const PAGE_WORDS = 'src/lib/tripPostPageWords.ts';
const LOG_WORDS = 'src/lib/wasHereWords.ts';
const VIEW = 'src/components/trip/TripPostView.tsx';
const ROUTE = 'src/app/my-trip/[id]/page.tsx';
const SECTION = 'src/components/landing/WasHereSection.tsx';
const SHEET = 'src/app/globals.css';
const READER = 'src/lib/liveStops.ts';
const LIVE_WORDS = 'src/lib/liveStopWords.ts';
const LIVE_VIEW = 'src/components/trip/LiveStopView.tsx';
const CARDS = 'src/lib/liveStopCards.ts';
const LOAD = 'src/lib/liveStopsLoad.ts';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const sha256 = (s: string): string => createHash('sha256').update(s, 'utf8').digest('hex');
/** React's own escaping of text: & < > " ' (renderToStaticMarkup). */
const escaped = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
const sectionsOf = (html: string): string[] => [...html.matchAll(/ data-trip-post-section="([^"]+)"/g)].map((m) => m[1]);

// ── THE MADE-UP STOP ─────────────────────────────────────────────────────────
// Port Lark, 2027-03-04 → 2027-03-13: nine nights. A hostel, a flight in, and a scooter for six of its days — or no scooter at all.

/** An event that was on during the stay — what "What was on" drew. */
const LANTERN_NIGHT: StopEvent = { name: 'Gull Coast Lantern Night', venue: 'The Old Quay', area: 'Port Lark', start: '2027-03-06', end: '2027-03-06', status: 'took_place', sourceKind: 'official', sourceName: 'Port Lark Harbour Board', sourceUrl: 'https://example.test/lantern-night', checkedOn: '2027-03-20', notes: null };
/** The event the stop was around — the page's head draws it; another thing than the stop's `events`. */
const REGATTA: Experience = { id: 'gull-coast-regatta-2027', category: 'sailing', series: 'Lowland Cup', name: 'Gull Coast Regatta', venue: 'Port Lark Harbour', city: 'Port Lark', country: 'Lowland', countryCode: 'LW', start: '2027-03-05', end: '2027-03-07', windowKind: 'fixed', status: 'announced', sourceKind: 'official', sourceName: 'Lowland Sailing', sourceUrl: 'https://example.test/regatta', checkedOn: '2027-03-01', notes: null };
const PORT_LARK: WasHereRow = { id: 'port-lark-2027-03', city: 'Port Lark, Gull Coast', country: 'Lowland', countryCode: 'LW', start: '2027-03-04', end: '2027-03-13', experienceId: REGATTA.id, line: null, image: null, writtenOn: '2027-03-20', did: [], learned: [], events: [LANTERN_NIGHT] };
const paid = (name: string, amountCents: number): TripCostLine => ({ kind: 'paid', name, amountCents });
/** $378.00 over nine nights, $54.00 over six days, $315.00 over nine nights. */
const WITH_SCOOTER: TripCosts = { stopId: PORT_LARK.id, stay: paid('Harbor Hostel', 37800), moto: paid('Quay Scooters', 5400), flightIn: paid('Lowland Air', 31500) };
const NO_SCOOTER: TripCosts = { ...WITH_SCOOTER, moto: { kind: 'none' } };
const SCOOTER_DAYS: TripMotoDays = { from: '2027-03-05', to: '2027-03-11' };
/** The stop, written up: a post of one week and one day, with no day of his and no favorite. */
const WRITTEN: TripPost = {
  stopId: PORT_LARK.id, title: 'Nine nights in Port Lark.', dek: 'A harbor, a hostel and a ferry.', short: [{ label: 'Best day', value: 'the ferry' }], lessons: [{ lead: 'Go early.', rest: 'The ferry fills.' }],
  costs: [], costNote: 'From the log.', weeks: [{ title: 'Arriving', days: [{ date: '2027-03-04', story: 'Landed, and found the harbor wall.', chips: [] }] }], picks: [{ heading: 'Food', items: ['Harbor chowder'] }], writtenOn: '2027-03-20', routine: null, feature: null,
};

const pageOf = (row: WasHereRow, costs: TripCosts, post: TripPost | null, motoDays: TripMotoDays | null = null, event: Experience | null = null): string =>
  renderToStaticMarkup(React.createElement(TripPostView, { row, costs, post, event, stop: 1, motoDays, around: { before: null, after: null } })); // TIMESTOP-01 (2026-12-05): the view takes no count — the corner says its number alone; 'stops: 1' until then
const cardOf = (row: WasHereRow, costs: TripCosts): string => renderToStaticMarkup(React.createElement(WasHereView, { rows: [row], costs: [costs], today: '2027-04-01', live: { read: true, cards: [] } }));
/** A card's line, as the section draws one: its hook, its label, its name (or none), its amount by its kind. */
const cardLine = (label: string, name: string, amount: string, kind: TripCostLine['kind']): string =>
  `<div class="ts-story-cost" data-was-here-cost="${label}"><dt class="ts-story-cost__what">${label}</dt><dd class="ts-story-cost__name"${name === '' ? '' : ` title="${name}"`}>${name}</dd><dd class="ts-story-cost__amount" data-kind="${kind}">${amount}</dd></div>`;

// ══ PART 1 — THE WORDS ═══════════════════════════════════════════════════════

const TITLE = 'Thirty days in Canggu.';

test('P1-T1 the title: the one written post is titled "Thirty days in Canggu." and the line under it is what it was; the page\'s h1 and the browser title read that one field, and no other file types it', async () => {
  const titled = TRIP_POSTS.filter((p) => p.title === TITLE);
  assert.equal(titled.length, 1, 'one post holds the title');
  const post = titled[0];
  assert.deepEqual([post.dek.length, sha256(post.dek)], [127, '745f76c112f9a74830ce3fe0573edf8349dd9bcdd00a9be83c6f3ae4159e35c0'], 'the line under it: its length and its sha256, as main held them before the title changed');
  // the page: the h1 is the title, the line under it the dek — each drawn once
  const row = WAS_HERE.find((r) => r.id === post.stopId) ?? assert.fail('the post\'s stop is in the log');
  const costs = TRIP_COSTS.find((c) => c.stopId === post.stopId) ?? assert.fail('the post\'s stop has its costs');
  const page = pageOf(row, costs, post, TRIP_MOTO_DAYS[post.stopId] ?? null);
  assert.ok(page.includes(`<h1 class="ts-post__title">${TITLE}</h1><p class="ts-post__dek">${escaped(post.dek)}</p>`), 'the h1, then the line under it');
  assert.deepEqual([count(page, '<h1'), count(page, `>${TITLE}<`)], [1, 1], 'one h1, and the title once');
  // the browser title
  const meta = await PostPage.generateMetadata({ params: Promise.resolve({ id: post.stopId }) });
  assert.deepEqual([meta.title, meta.description, meta.openGraph?.title], [`${TITLE} — Temple Stuart`, post.dek, `${TITLE} — Temple Stuart`], 'the tab says the title; its description is the line under it');
  // ONE field: typed once in the leaf, read by the view and by the route, typed by no other
  assert.equal(count(code(POSTS), `    title: '${TITLE}',`), 1, 'typed once, in the post');
  assert.equal(count(code(VIEW), '<h1 className="ts-post__title">{post.title}</h1>'), 1, 'the h1 reads the field');
  assert.equal(count(code(ROUTE), '`${entry.post.title} — Temple Stuart`'), 1, 'the browser title reads the field');
  for (const file of [VIEW, ROUTE, POST_WORDS, PAGE_WORDS, LOG_WORDS, SECTION]) assert.ok(!code(file).includes('Thirty days'), `${file} types no title`);
});

test('P1-T2 ONE NAME: the middle cost line reads "Ground transport" — the card, the breakdown, the figures\' note, the day\'s share, its bar, its note and the note under an unwritten stop\'s costs each say it by reading the label; the keys keep their names', () => {
  const GROUND = STOP_COST_LABELS.moto;
  const ground = GROUND.toLowerCase();
  const figures = stopFigures(PORT_LARK, WITH_SCOOTER, SCOOTER_DAYS);
  const unknown = stopFigures(PORT_LARK, { ...WITH_SCOOTER, moto: { kind: 'unknown' } }, null);
  // [where the line is said, what is said, as it reads, the same built from the label]
  const said: ReadonlyArray<readonly [where: string, given: string, reads: string, built: string]> = [
    ['the label', STOP_COST_LABELS.moto, 'Ground transport', GROUND],
    ['the card\'s middle line', stopCostRows(WITH_SCOOTER)[1].what, 'Ground transport', GROUND],
    ['the breakdown\'s middle line', costRows(WITH_SCOOTER, null)[1].what, 'Ground transport', GROUND],
    ['the breakdown\'s middle line, written up', costRows(WITH_SCOOTER, WRITTEN)[1].what, 'Ground transport', GROUND],
    ['the day\'s share\'s line', splitRows(figures)[1].name, 'Ground transport', GROUND],
    ['the figures\' note', fixedNoteWords(figures), 'stay + ground transport + flight in', `stay + ${ground} + flight in`],
    ['the figures\' note, the line not in the log', fixedNoteWords(unknown), 'stay + flight in · ground transport not in my log yet', `stay + flight in · ${ground} ${NOT_IN_LOG}`],
    ['the bar\'s words', splitBarWords(figures), 'A day from the fixed bookings: stay $42.00, ground transport $9.00, flight in $35.00', `A day from the fixed bookings: stay $42.00, ${ground} $9.00, flight in $35.00`],
    ['the share\'s note', shareNoteWords(figures), 'Fixed bookings normalized over the 9-night stay; ground transport over its 6 rental days.', `Fixed bookings normalized over the 9-night stay; ${ground} over its 6 rental days.`],
    ['the share\'s note, one day', shareNoteWords(stopFigures(PORT_LARK, WITH_SCOOTER, { from: '2027-03-05', to: '2027-03-06' })), 'Fixed bookings normalized over the 9-night stay; ground transport over its 1 rental day.', `Fixed bookings normalized over the 9-night stay; ${ground} over its 1 rental day.`],
    ['under an unwritten stop\'s costs', UNWRITTEN_COST_NOTE, 'These are the stay, the ground transport and the flight in. The rest of what I spent isn’t in my log yet.', `These are the stay, the ${ground} and the flight in. The rest of what I spent isn’t in my log yet.`],
  ];
  // ONE comparison each way, so a changed label shows every place that follows it: all eleven stop reading as typed here, and all eleven still read as built from the label
  assert.deepEqual(said.map(([where, given]) => `${where}: ${given}`), said.map(([where, , reads]) => `${where}: ${reads}`), 'each place, as it reads');
  assert.deepEqual(said.map(([where, given]) => `${where}: ${given}`), said.map(([where, , , built]) => `${where}: ${built}`), 'each place, built from the label — none types the word itself');
  assert.deepEqual(STOP_COST_LABELS, { stay: 'Stay', moto: 'Ground transport', flightIn: 'Flight in' }, 'the label; its neighbours as they were');
  // drawn: the card and the page say what the leaves give
  const card = cardOf(PORT_LARK, WITH_SCOOTER);
  assert.ok(card.includes(cardLine('Ground transport', 'Quay Scooters', '$54.00', 'paid')), 'the card\'s middle line: the label, the vendor\'s own name beside it, the amount');
  const page = pageOf(PORT_LARK, WITH_SCOOTER, null, SCOOTER_DAYS);
  assert.ok(page.includes('<p class="ts-post-cost__what">Ground transport</p><p class="ts-post-cost__name">Quay Scooters</p>'), 'the breakdown: the label, then the vendor\'s own name');
  assert.ok(page.includes('<span class="ts-post-split__name">Ground transport</span>') && page.includes('aria-label="A day from the fixed bookings: stay $42.00, ground transport $9.00, flight in $35.00"'), 'the day\'s share and its bar');
  assert.ok(page.includes(`<p class="ts-post-rest__text">${UNWRITTEN_COST_NOTE}</p>`), 'the note under an unwritten stop\'s costs');
  // typed nowhere a second time as the line's name: once in the leaf, as the label — and the sentences read it
  const postWords = code(POST_WORDS);
  assert.equal(count(postWords, "moto: 'Ground transport'"), 1, 'typed once: the label');
  assert.equal(count(postWords.toLowerCase(), 'ground transport'), 1, 'and nowhere else in the leaf');
  assert.equal(count(postWords, 'export const UNWRITTEN_COST_NOTE = `These are the stay, the ${STOP_COST_LABELS.moto.toLowerCase()} and the flight in. '), 1, 'the unwritten note reads the label');
  const pageWords = code(PAGE_WORDS);
  assert.equal(count(pageWords, '`; ${small(STOP_COST_LABELS.moto)} over its ${figures.moto.spread.over} rental ${daysUnit(figures.moto.spread.over)}`'), 1, 'the share\'s note reads the label');
  assert.equal(count(pageWords, "{ key: 'moto', label: STOP_COST_LABELS.moto, per: 'days' },"), 1, 'the figures\' note, the share and its bar read the label');
  for (const file of [POST_WORDS, PAGE_WORDS, VIEW, SECTION, LOG_WORDS]) assert.ok(!code(file).includes('motorbike'), `${file}: no sentence types the old word`);
  for (const file of [VIEW, SECTION, LOG_WORDS]) assert.doesNotMatch(code(file), /ground transport|motorbike/i, `${file} types the line's name in neither word`);
  // THE KEYS KEEP THEIR NAMES: a rename is not this change
  assert.deepEqual(Object.keys(STOP_COST_LABELS), ['stay', 'moto', 'flightIn']);
  assert.deepEqual([...TRIP_COST_FIELDS], ['stopId', 'stay', 'moto', 'flightIn']);
  assert.deepEqual(Object.keys(figures).filter((k) => k.startsWith('moto')), ['motoDays', 'moto']);
  assert.equal(typeof TRIP_MOTO_DAYS, 'object');
  assert.equal(count(code(VIEW), "const LINE_INK = { stay: 'ts-post-ink--stay', moto: 'ts-post-ink--moto', flightIn: 'ts-post-ink--flight' } as const;"), 1, 'the ink');
});

test('P1-T3 a line that is \'none\' stays \'none\': n/a under the new name on its card and on its page, and its day\'s share still drawn — on a made-up stop, and on every row of the costs table that holds one', () => {
  const NONE_ON_CARD = cardLine('Ground transport', '', NOT_APPLICABLE, 'none');
  const NONE_ON_PAGE = `<div class="ts-post-cost" data-trip-post-cost="true"><div><p class="ts-post-cost__what">Ground transport</p></div><p class="ts-post-cost__amount">${NOT_APPLICABLE}</p></div>`;
  assert.equal(NOT_APPLICABLE, 'n/a');
  // the made-up stop
  assert.ok(cardOf(PORT_LARK, NO_SCOOTER).includes(NONE_ON_CARD), 'the card: the label, no name, n/a');
  const figures = stopFigures(PORT_LARK, NO_SCOOTER, null);
  for (const post of [null, WRITTEN]) {
    const page = pageOf(PORT_LARK, NO_SCOOTER, post);
    assert.ok(page.includes(NONE_ON_PAGE), 'the page: the label, no name, n/a');
    assert.ok(page.includes(`<p class="ts-post-card__label">${SHARE_LABEL}</p><p class="ts-post-rate">$77.00 <span class="ts-post-rate__unit">/ day</span></p><p class="ts-post-rate__note">Fixed bookings normalized over the 9-night stay.</p>`), 'its day\'s share is drawn: the stay and the flight in, with no rental clause');
    assert.equal(count(page, 'class="ts-post-split__row"'), 2, 'two lines in the share: the stay and the flight in');
  }
  assert.deepEqual([figures.moto, figures.dayShareCents, splitRows(figures).map((r) => r.name)], [{ kind: 'none' }, 7700, ['Stay', 'Flight in']]);
  // which is why it stays 'none': a line not in the log draws no share at all
  assert.equal(stopFigures(PORT_LARK, { ...NO_SCOOTER, moto: { kind: 'unknown' } }, null).dayShareCents, null);
  assert.ok(!pageOf(PORT_LARK, { ...NO_SCOOTER, moto: { kind: 'unknown' } }, null).includes(SHARE_LABEL), 'an unknown line: no share drawn');
  // the costs table: the rows that held 'none' on main hold it still, and each says so the same way
  const none = TRIP_COSTS.filter((c) => c.moto.kind === 'none');
  assert.equal(none.length, 4, 'four rows of the costs table hold a middle line that is none, as on main');
  for (const costs of none) {
    const row = WAS_HERE.find((r) => r.id === costs.stopId) ?? assert.fail(`${costs.stopId} is a stop`);
    const post = TRIP_POSTS.find((p) => p.stopId === costs.stopId) ?? null;
    assert.ok(cardOf(row, costs).includes(NONE_ON_CARD), `${costs.stopId}: its card`);
    const page = pageOf(row, costs, post);
    assert.ok(page.includes(NONE_ON_PAGE), `${costs.stopId}: its page`);
    assert.ok(stopFigures(row, costs, null).dayShareCents !== null && page.includes(`<p class="ts-post-card__label">${SHARE_LABEL}</p>`), `${costs.stopId}: its day's share still draws`);
  }
});

test('P1-T4 "What was on" is cut: a page for a stop with events draws no tab, no section, no hook, no id, no class and no word of it, and nothing of the event — written up or not; the head\'s event block is still drawn; the leaves hold none of what only the section read', () => {
  assert.equal(PORT_LARK.events.length, 1, 'the made-up stop holds an event');
  const HEAD_EVENT = `<div class="ts-post-event" data-trip-post-section="event" data-trip-post-experience="${REGATTA.id}"><p class="ts-post-event__kind">${escaped(eventKindWords(REGATTA))}</p><p class="ts-post-event__name">Gull Coast Regatta</p><p class="ts-post-event__venue">Port Lark Harbour</p><p class="ts-post-event__window">${escaped(experienceWindowLine(REGATTA))}</p></div>`;
  const pages = { unwritten: pageOf(PORT_LARK, WITH_SCOOTER, null, SCOOTER_DAYS, REGATTA), written: pageOf(PORT_LARK, WITH_SCOOTER, WRITTEN, SCOOTER_DAYS, REGATTA) };
  for (const [kind, page] of Object.entries(pages)) {
    assert.doesNotMatch(page, /What was on|Source ↗|post-on|ts-post-on|data-trip-post-event=|data-trip-post-section="on"/, `${kind}: no tab, no section, no hook, no id, no class, no word`);
    for (const part of [LANTERN_NIGHT.name, LANTERN_NIGHT.venue ?? assert.fail('the event has a venue'), LANTERN_NIGHT.sourceName, LANTERN_NIGHT.sourceUrl, 'Lantern']) assert.ok(!page.includes(escaped(part)), `${kind}: "${part}" is not drawn`);
    assert.equal(count(page, HEAD_EVENT), 1, `${kind}: the head's event block, whole — the event the stop was around`);
  }
  assert.deepEqual(sectionsOf(pages.unwritten), ['header', 'tiles', 'event', 'cost', 'book'], 'not written up: the head, the figures, the head\'s event, what it cost, the band');
  assert.deepEqual(sectionsOf(pages.written), ['header', 'tiles', 'event', 'tabs', 'short', 'picks', 'cost', 'days', 'differently', 'book', 'written'], 'written up: its sections in the page\'s order, and none after what he learned but the band and the day it was written');
  assert.deepEqual([...pages.written.matchAll(/<a href="(#[^"]+)" class="ts-post-tab[^"]*"[^>]*>([^<]*)<\/a>/g)].map((m) => [m[1], m[2]]), [['#post-story', SECTION_WORDS.story.tab], ['#post-favorites', SECTION_WORDS.favorites.tab], ['#post-costs', SECTION_WORDS.costs.tab], ['#post-journal', SECTION_WORDS.journal.tab], ['#post-learned', SECTION_WORDS.learned.tab]], 'the tabs: one per section drawn');
  assert.equal(count(pages.unwritten, 'ts-post-tab'), 0, 'a stop not written up has no tabs');
  // the leaves: six sections; the cut words gone, not parked
  assert.deepEqual(Object.keys(SECTION_WORDS), ['story', 'routine', 'favorites', 'costs', 'journal', 'learned']);
  assert.deepEqual(['SOURCE_WORD', 'SOURCE_LINK'].filter((name) => name in PageWords), [], 'the page\'s words: no Source ↗');
  assert.deepEqual(['stopEventLine', 'stopEventPlace', 'onPill', 'sourceWords'].filter((name) => name in WasHereWords), [], 'the log\'s words: the three event words left with their one reader');
  assert.doesNotMatch(code(PAGE_WORDS), /What was on|SOURCE_WORD|Source ↗|'on'|\bon: \{/, 'the page\'s words hold no key, no words and no source word of it');
  assert.doesNotMatch(code(LOG_WORDS), /stopEventLine|stopEventPlace|onPill|sourceWords|StopEvent/, 'the log\'s words name no event');
  const view = code(VIEW);
  assert.doesNotMatch(view, /post-on|'on'|\bon: '|onSection|SOURCE_WORD|stopEventLine|stopEventPlace|\.events\b|ts-post-on/, 'the view: no id, no hook, no section, no mount, no read of a row\'s events');
  assert.equal(count(view, "const SECTION_ORDER: readonly PostSectionKey[] = ['story', 'routine', 'favorites', 'costs', 'journal', 'learned'];"), 1, 'the page\'s order');
  assert.equal(count(view, "SECTION_ORDER.filter((key) => key !== 'routine' || post.routine !== null)"), 1, 'the filter keeps its one clause: a day only if the post has one');
  // KEPT: the row's events, in the log; the port's rules, whole
  assert.ok(WAS_HERE_FIELDS.includes('events') && WAS_HERE.every((r) => Array.isArray(r.events)) && WAS_HERE.some((r) => r.events.length > 0), 'every row keeps its events');
  const sheet = code(SHEET);
  assert.deepEqual(['.ts-post-on {', '.ts-post-on__row {', '.ts-post-on__words {', '.ts-post-on__name {', '.ts-post-on__when {', '.ts-post-on__place {', '.ts-post-on__source {'].filter((rule) => !sheet.includes(rule)), [], 'the stylesheet keeps the section\'s rules, as the port has them');
});

// ══ PART 2 — THE FOUR FIGURES, ON BOTH PAGES ═════════════════════════════════

// ── the made-up live stop: the fixture's trip, the flight budgeted $385.00 and the stay $369.00 ($41.00 a night over its nine) ─────────
const FLIGHT_IN: Plan = { ...FLIGHT, dollars: 385 };
const HOSTEL: Plan = { ...STAY, dollars: 369 };
const DAYS: readonly Plan[] = THREE_DAYS.flatMap(dayPlans);
/** A ground row with a clock — it takes a record. */
const cab = (id: string, day: string, start: string, dollars: number, record?: Plan['record']): Plan => ({ id, kind: 'Harbor Cab', account: '9600', day, start, minutes: 30, dollars, ...(record === undefined ? {} : { record }) });
/** A ground row with no clock — a charge on its date. */
const tram = (id: string, day: string, dollars: number | null): Plan => ({ id, kind: 'Quay Tram', account: '9600', day, start: null, minutes: null, dollars });
/** The flight and the stay, each gone with an amount. */
const WENT: readonly Plan[] = [{ ...FLIGHT_IN, record: { outcome: 'done', cents: 41250 } }, { ...HOSTEL, record: { outcome: 'done', cents: 36900 } }];
const LIVED_DAYS: readonly Plan[] = [...recordedDay('2027-03-04'), ...dayPlans('2027-03-05'), ...dayPlans('2027-03-06')];

const whole = (file: string): string => rejoin(code(file), comments(file));
const livePageOf = (answer: LiveStopsAnswer): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: onlyStop(answer), readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, places: [] })); // SUMMARY-02 (2026-12-06): the view's required `summary` — none published here (summary02.test.ts draws the published ones) // PLACES-02 (2026-12-07): and its required `places` — none published here (places02.test.ts draws the published ones)
/** A page's four figures, as drawn: each label, its value and its note (null where none is drawn). */
const tilesOf = (html: string): (string | null)[][] => [...html.matchAll(/<div class="ts-post-tile"><p class="ts-post-tile__label">([^<]*)<\/p><p class="ts-post-tile__value(?: ts-post-tile__value--words)?">([^<]*)<\/p>(?:<p class="ts-post-tile__note">([^<]*)<\/p>)?<\/div>/g)].map((m) => [m[1], m[2], m[3] === undefined ? null : m[3]]);
/** The live page's costs section, whole: from its opening to its own close (a section holds no section). */
const costsSectionOf = (html: string): string => { const at = html.indexOf('<section id="live-costs"'); assert.ok(at > -1, 'the page draws its costs'); return html.slice(at, html.indexOf('</section>', at) + '</section>'.length); };
/** The words of a stop's four figures: each value and its note. */
const fourOf = (stop: LiveStop): (string | null)[][] => liveTileWords(stop).map((tile) => [tile.label, tile.value.text, tile.note]);
const LABELS = ['Flight', 'Stay / night', 'Ground transport / day', 'Fixed bookings'];

test('P2-T1 the labels are four, typed once and read by both pages; the typed page\'s four in order — the flight in with its cost line\'s name, then the stay a night, ground transport a day and the fixed bookings; Flight in each kind; a line that is not the figures\' own refused by name; no Duration', () => {
  assert.deepEqual(TILE_LABELS, { flight: 'Flight', stay: 'Stay / night', moto: 'Ground transport / day', fixed: 'Fixed bookings' });
  assert.deepEqual(Object.keys(TILE_LABELS), ['flight', 'stay', 'moto', 'fixed'], 'exactly the four keys: no duration');
  const pageWords = code(PAGE_WORDS);
  const liveWords = code(LIVE_WORDS);
  for (const label of LABELS) {
    assert.equal(count(pageWords, `'${label}'`), 1, `"${label}" is typed once, in the page's words`);
    assert.ok(!liveWords.includes(`'${label}'`), `and the live page's words do not type "${label}": they read it`);
  }
  assert.ok(!('LIVE_TILE_LABELS' in LiveWords) && !liveWords.includes('LIVE_TILE_LABELS'), 'the live page keeps no list of its own');
  assert.doesNotMatch(`${pageWords}\n${liveWords}`, /'Duration'|'Budget \/ day'|'Motorbike \/ day'|duration:/, 'no old label is typed in either leaf'); assert.doesNotMatch(pageWords, /'Places'/, 'nor the old places figure’s, in the page’s words'); assert.deepEqual([count(liveWords, "'Places'"), count(liveWords, "case 'picks': return { tab: 'Places',")], [1, 1], 'in the live words, “Places” is the places section’s tab alone — never a figure’s label'); // PLACES-02 (2026-12-07): the places section's tab is 'Places' (rule 2) — typed once in the live words, as the tab, not a figure's label; /'Duration'|'Places'|'Budget \/ day'|'Motorbike \/ day'|duration:/ over both leaves until then
  assert.doesNotMatch(pageWords, /motorbike/i, 'the page\'s words type the old word nowhere');
  // the typed page's four, in order
  const figures = stopFigures(PORT_LARK, WITH_SCOOTER, SCOOTER_DAYS);
  assert.deepEqual(tileWords(figures, WITH_SCOOTER.flightIn), [
    { label: 'Flight', value: { kind: 'figure', text: '$315.00', unit: null }, note: 'Lowland Air' },
    { label: 'Stay / night', value: { kind: 'figure', text: '$42.00', unit: null }, note: '$378.00 ÷ 9 nights' },
    { label: 'Ground transport / day', value: { kind: 'figure', text: '$9.00', unit: null }, note: '$54.00 ÷ 6 days' },
    { label: 'Fixed bookings', value: { kind: 'figure', text: '$747.00', unit: null }, note: 'stay + ground transport + flight in' },
  ]);
  // Flight in each kind: paid with its name; none; unknown — the last two in words, with no note
  const flightOf = (flightIn: TripCostLine): PageWords.TileWords => { const costs: TripCosts = { ...WITH_SCOOTER, flightIn }; return tileWords(stopFigures(PORT_LARK, costs, SCOOTER_DAYS), costs.flightIn)[0]; };
  assert.deepEqual(flightOf(paid('Gull Hopper', 9500)), { label: 'Flight', value: { kind: 'figure', text: '$95.00', unit: null }, note: 'Gull Hopper' });
  assert.deepEqual(flightOf({ kind: 'none' }), { label: 'Flight', value: { kind: 'words', text: NOT_APPLICABLE }, note: null });
  assert.deepEqual(flightOf({ kind: 'unknown' }), { label: 'Flight', value: { kind: 'words', text: NOT_IN_LOG }, note: null });
  assert.deepEqual([NOT_APPLICABLE, NOT_IN_LOG], ['n/a', 'not in my log yet']);
  // the name is its cost line's, handed in beside the figures of the same row: any other line is refused by name
  for (const other of [{ kind: 'none' }, { kind: 'unknown' }, paid('Lowland Air', 31501)] as const) {
    assert.throws(() => tileWords(figures, other), (e: unknown) => e instanceof TripPostPageWordsError && e.message === 'tileWords: the flight in handed in is not the line the figures were worked out from', `${other.kind}: not the figures' own line`);
  }
  assert.throws(() => tileWords(stopFigures(PORT_LARK, { ...WITH_SCOOTER, flightIn: { kind: 'none' } }, null), WITH_SCOOTER.flightIn), TripPostPageWordsError, 'a paid line beside figures that hold none');
  assert.equal(count(code(VIEW), 'const tiles = tileWords(figures, costs.flightIn);'), 1, 'the view hands the stop\'s flight-in line in');
  // the other three, as they were: a line he never had, one with no span yet, one not in the log
  assert.deepEqual(tileWords(stopFigures(PORT_LARK, NO_SCOOTER, null), NO_SCOOTER.flightIn)[2], { label: 'Ground transport / day', value: { kind: 'words', text: 'n/a' }, note: null }, 'no rental: n/a under the new label');
  assert.deepEqual(tileWords(stopFigures(PORT_LARK, WITH_SCOOTER, null), WITH_SCOOTER.flightIn)[2], { label: 'Ground transport / day', value: { kind: 'words', text: 'not in my log yet' }, note: '$54.00 total' }, 'a rental whose days are not in the log');
  assert.deepEqual(tileWords(stopFigures({ start: PORT_LARK.start, end: null }, WITH_SCOOTER, null), WITH_SCOOTER.flightIn).map((tile) => [tile.value.text, tile.note]), [['$315.00', 'Lowland Air'], ['not in my log yet', '$378.00 total'], ['not in my log yet', '$54.00 total'], ['$747.00', 'stay + ground transport + flight in']], 'a stay with no end yet: the flight in is its amount all the same');
  // drawn: four figures, in order — no Duration, no unit, and the dates where they stood
  for (const post of [null, WRITTEN]) {
    const page = pageOf(PORT_LARK, WITH_SCOOTER, post, SCOOTER_DAYS);
    assert.deepEqual(tilesOf(page), [['Flight', '$315.00', 'Lowland Air'], ['Stay / night', '$42.00', '$378.00 ÷ 9 nights'], ['Ground transport / day', '$9.00', '$54.00 ÷ 6 days'], ['Fixed bookings', '$747.00', 'stay + ground transport + flight in']]);
    assert.equal(count(page, '<div class="ts-post-tile">'), 4, 'four figures');
    assert.ok(page.includes('<div class="ts-post-tiles" data-trip-post-section="tiles"><div class="ts-post-tile"><p class="ts-post-tile__label">Flight</p><p class="ts-post-tile__value">$315.00</p><p class="ts-post-tile__note">Lowland Air</p></div><div class="ts-post-tile"><p class="ts-post-tile__label">Stay / night</p>'), 'the Flight figure stands first');
    assert.doesNotMatch(page, /Duration|ts-post-tile__unit/, 'no Duration figure, and no figure with a unit');
    assert.ok(page.includes('<span>Mar 4–13, 2027</span></p>') && page.includes('<p class="ts-post-cost__detail">9 nights</p>'), 'the dates stand in the head\'s meta line, the nights in the breakdown');
  }
  assert.deepEqual(tilesOf(pageOf(PORT_LARK, { ...NO_SCOOTER, flightIn: { kind: 'unknown' } }, null)).slice(0, 3), [['Flight', 'not in my log yet', null], ['Stay / night', '$42.00', '$378.00 ÷ 9 nights'], ['Ground transport / day', 'n/a', null]], 'a flight not in the log and no rental: each in words, with nothing under it');
});

test('P2-T2 a live stop\'s title counts the days its journal shows: a stay whose last day holds a row says its days, one more than its nights — and the browser title follows', async () => {
  const lastBrunch = (day: string): Plan => ({ id: 'last-brunch', kind: 'Brunch', account: '9500', day, start: '08:00', minutes: 60, dollars: 12 });
  const plain = onlyStop(await liveOf([HOSTEL, ...dayPlans(FROM)]));
  assert.deepEqual([plain.nights, plain.days.length, liveTitleWords(plain)], [9, 9, 'Nine days in Port Lark, Gull Coast.'], 'no row on the day he leaves: its days are its nights');
  const lastMorning = onlyStop(await liveOf([HOSTEL, ...dayPlans(FROM), lastBrunch(TO)]));
  assert.deepEqual([lastMorning.nights, lastMorning.days.length, lastMorning.days[9].date, liveTitleWords(lastMorning)], [9, 10, TO, 'Ten days in Port Lark, Gull Coast.'], 'a row on its last morning: one more day than nights');
  assert.deepEqual(liveMetadataWords(lastMorning), { title: 'Ten days in Port Lark, Gull Coast. — my trip — Temple Stuart', description: 'Stop 3 of my trip: the plan day by day, and what it costs.' });
  const oneNight = onlyStop(await liveOf([{ ...HOSTEL, covers: [FROM, '2027-03-05'] }, lastBrunch('2027-03-05')]));
  assert.deepEqual([oneNight.nights, oneNight.days.length, liveTitleWords(oneNight)], [1, 2, 'Two days in Port Lark, Gull Coast.']);
  assert.equal(liveTitleWords({ days: plain.days.slice(0, 1), place: plain.place }), 'One day in Port Lark, Gull Coast.', 'at one day');
  // the page: its h1, and the journal under it, count the same days
  const page = livePageOf(await liveOf([HOSTEL, ...dayPlans(FROM), lastBrunch(TO)]));
  assert.ok(page.includes('<h1 class="ts-post__title">Ten days in Port Lark, Gull Coast.</h1>') && page.includes('<p class="ts-post-cal__count">10 days</p>') && page.includes(' · Day 1 of 10</p>'), 'the title and the journal agree');
  // the title reads the days, and nothing of the nights
  const liveWords = code(LIVE_WORDS);
  assert.equal(count(liveWords, 'export function liveTitleWords(stop: Pick<LiveStop, \'days\' | \'place\'>): string {\n  const days = stop.days.length;\n  return `${capitalised(liveCountWords(days))} ${daysUnit(days)} in ${titlePlace(stop.place)}.`;\n}'), 1);
  assert.equal(count(liveWords, 'export function liveMetadataWords(stop: Pick<LiveStop, \'days\' | \'place\' | \'number\'>): { title: string; description: string } {'), 1);
});

test('P2-T3 a cost row\'s amount — one rule: what it paid once it went with an amount (0 too); its budget when it went with none, is planned, or was skipped; null when it holds neither — typed once, read by the words and by the reader, with no value cycle', async () => {
  assert.equal(WENT_WORD, 'went');
  // the rule, case by case
  assert.deepEqual(liveRowAmount({ went: WENT_WORD, actualCents: 41250, budgetCents: 38500 }), { cents: 41250, paid: true }, 'went with an amount: what it paid');
  assert.deepEqual(liveRowAmount({ went: WENT_WORD, actualCents: 0, budgetCents: 38500 }), { cents: 0, paid: true }, 'went with an amount of nothing: that is an amount, and it is paid');
  assert.deepEqual(liveRowAmount({ went: WENT_WORD, actualCents: 41250, budgetCents: null }), { cents: 41250, paid: true }, 'went with an amount and no budget');
  assert.deepEqual(liveRowAmount({ went: WENT_WORD, actualCents: null, budgetCents: 38500 }), { cents: 38500, paid: false }, 'went with none: its budget');
  assert.deepEqual(liveRowAmount({ went: 'planned', actualCents: null, budgetCents: 38500 }), { cents: 38500, paid: false }, 'planned: its budget');
  assert.deepEqual(liveRowAmount({ went: null, actualCents: null, budgetCents: 38500 }), { cents: 38500, paid: false }, 'a charge that takes no record: its budget');
  assert.deepEqual(liveRowAmount({ went: SKIPPED_WORD, actualCents: null, budgetCents: 38500 }), { cents: 38500, paid: false }, 'skipped: it did not go — its budget');
  for (const went of [WENT_WORD, 'planned', SKIPPED_WORD, null]) assert.equal(liveRowAmount({ went, actualCents: null, budgetCents: null }), null, `${String(went)}: neither an amount nor a budget — null, never 0`);
  // the same, on rows the sheet builds: five ground rows and the flight
  const stop = onlyStop(await liveOf([{ ...FLIGHT_IN, record: { outcome: 'done', cents: 41250 } }, HOSTEL, cab('cab-1', '2027-03-04', '16:00', 18, { outcome: 'done', cents: 2150 }), cab('cab-2', '2027-03-05', '11:00', 14, { outcome: 'done' }), SHUTTLE, cab('cab-3', '2027-03-06', '09:00', 9, { outcome: 'skipped' }), tram('tram', '2027-03-06', null)], DURING));
  assert.deepEqual(stop.costs.map((cost) => [cost.row.kind, cost.row.went, liveRowAmount(cost.row)]), [
    ['Flight', 'went', { cents: 41250, paid: true }],
    ['Harbor Hostel', 'not recorded', { cents: 36900, paid: false }],
    ['Harbor Cab', 'went', { cents: 2150, paid: true }],
    ['Harbor Cab', 'went', { cents: 1400, paid: false }],
    ['Harbor Shuttle', null, { cents: 1500, paid: false }],
    ['Harbor Cab', 'skipped', { cents: 900, paid: false }],
    ['Quay Tram', null, null],
  ]);
  // what the costs cards give is what the rule gives: the amount, and "of … budget" only on a row that paid
  assert.deepEqual(stop.costs.map((cost) => { const words = liveCostWords(cost); return [words.amount, words.figure, words.detail !== null && words.detail.includes('budget')]; }), [['$412.50', true, true], ['$369.00', true, false], ['$21.50', true, true], ['$14.00', true, false], ['$15.00', true, false], ['$9.00', true, false], [NOT_IN_LOG, false, false]]);
  const share = liveShareWords(stop) ?? assert.fail('the stop has a budget a day');
  assert.deepEqual(share.rows.filter((row) => row.from === 'cost').map((row) => row.spent !== null && row.spent.includes('spent') && !row.sum.includes('spent')), [true, false, true, false, false, false], '"spent so far" on the two rows that paid, by the same rule — a separate line, out of the sum'); // BLOG-LIVE-01b (2026-12-06): the spent is a field of its own; read inside the sum until then
  // TYPED ONCE, in the words' leaf: the reader reads it, and the words read only types back
  const liveWords = code(LIVE_WORDS);
  const reader = code(READER);
  assert.equal(count(liveWords, 'export function liveRowAmount(row: Pick<LiveStopRow, \'went\' | \'actualCents\' | \'budgetCents\'>): { cents: number; paid: boolean } | null {\n  if (row.went === WENT_WORD && row.actualCents !== null) return { cents: row.actualCents, paid: true };\n  return row.budgetCents === null ? null : { cents: row.budgetCents, paid: false };\n}'), 1, 'the rule, whole');
  assert.doesNotMatch(liveWords, /\? row\.actualCents : null|paid !== null \? paid : row\.budgetCents/, 'and not a second time: the two places that held it read it');
  assert.deepEqual([count(liveWords, 'liveRowAmount('), count(reader, 'liveRowAmount(')], [4, 2], 'named where it stands and where it is read: the words\' three readers, the reader\'s two');
  assert.equal(count(reader, "import { liveRowAmount, liveRowPaidCents, liveSpanWords } from './liveStopWords';"), 1, 'the reader imports it, a value, beside the one it already read'); // HOME-LIVE-02 (2026-12-06): the reader reads liveRowPaidCents too, for each cost's paidCents; liveRowAmount and liveSpanWords alone until then
  assert.deepEqual([...liveWords.matchAll(/^import .* from '\.\/liveStops';$/gm)].map((m) => m[0].slice(0, 13)), ['import type {'], 'the words import the reader\'s types alone: no value cycle');
});

test('P2-T4 ground transport is a role: a cost row on the ground account — with a clock or with none — is ground; the flight, the stop\'s own stay row and a row of another account keep theirs; the privacy list is untouched', async () => {
  assert.deepEqual([...LIVE_STOP_ACCOUNTS], ['9100', '9200', '9500', '9600', '9960'], 'the list, as it was');
  assert.equal(count(code(READER), "export const LIVE_STOP_ACCOUNTS = ['9100', '9200', '9500', '9600', '9960'] as const;"), 1, 'its line is not touched');
  assert.deepEqual([LIVE_STOP_FLIGHT_ACCOUNT, LIVE_STOP_STAY_ACCOUNT, LIVE_STOP_GROUND_ACCOUNT], ['9100', '9200', '9600']);
  assert.ok((LIVE_STOP_ACCOUNTS as readonly string[]).includes(LIVE_STOP_GROUND_ACCOUNT), 'the ground account is one of the five');
  const stop = onlyStop(await liveOf([FLIGHT_IN, HOSTEL, SHUTTLE, PASS, cab('cab', '2027-03-04', '16:00', 18), ...DAYS]));
  assert.deepEqual(stop.costs.map((cost) => [cost.role, cost.row.kind, cost.row.category, cost.row.inDay]), [
    ['flight', 'Flight', 'Trip Flights', false],
    ['stay', 'Harbor Hostel', 'Trip Lodging', false],
    ['ground', 'Harbor Cab', 'Trip Rides', false],
    ['other', 'Reef Pass', 'Trip Outings', false],
    ['ground', 'Harbor Shuttle', 'Trip Rides', false],
  ], 'the flight, the stop\'s own stay row, a ground row with a clock, a row of another account, a ground row with none');
  assert.ok(stop.days.every((day) => day.rows.every((row) => row.category !== 'Trip Rides')), 'a ground row is a cost row: in no day');
  // the rule, in its order: the flight, else the stay, else ground, else other
  assert.equal(count(code(READER), "(entry.account === LIVE_STOP_FLIGHT_ACCOUNT ? 'flight' : entry.row.stay ? 'stay' : entry.account === LIVE_STOP_GROUND_ACCOUNT ? 'ground' : 'other')"), 1);
  assert.equal(count(code(READER), "export type LiveStopRole = 'flight' | 'stay' | 'ground' | 'other';"), 1);
  // its name is the typed pages' own word — the row's kind stays the row's own fact; its ink is the one 'other' wears
  assert.deepEqual(stop.costs.map(liveCostName), ['Flight in', 'Stay', 'Ground transport', 'Reef Pass', 'Ground transport']);
  assert.equal(liveCostName(stop.costs[2]), STOP_COST_LABELS.moto, 'read from the label');
  assert.equal(count(code(LIVE_WORDS), "cost.role === 'ground' ? STOP_COST_LABELS.moto : cost.row.kind"), 1);
  assert.ok(!code(LIVE_WORDS).toLowerCase().includes('ground transport'), 'the live page\'s words type the name nowhere');
  assert.deepEqual(LIVE_STOP_COST_INKS, { flight: 'flight', stay: 'stay', ground: 'moto', other: 'moto' });
  assert.equal(LIVE_STOP_COST_INKS.ground, LIVE_STOP_COST_INKS.other, 'ground wears the ink other wears');
});

test('P2-T5 a live stop\'s four, worked out in the reader and worded from it: budgets only, all paid, part paid, nothing typed; two ground rows summed; a ground row with no amount adding nothing; the fixed bookings\' note with and without "N with no amount"; the flight\'s vendor, or the word alone; the first flight row; no night', async () => {
  assert.deepEqual(WasHereWords.LIVE_FIGURE_SAID_WORDS, { budget: 'Budget', paid: 'Paid', part: 'Part paid' }); // BLOG-LIVE-01b (2026-12-06): the said words' one home is the trip log's words leaf
  const liveWords = code(LIVE_WORDS);
  for (const word of ['Budget', 'Paid', 'Part paid']) assert.deepEqual([count(code('src/lib/wasHereWords.ts'), `'${word}'`), count(liveWords, `'${word}'`)], [1, 0], `"${word}" is typed once, in the trip log's words leaf`); // BLOG-LIVE-01b (2026-12-06): typed in src/lib/wasHereWords.ts now; in the live words until then
  assert.equal(count(code('src/lib/wasHereWords.ts'), "{ budget: LIVE_BUDGET_LABEL, paid: 'Paid', part: 'Part paid' }"), 1, 'the figure\'s "Budget" is the word a day row\'s foot says its budget with: one constant, LIVE_BUDGET_LABEL, read by both'); // BLOG-LIVE-01b (2026-12-06): BUDGET_WORD went; LIVE_BUDGET_LABEL is the one 'Budget'
  assert.equal(JOIN, ' · ');
  // BUDGETS ONLY — no row went with an amount
  const budgets = onlyStop(await liveOf([FLIGHT_IN, HOSTEL, SHUTTLE, PASS, ...DAYS]));
  assert.deepEqual(budgets.four, {
    flight: { cents: 38500, said: 'budget', vendor: 'Lowland Air' },
    stay: { cents: 36900, said: 'budget', rateCents: 4100 },
    ground: { cents: 1500, said: 'budget', rateCents: 167 },
    fixed: { cents: 82900, said: 'budget', noAmount: 0 },
  });
  assert.deepEqual(fourOf(budgets), [['Flight', '$385.00', 'Budget · Lowland Air'], ['Stay / night', '$41.00', 'Budget · $369.00 ÷ 9 nights'], ['Ground transport / day', '$1.67', 'Budget · $15.00 ÷ 9 days'], ['Fixed bookings', '$829.00', 'Budget · flight in + stay + reef pass + ground transport']]);
  assert.equal(budgets.four.fixed.cents, budgets.costs.reduce((sum, cost) => sum + (cost.row.budgetCents ?? 0), 0), 'the fixed bookings are the rows "Booked for the whole stay" lists — every cost row, and no day row');
  assert.ok(budgets.budgetCents !== null && budgets.four.fixed.cents !== null && budgets.budgetCents > budgets.four.fixed.cents, 'the stop\'s whole budget holds its days too; the figure does not');
  assert.deepEqual(JSON.parse(JSON.stringify(budgets.four)), budgets.four, 'wire-shaped: kept as JSON and read back whole');
  // ALL PAID — every row that holds an amount went with one
  const allPaid = onlyStop(await liveOf([...WENT, cab('cab', '2027-03-04', '16:00', 18, { outcome: 'done', cents: 2150 })], DURING));
  assert.deepEqual(allPaid.four, { flight: { cents: 41250, said: 'paid', vendor: 'Lowland Air' }, stay: { cents: 36900, said: 'paid', rateCents: 4100 }, ground: { cents: 2150, said: 'paid', rateCents: 239 }, fixed: { cents: 80300, said: 'paid', noAmount: 0 } });
  assert.deepEqual(fourOf(allPaid), [['Flight', '$412.50', 'Paid · Lowland Air'], ['Stay / night', '$41.00', 'Paid · $369.00 ÷ 9 nights'], ['Ground transport / day', '$2.39', 'Paid · $21.50 ÷ 9 days'], ['Fixed bookings', '$803.00', 'Paid · flight in + stay + ground transport']]);
  // PART PAID — some went with an amount and some did not; a ground row with no amount adds nothing, and is counted
  const part = onlyStop(await liveOf([{ ...FLIGHT_IN, record: { outcome: 'done', cents: 41250 } }, HOSTEL, cab('cab-1', '2027-03-04', '16:00', 18, { outcome: 'done', cents: 2150 }), cab('cab-2', '2027-03-05', '11:00', 14, { outcome: 'done' }), SHUTTLE, cab('cab-3', '2027-03-06', '09:00', 9, { outcome: 'skipped' }), tram('tram', '2027-03-06', null)], DURING));
  assert.deepEqual(part.four, { flight: { cents: 41250, said: 'paid', vendor: 'Lowland Air' }, stay: { cents: 36900, said: 'budget', rateCents: 4100 }, ground: { cents: 5950, said: 'part', rateCents: 661 }, fixed: { cents: 84100, said: 'part', noAmount: 1 } });
  assert.deepEqual(fourOf(part), [['Flight', '$412.50', 'Paid · Lowland Air'], ['Stay / night', '$41.00', 'Budget · $369.00 ÷ 9 nights'], ['Ground transport / day', '$6.61', 'Part paid · $59.50 ÷ 9 days'], ['Fixed bookings', '$841.00', 'Part paid · flight in + stay + ground transport · 1 with no amount']]);
  assert.equal(2150 + 1400 + 1500 + 900, 5950, '(the ground rows: one paid, one gone with no amount, one planned, one skipped — and the row with no amount adds nothing)');
  // NOTHING TYPED — no row holds an amount: each of the four says so in words, with no note; never $0
  const nothing = onlyStop(await liveOf([{ ...HOSTEL, dollars: null }]));
  assert.deepEqual(nothing.four, { flight: { cents: null, said: 'budget', vendor: null }, stay: { cents: null, said: 'budget', rateCents: null }, ground: { cents: null, said: 'budget', rateCents: null }, fixed: { cents: null, said: 'budget', noAmount: 1 } });
  assert.deepEqual(fourOf(nothing), LABELS.map((label) => [label, NOT_IN_LOG, null]));
  assert.deepEqual(liveTileWords(nothing).map((tile) => tile.value.kind), ['words', 'words', 'words', 'words']);
  assert.doesNotMatch(livePageOf(await liveOf([{ ...HOSTEL, dollars: null }])), /\$0(?:\.00)?\b/, 'no $0 anywhere on its page');
  // TWO GROUND ROWS, summed — and named once
  const twoGround = onlyStop(await liveOf([HOSTEL, SHUTTLE, tram('tram', '2027-03-06', 21)]));
  assert.deepEqual([twoGround.four.ground, twoGround.four.fixed], [{ cents: 3600, said: 'budget', rateCents: 400 }, { cents: 40500, said: 'budget', noAmount: 0 }]);
  assert.deepEqual(fourOf(twoGround).slice(2), [['Ground transport / day', '$4.00', 'Budget · $36.00 ÷ 9 days'], ['Fixed bookings', '$405.00', 'Budget · stay + ground transport']]);
  // A GROUND ROW WITH NO AMOUNT adds nothing; the fixed bookings say how many hold none — only then
  const groundBare = onlyStop(await liveOf([HOSTEL, SHUTTLE, tram('tram-1', '2027-03-06', null), tram('tram-2', '2027-03-07', null)]));
  assert.deepEqual([groundBare.four.ground, groundBare.four.fixed], [{ cents: 1500, said: 'budget', rateCents: 167 }, { cents: 38400, said: 'budget', noAmount: 2 }]);
  assert.deepEqual(fourOf(groundBare).slice(2), [['Ground transport / day', '$1.67', 'Budget · $15.00 ÷ 9 days'], ['Fixed bookings', '$384.00', 'Budget · stay + ground transport · 2 with no amount']]);
  assert.ok(fourOf(budgets).every(([, , note]) => note !== null && !note.includes('with no amount')), 'no row with no amount: it is not said');
  // THE FLIGHT'S VENDOR — or the word alone when the row holds none; no flight row at all: in words
  const noVendor = onlyStop(await liveOf([{ ...FLIGHT_IN, vendor: undefined }, HOSTEL]));
  assert.deepEqual([noVendor.four.flight, fourOf(noVendor)[0]], [{ cents: 38500, said: 'budget', vendor: null }, ['Flight', '$385.00', 'Budget']]);
  assert.deepEqual([twoGround.four.flight, fourOf(twoGround)[0]], [{ cents: null, said: 'budget', vendor: null }, ['Flight', NOT_IN_LOG, null]], 'no flight row: not in the log, never $0');
  // THE FIRST FLIGHT ROW — the page's own: the front door's card lists every cost row instead, both flights among them // HOME-LIVE-02 (2026-12-06): the rule the card held too until then
  const twoFlights = onlyStop(await liveOf([FLIGHT_IN, HOSTEL, { id: 'hop', kind: 'Flight', account: '9100', day: '2027-03-08', start: '07:00', minutes: 90, dollars: 95, vendor: { name: 'Gull Hopper' } }]));
  assert.deepEqual(twoFlights.costs.map((cost) => [cost.role, cost.row.vendor]), [['flight', 'Lowland Air'], ['stay', 'Harbor Hostel'], ['flight', 'Gull Hopper']]);
  const card = liveStopCardsOf([twoFlights], {})[0];
  assert.deepEqual([twoFlights.four.flight, card.costs.map((cost) => [cost.category, cost.type, cost.budgetCents])], [{ cents: 38500, said: 'budget', vendor: 'Lowland Air' }, [['Trip Flights', 'Flight', 38500], ['Trip Lodging', 'Harbor Hostel', 36900], ['Trip Flights', 'Flight', 9500]]], 'the first on the page; every cost row on the card, in the stop’s order — both flights'); // HOME-LIVE-02 (2026-12-06): the card's flight figure and name until then
  assert.deepEqual([twoFlights.four.fixed.cents, fourOf(twoFlights)[3][2]], [38500 + 36900 + 9500, 'Budget · flight in + stay'], 'both flights are fixed bookings; the name is said once');
  assert.deepEqual([count(code(READER), ".find((cost) => cost.role === 'flight')"), count(code(CARDS), ".find((cost) => cost.role === 'flight')")], [1, 0], 'one rule, typed where the page reads it; the card finds no flight'); // HOME-LIVE-02 (2026-12-06): the card read it too until then: [1, 1]
  assert.ok(comments(READER).includes('until HOME-LIVE-02 (2026-12-06) listed each of a stop\'s cost rows on it instead (src/lib/liveStopCards.ts liveStopCardsOf)') && !comments(CARDS).includes('src/lib/liveStops.ts fourOf'), 'the reader says the card held it until then; the card names it no more'); // HOME-LIVE-02 (2026-12-06): named in both until then
  // NO NIGHT — the sheet refuses a booking of no night, so the reader hands none over; the words say so in words all the same
  assert.deepEqual(liveTileWords({ nights: 0, costs: [], four: { flight: { cents: null, said: 'budget', vendor: null }, stay: { cents: 36900, said: 'budget', rateCents: null }, ground: { cents: 1500, said: 'budget', rateCents: null }, fixed: { cents: null, said: 'budget', noAmount: 0 } } }).map((tile) => [tile.value.text, tile.note]), [[NOT_IN_LOG, null], [NOT_IN_LOG, null], [NOT_IN_LOG, null], [NOT_IN_LOG, null]]);
  // the words add nothing up: every number they print is the reader's
  const tilesBody = functionBody(liveWords, 'liveTileWords') ?? assert.fail('liveTileWords is in the leaf');
  assert.ok(tilesBody.includes('stop.four') && tilesBody.includes('TILE_LABELS.flight') && tilesBody.includes('TILE_LABELS.fixed'), '(the function was read)');
  assert.doesNotMatch(tilesBody, /\.reduce\(|rateCents\(|\+=| \+ \d|\/ \d|\.length/, 'no sum, no rate and no count is worked out in liveTileWords');
  assert.equal(count(code(READER), 'four: fourOf(costs, nights),'), 1, 'worked out once, in the reader');
});

test('P2-T6 the live page rendered: the four labels in order, each with its note; none of the four old labels as a figure; the costs section byte for byte what it was on main for a stop with no ground row, its part rows’ inks put back by place (DAYBAR-01); a ground row named by the label in both of its cards — and nothing else of the section changed', async () => {
  // On main (b165bc90) the costs section of each of these four made-up stops was taken whole: its length and its sha256.
  const ON_MAIN = {
    comingNoGround: [5608, '91d8ea43afa602a38db3a262e2daedc741914563a9fa43ada4e7562f98851e60'],
    livedNoGround: [5579, 'c3cd60f277093247d1b48259a85bc3e74dfc57fb256b5ad0fabc48b955c5188e'],
    comingWithGround: [6166, '75a4956eca953d5c7d2289fdebc77a1362444ad583181a6b648c9a474e75dd0b'],
    livedWithGround: [6137, 'eab3f9eafc1671423af4de6d40cf3ade6bb93906765e82c3d29111a8479a9dab'],
  } as const;
  const answers = {
    comingNoGround: await liveOf([FLIGHT_IN, HOSTEL, PASS, ...DAYS]),
    livedNoGround: await liveOf([...WENT, PASS, ...LIVED_DAYS], DURING),
    comingWithGround: await liveOf([FLIGHT_IN, HOSTEL, SHUTTLE, PASS, ...DAYS]),
    livedWithGround: await liveOf([...WENT, SHUTTLE, PASS, ...LIVED_DAYS], DURING),
  }; // DAYBAR-01 (2026-12-07): the answers kept beside their pages, to read each split's rows
  const pages = { comingNoGround: livePageOf(answers.comingNoGround), livedNoGround: livePageOf(answers.livedNoGround), comingWithGround: livePageOf(answers.comingWithGround), livedWithGround: livePageOf(answers.livedWithGround) };
  // DAYBAR-01 (2026-12-07): a part's split row wears its category's ink now — put back as main drew it, by the part's own place among the parts, the section is main's. A cost row's ink is its role's, then and now. The section's inks are the split's alone: its bar's, then its rows', each in the rows' order
  const inksAsMain = (section: string, answer: LiveStopsAnswer): string => {
    const share = liveShareWords(onlyStop(answer)) ?? assert.fail('the stop has a budget a day');
    const was = share.rows.map((row) => (row.from === 'cost' ? null : LIVE_STOP_PART_INKS[row.at % LIVE_STOP_PART_INKS.length]));
    let k = 0;
    const out = section.replace(/ts-post-ink--[a-z]+/g, (ink: string) => { const old = was[k % was.length]; k += 1; return old === null ? ink : `ts-post-ink--${old}`; });
    assert.equal(k, 2 * was.length, 'the section’s inks: the split’s bar, then its rows');
    return out;
  };
  // the four figures, in order, each with its note
  assert.deepEqual(tilesOf(pages.comingWithGround), [['Flight', '$385.00', 'Budget · Lowland Air'], ['Stay / night', '$41.00', 'Budget · $369.00 ÷ 9 nights'], ['Ground transport / day', '$1.67', 'Budget · $15.00 ÷ 9 days'], ['Fixed bookings', '$829.00', 'Budget · flight in + stay + reef pass + ground transport']]);
  assert.deepEqual(tilesOf(pages.livedWithGround), [['Flight', '$412.50', 'Paid · Lowland Air'], ['Stay / night', '$41.00', 'Paid · $369.00 ÷ 9 nights'], ['Ground transport / day', '$1.67', 'Budget · $15.00 ÷ 9 days'], ['Fixed bookings', '$856.50', 'Part paid · flight in + stay + reef pass + ground transport']]);
  assert.deepEqual(tilesOf(pages.comingNoGround), [['Flight', '$385.00', 'Budget · Lowland Air'], ['Stay / night', '$41.00', 'Budget · $369.00 ÷ 9 nights'], ['Ground transport / day', NOT_IN_LOG, null], ['Fixed bookings', '$814.00', 'Budget · flight in + stay + reef pass']], 'no ground row: that figure in words, with no note');
  assert.ok(pages.comingNoGround.includes('<div class="ts-post-tile"><p class="ts-post-tile__label">Ground transport / day</p><p class="ts-post-tile__value ts-post-tile__value--words">not in my log yet</p></div>'), 'drawn as words: its own class, and nothing under it');
  for (const [name, page] of Object.entries(pages)) {
    assert.deepEqual(tilesOf(page).map(([label]) => label), LABELS, `${name}: the four labels, in the typed pages' order`);
    assert.equal(count(page, '<div class="ts-post-tile">'), 4, `${name}: four figures`);
    assert.deepEqual([...page.matchAll(/<p class="ts-post-tile__label">([^<]*)<\/p>/g)].map((m) => m[1]).filter((label) => ['Duration', 'Places', 'Budget', 'Budget / day'].includes(label)), [], `${name}: none of the four old labels is a figure`);
    assert.ok(!page.includes('ts-post-tile__unit'), `${name}: no figure carries a unit`);
  }
  // the costs section, with no ground row: byte for byte what it was — coming up, and once he has paid
  const numberAsMain = (s: string): string => { assert.equal(count(s, '<p class="ts-post-section__eyebrow">02 / '), 1, 'nothing published: the costs stand second'); return s.replace('<p class="ts-post-section__eyebrow">02 / ', '<p class="ts-post-section__eyebrow">03 / '); }; // PLACES-02 (2026-12-07): the places section is drawn only when its lines are published — none here, so the costs stand second; their number put back as main drew it, after the picks, the section is main's
  const spentAsMain = (s: string): string => s.split('</span><span class="ts-post-split__sum ts-live-split__spent">').join(JOIN); for (const name of ['comingNoGround', 'livedNoGround'] as const) { // BLOG-LIVE-01b (2026-12-06): a share row's spent line read back into its sum, as main drew it
    const section = costsSectionOf(pages[name]);
    const asMain = inksAsMain(spentAsMain(numberAsMain(section)), answers[name]); assert.deepEqual([asMain.length, sha256(asMain)], ON_MAIN[name], `${name}: the costs section is main's, byte for byte — but for what is spent so far, on a separate line, and a part row's ink, its category's`); // DAYBAR-01 (2026-12-07): and each part row's ink put back by its place; spentAsMain(section) alone until then // BLOG-LIVE-01b (2026-12-06): main's, but for the spent's separate line; the section itself until then // PLACES-02 (2026-12-07): and its number, as main drew it
    assert.ok(!section.includes('Ground transport'), `${name}: and names no ground transport`);
  }
  // with a ground row: it is named by the label in both of its cards (and in the bar's words) — and nothing else of the section changed
  for (const name of ['comingWithGround', 'livedWithGround'] as const) {
    const section = costsSectionOf(pages[name]);
    assert.deepEqual([count(section, 'Ground transport'), count(section, 'Harbor Shuttle')], [3, 0], `${name}: the label three times — the booking's line, the bar's words, the category's row — and its kind nowhere`);
    assert.ok(section.includes('<div class="ts-post-cost"><div><p class="ts-post-cost__name">Ground transport</p></div><p class="ts-post-cost__amount ts-post-cost__amount--paid">$15.00</p></div>'), `${name}: in "Booked for the whole stay"`);
    assert.ok(section.includes('<span class="ts-post-dot ts-post-ink--moto" aria-hidden="true"></span><p class="ts-post-split__what"><span class="ts-post-split__name">Ground transport</span> <span class="ts-post-split__sum">$15.00 ÷ 9 days</span></p><p class="ts-post-split__rate">$1.67</p>'), `${name}: in "Budget by category", in the ink 'other' wears`);
    const asItWas = inksAsMain(spentAsMain(numberAsMain(section)), answers[name]).split('Ground transport').join('Harbor Shuttle'); // BLOG-LIVE-01b (2026-12-06): and the spent read back into its sum // DAYBAR-01 (2026-12-07): and each part row's ink put back by its place // PLACES-02 (2026-12-07): and its number, as main drew it — the places section is not drawn, nothing being published
    assert.deepEqual([asItWas.length, sha256(asItWas)], ON_MAIN[name], `${name}: with the row named by its kind again, the section is main's, byte for byte`);
  }
  // the total and its note stand: the costs section is not touched
  assert.ok(costsSectionOf(pages.comingWithGround).includes('<p class="ts-post-total__label">Budget for the whole stop</p><p class="ts-post-total__note">12 places + 4 bookings</p></div><p class="ts-post-total__amount">$1,039.00</p>'));
  assert.equal(count(code(LIVE_VIEW), 'const tiles = liveTileWords(stop);'), 1, 'the view draws what the words give');
});

test('P2-T7 the kept answer\'s key changes with its shape: the loader\'s key is live-stops-6 (PLACES-02, 2026-12-07 — live-stops-5 until then; live-stops-4 before SUMMARY-02, live-stops-3 before HOME-LIVE-02, live-stops-2 before DAYNOTES-01), its comment says when to change it, and every other line of the loader is what PLACES-02 left (what SUMMARY-02 left until then)', () => { // HOME-LIVE-02 (2026-12-06): a cost row gained what it paid
  const lines = whole(LOAD).split('\n');
  assert.equal(lines.length, 41, 'forty lines'); // SUMMARY-02 (2026-12-06): the published summaries read beside the sheet's, in the one kept read — 31, 'thirty lines, as it had', until then
  assert.equal(lines[25], "const LIVE_STOPS_KEY = 'live-stops-6';", 'the key'); // SUMMARY-02 (2026-12-06): at [25], 'live-stops-5'; at [22], 'live-stops-4', until then // DAYNOTES-01 (2026-12-05): the key changes with the answer's shape again — a row hands its notes and its what // HOME-LIVE-02 (2026-12-06): a cost row gained what it paid; 'live-stops-3' until then // PLACES-02 (2026-12-07): 'live-stops-6' at [25] — the answer carries the owner's published places; 'live-stops-5' until then
  assert.ok(lines[24].startsWith('/** The one key the read is kept under — change it whenever the answer\'s shape changes.') && lines[24].endsWith('*/'), 'and its comment says when to change it'); // SUMMARY-02 (2026-12-06): lines[24]; lines[21] until then
  const others = [...lines.slice(0, 24), ...lines.slice(26)].join('\n');
  assert.deepEqual([others.length, sha256(others)], [2609, '1fc32323d114108837b8f3d5ad06c00395c2be274a700c9e6145a1f46f46943e'], 'every other line: its length and its sha256, as PLACES-02 left them'); // SUMMARY-02 (2026-12-06): the loader changed past its key — the summaries' read, its type, the kept read's two reads; [1467, '9c4889354b2669505d927ca1f24c0e3a6d1ae227be4ce86be5ec917e006f7188'], as main (b165bc90) held them, until then // PLACES-02 (2026-12-07): the loader changed past its key again — the places' read beside the summaries', its type, the kept read's third read, the header's sentence; [2175, '544beaa06925ebadc3c40f291dbdc0f748fc44ded90497ad30db809362c9acf1'], as SUMMARY-02 left them, until then
  assert.equal(count(code(LOAD), '[LIVE_STOPS_KEY], { revalidate: LIVE_STOPS_SECONDS }'), 1, 'the one key the whole read is kept under');
  assert.ok(!code(LOAD).includes("'live-stops'"), 'the old key is gone');
});
