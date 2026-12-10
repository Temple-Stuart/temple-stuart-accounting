/**
 * TRIPPOST-02 (Alex, 2026-11-23 11:38 Bali: "Okay, I would like to have the blog posts designed something like this.... review the
 * images, then mock up something that follows the current pages layout and all that good stuff!" · 12:52, on the board: "this is
 * beautiful , except the section called work... we can call that like planning or focus instead.   otherwise this is good!") — A STOP'S
 * PAGE, AS DRAWN. /my-trip/<stop> redrawn in the home page's look, for all ten stops: the one written up and the nine that are not.
 *
 * The spec is two files: design-refs/trippost-02/Post-Reference.html (the reference's own sentence: "Every value in the stylesheet is
 * the design, and the markup is each page as it opens.") and the README beside it, the design's record. The page is
 * src/components/trip/TripPostView.tsx; its figures are src/lib/tripFigures.ts's and its new words src/lib/tripPostPageWords.ts's; the
 * rentals' days are src/lib/tripCosts.ts's TRIP_MOTO_DAYS, and a post's day and its favorite with a photo are src/lib/tripPosts.ts's.
 *
 *   T1  the handoff landed — the README and the reference, byte for byte (sha256) and by size; the folder holds the two; the reference
 *       has one stylesheet and draws two pages; it reads its photos from public/was-here/ and nothing else but the fonts;
 *   T2  the tokens — the README's three tables (fourteen already in the app, twelve HOME-PLANS-04 brought, two HOME-SERVICES-01 brought):
 *       each name and value in the reference's :root, which holds those 28 and no other, and behind the house prefix in globals.css's
 *       :root, declared once; the port declares none and reads every one;
 *   T3  the stylesheet — globals.css's port IS the reference's, declaration by declaration and in order, but for ruling j's three
 *       differences; no hex, no rgb value typed, three gradients and all the band's; ruling k's four properties of every selector; its
 *       seat (ruling i), comments between and nothing else at either seam; nothing outside it names one of its classes; and the classes
 *       the page wears — over all ten stops, the Lisbon fixture and a post with a gap in its days — are the classes it rules, one list;
 *   T4  the page at rest IS the reference's markup, token for token: Canggu's render is its first page, Siargao's its second;
 *   T5  every stop renders, each kind drawing what the stop holds and nothing else; the README's table of the ten stops' figures, cell
 *       for cell, as the page draws them; a post with a gap in its days (an empty seat each date with no entry), a post with no day of
 *       his (no gap in the numbers), a stop holding DID and LEARNED;
 *   T6  the figures leaf — a rate's half rounds up; a day's share is the rounding of the unrounded sum, never the sum of the rounded
 *       rates; when it is not drawn; dayNumber's inverse across a span of years; an empty seat for a date with no entry; and the README's
 *       table of the ten stops' figures, cell for cell, as the two leaves build it;
 *   T7  the words — every new word the README's table names is the new leaf's, a fixed word typed there once; Source ↗ left with "What was on" (BLOG-FORMAT-01);
 *       and the JSX types none: no word in its text, no word-bearing attribute a literal, no new word in the view or its two pieces;
 *   T8  the data — the two leaves' new refusals, each by name over injected rows and posts; the live data as the README gives it; the
 *       build law's two clauses on the trip post law's line, and the file's length; the seeds on file;
 *   T9  the tabs and the journal at work — which tab is lit, which week holds a day and whether an arrow is at its end, as pure
 *       functions; the two client files hold React state alone and import no leaf as a value; the view a server component; the page's
 *       three new props; the old grammar and its eight words gone (ruling n);
 *   T10 Alex's two messages, quoted exact wherever a file this brief touches quotes them.
 * What a browser must show — the look at 1440 and 390, a day, a week, the arrows, a tab, Read that day pressed — cannot be held here;
 * it is in the PR.
 *
 * Source is read through code() and comments() only (the reader law); rejoin() where the whole file is the subject. No clock, no live
 * call.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { code, comments, rejoin } from '../sourceText';
import { WAS_HERE, type WasHereRow } from '../wasHere';
import { stayWords, tripOrder } from '../wasHereWords';
import { EXPERIENCES } from '../experiences';
import { stopNumber } from '../tripPostWords';
import TripPostView, * as View from '@/components/trip/TripPostView';
import { READING_LINE, litTab } from '@/components/trip/TripPostTabs';
import { arrowEnds, weekOfDay } from '@/components/trip/TripPostJournal';
import { dayNumber, weekdayWords } from '../experienceWords';
import { TRIP_COSTS, TRIP_COST_FIELDS, TRIP_MOTO_DAYS, costsOf, motoDaysOf, tripCostsLaw, type TripCostLine, type TripCosts, type TripMotoDays } from '../tripCosts';
import { TRIP_POSTS, TRIP_POST_FIELDS, TRIP_POST_ROUTINE_KINDS, postOf, tripPostsLaw, type TripPost } from '../tripPosts';
import { NOT_APPLICABLE, NOT_IN_LOG, STOP_COST_LABELS } from '../tripPostWords';
import { functionalMoneyWords } from '../books/functionalCurrency';
import {
  TripFiguresError, calendarSeats, civilFromDays, dayShareCents, daysBetween, lineFigure, motoDayCount, nightsOf, rateCents, routineTotals, stopFigures, weekdayDates,
  type StopFigures,
} from '../tripFigures';
import * as Words from '../tripPostPageWords';
import { SEEDS as TRIPPOST_SEEDS } from '../../../scripts/proofs/trippost02.seeds';

const ROOT = process.cwd();
const FOLDER = 'design-refs/trippost-02';
const README = `${FOLDER}/README.md`;
const REFERENCE = `${FOLDER}/Post-Reference.html`;
const FIGURES = 'src/lib/tripFigures.ts';
const WORDS = 'src/lib/tripPostPageWords.ts';
const COSTS = 'src/lib/tripCosts.ts';
const POSTS = 'src/lib/tripPosts.ts';
const LAW = 'scripts/assert-tool-registry.ts';
const SEEDS_FILE = 'scripts/proofs/trippost02.seeds.ts';
const GLOBALS = 'src/app/globals.css';
/** The port's first rule, and the letter's (HOME-ABOUT-01), which stands directly under the port's last. */
const PORT_OPEN = '.ts-post {';
const NEXT_PORT = '.ts-about {';

/** Alex's two messages, as he wrote them (2026-11-23, Bali): his brief at 11:38, his yes on the board at 12:52. */
const HIS_BRIEF = 'Okay, I would like to have the blog posts designed something like this.... review the images, then mock up something that follows the current pages layout and all that good stuff!';
const HIS_YES = 'this is beautiful , except the section called work... we can call that like planning or focus instead.   otherwise this is good!';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const sha256 = (s: string): string => createHash('sha256').update(s, 'utf8').digest('hex');
/** A file whole — its two halves, as the reader splits it, rejoined. */
const whole = (file: string): string => rejoin(code(file), comments(file));
const size = (file: string): number => statSync(resolve(ROOT, file)).size;
/** A README section: from its "## " heading to the next. */
function readmeSection(heading: string): string {
  const doc = whole(README);
  const at = doc.indexOf(`\n## ${heading}\n`);
  assert.ok(at > -1, `the README has a "${heading}" section`);
  const next = doc.indexOf('\n## ', at + 1);
  return doc.slice(at, next < 0 ? undefined : next);
}
const flat = (s: string): string => s.replace(/\s+/g, ' ').trim();

// ── the stylesheets, read as lists of declarations (tripCards03.test.ts's readers, as they stand) ──

