/**
 * HOME-LIVE-02 (Alex, 2026-12-06) — a live stop's home card shows each booking's budget beside its actual.
 *
 * THE READER (src/lib/liveStops.ts): each of a stop's cost rows carries what it paid (LiveStopCost paidCents) — its amount once it went
 * with one, by the one amount rule (src/lib/liveStopWords.ts liveRowPaidCents, which reads liveRowAmount); null when it is planned,
 * skipped, or went with no amount. The kept answer's key moves to 'live-stops-4' (src/lib/liveStopsLoad.ts). The stop's page reads none
 * of it: it draws what it drew.
 * THE CARD (src/lib/liveStopCards.ts): ten facts, its costs one entry each — category, type, budget, actual — in the stop's order; no
 * vendor; the stop's spent its own; a cost row with no category thrown by name.
 * THE LINES (src/lib/tripPostWords.ts liveStopCostRows): one a cost row, then the whole stop's; its label the category, its name the
 * type; each amount the formatter's words, or the mark when its cents are null — its `none` from the cents.
 * THE DRAWN CARD (src/components/landing/WasHereSection.tsx LiveCosts): a head row hidden from screen readers with the two heads, then
 * each line — its category, its type under it, its budget and its actual, each naming its column. A typed card draws as it drew.
 * THE LOOK (src/app/globals.css): eight rules after the typed amount's, and the header's seventh difference.
 *
 * Driven through the shared fixture (liveStopFixture.ts) — the sheet the Time sheet's own answer function builds over a stand-in client —
 * and the views rendered with renderToStaticMarkup; sources read with comments stripped. No database, no request, no clock. Made-up
 * everything: places, vendors, categories, types, 2027 days and amounts. The stay's type (Bunk Room) is not its vendor's name (Harbor
 * Hostel), so a vendor on a card would show.
 * HOME-LIVE-03 (Alex, 2026-12-09): a card's costs are three lines now — the stay, ground transport and the flight in, each its rows'
 * budgets summed and what they paid summed (homeLive03.test.ts holds the rule). The stop's budget and spent, a line per booking, the
 * type under its category, the whole stop's line, a cost row with no category thrown by name and the eighth rule (.ts-story-cost__sub)
 * went. C, L, D and S are re-pointed in place, each with a dated note; R, the reader's, stands as it was.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments, rejoin } from '../sourceText';
import type { LiveStopsAnswer } from '../liveStops';
import { liveStopCardsOf, type LiveStopCard } from '../liveStopCards';
import { STOP_COST_LABELS, liveStopCostRows } from '../tripPostWords'; // HOME-LIVE-03 (2026-12-09): and the three lines' labels
import { LIVE_ACTUAL_LABEL, LIVE_BUDGET_LABEL, LIVE_COST_HEADS, LIVE_FIGURE_SAID_WORDS, LIVE_WHOLE_STOP_LABEL, NO_AMOUNT_MARK } from '../wasHereWords';
import { liveLedgerWords, liveRowAmount, liveRowPaidCents, liveStopsAround } from '../liveStopWords'; // ACCTYPE-01 (2026-12-08): the ledger's words, for R2 — liveCostWords and liveTotalWords went with the old costs card
import { PLANNED_WORD, WENT_WORD } from '../operations/ledger';
import { NOT_RECORDED_WORDS, SKIPPED_WORD } from '../operations/stopRecord';
import { functionalMoneyWords } from '../books/functionalCurrency';
// PASTLIVE-01 (2026-12-08): TripCosts (src/lib/tripCosts.ts), D4's typed card's costs, left this line — no card is drawn from the costs table now
import LiveStopView from '@/components/trip/LiveStopView';
import { WasHereView } from '@/components/landing/WasHereSection';
import { BEFORE, DURING, FLIGHT, PASS, SHUTTLE, STAY, THREE_DAYS, TYPED, dayPlans, liveOf, onlyStop, recordedDay, type Plan } from './liveStopFixture';

Object.assign(globalThis, { React });

const ROOT = process.cwd();
const READER = 'src/lib/liveStops.ts';
const LIVE_WORDS = 'src/lib/liveStopWords.ts';
const LOAD = 'src/lib/liveStopsLoad.ts';
const CARDS = 'src/lib/liveStopCards.ts';
const POST_WORDS = 'src/lib/tripPostWords.ts';
const LOG_WORDS = 'src/lib/wasHereWords.ts';
const SECTION = 'src/components/landing/WasHereSection.tsx';
const GLOBALS = 'src/app/globals.css';
/** The trip's and the live stop's words and views: where a word of the card would be typed again, if anywhere. */
const TRIP_FILES = [POST_WORDS, 'src/lib/tripPostPageWords.ts', LIVE_WORDS, READER, CARDS, 'src/components/trip/LiveStopView.tsx', SECTION, 'src/components/trip/TripPostView.tsx', 'src/components/trip/LiveStopJournal.tsx'];

const whole = (file: string): string => rejoin(code(file), comments(file));
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const only = <T,>(items: readonly T[], what: string): T => { assert.equal(items.length, 1, `one ${what}`); return items[0]; };
/** Every .ts and .tsx file under src, tests aside. */
const srcFiles = (dir = 'src'): string[] => readdirSync(join(ROOT, dir)).flatMap((name) => {
  const path = `${dir}/${name}`;
  return statSync(join(ROOT, path)).isDirectory() ? (name === '__tests__' ? [] : srcFiles(path)) : /\.tsx?$/.test(name) ? [path] : [];
});

// ── THE MADE-UP STOPS: Port Lark, 2027-03-04 → 2027-03-13 ────────────────────────────────────────────────────────────────────────

