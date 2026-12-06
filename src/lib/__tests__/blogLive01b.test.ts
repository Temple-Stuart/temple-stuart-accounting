/**
 * BLOG-LIVE-01b (Alex, 2026-12-06) — a live stop while its rows are recorded: the home card, "Budget by category", a day card's name
 * line, and the live block's rules.
 *
 * THE CARD (src/lib/liveStopCards.ts) holds sixteen facts: the twelve it held, the stay figure's word, the ground transport figure and
 * its word, and the flight in's word. Every amount on it is one of the stop's four figures, which the reader works out once
 * (src/lib/liveStops.ts fourOf) and the stop's page draws (src/lib/liveStopWords.ts liveTileWords); the card adds nothing up. Its lines
 * (src/lib/tripPostWords.ts liveStopCostRows): Stay; Ground transport, only when the stop holds a ground row; Flight in, only when it
 * has one; the stop's Budget, as it was. A line's detail is its word, JOIN and its name (BLOG-LIVE-01c, 2026-12-06: the word first; the name first until then) — the word alone with no name, the name alone
 * (or nothing) when it holds no amount. The three words are typed once, in the trip log's words leaf (src/lib/wasHereWords.ts
 * LIVE_FIGURE_SAID_WORDS), with JOIN beside them; the pages' words leaf reads JOIN from there and re-exports it (Alex's option 1).
 * "BUDGET BY CATEGORY" (liveShareWords; src/components/trip/LiveStopView.tsx): a row's sum is its spread alone, and what is spent of it
 * so far is a span of its own after the sum, only when there is one.
 * A DAY CARD with no vendor says nothing is picked yet only while its row holds no record; once it went or was skipped, it draws no name.
 * THE LIVE BLOCK (src/app/globals.css): the when-line may wrap, the state chip keeps to one line, a margin over the total where it
 * follows the stop's own parts, and the spent line a block.
 *
 * Driven through the shared fixture (liveStopFixture.ts) — the sheet the Time sheet's own answer function builds over a stand-in client —
 * and the views rendered with renderToStaticMarkup; sources read with comments stripped. No database, no request, no clock. Made-up
 * everything: places, vendors, 2027 days and amounts.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments, rejoin } from '../sourceText';
import { closureOf, specsOf } from './importReader';
import type { LiveStop, LiveStopRow, LiveStopsAnswer } from '../liveStops';
import { liveStopCardsOf, type LiveStopCard } from '../liveStopCards';
import { NOT_IN_LOG, STOP_COST_LABELS, liveStopCostRows } from '../tripPostWords';
import { JOIN as PAGE_JOIN, TILE_LABELS, spreadWords } from '../tripPostPageWords';
import { JOIN, LIVE_BUDGET_LABEL, LIVE_FIGURE_SAID_WORDS } from '../wasHereWords';
import { LIVE_NOTHING_PICKED, liveRowNameWords, liveRowWhenWords, liveShareWords, liveStopsAround, liveTileWords } from '../liveStopWords';
import { PLANNED_WORD, WENT_WORD } from '../operations/ledger';
import { NOT_RECORDED_WORDS, SKIPPED_WORD } from '../operations/stopRecord';
import { functionalMoneyWords } from '../books/functionalCurrency';
import LiveStopView from '@/components/trip/LiveStopView';
import { WasHereView } from '@/components/landing/WasHereSection';
import { DURING, FLIGHT, FROM, PASS, SHUTTLE, STAY, THREE_DAYS, TO, TRIP, TYPED, dayPlans, liveOf, onlyStop, recordedDay, type Plan } from './liveStopFixture';

Object.assign(globalThis, { React });

const ROOT = process.cwd();
const CARDS = 'src/lib/liveStopCards.ts';
const POST_WORDS = 'src/lib/tripPostWords.ts';
const PAGE_WORDS = 'src/lib/tripPostPageWords.ts';
const LOG_WORDS = 'src/lib/wasHereWords.ts';
const LIVE_WORDS = 'src/lib/liveStopWords.ts';
const READER = 'src/lib/liveStops.ts';
const VIEW = 'src/components/trip/LiveStopView.tsx';
const SECTION = 'src/components/landing/WasHereSection.tsx';
const GLOBALS = 'src/app/globals.css';
/** The trip's and the live stop's words and views: where the three words and JOIN would be typed again, if anywhere. */
const TRIP_FILES = [POST_WORDS, PAGE_WORDS, LIVE_WORDS, READER, CARDS, VIEW, SECTION, 'src/components/trip/TripPostView.tsx', 'src/components/trip/LiveStopJournal.tsx'];

const whole = (file: string): string => rejoin(code(file), comments(file));
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const only = <T,>(items: readonly T[], what: string): T => { assert.equal(items.length, 1, `one ${what}`); return items[0]; };
/** Text as React writes it into markup. */
const esc = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
/** Every .ts and .tsx file under src, tests aside. */
const srcFiles = (dir = 'src'): string[] => readdirSync(join(ROOT, dir)).flatMap((name) => {
  const path = `${dir}/${name}`;
  return statSync(join(ROOT, path)).isDirectory() ? (name === '__tests__' ? [] : srcFiles(path)) : /\.tsx?$/.test(name) ? [path] : [];
});

