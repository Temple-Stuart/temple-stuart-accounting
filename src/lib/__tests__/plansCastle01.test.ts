/**
 * PLANS-CASTLE-01 (Alex, screen grabs, 2026-12-28) — THE HOME PAGE'S FINANCIAL SOFTWARE SECTION, UNDER THE CASTLE HERO, AS DRAWN.
 *
 * The spec is a file: design-refs/plans-castle-01/Section-Reference.html, with its README beside it and three drawings under
 * public/brand. The section is the short view of src/components/landing/HowToSection.tsx, under the heading's box in
 * src/components/landing/Landing.tsx; its words and its counts are those of src/lib/plansCastle.ts; it is drawn by the reference's own
 * stylesheet, its lines 35 to 201, ported line for line into src/app/globals.css as section 9. The design replaces the short view that
 * HOME-TRIM-02 and HOME-PLANS-05 drew there. This file holds what stands now where homeTrim02.test.ts's T2 and T3 and
 * homePlans05.test.ts's T2 and T3 held what stood before.
 *
 *   P1  THE HANDOFF — the five files byte for byte, by size and sha256; the folder holds its two; each drawing is a WebP of 432 by
 *       260, lossless, in one chunk; the reference has one stylesheet, one script, the heading's box and one section;
 *   P2  THE TOKENS — the README's two tables: three new colours and seven the app held. The ten in the reference's :root; the three
 *       new ones in globals.css :root behind the prefix, on line 134, each declared once in the file; the seven held ones, each
 *       declared once, at the README's values; DESIGN.md's table equal to the README's, word for word; the port reads these ten and
 *       the site's two faces and nothing else, and each of the three has a reader;
 *   P3  THE PORT — globals.css lines 1651 to 1817 ARE the reference's lines 35 to 201, line for line, but for the three differences,
 *       and declaration for declaration in the code; its header on lines 1643 to 1650 with the stamp, under the two older headers,
 *       and no rule among the three; a blank on 1818 and the footer's header on 1819; the file is 2,327 lines; the block's first
 *       rule opens line 1652; no hex is typed and every rgb() reads a token; no selector opens with an element; no attribute
 *       selector; the two parts are given no display; no rule outside the block names one of its classes; every class the block
 *       rules is worn, and every class the short view and the heading wear is ruled; no rule names a class of the view this
 *       replaces; line 1445 is the heading's box with its 27px;
 *   P4  THE SECTION, RENDERED — Landing.tsx's heading box is the reference's, element for element; the short view with its state is
 *       the reference's section as its own script paints it, token for token, in sixteen states: each of the four plans, each part
 *       open and shut, a shut part taken out; the script's own rules as written; sixteen different renders; the default export
 *       draws the view at rest; with a link for a door the ask is an anchor to its href, and nothing else differs;
 *   P5  THE WORDS AND THE COUNTS — every word drawn in the sixteen states is a leaf's, in order, and the reference draws the same;
 *       each new string of the README's table is typed once in the castle's leaf; the component types none and no template literal;
 *       the counts are counted and follow a sheet with one tool taken out; the one tool this section spells out keeps the sheet's
 *       name in the view's data; each of the leaf's three refusals throws, by name;
 *   P6  THE STATE — what you run is the default export's two booleans, and the two toggles are the holder's; a pill presses its own
 *       switch and no other; Choose plan presses each switch that differs, once, and none that stands; the card that is yours has
 *       no button; each toggle opens and shuts its own part, either with the other, the plans over the tools; the ask calls the
 *       door; nothing stored, nothing in the address, no effect;
 *   P7  WHAT A SCREEN READER MEETS — a pill is a button described by the name over it, with no aria-pressed in any state; the
 *       name's block is a polite live region, read whole; each Choose plan is described by its card's name; every id is one of the
 *       fixed ones, once; each toggle says whether its part is open and names it; a shut part is absent, never hidden; each drawing
 *       has an empty alt and its width and height; every svg is hidden from a screen reader; each tool says in words whether it is
 *       in the plan;
 *   P8  THE LIST AND WHAT STAYS — the castle's leaf on the build law's list of plan surfaces, directly after the how-to's leaf;
 *       Landing.tsx's mount where it stood, as typed, and the file's 815 lines; the six classes of the view this replaces are worn
 *       nowhere under src; the tools' grid takes no id; the whole view's renders, in its four states with either door, are the ones
 *       homePlans05.test.ts's T4 holds.
 *
 * Source is read through code(), comments() and rejoin() only (the reader law, src/lib/sourceText.ts), and the drawings' bytes through
 * photoBytes() (src/lib/photoSize.ts). code() holds every check of what the app does. rejoin() puts a file's two halves back together
 * and is used where the file itself is the subject: the handoff's digests; the reference, which is a page, so the reader's split of it
 * into code and comments means nothing; the README and DESIGN.md; and the port's lines, which carry the reference's comments across as
 * written. comments() reads prose, and each such line says so. Every name, word and number here is the repo's own or made up for the
 * test. No clock, no live call, no database. What a browser must show cannot be held here — the section beside the reference at
 * each width, the faces as next/font serves them, a press with a real pointer, the order of the keyboard's stops as a browser walks
 * them. That is in the PR.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code as readCode, comments as readComments, rejoin } from '../sourceText';
import { photoBytes, webpSize } from '../photoSize';
import { COMPARE_PLANS_TOGGLE_WORDS, PLAN_MARKS, WHAT_YOU_RUN_LABEL, YOUR_PLAN, allToolsWords, planMapView, toolCountWords, type MapSheet } from '../howTo';
import { PLAN_PILLAR, WHAT_WE_DO_HEADING } from '../homeActWords';
import { PLANS, type ModuleId, type PlanId } from '../offer/plans';
import { PROBLEM_SHEET, type ToolName } from '../problemSheet';
import { CHOOSE_PLAN, COMPARE_PLANS_HEADING, PLANS_ART_SIZE, PLANS_CASTLE_LEDE, PlansCastleError, plansCastleOver, plansCastleView, type PlansCastleView } from '../plansCastle';
import HowToSection, { HowToShortHolder, HowToShortView, HowToView, type HowToShortViewProps, type HowToViewProps, type JoinDoor } from '@/components/landing/HowToSection';

Object.assign(globalThis, { React });

const ROOT = process.cwd();
const FOLDER = 'design-refs/plans-castle-01';
const README = `${FOLDER}/README.md`;
const REFERENCE = `${FOLDER}/Section-Reference.html`;
const GLOBALS = 'src/app/globals.css';
const SECTION = 'src/components/landing/HowToSection.tsx';
const LANDING = 'src/components/landing/Landing.tsx';
const CASTLE_LEAF = 'src/lib/plansCastle.ts';
const LAW = 'scripts/assert-tool-registry.ts';
const DESIGN = 'DESIGN.md';
const DESIGN_HEADING = '## The home page\'s Financial Software section, under the castle hero (PLANS-CASTLE-01, 2026-12-28)';
/** The house stamp of this step, as every note of it opens; and its date, as every dated clause carries it. */
const STAMP = 'PLANS-CASTLE-01 (Alex, screen grabs, 2026-12-28)';
const DATED = 'PLANS-CASTLE-01 (2026-12-28)';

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
function once(text: string, find: string, put: string, what: string): string {
  assert.equal(count(text, find), 1, `${what}: found once`);
  return text.split(find).join(put);
}
/** Every .ts / .tsx file under src that is not a test. */
const srcFiles = (dir = 'src'): string[] => readdirSync(resolve(ROOT, dir)).flatMap((name) => {
  const rel = join(dir, name);
  if (statSync(resolve(ROOT, rel)).isDirectory()) return name === '__tests__' ? [] : srcFiles(rel);
  return /\.tsx?$/.test(name) ? [rel] : [];
});
/** A top-level function's text in a source: from its name to its closing brace at depth 0, the parameter list skipped by its parentheses. */
function fnText(source: string, name: string): string {
  const at = source.indexOf(`function ${name}(`);
  assert.ok(at > -1, `function ${name}`);
  let i = source.indexOf('(', at);
  for (let depth = 0; i < source.length; i += 1) {
    if (source[i] === '(') depth += 1;
    else if (source[i] === ')') { depth -= 1; if (depth === 0) break; }
  }
  for (let j = source.indexOf('{', i), depth = 0; j < source.length; j += 1) {
    if (source[j] === '{') depth += 1;
    else if (source[j] === '}') { depth -= 1; if (depth === 0) return source.slice(at, j + 1); }
  }
  throw new assert.AssertionError({ message: `function ${name} closes` });
}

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
/** THE DESIGN: the reference's lines 35 to 201, as written — 167 lines. Its :root stands above them and its page's own rules below. */
const DESIGN_LINES = [35, 201] as const;
const designLines = (): string[] => reference().split('\n').slice(DESIGN_LINES[0] - 1, DESIGN_LINES[1]);
/** THE PAGE'S OWN: the reference's lines 202 to 208, under the design — a blank, a note, and the rules that only make the file a page. */
const OWN_LINES = [202, 208] as const;
const ownLines = (): string[] => reference().split('\n').slice(OWN_LINES[0] - 1, OWN_LINES[1]);
/** THE PORT: globals.css lines 1651 to 1817, as written — the same 167 lines. */
const PORT_LINES = [1651, 1817] as const;
const portLines = (): string[] => whole(GLOBALS).split('\n').slice(PORT_LINES[0] - 1, PORT_LINES[1]);
/** The port's code: those lines of globals.css with their comments removed. */
const portCss = (): string => code(GLOBALS).split('\n').slice(PORT_LINES[0] - 1, PORT_LINES[1]).join('\n');
/** globals.css's code outside the port: every line above it and every line below. */
const outsideThePort = (): string => { const lines = code(GLOBALS).split('\n'); return [...lines.slice(0, PORT_LINES[0] - 1), ...lines.slice(PORT_LINES[1])].join('\n'); };
/** The port's first rule opens the block. */
const PORT_OPEN = '.ts-plans-eyebrow {';

/**
 * THE FIRST TWO DIFFERENCES, done to a run of the reference's stylesheet:
 *   1. every class and every custom property takes the house prefix. Every class the design names opens with the one word plans,
 *      alone or with more after a hyphen or two underscores; a dot before anything else (a decimal) is left alone;
 *   2. the two faces are the site's own variables.
 */
const FACES: ReadonlyArray<readonly [theirs: string, ours: string]> = [
  ["'Inter', sans-serif", 'var(--font-sans)'],
  ["'Source Serif 4', serif", 'var(--font-serif)'],
];
function renamed(text: string): string {
  let out = text.replace(/\.(?=plans(?![A-Za-z0-9]))/g, '.ts-');
  out = out.split('var(--').join('var(--ts-');
  for (const [theirs, ours] of FACES) out = out.split(theirs).join(ours);
  return out;
}
/** THE THREE DIFFERENCES, done to one line of the reference's stylesheet, and no fourth: the two above, and the line loses its first two spaces — the reference indents its stylesheet inside its page. */
function ported(line: string, n: number): string {
  if (line === '') return line;
  assert.ok(line.startsWith('  '), `the reference's line ${n} stands two spaces in`);
  return renamed(line.slice(2));
}

// ── the tokens ───────────────────────────────────────────────────────────────

/** The three colours the design brings, NAMED AND VALUED AS THE README'S FIRST TABLE. The reference writes each --<name>; the app --ts-<name>. */
const NEW_TOKENS: ReadonlyArray<readonly [name: string, value: string]> = [['plans-gold', '242 215 158'], ['plans-gold-rule', '#BB9862'], ['plans-line', '210 200 178']];
/** The seven the design reads that the app held already, at the values of the README's second table. */
const HELD_TOKENS: ReadonlyArray<readonly [name: string, value: string]> = [
  ['bg', '250 248 243'], ['border', '221 214 232'], ['castle-navy', '11 23 54'], ['castle-sky', '#0F2233'], ['fs-white', '255 255 255'], ['fs-gold-text', '#8A6408'], ['fs-gold-deep', '#6B4E00'],
];
const ALL_TOKENS = [...NEW_TOKENS, ...HELD_TOKENS];
/** A token whose value is three channels is read through rgb(), solid or at an alpha; one whose value is a hex is read as it is. */
const isChannels = (value: string): boolean => /^\d+ \d+ \d+$/.test(value);
/** The site's two faces the design reads, as src/app/layout.tsx declares them. */
const FACE_VARS = ['--font-sans', '--font-serif'] as const;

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
/**
 * One attribute as both sides can be compared: its name alone where it carries no value, its name and value where it does. The app's
 * side is read back through the three differences between a render and the reference's page: the house prefix on every class; a
 * drawing's path, which the reference reads from its own folder and the app from its root; and data-how-to, which the reference
 * writes with no value and React writes as true.
 */