/** The flight in, at a made-up budget of its own. */
const AIR: Plan = { ...FLIGHT, dollars: 395 };
/** The stay, its type not its vendor's name. */
const BUNK: Plan = { ...STAY, kind: 'Bunk Room' };
/** A ferry: a ground row with hours, so it takes a record — booked through a made-up site. */
const FERRY: Plan = { id: 'ferry', kind: 'Harbor Ferry', account: '9600', day: '2027-03-05', start: '07:00', minutes: 30, dollars: 12, vendor: { name: 'Gull Ferries', via: 'Tidebook' } };
/** The shuttle (a charge on a date, so it takes no record) and the pass, each with a made-up vendor. */
const VANS: Plan = { ...SHUTTLE, vendor: { name: 'Quay Vans', tag: 'made.up_quayvans' } };
const REEF: Plan = { ...PASS, vendor: { name: 'Reef Office', why: 'the only desk that sells the pass' } };
/** Coming up: every booking a budget. */
const COMING = liveOf([AIR, BUNK, VANS, REEF, ...THREE_DAYS.flatMap(dayPlans)]);
/** Being recorded, read on its third day: the flight in, the stay and the ferry went with amounts ($431.50, $332.75, $13.75 — not their budgets); the pass and the shuttle hold none. */
const RECORDED = liveOf([
  { ...AIR, record: { outcome: 'done', cents: 43150 } }, { ...BUNK, record: { outcome: 'done', cents: 33275 } }, { ...FERRY, record: { outcome: 'done', cents: 1375 } },
  VANS, REEF, ...recordedDay('2027-03-04'), ...dayPlans('2027-03-05'), ...dayPlans('2027-03-06'),
], DURING);
/** Read on its third day, no booking paid: the flight in skipped, the stay went with no amount, the ferry and the pass gone by with no record, the shuttle a charge — while two day rows went with amounts. */
const UNPAID = liveOf([{ ...AIR, record: { outcome: 'skipped' } }, { ...BUNK, record: { outcome: 'done' } }, FERRY, VANS, REEF, ...recordedDay('2027-03-04'), ...dayPlans('2027-03-05')], DURING);
/** The flight in, the stay and the shuttle with no budget and no record. */
const NO_AMOUNT = liveOf([{ ...AIR, dollars: null }, { ...BUNK, dollars: null }, { ...VANS, dollars: null }, ...THREE_DAYS.flatMap(dayPlans)]);
/** A shuttle budgeted at $0. */
const ZERO = liveOf([BUNK, { ...VANS, dollars: 0 }, ...THREE_DAYS.flatMap(dayPlans)]);
const FIVE: readonly [string, Promise<LiveStopsAnswer>][] = [['coming', COMING], ['recorded', RECORDED], ['unpaid', UNPAID], ['noAmount', NO_AMOUNT], ['zero', ZERO]];

const cardOf = (answer: LiveStopsAnswer): LiveStopCard => only(liveStopCardsOf(answer.stops, {}), 'card');
const PORT_LARK_ID = 'port-lark-2027-03';
/** The front door's row, drawn with these live cards. */
const home = (cards: LiveStopCard[], today = DURING): string => renderToStaticMarkup(React.createElement(WasHereView, { today, live: { read: true, cards } })); // PASTLIVE-01 (2026-12-08): the read's cards alone — typed rows and their costs were handed in too until then (D4's typed card)
/** A live card's list, as the front door draws it. */
const listOf = (markup: string, id = PORT_LARK_ID): string => {
  const at = markup.indexOf(`data-was-here="${id}" data-was-here-live="true"`);
  assert.ok(at > 0, `the live card ${id}`);
  const article = markup.slice(at, markup.indexOf('</article>', at));
  return article.slice(article.indexOf('<dl '), article.indexOf('</dl>') + 5);
};
/** A drawn line: its hook, its label, its type (undefined with none), and each amount's class, label and words. */
const LINE = /<div class="ts-story-cost ts-story-cost--two" data-was-here-cost="([^"]*)"><dt class="ts-story-cost__what">([^<]*)(?:<span class="ts-story-cost__sub">([^<]*)<\/span>)?<\/dt><dd class="([^"]*)" aria-label="([^"]*)">([^<]*)<\/dd><dd class="([^"]*)" aria-label="([^"]*)">([^<]*)<\/dd><\/div>/g;
const drawnLines = (list: string) => [...list.matchAll(LINE)].map((m) => m.slice(1));
const MONEY = (text: string): { text: string; none: boolean } => ({ text, none: false });
const MARK = { text: '—', none: true };

// ── R · THE READER ────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('R1 each cost row carries what it paid, by the one function: its amount once it went with one — never its budget; null when planned, skipped, gone by with no record, a charge, or went with no amount; the cost holds role, row and paidCents, and no paidOf is left', async () => {
  for (const [, answer] of FIVE) for (const cost of onlyStop(await answer).costs) {
    assert.equal(cost.paidCents, liveRowPaidCents(cost.row), 'the one function');
    const amount = liveRowAmount(cost.row);
    assert.equal(cost.paidCents, amount !== null && amount.paid ? amount.cents : null, 'by the one amount rule');
  }
  assert.deepEqual(onlyStop(await RECORDED).costs.map((cost) => [cost.row.kind, cost.row.budgetCents, cost.paidCents]), [['Flight', 39500, 43150], ['Bunk Room', 36000, 33275], ['Harbor Ferry', 1200, 1375], ['Reef Pass', 6000, null], ['Harbor Shuttle', 1500, null]], 'what each paid, beside its budget — never the budget');
  assert.deepEqual(onlyStop(await UNPAID).costs.map((cost) => [cost.row.kind, cost.row.went, cost.row.actualCents, cost.paidCents]), [['Flight', SKIPPED_WORD, null, null], ['Bunk Room', WENT_WORD, null, null], ['Harbor Ferry', NOT_RECORDED_WORDS, null, null], ['Reef Pass', NOT_RECORDED_WORDS, null, null], ['Harbor Shuttle', null, null, null]], 'skipped, went with no amount, gone by, a charge: nothing paid');
  assert.deepEqual(onlyStop(await COMING).costs.map((cost) => [cost.row.went, cost.paidCents]), [[PLANNED_WORD, null], [PLANNED_WORD, null], [PLANNED_WORD, null], [null, null]], 'planned: nothing paid');
  const reader = code(READER);
  const cost = /export interface LiveStopCost \{\n([\s\S]*?)\n\}/.exec(reader);
  assert.ok(cost !== null, 'the cost’s interface');
  assert.deepEqual([...cost[1].matchAll(/^ {2}(\w+): /gm)].map((m) => m[1]), ['role', 'row', 'paidCents']);
  assert.equal(count(reader, '({ role: roleOf(entry), row: entry.row, paidCents: liveRowPaidCents(entry.row) })'), 1, 'the reader fills it with the one function');
  assert.match(reader, /^import \{ liveRowAmount, liveRowPaidCents, liveSpanWords \} from '\.\/liveStopWords';$/m);
  const words = code(LIVE_WORDS);
  assert.equal(count(words, "export function liveRowPaidCents(row: Pick<LiveStopRow, 'went' | 'actualCents' | 'budgetCents'>): number | null {\n  const amount = liveRowAmount(row);\n  return amount !== null && amount.paid ? amount.cents : null;\n}"), 1, 'typed once, reading the one rule');
  assert.deepEqual(srcFiles().filter((file) => /\bpaidOf\b/.test(code(file))), [], 'paidOf: no code names it');
});

