/**
 * SHOWALL-01 (2026-12-09) — THE TRIP PAGES SHOW EVERY ROW OF A DAY: a Personal travel row with a place passes the privacy list on any
 * account (one of five until then), and every row of a day is drawn on its day, each with its state — none when it went, skipped,
 * else planned (only the rows that held a record were drawn until then).
 *
 *   THE LIST       src/lib/liveStops.ts livePasses — its book, its Location, an account (any one) and a place; LIVE_STOP_ACCOUNTS gone.
 *   COST ROWS      LIVE_STOP_COST_ACCOUNTS — the flight's, the stay's and ground transport's accounts; a row of any other account is a
 *                  day row unless it holds booking days that are not its own day alone (inDay). LIVE_STOP_DAY_ACCOUNTS gone.
 *   THE GROUPING   byAccount — the five in LIVE_STOP_ACCOUNT_ORDER, then every other account the stop's rows hold, by its code as text;
 *                  an account's place in that order, from 0, its slot. No refusal of an account outside the five.
 *   THE INKS       src/components/trip/LiveStopView.tsx — an account's ink LIVE_STOP_ACCOUNT_INKS at its slot modulo the list's length.
 *   THE DAY        the view's items: every item of a day (liveDayItemsOf), each in its own words (src/lib/liveStopWords.ts liveWordItemOf,
 *                  its state); the days open on the newest day that holds a recorded item, read from the stop's days.
 *   THE LAW        scripts/assert-tool-registry.ts :733 — THE LIST's four conditions, LIVE_STOP_LOCATION, the stay's account, THREE.
 *
 * Made-up everything, through ./liveStopFixture.ts — its made-up chart's two other Personal accounts, 9400 and 6150, beside the five; no
 * account added to it. Sources read through code(), comments() and rejoin alone. No database (the sheet is a stand-in), no request, no
 * clock.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { code, comments, rejoin } from '../sourceText';
import { LIVE_STOP_COST_ACCOUNTS, LIVE_STOP_FLIGHT_ACCOUNT, LIVE_STOP_GROUND_ACCOUNT, LIVE_STOP_STAY_ACCOUNT, liveDayItemsOf, liveOpenDay, livePasses, liveRowFilled, liveStopsOf, type LiveStopsAnswer } from '../liveStops';
import { liveShareWords, liveStopsAround, liveWordItemOf } from '../liveStopWords';
import { NOT_RECORDED_WORDS, SKIPPED_WORD } from '../operations/stopRecord';
import { BOOK_WORDS, PLANNED_WORD, WENT_WORD } from '../operations/ledger';
import LiveStopView, { LIVE_STOP_ACCOUNT_INKS } from '@/components/trip/LiveStopView';
import { BEFORE, FLIGHT, FROM, STAY, TYPED, liveOf, onlyStop, readAtOf, sheetOf, type Plan } from './liveStopFixture';

/** The views' JSX compiles to React.createElement: React in scope, as days03.test.ts puts it. */
Object.assign(globalThis, { React });

const READER = 'src/lib/liveStops.ts';
const WORDS = 'src/lib/liveStopWords.ts';
const VIEW = 'src/components/trip/LiveStopView.tsx';
const JOURNAL = 'src/components/trip/LiveStopJournal.tsx';
const LAW = 'scripts/assert-tool-registry.ts';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const whole = (file: string): string => rejoin(code(file), comments(file));
/** A file's lines, as `wc -l` counts them. */
const linesOf = (file: string): number => whole(file).split('\n').length - 1;

// ── THE PAGE AS THE TESTS READ IT ────────────────────────────────────────────────────────────────────────────────────────────────

