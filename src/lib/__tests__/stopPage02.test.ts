/**
 * STOPPAGE-02 (Alex, 2026-12-21): A STOP'S PAGE LOSES ITS LAST FILLER LINES, ITS BUDGET BY CATEGORY OPENS ON THE TOTALS WITH A TOTAL /
 * DAILY SWITCH, ITS FOUR FIGURES STACK UNDER 1024PX, A DAY'S FLIGHT AND STAY STAND ON TOP OF THE DAY, AND THE WHATSAPP BUTTON GIVES ITS
 * WORD ROOM. The head draws the way back alone in its row, then the title and the dates: no stop number, no state line, no count. Budget
 * by category is a client piece (src/components/trip/LiveShareCard.tsx) with one state, its mode, Total to start: its head's row the label
 * and the two buttons; its headline the whole budget (Total) or the rate a day and its unit (Daily); the bar; each account's row its
 * budget (Total) or its rate a day (Daily); the foot — and no note, no sum and no spent line. Under 1024px a figure's word stands over its
 * amount. A flight or a stay on a day has no extent: it stands on top of the day, full width, its when kept; any other cost row that runs
 * past its day is still the calendar's marker. The WhatsApp button's gap, side padding and letter-spacing narrow, and nothing else of it;
 * and (Alex, 2026-12-22) the buttons' row gives each cell at least what it holds, equal when there is room.
 *   H1 THE HEAD · S1 THE SHARE'S WORDS · S2 THE CARD, DRAWN · S3 THE PAGE DRAWS IT ON TOTAL · F1 THE FIGURES ON A NARROW SCREEN
 *   W1 THE WHATSAPP RULE AND ITS ROW · D1 A DAY'S FLIGHT AND STAY ON TOP
 * The stops are the live tests' own made-up ones (liveStopFixture.ts: the lived trip read during its stay, the planned trip read before
 * it), read through the one reader, and the page is RENDERED (renderToStaticMarkup, as stopPage01.test.ts renders it); the card is
 * RENDERED in both modes and its buttons' handlers CALLED; the day of D1 is made by hand, as the reader hands one, and RUN through the
 * bars' leaf (src/lib/liveDayBars.ts). What this step left alone is held to the bytes main's own code (1cfd0767) draws for the same
 * made-up stops, typed here. Every file is read through the one reader (src/lib/sourceText.ts). It pins this step's own files and lines
 * (PINS-01) — and, as the step asked, F1 holds every other rule of the live block as main has it, by one hash: a later step that changes
 * one of them removes that hold with a dated line.
 * No database, no browser, no network, no clock. Every place, vendor, TYPE, day and amount here is made up.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { code, comments, rejoin } from '../sourceText';
import { BEFORE, DURING, LIVED, TRIP, TYPED, liveOf, onlyStop, type Plan } from './liveStopFixture';
import type { LiveDayItem, LiveStop, LiveStopRole, LiveStopRow } from '../liveStops';
import { LIVE_EVENTS_WHATSAPP, LIVE_REST_TEXT, LIVE_SHARE_LABEL, LIVE_SHARE_MODES, LIVE_SHARE_UNIT, liveShareWords, liveStopsAround } from '../liveStopWords';
import { REST_LABEL } from '../tripPostPageWords';
import { functionalMoneyWords } from '../books/functionalCurrency';
import { PLANNED_WORD } from '../operations/ledger';
import { liveDayBarsOf, type LiveDayBars } from '../liveDayBars';
import LiveStopView, { LIVE_STOP_ACCOUNT_INKS } from '@/components/trip/LiveStopView';
import { LiveShareDrawn, type LiveShareInked, type LiveShareMode } from '@/components/trip/LiveShareCard';
import { WhatsAppCell } from '@/components/trip/LivePlaces';

Object.assign(globalThis, { React });

const VIEW = 'src/components/trip/LiveStopView.tsx';
const CARD = 'src/components/trip/LiveShareCard.tsx';
const WORDS = 'src/lib/liveStopWords.ts';
const LEAF = 'src/lib/liveDayBars.ts';
const GLOBALS = 'src/app/globals.css';

/** A file whole, through the one reader — its code and its comments, rejoined: its bytes. */
const whole = (file: string): string => rejoin(code(file), comments(file));
/** Line n of a file (from 1): its code, comments set aside as the reader sets them — or whole. */
const codeLine = (file: string, n: number): string => code(file).split('\n')[n - 1];
const wholeLine = (file: string, n: number): string => whole(file).split('\n')[n - 1];
const count = (text: string, part: string): number => text.split(part).length - 1;
const one = <T>(items: readonly T[], what: string): T => { assert.equal(items.length, 1, `one ${what}`); return items[0]; };
const nothing = (): void => undefined;
const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');

// ── THE MADE-UP STOPS, AND THEIR PAGES ──────────────────────────────────────────────────────────────────────────

/** A made-up stop read through the one reader. */
const stopOf = async (plans: readonly Plan[], today: string): Promise<LiveStop> => onlyStop(await liveOf(plans, today));
/** A made-up stop and its page, rendered with the props the route hands it. */
async function pageOf(plans: readonly Plan[], today: string): Promise<{ stop: LiveStop; html: string }> {
  const answer = await liveOf(plans, today);
  const stop = onlyStop(answer);
  const html = renderToStaticMarkup(React.createElement(LiveStopView, { stop, readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null }));
  return { stop, html };
}

/** The element that opens at `at`, whole — to the tag that closes it, its own kind's nesting counted. */
function outerAt(html: string, at: number): string {
  const open = /^<([a-z0-9]+)/.exec(html.slice(at));
  if (open === null) throw new Error(`no tag opens at ${at}`);
  const tags = /<(\/?)([a-z0-9]+)(?:\s[^>]*?)?(\/?)>/g;
  tags.lastIndex = at;
  let depth = 0;
  for (let m = tags.exec(html); m !== null; m = tags.exec(html)) {
    if (m[2] !== open[1] || m[3] === '/') continue;
    depth += m[1] === '/' ? -1 : 1;
    if (depth === 0) return html.slice(at, tags.lastIndex);
  }
  throw new Error(`<${open[1]}> at ${at} is never closed`);
}
/** The one element whose opening tag starts with `head`, whole. */
const oneOpening = (html: string, head: string): string => {
  const all: string[] = [];
  for (let at = html.indexOf(head); at !== -1; at = html.indexOf(head, at + 1)) all.push(outerAt(html, at));
  return one(all, head);
};
/** Every element that wears `cls` among its classes, whole. */
const wearing = (html: string, tag: string, cls: string): string[] => [...html.matchAll(new RegExp(`<${tag}\\b[^>]*\\bclass="(?:[^"]* )?${cls}(?: [^"]*)?"[^>]*>`, 'g'))].map((m) => outerAt(html, m.index as number));
/** Every element of a React tree, in its order — a button's handler is read off it and called. */
function reactElements(node: React.ReactNode): React.ReactElement[] {
  if (Array.isArray(node)) return node.flatMap(reactElements);
  if (!React.isValidElement(node)) return [];
  const props = node.props as { children?: React.ReactNode };
  return [node, ...reactElements(props.children)];
}

