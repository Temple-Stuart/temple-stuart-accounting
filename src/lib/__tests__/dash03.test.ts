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
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import postcss, { type AtRule, type Declaration } from 'postcss';
import tailwindcss from 'tailwindcss';
import tailwindConfig from '../../../tailwind.config';
Object.assign(globalThis, { React }); // the view's JSX reads React as a global under tsx (dates01.test.ts's way)
import { code, comments } from '../sourceText';
import { FUNCTIONAL_CURRENCY } from '../books/functionalCurrency';
import * as bannerLeaf from '../home/homeBanner';
import { HOME_BANNER_PICTURE_SRC, HOME_SPAN_DASH, HomeBannerError, homeBannerLine, homeSpanWords } from '../home/homeBanner';
import * as datesLeaf from '../home/homeDates';
import * as nameLeaf from '../home/homeName';
import { HOME_NAME } from '../home/homeName';
import { HomeBannerView } from '@/components/home/HomeBanner';

const LEAF = 'src/lib/home/homeBanner.ts';
const BANNER = 'src/components/home/HomeBanner.tsx';
const BAR = 'src/components/home/HomeDatesBar.tsx';
const ANSWERS = 'src/components/answers/AnswersClient.tsx';
const GLOBALS = 'src/app/globals.css';

/** The made-up today: a day of a 31-day month. */
const TODAY = '2031-01-17';
const count = (text: string, piece: string): number => text.split(piece).length - 1;
const RAW_COLOUR = /#[0-9a-fA-F]{3,8}\b|\brgba?\(\s*[\d.]|\bhsla?\(\s*[\d.]/;

// The band's seven classes and the dates bar's three, as this step typed them.
const BAND = 'relative overflow-hidden border-b border-[color:var(--ts-castle-gold)] bg-[var(--ts-castle-sky)]';
const ART = 'absolute inset-y-0 right-0 w-[46%] overflow-hidden';
const PICTURE = 'absolute right-0 top-1/2 min-h-full w-[176.5%] max-w-none -translate-y-[46.5%] object-cover object-right';
const FADE = 'absolute inset-0 bg-[linear-gradient(90deg,var(--ts-castle-sky)_0%,color-mix(in_srgb,var(--ts-castle-sky)_84%,transparent)_14%,transparent_42%)]';
const WORDS = 'relative mx-auto max-w-[1800px] px-4 py-[clamp(18px,2.2vw,30px)] lg:px-6 xl:px-8';
const TITLE = 'font-[family-name:var(--font-serif)] text-[clamp(28px,3.3vw,46px)] font-[480] leading-[1.1] text-[color:var(--ts-hero-ink)]';
const LINE = 'mt-[clamp(6px,0.7vw,10px)] text-[clamp(12px,1vw,14px)] leading-[1.4] tracking-[0.02em] text-[color:var(--ts-castle-gold)]';
const BOX = 'h-11 rounded-md border border-[color:var(--ts-dash-line)] bg-[var(--ts-dash-card)] px-3 text-sm text-[color:rgb(var(--ts-castle-navy))]';
const LIST = 'h-11 cursor-pointer appearance-none rounded-md border border-[color:var(--ts-dash-line)] bg-[var(--ts-dash-card)] pl-4 pr-10 text-sm text-[color:rgb(var(--ts-castle-navy))]';
const ARROW = 'pointer-events-none absolute right-[15px] h-3 w-3 text-[color:rgb(var(--ts-castle-navy))]';
const BAND_CONSTANTS = [['BAND', BAND], ['ART', ART], ['PICTURE', PICTURE], ['FADE', FADE], ['WORDS', WORDS], ['TITLE', TITLE], ['LINE', LINE]] as const;
const BAR_CONSTANTS = [['BOX', BOX], ['LIST', LIST], ['ARROW', ARROW]] as const;

// ── N1 · THE WORDS ───────────────────────────────────────────────────────────

