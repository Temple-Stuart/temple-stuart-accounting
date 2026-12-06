/**
 * FOCUS-01 (Alex, 2026-12-06) — a live stop's page gathers what got done and how it went: two cards under its day.
 *
 * THE WORDS (src/lib/liveStopWords.ts liveSaidCards): The focus from each day row's what and The life from each day row's notes, focus
 * first — in day order, and within a day in the order the page draws its rows; day rows alone, so a cost row's notes and what are never
 * gathered. An entry's line is dayLabel, JOIN, the row's when-line, and JOIN and its vendor when it has one; its text is the string
 * exactly as the row holds it. A card with no entry is left out. The labels (LIVE_FOCUS_LABEL, LIVE_LIFE_LABEL), how many a card shows
 * before its fold (LIVE_SAID_SHOWN) and the fold's words (liveSaidMoreWords) are each typed once.
 * THE VIEW (src/components/trip/LiveStopView.tsx): one card each, in the routine section's stack, after the bar's card; the first
 * LIVE_SAID_SHOWN entries, then the rest inside a details whose summary counts them all; each entry's line a link that carries
 * data-live-pick, which the days answer (LiveStopJournal.tsx); its text a text child, never HTML.
 * THE LOOK (src/app/globals.css): five rules after the share row's spent line's, each beginning at the page's own root class; the live
 * block's header names them.
 *
 * Driven through the shared fixture (liveStopFixture.ts) — the sheet the Time sheet's own answer function builds over a stand-in client —
 * and the view rendered with renderToStaticMarkup; sources read with comments stripped (TEST-TRUTH-01). No database, no request, no
 * clock. Made-up everything: places, vendors, lines, 2027 days and amounts.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments } from '../sourceText';
import type { LiveStop, LiveStopRow, LiveStopsAnswer } from '../liveStops';
import { JOIN } from '../tripPostPageWords';
import { dayLabel } from '../tripPostWords';
import { LIVE_FOCUS_LABEL, LIVE_LIFE_LABEL, LIVE_SAID_SHOWN, liveRowWhenWords, liveSaidCards, liveSaidMoreWords, liveStopsAround } from '../liveStopWords';
import LiveStopView, { LIVE_SECTION_IDS } from '@/components/trip/LiveStopView';
import { FLIGHT, FROM, STAY, THREE_DAYS, TRIP, TYPED, dayPlans, liveOf, onlyStop, type Plan } from './liveStopFixture';

Object.assign(globalThis, { React });

const WORDS = 'src/lib/liveStopWords.ts';
const VIEW = 'src/components/trip/LiveStopView.tsx';
const JOURNAL = 'src/components/trip/LiveStopJournal.tsx';
const GLOBALS = 'src/app/globals.css';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
/** Every .ts and .tsx file under src, tests aside. */
const srcFiles = (dir = 'src'): string[] => readdirSync(join(process.cwd(), dir)).flatMap((name) => {
  const path = `${dir}/${name}`;
  return statSync(join(process.cwd(), path)).isDirectory() ? (name === '__tests__' ? [] : srcFiles(path)) : /\.tsx?$/.test(name) ? [path] : [];
});

// ── THE MADE-UP STOP: Port Lark from 2027-03-04, read on 2027-03-07 ──────────────────────────────────────────────────────────────────