/** The share's words with each row's ink, as the view hands them: the account's ink by its slot (LIVE_STOP_ACCOUNT_INKS, the sixth wearing the first again). */
function inkedOf(stop: LiveStop): LiveShareInked {
  const share = liveShareWords(stop);
  if (share === null) throw new Error('the made-up stop holds a budget a day');
  return { ...share, rows: share.rows.map((row) => ({ ...row, ink: `ts-post-ink--${LIVE_STOP_ACCOUNT_INKS[row.slot % LIVE_STOP_ACCOUNT_INKS.length]}` })) };
}
/** The card drawn in a mode. */
const drawn = (share: LiveShareInked, mode: LiveShareMode): string => renderToStaticMarkup(React.createElement(LiveShareDrawn, { share, mode, onMode: nothing }));

// ── MAIN'S OWN MARKUP (1cfd0767's LiveStopView, rendered over the same made-up stops) ──────────────────────────────

const MAIN_BACK = '<a href="/#my-trip" class="ts-post__back">← Back to my trip</a>';
/** What stood beside the way back, and under the dates, on main — the lived trip read during its stay. */
const MAIN_COUNT = '<p class="ts-post__count">Stop 1</p>';
const MAIN_STATE = '<p class="ts-post__unwritten">I’m here now. This fills in as I go. <b class="ts-live-count">6 of 15 filled in.</b></p>';
const MAIN_TITLE = '<h1 class="ts-post__title">Nine days in Port Lark, Gull Coast.</h1>';
const MAIN_META = '<p class="ts-post__meta"><span>Port Lark, Gull Coast, Lowland</span><span>Mar 4–13, 2027</span></p>';
/** Budget by category on main: its label, its rate a day and its unit, its bar, each account's row (with its sum and, where it spent, its spent line) and the foot. */
const MAIN_LABEL = '<p class="ts-post-card__label">Budget by category</p>';
const MAIN_RATE = '<p class="ts-post-rate">$118.33 <span class="ts-post-rate__unit">a day, on average</span></p>';
const MAIN_BAR = '<div class="ts-post-bar ts-post-bar--split" role="img" aria-label="Trip Flights · $46.67, Trip Lodging · $40.00, Trip Rides · $1.67, Trip Meals · $8.33, Trip Outings · $21.67"><span class="ts-post-bar__part ts-post-ink--flight" style="flex-grow:42000"></span><span class="ts-post-bar__part ts-post-ink--stay" style="flex-grow:36000"></span><span class="ts-post-bar__part ts-post-ink--entertainment" style="flex-grow:1500"></span><span class="ts-post-bar__part ts-post-ink--meals" style="flex-grow:7500"></span><span class="ts-post-bar__part ts-post-ink--sleep" style="flex-grow:19500"></span></div>';
const MAIN_ROWS = [
  '<div class="ts-post-split__row ts-live-split__row"><span class="ts-post-dot ts-live-split__dot ts-post-ink--flight" aria-hidden="true"></span><p class="ts-post-split__what"><span class="ts-post-split__name">Trip Flights</span> <span class="ts-post-split__sum ts-live-split__sum">$420.00 ÷ 9 days</span><span class="ts-post-split__sum ts-live-split__spent">spent $431.50 of $420.00 so far</span></p><p class="ts-post-split__rate">$46.67</p></div>',
  '<div class="ts-post-split__row ts-live-split__row"><span class="ts-post-dot ts-live-split__dot ts-post-ink--stay" aria-hidden="true"></span><p class="ts-post-split__what"><span class="ts-post-split__name">Trip Lodging</span> <span class="ts-post-split__sum ts-live-split__sum">$360.00 ÷ 9 days</span><span class="ts-post-split__sum ts-live-split__spent">spent $360.00 of $360.00 so far</span></p><p class="ts-post-split__rate">$40.00</p></div>',
  '<div class="ts-post-split__row ts-live-split__row"><span class="ts-post-dot ts-live-split__dot ts-post-ink--entertainment" aria-hidden="true"></span><p class="ts-post-split__what"><span class="ts-post-split__name">Trip Rides</span> <span class="ts-post-split__sum ts-live-split__sum">$15.00 ÷ 9 days</span></p><p class="ts-post-split__rate">$1.67</p></div>',
  '<div class="ts-post-split__row ts-live-split__row"><span class="ts-post-dot ts-live-split__dot ts-post-ink--meals" aria-hidden="true"></span><p class="ts-post-split__what"><span class="ts-post-split__name">Trip Meals</span> <span class="ts-post-split__sum ts-live-split__sum">$75.00 ÷ 9 days</span><span class="ts-post-split__sum ts-live-split__spent">spent $12.50 of $75.00 so far</span></p><p class="ts-post-split__rate">$8.33</p></div>',
  '<div class="ts-post-split__row ts-live-split__row"><span class="ts-post-dot ts-live-split__dot ts-post-ink--sleep" aria-hidden="true"></span><p class="ts-post-split__what"><span class="ts-post-split__name">Trip Outings</span> <span class="ts-post-split__sum ts-live-split__sum">$195.00 ÷ 9 days</span><span class="ts-post-split__sum ts-live-split__spent">spent $15.27 of $195.00 so far</span></p><p class="ts-post-split__rate">$21.67</p></div>',
];
const MAIN_REST = '<div class="ts-post-rest ts-post-rest--foot"><p class="ts-post-rest__label">The rest</p><p class="ts-post-rest__text">Every number is a budget, not a bill. What I really spend shows up here after I’ve been.</p></div>';
/** The stay's check-in on the lived trip's open day, as main drew its words — main drew it as the calendar's marker, in the second of two lanes. */
const MAIN_STAY_WORDS = '<p class="ts-live-words__head"><span class="ts-post-chip__kind">Harbor Hostel</span><span class="ts-live-words__name">Harbor Hostel</span><span class="ts-live-words__when">3pm</span></p><div data-live-word-line="why"><p class="ts-live-words__label">Why I picked it</p><p class="ts-live-words__text">a bunk by the harbor wall</p></div>';
/** A Join me card's WhatsApp cell, as main draws it for a made-up link. */
const LINK = 'https://chat.whatsapp.com/MadeUpCode07';
const MAIN_CELL = `<a href="${LINK}" class="ts-live-events__whatsapp" target="_blank" rel="noopener noreferrer"><span class="ts-live-events__whatsapp-mark" aria-hidden="true"></span><span class="ts-live-events__whatsapp-words">WhatsApp</span></a>`;

