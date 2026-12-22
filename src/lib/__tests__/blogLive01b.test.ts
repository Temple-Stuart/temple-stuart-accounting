/**
 * BLOG-LIVE-01b (Alex, 2026-12-06) — a live stop while its rows are recorded: the home card, "Budget by category", a day card's name
 * line, and the live block's rules.
 *
 * THE CARD (src/lib/liveStopCards.ts) — HOME-LIVE-02 (2026-12-06): ten facts — each of the stop's cost rows by its category and its type,
 * its budget and what it paid, and the stop's spent; its lines (src/lib/tripPostWords.ts liveStopCostRows) one per cost row, then the
 * whole stop's, its budget beside its actual, with no vendor and no said word. Until then (BLOG-LIVE-01b) it held sixteen facts — the
 * stop's four figures for the stay, ground transport and the flight in, each with its word — and its lines read Stay, Ground transport
 * and Flight in, each detail its word, JOIN and its name (BLOG-LIVE-01c: the word first). The three words are typed once, in the trip
 * log's words leaf (src/lib/wasHereWords.ts LIVE_FIGURE_SAID_WORDS), with JOIN beside them; the pages' words leaf reads JOIN from there
 * and re-exports it (Alex's option 1). The live page's figure notes read the three words; the card's lines read none of them now.
 * HOME-LIVE-03 (Alex, 2026-12-09): THE CARD holds eight facts — its costs three lines, Stay, Ground transport and Flight in, each its
 * rows' budgets summed and what they paid summed, with no type and no whole stop's line. C1–C8 and J1 are re-pointed in place, each dated.
 * "BUDGET BY CATEGORY" (liveShareWords; src/components/trip/LiveStopView.tsx): a row's sum is its spread alone, and what is spent of it
 * so far is a span of its own after the sum, only when there is one. STOPPAGE-02 (Alex, 2026-12-21): neither is drawn now — a row its name and its total, the card opening on Total; S1 re-pointed in place.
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
import type { LiveStopRow, LiveStopsAnswer } from '../liveStops'; // HOME-LIVE-02 (2026-12-06): LiveStop left: no test reads its four figures now
import { liveStopCardsOf, type LiveStopCard } from '../liveStopCards';
import { STOP_COST_LABELS, liveStopCostRows } from '../tripPostWords'; // HOME-LIVE-03 (2026-12-09): STOP_COST_LABELS back — a card's three lines are the typed labels // ACCTYPE-01 (2026-12-08): NOT_IN_LOG left — C7 compared the page's cost row amounts, words where none, until then · HOME-LIVE-02 (2026-12-06): STOP_COST_LABELS left: no live line reads the typed labels now
import { JOIN as PAGE_JOIN, TILE_LABELS, spreadWords } from '../tripPostPageWords';
import { JOIN, LIVE_BUDGET_LABEL, LIVE_FIGURE_SAID_WORDS, LIVE_WHOLE_STOP_LABEL } from '../wasHereWords'; // HOME-LIVE-02 (2026-12-06): the whole stop's label, for the live lines — HOME-LIVE-03 (2026-12-09): for the page's whole stop's row, which no card draws now
import { liveLedgerWords, liveShareWords, liveStopsAround } from '../liveStopWords'; // ACCTYPE-01 (2026-12-08): the ledger's words, for C7 — liveCostWords and liveTotalWords, the page's cost rows and total, went with the old costs card // DAYS-03 (2026-12-07): LIVE_NOTHING_PICKED, liveRowNameWords and liveRowWhenWords — N1's card, its name line and its when-line — left with the row cards // HOME-LIVE-02 (2026-12-06): the page's cost rows and total, for C7; liveTileWords left with the four figures
import { PLANNED_WORD, WENT_WORD } from '../operations/ledger';
import { NOT_RECORDED_WORDS, SKIPPED_WORD } from '../operations/stopRecord';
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
const markupOf = (answer: LiveStopsAnswer): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null, reels: [] })); // PASTLIVE-01 (2026-12-08): the view's required `own` — a typed stop's own parts; none here // MYWORDS-01 (2026-12-08): the view takes no `journal` — DAYS-03 (2026-12-07): the view's required `journal` — none published here (days03.test.ts draws the published ones) // SUMMARY-02 (2026-12-06): the view's required `summary` — none published here (summary02.test.ts draws the published ones) // REELS-01 (2026-12-22): `reels: []` — the stop's reel series, none; a required prop of the view

/** The eight, in the order a card holds them (HOME-LIVE-03, 2026-12-09 — TEN, budgetCents and spentCents after state, until then; HOME-LIVE-02, 2026-12-06 — the sixteen before that). */
const EIGHT = ['id', 'number', 'place', 'from', 'to', 'state', 'costs', 'image'];
/** HOME-LIVE-02 (2026-12-06): a live line's amount — money, or the mark when its cents are null. */
const MONEY = (text: string): { text: string; none: boolean } => ({ text, none: false }); const MARK = { text: '—', none: true };

