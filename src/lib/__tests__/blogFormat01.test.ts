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
 * EVERYTHING HERE IS MADE-UP — the place (Port Lark, Gull Coast, Lowland), the vendors (Harbor Hostel, Lowland Air, Quay Scooters), the
 * days and the amounts — the title of rule 1 apart: it is the trip log's own, public as the page shows it. The line under it is held
 * by its length and its sha256, taken on main before the title changed, and is typed nowhere here.
 *
 *   P1-T1 the title and the line under it; the h1 and the browser title read the one field; no other file types it;
 *   P1-T2 the label, and every sentence that says the line — each as it reads, and each built from the label (so a changed label
 *         changes every one of them, and none types the word itself); the keys keep their names;
 *   P1-T3 a line that is 'none': n/a under the new name on its card and its page, its day's share still drawn — on a made-up stop and
 *         on every row of the costs table that holds one; an 'unknown' line would draw no share, which is why they stay 'none';
 *   P1-T4 a page for a stop with events, written up and not: no tab, no section, no hook, no id, no class and no word of "What was
 *         on", nothing of the event — and the head's event block still drawn; the leaves hold none of what only the section read.
 *
 * Source is read through code() and comments() only (the reader law). No clock, no database, no request.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code } from '../sourceText';
import { WAS_HERE, WAS_HERE_FIELDS, type StopEvent, type WasHereRow } from '../wasHere';
import { TRIP_COSTS, TRIP_COST_FIELDS, TRIP_MOTO_DAYS, type TripCostLine, type TripCosts, type TripMotoDays } from '../tripCosts';
import { TRIP_POSTS, type TripPost } from '../tripPosts';
import type { Experience } from '../experiences';
import { experienceWindowLine } from '../experienceWords';
import { stopFigures } from '../tripFigures';
import * as WasHereWords from '../wasHereWords';
import { NOT_APPLICABLE, NOT_IN_LOG, STOP_COST_LABELS, UNWRITTEN_COST_NOTE, costRows, stopCostRows } from '../tripPostWords';
import * as PageWords from '../tripPostPageWords';
import { SECTION_WORDS, SHARE_LABEL, eventKindWords, fixedNoteWords, shareNoteWords, splitBarWords, splitRows } from '../tripPostPageWords';
import { WasHereView } from '@/components/landing/WasHereSection';
import TripPostView from '@/components/trip/TripPostView';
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
  renderToStaticMarkup(React.createElement(TripPostView, { row, costs, post, event, stop: 1, motoDays, stops: 1, around: { before: null, after: null } }));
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
