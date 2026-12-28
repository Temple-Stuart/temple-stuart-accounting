/**
 * HOME-LIVE-03 (Alex, 2026-12-09) — Our Story's cards: three lines, not a breakdown.
 *
 * THE CARD (src/lib/liveStopCards.ts liveStopCardsOf): eight facts — id, number, place, from, to, state, costs, image — its costs
 * three lines, each its rows' budgets summed and what they paid summed, null when no row of the line holds one (never 0): the stay
 * (the stop's own stay row), ground transport (every ground transport row, in the stop's order) and the flight in (the FIRST flight
 * row — the trip page's own, src/lib/liveStops.ts fourOf). A row of any other role is on no line. No category, no type, no vendor.
 * THE WORDS (src/lib/tripPostWords.ts liveStopCostRows): exactly three lines, in STOP_COST_LABELS' order — Stay, Ground transport,
 * Flight in — each its budget and its actual by the one money formatter, or NO_AMOUNT_MARK when its cents are null; no whole stop's line.
 * THE DRAWN CARD (src/components/landing/WasHereSection.tsx LiveCosts): the hidden head row, then the three, each <dt> its label alone.
 * THE LOOK (src/app/globals.css): the type's rule (.ts-story-cost__sub) went, its line a dated note; the header's note re-said in place.
 *
 * Made-up everything: places, days, rows, types, vendors and amounts, typed here. The views rendered with renderToStaticMarkup;
 * sources read with comments stripped where code is meant, and whole (code and comments rejoined) where a line is held in place.
 * No database, no request, no clock.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments, rejoin } from '../sourceText';
import { liveStopCardsOf, type LiveStopCardSource } from '../liveStopCards';
import { STOP_COST_LABELS, liveStopCostRows } from '../tripPostWords';
import { LIVE_COST_HEADS, LIVE_WHOLE_STOP_LABEL, NO_AMOUNT_MARK } from '../wasHereWords';
import { WasHereView } from '@/components/landing/WasHereSection';

Object.assign(globalThis, { React });

const CARDS = 'src/lib/liveStopCards.ts';
const POST_WORDS = 'src/lib/tripPostWords.ts';
const LOG_WORDS = 'src/lib/wasHereWords.ts';
const SECTION = 'src/components/landing/WasHereSection.tsx';
const GLOBALS = 'src/app/globals.css';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
/** A source file's lines, whole — its code and its comments put back together. */
const linesOf = (file: string): string[] => rejoin(code(file), comments(file)).split('\n');

// ── THE MADE-UP STOPS ───────────────────────────────────────────────────────────────────────────────────────────────────────────

/** A made-up cost row of a stop, as the reader hands one over: its role; of its row a category, a type and a vendor — none of which a card may carry — and its budget; then what it paid. */
const row = (role: string, kind: string, budgetCents: number | null, paidCents: number | null) => ({ role, row: { category: `Made-up ${role}`, kind, vendor: `${kind} Company`, budgetCents }, paidCents });
/** Kelp Bay's rows, in the stop's order: the first flight, paid; the stay, paid; a ground row, paid; a row of another role, paid; a ground row with nothing paid; a second flight, paid. */
const KELP_ROWS = [row('flight', 'Dawn Hop', 31000, 29900), row('stay', 'Salt Loft', 48000, 45125), row('ground', 'Pier Tram', 2400, 2650), row('other', 'Reef Dive', 7500, 7500), row('ground', 'Cliff Bus', 1800, null), row('flight', 'Dusk Hop', 8800, 9100)];
const KELP_BAY: LiveStopCardSource = { id: 'kelp-bay-2027-05', number: 1, place: { city: 'Kelp Bay', region: 'Tide Coast', country: 'Westmere' }, from: '2027-05-02', to: '2027-05-09', state: 'now', costs: KELP_ROWS };
/** Reed Point: a stay with a budget and nothing paid — no ground row, no flight. */
const REED_POINT: LiveStopCardSource = { id: 'reed-point-2027-05', number: 2, place: { city: 'Reed Point', region: null, country: null }, from: '2027-05-09', to: '2027-05-14', state: 'next', costs: [row('stay', 'Reed Hut', 52000, null)] };
/** Reed Point, its stay with these rows after it. */
const reedWith = (...more: ReturnType<typeof row>[]): LiveStopCardSource => ({ ...REED_POINT, costs: [row('stay', 'Reed Hut', 52000, null), ...more] });
const NONE = { budgetCents: null, actualCents: null };

