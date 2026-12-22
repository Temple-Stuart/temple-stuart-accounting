/**
 * MYTIME-01 (2026-12-08) — A LIVE STOP'S TIME AS EACH TYPE'S SHARE OF THE WHOLE STAY, AND ITS BOOKINGS AS TOTALS WITH THE DAILY AMOUNT UNDER THEM.
 *
 *   THE PERCENT     each TYPE's minutes a day ÷ every type's minutes a day of every account of the stop, × 100 — a whole percent, half up, once,
 *                   worked out in the reader (src/lib/liveStops.ts hoursOf) from the bar's own minutes; a sliver that rounds to 0 is "under 1%".
 *   THE WORDS       a key line is its TYPE and its percent; the bar's words are the key's lines, in the bar's order; the day's title and its line
 *                   are "How I spend my time." and "Where my hours go across the whole stay, by type." when a day holds hours — the count of the
 *                   parts and the typed post's line when none does.
 *   THE TILES       each of the four its total; its grey line its daily amount — the stay's a night, then its nights; ground transport's a day,
 *                   averaged over its days; the fixed bookings' a day, then their names; the flight's vendor, as it was. No night: no daily
 *                   amount, and no empty part in its place. No total: not in the log, in words.
 *   THE FIXED RATE  the fixed bookings' daily amount by aNight — their sum ÷ the stop's nights, half up, once.
 *   THE KEY, THE LINES THAT DO NOT MOVE, THE WORDS ADD NOTHING UP, GONE.
 *
 * Made-up everything, through ./liveStopFixture.ts — the sheet the Time sheet's own answer function builds over a stand-in client: a made-up
 * cabin of four nights, a made-up flight, ride and tour, and four made-up kinds of a day. Sources read through code() and comments() alone (and
 * rejoin for a whole line); files found with readdirSync and statSync. No database, no request, no clock.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments, functionBody, rejoin } from '../sourceText';
import { DURING, FROM, TYPED, liveOf, onlyStop, type Plan } from './liveStopFixture';
import type { LiveStop, LiveStopsAnswer } from '../liveStops';
import {
  LIVE_TILE_LABELS, LIVE_TIME_INTRO, LIVE_TIME_TITLE, LiveStopWordsError, liveHoursBarWords, liveHoursKeyWords, livePercentWords, liveSectionWords,
  liveStopsAround, liveTileWords,
} from '../liveStopWords';
import { ROUTINE_INTRO, TILE_LABELS } from '../tripPostPageWords';
import { NOT_IN_LOG, STOP_COST_LABELS } from '../tripPostWords';
import { rateCents } from '../tripFigures';
import LiveStopView from '@/components/trip/LiveStopView';

Object.assign(globalThis, { React });

const READER = 'src/lib/liveStops.ts';
const WORDS = 'src/lib/liveStopWords.ts';
const VIEW = 'src/components/trip/LiveStopView.tsx';
const LOAD = 'src/lib/liveStopsLoad.ts';
const SELF = 'src/lib/__tests__/myTime01.test.ts';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
/** A file whole, both halves put back — to read one of its lines as it stands. */
const whole = (file: string): string => rejoin(code(file), comments(file));
/** Every .ts and .tsx file under a directory, tests aside. */
const sourceFiles = (dir: string): string[] => readdirSync(join(process.cwd(), dir)).flatMap((name) => {
  const path = `${dir}/${name}`;
  return statSync(join(process.cwd(), path)).isDirectory() ? (name === '__tests__' || name === 'node_modules' ? [] : sourceFiles(path)) : /\.tsx?$/.test(name) ? [path] : [];
});
const thrown = (run: () => unknown): unknown => {
  try {
    run();
  } catch (error) {
    return error;
  }
  return assert.fail('it was not refused');
};
const pageOf = (answer: LiveStopsAnswer): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: onlyStop(answer), readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null, reels: [] })); // PASTLIVE-01 (2026-12-08): the view's required `own` — a typed stop's own parts; none here // REELS-01 (2026-12-22): `reels: []` — the stop's reel series, none; a required prop of the view
const sectionOf = (page: string, id: string): string => {
  const at = page.indexOf(`<section id="${id}"`);
  assert.ok(at > -1, `the section ${id}`);
  return page.slice(at, page.indexOf('</section>', at) + '</section>'.length);
};
/** The drawn figures: each its label, its Budget, its Actual and its bubble's name (null with none) — or its label and its words. STOPPAGE-01 (2026-12-21): each its label, its value and its grey line (null with none) until then. */
const tilesOf = (page: string): (string | null)[][] => [...page.matchAll(/<div class="ts-post-tile"><div class="ts-live-figure__head"><p class="ts-post-tile__label">([^<]*)<\/p>(?:<p class="ts-live-figure__bubble [^"]*" aria-label="([^"]*)">.*?<\/p>)?<\/div>(?:<p class="ts-post-tile__value ts-post-tile__value--words">([^<]*)<\/p>|<dl class="ts-live-figure__lines"><dt class="ts-live-figure__word">Budget<\/dt><dd class="[^"]*">([^<]*)<\/dd><dt class="ts-live-figure__word">Actual<\/dt><dd class="[^"]*">([^<]*)<\/dd><\/dl>)<\/div>/g)].map((m) => (m[3] !== undefined ? [m[1], m[3]] : [m[1], m[4], m[5], m[2] === undefined ? null : m[2]]));
const tileWordsOf = (stop: Pick<LiveStop, 'four'>): (string | null)[][] => liveTileWords(stop).map((tile) => (tile.kind === 'none' ? [tile.label, tile.text] : [tile.label, tile.budget.text, tile.actual.text, tile.bubble === null ? null : tile.bubble.name])); // STOPPAGE-01 (2026-12-21): as tilesOf reads the page — Pick<LiveStop, 'four' | 'nights' | 'costs'> and [tile.label, tile.value.text, tile.note] until then

// ── THE MADE-UP STOPS ────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Four nights: the cabin's days 2027-03-04 to 2027-03-07. */
const NIGHTS: readonly [string, string] = [FROM, '2027-03-08'];
const DAYS = ['2027-03-04', '2027-03-05', '2027-03-06', '2027-03-07'];
const CABIN: Plan = { id: 'cabin', kind: 'Dune Cabin', account: '9200', day: FROM, start: '15:00', minutes: null, dollars: 300, covers: NIGHTS, vendor: { name: 'Dune Cabin' } };
/** One kind at one clock on every day of the four. */
const daily = (kind: string, account: string, start: string, minutes: number): Plan[] => DAYS.map((day) => ({ id: `${kind}-${day}`, kind, account, day, start, minutes, dollars: 5 }));
/** THE TIME: a walk of 250 minutes and the pools' 30 (the outings), a soup of 120 (the meals), every day — 400 minutes a day across two accounts. */
const THREE: readonly Plan[] = [CABIN, ...daily('Tide Walk', '9960', '07:00', 250), ...daily('Kelp Soup', '9500', '12:00', 120), ...daily('Rock Pools', '9960', '15:00', 30)];
/** A SLIVER: a tea of four minutes on one day of the four — one minute a day beside the 400. */
const SLIVER: readonly Plan[] = [...THREE, { id: 'sea-tea', kind: 'Sea Tea', account: '9500', day: FROM, start: '16:00', minutes: 4, dollars: 2 }];
/** NO HOURS: a market on its date and a walk with one clock alone — two parts, no minutes. */
const NO_HOURS: readonly Plan[] = [CABIN, { id: 'market', kind: 'Shell Market', account: '9500', day: '2027-03-05', start: null, minutes: null, dollars: 6 }, { id: 'pier', kind: 'Pier Walk', account: '9960', day: '2027-03-06', start: '09:00', minutes: null, dollars: 4 }];
/** THE TILES: a flight in the day before, the cabin, a taxi on a date, a tour booked for two days. */
const GANNET: Plan = { id: 'gannet', kind: 'Flight', account: '9100', day: '2027-03-03', start: '09:00', minutes: 180, dollars: 275, covers: NIGHTS, vendor: { name: 'Gannet Air' } };
const TAXI: Plan = { id: 'taxi', kind: 'Cliff Taxi', account: '9600', day: '2027-03-05', start: null, minutes: null, dollars: 18 };
const TOUR: Plan = { id: 'tour', kind: 'Kelp Tour', account: '9960', day: '2027-03-05', start: '09:00', minutes: 60, dollars: 47, covers: ['2027-03-05', '2027-03-07'] };
const TILES: readonly Plan[] = [GANNET, CABIN, TAXI, TOUR];
/** The flight paid two cents over its budget, read on a day of the stay: the fixed bookings' 64002 cents over four nights is 16000.5 a day. */
const PAID: readonly Plan[] = [{ ...GANNET, record: { outcome: 'done', cents: 27502 } }, CABIN, TAXI, TOUR];
/** STOPPAGE-01 (2026-12-21): each its Budget and its Actual, nothing paid, no bubble — each its total and its grey line until then: 'Budget · Gannet Air', 'Budget · $75.00 a night · 4 nights', 'Budget · $4.50 a day, averaged over 4 days', 'Budget · $160.00 a day · flight in + stay + kelp tour + ground transport'. */
const TILES_WANT = [
  ['Flight', '$275.00', '–', null],
  ['Stay', '$300.00', '–', null],
  ['Ground transport', '$18.00', '–', null],
  ['Fixed bookings', '$640.00', '–', null],
];

// ── THE PERCENT ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('P1 THE PERCENT each TYPE’s minutes a day ÷ every type’s of every account, × 100, a whole percent, half up, once — 250 of 400 is 62.5, so 63; 30 of 400 is 7.5, so 8; 120 of 400, 30 — each rounded alone, so the three say 101; a key line its TYPE and its percent, word for word; the bar’s words its key lines, in the bar’s order', async () => {
  const stop = onlyStop(await liveOf(THREE));
  assert.deepEqual(stop.hours, [
    { category: 'Trip Meals', types: [{ kind: 'Kelp Soup', minutes: 120, percent: 30 }] },
    { category: 'Trip Outings', types: [{ kind: 'Tide Walk', minutes: 250, percent: 63 }, { kind: 'Rock Pools', minutes: 30, percent: 8 }] },
  ]);
  const types = stop.hours.flatMap((account) => account.types);
  assert.equal(types.reduce((sum, type) => sum + type.percent, 0), 101, 'each rounded once, alone — nothing is forced to 100');
  assert.deepEqual(types.map(liveHoursKeyWords), ['Kelp Soup · 30%', 'Tide Walk · 63%', 'Rock Pools · 8%']);
  assert.equal(liveHoursBarWords(stop.hours), 'Kelp Soup · 30%, Tide Walk · 63%, Rock Pools · 8%');
});

