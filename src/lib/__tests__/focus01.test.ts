/**
 * FOCUS-01 (Alex, 2026-12-06) — a live stop's page gathers what got done and how it went: two cards under its day.
 *
 * SUMMARY-02 (Alex, 2026-12-06): FOCUS-01's raw cards are gone. A stop's two cards are its PUBLISHED summaries now — The focus and The
 * life, each a title and a text, focus first, in the routine section's pair (summary02.test.ts) — and the routine section stands when a
 * part has hours or a card is published. Each test below is re-pointed in place, with a dated note, to what replaced its subject: the
 * summary cards, the routine rule, no cost row's notes. Where its subject is gone — the entries, the fold, "Show all", liveSaidCards,
 * the five rules — it now holds that it is gone. FOCUS-01's own account, as it was until then:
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
import type { LiveStop, LiveStopsAnswer } from '../liveStops';
import type { PublishedSummary, PublishedWords } from '../stopSummaryRead';
import * as LIVE_WORDS from '../liveStopWords'; // SUMMARY-02 (2026-12-06): read whole, to hold that FOCUS-01's three are gone from it
import { LIVE_FOCUS_LABEL, LIVE_LIFE_LABEL, liveStopsAround } from '../liveStopWords'; // SUMMARY-02 (2026-12-06): the two labels stay; LIVE_SAID_SHOWN, liveSaidCards and liveSaidMoreWords are gone, and JOIN, dayLabel and liveRowWhenWords built an entry's line until then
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
/** SUMMARY-02 (2026-12-06): the stay and one visit at a clock with no end — the stop's one part has no hours. */
const DOCK: Plan = { id: 'dock', kind: 'Dock Visit', account: '9960', day: D2, start: '10:00', minutes: null, dollars: 5 };
const NO_HOURS = liveOf([STAY, DOCK], READ_ON);

// SUMMARY-02 (2026-12-06): what the owner published for the made-up stop. The cards draw these words, and nothing a row holds.
const NOTHING: PublishedSummary = { why: null, focus: null, life: null };
const FOCUS: PublishedWords = { title: 'Ship the ferry app', text: 'four mornings at the  harbor desk, and the app shipped' }; // two spaces: as published
const LIFE: PublishedWords = { title: 'Cold water, slow tea', text: 'a swim before the ferry, tea after it, every day' };
const BOTH: PublishedSummary = { why: null, focus: FOCUS, life: LIFE };

const pageOf = (answer: LiveStopsAnswer, summary: PublishedSummary): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary, own: null, reels: [] })); // PASTLIVE-01 (2026-12-08): the view's required `own` — a typed stop's own parts; none here // MYWORDS-01 (2026-12-08): the view takes no `journal` — DAYS-03 (2026-12-07): the view's required `journal` — none published here (days03.test.ts draws the published ones) // SUMMARY-02 (2026-12-06): the view's required `summary`, handed by each test — the stop alone until then // REELS-01 (2026-12-22): `reels: []` — the stop's reel series, none; a required prop of the view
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
/** SUMMARY-02 (2026-12-06): a published card, whole — found by its data-live-summary; by data-live-said-card until then. */
const cardOf = (page: string, key: 'focus' | 'life'): string => {
  const at = page.indexOf(`<div class="ts-post-card" data-live-summary="${key}">`);
  assert.ok(at > 0, `the ${key} card`);
  return elementAt(page, at, 'div');
};
/** Text written as React writes a text child. */
const esc = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
/** SUMMARY-02 (2026-12-06): a published card as the view draws it — the typed page's routine card, with its hook; an entry's markup (entryHtml) until then. */
const cardHtml = (key: 'focus' | 'life', label: string, words: PublishedWords): string => `<div class="ts-post-card" data-live-summary="${key}"><p class="ts-post-card__label">${label}</p><p class="ts-post-card__title">${esc(words.title)}</p><p class="ts-post-card__text">${esc(words.text)}</p></div>`;
const drawnKeys = (page: string): string[] => [...page.matchAll(/data-live-summary="(\w+)"/g)].map((m) => m[1]);

