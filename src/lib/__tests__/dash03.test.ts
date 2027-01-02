/**
 * DASH-03 (2026-12-27): THE DASHBOARD'S BANNER, AND ITS DATES AS ONE LIST. The leaf (src/lib/home/homeBanner.ts) holds a
 * span's words, the line under the page's name and the path of the band's picture; the band
 * (src/components/home/HomeBanner.tsx) draws the page's name, that line and the picture, reading the address and the
 * browser's today and writing nothing; the home (src/components/answers/AnswersClient.tsx) mounts it once, above the rail's
 * row, outside the main; the dates bar (src/components/home/HomeDatesBar.tsx) draws its picks and Custom as one list —
 * its markup and its own code, run, are held by dates01.test.ts D3, re-pointed by this step.
 *   N1 THE WORDS · N2 THE BAND, DRAWN · N3 ITS OWN CODE, RUN · N4 THE HOME · N5 THE CLASSES.
 * Made-up everything: the todays and the spans (all between 2029 and 2032), a view's title and line — no day, place, plan
 * or amount of anyone's. React, for the band's own code, is a stand-in: state cells and effects (dates01.test.ts's way).
 * Per PINS-01 it pins only this step's own files; of globals.css it reads by name only.
 *
 * FRAME-01 (2026-12-29): re-pointed, N1 to N5 — the look they held left. Every signed-in page has a band of the frame's now
 * (src/components/shell/PageBand.tsx), with no picture in it; the banner says the Dashboard's words to that band and hands it
 * the dates, one button that opens a panel. Each of the five keeps its name's head and holds what stands of its subject; the
 * band, the panel and their classes are src/lib/__tests__/frame01.test.ts's.
 *
 * DASH-08 (2027-01-01): re-pointed, N2 and N3 — the banner sets two buttons of its own in the band, one at each side of what it is handed; what
 * they do is src/lib/__tests__/dash08.test.ts's.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
Object.assign(globalThis, { React }); // the view's JSX reads React as a global under tsx (dates01.test.ts's way)
import { code, comments } from '../sourceText';
import { FUNCTIONAL_CURRENCY } from '../books/functionalCurrency';
import * as bannerLeaf from '../home/homeBanner';
import { HOME_SPAN_DASH, HomeBannerError, homeBannerLine, homeSpanWords } from '../home/homeBanner';
import * as datesLeaf from '../home/homeDates';
import { HOME_NAME } from '../home/homeName';
import * as pagesLeaf from '../home/dashboardPages'; // DASH-09 (2027-01-02): the leaf of the Dashboard's pages — the banner read the name's own leaf until then
import { HOME_PAGES, HOME_PAGE_NAMES, homePagePath } from '../home/dashboardPages';
import { ANSWERS_HOME } from '../answers';
import PageBand from '@/components/shell/PageBand'; // FRAME-01 (2026-12-29): the frame's band — HomeBannerView, the banner's own, until then

const LEAF = 'src/lib/home/homeBanner.ts';
const BANNER = 'src/components/home/HomeBanner.tsx';
const BAR = 'src/components/home/HomeDatesBar.tsx';
const ANSWERS = 'src/components/answers/AnswersClient.tsx';
const GLOBALS = 'src/app/globals.css';
const FRAME = 'src/components/shell/frame.css'; // FRAME-01 (2026-12-29): the frame's stylesheet

/** The made-up today: a day of a 31-day month. */
const TODAY = '2031-01-17';
const count = (text: string, piece: string): number => text.split(piece).length - 1;

// ── N1 · THE WORDS ───────────────────────────────────────────────────────────

