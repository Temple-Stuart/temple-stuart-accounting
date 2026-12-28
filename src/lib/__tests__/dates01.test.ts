/**
 * DATES-01 (2026-12-20): ONE DATES BAR ON HOME. The leaf (src/lib/home/homeDates.ts) holds the page's one date rule — moved
 * from compareCards.ts unchanged in substance — the quick picks and the query writer; the bar (src/components/home/HomeDatesBar.tsx)
 * draws From, the word between, To, the days they hold and the picks, and writes the address with the browser's own replace;
 * both Personal cards (src/components/home/HomeCompareCards.tsx) read its one pair and draw no date box; the home
 * (src/components/answers/AnswersClient.tsx) mounts it first, and the home month law names it first.
 *   D1 THE RULE · D2 THE PICKS · D3 THE BAR · D4 ONE TRUTH · D5 THE HOME.
 * Made-up everything: the todays (a day of a 31-day month, the 29th of February of a leap year, the 31st of December, all
 * between 2029 and 2032), the spans, the params kept beside the pair and every answer a stand-in reader gives — no day,
 * place, plan or amount of anyone's. React, for the bar and the cards, is a stand-in: state cells and effects, and nothing
 * drawn but what the views draw. Per PINS-01 it pins only this step's own files and the home month law's own lines.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
Object.assign(globalThis, { React }); // the views' JSX reads React as a global under tsx (monthCards01.test.ts's way)
import { code, comments, functionBody } from '../sourceText';
import * as ledgerLeaf from '../operations/ledger';
import { LEDGER_LOADING_WORDS } from '../operations/ledger';
import * as wasHere from '../wasHereWords';
import * as monthLeaf from '../home/monthCards';
import { NOTE_JOIN } from '../home/monthCards';
import * as compareLeaf from '../home/compareCards';
import { COMPARE_PLACES, compareCardNameOf, compareCardOf, type CompareIncome, type ComparePlace, type CompareRead } from '../home/compareCards';
import * as datesLeaf from '../home/homeDates';
import {
  CUSTOM_WORDS, FROM_AFTER_TO_WORDS, HOME_DATES_BETWEEN_WORD, HOME_DATES_NAME, HOME_DATE_BOX_NAMES, HOME_DATE_PARAMS, HOME_DATE_PICKS, HomeDatesError, NEXT_DAYS,
  homeDatePairOf, homeDatesOf, homePairWith, homePickOf, homePickSpanOf, homeSearchOf, notADayWords,
  type HomeDatePair, type HomeDatePick, type HomeDateSide, type HomeDates, type HomeDatesLit,
} from '../home/homeDates';
import * as monthCardsHost from '@/components/home/HomeMonthCards';
import { CompareCardsView, compareStateOf, type CompareCardView } from '@/components/home/HomeCompareCards';
import { HomeDatesBarView } from '@/components/home/HomeDatesBar';

const LEAF = 'src/lib/home/homeDates.ts';
const BAR = 'src/components/home/HomeDatesBar.tsx';
const CARDS_LEAF = 'src/lib/home/compareCards.ts';
const CARDS = 'src/components/home/HomeCompareCards.tsx';
const ANSWERS = 'src/components/answers/AnswersClient.tsx';
const LAW = 'scripts/assert-tool-registry.ts';

/** The made-up todays: a day of a 31-day month (the one most of this file reads), the 29th of February of a leap year, the 31st of December. */
const TODAY = '2031-01-17';
const LEAP_DAY = '2032-02-29';
const YEAR_END = '2030-12-31';
/** The four params each card held until DATES-01, here at dates of their own — they read nothing now. */
const OLD_FOUR = 'homeFrom=2031-03-01&homeTo=2031-03-31&travelFrom=2031-05-01&travelTo=2031-05-31';

const count = (text: string, piece: string): number => text.split(piece).length - 1;
const pairOf = (query: string): HomeDatePair => homeDatePairOf(new URLSearchParams(query));
const datesOf = (query: string, today: string = TODAY): HomeDates => homeDatesOf(pairOf(query), today);
/** What the rule says of dates it reads nothing from: the boxes as they hold them, no span, no days, the words. */
const refusedAs = (from: string, to: string, refusals: readonly string[]): HomeDates => ({ from, to, read: null, daysWords: null, refusals });

// ── THE STAND-INS ────────────────────────────────────────────────────────────

/** React's state and effects, stood in: cells and effects held across draws; a draw's effects run after it, and a state they set draws again. Every pass's output is kept. */
function standInReact() {
  const cells: unknown[] = [];
  const effects: Array<{ deps: readonly unknown[]; cleanup: (() => void) | null }> = [];
  const passes: unknown[] = [];
  let cell = 0;
  let effect = 0;
  let queued: Array<() => void> = [];
  let dirty = false;
  const useState = (init: unknown): [unknown, (next: unknown) => void] => {
    const at = cell;
    cell += 1;
    if (at === cells.length) cells.push(typeof init === 'function' ? (init as () => unknown)() : init);
    return [cells[at], (next: unknown): void => {
      assert.notEqual(typeof next, 'function', 'the stand-in holds values, not updaters');
      cells[at] = next;
      dirty = true;
    }];
  };
  const useEffect = (run: () => unknown, deps: readonly unknown[]): void => {
    const at = effect;
    effect += 1;
    const held = at < effects.length ? effects[at] : null;
    if (held !== null && held.deps.length === deps.length && held.deps.every((dep, i) => Object.is(dep, deps[i]))) return;
    queued.push(() => {
      if (held !== null && held.cleanup !== null) held.cleanup();
      const cleanup = run();
      effects[at] = { deps, cleanup: typeof cleanup === 'function' ? (cleanup as () => void) : null };
    });
  };
  const render = <T>(component: () => T): T => {
    for (let turn = 0; turn < 12; turn += 1) {
      cell = 0;
      effect = 0;
      dirty = false;
      const out = component();
      passes.push(out);
      const run = queued;
      queued = [];
      for (const effectRun of run) effectRun();
      if (!dirty) return out;
    }
    return assert.fail('the component did not settle');
  };
  return { useState, useEffect, render, passes };
}