const D1 = FROM;
const D2 = '2027-03-05';
const D3 = '2027-03-06';
const READ_ON = '2027-03-07';
/** The flight in and the stay — cost rows — each with a record that holds notes and a what: none of it may reach a card. */
const COST_SAID = ['zzair-notes the wing seat rattled', 'zzair-what drafted the week', 'zzbunk-notes thin walls', 'zzbunk-what fixed the router'];
const AIR: Plan = { ...FLIGHT, record: { outcome: 'done', cents: 43150, notes: COST_SAID[0], what: COST_SAID[1] } };
const BUNK: Plan = { ...STAY, record: { outcome: 'done', cents: 36000, notes: COST_SAID[2], what: COST_SAID[3] } };
const dayRow = (id: string, kind: string, day: string, start: string, minutes: number, record: NonNullable<Plan['record']>, vendor?: string): Plan => ({ id, kind, account: '9960', day, start, minutes, dollars: 5, ...(vendor === undefined ? {} : { vendor: { name: vendor } }), record });
/** Day rows, listed out of the page's order on purpose: the cards follow the page, not this list. */
const SWIM = dayRow('swim', 'Sea Swim', D2, '07:00', 60, { outcome: 'done', what: 'mapped the cove', notes: 'cold but clear' }, 'Reef Steps');
const WALK = dayRow('walk', 'Cliff Walk', D1, '09:00', 90, { outcome: 'done', what: 'sketched the  pier' }); // two spaces: as typed
const TEA = dayRow('tea', 'Tea', D1, '15:00', 30, { outcome: 'done', notes: '<b>bold</b> mint & R&amp;D' }, 'Harbor Tea');
const READ = dayRow('read', 'Reading', D2, '20:00', 60, { outcome: 'done', what: 'read two chapters' });
const MARKET = dayRow('market', 'Market', D2, '11:00', 60, { outcome: 'skipped', note: 'closed for the tide', notes: 'try again on Friday' }, 'Salt Market');
const FERRY = dayRow('ferry', 'Ferry App', D3, '10:00', 120, { outcome: 'done', what: 'fixed the ferry app' });
const NAP = dayRow('nap', 'Nap', D3, '14:00', 60, { outcome: 'done' }); // a record with neither
const SAID = liveOf([AIR, BUNK, SWIM, WALK, TEA, READ, MARKET, FERRY, NAP], READ_ON);
/** No notes and no what on any row. */
const NONE = liveOf(TRIP);
/** Only the cost rows hold notes and a what. */
const COST_ONLY = liveOf([AIR, BUNK, ...THREE_DAYS.flatMap(dayPlans)], READ_ON);
/** Only notes typed — and only a what. */
const NOTES_ONLY = liveOf([STAY, TEA], READ_ON);
const WHAT_ONLY = liveOf([STAY, WALK], READ_ON);

const pageOf = (answer: LiveStopsAnswer): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null }));
/** The element that opens at `at`, whole: its tag counted open and shut to its own close. */
const elementAt = (html: string, at: number, tag: string): string => {
  let depth = 0;
  const re = new RegExp(`<${tag}[\\s>]|</${tag}>`, 'g');
  re.lastIndex = at;
  for (let m = re.exec(html); m !== null; m = re.exec(html)) {
    depth += m[0].startsWith('</') ? -1 : 1;
    if (depth === 0) return html.slice(at, m.index + m[0].length);
  }
  return assert.fail(`<${tag}> at ${at} is never shut`);
};
const cardOf = (page: string, key: 'focus' | 'life'): string => {
  const at = page.indexOf(`<div class="ts-post-card" data-live-said-card="${key}">`);
  assert.ok(at > 0, `the ${key} card`);
  return elementAt(page, at, 'div');
};
/** An entry as the view draws it — its text written as React writes a text child. */
const esc = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const entryHtml = (day: string, when: string, text: string): string => `<div class="ts-live-said-entry"><a href="#live-journal" data-live-pick="${day}" class="ts-live-said-entry__when">${when}</a><p class="ts-post-card__text ts-live-said-entry__text">${esc(text)}</p></div>`;