/** An account's row as the card draws it: its dot in its ink, its name, its amount — main's classes, and no sum and no spent line. */
const rowHtml = (ink: string, name: string, amount: string): string => `<div class="ts-post-split__row ts-live-split__row"><span class="ts-post-dot ts-live-split__dot ts-post-ink--${ink}" aria-hidden="true"></span><p class="ts-post-split__what"><span class="ts-post-split__name">${name}</span></p><p class="ts-post-split__rate">${amount}</p></div>`;
/** The card's head's row: main's label left; Total then Daily right, the mode on pressed. */
const headHtml = (mode: LiveShareMode): string => `<div class="ts-live-share__head">${MAIN_LABEL}<div class="ts-live-share__modes">${(['total', 'daily'] as const).map((one) => `<button type="button" class="${one === mode ? 'ts-live-share__mode ts-live-share__mode--on' : 'ts-live-share__mode'}" aria-pressed="${String(one === mode)}">${LIVE_SHARE_MODES[one]}</button>`).join('')}</div></div>`;
/** The made-up accounts' totals, each with its ink: the lived trip's and the planned trip's alike. */
const TOTALS: readonly (readonly [string, string, string])[] = [['flight', 'Trip Flights', '$420.00'], ['stay', 'Trip Lodging', '$360.00'], ['entertainment', 'Trip Rides', '$15.00'], ['meals', 'Trip Meals', '$75.00'], ['sleep', 'Trip Outings', '$195.00']];

// ── H1 · THE HEAD ────────────────────────────────────────────────────────────────────────────────────────────────

test('H1 THE HEAD (RENDERED, the made-up stops during and before their stay): the way back alone in its row; the title and the dates as main draws them, and nothing after them; no stop number, no state line, no count; the root keeps data-live-stop-state; the view asks neither word and imports neither, each line that stood a dated line in its place', async () => {
  for (const [plans, today, state] of [[LIVED, DURING, 'now'], [TRIP, BEFORE, 'next']] as const) {
    const { html } = await pageOf(plans, today);
    assert.equal(oneOpening(html, '<div class="ts-post__crumb">'), `<div class="ts-post__crumb">${MAIN_BACK}</div>`, `${state}: the way back alone in its row`);
    assert.equal(oneOpening(html, '<header class="ts-post__head">'), `<header class="ts-post__head">${MAIN_TITLE}${MAIN_META}</header>`, `${state}: the title and the dates, main’s, and nothing after them`);
    for (const gone of ['ts-post__count', 'ts-post__unwritten', 'ts-live-count', 'filled in.', MAIN_COUNT, MAIN_STATE]) assert.equal(count(html, gone), 0, `${state}: ${gone} — not drawn`);
    assert.match(html, new RegExp(`^<div class="ts-post ts-live" data-live-stop="[^"]+" data-live-stop-state="${state}">`), `${state}: the root keeps its state's hook`);
  }
  // THE VIEW names neither line's words, class or import; the hook stays.
  const view = code(VIEW);
  for (const gone of ['liveStateWords', 'stopWords', 'state.line', 'state.count', 'ts-post__count', 'ts-post__unwritten', 'ts-live-count']) assert.equal(count(view, gone), 0, `the view’s code names no ${gone}`);
  assert.equal(count(view, '<div className="ts-post ts-live" data-live-stop={stop.id} data-live-stop-state={stop.state}>'), 1, 'data-live-stop-state stays');
  // EACH LINE IN ITS PLACE, DATED: the words asked (:84), the stop's number (:147), the state's line (:155) — and the two imports only they read (:38, :43).
  assert.equal(wholeLine(VIEW, 84), "  // STOPPAGE-02 (2026-12-21): the state's line and its count — `const state = liveStateWords(stop);` — were asked here until then; the page draws neither now");
  assert.equal(wholeLine(VIEW, 147), "          {/* STOPPAGE-02 (Alex, 2026-12-21): the stop's number — `<p className=\"ts-post__count\">{stopWords(stop.number)}</p>` — stood here, beside the way back, until then */}");
  assert.equal(wholeLine(VIEW, 155), "            {/* STOPPAGE-02 (Alex, 2026-12-21): the state's line and its count — `<p className=\"ts-post__unwritten\">{state.line} <b className=\"ts-live-count\">{state.count}</b></p>` — stood here until then */}");
  assert.deepEqual([wholeLine(VIEW, 145).trim(), wholeLine(VIEW, 146).trim(), wholeLine(VIEW, 148).trim()], ['<div className="ts-post__crumb">', '<a href={POST_BACK_HREF} className="ts-post__back">{POST_BACK}</a>', '</div>'], 'the row holds the way back alone');
  assert.equal(codeLine(VIEW, 38).trimEnd(), '  liveSectionWords, liveShareWords, liveTileWords,');
  assert.match(wholeLine(VIEW, 38), / · STOPPAGE-02 \(2026-12-21\): liveStateWords, the state's line's, left it with the line$/);
  assert.equal(codeLine(VIEW, 43).trimEnd(), "import { listWords } from '@/lib/wasHereWords';");
  assert.match(wholeLine(VIEW, 43), /\/\/ STOPPAGE-02 \(2026-12-21\): stopWords, the stop's number beside the way back, left this list with it$/);
});

// ── S1 · THE SHARE'S WORDS ───────────────────────────────────────────────────────────────────────────────────────

test('S1 THE SHARE’S WORDS (RUN liveShareWords over the made-up stops): the whole budget — the stop’s budgetCents — and each account’s, in money words; the rate a day, its unit, the bar’s words and the foot as before; the two modes’ words, Total first; no note, no sum and no spent line — and the two words only they read left the leaf’s import list in place, dated', async () => {
  assert.deepEqual(LIVE_SHARE_MODES, { total: 'Total', daily: 'Daily' });
  assert.deepEqual(Object.keys(LIVE_SHARE_MODES), ['total', 'daily'], 'Total first');
  const lived = await stopOf(LIVED, DURING);
  const share = liveShareWords(lived);
  const rows = TOTALS.map(([, name, total], slot) => ({ slot, name, total, rate: ['$46.67', '$40.00', '$1.67', '$8.33', '$21.67'][slot], budgetCents: [42000, 36000, 1500, 7500, 19500][slot] }));
  assert.deepEqual(share, { label: LIVE_SHARE_LABEL, total: '$1,065.00', rate: '$118.33', unit: LIVE_SHARE_UNIT, modes: LIVE_SHARE_MODES, bar: 'Trip Flights · $46.67, Trip Lodging · $40.00, Trip Rides · $1.67, Trip Meals · $8.33, Trip Outings · $21.67', rows, rest: null });
  if (share === null) throw new Error('a budget a day');
  assert.equal(share.total, functionalMoneyWords(lived.budgetCents as number), 'the whole budget: the stop’s budgetCents, in money words');
  assert.deepEqual(share.rows.map((row) => row.total), share.rows.map((row) => functionalMoneyWords(row.budgetCents)), 'each account’s: its budget, in money words');
  // NO NOTE, NO SUM, NO SPENT LINE — the share's keys and a row's, in their order.
  assert.deepEqual(Object.keys(share), ['label', 'total', 'rate', 'unit', 'modes', 'bar', 'rows', 'rest']);
  for (const row of share.rows) assert.deepEqual(Object.keys(row), ['slot', 'name', 'total', 'rate', 'budgetCents']);
  // THE PLANNED TRIP: the same words, and the foot while it is coming up.
  assert.deepEqual(liveShareWords(await stopOf(TRIP, BEFORE)), { ...share, rest: { label: REST_LABEL, text: LIVE_REST_TEXT } });
  // THE LEAF: the words the note and the sum alone read left its import list, :37 in place — dated inside the braces, so the line still opens and ends as it did.
  const words = code(WORDS);
  assert.equal(codeLine(WORDS, 37).replace(/ +\}/, ' }'), "import { JOIN, REST_LABEL, ROUTINE_INTRO, SECTION_WORDS, TILE_LABELS, daysUnit, type StopAround } from './tripPostPageWords';");
  assert.match(wholeLine(WORDS, 37), /type StopAround \/\* STOPPAGE-02 \(2026-12-21\): daysWords and spreadWords left this list in place — the note's days and an account's sum over them, their one reader here, went \*\/ \} from '\.\/tripPostPageWords';$/);
  for (const gone of ['spreadWords', 'daysWords', 'spread over', 'liveSpentOfWords(account']) assert.equal(count(words, gone), 0, `the leaf’s code names no ${gone}`);
  assert.equal(count(words, "export const LIVE_SHARE_MODES = { total: 'Total', daily: 'Daily' } as const;"), 1, 'the modes’ words, typed once, in the words’ leaf');
  assert.equal(count(words, 'total: functionalMoneyWords(budgetCents), rate: functionalMoneyWords(rateCents(budgetCents, nights)), budgetCents }'), 1, 'a row: its total, then its rate a day');
  assert.equal(count(words, 'total: functionalMoneyWords(stop.budgetCents),'), 1, 'the whole: the stop’s budget');
  for (const gone of ['`sum`', '`spent`', '`note`']) assert.match(comments(WORDS), new RegExp(`STOPPAGE-02 \\((?:Alex, )?2026-12-21\\)[^\\n]*${gone}`), `${gone}: its dated line`);
});