test('R2 the stop’s page reads none of it: over five made-up stops it draws no line under the title and one title, though each of the five holds a WHY of its stay (BLOG-01, 2026-12-20: its pages no longer pinned, each a page LiveStopView.tsx draws, a file this step never changed — “it draws, byte for byte, what main (5cd8201c) draws, with what ACCTYPE-01 draws set aside (2026-12-08): the day’s section, the picks and the costs (MYTIME-01 (2026-12-08): and the four figures) (PASTLIVE-01 (2026-12-08): and the stop’s number and the stop before it, set aside against main (7d6f2619)’s own pages) (SHOWALL-01 (2026-12-09): and the day lists, set aside against main (7f0f7a24)’s own pages) (DAYCAL-01 (2026-12-19): the day lists are bars on their hours now — set aside still, found by their two classes, so all the page but them is main’s as it was) (main (60bc57b4)’s, less the stay’s own WHY, with what DAYBAR-01 and DAYS-03 draw set aside, until then)” until then); and the recorded stop’s whole stop line says what its total said', async () => {
  let putBack = 0;
  for (const [name, answer] of FIVE) {
    const a = await answer;
    const page = renderToStaticMarkup(React.createElement(LiveStopView, { stop: a.stops[0], readAt: a.readAt, around: liveStopsAround(TYPED, a.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null, reels: [] })); // PASTLIVE-01 (2026-12-08): the view's required `own` — a typed stop's own parts; none here // MYWORDS-01 (2026-12-08): the view takes no `journal` — DAYS-03 (2026-12-07): the view's required `journal` — none published here (days03.test.ts draws the published ones) // SUMMARY-02 (2026-12-06): the view's required `summary` — none published here (summary02.test.ts draws the published ones) // REELS-01 (2026-12-22): `reels: []` — the stop's reel series, none; a required prop of the view
    // SUMMARY-02 (2026-12-06): the line under the title is the stop's published why, and none is published here — main drew the stay's own WHY (stop.line) there. Put back where main drew it, the page is main's, byte for byte; `[sha(page), page.length]`, 'the page as main drew it', until then
    assert.equal(page.includes('ts-post__dek'), false, `${name}: no line under the title`);
    assert.equal(count(page, '</h1>'), 1, `${name}: one title`);
    const line = a.stops[0].line;
    if (line !== null) putBack += 1;
    // BLOG-01 (2026-12-20): main's page by its hash and length, what ACCTYPE-01, MYTIME-01, PASTLIVE-01 and SHOWALL-01 draw set aside (MAIN_SHOWALL_ASIDE) — a page LiveStopView.tsx draws, a file HOME-LIVE-02 never changed, so removed, not re-pointed (PINS-01)
    // BLOG-01 (2026-12-20): the page whole by its hash and length, as DAYCAL-01 drew it, the stay's WHY put back (PAGES_DAYCAL) — a page LiveStopView.tsx draws, a file HOME-LIVE-02 never changed, so removed, not re-pointed (PINS-01)
  }
  assert.equal(putBack, 5, 'each of the five held a WHY of its stay, which the page no longer draws'); // SUMMARY-02 (2026-12-06)
  const stop = onlyStop(await RECORDED);
  // ACCTYPE-01 (2026-12-08): the page draws no cost row's amount now — liveCostWords, a booking's line ('$431.50', '$332.75', '$13.75', '$60.00', '$15.00'), went with the old costs card — and the total ('Budget for the whole stop', '12 places + 5 bookings · spent so far $805.77', '$1,052.00') is the ledger's whole stop line: it says what it said
  assert.deepEqual(liveLedgerWords(stop).whole, { name: 'Whole stop', budget: { text: '$1,052.00', none: false }, actual: { text: '$805.77', none: false } });
});

test('R3 the kept answer’s key is live-stops-17 (REELS-01, 2026-12-22; live-stops-16 until then, STOPPAGE-01, 2026-12-21; live-stops-15 before that, BLOG-04, 2026-12-21; live-stops-14 before that, ITIN-01, 2026-12-20; live-stops-13 before that, BLOG-02, 2026-12-20; live-stops-12 before that, BLOG-01, 2026-12-20; live-stops-11 before that, HOST-05a, 2026-12-19; live-stops-10 before that, HOST-04, 2026-12-18; live-stops-9 before that, PASTLIVE-01, 2026-12-08; live-stops-8 before that, MYTIME-01, 2026-12-08; live-stops-7 before that, ACCTYPE-01, 2026-12-08; live-stops-6 until then, DAYS-03, 2026-12-07; live-stops-5 until then, live-stops-4 before SUMMARY-02) — an answer kept under live-stops-3 holds no paidCents — and no code names live-stops-3', () => {
  const load = code(LOAD);
  assert.equal(count(load, "const LIVE_STOPS_KEY = 'live-stops-17';"), 1); // REELS-01 (2026-12-22): 'live-stops-17' — the answer carries the owner's reel series, `reels`, by stop id; 'live-stops-16' until then // STOPPAGE-01 (2026-12-21): 'live-stops-16' — each of a stop's four figures holds its budget, what it paid and its difference, and a row's hosted event its TYPE's WhatsApp link; 'live-stops-15' until then // BLOG-04 (2026-12-21): 'live-stops-15' — a row's hosted event is handed past as well as ahead, with `past`; 'live-stops-14' until then // ITIN-01 (2026-12-20): 'live-stops-14' — a stop's places leave out every row marked Skipped, and a place's plan its budget; 'live-stops-13' until then // BLOG-02 (2026-12-20): 'live-stops-13' — a stop's places are every place on its plan, been or still ahead; 'live-stops-12' until then // BLOG-01 (2026-12-20): 'live-stops-12' — a stop carries the places he has been, in the places picked's stead, and its day rows' count as dayRows; 'live-stops-11' until then // HOST-05a (2026-12-19): 'live-stops-11' — a row's hosted event carries its id and its guests counted; 'live-stops-10' until then // HOST-04 (2026-12-18): 'live-stops-10' — a row hands its hosted event while it is still ahead; 'live-stops-9' until then // PASTLIVE-01 (2026-12-08): 'live-stops-9' — the answer means every trip, no seam, the typed log's ids kept; 'live-stops-8' until then // MYTIME-01 (2026-12-08): 'live-stops-8' — a stop's types carry their share of its hours, its fixed bookings their daily amount; 'live-stops-7' until then // ACCTYPE-01 (2026-12-08): 'live-stops-7' — a stop carries its hours, its places picked and its ledger by account and TYPE; 'live-stops-6' until then // DAYS-03 (2026-12-07): 'live-stops-6' — the answer carries the published days; 'live-stops-5' until then // SUMMARY-02 (2026-12-06): 'live-stops-5' — the answer carries the published summaries; 'live-stops-4' until then
  assert.equal(count(load, "'live-stops-"), 1, 'one key');
  assert.ok(whole(LOAD).includes("HOME-LIVE-02 (2026-12-06): 'live-stops-3' until a cost row gained what it paid; an answer kept under that key holds none."), 'the doc says why, dated');
  assert.deepEqual(srcFiles().filter((file) => code(file).includes('live-stops-3')), [], 'no code names live-stops-3');
});

// ── C · THE CARD ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const FACTS = ['id', 'number', 'place', 'from', 'to', 'state', 'costs', 'image']; // HOME-LIVE-03 (2026-12-09): the eight — TEN, budgetCents and spentCents after state, until then
const LINE_KEYS = ['budgetCents', 'actualCents']; // HOME-LIVE-03 (2026-12-09): a line's two — COST_KEYS, a cost's four ('category', 'type', 'budgetCents', 'actualCents'), until then
const LINE_NAMES = ['stay', 'ground', 'flightIn']; // HOME-LIVE-03 (2026-12-09): the card's three lines, in order

test('C1 the card holds exactly its eight facts, in order, and its costs exactly its three lines, each exactly its two — the stay, every ground transport row and the first flight row, each its budgets summed and what it paid summed (HOME-LIVE-03, 2026-12-09: its ten facts, each cost its four — category, type, budget, paid — in the stop’s order, and its budget and spent the stop’s own, until then)', async () => {
  const src = code(CARDS);
  const card = /export interface LiveStopCard \{\n([\s\S]*?)\n\}/.exec(src);
  const line = /export interface LiveStopCardLine \{\n([\s\S]*?)\n\}/.exec(src); // HOME-LIVE-03 (2026-12-09): LiveStopCardCost until then
  assert.ok(card !== null && line !== null, 'the two interfaces');
  assert.deepEqual([...card[1].matchAll(/^ {2}(\w+): /gm)].map((m) => m[1]), FACTS, 'the card’s interface');
  assert.deepEqual([...line[1].matchAll(/^ {2}(\w+): /gm)].map((m) => m[1]), LINE_KEYS, 'a line’s interface');
  const sum = (cents: readonly (number | null)[]): number | null => {
    const held = cents.filter((c): c is number => c !== null);
    return held.length === 0 ? null : held.reduce((total, c) => total + c, 0);
  };
  for (const [name, answer] of FIVE) {
    const stop = onlyStop(await answer);
    const built = cardOf(await answer);
    assert.deepEqual(Object.keys(built), FACTS, `${name}: the eight own keys, in order`);
    assert.deepEqual(Object.keys(built.costs), LINE_NAMES, `${name}: its three lines, in order`);
    for (const l of Object.values(built.costs)) assert.deepEqual(Object.keys(l), LINE_KEYS, `${name}: each line’s two, in order`);
    const of = (costs: typeof stop.costs) => ({ budgetCents: sum(costs.map((c) => c.row.budgetCents)), actualCents: sum(costs.map((c) => c.paidCents)) });
    assert.deepEqual(built.costs, { stay: of(stop.costs.filter((c) => c.role === 'stay')), ground: of(stop.costs.filter((c) => c.role === 'ground')), flightIn: of(stop.costs.filter((c) => c.role === 'flight').slice(0, 1)) }, `${name}: the stay, every ground transport row, the first flight row`);
  }
  assert.deepEqual(cardOf(await RECORDED).costs, { stay: { budgetCents: 36000, actualCents: 33275 }, ground: { budgetCents: 2700, actualCents: 1375 }, flightIn: { budgetCents: 39500, actualCents: 43150 } }, 'the recorded stop: the ferry and the shuttle on one line, the pass on none');
  // HOME-LIVE-03 (2026-12-09): until then each cost one entry — built.costs equal to stop.costs.map((c) => ({ category: c.row.category, type: c.row.kind, budgetCents: c.row.budgetCents,
  // actualCents: c.paidCents })), `${name}: one a cost row, in the stop’s order` — and [built.budgetCents, built.spentCents] the stop's own, `${name}: the stop’s budget and spent`; the spent
  // [80577, 2777, null] for the recorded, unpaid and coming stops, 'the spent counts the day rows too — no sum of the costs'
});

test('C2 no vendor reaches a card: not a cost row’s vendor, the site it was booked through, its tag or its why — the stay’s type stands where its vendor’s name would (HOME-LIVE-03, 2026-12-09: no type either — the stay’s line is its budget and what it paid)', async () => {
  for (const [name, answer] of FIVE) {
    const stop = onlyStop(await answer);
    const text = JSON.stringify(cardOf(await answer));
    const theirs = stop.costs.flatMap((c) => [c.row.vendor, c.row.via, c.row.tag, c.row.why]).filter((part): part is string => part !== null);
    assert.ok(theirs.length > 0, `${name}: the made-up rows name vendors`);
    for (const part of theirs) assert.ok(!text.includes(part), `${name}: "${part}" is not on the card`);
    assert.ok(!/"vendor"|"via"|"tag"|"why"/.test(text), `${name}: no such key`);
  }
  assert.deepEqual(cardOf(await RECORDED).costs.stay, { budgetCents: 36000, actualCents: 33275 }); // HOME-LIVE-03 (2026-12-09): the stay's line — costs[1], { category: 'Trip Lodging', type: 'Bunk Room', budgetCents: 36000, actualCents: 33275 }, until then
  assert.doesNotMatch(code(CARDS), /vendor/, 'the card’s leaf reads no vendor');
});

test('C3 a cost row with no category is on its line like any other — the card reads no category, so it draws no blank label (HOME-LIVE-03, 2026-12-09: thrown by name until then — a card never drew a blank label)', async () => {
  const stop = onlyStop(await RECORDED);
  const nameless = { ...stop, costs: stop.costs.map((c, i) => (i === 2 ? { ...c, row: { ...c.row, category: null } } : c)) };
  assert.deepEqual(liveStopCardsOf([nameless], {}), liveStopCardsOf([stop], {}), 'the ferry on ground transport’s line, as it was'); // HOME-LIVE-03 (2026-12-09): assert.throws(() => liveStopCardsOf([nameless], {}), { message: `liveStopCardsOf: the stop "${PORT_LARK_ID}" holds a cost row with no category` }) until then
  assert.doesNotMatch(code(CARDS), /category/, 'the card’s leaf reads no category');
});

// ── L · THE LINES ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('L1 three lines, in STOP_COST_LABELS’ order — Stay, Ground transport, Flight in — each its label alone and its two amounts (HOME-LIVE-03, 2026-12-09: one line a cost row, in the stop’s order, then the whole stop’s — its label the category, its name the type; two bookings of one category two lines — until then)', async () => {
  assert.deepEqual(liveStopCostRows(cardOf(await RECORDED)), [
    { what: STOP_COST_LABELS.stay, budget: MONEY('$360.00'), actual: MONEY('$332.75') },
    { what: STOP_COST_LABELS.moto, budget: MONEY('$27.00'), actual: MONEY('$13.75') },
    { what: STOP_COST_LABELS.flightIn, budget: MONEY('$395.00'), actual: MONEY('$431.50') },
  ]); // HOME-LIVE-03 (2026-12-09): six until then — Trip Flights, Flight, $395.00 | $431.50; Trip Lodging, Bunk Room, $360.00 | $332.75; Trip Rides, Harbor Ferry, $12.00 | $13.75; Trip Outings, Reef Pass, $60.00 | —; Trip Rides, Harbor Shuttle, $15.00 | —; LIVE_WHOLE_STOP_LABEL, '', $1,052.00 | $805.77
  assert.deepEqual(liveStopCostRows(cardOf(await COMING)).map((line) => [line.what, line.budget.text, line.actual.text]), [[STOP_COST_LABELS.stay, '$360.00', '—'], [STOP_COST_LABELS.moto, '$15.00', '—'], [STOP_COST_LABELS.flightIn, '$395.00', '—']]); // HOME-LIVE-03 (2026-12-09): a line a booking, each its category and type, then [LIVE_WHOLE_STOP_LABEL, '', '$1,040.00', '—'], until then
  for (const [name, answer] of FIVE) {
    const lines = liveStopCostRows(cardOf(await answer));
    assert.deepEqual(lines.map((line) => Object.keys(line)), lines.map(() => ['what', 'budget', 'actual']), `${name}: each line its label and its two amounts — no name`);
    assert.deepEqual(lines.map((line) => line.what), [STOP_COST_LABELS.stay, STOP_COST_LABELS.moto, STOP_COST_LABELS.flightIn], `${name}: the three, in order`); // HOME-LIVE-03 (2026-12-09): [line.what, line.name] against [...card.costs.map((c) => [c.category, c.type]), [LIVE_WHOLE_STOP_LABEL, '']], `${name}: its category and its type, then the whole stop’s`, until then
  }
});