// ── THE MADE-UP STOPS: Port Lark, 2027-03-04 → 2027-03-13, nine nights ─────────────────────────────────────────────────────────────

/** A ferry: a ground row with hours, so it takes a record (a charge on a date — the shuttle — takes none). */
const FERRY: Plan = { id: 'ferry', kind: 'Harbor Ferry', account: '9600', day: '2027-03-05', start: '07:00', minutes: 30, dollars: 12 };
/** Coming up: every figure a budget — the stay $360, the shuttle $15, the flight in $420. */
const COMING = liveOf(TRIP);
/** Being recorded, read on its third day: the flight in and the stay went with amounts ($431.50 and $332.75 — not their budgets), the ferry went with $13.75, the shuttle has none yet. */
const RECORDED_PLANS: readonly Plan[] = [
  { ...FLIGHT, record: { outcome: 'done', cents: 43150 } }, { ...STAY, record: { outcome: 'done', cents: 33275 } }, { ...FERRY, record: { outcome: 'done', cents: 1375 } },
  SHUTTLE, PASS, ...recordedDay('2027-03-04'), ...dayPlans('2027-03-05'), ...dayPlans('2027-03-06'),
];
const RECORDED = liveOf(RECORDED_PLANS, DURING);
/** No ground row and no flight. */
const BARE = liveOf([STAY, ...THREE_DAYS.flatMap(dayPlans)]);
/** The flight in, the stay and the shuttle with no budget and no record. */
const NO_AMOUNT = liveOf([{ ...FLIGHT, dollars: null }, { ...STAY, dollars: null }, { ...SHUTTLE, dollars: null }, ...THREE_DAYS.flatMap(dayPlans)]);
/** A stay that names no vendor. */
const NO_NAME = liveOf([{ id: 'stay', kind: 'Harbor Hostel', account: '9200', day: FROM, start: '15:00', minutes: null, dollars: 360, covers: [FROM, TO] }, ...THREE_DAYS.flatMap(dayPlans)]);
/** Day rows with no vendor — one went, one skipped, one gone by with no record, one still to come — and one with a vendor. Read on the stop's third day. */
const NAMED = liveOf([
  STAY,
  { id: 'swim', kind: 'Sea Swim', account: '9960', day: '2027-03-04', start: '07:00', minutes: 60, dollars: 5, record: { outcome: 'done' } },
  { id: 'walk', kind: 'Cliff Walk', account: '9960', day: '2027-03-04', start: '09:00', minutes: 60, dollars: 4, record: { outcome: 'skipped' } },
  { id: 'lunch', kind: 'Lunch', account: '9500', day: '2027-03-04', start: '12:00', minutes: 60, dollars: 9, vendor: { name: 'Blue Gull Noodles' }, record: { outcome: 'done', cents: 900 } },
  { id: 'kayak', kind: 'Kayak', account: '9960', day: '2027-03-05', start: '10:00', minutes: 60, dollars: 20 },
  { id: 'market', kind: 'Night Market', account: '9960', day: '2027-03-06', start: '19:00', minutes: 60, dollars: 15 },
], DURING);

const cardOf = (answer: LiveStopsAnswer): LiveStopCard => only(liveStopCardsOf(answer.stops, {}), 'card');
/** A live stop's page as the route draws its body. */
const markupOf = (answer: LiveStopsAnswer): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null }));

/** The sixteen, in the order a card holds them. */
const SIXTEEN = ['id', 'number', 'place', 'from', 'to', 'state', 'budgetCents', 'stayCents', 'staySaid', 'stayName', 'groundCents', 'groundSaid', 'flightCents', 'flightSaid', 'flightName', 'image'];

// ── C · THE CARD ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('C1 the card’s facts: exactly the sixteen, in order — the interface and every card built; the said word is the reader’s three; the source reads three of the four figures and still imports one type alone', async () => {
  const src = code(CARDS);
  const card = /export interface LiveStopCard \{\n([\s\S]*?)\n\}/.exec(src);
  assert.ok(card !== null, 'the card’s interface');
  assert.deepEqual([...card[1].matchAll(/^ {2}(\w+): /gm)].map((m) => m[1]), SIXTEEN, 'the interface: the sixteen, in order');
  for (const answer of [await COMING, await RECORDED, await BARE, await NO_AMOUNT, await NO_NAME]) assert.deepEqual(Object.keys(cardOf(answer)), SIXTEEN, 'a card built: the sixteen own keys, in order');
  assert.match(src, /^export type LiveStopCardSaid = 'budget' \| 'paid' \| 'part';$/m, 'the said word: the reader’s three, typed here by shape');
  assert.match(src, /^ {2}staySaid: LiveStopCardSaid;\n {2}stayName: string \| null;\n[\s\S]*?^ {2}groundCents: number \| null;\n {2}groundSaid: LiveStopCardSaid \| null;\n[\s\S]*?^ {2}flightSaid: LiveStopCardSaid \| null;$/m, 'the stay’s word is never null; ground’s and the flight’s are, with no row');
  assert.match(src, /^ {2}four: \{ stay: LiveStopCardFigure; ground: LiveStopCardFigure; flight: LiveStopCardFigure \};$/m, 'the source reads the stay, ground and the flight in of the four');
  assert.match(src, /^ {2}costs: readonly \{ role: string; row: \{ vendor: string \| null \} \}\[\];$/m, 'of a cost row, its role and its vendor — no budget');
  assert.deepEqual(specsOf(src, CARDS), ['./wasHere'], 'one import, a type — the reader is never named');
});

