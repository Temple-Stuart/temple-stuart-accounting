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
import { createHash } from 'node:crypto';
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
const sha = (text: string): string => createHash('sha256').update(text).digest('hex');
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

test('R2 the stop’s page reads none of it: over five made-up stops it draws, byte for byte, what main (5cd8201c) draws, with what ACCTYPE-01 draws set aside (2026-12-08): the day’s section, the picks and the costs (MYTIME-01 (2026-12-08): and the four figures) (PASTLIVE-01 (2026-12-08): and the stop’s number and the stop before it, set aside against main (7d6f2619)’s own pages) (SHOWALL-01 (2026-12-09): and the day lists, set aside against main (7f0f7a24)’s own pages) (DAYCAL-01 (2026-12-19): the day lists are bars on their hours now — set aside still, found by their two classes, so all the page but them is main’s as it was) (main (60bc57b4)’s, less the stay’s own WHY, with what DAYBAR-01 and DAYS-03 draw set aside, until then); and the recorded stop’s whole stop line says what its total said', async () => {
  let putBack = 0;
  for (const [name, answer] of FIVE) {
    const a = await answer;
    const page = renderToStaticMarkup(React.createElement(LiveStopView, { stop: a.stops[0], readAt: a.readAt, around: liveStopsAround(TYPED, a.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null })); // PASTLIVE-01 (2026-12-08): the view's required `own` — a typed stop's own parts; none here // MYWORDS-01 (2026-12-08): the view takes no `journal` — DAYS-03 (2026-12-07): the view's required `journal` — none published here (days03.test.ts draws the published ones) // SUMMARY-02 (2026-12-06): the view's required `summary` — none published here (summary02.test.ts draws the published ones)
    // SUMMARY-02 (2026-12-06): the line under the title is the stop's published why, and none is published here — main drew the stay's own WHY (stop.line) there. Put back where main drew it, the page is main's, byte for byte; `[sha(page), page.length]`, 'the page as main drew it', until then
    assert.equal(page.includes('ts-post__dek'), false, `${name}: no line under the title`);
    assert.equal(count(page, '</h1>'), 1, `${name}: one title`);
    const [head, tail] = page.split('</h1>');
    const line = a.stops[0].line;
    if (line !== null) putBack += 1;
    const asMain = line === null ? page : `${head}</h1>${renderToStaticMarkup(React.createElement('p', { className: 'ts-post__dek' }, line))}${tail}`;
    // DAYBAR-01 (2026-12-07): the day section's title, its bar's words, its key and every ink follow the category now — set aside, each page is main's, byte for byte; whole, it is the page as DAYBAR-01 draws it. `[sha(asMain), asMain.length]`, PAGES_ON_MAIN[name], 'the page as main drew it, the stay's WHY put back', until then
    // DAYS-03 (2026-12-07): the days section and the word on its tab are DAYS-03's — set aside too (daysAside), each page is main's, byte for byte; whole, it is the page as DAYS-03 draws it. `daybarAside(asMain)` against MAIN_ASIDE and the page against PAGES_DAYBAR, as DAYBAR-01 drew it, until then
    // ACCTYPE-01 (2026-12-08): the day's section, the picks and the costs are ACCTYPE-01's — set aside (acctypeAside), each page is main's (5cd8201c), byte for byte; whole, it is the page as ACCTYPE-01 draws it. daysAside(daybarAside(asMain)) against MAIN_ASIDE, and the page against PAGES_DAYS03, as MYWORDS-01 drew it, until then
    // SHOWALL-01 (2026-12-09): every item of a day is drawn now, each with its state — the day lists are SHOWALL-01's, set aside too (showallAside), each page is main's (7f0f7a24), byte for byte; whole, it is the page as SHOWALL-01 draws it. pastliveAside(mytimeAside(acctypeAside(page))) against MAIN_PASTLIVE_ASIDE, and the page against PAGES_PASTLIVE, as PASTLIVE-01 drew it, until then
    const aside = showallAside(pastliveAside(mytimeAside(acctypeAside(page)))); // SHOWALL-01 (2026-12-09): and the day lists set aside (showallAside) — pastliveAside(mytimeAside(acctypeAside(page))) until then // PASTLIVE-01 (2026-12-08): and the stop's number and the stop before it set aside (pastliveAside) — mytimeAside(acctypeAside(page)) until then // MYTIME-01 (2026-12-08): and the four figures set aside (mytimeAside) — acctypeAside(page) alone until then
    assert.deepEqual([sha(aside), aside.length], MAIN_SHOWALL_ASIDE[name], `${name}: main's page, what ACCTYPE-01, MYTIME-01, PASTLIVE-01 and SHOWALL-01 draw set aside`); // SHOWALL-01 (2026-12-09): MAIN_PASTLIVE_ASIDE, 'what ACCTYPE-01, MYTIME-01 and PASTLIVE-01 draw set aside', until then // PASTLIVE-01 (2026-12-08): MAIN_MYTIME_ASIDE, 'what ACCTYPE-01 and MYTIME-01 draw set aside', until then // MYTIME-01 (2026-12-08): MAIN_ACCTYPE_ASIDE, 'what ACCTYPE-01 draws set aside', until then
    assert.deepEqual([sha(asMain), asMain.length], PAGES_DAYCAL[name], `${name}: the page as DAYCAL-01 draws it — every item of each day a bar on the day's hours — the stay's WHY put back`); // DAYCAL-01 (2026-12-19): PAGES_SHOWALL, 'the page as SHOWALL-01 draws it — every item of each day, each with its state — the stay's WHY put back', until then // SHOWALL-01 (2026-12-09): PAGES_PASTLIVE, 'the page as PASTLIVE-01 draws it — Stop 1, the first of the stops, and Stop 0's link before it — the stay's WHY put back', until then // PASTLIVE-01 (2026-12-08): PAGES_MYTIME, 'the page as MYTIME-01 draws it — the four figures each its total, the day by its types' share of the stay's hours', until then // MYTIME-01 (2026-12-08): PAGES_ACCTYPE, 'the page as ACCTYPE-01 draws it — the day, the picks and the costs by account and TYPE', until then // MYWORDS-01 (2026-12-08): 'the page as DAYS-03 draws it, with DAYCOST-01's cost chips, …' until then
  }
  assert.equal(putBack, 5, 'each of the five held a WHY of its stay, which the page no longer draws'); // SUMMARY-02 (2026-12-06)
  const stop = onlyStop(await RECORDED);
  // ACCTYPE-01 (2026-12-08): the page draws no cost row's amount now — liveCostWords, a booking's line ('$431.50', '$332.75', '$13.75', '$60.00', '$15.00'), went with the old costs card — and the total ('Budget for the whole stop', '12 places + 5 bookings · spent so far $805.77', '$1,052.00') is the ledger's whole stop line: it says what it said
  assert.deepEqual(liveLedgerWords(stop).whole, { name: 'Whole stop', budget: { text: '$1,052.00', none: false }, actual: { text: '$805.77', none: false } });
});

test('R3 the kept answer’s key is live-stops-11 (HOST-05a, 2026-12-19; live-stops-10 until then, HOST-04, 2026-12-18; live-stops-9 before that, PASTLIVE-01, 2026-12-08; live-stops-8 before that, MYTIME-01, 2026-12-08; live-stops-7 before that, ACCTYPE-01, 2026-12-08; live-stops-6 until then, DAYS-03, 2026-12-07; live-stops-5 until then, live-stops-4 before SUMMARY-02) — an answer kept under live-stops-3 holds no paidCents — and no code names live-stops-3', () => {
  const load = code(LOAD);
  assert.equal(count(load, "const LIVE_STOPS_KEY = 'live-stops-11';"), 1); // HOST-05a (2026-12-19): 'live-stops-11' — a row's hosted event carries its id and its guests counted; 'live-stops-10' until then // HOST-04 (2026-12-18): 'live-stops-10' — a row hands its hosted event while it is still ahead; 'live-stops-9' until then // PASTLIVE-01 (2026-12-08): 'live-stops-9' — the answer means every trip, no seam, the typed log's ids kept; 'live-stops-8' until then // MYTIME-01 (2026-12-08): 'live-stops-8' — a stop's types carry their share of its hours, its fixed bookings their daily amount; 'live-stops-7' until then // ACCTYPE-01 (2026-12-08): 'live-stops-7' — a stop carries its hours, its places picked and its ledger by account and TYPE; 'live-stops-6' until then // DAYS-03 (2026-12-07): 'live-stops-6' — the answer carries the published days; 'live-stops-5' until then // SUMMARY-02 (2026-12-06): 'live-stops-5' — the answer carries the published summaries; 'live-stops-4' until then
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

/**
 * ACCTYPE-01 (2026-12-08): a page with what ACCTYPE-01 draws set aside — the day's section, the picks and the costs, each emptied whole — so the rest
 * of it can be held against main's (5cd8201c), worked out the same way from main's own pages. Until then: daybarAside (DAYBAR-01, 2026-12-07 — every
 * ink, and the day section's title, its bar's words and its key) and daysAside (DAYS-03, 2026-12-07 — the days section and the word on its tab), held
 * against MAIN_ASIDE (main's pages, the stay's WHY put back, as DAYBAR-01 and DAYS-03 worked them out from main's own pages, cd53fc6a and da9d97a1); and
 * the pages whole against PAGES_DAYS03, as MYWORDS-01 drew them. ACCTYPE-01 redraws those three sections whole, so they are set aside whole; the days
 * section, which it leaves as it was for these five, is held with the rest.
 */
const acctypeAside = (page: string): string => ['live-routine', 'live-picks', 'live-costs'].reduce((html, id) => {
  const at = html.indexOf(`<section id="${id}"`);
  if (at === -1) return html;
  const end = html.indexOf('</section>', at) + '</section>'.length;
  return `${html.slice(0, at)}<section id="${id}"></section>${html.slice(end)}`;
}, page);
/** MYTIME-01 (2026-12-08): a page's four figures set aside — the tiles emptied whole — since MYTIME-01 redraws each: its total, and its daily amount under it. Held, with
 * acctypeAside, against main's (b6b9007a) own pages, worked out the same way; the four were held with the rest until then. */
const mytimeAside = (page: string): string => {
  const at = page.indexOf('<div class="ts-post-tiles">');
  assert.ok(at > -1, 'the four figures');
  const end = page.indexOf('</div></div>', at) + '</div></div>'.length;
  return `${page.slice(0, at)}<div class="ts-post-tiles"></div>${page.slice(end)}`;
};
/** PASTLIVE-01 (2026-12-08): a page's number and the stop before it set aside — the corner's and the eyebrow's "Stop N", and the pager, emptied — since PASTLIVE-01 numbers every stop
 * by its place among the stops (after the typed log until then) and the first stop's before is Stop 0's link (the typed log's last until then). Each is there once, or the aside fails. Held,
 * with acctypeAside and mytimeAside, against main's (7d6f2619) own pages, worked out the same way; the number and the pager were held with the rest until then. */
const PASTLIVE_SET_ASIDE: readonly (readonly [RegExp, string])[] = [
  [/<p class="ts-post__count">Stop \d+<\/p>/g, '<p class="ts-post__count"></p>'],
  [/<p class="ts-post__eyebrow">My trip · Stop \d+<\/p>/g, '<p class="ts-post__eyebrow"></p>'],
  [/<nav class="ts-post-pager" aria-label="More stops">[\s\S]*?<\/nav>/g, '<nav class="ts-post-pager"></nav>'],
];
const pastliveAside = (page: string): string => PASTLIVE_SET_ASIDE.reduce((html, [re, to]) => {
  assert.equal((html.match(re) ?? []).length, 1, `${re.source}: once`);
  return html.replace(re, to);
}, page);
/** SHOWALL-01 (2026-12-09): a page's day lists set aside — each day's list of items removed whole — since SHOWALL-01 draws every item of a day, each with its state (only those whose row
 * holds a record, went or skipped, until then). Held, with acctypeAside, mytimeAside and pastliveAside, against main's (7f0f7a24) own pages, worked out the same way; the lists were held with
 * the rest until then. The whole page, lists and all, is held against PAGES_SHOWALL. DAYCAL-01 (2026-12-19): a day's list wears the bars' class beside the words' and its columns inline, so it is found by both — /<ol class="ts-live-words">[\s\S]*?<\/ol>/g until then — and the whole page is held against PAGES_DAYCAL. */
const showallAside = (page: string): string => page.replace(/<ol class="ts-live-words ts-live-bars" style="[^"]*">[\s\S]*?<\/ol>/g, '');
/** ACCTYPE-01 (2026-12-08): the five pages as main (5cd8201c) draws them, with what ACCTYPE-01 draws set aside (acctypeAside) — sha-256 and length, worked out from main's own pages, and drawn the same on this branch. MYTIME-01 (2026-12-08): and the four figures set aside (mytimeAside), worked out from main's (b6b9007a) own pages — MAIN_ACCTYPE_ASIDE, the four figures held, until then: { coming: ['1aaa4c4760a6b5b35197103a19bb4ee6552b129d4db2810e0ad461429515f7d7', 7337], recorded: ['182f7173e761cb19abfdc35d3759e8f3bb9f8538173a46c8c218d3ef0e402505', 9179], unpaid: ['20f4f4b99f2487434e443422e44d26a134d551dece301d15e8ea16b918d89622', 8920], noAmount: ['557f04e9c86367cff25de5131f0a18db93495e74bed4723e33b4f80764b00e4e', 7225], zero: ['5582c34b257d5ae7a38871266b2dbc5b3396854b73ec33ccd11e742332333b69', 7295] } PASTLIVE-01 (2026-12-08): and the stop's number and the stop before it set aside (pastliveAside), worked out from main's (7d6f2619) own pages and drawn the same on this branch — MAIN_MYTIME_ASIDE, the number and the pager held, until then: { coming: ['35e926a9d509d818564b6e95869bffbfcb7b7d948d32c9a324bc6eda5d4f59a1', 6587], recorded: ['49b604dac43175c553ab0352de58f4c1b3774ca2da8f1d53a54a98791e09d75a', 8427], unpaid: ['9ccac53d5f1c94fcef84b99d73fb45657b9bbcc57b158c68d107c49a39a7def1', 8170], noAmount: ['6687ca85f898e8f55a6d30c618e7cf43ad1da9db0658e41c5e161dcea5235107', 6587], zero: ['7edfe688760c7937258eb537dedbe52bdd96cfc7d96d8b2a24ad44267599b87b', 6587] } */
const MAIN_SHOWALL_ASIDE: Readonly<Record<string, readonly [string, number]>> = { coming: ['f6c25e0c0e0400646899ad53f18dc7107b71eaeec93ccee66f165af81309e3a6', 6374], recorded: ['a07c9a0891a48bb8e2f25b30c1ee76fd47d69631420031560b9f83c6827c3cde', 6359], unpaid: ['2d2c407fdf68e29d4364824f9fe480bca974a5f34e6cb7f12dcedb5143fad4d8', 6376], noAmount: ['1122b4039586443572e7cec4dbc5bffacc13dd945b47bda145687731826c6a73', 6374], zero: ['be0e95d76a8bfbf0f1f5c1c8cdc00c97ac7383080f4e631bbd19950c0a006636', 6374] }; // SHOWALL-01 (2026-12-09): and the day lists set aside (showallAside), worked out from main's (7f0f7a24) own pages and drawn the same on this branch — MAIN_PASTLIVE_ASIDE, the day lists held, until then: { coming: ['f6c25e0c0e0400646899ad53f18dc7107b71eaeec93ccee66f165af81309e3a6', 6374], recorded: ['fb9e7b94ce801dd49ea8aa0d279cdff4762ba9767c3660ccc1852d116bc369ec', 8214], unpaid: ['09db3b69e579cd64c586e1d7d3bb49d799c8e53ff27ff6bc8bb9db0506bfd722', 7957], noAmount: ['1122b4039586443572e7cec4dbc5bffacc13dd945b47bda145687731826c6a73', 6374], zero: ['be0e95d76a8bfbf0f1f5c1c8cdc00c97ac7383080f4e631bbd19950c0a006636', 6374] }
/** ACCTYPE-01 (2026-12-08): the five pages whole, the stay's WHY put back, as ACCTYPE-01 draws them — taken on claude/acctype-01; PAGES_DAYS03, as MYWORDS-01 drew them, until then. MYTIME-01 (2026-12-08): as MYTIME-01 draws them — taken on claude/mytime-01; PAGES_ACCTYPE, as ACCTYPE-01 drew them, until then: { coming: ['2b2050f20f96b25b7ebb9ba99da2c377b15c3f08db4e02aa7b5578905ad5bd15', 16453], recorded: ['629dbcc914cff7be1076371b3158e88a7d31b1014c6997b1250b022837352298', 19203], unpaid: ['adfd74a6f50dcd598f9d9820c37af81d65b8c706c08f76d669fa82d016c8a40a', 18715], noAmount: ['fce8339c9f565509e574ee228a6b936225ff601b1ee692b72373958843a1febd', 14701], zero: ['a63407f53e00c186040c159d0bdb52aa279570b6271a69f6a606a24a0c53c5e2', 15246] } PASTLIVE-01 (2026-12-08): as PASTLIVE-01 draws them — taken on claude/pastlive-01; PAGES_MYTIME, as MYTIME-01 drew them, until then: { coming: ['d2a856983fc86a460d1b9504bed0958a735b6f0ff8272183727e556cd4e0c56c', 16441], recorded: ['fe38b357d974dc75a2d42858ab6a8946f8899d675587a28cf7d3e3afe1c0fca4', 19191], unpaid: ['489f638b250afd31f7b8a8c690b197608fb3f7bab9aba596511308d74dfdb180', 18703], noAmount: ['9833d2f89ed8d167df322dafd646ef2be63f9b07edd391dd5c00ebeeed62bba1', 14647], zero: ['27d0d210b4c75bd41faf03640b6daa933f66f14b631452fe25e69941ed222b46', 15234] } */
const PAGES_DAYCAL: Readonly<Record<string, readonly [string, number]>> = { coming: ['9dede9fe239c75b1a2be0ceef64f291bb57c63899a82d25a6d43bfcf7c46420e', 28321], recorded: ['25ced5d7fea22f466928e08b306ac5dad1ff459c4a9a409da42425007b95525e', 29329], unpaid: ['ca25a5de344efc79357c9a0785c83c844f4b2d4955ce0d60d8a5b755fec5c92c', 25764], noAmount: ['c0c6fd317fa20246a88ba6caa0ed7fa3953f2489a3be11095ee4212730242ccd', 25793], zero: ['bdeae7f9a6fe2a4e3e631244fbed9e5c1dfdf7af8d6a8862fc297cc27fa0adab', 26380] }; // DAYCAL-01 (2026-12-19): as DAYCAL-01 draws them — taken on claude/daycal-01: each day's items as bars on its hours; PAGES_SHOWALL, as SHOWALL-01 drew them, until then: { coming: ['6e0ed1d1d0e09e121ea7aca1544c92219dda397cde8067f88726ba0c4ce099e7', 22018], recorded: ['48171245fb14a91882627b1f37d9d3b1601dda5d5c1d5085ffbaa7c2a34d87e3', 22827], unpaid: ['e65d458906a3c74f7b70701722ca683278bb71f4ddbb4cdd3b27a3c98cce3f3f', 21190], noAmount: ['b9e0da881eabfd764dd5084e3b0181b9c85f59f216ab0f09d9d0e8826939a696', 19780], zero: ['f4c50c195192f574172e0d8b75543ff7bc5ef8cd2c2b92789528215cfe724c44', 20367] } // SHOWALL-01 (2026-12-09): as SHOWALL-01 draws them — taken on claude/showall-01; PAGES_PASTLIVE, as PASTLIVE-01 drew them, until then: { coming: ['6b358372013ed618c24c95335c982d025c6873eb06cac21c9cc4bab3c631ecf5', 16425], recorded: ['913a7c6793a6d4601462f1b464f2ba93e4a2b7449a1139aca5f43dd64d2efd44', 19175], unpaid: ['e885fc712c41c612ec009b9d876ea98f971c0ec9d70fdb67bce054a9be9fce76', 18687], noAmount: ['7ee82239a02491e7d491d175210532d43d44776d3530b9239c344b28bd2d1334', 14631], zero: ['c468861652db29464af47ffdf80c6765e19e1ea8cd8c0eb1907900510127061c', 15218] }

/** The made-up typed card (Old Quay: the stay paid to a made-up vendor, ground transport not in the log, no flight in) as main (60bc57b4) drew it. */
const TYPED_ON_MAIN = '<article class="ts-story-card" data-was-here="old-quay-2027-02" data-was-here-image="none" data-stop-status="now"><div class="ts-story-card__body"><div class="ts-story-card__meta"><p class="ts-story-card__stop" data-was-here-stop="1"><span>Stop 1</span><span class="ts-story-chip" data-status="now" data-was-here-label="true"><span class="ts-story-chip__dot" aria-hidden="true"></span>I&#x27;M HERE</span></p></div><h3 class="ts-story-card__city">Old Quay</h3><p class="ts-story-card__country">Lowland</p><p class="ts-story-card__dates" data-was-here-stay="true">Feb 20 – Mar 4, 2027</p><div class="ts-story-card__foot"><dl class="ts-story-costs" data-was-here-costs="old-quay-2027-02"><div class="ts-story-cost" data-was-here-cost="Stay"><dt class="ts-story-cost__what">Stay</dt><dd class="ts-story-cost__name" title="Quay Rooms">Quay Rooms</dd><dd class="ts-story-cost__amount" data-kind="paid">$280.00</dd></div><div class="ts-story-cost" data-was-here-cost="Ground transport"><dt class="ts-story-cost__what">Ground transport</dt><dd class="ts-story-cost__name"></dd><dd class="ts-story-cost__amount" data-kind="unknown">not in my log yet</dd></div><div class="ts-story-cost" data-was-here-cost="Flight in"><dt class="ts-story-cost__what">Flight in</dt><dd class="ts-story-cost__name"></dd><dd class="ts-story-cost__amount" data-kind="none">n/a</dd></div></dl><a href="/my-trip/old-quay-2027-02" class="ts-story-card__post" data-was-here-post-link="true">Read the post →</a></div></div></article>';