// ── F · THE WORDS ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('F1 The focus gathers each day row’s what and The life each day row’s notes, focus first — in day order, and within a day in the order the page draws its rows', async () => {
  const stop = onlyStop(await SAID);
  const cards = liveSaidCards(stop);
  assert.deepEqual(cards.map((card) => [card.key, card.label]), [['focus', LIVE_FOCUS_LABEL], ['life', LIVE_LIFE_LABEL]]);
  assert.deepEqual([LIVE_FOCUS_LABEL, LIVE_LIFE_LABEL], ['The focus', 'The life']);
  assert.deepEqual(cards[0].entries.map((entry) => [entry.day, entry.text]), [[D1, 'sketched the  pier'], [D2, 'mapped the cove'], [D2, 'read two chapters'], [D3, 'fixed the ferry app']], 'the focus: each what, by day, then by the page’s order within a day');
  assert.deepEqual(cards[1].entries.map((entry) => [entry.day, entry.text]), [[D1, '<b>bold</b> mint & R&amp;D'], [D2, 'cold but clear'], [D2, 'try again on Friday']], 'the life: each notes — a skipped record’s too');
  // the page's own order: the day cards' rows, day by day
  const said = (pick: (row: LiveStopRow) => string | null) => stop.days.flatMap((day) => day.rows.filter((row) => pick(row) !== null).map((row) => [day.date, pick(row)]));
  assert.deepEqual(cards[0].entries.map((entry) => [entry.day, entry.text]), said((row) => row.what));
  assert.deepEqual(cards[1].entries.map((entry) => [entry.day, entry.text]), said((row) => row.notes));
  assert.deepEqual(stop.days.find((day) => day.date === D2)?.rows.map((row) => row.kind), ['Sea Swim', 'Market', 'Reading'], 'the second day as the page draws it: by the clock, not by the order the rows were made');
  assert.deepEqual(liveSaidCards({ days: stop.days }), cards, 'it reads the days and nothing else of the stop');
});

test('F2 day rows alone: a cost row whose record holds notes and a what gives no entry — on a stop where only the cost rows hold them, no card at all', async () => {
  const stop = onlyStop(await SAID);
  assert.deepEqual(stop.costs.filter((cost) => cost.row.notes !== null || cost.row.what !== null).map((cost) => [cost.role, cost.row.notes, cost.row.what]).sort(), [['flight', COST_SAID[0], COST_SAID[1]], ['stay', COST_SAID[2], COST_SAID[3]]], 'the cost rows hold them');
  const texts = liveSaidCards(stop).flatMap((card) => card.entries.map((entry) => entry.text));
  for (const said of COST_SAID) assert.ok(!texts.includes(said), `${said}: no entry`);
  const costOnly = onlyStop(await COST_ONLY);
  assert.ok(costOnly.costs.some((cost) => cost.row.notes !== null), 'a cost row there holds notes');
  assert.deepEqual(liveSaidCards(costOnly), [], 'no card');
  assert.equal(count(pageOf(await COST_ONLY), 'data-live-said-card'), 0, 'and none drawn');
});

test('F3 an entry: its day is the date its link opens; its line is the day, JOIN, the row’s when-line, and JOIN and the vendor when it has one; its text is the string exactly as the row holds it', async () => {
  const stop = onlyStop(await SAID);
  const [focus, life] = liveSaidCards(stop);
  assert.equal(focus.entries[0].when, 'Thu Mar 4 · Cliff Walk · 9–10:30am', 'no vendor: the day and the when-line');
  assert.equal(focus.entries[1].when, 'Fri Mar 5 · Sea Swim · 7–8am · Reef Steps', 'with a vendor: and the vendor');
  assert.equal(life.entries[2].when, 'Fri Mar 5 · closed for the tide · 11am–12pm · Salt Market', 'the when-line is the day card’s own, whatever it reads');
  for (const day of stop.days) for (const row of day.rows) {
    const line = [dayLabel(day.date), liveRowWhenWords(row), ...(row.vendor === null ? [] : [row.vendor])].join(JOIN);
    for (const [card, text] of [[focus, row.what], [life, row.notes]] as const) {
      if (text === null) continue;
      assert.equal(card.entries.filter((entry) => entry.day === day.date && entry.when === line && entry.text === text).length, 1, `${card.key}: ${line}`);
    }
  }
  assert.equal(focus.entries[0].text, 'sketched the  pier', 'two spaces kept');
  assert.equal(life.entries[0].text, '<b>bold</b> mint & R&amp;D', 'markup-like text kept as text');
  assert.deepEqual(Object.keys(focus.entries[0]), ['day', 'when', 'text']);
  assert.deepEqual(Object.keys(focus), ['key', 'label', 'entries']);
});