// ── F · THE WORDS ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('F1 The focus and The life are the stop’s published summaries, focus first — each its label, its title and its text, as published; no row’s what or notes is gathered into a card (SUMMARY-02: liveSaidCards, which gathered them, is gone)', async () => {
  // SUMMARY-02 (2026-12-06): re-pointed — until then The focus gathered each day row's what and The life each day row's notes, in day order, by liveSaidCards
  const page = pageOf(await SAID, BOTH);
  assert.deepEqual(drawnKeys(page), ['focus', 'life'], 'focus first');
  assert.deepEqual([LIVE_FOCUS_LABEL, LIVE_LIFE_LABEL], ['The focus', 'The life']);
  assert.equal(cardOf(page, 'focus'), cardHtml('focus', LIVE_FOCUS_LABEL, FOCUS), 'The focus: the published focus');
  assert.equal(cardOf(page, 'life'), cardHtml('life', LIVE_LIFE_LABEL, LIFE), 'The life: the published life');
  const stop = onlyStop(await SAID);
  const rowSaid = stop.days.flatMap((day) => day.rows.flatMap((row) => [row.what, row.notes])).filter((text): text is string => text !== null);
  assert.equal(rowSaid.length, 7, 'the day rows hold seven');
  for (const key of ['focus', 'life'] as const) for (const said of rowSaid) assert.ok(!cardOf(page, key).includes(esc(said)), `${key}: holds no row’s “${said}”`);
  assert.deepEqual(['liveSaidCards', 'LIVE_SAID_SHOWN', 'liveSaidMoreWords'].filter((name) => name in LIVE_WORDS), [], 'liveSaidCards, LIVE_SAID_SHOWN and liveSaidMoreWords are gone from the live words');
});

test('F2 no cost row’s notes on a card: a cost row whose record holds notes and a what reaches neither card — ITIN-01 (2026-12-20): nor any line of the page, a day’s item carrying its WHY alone (MYWORDS-01, 2026-12-08: its lines drawn on its day, the stay’s, until then; no line of the page before it) — and on a stop where only the cost rows hold them and nothing is published, no card at all', async () => {
  // SUMMARY-02 (2026-12-06): re-pointed — until then it held that liveSaidCards gathered day rows alone, so no entry came of a cost row
  const stop = onlyStop(await SAID);
  assert.deepEqual(stop.costs.filter((cost) => cost.row.notes !== null || cost.row.what !== null).map((cost) => [cost.role, cost.row.notes, cost.row.what]).sort(), [['flight', COST_SAID[0], COST_SAID[1]], ['stay', COST_SAID[2], COST_SAID[3]]], 'the cost rows hold them');
  const page = pageOf(await SAID, BOTH);
  for (const key of ['focus', 'life'] as const) for (const said of COST_SAID) assert.ok(!cardOf(page, key).includes(said), `${key}: holds no cost row’s “${said}”`);
  assert.deepEqual(COST_SAID.map((said) => count(page, said)), [0, 0, 0, 0], 'nowhere on the page'); // ITIN-01 (2026-12-20): [0, 0, 1, 1], 'on the page, the stay’s two once each, on its day; the flight in lands on no day of the stop, and its two are nowhere', until then // MYWORDS-01 (2026-12-08): for (const said of COST_SAID) assert.ok(!page.includes(said.split(' ')[0]), `…: nowhere on the page, the cards drawn`) until then
  const costOnly = onlyStop(await COST_ONLY);
  assert.ok(costOnly.costs.some((cost) => cost.row.notes !== null), 'a cost row there holds notes');
  assert.equal(count(pageOf(await COST_ONLY, NOTHING), 'data-live-summary='), 0, 'nothing published: no card drawn');
});

