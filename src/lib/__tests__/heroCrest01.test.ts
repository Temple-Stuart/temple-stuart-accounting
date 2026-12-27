/**
 * HERO-CREST-01 (Alex, design canvas, 2026-11-11) — THE GUEST LANDING'S HERO AND THE TOP BAR, AS DRAWN.
 *
 * The spec is a file: design-refs/hero-crest-01/Hero-Reference.html ("every value in its stylesheet is the design"), with
 * its README beside it. The hero is src/components/landing/Landing.tsx's band; the bar is
 * src/components/landing/LandingHeader.tsx, on its six mounts (nine since HOME-PAGES-01, 2026-11-14); both are drawn by the reference's own stylesheet, ported
 * to the foot of src/app/globals.css (and the bar's menu, since HOME-MENU-01, 2026-11-16, by design-refs/home-menu-01's second stylesheet after it: homeMenu01.test.ts holds that block).
 *
 *   T1  the handoff landed — four files byte for byte (sha256): the README, the reference, the two crest files. The
 *       mark is held by its presence and exact size only (a PNG does not survive the reader's utf8, so its bytes are
 *       not held here); the two SVGs hold shapes and gradients only;
 *   T2  the colours are tokens, named and valued as the README's table — its seventeen names on its values and its
 *       glass row's fill and line (glass-fill, glass-line, as the reference's :root names them), in its order; the same in the reference's :root, in globals.css (--ts-<name>, each declared once in the whole file)
 *       and behind tailwind.config.ts's `hero` and `glass` families; DESIGN.md's table carries the same names on the
 *       same values;
 *   T3  the app's stylesheet IS the reference's — declaration by declaration, in order, but for the five differences
 *       named in globals.css; no hex in it; every variable it reads is declared; nothing follows it in the file but the menu's block
 *       (HOME-MENU-01, 2026-11-16: design-refs/home-menu-01's second stylesheet, which homeMenu01.test.ts holds line for line — "nothing
 *       follows it" until then) and
 *       nothing above it names one of its classes, by class selector or class attribute selector, at any depth, nor
 *       the headline by its id. (NOT HELD: an ELEMENT selector above it — h1, button, a, as Tailwind's base writes
 *       them — still reaches these elements; so do a browser's own defaults, and so would a second stylesheet imported
 *       after this one. globals.css names the one place that shows.);
 *   T4  the hero, as drawn — closed, token for token: every tag of the band with every attribute, every expression and
 *       every word of text, in the reference's order and nesting, and nothing else; the crest's one <picture>, the bar
 *       laid over it, the copy; the headline's three sentences and the subline from src/lib/brandLines.ts; both buttons
 *       with the handler and the href they had; the BSL pill and the arrow glyph gone; no colour, no computed class and
 *       no house utility typed in it;
 *   T5  the bar's words and links — the four names that open its menu, each by its own name (the three pillars' headings and
 *       About Us, src/lib/homeActWords.ts — never typed in the bar), the menu's anchors from their home (src/lib/homeAnchors.ts —
 *       never a typed id); Pricing; the gold mark; "create account" gone, and the code's one link back, in the menu (HOME-MENU-01,
 *       2026-11-16: the three pillars on their own sections, and "GitHub" gone, until then — the menu's words are homeMenu01.test.ts's);
 *   T6  one pill, two fills, and Log in's two modes — rendered: filled is the default, glass is asked for; a button
 *       where a login opener is given, a link to '/' where none is; the phone menu opens on the four names as rows, each with its
 *       list, and starts closed, the panel and the lists in the markup, hidden (HOME-MENU-01, 2026-11-16: "the menu repeats the bar
 *       and starts closed" until then);
 *   T7  the phone menu's open-or-closed is React state and nothing else — and the bar's imports are a closed list, so
 *       no helper can carry it out; it closes on a link, on Log in, on Escape and on the button; the bar's own Log in
 *       calls the login opener (HOME-MENU-01, 2026-11-16: the panel's opener and the open list are React state beside it, Escape gives
 *       focus back, and the closed list of imports holds three more light homes);
 *   T8  nine mounts — the landing asks for glass, the other eight pass nothing new, seven of them nothing at all; no
 *       mount hands the bar a register opener; nine files import the bar, under its own name, and no tenth. (Six, five,
 *       four and "no seventh" until HOME-PAGES-01, 2026-11-14: the three sections' own pages mount the bar too.)
 *   T9  "create account" is still reachable from Log in — the one LoginBox's own switch, and the openers that reach it;
 *   T10 #modules has one home — MODULES_ANCHOR, read by the bar until HOME-MENU-01 (2026-11-16) and by nothing under src since
 *       (and by the footer until HOME-PAGES-01, 2026-11-14: its first link opens the how-to's own page now); it equals the how-to's own id;
 *   T11 GitHub's mark — public/logos/github.svg, in the form the folder's Simple Icons files have (only this file is
 *       held to it: the Built-on wall's own files may be dropped in whatever form their vendors ship), drawn through a
 *       mask in the button's ink, 20px (17px under 1024px), decorative; its path typed in no .ts or .tsx file under src outside
 *       __tests__;
 *   T12 the reachability law's door to /how-pricing-works cites the line the bar's Pricing link is defined on — read
 *       by content, so the citation cannot drift;
 *   T13 the rulings are on the page — each of Alex's three removals quoted where it was made.
 *
 * FOOTER-02 (Alex's board, approved 2026-11-12 23:30 Manila): the footer opens with the bar's gold crest and wordmark, so the mark's path
 * and the wordmark moved to one plain leaf, src/lib/brandLockup.ts, which the bar and the footer both read. The bar draws exactly what it
 * drew, and re-exports BAR_MARK_SRC (this file still imports it from the bar). T7's closed list of the bar's imports gained that leaf's
 * line, with a dated note; the law's door to /how-pricing-works (T12) re-cites BAR_PRICING's line, one lower. Nothing else here moved.
 *
 * HERO-CASTLE-01 (Alex, design canvas, 2026-12-27): the castle hero replaces what this design drew — the band, the pill of a bar and, with
 * HOME-MENU-01's, the one panel. THREE BLOCKS OF THIS FILE WENT WHOLE, each left with no check that still stood: T3 (the old port, held to this
 * reference), T4 (the old band, token for token) and T6 (the old bar, rendered). Their entries above stand as the record of what they held, and
 * src/lib/__tests__/heroCastle01.test.ts holds their successors: C3 the port, C4 the band, C5 the bar rendered. T5, T7, T8 and T11 are re-pointed
 * where a fact still stands in a new form, each with a dated note. T1, T2, T9, T10, T12 and T13 hold what they held: the handoff, the nineteen
 * tokens (five of them with no reader left), the register opener, #modules, the law's door and the rulings.
 *
 * Source is read through code() and comments() only (the reader law). rejoin() is used for whole-file digests alone.
 * Every pattern that holds code reads code(); T13 reads comments(), where the rulings are quoted.
 * No clock, no live call, no database. What a browser must show — the look at 1440, 1024 and 390, no sideways scroll
 * from 340px, the headline on three lines, the two buttons side by side — cannot be held here; it is in the PR.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { code, comments, rejoin } from '../sourceText';
import { CODE_URL, FOOTER_SERVICES_LINKS } from '../footerWords';
import { DEMO_ANCHOR, MODULES_ANCHOR, SERVICES_ANCHOR } from '../homeAnchors';
import { ABOUT_US_HEADING, BUILD_PILLAR, EXPLORE_PILLAR, PLAN_PILLAR } from '../homeActWords';
import { BAR_MARK_SRC, BAR_MENU, BAR_MENU_ID, BAR_PRICING } from '@/components/landing/LandingHeader'; // HOME-MENU-01 (2026-11-16), ruling d: BAR_MENU where BAR_PRODUCT_LINKS was imported until then
import tailwindConfig from '../../../tailwind.config';

const ROOT = process.cwd();
const README = 'design-refs/hero-crest-01/README.md';
const REFERENCE = 'design-refs/hero-crest-01/Hero-Reference.html';
const CREST_DESKTOP = 'public/brand/hero-crest-desktop.svg';
const CREST_MOBILE = 'public/brand/hero-crest-mobile.svg';
const MARK = 'public/brand/temple-stuart-crest-gold.png';
const GITHUB = 'public/logos/github.svg';
const GLOBALS = 'src/app/globals.css';
const LANDING = 'src/components/landing/Landing.tsx';
const HEADER = 'src/components/landing/LandingHeader.tsx';
const GUEST = 'src/components/landing/GuestLanding.tsx';
const HOME_CLIENT = 'src/components/home/HomeClient.tsx';
const LOGIN_BOX = 'src/components/LoginBox.tsx';
const ANCHORS = 'src/lib/homeAnchors.ts';
const FOOTER_WORDS = 'src/lib/footerWords.ts';
const HOW_TO = 'src/components/landing/HowToSection.tsx';
const LAW = 'scripts/assert-tool-registry.ts';
/**
 * The eight mounts that are not the landing — the first passes a login opener, the other seven pass nothing. HOME-PAGES-01 (Alex's
 * brief, 2026-11-14, ruling b: "THE SHELL is /how-it-works's: the min-h-screen wrapper, <LandingHeader /> filled, <main>,
 * <LandingFooter />."): the last three joined — the pages three of the home page's sections got. Until then: "The five mounts that are
 * not the landing — the first passes a login opener, the other four pass nothing", the list ending at the trip page.
 */