const pageOf = (answer: LiveStopsAnswer): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null, reels: [] })); // REELS-01 (2026-12-22): `reels: []` — the stop's reel series, none; a required prop of the view
/** An element of the markup, whole: from its opening tag to the close that answers it. */
const elementAt = (html: string, open: string): string => {
  const at = html.indexOf(open);
  assert.ok(at > -1, `found: ${open}`);
  const tag = /^<([a-z]+)/.exec(open)?.[1] ?? assert.fail('a tag');
  const re = new RegExp(`<${tag}[\\s>]|</${tag}>`, 'g');
  re.lastIndex = at;
  let depth = 0;
  for (let m = re.exec(html); m !== null; m = re.exec(html)) {
    depth += m[0].startsWith('</') ? -1 : 1;
    if (depth === 0) return html.slice(at, m.index + m[0].length);
  }
  return assert.fail(`no close for ${open}`);
};
const entryIn = (html: string, date: string): string => elementAt(html, `<div class="ts-post-entry" data-live-day="${date}"`);
/** A run of the markup's text, as it reads. */
const plain = (s: string): string => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, '\'').replace(/&amp;/g, '&');
/** A day's items as drawn: each its head — every span, its class and its text. DAYCAL-01 (2026-12-19): an item is a bar on the day's hours now — its tag wears the bar's classes and its place, read past here; /<li class="ts-live-words__item" data-live-word="true">…/ until then. */
const headsOf = (entry: string): string[][][] => [...entry.matchAll(/<li class="ts-live-words__item ts-live-bars__bar[^"]*" data-live-word="true" style="[^"]*">([\s\S]*?)<\/li>/g)]
  .map((m) => [...elementAt(m[1], '<p class="ts-live-words__head"').matchAll(/<span class="([^"]+)">([^<]*)<\/span>/g)].map((s) => [s[1], plain(s[2])]));
/** The days drawn open — not hidden. */
const shownOf = (html: string): string[] => [...html.matchAll(/<div class="ts-post-entry" data-live-day="(\d{4}-\d{2}-\d{2})"(?! hidden)/g)].map((m) => m[1]);

// ── THE MADE-UP ROWS: Port Lark, 2027-03-04 → 2027-03-13 (the fixture's stay and flight in) ────────────────────────────────────────

/** A row on 9400 (the made-up chart's Trip Shows) and one on 6150 (its Pantry): Personal, travel, at Port Lark. */
const SHOW: Plan = { id: 'show', kind: 'Lantern Show', account: '9400', day: '2027-03-06', start: '20:00', minutes: 90, dollars: 30, vendor: { name: 'Lantern Stage' } };
const PANTRY: Plan = { id: 'pantry', kind: 'Pantry Run', account: '6150', day: '2027-03-07', start: '11:00', minutes: 45, dollars: 18, vendor: { name: 'Quayside Grocer' } };
/** A row on each of the five, the two beside them. */
const SEVEN: readonly Plan[] = [
  FLIGHT,
  STAY,
  { id: 'taxi', kind: 'Water Taxi', account: '9600', day: '2027-03-05', start: '09:00', minutes: 30, dollars: 12 },
  { id: 'supper', kind: 'Supper', account: '9500', day: '2027-03-05', start: '19:00', minutes: 90, dollars: 22, vendor: { name: 'Kelpie Kitchen' } },
  { id: 'kayak', kind: 'Kayak Loop', account: '9960', day: '2027-03-06', start: '10:00', minutes: 120, dollars: 40, vendor: { name: 'Paddle Shed' } },
  SHOW,
  PANTRY,
];

/** J1's day: the stay's first day, the sheet read at its 08:00 — a row that went, one skipped, one not recorded (before the clock), one planned (after it), and the stay from 3pm with no record. */
const J1_PLANS: readonly Plan[] = [
  STAY,
  { id: 'walk', kind: 'Sunrise Walk', account: '9960', day: FROM, start: '05:00', minutes: 45, dollars: 5, record: { outcome: 'done', cents: 400 } },
  { id: 'swim', kind: 'Dawn Swim', account: '9960', day: FROM, start: '06:00', minutes: 30, dollars: 5, record: { outcome: 'skipped' } },
  { id: 'coffee', kind: 'Pier Coffee', account: '9500', day: FROM, start: '07:00', minutes: 30, dollars: 6, vendor: { name: 'Bollard Beans' } },
  { id: 'lunch', kind: 'Noodle Lunch', account: '9500', day: FROM, start: '12:00', minutes: 60, dollars: 14, vendor: { name: 'Gull Wok' } },
];
const J1 = liveOf(J1_PLANS, FROM);

/** J2's stop, read on the 7th: a row that went on the 5th (or, `recorded` false, with no record), one not recorded on the 6th, and its last day holding a row — the 9th — two rows still planned. */
const J2_TODAY = '2027-03-07';
const j2Plans = (recorded: boolean): Plan[] => [
  STAY,
  { id: 'ferry', kind: 'Ferry Hop', account: '9960', day: '2027-03-05', start: '10:00', minutes: 60, dollars: 9, ...(recorded ? { record: { outcome: 'done' as const, cents: 900 } } : {}) },
  { id: 'pools', kind: 'Tide Pools', account: '9960', day: '2027-03-06', start: '09:00', minutes: 60, dollars: 4 },
  { id: 'climb', kind: 'Lighthouse Climb', account: '9960', day: '2027-03-09', start: '10:00', minutes: 90, dollars: 8 },
  { id: 'harbor-supper', kind: 'Harbor Supper', account: '9500', day: '2027-03-09', start: '19:00', minutes: 90, dollars: 18 },
];

// ── A · THE ACCOUNTS ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('A1 the list: a Personal travel row with a place passes on 9400 and on 6150 — handed over, on its day, counted; a row of the made-up shop’s book, one with no Location, one at homebase and one with no place are nowhere in the answer: not handed over, not counted, not named', async () => {
  const FAILS: readonly Plan[] = [
    { id: 'shop', kind: 'Client Supper', account: '9500', day: '2027-03-05', entity: 'B', vendor: { name: 'Counting House Grill' } },
    { id: 'no-location', kind: 'Unmarked Lunch', account: '9500', day: '2027-03-06', location: null, vendor: { name: 'Blank Sign Diner' } },
    { id: 'homebase', kind: 'Home Breakfast', account: '9500', day: '2027-03-06', location: 'homebase', vendor: { name: 'Kitchen Table Cafe' } },
    { id: 'no-place', kind: 'Drift Dinner', account: '9500', day: '2027-03-06', place: null, vendor: { name: 'Nowhere Galley' } },
  ];
  const BASE: readonly Plan[] = [FLIGHT, STAY];
  const sheet = await sheetOf([...BASE, SHOW, PANTRY, ...FAILS], BEFORE);
  const rowOf = (kind: string) => { const rows = sheet.filter((row) => row.description === kind); assert.equal(rows.length, 1, `the sheet holds one ${kind}`); return rows[0]; };
  // the list, row by row
  assert.deepEqual([SHOW, PANTRY].map((plan) => [plan.account, livePasses(rowOf(plan.kind))]), [['9400', true], ['6150', true]], 'on 9400 and on 6150: each passes');
  assert.deepEqual(FAILS.map((plan) => { const row = rowOf(plan.kind); return [plan.kind, livePasses(row), row.book === BOOK_WORDS.personal, row.location, row.place === null]; }), [
    ['Client Supper', false, false, 'travel', false], ['Unmarked Lunch', false, true, null, false], ['Home Breakfast', false, true, 'homebase', false], ['Drift Dinner', false, true, 'travel', true],
  ], 'each fails on its own count: the book, no Location, homebase, no place');
  const answer = liveStopsOf(sheet, TYPED, { today: BEFORE, readAt: readAtOf(BEFORE) });
  const stop = onlyStop(answer);
  // handed over, on its day
  const rowsOn = (date: string) => (stop.days.find((day) => day.date === date) ?? assert.fail(`a day ${date}`)).rows.map((row) => [row.kind, row.category, row.vendor, row.inDay]);
  assert.deepEqual([rowsOn(SHOW.day), rowsOn(PANTRY.day)], [[['Lantern Show', 'Trip Shows', 'Lantern Stage', true]], [['Pantry Run', 'Pantry', 'Quayside Grocer', true]]], 'each on its day, a day row, named by its made-up category');
  // counted
  const base = onlyStop(await liveOf(BASE));
  assert.deepEqual([stop.dayRows, stop.budgetCents, stop.ledger.map((account) => account.category)], [base.dayRows + 2, (base.budgetCents ?? assert.fail('a budget')) + 3000 + 1800, [...base.ledger.map((account) => account.category), 'Pantry', 'Trip Shows']], 'counted: two more day rows, their budgets in the stop’s, their accounts in its ledger'); // BLOG-01 (2026-12-20): the day rows' count is dayRows — stop.places and base.places, 'two more places', until then
  // the four that fail: nowhere
  assert.deepEqual(answer, await liveOf([...BASE, SHOW, PANTRY]), 'not handed over, not counted, not summed: the answer is the passing rows’ own, to the last figure');
  assert.equal(answer.unplaced, 0, 'a row that fails is no unplaced row either');
  const text = JSON.stringify(answer);
  for (const own of ['Client Supper', 'Counting House Grill', 'Client Meals', 'Unmarked Lunch', 'Blank Sign Diner', 'Home Breakfast', 'Kitchen Table Cafe', 'Drift Dinner', 'Nowhere Galley']) assert.equal(text.includes(own), false, `${own}: nowhere in the answer`);
});