test('P2 A SLIVER a TYPE whose share rounds to 0 — one minute a day of 401 — is "under 1%", never "0%"; the others are shares of the 401 too; livePercentWords says a whole percent, and refuses anything else by name', async () => {
  const stop = onlyStop(await liveOf(SLIVER));
  assert.deepEqual(stop.hours.flatMap((account) => account.types.map((type) => [type.kind, type.minutes, type.percent])), [['Kelp Soup', 120, 30], ['Sea Tea', 1, 0], ['Tide Walk', 250, 62], ['Rock Pools', 30, 7]]);
  assert.deepEqual(stop.hours.flatMap((account) => account.types.map(liveHoursKeyWords)), ['Kelp Soup · 30%', 'Sea Tea · under 1%', 'Tide Walk · 62%', 'Rock Pools · 7%']);
  assert.equal(liveHoursBarWords(stop.hours), 'Kelp Soup · 30%, Sea Tea · under 1%, Tide Walk · 62%, Rock Pools · 7%');
  assert.deepEqual([livePercentWords(63, 250), livePercentWords(1, 3), livePercentWords(100, 5), livePercentWords(0, 1)], ['63%', '1%', '100%', 'under 1%']);
  for (const [percent, minutes] of [[-1, 5], [101, 5], [2.5, 5], [5, -1], [5, 1.5], [Number.NaN, 5]]) {
    const error = thrown(() => livePercentWords(percent, minutes));
    assert.ok(error instanceof LiveStopWordsError && error.message === `livePercentWords: ${String(percent)} of ${String(minutes)} minutes is not a whole percent from 0 to 100 of whole minutes`, `${percent} of ${minutes}: refused by name`);
  }
});