test('C2 the stay and the flight in: the stop’s own figures — their budgets with "budget" before they went; what they paid, with "paid", once they went with an amount; the rows’ budgets are not read', async () => {
  const comingStop = onlyStop(await COMING);
  const lived = onlyStop(await RECORDED);
  const before = cardOf(await COMING);
  const after = cardOf(await RECORDED);
  assert.deepEqual([before.stayCents, before.staySaid, before.stayName, before.flightCents, before.flightSaid, before.flightName], [36000, 'budget', 'Harbor Hostel', 42000, 'budget', 'Lowland Air'], 'coming up: the budgets');
  assert.deepEqual([after.stayCents, after.staySaid, after.stayName, after.flightCents, after.flightSaid, after.flightName], [33275, 'paid', 'Harbor Hostel', 43150, 'paid', 'Lowland Air'], 'went with amounts: what was paid');
  const budgetsOf = (stop: LiveStop, role: string): (number | null)[] => stop.costs.filter((cost) => cost.role === role).map((cost) => cost.row.budgetCents);
  assert.deepEqual([budgetsOf(lived, 'stay'), budgetsOf(lived, 'flight')], [[36000], [42000]], 'the rows still hold their budgets — the card does not show them');
  for (const [stop, card] of [[comingStop, before], [lived, after]] as const) {
    assert.deepEqual([card.stayCents, card.staySaid, card.flightCents, card.flightSaid], [stop.four.stay.cents, stop.four.stay.said, stop.four.flight.cents, stop.four.flight.said], 'the stop’s own four');
  }
  assert.deepEqual(liveStopCostRows(before)[0], { what: STOP_COST_LABELS.stay, detail: `Budget${JOIN}Harbor Hostel`, amount: '$360.00', kind: 'paid' }); // BLOG-LIVE-01c (2026-12-06): the word first, then the name; the name first until then
  assert.deepEqual(liveStopCostRows(after)[0], { what: STOP_COST_LABELS.stay, detail: `Paid${JOIN}Harbor Hostel`, amount: '$332.75', kind: 'paid' }); // BLOG-LIVE-01c (2026-12-06): the word first, then the name; the name first until then
  const src = code(CARDS);
  assert.ok(src.includes('      stayCents: stop.four.stay.cents,\n      staySaid: stop.four.stay.said,\n      stayName: stay.row.vendor,\n'), 'the stay: the four’s figure and the row’s vendor');
  assert.ok(src.includes('      flightCents: flight === undefined ? null : stop.four.flight.cents,\n      flightSaid: flight === undefined ? null : stop.four.flight.said,\n      flightName: flight === undefined ? null : flight.row.vendor,\n'), 'the flight in: the four’s figure — all null with no flight');
  assert.deepEqual([...src.matchAll(/[\w.]*budgetCents/g)].map((m) => m[0]), ['budgetCents', 'budgetCents', 'budgetCents', 'stop.budgetCents'], 'no budget read but the stop’s own: the card’s key, the source’s, and the one copied');
});

test('C3 ground transport: the ground rows’ amounts summed by the one rule — one paid and one not yet gives their sum and "part"; every one paid, "paid"; none yet, "budget" — drawn after the stay and before the flight in, under the typed cards’ own label', async () => {
  const part = cardOf(await RECORDED);
  assert.deepEqual([part.groundCents, part.groundSaid], [1375 + 1500, 'part'], 'the ferry paid $13.75 and the shuttle’s $15.00 budget');
  const paid = cardOf(await liveOf([FLIGHT, STAY, { ...FERRY, record: { outcome: 'done', cents: 1375 } }], DURING));
  assert.deepEqual([paid.groundCents, paid.groundSaid], [1375, 'paid']);
  const planned = cardOf(await COMING);
  assert.deepEqual([planned.groundCents, planned.groundSaid], [1500, 'budget']);
  assert.deepEqual(liveStopCostRows(part).map((line) => [line.what, line.detail, line.amount, line.kind]), [
    [STOP_COST_LABELS.stay, `Paid${JOIN}Harbor Hostel`, '$332.75', 'paid'], // BLOG-LIVE-01c (2026-12-06): the word first, then the name; the name first until then
    [STOP_COST_LABELS.moto, 'Part paid', '$28.75', 'paid'],
    [STOP_COST_LABELS.flightIn, `Paid${JOIN}Lowland Air`, '$431.50', 'paid'], // BLOG-LIVE-01c (2026-12-06): the word first, then the name; the name first until then
    [LIVE_BUDGET_LABEL, '', '$1,077.00', 'paid'],
  ], 'Stay, Ground transport, Flight in, the stop’s Budget');
  assert.equal(STOP_COST_LABELS.moto, 'Ground transport');
  assert.deepEqual([liveStopCostRows(paid)[1].detail, liveStopCostRows(planned)[1].detail], ['Paid', 'Budget'], 'a ground line names nothing: its word alone');
});