/** A stylesheet (its comments already removed) as one line per declaration, in order: "<media> | <selector> | <property>: <value>". */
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
/** CSS comments blanked, newlines kept. */
const uncommented = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
/** The reference's stylesheet, as written: what stands between <style> and </style>. */
function referenceStyle(): string {
  const html = whole(REFERENCE);
  return html.slice(html.indexOf('<style>') + '<style>'.length, html.indexOf('</style>'));
}
/** A stylesheet's :root block as name → value. */
function rootOf(css: string): Map<string, string> {
  const at = css.indexOf(':root {');
  assert.ok(at > -1, 'a :root block');
  const map = new Map<string, string>();
  for (const line of declarations(css.slice(at, css.indexOf('}', at) + 1))) {
    const decl = line.split(' | ')[2];
    map.set(decl.slice(0, decl.indexOf(':')), decl.slice(decl.indexOf(':') + 1).trim());
  }
  return map;
}
/** How many times a stylesheet declares a custom property. */
const declaredTimes = (css: string, name: string): number => (css.match(new RegExp(`(^|[\\s;{])${name.replace(/[-]/g, '\\-')}\\s*:`, 'gm')) ?? []).length;
/** The README's Tokens section: the rows of the table under one bold lead, each [name, value, what it is for]. */
function readmeTable(lead: string): Array<[name: string, value: string, use: string]> {
  const section = readmeSection('Tokens');
  const from = section.indexOf(lead);
  assert.ok(from > -1, `the README's Tokens section has "${lead}"`);
  const rows: string[] = [];
  let started = false;
  for (const line of section.slice(from).split('\n').slice(1)) {
    if (line.startsWith('|')) { started = true; rows.push(line); continue; }
    if (started) break;
  }
  return rows.filter((l) => l.startsWith('| `')).map((r) => {
    const cells = r.split('|').slice(1, -1).map((c) => c.trim());
    const name = /^`([^`]+)`$/.exec(cells[0]);
    const value = /^`([^`]+)`$/.exec(cells[1]);
    assert.ok(name && value && cells.length === 3, `${README}: "${r}" names one token, one value and its use`);
    return [name[1], value[1], cells[2]] as [string, string, string];
  });
}
/** The port in globals.css, its comments removed: from its first rule to the letter's first rule. */
function port(): string {
  const css = code(GLOBALS);
  const at = css.indexOf(PORT_OPEN);
  const end = css.indexOf(NEXT_PORT);
  assert.ok(at > -1 && end > at && count(css, PORT_OPEN) === 1, 'one port, from .ts-post to the letter\'s first rule');
  return css.slice(at, end);
}
/** The reference page's own rules, which ruling j leaves unported with the reference's :root. */
const THIS_PAGES_OWN = new Set([':root', 'body', '.ref-note', '.ref-note--next']);
/** Ruling j's first two differences, applied to one declaration of the reference: the house prefix on its classes and its custom properties; the site's two font variables. */
const ported = (line: string): string => {
  const [media, selector, decl] = line.split(' | ');
  const value = decl.replace(/var\(--/g, 'var(--ts-').replace("'Inter', sans-serif", 'var(--font-sans)').replace("'IBM Plex Mono', monospace", 'var(--font-mono)');
  return `${media} | ${selector.replace(/\.post(?=[-_\s:,.>)]|$)/g, '.ts-post')} | ${value}`;
};

const row = (id: string): WasHereRow => { const found = WAS_HERE.find((r) => r.id === id); assert.ok(found, `${id} is a stop`); return found; };
const costs = (id: string): TripCosts => { const found = costsOf(id); assert.ok(found, `${id} has its costs`); return found; };
const figuresOf = (id: string): StopFigures => stopFigures(row(id), costs(id), motoDaysOf(id));
const stayWordsOf = (id: string): string => stayWords(row(id));

// ── the page, rendered, and read as tokens ───────────────────────────────────

Object.assign(globalThis, { React });
const VIEW = 'src/components/trip/TripPostView.tsx';
const TABS = 'src/components/trip/TripPostTabs.tsx';
const JOURNAL = 'src/components/trip/TripPostJournal.tsx';
const PAGE = 'src/app/my-trip/[id]/page.tsx';
const TRIP = tripOrder(WAS_HERE).map((r) => r.id);
/** HTML's entities, read as the characters they are (React writes ' as &#x27;, the reference types it). */
const decode = (s: string): string => s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const VOID = new Set(['img', 'br', 'hr', 'input', 'meta', 'link', 'source']);
/**
 * HTML as a list of tokens (tripCards03.test.ts's reading): every tag with its attributes sorted, every run of text with its entities read
 * as characters; comments and the whitespace that only lays the file out dropped, a lone space between two tags kept. With `reference`,
 * every class gets the house prefix and a photo's path is the app's — the reference reads ../../public/was-here/, the app /was-here/.
 */
function tokensOf(html: string, reference: boolean): string[] {
  const out: string[] = [];
  for (const m of html.matchAll(/<!--[\s\S]*?-->|<[^>]+>|[^<]+/g)) {
    const t = m[0];
    if (t.startsWith('<!--')) continue;
    if (!t.startsWith('<')) {
      if (/^\s*$/.test(t)) { if (!t.includes('\n')) out.push('#text " "'); continue; }
      out.push(`#text ${JSON.stringify(decode(t.replace(/\s+/g, ' ')))}`);
      continue;
    }
    const tag = /^<(\/?)([a-zA-Z][a-zA-Z0-9]*)([\s\S]*?)(\/?)>$/.exec(t);
    assert.ok(tag, `a tag: ${t}`);
    if (tag[1]) { out.push(`</${tag[2]}>`); continue; }
    const attrs: Array<[string, string]> = [];
    for (const a of tag[3].matchAll(/([^\s=]+)(?:="([^"]*)")?/g)) {
      const value = a[2] === undefined ? 'true' : decode(a[2]);
      if (reference && a[1] === 'class') attrs.push([a[1], value.split(/\s+/).map((c) => `ts-${c}`).join(' ')]);
      else if (reference && a[1] === 'src') attrs.push([a[1], value.replace(/^\.\.\/\.\.\/public\/was-here\//, '/was-here/')]);
      else attrs.push([a[1], value]);
    }
    attrs.sort(([x], [y]) => (x < y ? -1 : 1));
    out.push(`<${tag[2]}${attrs.map(([k, v]) => ` ${k}="${v}"`).join('')}>`);
    if (tag[4] === '/' && !VOID.has(tag[2])) out.push(`</${tag[2]}>`);
  }
  return out;
}
/** The reference's page for a stop: from its <div class="post" to the next page's note, or to the script. */
function referencePage(id: string): string {
  const html = whole(REFERENCE);
  const at = html.indexOf(`<div class="post" data-trip-post="${id}"`);
  assert.ok(at > -1, `the reference draws ${id}`);
  const note = html.indexOf('<p class="ref-note', at);
  return html.slice(at, note > -1 ? note : html.indexOf('<script>', at));
}
/** A stop's page, as src/app/my-trip/[id]/page.tsx hands the view its props. */
function render(id: string): string {
  const r = row(id);
  const event = r.experienceId === null ? null : EXPERIENCES.find((e) => e.id === r.experienceId) ?? assert.fail(`${id}'s event is an EXPERIENCES row`);
  return renderToStaticMarkup(React.createElement(TripPostView, { row: r, costs: costs(id), post: postOf(id), event, stop: stopNumber(WAS_HERE, id), motoDays: motoDaysOf(id), around: Words.stopsAround(WAS_HERE, id) })); // TIMESTOP-01 (2026-12-05): the view takes no count
}
/** A page for a stop the leaves do not hold — a fixture, with no stops around it. */
const renderWith = (r: WasHereRow, post: TripPost | null): string => renderToStaticMarkup(React.createElement(TripPostView, { row: r, costs: { ...costs('canggu-2026-07'), stopId: r.id }, post, event: null, stop: 1, motoDays: null, around: { before: null, after: null } })); // TIMESTOP-01 (2026-12-05): the view takes no count
const classesOf = (html: string): string[] => [...new Set([...html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/)))].sort();

/** A post the leaves do not hold, with a gap in its days (Sep 1, then Sep 8) — and its day and its favorite. */
const LISBON: TripPost = {
  stopId: 'lisbon-2026', title: 'Three weeks in Lisbon.', dek: 'Three weeks.', short: [{ label: 'Best day', value: 'the tram' }], lessons: [{ lead: 'Go early.', rest: 'The queue is long.' }],
  costs: [], costNote: 'From the log.',
  weeks: [
    { title: 'Arriving', days: [{ date: '2026-09-01', story: 'Landed. The tram up the hill was the best ride of the trip.', chips: [] }] },
    { title: 'Leaving', days: [{ date: '2026-09-08', story: 'Left.', chips: [] }] },
  ],
  picks: [{ heading: 'Food', items: ['Pastel de nata'] }], writtenOn: '2026-09-21',
  routine: { blocks: [{ kind: 'focus', hours: 8 }, { kind: 'activity', hours: 4 }, { kind: 'sleep', hours: 12 }], cards: [{ label: 'The focus', title: 'Writing', text: 'Eight hours a day.' }] },
  feature: { short: 'Best day', day: '2026-09-01', line: 'The tram up the hill was the best ride of the trip.', image: { src: '/was-here/canggu-2026-07.jpg', alt: 'A photo.', credit: 'Photo: Alex Stuart' } },
};
/** tripPost01's Lisbon stop: his line, DID and LEARNED; no photo, no events. */
const LISBON_ROW: WasHereRow = { ...row('danang-2026-08'), id: 'lisbon-2026', city: 'Lisbon', country: 'Portugal', countryCode: 'PT', start: '2026-09-01', end: '2026-09-20', line: 'Three weeks of pastel de nata.', image: null, events: [], did: ['the 28 tram', 'Belém by bike'], learned: ['Book the tram early.', 'Then the pastel.'] };

// ── BLOG-FORMAT-01 (Alex, 2026-12-05) — WHAT THE PAGE NO LONGER TAKES FROM THE HANDOFF ─────────────────────────
// The README and the reference stand byte for byte as they landed (T1). The page differs from them in what he changed on
// 2026-12-05, and each difference is NAMED here, applied to the handoff's own text before a test compares, and held to have
// been THERE to change — so a difference that stops applying fails by name, and nothing else may differ:
//   1 THE TITLE of the one written post ("This trip title should just be Thirty days in Canggu");
//   2 A COST LINE'S NAME — the handoff's "Motorbike" / "motorbike", wherever it names that line, reads STOP_COST_LABELS.moto
//     ("motorbike reclassified as ground transportation for consistency"); a vendor's own name and a day's story are not touched;
//   3 "WHAT WAS ON" — its tab and its section, whole ("we can cut this for now");
//   4 THE FOUR FIGURES — the Flight figure stands where the handoff's Duration stood (the flight in: what it cost and, under it, the name its cost
//     line holds — or why not, in words), and the third figure's label reads TILE_LABELS.moto, "Ground transport / day". The other three figures'
//     values and sums are the handoff's own.
/** The cost line's name as the pages say it, and in small letters. */
const GROUND = STOP_COST_LABELS.moto;
const ground = GROUND.toLowerCase();
/** The handoff's title for the one written post, and the post's title now. */
const HANDOFF_TITLE = 'Thirty days in Canggu with no plan.';
const TITLE_NOW = 'Thirty days in Canggu.';
/** A line of the handoff's that names the cost line in small letters, as the page says it now. */
const lineNow = (handoff: string): string => { assert.ok(handoff.includes('motorbike'), `(the handoff's "${handoff.slice(0, 60)}" names the motorbike)`); return handoff.split('motorbike').join(ground); };
/** The Flight figure's tokens, as the page draws it for a flight-in line of the costs table. */
function flightTileTokens(flightIn: TripCostLine): string[] {
  const text = (words: string): string => `#text ${JSON.stringify(words)}`;
  const head = ['<div class="ts-post-tile">', '<p class="ts-post-tile__label">', text(Words.TILE_LABELS.flight), '</p>'];
  if (flightIn.kind === 'paid') return [...head, '<p class="ts-post-tile__value">', text(functionalMoneyWords(flightIn.amountCents)), '</p>', '<p class="ts-post-tile__note">', text(flightIn.name), '</p>', '</div>'];
  return [...head, '<p class="ts-post-tile__value ts-post-tile__value--words">', text(flightIn.kind === 'none' ? NOT_APPLICABLE : NOT_IN_LOG), '</p>', '</div>'];
}
/**
 * The reference's page for a stop, as the page is drawn since BLOG-FORMAT-01: its tokens with the four differences applied — `flightIn` the stop's
 * flight-in line of the costs table, which the Flight figure is drawn from. `had` says how many times each was there to change, and the test holds
 * each count.
 */
function sinceBlogFormat01(tokens: readonly string[], flightIn: TripCostLine): { tokens: string[]; had: { title: number; name: number; said: number; tab: number; section: number; duration: number; figure: number } } {
  const had = { title: 0, name: 0, said: 0, tab: 0, section: 0, duration: 0, figure: 0 };
  const out: string[] = [];
  const text = (words: string): string => `#text ${JSON.stringify(words)}`;
  const NAMED_AFTER = new Set(['<p class="ts-post-cost__what">', '<span class="ts-post-split__name">']);
  /** The handoff's lines that name the cost line in small letters: the figures' note, the share's note, the note under an unwritten stop's costs. */
  const SAID = /^#text "(?:[a-z ·,+]*\bmotorbike\b[a-z ·,+]*|Fixed bookings normalized over the \d+-night stay; motorbike over its \d+ rental days?\.|These are the stay, the motorbike and the flight in\. [^"]*)"$/;
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    // 3 — the tab: its link, its words, its close
    if (token === '<a class="ts-post-tab" href="#post-on">') { assert.deepEqual(tokens.slice(i + 1, i + 3), [text('What was on'), '</a>'], 'the tab holds its words alone'); had.tab += 1; i += 2; continue; }
    // 3 — the section: from its opening to its own close (a section holds no section)
    if (token.startsWith('<section ') && token.includes(' data-trip-post-section="on"')) {
      const close = tokens.indexOf('</section>', i);
      assert.ok(close > i && !tokens.slice(i + 1, close).some((t) => t.startsWith('<section')), 'the section, to its own close');
      had.section += 1; i = close; continue;
    }
    // 4 — the Duration figure, whole (a figure holds no div), is the Flight figure; the third figure's label
    if (token === '<div class="ts-post-tile">' && tokens[i + 2] === text('Duration')) {
      const close = tokens.indexOf('</div>', i);
      assert.ok(close > i && tokens.slice(i + 1, close).includes('<span class="ts-post-tile__unit">'), 'the handoff\'s Duration figure, to its own close — the one figure that carried a unit');
      had.duration += 1; out.push(...flightTileTokens(flightIn)); i = close; continue;
    }
    if (token === text('Motorbike / day') && tokens[i - 1] === '<p class="ts-post-tile__label">') { had.figure += 1; out.push(text(Words.TILE_LABELS.moto)); continue; }
    // 1 — the title
    if (token === text(HANDOFF_TITLE)) { had.title += 1; out.push(text(TITLE_NOW)); continue; }
    // 2 — the line's name, where it stands as a name: the breakdown's line and the day's share's line
    if (token === text('Motorbike') && NAMED_AFTER.has(tokens[i - 1])) { had.name += 1; out.push(text(GROUND)); continue; }
    // 2 — and where a sentence or the bar's words say it in small letters
    if (SAID.test(token)) { had.said += 1; out.push(token.split('motorbike').join(ground)); continue; }
    if (token.startsWith('<div ') && token.includes(' aria-label="A day from the fixed bookings: ') && token.includes(', motorbike $')) { had.said += 1; out.push(token.replace(', motorbike $', `, ${ground} $`)); continue; }
    out.push(token);
  }
  return { tokens: out, had };
}

// ── T1 · THE HANDOFF ─────────────────────────────────────────────────────────

test('T1 the handoff landed byte for byte: the README and the reference by sha256 and size; the folder holds the two; one stylesheet, two pages; the photos from public/was-here/ and nothing else but the fonts', () => {
  assert.equal(sha256(whole(REFERENCE)), '849916bad67549d819f97b034cba9175326c49e471cd5af68268a5a00a8900d3');
  assert.equal(size(REFERENCE), 103774);
  assert.equal(sha256(whole(README)), 'a3c885bdb07f1daeae94ead2707cb01268bd04346170e0eb2333fc1ecb4cac7f');
  assert.equal(size(README), 28524);
  assert.deepEqual(readdirSync(resolve(ROOT, FOLDER)).sort(), ['Post-Reference.html', 'README.md']);
  const html = whole(REFERENCE);
  assert.equal(count(html, '<style>'), 1, 'one stylesheet');
  assert.equal(count(html, '<div class="post" data-trip-post="'), 2, 'two pages');
  assert.ok(html.includes('<div class="post" data-trip-post="canggu-2026-07" data-trip-post-kind="written">'), 'the first: Stop 1, written up');
  assert.ok(html.includes('<div class="post" data-trip-post="siargao-2026" data-trip-post-kind="stop">'), 'the second: Stop 7, not written up');
  const sources = [...html.matchAll(/\bsrc="([^"]*)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(sources, ['../../public/was-here/canggu-2026-07.jpg', '../../public/was-here/siargao-2026.jpg', '../../public/was-here/uluwatu-2026-11.jpg'], 'three photos, from public/was-here/');
  for (const photo of sources) assert.ok(statSync(resolve(ROOT, FOLDER, photo)).isFile(), `${photo} is on disk`);
  assert.deepEqual([...html.matchAll(/<link\b[^>]*>/g)].map((m) => m[0]), ['<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Inter:wght@400;500;600;700&display=swap">'], 'and the fonts: nothing else is loaded');
  assert.doesNotMatch(html, /url\(|@import|<script\s+src/, 'no other file, by any road');
});

// ── T2 · THE TOKENS ──────────────────────────────────────────────────────────

test('T2 the tokens: the README\'s three tables, each name and value in the reference\'s :root (those 28 and no other) and behind the prefix in globals.css\'s :root, declared once; the port declares none and reads every one', () => {
  const tables = [readmeTable('**Already in the app.**'), readmeTable('**Added by HOME-PLANS-04**'), readmeTable('**Added by HOME-SERVICES-01**')];
  assert.deepEqual(tables.map((t) => t.length), [14, 12, 2], 'fourteen, twelve and two');
  const tokens = tables.flat();
  const reference = rootOf(uncommented(referenceStyle()));
  assert.deepEqual([...reference.keys()].sort(), tokens.map(([name]) => `--${name}`).sort(), 'the reference\'s :root holds the 28 and no other');
  const globals = code(GLOBALS);
  const root = rootOf(globals);
  for (const [name, value] of tokens) {
    assert.equal(reference.get(`--${name}`), value, `the reference's --${name} is the README's ${value}`);
    assert.equal(root.get(`--ts-${name}`), value, `globals.css's --ts-${name} is ${value}`);
    assert.equal(declaredTimes(globals, `--ts-${name}`), 1, `--ts-${name} is declared once`);
  }
  assert.ok(readmeSection('Tokens').includes('**New with this page: none.**'), 'the README adds none');
  const text = port();
  assert.doesNotMatch(text, /(^|[\s;{])--[\w-]+\s*:/m, 'the port declares no custom property');
  const read = new Set([...text.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]));
  assert.deepEqual([...read].filter((v) => !v.startsWith('--font-')).sort(), tokens.map(([name]) => `--ts-${name}`).sort(), 'the port reads every one of the 28, and no other token');
  assert.deepEqual([...read].filter((v) => v.startsWith('--font-')).sort(), ['--font-mono', '--font-sans'], 'and the site\'s two fonts');
});

// ── T3 · THE STYLESHEET ──────────────────────────────────────────────────────

test('T3 the port IS the reference\'s stylesheet, declaration by declaration and in order, but for ruling j\'s three differences; no hex, no rgb value typed, three gradients and all the band\'s', () => {
  const reference = declarations(uncommented(referenceStyle()));
  const kept = reference.filter((line) => !THIS_PAGES_OWN.has(line.split(' | ')[1]));
  assert.deepEqual([...new Set(reference.filter((line) => !kept.includes(line)).map((line) => line.split(' | ')[1]))], [':root', 'body', '.ref-note', '.ref-note--next'], 'the third difference: neither its :root nor its own page\'s rules');
  assert.deepEqual(declarations(port()), kept.map(ported), 'every other declaration, in order, behind the prefix and in the site\'s fonts');
  const text = port();
  assert.doesNotMatch(text, /#[0-9a-fA-F]{3,8}\b/, 'no hex typed');
  assert.doesNotMatch(text, /rgba?\(\s*[\d.]/, 'no rgb value typed: every rgb() reads a token');
  assert.equal(count(text, 'gradient('), 3, 'three gradients');
  assert.deepEqual(declarations(text).filter((d) => d.includes('gradient(')).map((d) => d.split(' | ')[1]), ['.ts-post-band', '.ts-post-band__go'], 'all the band\'s: its rings and sweep, and its gold button');
  assert.ok(comments(GLOBALS).includes('THREE DIFFERENCES ruling j names, and no fourth'), 'its header names them');
});

test('T3 ruling k\'s four properties of every selector; the seat of ruling i, comments between and nothing else at either seam; nothing outside the port names one of its classes', () => {
  const text = port();
  const selectors = [...new Set(declarations(text).map((d) => d.split(' | ')[1]))];
  assert.ok(selectors.length > 150, `the port's selectors were read (${selectors.length})`);
  for (const sel of selectors) {
    assert.ok(!sel.includes('['), `${sel}: no attribute selector`);
    assert.ok(!sel.includes('#'), `${sel}: no id`);
    assert.doesNotMatch(sel, /\bbutton\b/, `${sel}: no button`);
    for (const one of sel.split(',')) assert.match(one.trim(), /^\.ts-post(?:[-_][\w-]*)?(?=$|[\s:.>])/, `${one.trim()}: begins with one of the page's own classes`);
    for (const m of sel.matchAll(/\.([A-Za-z][\w-]*)/g)) assert.match(m[1], /^ts-post(?:$|[-_])/, `${sel}: .${m[1]} is the page's, behind the prefix`);
  }
  const css = code(GLOBALS);
  const at = css.indexOf(PORT_OPEN);
  const next = css.indexOf(NEXT_PORT);
  assert.match(css.slice(css.lastIndexOf('.ts-chipfade', at), at), /^\.ts-chipfade \{[^{}]*\}\s*\}\s*$/, 'directly under the chip strip\'s last rule (its @media from 1024px): comments between and nothing else');
  assert.match(css.slice(css.lastIndexOf('.ts-post', next), next), /^\.ts-post-pager__card \{[^{}]*\}\s*\}\s*$/, 'its last rule (its reduced-motion @media) directly above the letter\'s first: comments between and nothing else');
  const full = whole(GLOBALS);
  assert.ok(full.indexOf('/* ── TRIPPOST-02 (') > full.lastIndexOf('.ts-chipfade') && full.indexOf('/* ── TRIPPOST-02 (') < full.indexOf('/* ── HOME-ABOUT-01 ('), 'its header between the two');
  const MARGIN = '.ts-live .ts-post-cost--own + .ts-post-total { margin-top: 12px; }'; assert.equal(count(css.slice(0, at) + css.slice(next), MARGIN), 0, 'outside the port, no rule names its classes now: the live stop page’s margin over its total went'); const outside = css.slice(0, at) + css.slice(next); // ACCTYPE-01 (2026-12-08): the one rule outside the port that named two of its classes, the live stop page's margin over its total, went with the total — nothing wears it; held once and set aside until then // BLOG-LIVE-01b (2026-12-06): the live stop page's one rule for the total's margin set aside, held once; nothing outside the port named its classes until then
  assert.doesNotMatch(outside, /\.ts-post\b|\.ts-post[-_]/, 'no rule outside the port names one of its classes');
  assert.doesNotMatch(outside, /\[\s*class\s*[~|^$*]?=\s*["']?[^"'\]]*\bpost/, 'and none reaches them through a class attribute selector');
});

test('T3 the classes the page wears — over all ten stops, the Lisbon fixture and a post with a gap in its days — are the classes the port rules, one list, but for the seven of "What was on" and a figure\'s unit: ruled still, worn by no page (BLOG-FORMAT-01, 2026-12-05)', () => {
  const pages = [...TRIP.map(render), renderWith(LISBON_ROW, null), renderWith(LISBON_ROW, LISBON), renderWith(LISBON_ROW, { ...LISBON, routine: null, feature: null })];
  const worn = [...new Set(pages.flatMap(classesOf))].sort();
  const ruled = [...new Set(declarations(port()).flatMap((d) => [...d.split(' | ')[1].matchAll(/\.([A-Za-z][\w-]*)/g)].map((m) => m[1])))].sort();
  assert.ok(ruled.length > 100, `the port's classes were read (${ruled.length})`);
  // BLOG-FORMAT-01 (Alex, 2026-12-05): "What was on" is cut and src/app/globals.css stands whole (his ruling) — the section's seven classes are ruled still, and worn by no page. Until then: assert.deepEqual(worn, ruled, 'one list: every class worn is ruled, and every class ruled is worn').
  const onClasses = ruled.filter((c) => c === 'ts-post-on' || c.startsWith('ts-post-on__'));
  assert.deepEqual(onClasses, ['ts-post-on', 'ts-post-on__name', 'ts-post-on__place', 'ts-post-on__row', 'ts-post-on__source', 'ts-post-on__when', 'ts-post-on__words'], 'the cut section\'s classes: ruled in the port, as the reference has them');
  assert.deepEqual(worn.filter((c) => onClasses.includes(c)), [], 'and worn by no page');
  // BLOG-FORMAT-01 (Alex, 2026-12-05), the four figures: the Duration figure is not drawn, and it alone carried a unit ("29 nights") — the unit's class is ruled still, and worn by no page. Until then (commit 1 of this change): assert.deepEqual(worn, ruled.filter((c) => !onClasses.includes(c)), …).
  const unitClass: string[] = ruled.filter((c) => c === 'ts-post-tile__unit');
  assert.deepEqual(unitClass, ['ts-post-tile__unit'], 'a figure\'s unit: ruled in the port, as the reference has it');
  assert.deepEqual(worn.filter((c) => unitClass.includes(c)), [], 'and worn by no page: no figure carries a unit');
  assert.deepEqual(worn, ruled.filter((c) => !onClasses.includes(c) && !unitClass.includes(c)), 'one list: every class worn is ruled, and every other class ruled is worn');
});

// ── T4 · THE PAGE AT REST ────────────────────────────────────────────────────

test('T4 the page at rest IS the reference\'s markup, token for token: Canggu\'s render is its first page, Siargao\'s its second — with the named differences of BLOG-FORMAT-01 (2026-12-05) and TIMESTOP-01\'s corner (2026-12-05: the number alone) applied, each held to have been there', () => {
  // BLOG-FORMAT-01 (Alex, 2026-12-05): the reference's page with his four differences applied (sinceBlogFormat01, above), each held to have been there to change. Until then the reference's tokens stood as they were: assert.deepEqual(tokensOf(render(id), false), want, …).
  const HAD = { 'canggu-2026-07': { title: 1, name: 2, said: 3, tab: 1, section: 1, duration: 1, figure: 1 }, 'siargao-2026': { title: 0, name: 1, said: 2, tab: 0, section: 0, duration: 1, figure: 1 } } as const;
  for (const id of ['canggu-2026-07', 'siargao-2026'] as const) {
    const reference = tokensOf(referencePage(id), true);
    assert.ok(reference.length > 200, `${id}: the reference's page was read (${reference.length} tokens)`);
    const { tokens: want, had } = sinceBlogFormat01(reference, costs(id).flightIn);
    assert.deepEqual(had, HAD[id], `${id}: each difference was there to change, as many times as named — the title, the line's name, the sentences that say it, the tab, the section, the Duration figure, the third figure's label`);
    assert.equal(want.filter((t) => /^#text "Stop \d+ of 10"$/.test(t)).length, 1, `${id}: the reference's corner counts the log, once`); assert.deepEqual(tokensOf(render(id), false), want.map((t) => t.replace(/^#text "Stop (\d+) of 10"$/, '#text "Stop $1"')), `${id}: the reference's page, token for token, but for the four named differences — and its corner, which says the number alone`); // TIMESTOP-01 (2026-12-05): the corner says its number alone; the reference's 'Stop N of 10' is read as 'Stop N'
  }
});

// ── T5 · EVERY STOP ──────────────────────────────────────────────────────────

/** React's own escaping of text: & < > " ' (renderToStaticMarkup). */
const escaped = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');

test('T5 every stop renders, each kind drawing what the stop holds and nothing else: the way back and its count, the head, its photo, four figures, what it holds of its own, the sections, the stops around it, the band', () => {
  TRIP.forEach((id, i) => {
    const html = render(id);
    const r = row(id);
    const written = postOf(id) !== null;
    const has = (hook: string): boolean => html.includes(`data-trip-post-section="${hook}"`);
    assert.ok(html.startsWith(`<div class="ts-post" data-trip-post="${id}" data-trip-post-kind="${written ? 'written' : 'stop'}">`), `${id}: its kind`);
    assert.ok(html.includes(`<a href="/#my-trip" class="ts-post__back" data-trip-post-back="true">${View.POST_BACK}</a><p class="ts-post__count">Stop ${i + 1}</p>`), `${id}: the way back, and Stop ${i + 1}`); // TIMESTOP-01 (2026-12-05): the corner says its number alone; `Stop ${i + 1} of ${WAS_HERE.length}` until then
    assert.ok(has('header'), `${id}: its head`);
    assert.equal(has('photo'), r.image !== null, `${id}: its photo where it has one, no frame where it has none`);
    assert.equal(count(html, '<div class="ts-post-tile">'), 4, `${id}: four figures`);
    assert.equal(html.includes('<div class="ts-post-own">'), r.line !== null || r.experienceId !== null || r.did.length > 0 || r.learned.length > 0, `${id}: what it holds of its own, only where it holds it`);
    assert.equal(has('line'), r.line !== null, `${id}: his line where he wrote one`);
    assert.equal(has('event'), r.experienceId !== null, `${id}: the event where it was around one`);
    assert.equal(has('tabs'), written, `${id}: tabs only on a stop written up`);
    assert.equal(/ id="post-/.test(html), written, `${id}: ids only where a tab opens them`);
    for (const hook of ['short', 'routine', 'picks', 'days', 'differently', 'written']) assert.equal(has(hook), written, `${id}: ${hook}, only on a stop written up`);
    assert.ok(has('cost'), `${id}: what it cost`);
    assert.ok(!has('on') && !/What was on|post-on|ts-post-on/.test(html), `${id}: no "What was on" — no section, no tab, no id, no class of it`); // BLOG-FORMAT-01 (Alex, 2026-12-05): the section is cut on every stop, with events or without. Until then: assert.equal(has('on'), r.events.length > 0, '… what was on, where it has events')
    assert.equal(/<p class="ts-post-section__eyebrow">\d\d \/ /.test(html), written, `${id}: numbered small headings only on a stop written up`);
    const around = Words.stopsAround(WAS_HERE, id);
    const before = around.before ?? assert.fail(`${id} has a stop before it`);
    assert.equal(before.href, i === 0 ? '/about' : `/my-trip/${TRIP[i - 1]}`, `${id}: the footer's own list — Stop 0, then the stops in trip order`);
    assert.ok(html.includes(`<a href="${before.href}" class="ts-post-pager__card"><span class="ts-post-pager__stop">${escaped(Words.pagerBeforeWords(before.stop))}</span><span class="ts-post-pager__place">${escaped(before.place)}</span></a>`), `${id}: the stop before`);
    if (i < TRIP.length - 1) {
      const after = around.after ?? assert.fail(`${id} has a stop after it`);
      assert.equal(after.href, `/my-trip/${TRIP[i + 1]}`);
      assert.ok(html.includes(`<a href="${after.href}" class="ts-post-pager__card ts-post-pager__card--next"><span class="ts-post-pager__stop">${escaped(Words.pagerAfterWords(after.stop))}</span><span class="ts-post-pager__place">${escaped(after.place)}</span></a>`), `${id}: the stop after`);
    } else assert.ok(around.after === null && !html.includes('ts-post-pager__card--next'), `${id}: the last stop has none after it`);
    assert.ok(has('book') && html.includes(`<a href="/#demo" class="ts-post-band__go">${View.BOOK_BUTTON}</a>`), `${id}: the band`);
    const f = figuresOf(id);
    assert.equal(html.includes('<div class="ts-post-card ts-post-card--stack">'), f.dayShareCents !== null, `${id}: the day's share, only where it can be worked out`);
    assert.equal(html.includes('<div class="ts-post-rest ts-post-rest--alone">'), f.dayShareCents === null, `${id}: else what is not in these numbers, alone`);
    assert.ok(html.includes(`<p class="ts-post-section__intro">${escaped(f.dayShareCents === null ? Words.COSTS_INTRO : Words.COSTS_INTRO_SHARED)}</p>`), `${id}: the costs' line for its case`);
    assert.ok(html.includes(`<p class="ts-post-total__label">${Words.totalLabel(f)}</p>`), `${id}: its total's label`);
  });
});

test('T5 the README\'s table of the ten stops\' figures, cell for cell, as the pages draw the first nine (TIMESTOP-01, 2026-12-05: the tenth, Pererenan\'s, is the Time sheet\'s now) — its "motorbike" read as the label\'s word, its first cell (how long) held against the figures leaf, and the page\'s first figure the flight in (BLOG-FORMAT-01, 2026-12-05)', () => {
  const table = readmeSection('The figures').split('\n').filter((l) => /^\| \d+ · /.test(l));
  assert.equal(table.length, 10); assert.equal(TRIP.length, 9, 'the typed pages draw the first nine rows'); assert.ok(table[9].startsWith('| 10 · Pererenan Beach, Bali |'), 'the tenth row is Pererenan\'s, the Time sheet\'s now'); // TIMESTOP-01 (2026-12-05): the README stands as it landed, ten rows; the typed pages draw nine
  TRIP.forEach((id, i) => {
    const html = render(id);
    const tiles = [...html.matchAll(/<div class="ts-post-tile"><p class="ts-post-tile__label">([^<]*)<\/p><p class="ts-post-tile__value(?: ts-post-tile__value--words)?">([^<]*)(?:<span class="ts-post-tile__unit">([^<]*)<\/span>)?<\/p>(?:<p class="ts-post-tile__note">([^<]*)<\/p>)?<\/div>/g)]
      .map((m) => ({ label: decode(m[1]), value: decode(m[2]).trim(), unit: m[3] === undefined ? null : decode(m[3]), note: m[4] === undefined ? null : decode(m[4]) }));
    assert.deepEqual(tiles.map((t) => t.label), [Words.TILE_LABELS.flight, Words.TILE_LABELS.stay, Words.TILE_LABELS.moto, Words.TILE_LABELS.fixed], `${id}: the four figures, in order`); // BLOG-FORMAT-01 (Alex, 2026-12-05): re-pointed — the four are Flight · Stay / night · Ground transport / day · Fixed bookings; [TILE_LABELS.duration, …stay, …moto, …fixed] until then
    const figure = (t: { value: string; unit: string | null }): string => (t.unit === null ? t.value : `${t.value} ${t.unit}`);
    const cell = (t: { value: string; unit: string | null; note: string | null }): string => (t.note === null ? figure(t) : `${figure(t)} (${t.note})`);
    const share = /<p class="ts-post-rate">([^<]*) <span class="ts-post-rate__unit">([^<]*)<\/span><\/p>/.exec(html);
    // BLOG-FORMAT-01 (Alex, 2026-12-05): re-pointed — the README's row opens with how long the stay was, which the page draws as a figure no more: that cell is held against the figures leaf (its nights), and the other four against the page, as before. Until then the row's first cell was the page's first figure — figure(tiles[0]) — and under it stood the dates: assert.equal(tiles[0].note, stayWordsOf(id), …).
    const nights = figuresOf(id).nights ?? assert.fail(`${id} has an end`);
    assert.equal(`| ${i + 1} · ${row(id).city} | ${Words.nightsWords(nights)} | ${cell(tiles[1])} | ${cell(tiles[2])} | ${cell(tiles[3])} | ${share === null ? 'not drawn' : `${decode(share[1])} ${decode(share[2])}`} |`, table[i].split('motorbike').join(ground), `${id}, cell for cell`); // BLOG-FORMAT-01 (2026-12-05): the README's row, its "motorbike" read as the line's name is said now (difference 2) — table[i] itself until then
    // the page's first figure is the flight in, from the costs table: its amount and, under it, its cost line's name — or why not, in words, with nothing under it
    const flightIn = costs(id).flightIn;
    assert.deepEqual(tiles[0], flightIn.kind === 'paid' ? { label: 'Flight', value: functionalMoneyWords(flightIn.amountCents), unit: null, note: flightIn.name } : { label: 'Flight', value: flightIn.kind === 'none' ? NOT_APPLICABLE : NOT_IN_LOG, unit: null, note: null }, `${id}: the Flight figure`);
    assert.ok(tiles.every((t) => t.unit === null) && !html.includes('ts-post-tile__unit'), `${id}: no figure carries a unit`);
    assert.ok(html.includes(`<span>${escaped(stayWordsOf(id))}</span>`), `${id}: its dates stand where they stood, in the head's meta line`);
  });
});

test('T5 a post with a gap in its days: an empty seat for each date with no entry, every day under its weekday; a post with no day of his has no gap in its numbers; a stop of the fixture\'s draws DID and LEARNED', () => {
  const gap = renderWith(LISBON_ROW, LISBON);
  assert.equal(count(gap, '<span class="ts-post-day ts-post-day--none" aria-hidden="true"></span>'), 6, 'Sep 2 to Sep 7: six empty seats');
  assert.equal(count(gap, 'class="ts-post-day'), 8, 'eight seats, Sep 1 to Sep 8');
  assert.ok(gap.includes('<p class="ts-post-cal__span">Sep 1–8, 2026</p><p class="ts-post-cal__count">2 days</p>'), 'the post\'s own dates, and its days');
  assert.ok(gap.includes('<div class="ts-post-cal__weekdays" aria-hidden="true"><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span><span>Mon</span></div>'), 'seven across from the weekday of its first day');
  assert.ok(gap.includes('<p class="ts-post-entry__day"><span>Tue Sep 8</span> · Day 2 of 2</p>'), 'the second day of two');
  assert.equal(count(gap, ' hidden=""'), 1, 'one day shown, the other hidden');
  const plain = renderWith(LISBON_ROW, { ...LISBON, routine: null, feature: null });
  assert.deepEqual([...plain.matchAll(/<p class="ts-post-section__eyebrow">([^<]*)<\/p>/g)].map((m) => decode(m[1])), ['01 / The experience', '02 / Experienced firsthand', '03 / Transparent spending', '04 / Day by day', '05 / What I would tell someone going'], 'no day of his: no gap in the numbers');
  assert.ok(!plain.includes('data-trip-post-section="routine"') && !plain.includes('ts-post-feature') && !plain.includes('href="#post-routine"'), 'neither his day nor a favorite with a photo is drawn, nor the day\'s tab');
  const stop = renderWith(LISBON_ROW, null);
  assert.ok(stop.includes('<section class="ts-post-list" data-trip-post-section="did"><p class="ts-post-list__label">DID</p><p class="ts-post-list__text">the 28 tram · Belém by bike</p></section>'), 'DID, joined');
  assert.ok(stop.includes('<section class="ts-post-list" data-trip-post-section="learned"><p class="ts-post-list__label">LEARNED</p><p class="ts-post-list__text">Book the tram early.</p><p class="ts-post-list__text">Then the pastel.</p></section>'), 'LEARNED, a paragraph each');
  assert.ok(!stop.includes('data-trip-post-section="pager"'), 'no stops around it, no pager');
});

// ── T6 · THE FIGURES ─────────────────────────────────────────────────────────

test('T6 a rate: to the nearest cent, a half rounding up — floor((2 × amount + over) / (2 × over)) — on whole numbers; spread across nothing, refused by name', () => {
  for (const [amount, over, rate] of [[1, 2, 1], [3, 2, 2], [5, 2, 3], [7, 2, 4], [4, 3, 1], [5, 3, 2], [70814, 29, 2442], [13179, 27, 488], [83720, 29, 2887], [4398, 1, 4398], [0, 5, 0]] as const) {
    assert.equal(rateCents(amount, over), rate, `${amount} over ${over}`);
  }
  for (const [amount, over] of [[100, 0], [100, -1], [100, 1.5], [1.5, 2], [-1, 2]] as const) assert.throws(() => rateCents(amount, over), TripFiguresError, `${amount} over ${over} is refused`);
  assert.throws(() => rateCents(100, 0), /spread across nothing has no rate/);
});

test('T6 a day\'s share: one fraction over the product of what each line is spread across, rounded once — never the sum of the rounded rates; drawn only when every line is none or has a rate, and one at least is paid', () => {
  const half = lineFigure({ kind: 'paid', name: 'x', amountCents: 1 }, 2);
  assert.deepEqual(half, { kind: 'paid', amountCents: 1, spread: { over: 2, rateCents: 1 } }, 'half a cent a day rounds up to one');
  assert.equal(dayShareCents([half, half, half]), 2, 'three half cents are a cent and a half — two, rounded once');
  assert.notEqual(dayShareCents([half, half, half]), 3, 'not the three the rounded rates would sum to');
  // Canggu, as one fraction: (70814 × 27 × 29 + 13179 × 29 × 29 + 83720 × 29 × 27) / (29 × 27 × 29)
  const canggu = figuresOf('canggu-2026-07');
  assert.equal(canggu.dayShareCents, rateCents(70814 * 27 * 29 + 13179 * 29 * 29 + 83720 * 29 * 27, 29 * 27 * 29));
  assert.equal(canggu.dayShareCents, 5817);
  // not drawn: a line not in his log; a line paid with nothing to spread it across; no line paid
  assert.equal(figuresOf('cebu-2026-11').dayShareCents, null, 'Cebu: the motorbike is not in his log');
  assert.equal(figuresOf('phuket-2026-10').dayShareCents, null, 'Phuket: the motorbike is paid, its days are not on file');
  assert.equal(figuresOf('siargao-2026').dayShareCents, null, 'Siargao: the same');
  assert.equal(dayShareCents([{ kind: 'none' }, { kind: 'none' }, { kind: 'none' }]), null, 'no line paid');
  assert.equal(dayShareCents([{ kind: 'none' }, { kind: 'paid', amountCents: 900, spread: { over: 3, rateCents: 300 } }]), 300, 'a line he never had stands aside');
  assert.equal(figuresOf('danang-2026-08').dayShareCents, 3989, 'Da Nang: the stay and the flight in, the motorbike n/a');
});

test('T6 nights, a rental\'s days and the fixed bookings: the stay\'s end less its start, the rental\'s last day less its first, the sum of the lines paid', () => {
  assert.equal(nightsOf({ start: '2026-07-01', end: '2026-07-30' }), 29);
  assert.equal(nightsOf({ start: '2026-10-21', end: '2026-10-22' }), 1);
  assert.equal(nightsOf({ start: '2026-10-22', end: null }), null, 'a stay with no end yet has none');
  assert.equal(daysBetween('2026-12-31', '2027-01-01'), 1, 'across a year');
  assert.equal(motoDayCount({ from: '2026-07-03', to: '2026-07-30' }), 27);
  assert.equal(motoDayCount(null), null, 'a rental with no row has none');
  const canggu = figuresOf('canggu-2026-07');
  assert.deepEqual([canggu.nights, canggu.motoDays, canggu.fixedCents], [29, 27, 167713]);
  const twoUnknown = stopFigures({ start: '2027-03-04', end: '2027-03-13' }, { stopId: 'made-up-2027', stay: { kind: 'paid', name: 'Harbor Hostel', amountCents: 31250 }, moto: { kind: 'unknown' }, flightIn: { kind: 'unknown' } }, null); // TIMESTOP-01 (2026-12-05): a made-up stop — a paid stay, two lines not in the log; Pererenan's figures until then
  assert.deepEqual([twoUnknown.stay.kind, twoUnknown.moto.kind, twoUnknown.flightIn.kind, twoUnknown.fixedCents], ['paid', 'unknown', 'unknown', 31250]); // TIMESTOP-01 (2026-12-05): the made-up stop's; Pererenan's until then
  const nothing = stopFigures({ start: '2026-07-01', end: '2026-07-30' }, { stopId: 'x', stay: { kind: 'unknown' }, moto: { kind: 'none' }, flightIn: { kind: 'unknown' } }, null);
  assert.equal(nothing.fixedCents, null, 'no line paid: no sum, never $0');
  assert.throws(() => stopFigures({ start: '2026-07-01', end: '2026-07-01' }, costs('canggu-2026-07'), null), /spread across nothing has no rate/, 'a stay that ends the day it starts: the rate is refused by name');
});

test('T6 dayNumber\'s inverse: civilFromDays turns every day from 1600 to 2400 back into its date; the calendar\'s weekdays from its first day; its seats, an empty one for a date with no entry', () => {
  const from = dayNumber('1600-01-01');
  const to = dayNumber('2400-12-31');
  let previous = '';
  for (let n = from; n <= to; n += 1) {
    const date = civilFromDays(n);
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(date) && date > previous, `day ${n} is a date after the one before it`);
    if (dayNumber(date) !== n) assert.fail(`civilFromDays(${n}) is ${date}, whose dayNumber is ${dayNumber(date)}`);
    previous = date;
  }
  assert.equal(civilFromDays(0), '1970-01-01');
  for (const [day, next] of [['2000-02-28', '2000-02-29'], ['1900-02-28', '1900-03-01'], ['2100-02-28', '2100-03-01'], ['2024-02-28', '2024-02-29'], ['2026-12-31', '2027-01-01']]) {
    assert.equal(civilFromDays(dayNumber(day) + 1), next, `the day after ${day}`);
  }
  assert.throws(() => civilFromDays(1.5), TripFiguresError);
  assert.throws(() => civilFromDays(dayNumber('9999-12-31') + 1), /not YYYY/);
  assert.deepEqual(weekdayDates('2026-07-01').map(weekdayWords), ['Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue'], 'Canggu\'s calendar stands under the seven days from Jul 1');
  // a post with a gap in its days: the Lisbon fixture's Sep 1 and Sep 8 — six empty seats between, so each stands under its weekday
  const gap = calendarSeats(['2026-09-01', '2026-09-08']);
  assert.deepEqual(gap.map((s) => s.entry), [0, null, null, null, null, null, null, 1]);
  assert.deepEqual([gap[0].date, gap[7].date], ['2026-09-01', '2026-09-08']);
  const canggu = calendarSeats(TRIP_POSTS[0].weeks.flatMap((w) => w.days.map((d) => d.date)));
  assert.equal(canggu.length, 30);
  assert.ok(canggu.every((s, i) => s.entry === i), 'Canggu has an entry every day');
  assert.throws(() => calendarSeats([]), /no days has no calendar/);
  assert.throws(() => calendarSeats(['2026-09-08', '2026-09-01']), /strictly ascending/);
  assert.throws(() => calendarSeats(['2026-9-1']), /is not YYYY-MM-DD/);
  assert.deepEqual(routineTotals(postOf('canggu-2026-07')?.routine ?? assert.fail('Canggu has its day')), [
    { kind: 'activity', hours: 2 }, { kind: 'meals', hours: 2 }, { kind: 'focus', hours: 8 }, { kind: 'entertainment', hours: 4 }, { kind: 'sleep', hours: 8 },
  ], 'each kind once, in the order the day meets it, its hours summed');
});

test('T6 the README\'s table of the ten stops\' figures, cell for cell, as the figures leaf and the words leaf build them — its "motorbike" read as the label\'s word, its first cell from the figures leaf, the first figure the flight in (BLOG-FORMAT-01, 2026-12-05)', () => {
  const table = readmeSection('The figures').split('\n').filter((l) => /^\| \d+ · /.test(l));
  assert.equal(table.length, 10, 'ten rows'); assert.equal(table.filter((line) => line.includes('motorbike')).length, 6, '(the README names the motorbike in the six rows whose fixed bookings hold or miss one: difference 2 has something to change)');
  const cell = (t: Words.TileWords): string => {
    const value = t.value.kind === 'figure' ? (t.value.unit === null ? t.value.text : `${t.value.text} ${t.value.unit}`) : t.value.text;
    return t.note === null ? value : `${value} (${t.note})`;
  };
  tripOrder(WAS_HERE).forEach((r, i) => {
    const f = figuresOf(r.id);
    const tiles = Words.tileWords(f, costs(r.id).flightIn); // BLOG-FORMAT-01 (Alex, 2026-12-05): re-pointed — the four are Flight · Stay / night · Ground transport / day · Fixed bookings, the flight's cost line handed in; Words.tileWords(r, f) until then, its first tile how long the stay was
    const howLong = Words.nightsWords(f.nights ?? assert.fail(`${r.id} has an end`)); // the README's first cell, from the figures leaf: no figure of the page any more. Until then: tiles[0]'s text and unit
    const flightIn = costs(r.id).flightIn;
    assert.deepEqual(tiles[0], flightIn.kind === 'paid' ? { label: 'Flight', value: { kind: 'figure', text: functionalMoneyWords(flightIn.amountCents), unit: null }, note: flightIn.name } : { label: 'Flight', value: { kind: 'words', text: flightIn.kind === 'none' ? NOT_APPLICABLE : NOT_IN_LOG }, note: null }, `${r.id}: the Flight figure, from its cost line`);
    const share = f.dayShareCents === null ? 'not drawn' : `${functionalMoneyWords(f.dayShareCents)} ${Words.PER_DAY}`;
    assert.equal(`| ${i + 1} · ${r.city} | ${howLong} | ${cell(tiles[1])} | ${cell(tiles[2])} | ${cell(tiles[3])} | ${share} |`, table[i].split('motorbike').join(ground), `${r.id}, cell for cell`); // BLOG-FORMAT-01 (2026-12-05): the README's row, its "motorbike" read as the line's name is said now (difference 2) — table[i] itself until then
  });
});

test('T6 the two leaves are pure: no clock, no locale call; the figures leaf imports only types and the one date module', () => {
  for (const file of [FIGURES, WORDS]) assert.doesNotMatch(code(file), /toLocale|new Date\(|Date\.now|Intl\./, `${file}: no clock, no locale`);
  const imports = [...code(FIGURES).matchAll(/^import\s+(type\s+)?\{[^}]*\}\s+from\s+'([^']+)';/gm)].map((m) => `${m[1] ? 'type ' : ''}${m[2]}`);
  assert.deepEqual(imports, ['type ./tripCosts', 'type ./tripPosts', 'type ./wasHere', './experienceWords']);
  assert.match(code(FIGURES), /import \{ dayNumber \} from '\.\/experienceWords';/, 'dayNumber, and nothing else, from the one date module');
});

// ── T7 · THE WORDS ───────────────────────────────────────────────────────────

test('T7 every new word the README names is the new leaf\'s; each fixed word typed there once; "What was on", its two motorbike sentences, Source ↗ and two of the four figures\' labels are the named differences (BLOG-FORMAT-01, 2026-12-05 — Source ↗ was the events band\'s own SOURCE_LINK until then)', () => {
  const table = readmeSection('Words');
  const newWords = table.slice(table.indexOf('**New words.**'));
  const canggu = figuresOf('canggu-2026-07');
  const day = postOf('canggu-2026-07')?.routine ?? assert.fail('Canggu has its day');
  // [the word as the README's New words table writes it, what the leaf gives for it, whether the leaf types it whole]
  const said: ReadonlyArray<readonly [word: string, given: string, fixed: boolean]> = [
    // 'Stop 1 of 10' — difference 5, named under the list // TIMESTOP-01 (2026-12-05): the corner says its number alone; ['Stop 1 of 10', Words.stopCountWords(1, 10), false] until then
    ['On this page', Words.TABS_LABEL, true],
    ['Stay / night', Words.TILE_LABELS.stay, true], ['Fixed bookings', Words.TILE_LABELS.fixed, true], // BLOG-FORMAT-01 (Alex, 2026-12-05): re-pointed — the handoff's Duration and Motorbike / day stood here (['Duration', Words.TILE_LABELS.duration, true] and ['Motorbike / day', Words.TILE_LABELS.moto, true]); they are difference 4, named under the list
    ['29 nights', Words.nightsWords(29), false], ['1 night', Words.nightsWords(1), false], ['27 days', Words.daysWords(27), false], ['1 day', Words.daysWords(1), false],
    ['$708.14 ÷ 29 nights', Words.spreadWords(70814, 29, 'nights'), false], ['$63.53 total', Words.totalWords(6353), false],
    ...(['story', 'routine', 'favorites', 'costs', 'journal', 'learned'] as const).flatMap((k) => [
      [Words.SECTION_WORDS[k].tab, Words.SECTION_WORDS[k].tab, true], [Words.SECTION_WORDS[k].eyebrow, Words.SECTION_WORDS[k].eyebrow, true], [Words.SECTION_WORDS[k].title, Words.SECTION_WORDS[k].title, true],
    ] as const),
    ['01 / The experience', Words.numberedEyebrow(1, Words.SECTION_WORDS.story.eyebrow), false],
    [Words.ROUTINE_INTRO, Words.ROUTINE_INTRO, true], [Words.FAVORITES_INTRO, Words.FAVORITES_INTRO, true], [Words.COSTS_INTRO_SHARED, Words.COSTS_INTRO_SHARED, true],
    [Words.COSTS_INTRO, Words.COSTS_INTRO, true], [Words.JOURNAL_INTRO, Words.JOURNAL_INTRO, true],
    ...TRIP_POST_ROUTINE_KINDS.map((k) => [Words.ROUTINE_KIND_LABELS[k], Words.ROUTINE_KIND_LABELS[k], true] as const),
    ['Activity · 2h', Words.routineKeyWords('activity', 2), false],
    ['A day in 24 hours: activity 2 hours, ', Words.routineBarWords(routineTotals(day)).slice(0, 'A day in 24 hours: activity 2 hours, '.length), false],
    ['Read that day →', Words.READ_THAT_DAY, true],
    ['Booking breakdown', Words.BREAKDOWN_LABEL, true], ['Fixed bookings total', Words.TOTAL_LABEL, true], ['Fixed bookings in my log', Words.TOTAL_IN_LOG_LABEL, true],
    ['Excludes meals, activities and other spending', Words.TOTAL_NOTE, true], ['Also in my log', Words.ALSO_IN_LOG, true],
    ['Daily cost allocation', Words.SHARE_LABEL, true], ['/ day', Words.PER_DAY, true],
    ['A day from the fixed bookings: stay $24.42, ', Words.splitBarWords(canggu).slice(0, 'A day from the fixed bookings: stay $24.42, '.length), false],
    ['The rest', Words.REST_LABEL, true],
    ['30 days', Words.daysWords(30), false], ['Day 1 of 30', Words.dayOfWords(1, 30), false], ['Earlier day', Words.EARLIER_DAY, true], ['Later day', Words.LATER_DAY, true],
    ['The big takeaway', Words.TAKEAWAY_LABEL, true],
    ['More stops', Words.PAGER_LABEL, true], ['← Stop 0', Words.pagerBeforeWords('Stop 0'), false], ['Stop 2 →', Words.pagerAfterWords('Stop 2'), false],
  ];
  const leaf = code(WORDS);
  for (const [word, given, fixed] of said) {
    assert.ok(newWords.includes(word), `the README's New words table names "${word}"`);
    assert.equal(given, word, `the leaf gives "${word}"`);
    if (fixed) assert.equal(count(leaf, `'${word}'`), 1, `"${word}" is typed in the leaf once, whole`);
  } assert.ok(newWords.includes('Stop 1 of 10') && !('stopCountWords' in Words), 'difference 5: the README names "Stop 1 of 10"; the leaf gives the corner no count — the page reads stopWords, the number alone'); // TIMESTOP-01 (2026-12-05): the handoff's corner words, named
  // BLOG-FORMAT-01 (Alex, 2026-12-05) — the handoff's words the page no longer says, each named: the README's table still writes them (it stands as it landed), and the leaf gives what he ruled.
  //   difference 2: a sentence that names the cost line says it from its label. Until then these two stood in `said` above, given as the README writes them.
  for (const [handoff, given] of [['stay + motorbike + flight in', Words.fixedNoteWords(canggu)], ['Fixed bookings normalized over the 29-night stay; motorbike over its 27 rental days.', Words.shareNoteWords(canggu)]] as const) {
    assert.ok(newWords.includes(handoff), `the README's New words table names "${handoff}"`);
    assert.equal(given, lineNow(handoff), `the leaf gives it with the line's name read from its label: "${lineNow(handoff)}"`);
  }
  assert.deepEqual([Words.fixedNoteWords(canggu), Words.shareNoteWords(canggu)], ['stay + ground transport + flight in', 'Fixed bookings normalized over the 29-night stay; ground transport over its 27 rental days.']);
  assert.doesNotMatch(leaf, /[Mm]otorbike over|\+ motorbike|'motorbike'|"motorbike"/, 'and the leaf types the old name in no sentence');
  //   difference 3: "What was on" is cut — its three words and the copied Source ↗ left the leaf with it. Until then: the section's key stood in the list above, ['Source ↗', Words.SOURCE_WORD, true] in `said`, and assert.equal(Words.SOURCE_WORD, SOURCE_LINK, 'copied from SOURCE_LINK, and held equal').
  for (const cut of ['What was on', 'While I was there', 'What was on while I was there.', 'Source ↗']) {
    assert.ok(newWords.includes(cut), `the README's New words table names "${cut}"`);
    assert.ok(!leaf.includes(cut), `and the leaf holds "${cut}" no more`);
  }
  assert.deepEqual(Object.keys(Words.SECTION_WORDS), ['story', 'routine', 'favorites', 'costs', 'journal', 'learned'], 'six sections');
  //   difference 4: the four figures — the handoff's two labels the page no longer draws, and the two it draws in their place, each typed in the leaf once.
  for (const handoff of ['Duration', 'Motorbike / day']) {
    assert.ok(newWords.includes(handoff), `the README's New words table names "${handoff}"`);
    assert.ok(!leaf.includes(`'${handoff}'`), `and the leaf holds "${handoff}" no more`);
  }
  assert.deepEqual(Words.TILE_LABELS, { flight: 'Flight', stay: 'Stay / night', moto: 'Ground transport / day', fixed: 'Fixed bookings' }, 'the four figures\' labels');
  for (const label of ['Flight', 'Ground transport / day']) assert.equal(count(leaf, `'${label}'`), 1, `"${label}" is typed in the leaf once, whole`);
  assert.ok(!('SOURCE_WORD' in Words), 'no SOURCE_WORD');
  assert.equal(Words.shareNoteWords(figuresOf('danang-2026-08')), 'Fixed bookings normalized over the 29-night stay.', 'no motorbike clause where there is none');
  assert.equal(Words.splitBarWords(figuresOf('danang-2026-08')), 'A day from the fixed bookings: stay $33.82, flight in $6.07');
  assert.equal(Words.routineBarWords(routineTotals(day)), 'A day in 24 hours: activity 2 hours, meals 2 hours, focus 8 hours, entertainment 4 hours, sleep 8 hours');
  assert.deepEqual(TRIP_POST_ROUTINE_KINDS.map((k) => Words.routineKeyWords(k, 1)), ['Activity · 1h', 'Meals · 1h', 'Focus · 1h', 'Entertainment · 1h', 'Sleep · 1h']);
  assert.equal(Words.totalLabel(figuresOf('cebu-2026-11')), Words.TOTAL_IN_LOG_LABEL, 'a line not in his log: the total is what is in his log');
  assert.equal(Words.totalLabel(figuresOf('siargao-2026')), Words.TOTAL_LABEL);
  assert.equal(Words.fixedNoteWords(stopFigures({ start: '2027-03-04', end: '2027-03-13' }, { stopId: 'made-up-2027', stay: { kind: 'paid', name: 'Harbor Hostel', amountCents: 31250 }, moto: { kind: 'unknown' }, flightIn: { kind: 'unknown' } }, null)), `stay · ${ground}, flight in ${NOT_IN_LOG}`); // BLOG-FORMAT-01 (2026-12-05): the line's name from its label — `stay · motorbike, flight in …` until then // TIMESTOP-01 (2026-12-05): a made-up stop — a paid stay, two lines not in the log; Pererenan's figures until then
  assert.equal(Words.stayDetailWords(figuresOf('canggu-2026-07')), '29 nights');
  assert.equal(Words.motoDetailWords(figuresOf('canggu-2026-07'), motoDaysOf('canggu-2026-07')), '27 days · Jul 3–30, 2026');
  assert.equal(Words.motoDetailWords(figuresOf('siargao-2026'), motoDaysOf('siargao-2026')), null, 'no days on file: no line under the rental');
  assert.deepEqual([Words.twoDigits(1), Words.twoDigits(10), Words.calendarDayWords('2026-07-01'), Words.calendarDayWords('2026-07-30')], ['01', '10', '01', '30']);
  const tiles = Words.tileWords(figuresOf('danang-2026-08'), costs('danang-2026-08').flightIn); // BLOG-FORMAT-01 (2026-12-05): re-pointed — tileWords takes the figures and the flight's cost line; Words.tileWords(row('danang-2026-08'), figuresOf('danang-2026-08')) until then
  assert.deepEqual(tiles[2], { label: Words.TILE_LABELS.moto, value: { kind: 'words', text: NOT_APPLICABLE }, note: null }, 'a line he never had: n/a, and nothing under it');
});

test('T7 the JSX types none: no word in a run of JSX text, no word-bearing attribute typed as a literal, no new word in the view or its two pieces', () => {
  const WORDY = new Set(['aria-label', 'alt', 'title', 'placeholder']);
  const fixed = [
    Words.TABS_LABEL, ...Object.values(Words.TILE_LABELS), ...Object.values(Words.SECTION_WORDS).flatMap((s) => [s.tab, s.eyebrow, s.title]),
    Words.ROUTINE_INTRO, Words.FAVORITES_INTRO, Words.COSTS_INTRO_SHARED, Words.COSTS_INTRO, Words.JOURNAL_INTRO, ...Object.values(Words.ROUTINE_KIND_LABELS),
    Words.READ_THAT_DAY, Words.BREAKDOWN_LABEL, Words.TOTAL_LABEL, Words.TOTAL_IN_LOG_LABEL, Words.TOTAL_NOTE, Words.ALSO_IN_LOG, Words.SHARE_LABEL, Words.PER_DAY,
    Words.REST_LABEL, Words.EARLIER_DAY, Words.LATER_DAY, Words.TAKEAWAY_LABEL, Words.PAGER_LABEL, // BLOG-FORMAT-01 (2026-12-05): Words.SOURCE_WORD stood between the last two until the section that read it was cut
  ];
  assert.equal(new Set(fixed).size, fixed.length, 'each fixed new word once');
  for (const file of [VIEW, TABS, JOURNAL]) {
    const text = code(file);
    const tree = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const typed: string[] = [];
    const visit = (node: ts.Node): void => {
      if (ts.isJsxText(node) && !node.containsOnlyTriviaWhiteSpaces && /[A-Za-z]/.test(node.text)) typed.push(`text ${flat(node.text)}`);
      if (ts.isJsxAttribute(node) && WORDY.has(node.name.getText(tree)) && node.initializer !== undefined && ts.isStringLiteral(node.initializer)) typed.push(`${node.name.getText(tree)}="${node.initializer.text}"`);
      if (ts.isJsxExpression(node) && node.expression !== undefined && (ts.isStringLiteral(node.expression) || ts.isNoSubstitutionTemplateLiteral(node.expression)) && /[A-Za-z]/.test(node.expression.text) && (ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent))) typed.push(`child ${node.expression.text}`);
      ts.forEachChild(node, visit);
    };
    visit(tree);
    assert.deepEqual(typed, [], `${file}: no word typed in its JSX`);
    for (const word of fixed) assert.ok(![`'${word}'`, `"${word}"`, `\`${word}\``].some((q) => text.includes(q)), `${file}: "${word}" is the leaf's, not typed here`);
  }
});

// ── T8 · THE DATA ────────────────────────────────────────────────────────────

const refusesPost = (post: unknown, words: string): void => {
  const v = tripPostsLaw({ throwOnFail: false, posts: [post as TripPost] });
  assert.ok(v.some((line) => line.startsWith('lisbon-2026: ') && line.includes(words)), `expected a violation naming lisbon-2026 and "${words}", got [${v.join(' | ')}]`);
};
const withRoutine = (patch: Record<string, unknown>): unknown => ({ ...LISBON, routine: { ...LISBON.routine, ...patch } });
const withFeature = (patch: Record<string, unknown>): unknown => ({ ...LISBON, feature: { ...LISBON.feature, ...patch } });
const refusesDays = (motoDays: Record<string, unknown>, words: string): void => {
  const v = tripCostsLaw({ throwOnFail: false, rows: TRIP_COSTS, motoDays: motoDays as Record<string, TripMotoDays> });
  assert.ok(v.some((line) => line.includes(words)), `expected a violation naming "${words}", got [${v.join(' | ')}]`);
};

test('T8 a rental\'s days: TRIP_MOTO_DAYS holds Canggu\'s, Jul 3 to Jul 30; the row shape does not change; every refusal by name over injected tables', () => {
  assert.deepEqual(TRIP_MOTO_DAYS, { 'canggu-2026-07': { from: '2026-07-03', to: '2026-07-30' } });
  assert.deepEqual([...TRIP_COST_FIELDS], ['stopId', 'stay', 'moto', 'flightIn'], 'the row shape does not change');
  assert.deepEqual(motoDaysOf('canggu-2026-07'), { from: '2026-07-03', to: '2026-07-30' });
  assert.equal(motoDaysOf('phuket-2026-10'), null, 'Phuket\'s days are his to give');
  assert.equal(motoDaysOf('siargao-2026'), null, 'Siargao\'s too');
  assert.deepEqual(tripCostsLaw({ throwOnFail: false }), [], 'the live table passes');
  assert.deepEqual(tripCostsLaw({ throwOnFail: false, rows: TRIP_COSTS, motoDays: TRIP_MOTO_DAYS }), []);
  refusesDays({ 'lisbon-2026': { from: '2026-09-01', to: '2026-09-05' } }, "lisbon-2026: TRIP_MOTO_DAYS holds a rental's days for a stop that is no row's stop");
  refusesDays({ 'danang-2026-08': { from: '2026-08-01', to: '2026-08-05' } }, "danang-2026-08: TRIP_MOTO_DAYS holds a rental's days, but the row's motorbike is none — only a paid motorbike has days");
  refusesDays({ 'cebu-2026-11': { from: '2026-11-14', to: '2026-11-19' } }, "the row's motorbike is unknown");
  refusesDays({ 'canggu-2026-07': { from: '2026-07-03', to: '2026-07-30', by: 'Nyoman' } }, "canggu-2026-07: TRIP_MOTO_DAYS keys are [from, to, by] — a rental's days are exactly from, to");
  refusesDays({ 'canggu-2026-07': { from: '2026-07-03' } }, 'keys are [from]');
  refusesDays({ 'canggu-2026-07': null }, 'keys are [null]');
  refusesDays({ 'canggu-2026-07': { from: '2026-7-03', to: '2026-07-30' } }, 'canggu-2026-07: TRIP_MOTO_DAYS from "2026-7-03" is not YYYY-MM-DD');
  refusesDays({ 'canggu-2026-07': { from: '2026-07-03', to: 'Jul 30' } }, 'to "Jul 30" is not YYYY-MM-DD');
  refusesDays({ 'canggu-2026-07': { from: '2026-07-30', to: '2026-07-03' } }, 'canggu-2026-07: TRIP_MOTO_DAYS from 2026-07-30 is not before its to 2026-07-03');
  refusesDays({ 'canggu-2026-07': { from: '2026-07-03', to: '2026-07-03' } }, 'from 2026-07-03 is not before its to 2026-07-03');
  assert.throws(() => tripCostsLaw({ motoDays: { 'lisbon-2026': { from: '2026-09-01', to: '2026-09-05' } } }), /TRIP COSTS LAW failed/, 'thrown by default');
});

test('T8 a post\'s day and its favorite: twelve fields; Canggu\'s as the README gives them; the takeaway is no field; every refusal by name over injected posts', () => {
  assert.deepEqual([...TRIP_POST_FIELDS], ['stopId', 'title', 'dek', 'short', 'lessons', 'costs', 'costNote', 'weeks', 'picks', 'writtenOn', 'routine', 'feature']);
  assert.ok(!(TRIP_POST_FIELDS as readonly string[]).includes('takeaway'), 'the takeaway is the first lesson\'s lead, by rule');
  const canggu = postOf('canggu-2026-07') ?? assert.fail('Canggu is written up');
  assert.deepEqual(canggu.routine, {
    blocks: [{ kind: 'activity', hours: 2 }, { kind: 'meals', hours: 1 }, { kind: 'focus', hours: 8 }, { kind: 'meals', hours: 1 }, { kind: 'entertainment', hours: 4 }, { kind: 'sleep', hours: 8 }],
    cards: [
      { label: 'The focus', title: 'Planning ahead', text: 'A system to plan ahead, so I wake up every day knowing what I’m going to do and what it’s going to cost, and never have to figure out a plan on the spot, which stresses me out.' },
      { label: 'The life', title: 'The authentic side', text: 'Exercising and doing things I enjoy, like surfing and hiking. Eating healthy and trying the local food. Seeing the sunsets. Meeting locals, getting to know them and making new lifelong friends. Getting to experience the authentic side of where I’m visiting, not just the touristy side.' },
    ],
  }, 'his day as approved, with focus for work (README, Data)');
  const uluwatu = row('uluwatu-2026-11').image ?? assert.fail('Uluwatu has its photo');
  assert.deepEqual(canggu.feature, { short: 'Best day', day: '2026-07-05', line: 'I’m already planning a trip back just for Uluwatu.', image: { src: '/was-here/uluwatu-2026-11.jpg', alt: uluwatu.alt, credit: uluwatu.credit } }, 'his favorite, with that photo\'s own alt and credit');
  const favorite = canggu.feature ?? assert.fail('Canggu has its favorite');
  const fifth = canggu.weeks.flatMap((w) => w.days).find((d) => d.date === '2026-07-05') ?? assert.fail('Canggu has Jul 5');
  assert.ok(fifth.story.includes(favorite.line), 'his words, letter for letter, from that day');
  assert.deepEqual(tripPostsLaw({ throwOnFail: false }), [], 'the live post passes');
  assert.deepEqual(tripPostsLaw({ throwOnFail: false, posts: [LISBON] }), [], 'the fixture passes');
  assert.deepEqual(tripPostsLaw({ throwOnFail: false, posts: [{ ...LISBON, routine: null, feature: null }] }), [], 'each may be none');
  refusesPost({ ...LISBON, extra: 1 }, 'a post carries exactly the twelve ruled fields');
  // the day
  refusesPost(withRoutine({ extra: 1 }), 'routine keys are not exactly blocks, cards');
  refusesPost({ ...LISBON, routine: 'focus' }, 'routine keys are not exactly blocks, cards');
  refusesPost(withRoutine({ blocks: [] }), 'routine has no blocks');
  refusesPost(withRoutine({ blocks: [{ kind: 'focus', hours: 8, why: 'x' }, { kind: 'sleep', hours: 16 }] }), 'routine.blocks[0] keys are not exactly kind, hours');
  refusesPost(withRoutine({ blocks: [{ kind: 'work', hours: 8 }, { kind: 'sleep', hours: 16 }] }), 'routine.blocks[0] kind "work" is not activity | meals | focus | entertainment | sleep');
  for (const bad of [0, -2, 1.5, '8', null]) refusesPost(withRoutine({ blocks: [{ kind: 'focus', hours: bad }, { kind: 'sleep', hours: 16 }] }), `routine.blocks[0] hours ${JSON.stringify(bad)} is not a positive whole number`);
  refusesPost(withRoutine({ blocks: [{ kind: 'focus', hours: 8 }, { kind: 'sleep', hours: 15 }] }), 'routine hours come to 23, not 24');
  refusesPost(withRoutine({ blocks: [{ kind: 'focus', hours: 8 }, { kind: 'sleep', hours: 17 }] }), 'routine hours come to 25, not 24');
  refusesPost(withRoutine({ cards: [] }), 'routine has no cards');
  refusesPost(withRoutine({ cards: [{ label: 'The focus', title: 'Writing' }] }), 'routine.cards[0] keys are not exactly label, title, text');
  for (const field of ['label', 'title', 'text']) refusesPost(withRoutine({ cards: [{ label: 'The focus', title: 'Writing', text: 'Eight hours.', [field]: ' ' }] }), `routine.cards[0] has an empty ${field}`);
  // the favorite
  refusesPost(withFeature({ extra: 1 }), 'feature keys are not exactly short, day, line, image');
  refusesPost({ ...LISBON, feature: 'Best day' }, 'feature keys are not exactly short, day, line, image');
  refusesPost(withFeature({ short: 'Best night' }), 'feature short "Best night" is no line of the short version');
  refusesPost(withFeature({ short: 'the tram' }), 'feature short "the tram" is no line of the short version');
  refusesPost(withFeature({ day: '2026-09-02' }), 'feature day "2026-09-02" is no day of the post');
  refusesPost(withFeature({ day: 'Sep 1' }), 'feature day "Sep 1" is no day of the post');
  refusesPost(withFeature({ line: 'The tram up the hill was the best ride of my trip.' }), 'feature line is not found in the story of 2026-09-01, letter for letter');
  refusesPost(withFeature({ line: 'the tram up the hill was the best ride of the trip.' }), 'feature line is not found in the story of 2026-09-01, letter for letter');
  refusesPost(withFeature({ line: '' }), 'feature line is not found in the story of 2026-09-01, letter for letter');
  refusesPost(withFeature({ day: '2026-09-08' }), 'feature line is not found in the story of 2026-09-08, letter for letter');
  refusesPost(withFeature({ image: { src: '/was-here/canggu-2026-07.jpg', alt: 'A photo.' } }), 'feature image keys are not exactly src, alt, credit');
  for (const field of ['src', 'alt', 'credit']) refusesPost(withFeature({ image: { src: '/was-here/canggu-2026-07.jpg', alt: 'A photo.', credit: 'Photo: Alex Stuart', [field]: '' } }), `feature image has an empty ${field}`);
  assert.throws(() => tripPostsLaw({ posts: [withFeature({ day: '2026-09-02' }) as TripPost] }), /TRIP POSTS LAW failed/, 'thrown by default');
  for (const file of [COSTS, POSTS]) assert.doesNotMatch(code(file), /\bimport\b|\brequire\(/, `${file} still imports nothing`);
});

test('T8 the build law: two clauses on the trip post law\'s line, each refused by name and ending (TRIPPOST-02), the verdict naming both; its import edited in place; the file keeps its 11,254 lines; the seeds on file, each expecting its clause\'s own words', () => {
  const law = code(LAW);
  assert.equal(count(law, '\n'), 11254, 'the file keeps its lines: tests read them by number');
  const lines = law.split('\n');
  const at = lines.findIndex((l) => l.includes('violations.push(...tripPostsLaw({ throwOnFail: false }), ...tripCostsLaw({ throwOnFail: false }));'));
  assert.equal(at, 732, 'the trip post law is line 733');
  const line = lines[at];
  assert.ok(lines[161].startsWith("import { WAS_HERE, wasHereLaw } from '../src/lib/wasHere';"), 'line 162 opens as it did');
  assert.ok(lines[161].includes("import { TRIP_COSTS, TRIP_MOTO_DAYS, tripCostsLaw } from '../src/lib/tripCosts';") && lines[161].includes("import { WAS_HERE_IMAGE_SRC } from '../src/lib/wasHere';"), 'its import, edited in place');
  // (1) each post's favorite photo, held to the stop photos' law
  for (const words of [
    "if (!WAS_HERE_IMAGE_SRC.test(photoSrc)) violations.push(`trip posts: ${post.stopId}'s favorite photo ${photoSrc} is not /was-here/<slug>.jpg or .webp (TRIPPOST-02)`);",
    "else if (!existsSync(photo)) violations.push(`trip posts: ${post.stopId}'s favorite photo ${photoSrc} does not exist under public/ (TRIPPOST-02)`);",
    "if (statSync(photo).size > 400 * 1024) violations.push(`trip posts: ${post.stopId}'s favorite photo ${photoSrc} is ${statSync(photo).size} bytes — at most 400 KB (TRIPPOST-02)`);",
    "for (const why of photoShapeViolations(post.stopId, photoSrc, photoBytes(photo))) violations.push(`trip posts: ${post.stopId}'s favorite photo — ${why} (TRIPPOST-02)`);",
  ]) assert.ok(line.includes(words), `the law line holds: ${words.slice(0, 70)}…`);
  // (2) each rental's days inside its stop's stay
  for (const words of [
    "for (const [stopId, days] of Object.entries(TRIP_MOTO_DAYS)) { const stay = WAS_HERE.find((r) => r.id === stopId);",
    "if (stay === undefined) { violations.push(`trip costs: ${stopId}'s rental days name no WAS_HERE stop (TRIPPOST-02)`); continue; }",
    "if (days.from < stay.start) violations.push(`trip costs: ${stopId}'s rental starts ${days.from}, before its stay's start ${stay.start} (TRIPPOST-02)`);",
    "if (stay.end !== null && days.to > stay.end) violations.push(`trip costs: ${stopId}'s rental ends ${days.to}, after its stay's end ${stay.end} (TRIPPOST-02)`);",
  ]) assert.ok(line.includes(words), `the law line holds: ${words.slice(0, 70)}…`);
  assert.ok(line.includes('favorite photo(s), each /was-here/<slug>.jpg or .webp on disk at no more than 400 KB and within 1% of 3 : 2 by its own header;') && line.includes("rental(s) with its days, each inside its stop's stay;"), 'the verdict names both');
  // the seeds: each find once in its file, each expect its clause's own words
  assert.equal(TRIPPOST_SEEDS.length, 2);
  const [photoSeed, daysSeed] = TRIPPOST_SEEDS;
  for (const seed of TRIPPOST_SEEDS) assert.equal(count(whole(seed.file), seed.find), 1, `${seed.name}: its find stands once in ${seed.file}`);
  assert.equal(photoSeed.file, POSTS);
  assert.ok(photoSeed.expect.startsWith("trip posts: canggu-2026-07's favorite photo /was-here/") && photoSeed.expect.endsWith(' does not exist under public/ (TRIPPOST-02)'), 'the photo seed expects clause (1)\'s words');
  const absent = /\/was-here\/[a-z0-9-]+\.jpg/.exec(photoSeed.replace)?.[0] ?? assert.fail('the photo seed names a path');
  assert.ok(photoSeed.expect.includes(absent) && !readdirSync(resolve(ROOT, 'public/was-here')).includes(absent.slice('/was-here/'.length)), 'a path the law accepts, of a file that is not on disk');
  assert.equal(daysSeed.file, COSTS);
  assert.equal(daysSeed.expect, "trip costs: canggu-2026-07's rental ends 2026-07-31, after its stay's end 2026-07-30 (TRIPPOST-02)", 'the days seed expects clause (2)\'s words');
  assert.equal(row('canggu-2026-07').end, '2026-07-30', 'a day after Canggu\'s stay');
  assert.ok(whole(SEEDS_FILE).includes("import type { Seed } from '../prove';"), 'in tripcards03.seeds.ts\'s form');
});

// ── T9 · THE TABS AND THE JOURNAL AT WORK ────────────────────────────────────

test('T9 the tabs\' and the journal\'s pure functions: which tab is lit, by the sections\' tops; which week holds a day; whether an arrow is at its end', () => {
  assert.equal(READING_LINE, 160, 'a line 160px under the window\'s top');
  assert.equal(litTab([], READING_LINE), 0);
  assert.equal(litTab([400, 900, 1600], READING_LINE), 0, 'until the second section reaches the line, the first');
  assert.equal(litTab([-300, 161, 900], READING_LINE), 0, 'a top a pixel under the line has not reached it');
  assert.equal(litTab([-300, 160, 900], READING_LINE), 1, 'a top on the line has');
  assert.equal(litTab([-2000, -900, -10, 80, 700], READING_LINE), 3, 'the last section that has reached it');
  assert.equal(litTab([-2000, -900, -10, 80, 120], READING_LINE), 4, 'the last section, once its top is up');
  const starts = [0, 7, 14, 21];
  assert.deepEqual([0, 6, 7, 13, 14, 20, 21, 29].map((d) => weekOfDay(starts, d)), [0, 0, 1, 1, 2, 2, 3, 3], 'Canggu\'s four weeks of 7, 7, 7 and 9');
  assert.equal(weekOfDay([0], 0), 0, 'a post of one week');
  assert.deepEqual(arrowEnds(0, 30), { earlier: true, later: false }, 'the first day: the earlier arrow at its end');
  assert.deepEqual(arrowEnds(29, 30), { earlier: false, later: true }, 'the last day: the later arrow at its end');
  assert.deepEqual(arrowEnds(12, 30), { earlier: false, later: false });
  assert.deepEqual(arrowEnds(0, 1), { earlier: true, later: true }, 'a post of one day: both');
});

test('T9 the two client files: use client; their state React state alone — nothing stored, nothing written to the address, no clock; no leaf imported as a value. The view a server component that mounts them; the page hands it its three new props; the old grammar and its eight words gone (PASTLIVE-01 (2026-12-08): the page mounts the typed view no more — the view is kept, drawn by no page)', () => {
  for (const file of [TABS, JOURNAL]) {
    const text = code(file);
    assert.match(text, /^\s*'use client';/, `${file}: a client module`);
    assert.doesNotMatch(text, /localStorage|sessionStorage|indexedDB|document\.cookie|history\.(?:push|replace)State|location\.(?:hash|href|search)\s*=|location\.(?:assign|replace)\(/, `${file}: nothing stored, nothing written to the address`);
    assert.doesNotMatch(text, /toLocale|new Date\(|Date\.now|Intl\.|performance\.now|setTimeout|setInterval/, `${file}: no clock`);
    const tree = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const imports = tree.statements.filter(ts.isImportDeclaration);
    assert.ok(imports.length > 0, `${file}: its imports were read`);
    for (const node of imports) {
      const from = (node.moduleSpecifier as ts.StringLiteral).text;
      if (from === 'react') continue;
      const clause = node.importClause;
      const typeOnly = clause !== undefined && (clause.isTypeOnly || (clause.name === undefined && clause.namedBindings !== undefined && ts.isNamedImports(clause.namedBindings) && clause.namedBindings.elements.every((e) => e.isTypeOnly)));
      assert.ok(typeOnly, `${file}: ${from} is imported for its types only`);
    }
  }
  assert.match(code(JOURNAL), /^import type \{ CalendarSeat \} from '@\/lib\/tripFigures';$/m, 'the journal reads the calendar\'s seat type, and nothing of the leaf');
  const view = code(VIEW);
  assert.doesNotMatch(view, /'use client'|useState|useEffect|useRef/, 'the view is a server component, with no state of its own');
  assert.match(view, /^import TripPostTabs from '\.\/TripPostTabs';$/m);
  assert.match(view, /^import TripPostJournal, \{ type JournalDay, type JournalWeek \} from '\.\/TripPostJournal';$/m);
  assert.doesNotMatch(view, /toLocale|new Date\(|Date\.now|Intl\./, 'no clock, no locale');
  assert.equal(count(comments(VIEW), 'eslint-disable-next-line @next/next/no-img-element'), 2, 'the two <img>, each with the one-line disable');
  // ruling n: the grammar and its eight words left with their last reader; six words stay, and the two href lines, letter for letter
  assert.doesNotMatch(view, /const POST = \{|SHORT_VERSION|DIFFERENTLY|WHAT_IT_COST|DAY_BY_DAY|WHAT_WAS_ON_THERE|MY_PICKS|OPEN_WORD|CLOSE_WORD/);
  for (const gone of ['SHORT_VERSION', 'DIFFERENTLY', 'WHAT_IT_COST', 'DAY_BY_DAY', 'WHAT_WAS_ON_THERE', 'MY_PICKS', 'OPEN_WORD', 'CLOSE_WORD']) assert.ok(!(gone in View), `${gone} is gone`);
  assert.deepEqual([View.POST_BACK, View.POST_BACK_HREF, View.DID, View.LEARNED, View.BOOK_BUTTON, View.BOOK_HREF], ['← Back to my trip', '/#my-trip', 'DID', 'LEARNED', 'Book the stay and the flight', '/#demo']);
  assert.ok(view.includes('export const POST_BACK_HREF = `/#${MY_TRIP_ANCHOR}`;') && view.includes('export const BOOK_HREF = `/#${DEMO_ANCHOR}`;'), 'the two href lines, letter for letter');
  const page = code(PAGE);
  assert.ok(!page.includes('<TripPostView') && !page.includes('motoDays={motoDaysOf(id)} around={stopsAround(WAS_HERE, id)}'), 'the page mounts no typed view, and resolves none of its props — every id is the read\'s, drawn by LiveStopView'); // PASTLIVE-01 (2026-12-08): one kind of trip page; page.includes('motoDays={motoDaysOf(id)} around={stopsAround(WAS_HERE, id)}'), 'the two props, each resolved by the page', until then // TIMESTOP-01 (2026-12-05): the count left — the corner says its number alone; three props until then
  assert.doesNotMatch(page, /'use client'/, 'the page stays a server component');
  assert.equal(count(page, '<LandingHeader />'), 1, 'its top bar, as it was');
  assert.equal(count(page, '<LandingFooter live={live.footer} />'), 1, 'its footer, handed the cards of the read the page already made'); // FOOTER-03 (2026-12-09): '<LandingFooter />', 'its footer, as it was', until then
});

// ── T10 · HIS WORDS ──────────────────────────────────────────────────────────

test('T10 Alex\'s two messages, quoted exact wherever a file this brief touches quotes them', () => {
  const files = [README, REFERENCE, FIGURES, WORDS, COSTS, POSTS, LAW, SEEDS_FILE, GLOBALS, VIEW, TABS, JOURNAL, PAGE, 'src/lib/__tests__/homeAbout01.test.ts', 'src/lib/__tests__/tripPost01.test.ts', 'src/lib/__tests__/tripCards03.test.ts', 'src/lib/__tests__/tripPost02.test.ts'];
  let quoted = 0;
  for (const file of files) {
    const text = whole(file).replace(/\n \* /g, ' ');
    for (const message of [HIS_BRIEF, HIS_YES]) {
      const opening = message.slice(0, 26);
      for (let at = text.indexOf(opening); at > -1; at = text.indexOf(opening, at + 1)) {
        assert.equal(text.slice(at, at + message.length), message, `${file}: his words, exact`);
        quoted += 1;
      }
    }
  }
  assert.ok(quoted >= 6, 'the README, the port\'s header and this file quote both');
});