// ── C · THE CARD ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('C1 the card’s facts: exactly the eight, in order — the interface and every card built; its three lines, each exactly its two, in order; of a cost the source reads its role, its row’s budget, and what it paid; it still imports one type alone (HOME-LIVE-03, 2026-12-09 — the ten, each cost its four, and of a cost its row’s category and kind too, until then; HOME-LIVE-02, 2026-12-06 — the sixteen, the said word and three of the four figures before that)', async () => {
  const src = code(CARDS);
  const card = /export interface LiveStopCard \{\n([\s\S]*?)\n\}/.exec(src);
  assert.ok(card !== null, 'the card’s interface');
  assert.deepEqual([...card[1].matchAll(/^ {2}(\w+): /gm)].map((m) => m[1]), EIGHT, 'the interface: the eight, in order');
  for (const answer of [await COMING, await RECORDED, await BARE, await NO_AMOUNT, await NO_NAME]) {
    const built = cardOf(answer);
    assert.deepEqual(Object.keys(built), EIGHT, 'a card built: the eight own keys, in order');
    assert.deepEqual(Object.keys(built.costs), ['stay', 'ground', 'flightIn'], 'its three lines, in order');
    for (const line of Object.values(built.costs)) assert.deepEqual(Object.keys(line), ['budgetCents', 'actualCents'], 'each line: its two, in order'); // HOME-LIVE-03 (2026-12-09): each cost its four, ['category', 'type', 'budgetCents', 'actualCents'], until then
  }
  assert.doesNotMatch(src, /LiveStopCardSaid|LiveStopCardFigure|\bfour: /, 'the said word and the four figures are read no more');
  assert.match(src, /^ {2}costs: readonly \{ role: string; row: \{ budgetCents: number \| null \}; paidCents: number \| null \}\[\];$/m, 'of a cost: its role, its row’s budget, and what it paid — no vendor, no category, no type'); // HOME-LIVE-03 (2026-12-09): its row's category, kind and budget until then — row: { category: string | null; kind: string; budgetCents: number | null }
  assert.deepEqual(specsOf(src, CARDS), ['./wasHere'], 'one import, a type — the reader is never named');
});

test('C2 the stay’s and the flight in’s lines: each its label, its budget beside its actual — the mark before it went, what it paid once it went with an amount; the rows’ budgets stand beside it, and the flight’s vendor is not on the card (HOME-LIVE-03, 2026-12-09: each its label alone — its category and its type until then; HOME-LIVE-02, 2026-12-06 — the stop’s own figures and their words before that)', async () => {
  const lineOf = async (answer: Promise<LiveStopsAnswer>, what: string) => only(liveStopCostRows(cardOf(await answer)).filter((l) => l.what === what), what); // HOME-LIVE-03 (2026-12-09): by its label alone — (what, name), its category and its type, until then
  assert.deepEqual(await lineOf(COMING, STOP_COST_LABELS.stay), { what: STOP_COST_LABELS.stay, budget: MONEY('$360.00'), actual: MARK }, 'coming up: the budget, and no actual yet'); // HOME-LIVE-03 (2026-12-09): { what: 'Trip Lodging', name: 'Harbor Hostel', … } until then, and the same for the three below
  assert.deepEqual(await lineOf(RECORDED, STOP_COST_LABELS.stay), { what: STOP_COST_LABELS.stay, budget: MONEY('$360.00'), actual: MONEY('$332.75') }, 'went with an amount: what was paid, beside the budget');
  assert.deepEqual(await lineOf(COMING, STOP_COST_LABELS.flightIn), { what: STOP_COST_LABELS.flightIn, budget: MONEY('$420.00'), actual: MARK }); // HOME-LIVE-03 (2026-12-09): { what: 'Trip Flights', name: 'Flight', … } until then
  assert.deepEqual(await lineOf(RECORDED, STOP_COST_LABELS.flightIn), { what: STOP_COST_LABELS.flightIn, budget: MONEY('$420.00'), actual: MONEY('$431.50') });
  const lived = onlyStop(await RECORDED);
  assert.deepEqual(lived.costs.filter((cost) => cost.role === 'stay' || cost.role === 'flight').map((cost) => [cost.role, cost.row.budgetCents, cost.paidCents]), [['flight', 42000, 43150], ['stay', 36000, 33275]], 'the rows: their budgets and what they paid, both read');
  assert.ok(!JSON.stringify(cardOf(await RECORDED)).includes('Lowland Air'), 'the flight’s vendor is not on the card');
});