test('L2 each amount is the formatter’s words, or the mark when its cents are null — never $0, its none from the cents: a $0 budget is $0.00 (HOME-LIVE-03, 2026-12-09: each line’s from its own cents; the whole stop’s actual, the stop’s spent and not its costs summed, until then)', async () => {
  const words = (cents: number | null) => (cents === null ? MARK : MONEY(functionalMoneyWords(cents)));
  for (const [name, answer] of FIVE) {
    const card = cardOf(await answer);
    const lines = liveStopCostRows(card);
    [card.costs.stay, card.costs.ground, card.costs.flightIn].forEach((c, i) => assert.deepEqual([lines[i].budget, lines[i].actual], [words(c.budgetCents), words(c.actualCents)], `${name}: ${lines[i].what}`)); // HOME-LIVE-03 (2026-12-09): card.costs.forEach — a cost row's, by its type — and the whole stop's, [words(card.budgetCents), words(card.spentCents)], until then
    for (const line of lines) for (const amount of [line.budget, line.actual]) assert.ok(amount.none ? amount.text === NO_AMOUNT_MARK : amount.text !== NO_AMOUNT_MARK, 'none: the mark, and the mark only');
  }
  assert.deepEqual(liveStopCostRows(cardOf(await NO_AMOUNT)).map((line) => [line.budget, line.actual]), [[MARK, MARK], [MARK, MARK], [MARK, MARK]], 'no amounts: the mark, never $0'); // HOME-LIVE-03 (2026-12-09): a fourth line, the whole stop's [MONEY('$210.00'), MARK], until then
  assert.deepEqual(liveStopCostRows(cardOf(await ZERO))[1].budget, MONEY('$0.00'), 'a $0 budget is an amount'); // HOME-LIVE-03 (2026-12-09): [1] is ground transport's, the shuttle alone — the shuttle's own line until then
  assert.deepEqual(liveStopCostRows(cardOf(await UNPAID)).map((line) => line.actual), [MARK, MARK, MARK], 'nothing paid on a booking: no line holds an actual'); // HOME-LIVE-03 (2026-12-09): [MARK, MARK, MARK, MARK, MARK, MONEY('$27.77')], 'nothing paid on a booking, but the stop spent on its days', until then
  assert.deepEqual(liveStopCostRows(cardOf(await RECORDED))[1].actual, MONEY('$13.75'), 'ground transport: what its rows paid, summed — the ferry’s; the shuttle paid none'); // HOME-LIVE-03 (2026-12-09): [5].actual, MONEY('$805.77'), 'the stop’s spent — its costs paid $778.00', until then
  const post = code(POST_WORDS);
  assert.equal(count(post, "  const amount = (cents: number | null): LiveCostRowWords['budget'] => (cents === null ? { text: NO_AMOUNT_MARK, none: true } : { text: functionalMoneyWords(cents), none: false });"), 1, 'none from the cents, never from the words');
});