test('P3 FROM THE BAR’S MINUTES the drawn bar holds a block a TYPE, as wide as its minutes a day; each key line’s percent is its block’s width × 100 ÷ every block’s width, half up — the bar and the key agree; the bar’s label is its key lines', async () => {
  const routine = sectionOf(pageOf(await liveOf(SLIVER)), 'live-routine');
  const bar = /<div class="ts-post-bar" role="img" aria-label="([^"]*)">(.*?)<\/div>/.exec(routine) ?? assert.fail('the bar');
  const widths = [...bar[2].matchAll(/<span class="ts-post-bar__part ts-post-ink--[a-z]+" style="flex-grow:(\d+)"><\/span>/g)].map((m) => Number(m[1]));
  assert.deepEqual(widths, [120, 1, 250, 30], 'a block a TYPE, as wide as its minutes a day');
  const all = widths.reduce((sum, width) => sum + width, 0);
  const lines = [...routine.matchAll(/<li class="ts-post-key__item"><span class="ts-post-dot ts-post-ink--[a-z]+" aria-hidden="true"><\/span>([^<]*)<\/li>/g)].map((m) => m[1]);
  assert.deepEqual(lines, ['Kelp Soup · 30%', 'Sea Tea · under 1%', 'Tide Walk · 62%', 'Rock Pools · 7%']);
  assert.deepEqual(lines.map((line) => line.split(' · ')[1]), widths.map((width) => (rateCents(width * 100, all) === 0 ? 'under 1%' : `${rateCents(width * 100, all)}%`)), 'each line’s percent from the bar’s own widths');
  assert.equal(bar[1], lines.join(', '), 'the bar’s label: its key lines, in its order');
});

