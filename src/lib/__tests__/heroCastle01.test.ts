/**
 * HERO-CASTLE-01 (Alex, design canvas, 2026-12-27) — THE CASTLE HERO AND THE WHITE TOP BAR, AS DRAWN.
 *
 * The spec is a file: design-refs/hero-castle-01/Hero-Reference.html, with its README beside it. The hero is the band of
 * src/components/landing/Landing.tsx; the bar is src/components/landing/LandingHeader.tsx, on its nine mounts; both are drawn by the
 * reference's own stylesheet, its lines 34 to 283, ported line for line to the foot of src/app/globals.css. The design replaces what
 * HERO-CREST-01 and HOME-MENU-01 drew there: the violet band, the glass pill of a bar, the one panel of four columns. This file holds
 * what stands now where heroCrest01.test.ts's T3, T4 and T6 and homeMenu01.test.ts's T2, T3 and T6 held what stood before.
 *
 *   C1  THE HANDOFF — the reference and its README byte for byte, by size and sha256; the folder holds the two; the reference has one
 *       stylesheet, two bars and one band; the picture is on disk under public/, byte for byte by its own bytes, a WebP of the size the
 *       README names, in one chunk; the three files the reference reads beside it were in the app already;
 *   C2  THE TOKENS — the README's two tables: three new colours and four the app held. The seven in the reference's :root; the three
 *       new ones in globals.css :root behind the prefix, on line 134, each declared once in the file; the four held ones at the README's
 *       values; DESIGN.md's table equal to the README's, word for word; the port reads these seven and the site's three faces and
 *       nothing else; the serif is declared by src/app/layout.tsx with its optical-size axis;
 *   C3  THE PORT — globals.css lines 1947 to 2196 ARE the reference's lines 34 to 283, line for line, but for the four differences, and
 *       declaration for declaration in the code; nothing follows it and the file keeps its 2,196 lines; the block opens once; no hex is
 *       typed and every colour function reads a token; no selector opens with an element; the hidden attribute stands only in the phone
 *       menu's two selectors and aria-expanded in none; a name's list is given no display; nothing above the block names its classes; PLANS-CASTLE-01 (2026-12-28): the port stands on lines 2078 to 2327 now and the file is 2,327 lines long — 131 more, the rules of the home page's Financial Software section, which stand above the footer's block; lines 1947 to 2196, and 2,196 lines, until then;
 *   C4  THE BAND — Landing.tsx's band is the reference's band, element for element: the same tags in the same nesting, each class the
 *       reference's behind the prefix, each attribute the reference's; the three sentences from COMPANY_LINE; the crest from
 *       BAR_MARK_SRC; the picture's path typed once; the register opener on the first ask alone; the code's link with its href, target
 *       and rel; no style attribute, no colour, no subline; the file's 815 lines, with the three lines other tests read by number;
 *   C5  THE BAR, RENDERED — the view with its state is the reference's two bars as its own script paints them, token for token, in ten
 *       states: closed, each name's list open, the phone menu open, each of its lists open; Log in a button where a login opener is
 *       given and a link to the home page where none is; the default export draws the view closed; and in every state the view can be
 *       handed, at most one list is shown, it is the open name's own, and only that name says it is open;
 *   C6  THE STATE — closed at first; a name opens its own list and closes the one open, and pressed again closes its own; a link in a
 *       list closes it; a row opens its list and closes the one open; the menu button opens and closes the menu; a link in the menu
 *       closes it; Log in closes it and then opens the login; closing the menu leaves its open list as it was; the one effect, run
 *       against a stand-in document: Escape, the focus it gives back, the press outside; state in React alone;
 *   C7  THE MOUNTS AND THE WORDS — nine mounts, none passing glass and none a register opener; the landing's mount as typed, directly
 *       above the band; the bar types its own mark and name once each and re-exports the lockup's mark; BAR_PRICING on its line and the
 *       lookup's link as the build law reads them; two computed classes and no other; every class the bar and the band wear is ruled
 *       by the port, and the port rules no class that neither wears;
 *   C8  GITHUB'S MARK on the pill — one span, decorative, before the words; the mask and the file's path in the port alone, at the
 *       sizes of the reference's own rule (the README names none for the mark).
 *
 * Source is read through code(), comments() and rejoin() only (the reader law, src/lib/sourceText.ts), and the picture's bytes through
 * photoBytes() (src/lib/photoSize.ts). code() holds every check of what the app does. rejoin() puts a file's two halves back together and
 * is used where the file itself is the subject: the handoff's digests; the reference, which is a page, so the reader's split of it into
 * code and comments means nothing; the two token tables; and the port's lines, which carry the reference's comments across as written.
 * comments() reads prose, and each such line says so. Every name, word and number here is the repo's own or made up for the test.
 * No clock, no live call, no database. What a browser must show cannot be held here — the look at 1440 and at 390, the faces as
 * next/font serves them, a press with a real pointer, the picture as a screen draws it. That is in the PR.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code as readCode, comments as readComments, rejoin } from '../sourceText';
import { photoBytes, webpSize } from '../photoSize';
import { COMPANY_LINE } from '../brandLines';
import { BAR_MARK_SRC as LOCKUP_MARK_SRC } from '../brandLockup';
import { CODE_URL } from '../footerWords';
import LandingHeader, { BAR_LIST_ID, BAR_MARK_SRC, BAR_MENU, BAR_MENU_ID, BAR_PRICING, LandingHeaderView, type BarMenuKey } from '@/components/landing/LandingHeader';

Object.assign(globalThis, { React });

const ROOT = process.cwd();
const FOLDER = 'design-refs/hero-castle-01';
const README = `${FOLDER}/README.md`;
const REFERENCE = `${FOLDER}/Hero-Reference.html`;
const PICTURE = 'public/brand/hero-castle.webp';
const GLOBALS = 'src/app/globals.css';
const LAYOUT = 'src/app/layout.tsx';
const LANDING = 'src/components/landing/Landing.tsx';
const HEADER = 'src/components/landing/LandingHeader.tsx';
const DESIGN = 'DESIGN.md';
const DESIGN_HEADING = '## The castle hero and the white top bar (HERO-CASTLE-01, 2026-12-27)';
/** The nine files that mount the bar: the landing, the signed-out cockpit, and seven pages. */
const MOUNTS = [
  LANDING,
  'src/components/home/HomeClient.tsx',
  'src/app/pricing/page.tsx',
  'src/app/how-it-works/page.tsx',
  'src/app/financial-software/page.tsx',
  'src/app/professional-services/page.tsx',
  'src/app/about/page.tsx',
  'src/app/modules/[pillar]/ModulePageClient.tsx',
  'src/app/my-trip/[id]/page.tsx',
] as const;

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const flat = (s: string): string => s.replace(/\s+/g, ' ').trim();
/** Each file is split once: nothing here writes a file, so what the reader gave it would give again. */
const kept = (read: (file: string) => string): ((file: string) => string) => {
  const held = new Map<string, string>();
  return (file) => { if (!held.has(file)) held.set(file, read(file)); return held.get(file) as string; };
};
/** The reader's two halves of a file: its code, comments removed, and its comments alone. */
const code = kept(readCode);
const comments = kept(readComments);
const sha256 = (data: string | Uint8Array): string => (typeof data === 'string' ? createHash('sha256').update(data, 'utf8') : createHash('sha256').update(data)).digest('hex');
/** A whole file, through the reader: its two halves put back together are the file (sourceText.ts rejoin). */
const whole = (file: string): string => rejoin(code(file), comments(file));
const size = (file: string): number => statSync(resolve(ROOT, file)).size;
/** One thing found exactly once in a text, and something else put in its place. */
function once(text: string, find: string | RegExp, put: string, what: string): string {
  const found = typeof find === 'string' ? count(text, find) : (text.match(new RegExp(find.source, 'g')) ?? []).length;
  assert.equal(found, 1, `${what}: found once`);
  return typeof find === 'string' ? text.split(find).join(put) : text.replace(find, put);
}
/** Every .ts / .tsx file under src that is not a test. */
const srcFiles = (dir = 'src'): string[] => readdirSync(resolve(ROOT, dir)).flatMap((name) => {
  const rel = join(dir, name);
  if (statSync(resolve(ROOT, rel)).isDirectory()) return name === '__tests__' ? [] : srcFiles(rel);
  return /\.tsx?$/.test(name) ? [rel] : [];
});

// ── the stylesheets, read as lines and as lists of declarations ─────────────

/** A stylesheet (comments removed) as one line per declaration, in order: <media> | <selector> | <property>: <value>. Two levels. */
function declarations(css: string): string[] {
  const out: string[] = [];
  const walk = (text: string, media: string): void => {
    let i = 0;
    while (i < text.length) {
      const open = text.indexOf('{', i);
      if (open < 0) { assert.match(text.slice(i), /^\s*$/, `nothing stands after the last block: ${flat(text.slice(i)).slice(0, 60)}`); break; }
      let depth = 1;
      let j = open + 1;
      for (; j < text.length && depth > 0; j += 1) {
        if (text[j] === '{') depth += 1;
        else if (text[j] === '}') depth -= 1;
      }
      assert.equal(depth, 0, 'every block closes');
      const prelude = flat(text.slice(i, open));
      const body = text.slice(open + 1, j - 1);
      if (prelude.startsWith('@media')) walk(body, prelude);
      else {
        const decls = body.split(';').map(flat).filter(Boolean);
        assert.ok(decls.length > 0, `the block ${prelude} declares something`);
        for (const d of decls) out.push(`${media} | ${prelude} | ${d}`);
      }
      i = j;
    }
  };
  walk(css, '');
  return out;
}
const mediaOf = (line: string): string => line.split(' | ')[0];
const selectorOf = (line: string): string => line.split(' | ')[1];
const declOf = (line: string): string => line.split(' | ')[2];
/** CSS comments blanked, newlines kept — for the reference, which is read whole. */
const uncommented = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));

/** The reference, as written. */
const reference = (): string => whole(REFERENCE);
/** The reference's one stylesheet, as written: what stands between <style> and </style>. */
function referenceStyle(): string {
  const html = reference();
  assert.equal(count(html, '<style>'), 1, 'one stylesheet in the reference');
  assert.equal(count(html, '</style>'), 1, 'closed once');
  return html.slice(html.indexOf('<style>') + '<style>'.length, html.indexOf('</style>'));
}
/** THE DESIGN: the reference's lines 34 to 283, as written — 250 lines. Its :root stands above them and its page's own rules below. */
const DESIGN_LINES = [34, 283] as const;
const designLines = (): string[] => reference().split('\n').slice(DESIGN_LINES[0] - 1, DESIGN_LINES[1]);
/** THE PORT: globals.css lines 1947 to 2196, as written — the same 250 lines, to the end of the file. PLANS-CASTLE-01 (2026-12-28): lines 2078 to 2327 now, 131 lower — the rules of the home page's Financial Software section, which stand above the footer's block; lines 1947 to 2196 until then. */
const PORT_LINES = [2078, 2327] as const;
const portLines = (): string[] => whole(GLOBALS).split('\n').slice(PORT_LINES[0] - 1, PORT_LINES[1]);
/** The port's first rule opens the block: once in the file, at the start of a line. */
const PORT_OPEN = '.ts-hero {';
/** The port's code: globals.css from its first rule to the end of the file, comments removed. */
function portCss(): string {
  const css = code(GLOBALS);
  assert.equal(count(css, PORT_OPEN), 1, `globals.css opens ${PORT_OPEN} once`);
  const at = css.indexOf(`\n${PORT_OPEN}`);
  assert.ok(at > -1, 'at the start of a line');
  return css.slice(at + 1);
}
/** Everything in globals.css above the port's first rule, comments removed. */
const aboveThePort = (): string => { const css = code(GLOBALS); return css.slice(0, css.indexOf(`\n${PORT_OPEN}`) + 1); };
/** Every class the port's selectors name. */
const portClasses = (): Set<string> => new Set(declarations(portCss()).flatMap((line) => selectorOf(line).match(/\.[A-Za-z][\w-]*/g) ?? []));