test('L3 the four words are typed once, in the trip log’s words leaf — Whole stop, Actual, the mark, and the heads reading Budget and Actual — and no trip or live file types them again', () => {
  assert.deepEqual([LIVE_WHOLE_STOP_LABEL, LIVE_ACTUAL_LABEL, NO_AMOUNT_MARK], ['Whole stop', 'Actual', '—']);
  assert.deepEqual(LIVE_COST_HEADS, { budget: 'Budget', actual: 'Actual' });
  assert.deepEqual([LIVE_COST_HEADS.budget, LIVE_COST_HEADS.actual], [LIVE_BUDGET_LABEL, LIVE_ACTUAL_LABEL], 'the heads read the two labels');
  const leaf = code(LOG_WORDS);
  for (const line of ["export const LIVE_WHOLE_STOP_LABEL = 'Whole stop';", "export const LIVE_ACTUAL_LABEL = 'Actual';", "export const NO_AMOUNT_MARK = '—';", 'export const LIVE_COST_HEADS: Readonly<{ budget: string; actual: string }> = { budget: LIVE_BUDGET_LABEL, actual: LIVE_ACTUAL_LABEL };']) assert.equal(count(leaf, line), 1, line);
  for (const word of ["'Whole stop'", "'Actual'", "'—'"]) {
    assert.equal(count(leaf, word), 1, `${word}: once in the leaf`);
    for (const file of TRIP_FILES) assert.equal(count(code(file), word), 0, `${word} is not typed in ${file}`);
  }
  assert.deepEqual(srcFiles().filter((file) => code(file).includes("'Whole stop'")), [LOG_WORDS], 'Whole stop: once in src');
  assert.match(code(POST_WORDS), /^import \{ NO_AMOUNT_MARK, stayWords, stopWords, tripOrder \} from '\.\/wasHereWords'; *$/m, 'the lines read the mark from the leaf'); // HOME-LIVE-03 (2026-12-09): and LIVE_WHOLE_STOP_LABEL, the whole stop's line's, until then — the stop page's ledger reads it still
});