/** A component's own code, run: transpiled as it stands, its imports handed in by name — a name it imports that is not handed in fails. */
function defaultOf<T>(file: string, modules: Readonly<Record<string, unknown>>, browser: unknown): { readonly component: () => T; readonly required: string[] } {
  const required: string[] = [];
  const hand = (name: string): unknown => {
    required.push(name);
    if (!Object.hasOwn(modules, name)) assert.fail(`${file} imports ${name}, and this test hands it no such thing`);
    return modules[name];
  };
  const js = ts.transpileModule(code(file), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React } }).outputText;
  const exported: { default?: () => T } = {};
  new Function('require', 'exports', 'React', 'window', js)(hand, exported, React, browser);
  return { component: exported.default ?? assert.fail(`${file} has a default export`), required };
}

/**
 * The browser, stood in: the address and its replace. Next's useSearchParams follows the browser's own replace, so the
 * address the components read moves with every replace; `move` stands for a replace made elsewhere on the page (the bar's).
 */
function browserAt(query: string, hash: string) {
  let address = query;
  const replaced: string[] = [];
  const location = { search: query === '' ? '' : `?${query}`, pathname: '/home', hash };
  const move = (next: string): void => {
    address = next;
    location.search = next === '' ? '' : `?${next}`;
  };
  const window = {
    location,
    history: { replaceState: (_state: unknown, _title: string, url: string): void => {
      replaced.push(url);
      const at = url.indexOf('?');
      const end = url.includes('#') ? url.indexOf('#') : url.length;
      move(at === -1 ? '' : url.slice(at + 1, end));
    } },
  };
  return { window, replaced, move, useSearchParams: (): URLSearchParams => new URLSearchParams(address) };
}

interface BarDrawn { readonly props: { readonly dates: HomeDates; readonly lit: HomeDatesLit | null; readonly custom: boolean; readonly onBox: (side: HomeDateSide, value: string) => void; readonly onPick: (pick: HomeDatePick) => void; readonly onCustom: () => void } } // DASH-03 (2026-12-27): re-pointed — the bar hands its view custom and onCustom too; dates, lit, onBox and onPick alone until then
/** The bar's own code over stand-ins: React's state and effects, the address, the browser's today. */
function barOver(query: string, hash = '') {
  const react = standInReact();
  const browser = browserAt(query, hash);
  const { component, required } = defaultOf<BarDrawn | null>(BAR, {
    react: { useState: react.useState, useEffect: react.useEffect },
    'next/navigation': { useSearchParams: browser.useSearchParams },
    '@/lib/home/homeDates': datesLeaf,
    '@/lib/home/monthCards': monthLeaf,
    '@/lib/localToday': { localToday: (): string => TODAY },
  }, browser.window);
  return { draw: () => react.render(component), passes: react.passes, replaced: browser.replaced, required };
}
const barProps = (drawn: BarDrawn | null): BarDrawn['props'] => (drawn ?? assert.fail('the bar drew nothing')).props;

interface CardsAsk { readonly reader: 'sheet' | 'income'; readonly from: string; readonly to: string; readonly answer: (read: unknown) => void }
interface CardsDrawn { readonly props: { readonly cards: readonly CompareCardView[] } }
/** The cards' own code over stand-ins: React's state and effects, the address, the browser's today and the two readers. */
function cardsOver(query: string) {
  const react = standInReact();
  const browser = browserAt(query, '');
  const asked: CardsAsk[] = [];
  const readerOf = (reader: 'sheet' | 'income') => (from: string, to: string): Promise<unknown> => new Promise((answer) => { asked.push({ reader, from, to, answer }); });
  const { component, required } = defaultOf<CardsDrawn | null>(CARDS, {
    react: { useState: react.useState, useEffect: react.useEffect },
    'next/navigation': { useSearchParams: browser.useSearchParams },
    '@/components/home/HomeMonthCards': monthCardsHost,
    '@/components/home/incomeReads': { readIncome: readerOf('income') },
    '@/components/workbench/operations/ledger/ledgerReads': { readLedger: readerOf('sheet') },
    '@/lib/home/compareCards': compareLeaf,
    '@/lib/home/homeDates': datesLeaf,
    '@/lib/localToday': { localToday: (): string => TODAY },
    '@/lib/operations/ledger': ledgerLeaf,
    '@/lib/wasHereWords': wasHere,
  }, browser.window);
  return { draw: () => react.render(component), move: browser.move, asked, replaced: browser.replaced, required };
}
const asks = (asked: readonly CardsAsk[]): string[] => asked.map((ask) => `${ask.reader} ${ask.from} → ${ask.to}`);
const cardsOf = (drawn: CardsDrawn | null): readonly CompareCardView[] => (drawn ?? assert.fail('the cards drew nothing')).props.cards;
const kindsOf = (drawn: CardsDrawn | null): string[] => cardsOf(drawn).map((card) => `${card.place}:${card.state.kind}`);
/** Every promise that is ready runs to its end. */
const settled = (): Promise<void> => new Promise((done) => { setImmediate(done); });
/** A made-up answer of each reader over a span: no row, no income line. */
const sheetOver = (from: string, to: string): CompareRead => ({ from, to, sheet: [] });
const incomeOver = (from: string, to: string): CompareIncome => ({ from, to, lines: [], total_cents: 0, unclassified: [] });

// ── D1 · THE RULE ────────────────────────────────────────────────────────────