const OTHER_MOUNTS = [HOME_CLIENT, 'src/app/modules/[pillar]/ModulePageClient.tsx', 'src/app/how-it-works/page.tsx', 'src/app/pricing/page.tsx', 'src/app/my-trip/[id]/page.tsx', 'src/app/financial-software/page.tsx', 'src/app/professional-services/page.tsx', 'src/app/about/page.tsx'] as const;

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const flat = (s: string): string => s.replace(/\s+/g, ' ').trim();
const sha256 = (s: string): string => createHash('sha256').update(s, 'utf8').digest('hex');
/** A whole file's digest, through the reader: the two halves put back together are the file (sourceText.ts rejoin). */
const digest = (file: string): string => sha256(rejoin(code(file), comments(file)));
const size = (file: string): number => statSync(resolve(ROOT, file)).size;

// ── the stylesheets, read as lists of declarations ───────────────────────────

/**
 * A stylesheet (its comments already removed by code()) as one line per declaration, in order:
 * "<media> | <selector> | <property>: <value>", whitespace collapsed. Two levels only — rules, and rules inside @media —
 * which is all either stylesheet holds.
 */
function declarations(css: string): string[] {
  const out: string[] = [];
  const walk = (text: string, media: string): void => {
    let i = 0;
    while (i < text.length) {
      const open = text.indexOf('{', i);
      if (open < 0) break;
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
      else for (const d of body.split(';').map(flat).filter(Boolean)) out.push(`${media} | ${prelude} | ${d}`);
      i = j;
    }
  };
  walk(css, '');
  return out;
}

/** The reference's stylesheet: what stands between <style> and </style>. */
function referenceCss(): string {
  const html = code(REFERENCE);
  assert.equal(count(html, '<style>'), 1, 'one stylesheet in the reference');
  return html.slice(html.indexOf('<style>') + '<style>'.length, html.indexOf('</style>'));
}
/** globals.css :root — its declarations as name → value. */
function rootTokens(): Map<string, string> {
  const css = code(GLOBALS);
  const at = css.indexOf(':root {');
  assert.ok(at > -1 && (css.match(/:root\b/g) ?? []).length === 1, 'one :root in globals.css, however it is spaced');
  const map = new Map<string, string>();
  for (const line of declarations(css.slice(at, css.indexOf('}', at) + 1))) {
    const decl = line.split(' | ')[2];
    map.set(decl.slice(0, decl.indexOf(':')), decl.slice(decl.indexOf(':') + 1).trim());
  }
  return map;
}
/** The port: everything in globals.css from the hero's first rule to the end of the file (HOME-MENU-01, 2026-11-16: and so the menu's block with it, which follows the port to the end of the file and which T3 sets apart — the port alone ran to the end of the file until then). */
function portCss(): string {
  // HERO-CASTLE-01 (2026-12-27): the port this helper reads is the castle hero's now, from the same first rule's name to the end of the file; the menu's block and T3 are gone.
  const css = code(GLOBALS);
  const at = css.indexOf('.ts-hero {');
  assert.ok(at > -1, 'the port opens at .ts-hero');
  assert.ok(at > css.indexOf('.ts-chipfade'), 'at the foot of the file, under everything that was there');
  return css.slice(at);
}

/**
 * The new colours, NAMED AND VALUED AS THE README'S TABLE (design-refs/hero-crest-01/README.md, "Tokens"). The reference
 * writes each --<name>; the app writes it --ts-<name>.
 */
const TOKENS: ReadonlyArray<readonly [name: string, value: string]> = [
  ['hero-violet-1', '#6A33E0'], ['hero-violet-2', '#4D1FBC'], ['hero-violet-3', '#32118A'], ['hero-violet-4', '#210A5E'],
  ['hero-bloom', '162 107 255'],
  ['hero-orchid', '217 70 239'],
  ['hero-ink', '#FAF8F4'],
  ['hero-ink-soft', '#E4E0F2'],
  ['hero-ink-nav', '#E8E4F5'],
  ['hero-gold', '#F6C95C'],
  ['hero-gold-1', '255 236 178'], ['hero-gold-2', '248 203 90'], ['hero-gold-3', '236 178 62'],
  ['hero-on-gold', '#2A0F5C'],
  ['hero-well', '#210B5C'],
  ['hero-rim-gold', '#F8CB5A'], ['hero-rim-lilac', '#B9A2FF'],
  ['glass-fill', 'rgb(255 255 255 / 0.10)'], ['glass-line', 'rgb(255 255 255 / 0.22)'],
];
/** A colour the stylesheet reads at an alpha is stored as three channels; one it reads solid, as written. */
const isChannels = (value: string): boolean => /^\d+ \d+ \d+$/.test(value);
/**
 * A token table — the README's "Tokens" and DESIGN.md's — read as [name, value] pairs in the table's own order. A row
 * names its tokens in backticks in its first cell and gives their values in backticks in its second, in the same order;
 * "`hero-violet-1` … `-4`" is the run from 1 to 4. The README writes its glass row differently, and spells neither
 * name: the row is read as glass-fill and glass-line, the names the reference's :root and DESIGN.md give them —
 * "| glass | `rgb(255 255 255 / 0.10)` fill · `/ 0.22` line · …" — the fill, then the line as the fill's white at a second alpha.
 */