test('L4 no card line holds a said word or a vendor — over five made-up stops, every part of every line', async () => {
  for (const [name, answer] of FIVE) {
    const stop = onlyStop(await answer);
    const vendors = stop.costs.flatMap((c) => [c.row.vendor, c.row.via]).filter((part): part is string => part !== null);
    for (const line of liveStopCostRows(cardOf(await answer))) for (const part of [line.what, line.budget.text, line.actual.text]) { // HOME-LIVE-03 (2026-12-09): line.name went — a line is its label and its two amounts
      for (const word of Object.values(LIVE_FIGURE_SAID_WORDS)) assert.ok(!part.includes(word), `${name}: "${part}" holds no "${word}"`);
      for (const vendor of vendors) assert.ok(!part.includes(vendor), `${name}: "${part}" holds no "${vendor}"`);
    }
  }
});

// ── D · THE DRAWN CARD ────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('D1 the recorded stop’s card, its list whole: the hidden head row with the two heads, then its three lines — Stay, Ground transport, Flight in — each its label alone, its budget in gold and its actual in violet, each naming its column, the mark wearing __none (HOME-LIVE-03, 2026-12-09: each booking — its category, its type under it — and the whole stop’s last, with no type, until then)', async () => {
  const line = (what: string, budget: string, actual: string): string => { // HOME-LIVE-03 (2026-12-09): (what, type, budget, actual) until then — a type under the label, <span class="ts-story-cost__sub">, when there was one
    const dd = (head: string, ink: string, text: string): string => `<dd class="ts-story-cost__amount ${text === '—' ? 'ts-story-cost__none' : ink}" aria-label="${head} ${text}">${text}</dd>`;
    return `<div class="ts-story-cost ts-story-cost--two" data-was-here-cost="${what}"><dt class="ts-story-cost__what">${what}</dt>${dd('Budget', 'ts-story-cost__budget', budget)}${dd('Actual', 'ts-story-cost__actual', actual)}</div>`;
  };
  assert.equal(listOf(home(liveStopCardsOf((await RECORDED).stops, {}))), [
    `<dl class="ts-story-costs" data-was-here-costs="${PORT_LARK_ID}">`,
    '<div class="ts-story-cost ts-story-cost--two ts-story-cost--head" aria-hidden="true"><dt class="ts-story-cost__what"></dt><dd class="ts-story-cost__col">Budget</dd><dd class="ts-story-cost__col">Actual</dd></div>',
    line('Stay', '$360.00', '$332.75'),
    line('Ground transport', '$27.00', '$13.75'),
    line('Flight in', '$395.00', '$431.50'),
    '</dl>',
  ].join('')); // HOME-LIVE-03 (2026-12-09): six lines until then — Trip Flights/Flight, Trip Lodging/Bunk Room, Trip Rides/Harbor Ferry, Trip Outings/Reef Pass, Trip Rides/Harbor Shuttle, then Whole stop $1,052.00 | $805.77
});