test('F4 no card when nothing is typed; one card when only one side is', async () => {
  assert.deepEqual(liveSaidCards(onlyStop(await NONE)), []);
  assert.equal(count(pageOf(await NONE), 'data-live-said-card'), 0);
  assert.deepEqual(liveSaidCards(onlyStop(await NOTES_ONLY)).map((card) => [card.key, card.entries.length]), [['life', 1]], 'only notes: The life alone');
  assert.deepEqual(liveSaidCards(onlyStop(await WHAT_ONLY)).map((card) => [card.key, card.entries.length]), [['focus', 1]], 'only a what: The focus alone');
  assert.deepEqual([...pageOf(await NOTES_ONLY).matchAll(/data-live-said-card="(\w+)"/g)].map((m) => m[1]), ['life']);
  assert.deepEqual([...pageOf(await WHAT_ONLY).matchAll(/data-live-said-card="(\w+)"/g)].map((m) => m[1]), ['focus']);
});

// ── P · THE DRAWN PAGE ────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('P1 the two cards stand inside the routine section, in its stack, after the bar’s card — focus before life — and nowhere else', async () => {
  const page = pageOf(await SAID);
  const at = page.indexOf(`<section id="${LIVE_SECTION_IDS.routine}"`);
  assert.ok(at > 0, 'the routine section');
  const routine = elementAt(page, at, 'section');
  const stack = elementAt(routine, routine.indexOf('<div class="ts-post-stack">'), 'div');
  const bar = elementAt(stack, stack.indexOf('<div class="ts-post-card">'), 'div');
  assert.ok(bar.includes('<div class="ts-post-bar"'), 'the bar’s card comes first');
  assert.equal(stack, `<div class="ts-post-stack">${bar}${cardOf(page, 'focus')}${cardOf(page, 'life')}</div>`, 'then the focus, then the life — and nothing else in the stack');
  assert.ok(routine.endsWith(`${stack}</section>`), 'the stack ends the section');
  assert.equal(count(page, 'data-live-said-card='), 2, 'the two, once each');
});

test('P2 each card shows LIVE_SAID_SHOWN entries before its fold and the rest inside a details whose summary is “Show all N”; a card of three or fewer has no details', async () => {
  const page = pageOf(await SAID);
  assert.equal(LIVE_SAID_SHOWN, 3);
  assert.equal(liveSaidMoreWords(4), 'Show all 4');
  assert.equal(cardOf(page, 'focus'), [
    '<div class="ts-post-card" data-live-said-card="focus"><p class="ts-post-card__label">The focus</p>',
    entryHtml(D1, 'Thu Mar 4 · Cliff Walk · 9–10:30am', 'sketched the  pier'),
    entryHtml(D2, 'Fri Mar 5 · Sea Swim · 7–8am · Reef Steps', 'mapped the cove'),
    entryHtml(D2, 'Fri Mar 5 · Reading · 8–9pm', 'read two chapters'),
    '<details class="ts-live-said-more"><summary>Show all 4</summary>',
    entryHtml(D3, 'Sat Mar 6 · Ferry App · 10am–12pm', 'fixed the ferry app'),
    '</details></div>',
  ].join(''), 'four: three before the fold, the fourth inside it, and the summary counts all four');
  const life = cardOf(page, 'life');
  assert.equal(life, [
    '<div class="ts-post-card" data-live-said-card="life"><p class="ts-post-card__label">The life</p>',
    entryHtml(D1, 'Thu Mar 4 · Tea · 3–3:30pm · Harbor Tea', '<b>bold</b> mint & R&amp;D'),
    entryHtml(D2, 'Fri Mar 5 · Sea Swim · 7–8am · Reef Steps', 'cold but clear'),
    entryHtml(D2, 'Fri Mar 5 · closed for the tide · 11am–12pm · Salt Market', 'try again on Friday'),
    '</div>',
  ].join(''), 'three: all shown');
  assert.ok(!life.includes('<details'), 'no fold');
  assert.equal(count(page, '<details'), 1, 'one fold on the page: the focus card’s');
});

