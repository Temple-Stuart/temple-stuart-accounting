/**
 * BLOG-LIVE-01c (Alex, 2026-12-06) — on a home card's line, the word comes first.
 *
 * A live stop's card line (src/lib/tripPostWords.ts liveStopCostRows) reads its word — Budget · Paid · Part paid — then JOIN and its
 * name: "Paid · Harbor Hostel". With no name it is the word alone, and when the line holds no amount it is the name alone (or nothing),
 * NOT_IN_LOG saying the rest — both as they were. Why: the card's name cell cuts a long line from its end, so a word standing last was
 * the first thing lost; the stop's page already opens each figure's note with its word (src/lib/liveStopWords.ts saidNote), and the
 * card now reads in the page's order. Only the order of the two parts moved: no CSS, no view, no other word, no card fact.
 *
 * Driven through the shared fixture (liveStopFixture.ts) — the sheet the Time sheet's own answer function builds over a stand-in client —
 * and the front door's section rendered with renderToStaticMarkup; sources read with comments stripped. No database, no request, no
 * clock. Made-up everything: places, vendors, 2027 days and amounts.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments, rejoin } from '../sourceText';
import type { LiveStopsAnswer } from '../liveStops';
import { liveStopCardsOf, type LiveStopCard } from '../liveStopCards';
import { NOT_IN_LOG, STOP_COST_LABELS, liveStopCostRows } from '../tripPostWords';
import { TILE_LABELS } from '../tripPostPageWords';
import { JOIN, LIVE_BUDGET_LABEL, LIVE_FIGURE_SAID_WORDS } from '../wasHereWords';
import { liveTileWords } from '../liveStopWords';
import { WasHereView } from '@/components/landing/WasHereSection';
import { DURING, FLIGHT, FROM, PASS, SHUTTLE, STAY, THREE_DAYS, TO, TRIP, dayPlans, liveOf, onlyStop, recordedDay, type Plan } from './liveStopFixture';

Object.assign(globalThis, { React });

const POST_WORDS = 'src/lib/tripPostWords.ts';
const whole = (file: string): string => rejoin(code(file), comments(file));
const only = <T,>(items: readonly T[], what: string): T => { assert.equal(items.length, 1, `one ${what}`); return items[0]; };

// ── THE MADE-UP STOPS: Port Lark, 2027-03-04 → 2027-03-13 ────────────────────────────────────────────────────────────────────────

/** A ferry: a ground row with hours, so it takes a record. */
const FERRY: Plan = { id: 'ferry', kind: 'Harbor Ferry', account: '9600', day: '2027-03-05', start: '07:00', minutes: 30, dollars: 12 };
/** Coming up: every line a budget. */
const COMING = liveOf(TRIP);
/** Being recorded, read on its third day: the flight in and the stay went with amounts, the ferry too, the shuttle not yet. */
const RECORDED = liveOf([
  { ...FLIGHT, record: { outcome: 'done', cents: 41275 } }, { ...STAY, record: { outcome: 'done', cents: 34110 } }, { ...FERRY, record: { outcome: 'done', cents: 990 } },
  SHUTTLE, PASS, ...recordedDay('2027-03-04'), ...dayPlans('2027-03-05'), ...dayPlans('2027-03-06'),
], DURING);
/** The flight in, the stay and the shuttle with no budget and no record: no amounts. */
const NO_AMOUNT = liveOf([{ ...FLIGHT, dollars: null }, { ...STAY, dollars: null }, { ...SHUTTLE, dollars: null }, ...THREE_DAYS.flatMap(dayPlans)]);
/** A stay that names no vendor, and a flight in that names none and went with an amount. */
const NAMELESS = liveOf([
  { id: 'stay', kind: 'Harbor Hostel', account: '9200', day: FROM, start: '15:00', minutes: null, dollars: 360, covers: [FROM, TO] },
  { ...FLIGHT, vendor: undefined, record: { outcome: 'done', cents: 39900 } },
], DURING);

const cardOf = (answer: LiveStopsAnswer): LiveStopCard => only(liveStopCardsOf(answer.stops, {}), 'card');

/** What each of a card's lines is built from — its label, its word, its name, its cents — in the lines' order, from the card's own facts. */
const sourcesOf = (card: LiveStopCard) => [
  { what: STOP_COST_LABELS.stay, said: card.staySaid, name: card.stayName, cents: card.stayCents },
  ...(card.groundSaid === null ? [] : [{ what: STOP_COST_LABELS.moto, said: card.groundSaid, name: null, cents: card.groundCents }]),
  ...(card.flightSaid === null ? [] : [{ what: STOP_COST_LABELS.flightIn, said: card.flightSaid, name: card.flightName, cents: card.flightCents }]),
  { what: LIVE_BUDGET_LABEL, said: null, name: null, cents: card.budgetCents },
];