test('C3 ground transport: one line, its rows’ budgets summed beside what they paid summed — the ferry’s and the shuttle’s budgets, the ferry’s paid alone — and never said "part" (HOME-LIVE-03, 2026-12-09: each ground row its own line under its category, never summed, until then; HOME-LIVE-02, 2026-12-06 — the ground rows’ sum and its word before that)', async () => {
  const lines = liveStopCostRows(cardOf(await RECORDED));
  assert.deepEqual(lines.filter((line) => line.what === STOP_COST_LABELS.moto).map((line) => [line.budget, line.actual]), [[MONEY('$27.00'), MONEY('$13.75')]]); // HOME-LIVE-03 (2026-12-09): the lines of 'Trip Rides', [['Harbor Ferry', MONEY('$12.00'), MONEY('$13.75')], ['Harbor Shuttle', MONEY('$15.00'), MARK]], until then
  assert.ok(!JSON.stringify(lines).includes(LIVE_FIGURE_SAID_WORDS.part), 'no line says part paid');
});

test('C4 a stop with no ground row and no flight still draws its three lines — ground transport and the flight in each the mark beside the mark; every card three lines, no more (HOME-LIVE-03, 2026-12-09: no ground line and no flight line — the lines the stop’s cost rows, then the whole stop’s — until then; HOME-LIVE-02, 2026-12-06 — the ground facts null and null, and no Ground transport line, before that)', async () => {
  const bare = onlyStop(await BARE);
  assert.deepEqual(bare.costs.map((cost) => cost.role), ['stay'], 'the stay alone among its costs');
  assert.deepEqual(liveStopCostRows(cardOf(await BARE)).map((line) => [line.what, line.budget, line.actual]), [[STOP_COST_LABELS.stay, MONEY('$360.00'), MARK], [STOP_COST_LABELS.moto, MARK, MARK], [STOP_COST_LABELS.flightIn, MARK, MARK]], 'the stay’s line, then ground transport and the flight in, each the mark'); // HOME-LIVE-03 (2026-12-09): [line.what, line.name] — [['Trip Lodging', 'Harbor Hostel'], [LIVE_WHOLE_STOP_LABEL, '']], 'the stay’s line and the whole stop’s' — until then
  for (const answer of [await COMING, await RECORDED, await NO_AMOUNT, await NO_NAME]) assert.equal(liveStopCostRows(cardOf(answer)).length, 3, 'three lines, whatever its cost rows'); // HOME-LIVE-03 (2026-12-09): onlyStop(answer).costs.length + 1, 'one line per cost row, then the whole stop’s', until then
});

test('C5 a line’s label is its typed label, and it holds no name; no card line carries a said word or JOIN; an amount is money, or the mark when its cents are null — never $0 (HOME-LIVE-03, 2026-12-09: its label its category and its name its type until then; HOME-LIVE-02, 2026-12-06 — a detail of its word, JOIN and its name before that)', async () => {
  for (const answer of [await COMING, await RECORDED, await BARE, await NO_AMOUNT, await NO_NAME]) {
    const lines = liveStopCostRows(cardOf(answer));
    assert.deepEqual(lines.map((line) => [line.what, 'name' in line]), [[STOP_COST_LABELS.stay, false], [STOP_COST_LABELS.moto, false], [STOP_COST_LABELS.flightIn, false]], 'its label, and no name'); // HOME-LIVE-03 (2026-12-09): stop.costs.forEach((cost, i) => [lines[i].what, lines[i].name] against [cost.row.category, cost.row.kind]), 'its category and its type', until then
    for (const line of lines) for (const part of [line.what, line.budget.text, line.actual.text]) { // HOME-LIVE-03 (2026-12-09): line.name went with the type
      for (const word of Object.values(LIVE_FIGURE_SAID_WORDS)) assert.ok(!part.includes(word), `"${part}" carries no said word`);
      assert.ok(!part.includes(JOIN), `"${part}" carries no JOIN`);
    }
  }
  assert.deepEqual(liveStopCostRows(cardOf(await NO_AMOUNT)).map((line) => [line.what, line.budget, line.actual]), [[STOP_COST_LABELS.stay, MARK, MARK], [STOP_COST_LABELS.moto, MARK, MARK], [STOP_COST_LABELS.flightIn, MARK, MARK]], 'no amounts: the mark, never $0'); // HOME-LIVE-03 (2026-12-09): by name — [['Flight', MARK, MARK], ['Harbor Hostel', MARK, MARK], ['Harbor Shuttle', MARK, MARK], ['', MONEY('$210.00'), MARK]], the whole stop's last — until then
  assert.deepEqual(liveStopCostRows(cardOf(await NO_NAME))[0], { what: STOP_COST_LABELS.stay, budget: MONEY('$360.00'), actual: MARK }, 'a stay that names no vendor: its line as any stay’s'); // HOME-LIVE-03 (2026-12-09): [0].name, 'Harbor Hostel', 'a stay that names no vendor still has its type', until then
});