test('A2 day row or cost row: a 9400 row with no booking days is a day row; one whose booking days are its own day alone, a day row; one holding three nights, a cost row (role other) on its first day’s items; a 9600 row with no booking days, a cost row (role ground); the flight and the stay as they were', async () => {
  const PLAIN: Plan = { id: 'matinee', kind: 'Matinee', account: '9400', day: '2027-03-05', start: '14:00', minutes: 90, dollars: 20 };
  const ONE_NIGHT: Plan = { id: 'late-show', kind: 'Late Show', account: '9400', day: '2027-03-06', start: '21:00', minutes: 60, dollars: 25, covers: ['2027-03-06', '2027-03-07'] };
  const THREE_NIGHTS: Plan = { id: 'festival', kind: 'Festival Pass', account: '9400', day: '2027-03-07', start: '10:00', minutes: 60, dollars: 75, covers: ['2027-03-07', '2027-03-10'] };
  const RIDE: Plan = { id: 'ride', kind: 'Water Taxi', account: '9600', day: '2027-03-08', start: '09:00', minutes: 30, dollars: 12 };
  const stop = onlyStop(await liveOf([FLIGHT, STAY, PLAIN, ONE_NIGHT, THREE_NIGHTS, RIDE]));
  const rows = [...stop.days.flatMap((day) => day.rows), ...stop.costs.map((cost) => cost.row)];
  assert.deepEqual([PLAIN, ONE_NIGHT, THREE_NIGHTS, RIDE].map((plan) => { const own = rows.filter((row) => row.kind === plan.kind); assert.equal(own.length, 1, `one ${plan.kind}`); return [plan.kind, own[0].booking, own[0].covers === null ? null : own[0].covers.days, own[0].inDay]; }), [
    ['Matinee', false, null, true], ['Late Show', true, 1, true], ['Festival Pass', true, 3, false], ['Water Taxi', false, null, false],
  ], 'no booking days, or its own day alone: a day row; three nights: a cost row; on 9600: a cost row');
  assert.deepEqual(stop.days.filter((day) => day.rows.length > 0).map((day) => [day.date, day.rows.map((row) => row.kind)]), [['2027-03-05', ['Matinee']], ['2027-03-06', ['Late Show']]], 'the two day rows, each on its day');
  assert.deepEqual(stop.costs.map((cost) => [cost.role, cost.row.kind]), [['flight', 'Flight'], ['stay', 'Harbor Hostel'], ['other', 'Festival Pass'], ['ground', 'Water Taxi']], 'the cost rows: the flight in and the stay as they were, the three nights other, the 9600 row ground');
  const itemsFrom = (date: string) => stop.days.filter((day) => day.date >= date).map((day) => [day.date, liveDayItemsOf(stop, day).map((item) => [item.row.kind, item.cost === null ? null : item.cost.role, item.clock])]).filter(([, items]) => items.length > 0);
  assert.deepEqual(itemsFrom('2027-03-07'), [['2027-03-07', [['Festival Pass', 'other', '10:00']]], ['2027-03-08', [['Water Taxi', 'ground', '09:00']]]], 'the three nights on its first day’s items alone, as a cost; the ride on its day');
  assert.deepEqual([...LIVE_STOP_COST_ACCOUNTS], ['9100', '9200', '9600']);
  assert.deepEqual([...LIVE_STOP_COST_ACCOUNTS], [LIVE_STOP_FLIGHT_ACCOUNT, LIVE_STOP_STAY_ACCOUNT, LIVE_STOP_GROUND_ACCOUNT], 'the flight’s, the stay’s and ground transport’s accounts, as declared');
});