function attrOf(tag: string, name: string, value: string | undefined, side: Side): string {
  if (name === 'class') {
    assert.ok(value !== undefined, `a class on <${tag}> names something`);
    return `class=${value.split(/\s+/).filter(Boolean).map((cls) => {
      if (side === 'reference') return cls;
      assert.ok(cls.startsWith('ts-'), `the app's class ${cls} wears the house prefix`);
      return cls.slice(3);
    }).join(' ')}`;
  }
  if (name === 'src' && tag === 'img' && side === 'reference') {
    assert.ok(value !== undefined && value.startsWith('../../public/'), `the reference reads its drawing ${value} from the repo's public folder`);
    return `src=${value.slice('../../public'.length)}`;
  }
  if (name === 'data-how-to' && side === 'app') {
    assert.equal(value, 'true', 'React writes the section\'s valueless hook as true');
    return name;
  }
  return value === undefined ? name : `${name}=${value}`;
}
const unescaped = (s: string): string => s.replace(/&#x27;/g, '\'').replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
/**
 * A run of markup as tokens, in document order: each opening tag with its attributes as a sorted set, each closing tag, each run of
 * text with its whitespace collapsed. Whitespace that only lays a file out (a run holding a line break) is dropped; a lone space
 * between two tags is kept, as a token of its own: the reference joins the parts of a plan's name with one.
 */
function tokensOf(html: string, side: Side): string[] {
  const out: string[] = [];
  for (const m of html.matchAll(/<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)([^>]*?)\/?>|([^<]+)/g)) {
    if (m[0].startsWith('<!--')) continue;
    if (m[4] !== undefined) {
      if (/^\s*$/.test(m[4])) { if (!m[4].includes('\n')) out.push('#space'); continue; }
      out.push(`#text ${flat(unescaped(m[4]))}`);
      continue;
    }
    const [all, close, tag, rest] = m;
    if (close) { out.push(`</${tag}>`); continue; }
    const attrs = [...rest.matchAll(/([a-zA-Z_:][\w:.-]*)(?:="([^"]*)")?/g)].map(([, name, value]) => attrOf(tag, name, value, side)).sort();
    out.push(`<${tag} ${attrs.join(' ')}>`);
    if (all.endsWith('/>') && tag !== 'img') out.push(`</${tag}>`);
  }
  return out;
}
/** Every word a run of markup draws, in order: its runs of text, the lone spaces left out. */
const textsOf = (html: string, side: Side): string[] => tokensOf(html, side).filter((token) => token.startsWith('#text ')).map((token) => token.slice('#text '.length));
/** Every opening tag of a run of rendered markup, in order: its name, its attributes, and the tag as written. */
type Drawn = { tag: string; attrs: Record<string, string>; raw: string };
const drawnTags = (html: string): Drawn[] => [...html.matchAll(/<([a-zA-Z][\w-]*)([^>]*?)\/?>/g)].map(([raw, tag, rest]) => ({
  tag,
  raw,
  attrs: Object.fromEntries([...rest.matchAll(/([a-zA-Z_:][\w:.-]*)(?:="([^"]*)")?/g)].map(([, name, value]) => [name, value ?? ''])),
}));
const wears = (el: Drawn, cls: string): boolean => (el.attrs.class ?? '').split(/\s+/).includes(cls);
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

// ── the reference's page: its heading's box, its section, its script ────────

/** The reference's body, above its script. */
function referenceBody(): string {
  const html = reference();
  for (const tag of ['<body>', '<script>', '</script>']) assert.equal(count(html, tag), 1, `the reference has ${tag} once`);
  return html.slice(html.indexOf('<body>') + '<body>'.length, html.indexOf('<script>'));
}
/** The reference's heading's box, as written: What We Do, over the section. */
const referenceBox = (): string => divFrom(referenceBody(), '<div class="fs-heading">', 'the heading\'s box in the reference');
/** The reference's section as it opens: from <section to its </section>. Its markup holds both parts, hidden, for its script to put back. */
function referenceSection(): string {
  const body = referenceBody();
  assert.equal(count(body, '<section'), 1, 'one section in the reference');
  assert.equal(count(body, '</section>'), 1, 'closed once');
  return body.slice(body.indexOf('<section'), body.indexOf('</section>') + '</section>'.length);
}
const referenceScript = (): string => reference().slice(reference().indexOf('<script>'), reference().indexOf('</script>'));
/** The two parts as the reference's markup opens them: each hidden, the plans first. */
const PARTS: ReadonlyArray<readonly [key: 'plans' | 'tools', id: string, opening: string]> = [
  ['plans', 'fs-all-plans', '<div class="plans-compare" id="fs-all-plans" hidden>'],
  ['tools', 'fs-all-tools', '<div class="plans-tools" id="fs-all-tools" hidden>'],
];

/** What the reference's script keeps for its painting: its four plans, the count each choice brings, and its three drawings. */
type ScriptPlan = { id: string; modules: string[]; parts: string[]; count: number; points: string[] };
function scriptData(): { plans: ScriptPlan[]; counts: Record<string, number>; plus: string; minus: string; arrow: string } {
  const script = referenceScript();
  const plans = /\n {2}var PLANS = (\[.*\]);\n/.exec(script);
  const counts = /\n {2}var COUNTS = (\{.*\});\n/.exec(script);
  const drawings = /\n {2}var PLUS = ("(?:[^"\\]|\\.)*"), MINUS = ("(?:[^"\\]|\\.)*"), ARROW = ("(?:[^"\\]|\\.)*");\n/.exec(script);
  assert.ok(plans && counts && drawings, 'the script declares its plans, its counts and its three drawings, each on one line');
  return {
    plans: JSON.parse(plans[1]) as ScriptPlan[],
    counts: JSON.parse(counts[1]) as Record<string, number>,
    plus: JSON.parse(drawings[1]) as string,
    minus: JSON.parse(drawings[2]) as string,
    arrow: JSON.parse(drawings[3]) as string,
  };
}

// ── the sixteen states ───────────────────────────────────────────────────────

type Run = { business: boolean; trade: boolean };
type Open = { plans: boolean; tools: boolean };
/** The four plans what you run can pick, each with its two switches and the id of the plan they pick. */
const PLAN_STATES: ReadonlyArray<readonly [name: string, run: Run, picked: PlanId]> = [
  ['Personal alone', { business: false, trade: false }, 'personal'],
  ['with Business', { business: true, trade: false }, 'business'],
  ['with Trading', { business: false, trade: true }, 'trading'],
  ['with both', { business: true, trade: true }, 'everything'],
];
const OPEN_STATES: ReadonlyArray<readonly [name: string, open: Open]> = [
  ['both parts shut', { plans: false, tools: false }],
  ['the plans open', { plans: true, tools: false }],
  ['the tools open', { plans: false, tools: true }],
  ['both parts open', { plans: true, tools: true }],
];
/** The sixteen: each of the four plans, each part open and shut. */
const STATES: ReadonlyArray<readonly [name: string, run: Run, picked: PlanId, open: Open]> =
  PLAN_STATES.flatMap(([plan, run, picked]) => OPEN_STATES.map(([parts, open]) => [`${plan}, ${parts}`, run, picked, open] as const));
const REST: Run = PLAN_STATES[0][1];
const SHUT: Open = OPEN_STATES[0][1];
const noop = (): void => {};
/** A made-up door of the second kind: a link, as the section's own page hands one. */
const LINK_DOOR = { kind: 'link', href: '/a-made-up-door' } as const;
const shortProps = (run: Run, open: Open, onJoin: JoinDoor = noop): HowToShortViewProps =>
  ({ ...run, plansOpen: open.plans, toolsOpen: open.tools, onBusiness: noop, onTrade: noop, onPlans: noop, onTools: noop, onJoin });
/** The view's render: the short view drawn with its state, as markup. */
const shortRender = (run: Run, open: Open, onJoin: JoinDoor = noop): string => renderToStaticMarkup(React.createElement(HowToShortView, shortProps(run, open, onJoin)));
const wholeRender = (run: Run, onJoin: JoinDoor = noop): string => renderToStaticMarkup(React.createElement(HowToView, { ...run, onBusiness: noop, onTrade: noop, onJoin }));

/**
 * THE REFERENCE, PAINTED AS ITS OWN SCRIPT PAINTS IT. The section as it opens, then every step of the script's paint() done to its
 * markup for one state, from the script's own data: the plan what you run picks; each pill's class, its sign and its words; your
 * plan's id, its name a span a part with one space between, its count and its three lines; each toggle's aria-expanded and its open
 * class; each card's picked class and its foot; each tool's class and its state in words; the tools' count; and each part shown, then
 * kept where it stands while its toggle is open and taken out of the page while it is shut. P4 holds the script's lines this follows.
 */
function painted(run: Run, open: Open): string {
  const { plans, counts, plus, minus, arrow } = scriptData();
  const state: Record<string, boolean> = { business: run.business, trading: run.trade, plans: open.plans, tools: open.tools };
  const want = ['personal', ...(state.business ? ['business'] : []), ...(state.trading ? ['trading'] : [])];
  const found = plans.filter((p) => p.modules.length === want.length && want.every((m) => p.modules.includes(m)));
  assert.equal(found.length, 1, `the script's plans hold one for ${want.join(' + ')}`);
  const plan = found[0];
  let html = referenceSection();
  const swap = (re: RegExp, times: number, put: (groups: string[]) => string, what: string): void => {
    let seen = 0;
    html = html.replace(re, (...args: unknown[]) => { seen += 1; return put(args.slice(1, -2) as string[]); });
    assert.equal(seen, times, `the reference's section draws ${what}`);
  };
  // the pills
  swap(/<button class="plans-choice__pill" type="button" data-module="(\w+)" aria-describedby="([\w-]+)">[\s\S]*?<\/button>/g, 2,
    ([module, id]) => `<button class="plans-choice__pill${state[module] ? ' plans-choice__pill--on' : ''}" type="button" data-module="${module}" aria-describedby="${id}">${state[module] ? minus : plus}${state[module] ? 'Remove ' : 'Add '}${counts[module]} tools</button>`,
    'two pills that take a press, each off');
  // your plan
  swap(/<div class="plans-yours" data-plan="\w+">/g, 1, () => `<div class="plans-yours" data-plan="${plan.id}">`, 'your plan, once');
  swap(/(<h3 class="plans-yours__name">)[\s\S]*?(<\/h3>)/g, 1, ([head, foot]) => `${head}${plan.parts.map((part) => `<span class="plans-yours__part">${part}</span>`).join(' ')}${foot}`, 'its name, once');
  swap(/(<p class="plans-yours__count">)[^<]*(<\/p>)/g, 1, ([head, foot]) => `${head}${plan.count} of 25 tools${foot}`, 'its count, once');
  swap(/(<ul class="plans-yours__points">)[\s\S]*?(<\/ul>)/g, 1, ([head, foot]) => `${head}${plan.points.map((point) => `<li class="plans-yours__point">${point}</li>`).join('')}${foot}`, 'its lines, once');
  // the toggles
  for (const [key, id] of PARTS) {
    swap(new RegExp(`<button class="plans-toggle" type="button" aria-expanded="false" aria-controls="${id}">`, 'g'), 1,
      () => `<button class="plans-toggle${state[key] ? ' plans-toggle--open' : ''}" type="button" aria-expanded="${String(state[key])}" aria-controls="${id}">`, `the toggle of ${id}, shut`);
  }
  // the cards
  swap(/<div class="plans-card(?: plans-card--picked)?" data-plan="(\w+)">([\s\S]*?)(?:<p class="plans-card__foot plans-card__yours">[^<]*<\/p>|<button class="plans-card__foot plans-card__choose"[^>]*>[\s\S]*?<\/button>)/g, 4,
    ([id, body]) => `<div class="plans-card${id === plan.id ? ' plans-card--picked' : ''}" data-plan="${id}">${body}${id === plan.id ? '<p class="plans-card__foot plans-card__yours">Your plan</p>' : `<button class="plans-card__foot plans-card__choose" type="button" aria-describedby="fs-card-${id}">Choose plan${arrow}</button>`}`,
    'four cards, each with its foot');
  // the tools, and their count
  swap(/<li class="plans-tool(?: plans-tool--in)?" data-module="(\w+)">([^<]*)<span class="plans-tool__state">[^<]*<\/span><\/li>/g, 25,
    ([module, name]) => { const inPlan = plan.modules.includes(module); return `<li class="plans-tool${inPlan ? ' plans-tool--in' : ''}" data-module="${module}">${name}<span class="plans-tool__state">${inPlan ? 'In this plan' : 'Not in this plan'}</span></li>`; },
    'its tools, each with its state');
  swap(/(<p class="plans-tools__count">)[^<]*(<\/p>)/g, 1, ([head, foot]) => `${head}${plan.count} included${foot}`, 'the tools\' count, once');
  // the two parts: each shown, then kept where it stands while open and taken out while shut
  for (const [key, , opening] of PARTS) {
    const part = divFrom(html, opening, `the part the ${key}' toggle names`);
    html = html.split(part).join(state[key] ? part.replace(opening, opening.replace(' hidden>', '>')) : '');
  }
  return html;
}

/** Every element a view draws, depth first — its function components drawn too. */
type El = React.ReactElement<Record<string, unknown>>;
function drawnElementsOf(node: React.ReactNode): El[] {
  if (Array.isArray(node)) return node.flatMap((child) => drawnElementsOf(child as React.ReactNode));
  if (!React.isValidElement<Record<string, unknown>>(node)) return [];
  if (typeof node.type === 'function') return drawnElementsOf((node.type as (props: Record<string, unknown>) => React.ReactNode)(node.props));
  return [node, ...drawnElementsOf(node.props.children as React.ReactNode)];
}

// ── P1 · THE HANDOFF ─────────────────────────────────────────────────────────

/** The reference and its README, as handed over: bytes and sha256 of each. */
const HANDOFF: ReadonlyArray<readonly [file: string, bytes: number, sha: string]> = [
  [REFERENCE, 37557, 'bed1267d50a6bd3d436668185c504eed7e3f626b6236acf6621d13dfb5736913'],
  [README, 20151, '9522798ae04550016a2b7baf03b758d1567a804a30ee844093d9ac1d045e7f02'],
];
/** The three drawings, as handed over: the module each stands for, its file, its bytes and its sha256. */
const DRAWINGS: ReadonlyArray<readonly [module: ModuleId, file: string, bytes: number, sha: string]> = [
  ['personal', 'public/brand/plans-personal.webp', 160308, '773208ff3bad2705c891a823f07056a8c198031e6356260fc13c65e2cdea748d'],
  ['business', 'public/brand/plans-business.webp', 155582, '806af0d9d2598c19449b1f8cad266ae1856fbf22374cefdbe8903d9d7bfaa75e'],
  ['trading', 'public/brand/plans-trading.webp', 134540, '4455174df44f88feace1d9fd82714e8ff0f54acaa17fedaf27c599c6ac6bc3ed'],
];
/** The one size the three share, in their files. */
const DRAWING_SIZE = { width: 432, height: 260 } as const;

test('P1 the handoff is in the tree — the reference and its README byte for byte, by size and sha256, the folder holding the two; the three drawings under public/brand byte for byte, each a WebP of 432 by 260, lossless and in one chunk, as the README says; the reference has one stylesheet, one script, the heading\'s box and one section, and reads the three drawings', () => {
  for (const [file, bytes, sha] of HANDOFF) {
    assert.equal(size(file), bytes, `${file}: ${bytes} bytes`);
    assert.equal(sha256(whole(file)), sha, `${file}: byte for byte (sha256)`);
  }
  assert.deepEqual(readdirSync(resolve(ROOT, FOLDER)).sort(), ['README.md', 'Section-Reference.html'], 'the folder holds the two files and nothing else');
  const readme = whole(README);
  for (const [module, file, bytes, sha] of DRAWINGS) {
    assert.equal(file, `public/brand/plans-${module}.webp`, `${module}'s drawing is named for it`);
    const data = photoBytes(resolve(ROOT, file));
    assert.deepEqual([size(file), data.length], [bytes, bytes], `${file}: ${bytes} bytes`);
    assert.equal(sha256(data), sha, `${file}: byte for byte (sha256)`);
    assert.deepEqual(webpSize(data), { ok: true, turned: false, ...DRAWING_SIZE }, `${file}: a WebP of 432 by 260, read from its own header`);
    // lossless, and nothing but the picture: one VP8L chunk fills the file — no metadata beside it
    const ascii = (at: number): string => String.fromCharCode(...data.slice(at, at + 4));
    const u32 = (at: number): number => (data[at] | (data[at + 1] << 8) | (data[at + 2] << 16) | (data[at + 3] << 24)) >>> 0;
    assert.deepEqual([ascii(0), ascii(8), ascii(12)], ['RIFF', 'WEBP', 'VP8L'], `${file}: a lossless WebP`);
    assert.equal(u32(4) + 8, bytes, `${file}: its container is the whole file`);
    assert.equal(20 + u32(16) + (u32(16) % 2), bytes, `${file}: its one chunk fills it`);
    // the README's own row for it
    const row = readme.split('\n').filter((line) => line.startsWith(`| \`${file}\` | `));
    assert.equal(row.length, 1, `the README lists ${file} once`);
    assert.ok(row[0].includes('432 × 260, lossless WebP') && row[0].includes(`${bytes.toLocaleString('en-US')} bytes, no metadata`), `and gives its size, its kind and its ${bytes} bytes`);
  }
  assert.deepEqual(PLANS_ART_SIZE, DRAWING_SIZE, 'the leaf types the one size the three files have');
  // the reference: one stylesheet, one script, the heading's box and one section; it reads the three drawings from the repo's public folder
  const html = reference();
  for (const tag of ['<style>', '</style>', '<script>', '</script>', '<section', '</section>', '<div class="fs-heading">']) assert.equal(count(html, tag), 1, `the reference has ${tag} once`);
  assert.equal(html.split('\n').length, 433, 'the reference is 432 lines, and its closing line break');
  assert.ok(html.indexOf('<div class="fs-heading">') < html.indexOf('<section') && html.indexOf('</section>') < html.indexOf('<script>'), 'the box comes first, then the section, then the script');
  assert.deepEqual([...html.matchAll(/<img\b[^>]*\ssrc="([^"]*)"/g)].map((m) => m[1]), DRAWINGS.map(([, file]) => `../../${file}`), 'its three pictures are the three drawings, in the choices\' order');
});

// ── P2 · THE TOKENS ──────────────────────────────────────────────────────────

test('P2 the tokens are the README\'s two tables — three new colours, in the reference\'s :root and, behind the prefix, in globals.css :root on line 134, each declared once in the file; seven the app held, each declared once, at the README\'s values; DESIGN.md\'s table is the README\'s, word for word; the port reads these ten and the site\'s two faces and nothing else, and each of the three has a reader', () => {
  // the README's two tables
  const [fresh, held, ...more] = tokenTables(README, '## Tokens');
  assert.equal(more.length, 0, 'the README has two tables of tokens');
  assert.deepEqual(fresh.map(([name, value]) => [name, value]), NEW_TOKENS.map((pair) => [...pair]), 'its first: the three the design brings');
  assert.deepEqual(held.map(([name, value]) => [name, value]), HELD_TOKENS.map((pair) => [...pair]), 'its second: the seven the app held');
  for (const [name, , usedFor] of [...fresh, ...held]) assert.ok(usedFor.length > 0, `${name}: the README says what it is used for`);
  // the reference's :root declares the ten, the three first, at those values
  const style = uncommented(referenceStyle());
  const rootAt = style.indexOf(':root {');
  assert.ok(rootAt > -1 && count(style, ':root {') === 1, 'the reference has one :root');
  assert.deepEqual(declarations(style.slice(rootAt, style.indexOf('}', rootAt) + 1)), ALL_TOKENS.map(([name, value]) => ` | :root | --${name}: ${value}`), 'the reference\'s :root: the ten, at the README\'s values');
  // globals.css :root: each of the ten behind the prefix, at its value, declared once in the whole file
  const tokens = rootTokens();
  const declaredTimes = (name: string): number => (code(GLOBALS).match(new RegExp(`(?<![\\w-])--ts-${name}\\s*:`, 'g')) ?? []).length;
  for (const [name, value] of ALL_TOKENS) {
    assert.equal(tokens.get(`--ts-${name}`), value, `--ts-${name} is ${value} in :root`);
    assert.equal(declaredTimes(name), 1, `--ts-${name} is declared once in the file`);
  }
  // the three new ones on line 134, after the castle's gold, in the README's order, under a note that carries the stamp
  const line = flat(code(GLOBALS).split('\n')[133]);
  assert.ok(line.endsWith(`--ts-castle-gold: #E6B655; ${NEW_TOKENS.map(([name, value]) => `--ts-${name}: ${value};`).join(' ')}`), 'line 134 ends with the castle\'s gold and then the three, in the README\'s order');
  // prose: the note on that line
  assert.equal(count(comments(GLOBALS).split('\n')[133], STAMP), 1, 'and its note carries the stamp, once');
  // nothing reads the three as classes
  assert.ok(!code('tailwind.config.ts').includes('plans-'), 'tailwind.config.ts names none of them');
  // DESIGN.md: one table under this step's heading, the README's first, word for word; the seven named at their values; its seat
  const design = tokenTables(DESIGN, DESIGN_HEADING);
  assert.deepEqual(design, [fresh], 'DESIGN.md\'s table is the README\'s first table, word for word');
  const doc = whole(DESIGN);
  const from = doc.indexOf(`\n${DESIGN_HEADING}\n`);
  const end = doc.indexOf('\n## ', from + 1);
  assert.ok(doc.slice(end + 1).startsWith('## The castle hero and the white top bar (HERO-CASTLE-01, 2026-12-27)\n'), 'the section stands directly above the castle hero\'s');
  for (const [name, value] of HELD_TOKENS) assert.equal(count(doc.slice(from, end), `\`${name}\` (\`${value}\`)`), 1, `DESIGN.md names ${name} at ${value}`);
  // the port reads these ten and the two faces, and nothing else; each of the three has a reader
  const css = portCss();
  const read = [...new Set(css.match(/var\(--[\w-]+\)/g) ?? [])].sort();
  assert.deepEqual(read, [...FACE_VARS.map((face) => `var(${face})`), ...ALL_TOKENS.map(([name]) => `var(--ts-${name})`)].sort(), 'the port reads the ten tokens and the two faces, and nothing else');
  assert.equal(count(css, 'var('), (css.match(/var\(--[\w-]+\)/g) ?? []).length, 'and every var() in it is one of those reads, written plainly');
  for (const [name] of NEW_TOKENS) assert.ok(count(css, `var(--ts-${name})`) > 0, `--ts-${name} has a reader in the port`);
  // a channels token is read through rgb(), and a hex token as it is
  for (const [name, value] of ALL_TOKENS) {
    const reads = count(css, `var(--ts-${name})`);
    const throughRgb = count(css, `rgb(var(--ts-${name})`);
    assert.equal(throughRgb, isChannels(value) ? reads : 0, `--ts-${name} (${value}) is read ${isChannels(value) ? 'through rgb() every time' : 'as it is, never through rgb()'}`);
  }
});

// ── P3 · THE PORT ────────────────────────────────────────────────────────────

/** The six classes of the view this replaces: worn by nothing and ruled by nothing now. */
const GONE_CLASSES = ['ts-fs--short', 'ts-fs-yours', 'ts-fs-plan--row', 'ts-fs-toggles', 'ts-fs-toggle', 'ts-fs-chevron'] as const;
/** The heading's box, as line 1445 of globals.css rules it. */
const HEADING_RULE = '.ts-fs-heading { box-sizing: border-box; max-width: 1280px; margin-inline: auto; padding: 27px 16px 0; }';

test('P3 the port: globals.css lines 1651 to 1817 are the reference\'s lines 35 to 201, line for line, but for the three differences, and declaration for declaration in the code; its header on 1643 to 1650 with the stamp, under the two older headers, no rule among the three; 1818 blank and the footer\'s header on 1819; the file is 2,327 lines; the block\'s first rule opens line 1652; no hex and every rgb() reads a token; no selector opens with an element; no attribute selector; the two parts are given no display; no rule outside the block names one of its classes; every class it rules is worn and every class worn is ruled; no rule names a class of the view this replaces; line 1445 is the heading\'s box with its 27px', () => {
  // line for line
  const theirs = designLines();
  const ours = portLines();
  assert.deepEqual([theirs.length, ours.length], [167, 167], 'the design is 167 lines, and so is the port');
  assert.ok(theirs[0].startsWith('  /* ── 1. WHAT WE DO') && theirs[166] === '  }', 'the design opens with its first note and closes with its last rule');
  assert.deepEqual(reference().split('\n').slice(18, 20), ['<style>', '  :root {'], 'the reference\'s :root stands above the design');
  assert.deepEqual(ours, theirs.map((line, i) => ported(line, DESIGN_LINES[0] + i)), 'globals.css :1651–:1817 IS the reference\'s lines 35 to 201, line for line, but for the three differences');
  // declaration for declaration, in the code
  const decls = declarations(portCss());
  assert.deepEqual(decls, declarations(uncommented(theirs.join('\n'))).map(renamed), 'and declaration for declaration in the code, in order');
  assert.ok(decls.length > 300, 'more than three hundred declarations');
  // the reference's :root and its page's own rules are not ported
  const own = declarations(uncommented(ownLines().join('\n')));
  assert.deepEqual([...new Set(own.map(selectorOf))], ['html, body', '.page-hero-foot', '.fs-heading'], 'the reference\'s own rules, under the design: the page, the hero\'s foot and the heading\'s box');
  assert.ok(!portCss().includes(':root') && !code(GLOBALS).includes('page-hero-foot'), 'neither its :root nor its page\'s own rules are in the port');
  // the layout of the file from line 1611: section 7's header, section 8's, this block's — three notes and no rule among them
  const file = whole(GLOBALS).split('\n');
  const notes = comments(GLOBALS).split('\n'); // prose: the three headers
  const rules = code(GLOBALS).split('\n');
  assert.equal(file.length, 2328, 'globals.css is 2,327 lines, and its closing line break');
  assert.ok(notes[1610].startsWith('/* ── 7 · the short view: the seventh difference (HOME-TRIM-02') && notes[1626].trimEnd().endsWith('*/'), 'section 7\'s header stands on :1611–:1627');
  assert.ok(notes[1627].startsWith('/* ── 8 · the toggles: the eighth difference (HOME-PLANS-05') && notes[1641].trimEnd().endsWith('*/'), 'section 8\'s header stands directly under it, on :1628–:1642');
  assert.ok(notes[1642].startsWith(`/* ── 9 · ${STAMP}: THE HOME PAGE'S FINANCIAL SOFTWARE SECTION, UNDER THE CASTLE HERO `) && notes[1649].trimEnd().endsWith('*/'), 'this block\'s header stands on :1643–:1650, and opens with the stamp');
  const header = notes.slice(1642, 1650).join('\n');
  assert.deepEqual([count(notes.slice(1610, 1650).join('\n'), '/*'), count(notes.slice(1610, 1650).join('\n'), '*/'), count(header, '/*'), count(header, '*/')], [3, 3, 1, 1], 'three notes on :1611–:1650, the third of eight lines');
  for (const says of ['THE SPEC IS design-refs/plans-castle-01/Section-Reference.html, with its README beside it', 'lines 35 to 201, line for line and with its own notes, but for THREE DIFFERENCES and no fourth', 'IT REPLACES the rules of sections 7 and 8', 'A shut part is not in the page; and a class says each state, never an attribute.']) {
    assert.equal(count(flat(header), says), 1, `the header says: ${says}`);
  }
  assert.ok(rules.slice(1610, 1650).every((line) => line.trim() === ''), 'and no rule stands among the three');
  // under the port: a blank, then the footer's header
  assert.equal(file[1817], '', ':1818 is blank');
  assert.ok(notes[1818].startsWith('/* ── FOOTER-02 ('), ':1819 is the footer\'s header');
  // the block's first rule opens line 1652, and it is the one line of the file that opens with it
  assert.deepEqual(rules.map((line, i) => (line.startsWith(PORT_OPEN) ? i + 1 : 0)).filter(Boolean), [1652], `one line of the file opens with ${PORT_OPEN}: line 1652`);
  // FOUND, AND HELD AS IT IS: the reference names the eyebrow a second time, on its line 126, inside its rule for 1024px and wider,
  // so the same characters stand twice in the file — on :1652 at the start of the line, and on :1742 two spaces in. The port is the
  // reference line for line, so the second stays.
  assert.deepEqual(rules.map((line, i) => (line.includes(PORT_OPEN) ? i + 1 : 0)).filter(Boolean), [1652, 1742], 'and the reference\'s own rule for 1024px and wider names it once more, on :1742');
  assert.equal(rules[1741], '  .ts-plans-eyebrow { font-size: 12px; }', ':1742, two spaces in, as the reference\'s line 126 has it');
  assert.equal(reference().split('\n')[125], '    .plans-eyebrow { font-size: 12px; }', 'the reference\'s line 126');
  // no hex typed, and every colour function is rgb() of a channels token, solid or at an alpha
  const css = portCss();
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/, 'no hex is typed in the port');
  assert.doesNotMatch(css, /\b(?:rgba|hsla?|hwb|oklch|oklab|lab|lch|color-mix|color)\(/, 'and no colour function but rgb()');
  const channels = new Set(ALL_TOKENS.filter(([, value]) => isChannels(value)).map(([name]) => name));
  const colours = [...css.matchAll(/rgb\(([^()]*(?:\([^()]*\))?[^()]*)\)/g)].map((m) => m[1]);
  assert.equal(colours.length, count(css, 'rgb('), 'every rgb() in the port is read');
  assert.ok(colours.length > 0, 'and there are some');
  for (const inside of colours) {
    const token = /^var\(--ts-([\w-]+)\)(?: \/ (?:0?\.\d+|1))?$/.exec(inside);
    assert.ok(token && channels.has(token[1]), `rgb(${inside}) reads a channels token, solid or at an alpha`);
  }
  // no selector opens with an element; no attribute selector anywhere in the block
  for (const line of decls) for (const selector of selectorOf(line).split(',').map((part) => part.trim())) {
    assert.ok(selector.startsWith('.ts-plans'), `the selector ${selector} opens with a class of the block`);
  }
  assert.ok(!css.includes('[') && !css.includes(']'), 'no attribute selector anywhere in the block: a class says each state');
  // the two parts are given no display: a shut part is not in the page, and an open one is laid out as a block is
  const names = (selector: string, cls: string): boolean => new RegExp(`\\.${cls}(?![\\w-])`).test(selector);
  for (const part of ['ts-plans-compare', 'ts-plans-tools']) {
    assert.ok(decls.some((line) => names(selectorOf(line), part)), `.${part} is ruled`);
    assert.deepEqual(decls.filter((line) => names(selectorOf(line), part) && /^display\s*:/.test(declOf(line))), [], `.${part} is given no display`);
  }
  // no rule outside the block names one of its classes
  assert.doesNotMatch(outsideThePort(), /\.ts-plans/, 'no rule outside the block names one of its classes');
  assert.deepEqual([...new Set(outsideThePort().match(/ts-plans[\w-]*/g) ?? [])], NEW_TOKENS.map(([name]) => `ts-${name}`), 'the only other places the word stands in the file\'s code are the three tokens\' declarations');
  // every class the block rules is worn, and every class the short view and the heading wear is ruled
  const ruled = new Set(decls.flatMap((line) => selectorOf(line).match(/\.ts-[A-Za-z][\w-]*/g) ?? []));
  const worn = new Set<string>();
  for (const [, run, , open] of STATES) for (const el of drawnTags(shortRender(run, open))) for (const cls of (el.attrs.class ?? '').split(/\s+/).filter(Boolean)) worn.add(`.${cls}`);
  const heading = /^\s*<h2 className="([^"]+)" data-act-heading>/.exec(code(LANDING).split('\n')[569]);
  assert.ok(heading, 'Landing.tsx :570 is the heading');
  worn.add(`.${heading[1]}`);
  assert.deepEqual([...ruled].filter((cls) => !worn.has(cls)), [], 'every class the block rules is worn, by the short view in one of its sixteen states or by the heading');
  assert.deepEqual([...worn].filter((cls) => !ruled.has(cls)), [], 'and every class the short view and the heading wear is ruled by the block');
  assert.ok(ruled.size > 40, 'more than forty classes');
  // no rule in the file names a class of the view this replaces
  for (const gone of GONE_CLASSES) assert.ok(!code(GLOBALS).includes(gone), `no rule in the file names .${gone}`);
  // line 1445 is the heading's box with its 27px: the reference's own rule for it, behind the prefix
  assert.equal(rules[1444].trimEnd(), HEADING_RULE, ':1445 is the heading\'s box, 27px over the eyebrow');
  assert.deepEqual(declarations(rules[1444]), own.filter((line) => line.startsWith(' | .fs-heading | ')).map((line) => line.replace('.fs-heading', '.ts-fs-heading')), 'declaration for declaration the reference\'s own rule for the box');
  assert.equal(count(comments(GLOBALS).split('\n')[1444], DATED), 1, 'its note on that line is dated'); // prose
  assert.equal(rules[1587], '  .ts-fs-heading, .ts-fs__inner { padding-inline: 32px; }', ':1588, its sides from 1024px, stands');
  assert.deepEqual(own.filter((line) => line.startsWith('@media')), ['@media (min-width: 1024px) | .fs-heading | padding-inline: 32px'], 'as the reference has them');
});

// ── P4 · THE SECTION, RENDERED ───────────────────────────────────────────────

/** The script's own rules, as it writes them: its state, the plan it picks, and every step of its paint — what painted(), above, follows. */
const SCRIPT_RULES = [
  'var state = { business: false, trading: false, plans: false, tools: false };',
  'var PARTS = [[\'plans\', document.getElementById(\'fs-all-plans\')], [\'tools\', document.getElementById(\'fs-all-tools\')]];',
  'var want = [\'personal\'].concat(state.business ? [\'business\'] : [], state.trading ? [\'trading\'] : []);',
  'return PLANS.filter(function (p) { return p.modules.length === want.length && want.every(function (m) { return p.modules.indexOf(m) > -1; }); })[0];',
  'var on = state[pill.getAttribute(\'data-module\')];',
  'pill.classList.toggle(\'plans-choice__pill--on\', on);',
  'pill.innerHTML = (on ? MINUS : PLUS) + (on ? \'Remove \' : \'Add \') + COUNTS[pill.getAttribute(\'data-module\')] + \' tools\';',
  'yours.setAttribute(\'data-plan\', plan.id);',
  'q(\'.plans-yours__name\', yours).innerHTML = plan.parts.map(function (part) { return \'<span class="plans-yours__part">\' + part + \'</span>\'; }).join(\' \');',
  'q(\'.plans-yours__count\', yours).textContent = plan.count + \' of 25 tools\';',
  'q(\'.plans-yours__points\', yours).innerHTML = plan.points.map(function (pt) { return \'<li class="plans-yours__point">\' + pt + \'</li>\'; }).join(\'\');',
  'var toggle = q(\'.plans-toggle[aria-controls="\' + pair[1].id + \'"]\');',
  'toggle.setAttribute(\'aria-expanded\', String(state[pair[0]]));',
  'toggle.classList.toggle(\'plans-toggle--open\', state[pair[0]]);',
  'pair[1].hidden = false;',
  'if (state[pair[0]]) inner.appendChild(pair[1]); else if (pair[1].parentNode) pair[1].parentNode.removeChild(pair[1]);',
  'var picked = card.getAttribute(\'data-plan\') === plan.id;',
  'card.classList.toggle(\'plans-card--picked\', picked);',
  '? \'<p class="plans-card__foot plans-card__yours">Your plan</p>\'',
  ': \'<button class="plans-card__foot plans-card__choose" type="button" aria-describedby="fs-card-\' + card.getAttribute(\'data-plan\') + \'">Choose plan\' + ARROW + \'</button>\';',
  'var inPlan = plan.modules.indexOf(tool.getAttribute(\'data-module\')) > -1;',
  'tool.classList.toggle(\'plans-tool--in\', inPlan);',
  'q(\'.plans-tool__state\', tool).textContent = inPlan ? "In this plan" : "Not in this plan";',
  'q(\'.plans-tools__count\', PARTS[1][1]).textContent = plan.count + \' included\';',
  // and what a press does: each pill flips its own switch, a toggle its own part, and Choose plan sets both switches as its card's plan has them
  'if (pill) { var m = pill.getAttribute(\'data-module\'); state[m] = !state[m]; paint(); return; }',
  'if (toggle) { var key = toggle.getAttribute(\'aria-controls\') === \'fs-all-plans\' ? \'plans\' : \'tools\'; state[key] = !state[key]; paint(); return; }',
  'state.business = plan.modules.indexOf(\'business\') > -1; state.trading = plan.modules.indexOf(\'trading\') > -1; paint();',
] as const;

test('P4 the section, rendered: Landing.tsx\'s heading box is the reference\'s, element for element; the short view with its state is the reference\'s section as its own script paints it, token for token, in all sixteen states — the four plans, each part open and shut, a shut part taken out — but for the house prefix, the drawings\' paths and how React writes data-how-to; the script\'s own rules are held as written; sixteen different renders; the default export, handed the short view, draws it at rest; with a link for a door the ask is an anchor to its href, and nothing else differs; four classes are computed from state and the view types no word', () => {
  // THE HEADING'S BOX: Landing.tsx :569–:571, spelled as markup spells it, is the reference's box, token for token
  const landing = code(LANDING).split('\n');
  assert.deepEqual(landing.slice(568, 571), ['      <div className="ts-fs-heading">', '        <h2 className="ts-plans-eyebrow" data-act-heading>{WHAT_WE_DO_HEADING}</h2>', '      </div>'], 'Landing.tsx :569–:571, the heading in its box');
  let box = landing.slice(568, 571).join('\n').trim().replace(/\bclassName=/g, 'class=');
  box = once(box, '{WHAT_WE_DO_HEADING}', WHAT_WE_DO_HEADING, 'the act\'s name, read from its leaf');
  assert.doesNotMatch(box, /[{}]/, 'the box holds no other expression');
  assert.deepEqual(tokensOf(box, 'app'), tokensOf(referenceBox(), 'reference'), 'the heading\'s box is the reference\'s, element for element');
  assert.deepEqual(tokensOf(referenceBox(), 'reference'), ['<div class=fs-heading>', '<h2 class=plans-eyebrow data-act-heading>', '#text What We Do', '</h2>', '</div>'], 'a box, and in it the act\'s name as an h2 in the eyebrow, with its hook');
  // THE SCRIPT'S OWN RULES, as written
  const script = referenceScript();
  for (const rule of SCRIPT_RULES) assert.equal(count(script, rule), 1, `the script, once: ${rule}`);
  // where the script puts a part back is where the markup keeps it: the two parts are the last things in the inner box, the plans first
  const section = referenceSection();
  const [plansPart, toolsPart] = PARTS.map(([key, , opening]) => divFrom(section, opening, `the part the ${key}' toggle names`));
  assert.equal(flat(section.slice(section.indexOf(PARTS[0][2]))), `${flat(plansPart)} ${flat(toolsPart)} </div> </section>`, 'the reference keeps the two parts last in its inner box, the plans over the tools: where its script\'s appendChild puts each');
  // the painter, at rest, changes nothing the reference's markup draws: its markup is the section as it opens, its two parts taken out
  const atRest = PARTS.reduce((html, [key, , opening]) => html.split(divFrom(html, opening, `the part ${key}`)).join(''), section);
  assert.deepEqual(tokensOf(painted(REST, SHUT), 'reference'), tokensOf(atRest, 'reference'), 'painted at rest, the reference is its own markup with both parts out of the page');
  // SIXTEEN STATES, token for token
  assert.equal(STATES.length, 16, 'sixteen states');
  const renders = new Set<string>();
  for (const [name, run, picked, open] of STATES) {
    const html = shortRender(run, open);
    renders.add(html);
    assert.deepEqual(tokensOf(html, 'app'), tokensOf(painted(run, open), 'reference'), `${name}: the reference's section as its script paints it, token for token`);
    assert.ok(html.startsWith('<section id="modules" class="ts-plans" aria-label="Software plans" data-how-to="true"><div class="ts-plans__inner">'), `${name}: the section's tag and its inner box`);
    assert.equal(count(html, `<div class="ts-plans-yours" data-plan="${picked}">`), 1, `${name}: your plan is ${picked}`);
    assert.equal(count(html, 'id="fs-all-plans"'), Number(open.plans), `${name}: the four plans ${open.plans ? 'drawn, once' : 'not in the page'}`);
    assert.equal(count(html, 'id="fs-all-tools"'), Number(open.tools), `${name}: the tools ${open.tools ? 'drawn, once' : 'not in the page'}`);
    assert.equal(count(html, '<a '), 0, `${name}: nothing links away from the section`);
  }
  assert.equal(renders.size, 16, 'sixteen different renders');
  // the default export, handed the short view, draws it at rest: Personal alone, both parts shut
  assert.equal(renderToStaticMarkup(React.createElement(HowToSection, { view: 'short', onRequireAuth: noop })), shortRender(REST, SHUT), 'the default export, handed the short view, draws it at rest');
  // with a link for a door the ask is an anchor to its href, and nothing else differs
  const asLink = (html: string): string => {
    const open = '<button class="ts-plans-yours__join" type="button">';
    assert.equal(count(html, open), 1, 'the ask is one button');
    const at = html.indexOf(open);
    const close = html.indexOf('</button>', at);
    return `${html.slice(0, at)}<a class="ts-plans-yours__join" href="${LINK_DOOR.href}">${html.slice(at + open.length, close)}</a>${html.slice(close + '</button>'.length)}`;
  };
  for (const [name, run, , open] of STATES) assert.equal(shortRender(run, open, LINK_DOOR), asLink(shortRender(run, open)), `${name}: with a link for a door the ask is an anchor to its href, and nothing else differs`);
  assert.equal(renderToStaticMarkup(React.createElement(HowToSection, { view: 'short', onRequireAuth: LINK_DOOR })), shortRender(REST, SHUT, LINK_DOOR), 'and the default export hands a link on as it is');
  // FOUR CLASSES ARE COMPUTED FROM STATE, each one of two typed strings, and no other: the pressed pill's, the picked card's, the
  // in-plan tool's — and the open toggle's, in the Toggle the view draws twice
  const source = code(SECTION);
  const view = fnText(source, 'HowToShortView');
  const computed = (text: string): string[] => [...text.matchAll(/className=\{([^}]*)\}/g)].map((m) => m[1]);
  assert.deepEqual(computed(view), [
    'add.on ? \'ts-plans-choice__pill ts-plans-choice__pill--on\' : \'ts-plans-choice__pill\'',
    'plan.picked ? \'ts-plans-card ts-plans-card--picked\' : \'ts-plans-card\'',
    'tool.held ? \'ts-plans-tool ts-plans-tool--in\' : \'ts-plans-tool\'',
  ], 'three in the view: the pressed pill\'s, the picked card\'s, the in-plan tool\'s');
  assert.deepEqual(computed(fnText(source, 'Toggle')), ['open ? \'ts-plans-toggle ts-plans-toggle--open\' : \'ts-plans-toggle\''], 'and the open toggle\'s, in Toggle');
  assert.equal(count(view, '<Toggle '), 2, 'which the view draws twice');
  // no colour, no style attribute, no generated id, no state of its own; and no word typed between its tags: every word is read
  for (const part of [view, fnText(source, 'Toggle'), fnText(source, 'Sign'), fnText(source, 'ChoiceTop'), fnText(source, 'YoursPart'), fnText(source, 'Arrow'), fnText(source, 'Chevron')]) {
    assert.ok(!part.includes('style='), 'no style attribute');
    assert.doesNotMatch(part, /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(/, 'no colour typed');
    assert.doesNotMatch(part, /\buse[A-Z]\w*\(/, 'no hook: the view and its parts hold no state and generate no id');
    assert.doesNotMatch(part, />[^<>{}]*[A-Za-z][^<>{}]*</, 'no word typed between two tags');
  }
  assert.equal(count(view, 'plansCastleView({ business, trade })'), 1, 'the view draws from the castle\'s leaf, over what you run');
  assert.deepEqual([...view.matchAll(/ (?:id|controls|aria-label)="([^"]*)"/g)].map((m) => m[1]), ['modules', 'Software plans', 'fs-all-plans', 'fs-all-tools', 'fs-all-plans', 'fs-all-tools'], 'the section\'s id and label and the two parts\' ids are the only names typed in the view: each part\'s on its toggle and on itself');
});

// ── P5 · THE WORDS AND THE COUNTS ────────────────────────────────────────────

/** Every word the short view draws for a state, in order, from the castle's view: what P5 holds the render to. */
function wordsOf(view: PlansCastleView, open: Open): string[] {
  return [
    PLAN_PILLAR.heading, view.lede,
    view.personal.name, view.personal.line, view.personal.pill,
    ...view.adds.flatMap((add) => [add.name, add.line, add.pill]),
    view.yourPlan, ...view.yours.parts.map((part) => part.words), view.yours.yoursCount, ...view.yours.points, view.yours.cta, view.yours.price,
    view.toggles.plans, view.toggles.tools,
    ...(open.plans ? [view.headings.plans, view.priceLine, ...view.plans.flatMap((plan) => [plan.cardCount, plan.name, plan.sentence, plan.picked ? view.yourPlan : view.choosePlan])] : []),
    ...(open.tools ? [view.headings.tools, view.yours.toolsCount, ...view.families.flatMap((family) => [family.name, ...family.tools.flatMap((tool) => [tool.label, tool.state])])] : []),
  ];
}
/**
 * The README's table of strings, its rows headed New: every string each gives in backticks, in order — but the last of the last row,
 * which is the sheet's own name for the one tool this section spells out, and is handed back beside them.
 */
function newStrings(): { listed: string[]; sheetName: string } {
  const doc = whole(README);
  assert.equal(count(doc, '\n## Strings\n'), 1, 'the README has its table of strings');
  const from = doc.indexOf('\n## Strings\n');
  const rows = doc.slice(from, doc.indexOf('\n## ', from + 1)).split('\n').filter((row) => row.startsWith('| New: '));
  assert.equal(rows.length, 9, 'nine rows of the table are headed New');
  const cells = rows.map((row) => { const parts = row.split('|'); assert.equal(parts.length, 4, `two cells in the row ${row.slice(0, 40)}`); return parts[2].trim(); });
  const listed = cells.flatMap((cell) => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1]));
  const sheet = /, this section's name for the tool the sheet calls `([^`]+)`$/.exec(cells[cells.length - 1]);
  assert.ok(sheet && listed[listed.length - 1] === sheet[1], 'the last row ends by giving the sheet\'s own name for the tool this section spells out');
  return { listed: listed.slice(0, -1), sheetName: sheet[1] };
}
/** A string of the README's table as the leaf types it: a count it stands for is a value in a template. */
const asTyped = (s: string): string => s.replace('<n>', '${n}').replace('<total>', '${total}');
/** That string as a whole literal: in backticks where it holds a value, in single quotes where it does not. */
const asLiteral = (typed: string): string => (typed.includes('${') ? `\`${typed}\`` : `'${typed}'`);
/** A sheet with one tool taken out: the families as they are, but for that tool. */
const without = (tool: ToolName): MapSheet => PROBLEM_SHEET.map((family) => ({ header: family.header, tools: family.tools.filter((name) => name !== tool) }));

test('P5 the words and the counts: every word drawn in the sixteen states is a leaf\'s, in order, and the reference draws the same; each new string of the README\'s table is typed once, as a whole literal, in src/lib/plansCastle.ts and in no other file\'s code under src — but one, whose words two older leaves already held; HowToSection.tsx types none of them and no template literal; the counts are counted — 13, 10 and 2; 13, 23, 15 and 25; 25 — and follow a sheet with one tool taken out; the one tool this section spells out keeps the sheet\'s name in the view\'s data; each of the leaf\'s three refusals throws, by name', () => {
  // EVERY WORD, IN ORDER: the castle's view's, and the reference's
  for (const [name, run, , open] of STATES) {
    const words = wordsOf(plansCastleView(run), open);
    assert.deepEqual(textsOf(shortRender(run, open), 'app'), words, `${name}: every word drawn is a leaf's, in order`);
    assert.deepEqual(textsOf(painted(run, open), 'reference'), words, `${name}: and the reference draws the same words`);
  }
  // READ, NOT TYPED: what the castle's view hands on from the older leaves is theirs, as they have it
  for (const [name, run] of PLAN_STATES) {
    const view = plansCastleView(run);
    const map = planMapView(run);
    const total = map.families.flatMap((family) => family.tools).length;
    assert.deepEqual([view.lede, view.headings.plans, view.choosePlan], [PLANS_CASTLE_LEDE, COMPARE_PLANS_HEADING, CHOOSE_PLAN], `${name}: the leaf's own three constants`);
    assert.deepEqual([view.personal.name, ...view.adds.map((add) => `+ ${add.name}`)], [map.base.words, ...map.switches.map((adds) => adds.words)], `${name}: the three names are the plans' own — the first part, and what each switch adds without its plus`);
    assert.deepEqual([view.yourPlan, view.toggles.plans, view.headings.tools], [YOUR_PLAN, COMPARE_PLANS_TOGGLE_WORDS, allToolsWords(total)], `${name}: the tag, the first toggle's words and the tools' heading are the how-to's`);
    assert.deepEqual(view.plans.map((plan) => [plan.id, plan.name, plan.price, plan.cta, plan.picked]), [...map.cards, map.band].map((plan) => [plan.id, plan.parts.map((part) => part.words).join(' '), plan.price, plan.cta, plan.picked]), `${name}: the four plans in the plans' own order, each its name, its price slot's words and its button's, and whether it is picked`);
    assert.deepEqual(view.plans.map((plan) => plan.id), PLANS.map((plan) => plan.id), `${name}: the plans' own order`);
    assert.equal(view.priceLine, view.yours.price, `${name}: the line beside the cards is the price slot's words`);
    assert.deepEqual(view.families.map((family) => [family.name, family.tools.map((tool) => [tool.name, tool.module, tool.held, tool.state])]), map.families.map((family) => [family.name, family.tools.map((tool) => [tool.name, tool.module, tool.lit, tool.lit ? PLAN_MARKS.inPlan.label : PLAN_MARKS.notInPlan.label])]), `${name}: the six families, each tool with the sheet's name, its module, whether your plan holds it, and that state in the how-to's words`);
    assert.deepEqual(view.yours, view.plans.find((plan) => plan.picked), `${name}: your plan is the picked one of the four`);
  }
  // EACH NEW STRING OF THE README'S TABLE: typed once in the castle's leaf, as a whole literal; in no other file's code under src
  const { listed, sheetName } = newStrings();
  const strings = [...new Set(listed.map(asTyped))];
  assert.deepEqual([listed.length, strings.length], [29, 27], 'the README lists twenty-nine new strings, twenty-seven different: two lines stand under two plans');
  const leaf = code(CASTLE_LEAF);
  const files = srcFiles();
  /** FOUND, AND HELD AS IT IS: one of the README's new lines was typed on main already, in two leaves this step does not edit — as the title of a group of the plans' leaf, and, with a full stop, as the title of a step of the how-to's. Neither is this section's: each is named here, and no third file may type it. */
  const HELD_BEFORE: Readonly<Record<string, readonly string[]>> = { 'Plan your days and what they cost': ['src/lib/howTo.ts', 'src/lib/offer/plans.ts'] }; // FRONT-PAGE-01 (2026-12-28): re-pointed — the guest home page's software section says it too, inside a longer sentence; FRONT-DASH-01 (2027-01-02): re-pointed — that sentence left the page, so the entry for Match payments to your books left this list
  for (const typed of strings) {
    assert.equal(count(leaf, asLiteral(typed)), 1, `${asLiteral(typed)} is typed once in the castle's leaf, whole`);
    assert.deepEqual(files.filter((file) => file !== CASTLE_LEAF && code(file).includes(typed)).sort(), [...(HELD_BEFORE[typed] ?? [])], `${typed}: typed in no other file's code under src${HELD_BEFORE[typed] ? ', but the two older leaves that held its words already' : ''}`);
  }
  assert.ok(strings.includes('Plan your days and what they cost'), 'and that one is one of the README\'s new strings');
  assert.deepEqual([count(code('src/lib/offer/plans.ts'), 'title: \'Plan your days and what they cost\','), count(code('src/lib/howTo.ts'), 'title: \'Plan your days and what they cost.\',')], [1, 1], 'as the plans\' leaf and the how-to\'s each hold it: a title of their own');
  // the component types none of them, and no template literal
  const section = code(SECTION);
  for (const typed of strings) assert.ok(!section.includes(typed), `HowToSection.tsx does not type ${typed}`);
  for (const words of ['tools included', 'Add $', 'Remove $', 'View all', 'Entity', ' included']) assert.ok(!section.includes(words), `nor the words ${words}`);
  assert.equal(count(section, '`'), 0, 'and it holds no template literal');
  // the leaf: its three imports and nothing else; what the README calls unchanged is read, not typed; no price
  assert.deepEqual(leaf.split('\n').filter((line) => /^import\b/.test(line)).map((line) => line.replace(/^import (?:type )?\{[^}]*\} from /, '')), ['\'./howTo\';', '\'./offer/plans\';', '\'./problemSheet\';'], 'the leaf imports from the how-to\'s leaf, and types from the plans\' and the sheet\'s, and nothing else');
  assert.ok(leaf.includes('import type { ModuleId, PlanId } from \'./offer/plans\';') && leaf.includes('import type { ToolName } from \'./problemSheet\';'), 'types alone from the plans\' leaf and the sheet\'s');
  for (const read of ['Your plan', 'Join early access', 'Pricing announced at launch', 'Compare all four plans', 'What We Do', 'Financial Software', 'In this plan', 'All ${total} tools', 'of ${total} tools', 'What you run']) assert.ok(!leaf.includes(read), `the leaf reads ${read} from where it lives, and does not type it`);
  assert.doesNotMatch(leaf, /\$\s?\d|\bUSD\b|per month|\/mo\b/, 'and it types no price');
  // THE COUNTS ARE COUNTED: 13, 10 and 2; 13, 23, 15 and 25; 25
  const countsOf = (view: PlansCastleView): [number[], string[], string[], string[], string[]] => [
    [view.personal.count, ...view.adds.map((add) => add.count)],
    view.plans.map((plan) => plan.cardCount),
    view.plans.map((plan) => plan.yoursCount),
    view.plans.map((plan) => plan.toolsCount),
    [view.personal.pill, ...view.adds.map((add) => add.pill), view.toggles.tools, view.headings.tools],
  ];
  assert.deepEqual(countsOf(plansCastleView(REST)), [
    [13, 10, 2],
    ['13 tools', '23 tools', '15 tools', '25 tools'],
    ['13 of 25 tools', '23 of 25 tools', '15 of 25 tools', '25 of 25 tools'],
    ['13 included', '23 included', '15 included', '25 included'],
    ['13 tools included', 'Add 10 tools', 'Add 2 tools', 'View all 25 tools', 'All 25 tools'],
  ], 'over the sheet: 13, 10 and 2; 13, 23, 15 and 25; 25');
  assert.deepEqual(plansCastleView({ business: true, trade: true }).adds.map((add) => add.pill), ['Remove 10 tools', 'Remove 2 tools'], 'and a pill that is in says what a press takes away');
  const all = plansCastleView({ business: true, trade: true });
  assert.deepEqual([all.yours.yoursCount, planMapView({ business: true, trade: true }).band.count], [toolCountWords(25, 25), allToolsWords(25)], 'the plan that holds every tool says its count as the others do here, where the whole view says the band\'s own words');
  // and they follow a sheet with one tool taken out, handed through the leaf's second argument untouched
  const shorter = (tool: ToolName): ReturnType<typeof countsOf> => countsOf(plansCastleView(REST, { sheet: without(tool) }));
  assert.deepEqual(shorter('Mileage'), [
    [12, 10, 2],
    ['12 tools', '22 tools', '14 tools', '24 tools'],
    ['12 of 24 tools', '22 of 24 tools', '14 of 24 tools', '24 of 24 tools'],
    ['12 included', '22 included', '14 included', '24 included'],
    ['12 tools included', 'Add 10 tools', 'Add 2 tools', 'View all 24 tools', 'All 24 tools'],
  ], 'one of Personal\'s tools taken out: every count that holds it is one less');
  assert.deepEqual(shorter('CRM').slice(0, 2), [[13, 9, 2], ['13 tools', '22 tools', '15 tools', '24 tools']], 'one of Business\'s taken out');
  assert.deepEqual(shorter('Trade Log').slice(0, 2), [[13, 10, 1], ['13 tools', '23 tools', '14 tools', '24 tools']], 'one of Trading\'s taken out');
  // no count is typed in the leaf: the only numbers in its code are the drawings' one size, and a 0 and two 1s that count nothing
  assert.deepEqual(leaf.match(/(?<![\w.$-])\d+(?:\.\d+)?(?![\w-])/g), ['432', '260', '0', '1', '1'], 'the leaf types no count');
  // THE ONE TOOL THIS SECTION SPELLS OUT keeps the sheet's name in the view's data
  const tools = plansCastleView(REST).families.flatMap((family) => family.tools);
  assert.deepEqual(tools.map((tool) => tool.name), PROBLEM_SHEET.flatMap((family) => family.tools), 'every tool keeps the sheet\'s own name in the view\'s data, in the sheet\'s order');
  assert.deepEqual(tools.filter((tool) => tool.label !== tool.name).map((tool) => [tool.name, tool.label]), [[sheetName, 'Entity Filings']], 'one tool\'s label is not its name: the one the README spells out');
  assert.equal(sheetName, 'Ent Filings', 'which the sheet calls Ent Filings');
  const open = shortRender(REST, { plans: false, tools: true });
  assert.deepEqual([count(open, '>Entity Filings<'), count(open, sheetName)], [1, 0], 'the section draws the label, and never the sheet\'s short name');
  assert.deepEqual([count(wholeRender(REST), sheetName), count(wholeRender(REST), 'Entity Filings')], [1, 0], 'and the whole view draws the sheet\'s name, as it did');
  // THE THREE REFUSALS, each by name
  const map = planMapView(REST);
  const refused = (draw: () => unknown, says: readonly string[], what: string): void => {
    assert.throws(draw, (err: unknown) => {
      assert.ok(err instanceof PlansCastleError && err.name === 'PlansCastleError', `${what}: a PlansCastleError`);
      for (const words of says) assert.ok(err.message.includes(words), `${what}: its message says ${words} — it says: ${err.message}`);
      return true;
    }, what);
  };
  // 1. a part of a plan's name with no plus
  refused(() => plansCastleOver({ ...map, switches: [{ ...map.switches[0], words: 'Business' }, map.switches[1]] }), ['the part \'Business\'', 'business adds', 'does not open with a plus', 'nothing stands in for it'], 'a part with no plus, handed in a map');
  const turned = PLANS.map((plan) => (plan.id === 'business' ? { ...plan, name: 'Business + Personal', modules: ['business', 'personal'] as const } : plan));
  refused(() => plansCastleView(REST, { plans: turned }), ['the part \'Business\'', 'does not open with a plus'], 'a part with no plus, reached through the plans the leaf is handed');
  // 2. choices that pick no one plan: none, or two
  refused(() => plansCastleOver({ ...map, cards: map.cards.map((card) => ({ ...card, picked: false })) }), ['picks 0 of the 4 plans []', 'nothing stands in for it'], 'no plan picked');
  refused(() => plansCastleOver({ ...map, band: { ...map.band, picked: true } }), ['picks 2 of the 4 plans [personal, everything]', 'nothing stands in for it'], 'two plans picked');
  // 3. price slots that say different words
  refused(() => plansCastleOver({ ...map, band: { ...map.band, price: 'A made-up line' } }), ['the plans\' price slots say different words', 'everything: A made-up line', `personal: ${map.cards[0].price}`, 'no one of them stands in for the rest'], 'price slots that differ');
  assert.equal(count(leaf, 'throw new PlansCastleError('), 3, 'three refusals in the leaf, and no fourth');
  assert.doesNotMatch(leaf, /\?\?|\bcatch\b|\bdefault\b/, 'and nothing in it stands in for a missing value: no default, no catch');
});