test('C4 a stop with no ground row: groundCents and groundSaid both null, though the reader’s figure of no row says "budget" — and no Ground transport line; no flight: its three null and no Flight in line; a ground row with no amount still draws its line', async () => {
  const bare = onlyStop(await BARE);
  assert.deepEqual([bare.four.ground.cents, bare.four.ground.said], [null, 'budget'], 'the reader’s figure of no ground row');
  assert.equal(bare.costs.some((cost) => cost.role === 'ground'), false);
  const card = cardOf(await BARE);
  assert.deepEqual([card.groundCents, card.groundSaid, card.flightCents, card.flightSaid, card.flightName], [null, null, null, null, null]);
  assert.deepEqual(liveStopCostRows(card).map((line) => line.what), [STOP_COST_LABELS.stay, LIVE_BUDGET_LABEL], 'the stay and the stop’s budget alone');
  const none = cardOf(await NO_AMOUNT);
  assert.deepEqual([none.groundCents, none.groundSaid], [null, 'budget'], 'a ground row with no amount: no cents, and its word');
  assert.deepEqual(liveStopCostRows(none).map((line) => line.what), [STOP_COST_LABELS.stay, STOP_COST_LABELS.moto, STOP_COST_LABELS.flightIn, LIVE_BUDGET_LABEL]);
});

test('C5 a line’s detail: its word, JOIN and its name; the word alone with no name; the name alone — or nothing — when it holds no amount, which NOT_IN_LOG says, of the unknown kind; the stop’s Budget line names nothing and says no word, as it did', async () => { // BLOG-LIVE-01c (2026-12-06): the word first — its name, JOIN and its word until then; its cases are the name alone and the word alone, which do not change
  const none = cardOf(await NO_AMOUNT);
  assert.deepEqual(liveStopCostRows(none), [
    { what: STOP_COST_LABELS.stay, detail: 'Harbor Hostel', amount: NOT_IN_LOG, kind: 'unknown' },
    { what: STOP_COST_LABELS.moto, detail: '', amount: NOT_IN_LOG, kind: 'unknown' },
    { what: STOP_COST_LABELS.flightIn, detail: 'Lowland Air', amount: NOT_IN_LOG, kind: 'unknown' },
    { what: LIVE_BUDGET_LABEL, detail: '', amount: '$210.00', kind: 'paid' },
  ]);
  const nameless = cardOf(await NO_NAME);
  assert.equal(nameless.stayName, null);
  assert.deepEqual(liveStopCostRows(nameless)[0], { what: STOP_COST_LABELS.stay, detail: LIVE_BUDGET_LABEL, amount: '$360.00', kind: 'paid' }, 'the word alone');
  assert.deepEqual(liveStopCostRows({ ...nameless, budgetCents: null })[1], { what: LIVE_BUDGET_LABEL, detail: '', amount: NOT_IN_LOG, kind: 'unknown' }, 'a stop with no budget: not in the log');
});

test('C6 the three words are typed once — in the trip log’s words leaf, keyed by the three, its "Budget" the label’s — and read there by the live page’s words and the card’s lines; "Part paid" once in src; no trip or live file types any of them', () => {
  assert.deepEqual(LIVE_FIGURE_SAID_WORDS, { budget: 'Budget', paid: 'Paid', part: 'Part paid' });
  assert.equal(LIVE_FIGURE_SAID_WORDS.budget, LIVE_BUDGET_LABEL);
  const leaf = code(LOG_WORDS);
  assert.equal(count(leaf, "export const LIVE_FIGURE_SAID_WORDS: Readonly<Record<'budget' | 'paid' | 'part', string>> = { budget: LIVE_BUDGET_LABEL, paid: 'Paid', part: 'Part paid' };"), 1, 'keyed by the three words — no type of the reader’s');
  for (const word of ['Budget', 'Paid', 'Part paid']) {
    assert.equal(count(leaf, `'${word}'`), 1, `"${word}": once in the leaf`);
    for (const file of TRIP_FILES) assert.equal(count(code(file), `'${word}'`), 0, `"${word}" is not typed in ${file}`);
  }
  assert.deepEqual(srcFiles().filter((file) => code(file).includes("'Part paid'")), [LOG_WORDS], '"Part paid": once in src');
  const live = code(LIVE_WORDS);
  assert.doesNotMatch(live, /\bBUDGET_WORD\b/, 'BUDGET_WORD is gone');
  assert.match(live, /^import \{ LIVE_BUDGET_LABEL, LIVE_FIGURE_SAID_WORDS, PLACE_JOIN, stopWords, titlePlace \} from '\.\/wasHereWords';$/m, 'the live words read them from the leaf');
  assert.match(live, /^const SAID_WORDS: SameKeys<keyof typeof LIVE_FIGURE_SAID_WORDS, LiveStopFigureSaid> extends true \? Readonly<Record<LiveStopFigureSaid, string>> : never = LIVE_FIGURE_SAID_WORDS;$/m, 'where they are read, the type pass holds their keys equal to the reader’s, both ways');
  assert.match(code(POST_WORDS), /^import \{ JOIN, LIVE_BUDGET_LABEL, LIVE_FIGURE_SAID_WORDS, stayWords, stopWords, tripOrder \} from '\.\/wasHereWords';$/m, 'the card’s lines read them, and JOIN, from the leaf');
});