// ── C · THE CARD ────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('C1 a card’s costs are three lines — the stay its own row’s budget and what it paid; ground transport its two rows’ budgets summed and the one paid; the flight in the FIRST flight row’s alone; the other role’s row on none — and a card’s keys are exactly id, number, place, from, to, state, costs, image', () => {
  const [card] = liveStopCardsOf([KELP_BAY], {});
  assert.deepEqual(Object.keys(card), ['id', 'number', 'place', 'from', 'to', 'state', 'costs', 'image'], 'the eight, in order — no budget and no spent of the stop');
  assert.deepEqual(Object.keys(card.costs), ['stay', 'ground', 'flightIn'], 'three lines, in order');
  for (const line of Object.values(card.costs)) assert.deepEqual(Object.keys(line), ['budgetCents', 'actualCents'], 'each line its two, in order');
  assert.deepEqual(card.costs.stay, { budgetCents: 48000, actualCents: 45125 }, 'the stay: its own row’s budget and what it paid');
  assert.deepEqual(card.costs.ground, { budgetCents: 2400 + 1800, actualCents: 2650 }, 'ground transport: both rows’ budgets summed, and what the one that paid paid');
  assert.deepEqual(card.costs.flightIn, { budgetCents: 31000, actualCents: 29900 }, 'the flight in: the first flight row alone — the second flight on no line');
  const [withoutOther] = liveStopCardsOf([{ ...KELP_BAY, costs: KELP_ROWS.filter((cost) => cost.role !== 'other') }], {});
  assert.deepEqual(withoutOther.costs, card.costs, 'the row of another role changes no line');
  const wire = JSON.stringify(card);
  for (const cost of KELP_ROWS) for (const word of [cost.row.category, cost.row.kind, cost.row.vendor]) assert.ok(!wire.includes(word), `"${word}" is not on the card`);
  assert.deepEqual([card.id, card.number, card.place, card.from, card.to, card.state, card.image], ['kelp-bay-2027-05', 1, { city: 'Kelp Bay', region: 'Tide Coast', country: 'Westmere' }, '2027-05-02', '2027-05-09', 'now', null], 'its other facts, as they were');
  assert.notEqual(card.costs.stay, card.costs.ground, 'each line a new object');
});

test('C2 no ground row and no flight row: ground transport and the flight in each null and null; a ground row with no budget beside one with: the one; nothing paid: null, never 0 — and the first flight row stands even with no budget; a $0 budget is an amount', () => {
  const [bare] = liveStopCardsOf([REED_POINT], {});
  assert.deepEqual(bare.costs, { stay: { budgetCents: 52000, actualCents: null }, ground: NONE, flightIn: NONE }, 'no ground row, no flight row: null and null — and the stay, nothing paid, null');
  const [oneBudget] = liveStopCardsOf([reedWith(row('ground', 'Ferry Hop', null, null), row('ground', 'Marsh Cart', 1500, null))], {});
  assert.deepEqual(oneBudget.costs.ground, { budgetCents: 1500, actualCents: null }, 'a ground row with no budget beside one with: the one; neither paid: null, never 0');
  const [noBudget] = liveStopCardsOf([reedWith(row('ground', 'Ferry Hop', null, null), row('ground', 'Marsh Cart', null, null))], {});
  assert.deepEqual(noBudget.costs.ground, NONE, 'ground rows that hold no amount: null and null, never 0');
  const [paidNoBudget] = liveStopCardsOf([reedWith(row('ground', 'Ferry Hop', null, 1250))], {});
  assert.deepEqual(paidNoBudget.costs.ground, { budgetCents: null, actualCents: 1250 }, 'paid with no budget: its paid, and no budget');
  const [firstBare] = liveStopCardsOf([reedWith(row('flight', 'Dawn Hop', null, null), row('flight', 'Dusk Hop', 8800, null))], {});
  assert.deepEqual(firstBare.costs.flightIn, NONE, 'the first flight row, even with no budget — the second is on no line');
  const [zero] = liveStopCardsOf([reedWith(row('ground', 'Marsh Cart', 0, 0))], {});
  assert.deepEqual(zero.costs.ground, { budgetCents: 0, actualCents: 0 }, 'a $0 budget and a $0 paid are amounts');
});