test('C6 the three words are typed once — in the trip log’s words leaf, keyed by the three, its "Budget" the label’s — and read there by the live page’s words alone (STOPPAGE-01, 2026-12-21: read by nothing now — the notes, their one reader, went; the words stay, for a later cleanup): the card’s lines read none of them and no JOIN; "Part paid" once in src; no trip or live file types any of them (HOME-LIVE-02, 2026-12-06 — the card’s lines read them, and JOIN, until then)', () => {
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
  assert.match(live, /^import \{ LIVE_COST_HEADS, LIVE_WHOLE_STOP_LABEL, PLACE_JOIN, stopWords, titlePlace \} from '\.\/wasHereWords';\s*$/m, 'the live words read none of them now: the notes, their one reader, went'); // STOPPAGE-01 (2026-12-21): LIVE_FIGURE_SAID_WORDS left the import — /^import \{ LIVE_COST_HEADS, LIVE_FIGURE_SAID_WORDS, … \} from '\.\/wasHereWords';\s*$/m, 'the live words read them from the leaf', until then // ACCTYPE-01 (2026-12-08): beside the front door card's two heads and its whole stop's label, the ledger's — /^import \{ LIVE_FIGURE_SAID_WORDS, PLACE_JOIN, stopWords, titlePlace \} from '\.\/wasHereWords';\s*$/m until then // DAYS-03 (2026-12-07): LIVE_BUDGET_LABEL left the import with the row cards' foot, its one reader there — /^import \{ LIVE_BUDGET_LABEL, LIVE_FIGURE_SAID_WORDS, … \} from '\.\/wasHereWords';$/m until then
  assert.doesNotMatch(live, /\bSAID_WORDS\b|LIVE_FIGURE_SAID_WORDS/, 'and nothing there holds their keys to the reader’s: SAID_WORDS went with the notes'); // STOPPAGE-01 (2026-12-21): /^const SAID_WORDS: SameKeys<keyof typeof LIVE_FIGURE_SAID_WORDS, LiveStopFigureSaid> extends true \? … = LIVE_FIGURE_SAID_WORDS;$/m, 'where they are read, the type pass holds their keys equal to the reader’s, both ways', until then
  const post = code(POST_WORDS);
  assert.match(post, /^import \{ NO_AMOUNT_MARK, stayWords, stopWords, tripOrder \} from '\.\/wasHereWords'; *$/m, 'the card’s lines read the mark from the leaf'); // HOME-LIVE-03 (2026-12-09): and the whole stop's label (LIVE_WHOLE_STOP_LABEL) until then
  assert.doesNotMatch(post, /LIVE_FIGURE_SAID_WORDS|\bJOIN\b/, 'and name neither the three words nor JOIN');
});

test('C7 the card against the page: the whole stop’s line is the page’s alone — the page’s ledger names its whole stop’s row and draws its budget and its actual, and no card line is the whole stop’s — for a stop coming up, one being recorded and one with no amounts (HOME-LIVE-03, 2026-12-09: the card’s last line was the page’s whole stop’s, the same label and amounts, each its words or none on both, until then; ACCTYPE-01, 2026-12-08: and line by line, each cost row’s amount on the page against the card’s, before that — HOME-LIVE-02, 2026-12-06 — the page’s four figures before that)', async () => {
  // ACCTYPE-01 (2026-12-08): the page draws no cost row's amount now — its ledger sums each TYPE's rows, day rows and cost rows (liveLedgerWords), and liveCostWords, the page's line for one cost row by the one amount rule, went with the old costs card — so each line's comparison went with it. The whole stop's line stands on both, and they are one: the stop's budget and what it spent
  // HOME-LIVE-03 (2026-12-09): no card draws the whole stop's line now — the page's stands alone. Until then the card's last line (whole) was held to the page's (liveLedgerWords(stop).whole): [whole.what, whole.name,
  // whole.budget.none, whole.actual.none] against [page.name, '', page.budget.none, page.actual.none], and each amount's text the page's where there was one
  for (const answer of [await COMING, await RECORDED, await NO_AMOUNT]) {
    const stop = onlyStop(answer);
    const lines = liveStopCostRows(cardOf(answer));
    const page = liveLedgerWords(stop).whole;
    assert.equal(page.name, LIVE_WHOLE_STOP_LABEL, 'the page names its whole stop’s row');
    assert.ok(!lines.some((line) => line.what === page.name), 'and no card line is the whole stop’s');
  }
  const recorded = markupOf(await RECORDED);
  assert.ok(recorded.slice(recorded.indexOf('ts-live-ledger__row--whole')).startsWith('ts-live-ledger__row--whole"><p class="ts-live-ledger__type">Whole stop</p>') && recorded.includes('aria-label="Actual $805.77">$805.77</p></div></div>'), 'the page draws the recorded stop’s spent, in the whole stop’s row'); // ACCTYPE-01 (2026-12-08): 'spent so far $805.77', the total's note, until then
});