test('A3 the grouping: a stop holding rows of the five, 9400 and 6150 — the ledger’s accounts the five in LIVE_STOP_ACCOUNT_ORDER, then 6150, then 9400, slots 0 to 6, each named by its made-up category; the hours and the picks in the same order; nothing thrown. 9400 beside the five alone: its slot 5 (BLOG-01, 2026-12-20: the picks went — none of these rows went, so no place; blog01.test.ts P2 holds the places in the grouping’s order) (BLOG-02, 2026-12-20: the places, been or not, in the grouping’s order — the stay’s account first, the flight’s never)', async () => {
  await assert.doesNotReject(liveOf(SEVEN), 'nothing thrown');
  const stop = onlyStop(await liveOf(SEVEN));
  assert.deepEqual(stop.ledger.map((account) => [account.category, account.slot]), [['Trip Flights', 0], ['Trip Lodging', 1], ['Trip Rides', 2], ['Trip Meals', 3], ['Trip Outings', 4], ['Pantry', 5], ['Trip Shows', 6]], 'the five in their order, then the others by code as text — 6150, then 9400');
  assert.deepEqual([stop.hours.map((account) => account.category), stop.places.map((type) => type.category)], [['Trip Meals', 'Trip Outings', 'Pantry', 'Trip Shows'], ['Trip Lodging', 'Trip Meals', 'Trip Outings', 'Pantry', 'Trip Shows']], 'the hours — the day rows’ accounts — in the grouping’s order, and the places’ accounts in the same order, the stay’s first'); // BLOG-02 (2026-12-20): every place on the plan, been or not — the stay's account, then the day rows' — stop.places, [], 'BLOG-01 (2026-12-20): no row went, so no place — the picks’ accounts in the same order, stop.picks.map((account) => account.category), until then', until then
  const beside = onlyStop(await liveOf(SEVEN.filter((plan) => plan !== PANTRY)));
  assert.deepEqual(beside.ledger.map((account) => [account.category, account.slot]).slice(5), [['Trip Shows', 5]], '9400 beside the five: its slot 5');
});

test('A4 the inks: LIVE_STOP_ACCOUNT_INKS the five, unchanged; A3’s stop drawn — Budget by category’s bar a block an account, slot s in the ink at s modulo five: 6150 (slot 5) the flight’s, 9400 (slot 6) the stay’s; :108 reads the slot modulo the list’s length', async () => {
  assert.deepEqual([...LIVE_STOP_ACCOUNT_INKS], ['flight', 'stay', 'entertainment', 'meals', 'sleep'], 'the five, unchanged');
  const answer = await liveOf(SEVEN);
  const share = liveShareWords(onlyStop(answer)) ?? assert.fail('a budget a day');
  assert.deepEqual(share.rows.map((row) => [row.name, row.slot]), [['Trip Flights', 0], ['Trip Lodging', 1], ['Trip Rides', 2], ['Trip Meals', 3], ['Trip Outings', 4], ['Pantry', 5], ['Trip Shows', 6]], 'a line an account, each its slot');
  const page = pageOf(answer);
  const bar = elementAt(page, '<div class="ts-post-bar ts-post-bar--split"');
  const inks = [...bar.matchAll(/<span class="ts-post-bar__part ts-post-ink--([a-z0-9-]+)"/g)].map((m) => m[1]);
  assert.deepEqual(inks, ['flight', 'stay', 'entertainment', 'meals', 'sleep', 'flight', 'stay'], 'a block an account: 6150 (slot 5) the flight’s ink, 9400 (slot 6) the stay’s');
  assert.deepEqual(inks, share.rows.map((row) => LIVE_STOP_ACCOUNT_INKS[row.slot % LIVE_STOP_ACCOUNT_INKS.length]), 'the ink at the slot modulo five');
  const card = page.slice(page.indexOf('<div class="ts-post-bar ts-post-bar--split"'));
  assert.deepEqual([...elementAt(card, '<div class="ts-post-split"').matchAll(/<span class="ts-post-dot ts-live-split__dot ts-post-ink--([a-z0-9-]+)"/g)].map((m) => m[1]), inks, 'each line’s dot the same');
  assert.equal(count(code(VIEW), '\n    const ink = LIVE_STOP_ACCOUNT_INKS[slot % LIVE_STOP_ACCOUNT_INKS.length];\n'), 1, ':108 reads the slot modulo the list’s length');
});