// ── W · THE WORDS ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('W1 the words: exactly three lines, in STOP_COST_LABELS’ order — Stay, Ground transport, Flight in — each its label and its two amounts, by the one formatter, or the mark when its cents are null; no whole stop’s line', () => {
  assert.deepEqual(STOP_COST_LABELS, { stay: 'Stay', moto: 'Ground transport', flightIn: 'Flight in' });
  const money = (text: string) => ({ text, none: false });
  const mark = { text: NO_AMOUNT_MARK, none: true };
  const [kelp, reed] = liveStopCardsOf([KELP_BAY, REED_POINT], {});
  assert.deepEqual(liveStopCostRows(kelp), [
    { what: STOP_COST_LABELS.stay, budget: money('$480.00'), actual: money('$451.25') },
    { what: STOP_COST_LABELS.moto, budget: money('$42.00'), actual: money('$26.50') },
    { what: STOP_COST_LABELS.flightIn, budget: money('$310.00'), actual: money('$299.00') },
  ]);
  assert.deepEqual(liveStopCostRows(reed), [
    { what: STOP_COST_LABELS.stay, budget: money('$520.00'), actual: mark },
    { what: STOP_COST_LABELS.moto, budget: mark, actual: mark },
    { what: STOP_COST_LABELS.flightIn, budget: mark, actual: mark },
  ], 'no amount: the mark, never $0');
  assert.deepEqual(liveStopCostRows({ costs: { stay: { budgetCents: 0, actualCents: 0 }, ground: NONE, flightIn: NONE } })[0], { what: STOP_COST_LABELS.stay, budget: money('$0.00'), actual: money('$0.00') }, 'a $0 amount is an amount: none comes from the cents, never from the words');
  for (const lines of [liveStopCostRows(kelp), liveStopCostRows(reed)]) {
    assert.deepEqual(lines.map((line) => Object.keys(line)), [['what', 'budget', 'actual'], ['what', 'budget', 'actual'], ['what', 'budget', 'actual']], 'three lines, each its label and its two amounts — no name');
    assert.ok(lines.every((line) => line.what !== LIVE_WHOLE_STOP_LABEL), 'no whole stop’s line');
  }
});

// ── V · THE DRAWN CARD ──────────────────────────────────────────────────────────────────────────────────────────────────────────

test('V1 the drawn card: WasHereView over two made-up cards — each card’s list holds its hidden head row and its three lines, each <dt> its label alone, each amount naming its column; no type under a label (no ts-story-cost__sub) and no whole stop’s line', () => {
  const html = renderToStaticMarkup(React.createElement(WasHereView, { today: '2027-05-04', live: { read: true, cards: liveStopCardsOf([KELP_BAY, REED_POINT], {}) } }));
  const listOf = (id: string): string => {
    const at = html.indexOf(`data-was-here="${id}" data-was-here-live="true"`);
    assert.ok(at > 0, `the live card ${id}`);
    const article = html.slice(at, html.indexOf('</article>', at));
    return article.slice(article.indexOf('<dl '), article.indexOf('</dl>') + 5);
  };
  const head = `<div class="ts-story-cost ts-story-cost--two ts-story-cost--head" aria-hidden="true"><dt class="ts-story-cost__what"></dt><dd class="ts-story-cost__col">${LIVE_COST_HEADS.budget}</dd><dd class="ts-story-cost__col">${LIVE_COST_HEADS.actual}</dd></div>`;
  const dd = (column: string, ink: string, text: string): string => `<dd class="ts-story-cost__amount ${text === NO_AMOUNT_MARK ? 'ts-story-cost__none' : ink}" aria-label="${column} ${text}">${text}</dd>`;
  const line = (what: string, budget: string, actual: string): string => `<div class="ts-story-cost ts-story-cost--two" data-was-here-cost="${what}"><dt class="ts-story-cost__what">${what}</dt>${dd(LIVE_COST_HEADS.budget, 'ts-story-cost__budget', budget)}${dd(LIVE_COST_HEADS.actual, 'ts-story-cost__actual', actual)}</div>`;
  assert.equal(listOf('kelp-bay-2027-05'), ['<dl class="ts-story-costs" data-was-here-costs="kelp-bay-2027-05">', head, line('Stay', '$480.00', '$451.25'), line('Ground transport', '$42.00', '$26.50'), line('Flight in', '$310.00', '$299.00'), '</dl>'].join(''), 'Kelp Bay’s list, whole');
  assert.equal(listOf('reed-point-2027-05'), ['<dl class="ts-story-costs" data-was-here-costs="reed-point-2027-05">', head, line('Stay', '$520.00', NO_AMOUNT_MARK), line('Ground transport', NO_AMOUNT_MARK, NO_AMOUNT_MARK), line('Flight in', NO_AMOUNT_MARK, NO_AMOUNT_MARK), '</dl>'].join(''), 'Reed Point’s list, whole: the mark where there is no amount');
  for (const id of ['kelp-bay-2027-05', 'reed-point-2027-05']) assert.deepEqual([...listOf(id).matchAll(/<dt class="ts-story-cost__what">([^<]*)<\/dt>/g)].map((m) => m[1]), ['', STOP_COST_LABELS.stay, STOP_COST_LABELS.moto, STOP_COST_LABELS.flightIn], `${id}: the head’s empty label, then each line’s label alone`);
  assert.equal(count(html, '<div class="ts-story-cost ts-story-cost--two" data-was-here-cost='), 6, 'three lines a card, two cards — nothing else');
  assert.ok(!html.includes('ts-story-cost__sub'), 'no type under any label');
  assert.ok(!html.includes(LIVE_WHOLE_STOP_LABEL), 'no whole stop’s line');
});

