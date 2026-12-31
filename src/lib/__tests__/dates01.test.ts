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
 *
 * FRAME-01 (2026-12-29): re-pointed — the bar is one button in the Dashboard's band and a panel of the frame's, the picks are
 * seven, and a changed box writes nothing before Apply. D1 and D2 read the rule and the picks as they are now, D3 holds what
 * stands of the bar and runs its own code, D5 its mount before the main. The panel's own ways, and the look, are
 * src/lib/__tests__/frame01.test.ts's.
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
import * as bannerLeaf from '../home/homeBanner'; // FRAME-01 (2026-12-29): a pick says its days in the banner's words; the bar read monthCards.ts for its join until then
import * as compareLeaf from '../home/compareCards';
import { COMPARE_PLACES, compareCardNameOf, compareCardOf, type CompareIncome, type ComparePlace, type CompareRead } from '../home/compareCards';
import * as datesLeaf from '../home/homeDates';
import {
  APPLY_DATES_WORDS, CUSTOM_DATES_WORDS, CUSTOM_WORDS, FROM_AFTER_TO_WORDS, HOME_DATES_NAME, HOME_DATES_TITLE, HOME_DATE_BOX_NAMES, HOME_DATE_PARAMS, HOME_DATE_PICKS, HomeDatesError, LAST_DAYS, NEXT_DAYS,
  homeDatePairOf, homeDatesOf, homePairWith, homePickOf, homePickSpanOf, homeSearchOf, notADayWords,
  type HomeDatePair, type HomeDatePick, type HomeDateSide, type HomeDates, type HomeDatesLit,
} from '../home/homeDates';
import * as monthCardsHost from '@/components/home/HomeMonthCards';
import { CompareCardsView, compareStateOf, type CompareCardView } from '@/components/home/HomeCompareCards';
import { HomeDatesPanel, homeDatesWordsOf } from '@/components/home/HomeDatesBar'; // FRAME-01 (2026-12-29): the panel's inside and the button's words — HomeDatesBarView, the view of the whole bar, until then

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

/** FRAME-01 (2026-12-29): re-pointed — what the bar draws: its button, its line when the address's dates are refused, and the panel, with the inside it hands it while it is open. The one view's props — dates, lit, custom, onBox, onPick and onCustom — until then. */
interface PanelProps { readonly lit: HomeDatesLit | null; readonly typed: HomeDates; readonly today: string; readonly onPick: (pick: HomeDatePick) => void; readonly onBox: (side: HomeDateSide, value: string) => void; readonly onApply: () => void }
interface BarRead { readonly words: string; readonly lit: string; readonly refused: string | null; readonly press: () => void; readonly open: boolean; readonly shut: () => void; readonly panel: PanelProps | null }
type Drawn = React.ReactElement<Record<string, unknown>>;
/** The frame's panel, stood in: read by its props, never drawn. */
const DialogStandIn = (): null => null;
const kidsOf = (drawn: Drawn): React.ReactNode[] => React.Children.toArray(drawn.props.children as React.ReactNode);
const wordsOf = (drawn: Drawn): string => kidsOf(drawn).filter((kid) => typeof kid === 'string').join('');
function readBar(drawn: Drawn | null): BarRead {
  const parts = kidsOf(drawn ?? assert.fail('the bar drew nothing')) as Drawn[];
  const of = (type: unknown): Drawn | undefined => parts.find((part) => part.type === type);
  const button = of('button') ?? assert.fail('the bar draws its button');
  const dialog = of(DialogStandIn) ?? assert.fail('the bar draws its panel');
  const refused = of('p');
  const inside = dialog.props.children as Drawn | false;
  return {
    words: wordsOf(button), lit: button.props['data-home-dates'] as string, press: button.props.onClick as () => void,
    refused: refused === undefined ? null : wordsOf(refused),
    open: dialog.props.open as boolean, shut: dialog.props.onClose as () => void, panel: inside === false ? null : inside.props as unknown as PanelProps,
  };
}
/** The bar's own code over stand-ins: React's state and effects, the address, the browser's today, the frame's panel and the button's two pictures. */
function barOver(query: string, hash = '') {
  const react = standInReact();
  const browser = browserAt(query, hash);
  const { component, required } = defaultOf<Drawn | null>(BAR, {
    react: { useState: react.useState, useEffect: react.useEffect },
    'next/navigation': { useSearchParams: browser.useSearchParams },
    'lucide-react': { CalendarDays: 'svg', ChevronDown: 'svg' },
    '@/components/shell/FrameDialog': { __esModule: true, default: DialogStandIn },
    '@/lib/home/homeBanner': bannerLeaf,
    '@/lib/home/homeDates': datesLeaf,
    '@/lib/localToday': { localToday: (): string => TODAY },
  }, browser.window);
  const draw = (): BarRead => readBar(react.render(component));
  /** The panel opened: its inside, from the draw after the press. */
  const opened = (): PanelProps => { draw().press(); return draw().panel ?? assert.fail('the panel is open'); };
  return { draw, opened, passes: react.passes, replaced: browser.replaced, required };
}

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