// ── W · THE WORD FIRST ────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('W1 on every card line with a word and an amount, the detail is the word, JOIN and the name — the word alone with no name; with no amount, the name alone or nothing — over four made-up stops', async () => {
  const expected: [Promise<LiveStopsAnswer>, string[]][] = [
    [COMING, [`Budget${JOIN}Harbor Hostel`, 'Budget', `Budget${JOIN}Lowland Air`, '']],
    [RECORDED, [`Paid${JOIN}Harbor Hostel`, 'Part paid', `Paid${JOIN}Lowland Air`, '']],
    [NO_AMOUNT, ['Harbor Hostel', '', 'Lowland Air', '']],
    [NAMELESS, ['Budget', 'Paid', '']],
  ];
  let worded = 0;
  for (const [answer, details] of expected) {
    const card = cardOf(await answer);
    const lines = liveStopCostRows(card);
    assert.deepEqual(lines.map((line) => line.detail), details, 'the details, line by line');
    const sources = sourcesOf(card);
    assert.deepEqual(lines.map((line) => line.what), sources.map((source) => source.what), 'Stay, Ground transport, Flight in, the stop’s Budget — as they were');
    lines.forEach((line, i) => {
      const { said, name, cents } = sources[i];
      if (cents === null) {
        assert.deepEqual([line.detail, line.amount], [name === null ? '' : name, NOT_IN_LOG], `${line.what}: no amount — the name alone, or nothing`);
      } else if (said === null) {
        assert.equal(line.detail, '', 'the stop’s Budget line names nothing and says no word');
      } else {
        const word = LIVE_FIGURE_SAID_WORDS[said];
        assert.ok(line.detail.startsWith(word), `${line.what}: "${line.detail}" starts with its word, "${word}"`);
        assert.equal(line.detail, name === null ? word : `${word}${JOIN}${name}`, `${line.what}: the word, then JOIN and the name`);
        worded += 1;
      }
    });
  }
  assert.equal(worded, 8, 'eight lines with a word and an amount were read: three coming up, three being recorded, two with no name');
});

test('W2 the front door draws the same order: each name cell, and its title, shows the word, then JOIN and the name — the word alone with no name, the name alone with no amount', async () => {
  const cellsOf = async (answer: Promise<LiveStopsAnswer>): Promise<(string | undefined)[][]> => {
    const home = renderToStaticMarkup(React.createElement(WasHereView, { rows: [], costs: [], today: DURING, live: { read: true, cards: liveStopCardsOf((await answer).stops, {}) } }));
    const at = home.indexOf('data-was-here="port-lark-2027-03" data-was-here-live="true"');
    assert.ok(at > 0, 'the live card');
    const article = home.slice(at, home.indexOf('</article>', at));
    return [...article.matchAll(/<dd class="ts-story-cost__name"(?: title="([^"]*)")?>([^<]*)<\/dd>/g)].map((m) => [m[1], m[2]]);
  };
  assert.deepEqual(await cellsOf(RECORDED), [
    ['Paid · Harbor Hostel', 'Paid · Harbor Hostel'], ['Part paid', 'Part paid'], ['Paid · Lowland Air', 'Paid · Lowland Air'], [undefined, ''],
  ]);
  assert.deepEqual(await cellsOf(COMING), [
    ['Budget · Harbor Hostel', 'Budget · Harbor Hostel'], ['Budget', 'Budget'], ['Budget · Lowland Air', 'Budget · Lowland Air'], [undefined, ''],
  ]);
  assert.deepEqual(await cellsOf(NO_AMOUNT), [['Harbor Hostel', 'Harbor Hostel'], [undefined, ''], ['Lowland Air', 'Lowland Air'], [undefined, '']]);
  assert.deepEqual(await cellsOf(NAMELESS), [['Budget', 'Budget'], ['Paid', 'Paid'], [undefined, '']]);
});

test('W3 the card reads in the page’s order: the flight in’s line is the page’s flight note, word for word; the stay’s and ground transport’s lines open with the word their page notes open with', async () => {
  for (const answer of [await COMING, await RECORDED]) {
    const stop = onlyStop(answer);
    const lines = liveStopCostRows(cardOf(answer));
    const tiles = liveTileWords(stop);
    const line = (what: string) => only(lines.filter((l) => l.what === what), what);
    const note = (label: string): string => { const tile = only(tiles.filter((t) => t.label === label), label); assert.ok(tile.note !== null, `${label}: a note`); return tile.note; };
    assert.equal(line(STOP_COST_LABELS.flightIn).detail, note(TILE_LABELS.flight), 'the flight in: the card’s line is the page’s note');
    for (const [what, label] of [[STOP_COST_LABELS.stay, TILE_LABELS.stay], [STOP_COST_LABELS.moto, TILE_LABELS.moto]] as const) {
      const first = line(what).detail.split(JOIN)[0];
      assert.ok(Object.values(LIVE_FIGURE_SAID_WORDS).includes(first), `${what}: its line opens with a word`);
      assert.ok(note(label).startsWith(`${first}${JOIN}`), `${what}: the page’s note opens with the same word`);
    }
  }
});

test('W4 only the order moved: the builder puts the word, then the name, on its one line; its doc says the word comes first; the line with no amount is as it was; the file keeps its 182 lines', () => {
  const lines = code(POST_WORDS).split('\n');
  assert.equal(lines.length - 1, 182, 'tripPostWords.ts: 182 lines — no line moved');
  assert.equal(lines[177], "    : { what, detail: [said === null ? null : LIVE_FIGURE_SAID_WORDS[said], name].filter((part): part is string => part !== null).join(JOIN), amount: functionalMoneyWords(cents), kind: 'paid' });", ':178 — the word, then the name');
  assert.equal(lines[176], "    ? { what, detail: name === null ? '' : name, amount: NOT_IN_LOG, kind: 'unknown' }", ':177 — no amount: the name alone, as it was');
  assert.ok(whole(POST_WORDS).split('\n')[168].startsWith(' * word (LIVE_FIGURE_SAID_WORDS) first, then JOIN and its name — BLOG-LIVE-01c (2026-12-06): the word first,'), ':169 — the doc says the word comes first, dated');
});