// ── S · BY SOURCE ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('S1 by source, in place: globals.css :535 a dated note where the type’s rule stood and :445–:446 the card’s note re-said, no rule naming .ts-story-cost__sub; WasHereSection.tsx :146 a dated note where costSub stood and :212 the label alone; both files’ lengths unchanged; tripPostWords.ts :38 imports no LIVE_WHOLE_STOP_LABEL, which liveStopWords.ts still imports (BLOG-01, 2026-12-20: “which liveStopWords.ts :425 still reads” until then — a file this step never changed, its line no longer pinned); the card’s leaf reads no costOf, no cost of four and no spent (PLANS-CASTLE-01, 2026-12-28: globals.css is 2327 lines long — 131 more, the rules of the home page’s Financial Software section, every one of them below :1627; 2196 until then)', () => {
  const css = linesOf(GLOBALS);
  assert.equal(css.length - 1, 2327, 'globals.css: 2196 lines, as main — no line moved (PLANS-CASTLE-01, 2026-12-28: 2327 lines — 131 more, the rules of the home page’s Financial Software section, every one of them below :1627, so no line this step wrote moved; 2196 until then)');
  assert.ok(css[534].startsWith('/* HOME-LIVE-03 (2026-12-09): the .ts-story-cost__sub rule stood here') && css[534].endsWith(' */'), ':535: a dated note in the rule’s line');
  assert.equal(css[533], '.ts-story-cost--two .ts-story-cost__none { font-weight: 500; color: var(--ts-fs-ink-muted); }', ':534: the seventh difference’s last rule, as it was');
  assert.ok(css[444].includes("HOME-LIVE-03 (2026-12-09): a live stop's card lists its three lines, Stay, Ground transport and") && css[445].startsWith('        Flight in — each booking by its category and its type under it until then — then two columns, Budget and Actual'), ':445–:446: the card’s note, re-said in place');
  assert.ok(!css[444].includes('.ts-story-cost__sub') && !css[445].includes('.ts-story-cost__sub'), 'and naming no class of the type');
  assert.equal(count(code(GLOBALS), '.ts-story-cost__sub'), 0, 'no rule names .ts-story-cost__sub');
  const section = linesOf(SECTION);
  assert.equal(section.length - 1, 370, 'WasHereSection.tsx: 370 lines, as main — no line moved');
  assert.ok(section[145].startsWith("  // HOME-LIVE-03 (2026-12-09): costSub, 'ts-story-cost__sub'"), ':146: a dated note where costSub stood');
  assert.equal(section[211], '          <dt className={TRIP.costLabel}>{row.what}</dt>', ':212: the label alone');
  assert.doesNotMatch(code(SECTION), /costSub|ts-story-cost__sub|row\.name/, 'no code names the type’s class, its key or a line’s name');
  assert.match(code(POST_WORDS).split('\n')[37], /^import \{ NO_AMOUNT_MARK, stayWords, stopWords, tripOrder \} from '\.\/wasHereWords'; *$/, 'tripPostWords.ts :38: the mark and three words — no whole stop’s label');
  assert.equal(count(code(POST_WORDS), 'LIVE_WHOLE_STOP_LABEL'), 0, 'tripPostWords.ts names it nowhere');
  // BLOG-01 (2026-12-20): liveStopWords.ts :425 by its line, reading the whole stop's label — a file HOME-LIVE-03 never changed, so removed, not re-pointed (PINS-01)
  // STOPPAGE-01 (2026-12-21): liveStopWords.ts :35 by its line — LIVE_FIGURE_SAID_WORDS left it; a line HOME-LIVE-03 never changed, so removed, not re-pointed (PINS-01), with `live` and LIVE_WORDS, read there alone
  assert.equal(count(code(LOG_WORDS), "export const LIVE_WHOLE_STOP_LABEL = 'Whole stop';"), 1, 'the word stays in the trip log’s words leaf');
  assert.doesNotMatch(code(CARDS), /\bcostOf\b|LiveStopCardCost|spentCents|\bcategory\b|\bkind\b/, 'the card’s leaf: no costOf, no cost of four, no spent, no category and no type read');
});