function tableTokens(file: string, heading: string): Array<[name: string, value: string]> {
  const doc = code(file);
  const from = doc.indexOf(`\n${heading}`);
  assert.ok(from > -1, `${file} has the section "${heading}"`);
  const end = doc.indexOf('\n## ', from + 1);
  const rows = doc.slice(from, end < 0 ? doc.length : end).split('\n').filter((l) => l.startsWith('| ') && !l.startsWith('| Token |'));
  const ticked = (cell: string): string[] => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  const out: Array<[string, string]> = [];
  for (const row of rows) {
    const [nameCell, valueCell] = row.split('|').slice(1).map((cell) => cell.trim());
    if (nameCell === 'glass') {
      const glass = /^`(rgb\(255 255 255 \/ )(0\.\d+)\)` fill · `\/ (0\.\d+)` line\b/.exec(valueCell);
      assert.ok(glass, `${file}: the glass row reads "<fill> fill · / <alpha> line"`);
      out.push(['glass-fill', `${glass[1]}${glass[2]})`], ['glass-line', `${glass[1]}${glass[3]})`]);
      continue;
    }
    const named = ticked(nameCell);
    const last = named.length === 2 ? /^-(\d+)$/.exec(named[1]) : null;
    const first = last ? /^(.+)-(\d+)$/.exec(named[0]) : null;
    const names = last && first ? Array.from({ length: Number(last[1]) - Number(first[2]) + 1 }, (_, i) => `${first[1]}-${Number(first[2]) + i}`) : named;
    const values = ticked(valueCell);
    assert.equal(values.length, names.length, `${file}: ${nameCell} — as many values as names`);
    names.forEach((name, i) => out.push([name, values[i]]));
  }
  return out;
}

// ── the hero's markup ────────────────────────────────────────────────────────