test('P4 EVERY ACCOUNT’S MINUTES the percent is a share of the stop’s whole time, every account’s types together — the soup, alone in its account, is 30%, not 100%; the reader works it out once, in hoursOf, after every account’s minutes are known', async () => {
  const stop = onlyStop(await liveOf(THREE));
  const all = stop.hours.reduce((sum, account) => sum + account.types.reduce((within, type) => within + type.minutes, 0), 0);
  assert.equal(all, 400);
  for (const type of stop.hours.flatMap((account) => account.types)) assert.equal(type.percent, rateCents(type.minutes * 100, all), `${type.kind}: a share of the 400`);
  assert.deepEqual([stop.hours.map((account) => account.types.length), stop.hours[0].types[0].percent], [[1, 2], 30], 'the soup alone in its account: 30% of every account’s minutes, not 100% of its own');
  const reader = code(READER);
  assert.equal(count(reader, 'percent: rateCents(type.minutes * 100, all)'), 1, 'worked out once, in the reader');
  assert.equal(count(reader, 'const all = timed.reduce((sum, account) => sum + account.types.reduce((within, type) => within + type.minutes, 0), 0);'), 1, 'over every account’s types');
});

// ── THE TITLE ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('T1 THE TITLE AND ITS LINE when a day holds hours: "How I spend my time." and "Where my hours go across the whole stay, by type." — no hour count; when none does: the count of the parts in words and the typed post’s line, as they were; drawn so (STOPPAGE-01, 2026-12-21: the line drawn no more — that check went, PINS-01); typed once, in the words', async () => {
  assert.deepEqual([LIVE_TIME_TITLE, LIVE_TIME_INTRO], ['How I spend my time.', 'Where my hours go across the whole stay, by type.']);
  const timed = liveSectionWords('routine', onlyStop(await liveOf(THREE)));
  assert.deepEqual([timed.title, timed.intro], [LIVE_TIME_TITLE, LIVE_TIME_INTRO]);
  assert.doesNotMatch(timed.title, /\d|hour|minute/, 'no hour count');
  const none = onlyStop(await liveOf(NO_HOURS));
  assert.deepEqual([none.hours, none.parts.length], [[], 2], 'two parts, no hours');
  const untimed = liveSectionWords('routine', none);
  assert.deepEqual([untimed.title, untimed.intro], ['Two things a day.', ROUTINE_INTRO]);
  // STOPPAGE-01 (2026-12-21): 'drawn: the title, then its line' went — the view draws no section's line now (LiveStopView.tsx :105, BLOG-LIVE-01's line, which MYTIME-01 never changed): removed, not re-pointed (PINS-01); the words stay, unread
  assert.deepEqual([count(code(WORDS), "'How I spend my time.'"), count(code(WORDS), "'Where my hours go across the whole stay, by type.'"), count(code(VIEW), 'How I spend'), count(code(VIEW), 'Where my hours')], [1, 1, 0, 0], 'typed once, in the words; the view types neither');
});