test('F3 an entry is gone: no card draws a day, a when-line, a vendor or a link — a card is its label, its title and its text, the text exactly as published', async () => {
  // SUMMARY-02 (2026-12-06): its subject is gone — until then an entry's line was the day, JOIN, the row's when-line, and JOIN and its vendor, and its text the row's string exactly
  const page = pageOf(await SAID, BOTH);
  assert.equal(count(page, 'ts-live-said-entry'), 0, 'no entry anywhere on the page');
  for (const key of ['focus', 'life'] as const) {
    const card = cardOf(page, key);
    assert.deepEqual([...card.matchAll(/class="([^"]+)"/g)].map((m) => m[1]), ['ts-post-card', 'ts-post-card__label', 'ts-post-card__title', 'ts-post-card__text'], `${key}: its label, its title, its text — nothing else`);
    assert.ok(!card.includes('<a ') && !card.includes('data-live-pick'), `${key}: no link`);
    for (const word of ['Mar 4', 'Mar 5', 'Mar 6', 'Reef Steps', 'Harbor Tea', 'Salt Market']) assert.ok(!card.includes(word), `${key}: no day and no vendor (${word})`);
  }
  assert.ok(cardOf(page, 'focus').includes('<p class="ts-post-card__text">four mornings at the  harbor desk, and the app shipped</p>'), 'two spaces kept: the text exactly as published');
});

test('F4 no card when nothing is published — whatever the rows hold; one card when only one is published; a why alone is no card', async () => {
  // SUMMARY-02 (2026-12-06): re-pointed — until then no card when nothing was typed, and one card when only notes or only a what were
  for (const answer of [NONE, SAID, NOTES_ONLY, WHAT_ONLY]) assert.equal(count(pageOf(await answer, NOTHING), 'data-live-summary='), 0, 'nothing published: no card — a typed notes or what is no card');
  assert.deepEqual(drawnKeys(pageOf(await SAID, { why: null, focus: null, life: LIFE })), ['life'], 'only the life published: The life alone');
  assert.deepEqual(drawnKeys(pageOf(await SAID, { why: null, focus: FOCUS, life: null })), ['focus'], 'only the focus published: The focus alone');
  assert.equal(count(pageOf(await SAID, { why: 'a made-up why', focus: null, life: null }), 'data-live-summary='), 0, 'a why alone: no card');
});

// ── P · THE DRAWN PAGE ────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('P1 the two cards stand inside the routine section, in its stack, after the bar’s card — in one pair, focus before life — and nowhere else; the routine rule: with no hours the section holds the pair alone, and with no hours and nothing published there is no section', async () => {
  // SUMMARY-02 (2026-12-06): re-pointed — the published cards, in a ts-post-pair as the typed page draws its own; the raw cards stood in the stack itself, and the section stood only when a part had hours, until then
  const page = pageOf(await SAID, BOTH);
  const at = page.indexOf(`<section id="${LIVE_SECTION_IDS.routine}"`);
  assert.ok(at > 0, 'the routine section');
  const routine = elementAt(page, at, 'section');
  const stack = elementAt(routine, routine.indexOf('<div class="ts-post-stack">'), 'div');
  const bar = elementAt(stack, stack.indexOf('<div class="ts-post-card">'), 'div');
  assert.ok(bar.includes('<div class="ts-post-bar"'), 'the bar’s card comes first');
  assert.equal(stack, `<div class="ts-post-stack">${bar}<div class="ts-post-pair">${cardOf(page, 'focus')}${cardOf(page, 'life')}</div></div>`, 'then the pair: the focus, then the life — and nothing else in the stack');
  assert.ok(routine.endsWith(`${stack}</section>`), 'the stack ends the section');
  assert.equal(count(page, 'data-live-summary='), 2, 'the two, once each');
  assert.deepEqual(onlyStop(await NO_HOURS).parts.map((part) => [part.kind, part.minutes]), [['Dock Visit', 0]], 'one part, and it has no hours');
  assert.equal(pageOf(await NO_HOURS, NOTHING).includes(`<section id="${LIVE_SECTION_IDS.routine}"`), false, 'no hours, nothing published: no routine section');
  const bare = pageOf(await NO_HOURS, BOTH);
  const bareAt = bare.indexOf(`<section id="${LIVE_SECTION_IDS.routine}"`);
  assert.ok(bareAt > 0, 'no hours, the cards published: the routine section stands');
  const bareRoutine = elementAt(bare, bareAt, 'section');
  assert.ok(bareRoutine.endsWith(`<div class="ts-post-stack"><div class="ts-post-pair">${cardOf(bare, 'focus')}${cardOf(bare, 'life')}</div></div></section>`), 'its stack holds the pair alone');
  assert.ok(!bareRoutine.includes('ts-post-bar'), 'and no bar’s card');
});