test('C8 the front door draws the recorded stop’s card from those lines — the hidden head row, then its three lines, Stay, Ground transport and Flight in, each its budget beside its actual (HOME-LIVE-03, 2026-12-09: each booking by its category and its type, the whole stop’s last, until then; HOME-LIVE-02, 2026-12-06 — the stay and the flight in with their words and names before that)', async () => {
  const home = renderToStaticMarkup(React.createElement(WasHereView, { today: DURING, live: { read: true, cards: liveStopCardsOf((await RECORDED).stops, {}) } })); // PASTLIVE-01 (2026-12-08): the view takes { today, live } alone — `rows: [], costs: []`, no typed stop, handed beside them until then
  const at = home.indexOf('data-was-here="port-lark-2027-03" data-was-here-live="true"');
  assert.ok(at > 0, 'the live card');
  const article = home.slice(at, home.indexOf('</article>', at));
  assert.equal(article.slice(article.indexOf('<dl '), article.indexOf('</dl>') + 5), [
    '<dl class="ts-story-costs" data-was-here-costs="port-lark-2027-03">',
    '<div class="ts-story-cost ts-story-cost--two ts-story-cost--head" aria-hidden="true"><dt class="ts-story-cost__what"></dt><dd class="ts-story-cost__col">Budget</dd><dd class="ts-story-cost__col">Actual</dd></div>',
    '<div class="ts-story-cost ts-story-cost--two" data-was-here-cost="Stay"><dt class="ts-story-cost__what">Stay</dt><dd class="ts-story-cost__amount ts-story-cost__budget" aria-label="Budget $360.00">$360.00</dd><dd class="ts-story-cost__amount ts-story-cost__actual" aria-label="Actual $332.75">$332.75</dd></div>',
    '<div class="ts-story-cost ts-story-cost--two" data-was-here-cost="Ground transport"><dt class="ts-story-cost__what">Ground transport</dt><dd class="ts-story-cost__amount ts-story-cost__budget" aria-label="Budget $27.00">$27.00</dd><dd class="ts-story-cost__amount ts-story-cost__actual" aria-label="Actual $13.75">$13.75</dd></div>',
    '<div class="ts-story-cost ts-story-cost--two" data-was-here-cost="Flight in"><dt class="ts-story-cost__what">Flight in</dt><dd class="ts-story-cost__amount ts-story-cost__budget" aria-label="Budget $420.00">$420.00</dd><dd class="ts-story-cost__amount ts-story-cost__actual" aria-label="Actual $431.50">$431.50</dd></div>',
    '</dl>',
  ].join('')); // HOME-LIVE-03 (2026-12-09): six lines until then — Trip Flights/Flight $420.00 | $431.50, Trip Lodging/Harbor Hostel $360.00 | $332.75, Trip Rides/Harbor Ferry $12.00 | $13.75, Trip Outings/Reef Pass $60.00 | —, Trip Rides/Harbor Shuttle $15.00 | —, then Whole stop $1,077.00 | $805.77
});

// ── S · THE COSTS SECTION ─────────────────────────────────────────────────────────────────────────────────────────────────────────

/** A "Budget by category" row as drawn: its dot's ink, what it holds, its rate. */
const SPLIT_ROW = /<div class="ts-post-split__row ts-live-split__row"><span class="ts-post-dot ts-live-split__dot ([^"]+)" aria-hidden="true"><\/span><p class="ts-post-split__what">(.*?)<\/p><p class="ts-post-split__rate">([^<]*)<\/p><\/div>/g;