// ── P6 · THE STATE ───────────────────────────────────────────────────────────

/** The short view's props for a state, each press written to a log, in order. */
function logged(run: Run, open: Open): { log: string[]; props: HowToShortViewProps } {
  const log: string[] = [];
  const say = (what: string) => (): void => { log.push(what); };
  return { log, props: { ...run, plansOpen: open.plans, toolsOpen: open.tools, onBusiness: say('business'), onTrade: say('trade'), onPlans: say('plans'), onTools: say('tools'), onJoin: say('join') } };
}
/** Every button the short view draws for its props, in order — the view is a pure function, so it is called as one. */
const buttonsOf = (props: HowToShortViewProps): El[] => drawnElementsOf(HowToShortView(props)).filter((el) => el.type === 'button');
const press = (el: El | undefined, what: string): void => { assert.ok(el, `${what} is drawn`); (el.props.onClick as () => void)(); };
const isPill = (el: El): boolean => 'data-module' in el.props;
const isToggle = (el: El): boolean => 'aria-controls' in el.props;
const isChoose = (el: El): boolean => el.props.className === 'ts-plans-card__foot ts-plans-card__choose';
const isAsk = (el: El): boolean => el.props.className === 'ts-plans-yours__join';
/**
 * A component that holds state, driven inside a host's render: each pass draws it, keeps what it handed down, and then does the next
 * act, which re-draws the host as a press would. What it handed down on every pass comes back, in order.
 */