test('C7 the card’s amounts are the page’s four figures, line by line — the stay, ground transport and the flight in, each amount and its word — for a stop coming up, one being recorded and one with no amounts; the page draws those notes', async () => {
  const said = (detail: string): string => detail.split(JOIN)[0]; // BLOG-LIVE-01c (2026-12-06): the word is a line's first part now; its last until then
  for (const answer of [await COMING, await RECORDED, await NO_AMOUNT]) {
    const stop = onlyStop(answer);
    const card = cardOf(answer);
    const lines = liveStopCostRows(card);
    const tiles = liveTileWords(stop);
    const page = markupOf(answer);
    const line = (what: string) => only(lines.filter((l) => l.what === what), what);
    const tile = (label: string) => only(tiles.filter((t) => t.label === label), label);
    // the stay: the line's amount is the figure's cents; the page's note spreads the same cents over the nights, after the same word
    const stay = line(STOP_COST_LABELS.stay);
    const stayTile = tile(TILE_LABELS.stay);
    if (stop.four.stay.cents === null) assert.deepEqual([stay.amount, stayTile.value.text, stayTile.note], [NOT_IN_LOG, NOT_IN_LOG, null]);
    else {
      assert.equal(stay.amount, functionalMoneyWords(stop.four.stay.cents));
      assert.equal(stayTile.note, `${said(stay.detail)}${JOIN}${spreadWords(stop.four.stay.cents, stop.nights, 'nights')}`);
      assert.ok(stayTile.note !== null && stayTile.note.startsWith(`${LIVE_FIGURE_SAID_WORDS[card.staySaid]}${JOIN}${stay.amount} ÷ `), 'the page’s stay: the card’s word and amount');
    }
    // ground transport: the same, over the days
    const ground = line(STOP_COST_LABELS.moto);
    const groundTile = tile(TILE_LABELS.moto);
    if (stop.four.ground.cents === null) assert.deepEqual([ground.amount, groundTile.value.text, groundTile.note], [NOT_IN_LOG, NOT_IN_LOG, null]);
    else {
      assert.equal(ground.amount, functionalMoneyWords(stop.four.ground.cents));
      assert.equal(groundTile.note, `${said(ground.detail)}${JOIN}${spreadWords(stop.four.ground.cents, stop.nights, 'days')}`);
    }
    // the flight in: the page's figure is the line's amount, its note the same word and the same name
    const flight = line(STOP_COST_LABELS.flightIn);
    const flightTile = tile(TILE_LABELS.flight);
    assert.equal(flightTile.value.text, flight.amount);
    if (stop.four.flight.cents !== null) assert.equal(flightTile.note, `${said(flight.detail)}${JOIN}${card.flightName}`);
    for (const t of [stayTile, groundTile, flightTile]) if (t.note !== null) assert.equal(count(page, `<p class="ts-post-tile__note">${esc(t.note)}</p>`), 1, `the page draws "${t.note}"`);
  }
});

test('C8 the front door draws the recorded stop’s card from those lines — the stay and the flight in with their words and names, ground transport with its word, the stop’s Budget as it was', async () => { // BLOG-LIVE-01c (2026-12-06): the word first; names and words until then
  const home = renderToStaticMarkup(React.createElement(WasHereView, { rows: [], costs: [], today: DURING, live: { read: true, cards: liveStopCardsOf((await RECORDED).stops, {}) } }));
  const at = home.indexOf('data-was-here="port-lark-2027-03" data-was-here-live="true"');
  assert.ok(at > 0, 'the live card');
  const article = home.slice(at, home.indexOf('</article>', at));
  assert.deepEqual(article.match(/<div class="ts-story-cost" [\s\S]*?<\/dd><\/div>/g), [
    '<div class="ts-story-cost" data-was-here-cost="Stay"><dt class="ts-story-cost__what">Stay</dt><dd class="ts-story-cost__name" title="Paid · Harbor Hostel">Paid · Harbor Hostel</dd><dd class="ts-story-cost__amount" data-kind="paid">$332.75</dd></div>', // BLOG-LIVE-01c (2026-12-06): the word first, then the name; the name first until then
    '<div class="ts-story-cost" data-was-here-cost="Ground transport"><dt class="ts-story-cost__what">Ground transport</dt><dd class="ts-story-cost__name" title="Part paid">Part paid</dd><dd class="ts-story-cost__amount" data-kind="paid">$28.75</dd></div>',
    '<div class="ts-story-cost" data-was-here-cost="Flight in"><dt class="ts-story-cost__what">Flight in</dt><dd class="ts-story-cost__name" title="Paid · Lowland Air">Paid · Lowland Air</dd><dd class="ts-story-cost__amount" data-kind="paid">$431.50</dd></div>', // BLOG-LIVE-01c (2026-12-06): the word first, then the name; the name first until then
    '<div class="ts-story-cost" data-was-here-cost="Budget"><dt class="ts-story-cost__what">Budget</dt><dd class="ts-story-cost__name"></dd><dd class="ts-story-cost__amount" data-kind="paid">$1,077.00</dd></div>',
  ]);
});