test('S1 "Budget by category": a row’s sum is its spread alone; what is spent of it so far is a span of its own after the sum, wearing the sum’s class and its own, only when there is one — the words and the drawn rows, held whole (STOPPAGE-02, 2026-12-21: neither now — a row its name and its total, the card opening on Total)', async () => {
  const answer = await RECORDED;
  const stop = onlyStop(answer);
  const share = liveShareWords(stop);
  assert.ok(share !== null);
  assert.deepEqual(share.rows.map((row) => [row.name, 'sum' in row, 'spent' in row]), [ // STOPPAGE-02 (2026-12-21): re-pointed in place — no row holds a sum or a spent line now; [row.name, row.sum, row.spent] until then, each row's sum and its spent line below
    ['Trip Flights', false, false], // '$420.00 ÷ 9 days', 'spent $431.50 of $420.00 so far' until then
    ['Trip Lodging', false, false], // '$360.00 ÷ 9 days', 'spent $332.75 of $360.00 so far' until then
    ['Trip Rides', false, false], // '$27.00 ÷ 9 days', 'spent $13.75 of $27.00 so far' until then
    ['Trip Meals', false, false], // '$75.00 ÷ 9 days', 'spent $12.50 of $75.00 so far' until then
    ['Trip Outings', false, false], // '$195.00 ÷ 9 days', 'spent $15.27 of $195.00 so far' until then
  ]); // ACCTYPE-01 (2026-12-08): a row an account, "spent $A of $B so far" — a row for each cost row and each part, "spent $A so far" (the ferry's and the shuttle's two ground rows, the pass, the four parts), until then
  for (const row of share.rows) assert.ok(!markupOf(answer).includes(esc(spreadWords(row.budgetCents, stop.nights, 'days'))), `${row.name}: its spread drawn nowhere`); // STOPPAGE-02 (2026-12-21): re-pointed in place — assert.equal(row.sum, spreadWords(…)), 'the sum is the spread alone', until then
  const drawn = [...markupOf(answer).matchAll(SPLIT_ROW)].map((m) => [m[2], m[3]]);
  assert.deepEqual(drawn, share.rows.map((row) => [
    `<span class="ts-post-split__name">${esc(row.name)}</span>`, // STOPPAGE-02 (2026-12-21): re-pointed in place — its name alone; ` <span class="ts-post-split__sum ts-live-split__sum">${esc(row.sum)}</span>` and, where it spent, `<span class="ts-post-split__sum ts-live-split__spent">${esc(row.spent)}</span>` after it until then // ACCTYPE-01 (2026-12-08): the sum wears ts-live-split__sum too, a line of its own
    esc(row.total), // STOPPAGE-02 (2026-12-21): its total, the card opening on Total — esc(row.rate) until then
  ]), 'each row drawn whole: its name alone, then its total');
  assert.equal(count(markupOf(await COMING), 'ts-live-split__spent'), 0, 'a stop coming up draws no spent line');
  assert.equal(count(code(VIEW), 'ts-live-split__spent'), 0, 'the view draws no spent line'); // STOPPAGE-02 (2026-12-21): re-pointed in place — count(code(VIEW), '{row.spent !== null && <span className="ts-post-split__sum ts-live-split__spent">{row.spent}</span>}'), 1, until then
  // How wide these rows draw at 320 px is a browser's to measure, not this file's: the PR says how it was checked.
});

/** ACCTYPE-01 (2026-12-08): the last account's last row, then the whole stop's row — the ledger's close. OWN_THEN_TOTAL, a part's cost row with the total right after it, until then. */
const LAST_THEN_WHOLE = /<div class="ts-live-ledger__row"><p class="ts-live-ledger__type">[^<]*<\/p>(?:<p class="ts-live-ledger__amount[^"]*" aria-label="[^"]*">[^<]*<\/p>){2}<\/div><\/div><div class="ts-live-ledger__row ts-live-ledger__row--whole">/;

test('S2 the whole stop’s row closes the ledger: right after the last account’s rows, its own class, with no total and no cost line drawn — with the parts of a day, and with a stay alone (ACCTYPE-01, 2026-12-08: the total right after the last "Every day" row, which the margin rule reached, until then — the rule went with the total)', async () => {
  const recorded = markupOf(await RECORDED);
  assert.match(recorded, LAST_THEN_WHOLE);
  const alone = markupOf(await liveOf([STAY]));
  assert.match(alone, LAST_THEN_WHOLE, 'a stay alone: its one row, then the whole stop’s');
  for (const markup of [recorded, alone]) assert.deepEqual([count(markup, 'ts-post-total'), count(markup, 'ts-post-cost--own'), count(markup, 'ts-live-ledger__row--whole')], [0, 0, 1], 'no total and no part’s cost line: the one whole stop row');
});

// ── N · A DAY CARD'S NAME ─────────────────────────────────────────────────────────────────────────────────────────────────────────