// ── J · THE JOURNAL'S DAYS ───────────────────────────────────────────────────────────────────────────────────────────────────────

test('J1 the day’s items: a day holding a row that went, one skipped, one not recorded (before the sheet’s clock), one planned (after it) and the stay’s first day with no record — all five, in clock order; their states none, skipped, planned, planned, planned', async () => {
  const stop = onlyStop(await J1);
  assert.equal(stop.days[0].date, FROM);
  const items = liveDayItemsOf(stop, stop.days[0]);
  assert.deepEqual(items.map((item) => [item.row.kind, item.clock, item.row.went, liveWordItemOf(item).state]), [
    ['Sunrise Walk', '05:00', WENT_WORD, null],
    ['Dawn Swim', '06:00', SKIPPED_WORD, SKIPPED_WORD],
    ['Pier Coffee', '07:00', NOT_RECORDED_WORDS, PLANNED_WORD],
    ['Noodle Lunch', '12:00', PLANNED_WORD, PLANNED_WORD],
    ['Harbor Hostel', '15:00', PLANNED_WORD, PLANNED_WORD],
  ], 'all five, in clock order: none on the row that went, skipped on the skipped one, planned on each row not yet recorded');
  assert.equal(liveWordItemOf({ ...items[3], row: { ...items[3].row, went: null }, clock: null }).state, PLANNED_WORD, 'an all-day line, which says no WENT: planned too');
});

test('J2 the day it opens on: a stop whose last day holding a row holds only rows not yet recorded, an earlier day holding a row that went — it opens on the earlier day; with no recorded row, on liveOpenDay’s day, as it did', async () => {
  const answer = await liveOf(j2Plans(true), J2_TODAY);
  const stop = onlyStop(answer);
  assert.deepEqual(stop.days.filter((day) => liveDayItemsOf(stop, day).length > 0).map((day) => [day.date, liveDayItemsOf(stop, day).map((item) => liveRowFilled(item.row))]), [
    ['2027-03-04', [false]], ['2027-03-05', [true]], ['2027-03-06', [false]], ['2027-03-09', [false, false]],
  ], 'the days holding a row: the last, the 9th, holds only rows not yet recorded; the 5th one that went');
  assert.deepEqual(shownOf(pageOf(answer)), ['2027-03-05'], 'it opens on the 5th — never the newest day holding any item (the 9th), nor liveOpenDay’s (the 7th)');
  assert.equal(stop.days[liveOpenDay(stop, J2_TODAY)].date, J2_TODAY, 'liveOpenDay’s day: today, he is there');
  const none = await liveOf(j2Plans(false), J2_TODAY);
  const noneStop = onlyStop(none);
  assert.equal(noneStop.days.some((day) => liveDayItemsOf(noneStop, day).some((item) => liveRowFilled(item.row))), false, 'no recorded row');
  assert.deepEqual(shownOf(pageOf(none)), [noneStop.days[liveOpenDay(noneStop, J2_TODAY)].date], 'no recorded row: liveOpenDay’s day, as it did');
});

test('J3 a day with no row draws no list, as it did — each day holding a row its one list (DAYCAL-01, 2026-12-19: a list is the day’s bars now, read by its two classes)', async () => {
  const answer = await liveOf(j2Plans(true), J2_TODAY);
  const stop = onlyStop(answer);
  const page = pageOf(answer);
  const drawn = stop.days.map((day): [date: string, items: number, lists: number] => [day.date, liveDayItemsOf(stop, day).length, count(entryIn(page, day.date), '<ol class="ts-live-words ts-live-bars" style="')]); assert.equal(count(page, '<ol class="ts-live-words">'), 0, 'and no list drawn as it was'); // DAYCAL-01 (2026-12-19): the list wears ts-live-bars too, and its columns — counted by '<ol class="ts-live-words">' until then
  assert.deepEqual(drawn.filter(([, items]) => items === 0).map(([date, , lists]) => [date, lists]), [['2027-03-07', 0], ['2027-03-08', 0], ['2027-03-10', 0], ['2027-03-11', 0], ['2027-03-12', 0]], 'the five days with no row: no list');
  assert.deepEqual(drawn.filter(([, items]) => items > 0).map(([date, , lists]) => [date, lists]), [['2027-03-04', 1], ['2027-03-05', 1], ['2027-03-06', 1], ['2027-03-09', 1]], 'each day holding a row: one list');
});