test('P2 no fold: no card holds a details or “Show all” — a published text is drawn whole, however long', async () => {
  // SUMMARY-02 (2026-12-06): its subject is gone — until then each card showed LIVE_SAID_SHOWN entries before its fold and the rest inside a details whose summary was “Show all N”
  const long: PublishedWords = { title: 'A long week', text: Array.from({ length: 40 }, (_, i) => `line ${i + 1} of the week`).join(', ') };
  const page = pageOf(await SAID, { why: null, focus: long, life: LIFE });
  assert.equal(count(page, '<details'), 0, 'no fold on the page');
  assert.equal(count(page, 'Show all'), 0, 'no “Show all”');
  assert.equal(cardOf(page, 'focus'), cardHtml('focus', LIVE_FOCUS_LABEL, long), 'the text whole, in its one paragraph');
  assert.equal(count(code(WORDS), 'Show all'), 0, 'the live words type no fold');
  assert.equal(count(code(VIEW), 'ts-live-said-more'), 0, 'the view draws no fold');
});

test('P3 no card holds a link: the entries’ links to the days went with the entries; the days still answer a link that carries data-live-pick, and the view itself adds no script', async () => {
  // SUMMARY-02 (2026-12-06): its subject is gone — until then each entry's line was a link to the days, href #live-journal, data-live-pick its day
  const page = pageOf(await SAID, BOTH);
  for (const key of ['focus', 'life'] as const) assert.equal(count(cardOf(page, key), '<a '), 0, `${key}: no link`);
  assert.equal(count(page, 'ts-live-said-entry__when'), 0, 'no entry’s line');
  const journal = code(JOURNAL);
  assert.ok(journal.includes("const link = event.target.closest('a[data-live-pick]');") && journal.includes("const pick = link.getAttribute('data-live-pick');"), 'the days answer any link that carries data-live-pick, as they did');
  assert.match(comments(JOURNAL), /A link that carries data-live-pick, anywhere on the page, opens that day/);
  const view = code(VIEW);
  assert.doesNotMatch(view, /'use client'|onClick|<script/, 'the view itself adds no script — the owner’s panel is its own client file');
  assert.equal(count(view, 'ts-live-said-entry'), 0, 'the view draws no entry');
});

test('P4 text that looks like markup is drawn as text — the published title and text, each a text child, never HTML', async () => {
  // SUMMARY-02 (2026-12-06): re-pointed — the published words; a row's notes in The life's entry until then
  const markup: PublishedWords = { title: '<i>Tea</i> & <b>sea</b>', text: '<b>bold</b> mint & R&amp;D' };
  const life = cardOf(pageOf(await SAID, { why: null, focus: null, life: markup }), 'life');
  assert.ok(life.includes('<p class="ts-post-card__title">&lt;i&gt;Tea&lt;/i&gt; &amp; &lt;b&gt;sea&lt;/b&gt;</p>'), 'the title escaped, as published');
  assert.ok(life.includes('<p class="ts-post-card__text">&lt;b&gt;bold&lt;/b&gt; mint &amp; R&amp;amp;D</p>'), 'the text escaped, as published');
  assert.ok(!life.includes('<b>') && !life.includes('<i>'), 'no element made of it');
  const view = code(VIEW);
  assert.doesNotMatch(view, /dangerouslySetInnerHTML|innerHTML/, 'the view sets no HTML');
  assert.ok(view.includes('<p className="ts-post-card__title">{card.words.title}</p><p className="ts-post-card__text">{card.words.text}</p>'), 'its title and its text, text children');
});