const HERO_OPEN = '<div className="ts-hero">';
/** The band, from its opening <div> to that div's own closing tag — Landing.tsx's code, comments removed. Found by depth, so its layout on the page does not matter. */
function heroOf(landing: string): string {
  const from = landing.indexOf(HERO_OPEN);
  assert.ok(from > -1, `Landing.tsx opens the band: ${HERO_OPEN}`);
  assert.equal(count(landing, HERO_OPEN), 1, 'one band');
  let depth = 0;
  for (const m of landing.slice(from).matchAll(/<(\/?)div\b[^<>]*>/g)) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return landing.slice(from, from + (m.index ?? 0) + m[0].length);
  }
  assert.fail('the band\'s <div> is never closed');
}
/** Every class a source types in a className="…" attribute. */
const classesOf = (source: string): string[] => [...source.matchAll(/className="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/).filter(Boolean));
/** No colour typed: no hex, no colour function, no arbitrary-value utility. */
const RAW_COLOUR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|color-mix)\(|\[#/;

function srcFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const abs = `${dir}/${name}`;
    if (statSync(abs).isDirectory()) { if (name !== '__tests__' && name !== 'node_modules') out.push(...srcFiles(abs)); continue; }
    if (name.endsWith('.ts') || name.endsWith('.tsx')) out.push(abs.replace(`${ROOT}/`, ''));
  }
  return out;
}

// ── T1 · THE HANDOFF ─────────────────────────────────────────────────────────

test('T1 the five handoff files are in the tree — the README, the reference and the two crest files byte for byte (sha256), the mark by its presence and exact size; the two SVGs hold shapes and gradients only', () => {
  const HANDOFF: ReadonlyArray<readonly [file: string, bytes: number, sha: string]> = [
    [README, 7470, '87d9b31a906b3c7747cddafdc8f96a9f482722c868023099ba70985e7fe6a613'],
    [REFERENCE, 18959, 'e679f99052bee4a10d4a3b3a8fabd3bd4cac10dd4e5e0589030a8334c3cb08fe'],
    [CREST_DESKTOP, 156966, '38a410054bfd2d8f2957e9e39bcba56ba7049902a693b127660e582e67eb2899'],
    [CREST_MOBILE, 128679, 'b903436f863e8d6dfc1cdd0b41b0acadcd26b6cbd9466a97aed6d163bd5e67fe'],
  ];
  for (const [file, bytes, sha] of HANDOFF) {
    assert.ok(existsSync(resolve(ROOT, file)), `${file} is in the tree`);
    assert.equal(size(file), bytes, `${file}: its size`);
    assert.equal(digest(file), sha, `${file}: byte for byte as handed over — never redrawn, traced or hand-edited`);
  }
  // A PNG is not text: the reader decodes utf8, so its bytes cannot be digested here. Its presence and exact size are held — a
  // different picture of the same 22,269 bytes would pass this line.
  assert.ok(existsSync(resolve(ROOT, MARK)), `${MARK} is in the tree`);
  assert.equal(size(MARK), 22269, `${MARK}: its size`);
  for (const svg of [CREST_DESKTOP, CREST_MOBILE]) {
    assert.equal(comments(svg).trim(), '', `${svg}: nothing in it reads as a comment, so code() is the whole file`);
    const text = code(svg);
    const tags = [...new Set([...text.matchAll(/<([A-Za-z][A-Za-z0-9]*)/g)].map((m) => m[1]))].sort();
    assert.deepEqual(tags, ['circle', 'defs', 'g', 'linearGradient', 'path', 'radialGradient', 'stop', 'svg'], `${svg}: paths, circles and gradients only — no script, no embedded image`);
    assert.doesNotMatch(text, /\bhref\s*=|url\(\s*['"]?(?!#)|<!ENTITY|\bon[a-z]+\s*=/i, `${svg}: no outside reference and no handler`);
  }
});

// ── T2 · THE TOKENS ──────────────────────────────────────────────────────────

test('T2 the design\'s colours are tokens, named and valued as the README\'s table: the reference\'s :root, globals.css :root (--ts-<name>), tailwind.config.ts\'s hero and glass families and DESIGN.md\'s table hold the same nineteen', () => {
  assert.equal(TOKENS.length, 19);
  assert.equal(new Set(TOKENS.map(([name]) => name)).size, 19, 'nineteen names');
  // the two tables, read row by row: each name on its own value, in the README's order — not a value found somewhere in the file
  const pairs = TOKENS.map(([name, value]) => [name, value]);
  assert.deepEqual(tableTokens(README, '## Tokens'), pairs, 'the README\'s table: its seventeen names and its glass row\'s fill and line, each on this value, in this order');
  assert.deepEqual(tableTokens('DESIGN.md', '## The guest hero and the top bar'), pairs, 'DESIGN.md\'s table: the same names on the same values');
  // the reference's own :root — the nineteen colours and its two geometry properties, nothing else
  const refRoot = new Map(declarations(referenceCss()).filter((d) => d.startsWith(' | :root | ')).map((d) => {
    const decl = d.split(' | ')[2];
    return [decl.slice(0, decl.indexOf(':')), decl.slice(decl.indexOf(':') + 1).trim()] as const;
  }));
  assert.deepEqual([...refRoot.keys()].sort(), [...TOKENS.map(([name]) => `--${name}`), '--crest-x', '--crest-w'].sort(), 'the reference declares these nineteen colours and its two geometry properties');
  const root = rootTokens();
  for (const [name, value] of TOKENS) {
    assert.equal(refRoot.get(`--${name}`), value, `the reference: --${name}`);
    assert.equal(root.get(`--ts-${name}`), value, `globals.css :root: --ts-${name} — the reference's value, the house prefix`);
  }
  // nothing else wears the two prefixes, and no value is typed twice under a second name
  const ours = [...root.keys()].filter((k) => k.startsWith('--ts-hero-') || k.startsWith('--ts-glass-')).sort();
  assert.deepEqual(ours, TOKENS.map(([name]) => `--ts-${name}`).sort(), 'the nineteen, and no twentieth');
  // each is declared ONCE in the whole file: a second declaration anywhere — another rule, a second :root — would override the first for every visitor
  const declared = [...code(GLOBALS).matchAll(/(--ts-(?:hero|glass)-[\w-]+)\s*:/g)].map((m) => m[1]).sort();
  assert.deepEqual(declared, TOKENS.map(([name]) => `--ts-${name}`).sort(), 'declared once each in globals.css, and nowhere a second time');
  // tailwind.config.ts, read as the object it exports — not as text, so neither its quotes nor its layout matter: each family holds
  // its tokens and nothing else, and each entry reads its variable (as channels where the stylesheet draws the colour at an alpha)
  const colors = (tailwindConfig.theme?.extend?.colors ?? {}) as Record<string, unknown>;
  for (const family of ['hero', 'glass']) {
    const expected = Object.fromEntries(TOKENS.filter(([name]) => name.startsWith(`${family}-`)).map(([name, value]) => [name.slice(family.length + 1), isChannels(value) ? `rgb(var(--ts-${name}) / <alpha-value>)` : `var(--ts-${name})`]));
    assert.deepEqual(colors[family], expected, `tailwind.config.ts: the ${family} family holds its tokens and nothing else, each reading its variable`);
  }
});

// HERO-CASTLE-01 (2026-12-27): T3, the old port held to this reference declaration by declaration, with the menu's block after it and nothing above it naming its classes — replaced by the castle hero; heroCastle01 C3 holds what stands now

// HERO-CASTLE-01 (2026-12-27): T4, the old band token for token: the crest's one picture, the bar laid over it, the copy with its subline, the two pill buttons — replaced by the castle hero; heroCastle01 C4 holds what stands now

// ── T5 · THE BAR'S WORDS AND LINKS ───────────────────────────────────────────

test('T5 the bar: four names that open its menu, each by its own name (the three pillars on their own sections until HOME-MENU-01, 2026-11-16) — no name and no id typed in the bar; Pricing; the gold mark (HERO-CASTLE-01, 2026-12-27: the lockup\'s, which the bar re-exports — the bar\'s own mark is the crest on white); "create account" gone, and the code back in the menu; no colour typed', () => {
  // HOME-MENU-01 (2026-11-16), rulings a, d and e: the bar's names open its menu and land on no section; BAR_MENU, where BAR_PRODUCT_LINKS stood,
  // holds the four columns, and homeMenu01.test.ts holds every word and destination in it. Until then this test held BAR_PRODUCT_LINKS equal to
  // [{ label: 'Financial Software', href: '/#modules' }, { label: 'Professional Services', href: '/#services' }, { label: 'Travel Marketplace',
  // href: '/#demo' }], each href built from its section's anchor and each label its pillar's heading.
  assert.deepEqual(BAR_MENU.map((column) => [column.key, column.name]), [['fs', 'Financial Software'], ['ps', 'Professional Services'], ['tm', 'Travel Marketplace'], ['about', 'About Us']]);
  assert.deepEqual(BAR_MENU.map((column) => column.name), [PLAN_PILLAR.heading, BUILD_PILLAR.heading, EXPLORE_PILLAR.heading, ABOUT_US_HEADING], 'each name is its pillar\'s heading, and About Us its own — the design\'s words are the pillars\' names (PILLAR-NAMES-01)');
  assert.deepEqual(BAR_MENU.flatMap((column) => column.links).filter((link) => link.href === `/#${MODULES_ANCHOR}` || link.href === `/#${SERVICES_ANCHOR}`), [], 'nothing in the menu lands on the sections the names landed on until then');
  // HOME-PAGES-01 (Alex's brief, 2026-11-14): the footer's first two SERVICES links open the sections' own pages. The bar's three are not that
  // brief's — its "NOT IN THIS PR" names "The top bar and its links." — and still land on the home page's sections. So the two lists share their
  // names, in order, and one target. Until then this line held them equal, name and href: assert.deepEqual(BAR_PRODUCT_LINKS.map((l) => ({ label:
  // l.label, href: l.href })), FOOTER_SERVICES_LINKS.map((l) => ({ label: l.label, href: l.href })), 'the same three names on the same three
  // sections as the footer's SERVICES column, in its order').
  // HOME-MENU-01 (2026-11-16), beside the note above: the bar's names land on no section now — they open the menu; the footer's SERVICES column keeps
  // the same three names, in its order, and the travel column's five tabs share its third target. Until then the two lines below held
  // BAR_PRODUCT_LINKS' labels equal to the footer's, and BAR_PRODUCT_LINKS[2].href equal to FOOTER_SERVICES_LINKS[2].href.
  assert.deepEqual(BAR_MENU.slice(0, 3).map((column) => column.name), FOOTER_SERVICES_LINKS.map((l) => l.label), 'the same three names as the footer\'s SERVICES column, in its order');
  assert.deepEqual(BAR_MENU[2].links.slice(1).map((link) => link.href), Array(5).fill(FOOTER_SERVICES_LINKS[2].href), 'and the target the two still share: the travel column\'s five tabs land on the Travel Marketplace\'s section');
  assert.deepEqual(FOOTER_SERVICES_LINKS.slice(0, 2).map((l) => l.href), ['/financial-software', '/professional-services'], 'the footer\'s first two open the sections\' own pages');
  assert.deepEqual(BAR_PRICING, { label: 'Pricing', href: '/how-pricing-works' });
  assert.equal(BAR_MARK_SRC, '/brand/temple-stuart-crest-gold.png');
  assert.ok(existsSync(resolve(ROOT, `public${BAR_MARK_SRC}`)), 'the mark is a file in public/');
  const header = code(HEADER);
  assert.match(header, /^import \{ DEMO_ANCHOR, EVENTS_ANCHOR, MY_TRIP_ANCHOR \} from '@\/lib\/homeAnchors';$/m, 'the menu\'s three ids come from their one home (HOME-MENU-01, 2026-11-16, ruling e: DEMO_ANCHOR, MODULES_ANCHOR and SERVICES_ANCHOR until then)');
  assert.match(header, /^import \{ ABOUT_US_HEADING, BUILD_PILLAR, EXPLORE_PILLAR, OUR_STORY_HEADING, PLAN_PILLAR \} from '@\/lib\/homeActWords';$/m, 'the four names and Our Story come from theirs (HOME-MENU-01, 2026-11-16, ruling e: the three pillars alone until then)');
  // HOME-MENU-01 (2026-11-16): the menu builds its three fragments from the anchors. Until then each of the three product rows did, in BAR_PRODUCT_LINKS:
  // header.includes(`{ label: ${pillar}.heading, href: \`/#\${${anchor}}\` },`) for PLAN_PILLAR/MODULES_ANCHOR, BUILD_PILLAR/SERVICES_ANCHOR and EXPLORE_PILLAR/DEMO_ANCHOR.
  for (const anchor of ['EVENTS_ANCHOR', 'DEMO_ANCHOR', 'MY_TRIP_ANCHOR']) assert.ok(header.includes(`href: \`/#\${${anchor}}\``), `the menu builds /#\${${anchor}} from its anchor`);
  assert.doesNotMatch(header, /#(modules|services|demo|events|my-trip|stop-0)\b/, 'no section id is typed in the bar');
  assert.doesNotMatch(header, /id="/, 'and it declares none');
  for (const name of ['Financial Software', 'Professional Services', 'Travel Marketplace']) assert.ok(!header.includes(name), `"${name}" is not typed in the bar — it is read from the pillar`);
  assert.equal(count(header, "'Pricing'"), 1, '"Pricing" is typed once — the bar\'s row, the phone menu and (HOME-MENU-01, 2026-11-16) the menu\'s About Us column draw the same link');
  // gone, by Alex's ruling — and (HOME-MENU-01, 2026-11-16, ruling h, his newer choice) the code's link back, in the menu's About Us column, in a new
  // tab: the bar types the footer's CODE_URL once more (ruling f), so "github" stands once in its code. Until then: assert.doesNotMatch(header,
  // /github/i, 'no GitHub link in the bar').
  assert.equal((header.match(/github/gi) ?? []).length, 1, 'the code\'s URL, typed once in the bar — its one GitHub link, the About Us column\'s');
  assert.ok(header.includes(`href: '${CODE_URL}' }`), 'and it is CODE_URL, word for word');
  assert.doesNotMatch(header, /create (free )?account/i, 'no create-account button in the bar');
  assert.doesNotMatch(header, /onRequireAuth/, 'and no register opener among its props');
  // HERO-CASTLE-01 (2026-12-27): re-pointed — the bar is white, and the crest on its own white ground IS its mark, its path typed once, in the bar.
  // Until then: assert.ok(!header.includes('temple-stuart-crest.png'), 'the white-ground crest is not the bar\'s mark').
  assert.equal(count(header, "'/brand/temple-stuart-crest.png'"), 1, 'the white-ground crest is the bar\'s mark, its path typed once');
  // drawn by the reference's classes alone
  assert.doesNotMatch(header, RAW_COLOUR, 'no colour typed in the bar');
  assert.ok(!header.includes('style='), 'no inline style');
  // HERO-CASTLE-01 (2026-12-27): re-pointed — two classes in the bar are computed, the open name's and the open row's, each named below, and every
  // other is a plain string. Until then one was, the header's own: assert.equal(count(header, 'className={'), 1, 'one computed class in the bar').
  assert.equal(count(header, 'className={'), 2, 'two computed classes in the bar');
  assert.equal(count(header, "className={openName === column.key ? 'ts-bar__trigger ts-bar__trigger--open' : 'ts-bar__trigger'}"), 1, 'the open name\'s: it wears ts-bar__trigger--open while its own list is open, nothing else chosen');
  assert.equal(count(header, "className={openList === column.key ? 'ts-menu__row ts-menu__row--group ts-menu__row--open' : 'ts-menu__row ts-menu__row--group'}"), 1, 'the open row\'s: it wears ts-menu__row--open while its own list is open, nothing else chosen');
  // HERO-CASTLE-01 (2026-12-27): the header's own computed class, glass or filled and nothing else chosen — replaced by the castle hero; heroCastle01 C7 holds what stands now
  // HERO-CASTLE-01 (2026-12-27): re-pointed — the classes the two computed expressions choose from stand in this list, where the header's three
  // stood until then: 'ts-bar', 'ts-bar--overlay', 'ts-bar--solid'.
  const worn = [...classesOf(header), 'ts-bar__trigger', 'ts-bar__trigger--open', 'ts-menu__row', 'ts-menu__row--group', 'ts-menu__row--open'];
  for (const cls of worn) assert.ok(cls.startsWith('ts-'), `${cls}: the bar wears the reference's classes only`);
  // HERO-CASTLE-01 (2026-12-27): every class the bar wore named by a rule of the old port — replaced by the castle hero; heroCastle01 C7 holds what stands now
});

// HERO-CASTLE-01 (2026-12-27): T6, the old bar rendered: filled or glass, Log in as a gold pill, the one panel of four columns, the phone menu with its rule — replaced by the castle hero; heroCastle01 C5 holds what stands now

// ── T7 · THE MENU'S STATE ────────────────────────────────────────────────────

test('T7 the phone menu: open or closed is React state and nothing else; it closes on a link, on Log in, on Escape and on the button (HOME-MENU-01, 2026-11-16: the panel\'s opener and the open list are React state beside it, and Escape gives focus back; HERO-CASTLE-01, 2026-12-27: the open name, and its own list, where the panel\'s opener and the panel stood)', () => {
  const header = code(HEADER);
  assert.match(header, /^'use client';/, 'a client component — it holds state');
  assert.equal(count(header, 'const [menuOpen, setMenuOpen] = useState(false);'), 1, 'the menu\'s state: closed to start ("one state" until HOME-MENU-01, 2026-11-16)');
  // HOME-MENU-01 (2026-11-16), ruling c: the panel's opener and the open list are React state too, each none to start. Until then:
  // assert.equal(count(header, 'useState('), 1, 'and no other').
  // HERO-CASTLE-01 (2026-12-27): re-pointed — the open name stands where the panel's opener stood. Until then:
  // assert.equal(count(header, 'const [panelFrom, setPanelFrom] = useState<BarMenuKey | null>(null);'), 1, 'the panel: which name opened it, none to start').
  assert.equal(count(header, 'const [openName, setOpenName] = useState<BarMenuKey | null>(null);'), 1, 'the lists from 1024px: which name\'s list is open, none to start');
  assert.equal(count(header, 'const [openList, setOpenList] = useState<BarMenuKey | null>(null);'), 1, 'the phone menu\'s lists: which one is open, none to start');
  assert.equal(count(header, 'useState'), 4, 'and no other state: the import and the three declarations');
  assert.doesNotMatch(header, /localStorage|sessionStorage|indexedDB|\.cookie|useSearchParams|usePathname|useRouter|location\.|history\.|\bfetch\(/, 'no storage, no cookie, no URL, no call');
  assert.ok(header.includes('hidden={!menuOpen}'), 'the menu is hidden while closed');
  assert.ok(header.includes("aria-label={menuOpen ? 'Close menu' : 'Open menu'}") && header.includes('aria-expanded={menuOpen}') && header.includes('aria-controls={BAR_MENU_ID}') && header.includes('id={BAR_MENU_ID}'), 'the button says which it is, and which element it controls');
  assert.ok(header.includes('onClick={() => setMenuOpen((open) => !open)}'), 'the button opens and closes it');
  assert.ok(header.includes("onClick={(e) => { if ((e.target as HTMLElement).closest('a')) setMenuOpen(false); }}"), 'a press on any link in it closes it');
  assert.ok(header.includes('onClick={() => { setMenuOpen(false); onRequireLogin(); }}'), 'Log in closes it, then opens the login');
  // the bar's own Log in (from 1024px) calls the login opener — the rendered markup in T6 cannot show a handler, so it is held here
  // HERO-CASTLE-01 (2026-12-27): re-pointed — Log in is the words and the bar's arrow, with no pill. Until then the button also wore ts-pill-gold and
  // held the words alone. (T6 is gone; a rendered bar shows no handler in heroCastle01 C5 either, so the handler is still held here.)
  assert.equal(count(flat(header), '<button type="button" onClick={onRequireLogin} className="ts-bar__login">Log in<Arrow /></button>'), 1, 'the bar\'s Log in calls the login opener');
  assert.equal(count(header, 'onRequireLogin'), 6, 'the opener is named six times: the prop, its type, the two mode tests and the two calls — and wired nowhere else');
  // HERO-CASTLE-01 (2026-12-27): re-pointed — the list's last line reads the lockup's mark alone, which the bar re-exports and does not draw. Until
  // then that line read: import { BAR_MARK_SRC, BAR_WORDMARK } from '@/lib/brandLockup';
  // what the bar imports is everything it can reach: React's three, next/link, the anchors, the pillars' names and — since FOOTER-02 (2026-11-12) —
  // the lockup's leaf, src/lib/brandLockup.ts: the mark and the wordmark, which the footer reads there too (this file is 'use client', and its
  // exports reach a server component as client references, so the two moved to a plain leaf). A new import is a new dependency of every page that
  // mounts the bar (and the only way state could leave this file unseen). Until FOOTER-02 the list was the first four lines below — 'the bar
  // imports these four lines and nothing else'. HOME-MENU-01 (2026-11-16), rulings e and f: the menu reads its words where their home is light —
  // the anchors (EVENTS_ANCHOR, DEMO_ANCHOR, MY_TRIP_ANCHOR), the names (and About Us and Our Story), the pages' leaf, the 14 steps' path and the
  // services — and copies the rest (homeMenu01.test.ts lists the whole graph). Until then the anchors' line read DEMO_ANCHOR, MODULES_ANCHOR and
  // SERVICES_ANCHOR, the names' line the three pillars, and the list was five lines — 'the bar imports these five lines and nothing else'.
  assert.deepEqual(header.split('\n').filter((line) => /^import\b/.test(line)), [
    "import { Fragment, useEffect, useState } from 'react';",
    "import Link from 'next/link';",
    "import { DEMO_ANCHOR, EVENTS_ANCHOR, MY_TRIP_ANCHOR } from '@/lib/homeAnchors';",
    "import { ABOUT_US_HEADING, BUILD_PILLAR, EXPLORE_PILLAR, OUR_STORY_HEADING, PLAN_PILLAR } from '@/lib/homeActWords';",
    "import { ABOUT_PATH, FINANCIAL_SOFTWARE_PATH } from '@/lib/homePages';",
    "import { PIPELINE_PATH } from '@/components/landing/pipelineWords';",
    "import { SERVICES, proposalFormHref } from '@/lib/proposalNeeds';",
    "import { BAR_MARK_SRC } from '@/lib/brandLockup';",
  ], 'the bar imports these eight lines and nothing else');
  assert.doesNotMatch(code('src/lib/brandLockup.ts'), /^\s*(import\b|['"]use )/m, 'and the lockup\'s leaf imports nothing and carries no directive — no state can leave through it');
  // HOME-MENU-01 (2026-11-16), rulings a and b: the one effect listens while the menu or the panel is open; Escape closes both, and gives focus back
  // to the name that opened the panel, or to the menu button, when it was inside; a press outside the panel and the four names closes the panel. Until
  // then the effect read, word for word: useEffect(() => { if (!menuOpen) return; const closeOnEscape = (e: KeyboardEvent) => { if (e.key ===
  // 'Escape') setMenuOpen(false); }; document.addEventListener('keydown', closeOnEscape); return () => document.removeEventListener('keydown',
  // closeOnEscape); }, [menuOpen]); — 'Escape closes it; the listener is on only while it is open, and is taken off again'.
  // HERO-CASTLE-01 (2026-12-27): re-pointed — the effect's steps as built, the open name's own list where the panel stood. Until then they read
  // panelFrom and setPanelFrom where openName and setOpenName stand; the panel's one id, BAR_MEGA_ID, where the open name's list's id stands; the
  // opener found among the four names by its place in BAR_MENU, where the one name that controls the open list is found by that list's id; and
  // [menuOpen, panelFrom] for the dependencies.
  const effect = flat(header.slice(header.indexOf('useEffect(() => {'), header.indexOf('}, [menuOpen, openName]);') + '}, [menuOpen, openName]);'.length));
  for (const step of [
    'useEffect(() => { if (!menuOpen && openName === null) return;',
    "if (e.key !== 'Escape') return; const focused = document.activeElement;",
    'if (openName !== null) { const back = focused !== null && focused.closest(`#${BAR_LIST_ID}-${openName}`) !== null; setOpenName(null); if (back) document.querySelector<HTMLButtonElement>(`button[aria-controls="${BAR_LIST_ID}-${openName}"]`)!.focus(); }',
    'if (menuOpen) { const back = focused !== null && focused.closest(`#${BAR_MENU_ID}`) !== null; setMenuOpen(false); if (back) document.querySelector<HTMLButtonElement>(`button[aria-controls="${BAR_MENU_ID}"]`)!.focus(); }',
    'if (target.closest(`#${BAR_LIST_ID}-${openName}`) === null && target.closest(`button[aria-controls^="${BAR_LIST_ID}-"]`) === null) setOpenName(null);',
    "document.addEventListener('keydown', closeOnEscape); document.addEventListener('click', closeOnPressOutside);",
    "return () => { document.removeEventListener('keydown', closeOnEscape); document.removeEventListener('click', closeOnPressOutside); }; }, [menuOpen, openName]);",
  ]) assert.ok(effect.includes(step), `the effect: ${step.slice(0, 70)}…`);
  assert.equal(count(header, 'useEffect('), 1, 'one effect');
  // the menu's id is typed, never generated: useId gave the server and the browser different ids on the landing (a hydration mismatch)
  assert.equal(BAR_MENU_ID, 'ts-bar-menu');
  assert.doesNotMatch(header, /\buseId\b/, 'no generated id');
  const ids = srcFiles(resolve(ROOT, 'src')).filter((f) => code(f).includes(`'${BAR_MENU_ID}'`) || code(f).includes(`"${BAR_MENU_ID}"`));
  assert.deepEqual(ids, [HEADER], 'and no other file under src (outside __tests__) types it — one element wears it');
  // the stylesheet shows the panel only under 1024px and only while it is not hidden
  const port = declarations(portCss());
  assert.ok(port.includes(' | .ts-menu | display: none'), 'from 1024px the menu is never drawn');
  assert.ok(port.includes('@media (max-width: 1023.98px) | .ts-menu:not([hidden]) | display: flex'), 'under it, only while open');
  assert.ok(port.includes('@media (max-width: 1023.98px) | .ts-bar__products, .ts-bar__account | display: none') && port.includes('@media (max-width: 1023.98px) | .ts-bar__menu-button | display: inline-flex'), 'under 1024px the links fold behind the one button');
  assert.ok(port.includes(' | .ts-bar__menu-button | width: 44px') && port.includes(' | .ts-bar__menu-button | height: 44px'), 'a 44px button');
});

// ── T8 · THE NINE MOUNTS (six until HOME-PAGES-01, 2026-11-14) ───────────────

// HOME-PAGES-01 (2026-11-14): three sections have pages of their own, each in /how-it-works's shell — so each mounts the bar, filled, with nothing
// passed. Until then this test read 'T8 six mounts: the landing asks for glass; the other five pass nothing new — four of them nothing at all; no
// mount hands the bar a register opener; there is no seventh', with 'six files mount the bar' and 'the same six import it, and no seventh' below.
test('T8 nine mounts: the landing passes its login opener and nothing else (HERO-CASTLE-01, 2026-12-27: it asked for glass until then — every mount draws the same white bar now, and none asks); the other eight pass nothing new — seven of them nothing at all; no mount hands the bar a register opener; there is no tenth', () => {
  const mountOf = (file: string): string => {
    const src = code(file);
    assert.equal(count(src, '<LandingHeader'), 1, `${file} mounts the bar once`);
    const at = src.indexOf('<LandingHeader');
    return flat(src.slice(at, src.indexOf('/>', at) + 2));
  };
  // HERO-CASTLE-01 (2026-12-27): re-pointed — the landing's mount as typed, without glass. Until then:
  // assert.equal(mountOf(LANDING), '<LandingHeader glass onRequireLogin={onRequireLogin} />', 'the landing: glass, and its login opener').
  assert.equal(mountOf(LANDING), '<LandingHeader onRequireLogin={onRequireLogin} />', 'the landing: its login opener, and nothing else');
  assert.equal(mountOf(HOME_CLIENT), "<LandingHeader onRequireLogin={() => { setLoginMode('login'); setShowLogin(true); }} />", 'the signed-out cockpit: filled, and its login opener');
  // the two lines above and the one below pin each mount whole: none of the eight asks for glass, and none of the nine hands the bar a register opener
  for (const file of OTHER_MOUNTS.slice(1)) assert.equal(mountOf(file), '<LandingHeader />', `${file}: filled, Log in a link — nothing passed`);
  const mounts = srcFiles(resolve(ROOT, 'src')).filter((f) => f !== HEADER && code(f).includes('<LandingHeader')).sort();
  assert.deepEqual(mounts, [LANDING, ...OTHER_MOUNTS].sort(), 'nine files mount the bar');
  // and nine files import it — under whatever name: a tenth mount cannot hide behind an alias
  const importers = srcFiles(resolve(ROOT, 'src')).filter((f) => f !== HEADER && /from\s+['"](?:[^'"]*\/)?LandingHeader['"]/.test(code(f))).sort();
  assert.deepEqual(importers, [LANDING, ...OTHER_MOUNTS].sort(), 'the same nine import it, and no tenth');
  for (const f of importers) assert.match(code(f), /^import LandingHeader from ['"](?:[^'"]*\/)?LandingHeader['"];$/m, `${f} imports it under its own name`);
  // HERO-CASTLE-01 (2026-12-27): the glass bar absolute, inside the band it lay over, by the old port — replaced by the castle hero; heroCastle01 C3 holds what stands now
  // HERO-CASTLE-01 (2026-12-27): the filled bar in the page's flow, by the old port — replaced by the castle hero; heroCastle01 C3 holds what stands now
});

// ── T9 · CREATE ACCOUNT FROM LOG IN ──────────────────────────────────────────

test('T9 "create account" is still reachable from Log in: the one LoginBox switches itself to register; the landing\'s and the cockpit\'s Log in open it; the hero still opens it in register mode', () => {
  const box = code(LOGIN_BOX);
  assert.match(box, /const \[mode, setMode\] = useState<'login' \| 'register'>\(initialMode\);/, 'the box opens in the mode it is given');
  assert.match(box, /const switchMode = \(\) => \{\s*setMode\(mode === 'login' \? 'register' : 'login'\);/, 'and switches itself');
  const switcher = /<button\s+type="button"\s+onClick=\{switchMode\}[^>]*data-auth-switch=\{mode === 'login' \? 'register' : 'login'\}[^>]*>([\s\S]*?)<\/button>/.exec(box);
  assert.ok(switcher, 'the switch is a button under the form, in both modes');
  assert.ok(switcher[1].includes('"Don\'t have an account? Sign up free"'), 'in login mode it reads "Don\'t have an account? Sign up free"');
  assert.equal(count(box, 'onClick={switchMode}'), 1, 'one switch');
  const guest = code(GUEST);
  assert.ok(guest.includes("onRequireLogin={() => { setLoginMode('login'); setShowLogin(true); }}"), 'the landing\'s Log in opens the box in login mode');
  assert.ok(guest.includes("onRequireAuth={() => { setLoginMode('register'); setShowLogin(true); }}"), 'the landing\'s register asks open it in register mode');
  assert.match(guest, /\{showLogin && \([\s\S]*?<LoginBox[\s\S]*?initialMode=\{loginMode\}/, 'one box, mounted when asked for, in the asked mode');
  const cockpit = code(HOME_CLIENT);
  assert.match(cockpit, /\{showLogin && \([\s\S]*?<LoginBox[\s\S]*?initialMode=\{loginMode\}/, 'the cockpit\'s Log in opens its own');
  assert.equal(count(heroOf(code(LANDING)), 'onClick={onRequireAuth}'), 1, 'and the hero\'s "Create free account" is the register opener');
});

// ── T10 · #modules HAS ONE HOME ──────────────────────────────────────────────

test('T10 #modules has one home: MODULES_ANCHOR in src/lib/homeAnchors.ts, read by the bar until HOME-MENU-01 (2026-11-16) and by nothing under src since — and no more by the footer, whose first link opens the how-to\'s own page (HOME-PAGES-01); it equals the how-to\'s own section id', () => {
  assert.equal(MODULES_ANCHOR, 'modules');
  assert.match(code(ANCHORS), /^export const MODULES_ANCHOR = 'modules';$/m, 'typed once, in the anchors\' home');
  assert.ok(code(HOW_TO).includes(`<section id="${MODULES_ANCHOR}"`), 'the how-to\'s <section> wears it — that literal is the plan law\'s, and these two are held equal here');
  const words = code(FOOTER_WORDS);
  // HOME-PAGES-01 (Alex's brief, 2026-11-14, step 4: "The footer's doors to them: Financial Software → /financial-software, Professional Services →
  // /professional-services, and Stop 0 | Los Angeles → /about#stop-0. Travel Marketplace stays /#demo." — and his answer to the audit the same
  // day: "The href is the leaf's /about path. footerWords.ts builds nothing from STOP_ZERO_ANCHOR for it; if that leaves the import unread there,
  // it goes."): the footer's first link opens the how-to's own page, so the footer reads this anchor no more — nor the two others its doors
  // left. Until then four lines here held the footer to it: its import, /^import \{ DEMO_ANCHOR, MODULES_ANCHOR, SERVICES_ANCHOR,
  // STOP_ZERO_ANCHOR \} from '\.\/homeAnchors';$/m ('the footer reads it from the same home'); words.includes("{ label: 'Financial Software', href:
  // `/#${MODULES_ANCHOR}` },") ('for its first SERVICES link'); FOOTER_SERVICES_LINKS[0].href === '/#modules' ('and the footer's link is what it
  // was'); and, below, BAR_PRODUCT_LINKS[0].href === FOOTER_SERVICES_LINKS[0].href ('the bar's first link and the footer's land on the one
  // section'). The test's name read 'read by the bar and by the footer's first link'.
  assert.match(words, /^import \{ DEMO_ANCHOR \} from '\.\/homeAnchors';$/m, 'the footer reads one anchor from that home now: the demo\'s');
  assert.doesNotMatch(words, /MODULES_ANCHOR|SERVICES_ANCHOR|STOP_ZERO_ANCHOR/, 'and not this one, nor the two others its doors left');
  assert.ok(words.includes("{ label: 'Financial Software', href: FINANCIAL_SOFTWARE_PATH },"), 'its first SERVICES link reads the page\'s path, from the pages\' leaf');
  assert.doesNotMatch(words, /'modules'|PLANS_SECTION_ID/, 'the footer\'s private copy is gone');
  assert.equal(FOOTER_SERVICES_LINKS[0].href, '/financial-software', 'the footer\'s first link opens the how-to\'s own page');
  // HOME-MENU-01 (2026-11-16), ruling j, beside the note above: the bar reads this anchor no more either — its names open the menu, and nothing in the
  // menu lands on #modules. Until then four lines here held the bar to it: its import, /^import \{ DEMO_ANCHOR, MODULES_ANCHOR, SERVICES_ANCHOR \} from
  // '@\/lib\/homeAnchors';$/m ('the bar reads it from the same home'); code(HEADER).includes('href: `/#${MODULES_ANCHOR}` },') ('for its first
  // link'); BAR_PRODUCT_LINKS[0].href === '/#modules' ('the bar's first link lands on the home page's section, as it did'); and BAR_PRODUCT_LINKS[0].href
  // !== FOOTER_SERVICES_LINKS[0].href ('so the two part').
  assert.doesNotMatch(code(HEADER), /\bMODULES_ANCHOR\b/, 'the bar reads it no more');
  assert.deepEqual(srcFiles(resolve(ROOT, 'src')).filter((f) => /\bMODULES_ANCHOR\b/.test(code(f))), [ANCHORS], 'nothing under src (outside __tests__) reads it but its home');
  // any constant, whatever its name. (The word is typed in two more places, both the plan law's and neither a constant: the how-to's
  // id literal, held equal above, and the plans section's default headingId prop.)
  const typed = srcFiles(resolve(ROOT, 'src')).filter((f) => /\b[A-Z][A-Z0-9_]*\s*=\s*'modules'/.test(code(f)));
  assert.deepEqual(typed, [ANCHORS], 'no second constant holds it');
});

// ── T11 · GITHUB'S MARK ──────────────────────────────────────────────────────

test('T11 GitHub\'s mark is a file — public/logos/github.svg, in the folder\'s form — drawn through a mask in the button\'s ink at 20px (17px under 1024px) (HERO-CASTLE-01, 2026-12-27: in the gold pill\'s ink, from 15px to 20px by the window\'s width, and 17px under 1024px); decorative; its path typed in no .ts or .tsx file under src outside __tests__', () => {
  assert.ok(existsSync(resolve(ROOT, GITHUB)), `${GITHUB} is in the tree`);
  assert.equal(size(GITHUB), 838);
  assert.equal(digest(GITHUB), 'cb0a639761421ae629b1f40786b301f3b7bac385206948329323a35ef45a9f08', 'the file as fetched — simple-icons 16.37.0, with the folder\'s fill attribute and closing newline; its path data untouched');
  assert.equal(comments(GITHUB).trim(), '', 'nothing in it reads as a comment, so code() is the whole file');
  const svg = code(GITHUB);
  assert.match(svg, /^<svg role="img" viewBox="0 0 24 24" xmlns="http:\/\/www\.w3\.org\/2000\/svg" fill="#ffffff"><title>GitHub<\/title><path d="[^"<>]+"\/><\/svg>\n$/, 'the folder\'s form: one <title>, one <path>, the root filled white');
  // Only this file is held to that form. The folder is the Built-on wall's drop point (src/lib/builtOnWall.ts, DROP CONVENTION): a vendor's official
  // file lands there as the vendor ships it, and must not turn this test red.
  const port = declarations(portCss());
  // HERO-CASTLE-01 (2026-12-27): re-pointed — the pill's mark as built: its size follows the window's width, and the mask is written twice, the
  // second time behind the -webkit- prefix. Until then the list read: 'flex: none', 'width: 20px', 'height: 20px', 'background-color: currentColor',
  // 'mask: url(/logos/github.svg) center / contain no-repeat'.
  for (const decl of ['flex: none', 'width: clamp(15px, 1.15vw, 20px)', 'height: clamp(15px, 1.15vw, 20px)', 'background-color: currentColor', '-webkit-mask: url(/logos/github.svg) center / contain no-repeat', 'mask: url(/logos/github.svg) center / contain no-repeat']) {
    assert.ok(port.includes(` | .ts-github-mark | ${decl}`), `.ts-github-mark { ${decl} }`);
  }
  for (const decl of ['width: 17px', 'height: 17px']) assert.ok(port.includes(`@media (max-width: 1023.98px) | .ts-github-mark | ${decl}`), `under 1024px: ${decl}`);
  // HERO-CASTLE-01 (2026-12-27): re-pointed — eight declarations: the six above and the two under 1024px. Seven until then.
  assert.equal(port.filter((l) => l.includes('.ts-github-mark')).length, 8, 'and nothing else');
  const hero = heroOf(code(LANDING));
  assert.equal(count(hero, '<span className="ts-github-mark" aria-hidden="true" />'), 1, 'one mark, decorative, on the second button');
  // HERO-CASTLE-01 (2026-12-27): re-pointed — the mark stands after the pill's own class, ts-hero__github. Until then the line read ts-cta-secondary, the second button's class, which is retired.
  assert.ok(hero.indexOf('ts-github-mark') > hero.indexOf('ts-hero__github') && hero.indexOf('ts-github-mark') < hero.indexOf('Clone it on GitHub'), 'before its label');
  for (const f of [LANDING, HEADER]) assert.ok(!code(f).includes('/logos/'), `${f} types no path under /logos/ — the stylesheet names the file`);
  assert.deepEqual(srcFiles(resolve(ROOT, 'src')).filter((f) => code(f).includes('/logos/github')), [], 'no .ts or .tsx file under src (outside __tests__) types the mark\'s path');
  assert.doesNotMatch(hero, /<path d="M12 /, 'the mark is not drawn inline');
});

// ── T12 · THE LAW'S DOOR ─────────────────────────────────────────────────────

test('T12 the reachability law\'s door to /how-pricing-works cites the line the bar\'s Pricing link is defined on — read by content', () => {
  const law = code(LAW);
  // the house's form lists the newest re-cite first — "(NEXT, date: was :89; HERO-CREST-01, 2026-11-11: was :52 — …)" — so this note may stand anywhere in the parentheses
  const cited = /\{ route: '\/how-pricing-works', why: 'LandingHeader\.tsx:(\d+) \([^')]*HERO-CREST-01, 2026-11-11: was :52[^')]*\), LandingFooter\.tsx:/.exec(law);
  assert.ok(cited, 'GUEST_ROUTES cites a line of LandingHeader.tsx for /how-pricing-works, and its note still says what the line was before HERO-CREST-01 (:52)');
  const line = code(HEADER).split('\n')[Number(cited[1]) - 1];
  assert.equal(line, "export const BAR_PRICING = { label: 'Pricing', href: '/how-pricing-works' } as const;", `the law cites LandingHeader.tsx:${cited[1]} — that line must be BAR_PRICING's (re-cite the law's GUEST_ROUTES row when the bar's lines move)`);
  assert.equal(count(code(HEADER), 'href={BAR_PRICING.href}'), 2, 'drawn by its own expression twice — the bar and its phone menu; the menu\'s About Us column draws it as data, from BAR_MENU (HOME-MENU-01, 2026-11-16: "drawn twice" until then)');
});

// ── T13 · THE RULINGS ────────────────────────────────────────────────────────

test('T13 Alex\'s three removals are quoted where each was made, and the design is named where it is built', () => {
  const header = flat(comments(HEADER).replace(/^\s*\*/gm, ' '));
  // HOME-MENU-01 (2026-11-16), ruling h, beside the quote below: it took the bar's own GitHub link, which stays gone; his newer choice draws the
  // footer's code link again, in the menu's About Us column, in a new tab.
  assert.ok(header.includes('"remove github, the icon is enough, we dont need it 2x"'), 'the bar: GitHub ↗');
  assert.ok(header.includes('"create free account top right, that can be login… we dont need it twice"'), 'the bar: CREATE FREE ACCOUNT');
  const landing = flat(comments(LANDING));
  assert.ok(landing.includes('"the BSL we have down in the footer, so lets just remove it from the hero"'), 'the hero: the BSL pill');
  for (const [file, notes] of [[HEADER, header], [LANDING, landing], [GLOBALS, flat(comments(GLOBALS))]] as const) {
    assert.ok(notes.includes('HERO-CREST-01 (Alex, design canvas, 2026-11-11)'), `${file} names the design and its date`);
    assert.ok(notes.includes('design-refs/hero-crest-01/Hero-Reference.html'), `${file} names the spec`);
  }
});