// ── V · THE PAGE ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('V1 the page drawn: J1’s day open — every item in its list, planned in its state span (ts-live-words__state) on each row not yet recorded, skipped on the skipped one, no state on the one that went (DAYCAL-01, 2026-12-19: each day row says both its clocks, its bar running from one to the other; the stay, a mark where it starts, its start alone)', async () => {
  const page = pageOf(await J1);
  assert.deepEqual(shownOf(page), [FROM], 'J1’s day open');
  const day = entryIn(page, FROM);
  assert.deepEqual(headsOf(day), [
    [['ts-post-chip__kind', 'Sunrise Walk'], ['ts-live-words__name', 'Sunrise Walk'], ['ts-live-words__when', '5–5:45am']], // DAYCAL-01 (2026-12-19): the walk's two clocks — '5am' until then
    [['ts-post-chip__kind', 'Dawn Swim'], ['ts-live-words__name', 'Dawn Swim'], ['ts-live-words__when', '6–6:30am'], ['ts-live-words__state', SKIPPED_WORD]], // DAYCAL-01 (2026-12-19): the swim's two clocks — '6am' until then
    [['ts-post-chip__kind', 'Pier Coffee'], ['ts-live-words__name', 'Bollard Beans'], ['ts-live-words__when', '7–7:30am'], ['ts-live-words__state', PLANNED_WORD]], // DAYCAL-01 (2026-12-19): the coffee's two clocks — '7am' until then
    [['ts-post-chip__kind', 'Noodle Lunch'], ['ts-live-words__name', 'Gull Wok'], ['ts-live-words__when', '12–1pm'], ['ts-live-words__state', PLANNED_WORD]], // DAYCAL-01 (2026-12-19): the lunch's two clocks — '12pm' until then
    [['ts-post-chip__kind', 'Harbor Hostel'], ['ts-live-words__name', 'Harbor Hostel'], ['ts-live-words__when', '3pm'], ['ts-live-words__state', PLANNED_WORD]],
  ], 'every item in its list, each its state');
  assert.deepEqual([count(day, '<ol class="ts-live-words ts-live-bars" style="'), count(day, `<span class="ts-live-words__state">${PLANNED_WORD}</span>`), count(day, `<span class="ts-live-words__state">${SKIPPED_WORD}</span>`), count(day, 'ts-live-words__state')], [1, 3, 1, 4], 'one list; planned three times, skipped once, and no state on the one that went'); // DAYCAL-01 (2026-12-19): the list counted by its two classes — '<ol class="ts-live-words">' until then
});

// ── S · BY SOURCE ────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Every .ts and .tsx file under src — tests too. */
const everySrcFile = (dir = 'src'): string[] => readdirSync(dir).flatMap((name) => {
  const path = `${dir}/${name}`;
  return statSync(path).isDirectory() ? everySrcFile(path) : /\.tsx?$/.test(name) ? [path] : [];
});
/** The names a file binds — each variable, function, class, interface, type, enum, import and export — read by the compiler's own parser. */
const boundIn = (file: string): Set<string> => {
  const source = ts.createSourceFile(file, code(file), ts.ScriptTarget.Latest, false, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const names = new Set<string>();
  const visit = (node: ts.Node): void => {
    const named = ts.isVariableDeclaration(node) || ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node) || ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node) || ts.isEnumDeclaration(node) || ts.isImportSpecifier(node) || ts.isExportSpecifier(node);
    if (named && node.name !== undefined && ts.isIdentifier(node.name)) names.add(node.name.text);
    ts.forEachChild(node, visit);
  };
  visit(source);
  return names;
};