// ── THE TILES ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('F1 THE TILES each of the four its total, under the live page’s own labels — Flight · Stay · Ground transport · Fixed bookings, read from the typed words; its grey line, word for word: the stay’s amount a night, then its nights; ground transport’s a day, averaged over its days; the fixed bookings’ a day, then their names; the flight’s vendor, as it was; drawn so (STOPPAGE-01, 2026-12-21: each its Budget, its Actual and its bubble — the total and the grey line went; the reader’s four unpinned here, PINS-01)', async () => {
  assert.deepEqual(LIVE_TILE_LABELS, { flight: TILE_LABELS.flight, stay: STOP_COST_LABELS.stay, ground: STOP_COST_LABELS.moto, fixed: TILE_LABELS.fixed });
  assert.deepEqual(Object.values(LIVE_TILE_LABELS), ['Flight', 'Stay', 'Ground transport', 'Fixed bookings']);
  const answer = await liveOf(TILES);
  const stop = onlyStop(answer);
  // STOPPAGE-01 (2026-12-21): the reader's four, pinned whole here, gained a figure's three facts on lines BLOG-FORMAT-01 wrote and MYTIME-01 never changed (liveStops.ts LiveStopFigure, figureOf): removed, not re-pointed (PINS-01)
  assert.deepEqual(tileWordsOf(stop), TILES_WANT);
  assert.deepEqual(tilesOf(pageOf(answer)), TILES_WANT, 'drawn: each its label, its Budget and its Actual'); // STOPPAGE-01 (2026-12-21): 'drawn: each its label, its total and its grey line' until then
  // paid in part: the flight's bubble, two cents over, and the fixed bookings' over their one row paid — STOPPAGE-01 (2026-12-21): each said what its cents were first until then: ['Flight', '$275.02', 'Paid · Gannet Air'], ['Stay', '$300.00', 'Budget · $75.00 a night · 4 nights'], ['Ground transport', '$18.00', 'Budget · $4.50 a day, averaged over 4 days'], ['Fixed bookings', '$640.02', 'Part paid · $160.01 a day · flight in + stay + kelp tour + ground transport']
  assert.deepEqual(tileWordsOf(onlyStop(await liveOf(PAID, DURING))), [
    ['Flight', '$275.00', '$275.02', '$0.02 over'],
    ['Stay', '$300.00', '–', null],
    ['Ground transport', '$18.00', '–', null],
    ['Fixed bookings', '$640.00', '$275.02', '$0.02 over'],
  ]);
});

test('F2 NO NIGHT, NO TOTAL a stop with no night has no daily amount — the stay its total and its nights, ground transport and the fixed bookings their totals with nothing in the amount’s place, never an empty part; a figure with no total is not in the log, in words, with no note — never $0 (STOPPAGE-01, 2026-12-21: no daily amount is drawn at all now — the notes went; no night changes nothing drawn)', async () => {
  const stop = onlyStop(await liveOf(TILES));
  const noNight = { ...stop, nights: 0, four: { ...stop.four, stay: { ...stop.four.stay, rateCents: null }, ground: { ...stop.four.ground, rateCents: null }, fixed: { ...stop.four.fixed, rateCents: null } } };
  assert.deepEqual(tileWordsOf(noNight), TILES_WANT, 'no night and no rate change nothing drawn: the figures read neither'); // STOPPAGE-01 (2026-12-21): each its grey line with no daily amount until then — 'Budget · Gannet Air', 'Budget · 0 nights', 'Budget', 'Budget · flight in + stay + kelp tour + ground transport'
  for (const tile of liveTileWords(noNight)) assert.ok(tile.kind === 'figures' && [tile.budget.text, tile.actual.text].every((text) => text !== '' && !text.includes('null')), `${tile.label}: no empty part`); // STOPPAGE-01 (2026-12-21): its Budget and its Actual — its note, with no ' ·  · ', no trailing ' · ' and no 'null', until then
  const noTotal = { ...stop, four: { flight: { cents: null, said: 'budget' as const, vendor: null, budgetCents: null, paidCents: null, varianceCents: null }, stay: { cents: null, said: 'budget' as const, rateCents: null, budgetCents: null, paidCents: null, varianceCents: null }, ground: { cents: null, said: 'budget' as const, rateCents: null, budgetCents: null, paidCents: null, varianceCents: null }, fixed: { cents: null, said: 'budget' as const, noAmount: 4, rateCents: null, budgetCents: null, paidCents: null, varianceCents: null } } }; // STOPPAGE-01 (2026-12-21): each figure its three facts too, none
  assert.deepEqual(liveTileWords(noTotal), Object.values(LIVE_TILE_LABELS).map((label) => ({ kind: 'none', label, text: NOT_IN_LOG }))); // STOPPAGE-01 (2026-12-21): its words alone — { label, value: { kind: 'words', text: NOT_IN_LOG }, note: null } until then
  // from the reader: a cabin with no amount
  const bare = await liveOf([{ ...CABIN, dollars: null }]);
  // STOPPAGE-01 (2026-12-21): the reader's stay and fixed bookings, pinned whole here, gained a figure's three facts on lines BLOG-FORMAT-01 wrote and MYTIME-01 never changed: removed, not re-pointed (PINS-01)
  assert.deepEqual(tileWordsOf(onlyStop(bare)), Object.values(LIVE_TILE_LABELS).map((label) => [label, NOT_IN_LOG])); // STOPPAGE-01 (2026-12-21): [label, NOT_IN_LOG, null], a null note, until then
  assert.doesNotMatch(pageOf(bare), /\$0(?:\.00)?\b/, 'no $0 anywhere on its page');
});