// ── S · THE COSTS SECTION ─────────────────────────────────────────────────────────────────────────────────────────────────────────

/** A "Budget by category" row as drawn: its dot's ink, what it holds, its rate. */
const SPLIT_ROW = /<div class="ts-post-split__row"><span class="ts-post-dot ([^"]+)" aria-hidden="true"><\/span><p class="ts-post-split__what">(.*?)<\/p><p class="ts-post-split__rate">([^<]*)<\/p><\/div>/g;

test('S1 "Budget by category": a row’s sum is its spread alone; what is spent of it so far is a span of its own after the sum, wearing the sum’s class and its own, only when there is one — the words and the drawn rows, held whole', async () => {
  const answer = await RECORDED;
  const stop = onlyStop(answer);
  const share = liveShareWords(stop);
  assert.ok(share !== null);
  assert.deepEqual(share.rows.map((row) => [row.name, row.sum, row.spent]), [
    ['Flight in', '$420.00 ÷ 9 days', 'spent $431.50 so far'],
    ['Stay', '$360.00 ÷ 9 days', 'spent $332.75 so far'],
    ['Ground transport', '$12.00 ÷ 9 days', 'spent $13.75 so far'],
    ['Reef Pass', '$60.00 ÷ 9 days', null],
    ['Ground transport', '$15.00 ÷ 9 days', null],
    ['Brunch', '$30.00 ÷ 9 days', 'spent $12.50 so far'],
    ['Outing', '$75.00 ÷ 9 days', null],
    ['Dinner', '$45.00 ÷ 9 days', null],
    ['Night Out', '$60.00 ÷ 9 days', 'spent $15.27 so far'],
  ]);
  for (const row of share.rows) assert.equal(row.sum, spreadWords(row.budgetCents, stop.nights, 'days'), `${row.name}: the sum is the spread alone`);
  const drawn = [...markupOf(answer).matchAll(SPLIT_ROW)].map((m) => [m[2], m[3]]);
  assert.deepEqual(drawn, share.rows.map((row) => [
    `<span class="ts-post-split__name">${esc(row.name)}</span> <span class="ts-post-split__sum">${esc(row.sum)}</span>${row.spent === null ? '' : `<span class="ts-post-split__sum ts-live-split__spent">${esc(row.spent)}</span>`}`,
    esc(row.rate),
  ]), 'each row drawn whole: the spent span right after the sum, only where there is one');
  assert.equal(count(markupOf(await COMING), 'ts-live-split__spent'), 0, 'a stop coming up draws no spent line');
  assert.equal(count(code(VIEW), '{row.spent !== null && <span className="ts-post-split__sum ts-live-split__spent">{row.spent}</span>}'), 1);
  // How wide these rows draw at 320 px is a browser's to measure, not this file's: the PR says how it was checked.
});

/** A part's cost row, the last of the "Every day" rows, with the total drawn right after it. */
const OWN_THEN_TOTAL = /<div class="ts-post-cost ts-post-cost--own"><div><p class="ts-post-cost__name">[^<]*<\/p>(?:<p class="ts-post-cost__detail">[^<]*<\/p>)?<\/div><p class="ts-post-cost__amount[^"]*">[^<]*<\/p><\/div><div class="ts-post-total">/;

test('S2 the total after the stop’s own parts: the costs card draws the total right after its last "Every day" row — what the margin rule reaches; a stop with no parts draws it after a cost row, which the rule does not reach', async () => {
  const lastRowBeforeTotal = (markup: string): string => { const total = markup.indexOf('<div class="ts-post-total">'); const row = markup.lastIndexOf('<div class="ts-post-cost', total); return markup.slice(row, markup.indexOf('>', row) + 1); };
  const recorded = markupOf(await RECORDED);
  assert.match(recorded, OWN_THEN_TOTAL);
  assert.equal(lastRowBeforeTotal(recorded), '<div class="ts-post-cost ts-post-cost--own">');
  const alone = markupOf(await liveOf([STAY]));
  assert.equal(count(alone, 'ts-post-cost--own'), 0, 'no parts');
  assert.doesNotMatch(alone, OWN_THEN_TOTAL);
  assert.equal(lastRowBeforeTotal(alone), '<div class="ts-post-cost ts-post-cost--first">', 'the total after the stay’s row');
});

// ── N · A DAY CARD'S NAME ─────────────────────────────────────────────────────────────────────────────────────────────────────────