test('P5 ITIN-01 (2026-12-20): a row’s notes and what are drawn nowhere in the page — a day’s item carries its WHY alone. MYWORDS-01 (2026-12-08) until then: a row’s notes and what are drawn once each, on its day — a day row’s and the stay’s; the flight’s, landing on no day of the stop, nowhere. DAYS-03 (2026-12-07) until then: a cost row’s nowhere in the page, nor a day row’s, their day cards gone (on its day card alone, once each, until DAYS-03)', async () => {
  // SUMMARY-02 (2026-12-06): re-pointed — a day row's what was drawn twice, on its day card and in The focus, until then
  const page = pageOf(await SAID, BOTH);
  assert.deepEqual(COST_SAID.map((said) => count(page, said)), [0, 0, 0, 0], 'the stay’s and the flight’s, nowhere'); // ITIN-01 (2026-12-20): [0, 0, 1, 1], 'the stay’s, once each; the flight’s, nowhere', until then // MYWORDS-01 (2026-12-08): for (const said of COST_SAID) assert.ok(!page.includes(said.split(' ')[0]), `…: nowhere in the page`) until then
  for (const said of ['sketched the  pier', 'mapped the cove', 'cold but clear', 'try again on Friday']) assert.equal(count(page, said), 0, `${said}: drawn nowhere`); // ITIN-01 (2026-12-20): 1 — `drawn once, on its day` — until then // MYWORDS-01 (2026-12-08): 0 — `drawn nowhere` — until then // DAYS-03 (2026-12-07): 1 — `drawn once, on its day card` — until then
});

// ── C · THE LOOK AND THE WORDS ────────────────────────────────────────────────────────────────────────────────────────────────────

const SPENT_RULE = '.ts-live .ts-live-split__spent { display: block; margin-top: 2px; }';
/** FOCUS-01's five rules, as they stood until SUMMARY-02 (2026-12-06) — gone now. */
const FIVE = [
  '.ts-live .ts-live-said-entry { margin-top: 18px; }',
  '.ts-live .ts-live-said-entry__when { display: block; font-family: var(--font-mono); font-size: 11px; line-height: 1.4; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--ts-hero-violet-2); text-decoration: none; }',
  '.ts-live .ts-live-said-entry__text { margin: 4px 0 0; overflow-wrap: anywhere; }',
  '.ts-live .ts-live-said-more { margin-top: 18px; }',
  '.ts-live .ts-live-said-more > summary { cursor: pointer; font-family: var(--font-mono); font-size: 12px; font-weight: 600; letter-spacing: 0.06em; color: var(--ts-hero-violet-2); }',
];

