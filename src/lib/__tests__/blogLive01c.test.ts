/**
 * BLOG-LIVE-01c (Alex, 2026-12-06) — on a home card's line, the word comes first.
 *
 * HOME-LIVE-02 (Alex, 2026-12-06): a card line carries no word now. Each of a live stop's card lines (src/lib/tripPostWords.ts
 * liveStopCostRows) is one of its cost rows by its category and its type, its budget beside its actual, the whole stop's last; a line
 * with no amount draws the mark. These four tests, whose subject was the word on a card line, now hold that no card line carries one —
 * and that the stop's page keeps its words. Until then a line read its word — Budget · Paid · Part paid — then JOIN and its name
 * ("Paid · Harbor Hostel"): the word first, because the card's name cell cut a long line from its end, and the stop's page already
 * opens each figure's note with its word (src/lib/liveStopWords.ts saidNote).
 *
 * Driven through the shared fixture (liveStopFixture.ts) — the sheet the Time sheet's own answer function builds over a stand-in client —
 * and the front door's section rendered with renderToStaticMarkup; sources read with comments stripped. No database, no request, no
 * clock. Made-up everything: places, vendors, categories, types, 2027 days and amounts.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code } from '../sourceText';
import type { LiveStopsAnswer } from '../liveStops';
import { liveStopCardsOf, type LiveStopCard } from '../liveStopCards';
import { liveStopCostRows } from '../tripPostWords';
import { TILE_LABELS } from '../tripPostPageWords';
import { JOIN, LIVE_FIGURE_SAID_WORDS, LIVE_WHOLE_STOP_LABEL } from '../wasHereWords';
import { LIVE_TILE_LABELS, liveTileWords } from '../liveStopWords'; // MYTIME-01 (2026-12-08): and the live page's own four labels
import { WasHereView } from '@/components/landing/WasHereSection';
import { DURING, FLIGHT, FROM, PASS, SHUTTLE, STAY, THREE_DAYS, TO, TRIP, dayPlans, liveOf, onlyStop, recordedDay, type Plan } from './liveStopFixture';

Object.assign(globalThis, { React });

const POST_WORDS = 'src/lib/tripPostWords.ts';
const only = <T,>(items: readonly T[], what: string): T => { assert.equal(items.length, 1, `one ${what}`); return items[0]; };
/** The three said words — Budget · Paid · Part paid. */
const SAID = Object.values(LIVE_FIGURE_SAID_WORDS);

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
const FOUR = [COMING, RECORDED, NO_AMOUNT, NAMELESS];

const cardOf = (answer: LiveStopsAnswer): LiveStopCard => only(liveStopCardsOf(answer.stops, {}), 'card');

// ── W · NO WORD ON A CARD LINE ────────────────────────────────────────────────────────────────────────────────────────────────────

test('W1 no card line carries a word: over four made-up stops — coming up, being recorded, with no amounts, with no vendor — each line is a cost row’s category and its type, the whole stop’s last, and no part of any line is or holds a said word or JOIN (HOME-LIVE-02, 2026-12-06 — the word, then JOIN and the name, until then)', async () => {
  let parts = 0;
  for (const answer of FOUR) {
    const stop = onlyStop(await answer);
    const lines = liveStopCostRows(cardOf(await answer));
    assert.deepEqual(lines.map((line) => [line.what, line.name]), [...stop.costs.map((cost) => [cost.row.category, cost.row.kind]), [LIVE_WHOLE_STOP_LABEL, '']], 'each cost row’s category and its type, then the whole stop’s');
    for (const line of lines) for (const part of [line.what, line.name, line.budget.text, line.actual.text]) {
      for (const word of SAID) assert.ok(!part.includes(word), `"${part}" holds no "${word}"`);
      assert.ok(!part.includes(JOIN), `"${part}" holds no JOIN`);
      parts += 1;
    }
  }
  assert.equal(parts, 72, 'eighteen lines, four parts each, were read: five coming up, six being recorded, four with no amounts, three with no vendor');
});