test('N1 THE WORDS — a day is its month’s first three letters and its number with no leading nought; one day is said with its year, two days of one year say the year once after the last, two years say each; a day that names no month is refused by name; the line is the span’s words, the join and the books’ currency, and the currency alone when no span is read; the picture is the public hero’s own file; the leaf is pure, imports three things and types no currency', () => {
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
  // THE LINE: the span's words, the join, the books' currency; with no span, the currency alone — no span is made up.
  assert.equal(homeBannerLine({ from: '2031-01-01', to: '2031-12-31' }), `Jan 1 – Dec 31, 2031 · ${FUNCTIONAL_CURRENCY}`);
  assert.equal(homeBannerLine({ from: '2030-10-20', to: '2030-10-20' }), `Oct 20, 2030 · ${FUNCTIONAL_CURRENCY}`);
  assert.equal(homeBannerLine(null), FUNCTIONAL_CURRENCY);
  // THE PICTURE: the public hero's own file, on disk.
  assert.equal(HOME_BANNER_PICTURE_SRC, '/brand/hero-castle.webp');
  assert.ok(existsSync(resolve(process.cwd(), `public${HOME_BANNER_PICTURE_SRC}`)), 'the file is on disk');
  // BY SOURCE: three imports; the currency read, never typed; pure; the path typed once.
  const leaf = code(LEAF);
  assert.deepEqual(leaf.split('\n').filter((line) => line.startsWith('import ')), [
    "import { FUNCTIONAL_CURRENCY } from '@/lib/books/functionalCurrency';",
    "import type { HomeSpan } from './homeDates';",
    "import { MONTH_NAMES, NOTE_JOIN } from './monthCards';",
  ]);
  assert.equal(count(leaf, 'import '), 3, 'three imports, and no other');
  assert.equal(count(leaf, 'FUNCTIONAL_CURRENCY'), 3, 'the currency: imported, and read for a span and for none');
  assert.doesNotMatch(leaf, new RegExp(`\\b${FUNCTIONAL_CURRENCY}\\b`), 'its value is typed nowhere in the leaf');
  assert.doesNotMatch(leaf, /prisma|\bfetch\(|new Date\b|Date\.now|process\.env|from 'react'|window\.|document\.|localStorage/, 'the leaf is pure: no database, network, clock, environment or React');
  assert.equal(count(leaf, 'hero-castle'), 1, 'the path typed once');
  assert.equal(count(leaf, "export const HOME_BANNER_PICTURE_SRC = '/brand/hero-castle.webp';"), 1);
});

// ── N2 · THE BAND, DRAWN ─────────────────────────────────────────────────────

test('N2 THE BAND, DRAWN — the view’s whole markup for a made-up title and line: the band; the picture’s box, hidden from a screen reader, holding the picture and then the fade; the words’ column holding the title as the h1 and the line as a paragraph — each class as typed; the seven constants typed once; no colour typed; the path not typed in the component', () => {
  const html = renderToStaticMarkup(createElement(HomeBannerView, { title: 'A made-up name', line: 'a made-up line' }));
  assert.equal(html, `<div class="${BAND}" data-home-banner="true"><div class="${ART}" aria-hidden="true"><img class="${PICTURE}" src="/brand/hero-castle.webp" alt=""/><div class="${FADE}"></div></div><div class="${WORDS}"><h1 class="${TITLE}">A made-up name</h1><p class="${LINE}" data-home-banner-line="true">a made-up line</p></div></div>`);
  assert.deepEqual([count(html, '<h1'), count(html, '<img'), count(html, '<p ')], [1, 1, 1]);
  // BY SOURCE: each constant typed once and read once; no colour; no path.
  const banner = code(BANNER);
  for (const [name, value] of BAND_CONSTANTS) {
    assert.equal(count(banner, `const ${name} = '${value}';`), 1, `${name} typed once`);
    assert.equal(count(banner, `className={${name}}`), 1, `${name} read once`);
  }
  assert.equal(count(banner, 'className='), BAND_CONSTANTS.length, 'no class typed in the markup');
  assert.doesNotMatch(banner, RAW_COLOUR, 'no colour typed: each is a token');
  assert.ok(!banner.includes('style='), 'no style attribute');
  assert.ok(!banner.includes('hero-castle') && !banner.includes('/brand/'), 'the path is the leaf’s, not typed here');
  assert.equal(count(banner, 'src={HOME_BANNER_PICTURE_SRC}'), 1);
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

interface BandDrawn { readonly type: { readonly name: string }; readonly props: { readonly title: string; readonly line: string } }
/** The band's own code over stand-ins: React's state and effects, the address, the browser's today — every import handed in by name. */
function bandOver(query: string) {
  const react = standInReact();
  let address = query;
  const replaced: string[] = [];
  const todayReads: number[] = [];
  const window = { location: { search: '', pathname: '/home', hash: '' }, history: { replaceState: (_s: unknown, _t: string, url: string): void => { replaced.push(url); } } };
  const modules: Readonly<Record<string, unknown>> = {
    react: { useState: react.useState, useEffect: react.useEffect },
    'next/navigation': { useSearchParams: (): URLSearchParams => new URLSearchParams(address) },
    '@/lib/home/homeBanner': bannerLeaf,
    '@/lib/home/homeDates': datesLeaf,
    '@/lib/home/homeName': nameLeaf,
    '@/lib/localToday': { localToday: (): string => { todayReads.push(react.passes.length); return TODAY; } },
  };
  const required: string[] = [];
  const hand = (name: string): unknown => {
    required.push(name);
    if (!Object.hasOwn(modules, name)) assert.fail(`${BANNER} imports ${name}, and this test hands it no such thing`);
    return modules[name];
  };
  const js = ts.transpileModule(code(BANNER), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React } }).outputText;
  const exported: { default?: () => BandDrawn } = {};
  new Function('require', 'exports', 'React', 'window', js)(hand, exported, React, window);
  const component = exported.default ?? assert.fail(`${BANNER} has a default export`);
  return { draw: (): BandDrawn => react.render(component), move: (next: string): void => { address = next; }, passes: react.passes as BandDrawn[], replaced, required, todayReads };
}

test('N3 ITS OWN CODE, RUN — the first draw holds the page’s name and the currency alone; the next, the address’s span; the address moved, the line follows; neither param, today’s month; refused addresses, the currency alone; it draws its own view, imports six things, reads the clock on mount alone and writes nothing', () => {
  const band = bandOver('keep=kite&from=2031-01-05&to=2031-01-20');
  let drawn = band.draw();
  // THE FIRST DRAW, before the browser's today is known: the name and the currency alone — the band is there at once.
  assert.deepEqual(band.passes[0].props, { title: HOME_NAME, line: FUNCTIONAL_CURRENCY });
  assert.equal(band.passes.length, 2, 'two draws: before the day is known, and after');
  assert.deepEqual(band.todayReads, [1], 'the browser’s today is read once, after the first draw — never while drawing');
  // THE NEXT: the address's span.
  assert.deepEqual(drawn.props, { title: HOME_NAME, line: `Jan 5 – Jan 20, 2031 · ${FUNCTIONAL_CURRENCY}` });
  // IT DRAWS ITS OWN VIEW — and that view, drawn, is the band.
  assert.equal(drawn.type.name, 'HomeBannerView');
  assert.equal(renderToStaticMarkup(drawn as unknown as React.ReactElement), renderToStaticMarkup(createElement(HomeBannerView, { title: HOME_NAME, line: `Jan 5 – Jan 20, 2031 · ${FUNCTIONAL_CURRENCY}` })));
  // THE ADDRESS MOVED (the dates bar's replace): the line follows.
  band.move('keep=kite&from=2030-01-01&to=2030-12-31');
  drawn = band.draw();
  assert.equal(drawn.props.line, `Jan 1 – Dec 31, 2030 · ${FUNCTIONAL_CURRENCY}`);
  band.move('from=2031-12-15&to=2032-01-14');
  assert.equal(band.draw().props.line, `Dec 15, 2031 – Jan 14, 2032 · ${FUNCTIONAL_CURRENCY}`);
  band.move('from=2031-03-09&to=2031-03-09');
  assert.equal(band.draw().props.line, `Mar 9, 2031 · ${FUNCTIONAL_CURRENCY}`);
  // NEITHER PARAM: today's month.
  band.move('keep=kite');
  assert.equal(band.draw().props.line, `Jan 1 – Jan 31, 2031 · ${FUNCTIONAL_CURRENCY}`);
  assert.equal(bandOver('').draw().props.line, `Jan 1 – Jan 31, 2031 · ${FUNCTIONAL_CURRENCY}`);
  // REFUSED ADDRESSES: nothing is read, so the currency alone — no span is made up.
  for (const refused of ['from=2031-01-21&to=2031-01-20', 'from=2031-01-05&to=soon', 'to=2031-01-20']) {
    const over = bandOver(refused).draw();
    assert.deepEqual(over.props, { title: HOME_NAME, line: FUNCTIONAL_CURRENCY }, refused);
  }
  assert.deepEqual(band.todayReads, [1], 'the day is read on mount alone');
  // ITS SIX IMPORTS; it writes nothing.
  assert.deepEqual([...new Set(band.required)].sort(), ['@/lib/home/homeBanner', '@/lib/home/homeDates', '@/lib/home/homeName', '@/lib/localToday', 'next/navigation', 'react']);
  assert.deepEqual(band.replaced, [], 'it writes no address');
  const banner = code(BANNER);
  assert.doesNotMatch(banner, /replaceState|pushState|useRouter|router\.|localStorage|sessionStorage|document\.cookie|indexedDB|\bfetch\(/, 'it writes nothing and reads no route');
  // THE SPAN READ AS TYPED; the day read in an effect that runs on mount alone; the page's name read from its leaf, never typed.
  assert.equal(count(banner, 'const span = today === null ? null : homeDatesOf(homeDatePairOf(search), today).read;'), 1);
  assert.equal(count(banner, 'const [today, setToday] = useState<string | null>(null);'), 1);
  assert.match(banner, /useEffect\(\(\) => \{\s*setToday\(localToday\(\)\);\s*\}, \[\]\);/);
  assert.equal(count(banner, 'localToday()'), 1);
  assert.equal(count(banner, 'return <HomeBannerView title={HOME_NAME} line={homeBannerLine(span)} />;'), 1);
  assert.ok(banner.includes("import { HOME_NAME } from '@/lib/home/homeName';") && !banner.includes(`'${HOME_NAME}'`) && !new RegExp(`\\b${HOME_NAME}\\b`).test(banner), 'the page’s name is its leaf’s, typed nowhere here');
});

// ── N4 · THE HOME ────────────────────────────────────────────────────────────

test('N4 THE HOME — AnswersClient imports the banner once and mounts it once: after the checkout banner, in a boundary of its own, before the row of the rail and the main — so above the main, whose three mounts are as they were; the mount is dated', () => {
  const page = code(ANSWERS);
  assert.equal(count(page, "import HomeBanner from '@/components/home/HomeBanner';"), 1, 'imported once');
  assert.equal(count(page, '<HomeBanner />'), 1, 'mounted once');
  assert.equal(count(page, 'HomeBanner'), 3, 'named by its import and its mount, and nowhere else');
  assert.match(page, /<CheckoutResultBanner \/>\s*\{\s*\}\s*<Suspense>\s*<HomeBanner \/>\s*<\/Suspense>\s*<div className="flex flex-1 flex-col sm:flex-row">\s*<Rail /, 'after the checkout banner (its note between them, which leaves its braces), in its boundary, before the rail’s row');
  assert.ok(page.indexOf('<HomeBanner />') > -1 && page.indexOf('<HomeBanner />') < page.indexOf('<Rail ') && page.indexOf('<HomeBanner />') < page.indexOf('<main'), 'above the rail and the main');
  const main = page.slice(page.indexOf('<main'), page.indexOf('</main>'));
  assert.deepEqual([...main.matchAll(/<([A-Z]\w*)\b/g)].map((m) => m[1]), ['Suspense', 'HomeDatesBar', 'Suspense', 'HomeStatements', 'Suspense', 'HomeBlog'], 'the main’s three, as they were');
  assert.ok(!main.includes('HomeBanner'), 'not in the main');
  assert.ok(comments(ANSWERS).includes("DASH-03 (Alex, 2026-12-27): THE DASHBOARD'S BANNER"), 'the mount is dated');
});

// ── N5 · THE CLASSES ─────────────────────────────────────────────────────────

/** Compile exactly these class strings with the repo's config — its theme and plugins, its content replaced by the strings (calFill.test.ts's way). A rule is kept under its selector with the escapes taken out: Tailwind writes a comma as its code point and a space. */
async function compile(raw: string): Promise<Map<string, Array<{ readonly media: string | null; readonly body: string }>>> {
  const built = await postcss([tailwindcss({ ...tailwindConfig, content: [{ raw, extension: 'html' }] })]).process('@tailwind utilities;', { from: undefined });
  const rules = new Map<string, Array<{ readonly media: string | null; readonly body: string }>>();
  built.root.walkRules((rule) => {
    const parent = rule.parent;
    const media = parent !== undefined && parent.type === 'atrule' && (parent as AtRule).name === 'media' ? (parent as AtRule).params : null;
    const body = rule.nodes.filter((node): node is Declaration => node.type === 'decl').map((decl) => `${decl.prop}: ${decl.value}`).join('; ');
    const selector = rule.selector.replace(/\\([0-9a-fA-F]{1,6}) /g, (_m, hex: string) => String.fromCodePoint(parseInt(hex, 16))).replace(/\\(.)/g, '$1');
    rules.set(selector, [...(rules.get(selector) ?? []), { media, body }]);
  });
  return rules;
}

test('N5 THE CLASSES — BOX, LIST and ARROW are typed once in the dates bar; every class of the ten constants compiles with the repo’s Tailwind config; the picture’s box is 46% wide, the picture 176.5% wide, raised 46.5%, at least its box’s height, with no max width; the fade’s whole gradient; weight 480 and the clamps; a box and the list 2.75rem tall; the six colours each read their token, the six tokens are declared in globals.css, and globals.css names nothing of this step’s; no hex in the dates bar', async () => {
  const bar = code(BAR);
  for (const [name, value] of BAR_CONSTANTS) assert.equal(count(bar, `const ${name} = '${value}';`), 1, `${name} typed once`);
  assert.deepEqual([count(bar, 'className={BOX}'), count(bar, 'className={LIST}'), count(bar, 'className={ARROW}')], [2, 1, 1], 'the two boxes, the list and its arrow');
  assert.equal(count(bar, "const CUSTOM_VALUE: HomeDatesLit = 'custom';"), 1);
  assert.equal(count(bar, "const NO_PICK = '';"), 1);
  assert.doesNotMatch(bar, /#[0-9a-fA-F]{3,8}\b/, 'no hex in the dates bar');
  assert.doesNotMatch(bar, /brand-purple|border-dashed|aria-pressed|<button/, 'the picks’ buttons and Custom’s frame are gone');
  // EVERY CLASS COMPILES — none is a silent no-op.
  const classes = [...new Set([...BAND_CONSTANTS, ...BAR_CONSTANTS].flatMap(([, value]) => value.split(' ')))];
  const rules = await compile(classes.join(' '));
  const ruleOf = (cls: string): { readonly media: string | null; readonly body: string } => {
    const found = rules.get(`.${cls}`) ?? [];
    assert.equal(found.length, 1, `one rule for ${cls}`);
    return found[0];
  };
  for (const cls of classes) assert.notEqual(ruleOf(cls).body, '', cls);
  // THE PICTURE AND ITS BOX.
  assert.deepEqual(ruleOf('w-[46%]'), { media: null, body: 'width: 46%' });
  assert.deepEqual(ruleOf('w-[176.5%]'), { media: null, body: 'width: 176.5%' });
  assert.ok(ruleOf('-translate-y-[46.5%]').body.startsWith('--tw-translate-y: -46.5%; transform: '), ruleOf('-translate-y-[46.5%]').body);
  assert.deepEqual(ruleOf('top-1/2'), { media: null, body: 'top: 50%' });
  assert.deepEqual(ruleOf('min-h-full'), { media: null, body: 'min-height: 100%' });
  assert.deepEqual(ruleOf('max-w-none'), { media: null, body: 'max-width: none' });
  assert.deepEqual(ruleOf('overflow-hidden'), { media: null, body: 'overflow: hidden' });
  assert.deepEqual(ruleOf('object-right'), { media: null, body: 'object-position: right' });
  // THE FADE'S WHOLE GRADIENT: the navy at the left edge, 84% of it at 14%, clear by 42%.
  assert.deepEqual(ruleOf(FADE.split(' ')[2]), { media: null, body: 'background-image: linear-gradient(90deg,var(--ts-castle-sky) 0%,color-mix(in srgb,var(--ts-castle-sky) 84%,transparent) 14%,transparent 42%)' });
  // THE WORDS: the serif, weight 480, the clamps.
  assert.deepEqual(ruleOf('font-[family-name:var(--font-serif)]'), { media: null, body: 'font-family: var(--font-serif)' });
  assert.deepEqual(ruleOf('font-[480]'), { media: null, body: 'font-weight: 480' });
  assert.deepEqual(ruleOf('text-[clamp(28px,3.3vw,46px)]'), { media: null, body: 'font-size: clamp(28px,3.3vw,46px)' });
  assert.deepEqual(ruleOf('text-[clamp(12px,1vw,14px)]'), { media: null, body: 'font-size: clamp(12px,1vw,14px)' });
  assert.deepEqual(ruleOf('py-[clamp(18px,2.2vw,30px)]'), { media: null, body: 'padding-top: clamp(18px,2.2vw,30px); padding-bottom: clamp(18px,2.2vw,30px)' });
  assert.deepEqual(ruleOf('mt-[clamp(6px,0.7vw,10px)]'), { media: null, body: 'margin-top: clamp(6px,0.7vw,10px)' });
  assert.deepEqual(ruleOf('max-w-[1800px]'), { media: null, body: 'max-width: 1800px' });
  assert.deepEqual([ruleOf('lg:px-6').media, ruleOf('xl:px-8').media], ['(min-width: 1024px)', '(min-width: 1280px)']);
  // A BOX AND THE LIST: 44px tall; the list without the browser's own arrow; the drawn arrow takes no press.
  assert.deepEqual(ruleOf('h-11'), { media: null, body: 'height: 2.75rem' });
  assert.ok(ruleOf('appearance-none').body.endsWith('appearance: none'), ruleOf('appearance-none').body);
  assert.deepEqual(ruleOf('pointer-events-none'), { media: null, body: 'pointer-events: none' });
  assert.deepEqual(ruleOf('right-[15px]'), { media: null, body: 'right: 15px' });
  // THE SIX COLOURS, each reading its token.
  assert.deepEqual(ruleOf('border-[color:var(--ts-castle-gold)]'), { media: null, body: 'border-color: var(--ts-castle-gold)' });
  assert.deepEqual(ruleOf('bg-[var(--ts-castle-sky)]'), { media: null, body: 'background-color: var(--ts-castle-sky)' });
  assert.deepEqual(ruleOf('text-[color:var(--ts-hero-ink)]'), { media: null, body: 'color: var(--ts-hero-ink)' });
  assert.deepEqual(ruleOf('text-[color:var(--ts-castle-gold)]'), { media: null, body: 'color: var(--ts-castle-gold)' });
  assert.deepEqual(ruleOf('border-[color:var(--ts-dash-line)]'), { media: null, body: 'border-color: var(--ts-dash-line)' });
  assert.deepEqual(ruleOf('bg-[var(--ts-dash-card)]'), { media: null, body: 'background-color: var(--ts-dash-card)' });
  assert.deepEqual(ruleOf('text-[color:rgb(var(--ts-castle-navy))]'), { media: null, body: 'color: rgb(var(--ts-castle-navy))' });
  // THE SIX TOKENS are declared in globals.css — read by name only — and it names nothing of this step's.
  const css = code(GLOBALS);
  for (const token of ['--ts-hero-ink', '--ts-castle-navy', '--ts-castle-sky', '--ts-castle-gold', '--ts-dash-card', '--ts-dash-line']) {
    assert.match(css, new RegExp(`(?:^|[\\s;{])${token}:\\s*[^;]+;`), `${token} is declared`);
    assert.ok([...BAND_CONSTANTS, ...BAR_CONSTANTS].some(([, value]) => value.includes(`var(${token})`)), `${token} is read`);
  }
  assert.match(code('src/app/layout.tsx'), /variable: "--font-serif"/, 'the serif’s variable is the layout’s');
  for (const own of ['home-banner', 'home-date-list']) assert.ok(!css.includes(own), `globals.css names no ${own}`);
});