test('C1 FOCUS-01’s five rules are gone; the owner’s panel’s thirteen stand where they stood — directly after the share row’s spent line’s and before the events’ (BLOG-01, 2026-12-20: on the line of the pick’s, which went — the pick’s until then; DAYS-03, 2026-12-07: the foot’s, gone with the cards, before it) — each beginning at the page’s root class and naming no class of the port; no hex; every colour a token :root holds', () => {
  // SUMMARY-02 (2026-12-06): re-pointed — until then the five rules, byte for byte, each once, stood there
  const css = code(GLOBALS);
  for (const rule of FIVE) assert.equal(count(css, rule), 0, `gone: ${rule.split(' {')[0]}`);
  assert.equal(count(css, '.ts-live-said-'), 0, 'no rule names a said card');
  const lines = css.split('\n');
  const spent = lines.indexOf(SPENT_RULE);
  assert.ok(spent > 0, 'the spent line’s rule');
  const panel = lines.slice(spent + 1, spent + 14);
  assert.ok(lines[spent + 14].startsWith('.ts-live .ts-live-events { '), 'then the events’'); // BLOG-01 (2026-12-20): the events' bubbles and rows, on the line of the pick's rule, which went — '.ts-live-pick { ', 'then the pick’s', until then // DAYS-03 (2026-12-07): '.ts-live-stop__foot { ', 'then the foot’s', until then
  const root = css.slice(css.indexOf(':root {'), css.indexOf('\n}', css.indexOf(':root {')));
  for (const rule of panel) {
    assert.ok(rule.startsWith('.ts-live .ts-live-summary'), `${rule.split(' {')[0]}: begins at the root class`);
    assert.doesNotMatch(rule, /\.ts-post/, 'names no class of the port');
    assert.doesNotMatch(rule, /#[0-9a-fA-F]{3,8}\b/, 'no hex');
    assert.doesNotMatch(rule.replace(/rgb\(var\(--ts-[\w-]+\)\)/g, ''), /rgba?\(/, 'no rgb value — an rgb() wraps a token alone');
    assert.deepEqual([...rule.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]).filter((token) => token !== '--font-mono' && !token.startsWith('--ts-')), [], 'a font token or a colour token, nothing else');
    for (const [, token] of rule.matchAll(/var\((--ts-[\w-]+)\)/g)) assert.equal([...root.matchAll(new RegExp(`(^|[\\s;{])${token}\\s*:`, 'gm'))].length, 1, `${token}: declared in :root once`);
  }
});

test('C2 the live block’s header no longer holds FOCUS-01’s sentence — it went with its rules; SUMMARY-02’s dated sentence says FOCUS-01’s cards and their fold are gone, and DAYS-03’s, on the line after it, closes the header — MYWORDS-01’s sentence after it, on that line (2026-12-08), and ACCTYPE-01’s after that (2026-12-08), and BLOG-01’s after that (2026-12-20 — ACCTYPE-01’s closed it until then), and BLOG-02’s after that, closing it (BLOG-02, 2026-12-20 — BLOG-01’s closed it until then) (DAYS-03, 2026-12-07 — SUMMARY-02’s closed it until then)', () => {
  // SUMMARY-02 (2026-12-06): re-pointed — until then the header named FOCUS-01 and the two cards in one dated sentence, its last line
  const said = comments(GLOBALS);
  assert.equal(count(said, 'FOCUS-01 (Alex, 2026-12-06): and the stop\'s two cards under its day, The focus and The life'), 0, 'FOCUS-01’s sentence is gone');
  const gone = '(.ts-live-said-…), are gone.';
  const close = 'with no chip, where nothing went. */'; // BLOG-02 (2026-12-20): its sentence, on that line after BLOG-01's, closes the header — 'and Map ↗ above the name\'s link. */', BLOG-01's, until then // BLOG-01 (2026-12-20): its sentence, on that line after ACCTYPE-01's, closes the header — 'names two of the port\'s classes. */', ACCTYPE-01's, until then // ACCTYPE-01 (2026-12-08): its sentence, on that line after MYWORDS-01's, closes the header — 'a long word broken. */', MYWORDS-01's, until then // MYWORDS-01 (2026-12-08): its sentence, on DAYS-03's line, closes the header — "and the link's hover. */", DAYS-03's, until then // DAYS-03 (2026-12-07): its sentence closes the header — '(.ts-live-said-…), are gone. */', SUMMARY-02's, until then
  const header = said.slice(said.indexOf("BLOG-LIVE-01 (Alex, 2026-12-04): A LIVE STOP'S PAGE"), said.indexOf(close) + close.length);
  assert.ok(header.includes('DAYNOTES-01') && header.includes('BLOG-LIVE-01b') && header.endsWith(close), 'the block’s header, to its close');
  const tail = header.slice(header.indexOf('SUMMARY-02 (Alex, 2026-12-06)')).split('\n');
  assert.ok(tail.length === 2 && tail[0].endsWith(gone) && tail[1].trimStart().startsWith('DAYS-03 (2026-12-07): the row cards left the days'), 'SUMMARY-02’s sentence is one line; DAYS-03’s, the next, closes the header'); // DAYS-03 (2026-12-07): SUMMARY-02's sentence was the last line, and closed it, until then
  assert.ok(header.includes("FOCUS-01's two cards of every typed what and notes, and their fold (.ts-live-said-…), are gone."), 'and it says FOCUS-01’s cards are gone');
});

test('C3 the two labels stay, typed once in the live words leaf, and the view types neither — it reads both, beside the published words; how many a card showed and the fold’s words are gone', () => {
  // SUMMARY-02 (2026-12-06): re-pointed — until then the leaf typed the two labels, how many a card shows and the fold's words, and the view read the count and the fold's words
  const words = code(WORDS);
  for (const line of ["export const LIVE_FOCUS_LABEL = 'The focus';", "export const LIVE_LIFE_LABEL = 'The life';"]) assert.equal(count(words, line), 1, line);
  for (const gone of ['LIVE_SAID_SHOWN', 'liveSaidMoreWords', 'liveSaidCards', 'Show all']) assert.equal(count(words, gone), 0, `gone: ${gone}`);
  for (const text of ["'The focus'", "'The life'"]) assert.deepEqual(srcFiles().filter((file) => code(file).includes(text)).sort(), [WORDS, 'src/lib/tripPosts.ts'].sort(), `${text}: typed once in the live words — the typed posts' own cards keep theirs, as written`);
  const view = code(VIEW);
  assert.doesNotMatch(view, /The focus|The life|Show all/, 'the view types none of them');
  assert.ok(view.includes("[['focus', LIVE_FOCUS_LABEL, summary.focus], ['life', LIVE_LIFE_LABEL, summary.life]]"), 'it reads the two labels, beside the published words');
  assert.doesNotMatch(view, /LIVE_SAID_SHOWN|liveSaidMoreWords|liveSaidCards/, 'and nothing that is gone');
  assert.doesNotMatch(comments(WORDS), /How many entries a card shows before the rest fold/, 'the count’s comment went with it');
});

test('C4 liveSaidCards is gone — no file under src names it; the cards are read from the `summary` prop alone, and drawing the page changes neither the stop nor the summary', async () => {
  // SUMMARY-02 (2026-12-06): its subject is gone — until then liveSaidCards read its argument alone, with no clock, no read and no sum, and left the stop it was handed whole
  assert.deepEqual(srcFiles().filter((file) => code(file).includes('liveSaidCards')), [], 'no file under src names it');
  assert.equal('liveSaidCards' in LIVE_WORDS, false);
  const answer = await SAID;
  const stop: LiveStop = onlyStop(answer);
  const summary: PublishedSummary = { why: 'a made-up why', focus: { ...FOCUS }, life: { ...LIFE } };
  const before = JSON.stringify([stop, summary]);
  renderToStaticMarkup(React.createElement(LiveStopView, { stop, readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary, own: null, reels: [] })); // PASTLIVE-01 (2026-12-08): the view's required `own` — a typed stop's own parts; none here // MYWORDS-01 (2026-12-08): the view takes no `journal` — DAYS-03 (2026-12-07): the view's required `journal` — none published here (days03.test.ts draws the published ones) // REELS-01 (2026-12-22): `reels: []` — the stop's reel series, none; a required prop of the view
  assert.equal(JSON.stringify([stop, summary]), before, 'nothing of the stop or the summary is changed');
  const view = code(VIEW);
  const at = view.indexOf('const summaryCards = ');
  assert.ok(at > 0, 'the cards’ one line');
  const line = view.slice(at, view.indexOf(';\n', at));
  assert.doesNotMatch(line, /Date|await|fetch|prisma|reduce\(|\+=|stop\./, 'the cards read the summary alone: no clock, no read, no sum, nothing of the stop');
});