test('W2 the front door draws no word on a live card: its list holds no name cell, no JOIN, no "Paid" and no "Part paid"; its subs are the types, in the stop’s order; "Budget" stands only as the head’s column word — the hidden head row and each budget cell’s label (HOME-LIVE-02, 2026-12-06 — each name cell, and its title, the word, then JOIN and the name, until then)', async () => {
  for (const answer of FOUR) {
    const home = renderToStaticMarkup(React.createElement(WasHereView, { today: DURING, live: { read: true, cards: liveStopCardsOf((await answer).stops, {}) } })); // PASTLIVE-01 (2026-12-08): the view takes { today, live } alone — `rows: [], costs: []`, no typed stop, handed beside them until then
    const at = home.indexOf('data-was-here="port-lark-2027-03" data-was-here-live="true"');
    assert.ok(at > 0, 'the live card');
    const article = home.slice(at, home.indexOf('</article>', at));
    const list = article.slice(article.indexOf('<dl '), article.indexOf('</dl>') + 5);
    assert.ok(list.startsWith('<dl class="ts-story-costs"') && list.endsWith('</dl>'), 'the card’s list');
    assert.ok(!list.includes('ts-story-cost__name'), 'no name cell');
    assert.ok(!list.includes(JOIN), 'no JOIN');
    for (const word of [LIVE_FIGURE_SAID_WORDS.paid, LIVE_FIGURE_SAID_WORDS.part]) assert.ok(!list.includes(word), `no "${word}"`);
    assert.deepEqual([...list.matchAll(/<span class="ts-story-cost__sub">([^<]*)<\/span>/g)].map((m) => m[1]), onlyStop(await answer).costs.map((cost) => cost.row.kind), 'the subs: the types, in the stop’s order');
    const head = only([...list.matchAll(/<div class="[^"]*ts-story-cost--head" aria-hidden="true">[\s\S]*?<\/div>/g)].map((m) => m[0]), 'head row');
    const rest = list.replace(head, '').split(`aria-label="${LIVE_FIGURE_SAID_WORDS.budget} `).join('');
    assert.ok(head.includes(`>${LIVE_FIGURE_SAID_WORDS.budget}</dd>`), 'the head row’s column word');
    assert.ok(!rest.includes(LIVE_FIGURE_SAID_WORDS.budget), '"Budget" nowhere else');
  }
});

test('W3 the stop’s page keeps its words, and the card carries none: each figure’s note still opens with its word — the flight in’s is the word, JOIN and its vendor — while no card line holds a said word or the flight in’s vendor (HOME-LIVE-02, 2026-12-06 — the card’s lines read in the page’s order, word first, until then)', async () => {
  for (const answer of [await COMING, await RECORDED]) {
    const stop = onlyStop(answer);
    const tiles = liveTileWords(stop);
    const note = (label: string): string => { const tile = only(tiles.filter((t) => t.label === label), label); assert.ok(tile.note !== null, `${label}: a note`); return tile.note; };
    const vendor = stop.four.flight.vendor;
    assert.ok(vendor !== null, 'the made-up flight in names its vendor');
    assert.equal(note(TILE_LABELS.flight), `${LIVE_FIGURE_SAID_WORDS[stop.four.flight.said]}${JOIN}${vendor}`, 'the page’s flight in: the word, JOIN and its vendor, as it was');
    for (const label of [LIVE_TILE_LABELS.stay, LIVE_TILE_LABELS.ground]) assert.ok(SAID.includes(note(label).split(JOIN)[0]), `the page’s ${label}: its note opens with its word, as it was`); // MYTIME-01 (2026-12-08): the live page's own Stay and Ground transport — the typed pages' TILE_LABELS.stay and TILE_LABELS.moto until then
    for (const line of liveStopCostRows(cardOf(answer))) for (const part of [line.what, line.name, line.budget.text, line.actual.text]) {
      for (const word of SAID) assert.ok(!part.includes(word), `the card’s "${part}" holds no "${word}"`);
      assert.ok(!part.includes(vendor), `the card’s "${part}" holds no vendor`);
    }
  }
});

test('W4 the builder reads no word: tripPostWords.ts names neither the three words nor JOIN; its live lines are each cost’s category, type and two amounts, then the whole stop’s label, budget and spent; the file holds 184 lines (HOME-LIVE-02, 2026-12-06 — :178 put the word, then the name, in 182 lines, until then)', () => {
  const src = code(POST_WORDS);
  assert.equal(src.split('\n').length - 1, 184, 'tripPostWords.ts: 184 lines');
  assert.doesNotMatch(src, /LIVE_FIGURE_SAID_WORDS|\bJOIN\b/, 'neither the three words nor JOIN');
  const at = src.indexOf('export function liveStopCostRows(');
  assert.ok(at > 0, 'the builder');
  const body = src.slice(at, src.indexOf('\n}\n', at));
  assert.ok(body.includes('...card.costs.map((cost) => ({ what: cost.category, name: cost.type, budget: amount(cost.budgetCents), actual: amount(cost.actualCents) })),'), 'a cost: its category, its type and its two amounts');
  assert.ok(body.includes("{ what: LIVE_WHOLE_STOP_LABEL, name: '', budget: amount(card.budgetCents), actual: amount(card.spentCents) },"), 'the whole stop: its label, its budget and its spent');
});