test('N1 a day row’s name line is gone with the cards (DAYS-03, 2026-12-07): no card, no h3, no "Nothing picked yet" on the page, and the words that made it are gone; the rows are as the sheet holds them, and each is an item in its own words — SHOWALL-01 (Alex, 2026-12-09): every row, those with no record too, each planned; each that holds a record alone until then (MYWORDS-01, 2026-12-08; the one marked went with a vendor a chip, DAYS-03, until then). Until then: its vendor; with none, "Nothing picked yet" only while the row held no record — planned or not recorded; none once it went or was skipped, and its card drew no h3', async () => {
  const answer = await NAMED;
  const rows = onlyStop(answer).days.flatMap((day) => day.rows);
  const row = (kind: string): LiveStopRow => only(rows.filter((r) => r.kind === kind), kind);
  const KINDS = ['Sea Swim', 'Cliff Walk', 'Lunch', 'Kayak', 'Night Market'];
  assert.deepEqual(KINDS.map((kind) => [kind, row(kind).went, row(kind).vendor]), [
    ['Sea Swim', WENT_WORD, null],
    ['Cliff Walk', SKIPPED_WORD, null],
    ['Lunch', WENT_WORD, 'Blue Gull Noodles'],
    ['Kayak', NOT_RECORDED_WORDS, null],
    ['Night Market', PLANNED_WORD, null],
  ]); // DAYS-03 (2026-12-07): and each row's name line — null, null, 'Blue Gull Noodles', LIVE_NOTHING_PICKED, LIVE_NOTHING_PICKED — until then
  const markup = markupOf(answer);
  assert.deepEqual([count(markup, '<article'), count(markup, '<h3'), count(markup, 'ts-live-stop'), count(markup, 'Nothing picked yet')], [0, 0, 0, 0], 'no card, no name line, no "Nothing picked yet"'); // DAYS-03 (2026-12-07): each card's parts and its h3 — the when-line, the name only when it had one, the foot — until then
  assert.deepEqual([...markup.matchAll(/<span class="ts-post-chip__kind">([^<]*)<\/span><span class="ts-live-words__name">([^<]*)<\/span>/g)].map((m) => [m[1], m[2]]), [['Sea Swim', 'Sea Swim'], ['Cliff Walk', 'Cliff Walk'], ['Lunch', 'Blue Gull Noodles'], ['Harbor Hostel', 'Harbor Hostel'], ['Kayak', 'Kayak'], ['Night Market', 'Night Market']], 'each row of a day is an item: its TYPE, then its vendor, else its label — the stay, the kayak and the night market, which hold no record, too'); // SHOWALL-01 (2026-12-09): the rows with no record are items too — [['Sea Swim', 'Sea Swim'], ['Cliff Walk', 'Cliff Walk'], ['Lunch', 'Blue Gull Noodles']], '… the rows with no record are none', until then // MYWORDS-01 (2026-12-08): every row that holds a record, went or skipped, in its own words — until then the one row marked went with a vendor, a chip under its part of the day: /<span class="ts-post-chip__kind">([^<]*)<\/span><span>([^<]*)<\/span>/g, [['Lunch', 'Blue Gull Noodles']]
  assert.doesNotMatch(code(LIVE_WORDS), /\bliveRowNameWords\b|\bLIVE_NOTHING_PICKED\b/, 'the name line’s words are gone');
  assert.doesNotMatch(code(VIEW), /nameLine|ts-live-stop__name|<h3/, 'and the view draws no name line'); // DAYS-03 (2026-12-07): count(code(VIEW), '{nameLine !== null && <h3 className="ts-live-stop__name">{nameLine}</h3>}') === 1 until then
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

test('K1 the live block: the when-line’s, the state chip’s and the said label’s rules are gone with the cards (DAYS-03, 2026-12-07) — and of the two rules that followed the said label’s, the spent line a block now opens the block, right after its header — ACCTYPE-01 (2026-12-08): the total’s margin behind the page’s root class, which opened it with the spent line, went; then the owner’s panel’s thirteen, then the events’ (BLOG-01, 2026-12-20: on the line of the pick’s, which went; the pick’s until then, the foot’s before it); the block’s header names both; the port’s rules stand', () => {
  const lines = whole(GLOBALS).split('\n');
  for (const gone of [WHEN_RULE, STATE_RULE, SAID_LABEL_RULE, TOTAL_RULE]) assert.equal(lines.indexOf(gone), -1, `gone: ${gone.split(' {')[0]}`); // ACCTYPE-01 (2026-12-08): and the total's margin — nothing wears it now // DAYS-03 (2026-12-07): the when-line's and the chip's rules stood after the card's last-child rule, and the went chip's after them, until then
  const total = lines.indexOf(SPENT_RULE); // ACCTYPE-01 (2026-12-08): the block opens on the spent line — lines.indexOf(TOTAL_RULE), the total's margin, the line before it, until then
  assert.ok(total > 0, 'the spent line');
  assert.ok(lines[total - 1].includes('DAYS-03 (2026-12-07): the row cards left the days') && lines[total - 1].includes('ACCTYPE-01 (2026-12-08): and the day by account and TYPE') && lines[total - 1].endsWith('*/'), 'right after the block’s header, which closes on ACCTYPE-01’s sentence, after DAYS-03’s and MYWORDS-01’s'); // ACCTYPE-01 (2026-12-08): on DAYS-03's sentence until MYWORDS-01's and ACCTYPE-01's joined that line // DAYS-03 (2026-12-07): right after the said label's rule until then
  assert.deepEqual(lines.slice(total, total + 1), [SPENT_RULE], 'the one rule'); // ACCTYPE-01 (2026-12-08): [TOTAL_RULE, SPENT_RULE], 'the two rules, together', until then
  assert.deepEqual(lines.slice(total + 1, total + 14).map((line) => line.split(' {')[0]), ['.ts-live .ts-live-summary', '.ts-live .ts-live-summary__note', '.ts-live .ts-live-summary__row', '.ts-live .ts-live-summary__label', '.ts-live .ts-live-summary__sums', '.ts-live .ts-live-summary__state', '.ts-live .ts-live-summary__box', '.ts-live .ts-live-summary__box--text', '.ts-live .ts-live-summary__buttons', '.ts-live .ts-live-summary__button', '.ts-live .ts-live-summary__button--primary', '.ts-live .ts-live-summary__button:disabled', '.ts-live .ts-live-summary__said'], 'then the owner’s panel’s thirteen'); // SUMMARY-02 (2026-12-06): the owner's panel's thirteen stand where FOCUS-01's five stood
  assert.ok(lines[total + 14].startsWith('.ts-live .ts-live-events { '), 'then the events’'); // BLOG-01 (2026-12-20): the events' bubbles and rows, on the line of the pick's rule, which went — '.ts-live-pick { ', 'then the pick’s', until then // ACCTYPE-01 (2026-12-08): one line nearer — the total's margin went // DAYS-03 (2026-12-07): the foot's — '.ts-live-stop__foot { ' — until then, gone with the cards
  const css = code(GLOBALS);
  for (const rule of [SPENT_RULE, ...PORT_RULES]) assert.equal(count(css, rule), 1, rule); // ACCTYPE-01 (2026-12-08): TOTAL_RULE went — the port's rules it sat on stand
  assert.deepEqual([count(css, '.ts-live-split__spent'), count(css, '+ .ts-post-total')], [1, 0], 'the spent line, one rule; the total\'s margin, none'); // ACCTYPE-01 (2026-12-08): one rule each until then
  for (const selector of ['.ts-live-stop__when {', '.ts-live-stop__state {', '.ts-live-stop__said-label {']) assert.equal(count(css, selector), 0, `${selector}: no rule`); // DAYS-03 (2026-12-07): one rule each until then
  const header = comments(GLOBALS);
  assert.ok(header.includes('BLOG-LIVE-01b (Alex, 2026-12-06): and two for the costs:'), 'the block’s header');
  assert.ok(header.includes('(.ts-live .ts-post-cost--own + .ts-post-total —') && header.includes('(.ts-live .ts-live-split__spent)'), 'it names the two');
});

// ── J · JOIN, ONCE, AND WHAT LOADS FIRST ──────────────────────────────────────────────────────────────────────────────────────────

const TSX = resolve(ROOT, 'node_modules', '.bin', 'tsx');
/** A fresh process that loads the card's lines FIRST, on their own, and builds a made-up card's lines. */
const POST_FIRST = `const words = require('./${POST_WORDS}');
process.stdout.write(JSON.stringify(words.liveStopCostRows({ costs: { stay: { budgetCents: 36000, actualCents: 33275 }, ground: { budgetCents: null, actualCents: null }, flightIn: { budgetCents: 42000, actualCents: null } } })));`; // HOME-LIVE-03 (2026-12-09): a made-up card's three lines — HOME-LIVE-02 (2026-12-06): its costs, [{ category: 'Trip Lodging', type: 'Bunk Room', budgetCents: 36000, actualCents: 33275 }], and its stop's two amounts, budgetCents: 107700 and spentCents: 80577, until then; its stay, ground and flight facts before that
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
  assert.ok(code(VIEW).split('\n')[45].startsWith('import { EARLIER_DAY, JOIN, ') && code(VIEW).split('\n')[45].endsWith(" from '@/lib/tripPostPageWords';"), 'LiveStopView.tsx :46 reads it there still'); // SUMMARY-02 (2026-12-06): :46 — the header's four lines on the panel and the published words, and the summary's type import, stand above it; :41 until then
  const post = spawnSync(TSX, ['-e', POST_FIRST], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(post.status, 0, `the card’s lines load first: ${post.stderr}`);
  assert.deepEqual(JSON.parse(post.stdout), [
    { what: STOP_COST_LABELS.stay, budget: MONEY('$360.00'), actual: MONEY('$332.75') }, // HOME-LIVE-03 (2026-12-09): the card's three lines, each its label and its two amounts — HOME-LIVE-02 (2026-12-06): { what: 'Trip Lodging', name: 'Bunk Room', budget: MONEY('$360.00'), actual: MONEY('$332.75') }, a booking by its category and its type, then { what: LIVE_WHOLE_STOP_LABEL, name: '', budget: MONEY('$1,077.00'), actual: MONEY('$805.77') }, until then; Stay, Ground transport and Budget, each a detail and one amount, before that
    { what: STOP_COST_LABELS.moto, budget: MARK, actual: MARK },
    { what: STOP_COST_LABELS.flightIn, budget: MONEY('$420.00'), actual: MARK },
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