// ── S2 · THE CARD, DRAWN ─────────────────────────────────────────────────────────────────────────────────────────

test('S2 THE CARD, DRAWN (RENDERED LiveShareDrawn in both modes, its handlers CALLED): the head’s row — main’s label left, Total then Daily right, each type="button" with aria-pressed, the mode on pressed; on Total the whole budget alone and each account its budget; on Daily the rate a day and its unit and each account its rate, main’s rows less the sum and the spent line; in both the bar and the foot as main draws them, and no note; a press calls onMode with its mode; its look on :277, in the live block', async () => {
  const lived = inkedOf(await stopOf(LIVED, DURING));
  const planned = inkedOf(await stopOf(TRIP, BEFORE));
  const totalRows = TOTALS.map(([ink, name, amount]) => rowHtml(ink, name, amount)).join('');
  // DAILY: main's rows, the sum and the spent line taken out — nothing else of a row changed.
  const dailyRows = MAIN_ROWS.map((row) => row.replace(/ <span class="ts-post-split__sum ts-live-split__sum">[^<]*<\/span>(?:<span class="ts-post-split__sum ts-live-split__spent">[^<]*<\/span>)?/, ''));
  assert.equal(dailyRows.filter((row, i) => row !== MAIN_ROWS[i]).length, 5, 'every row of main’s loses its sum (and its spent line, where it had one)');
  assert.equal(drawn(lived, 'daily'), `<div class="ts-post-card ts-post-card--stack">${headHtml('daily')}${MAIN_RATE}${MAIN_BAR}<div class="ts-post-split">${dailyRows.join('')}</div></div>`, 'Daily: the rate a day and its unit, each account its rate');
  // TOTAL: the whole budget alone, each account its budget.
  assert.equal(drawn(lived, 'total'), `<div class="ts-post-card ts-post-card--stack">${headHtml('total')}<p class="ts-post-rate">$1,065.00</p>${MAIN_BAR}<div class="ts-post-split">${totalRows}</div></div>`, 'Total: the whole budget alone, each account its budget');
  // THE FOOT while the stop is coming up — main's, in both modes.
  assert.equal(drawn(planned, 'total'), `<div class="ts-post-card ts-post-card--stack">${headHtml('total')}<p class="ts-post-rate">$1,065.00</p>${MAIN_BAR}<div class="ts-post-split">${totalRows}</div>${MAIN_REST}</div>`);
  assert.equal(drawn(planned, 'daily'), `<div class="ts-post-card ts-post-card--stack">${headHtml('daily')}${MAIN_RATE}${MAIN_BAR}<div class="ts-post-split">${dailyRows.join('')}</div>${MAIN_REST}</div>`);
  // NOTHING ELSE: no note, no sum, no spent line; no style attribute but the bar's parts' width.
  for (const html of [drawn(lived, 'total'), drawn(lived, 'daily'), drawn(planned, 'total'), drawn(planned, 'daily')]) {
    for (const gone of ['ts-post-rate__note', 'ts-post-split__sum', 'ts-live-split__sum', 'ts-live-split__spent', 'spread over', 'so far']) assert.equal(count(html, gone), 0, `${gone}: not drawn`);
    assert.equal(count(html, ' style="'), 5, 'the bar’s five parts alone wear a style attribute');
  }
  // A PRESS: each button calls onMode with its own mode, in the order they stand — whichever mode is on.
  for (const mode of ['total', 'daily'] as const) {
    const pressed: LiveShareMode[] = [];
    const buttons = reactElements(LiveShareDrawn({ share: lived, mode, onMode: (to) => { pressed.push(to); } })).filter((e) => e.type === 'button');
    assert.equal(buttons.length, 2);
    for (const button of buttons) (button.props as { onClick: () => void }).onClick();
    assert.deepEqual(pressed, ['total', 'daily'], `on ${mode}: Total, then Daily`);
  }
  // ITS LOOK (globals.css :277, in the live block): the head's row; the switch; each mode the page's tab pill (.ts-post-tab) at a smaller size; the mode on the tab on's violet fill and border, white ink.
  assert.deepEqual(ruleOn(277, '.ts-live .ts-live-share__head'), ['display: flex', 'align-items: center', 'justify-content: space-between', 'gap: 12px']);
  assert.deepEqual(ruleOn(277, '.ts-live .ts-live-share__modes'), ['display: flex', 'gap: 6px']);
  assert.deepEqual(ruleOn(277, '.ts-live .ts-live-share__mode'), ['box-sizing: border-box', 'flex: none', 'padding: 5px 14px', 'border: 1.5px solid var(--ts-fs-button-line)', 'border-radius: 999px', 'background-color: rgb(var(--ts-fs-white))', 'color: var(--ts-hero-violet-3)', 'font-size: 12px', 'line-height: 1.2', 'font-weight: 600', 'white-space: nowrap', 'cursor: pointer']);
  assert.deepEqual(ruleOn(277, '.ts-live .ts-live-share__mode--on'), ['border-color: var(--ts-hero-violet-2)', 'background-color: var(--ts-hero-violet-2)', 'color: rgb(var(--ts-fs-white))']);
  assert.match(wholeLine(GLOBALS, 277), /\/\* STOPPAGE-02 \(Alex, 2026-12-21\): BUDGET BY CATEGORY'S HEAD \(LiveShareCard\.tsx\) — [^*]*\*\/ \.ts-live \.ts-live-share__head \{/, 'its dated note, beside its rules');
});

// ── S3 · THE PAGE DRAWS IT ON TOTAL ──────────────────────────────────────────────────────────────────────────────

test('S3 THE PAGE DRAWS THE CARD ON TOTAL (RENDERED LiveStopView, the made-up stops): where the card stood — the costs’ last, after the ledger — the client piece on Total, each row its account’s ink; the view hands it the leaf’s words and the inks, and draws none of the card itself; the client piece holds one state, Total to start, imports no leaf as a value and types no word', async () => {
  for (const [plans, today] of [[LIVED, DURING], [TRIP, BEFORE]] as const) {
    const { stop, html } = await pageOf(plans, today);
    const costs = oneOpening(html, '<div class="ts-post-costs">');
    assert.ok(costs.endsWith(`${drawn(inkedOf(stop), 'total')}</div>`), `${stop.state}: the card on Total, the costs’ last`);
    assert.equal(count(html, '<div class="ts-post-card ts-post-card--stack">'), 1, 'one budget by category');
    assert.deepEqual([count(html, 'aria-pressed="true">Total</button>'), count(html, 'aria-pressed="false">Daily</button>'), count(html, '<button type="button" class="ts-live-share__mode')], [1, 1, 2], 'Total pressed, Daily not');
  }
  // THE VIEW, where the card stood (:288–:303 on main; :288–:289 now): a dated line, then the client piece handed the leaf's words, each row with its ink.
  assert.match(wholeLine(VIEW, 288), /^ {12}\{\/\* STOPPAGE-02 \(Alex, 2026-12-21\): the budget by category — LiveShareCard\.tsx, a client piece, opening on Total with a Total \/ Daily switch; [^*]*\*\/\}$/);
  assert.equal(codeLine(VIEW, 289), '            {share !== null && <LiveShareCard share={{ ...share, rows: share.rows.map((row) => ({ ...row, ink: slotInk(row.slot) })) }} />}');
  assert.ok(codeLine(VIEW, 49).startsWith("import StopSummaryPanel from './StopSummaryPanel'; import LiveShareCard from './LiveShareCard';"), ':49, on the panel’s own line, so no line below it moved');
  for (const gone of ['share.note', 'share.rate', 'row.sum', 'row.spent', 'ts-post-rate', 'ts-post-split', 'ts-post-bar--split', 'ts-post-rest--foot']) assert.equal(count(code(VIEW), gone), 0, `the view draws none of the card: ${gone}`);
  // THE CLIENT PIECE: 'use client'; react, and two types from the words' leaf; one state, Total to start; no word typed; no style attribute but the bar's parts'.
  const card = code(CARD);
  assert.match(card, /^'use client';\n/);
  const tree = ts.createSourceFile(CARD, card, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  assert.deepEqual(tree.statements.filter(ts.isImportDeclaration).map((node) => [node.moduleSpecifier.getText(tree), node.importClause !== undefined && node.importClause.isTypeOnly]), [["'react'", false], ["'@/lib/liveStopWords'", true]], 'react, and the leaf’s types alone');
  assert.deepEqual([count(card, 'useState<'), count(card, "useState<LiveShareMode>('total')")], [1, 1], 'one state: Total to start');
  const typed: string[] = [];
  const walk = (node: ts.Node): void => { if (ts.isJsxText(node) && node.getText(tree).trim() !== '') typed.push(node.getText(tree)); ts.forEachChild(node, walk); };
  walk(tree);
  assert.deepEqual(typed, [], 'no word typed in its markup');
  for (const word of [LIVE_SHARE_MODES.total, LIVE_SHARE_MODES.daily, LIVE_SHARE_LABEL, LIVE_SHARE_UNIT]) assert.equal(count(card, word), 0, `${word}: the leaf’s, not typed here`);
  assert.equal(count(card, 'style='), 1, 'no style attribute but the bar’s parts’ width');
});

// ── F1 · THE FIGURES ON A NARROW SCREEN ──────────────────────────────────────────────────────────────────────────

/** The live stop's block in globals.css, its comments set aside: from its first rule to body's. */
function liveBlock(): string {
  const css = code(GLOBALS);
  const at = css.indexOf('.ts-live .ts-live-split__spent {');
  const end = css.indexOf('\nbody {', at);
  assert.ok(at > -1 && end > at, 'one block, from its first rule to body’s');
  return css.slice(at, end);
}
/** A block's rules, read whole: each its @media (or none), its selector and its declarations. */
function rulesOf(block: string): { media: string; selector: string; decls: string[] }[] {
  const rules: { media: string; selector: string; decls: string[] }[] = [];
  const token = /\s*(?:(@media[^{]+)\{|([^{}@]+)\{([^{}]*)\}|(\}))/gy;
  let media = '';
  let at = 0;
  for (let m = token.exec(block); m !== null; m = token.exec(block)) {
    at = token.lastIndex;
    if (m[1] !== undefined) { assert.equal(media, '', 'no @media inside another'); media = m[1].trim(); continue; }
    if (m[4] !== undefined) { assert.notEqual(media, '', 'a brace closes an @media'); media = ''; continue; }
    rules.push({ media, selector: m[2].trim(), decls: m[3].split(';').map((decl) => decl.trim()).filter((decl) => decl !== '') });
  }
  assert.equal(block.slice(at).trim(), '', 'the block was read to its end');
  return rules;
}
/** The stylesheet's rules on one line of its code, as [selector, declarations] — comments set aside. */
const rulesOnLine = (line: number): [string, string[]][] => [...codeLine(GLOBALS, line).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2].split(';').map((d) => d.trim()).filter((d) => d !== '')]);
const ruleOn = (line: number, selector: string): string[] => one(rulesOnLine(line).filter(([s]) => s === selector), `rule ${selector} on :${line}`)[1];

const NARROW = '@media (max-width: 1023.98px)';
const SHARE_SELECTORS = ['.ts-live .ts-live-share__head', '.ts-live .ts-live-share__modes', '.ts-live .ts-live-share__mode', '.ts-live .ts-live-share__mode--on'];
const WHATSAPP = '.ts-live .ts-live-events__whatsapp'; const BUTTONS = '.ts-live .ts-live-events__buttons';
/** sha256 of every rule of main's live block (1cfd0767) — each [its @media, its selector, its declarations] as JSON, one a line, in order — but the WhatsApp button's and its row's, which W1 holds. */
const MAIN_OTHER_RULES_SHA256 = 'bd15368467f435cd58f092c7dbb0285e63dd7d46126232da360df4129ab28cfc';

test('F1 THE FIGURES ON A NARROW SCREEN (globals.css, the live block): under 1024px exactly two rules — the lines one column, no row gap; a word 8px under the amount above it — inside @media (max-width: 1023.98px), on :277, after the figures’ own rules (:250) and before the block’s hover and reduced-motion rules; at 1024px and wider nothing changes: every other rule of the block as main has it; its laws kept', () => {
  const block = liveBlock();
  const rules = rulesOf(block);
  const narrow = rules.filter((rule) => rule.media === NARROW);
  assert.deepEqual(narrow.map((rule) => [rule.selector, rule.decls]), [
    ['.ts-live .ts-live-figure__lines', ['grid-template-columns: minmax(0, 1fr)', 'row-gap: 0']],
    ['.ts-live .ts-live-figure__amount + .ts-live-figure__word', ['margin-top: 8px']],
  ], 'exactly the two');
  assert.equal(count(block, NARROW), 1, 'one such @media in the block');
  // ON :277, its own rule first: after the figures' rules on :250, whose weight it shares, so it wins under 1024px — and before the block's two last @media.
  const line = codeLine(GLOBALS, 277);
  assert.ok(line.startsWith('.ts-live .ts-live-split__sum { display: block; margin-top: 2px; }'), ':277 in place, its own rule first');
  assert.ok(line.endsWith(`${NARROW} { .ts-live .ts-live-figure__lines { grid-template-columns: minmax(0, 1fr); row-gap: 0; } .ts-live .ts-live-figure__amount + .ts-live-figure__word { margin-top: 8px; } }`), 'the @media closes the line');
  const at = (media: string, selector: string): number => rules.findIndex((rule) => rule.media === media && rule.selector === selector);
  assert.ok(at('', '.ts-live .ts-live-figure__lines') < at(NARROW, '.ts-live .ts-live-figure__lines') && at('', '.ts-live .ts-live-figure__word') < at(NARROW, '.ts-live .ts-live-figure__amount + .ts-live-figure__word'), 'after the rules it narrows');
  assert.ok(at(NARROW, '.ts-live .ts-live-figure__amount + .ts-live-figure__word') < rules.findIndex((rule) => rule.media === '@media (hover: hover)'), 'before the block’s hover and reduced-motion rules');
  assert.match(wholeLine(GLOBALS, 277), /\/\* STOPPAGE-02 \(Alex, 2026-12-21\): THE FIGURES ON NARROW SCREENS — under 1024px, each figure's word above its amount: [^*]*\*\/ @media \(max-width: 1023\.98px\) \{/, 'its dated note, beside it');
  // AT 1024px AND WIDER NOTHING CHANGES: every other rule of the block as main has it — this step's own six, and the WhatsApp button's and its row's (W1) set aside.
  const others = rules.filter((rule) => rule.media !== NARROW && !SHARE_SELECTORS.includes(rule.selector) && rule.selector !== WHATSAPP && rule.selector !== BUTTONS);
  assert.equal(others.length, 104, 'main’s 106, less the WhatsApp button’s and its row’s');
  assert.equal(sha256(others.map((rule) => JSON.stringify([rule.media, rule.selector, rule.decls])).join('\n')), MAIN_OTHER_RULES_SHA256, 'every other rule of the block, main’s, in its order');
  assert.deepEqual(rules.filter((rule) => SHARE_SELECTORS.includes(rule.selector)).map((rule) => rule.media), ['', '', '', ''], 'the card’s four, at every width');
  // ITS LAWS: each new selector the live stop's own, no attribute and no id; every token read one :root holds.
  for (const rule of [...narrow, ...rules.filter((r) => SHARE_SELECTORS.includes(r.selector))]) {
    assert.match(rule.selector, /^\.ts-live /, `${rule.selector}: begins at the page’s root class`);
    for (const m of rule.selector.matchAll(/\.([A-Za-z][\w-]*)/g)) assert.match(m[1], /^ts-live(?:$|[-_])/, `${rule.selector}: .${m[1]} is the live stop’s`);
    assert.ok(!rule.selector.includes('[') && !rule.selector.includes('#'), `${rule.selector}: no attribute, no id`);
    assert.doesNotMatch(rule.decls.join(';'), /#|rgba?\(\s*[\d.]|!important|url\(/, `${rule.selector}: no hex, no rgb value, no !important, no file`);
  }
  assert.match(block.slice(block.lastIndexOf('@media')), /^@media \(prefers-reduced-motion: reduce\) \{/, 'the block’s last @media is still the reduced-motion one');
});

// ── W1 · THE WHATSAPP RULE ───────────────────────────────────────────────────────────────────────────────────────

/** The WhatsApp button's rule on main (1cfd0767), in its order — the Instagram bubble's, but its green. */
const MAIN_WHATSAPP = ['display: flex', 'align-items: center', 'justify-content: center', 'gap: 7px', 'min-width: 0', 'min-height: 36px', 'padding: 6px 16px', 'box-sizing: border-box', 'border-radius: 999px', 'background-color: #25D366', 'font-family: var(--font-mono)', 'font-size: 12px', 'font-weight: 600', 'letter-spacing: 0.06em', 'color: rgb(var(--ts-fs-white))', 'text-decoration: none'];
/** The three values this step changed, each from main's to its own. */
const CHANGED: ReadonlyMap<string, string> = new Map([['gap: 7px', 'gap: 6px'], ['padding: 6px 16px', 'padding: 6px 10px'], ['letter-spacing: 0.06em', 'letter-spacing: 0']]);
/** The buttons' row on main (1cfd0767), in its order — CARDS-01's rule: its cells equal, whatever each holds. */
const MAIN_BUTTONS = ['display: grid', 'grid-auto-flow: column', 'grid-auto-columns: 1fr', 'gap: 8px'];

test('W1 THE WHATSAPP RULE AND ITS ROW (globals.css :248, in place): its declarations in order are main’s with exactly three values changed — gap 6px, padding 6px 10px, letter-spacing 0 — a dated note beside it on its line; the words’ rule and the mark’s as main has them; the buttons’ row (Alex, 2026-12-22) main’s with exactly one value changed — grid-auto-columns minmax(min-content, 1fr) for 1fr: each cell at least as wide as what it holds, equal when there is room — a dated note beside it on its line; the cell’s markup, its word and its green as main draws them', () => {
  const rule = ruleOn(248, WHATSAPP);
  assert.deepEqual(rule, MAIN_WHATSAPP.map((decl) => CHANGED.get(decl) ?? decl), 'main’s, in its order, the three changed');
  assert.deepEqual(rule.filter((decl, i) => decl !== MAIN_WHATSAPP[i]), ['gap: 6px', 'padding: 6px 10px', 'letter-spacing: 0'], 'exactly three');
  assert.deepEqual(ruleOn(248, `${WHATSAPP}-words`), ['min-width: 0', 'overflow: hidden', 'text-overflow: ellipsis', 'white-space: nowrap'], 'the words’ rule, main’s');
  assert.deepEqual(ruleOn(248, `${WHATSAPP}-mark`), ['flex: none', 'width: 16px', 'height: 16px', 'background-color: currentColor', 'mask: url(/logos/whatsapp.svg) center / contain no-repeat'], 'the mark’s rule, main’s');
  assert.deepEqual(rulesOnLine(248).map(([selector]) => selector).slice(-3), [WHATSAPP, `${WHATSAPP}-mark`, `${WHATSAPP}-words`], 'in place: the last three of the card’s line, as on main');
  assert.match(wholeLine(GLOBALS, 248), /letter-spacing: 0; color: rgb\(var\(--ts-fs-white\)\); text-decoration: none; \} \/\* STOPPAGE-02 \(Alex, 2026-12-21\): gap 7px, padding 6px 16px and letter-spacing 0\.06em stood in this rule until then, the Instagram bubble's own three — [^*]*\*\/ \.ts-live \.ts-live-events__whatsapp-mark \{/, 'its dated note, beside it on its line: what stood there and why');
  // THE BUTTONS' ROW (Alex, 2026-12-22): each cell at least as wide as what it holds, and equal when there is room — main's rule, its one value changed.
  const row = ruleOn(248, BUTTONS);
  assert.deepEqual(row, MAIN_BUTTONS.map((decl) => (decl === 'grid-auto-columns: 1fr' ? 'grid-auto-columns: minmax(min-content, 1fr)' : decl)), 'the row’s rule: main’s, in its order, its one value changed');
  assert.deepEqual(row.filter((decl, i) => decl !== MAIN_BUTTONS[i]), ['grid-auto-columns: minmax(min-content, 1fr)'], 'exactly one');
  assert.match(wholeLine(GLOBALS, 248), /grid-auto-columns: minmax\(min-content, 1fr\); gap: 8px; \} \/\* STOPPAGE-02 \(Alex, 2026-12-22\): grid-auto-columns: 1fr stood in this rule until then — [^*]*\*\/ \.ts-live \.ts-live-events__buttons > \* \{/, 'its dated note, beside it on its line: what stood there and why');
  // NOTHING ELSE OF THE BUTTON: its markup, its word and its green.
  assert.equal(LIVE_EVENTS_WHATSAPP, 'WhatsApp');
  assert.equal(renderToStaticMarkup(React.createElement(WhatsAppCell, { href: LINK, words: LIVE_EVENTS_WHATSAPP })), MAIN_CELL, 'the cell, main’s');
});

// ── D1 · A DAY'S FLIGHT AND STAY ON TOP ──────────────────────────────────────────────────────────────────────────
//
// A row as the reader hands one — every fact made up; an item's clock set as the reader sets it (liveStops.ts liveDayItemsOf): a
// flight's its landing, any other row's its start.

const D = '2027-05-12';
const NEXT = '2027-05-13'; const LATER = '2027-05-15';
const rowOf = (over: Partial<LiveStopRow>): LiveStopRow => ({
  day: D, endDay: D, start: null, end: null, category: 'Trip Outings', kind: 'Outing', items: null, vendor: null, tag: null, via: null, viaTag: null, why: null, went: PLANNED_WORD, stars: null,
  budgetCents: null, actualCents: null, varianceCents: null, covers: null, dailyCostCents: null, notes: null, what: null, booking: false, stay: false, inDay: true, host: null, ...over,
});
const dayItem = (over: Partial<LiveStopRow>): LiveDayItem => { const row = rowOf({ ...over, inDay: true }); return { row, cost: null, clock: row.start }; };
const costItem = (role: LiveStopRole, over: Partial<LiveStopRow>): LiveDayItem => { const row = rowOf({ ...over, inDay: false, stay: role === 'stay' }); return { row, cost: { role, row, paidCents: null }, clock: role === 'flight' ? row.end : row.start }; };
/** The made-up day: a flight 08:10–11:40, landing at 11:40, a ride 11:40–13:20, a stay from 13:20 to 10:30 the next day, a dinner 19:30–21:15. */
const FLIGHT_IN = costItem('flight', { category: 'Trip Flights', kind: 'Flight', vendor: 'Made-up Air', start: '08:10', end: '11:40' });
const RIDE = costItem('ground', { category: 'Trip Rides', kind: 'Harbor Taxi', start: '11:40', end: '13:20' });
const STAY_IN = costItem('stay', { category: 'Trip Lodging', kind: 'Bunk Room', vendor: 'Made-up Bunks', endDay: NEXT, start: '13:20', end: '10:30' });
const DINNER = dayItem({ category: 'Trip Meals', kind: 'Dinner', vendor: 'Made-up Grill', start: '19:30', end: '21:15' });
/** A rental: a ground cost row that runs past its day. */
const RENTAL = costItem('ground', { category: 'Trip Rides', kind: 'Scooter Rental', endDay: LATER, start: '12:30', end: '10:00' });
const DOOR = { tab: 'Made-up tab', href: '#made-up-door' };
const barsOf = (items: readonly LiveDayItem[]): LiveDayBars => liveDayBarsOf(items, () => null, DOOR);
/** Each item as [its name, its shape, rowFrom, rowTo, colFrom, colSpan, its when]. */
const placesOf = (bars: LiveDayBars): (string | number | null)[][] => bars.items.map((item) => [item.name, item.shape, item.at.rowFrom, item.at.rowTo, item.at.colFrom, item.at.colSpan, item.when]);

test('D1 A DAY’S FLIGHT AND STAY ON TOP (RUN the bars’ leaf over a made-up day; RENDERED, the lived trip’s first day): a flight 08:10–11:40, landing at 11:40, and a stay from 13:20 to 10:30 the next day stand on top of it, in the day’s order, full width, each its when; a ride 11:40–13:20 and a dinner 19:30–21:15 each full width below them; a rental — a ground cost row that runs past its day — is still the calendar’s marker, in a lane; on the page the stay’s check-in on top, full width, its words main’s; the rule as written, and in the leaf’s header, dated', async () => {
  const day = barsOf([FLIGHT_IN, RIDE, STAY_IN, DINNER]);
  assert.equal(day.columns, 1, 'one column: nothing stands beside another');
  assert.deepEqual(placesOf(day), [
    ['Made-up Air', 'top', 1, 2, 2, 1, '11:40am'],
    ['Harbor Taxi', 'bar', 43, 143, 2, 1, '11:40am–1:20pm'],
    ['Made-up Bunks', 'top', 2, 3, 2, 1, '1:20pm'],
    ['Made-up Grill', 'bar', 513, 618, 2, 1, '7:30–9:15pm'],
  ], 'the flight and the stay on top, in the day’s order, each its when; the ride and the dinner below, full width');
  assert.deepEqual(day.hours.map((hour) => [hour.rowFrom, hour.rowTo]), [[3, 63], [63, 123], [123, 183], [183, 243], [243, 303], [303, 363], [363, 423], [423, 483], [483, 543], [543, 603], [603, 663], [663, 664]], 'the hours start under the two on top: the first at row 3, one every sixty rows, the last a closing line');
  // THE RENTAL: still the calendar's marker, in a lane beside the ride; the flight, the stay and the dinner full width.
  const rental = barsOf([FLIGHT_IN, RIDE, RENTAL, STAY_IN, DINNER]);
  assert.equal(rental.columns, 2);
  assert.deepEqual(placesOf(rental), [
    ['Made-up Air', 'top', 1, 2, 2, 2, '11:40am'],
    ['Harbor Taxi', 'bar', 43, 143, 2, 1, '11:40am–1:20pm'],
    ['Scooter Rental', 'mark', 93, 123, 3, 1, '12:30pm'],
    ['Made-up Bunks', 'top', 2, 3, 2, 2, '1:20pm'],
    ['Made-up Grill', 'bar', 513, 618, 2, 2, '7:30–9:15pm'],
  ], 'the rental a mark at 12:30pm in the second lane, beside the ride');
  // A FLIGHT OR A STAY ON ITS OWN DAY, alone — on top all the same, its when kept: the flight's its landing, the stay's its start.
  assert.deepEqual(placesOf(barsOf([costItem('flight', { category: 'Trip Flights', kind: 'Flight', start: '09:00', end: '13:00' })])), [['Flight', 'top', 1, 2, 2, 1, '1pm']]);
  assert.deepEqual(placesOf(barsOf([costItem('stay', { category: 'Trip Lodging', kind: 'Bunk Room', start: '15:00', end: '17:00' })])), [['Bunk Room', 'top', 1, 2, 2, 1, '3pm']]);
  // THE RULE, AS WRITTEN — and in the leaf's header, dated.
  assert.equal(count(code(LEAF), "  const endsLater = item.row.endDay > item.row.day;\n  if (item.cost !== null && (item.cost.role === 'flight' || item.cost.role === 'stay')) return null;\n  if (item.cost !== null && endsLater) return blockExtent(clock, null);\n"), 1, 'rule 2, then rule 3');
  assert.match(comments(LEAF), /2\. it is a cost row of role 'flight' or 'stay' → NO EXTENT: on top of its day, full width, its when kept \(STOPPAGE-02, Alex,\n \*\s+2026-12-21: rule 2 split/);
  assert.match(comments(LEAF), /3\. it is any other cost row whose endDay is after its day \(a rental\)\n \*\s+→ blockExtent\(its clock, no end\): the calendar's marker/);
  // THE PAGE: the lived trip's first day, the stay's check-in day — the stay on top, full width (main: the marker, in the second of two lanes); its words main's.
  const { html } = await pageOf(LIVED, DURING);
  const bars = oneOpening(oneOpening(html, '<div class="ts-post-entry" data-live-day="2027-03-04"'), '<ol class="ts-live-words ts-live-bars"');
  assert.ok(bars.startsWith('<ol class="ts-live-words ts-live-bars" style="grid-template-columns:var(--ts-live-hours) repeat(1, minmax(0, 1fr))">'), 'one column');
  assert.deepEqual(wearing(bars, 'li', 'ts-live-bars__bar--top'), [`<li class="ts-live-words__item ts-live-bars__bar ts-live-bars__bar--top ts-live-bars__ink--plain" data-live-word="true" style="grid-row:1 / 2;grid-column:2 / span 1">${MAIN_STAY_WORDS}</li>`], 'the stay on top, full width, its words main’s');
  assert.deepEqual([...new Set([...bars.matchAll(/grid-column:([^";]+)/g)].map((m) => m[1]))], ['2 / span 1'], 'every item full width');
});