test('F3 THE FIXED RATE the fixed bookings’ daily amount is their sum ÷ the stop’s nights by aNight, the stay’s own rule — half up, once: 64002 cents over four nights is 16000.5, so 16001; null with no amount; typed in the reader, once', async () => {
  const paid = onlyStop(await liveOf(PAID, DURING));
  assert.deepEqual([paid.four.fixed.cents, paid.nights, paid.four.fixed.rateCents], [64002, 4, 16001]);
  for (const stop of [paid, onlyStop(await liveOf(TILES)), onlyStop(await liveOf(THREE))]) {
    const fixed = stop.four.fixed.cents ?? assert.fail('the made-up stop holds fixed bookings');
    const stay = stop.four.stay.cents ?? assert.fail('the made-up stop holds a stay');
    assert.deepEqual([stop.four.fixed.rateCents, stop.four.stay.rateCents], [rateCents(fixed, stop.nights), rateCents(stay, stop.nights)], 'the fixed bookings’ amount a day by the stay’s own rule');
  }
  assert.equal(onlyStop(await liveOf([{ ...CABIN, dollars: null }])).four.fixed.rateCents, null, 'no amount: none a day');
  const reader = code(READER);
  assert.equal(count(reader, 'rateCents: aNight(fixed.cents, nights)'), 1);
  assert.equal(count(reader, 'fixed: LiveStopFigure & { noAmount: number; rateCents: number | null };'), 1, 'its type');
  assert.deepEqual(JSON.parse(JSON.stringify(paid.four)), paid.four, 'wire-shaped: kept as JSON and read back whole');
});

// ── THE KEY AND THE LINES THAT DO NOT MOVE ───────────────────────────────────────────────────────────────────────────────────────