test('N1 a day row’s name: its vendor; with none, "Nothing picked yet" only while the row holds no record — planned or not recorded; none once it went or was skipped, and its card draws no h3 — its when-line and its foot as they were', async () => {
  const answer = await NAMED;
  const rows = onlyStop(answer).days.flatMap((day) => day.rows);
  const row = (kind: string): LiveStopRow => only(rows.filter((r) => r.kind === kind), kind);
  const KINDS = ['Sea Swim', 'Cliff Walk', 'Lunch', 'Kayak', 'Night Market'];
  assert.deepEqual(KINDS.map((kind) => [kind, row(kind).went, row(kind).vendor, liveRowNameWords(row(kind))]), [
    ['Sea Swim', WENT_WORD, null, null],
    ['Cliff Walk', SKIPPED_WORD, null, null],
    ['Lunch', WENT_WORD, 'Blue Gull Noodles', 'Blue Gull Noodles'],
    ['Kayak', NOT_RECORDED_WORDS, null, LIVE_NOTHING_PICKED],
    ['Night Market', PLANNED_WORD, null, LIVE_NOTHING_PICKED],
  ]);
  const markup = markupOf(answer);
  const articles = [...markup.matchAll(/<article class="ts-live-stop" data-live-row="\d+">([\s\S]*?)<\/article>/g)].map((m) => m[1]);
  const card = (kind: string): string => only(articles.filter((a) => a.includes(`<span>${esc(liveRowWhenWords(row(kind)))}</span>`)), `card of ${kind}`);
  const partsOf = (html: string): string[] => [...html.matchAll(/<(p|h3) class="([^"]+)"/g)].map((m) => m[2]);
  const namesOf = (html: string): string[] => [...html.matchAll(/<h3 class="ts-live-stop__name">([^<]*)<\/h3>/g)].map((m) => m[1]);
  assert.deepEqual(KINDS.map((kind) => [kind, partsOf(card(kind)), namesOf(card(kind))]), [
    ['Sea Swim', ['ts-live-stop__when', 'ts-live-stop__foot'], []],
    ['Cliff Walk', ['ts-live-stop__when', 'ts-live-stop__foot'], []],
    ['Lunch', ['ts-live-stop__when', 'ts-live-stop__name', 'ts-live-stop__foot'], ['Blue Gull Noodles']],
    ['Kayak', ['ts-live-stop__when', 'ts-live-stop__name', 'ts-live-stop__foot'], [LIVE_NOTHING_PICKED]],
    ['Night Market', ['ts-live-stop__when', 'ts-live-stop__name', 'ts-live-stop__foot'], [LIVE_NOTHING_PICKED]],
  ]);
  assert.match(card('Sea Swim'), /<span class="ts-live-stop__state ts-live-stop__state--went">/, 'a went row keeps its state chip');
  assert.equal(count(code(VIEW), '{nameLine !== null && <h3 className="ts-live-stop__name">{nameLine}</h3>}'), 1, 'the view draws the h3 only when there is a name');
});

// ── K · THE LIVE BLOCK'S RULES ────────────────────────────────────────────────────────────────────────────────────────────────────

const WHEN_RULE = '.ts-live-stop__when { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0; font-family: var(--font-mono); font-size: 11px; line-height: 1.4; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ts-fs-ink-muted); }';
const STATE_RULE = '.ts-live-stop__state { margin-left: auto; white-space: nowrap; padding: 3px 10px; border: 1px solid var(--ts-fs-chip-line); border-radius: 999px; background-color: rgb(var(--ts-fs-white)); letter-spacing: 0.06em; color: var(--ts-fs-ink-soft); }';
const SAID_LABEL_RULE = '.ts-live-stop__said-label { display: block; margin-bottom: 2px; font-family: var(--font-mono); font-size: 11px; line-height: 1.4; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ts-fs-ink-muted); }';
const TOTAL_RULE = '.ts-live .ts-post-cost--own + .ts-post-total { margin-top: 12px; }';
const SPENT_RULE = '.ts-live .ts-live-split__spent { display: block; margin-top: 2px; }';
/** The port's three rules these sit on, as they stood: not one changes. */
const PORT_RULES = [
  '.ts-post-cost--own { padding: 12px 0 2px; border-bottom: 0; }',
  '.ts-post-total { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: 16px; margin-top: -1px; padding: 16px 0 4px; border-top: 2px solid var(--ts-fs-button-line); }',
  '.ts-post-split__sum { font-family: var(--font-mono); font-size: 12px; color: var(--ts-fs-ink-muted); white-space: nowrap; }',
];

test('K1 the live block: the when-line wraps and the state chip keeps to one line — each in place, byte for byte — and two rules after the said label’s: the total’s margin behind the page’s root class, the spent line a block; the block’s header names both; the port’s rules stand', () => {
  const lines = whole(GLOBALS).split('\n');
  const when = lines.indexOf(WHEN_RULE);
  assert.ok(when > 0, 'the when-line’s rule');
  assert.deepEqual(lines.slice(when - 1, when + 2), ['.ts-live-stop:last-child { padding-bottom: 4px; }', WHEN_RULE, STATE_RULE], 'the when-line’s rule and the chip’s, where they stood');
  assert.ok(lines[when + 2].startsWith('.ts-live-stop__state--went { '), 'then the went chip’s, as it stood');
  const label = lines.indexOf(SAID_LABEL_RULE);
  assert.ok(label > when, 'the said label’s rule');
  assert.deepEqual(lines.slice(label + 1, label + 3), [TOTAL_RULE, SPENT_RULE], 'the two new rules, right after the said label’s');
  assert.ok(lines[label + 3].startsWith('.ts-live-stop__foot { '), 'then the foot’s, as it stood');
  const css = code(GLOBALS);
  for (const rule of [WHEN_RULE, STATE_RULE, TOTAL_RULE, SPENT_RULE, ...PORT_RULES]) assert.equal(count(css, rule), 1, rule);
  for (const selector of ['.ts-live-stop__when {', '.ts-live-stop__state {', '.ts-live-split__spent', '+ .ts-post-total']) assert.equal(count(css, selector), 1, `${selector}: one rule`);
  const header = comments(GLOBALS);
  assert.ok(header.includes('BLOG-LIVE-01b (Alex, 2026-12-06): and two for the costs:'), 'the block’s header');
  assert.ok(header.includes('(.ts-live .ts-post-cost--own + .ts-post-total —') && header.includes('(.ts-live .ts-live-split__spent)'), 'it names the two');
});