test('P3 each entry’s line is a link to the days — href #live-journal, data-live-pick its day — which the days already answer, with no script of the view’s own', async () => {
  const page = pageOf(await SAID);
  const stop = onlyStop(await SAID);
  for (const card of liveSaidCards(stop)) {
    const links = [...cardOf(page, card.key).matchAll(/<a ([^>]*)>/g)].map((m) => m[1]);
    assert.deepEqual(links, card.entries.map((entry) => `href="#${LIVE_SECTION_IDS.journal}" data-live-pick="${entry.day}" class="ts-live-said-entry__when"`), `${card.key}: each line opens its day`);
  }
  assert.equal(`#${LIVE_SECTION_IDS.journal}`, '#live-journal');
  const dates = stop.days.map((day) => day.date);
  for (const card of liveSaidCards(stop)) for (const entry of card.entries) assert.ok(dates.includes(entry.day), `${entry.day}: a day the days answer (LiveStopJournal.tsx finds the pick among the stop's dates)`);
  const journal = code(JOURNAL);
  assert.ok(journal.includes("const link = event.target.closest('a[data-live-pick]');") && journal.includes("const pick = link.getAttribute('data-live-pick');"), 'the days answer any link that carries data-live-pick');
  assert.match(comments(JOURNAL), /A link that carries data-live-pick, anywhere on the page, opens that day/);
  const view = code(VIEW);
  assert.doesNotMatch(view, /'use client'|onClick|<script/, 'the view adds no script');
  assert.ok(view.includes('<a href={`#${LIVE_SECTION_IDS.journal}`} data-live-pick={entry.day} className="ts-live-said-entry__when">{entry.when}</a>'), 'the entry’s link, by source');
});

test('P4 text that looks like markup is drawn as text — a text child, never HTML', async () => {
  const life = cardOf(pageOf(await SAID), 'life');
  assert.ok(life.includes('<p class="ts-post-card__text ts-live-said-entry__text">&lt;b&gt;bold&lt;/b&gt; mint &amp; R&amp;amp;D</p>'), 'escaped, as typed');
  assert.ok(!life.includes('<b>'), 'no element made of it');
  const view = code(VIEW);
  assert.doesNotMatch(view, /dangerouslySetInnerHTML|innerHTML/, 'the view sets no HTML');
  assert.ok(view.includes('<p className="ts-post-card__text ts-live-said-entry__text">{entry.text}</p>'), 'its text a text child');
});

test('P5 a cost row’s notes and what appear nowhere in the page; the day rows’ do, in their cards', async () => {
  const page = pageOf(await SAID);
  for (const said of COST_SAID) assert.ok(!page.includes(said.split(' ')[0]), `${said.split(' ')[0]}: nowhere in the page`);
  for (const said of ['sketched the  pier', 'mapped the cove', 'cold but clear', 'try again on Friday']) assert.ok(page.includes(said), `${said}: drawn`);
  assert.equal(count(page, 'mapped the cove'), 2, 'a day row’s what: on its day card and in The focus');
});

// ── C · THE LOOK AND THE WORDS ────────────────────────────────────────────────────────────────────────────────────────────────────

const SPENT_RULE = '.ts-live .ts-live-split__spent { display: block; margin-top: 2px; }';
const FIVE = [
  '.ts-live .ts-live-said-entry { margin-top: 18px; }',
  '.ts-live .ts-live-said-entry__when { display: block; font-family: var(--font-mono); font-size: 11px; line-height: 1.4; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--ts-hero-violet-2); text-decoration: none; }',
  '.ts-live .ts-live-said-entry__text { margin: 4px 0 0; overflow-wrap: anywhere; }',
  '.ts-live .ts-live-said-more { margin-top: 18px; }',
  '.ts-live .ts-live-said-more > summary { cursor: pointer; font-family: var(--font-mono); font-size: 12px; font-weight: 600; letter-spacing: 0.06em; color: var(--ts-hero-violet-2); }',
];