test('K1 THE KEY the kept answer’s key is live-stops-8, on the loader’s :26 — a stop’s types carry their share of its hours, its fixed bookings their daily amount — one key, and its note says why, dated (PASTLIVE-01 (2026-12-08): live-stops-9 then — the answer means every trip; HOST-04 (2026-12-18): live-stops-10 then — a row hands its hosted event; HOST-05a (2026-12-19): live-stops-11 then — a row’s hosted event carries its id and its guests counted; BLOG-01 (2026-12-20): live-stops-12 then — a stop carries the places he has been; BLOG-02 (2026-12-20): live-stops-13 then — every place on a stop’s plan, been or still ahead; ITIN-01 (2026-12-20): live-stops-14 then — no row marked Skipped among a stop’s places or in a place’s plan; BLOG-04 (2026-12-21): live-stops-15 then — a row’s hosted event handed past as well as ahead, with `past`; STOPPAGE-01 (2026-12-21): live-stops-16 then — each of a stop’s four figures its budget, what it paid and its difference, and a hosted event its TYPE’s WhatsApp link; REELS-01 (2026-12-22): live-stops-17 now — the owner’s reel series, by stop id; this note stays)', () => {
  const lines = whole(LOAD).split('\n');
  assert.equal(lines[25], "const LIVE_STOPS_KEY = 'live-stops-17';", ':26'); // REELS-01 (2026-12-22): 'live-stops-17' — the answer carries the owner's reel series, `reels`, by stop id; 'live-stops-16' until then // STOPPAGE-01 (2026-12-21): 'live-stops-16' — each of a stop's four figures holds its budget, what it paid and its difference, and a row's hosted event its TYPE's WhatsApp link; 'live-stops-15' until then // BLOG-04 (2026-12-21): 'live-stops-15' — a row's hosted event is handed past as well as ahead, with `past`; 'live-stops-14' until then // ITIN-01 (2026-12-20): 'live-stops-14' — a stop's places leave out every row marked Skipped, and a place's plan its budget; 'live-stops-13' until then // BLOG-02 (2026-12-20): 'live-stops-13' — a stop's places are every place on its plan, been or still ahead; 'live-stops-12' until then // BLOG-01 (2026-12-20): 'live-stops-12' — a stop carries the places he has been, in the places picked's stead, and its day rows' count as dayRows; 'live-stops-11' until then // HOST-05a (2026-12-19): 'live-stops-11' — a row's hosted event carries its id and its guests counted; 'live-stops-10' until then // HOST-04 (2026-12-18): 'live-stops-10' — a row hands its hosted event while it is still ahead; 'live-stops-9' until then // PASTLIVE-01 (2026-12-08): 'live-stops-9' — the answer means every trip, no seam, the typed log's ids kept; 'live-stops-8' until then
  assert.equal(count(code(LOAD), "'live-stops-"), 1, 'one key');
  assert.ok(lines[24].includes(" 'live-stops-7' until a stop's types carried their share of its hours and its fixed bookings their daily amount (MYTIME-01, 2026-12-08); an answer kept under that key holds neither."), 'its note, dated, on :25'); // PASTLIVE-01 (2026-12-08): PASTLIVE-01's note follows it now — the last on :25 until then
});

test('L1 THE LINES THAT DO NOT MOVE the reader’s :31, the words’ :37 (the names on it may change in place), the view’s :46 (STOPPAGE-01, 2026-12-21: unpinned here, PINS-01) and the loader’s :26', () => {
  assert.equal(whole(READER).split('\n')[30], "import { JOIN } from './tripPostPageWords';", 'the reader’s :31');
  const words = whole(WORDS).split('\n')[36];
  assert.ok(words.startsWith('import { JOIN, ') && words.endsWith(" } from './tripPostPageWords';"), 'the words’ :37');
  // STOPPAGE-01 (2026-12-21): the view's :46 — numberedEyebrow left it with the small headings; a line PASTLIVE-01 and BLOG-LIVE-01 wrote and MYTIME-01 never changed: removed, not re-pointed (PINS-01)
  assert.equal(whole(LOAD).split('\n')[25], "const LIVE_STOPS_KEY = 'live-stops-17';", 'the loader’s :26'); // REELS-01 (2026-12-22): 'live-stops-17' — the answer carries the owner's reel series, `reels`, by stop id; 'live-stops-16' until then // STOPPAGE-01 (2026-12-21): 'live-stops-16' — each of a stop's four figures holds its budget, what it paid and its difference, and a row's hosted event its TYPE's WhatsApp link; 'live-stops-15' until then // BLOG-04 (2026-12-21): 'live-stops-15' — a row's hosted event is handed past as well as ahead, with `past`; 'live-stops-14' until then // ITIN-01 (2026-12-20): 'live-stops-14' — a stop's places leave out every row marked Skipped, and a place's plan its budget; 'live-stops-13' until then // BLOG-02 (2026-12-20): 'live-stops-13' — a stop's places are every place on its plan, been or still ahead; 'live-stops-12' until then // BLOG-01 (2026-12-20): 'live-stops-12' — a stop carries the places he has been, in the places picked's stead, and its day rows' count as dayRows; 'live-stops-11' until then // HOST-05a (2026-12-19): 'live-stops-11' — a row's hosted event carries its id and its guests counted; 'live-stops-10' until then // HOST-04 (2026-12-18): 'live-stops-10' — a row hands its hosted event while it is still ahead; 'live-stops-9' until then // PASTLIVE-01 (2026-12-08): 'live-stops-9' — the answer means every trip, no seam, the typed log's ids kept; 'live-stops-8' until then
});