/**
 * THE FOUR DIFFERENCES, done to one line of the reference's stylesheet, and no fifth:
 *   1. every class and every custom property takes the house prefix. The reference names its classes by six blocks, each alone or
 *      with an element (__) or a modifier (--) after it; a dot before anything else (a decimal, a file's extension) is left alone;
 *   2. the three faces are the site's own variables;
 *   3. GitHub's mark is read from the app's root;
 *   4. the line loses its first two spaces: the reference indents its stylesheet inside its page.
 */
const BLOCKS = ['hero', 'bar', 'brand', 'drop', 'menu', 'github-mark'] as const;
const FACES: ReadonlyArray<readonly [theirs: string, ours: string]> = [
  ["'Inter', sans-serif", 'var(--font-sans)'],
  ["'IBM Plex Mono', monospace", 'var(--font-mono)'],
  ["'Source Serif 4', serif", 'var(--font-serif)'],
];
const MARK_URL = ['url(../../public/logos/github.svg)', 'url(/logos/github.svg)'] as const;
function ported(line: string, n: number): string {
  if (line === '') return line;
  assert.ok(line.startsWith('  '), `the reference's line ${n} stands two spaces in`);
  let out = line.slice(2);
  out = out.replace(new RegExp(`\\.(?=(?:${BLOCKS.join('|')})(?:__|--|[^\\w-]|$))`, 'g'), '.ts-');
  out = out.split('var(--').join('var(--ts-');
  for (const [theirs, ours] of FACES) out = out.split(theirs).join(ours);
  return out.split(MARK_URL[0]).join(MARK_URL[1]);
}
/** The reference's design lines with the four differences done: what the port must be, line for line. */
const portedLines = (): string[] => designLines().map((line, i) => ported(line, DESIGN_LINES[0] + i));

// ── the tokens ───────────────────────────────────────────────────────────────

/** The three colours the design brings, NAMED AND VALUED AS THE README'S FIRST TABLE. The reference writes each --<name>; the app --ts-<name>. */
const NEW_TOKENS: ReadonlyArray<readonly [name: string, value: string]> = [['castle-navy', '11 23 54'], ['castle-sky', '#0F2233'], ['castle-gold', '#E6B655']];
/** The four the design reads that the app held already, at the values of the README's second table. */
const HELD_TOKENS: ReadonlyArray<readonly [name: string, value: string]> = [['hero-ink', '#FAF8F4'], ['hero-gold', '#F6C95C'], ['fs-white', '255 255 255'], ['fs-gold-text', '#8A6408']];
/** The site's three faces, as src/app/layout.tsx declares them. */
const FACE_VARS = ['--font-sans', '--font-mono', '--font-serif'] as const;
/** The alphas the README says the navy is read at, beside solid. */
const NAVY_ALPHAS = ['0.07', '0.1', '0.2', '0.22', '0.4', '0.5', '0.7'] as const;

/**
 * The token tables under a heading of a document, read whole: each table opens with the row Token, Value, Used for; each row under
 * it gives a name in backticks, its value in backticks, and what it is used for, as written.
 */
function tokenTables(file: string, heading: string): Array<Array<[name: string, value: string, usedFor: string]>> {
  const doc = whole(file);
  assert.equal(count(doc, `\n${heading}\n`), 1, `${file} has the section ${heading}, once`);
  const from = doc.indexOf(`\n${heading}\n`);
  const end = doc.indexOf('\n## ', from + 1);
  const tables: Array<Array<[string, string, string]>> = [];
  for (const row of doc.slice(from, end < 0 ? doc.length : end).split('\n')) {
    if (row === '| Token | Value | Used for |') { tables.push([]); continue; }
    if (!row.startsWith('| ') || tables.length === 0) continue;
    const cells = row.split('|').slice(1, -1).map((cell) => cell.trim());
    assert.equal(cells.length, 3, `${file}: three cells in the row ${row}`);
    const name = /^`([^`]+)`$/.exec(cells[0]);
    const value = /^`([^`]+)`$/.exec(cells[1]);
    assert.ok(name && value, `${file}: the row ${row} names one token and gives one value`);
    tables[tables.length - 1].push([name[1], value[1], cells[2]]);
  }
  return tables;
}
/** globals.css :root — its declarations as name → value. */
function rootTokens(): Map<string, string> {
  const css = code(GLOBALS);
  const at = css.indexOf(':root {');
  assert.ok(at > -1, 'globals.css has its :root');
  const map = new Map<string, string>();
  for (const line of declarations(css.slice(at, css.indexOf('}', at) + 1))) map.set(declOf(line).slice(0, declOf(line).indexOf(':')), declOf(line).slice(declOf(line).indexOf(':') + 1).trim());
  return map;
}

// ── markup, read as tokens ───────────────────────────────────────────────────