test('N1 THE WORDS — a day is its month’s first three letters and its number with no leading nought; one day is said with its year, two days of one year say the year once after the last, two years say each; a day that names no month is refused by name; the line is the span’s words and the books’ currency, a phrase each, and the currency alone when no span is read (FRAME-01, 2026-12-29: one string, the join of the house between the two, until then); the leaf holds no picture, is pure, imports three things and types no currency', () => {
  assert.equal(HOME_SPAN_DASH, ' – ', 'the dash, a space each side');
  // A YEAR · TWO MONTHS OF ONE YEAR · ONE MONTH · TWO YEARS · ONE DAY.
  assert.equal(homeSpanWords({ from: '2031-01-01', to: '2031-12-31' }), 'Jan 1 – Dec 31, 2031');
  assert.equal(homeSpanWords({ from: '2030-03-09', to: '2030-04-10' }), 'Mar 9 – Apr 10, 2030');
  assert.equal(homeSpanWords({ from: '2032-02-01', to: '2032-02-29' }), 'Feb 1 – Feb 29, 2032');
  assert.equal(homeSpanWords({ from: '2029-12-15', to: '2030-01-14' }), 'Dec 15, 2029 – Jan 14, 2030');
  assert.equal(homeSpanWords({ from: '2031-01-01', to: '2031-01-01' }), 'Jan 1, 2031');
  assert.equal(homeSpanWords({ from: '2030-10-20', to: '2030-10-20' }), 'Oct 20, 2030');
  // EACH OF THE TWELVE MONTHS by its three letters, and a number under ten with no nought before it.
  const letters = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  for (const [i, three] of letters.entries()) {
    const day = `2031-${String(i + 1).padStart(2, '0')}-07`;
    assert.equal(homeSpanWords({ from: day, to: day }), `${three} 7, 2031`, day);
    assert.equal(homeSpanWords({ from: '2030-06-05', to: day }), `Jun 5, 2030 – ${three} 7, 2031`, `to ${day}`);
  }
  // A DAY THAT NAMES NO MONTH: refused by name, the day named — the first day or the last, a 13th month or a month 00.
  for (const [span, day] of [
    [{ from: '2031-13-01', to: '2031-13-09' }, '2031-13-01'], [{ from: '2031-00-04', to: '2031-01-09' }, '2031-00-04'],
    [{ from: '2031-01-04', to: '2031-13-09' }, '2031-13-09'], [{ from: '2031-01-04', to: '2031-00-09' }, '2031-00-09'],
  ] as const) {
    assert.throws(() => homeSpanWords(span), (e: unknown) => e instanceof HomeBannerError && e.name === 'HomeBannerError' && e.code === 'no-month' && e.message === `HOME BANNER: "${day}" names no month`, day);
    assert.throws(() => homeBannerLine(span), HomeBannerError, `${day}: the line refuses it too`);
  }
  // THE LINE: the span's words, then the books' currency; with no span, the currency alone — no span is made up. FRAME-01 (2026-12-29): re-pointed — a list of phrases; one string until then, and the picture's path beside it.
  assert.deepEqual(homeBannerLine({ from: '2031-01-01', to: '2031-12-31' }), ['Jan 1 – Dec 31, 2031', FUNCTIONAL_CURRENCY]);
  assert.deepEqual(homeBannerLine({ from: '2030-10-20', to: '2030-10-20' }), ['Oct 20, 2030', FUNCTIONAL_CURRENCY]);
  assert.deepEqual(homeBannerLine(null), [FUNCTIONAL_CURRENCY]);
  // BY SOURCE: three imports; the currency read, never typed; pure; no picture.
  const leaf = code(LEAF);
  assert.deepEqual(leaf.split('\n').filter((line) => line.startsWith('import ')), [
    "import { FUNCTIONAL_CURRENCY } from '@/lib/books/functionalCurrency';",
    "import type { HomeSpan } from './homeDates';",
    "import { MONTH_NAMES } from './monthCards';", // FRAME-01 (2026-12-29): re-pointed — NOTE_JOIN beside it until then; the band puts the dot between two phrases
  ]);
  assert.equal(count(leaf, 'import '), 3, 'three imports, and no other');
  assert.equal(count(leaf, 'FUNCTIONAL_CURRENCY'), 3, 'the currency: imported, and read for a span and for none');
  assert.doesNotMatch(leaf, new RegExp(`\\b${FUNCTIONAL_CURRENCY}\\b`), 'its value is typed nowhere in the leaf');
  assert.doesNotMatch(leaf, /prisma|\bfetch\(|new Date\b|Date\.now|process\.env|from 'react'|window\.|document\.|localStorage/, 'the leaf is pure: no database, network, clock, environment or React');
  assert.doesNotMatch(leaf, /hero-castle|PICTURE/, 'no picture'); // FRAME-01 (2026-12-29): re-pointed — its path, typed once, until then
});

// ── N2 · THE BAND, DRAWN ─────────────────────────────────────────────────────

test('N2 THE BAND, DRAWN — the page’s name is its one h1 and each phrase of the line stands under it, then what the band is handed; no picture is drawn, and the banner’s own file draws nothing but the frame’s band and two buttons in it (DASH-08, 2027-01-01: the band alone until then) (FRAME-01, 2026-12-29: a view of its own, with the public hero’s picture and its fade, whole, until then)', () => {
  const html = renderToStaticMarkup(createElement(PageBand, { title: HOME_NAME, line: homeBannerLine({ from: '2031-01-05', to: '2031-01-20' }) }, createElement('i', null, 'the dates')));
  assert.match(html, new RegExp(`<h1 [^>]*>${HOME_NAME}</h1><p [^>]*><span>Jan 5 – Jan 20, 2031</span>.*<span>${FUNCTIONAL_CURRENCY}</span></p></div><div [^>]*><i>the dates</i></div>`));
  assert.deepEqual([count(html, '<h1'), count(html, '<img')], [1, 0]);
  assert.deepEqual([...code(BANNER).matchAll(/<([A-Z][A-Za-z]*|[a-z]+)[ >]/g)].map((m) => m[1]).filter((tag) => tag !== 'string'), ['PageBand', 'HideAmounts', 'ExportReport'], 'three elements in the file: the band, and the two buttons in it'); // DASH-08 (2027-01-01): re-pointed — one, the band, until then
});

// ── N3 · ITS OWN CODE, RUN ───────────────────────────────────────────────────

/** React's state and effects, stood in: cells and effects held across draws; a draw's effects run after it, and a state they set draws again. Every pass's output is kept. */
function standInReact() {
  const cells: unknown[] = [];
  const effects: Array<{ deps: readonly unknown[] }> = [];
  const passes: unknown[] = [];
  let cell = 0;
  let effect = 0;
  let queued: Array<() => void> = [];
  let dirty = false;
  const useState = (init: unknown): [unknown, (next: unknown) => void] => {
    const at = cell;
    cell += 1;
    if (at === cells.length) cells.push(init);
    return [cells[at], (next: unknown): void => {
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
      run();
      effects[at] = { deps };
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

interface BandDrawn { readonly type: unknown; readonly props: { readonly title: string; readonly line: readonly string[]; readonly children?: unknown } } // FRAME-01 (2026-12-29): re-pointed — the line a list, and what the band is handed
/** The band, stood in: the banner draws this — and in it, DASH-08 (2027-01-01), the two buttons, stood in too — and nothing else. */
const BandStandIn = (): null => null;
const HideStandIn = (): null => null;
const ExportStandIn = (): null => null;
/** The band's own code over stand-ins: React's state and effects, the address, the browser's today — every import handed in by name. DASH-09 (2027-01-02): re-pointed — it is handed where it stands too, /home when that is not said, and the leaf of the Dashboard's pages. */
function bandOver(query: string, at: string | null = ANSWERS_HOME) {
  const react = standInReact();
  let address = query;
  const replaced: string[] = [];
  const todayReads: number[] = [];
  const window = { location: { search: '', pathname: '/home', hash: '' }, history: { replaceState: (_s: unknown, _t: string, url: string): void => { replaced.push(url); } } };
  const modules: Readonly<Record<string, unknown>> = {
    react: { useState: react.useState, useEffect: react.useEffect },
    'next/navigation': { usePathname: (): string | null => at, useSearchParams: (): URLSearchParams => new URLSearchParams(address) }, // DASH-09 (2027-01-02)
    '@/components/home/HomeBandButtons': { HideAmounts: HideStandIn, ExportReport: ExportStandIn }, // DASH-08 (2027-01-01)
    '@/components/shell/PageBand': { __esModule: true, default: BandStandIn }, // FRAME-01 (2026-12-29)
    '@/lib/home/homeBanner': bannerLeaf,
    '@/lib/home/homeDates': datesLeaf,
    '@/lib/home/dashboardPages': pagesLeaf, // DASH-09 (2027-01-02): re-pointed — the name's own leaf until then
    '@/lib/localToday': { localToday: (): string => { todayReads.push(react.passes.length); return TODAY; } },
  };
  const required: string[] = [];
  const hand = (name: string): unknown => {
    required.push(name);
    if (!Object.hasOwn(modules, name)) assert.fail(`${BANNER} imports ${name}, and this test hands it no such thing`);
    return modules[name];
  };
  const js = ts.transpileModule(code(BANNER), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React } }).outputText;
  const exported: { default?: (props: { children?: unknown }) => BandDrawn | null } = {}; // DASH-09 (2027-01-02): re-pointed — or nothing, at an address that is none of the pages
  new Function('require', 'exports', 'React', 'window', js)(hand, exported, React, window);
  const component = exported.default ?? assert.fail(`${BANNER} has a default export`);
  /** What it draws, settled: a band, or nothing. */
  const drawn = (): BandDrawn | null => react.render(() => component({ children: 'what the banner is handed' }));
  return { draw: (): BandDrawn => drawn() ?? assert.fail(`${at}: a band is drawn`), drawn, move: (next: string): void => { address = next; }, passes: react.passes as BandDrawn[], replaced, required, todayReads };
}

test('N3 ITS OWN CODE, RUN — the first draw holds the page’s name and the currency alone; the next, the address’s span; the address moved, the line follows; neither param, today’s year (DASH-06, 2026-12-31: today’s month until then); refused addresses, the currency alone; it draws the frame’s band and hands it what it is handed (FRAME-01, 2026-12-29: its own view, handed nothing, until then), a button of its own at each side (DASH-08, 2027-01-01), imports eight things (seven until DASH-08), reads the clock on mount alone and writes nothing; its name is the page’s at its address, each page under the Dashboard its own, and an address of none has no band (DASH-09, 2027-01-02)', () => {
  const lineOver = (query: string): readonly string[] => bandOver(query).draw().props.line;
  const band = bandOver('keep=kite&from=2031-01-05&to=2031-01-20');
  const drawn = band.draw();
  // THE FIRST DRAW, before the browser's today is known: the name and the currency alone — the band is there at once.
  assert.deepEqual(band.passes.map(({ props }) => props.line), [[FUNCTIONAL_CURRENCY], ['Jan 5 – Jan 20, 2031', FUNCTIONAL_CURRENCY]], 'before the day is known, and after');
  const inTheBand = (drawn.props.children as readonly unknown[]).map((child) => (React.isValidElement(child) ? child.type : child)); // DASH-08 (2027-01-01)
  assert.deepEqual([drawn.type, drawn.props.title, inTheBand], [BandStandIn, HOME_NAME, [HideStandIn, 'what the banner is handed', ExportStandIn]], 'the frame’s band, the page’s name, and what it is handed between the two buttons'); // DASH-08 (2027-01-01): re-pointed — what it is handed, by itself, until then
  // THE ADDRESS MOVED (the dates bar's replace): the line follows.
  band.move('from=2031-12-15&to=2032-01-14');
  assert.deepEqual(band.draw().props.line, ['Dec 15, 2031 – Jan 14, 2032', FUNCTIONAL_CURRENCY]);
  assert.deepEqual(band.todayReads, [1], 'the browser’s today is read once, after the first draw — never while drawing');
  // NEITHER PARAM: today's year. REFUSED ADDRESSES: nothing is read, so the currency alone — no span is made up. DASH-06 (2026-12-31): re-pointed — the page opens on this year; today's month, Jan 1 – Jan 31, 2031, until then.
  assert.deepEqual(lineOver('keep=kite'), ['Jan 1 – Dec 31, 2031', FUNCTIONAL_CURRENCY]);
  for (const refused of ['from=2031-01-21&to=2031-01-20', 'from=2031-01-05&to=soon', 'to=2031-01-20']) assert.deepEqual(lineOver(refused), [FUNCTIONAL_CURRENCY], refused);
  // ITS EIGHT IMPORTS; it writes nothing. DASH-08 (2027-01-01): re-pointed — seven until then, the two buttons' file the eighth.
  assert.deepEqual([...new Set(band.required)].sort(), ['@/components/home/HomeBandButtons', '@/components/shell/PageBand', '@/lib/home/dashboardPages', '@/lib/home/homeBanner', '@/lib/home/homeDates', '@/lib/localToday', 'next/navigation', 'react']); // DASH-09 (2027-01-02): re-pointed — eight still: the leaf of the Dashboard's pages, where the name's own leaf was
  assert.deepEqual(band.replaced, [], 'it writes no address');
  const banner = code(BANNER);
  assert.doesNotMatch(banner, /replaceState|pushState|useRouter|router\.|localStorage|sessionStorage|document\.cookie|indexedDB|\bfetch\(/, 'it writes nothing and reads no route');
  assert.equal(count(banner, 'return <PageBand title={HOME_PAGE_NAMES[page]} line={homeBannerLine(span)}><HideAmounts />{children}<ExportReport /></PageBand>;'), 1); // DASH-08 (2027-01-01): re-pointed — {children} alone in the band until then // DASH-09 (2027-01-02): re-pointed — titled by the page at the address; by HOME_NAME, on every address, until then
  // DASH-09 (2027-01-02): THE PAGE AT THE ADDRESS names the band — the Dashboard and each page under it, its own name over the same line — and an address that is none of them has no band: nothing is drawn, on the first draw and after it.
  const dated = 'from=2031-01-05&to=2031-01-20';
  assert.deepEqual(HOME_PAGES.map((page) => { const { type, props } = bandOver(dated, homePagePath(page)).draw(); return [type, props.title, props.line]; }), HOME_PAGES.map((page) => [BandStandIn, HOME_PAGE_NAMES[page], ['Jan 5 – Jan 20, 2031', FUNCTIONAL_CURRENCY]]));
  assert.deepEqual([HOME_PAGES.length, new Set(HOME_PAGES.map((page) => HOME_PAGE_NAMES[page])).size], [6, 6], 'six pages, six names'); // DASH-10 (2027-01-02): re-pointed — the page of your travel is the sixth, and the line above draws its band by its own name; five pages and five names until then
  for (const none of [`${ANSWERS_HOME}/made-up`, `${ANSWERS_HOME}/`, `${ANSWERS_HOME}/Personal`, '/made-up', '/', null]) {
    const nowhere = bandOver(dated, none);
    assert.deepEqual([nowhere.drawn(), nowhere.passes], [null, [null, null]], `${none}: no band`);
  }
});

// ── N4 · THE HOME ────────────────────────────────────────────────────────────

test('N4 THE HOME — AnswersClient imports the banner once and mounts it once: after the checkout banner, in a boundary of its own, before the row of the rail and the main; the dates stand in it (FRAME-01, 2026-12-29: first in the main until then), so the main holds the other two, as they were; the mount is dated', () => {
  const page = code(ANSWERS);
  assert.equal(count(page, "import HomeBanner from '@/components/home/HomeBanner';"), 1, 'imported once');
  assert.match(page, /<CheckoutResultBanner \/>[\s{}]*<Suspense>\s*<HomeBanner>\s*<Suspense>\s*<HomeDatesBar \/>\s*<\/Suspense>\s*<\/HomeBanner>\s*<\/Suspense>\s*<div className="flex flex-1 flex-col sm:flex-row">\s*<Rail /, 'after the checkout banner (its notes between them, which leave their braces), in its boundary, before the rail’s row');
  assert.equal(count(page, '<HomeBanner>'), 1, 'mounted once');
  const main = page.slice(page.indexOf('<main'), page.indexOf('</main>'));
  assert.deepEqual([...main.matchAll(/<([A-Z]\w*)\b/g)].map((m) => m[1]), ['Suspense', 'HomeStatements', 'Suspense', 'HomeBlog'], 'the main’s two, as they were');
  assert.ok(comments(ANSWERS).includes("DASH-03 (Alex, 2026-12-27): THE DASHBOARD'S BANNER"), 'the mount is dated');
});

// ── N5 · THE CLASSES ─────────────────────────────────────────────────────────

test('N5 THE CLASSES — every class the dates bar types is the frame’s own and has a rule in its stylesheet; the banner types none; neither file types a colour or a style, and globals.css names nothing of this step’s (FRAME-01, 2026-12-29: ten constants typed in the two files, compiled, until then)', () => {
  const bar = code(BAR);
  const typed = [...bar.matchAll(/className="([^"]*)"/g)].flatMap((m) => m[1].split(' '));
  assert.ok(typed.length > 0 && typed.every((cls) => cls.startsWith('fr-')), typed.join(' '));
  assert.equal(count(bar, 'className='), count(bar, 'className="'), 'each typed where it is worn');
  for (const cls of typed) assert.match(code(FRAME), new RegExp(`\\.${cls}(?![\\w-])`), `${cls}: ruled in the frame’s stylesheet`);
  assert.equal(count(code(BANNER), 'className'), 0, 'the banner types none');
  for (const file of [BANNER, BAR]) assert.doesNotMatch(code(file), /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|\bstyle=/, `${file}: no colour and no style`);
  for (const own of ['home-banner', 'home-date-list']) assert.ok(!code(GLOBALS).includes(own), `globals.css names no ${own}`);
});