test('D1 THE RULE — neither param: today’s month, its first day to its last; a side missing, or there and not a day, is named by its own param and nothing is read, no date filled in; From after To: said, nothing read; a today that is no day is refused by name', () => {
  // NEITHER PARAM: today's month — whatever today is.
  for (const [today, from, to, days] of [
    [TODAY, '2031-01-01', '2031-01-31', '31 days'],
    [LEAP_DAY, '2032-02-01', '2032-02-29', '29 days'],
    [YEAR_END, '2030-12-01', '2030-12-31', '31 days'],
    ['2029-04-01', '2029-04-01', '2029-04-30', '30 days'],
  ] as const) assert.deepEqual(datesOf('', today), { from, to, read: { from, to }, daysWords: days, refusals: [] }, today);
  // A SIDE MISSING: named by its param; the other side kept in its box; nothing read — never filled in from this month or from the other side.
  assert.deepEqual(datesOf('from=2031-01-05'), refusedAs('2031-01-05', '', ['?to= is not a day (YYYY-MM-DD)']));
  assert.deepEqual(datesOf('to=2031-01-20'), refusedAs('', '2031-01-20', ['?from= is not a day (YYYY-MM-DD)']));
  // A SIDE THAT IS NOT A DAY: named by its own param, whichever side it is; both, both — From first.
  for (const bad of ['', 'soon', '2031-02-30', '2031-13-01', '2031-1-5', '31-01-05', '2031-01-05T00:00']) {
    assert.deepEqual(datesOf(`from=${encodeURIComponent(bad)}&to=2031-01-20`), refusedAs('', '2031-01-20', [notADayWords(HOME_DATE_PARAMS.from)]), `from ${bad}`);
    assert.deepEqual(datesOf(`from=2031-01-05&to=${encodeURIComponent(bad)}`), refusedAs('2031-01-05', '', [notADayWords(HOME_DATE_PARAMS.to)]), `to ${bad}`);
  }
  assert.deepEqual(datesOf('from=soon&to=later'), refusedAs('', '', ['?from= is not a day (YYYY-MM-DD)', '?to= is not a day (YYYY-MM-DD)']));
  // FROM AFTER TO: said, and nothing read — a day apart or a year.
  assert.deepEqual(datesOf('from=2031-01-21&to=2031-01-20'), refusedAs('2031-01-21', '2031-01-20', [FROM_AFTER_TO_WORDS]));
  assert.deepEqual(datesOf('from=2032-01-01&to=2031-01-01'), refusedAs('2032-01-01', '2031-01-01', ['From is after To']));
  // DATES IN ORDER: read, both ends counted — From on To is one day.
  assert.deepEqual(datesOf('from=2031-01-20&to=2031-01-20'), { from: '2031-01-20', to: '2031-01-20', read: { from: '2031-01-20', to: '2031-01-20' }, daysWords: '1 day', refusals: [] });
  assert.deepEqual(datesOf('from=2031-01-05&to=2031-02-04'), { from: '2031-01-05', to: '2031-02-04', read: { from: '2031-01-05', to: '2031-02-04' }, daysWords: '31 days', refusals: [] });
  // THE ONE PAIR: ?from= and ?to=, and no other param.
  assert.deepEqual(HOME_DATE_PARAMS, { from: 'from', to: 'to' });
  // A TODAY THAT IS NO DAY: refused by name, never guessed.
  assert.throws(() => datesOf('', '2031-02-30'), (e: unknown) => e instanceof HomeDatesError && e.code === 'bad-today' && e.message === 'HOME DATES: today "2031-02-30" is not a day');
  // BY SOURCE: nothing filled in — no ?? in the rule, and its one || is the test that refuses a side; the leaf is pure.
  const rule = functionBody(code(LEAF), 'homeDatesOf') ?? assert.fail('homeDatesOf is exported');
  assert.doesNotMatch(rule, /\?\?/, 'no side filled in');
  assert.equal(count(rule, '||'), 1, 'one ||');
  assert.ok(rule.includes('if (from === null || to === null) {'), 'the one || refuses a side missing or not a day');
  assert.ok(rule.includes('if (from > to) return { from, to, read: null, daysWords: null, refusals: [FROM_AFTER_TO_WORDS] };'), 'From after To reads nothing');
  assert.doesNotMatch(code(LEAF), /prisma|\bfetch\(|new Date\b|Date\.now|process\.env|from 'react'|window\.|document\.|localStorage/, 'the leaf is pure: no database, network, clock, environment or React');
});

// ── D2 · THE PICKS ───────────────────────────────────────────────────────────

test('D2 THE PICKS — This month, Next 90 days (today to today + 89), This year and Last year, in that order: for a today in a 31-day month, the 29th of February of a leap year and the 31st of December, each pick’s From, To and day count, and the dates of each light that pick; dates that match none light Custom; dates that read nothing light nothing', () => {
  assert.deepEqual(HOME_DATE_PICKS.map(({ key, words }) => [key, words]), [['this-month', 'This month'], ['next-90-days', 'Next 90 days'], ['this-year', 'This year'], ['last-year', 'Last year']]);
  assert.equal(NEXT_DAYS, 90);
  const table: ReadonlyArray<readonly [today: string, pick: HomeDatePick, from: string, to: string, days: string]> = [
    [TODAY, 'this-month', '2031-01-01', '2031-01-31', '31 days'],
    [TODAY, 'next-90-days', '2031-01-17', '2031-04-16', '90 days'],
    [TODAY, 'this-year', '2031-01-01', '2031-12-31', '365 days'],
    [TODAY, 'last-year', '2030-01-01', '2030-12-31', '365 days'],
    [LEAP_DAY, 'this-month', '2032-02-01', '2032-02-29', '29 days'],
    [LEAP_DAY, 'next-90-days', '2032-02-29', '2032-05-28', '90 days'],
    [LEAP_DAY, 'this-year', '2032-01-01', '2032-12-31', '366 days'],
    [LEAP_DAY, 'last-year', '2031-01-01', '2031-12-31', '365 days'],
    [YEAR_END, 'this-month', '2030-12-01', '2030-12-31', '31 days'],
    [YEAR_END, 'next-90-days', '2030-12-31', '2031-03-30', '90 days'],
    [YEAR_END, 'this-year', '2030-01-01', '2030-12-31', '365 days'],
    [YEAR_END, 'last-year', '2029-01-01', '2029-12-31', '365 days'],
  ];
  for (const [today, pick, from, to, days] of table) {
    assert.deepEqual(homePickSpanOf(pick, today), { from, to }, `${today} ${pick}`);
    const dates = datesOf(homeSearchOf('', homePickSpanOf(pick, today)), today);
    assert.deepEqual([dates.read, dates.daysWords, homePickOf(dates, today)], [{ from, to }, days, pick], `${today} ${pick}: read, counted and lit`);
  }
  // NEITHER PARAM: the boxes show today's month, so This month is lit.
  for (const today of [TODAY, LEAP_DAY, YEAR_END]) assert.equal(homePickOf(datesOf('', today), today), 'this-month', today);
  // CUSTOM: dates that read a span no pick reads — a day short of a pick, a day past one, one day, a pick of another today.
  for (const [query, today] of [
    ['from=2031-01-17&to=2031-04-15', TODAY], ['from=2031-01-17&to=2031-04-17', TODAY], ['from=2031-01-02&to=2031-01-31', TODAY],
    ['from=2031-01-01&to=2031-12-30', TODAY], ['from=2031-01-17&to=2031-01-17', TODAY], ['from=2032-02-28&to=2032-05-27', LEAP_DAY],
    ['from=2030-12-01&to=2030-12-31', TODAY], ['from=2029-01-01&to=2029-12-31', TODAY],
  ] as const) assert.equal(homePickOf(datesOf(query, today), today), 'custom', `${query} on ${today}`);
  assert.equal(CUSTOM_WORDS, 'Custom');
  // DATES THAT READ NOTHING light nothing — no pick, and not Custom.
  for (const query of ['from=2031-01-21&to=2031-01-20', 'from=2031-01-05', 'from=soon&to=2031-01-20']) assert.equal(homePickOf(datesOf(query), TODAY), null, query);
  // A pick of a today that is no day is refused by name.
  assert.throws(() => homePickSpanOf('this-year', '2031-13-01'), (e: unknown) => e instanceof HomeDatesError && e.code === 'bad-today');
});

// ── D3 · THE BAR ─────────────────────────────────────────────────────────────

// DASH-03 (2026-12-27): re-pointed — the picks and Custom are one list, so the helpers hold the list (its name, its class, the value it shows, each option's value, words, whether it is shown and whether it can be chosen) and the boxes' new look; the classes of a pick, a pick lit and Custom not lit, picksOf (the four buttons) and customOf (the framed word) until then.
const BOX = 'h-11 rounded-md border border-[color:var(--ts-dash-line)] bg-[var(--ts-dash-card)] px-3 text-sm text-[color:rgb(var(--ts-castle-navy))]';
const LIST = 'h-11 cursor-pointer appearance-none rounded-md border border-[color:var(--ts-dash-line)] bg-[var(--ts-dash-card)] pl-4 pr-10 text-sm text-[color:rgb(var(--ts-castle-navy))]';
const ARROW = 'pointer-events-none absolute right-[15px] h-3 w-3 text-[color:rgb(var(--ts-castle-navy))]';
const ROW_OPEN = '<div class="flex flex-wrap items-center justify-end gap-x-2 gap-y-2 text-sm text-text-muted">';
const LIST_OPEN = '<span class="relative inline-flex items-center sm:ml-1"><select ';
const REFUSED = 'mt-2 text-xs px-3 py-2 rounded border bg-red-50 border-red-200 text-red-800';
const noBox = (): void => assert.fail('no box is changed in a draw');
const noPick = (): void => assert.fail('no pick is chosen in a draw');
const noCustom = (): void => assert.fail('Custom is not chosen in a draw');
/** The bar as the view draws it for the dates a query holds, lit as the leaf lights them — and, when said, with Custom chosen by the viewer. */
const barHtml = (query: string, custom = false): string => {
  const dates = datesOf(query);
  return renderToStaticMarkup(createElement(HomeDatesBarView, { dates, lit: homePickOf(dates, TODAY), custom, onBox: noBox, onPick: noPick, onCustom: noCustom }));
};
const boxesOf = (html: string): string[] => [...html.matchAll(/<input [^>]*\/>/g)].map((m) => m[0]);
interface ListOption { readonly value: string; readonly words: string; readonly shown: boolean; readonly canChoose: boolean }
interface ListDrawn { readonly name: string | undefined; readonly className: string | undefined; readonly shows: string | undefined; readonly options: readonly ListOption[] }
/** The one list as drawn: its name, its class, the value it shows, and each option — its value, its words, whether it is the one shown and whether it can be chosen. */
const listOf = (html: string): ListDrawn => {
  const found = [...html.matchAll(/<select ([^>]*)>(.*?)<\/select>/g)];
  assert.equal(found.length, 1, 'one list');
  const attr = (attrs: string, name: string): string | undefined => new RegExp(`(?:^| )${name}="([^"]*)"`).exec(attrs)?.[1];
  return {
    name: attr(found[0][1], 'aria-label'), className: attr(found[0][1], 'class'), shows: attr(found[0][1], 'data-home-date-list'),
    options: [...found[0][2].matchAll(/<option ([^>]*)>([^<]*)<\/option>/g)].map((m) => ({ value: attr(m[1], 'value') ?? assert.fail('an option has a value'), words: m[2], shown: / selected=""/.test(m[1]), canChoose: !/ disabled=""/.test(m[1]) })),
  };
};
/** The five options of the list, in their order — the one shown said by its value; none shown when it is the list's own name. */
const fiveOptions = (shown: string): ListOption[] => [
  { value: 'this-month', words: 'This month', shown: shown === 'this-month', canChoose: true },
  { value: 'next-90-days', words: 'Next 90 days', shown: shown === 'next-90-days', canChoose: true },
  { value: 'this-year', words: 'This year', shown: shown === 'this-year', canChoose: true },
  { value: 'last-year', words: 'Last year', shown: shown === 'last-year', canChoose: true },
  { value: 'custom', words: 'Custom', shown: shown === 'custom', canChoose: true },
];
const listOn = (shown: string): ListDrawn => ({ name: 'Dates', className: LIST, shows: shown, options: fiveOptions(shown) });

// DASH-03 (2026-12-27): re-pointed — the bar's markup. A pick lit draws the list alone; the two boxes, the word between and the days are drawn while the dates are custom, read nothing, or the viewer chose Custom; the list shows the one the dates are on. Until then: the boxes and the days always drawn, four buttons with the lit one pressed, and Custom a framed word, lit and marked current when the dates read no pick's span.
test('D3 THE BAR — drawn: the four picks and Custom are one list, named for a screen reader, showing the one the dates are on; a pick lit draws the list alone; Custom lit, or chosen by the viewer, draws one From box and one To box, each named for a screen reader, the word between and the days they hold, then the list on Custom; dates the rule refuses are said in words under the bar, the boxes drawn holding what they hold, no days, the list on its own name, which cannot be chosen; and its own code, run, draws nothing before the browser’s today is known, lights what the address holds, writes a pick or a box into the address with the browser’s own replace — every other param, the path and the anchor kept — and opens the boxes on Custom without writing the address', () => {
  // A PICK LIT (Next 90 days): the list alone — no box, no word between, no days, no button.
  const html = barHtml('from=2031-01-17&to=2031-04-16');
  assert.ok(html.startsWith(`<section aria-label="${HOME_DATES_NAME}" data-home-dates="true">${ROW_OPEN}${LIST_OPEN}`), html);
  assert.equal(count(html, '<input'), 0, 'no box while a pick is lit');
  assert.ok(!html.includes('data-home-days') && !html.includes(`<span>${HOME_DATES_BETWEEN_WORD}</span>`), 'no days and no word between');
  assert.equal(count(html, '<button'), 0, 'no pick button beside the list');
  assert.deepEqual(listOf(html), listOn('next-90-days'));
  assert.equal(HOME_DATES_NAME, 'Dates');
  assert.ok(html.endsWith(`</select><svg class="${ARROW}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 6l4.5 4.5L12.5 6"></path></svg></span></div></section>`), 'the drawn arrow after the list, and nothing under the row');
  assert.ok(!html.includes('role="alert"') && !html.includes('data-home-dates-refused'), 'no refusal');
  assert.deepEqual(HOME_DATE_BOX_NAMES, { from: 'From', to: 'To' });
  // NEITHER PARAM: This month shown, the list alone.
  const month = barHtml('');
  assert.deepEqual(listOf(month), listOn('this-month'));
  assert.deepEqual([count(month, '<input'), count(month, 'data-home-days')], [0, 0]);
  // EVERY PICK'S DATES show that pick, the list alone.
  for (const { key } of HOME_DATE_PICKS) {
    const picked = barHtml(homeSearchOf('', homePickSpanOf(key, TODAY)));
    assert.deepEqual([listOf(picked), count(picked, '<input')], [listOn(key), 0], key);
  }
  // CUSTOM LIT: dates no pick reads — the two boxes, the word between, the days, then the list on Custom.
  const custom = barHtml('from=2031-01-02&to=2031-01-20');
  const boxes = boxesOf(custom);
  assert.equal(boxes.length, 2, 'one From box and one To box');
  assert.equal(count(custom, '<input'), 2);
  for (const [box, side, value] of [[boxes[0], 'from', '2031-01-02'], [boxes[1], 'to', '2031-01-20']] as const) {
    assert.ok(box.includes('type="date"') && box.includes(`aria-label="${HOME_DATE_BOX_NAMES[side]}"`) && box.includes(`data-home-date-box="${side}"`) && box.includes(`value="${value}"`) && box.includes(`class="${BOX}"`), box);
  }
  assert.ok(custom.includes(`${ROW_OPEN}${boxes[0]}<span>${HOME_DATES_BETWEEN_WORD}</span>${boxes[1]}`), 'From, the word between, To — first in the row');
  assert.ok(custom.includes(`${boxes[1]}<span aria-hidden="true">${NOTE_JOIN.trim()}</span><span data-home-days="true">19 days</span>${LIST_OPEN}`), 'the days they hold, after the boxes, then the list');
  assert.deepEqual(listOf(custom), listOn('custom'));
  // CUSTOM CHOSEN BY THE VIEWER over a pick's dates: the boxes on those dates, their days, the list on Custom — not on the pick.
  const chosenHtml = barHtml('from=2031-01-17&to=2031-04-16', true);
  assert.deepEqual(boxesOf(chosenHtml).map((box) => /value="([^"]*)"/.exec(box)?.[1]), ['2031-01-17', '2031-04-16']);
  assert.ok(chosenHtml.includes(`<span data-home-days="true">90 days</span>${LIST_OPEN}`));
  assert.deepEqual(listOf(chosenHtml), listOn('custom'));
  // REFUSED: said in words under the bar, once; the boxes drawn, holding what they hold; no days; the list on its own name, which cannot be chosen, and no pick shown.
  for (const [query, from, to, words] of [
    ['from=2031-01-21&to=2031-01-20', '2031-01-21', '2031-01-20', ['From is after To']],
    ['from=2031-01-05&to=soon', '2031-01-05', '', ['?to= is not a day (YYYY-MM-DD)']],
    ['to=2031-01-20', '', '2031-01-20', ['?from= is not a day (YYYY-MM-DD)']],
    ['from=soon&to=later', '', '', ['?from= is not a day (YYYY-MM-DD)', '?to= is not a day (YYYY-MM-DD)']],
  ] as const) {
    const refused = barHtml(query);
    assert.ok(refused.endsWith(`<div role="alert" data-home-dates-refused="true">${words.map((w) => `<p class="${REFUSED}">${w}</p>`).join('')}</div></section>`), refused);
    assert.deepEqual(boxesOf(refused).map((box) => /value="([^"]*)"/.exec(box)?.[1]), [from, to], `${query}: the boxes drawn, holding what they hold`);
    assert.ok(!refused.includes('data-home-days'), `${query}: no days`);
    assert.deepEqual(listOf(refused), { name: 'Dates', className: LIST, shows: '', options: [{ value: '', words: 'Dates', shown: true, canChoose: false }, ...fiveOptions('')] }, `${query}: the list on its own name, no pick shown`);
    // …and Custom chosen over them: the list on Custom, its own name no longer in it.
    assert.deepEqual(listOf(barHtml(query, true)), listOn('custom'), `${query}: Custom chosen`);
  }

  // ITS OWN CODE, RUN: nothing before the browser's today; then the address's dates, lit as the leaf lights them.
  const bar = barOver('keep=kite&from=2031-01-05&to=2031-01-20', '#made-up');
  let drawn = bar.draw();
  assert.equal(bar.passes[0], null, 'nothing is drawn before the browser’s today is known');
  assert.deepEqual(barProps(drawn).dates, datesOf('from=2031-01-05&to=2031-01-20'));
  assert.equal(barProps(drawn).lit, 'custom');
  assert.equal(barProps(drawn).custom, false, 'nothing chosen at first'); // DASH-03 (2026-12-27)
  // A PICK: its span written with the browser's own replace — every other param, the path and the anchor kept.
  barProps(drawn).onPick('next-90-days');
  assert.deepEqual(bar.replaced, ['/home?keep=kite&from=2031-01-17&to=2031-04-16#made-up']);
  drawn = bar.draw();
  assert.equal(barProps(drawn).lit, 'next-90-days', 'the next draw reads the address it wrote');
  // A BOX: that side replaced, the other kept as it is.
  barProps(drawn).onBox('to', '2031-05-01');
  assert.deepEqual(bar.replaced.slice(1), ['/home?keep=kite&from=2031-01-17&to=2031-05-01#made-up']);
  drawn = bar.draw();
  assert.deepEqual([barProps(drawn).dates.read, barProps(drawn).lit], [{ from: '2031-01-17', to: '2031-05-01' }, 'custom']);
  // EVERY PICK lights itself once written.
  for (const { key } of HOME_DATE_PICKS) {
    barProps(drawn).onPick(key);
    drawn = bar.draw();
    assert.equal(barProps(drawn).lit, key);
  }
  assert.equal(bar.replaced.length, 2 + HOME_DATE_PICKS.length, 'one replace a pick or a box, and no other');
  // DASH-03 (2026-12-27) — CUSTOM CHOSEN IN THE LIST: the boxes open and the address is as it was; then a pick — its span written and the boxes shut.
  const chooser = barOver('keep=kite&from=2031-01-17&to=2031-04-16', '#made-up');
  let at = barProps(chooser.draw());
  assert.deepEqual([at.lit, at.custom], ['next-90-days', false], 'nothing chosen at first');
  at.onCustom();
  at = barProps(chooser.draw());
  assert.deepEqual([at.lit, at.custom], ['next-90-days', true], 'Custom chosen: the dates are as they were');
  assert.deepEqual(chooser.replaced, [], 'choosing Custom writes no address');
  assert.equal(count(renderToStaticMarkup(createElement(HomeDatesBarView, { dates: at.dates, lit: at.lit, custom: at.custom, onBox: noBox, onPick: noPick, onCustom: noCustom })), '<input'), 2, 'and the boxes are open');
  at.onPick('this-year');
  assert.deepEqual(chooser.replaced, ['/home?keep=kite&from=2031-01-01&to=2031-12-31#made-up']);
  at = barProps(chooser.draw());
  assert.deepEqual([at.lit, at.custom], ['this-year', false], 'a pick shuts the boxes');
  assert.equal(count(renderToStaticMarkup(createElement(HomeDatesBarView, { dates: at.dates, lit: at.lit, custom: at.custom, onBox: noBox, onPick: noPick, onCustom: noCustom })), '<input'), 0);
  // WITH NEITHER PARAM a box writes both sides: the month the boxes showed, with that side changed.
  const blank = barOver('keep=kite');
  barProps(blank.draw()).onBox('from', '2031-01-09');
  assert.deepEqual(blank.replaced, ['/home?keep=kite&from=2031-01-09&to=2031-01-31']);
  assert.deepEqual(homePairWith(pairOf(''), 'to', '2031-01-25', TODAY), { from: '2031-01-01', to: '2031-01-25' });
  // REFUSED, RUN: the address's words drawn, nothing lit.
  const refusedBar = barOver('from=2031-01-21&to=2031-01-20');
  const refusedProps = barProps(refusedBar.draw());
  assert.deepEqual([refusedProps.dates.refusals, refusedProps.lit], [['From is after To'], null]);
  // What the bar imports, and how it writes: one replace, no router, no storage.
  assert.deepEqual([...new Set(bar.required)].sort(), ['@/lib/home/homeDates', '@/lib/home/monthCards', '@/lib/localToday', 'next/navigation', 'react']);
  const barCode = code(BAR);
  assert.equal(count(barCode, 'window.history.replaceState('), 1, 'the browser’s own replace, once');
  assert.doesNotMatch(barCode, /useRouter|router\.|localStorage|sessionStorage|document\.cookie|indexedDB|\bfetch\(/, 'the dates are held in the address alone, and the bar reads nothing');
});

// ── D4 · ONE TRUTH ───────────────────────────────────────────────────────────

test('D4 ONE TRUTH — one ?from and ?to, and both cards read that same span: the cards’ own code, run, asks the Time sheet and the income for each card over the one pair and no other; homeFrom, homeTo, travelFrom and travelTo read nothing, beside the pair or alone; a pair the rule refuses reads nothing for either card, each drawing its name alone; and no card draws a date box, in any state', async () => {
  // THE ONE PAIR, the four old params beside it at dates of their own: every read is on the pair — for both cards.
  const beside = cardsOver(`from=2031-01-05&to=2031-01-20&${OLD_FOUR}`);
  let drawn = beside.draw();
  assert.deepEqual(asks(beside.asked), ['sheet 2031-01-05 → 2031-01-20', 'sheet 2031-01-05 → 2031-01-20', 'income 2031-01-05 → 2031-01-20', 'income 2031-01-05 → 2031-01-20']);
  assert.deepEqual(kindsOf(drawn), ['homebase:reading', 'travel:reading']);
  for (const ask of beside.asked) ask.answer({ ok: true, value: ask.reader === 'sheet' ? sheetOver(ask.from, ask.to) : incomeOver(ask.from, ask.to) });
  await settled();
  drawn = beside.draw();
  assert.deepEqual(cardsOf(drawn).map((card) => card.state), COMPARE_PLACES.map((place) => ({ kind: 'ok', card: compareCardOf(sheetOver('2031-01-05', '2031-01-20'), place, incomeOver('2031-01-05', '2031-01-20')) })), 'both cards, over the one span');
  // A CHANGE OF THE PAIR (the bar's replace) moves both cards' reads together — and the cards write no address.
  beside.move(`from=2031-01-05&to=2031-02-04&${OLD_FOUR}`);
  beside.draw();
  assert.deepEqual(asks(beside.asked.slice(4)), ['sheet 2031-01-05 → 2031-02-04', 'sheet 2031-01-05 → 2031-02-04', 'income 2031-01-05 → 2031-02-04', 'income 2031-01-05 → 2031-02-04']);
  assert.deepEqual(beside.replaced, [], 'the cards write no address');
  // THE OLD FOUR ALONE read nothing: the page is on today's month, as with no param at all.
  const alone = cardsOver(OLD_FOUR);
  alone.draw();
  assert.deepEqual(asks(alone.asked), ['sheet 2031-01-01 → 2031-01-31', 'sheet 2031-01-01 → 2031-01-31', 'income 2031-01-01 → 2031-01-31', 'income 2031-01-01 → 2031-01-31']);
  assert.deepEqual(pairOf(OLD_FOUR), { from: null, to: null });
  assert.deepEqual(datesOf(OLD_FOUR), datesOf(''));
  assert.deepEqual(pairOf(`from=2031-01-05&to=2031-01-20&${OLD_FOUR}`), { from: '2031-01-05', to: '2031-01-20' });
  for (const param of ['homeFrom', 'homeTo', 'travelFrom', 'travelTo']) assert.deepEqual(pairOf(`${param}=2031-01-05`), { from: null, to: null }, `${param} reads nothing`);
  // The writer keeps every other param as it is — the four old ones included — and sets the pair alone.
  assert.equal(homeSearchOf(`?${OLD_FOUR}&keep=kite`, { from: '2031-01-05', to: '2031-01-20' }), `${OLD_FOUR}&keep=kite&from=2031-01-05&to=2031-01-20`);
  // A REFUSED PAIR: neither card reads; each draws its name alone — the words are the bar's, said once under it.
  const refused = cardsOver('from=2031-01-21&to=2031-01-20');
  drawn = refused.draw();
  assert.deepEqual(refused.asked, [], 'nothing read for either card');
  assert.deepEqual(kindsOf(drawn), ['homebase:refused', 'travel:refused']);
  const refusedHtml = renderToStaticMarkup(createElement(CompareCardsView, { cards: cardsOf(drawn) }));
  for (const place of COMPARE_PLACES) assert.ok(refusedHtml.includes(`data-compare-card="${place}" data-compare-state="refused"><p class="ts-post-card__label">${compareCardNameOf(place)}</p></div>`), `${place}: its name alone`);
  assert.ok(!refusedHtml.includes(FROM_AFTER_TO_WORDS), 'the refusal is said under the bar, not on the cards');
  // NO DATE BOX OF A CARD, in any state.
  const dates = datesOf('from=2031-01-05&to=2031-01-20');
  const cardIn = (place: ComparePlace, state: CompareCardView['state']): CompareCardView => ({ place, state });
  const everyState = renderToStaticMarkup(createElement(CompareCardsView, { cards: [
    cardIn('homebase', compareStateOf('homebase', dates, { ok: true, value: sheetOver('2031-01-05', '2031-01-20') }, { ok: true, value: incomeOver('2031-01-05', '2031-01-20') })),
    cardIn('travel', compareStateOf('travel', dates, null, null)),
    cardIn('homebase', compareStateOf('homebase', dates, { ok: false, words: 'made-up words of the sheet' }, { ok: false, words: 'made-up words of the books' })),
    cardIn('travel', compareStateOf('travel', datesOf('from=2031-01-21&to=2031-01-20'), null, null)),
  ] }));
  assert.deepEqual([...everyState.matchAll(/data-compare-state="([a-z]+)"/g)].map((m) => m[1]), ['ok', 'reading', 'failed', 'refused']);
  assert.ok(everyState.includes(LEDGER_LOADING_WORDS));
  for (const mark of ['<input', 'type="date"', 'data-compare-days', 'data-compare-dates', 'aria-label="From"', 'aria-label="To"']) assert.equal(count(everyState, mark), 0, `no ${mark} on a card`);
  // BY SOURCE: the per-card pieces are gone from the cards' leaf and host; the host draws no box and writes no address; the one bar holds the two boxes.
  for (const file of [CARDS_LEAF, CARDS]) assert.doesNotMatch(code(file), /COMPARE_PARAMS|compareParamsOf|compareDatesByPlace|compareParamsWith|compareSearchOf|CompareDatesRow|homeFrom|homeTo|travelFrom|travelTo/, file);
  assert.doesNotMatch(code(CARDS), /<input|type="date"|onChange|replaceState|useRouter/, 'the cards draw no box and write no address');
  assert.equal(count(code(BAR), 'type="date"'), 2, 'the one bar holds the two boxes');
  const pairRead = functionBody(code(LEAF), 'homeDatePairOf') ?? assert.fail('homeDatePairOf is exported');
  assert.ok(pairRead.includes('return { from: query.get(HOME_DATE_PARAMS.from), to: query.get(HOME_DATE_PARAMS.to) };'), 'the pair is the two params, and no other');
  assert.equal(count(code(LEAF), '.get('), 2, 'the leaf reads two params');
  assert.ok(code(CARDS).includes('const dates = today === null ? null : homeDatesOf(homeDatePairOf(search), today);'), 'the cards read the pair by the one rule');
});

// ── D5 · THE HOME ────────────────────────────────────────────────────────────

/** The home month law's mount check, its own lines, run over a page's code: what it says of it. */
function mountLawOver(answers: string): string[] {
  const lines = code(LAW).split('\n');
  const start = lines.findIndex((line) => line.startsWith("  const answersAt = hmAnswers.indexOf('data-answers');"));
  assert.ok(start > -1 && lines.findIndex((line, i) => i > start && line.startsWith("  const answersAt = hmAnswers.indexOf('data-answers');")) === -1, 'one line opens the mount check');
  const block = lines.slice(start, start + 7);
  assert.ok(block[6].startsWith("  const mainTags = [...hmAnswers.slice(hmAnswers.indexOf('<main'), hmAnswers.indexOf('</main>')).matchAll("), 'the check closes on the main’s tags');
  const js = ts.transpileModule(`{\n${block.join('\n')}\n}`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const said: string[] = [];
  new Function('hmAnswers', 'HM_ANSWERS', 'hmFail', js)(answers, ANSWERS, (words: string): void => { said.push(words); });
  return said;
}

test('D5 THE HOME — AnswersClient mounts the bar once, first in its main (after the profile alert), in its own Suspense boundary, above the statements, with a dated note; the home month law names it first, and its own mount lines, run, pass the page and refuse the bar mounted after the statements (STATEMENTS-02, 2026-12-20: above the compare cards, and after the cards, until then)', () => {
  const answers = code(ANSWERS);
  assert.equal(count(answers, "import HomeDatesBar from '@/components/home/HomeDatesBar';"), 1, 'imported once');
  assert.equal(count(answers, '<HomeDatesBar />'), 1, 'mounted once');
  assert.match(answers, /<div className="mb-4 sm:mb-6" data-home-dates-mount>\s*<Suspense>\s*<HomeDatesBar \/>\s*<\/Suspense>\s*<\/div>/, 'in its own boundary');
  const main = answers.slice(answers.indexOf('<main'), answers.indexOf('</main>'));
  assert.deepEqual([...main.matchAll(/<([A-Z]\w*)\b/g)].map((m) => m[1]), ['Suspense', 'HomeDatesBar', 'Suspense', 'HomeStatements', 'Suspense', 'HomeBlog'], 'first in the main, each in its own boundary, the statements under it, the owner’s blog box under them (REELS-01, 2026-12-22: the statements last until then; STATEMENTS-02, 2026-12-20: the compare cards, the statement card, the balance sheets and the checks until then; WORTH-01, 2026-12-20: the statement card last before that; STATEMENTS-01, 2026-12-20: the month cards in its place before that)'); // REELS-01 (2026-12-22): re-pointed — the blog box third, in its own boundary, the owner's alone ({isAdmin && (…)}); ['Suspense', 'HomeDatesBar', 'Suspense', 'HomeStatements'] until then // STATEMENTS-02 (2026-12-20): re-pointed — ['Suspense', 'HomeDatesBar', 'Suspense', 'HomeCompareCards', 'Suspense', 'HomeStatementCard', 'Suspense', 'HomeBalanceSheets', 'Suspense', 'HomeChecks'] until then. WORTH-01 (2026-12-20): re-pointed — the balance sheets and the checks after the statement card. STATEMENTS-01 (2026-12-20): re-pointed — 'HomeMonthCards' last until then
  assert.ok(main.indexOf('role="alert"') > -1 && main.indexOf('role="alert"') < main.indexOf('<HomeDatesBar />'), 'after the profile alert');
  assert.ok(comments(ANSWERS).includes('DATES-01 (Alex, 2026-12-20): ONE DATES BAR'), 'the mount is dated');
  // THE LAW NAMES IT FIRST.
  assert.match(comments(LAW), /1\. THE MOUNT on \/home: \/home mounts the dates bar, then the statements, then — for the owner alone — the blog box — REELS-01 \(Alex, 2026-12-22\): <HomeDatesBar \/> then <HomeStatements \/> then <HomeBlog \/>, each once, each in its Suspense boundary, the only components in the page's <main>, in that order, the third inside `\{isAdmin && \(` alone, in its wrapper data-home-blog-mount \(STATEMENTS-02, Alex, 2026-12-20: <HomeDatesBar \/> then <HomeStatements \/> until then; WORTH-01, Alex, 2026-12-20: <HomeDatesBar \/> then <HomeCompareCards \/> then <HomeStatementCard \/> then <HomeBalanceSheets \/> then <HomeChecks \/> until then; STATEMENTS-01, Alex, 2026-12-20: <HomeDatesBar \/> then <HomeCompareCards \/> then <HomeStatementCard \/> until then; DATES-01, Alex, 2026-12-20: <HomeDatesBar \/> then <HomeCompareCards \/> then <HomeMonthCards \/> until then/); // REELS-01 (2026-12-22): re-pointed — the clause names the blog box third, the owner's alone; '… then the statements — STATEMENTS-02 (Alex, 2026-12-20): <HomeDatesBar /> then <HomeStatements />, … in that order (WORTH-01, …' until then // STATEMENTS-02 (2026-12-20): re-pointed — '… then the compare cards, then the statement card, then the balance sheets, then the checks — WORTH-01 (Alex, 2026-12-20): <HomeDatesBar /> then <HomeCompareCards /> then <HomeStatementCard /> then <HomeBalanceSheets /> then <HomeChecks />, …' until then. WORTH-01 (2026-12-20): re-pointed — '… then the statement card — STATEMENTS-01 (Alex, 2026-12-20): <HomeDatesBar /> then <HomeCompareCards /> then <HomeStatementCard />, …' until then. STATEMENTS-01 (2026-12-20): re-pointed — '… then the month cards — DATES-01 (Alex, 2026-12-20): <HomeDatesBar /> then <HomeCompareCards /> then <HomeMonthCards />, …' until then
  const law = code(LAW);
  assert.ok(law.includes("mainTags.join(' ') === 'HomeDatesBar HomeStatements HomeBlog'") && law.includes('statementsAt > datesBarAt'), 'the check puts the bar first'); // REELS-01 (2026-12-22): re-pointed — 'HomeDatesBar HomeStatements HomeBlog'; 'HomeDatesBar HomeStatements' until then // STATEMENTS-02 (2026-12-20): re-pointed — 'HomeDatesBar HomeCompareCards HomeStatementCard HomeBalanceSheets HomeChecks' and 'compareCardsAt > datesBarAt' until then. WORTH-01 (2026-12-20): re-pointed — 'HomeDatesBar HomeCompareCards HomeStatementCard' until then. STATEMENTS-01 (2026-12-20): re-pointed — 'HomeDatesBar HomeCompareCards HomeMonthCards' until then
  assert.equal(count(law, "if (!/<Suspense>\\s*<HomeDatesBar \\/>\\s*<\\/Suspense>/.test(hmAnswers))"), 1, 'and in its boundary');
  assert.equal(law.split('\n').filter((line) => line.startsWith('if (hmViolations === 0) console.log(`✔ The home month law passed — /home mounts the dates bar, then the statements, then — for the owner alone — the blog box:')).length, 1, 'the pass line says so'); // REELS-01 (2026-12-22): re-pointed — '… /home mounts the dates bar, then the statements:' until then // STATEMENTS-02 (2026-12-20): re-pointed — '… then the compare cards, then the statement card, then the balance sheets, then the checks:' until then. WORTH-01 (2026-12-20): re-pointed — '… then the statement card:' until then. STATEMENTS-01 (2026-12-20): re-pointed — '… then the month cards:' until then
  // ITS OWN MOUNT LINES, RUN: the page as it stands passes; the bar after the cards is refused, by name.
  assert.deepEqual(mountLawOver(answers), []);
  const barMount = /<div className="mb-4 sm:mb-6" data-home-dates-mount>\s*<Suspense>\s*<HomeDatesBar \/>\s*<\/Suspense>\s*<\/div>/.exec(answers)?.[0] ?? assert.fail('the bar’s mount');
  const statementsMount = /<div className="mb-6 sm:mb-8" data-home-statements-mount>\s*<Suspense>\s*<HomeStatements \/>\s*<\/Suspense>\s*<\/div>/.exec(answers)?.[0] ?? assert.fail('the statements’ mount'); // STATEMENTS-02 (2026-12-20): re-pointed — the compare cards’ mount (data-home-compare-cards-mount, <HomeCompareCards />) until then
  const swapped = answers.replace(barMount, '\u0000').replace(statementsMount, barMount).replace('\u0000', statementsMount); // STATEMENTS-02 (2026-12-20): re-pointed — cardsMount until then
  const said = mountLawOver(swapped);
  assert.equal(said.length, 1);
  assert.ok(said[0].startsWith(`${ANSWERS} mounts [HomeStatements HomeDatesBar HomeBlog] in its main — REELS-01 (Alex, 2026-12-22): /home mounts the dates bar, then the statements, then — for the owner alone — the blog box, each once, nothing beside them`), said[0]); // REELS-01 (2026-12-22): re-pointed — the law's words name the blog box third, and the main's tags it last; '… — STATEMENTS-02 (Alex, 2026-12-20): /home mounts the dates bar, then the statements, each once, nothing beside them' until then // STATEMENTS-02 (2026-12-20): re-pointed — '[HomeCompareCards HomeDatesBar HomeStatementCard HomeBalanceSheets HomeChecks] in its main — WORTH-01 (Alex, 2026-12-20): … then the checks' until then. WORTH-01 (2026-12-20): re-pointed — '[HomeCompareCards HomeDatesBar HomeStatementCard] in its main — STATEMENTS-01 (Alex, 2026-12-20): … then the statement card' until then. STATEMENTS-01 (2026-12-20): re-pointed — '[HomeCompareCards HomeDatesBar HomeMonthCards] in its main — DATES-01 (Alex, 2026-12-20): … then the month cards' until then
});