// ── J · JOIN, ONCE, AND WHAT LOADS FIRST ──────────────────────────────────────────────────────────────────────────────────────────

const TSX = resolve(ROOT, 'node_modules', '.bin', 'tsx');
/** A fresh process that loads the card's lines FIRST, on their own, and builds a made-up card's lines. */
const POST_FIRST = `const words = require('./${POST_WORDS}');
process.stdout.write(JSON.stringify(words.liveStopCostRows({ stayCents: 33275, staySaid: 'paid', stayName: 'Harbor Hostel', groundCents: 2875, groundSaid: 'part', flightCents: null, flightSaid: null, flightName: null, budgetCents: 107700 })));`;
/** A fresh process that loads the pages' words FIRST, then the leaf. */
const PAGE_FIRST = `const page = require('./${PAGE_WORDS}');
const leaf = require('./${LOG_WORDS}');
process.stdout.write(JSON.stringify({ join: page.JOIN, same: page.JOIN === leaf.JOIN, tiles: Object.keys(page.TILE_LABELS).length }));`;

test('J1 JOIN is typed once, in the trip log’s words leaf, which still imports a type and experienceWords alone; the pages’ words read it there and re-export it on their one line, so its three readers do not move; the card’s lines load first, on their own, and so do the pages’ words (Alex’s option 1)', () => {
  assert.equal(JOIN, ' · ');
  assert.equal(PAGE_JOIN, JOIN, 'one value');
  const leaf = code(LOG_WORDS);
  assert.deepEqual(leaf.split('\n').filter((line) => line.startsWith('import ')), ["import type { WasHereRow } from './wasHere';", "import { dateWords, dayWords } from './experienceWords';"], 'the leaf’s two imports, as they were');
  assert.deepEqual(specsOf(leaf, LOG_WORDS), ['./wasHere', './experienceWords']);
  assert.equal(count(leaf, "export const JOIN = ' · ';"), 1);
  assert.equal(count(leaf, "' · '"), 1, 'typed once there');
  assert.ok(leaf.includes('  return items.join(JOIN);\n'), 'the leaf’s list joins with JOIN');
  for (const file of TRIP_FILES) assert.equal(count(code(file), "' · '"), 0, `${file} types no JOIN of its own`);
  assert.equal(code(PAGE_WORDS).split('\n')[42], "import { JOIN } from './wasHereWords'; export { JOIN };", 'tripPostPageWords.ts :43 reads it and re-exports it');
  assert.ok(code(LIVE_WORDS).split('\n')[36].startsWith('import { JOIN, ') && code(LIVE_WORDS).split('\n')[36].endsWith(" from './tripPostPageWords';"), 'liveStopWords.ts :37 reads it there still');
  assert.equal(code(READER).split('\n')[30], "import { JOIN } from './tripPostPageWords';", 'liveStops.ts :31 reads it there still');
  assert.ok(code(VIEW).split('\n')[40].startsWith('import { EARLIER_DAY, JOIN, ') && code(VIEW).split('\n')[40].endsWith(" from '@/lib/tripPostPageWords';"), 'LiveStopView.tsx :41 reads it there still');
  const post = spawnSync(TSX, ['-e', POST_FIRST], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(post.status, 0, `the card’s lines load first: ${post.stderr}`);
  assert.deepEqual(JSON.parse(post.stdout), [
    { what: 'Stay', detail: 'Paid · Harbor Hostel', amount: '$332.75', kind: 'paid' }, // BLOG-LIVE-01c (2026-12-06): the word first, then the name; the name first until then
    { what: 'Ground transport', detail: 'Part paid', amount: '$28.75', kind: 'paid' },
    { what: 'Budget', detail: '', amount: '$1,077.00', kind: 'paid' },
  ]);
  const page = spawnSync(TSX, ['-e', PAGE_FIRST], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(page.status, 0, `the pages’ words load first: ${page.stderr}`);
  assert.deepEqual(JSON.parse(page.stdout), { join: ' · ', same: true, tiles: Object.keys(TILE_LABELS).length });
});

// ── P · WHAT THE PUBLIC PAGES IMPORT ──────────────────────────────────────────────────────────────────────────────────────────────

test('P1 what the public pages import: Our Story’s section reaches the card’s lines, the trip log’s words leaf and the cards’ leaf — never the reader, the live words or the sheet’s rules', () => {
  const reached = closureOf([SECTION]).files;
  for (const file of [POST_WORDS, LOG_WORDS, CARDS]) assert.ok(reached.includes(file), `${file} is reached`);
  for (const file of [READER, LIVE_WORDS, PAGE_WORDS]) assert.ok(!reached.includes(file), `${file} is not reached`);
  assert.deepEqual(reached.filter((file) => file.startsWith('src/lib/operations/')), [], 'nothing of the sheet’s rules');
});