type Side = 'reference' | 'app';
/** An attribute's value as both sides can be compared: the app's read back through the three differences, the reference's left as written but for its ids and its paths. */
function attrValue(tag: string, name: string, value: string, side: Side): string {
  if (name === 'class') {
    return value.split(/\s+/).filter(Boolean).map((cls) => {
      if (side === 'reference') return cls;
      assert.ok(cls.startsWith('ts-'), `the app's class ${cls} wears the house prefix`);
      return cls.slice(3);
    }).join(' ');
  }
  if (name === 'id' || name === 'aria-controls') {
    return side === 'reference'
      ? value.replace(/^list-(?:hero|plain)-/, 'LIST-').replace(/^menu-(?:hero|plain)(?=-|$)/, 'MENU')
      : value.replace(new RegExp(`^${BAR_LIST_ID}-`), 'LIST-').replace(new RegExp(`^${BAR_MENU_ID}(?=-|$)`), 'MENU');
  }
  if (name === 'src' && tag === 'img' && side === 'reference') return value.replace(/^\.\.\/\.\.\/public\//, '/');
  return value;
}
/**
 * A run of markup as tokens, in document order: each opening tag with its attributes as a sorted set, each closing tag, each run of
 * text with its whitespace collapsed. The reference's side keeps its own classes. The app's side is read back through the three
 * differences: the house prefix on every class; the fixed ids (BAR_LIST_ID where the reference types list-hero and list-plain,
 * BAR_MENU_ID where it types menu-hero and menu-plain); and a picture's path, which the reference reads from its own folder and the
 * app from its root.
 */
function tokensOf(html: string, side: Side): string[] {
  const out: string[] = [];
  for (const m of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)([^>]*?)\/?>|([^<]+)/g)) {
    if (m[4] !== undefined) {
      const text = flat(m[4].replace(/&#x27;/g, '\'').replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&'));
      if (text) out.push(`#text ${text}`);
      continue;
    }
    const [all, close, tag, rest] = m;
    if (close) { out.push(`</${tag}>`); continue; }
    const attrs = [...rest.matchAll(/([a-zA-Z_:][\w:.-]*)(?:="([^"]*)")?/g)].map(([, name, value]) => `${name}=${attrValue(tag, name, value ?? '', side)}`).sort();
    out.push(`<${tag} ${attrs.join(' ')}>`);
    if (all.endsWith('/>') && tag !== 'img') out.push(`</${tag}>`);
  }
  return out;
}
/** Every opening tag of a run of rendered markup, in order, with its attributes as written. */
type Drawn = { tag: string; attrs: Record<string, string> };
const drawnTags = (html: string): Drawn[] => [...html.matchAll(/<([a-zA-Z][\w-]*)([^>]*?)\/?>/g)].map(([, tag, rest]) => ({
  tag,
  attrs: Object.fromEntries([...rest.matchAll(/([a-zA-Z_:][\w:.-]*)(?:="([^"]*)")?/g)].map(([, name, value]) => [name, value ?? ''])),
}));
const wears = (el: Drawn, cls: string): boolean => (el.attrs.class ?? '').split(/\s+/).includes(cls);

// ── the band ─────────────────────────────────────────────────────────────────

const HERO_OPEN = '<div className="ts-hero">';
/** A run of markup from an opening <div> to that div's own closing tag, found by depth. */
function divFrom(text: string, open: string, what: string): string {
  assert.equal(count(text, open), 1, `${what}: opened once`);
  const from = text.indexOf(open);
  let depth = 0;
  for (const m of text.slice(from).matchAll(/<(\/?)div\b[^<>]*>/g)) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return text.slice(from, from + (m.index ?? 0) + m[0].length);
  }
  assert.fail(`${what}: its <div> is never closed`);
}
/** The band — Landing.tsx's code, comments removed, from its opening <div> to that div's close. */
const heroOf = (landing: string): string => divFrom(landing, HERO_OPEN, 'the band in Landing.tsx');
/** The reference's band, as written. */
const referenceBand = (): string => divFrom(reference(), '<div class="hero">', 'the band in the reference');
/** JSX's names for what markup spells otherwise, among the attributes the band carries. */
const JSX_NAMES: ReadonlyArray<readonly [jsx: string, html: string]> = [['className', 'class'], ['strokeWidth', 'stroke-width'], ['strokeLinecap', 'stroke-linecap'], ['strokeLinejoin', 'stroke-linejoin']];
/**
 * The band's JSX spelled the way markup spells it, so that it reads token for token against the reference's. What a removed JSX
 * comment leaves is dropped. Each of the four expressions it holds is given its value: a sentence of COMPANY_LINE, three times, and
 * the lockup's mark. Its one handler, which markup cannot carry, is taken out (C4 holds it on its own). JSX's attribute names are
 * spelled as markup's. Anything else in braces fails here: the band holds no other expression.
 */
function bandAsMarkup(band: string): string {
  let h = band.replace(/\{\s*\}/g, '');
  COMPANY_LINE.forEach((sentence, i) => { h = once(h, `{COMPANY_LINE[${i}]}`, sentence, `the headline's sentence ${i + 1}, read from COMPANY_LINE`); });
  h = once(h, 'src={BAR_MARK_SRC}', `src="${BAR_MARK_SRC}"`, 'the crest, read from BAR_MARK_SRC');
  h = once(h, ' onClick={onRequireAuth}', '', 'the register opener');
  assert.doesNotMatch(h, /[{}]/, 'the band holds no other expression');
  for (const [jsx, html] of JSX_NAMES) h = h.replace(new RegExp(`\\b${jsx}=`, 'g'), `${html}=`);
  return h;
}
/** Every class a source types in a className attribute. */
const classesOf = (source: string): string[] => [...source.matchAll(/className="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/).filter(Boolean));
/** No colour typed: no hex, no colour function, no arbitrary-value utility. */
const RAW_COLOUR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|color-mix)\(|\[#/;

// ── the reference's two bars, as its own script paints them ─────────────────

type Paint = { name?: BarMenuKey | null; menu?: boolean; list?: BarMenuKey | null };
const KEYS: readonly BarMenuKey[] = ['fs', 'ps', 'tm', 'about'];
const BARS = 'M3 8h16M3 14h16';
const CROSS = 'M5.5 5.5l11 11M16.5 5.5l-11 11';
/** The reference's two bars, as written: the landing's, where Log in is a button, then the same bar on a plain page, where it is a link. */
const referenceBars = (): string[] => [...reference().matchAll(/<header class="bar">[\s\S]*?<\/header>/g)].map((m) => m[0]);
/**
 * What the reference's own script does to a bar's markup (Hero-Reference.html, lines 501 to 533), done to its text. An open name:
 * that button says it is open and wears the open name's class, and its own list loses hidden; every other name and list stays as
 * written, closed. The menu: it loses hidden, and its button says open, is labelled to close, and draws the cross. An open row: the
 * same as a name, with the open row's class and its own list.
 */
function painted(bar: string, { name = null, menu = false, list = null }: Paint): string {
  let h = bar;
  if (name) {
    h = once(h, new RegExp(`<button class="bar__trigger" type="button" aria-expanded="false" (aria-controls="list-[a-z]+-${name}")>`), '<button class="bar__trigger bar__trigger--open" type="button" aria-expanded="true" $1>', `the name ${name}`);
    h = once(h, new RegExp(`(<div class="drop" id="list-[a-z]+-${name}") hidden>`), '$1>', `the list of the name ${name}`);
  }
  if (menu) {
    h = once(h, /(<nav class="menu" id="menu-[a-z]+" aria-label="Menu") hidden>/, '$1>', 'the menu');
    h = once(h, '<button class="bar__menu-button" type="button" aria-label="Open menu" aria-expanded="false"', '<button class="bar__menu-button" type="button" aria-label="Close menu" aria-expanded="true"', 'the menu button');
    h = once(h, `<path d="${BARS}"></path>`, `<path d="${CROSS}"></path>`, 'the menu button\'s drawing');
  }
  if (list) {
    h = once(h, new RegExp(`<button class="menu__row menu__row--group" type="button" aria-expanded="false" (aria-controls="menu-[a-z]+-${list}")>`), '<button class="menu__row menu__row--group menu__row--open" type="button" aria-expanded="true" $1>', `the row ${list}`);
    h = once(h, new RegExp(`(<div class="menu__sub" id="menu-[a-z]+-${list}") hidden>`), '$1>', `the list of the row ${list}`);
  }
  return h;
}

// ── the view, drawn with a state ─────────────────────────────────────────────

type ViewState = { menuOpen: boolean; openName: BarMenuKey | null; openList: BarMenuKey | null };
const CLOSED: ViewState = { menuOpen: false, openName: null, openList: null };
const noop = (): void => {};
/** The view rendered on the server: with a login opener or none, in a state. */
const view = (login: boolean, s: Partial<ViewState>): string =>
  renderToStaticMarkup(React.createElement(LandingHeaderView, { onRequireLogin: login ? noop : undefined, ...CLOSED, ...s, setMenuOpen: noop, setOpenName: noop, setOpenList: noop }));
/** The ten states the reference's script can paint, each with the state the view is handed and what the script does to the bar. */
const STATES: ReadonlyArray<readonly [name: string, state: Partial<ViewState>, paint: Paint]> = [
  ['closed', {}, {}],
  ...KEYS.map((key) => [`the list of the name ${key} open`, { openName: key }, { name: key }] as const),
  ['the phone menu open', { menuOpen: true }, { menu: true }],
  ...KEYS.map((key) => [`the phone menu open, its list ${key} open`, { menuOpen: true, openList: key }, { menu: true, list: key }] as const),
];
const listId = (key: BarMenuKey): string => `${BAR_LIST_ID}-${key}`;
const rowListId = (key: BarMenuKey): string => `${BAR_MENU_ID}-${key}`;

// ── C1 · THE HANDOFF ─────────────────────────────────────────────────────────

/** The handoff's two files of text, by size and digest. The picture stands apart: it is read as bytes. */
const HANDOFF_TEXT: ReadonlyArray<readonly [file: string, bytes: number, sha: string]> = [
  [REFERENCE, 39494, '0c6c69e28ec9eb8cd730867280710b521ba332bdc7ff5f083c948082c378446c'],
  [README, 13994, 'c369c4d601d6fc150103e3087d87163dfbed147516cd26b0df8292835cd2ab89'],
];
const PICTURE_BYTES = 345430;
const PICTURE_SHA = '5ecbb0afd77852bd0044ca916d5b5640465f05a5e11f69b6fa588bde9dc0a85d';
const PICTURE_SIZE = { width: 2076, height: 677 } as const;

test('C1 the handoff is in the tree, byte for byte: the reference and its README by size and sha256, the folder holding the two; the reference has one stylesheet, two bars and one band; the picture is on disk under public/, by size and by the sha256 of its own bytes — a WebP of the size the README names, in one chunk; the three other files the reference reads were in the app already', () => {
  for (const [file, bytes, sha] of HANDOFF_TEXT) {
    assert.ok(existsSync(resolve(ROOT, file)), `${file} is in the tree`);
    assert.equal(size(file), bytes, `${file}: its size`);
    assert.equal(sha256(whole(file)), sha, `${file}: byte for byte as handed over (sha256)`);
  }
  assert.deepEqual(readdirSync(resolve(ROOT, FOLDER)).sort(), ['Hero-Reference.html', 'README.md'], 'the folder holds its two files and nothing else');
  // the reference: one stylesheet, two bars, one band — the first bar above the band, the second under it, on its plain page
  const html = reference();
  assert.equal(count(html, '<style>'), 1, 'the reference has one stylesheet');
  assert.equal(referenceBars().length, 2, 'two bars');
  assert.equal(count(html, '<header'), 2, 'and no third');
  assert.equal(count(html, '<div class="hero">'), 1, 'one band');
  assert.ok(html.indexOf('<header class="bar">') < html.indexOf('<div class="hero">') && html.indexOf('<div class="hero">') < html.lastIndexOf('<header class="bar">'), 'the landing\'s bar stands above the band; the second bar stands under it');
  assert.equal(html.split('\n').length, 537, 'its 536 lines, and its closing line break');
  // the picture: on disk under public/, read as bytes — a picture is not text, so the reader's two halves cannot carry it
  assert.ok(PICTURE.startsWith('public/') && existsSync(resolve(ROOT, PICTURE)), `${PICTURE} is on disk, under public/`);
  assert.equal(size(PICTURE), PICTURE_BYTES, `${PICTURE}: its size`);
  const bytes = photoBytes(resolve(ROOT, PICTURE));
  assert.equal(bytes.length, PICTURE_BYTES, 'the bytes read are the whole file');
  assert.equal(sha256(bytes), PICTURE_SHA, `${PICTURE}: byte for byte as handed over (sha256) — never redrawn, cropped, recoloured or encoded again`);
  // what its own header says is what the README says of it: a WebP, 2076 × 677, and one VP8 chunk from its header to its last byte, so no metadata
  assert.deepEqual(webpSize(bytes), { ok: true, turned: false, ...PICTURE_SIZE }, 'a WebP whose first chunk says 2076 × 677');
  const le32 = (at: number): number => (bytes[at] | (bytes[at + 1] << 8) | (bytes[at + 2] << 16) | (bytes[at + 3] << 24)) >>> 0;
  assert.equal(String.fromCharCode(...bytes.slice(12, 16)), 'VP8 ', 'its first chunk is the picture itself');
  assert.deepEqual([le32(4) + 8, 20 + le32(16) + (le32(16) % 2)], [PICTURE_BYTES, PICTURE_BYTES], 'and that one chunk runs to the file\'s last byte: no second chunk, so no metadata');
  assert.ok(whole(README).includes('| `public/brand/hero-castle.webp` | The castle picture: 2076 × 677, WebP, 345,430 bytes, no metadata.'), 'as the README says of it');
  // one picture, one file, one format
  assert.deepEqual(readdirSync(resolve(ROOT, 'public/brand')).filter((name) => name.startsWith('hero-castle')), ['hero-castle.webp'], 'one picture, in one file and one format');
  // the files the reference reads from its own folder: the picture, and three the app held already
  const read = [...new Set([...html.matchAll(/(?:src="|url\()(\.\.\/\.\.\/public\/[^")]+)/g)].map((m) => m[1]))].sort();
  assert.deepEqual(read, ['../../public/brand/hero-castle.webp', '../../public/brand/temple-stuart-crest-gold.png', '../../public/brand/temple-stuart-crest.png', '../../public/logos/github.svg'], 'the reference reads the picture, the two crests and GitHub\'s mark');
  for (const path of read) assert.ok(existsSync(resolve(ROOT, FOLDER, path)), `${path}, read from the reference's folder, is on disk`);
});

// ── C2 · THE TOKENS ──────────────────────────────────────────────────────────

test('C2 the design\'s colours are tokens, named and valued as the README\'s two tables: three new ones — in the reference\'s :root and, behind the prefix, in globals.css :root on line 134, each declared once in the file — and four the app held, at the README\'s values; DESIGN.md\'s table is the README\'s, word for word; the port reads these seven and the site\'s three faces and nothing else; the serif is declared by layout.tsx with its optical-size axis (PLANS-CASTLE-01, 2026-12-28: line 134 holds three more declarations after the castle\'s three, the colours of the home page\'s Financial Software section; the castle\'s closed the line until then)', () => {
  // the README's two tables, row by row: each name on its own value, in the README's order
  const [fresh, held, ...more] = tokenTables(README, '## Tokens');
  assert.equal(more.length, 0, 'the README has two tables of tokens');
  assert.deepEqual(fresh.map(([name, value]) => [name, value]), NEW_TOKENS.map(([name, value]) => [name, value]), 'the README\'s first table: the three new colours, each on this value');
  assert.deepEqual(held.map(([name, value]) => [name, value]), HELD_TOKENS.map(([name, value]) => [name, value]), 'its second: the four the app held, each on this value');
  // the reference's own :root: the seven and nothing else, the new three first
  const refRoot = declarations(uncommented(referenceStyle())).filter((line) => selectorOf(line) === ':root').map(declOf);
  assert.deepEqual(refRoot, [...NEW_TOKENS, ...HELD_TOKENS].map(([name, value]) => `--${name}: ${value}`), 'the reference\'s :root declares the seven, on the README\'s values');
  // globals.css: the three new ones behind the prefix, on the glass line's own line, after its declaration — so that no line of the file moves
  const css = code(GLOBALS);
  const root = rootTokens();
  const three = NEW_TOKENS.map(([name, value]) => `--ts-${name}: ${value};`).join(' ');
  assert.equal(flat(css.split('\n')[133]), `--ts-glass-line: rgb(255 255 255 / 0.22); ${three} --ts-plans-gold: 242 215 158; --ts-plans-gold-rule: #BB9862; --ts-plans-line: 210 200 178;`, 'globals.css :134 — the glass line\'s declaration, then the three new colours, and nothing else (PLANS-CASTLE-01, 2026-12-28: and after them, on the same line, the three colours of the home page\'s Financial Software section, then nothing else; the castle\'s three closed the line until then)');
  // prose: the dated note that stands between them on that line
  assert.ok(comments(GLOBALS).split('\n')[133].includes('HERO-CASTLE-01 (Alex, design canvas, 2026-12-27)'), 'and the note between them carries the stamp');
  const declaredTimes = (name: string): number => (css.match(new RegExp(`--ts-${name}\\s*:`, 'g')) ?? []).length;
  for (const [name, value] of NEW_TOKENS) {
    assert.equal(root.get(`--ts-${name}`), value, `globals.css :root: --ts-${name} — the reference's value, the house prefix`);
    assert.equal(declaredTimes(name), 1, `--ts-${name} is declared once in the whole file: a second declaration anywhere would override the first`);
  }
  assert.deepEqual([...new Set(css.match(/--ts-castle-[\w-]+/g) ?? [])].sort(), NEW_TOKENS.map(([name]) => `--ts-${name}`).sort(), 'three names wear the castle prefix, and no fourth');
  // the four the app held: at the README's values, and none of them added twice
  for (const [name, value] of HELD_TOKENS) {
    assert.equal(root.get(`--ts-${name}`), value, `globals.css :root: --ts-${name} is the README's value`);
    assert.equal(declaredTimes(name), 1, `--ts-${name} is declared once in the whole file`);
  }
  // DESIGN.md: its new section's one table is the README's first, word for word — and the section stands directly above the crest design's
  const [ours, ...others] = tokenTables(DESIGN, DESIGN_HEADING);
  assert.equal(others.length, 0, 'DESIGN.md\'s section has one table');
  assert.deepEqual(ours, fresh, 'DESIGN.md\'s table is the README\'s: the same names, values and uses, word for word');
  const design = whole(DESIGN);
  const section = design.indexOf(`\n${DESIGN_HEADING}\n`);
  assert.equal(design.slice(design.indexOf('\n## ', section + 1) + 1).split('\n')[0], '## The guest hero and the top bar (HERO-CREST-01, 2026-11-11)', 'the section stands directly above the crest design\'s');
  // the port reads these seven and the three faces, and nothing else — and each of the seven has a reader
  const port = declarations(portCss());
  const read = new Set(port.flatMap((line) => [...declOf(line).matchAll(/var\((--[\w-]+)/g)].map((m) => m[1])));
  assert.deepEqual([...read].sort(), [...[...NEW_TOKENS, ...HELD_TOKENS].map(([name]) => `--ts-${name}`), ...FACE_VARS].sort(), 'the port reads the seven tokens and the three faces, each of them, and no other variable');
  assert.equal(count(portCss(), 'var('), port.reduce((n, line) => n + count(declOf(line), 'var('), 0), 'and every variable it reads was read here');
  // the three faces are the layout's: Inter, IBM Plex Mono and, new with this design, Source Serif 4 with its optical-size axis
  const layout = code(LAYOUT);
  assert.ok(layout.includes('import { Inter, IBM_Plex_Mono, Newsreader, Source_Serif_4 } from "next/font/google";'), 'layout.tsx loads the three faces through next/font/google, and the frame’s own beside them'); // FRAME-01 (2026-12-29): re-pointed — Newsreader, the signed-in frame's serif, joins the one import; the three alone until then
  assert.ok(layout.includes('const sourceSerif = Source_Serif_4({ subsets: ["latin"], variable: "--font-serif", axes: ["opsz"] });'), 'the serif: Source Serif 4, as --font-serif, with its optical-size axis');
  assert.ok(layout.includes('<html lang="en" className={`${inter.variable} ${ibmMono.variable} ${sourceSerif.variable} ${frameSerif.variable}`}>'), 'and its variable joins the two on the html element'); // FRAME-01 (2026-12-29): re-pointed — the frame's serif's variable is the last of four; the three alone until then
  for (const face of FACE_VARS) assert.equal(count(layout, `variable: "${face}"`), 1, `layout.tsx declares ${face}, once`);
  // the serif's readers each ask for the optical size, so a large size draws the display cut
  const serif = port.filter((line) => declOf(line) === 'font-family: var(--font-serif)');
  assert.deepEqual(serif.map(selectorOf), ['.ts-hero__title', '.ts-brand__name'], 'two rules draw in the serif: the headline and the bar\'s name');
  for (const line of serif) assert.ok(port.includes(`${mediaOf(line)} | ${selectorOf(line)} | font-optical-sizing: auto`), `${selectorOf(line)} asks for the optical size`);
});

// ── C3 · THE PORT ────────────────────────────────────────────────────────────

test('C3 the port: globals.css :1947–:2196 IS the reference\'s lines 34–283, line for line, but for the four differences, and declaration for declaration in the code; nothing follows it and the file is 2,196 lines; the block opens once; no hex typed and every colour function reads a token; no selector opens with an element; [hidden] only in the phone menu\'s two selectors and [aria-expanded] in none; a name\'s list given no display; no rule above the block names one of its classes (PLANS-CASTLE-01, 2026-12-28: the port stands on :2078–:2327 and the file is 2,327 lines — 131 more, the rules of the home page\'s Financial Software section, which stand above the footer\'s block; :1947–:2196, and 2,196 lines, until then)', () => {
  // the file keeps its 2,196 lines, and the block's parts stand where they were put — PLANS-CASTLE-01 (2026-12-28): 2,327 lines now, 131 more, the rules of the home page's Financial Software section, which stand above the footer's block; each part of this block stands 131 lines lower
  const lines = whole(GLOBALS).split('\n');
  assert.equal(lines.length, 2328, 'globals.css is 2,196 lines, and its closing line break (PLANS-CASTLE-01, 2026-12-28: 2,327 lines — 131 more, the rules of the home page\'s Financial Software section, which stand above the footer\'s block; 2,196 until then)');
  assert.equal(lines[2327], '', 'nothing stands after the port\'s last line');
  const css = code(GLOBALS);
  assert.equal(count(css, PORT_OPEN), 1, `${PORT_OPEN} opens the block, once`);
  assert.equal(lines[PORT_LINES[0]], PORT_OPEN, 'at the start of line 1948, under the block\'s first section note (PLANS-CASTLE-01, 2026-12-28: line 2079; line 1948 until then)');
  // prose: the two older header notes stand above this block's own twelve lines, each where it was put, with a blank line between
  const notes = comments(GLOBALS).split('\n');
  const rules = css.split('\n');
  assert.ok(notes[2011].startsWith('/* ── HERO-CREST-01 ') && notes[2049].startsWith('/* ── HOME-MENU-01 '), 'the two older header notes open on :1881 and :1919 (PLANS-CASTLE-01, 2026-12-28: on :2012 and :2050, 131 lines lower; :1881 and :1919 until then)');
  assert.ok(notes[2065].startsWith('/* ── HERO-CASTLE-01 (Alex, design canvas, 2026-12-27): ') && notes[2076].trimEnd().endsWith('*/'), 'this block\'s header note opens on :1935 with the stamp and closes on :1946 (PLANS-CASTLE-01, 2026-12-28: it opens on :2066 and closes on :2077; :1935 and :1946 until then)');
  assert.deepEqual([lines[2048], lines[2064]], ['', ''], ':1918 and :1934 are blank (PLANS-CASTLE-01, 2026-12-28: :2049 and :2065; :1918 and :1934 until then)');
  assert.ok(rules.slice(2011, 2077).every((line) => line.trim() === ''), 'and no rule stands among the three notes: the two older blocks\' rules are gone');
  // the reference: its design is its lines 34 to 283 — its :root closes above them and its page's own rules open under them
  const ref = reference().split('\n');
  assert.deepEqual([ref[21], ref[31], ref[32]], ['  :root {', '  }', ''], 'the reference\'s :root stands on its lines 22 to 32');
  assert.ok(ref[283] === '' && ref[284].includes('THIS PAGE\'S OWN'), 'its page\'s own rules open on line 285');
  assert.equal(designLines().length, 250, 'the design is 250 lines');

  const port = declarations(portCss());
  assert.ok(port.length > 300, `a whole stylesheet was read (${port.length} declarations)`);
  // no hex typed, and every colour function reads a token: rgb() of a channels token, solid or at an alpha
  const channels = new Set([...NEW_TOKENS, ...HELD_TOKENS].filter(([, value]) => /^\d+ \d+ \d+$/.test(value)).map(([name]) => name));
  assert.deepEqual([...channels].sort(), ['castle-navy', 'fs-white'], 'two of the seven are stored as channels');
  const alphas = new Map<string, Set<string>>();
  for (const line of port) {
    const decl = declOf(line);
    assert.doesNotMatch(decl, /#[0-9a-fA-F]{3,8}\b/, `${line}: no hex — a colour the design names is a token`);
    for (const fn of decl.matchAll(/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix|color)\(/g)) {
      const token = /^rgb\(var\(--ts-([\w-]+)\)(?: \/ (\d*\.?\d+))?\)/.exec(decl.slice(fn.index));
      assert.ok(token && channels.has(token[1]), `${line}: every colour function is rgb() of a channels token`);
      alphas.set(token[1], (alphas.get(token[1]) ?? new Set<string>()).add(token[2] ?? 'solid'));
    }
  }
  assert.deepEqual([...(alphas.get('castle-navy') ?? [])].sort(), ['solid', ...NAVY_ALPHAS].sort(), 'the navy is read solid and at seven alphas');
  assert.ok(whole(README).includes(`solid as \`rgb(var(--castle-navy))\`, and at ${NAVY_ALPHAS.slice(0, -1).join(', ')} and ${NAVY_ALPHAS[NAVY_ALPHAS.length - 1]}.`), 'the seven the README names');
  assert.deepEqual([...(alphas.get('fs-white') ?? [])], ['solid'], 'white is read solid alone');
  // no selector opens with an element: each part of each selector opens with one of the block's own classes
  const selectors = [...new Set(port.map(selectorOf))];
  for (const selector of selectors) for (const part of selector.split(',')) assert.match(part.trim(), /^\.ts-[a-z]/, `${selector}: each part opens with a class of the block, never with an element`);
  // [hidden] stands only in the phone menu's two selectors, and [aria-expanded] in none: the home page's other sections are styled by that attribute
  assert.deepEqual(selectors.filter((selector) => selector.includes('[')).sort(), ['.ts-menu:not([hidden])', '.ts-menu__sub:not([hidden])'], 'two selectors read an attribute: the phone menu and its lists, while not hidden');
  assert.ok(!portCss().includes('aria-expanded'), 'the port never reads aria-expanded: an open name and an open row are ruled by a class');
  for (const cls of ['.ts-bar__trigger--open', '.ts-menu__row--open']) assert.ok(selectors.some((selector) => selector.includes(cls)), `${cls} is the class that rules it`);
  // a list is hidden by its hidden attribute alone: a name's list is given no display at all, and the menu and its lists one only while not hidden
  const subjectIs = (selector: string, cls: string): boolean => selector.split(',').some((part) => new RegExp(`^\\${cls}(?![\\w-])`).test(part.trim().split(/\s+/).pop() ?? ''));
  const displays = port.filter((line) => declOf(line).startsWith('display:'));
  assert.deepEqual(displays.filter((line) => subjectIs(selectorOf(line), '.ts-drop')), [], '.ts-drop is given no display');
  assert.ok(port.some((line) => subjectIs(selectorOf(line), '.ts-drop')), 'and its rules were read');
  assert.deepEqual(displays.filter((line) => subjectIs(selectorOf(line), '.ts-menu') || subjectIs(selectorOf(line), '.ts-menu__sub')), [
    ' | .ts-menu | display: none',
    '@media (max-width: 1023.98px) | .ts-menu:not([hidden]) | display: flex',
    '@media (max-width: 1023.98px) | .ts-menu__sub:not([hidden]) | display: flex',
  ], 'the phone menu is not drawn from 1024px; under it, the menu and its lists are given a display only while not hidden');
  // the bar stands in the page's flow on every mount, above the band: it is laid over nothing
  assert.ok(port.includes(' | .ts-bar | position: relative') && !port.some((line) => /^\.ts-bar(?![\w-])/.test(selectorOf(line)) && /^position: (?:absolute|fixed|sticky)/.test(declOf(line))), 'the bar is in the flow, positioned for its lists alone');
  // nothing above the block names one of its classes — as a class selector or inside a class attribute selector, at any depth
  const above = aboveThePort();
  const own = portClasses();
  assert.ok(own.size >= 40 && ['.ts-hero', '.ts-bar', '.ts-brand', '.ts-drop', '.ts-menu', '.ts-github-mark'].every((cls) => own.has(cls)), `the port's own classes were read (${own.size})`);
  assert.ok(above.includes('.ts-chipfade'), 'the rules above were read (the chip strip\'s is among them)');
  assert.deepEqual([...new Set(above.match(/\.ts-[A-Za-z][\w-]*/g) ?? [])].filter((cls) => own.has(cls)), [], 'no rule above the port names one of its classes');
  const reaching = [...above.matchAll(/\[\s*class\s*[~|^$*]?=\s*["']?([^"'\]]+?)["']?\s*\]/g)].map((m) => m[1].trim()).filter((value) => [...own].some((cls) => cls.slice(1).includes(value) || value.includes(cls.slice(1))));
  assert.deepEqual(reaching, [], 'and none reaches them through a class attribute selector');
  assert.doesNotMatch(above, /#hero-title\b/, 'nor the headline through its id');

  // LINE FOR LINE: the reference's design lines with the four differences done are the port's lines, comments and all
  const expected = portedLines();
  const got = portLines();
  assert.equal(got.length, 250, 'the port is 250 lines');
  for (let i = 0; i < expected.length; i += 1) assert.equal(got[i], expected[i], `globals.css :${PORT_LINES[0] + i} is the reference's line ${DESIGN_LINES[0] + i}, but for the four differences`);
  // the four differences left no trace of the reference's own names, and each was needed
  const text = got.join('\n');
  for (const [theirs, ours] of FACES) assert.ok(!text.includes(theirs) && text.includes(ours), `${ours} stands where the reference names its face`);
  assert.ok(!text.includes('../') && count(text, MARK_URL[1]) === 2, 'GitHub\'s mark is read from the app\'s root, in the mask and in its prefixed twin');
  assert.doesNotMatch(text, /var\(--(?!ts-|font-)/, 'every custom property read wears the house prefix, or is one of the site\'s faces');
  // DECLARATION FOR DECLARATION: the same in the code alone, from the block's first rule to the end of the file — so a rule the comparison
  // above read inside a comment, or one set after the block, is seen here
  assert.deepEqual(port, declarations(uncommented(expected.join('\n'))), 'the port\'s code is the reference\'s design, declaration for declaration and in order, and nothing follows it');
  for (const selector of selectors) for (const cls of selector.match(/\.[A-Za-z][\w-]*/g) ?? []) assert.ok(cls.startsWith('.ts-'), `${selector}: ${cls} wears the house prefix`);
});

// ── C4 · THE BAND ────────────────────────────────────────────────────────────

test('C4 the band in Landing.tsx is the reference\'s band, element for element: the same tags in the same nesting, each class the reference\'s behind the prefix, each attribute the reference\'s; the three sentences from COMPANY_LINE; the crest from BAR_MARK_SRC; the picture\'s path typed once; the register opener on the first ask and nowhere else in the band; the code\'s link with its href, target and rel; no style attribute, no colour, no subline; HERO_SUBLINE named nowhere in the file\'s code; the file\'s 815 lines, with :511 and :539–:540 where they stood', () => {
  const landing = code(LANDING);
  const band = heroOf(landing);
  // ELEMENT FOR ELEMENT: every tag with every attribute, every word, in the reference's order and nesting — and nothing else
  assert.deepEqual(tokensOf(bandAsMarkup(band), 'app'), tokensOf(referenceBand(), 'reference'), 'the band is the reference\'s, token for token, but for the house prefix and the two pictures\' paths');
  // the three sentences: read from their leaf, typed nowhere in this file
  for (const [i, sentence] of COMPANY_LINE.entries()) {
    assert.equal(count(band, `<span>{COMPANY_LINE[${i}]}</span>`), 1, `the headline's sentence ${i + 1} is COMPANY_LINE[${i}], in a span of its own`);
    assert.ok(!landing.includes(sentence), `Landing.tsx types none of the sentence ${i + 1}: the words are src/lib/brandLines.ts's`);
  }
  assert.equal(COMPANY_LINE.length, 3, 'three sentences');
  assert.equal(count(landing, '<h1'), 1, 'one h1 on the page');
  assert.equal(count(landing, 'id="hero-title"'), 1, 'and the band\'s section is labelled by it');
  // the crest: the lockup's gold mark, read from its leaf through this file's import line; no crest path is typed here
  assert.equal(count(band, '<img className="ts-hero__crest" src={BAR_MARK_SRC} alt="" aria-hidden="true" />'), 1, 'the crest is BAR_MARK_SRC, decorative');
  assert.ok(landing.includes('import { COMPANY_LINE } from \'@/lib/brandLines\'; import { BAR_MARK_SRC } from \'@/lib/brandLockup\';'), 'both leaves are imported on the one line, the sentences\' alone from the first');
  assert.equal(BAR_MARK_SRC, LOCKUP_MARK_SRC, 'the mark the bar re-exports is the lockup\'s');
  assert.ok(existsSync(resolve(ROOT, `public${LOCKUP_MARK_SRC}`)), 'and the file is on disk');
  // the picture: one <img>, its path typed once here and in no other file under src; one file, one format — no second source
  assert.equal(count(band, '<img className="ts-hero__art" src="/brand/hero-castle.webp" alt="" aria-hidden="true" />'), 1, 'the picture: one <img>, decorative');
  assert.equal(count(landing, '/brand/'), 1, 'one path under /brand is typed in this file: the picture\'s');
  assert.deepEqual(srcFiles().filter((file) => code(file).includes('hero-castle')), [LANDING], 'and no other file under src types it'); // FRAME-01 (2026-12-29): re-pointed — the Dashboard's band is drawn by the stylesheet and its leaf names no picture; [LANDING, 'src/lib/home/homeBanner.ts'] until then // DASH-03 (2026-12-27): re-pointed — two files type the picture's path now, the landing page and the banner's leaf (src/lib/home/homeBanner.ts HOME_BANNER_PICTURE_SRC); [LANDING] alone until then
  assert.ok(!code(GLOBALS).includes('hero-castle'), 'nor does the stylesheet: the picture is an element, not a background');
  assert.equal(`public${(/<img className="ts-hero__art" src="([^"]+)"/.exec(band) ?? [])[1]}`, PICTURE, 'the path names the handoff\'s picture, which C1 holds byte for byte');
  assert.equal(count(band, '<img'), 2, 'two pictures in the band: the castle and the crest');
  for (const second of ['<picture', '<source', 'srcSet']) assert.ok(!band.includes(second), `no ${second} in the band`);
  // the two asks: the register opener on the first and nowhere else in the band; the code's link in a new tab, with its rel
  assert.equal(count(band, '<button type="button" onClick={onRequireAuth} className="ts-hero__create">'), 1, 'Create free account opens the register');
  assert.equal(count(band, 'onRequireAuth'), 1, 'and the register opener is named nowhere else in the band');
  assert.equal(count(band, '<button'), 1, 'one button in the band');
  const links = band.match(/<a\b[^>]*>/g) ?? [];
  assert.deepEqual(links.map(flat), [`<a className="ts-hero__github" href="${CODE_URL}" target="_blank" rel="noopener noreferrer" >`], 'one link in the band: the code\'s, with its href, its new tab and its rel');
  assert.equal(count(band, 'onClick='), 1, 'one handler in the band');
  // drawn by the reference's classes alone: no style attribute, no colour, no computed class, no subline
  assert.ok(!band.includes('style='), 'no style attribute');
  assert.doesNotMatch(band, RAW_COLOUR, 'no colour typed in the band');
  assert.ok(!band.includes('className={'), 'every class in the band is a plain string');
  assert.ok(!/<p\b/.test(band) && !band.includes('subline'), 'no subline: no paragraph stands in the band');
  assert.doesNotMatch(landing, /\bHERO_SUBLINE\b/, 'HERO_SUBLINE is named nowhere in the file\'s code');
  // the file keeps its 815 lines, and the three lines other tests read by number are where they stood
  assert.equal(whole(LANDING).split('\n').length, 816, 'Landing.tsx is 815 lines, and its closing line break');
  // prose: line 511 is the OFFER-01 note's line that three tests read
  assert.ok(comments(LANDING).split('\n')[510].includes('said by the four plans below (HOME-TRIM-02, 2026-11-15:'), ':511 holds the phrase it held');
  assert.deepEqual(landing.split('\n').slice(538, 540), ['        </section>', '      </div>'], 'the band closes on :539 and :540');
  assert.ok(band.endsWith('        </section>\n      </div>'), 'and those two lines are the band\'s own close');
});

// ── C5 · THE BAR, RENDERED ───────────────────────────────────────────────────

test('C5 the bar\'s view, with its state, is the reference\'s two bars as its own script paints them, token for token — closed; each of the four lists open in turn; the phone menu open; each of its four lists open in turn — but for the house prefix, the fixed ids and the mark\'s path; Log in a button where a login opener is given and a link to / where none is; the default export draws the view closed; in every state at most one list is shown, the shown list is the open name\'s own, and only that name says it is open', () => {
  // the fixed ids: four lists, one menu and its four lists, each once, and none generated
  const closed = view(true, {});
  assert.deepEqual([BAR_LIST_ID, BAR_MENU_ID], ['ts-bar-list', 'ts-bar-menu'], 'the two fixed bases');
  for (const key of KEYS) for (const id of [listId(key), rowListId(key)]) assert.equal(count(closed, `id="${id}"`), 1, `the id ${id}, once`);
  assert.equal(count(closed, `id="${BAR_MENU_ID}"`), 1, 'the menu\'s id, once');
  assert.equal(count(closed, ' id="'), 9, 'nine ids, none of them generated');
  assert.deepEqual(BAR_MENU.map((column) => column.key), [...KEYS], 'the four columns, in the reference\'s order');
  // each list holds its own column: the same links in the same order, under the name's own list and under the row's own list
  const insideOf = (html: string, cls: string, id: string): string => {
    const found = new RegExp(`<div class="${cls}" id="${id}"[^>]*>([\\s\\S]*?)</div>`).exec(html);
    assert.ok(found, `the list ${id} is in the markup`);
    return found[1];
  };
  const hrefsOf = (html: string): string[] => [...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
  for (const column of BAR_MENU) {
    const own = [...column.links.map((link) => link.href), ...(column.more ? [column.more.href] : [])];
    assert.deepEqual(hrefsOf(insideOf(closed, 'ts-drop', listId(column.key))), own, `the list of the name ${column.key} holds its own column's destinations, in order`);
    assert.deepEqual(hrefsOf(insideOf(closed, 'ts-menu__sub', rowListId(column.key))), own, `and so does the list of the row ${column.key}`);
  }
  assert.doesNotMatch(closed, /<h[1-6]\b/, 'the bar draws no heading at all');
  assert.equal(count(closed, 'ts-menu__rule'), 0, 'and the phone menu has no rule');
  // IN EVERY STATE THE VIEW CAN BE HANDED — fifty: the menu open or closed, a name open or none, a row open or none — at most one list
  // is shown, it is the open name's own, and only that name says it is open; the same for the rows; the menu follows its own state
  for (const menuOpen of [false, true]) for (const openName of [null, ...KEYS]) for (const openList of [null, ...KEYS]) {
    const where = `the menu ${menuOpen ? 'open' : 'closed'}, the name ${openName ?? 'none'} open, the row ${openList ?? 'none'} open`;
    const tags = drawnTags(view(true, { menuOpen, openName, openList }));
    const names = tags.filter((el) => wears(el, 'ts-bar__trigger'));
    assert.deepEqual(names.map((el) => [el.tag, el.attrs['aria-controls']]), KEYS.map((key) => ['button', listId(key)]), `${where}: four names, each a button naming its own list`);
    for (const el of names) assert.ok(el.attrs['aria-expanded'] === 'true' || el.attrs['aria-expanded'] === 'false', `${where}: each name says open or closed`);
    assert.deepEqual(names.filter((el) => el.attrs['aria-expanded'] === 'true').map((el) => el.attrs['aria-controls']), openName ? [listId(openName)] : [], `${where}: only the open name says it is open`);
    assert.deepEqual(names.filter((el) => wears(el, 'ts-bar__trigger--open')).map((el) => el.attrs['aria-controls']), openName ? [listId(openName)] : [], `${where}: and it alone wears the open name's class`);
    const lists = tags.filter((el) => wears(el, 'ts-drop'));
    assert.deepEqual(lists.map((el) => el.attrs.id), KEYS.map(listId), `${where}: the four lists are in the markup`);
    assert.deepEqual(lists.filter((el) => !('hidden' in el.attrs)).map((el) => el.attrs.id), openName ? [listId(openName)] : [], `${where}: at most one list is shown, and it is the open name's own`);
    const rows = tags.filter((el) => wears(el, 'ts-menu__row--group'));
    assert.deepEqual(rows.map((el) => [el.tag, el.attrs['aria-controls']]), KEYS.map((key) => ['button', rowListId(key)]), `${where}: four rows, each a button naming its own list`);
    assert.deepEqual(rows.filter((el) => el.attrs['aria-expanded'] === 'true').map((el) => el.attrs['aria-controls']), openList ? [rowListId(openList)] : [], `${where}: only the open row says it is open`);
    assert.deepEqual(rows.filter((el) => wears(el, 'ts-menu__row--open')).map((el) => el.attrs['aria-controls']), openList ? [rowListId(openList)] : [], `${where}: and it alone wears the open row's class`);
    const subs = tags.filter((el) => wears(el, 'ts-menu__sub'));
    assert.deepEqual(subs.map((el) => el.attrs.id), KEYS.map(rowListId), `${where}: the rows' four lists are in the markup`);
    assert.deepEqual(subs.filter((el) => !('hidden' in el.attrs)).map((el) => el.attrs.id), openList ? [rowListId(openList)] : [], `${where}: at most one of them is shown, the open row's own`);
    const menu = tags.filter((el) => wears(el, 'ts-menu'));
    assert.deepEqual(menu.map((el) => [el.tag, el.attrs.id, 'hidden' in el.attrs]), [['nav', BAR_MENU_ID, !menuOpen]], `${where}: the menu is in the markup, hidden while closed`);
    const button = tags.filter((el) => wears(el, 'ts-bar__menu-button'));
    assert.deepEqual(button.map((el) => [el.attrs['aria-controls'], el.attrs['aria-expanded'], el.attrs['aria-label']]), [[BAR_MENU_ID, String(menuOpen), menuOpen ? 'Close menu' : 'Open menu']], `${where}: the menu button names the menu and says which it is`);
  }
  // AGAINST THE REFERENCE: the view with its state is each of the reference's two bars as its own script paints it, token for token
  const [landingBar, plainBar, ...more] = referenceBars();
  assert.equal(more.length, 0, 'the reference has two bars');
  assert.equal(STATES.length, 10, 'ten states');
  for (const [name, state, paint] of STATES) {
    assert.deepEqual(tokensOf(view(true, state), 'app'), tokensOf(painted(landingBar, paint), 'reference'), `with a login opener, the landing's bar: ${name}`);
    assert.deepEqual(tokensOf(view(false, state), 'app'), tokensOf(painted(plainBar, paint), 'reference'), `with none, the bar on a plain page: ${name}`);
  }
  // the two bars differ in Log in alone: a button where the page has a login to open, a link to the home page where it has none
  for (const cls of ['ts-bar__login', 'ts-menu__login']) {
    assert.deepEqual(drawnTags(view(true, {})).filter((el) => wears(el, cls)).map((el) => [el.tag, el.attrs.type, el.attrs.href]), [['button', 'button', undefined]], `.${cls}, given a login opener: a button`);
    assert.deepEqual(drawnTags(view(false, {})).filter((el) => wears(el, cls)).map((el) => [el.tag, el.attrs.type, el.attrs.href]), [['a', undefined, '/']], `.${cls}, given none: a link to /`);
  }
  // the default export, at first, draws the view closed — with the opener it is handed, or none
  assert.equal(renderToStaticMarkup(React.createElement(LandingHeader)), view(false, {}), 'the default export draws the view closed');
  assert.equal(renderToStaticMarkup(React.createElement(LandingHeader, { onRequireLogin: noop })), view(true, {}), 'and with a login opener, the same view with it');
});

// ── C6 · THE STATE ───────────────────────────────────────────────────────────

type El = React.ReactElement<Record<string, unknown>>;
/** Every element the view draws, depth first — its function components drawn too. */
function drawnElementsOf(node: React.ReactNode): El[] {
  if (Array.isArray(node)) return node.flatMap((child) => drawnElementsOf(child as React.ReactNode));
  if (!React.isValidElement<Record<string, unknown>>(node)) return [];
  if (typeof node.type === 'function') return drawnElementsOf((node.type as (props: Record<string, unknown>) => React.ReactNode)(node.props));
  return [node, ...drawnElementsOf(node.props.children as React.ReactNode)];
}
/** The view drawn from a state, its setters applying each press to that state, as React's would; what happens is logged in order. */
function pressable(start: ViewState, login = false): { state: ViewState; log: string[]; els: () => El[] } {
  const box = { state: { ...start }, log: [] as string[] };
  const apply = <K extends keyof ViewState>(key: K) => (next: ViewState[K] | ((prev: ViewState[K]) => ViewState[K])): void => {
    const value = typeof next === 'function' ? (next as (prev: ViewState[K]) => ViewState[K])(box.state[key]) : next;
    box.state = { ...box.state, [key]: value };
    box.log.push(`${key} ← ${String(value)}`);
  };
  return Object.assign(box, {
    els: (): El[] => drawnElementsOf(LandingHeaderView({ onRequireLogin: login ? () => { box.log.push('the login opens'); } : undefined, ...box.state, setMenuOpen: apply('menuOpen'), setOpenName: apply('openName'), setOpenList: apply('openList') })),
  });
}
const must = (el: El | undefined, what: string): El => { assert.ok(el, `${what} is drawn`); return el; };
const nameOf = (els: El[], key: BarMenuKey): El => must(els.find((el) => el.type === 'button' && el.props['aria-controls'] === listId(key)), `the name ${key}`);
const listOf = (els: El[], key: BarMenuKey): El => must(els.find((el) => el.props.id === listId(key)), `the list of the name ${key}`);
const rowOf = (els: El[], key: BarMenuKey): El => must(els.find((el) => el.type === 'button' && el.props['aria-controls'] === rowListId(key)), `the row ${key}`);
const menuButtonOf = (els: El[]): El => must(els.find((el) => el.type === 'button' && el.props['aria-controls'] === BAR_MENU_ID), 'the menu button');
const menuOf = (els: El[]): El => must(els.find((el) => el.props.id === BAR_MENU_ID), 'the menu');
const wearing = (els: El[], className: string): El => must(els.find((el) => el.props.className === className), `.${className}`);
const press = (el: El, target?: { closest: (selector: string) => unknown }): void => (el.props.onClick as (e: unknown) => void)({ target });
const onALink = { closest: (selector: string): unknown => (selector === 'a' ? {} : null) };
const offALink = { closest: (): unknown => null };
/** A stand-in for an element the effect meets: what closest() answers for the selectors it asks, and a focus it records. */
type Stand = { place: string; closest: (selector: string) => unknown; focus: () => void };
/**
 * THE EFFECT, RUN FOR REAL. The default export is called once under a dispatcher that hands it a state and records its one effect —
 * React 18's own internals hold the dispatcher, as booksGate01.test.ts drives a component — and then that effect is run against a
 * stand-in document, as the browser runs it after the render: what has focus, the listeners it adds and takes away, and the name or
 * the menu button it gives focus back to. The stand-in answers querySelector for the four names and the menu button, each by the one
 * selector that names it, and for nothing else.
 */
function runEffect(state: ViewState) {
  const writes: string[] = [];
  const focused: string[] = [];
  const asked: string[] = [];
  const listeners: Record<string, Array<(e: unknown) => void>> = {};
  const added: Array<{ type: string; fn: unknown; options: unknown }> = [];
  const removed: Array<{ type: string; fn: unknown; options: unknown }> = [];
  const effects: Array<{ run: () => unknown; deps: unknown[] }> = [];
  const inits: unknown[] = [];
  const values: unknown[] = [state.menuOpen, state.openName, state.openList];
  const setters = ['menuOpen', 'openName', 'openList'].map((name) => (next: unknown): void => { writes.push(`${name} ← ${String(next)}`); });
  let calls = 0;
  const dispatcher = {
    useState: (initial: unknown) => { const i = calls; calls += 1; inits.push(initial); return [values[i], setters[i]]; },
    useEffect: (run: () => unknown, deps: unknown[]) => { effects.push({ run, deps }); },
  };
  const internals = (React as unknown as { __SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED: { ReactCurrentDispatcher: { current: unknown } } })
    .__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;
  const prev = internals.current;
  internals.current = dispatcher;
  const opener = (): void => {};
  let drawn: unknown;
  try { drawn = LandingHeader({ onRequireLogin: opener }); } finally { internals.current = prev; }
  assert.equal(calls, 3, 'the bar holds three states');
  assert.equal(effects.length, 1, 'and one effect');
  const stand = (place: string, inside: readonly string[]): Stand => ({ place, closest: (selector) => (inside.includes(selector) ? { inside: selector } : null), focus: () => { focused.push(place); } });
  const nameStand = (key: BarMenuKey): Stand => stand(`the name ${key}`, [`button[aria-controls^="${BAR_LIST_ID}-"]`]);
  const linkStand = (key: BarMenuKey): Stand => stand(`a link in the list of the name ${key}`, [`#${listId(key)}`]);
  const places = {
    names: { fs: nameStand('fs'), ps: nameStand('ps'), tm: nameStand('tm'), about: nameStand('about') },
    inLists: { fs: linkStand('fs'), ps: linkStand('ps'), tm: linkStand('tm'), about: linkStand('about') },
    menuButton: stand('the menu button', []),
    inMenu: stand('a link in the menu', [`#${BAR_MENU_ID}`]),
    page: stand('the page', []),
  };
  const doc = {
    activeElement: null as Stand | null,
    addEventListener: (type: string, fn: (e: unknown) => void, options?: unknown) => { added.push({ type, fn, options }); if (!listeners[type]) listeners[type] = []; listeners[type].push(fn); },
    removeEventListener: (type: string, fn: unknown, options?: unknown) => { removed.push({ type, fn, options }); },
    querySelector: (selector: string) => {
      asked.push(selector);
      const key = KEYS.find((k) => selector === `button[aria-controls="${listId(k)}"]`);
      if (key) return places.names[key];
      return selector === `button[aria-controls="${BAR_MENU_ID}"]` ? places.menuButton : null;
    },
  };
  const g = globalThis as unknown as { document?: unknown };
  const had = Object.prototype.hasOwnProperty.call(g, 'document');
  const saved = g.document;
  const inDocument = <T,>(f: () => T): T => { g.document = doc; try { return f(); } finally { if (had) g.document = saved; else delete g.document; } };
  const cleanup = inDocument(() => effects[0].run());
  // focus moves when the person moves it — after the effect has run, before the key — so a handler that read it early reads it wrong
  const focus = (on: Stand | null): void => { doc.activeElement = on; };
  const fire = (type: string, event: unknown): void => inDocument(() => { for (const fn of listeners[type] ? listeners[type] : []) fn(event); });
  const clean = (): void => inDocument(() => { (cleanup as () => void)(); });
  return { writes, focused, asked, added, removed, inits, deps: effects[0].deps, cleanup, clean, focus, fire, places, drawn, setters, opener };
}

test('C6 the state: closed at first; a name opens its own list and closes the one open, and pressed again closes its own; a link in a list closes it; a row opens its list and closes the one open; the menu button opens and closes the menu; a link in the menu closes it; Log in closes it and then opens the login; closing the menu leaves its open list as it was; the one effect\'s Escape and outside press; state in React alone', () => {
  // closed at first: the default export draws every list and the menu hidden, and no button says open
  const first = renderToStaticMarkup(React.createElement(LandingHeader));
  for (const key of KEYS) {
    assert.ok(first.includes(`<div class="ts-drop" id="${listId(key)}" hidden="">`), `the list of the name ${key}: in the markup, hidden`);
    assert.ok(first.includes(`<div class="ts-menu__sub" id="${rowListId(key)}" hidden="">`), `the list of the row ${key}: in the markup, hidden`);
  }
  assert.ok(first.includes(`<nav class="ts-menu" id="${BAR_MENU_ID}" aria-label="Menu" hidden="">`), 'the phone menu: in the markup, hidden');
  assert.equal(count(first, 'aria-expanded="true"'), 0, 'every button says closed');
  assert.equal(count(first, 'aria-expanded="false"'), 9, 'all nine of them: four names, the menu button, four rows');
  // the four names: one state holds the open name, so a name that opens its own list closes the one open
  const bar = pressable(CLOSED);
  press(nameOf(bar.els(), 'fs')); assert.equal(bar.state.openName, 'fs', 'a name opens its own list');
  press(nameOf(bar.els(), 'tm')); assert.equal(bar.state.openName, 'tm', 'another name opens its own, and closes the one open');
  press(nameOf(bar.els(), 'tm')); assert.equal(bar.state.openName, null, 'a second press of the name whose list is open closes that list');
  for (const key of KEYS) { press(nameOf(bar.els(), key)); assert.equal(bar.state.openName, key, `the name ${key} opens the list ${key}`); }
  press(nameOf(bar.els(), 'about')); assert.equal(bar.state.openName, null, 'and the last of them, pressed again, closes its own');
  assert.deepEqual([bar.state.menuOpen, bar.state.openList], [false, null], 'a press of a name leaves the phone menu and its lists as they were');
  // a list: a press on a link in it closes it; a press in it, off a link, leaves it open
  for (const key of KEYS) {
    press(nameOf(bar.els(), key));
    press(listOf(bar.els(), key), offALink); assert.equal(bar.state.openName, key, `a press inside the list ${key}, off a link, leaves it open`);
    press(listOf(bar.els(), key), onALink); assert.equal(bar.state.openName, null, `a press on a link in the list ${key} closes it`);
  }
  // the phone menu and its rows
  const phone = pressable(CLOSED, true);
  press(menuButtonOf(phone.els())); assert.equal(phone.state.menuOpen, true, 'the menu button opens the menu');
  press(rowOf(phone.els(), 'fs')); assert.equal(phone.state.openList, 'fs', 'a row opens its list');
  press(rowOf(phone.els(), 'tm')); assert.equal(phone.state.openList, 'tm', 'another row opens its own, and closes the one open');
  press(rowOf(phone.els(), 'tm')); assert.equal(phone.state.openList, null, 'an open row closes its own');
  assert.deepEqual([phone.state.menuOpen, phone.state.openName], [true, null], 'the rows leave the menu open, and the names as they were');
  press(rowOf(phone.els(), 'ps'));
  press(menuButtonOf(phone.els())); assert.deepEqual([phone.state.menuOpen, phone.state.openList], [false, 'ps'], 'the menu button closes the menu, and closing it leaves its open list as it was');
  press(menuButtonOf(phone.els())); assert.deepEqual([phone.state.menuOpen, phone.state.openList], [true, 'ps'], 'opened again, the list is as it was left');
  press(menuOf(phone.els()), offALink); assert.equal(phone.state.menuOpen, true, 'a press in the menu, off a link, leaves it open');
  press(menuOf(phone.els()), onALink); assert.deepEqual([phone.state.menuOpen, phone.state.openList], [false, 'ps'], 'a link in the menu closes it, and leaves its open list as it was');
  press(menuButtonOf(phone.els()));
  phone.log.length = 0;
  press(wearing(phone.els(), 'ts-menu__login'));
  assert.deepEqual(phone.log, ['menuOpen ← false', 'the login opens'], 'Log in closes the menu, and then opens the login');
  assert.equal(phone.state.openList, 'ps', 'and leaves the open list as it was');
  phone.log.length = 0;
  press(wearing(phone.els(), 'ts-bar__login'));
  assert.deepEqual(phone.log, ['the login opens'], 'the bar\'s own Log in opens the login, and changes no state');
  // THE ONE EFFECT, run for real. First: the default export draws the view with its three states and their setters, each where it
  // belongs (a row's setter that is the name's would draw on the server just the same), and hands on the opener it was given
  const wired = runEffect({ menuOpen: true, openName: 'tm', openList: 'fs' });
  assert.deepEqual(wired.inits, [false, null, null], 'closed at first: the menu, the open name and the open row');
  const drawn = wired.drawn as React.ReactElement<Record<string, unknown>>;
  assert.equal(drawn.type, LandingHeaderView, 'the default export draws the pure view');
  assert.deepEqual([drawn.props.menuOpen, drawn.props.openName, drawn.props.openList], [true, 'tm', 'fs'], 'with its three states, each in its own place');
  assert.deepEqual([drawn.props.setMenuOpen, drawn.props.setOpenName, drawn.props.setOpenList].map((f) => wired.setters.indexOf(f as (next: unknown) => void)), [0, 1, 2], 'and each state\'s own setter');
  assert.equal(drawn.props.onRequireLogin, wired.opener, 'and the login opener it was handed');
  assert.deepEqual(Object.keys(drawn.props).sort(), ['menuOpen', 'onRequireLogin', 'openList', 'openName', 'setMenuOpen', 'setOpenList', 'setOpenName'], 'and nothing else');
  // closed, the effect listens for nothing; it follows the menu's state and the open name's, and not the open row's
  const closedRun = runEffect(CLOSED);
  assert.deepEqual(closedRun.deps, [false, null], 'the effect follows the menu\'s state and the open name, and nothing else');
  assert.deepEqual([closedRun.cleanup, closedRun.added], [undefined, []], 'closed, it listens for nothing');
  const rowOnly = runEffect({ ...CLOSED, openList: 'fs' });
  assert.deepEqual([rowOnly.deps, rowOnly.cleanup, rowOnly.added], [[false, null], undefined, []], 'an open row alone, in a closed menu, is nothing to listen for');
  // a name's list open
  let run = runEffect({ ...CLOSED, openName: 'tm' });
  assert.deepEqual(run.deps, [false, 'tm'], 'the list of Travel Marketplace open');
  assert.deepEqual(run.added.map((a) => [a.type, a.options]).sort(), [['click', undefined], ['keydown', undefined]], 'open, it listens for a key and for a press, with no options');
  run.focus(run.places.inLists.tm);
  run.fire('keydown', { key: 'Enter' });
  assert.deepEqual([run.writes, run.focused], [[], []], 'another key does nothing');
  run.fire('keydown', { key: 'Escape' });
  assert.deepEqual([run.writes, run.focused, run.asked], [['openName ← null'], ['the name tm'], [`button[aria-controls="${listId('tm')}"]`]], 'Escape closes the list and gives focus back to its own name, when focus was inside it — read when the key is pressed');
  run = runEffect({ ...CLOSED, openName: 'tm' });
  run.focus(run.places.page);
  run.fire('keydown', { key: 'Escape' });
  assert.deepEqual([run.writes, run.focused, run.asked], [['openName ← null'], [], []], 'with focus elsewhere, Escape closes it and focus stays where it was');
  run = runEffect({ ...CLOSED, openName: 'tm' });
  run.fire('keydown', { key: 'Escape' });
  assert.deepEqual([run.writes, run.focused], [['openName ← null'], []], 'with focus on nothing, the same');
  run = runEffect({ ...CLOSED, openName: 'tm' });
  run.fire('click', { target: run.places.inLists.tm });
  assert.deepEqual(run.writes, [], 'a press inside the open list is not a press outside');
  for (const key of KEYS) run.fire('click', { target: run.places.names[key] });
  assert.deepEqual(run.writes, [], 'nor is a press on any of the four names: the name\'s own press decides');
  run.fire('click', { target: run.places.page });
  assert.deepEqual(run.writes, ['openName ← null'], 'a press outside the open list and the four names closes the list');
  run.fire('click', { target: run.places.menuButton });
  assert.deepEqual(run.writes, ['openName ← null', 'openName ← null'], 'and the menu button is outside them too');
  assert.equal(typeof run.cleanup, 'function', 'the effect hands back its cleanup');
  run.clean();
  assert.deepEqual(run.removed.map((r) => [r.type, r.options]).sort(), [['click', undefined], ['keydown', undefined]], 'which takes both listeners away, as they were added');
  for (const r of run.removed) assert.ok(run.added.some((a) => a.type === r.type && a.fn === r.fn), `the cleanup takes away the very ${r.type} listener the effect added`);
  // the phone menu open
  run = runEffect({ ...CLOSED, menuOpen: true, openList: 'fs' });
  assert.deepEqual(run.deps, [true, null], 'the phone menu open, one of its lists open');
  run.focus(run.places.inMenu);
  run.fire('keydown', { key: 'Escape' });
  assert.deepEqual([run.writes, run.focused, run.asked], [['menuOpen ← false'], ['the menu button'], [`button[aria-controls="${BAR_MENU_ID}"]`]], 'Escape closes the menu and gives focus back to its button, when focus was inside — and leaves its open list as it was');
  run = runEffect({ ...CLOSED, menuOpen: true });
  run.focus(run.places.page);
  run.fire('keydown', { key: 'Escape' });
  assert.deepEqual([run.writes, run.focused], [['menuOpen ← false'], []], 'with focus elsewhere, Escape closes it and focus stays');
  run = runEffect({ ...CLOSED, menuOpen: true });
  run.fire('click', { target: run.places.page });
  assert.deepEqual(run.writes, [], 'a press outside closes no phone menu: a name\'s list alone closes so');
  // both open (a window narrowed with a list open)
  run = runEffect({ ...CLOSED, menuOpen: true, openName: 'fs' });
  run.fire('click', { target: run.places.page });
  assert.deepEqual(run.writes, ['openName ← null'], 'both open: a press outside closes the list, whatever the menu');
  run = runEffect({ ...CLOSED, menuOpen: true, openName: 'fs' });
  run.focus(run.places.inLists.fs);
  run.fire('keydown', { key: 'Escape' });
  assert.deepEqual([run.writes, run.focused], [['openName ← null', 'menuOpen ← false'], ['the name fs']], 'and Escape closes both, focus going back to the name whose list it was in');
  // state in React alone: three states and one effect, from React's own two hooks; nothing stored, nothing in the address, no generated id
  const header = code(HEADER);
  assert.ok(header.includes('import { Fragment, useEffect, useState } from \'react\';'), 'the bar reads React for a fragment and two hooks');
  assert.equal(count(header, 'useEffect('), 1, 'one effect');
  assert.equal(count(header, 'useState'), 4, 'three states, and the import that names the hook');
  assert.doesNotMatch(header, /localStorage|sessionStorage|indexedDB|\.cookie|useSearchParams|usePathname|useRouter|location\.|history\.|\bfetch\(|\buseId\b/, 'no storage, no cookie, no address, no call, no generated id');
});

// ── C7 · THE MOUNTS AND THE WORDS ────────────────────────────────────────────

/** A mount of the bar, whole: its tag from its name to its close (an arrow inside a prop is no close). */
const MOUNT = /<LandingHeader(?![\w])(?:[^<>]|=>)*?\/>/g;

test('C7 nine mounts, none passing glass and none a register opener; the landing\'s mount as typed, directly above the band; the bar takes one prop, types its own mark and name once each and re-exports BAR_MARK_SRC; BAR_MENU, BAR_PRICING on :80 and the lookup\'s link as the law reads them; two computed classes and no other; every class the bar and the band wear is ruled by the port, and the port rules no other', () => {
  // nine files mount the bar, each once: the landing with its login opener, the signed-out cockpit with its own, the other seven with nothing
  const mounting = srcFiles().filter((file) => /<LandingHeader(?![\w])/.test(code(file)));
  assert.deepEqual(mounting.sort(), [...MOUNTS].sort(), 'nine files mount the bar, and no tenth');
  for (const file of MOUNTS) {
    const mounts = code(file).match(MOUNT) ?? [];
    assert.equal(mounts.length, 1, `${file} mounts the bar once`);
    assert.doesNotMatch(mounts[0], /\bglass\b/, `${file}: its mount passes no glass — every mount draws the same white bar`);
    assert.doesNotMatch(mounts[0], /onRequireAuth/, `${file}: its mount hands the bar no register opener`);
    assert.match(flat(mounts[0]), /^<LandingHeader( onRequireLogin=\{.*\})? \/>$/, `${file}: its mount passes a login opener, or nothing`);
  }
  assert.equal(MOUNTS.filter((file) => (code(file).match(MOUNT) ?? []).map(flat)[0] === '<LandingHeader />').length, 7, 'seven of the nine pass nothing at all');
  // the landing's mount, as typed: directly above the band, and no longer inside it
  const landing = code(LANDING);
  const mount = '<LandingHeader onRequireLogin={onRequireLogin} />';
  assert.equal(count(landing, mount), 1, 'the landing\'s mount, as typed');
  assert.match(landing.slice(landing.indexOf(mount) + mount.length, landing.indexOf(HERO_OPEN)), /^\s*$/, 'it stands directly above the band: nothing between the two');
  assert.ok(!heroOf(landing).includes('<LandingHeader'), 'and the band holds no bar: it is laid over nothing');
  // the bar's one prop: the login opener. Glass left with the glass bar, the panel's id with the panel, its opener with both
  const header = code(HEADER);
  const props = header.slice(header.indexOf('type LandingHeaderProps = {'), header.indexOf('};', header.indexOf('type LandingHeaderProps = {')) + 2);
  assert.equal(flat(props), 'type LandingHeaderProps = { onRequireLogin?: () => void; };', 'the bar takes one prop');
  for (const gone of ['glass', 'BAR_MEGA_ID', 'ts-mega', 'panelFrom', 'setPanelFrom', 'ts-pill-gold', 'ts-bar__pill']) assert.doesNotMatch(header, new RegExp(`\\b${gone}\\b`), `${gone} is named nowhere in the bar's code`);
  // the bar types its own mark and name, once each, as constants under the re-export; it reads the lockup's mark only to re-export it
  const lines = header.split('\n');
  assert.equal(lines[76], 'import { BAR_MARK_SRC } from \'@/lib/brandLockup\';', ':77 — the lockup\'s mark alone is imported');
  assert.equal(lines[144], 'export { BAR_MARK_SRC };', ':145 — and re-exported, for this file\'s readers');
  assert.equal((header.match(/\bBAR_MARK_SRC\b/g) ?? []).length, 2, 'named twice: the import and the re-export — the bar does not draw it');
  assert.doesNotMatch(header, /\bBAR_WORDMARK\b/, 'the lockup\'s capitals are no longer read here');
  assert.ok(lines.indexOf('const BAR_CREST_SRC = \'/brand/temple-stuart-crest.png\';') > 144 && lines.indexOf('const BAR_NAME = \'Temple Stuart\';') > 144, 'the bar\'s own mark and name are constants under the re-export');
  for (const typed of ['\'/brand/temple-stuart-crest.png\'', '\'Temple Stuart\'']) assert.equal(count(header, typed), 1, `${typed} is typed once in the bar`);
  assert.equal(count(header, '<img className="ts-brand__mark" src={BAR_CREST_SRC} alt="" />'), 1, 'the mark is drawn once, from its constant');
  assert.equal(count(header, '<span className="ts-brand__name">{BAR_NAME}</span>'), 1, 'and the name once, from its');
  assert.equal(count(header, '/brand/'), 1, 'no other path under /brand is typed in the bar');
  assert.ok(existsSync(resolve(ROOT, 'public/brand/temple-stuart-crest.png')), 'the crest on white is on disk');
  // BAR_MENU, BAR_PRICING and the lookup's link, as the build law reads them (scripts/assert-tool-registry.ts: the guest law, and the door it cites by line)
  assert.equal(lines[79], 'export const BAR_PRICING = { label: \'Pricing\', href: \'/how-pricing-works\' } as const;', ':80 — BAR_PRICING, on the line the law cites');
  assert.deepEqual(BAR_PRICING, { label: 'Pricing', href: '/how-pricing-works' }, 'and its value');
  assert.equal((header.match(/booking\/manage/g) ?? []).length, 1, 'the bar links /booking/manage once');
  assert.ok(header.includes('const BAR_LOOKUP = { label: \'Look up your booking →\', href: \'/booking/manage\' } as const;'), 'the lookup\'s words and path, typed together');
  assert.match(header, /\{ key: 'tm', name: EXPLORE_PILLAR\.heading, links: [^\n]*, more: BAR_LOOKUP \},/, 'as the travel column\'s foot link');
  assert.equal((header.match(/\bBAR_LOOKUP\b/g) ?? []).length, 2, 'BAR_LOOKUP is named twice: its declaration and that foot link');
  assert.ok(lines[125].startsWith('export const BAR_MENU: readonly BarColumn[] = [') && lines[141] === '];', 'BAR_MENU stands on :126 to :142');
  assert.deepEqual(BAR_MENU.map((column) => [column.key, column.links.length, column.more === null]), [['fs', 4, false], ['ps', 6, true], ['tm', 6, false], ['about', 5, true]], 'four columns: their keys, how many links each holds, and which have a foot link');
  // two computed classes, the open name's and the open row's, and no other; no colour and no style attribute
  assert.deepEqual(header.match(/className=\{[^\n]*?\}(?= type="button")/g), [
    'className={openName === column.key ? \'ts-bar__trigger ts-bar__trigger--open\' : \'ts-bar__trigger\'}',
    'className={openList === column.key ? \'ts-menu__row ts-menu__row--group ts-menu__row--open\' : \'ts-menu__row ts-menu__row--group\'}',
  ], 'the open name\'s class and the open row\'s, each on its own button');
  assert.equal(count(header, 'className={'), 2, 'and no third computed class');
  assert.ok(!header.includes('style='), 'no style attribute in the bar');
  assert.doesNotMatch(header, RAW_COLOUR, 'and no colour typed');
  // every class the bar and the band wear is ruled by the port — the class itself, not one that starts like it — and the port rules no class neither wears
  const computed = ['ts-bar__trigger', 'ts-bar__trigger--open', 'ts-menu__row', 'ts-menu__row--group', 'ts-menu__row--open'];
  const worn = new Set([...classesOf(header), ...computed, ...classesOf(heroOf(landing))]);
  const ruled = portClasses();
  for (const cls of worn) {
    assert.ok(cls.startsWith('ts-'), `${cls}: the bar and the band wear the reference's classes only, behind the prefix`);
    assert.ok(ruled.has(`.${cls}`), `.${cls} is named by a rule of the port`);
  }
  assert.deepEqual([...ruled].filter((cls) => !worn.has(cls.slice(1))), [], 'and every class the port rules is worn by the bar or the band');
});

// ── C8 · GITHUB'S MARK ───────────────────────────────────────────────────────

test('C8 GitHub\'s mark on the pill: one span, decorative, before the words; the mask and the file\'s path in the port alone, at the sizes of the reference\'s own rule', () => {
  // the span: the pill's first child, decorative and empty, before the words and the outward arrow
  const band = heroOf(code(LANDING));
  assert.equal(count(band, 'ts-github-mark'), 1, 'one mark in the band');
  const tokens = tokensOf(bandAsMarkup(band), 'app');
  const pill = tokens.findIndex((token) => token.startsWith('<a ') && token.includes('class=hero__github'));
  assert.ok(pill > -1, 'the pill is in the band');
  assert.deepEqual(tokens.slice(pill + 1, pill + 6), ['<span aria-hidden=true class=github-mark>', '</span>', '<span >', '#text Clone it on GitHub', '</span>'], 'the mark stands first in the pill, hidden from a reader and empty; the words follow it');
  assert.ok(tokens[pill + 6].startsWith('<svg ') && tokens[pill + 6].includes('class=hero__out'), 'and the outward arrow follows the words');
  // the port: the reference's own rule for the mark, renamed, and nothing else — the pill's ink through a mask of the file, at the reference's sizes
  const renamed = (line: string): string => [mediaOf(line), selectorOf(line).replace('.github-mark', '.ts-github-mark'), declOf(line).split(MARK_URL[0]).join(MARK_URL[1])].join(' | ');
  const theirs = declarations(uncommented(designLines().join('\n'))).filter((line) => selectorOf(line) === '.github-mark').map(renamed);
  const ours = declarations(portCss()).filter((line) => selectorOf(line).includes('.ts-github-mark'));
  assert.deepEqual(ours, theirs, 'the mark\'s rules are the reference\'s, and no other rule names it');
  assert.deepEqual(ours, [
    ' | .ts-github-mark | flex: none',
    ' | .ts-github-mark | width: clamp(15px, 1.15vw, 20px)',
    ' | .ts-github-mark | height: clamp(15px, 1.15vw, 20px)',
    ' | .ts-github-mark | background-color: currentColor',
    ' | .ts-github-mark | -webkit-mask: url(/logos/github.svg) center / contain no-repeat',
    ' | .ts-github-mark | mask: url(/logos/github.svg) center / contain no-repeat',
    '@media (max-width: 1023.98px) | .ts-github-mark | width: 17px',
    '@media (max-width: 1023.98px) | .ts-github-mark | height: 17px',
  ], 'drawn in the pill\'s ink through a mask of the file: from 15px to 20px by the window\'s width, and 17px under 1024px');
  // the file's path is in the port alone: twice in the stylesheet, both in the mark's rule; in no component
  assert.ok(existsSync(resolve(ROOT, 'public/logos/github.svg')), 'public/logos/github.svg is on disk');
  assert.equal(count(code(GLOBALS), 'github.svg'), 2, 'the stylesheet names the file twice');
  assert.equal(count(portCss(), MARK_URL[1]), 2, 'both in the port: the mask and its prefixed twin');
  assert.deepEqual(srcFiles().filter((file) => code(file).includes('/logos/github')), [], 'and no .ts or .tsx file under src, outside the tests, types the path');
  assert.ok(!band.includes('mask') && !band.includes('style='), 'the band sets no mask of its own');
});