test('S1 by source: the four keep their lengths (827, 597, 322, 146 — STOPPAGE-02, 2026-12-21: the words’ and the view’s no longer held, PINS-01 — BLOG-01, 2026-12-20: the reader’s places he has been and the words’ events; 771, 536 until then); livePasses’ return; neither LIVE_STOP_ACCOUNTS nor LIVE_STOP_DAY_ACCOUNTS declared anywhere under src; the view’s :135 and :140, the words’ :445 and byAccount’s :538–:540 as written (BLOG-01, 2026-12-20: each where the step’s lines above it put it — the view’s :134 and :139, the words’ :384, byAccount’s :523–:525 and livePasses’ :301 until then; DAYCAL-01, 2026-12-19: the view’s :134 hands every item of the day to the bars’ leaf, on its line still); no “holds no slot” left in the reader', () => {
  assert.deepEqual([READER, JOURNAL].map((file) => [file, linesOf(file)]), [[READER, 827], [JOURNAL, 146]], 'no line moved'); // STOPPAGE-02 (2026-12-21): [WORDS, 597] and [VIEW, 322] removed — STOPPAGE-02's budget by category moved lines SHOWALL-01 never wrote, in the words after its :445 and in the view after its :140 (PINS-01); the lines it cites, below, stand where they stood // BLOG-01 (2026-12-20): [READER, 771], [WORDS, 536] until then
  const reader = code(READER).split('\n').map((line) => line.trimEnd());
  assert.equal(reader[315], '  return row.book === BOOK_WORDS.personal && row.location === LIVE_STOP_LOCATION && account !== null && row.place !== null;', 'livePasses’ return, :316 — the four conditions, no account list'); // BLOG-01 (2026-12-20): reader[300], :301 until then
  assert.deepEqual(reader.slice(537, 540), [ // BLOG-01 (2026-12-20): reader.slice(522, 525) until then
    '  const others = [...new Set(rows.map((entry) => entry.account).filter((code) => !inList(LIVE_STOP_ACCOUNT_ORDER, code)))].sort();',
    '  const order = [...LIVE_STOP_ACCOUNT_ORDER, ...others];',
    '  return order.flatMap((code, slot) => {',
  ], 'byAccount :538–:540: the others, the order, the slot');
  assert.equal(count(whole(READER), 'holds no slot'), 0, 'no refusal of an account that holds no slot');
  const view = code(VIEW).split('\n').map((line) => line.trimEnd());
  assert.deepEqual([view[134], view[139]], [ // BLOG-01 (2026-12-20): [view[133], view[138]] until then
    '      ...liveDayBarsOf(liveDayItemsOf(stop, day), typeInkOf, { tab: LIVE_EVENTS_JOIN, href: `#${LIVE_SECTION_IDS.picks}` }),', // BLOG-01 (2026-12-20): every item of the day still, the JOIN mark saying Join me and opening the events — '{ tab: liveSectionWords(\'join\', stop).tab, href: `#${LIVE_SECTION_IDS.join}` }' until then; DAYCAL-01 (2026-12-19): handed to the bars' leaf with the hours bar's inks and the join section's door — '      items: liveDayItemsOf(stop, day).map(liveWordItemOf),' until then
    '  const opens = liveJournalOpenDay(stop, stop.days.filter((day) => liveDayItemsOf(stop, day).some((item) => liveRowFilled(item.row))).map((day) => day.date), liveReadDay(readAt));',
  ], 'the view :135, every item; :140, the newest day holding a recorded item, read from the stop’s days');
  const words = code(WORDS).split('\n');
  assert.ok(words[444].startsWith('export const liveWordItemOf = (item: LiveDayItem): LiveWordItem => ({') && count(words[444], ' state: item.row.went === WENT_WORD ? null : item.row.went === SKIPPED_WORD ? SKIPPED_WORD : PLANNED_WORD, ') === 1, 'the words :445: none when it went, skipped, else planned'); // BLOG-01 (2026-12-20): words[383], :384 until then
  const files = everySrcFile();
  assert.ok(files.length > 1000, `the walk found the source (${files.length} files)`);
  for (const gone of ['LIVE_STOP_ACCOUNTS', 'LIVE_STOP_DAY_ACCOUNTS']) assert.deepEqual(files.filter((file) => boundIn(file).has(gone)), [], `${gone}: declared nowhere under src`);
  assert.deepEqual(['LIVE_STOP_COST_ACCOUNTS', 'LIVE_STOP_ACCOUNT_ORDER', 'livePasses'].map((name) => boundIn(READER).has(name)), [true, true, true], 'the walk sees a declaration: the reader’s own');
});

// ── L · THE LAW ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Every source file under src, tests apart, with its code — what the build law walks (its srcFiles). */
function sourceFiles(dir: string = 'src'): { file: string; src: string }[] {
  return readdirSync(resolve(process.cwd(), dir)).flatMap((name) => {
    const rel = `${dir}/${name}`;
    if (statSync(resolve(process.cwd(), rel)).isDirectory()) return name === '__tests__' || name === 'node_modules' ? [] : sourceFiles(rel);
    return name.endsWith('.ts') || name.endsWith('.tsx') ? [{ file: rel, src: code(rel) }] : [];
  });
}