test('D1 THE RULE — neither param: today’s year, January 1 to December 31 (DASH-06, 2026-12-31: today’s month until then); a side missing, or there and not a day, is named by its own param and nothing is read, no date filled in; From after To: said, nothing read; a today that is no day is refused by name', () => {
  // NEITHER PARAM: today's year — whatever today is. DASH-06 (2026-12-31): re-pointed — the page opens on this year; its first day to its last of today's month, 31, 29, 31 and 30 days, until then.
  for (const [today, from, to, days] of [
    [TODAY, '2031-01-01', '2031-12-31', '365 days'],
    [LEAP_DAY, '2032-01-01', '2032-12-31', '366 days'],
    [YEAR_END, '2030-01-01', '2030-12-31', '365 days'],
    ['2029-04-01', '2029-01-01', '2029-12-31', '365 days'],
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
  assert.deepEqual(datesOf('from=2032-01-01&to=2031-01-01'), refusedAs('2032-01-01', '2031-01-01', ['From is after Through'])); // FRAME-01 (2026-12-29): re-pointed — the second box is named Through; ['From is after To'] until then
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

test('D2 THE PICKS — This year, This quarter, This month, Last month, Last 30 days (today and the 29 before it), Next 90 days (today to today + 89) and Last year, in that order (FRAME-01, 2026-12-29: four, This month first, until then): for a today in a 31-day month, the 29th of February of a leap year and the 31st of December, each pick’s From, To and day count, and the dates of each light that pick, the first in the order when two read one span; dates that match none light Custom; dates that read nothing light nothing', () => {
  // FRAME-01 (2026-12-29): re-pointed — seven, in this order; [['this-month', 'This month'], ['next-90-days', 'Next 90 days'], ['this-year', 'This year'], ['last-year', 'Last year']] until then.
  assert.deepEqual(HOME_DATE_PICKS.map(({ key, words }) => [key, words]), [['this-year', 'This year'], ['this-quarter', 'This quarter'], ['this-month', 'This month'], ['last-month', 'Last month'], ['last-30-days', 'Last 30 days'], ['next-90-days', 'Next 90 days'], ['last-year', 'Last year']]);
  assert.deepEqual([NEXT_DAYS, LAST_DAYS], [90, 30]);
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
    // FRAME-01 (2026-12-29): the three that joined them — and a quarter from each of its three months.
    [TODAY, 'this-quarter', '2031-01-01', '2031-03-31', '90 days'],
    [TODAY, 'last-month', '2030-12-01', '2030-12-31', '31 days'],
    [TODAY, 'last-30-days', '2030-12-19', '2031-01-17', '30 days'],
    [LEAP_DAY, 'this-quarter', '2032-01-01', '2032-03-31', '91 days'],
    [LEAP_DAY, 'last-month', '2032-01-01', '2032-01-31', '31 days'],
    [LEAP_DAY, 'last-30-days', '2032-01-31', '2032-02-29', '30 days'],
    [YEAR_END, 'this-quarter', '2030-10-01', '2030-12-31', '92 days'],
    [YEAR_END, 'last-month', '2030-11-01', '2030-11-30', '30 days'],
    [YEAR_END, 'last-30-days', '2030-12-02', '2030-12-31', '30 days'],
    ['2029-04-01', 'this-quarter', '2029-04-01', '2029-06-30', '91 days'],
    ['2029-08-15', 'this-quarter', '2029-07-01', '2029-09-30', '92 days'],
    ['2032-03-31', 'last-month', '2032-02-01', '2032-02-29', '29 days'],
  ];
  for (const [today, pick, from, to, days] of table) {
    assert.deepEqual(homePickSpanOf(pick, today), { from, to }, `${today} ${pick}`);
    const dates = datesOf(homeSearchOf('', homePickSpanOf(pick, today)), today);
    assert.deepEqual([dates.read, dates.daysWords, homePickOf(dates, today)], [{ from, to }, days, pick], `${today} ${pick}: read, counted and lit`);
  }
  // NEITHER PARAM: the boxes show today's year, so This year is lit. DASH-06 (2026-12-31): re-pointed — the page opens on this year; today's month, and this-month, until then.
  for (const today of [TODAY, LEAP_DAY, YEAR_END]) assert.equal(homePickOf(datesOf('', today), today), 'this-year', today);
  // TWO PICKS THAT READ ONE SPAN: the first in the order is lit. FRAME-01 (2026-12-29): no two of the four could until then.
  for (const [today, first, second] of [['2031-04-30', 'this-month', 'last-30-days'], ['2031-01-01', 'this-quarter', 'next-90-days']] as const) {
    assert.deepEqual(homePickSpanOf(first, today), homePickSpanOf(second, today), `${today}: one span`);
    assert.equal(homePickOf(datesOf(homeSearchOf('', homePickSpanOf(second, today)), today), today), first, `${today}: ${first}, not ${second}`);
  }
  // CUSTOM: dates that read a span no pick reads — a day short of a pick, a day past one, one day, a pick of another today.
  for (const [query, today] of [
    ['from=2031-01-17&to=2031-04-15', TODAY], ['from=2031-01-17&to=2031-04-17', TODAY], ['from=2031-01-02&to=2031-01-31', TODAY],
    ['from=2031-01-01&to=2031-12-30', TODAY], ['from=2031-01-17&to=2031-01-17', TODAY], ['from=2032-02-28&to=2032-05-27', LEAP_DAY],
    ['from=2030-11-01&to=2030-11-30', TODAY], ['from=2029-01-01&to=2029-12-31', TODAY], // FRAME-01 (2026-12-29): re-pointed — the month before last; December 2030, Last month's span now, until then
    ['from=2030-12-18&to=2031-01-17', TODAY], ['from=2031-01-01&to=2031-02-28', TODAY],
  ] as const) assert.equal(homePickOf(datesOf(query, today), today), 'custom', `${query} on ${today}`);
  assert.equal(CUSTOM_WORDS, 'Custom');
  // DATES THAT READ NOTHING light nothing — no pick, and not Custom.
  for (const query of ['from=2031-01-21&to=2031-01-20', 'from=2031-01-05', 'from=soon&to=2031-01-20']) assert.equal(homePickOf(datesOf(query), TODAY), null, query);
  // A pick of a today that is no day is refused by name.
  assert.throws(() => homePickSpanOf('this-year', '2031-13-01'), (e: unknown) => e instanceof HomeDatesError && e.code === 'bad-today');
});

// ── D3 · THE BAR ─────────────────────────────────────────────────────────────

/** What each pick reads on the made-up today — its words, its days in words and its span, each typed. */
const PICKED: ReadonlyArray<readonly [key: HomeDatePick, words: string, days: string, from: string, to: string]> = [
  ['this-year', 'This year', 'Jan 1 – Dec 31, 2031', '2031-01-01', '2031-12-31'],
  ['this-quarter', 'This quarter', 'Jan 1 – Mar 31, 2031', '2031-01-01', '2031-03-31'],
  ['this-month', 'This month', 'Jan 1 – Jan 31, 2031', '2031-01-01', '2031-01-31'],
  ['last-month', 'Last month', 'Dec 1 – Dec 31, 2030', '2030-12-01', '2030-12-31'],
  ['last-30-days', 'Last 30 days', 'Dec 19, 2030 – Jan 17, 2031', '2030-12-19', '2031-01-17'],
  ['next-90-days', 'Next 90 days', 'Jan 17 – Apr 16, 2031', '2031-01-17', '2031-04-16'],
  ['last-year', 'Last year', 'Jan 1 – Dec 31, 2030', '2030-01-01', '2030-12-31'],
];
const noPress = (): void => assert.fail('nothing is pressed in a draw');
/** The panel's inside, drawn, for the dates the address holds and what its two boxes hold. */
const panelHtml = (address: string, boxes: string): string => renderToStaticMarkup(createElement(HomeDatesPanel, { lit: homePickOf(datesOf(address), TODAY), typed: datesOf(boxes), today: TODAY, onPick: noPress, onBox: noPress, onApply: noPress }));
/** Its rows — each pick's key, words, days and whether it is pressed — and its two boxes, each a side and what it holds. */
const rowsOf = (html: string): string[][] => [...html.matchAll(/<button type="button" aria-pressed="(true|false)" [^>]*data-home-date-pick="([^"]*)">([^<]*)<span>([^<]*)<\/span><\/button>/g)].map((m) => [m[2], m[3], m[4], m[1]]);
const boxesOf = (html: string): string[][] => [...html.matchAll(/<label>([^<]*)<input type="date" data-home-date-box="([^"]*)" value="([^"]*)"\/><\/label>/g)].map((m) => [m[1], m[2], m[3]]);
const applyIn = (html: string): string => /<button type="submit"[^>]*>/.exec(html)?.[0] ?? assert.fail('the panel has its Apply');

// FRAME-01 (2026-12-29): re-pointed — the bar is a button and a panel. Until then its view drew one list of the four picks and Custom, and the two boxes beside it while the dates were custom, read nothing or the viewer chose Custom; and a changed box wrote the address at once.
test('D3 THE BAR — its panel, drawn: the seven picks, each with the days it means today, the one the address is on pressed; then a From box and a Through box, the days they hold, and Apply, which cannot be pressed while they read nothing; and its own code, run: nothing before the browser’s today is known; one button that says the pick, Custom, or the dates’ own name when they read nothing, and says a refusal beside it; a pick written at once, a box only by Apply, each with the browser’s own replace — every other param, the path and the anchor kept — and the panel shut; shut any other way, nothing written and nothing typed kept', () => {
  // THE PANEL, DRAWN, on Next 90 days, its boxes on nineteen other days.
  const html = panelHtml('from=2031-01-17&to=2031-04-16', 'from=2031-01-02&to=2031-01-20');
  assert.deepEqual(rowsOf(html), PICKED.map(([key, words, days]) => [key, words, days, String(key === 'next-90-days')]));
  assert.deepEqual(boxesOf(html), [['From', 'from', '2031-01-02'], ['Through', 'to', '2031-01-20']]);
  assert.deepEqual(HOME_DATE_BOX_NAMES, { from: 'From', to: 'Through' });
  assert.ok(html.includes(`<h3>${CUSTOM_DATES_WORDS}<small data-home-days="true">19 days</small></h3>`) && html.includes(`>${APPLY_DATES_WORDS}</button>`), html);
  assert.ok(!applyIn(html).includes('disabled') && !html.includes('role="alert"'), 'the boxes read: Apply can be pressed');
  // BOXES THAT READ NOTHING: no days, and Apply cannot be pressed; the words are said for a From past Through alone.
  for (const [boxes, words] of [['from=2031-01-21&to=2031-01-20', '<p role="alert" class="fr-list__failed">From is after Through</p>'], ['from=&to=2031-01-20', ''], ['from=2031-01-05', '']] as const) {
    const refused = panelHtml('', boxes);
    assert.ok(applyIn(refused).includes(' disabled=""') && !refused.includes('data-home-days'), boxes);
    assert.deepEqual([...refused.matchAll(/<p role="alert"[^>]*>[^<]*<\/p>/g)].map((m) => m[0]).join(''), words, boxes);
  }
  // THE BUTTON'S WORDS: the pick, Custom, or the dates' own name.
  assert.deepEqual([...PICKED.map(([key]) => homeDatesWordsOf(key)), homeDatesWordsOf('custom'), homeDatesWordsOf(null)], [...PICKED.map(([, words]) => words), CUSTOM_WORDS, 'Dates']);
  assert.deepEqual([HOME_DATES_NAME, HOME_DATES_TITLE], ['Dates', 'Reporting period']);

  // ITS OWN CODE, RUN: nothing before the browser's today; then the button, and the panel shut.
  const bar = barOver('keep=kite&from=2031-01-05&to=2031-01-20', '#made-up');
  assert.deepEqual([bar.draw().words, bar.draw().lit, bar.draw().refused, bar.draw().open, bar.draw().panel], [CUSTOM_WORDS, 'custom', null, false, null]);
  assert.equal(bar.passes[0], null, 'nothing is drawn before the browser’s today is known');
  // OPENED: the boxes on the address's own dates. A BOX: what is typed is held by the panel alone — nothing is written.
  assert.deepEqual(bar.opened().typed, datesOf('from=2031-01-05&to=2031-01-20'));
  bar.draw().panel?.onBox('to', '2031-05-01');
  assert.deepEqual([bar.draw().panel?.typed, bar.draw().panel?.lit, bar.draw().open], [datesOf('from=2031-01-05&to=2031-05-01'), 'custom', true]);
  assert.deepEqual(bar.replaced, [], 'a box writes no address');
  // SHUT ANY OTHER WAY: nothing is written, and the panel opens on the address's own dates again.
  bar.draw().shut();
  assert.deepEqual([bar.draw().open, bar.draw().panel], [false, null]);
  assert.deepEqual(bar.opened().typed, datesOf('from=2031-01-05&to=2031-01-20'), 'what was typed went with the panel');
  // APPLY: the pair in the boxes written once, every other param, the path and the anchor kept, and the panel shut.
  bar.draw().panel?.onBox('to', '2031-05-01');
  bar.draw().panel?.onApply();
  assert.deepEqual([bar.replaced, bar.draw().open], [['/home?keep=kite&from=2031-01-05&to=2031-05-01#made-up'], false]);
  // EVERY PICK: its span written at once, the panel shut, and the button says it.
  for (const [key, words, , from, to] of PICKED) {
    bar.opened().onPick(key);
    assert.equal(bar.replaced.at(-1), `/home?keep=kite&from=${from}&to=${to}#made-up`, key);
    assert.deepEqual([bar.draw().words, bar.draw().lit, bar.draw().open], [words, key, false]);
  }
  assert.equal(bar.replaced.length, 1 + PICKED.length, 'one replace a pick or an Apply, and no other');
  // WITH NEITHER PARAM a box holds both sides: the year the boxes showed, with that side changed. DASH-06 (2026-12-31): re-pointed — the page opens on this year; This month, and through 2031-01-31, until then.
  const blank = barOver('keep=kite');
  assert.equal(blank.draw().words, 'This year', 'the page opens on this year');
  blank.opened().onBox('from', '2031-01-09');
  blank.draw().panel?.onApply();
  assert.deepEqual(blank.replaced, ['/home?keep=kite&from=2031-01-09&to=2031-12-31']);
  assert.deepEqual(homePairWith(pairOf(''), 'to', '2031-01-25', TODAY), { from: '2031-01-01', to: '2031-01-25' });
  // THE ADDRESS'S OWN DATES REFUSED: said beside the button, a full stop after each; no pick named, and nothing mended.
  for (const [query, said] of [
    ['from=2031-01-21&to=2031-01-20', 'From is after Through.'],
    ['from=soon&to=later', '?from= is not a day (YYYY-MM-DD). ?to= is not a day (YYYY-MM-DD).'],
  ] as const) {
    const refused = barOver(query);
    assert.deepEqual([refused.draw().words, refused.draw().lit, refused.draw().refused, refused.opened().typed, refused.replaced], ['Dates', 'none', said, datesOf(query), []], query);
  }
  // What the bar imports, and how it writes: one replace, no router, no storage.
  assert.deepEqual([...new Set(bar.required)].sort(), ['@/components/shell/FrameDialog', '@/lib/home/homeBanner', '@/lib/home/homeDates', '@/lib/localToday', 'lucide-react', 'next/navigation', 'react']);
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
  // THE OLD FOUR ALONE read nothing: the page is on today's year, as with no param at all. DASH-06 (2026-12-31): re-pointed — on today's month, through 2031-01-31, until then.
  const alone = cardsOver(OLD_FOUR);
  alone.draw();
  assert.deepEqual(asks(alone.asked), ['sheet 2031-01-01 → 2031-12-31', 'sheet 2031-01-01 → 2031-12-31', 'income 2031-01-01 → 2031-12-31', 'income 2031-01-01 → 2031-12-31']);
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
  assert.deepEqual([count(code(BAR), 'type="date"'), count(code(BAR), '{HOME_DATE_SIDES.map((side) => (')], [1, 1], 'the one bar holds the two boxes'); // FRAME-01 (2026-12-29): re-pointed — one box typed, drawn for each side; two typed until then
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

test('D5 THE HOME — AnswersClient mounts the bar once, in the band over the page, before its main (FRAME-01, 2026-12-29: first in the main, after the profile alert, until then), in its own Suspense boundary, above the statements, with a dated note; the home month law names it first, and its own mount lines, run, pass the page and refuse the bar mounted after the statements (STATEMENTS-02, 2026-12-20: above the compare cards, and after the cards, until then)', () => {
  const answers = code(ANSWERS);
  assert.equal(count(answers, "import HomeDatesBar from '@/components/home/HomeDatesBar';"), 1, 'imported once');
  assert.equal(count(answers, '<HomeDatesBar />'), 1, 'mounted once');
  assert.match(answers, /<HomeBanner>\s*<Suspense>\s*<HomeDatesBar \/>\s*<\/Suspense>\s*<\/HomeBanner>/, 'in the band, in its own boundary'); // FRAME-01 (2026-12-29): re-pointed — in the main, in its wrapper data-home-dates-mount, until then
  const main = answers.slice(answers.indexOf('<main'), answers.indexOf('</main>'));
  assert.deepEqual([...main.matchAll(/<([A-Z]\w*)\b/g)].map((m) => m[1]), ['Suspense', 'HomeStatements', 'Suspense', 'HomeBlog'], 'not in the main: the statements, each in its own boundary, the owner’s blog box under them (FRAME-01, 2026-12-29: the bar first in it until then; REELS-01, 2026-12-22: the statements last until then; STATEMENTS-02, 2026-12-20: the compare cards, the statement card, the balance sheets and the checks until then; WORTH-01, 2026-12-20: the statement card last before that; STATEMENTS-01, 2026-12-20: the month cards in its place before that)'); // REELS-01 (2026-12-22): re-pointed — the blog box third, in its own boundary, the owner's alone ({isAdmin && (…)}); ['Suspense', 'HomeDatesBar', 'Suspense', 'HomeStatements'] until then // STATEMENTS-02 (2026-12-20): re-pointed — ['Suspense', 'HomeDatesBar', 'Suspense', 'HomeCompareCards', 'Suspense', 'HomeStatementCard', 'Suspense', 'HomeBalanceSheets', 'Suspense', 'HomeChecks'] until then. WORTH-01 (2026-12-20): re-pointed — the balance sheets and the checks after the statement card. STATEMENTS-01 (2026-12-20): re-pointed — 'HomeMonthCards' last until then // FRAME-01 (2026-12-29): re-pointed — ['Suspense', 'HomeDatesBar', 'Suspense', 'HomeStatements', 'Suspense', 'HomeBlog'] until then
  assert.ok(answers.indexOf('<HomeDatesBar />') > -1 && answers.indexOf('<HomeDatesBar />') < answers.indexOf('<main'), 'before the main'); // FRAME-01 (2026-12-29): re-pointed — after the profile alert, in the main, until then
  assert.ok(comments(ANSWERS).includes('DATES-01 (Alex, 2026-12-20): ONE DATES BAR'), 'the mount is dated');
  // THE LAW NAMES IT FIRST.
  assert.match(comments(LAW), /1\. THE MOUNT on \/home: \/home mounts the dates bar, then the statements, then — for the owner alone — the blog box — REELS-01 \(Alex, 2026-12-22\): <HomeDatesBar \/> then <HomeStatements \/> then <HomeBlog \/>, each once, each in its Suspense boundary, the only components in the page's <main>, in that order, the third inside `\{isAdmin && \(` alone, in its wrapper data-home-blog-mount \(STATEMENTS-02, Alex, 2026-12-20: <HomeDatesBar \/> then <HomeStatements \/> until then; WORTH-01, Alex, 2026-12-20: <HomeDatesBar \/> then <HomeCompareCards \/> then <HomeStatementCard \/> then <HomeBalanceSheets \/> then <HomeChecks \/> until then; STATEMENTS-01, Alex, 2026-12-20: <HomeDatesBar \/> then <HomeCompareCards \/> then <HomeStatementCard \/> until then; DATES-01, Alex, 2026-12-20: <HomeDatesBar \/> then <HomeCompareCards \/> then <HomeMonthCards \/> until then/); // REELS-01 (2026-12-22): re-pointed — the clause names the blog box third, the owner's alone; '… then the statements — STATEMENTS-02 (Alex, 2026-12-20): <HomeDatesBar /> then <HomeStatements />, … in that order (WORTH-01, …' until then // STATEMENTS-02 (2026-12-20): re-pointed — '… then the compare cards, then the statement card, then the balance sheets, then the checks — WORTH-01 (Alex, 2026-12-20): <HomeDatesBar /> then <HomeCompareCards /> then <HomeStatementCard /> then <HomeBalanceSheets /> then <HomeChecks />, …' until then. WORTH-01 (2026-12-20): re-pointed — '… then the statement card — STATEMENTS-01 (Alex, 2026-12-20): <HomeDatesBar /> then <HomeCompareCards /> then <HomeStatementCard />, …' until then. STATEMENTS-01 (2026-12-20): re-pointed — '… then the month cards — DATES-01 (Alex, 2026-12-20): <HomeDatesBar /> then <HomeCompareCards /> then <HomeMonthCards />, …' until then
  const law = code(LAW);
  assert.ok(law.includes("mainTags.join(' ') === 'HomeStatements HomeBlog'") && law.includes("hmAnswers.indexOf('<main') > datesBarAt") && law.includes('statementsAt > datesBarAt'), 'the check puts the bar first, before the main'); // FRAME-01 (2026-12-29): re-pointed — 'HomeDatesBar HomeStatements HomeBlog', the bar in the main, until then // REELS-01 (2026-12-22): re-pointed — 'HomeDatesBar HomeStatements HomeBlog'; 'HomeDatesBar HomeStatements' until then // STATEMENTS-02 (2026-12-20): re-pointed — 'HomeDatesBar HomeCompareCards HomeStatementCard HomeBalanceSheets HomeChecks' and 'compareCardsAt > datesBarAt' until then. WORTH-01 (2026-12-20): re-pointed — 'HomeDatesBar HomeCompareCards HomeStatementCard' until then. STATEMENTS-01 (2026-12-20): re-pointed — 'HomeDatesBar HomeCompareCards HomeMonthCards' until then
  assert.equal(count(law, "if (!/<Suspense>\\s*<HomeDatesBar \\/>\\s*<\\/Suspense>/.test(hmAnswers))"), 1, 'and in its boundary');
  assert.equal(law.split('\n').filter((line) => line.startsWith('if (hmViolations === 0) console.log(`✔ The home month law passed — /home mounts the dates bar, then the statements, then — for the owner alone — the blog box:')).length, 1, 'the pass line says so'); // REELS-01 (2026-12-22): re-pointed — '… /home mounts the dates bar, then the statements:' until then // STATEMENTS-02 (2026-12-20): re-pointed — '… then the compare cards, then the statement card, then the balance sheets, then the checks:' until then. WORTH-01 (2026-12-20): re-pointed — '… then the statement card:' until then. STATEMENTS-01 (2026-12-20): re-pointed — '… then the month cards:' until then
  // ITS OWN MOUNT LINES, RUN: the page as it stands passes; the bar after the statements is refused, by name, and so is the bar back at the head of the main (FRAME-01, 2026-12-29).
  assert.deepEqual(mountLawOver(answers), []);
  const barMount = '<Suspense>\n            <HomeDatesBar />\n          </Suspense>'; // FRAME-01 (2026-12-29): re-pointed — with its wrapper in the main until then
  assert.equal(count(answers, barMount), 1, 'the bar’s mount');
  const statementsMount = /<div className="mb-6 sm:mb-8" data-home-statements-mount>\s*<Suspense>\s*<HomeStatements \/>\s*<\/Suspense>\s*<\/div>/.exec(answers)?.[0] ?? assert.fail('the statements’ mount'); // STATEMENTS-02 (2026-12-20): re-pointed — the compare cards’ mount (data-home-compare-cards-mount, <HomeCompareCards />) until then
  const swapped = answers.replace(barMount, '').replace(statementsMount, `${statementsMount}${barMount}`); // FRAME-01 (2026-12-29): re-pointed — taken out of the band and put after the statements; the two mounts swapped in the main until then // STATEMENTS-02 (2026-12-20): re-pointed — cardsMount until then
  const back = mountLawOver(answers.replace(barMount, '').replace('<main className="fr-page">', `<main className="fr-page">${barMount}`));
  assert.ok(back.length === 1 && back[0].startsWith(`${ANSWERS} mounts [HomeDatesBar HomeStatements HomeBlog] in its main — `), back.join('\n'));
  const said = mountLawOver(swapped);
  assert.equal(said.length, 1);
  assert.ok(said[0].startsWith(`${ANSWERS} mounts [HomeStatements HomeDatesBar HomeBlog] in its main — REELS-01 (Alex, 2026-12-22): /home mounts the dates bar, then the statements, then — for the owner alone — the blog box, each once, nothing beside them`), said[0]); // REELS-01 (2026-12-22): re-pointed — the law's words name the blog box third, and the main's tags it last; '… — STATEMENTS-02 (Alex, 2026-12-20): /home mounts the dates bar, then the statements, each once, nothing beside them' until then // STATEMENTS-02 (2026-12-20): re-pointed — '[HomeCompareCards HomeDatesBar HomeStatementCard HomeBalanceSheets HomeChecks] in its main — WORTH-01 (Alex, 2026-12-20): … then the checks' until then. WORTH-01 (2026-12-20): re-pointed — '[HomeCompareCards HomeDatesBar HomeStatementCard] in its main — STATEMENTS-01 (Alex, 2026-12-20): … then the statement card' until then. STATEMENTS-01 (2026-12-20): re-pointed — '[HomeCompareCards HomeDatesBar HomeMonthCards] in its main — DATES-01 (Alex, 2026-12-20): … then the month cards' until then
});