test('D2 every live card’s list: one head row, hidden, its two heads in order; then the lines, each drawn from its words — no type under any label (HOME-LIVE-03, 2026-12-09; a type only when there was one until then), two amounts each with its class and its column’s name; the mark wears __none and no ink, $0.00 its ink', async () => {
  for (const [name, answer] of FIVE) {
    const card = cardOf(await answer);
    const list = listOf(home([card]));
    assert.equal(count(list, 'aria-hidden="true"'), 1, `${name}: one hidden row`);
    assert.equal(count(list, '<div class="ts-story-cost ts-story-cost--two ts-story-cost--head" aria-hidden="true"><dt class="ts-story-cost__what"></dt><dd class="ts-story-cost__col">Budget</dd><dd class="ts-story-cost__col">Actual</dd></div>'), 1, `${name}: the head row`);
    const lines = liveStopCostRows(card);
    const amount = (head: string, ink: string, value: { text: string; none: boolean }) => [value.none ? 'ts-story-cost__amount ts-story-cost__none' : `ts-story-cost__amount ${ink}`, `${head} ${value.text}`, value.text];
    assert.deepEqual(drawnLines(list), lines.map((l) => [l.what, l.what, undefined, ...amount(LIVE_COST_HEADS.budget, 'ts-story-cost__budget', l.budget), ...amount(LIVE_COST_HEADS.actual, 'ts-story-cost__actual', l.actual)]), `${name}: each line from its words`); // HOME-LIVE-03 (2026-12-09): no type — l.name === '' ? undefined : l.name until then
    assert.equal(count(list, '<div class="ts-story-cost'), lines.length + 1, `${name}: the head row and the lines, nothing else`);
  }
  assert.deepEqual(drawnLines(listOf(home([cardOf(await ZERO)])))[1].slice(3, 6), ['ts-story-cost__amount ts-story-cost__budget', 'Budget $0.00', '$0.00'], '$0.00 wears its ink');
  const stayOnly = { ...cardOf(await COMING), costs: { stay: { budgetCents: 900, actualCents: null }, ground: { budgetCents: null, actualCents: null }, flightIn: { budgetCents: null, actualCents: null } } };
  assert.deepEqual(drawnLines(listOf(home([stayOnly])))[0].slice(0, 3), [STOP_COST_LABELS.stay, STOP_COST_LABELS.stay, undefined], 'no type, no sub'); // HOME-LIVE-03 (2026-12-09): a typeless cost, { category: 'Trip Rides', type: '', budgetCents: 900, actualCents: null }, drawn ['Trip Rides', 'Trip Rides', undefined] until then
  assert.ok(code(SECTION).includes("<dd className={value.none ? `${TRIP.costAmount} ${TRIP.costNone}` : `${TRIP.costAmount} ${ink}`} aria-label={`${head} ${value.text}`}>{value.text}</dd>"), 'the class by the line’s none, never by its words');
});

test('D3 the ground transport rows draw one line, their budgets summed and what they paid summed (HOME-LIVE-03, 2026-12-09: two bookings of one category drew two lines, each its own type and amounts, until then)', async () => {
  const ground = drawnLines(listOf(home(liveStopCardsOf((await RECORDED).stops, {})))).filter((l) => l[0] === STOP_COST_LABELS.moto);
  assert.deepEqual(ground.map((l) => [l[2], l[5], l[8]]), [[undefined, '$27.00', '$13.75']]); // HOME-LIVE-03 (2026-12-09): the lines of 'Trip Rides', [['Harbor Ferry', '$12.00', '$13.75'], ['Harbor Shuttle', '$15.00', '—']], until then
});

test('D4 a typed stop’s card draws byte for byte as main (60bc57b4) drew it — its three lines, one column, its name cells — and a live card beside it changes none of it (PASTLIVE-01 (2026-12-08): no typed card is drawn now — the front door draws the read\'s cards alone, each with the live list; the typed card as main drew it is drawn nowhere)', async () => {
  // PASTLIVE-01 (2026-12-08): the front door is handed the read's cards alone — no typed row, no costs. Until then the typed card was drawn from TYPED[0] and made-up costs (the stay paid to a
  // made-up vendor, ground transport not in the log, no flight in) as main drew it, TYPED_ON_MAIN, alone and beside a live card, with no class of the live list
  const none = home([], BEFORE);
  assert.equal(count(none, '<article '), 0, 'no card handed in, no card drawn — no typed stop stands in');
  const beside = home(liveStopCardsOf((await RECORDED).stops, {}), BEFORE);
  assert.deepEqual([count(beside, `data-was-here="${TYPED[0].id}"`), count(beside, TYPED_ON_MAIN)], [0, 0], 'no typed card beside a live one, and the typed card as main drew it nowhere');
  assert.deepEqual([count(beside, '<article '), count(beside, 'data-was-here-live="true"')], [1, 1], 'the one card is the read’s');
  assert.match(beside, /ts-story-cost--two/, 'and it wears the live list');
});