// ── THE WORDS ADD NOTHING UP ─────────────────────────────────────────────────────────────────────────────────────────────────────

test('W1 THE WORDS ADD NOTHING UP a key line and a percent’s words read the reader’s percent, and the tiles its totals and daily amounts (STOPPAGE-01, 2026-12-21: its budgets, what they paid and the differences) — no sum, no division, no rate is worked out in them', () => {
  const words = code(WORDS);
  for (const name of ['livePercentWords', 'liveHoursKeyWords', 'liveTileWords']) {
    const body = functionBody(words, name) ?? assert.fail(`${name} is in the words`);
    assert.doesNotMatch(body, /\.reduce\(|rateCents\(|\+=| \/ |\* 100|Math\./, `${name}: nothing worked out`);
  }
  const key = functionBody(words, 'liveHoursKeyWords') ?? assert.fail('liveHoursKeyWords is in the words');
  assert.ok(key.includes('livePercentWords(type.percent, type.minutes)'), 'a key line reads the reader’s percent');
  const tiles = functionBody(words, 'liveTileWords') ?? assert.fail('liveTileWords is in the words');
  for (const read of ['stop.four', 'figureWords(LIVE_TILE_LABELS.flight, flight)', 'figureWords(LIVE_TILE_LABELS.stay, stay)', 'figureWords(LIVE_TILE_LABELS.ground, ground)', 'figureWords(LIVE_TILE_LABELS.fixed, fixed)']) assert.ok(tiles.includes(read), `the tiles read ${read}`); // STOPPAGE-01 (2026-12-21): the reader's four, each figure through figureWords — stay.rateCents, ground.rateCents, fixed.rateCents and the three's cents until then
  for (const read of ['ledgerAmountOf(figure.budgetCents)', 'ledgerAmountOf(figure.paidCents)', 'bubbleOf(figure.varianceCents)']) assert.ok(words.includes(read), `a figure reads the reader's ${read.slice(read.indexOf('.') + 1, -1)}`); // STOPPAGE-01 (2026-12-21): and each figure the reader's three facts, as they are
});

// ── GONE ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const GONE = ['titleMinutes', 'LIVE_ROUTINE_TITLE_TAIL', 'liveDayMinutes'];

/** A file's comments, each a run of lines that hold one: a block, or a line's own comment. */
const commentRuns = (file: string): string[] => {
  const runs: string[] = [];
  let run: string[] = [];
  for (const line of comments(file).split('\n')) {
    if (/\S/.test(line)) run.push(line);
    else if (run.length > 0) { runs.push(run.join('\n')); run = []; }
  }
  if (run.length > 0) runs.push(run.join('\n'));
  return runs;
};

test('G1 GONE titleMinutes, LIVE_ROUTINE_TITLE_TAIL and liveDayMinutes — read by nothing once the title named no hours — stand nowhere under src or scripts but in dated notes: no code names one, and a comment that names one carries a date (tests aside: they name what they hold gone)', () => {
  const files = [...sourceFiles('src'), ...sourceFiles('scripts')];
  assert.ok(files.length > 1000 && !files.includes(SELF), `the walk found the source (${files.length} files), tests aside`);
  const read = files.map((file) => ({ file, code: code(file), runs: commentRuns(file) })); // each file read once
  for (const name of GONE) {
    const word = new RegExp(`\\b${name}\\b`);
    assert.deepEqual(read.filter((one) => word.test(one.code)).map((one) => one.file), [], `${name}: no code names it`);
    assert.deepEqual(read.flatMap((one) => one.runs.filter((run) => word.test(run) && !/\d{4}-\d{2}-\d{2}/.test(run)).map(() => one.file)), [], `${name}: every comment that names it is dated`);
    assert.ok(read.some((one) => one.file === WORDS && one.runs.some((run) => word.test(run) && run.includes('MYTIME-01 (2026-12-08)'))), `${name}: the words’ dated note where it stood`);
  }
});