test('C1 the five rules, byte for byte, each once, directly after the share row’s spent line’s and before the foot’s; each begins at the page’s root class and names no class of the port; every colour a token :root holds', () => {
  const css = code(GLOBALS);
  for (const rule of FIVE) assert.equal(count(css, rule), 1, rule);
  assert.ok(css.includes(`${SPENT_RULE}\n${FIVE.join('\n')}\n.ts-live-stop__foot { `), 'in place, in order');
  for (const rule of FIVE) {
    assert.ok(rule.startsWith('.ts-live .ts-live-said-'), `${rule.split(' {')[0]}: begins at the root class`);
    assert.doesNotMatch(rule, /\.ts-post/, 'names no class of the port');
    assert.doesNotMatch(rule, /#[0-9a-fA-F]{3,8}\b|rgba?\(/, 'no hex, no rgb');
  }
  const root = css.slice(css.indexOf(':root {'), css.indexOf('\n}', css.indexOf(':root {')));
  assert.equal([...root.matchAll(/(^|[\s;{])--ts-hero-violet-2\s*:/gm)].length, 1, 'the one colour token, declared in :root once');
});

test('C2 the live block’s header names FOCUS-01 and the two cards, in one dated sentence', () => {
  const said = comments(GLOBALS);
  assert.equal(count(said, 'FOCUS-01 (Alex, 2026-12-06): and the stop\'s two cards under its day, The focus and The life'), 1);
  const close = '(.ts-live-said-more). */';
  const header = said.slice(said.indexOf("BLOG-LIVE-01 (Alex, 2026-12-04): A LIVE STOP'S PAGE"), said.indexOf(close) + close.length);
  assert.ok(header.includes('DAYNOTES-01') && header.includes('BLOG-LIVE-01b') && header.endsWith(close), 'the block’s header, to its close');
  assert.ok(header.slice(header.indexOf('FOCUS-01 (Alex, 2026-12-06)')).split('\n').length === 1, 'the sentence is its last line, and closes it');
});

test('C3 the words are typed once, in the live words leaf — the two labels, how many a card shows, the fold’s words — and the view types none of them', () => {
  const words = code(WORDS);
  for (const line of ["export const LIVE_FOCUS_LABEL = 'The focus';", "export const LIVE_LIFE_LABEL = 'The life';", 'export const LIVE_SAID_SHOWN = 3;', '  return `Show all ${n}`;']) assert.equal(count(words, line), 1, line);
  for (const text of ["'The focus'", "'The life'"]) assert.deepEqual(srcFiles().filter((file) => code(file).includes(text)).sort(), [WORDS, 'src/lib/tripPosts.ts'].sort(), `${text}: typed once in the live words — the typed posts' own cards keep theirs, as written`);
  for (const file of [VIEW, JOURNAL]) assert.doesNotMatch(code(file), /Show all/, `the fold’s words are not typed in ${file} — the live words type them once (other screens type a "Show all" of their own)`);
  const view = code(VIEW);
  assert.doesNotMatch(view, /The focus|The life|Show all/, 'the view types none of them');
  assert.ok(view.includes('{said.entries.slice(0, LIVE_SAID_SHOWN).map(saidEntry)}') && view.includes('{said.entries.length > LIVE_SAID_SHOWN && <details className="ts-live-said-more"><summary>{liveSaidMoreWords(said.entries.length)}</summary>{said.entries.slice(LIVE_SAID_SHOWN).map(saidEntry)}</details>}'), 'it reads the count and the fold’s words');
  assert.match(comments(WORDS), /\/\*\* How many entries a card shows before the rest fold \(FOCUS-01\)\. \*\/\nexport const LIVE_SAID_SHOWN = 3;|How many entries a card shows before the rest fold \(FOCUS-01\)\./, 'its one-line comment');
});

test('C4 the cards’ words are pure: liveSaidCards reads its argument alone — no clock, no read, no sum — and the stop it is handed keeps every row', async () => {
  const words = code(WORDS);
  const at = words.indexOf('export function liveSaidCards(');
  const body = words.slice(at, words.indexOf('\n}\n', at));
  assert.doesNotMatch(body, /Date|await|fetch|prisma|reduce\(|\+=/, 'no clock, no read, no sum');
  const stop: LiveStop = onlyStop(await SAID);
  const before = JSON.stringify(stop);
  liveSaidCards(stop);
  assert.equal(JSON.stringify(stop), before, 'nothing of the stop is changed');
});