// ── S · THE LOOK ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const SEVEN = [ // HOME-LIVE-03 (2026-12-09): seven — EIGHT until then, the eighth the type under the category, cut (.ts-story-cost__sub)
  '.ts-story-cost--two { grid-template-columns: minmax(0, 1fr) auto auto; column-gap: 14px; }',
  '.ts-story-cost--head { padding: 6px 0 4px; }',
  '.ts-story-cost__col { margin: 0; min-width: 64px; font-family: var(--font-mono); font-size: 10px; line-height: 1.4; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ts-fs-ink-muted); text-align: right; }',
  '.ts-story-cost--two .ts-story-cost__amount { min-width: 64px; font-size: 13px; font-weight: 600; }',
  '.ts-story-cost__budget { color: var(--ts-fs-gold-text); }',
  '.ts-story-cost__actual { color: var(--ts-hero-violet-2); }',
  '.ts-story-cost--two .ts-story-cost__none { font-weight: 500; color: var(--ts-fs-ink-muted); }',
  // HOME-LIVE-03 (2026-12-09): '.ts-story-cost__sub { display: block; margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--font-sans); font-size: 12.5px; line-height: 1.4; font-weight: 400; letter-spacing: 0; text-transform: none; color: var(--ts-fs-ink); }' stood here
];

test('S1 the seven rules, byte for byte, each once, directly after the typed amount’s paid rule — and no rule names the type’s class (HOME-LIVE-03, 2026-12-09: the eight, .ts-story-cost__sub the last, until then)', () => {
  const css = code(GLOBALS);
  for (const rule of SEVEN) assert.equal(count(css, rule), 1, rule);
  const paid = '.ts-story-cost__amount[data-kind="paid"] { font-size: 13px; font-weight: 600; color: var(--ts-fs-gold-text); }\n';
  assert.equal(count(css, paid), 1);
  assert.ok(css.includes(paid + SEVEN.join('\n') + '\n'), 'in place, in order');
  assert.equal(count(css, '.ts-story-cost__sub'), 0, 'no rule names .ts-story-cost__sub'); // HOME-LIVE-03 (2026-12-09)
});

test('S2 the header’s seventh difference, dated and naming HOME-LIVE-02, after the sixth and before the header’s rule on colour — naming every class of the seven rules (HOME-LIVE-03, 2026-12-09: of the eight, .ts-story-cost__sub among them, until then)', () => {
  const css = comments(GLOBALS); // the header is prose: read from the stylesheet's comments alone
  const sixth = css.indexOf('     6. AN AMOUNT WRAPS RATHER THAN WIDEN ITS CARD.');
  const seventh = css.indexOf("     7. A LIVE STOP'S CARD SETS ITS BUDGET BESIDE ITS ACTUAL (HOME-LIVE-02, Alex, 2026-12-06).");
  const hex = css.indexOf('   It types no hex and no rgb value', seventh);
  assert.ok(sixth > 0 && seventh > sixth && hex > seventh, 'after the sixth, and before the rule on colour');
  assert.equal(count(css, "7. A LIVE STOP'S CARD SETS ITS BUDGET BESIDE ITS ACTUAL"), 1);
  assert.ok(css.slice(sixth, seventh).endsWith("line fits, it is the reference's.\n"), 'directly after the sixth');
  assert.ok(css.slice(seventh, hex).endsWith('Every colour is a token, as this header asks.\n'), 'and directly before the rule on colour');
  assert.ok(!/\n {5}8\. /.test(css.slice(seventh, hex)), 'nothing between');
  const text = css.slice(seventh, hex);
  for (const cls of ['.ts-story-cost--two', '.ts-story-cost--head', '.ts-story-cost__col', '.ts-story-cost__budget', '.ts-story-cost__actual', '.ts-story-cost__none']) assert.ok(text.includes(cls), `it names ${cls}`); // HOME-LIVE-03 (2026-12-09): '.ts-story-cost__sub' first among them until then
});

/** The made-up typed card (Old Quay: the stay paid to a made-up vendor, ground transport not in the log, no flight in) as main (60bc57b4) drew it. */
const TYPED_ON_MAIN = '<article class="ts-story-card" data-was-here="old-quay-2027-02" data-was-here-image="none" data-stop-status="now"><div class="ts-story-card__body"><div class="ts-story-card__meta"><p class="ts-story-card__stop" data-was-here-stop="1"><span>Stop 1</span><span class="ts-story-chip" data-status="now" data-was-here-label="true"><span class="ts-story-chip__dot" aria-hidden="true"></span>I&#x27;M HERE</span></p></div><h3 class="ts-story-card__city">Old Quay</h3><p class="ts-story-card__country">Lowland</p><p class="ts-story-card__dates" data-was-here-stay="true">Feb 20 – Mar 4, 2027</p><div class="ts-story-card__foot"><dl class="ts-story-costs" data-was-here-costs="old-quay-2027-02"><div class="ts-story-cost" data-was-here-cost="Stay"><dt class="ts-story-cost__what">Stay</dt><dd class="ts-story-cost__name" title="Quay Rooms">Quay Rooms</dd><dd class="ts-story-cost__amount" data-kind="paid">$280.00</dd></div><div class="ts-story-cost" data-was-here-cost="Ground transport"><dt class="ts-story-cost__what">Ground transport</dt><dd class="ts-story-cost__name"></dd><dd class="ts-story-cost__amount" data-kind="unknown">not in my log yet</dd></div><div class="ts-story-cost" data-was-here-cost="Flight in"><dt class="ts-story-cost__what">Flight in</dt><dd class="ts-story-cost__name"></dd><dd class="ts-story-cost__amount" data-kind="none">n/a</dd></div></dl><a href="/my-trip/old-quay-2027-02" class="ts-story-card__post" data-was-here-post-link="true">Read the post →</a></div></div></article>';