test('L1 the law: the tree passes the live stop law; each break of the list, the Location, the stay’s account or the three cost accounts is caught by the law’s own code, run over the changed text — the law keeps its 11,254 lines, the live stop law on :733', () => {
  const lawLines = code(LAW).split('\n');
  assert.equal(lawLines.length - 1, 11254, 'the law keeps its 11,254 lines');
  const at = lawLines.findIndex((line) => line.includes('✔ The live stop law passed'));
  assert.equal(at + 1, 733, ':733 re-said in place');
  const line = lawLines[at];
  const head = "{ const before = violations.length; const LS = 'src/lib/liveStops.ts';";
  const tail = '✖ The live stop law FAILED — ${violations.length - before} violation(s).`); }';
  assert.deepEqual([count(line, head), count(line, tail)], [1, 1]);
  const compiled = ts.transpileModule(line.slice(line.indexOf(head), line.indexOf(tail) + tail.length), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const files = sourceFiles();
  const run = (reader?: string): { violations: string[]; said: string[] } => {
    const violations: string[] = [];
    const said: string[] = [];
    const codeOf = (file: string): string => (file === READER && reader !== undefined ? reader : code(file));
    new Function('violations', 'codeOf', 'srcFiles', 'console', compiled)(violations, codeOf, files, { log: (words: string): void => { said.push(words); } });
    return { violations, said };
  };
  const clean = run();
  assert.deepEqual(clean.violations, [], 'the tree passes');
  assert.equal(clean.said.length, 1);
  assert.ok(clean.said[0].startsWith('✔ The live stop law passed — ') && clean.said[0].includes('a row passes on its book, its Location, an account and a place — any account (SHOWALL-01, Alex 2026-12-09; five until then); the flight\'s, the stay\'s and ground transport\'s rows are cost rows, any other account\'s a day row;'), 'its pass line says the list and the three');
  const reader = code(READER);
  const swap = (from: string, to: string): string => { assert.equal(count(reader, from), 1, `the anchor stands once: ${from}`); return reader.replace(from, to); };
  const PASSES = '  return row.book === BOOK_WORDS.personal && row.location === LIVE_STOP_LOCATION && account !== null && row.place !== null;';
  const THE_LIST = 'row.book === BOOK_WORDS.personal && row.location === LIVE_STOP_LOCATION && account !== null && row.place !== null';
  const THREE = "export const LIVE_STOP_COST_ACCOUNTS = ['9100', '9200', '9600'] as const;";
  const list = (returned: string): string => `live stop law: ${READER}: livePasses returns ${returned} — exactly ${THE_LIST}, in that order: one more, one fewer or another is a ruling, not an entry`;
  const exactly = (shown: string): string => `live stop law: ${READER}: LIVE_STOP_COST_ACCOUNTS is ${shown} — exactly 9100, 9200, 9600, in that order: a fourth account is a ruling, not an entry`;
  const declared = (shown: string, as: string): string => `live stop law: ${READER}: LIVE_STOP_COST_ACCOUNTS is ${shown} — the flight's, the stay's and ground transport's accounts as declared, ${as}`;
  const breaks: readonly (readonly [what: string, broken: string, says: readonly string[]])[] = [
    ['the account list back in livePasses', swap(PASSES, '  return row.book === BOOK_WORDS.personal && row.location === LIVE_STOP_LOCATION && account !== null && inList(LIVE_STOP_ACCOUNT_ORDER, account) && row.place !== null;'), [list('row.book === BOOK_WORDS.personal && row.location === LIVE_STOP_LOCATION && account !== null && inList(LIVE_STOP_ACCOUNT_ORDER, account) && row.place !== null')]],
    ['the book’s condition gone', swap(PASSES, '  return row.location === LIVE_STOP_LOCATION && account !== null && row.place !== null;'), [list('row.location === LIVE_STOP_LOCATION && account !== null && row.place !== null')]],
    ['the Location’s condition gone', swap(PASSES, '  return row.book === BOOK_WORDS.personal && account !== null && row.place !== null;'), [list('row.book === BOOK_WORDS.personal && account !== null && row.place !== null')]],
    ['the place’s condition gone', swap(PASSES, '  return row.book === BOOK_WORDS.personal && row.location === LIVE_STOP_LOCATION && account !== null;'), [list('row.book === BOOK_WORDS.personal && row.location === LIVE_STOP_LOCATION && account !== null')]],
    ['the account’s condition gone', swap(PASSES, '  return row.book === BOOK_WORDS.personal && row.location === LIVE_STOP_LOCATION && row.place !== null;'), [list('row.book === BOOK_WORDS.personal && row.location === LIVE_STOP_LOCATION && row.place !== null')]],
    ['the Location another', swap("const LIVE_STOP_LOCATION: LocationClass = 'travel';", "const LIVE_STOP_LOCATION: LocationClass = 'homebase';"), [`live stop law: ${READER}: LIVE_STOP_LOCATION is not declared travel — the Location a row stands at to pass the list`]],
    ['a fourth cost account', swap(THREE, "export const LIVE_STOP_COST_ACCOUNTS = ['9100', '9200', '9600', '9400'] as const;"), [exactly('[9100, 9200, 9600, 9400]'), declared('[9100, 9200, 9600, 9400]', '[9100, 9200, 9600]')]],
    ['the stay’s account another', swap("export const LIVE_STOP_STAY_ACCOUNT = '9200';", "export const LIVE_STOP_STAY_ACCOUNT = '9400';"), [`live stop law: ${READER}: LIVE_STOP_STAY_ACCOUNT is 9400 — 9200, one of the three`, declared('[9100, 9200, 9600]', '[9100, 9400, 9600]')]],
    ['ground transport’s account another', swap("export const LIVE_STOP_GROUND_ACCOUNT = '9600';", "export const LIVE_STOP_GROUND_ACCOUNT = '9500';"), [declared('[9100, 9200, 9600]', '[9100, 9200, 9500]')]],
    ['the three out of order', swap(THREE, "export const LIVE_STOP_COST_ACCOUNTS = ['9200', '9100', '9600'] as const;"), [exactly('[9200, 9100, 9600]'), declared('[9200, 9100, 9600]', '[9100, 9200, 9600]')]],
  ];
  for (const [what, broken, says] of breaks) {
    const out = run(broken);
    assert.deepEqual(out.violations, says, `${what}: the law’s own words`);
    assert.equal(out.said.length, 1, `${what}: one line said`);
    assert.ok(out.said[0].startsWith(`✖ The live stop law FAILED — ${says.length} violation(s).`), `${what}: the law fails`);
  }
});