function passesOf<P>(draw: () => React.ReactElement<P>, acts: ReadonlyArray<(props: P) => void>): Array<React.ReactElement<P>> {
  const passes: Array<React.ReactElement<P>> = [];
  const Host = (): null => {
    const el = draw();
    passes.push(el);
    if (passes.length <= acts.length) acts[passes.length - 1](el.props);
    return null;
  };
  assert.equal(renderToStaticMarkup(React.createElement(Host)), '');
  return passes;
}

test('P6 the state: what you run is the default export\'s two booleans and the two toggles are the holder\'s; a pill presses its own switch and no other; Choose plan, from each of the four plans to each of the other three, presses each switch that differs, once, and none that stands; the card that is yours has no button; each toggle opens and shuts its own part, either with the other, the plans over the tools; the ask calls the door; nothing stored, nothing in the address, no effect', () => {
  // WHAT YOU RUN is the default export's two booleans: both off at first, each turned by its own press, either with the other
  const door = (): void => {};
  const ran = passesOf(() => HowToSection({ view: 'short', onRequireAuth: door }) as React.ReactElement<HowToViewProps>, [(p) => p.onBusiness(), (p) => p.onTrade(), (p) => p.onBusiness(), (p) => p.onTrade()]);
  assert.deepEqual(ran.map((el) => `${el.props.business ? 'B' : '-'}${el.props.trade ? 'T' : '-'}`), ['--', 'B-', 'BT', '-T', '--'], 'Personal alone at first → with Business → with both → with Trading → Personal alone again');
  for (const el of ran) {
    assert.equal(el.type, HowToShortHolder, 'the short view\'s name finds its holder');
    assert.deepEqual(Object.keys(el.props).sort(), ['business', 'onBusiness', 'onJoin', 'onTrade', 'trade'], 'which is handed what you run, its two presses and the door — and no toggle');
    assert.equal(el.props.onJoin, door, 'the door is handed on as it is');
  }
  // THE TWO TOGGLES are the holder's: both shut at first, each turned by its own press, either with the other
  const handed: HowToViewProps = { business: true, trade: false, onBusiness: noop, onTrade: noop, onJoin: door };
  const held = passesOf(() => HowToShortHolder(handed) as React.ReactElement<HowToShortViewProps>, [(p) => p.onPlans(), (p) => p.onTools(), (p) => p.onPlans(), (p) => p.onTools()]);
  assert.deepEqual(held.map((el) => `${el.props.plansOpen ? 'P' : '-'}${el.props.toolsOpen ? 'T' : '-'}`), ['--', 'P-', 'PT', '-T', '--'], 'both shut at first → the plans open → both open → the tools alone → both shut again');
  for (const el of held) {
    assert.equal(el.type, HowToShortView, 'the holder draws the pure short view');
    assert.ok(el.props.business === true && el.props.trade === false && el.props.onBusiness === noop && el.props.onTrade === noop && el.props.onJoin === door, 'with all it was handed, untouched');
  }
  // each pass, drawn: a part is in the page while its toggle is open and at no other time; with both open, the plans stand over the tools
  const drawn = held.map((el) => renderToStaticMarkup(React.createElement(HowToShortView, el.props)));
  assert.deepEqual(drawn.map((html) => [count(html, 'id="fs-all-plans"'), count(html, 'id="fs-all-tools"')]), [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]], 'each toggle opens and shuts its own part, either with the other');
  assert.ok(drawn[2].indexOf('id="fs-all-plans"') < drawn[2].indexOf('id="fs-all-tools"'), 'and with both open the plans stand over the tools');
  assert.equal(drawn[4], drawn[0], 'shut again, the section is as it opened');
  assert.deepEqual(drawn.map((html) => count(html, '<div class="ts-plans-yours" data-plan="business">')), [1, 1, 1, 1, 1], 'your plan stays where it is through all of it');
  // the view itself holds no state: two booleans in the holder, two in the default export, and none in the view
  const source = code(SECTION);
  assert.deepEqual([count(fnText(source, 'HowToShortView'), 'useState'), count(fnText(source, 'HowToShortHolder'), 'useState('), count(fnText(source, 'HowToSection'), 'useState(')], [0, 2, 2], 'no state in the view; two booleans in its holder; two in the default export');
  assert.equal(count(source, 'useState('), 4, 'and no fifth in the file');
  for (const [name, run, picked] of PLAN_STATES) {
    // A PILL PRESSES ITS OWN SWITCH, and no other
    for (const open of [SHUT, OPEN_STATES[3][1]]) {
      const { log, props } = logged(run, open);
      const pills = buttonsOf(props).filter(isPill);
      assert.deepEqual(pills.map((el) => el.props['data-module']), ['business', 'trading'], `${name}: two pills take a press, Business's and Trading's`);
      press(pills[0], 'Business\'s pill');
      assert.deepEqual(log, ['business'], `${name}: Business's pill presses Business's switch, once, and nothing else`);
      press(pills[1], 'Trading\'s pill');
      assert.deepEqual(log, ['business', 'trade'], `${name}: Trading's pill presses Trading's switch, once, and nothing else`);
    }
    // EACH TOGGLE turns its own part
    const toggles = logged(run, SHUT);
    const [first, second, ...others] = buttonsOf(toggles.props).filter(isToggle);
    assert.deepEqual([first.props['aria-controls'], second.props['aria-controls'], others.length], ['fs-all-plans', 'fs-all-tools', 0], `${name}: two toggles, the plans' first`);
    press(first, 'the first toggle');
    press(second, 'the second toggle');
    assert.deepEqual(toggles.log, ['plans', 'tools'], `${name}: each toggle presses its own part, once`);
    // THE ASK calls the door
    const ask = logged(run, SHUT);
    const asks = buttonsOf(ask.props).filter(isAsk);
    assert.equal(asks.length, 1, `${name}: one ask`);
    press(asks[0], 'the ask');
    assert.deepEqual(ask.log, ['join'], `${name}: the ask calls the door, once, and nothing else`);
    const linked = drawnElementsOf(HowToShortView({ ...logged(run, SHUT).props, onJoin: LINK_DOOR })).filter((el) => el.props.className === 'ts-plans-yours__join');
    assert.deepEqual(linked.map((el) => [el.type, el.props.href, 'onClick' in el.props]), [['a', LINK_DOOR.href, false]], `${name}: a door that is a link is drawn as one, to its href, with no press of its own`);
    // THE CARD THAT IS YOURS has no button; the other three each have one
    const cards = logged(run, { plans: true, tools: false });
    const chooses = buttonsOf(cards.props).filter(isChoose);
    assert.deepEqual(chooses.map((el) => el.props['aria-describedby']), PLAN_STATES.map(([, , id]) => id).filter((id) => id !== picked).map((id) => `fs-card-${id}`), `${name}: three cards have a button — every plan but ${picked}`);
    assert.equal(buttonsOf(logged(run, SHUT).props).filter(isChoose).length, 0, `${name}: and none is drawn while the plans are shut`);
    // CHOOSE PLAN, to each of the other three: each switch that differs is pressed once, and none that stands
    for (const [toName, target, to] of PLAN_STATES) {
      if (to === picked) continue;
      const { log, props } = logged(run, { plans: true, tools: true });
      press(buttonsOf(props).filter(isChoose).find((el) => el.props['aria-describedby'] === `fs-card-${to}`), `${name}: the button of the card ${to}`);
      assert.deepEqual(log, [...(run.business !== target.business ? ['business'] : []), ...(run.trade !== target.trade ? ['trade'] : [])], `${name} → ${toName}: Choose plan presses each switch that differs, once, and none that stands`);
      assert.ok(log.length > 0, `${name} → ${toName}: at least one switch differs`);
      // and those presses, done as the default export does a press, pick that card's plan
      const next = { business: log.includes('business') ? !run.business : run.business, trade: log.includes('trade') ? !run.trade : run.trade };
      assert.deepEqual(next, target, `${name} → ${toName}: the presses leave what you run as that card's plan has it`);
      assert.equal(plansCastleView(next).yours.id, to, `${name} → ${toName}: which leaves ${to} as your plan`);
    }
  }
  // nothing stored, nothing in the address, no effect: React's one hook, and nothing else from it
  assert.equal(count(source, 'import { useState } from \'react\';'), 1, 'the file reads React for one hook');
  assert.deepEqual(source.match(/\buse[A-Z]\w*(?=\()/g), ['useState', 'useState', 'useState', 'useState'], 'and calls no other');
  assert.doesNotMatch(source, /localStorage|sessionStorage|indexedDB|\.cookie|useSearchParams|usePathname|useRouter|\blocation\b|\bhistory\b|\bfetch\(|\bwindow\b|\bdocument\b/, 'no storage, no cookie, no address, no call, no document');
});

// ── P7 · WHAT A SCREEN READER MEETS ──────────────────────────────────────────

/** The elements of one class in a render that hold no element of their own tag: each one's opening tag, and what stands inside it. */
const flatDivs = (html: string, opening: RegExp): Array<{ open: string; groups: string[]; inner: string }> =>
  [...html.matchAll(new RegExp(`(${opening.source})([\\s\\S]*?)</div>`, 'g'))].map((m) => ({ open: m[1], groups: m.slice(2, -1), inner: m[m.length - 1] }));

test('P7 what a screen reader meets: a pill is a button described by the name over it, with no aria-pressed in any state; the name\'s block is a polite live region, read whole; each Choose plan is described by its card\'s name; every id in a render is one of the fixed ones, once; each toggle says whether its part is open and names it; a shut part is absent, never hidden; each drawing has alt="" and its width and height; every svg is hidden from a screen reader; each tool says in words whether it is in the plan', () => {
  for (const [name, run, picked, open] of STATES) {
    const html = shortRender(run, open);
    const tags = drawnTags(html);
    const view = plansCastleView(run);
    // THE CHOICES: a group with its label; Personal's pill a paragraph; each add's pill a button described by the name over it
    assert.deepEqual(tags.filter((el) => wears(el, 'ts-plans__choices')).map((el) => [el.tag, el.attrs.role, el.attrs['aria-label']]), [['div', 'group', WHAT_YOU_RUN_LABEL]], `${name}: the three choices are a group, labelled`);
    const choices = flatDivs(html, /<div class="ts-plans-choice">/);
    assert.equal(choices.length, 3, `${name}: three choices`);
    const [personal, ...adds] = choices.map((choice) => drawnTags(choice.inner));
    assert.deepEqual(personal.map((el) => el.tag), ['img', 'h3', 'p', 'p'], `${name}: Personal is its drawing, its name, its line, then a pill that takes no press`);
    assert.ok(!('id' in personal[1].attrs) && wears(personal[3], 'ts-plans-choice__pill--always'), `${name}: Personal's name carries no id: nothing is described by it`);
    adds.forEach((add, i) => {
      const [, heading, , pill, ...inPill] = add;
      const own = view.adds[i];
      assert.deepEqual(add.map((el) => el.tag), ['img', 'h3', 'p', 'button', 'svg', 'path'], `${name}: ${own.name} is its drawing, its name, its line, then a pill that is a button`);
      assert.deepEqual([heading.attrs.id, pill.attrs['aria-describedby'], pill.attrs['data-module'], pill.attrs.type], [own.nameId, own.nameId, own.module, 'button'], `${name}: ${own.name}'s pill is a button described by the name over it`);
      assert.equal(count(choices[i + 1].inner, `<h3 class="ts-plans-choice__name" id="${own.nameId}">${own.name}</h3>`), 1, `${name}: and that name says ${own.name}`);
      assert.equal(wears(pill, 'ts-plans-choice__pill--on'), own.on, `${name}: ${own.name}'s pill wears its pressed class ${own.on ? 'while it is in' : 'only while it is in'}`);
      assert.equal(inPill.length, 2, `${name}: its sign is one drawing`);
    });
    assert.deepEqual(view.adds.map((add) => add.nameId), ['fs-run-business', 'fs-run-trading'], `${name}: the two names' fixed ids`);
    // NO aria-pressed in any state: the pill's words say what a press does
    assert.equal(count(html, 'aria-pressed'), 0, `${name}: no aria-pressed`);
    // YOUR PLAN: its name's block is a polite live region, read whole — and the only one
    const live = tags.filter((el) => 'aria-live' in el.attrs || 'aria-atomic' in el.attrs || ('role' in el.attrs && el.attrs.role !== 'group'));
    assert.deepEqual(live.map((el) => [el.attrs.class, el.attrs['aria-live'], el.attrs['aria-atomic']]), [['ts-plans-yours__lead', 'polite', 'true']], `${name}: one live region, polite and read whole: the block of your plan's name`);
    const lead = divFrom(html, '<div class="ts-plans-yours__lead" aria-live="polite" aria-atomic="true">', 'the name\'s block');
    assert.deepEqual(drawnTags(lead).map((el) => el.attrs.class), ['ts-plans-yours__lead', 'ts-plans-yours__label', 'ts-plans-yours__name', ...view.yours.parts.map(() => 'ts-plans-yours__part'), 'ts-plans-yours__count'], `${name}: it holds the label, the name a span a part, and the count`);
    assert.deepEqual(textsOf(lead, 'app'), [view.yourPlan, ...view.yours.parts.map((part) => part.words), view.yours.yoursCount], `${name}: and says them`);
    // THE TOGGLES: each says whether its part is open and names it
    assert.deepEqual(tags.filter((el) => wears(el, 'ts-plans-toggle')).map((el) => [el.tag, el.attrs.type, el.attrs['aria-controls'], el.attrs['aria-expanded'], wears(el, 'ts-plans-toggle--open')]), [['button', 'button', 'fs-all-plans', String(open.plans), open.plans], ['button', 'button', 'fs-all-tools', String(open.tools), open.tools]], `${name}: each toggle is a button that names its part and says whether it is open`);
    // A SHUT PART IS ABSENT, NEVER HIDDEN
    assert.deepEqual(tags.filter((el) => 'hidden' in el.attrs || (el.attrs['aria-hidden'] === 'true' && el.tag !== 'svg')).map((el) => el.raw), [], `${name}: nothing is hidden — a shut part is not in the page`);
    assert.deepEqual([count(html, 'class="ts-plans-compare"'), count(html, 'class="ts-plans-tools"')], [Number(open.plans), Number(open.tools)], `${name}: a part is in the page only while its toggle is open`);
    // EVERY ID is one of the fixed ones, once
    const ids = tags.filter((el) => 'id' in el.attrs).map((el) => el.attrs.id);
    assert.deepEqual(ids, ['modules', 'fs-run-business', 'fs-run-trading', ...(open.plans ? ['fs-all-plans', 'fs-card-personal', 'fs-card-business', 'fs-card-trading', 'fs-card-everything'] : []), ...(open.tools ? ['fs-all-tools'] : [])], `${name}: every id is one of the fixed ones, once, in the page's order`);
    for (const el of tags.filter((drawn) => 'aria-describedby' in drawn.attrs)) assert.equal(ids.filter((id) => id === el.attrs['aria-describedby']).length, 1, `${name}: ${el.attrs['aria-describedby']}, which describes a button, is in the page once`);
    // THE CARDS: one is yours; each of the others has a button described by its card's name
    const cards = flatDivs(html, /<div class="ts-plans-card(?: ts-plans-card--picked)?" data-plan="(\w+)">/);
    assert.equal(cards.length, open.plans ? 4 : 0, `${name}: ${open.plans ? 'four cards' : 'no card'}`);
    for (const card of cards) {
      const id = card.groups[0];
      const plan = view.plans.find((p) => p.id === id);
      assert.ok(plan, `${name}: the card ${id} is one of the four plans`);
      const inside = drawnTags(card.inner);
      assert.equal(count(card.inner, `<h4 class="ts-plans-card__name" id="fs-card-${id}">${plan.name}</h4>`), 1, `${name}: the card ${id}'s name is an h4 that carries its fixed id`);
      assert.equal(card.open.includes('ts-plans-card--picked'), id === picked, `${name}: the card ${id} is ${id === picked ? 'the picked one' : 'not picked'}`);
      const foot = inside.filter((el) => wears(el, 'ts-plans-card__foot'));
      if (id === picked) {
        assert.deepEqual(foot.map((el) => [el.tag, el.attrs.class]), [['p', 'ts-plans-card__foot ts-plans-card__yours']], `${name}: the card that is yours says so in a paragraph`);
        assert.ok(!inside.some((el) => el.tag === 'button'), `${name}: and has no button`);
      } else {
        assert.deepEqual(foot.map((el) => [el.tag, el.attrs.type, el.attrs['aria-describedby']]), [['button', 'button', `fs-card-${id}`]], `${name}: the card ${id}'s button is described by its own card's name`);
      }
    }
    assert.equal(cards.filter((card) => card.open.includes('ts-plans-card--picked')).length, open.plans ? 1 : 0, `${name}: one card is picked, and no second`);
    // THE DRAWINGS: each with an empty alt, its path, and its file's width and height
    const drawings = tags.filter((el) => el.tag === 'img');
    assert.deepEqual(drawings.map((el) => [el.attrs.src, el.attrs.width, el.attrs.height, el.attrs.class]), DRAWINGS.map(([, file]) => [file.slice('public'.length), '432', '260', 'ts-plans-choice__art']), `${name}: three drawings, each from its file under /brand, with its width and height`);
    for (const el of drawings) assert.ok(el.raw.includes(' alt=""') && !('aria-hidden' in el.attrs) && !('role' in el.attrs), `${name}: ${el.attrs.src} has alt="": it says nothing a screen reader needs`);
    assert.equal(count(html, '<picture') + count(html, '<source') + count(html, 'srcSet') + count(html, 'srcset'), 0, `${name}: one file a drawing, one format: no second source`);
    // EVERY SVG is hidden from a screen reader
    const svgs = tags.filter((el) => el.tag === 'svg');
    assert.equal(svgs.length, 2 + 1 + 2 + (open.plans ? 3 : 0), `${name}: two signs, the ask's arrow, two carets${open.plans ? ', and three cards\' arrows' : ''}`);
    for (const el of svgs) assert.ok(el.attrs['aria-hidden'] === 'true' && !('role' in el.attrs) && !('aria-label' in el.attrs), `${name}: the drawing ${el.attrs.class} is hidden from a screen reader`);
    // every button says it is one
    for (const el of tags.filter((drawn) => drawn.tag === 'button')) assert.equal(el.attrs.type, 'button', `${name}: the button ${el.attrs.class} is of type button`);
    // EACH TOOL says in words whether it is in the plan
    const tools = [...html.matchAll(/<li class="(ts-plans-tool(?: ts-plans-tool--in)?)" data-module="(\w+)">([^<]*)<span class="ts-plans-tool__state">([^<]*)<\/span><\/li>/g)].map((m) => ({ cls: m[1], module: m[2], label: unescaped(m[3]), state: m[4] }));
    assert.equal(tools.length, open.tools ? view.families.flatMap((family) => family.tools).length : 0, `${name}: ${open.tools ? 'every tool of the sheet' : 'no tool'}`);
    assert.equal(count(html, '<li class="ts-plans-tool'), tools.length, `${name}: and each is drawn that way`);
    const holds = view.yours.parts.map((part) => part.module as string);
    for (const tool of tools) {
      const inPlan = holds.includes(tool.module);
      assert.deepEqual([tool.cls, tool.state], inPlan ? ['ts-plans-tool ts-plans-tool--in', PLAN_MARKS.inPlan.label] : ['ts-plans-tool', PLAN_MARKS.notInPlan.label], `${name}: ${tool.label} (${tool.module}) says in words that it is ${inPlan ? '' : 'not '}in the plan, and wears that`);
    }
    const brought = [view.personal, ...view.adds].filter((choice) => choice.on).reduce((n, choice) => n + choice.count, 0);
    if (open.tools) assert.deepEqual([tools.filter((tool) => tool.state === PLAN_MARKS.inPlan.label).length, tools.filter((tool) => tool.state === PLAN_MARKS.notInPlan.label).length], [brought, tools.length - brought], `${name}: as many are in the plan as the choices that are in bring, and the rest are not`);
  }
  assert.deepEqual([PLAN_MARKS.inPlan.label, PLAN_MARKS.notInPlan.label], ['In this plan', 'Not in this plan'], 'the two states, in the how-to\'s words');
  // the short view's own code writes no aria-pressed: the whole view's switches keep theirs, and are not this view's
  assert.ok(!fnText(code(SECTION), 'HowToShortView').includes('aria-pressed'), 'the short view writes no aria-pressed');
});

// ── P8 · THE LIST AND WHAT STAYS ─────────────────────────────────────────────

/** The whole view's render, sha256 — each of its four states, with a function for a door and with a link: the eight homePlans05.test.ts's T4 holds (and homeTrim02.test.ts's T4). */
const WHOLE_HELD: ReadonlyArray<readonly [run: Run, withFunction: string, withLink: string]> = [
  [{ business: false, trade: false }, 'cfc73caf10d50f760cd83ff21168db1c5268d2f5bdf0eb96fc9d5ad114abe15a', 'e4f1c279305273e7e4ab8d84c89d8d0f7ef408a8fd4817a2cef9d367591d43d6'],
  [{ business: true, trade: false }, 'a8c2ff817a6a6959f1fbed64930cad96395bfcecc8d4d03aac6d4fa005e8e2c7', 'ef43b4e2bf3a85c2685b775713ba206647fa6170d4edc21fec0bf7bcb63e32a5'],
  [{ business: false, trade: true }, '410ae8f0bd93c11e81321567309bf800404dd46b6832b9f90da6e1509237b532', 'e3777f6fe0bf6123b6355f06855a2a3b43cbfc4ac58045e55d78bcf9295509a0'],
  [{ business: true, trade: true }, '5717eed3206c484e8214bc61adc4705f61acd84d8940b12492d86c2e3be45aa7', 'ecee2b9f26ce8447971aa9780bf03c28048d42ad02608c1747b8de203e4e947f'],
];
/** The door those eight were taken with, where the door is a link. */
const HELD_LINK = { kind: 'link', href: '/' } as const;

test('P8 the list and what stays: src/lib/plansCastle.ts is on the build law\'s PLAN_SURFACES, on line 398, directly after the how-to\'s leaf; Landing.tsx\'s mount on line 595 as typed, and its 815 lines; the six classes of the view this replaces are worn nowhere under src; ToolGrid takes no id; the whole view\'s renders, in its four states with either door, are the ones homePlans05 T4 holds', () => {
  // the law's list: line 398, in place
  const law = code(LAW).split('\n');
  assert.equal(law[397].trimEnd(), 'const PLAN_SURFACES = [\'src/components/landing/Landing.tsx\', \'src/components/landing/HowToSection.tsx\', \'src/lib/howTo.ts\', \'src/lib/plansCastle.ts\', \'src/components/front-page/FrontSoftware.tsx\', \'src/lib/frontPage.ts\', \'src/app/pricing/page.tsx\', \'src/app/financial-software/page.tsx\'];', 'the law\'s line 398: the castle\'s leaf directly after the how-to\'s, the two pages last'); // FRONT-PAGE-01 (2026-12-28): re-pointed — the guest home page's software section and its words, directly after the castle's leaf
  assert.equal(count(code(LAW), `'${CASTLE_LEAF}'`), 1, 'and the law names the leaf nowhere else');
  assert.equal(count(comments(LAW).split('\n')[397], DATED), 1, 'the line\'s note is dated'); // prose
  assert.equal(whole(LAW).split('\n').length, 11255, 'the law keeps its 11,254 lines, and its closing line break');
  assert.ok(law[9446].includes('.includes(\'<HowToSection \')') && law[9447].includes('.includes(\'<section id="modules"\')'), 'and its lines 9447 and 9448 read what they read');
  assert.ok(code(LANDING).includes('<HowToSection ') && code(SECTION).includes('<section id="modules"'), 'which is still true: the landing mounts the section, which carries its id');
  // Landing.tsx: the mount where it stood, as typed; the file's 815 lines; its two notes dated
  const landing = code(LANDING).split('\n');
  assert.equal(landing[594], '      <HowToSection view="short" onRequireAuth={onRequireAuth} />', 'Landing.tsx :595, the mount, as typed');
  assert.equal(count(code(LANDING), '<HowToSection '), 1, 'mounted once');
  assert.equal(whole(LANDING).split('\n').length, 816, 'Landing.tsx is 815 lines, and its closing line break');
  for (const n of [568, 594]) assert.equal(count(comments(LANDING).split('\n')[n - 1], DATED), 1, `the note that ends on :${n} is dated`); // prose
  // the six classes of the view this replaces are worn nowhere under src
  assert.deepEqual(srcFiles().filter((file) => GONE_CLASSES.some((gone) => code(file).includes(gone))), [], 'no file\'s code under src wears one of the six classes of the view this replaces');
  for (const [, run, , open] of STATES) for (const gone of GONE_CLASSES) assert.ok(!shortRender(run, open).includes(gone), `and no render of the short view does: ${gone}`);
  // ToolGrid takes no id: the whole view's grid, drawn once, as it was
  const section = code(SECTION);
  assert.equal(count(section, 'function ToolGrid({ view }: { view: PlanMapView }) {'), 1, 'ToolGrid takes the view, and no id');
  assert.ok(!/\bid\b/.test(fnText(section, 'ToolGrid')), 'and names none');
  assert.deepEqual([count(section, '<ToolGrid'), count(fnText(section, 'HowToView'), '<ToolGrid view={view} />')], [1, 1], 'it is drawn once, by the whole view');
  assert.ok(!fnText(section, 'HowToShortView').includes('ToolGrid') && !fnText(section, 'HowToShortView').includes('AllPlans'), 'the short view draws through neither of the whole view\'s parts');
  assert.ok(!section.includes('COMPARE_PLANS_TOGGLE_WORDS'), 'and the first toggle\'s words are read by the leaf, not by this file');
  // the whole view, as it was: its four states with either door
  for (const [run, withFunction, withLink] of WHOLE_HELD) {
    const name = `Business ${run.business ? 'on' : 'off'}, Trading ${run.trade ? 'on' : 'off'}`;
    assert.equal(sha256(wholeRender(run)), withFunction, `the whole view, ${name}, a function for a door: byte for byte`);
    assert.equal(sha256(wholeRender(run, HELD_LINK)), withLink, `the whole view, ${name}, a link for a door: byte for byte`);
  }
  assert.equal(renderToStaticMarkup(React.createElement(HowToSection, { view: 'whole', onRequireAuth: noop })), wholeRender(REST), 'and the default export, handed the whole view, draws it at rest');
});
