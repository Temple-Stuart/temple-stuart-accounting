/**
 * DAYCAL-01 (2026-12-19): THE JOURNAL'S OPEN DAY IS DRAWN AS BARS ON ITS HOURS. Each item of the day stands on a grid of the day's
 * hours, placed by the calendar's own extent rules (src/lib/calendar/extent.ts blockExtent and assignLanes, handed clocks read by
 * src/lib/calendar/day.ts minutesOf), its words inside it — and the bar of a row that hands a hosted event carries a mark that opens the join section. One pure
 * leaf works out every place (src/lib/liveDayBars.ts liveDayBarsOf); the view asks it at render; the journal draws what it is handed.
 *   T1 THE EXTENTS · T2 THE GRID · T3 SIDE BY SIDE · T4 THE WORDS, THE INK, THE MARK · T5 THE PAGE · T6 BY CONTENT · T7 NOTHING ELSE MOVED.
 * T1 to T4 RUN the leaf over items made by hand. T4 and T5 RENDER the view (renderToStaticMarkup, as host04.test.ts T5 does) over the
 * live tests' own made-up trip (liveStopFixture.ts) and this file's made-up plans, read through the Time sheet's own answer
 * (ledgerAnswer.ts taskLedgerAnswerOf, driven over the fixture's stand-in client) — so every row drawn is a row the sheet really
 * builds — and read the markup whole, tag by tag. T6 and T7 are held by content.
 * No database, no browser, no network, no clock. Every place, vendor, plan, invite, id, day, clock and amount here is made up.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { code, comments, rejoin } from '../sourceText';
import { specsOf } from './importReader';
import { FLIGHT, OWNER, PASS, SHUTTLE, STAY, TYPED, standIn, tablesOf, type Plan } from './liveStopFixture';
import { allSpanAsked, taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import { utcDay } from '../budget/reportInputs';
import { PLANNED_WORD, WENT_WORD } from '../operations/ledger';
import { SKIPPED_WORD } from '../operations/stopRecord';
import { HOST_MODES, type HostMode } from '../operations/hostedEvents';
import { MARKER_MINUTES } from '../calendar/extent';
import { liveDayItemsOf, liveJoinsOf, liveStopsOf, type LiveDayItem, type LiveStop, type LiveStopHost, type LiveStopRole, type LiveStopRow, type LiveStopsAnswer } from '../liveStops';
import { LIVE_WHY_LABEL, liveSpanWords, liveStopsAround, liveWordItemOf } from '../liveStopWords'; // ITIN-01 (2026-12-20): LIVE_NOTES_LABEL and LIVE_WHAT_LABEL went — a day's item carries its WHY alone
import { LIVE_BAR_SHAPES, LiveDayBarsError, liveDayBarsOf, type LiveDayBars } from '../liveDayBars';
import LiveStopView, { LIVE_SECTION_IDS } from '@/components/trip/LiveStopView';

Object.assign(globalThis, { React });

const LEAF = 'src/lib/liveDayBars.ts';
const JOURNAL = 'src/components/trip/LiveStopJournal.tsx';
const VIEW = 'src/components/trip/LiveStopView.tsx';
const GLOBALS = 'src/app/globals.css';
const READER = 'src/lib/liveStops.ts';
const WORDS = 'src/lib/liveStopWords.ts';
// CARDS-01 (2026-12-21): JOINS, src/lib/liveJoinWords.ts — went with its length's pin (T7)
const LOAD = 'src/lib/liveStopsLoad.ts';
const HOSTED = 'src/lib/operations/hostedEvents.ts';
const EXTENT = 'src/lib/calendar/extent.ts';
const CLOCKS = 'src/lib/calendar/day.ts';
const MIGRATIONS = 'prisma/migrations';

const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
/** A file whole — its code and its comments, rejoined: its bytes. Read once. */
const wholes = new Map<string, string>();
const whole = (file: string): string => {
  const read = wholes.get(file) ?? rejoin(code(file), comments(file));
  wholes.set(file, read);
  return read;
};
/** A file's lines as they stand, comments and all. */
const linesOf = (file: string): string[] => whole(file).replace(/\n$/, '').split('\n');
const count = (src: string, part: string): number => src.split(part).length - 1;

// ── ITEMS MADE BY HAND ───────────────────────────────────────────────────────────────────────────────────────────
//
// A row as the reader hands one — its twenty-one facts and the four things said of it — every value made up; a test names only what
// it is about. An item's clock is set as the reader sets it (liveStops.ts liveDayItemsOf): a flight's its landing, any other row's
// its start.

const D = '2027-03-05';
const NEXT = '2027-03-06';
const rowOf = (over: Partial<LiveStopRow>): LiveStopRow => ({
  day: D, endDay: D, start: null, end: null, category: 'Trip Outings', kind: 'Outing', items: null, vendor: null, tag: null, via: null, viaTag: null, why: null, went: PLANNED_WORD, stars: null,
  budgetCents: null, actualCents: null, varianceCents: null, covers: null, dailyCostCents: null, notes: null, what: null, booking: false, stay: false, inDay: true, host: null, ...over,
});
/** A day row's item: no cost, its clock its start. */
const dayItem = (over: Partial<LiveStopRow>): LiveDayItem => {
  const row = rowOf({ ...over, inDay: true });
  return { row, cost: null, clock: row.start };
};
/** A cost row's item: its role, and its clock — its landing (a flight) or its start (any other). */
const costItem = (role: LiveStopRole, over: Partial<LiveStopRow>): LiveDayItem => {
  const row = rowOf({ ...over, inDay: false, stay: role === 'stay' });
  return { row, cost: { role, row, paidCents: null }, clock: role === 'flight' ? row.end : row.start };
};
/** A join section the leaf is handed — made up, so a word of the page's own typed in the leaf would show. */
const DOOR = { tab: 'Made-up tab', href: '#made-up-door' };
/** The leaf RUN over a day's items, with no ink. */
const barsOf = (items: readonly LiveDayItem[]): LiveDayBars => liveDayBarsOf(items, () => null, DOOR);
/** Each item's shape and its place: [shape, rowFrom, rowTo, colFrom, colSpan]. */
const placesOf = (bars: LiveDayBars): (string | number)[][] => bars.items.map((item) => [item.shape, item.at.rowFrom, item.at.rowTo, item.at.colFrom, item.at.colSpan]);
/** Each hour line: [label, rowFrom, rowTo]. */
const hoursOf = (bars: LiveDayBars): (string | number)[][] => bars.hours.map((hour) => [hour.label, hour.rowFrom, hour.rowTo]);
/** One item alone on its day: no item on top, so a minute m stands on line (m − the first hour's minute) + 1. */
const alone = (item: LiveDayItem): { place: (string | number)[]; when: string | null; hours: (string | number)[][] } => {
  const bars = barsOf([item]);
  assert.equal(bars.items.length, 1);
  return { place: placesOf(bars)[0], when: bars.items[0].when, hours: hoursOf(bars) };
};
/** EVERY PLACE A WHOLE LINE, FROM 1 — and the grid's own shape: the hour lines one after another, an hour of rows each and the last one row; the items on top before them, a row each; every other item between the first line and the last; every item inside the columns. */
function wholeLines(bars: LiveDayBars): void {
  const numbers = [bars.columns, ...bars.items.flatMap((item) => [item.at.rowFrom, item.at.rowTo, item.at.colFrom, item.at.colSpan]), ...bars.hours.flatMap((hour) => [hour.rowFrom, hour.rowTo])];
  for (const n of numbers) assert.ok(Number.isInteger(n) && n >= 1, `${n} is a whole line, from 1`);
  const top = bars.items.filter((item) => item.shape === 'top');
  assert.deepEqual(top.map((item) => [item.at.rowFrom, item.at.rowTo, item.at.colFrom, item.at.colSpan]), top.map((_, k) => [k + 1, k + 2, 2, bars.columns]), 'those on top: a row each from the first, in their order, across every column');
  const timed = bars.items.filter((item) => item.shape !== 'top');
  assert.equal(bars.hours.length === 0, timed.length === 0, 'hour lines only with an item that has an extent');
  for (const item of bars.items) assert.ok(item.at.colFrom >= 2 && item.at.colFrom + item.at.colSpan <= 2 + bars.columns, 'inside the columns, after the hours’');
  if (timed.length === 0) return;
  const first = bars.hours[0].rowFrom;
  const last = bars.hours[bars.hours.length - 1].rowFrom;
  assert.equal(first, top.length + 1, 'the first line stands right under those on top');
  assert.deepEqual(bars.hours.map((hour) => hour.rowTo - hour.rowFrom), bars.hours.map((_, at) => (at === bars.hours.length - 1 ? 1 : 60)), 'an hour of rows each, the last one row of its own');
  assert.deepEqual(bars.hours.slice(1).map((hour) => hour.rowFrom), bars.hours.slice(0, -1).map((hour) => hour.rowTo), 'one after another');
  for (const item of timed) assert.ok(item.at.rowFrom >= first && item.at.rowTo > item.at.rowFrom && item.at.rowTo <= last, 'between the first line and the last');
}

// ── T1 · THE EXTENTS ─────────────────────────────────────────────────────────────────────────────────────────────

test('T1 THE EXTENTS (the leaf RUN over items made by hand): both clocks — a bar on its two lines; no end — a mark, the calendar’s marker long; an end before its start on one day — a mark; a flight, landing on a later day and on its own day — a mark at its landing, never from its start; a stay that ends on a later day — a mark at its start (STOPPAGE-02, 2026-12-21: each on top now, its when kept — the flight’s its landing, the stay’s its start); a booking with both clocks on its own day — a bar; a day row that ends at 00:00 of the next day, and one that ends at 02:00 of it — to the day’s end; a mark at 23:45 — it ends on the day’s last line; a start that is a word, and no clock — on top', () => {
  assert.deepEqual([...LIVE_BAR_SHAPES], ['top', 'bar', 'mark']);
  // BOTH CLOCKS — a bar from its start's line to its end's: 10:00 to 13:00, from the 10:00 hour, are lines 1 and 181; the hours end on the hour it ends.
  assert.deepEqual(alone(dayItem({ start: '10:00', end: '13:00' })), { place: ['bar', 1, 181, 2, 1], when: '10am–1pm', hours: [['10am', 1, 61], ['11am', 61, 121], ['12pm', 121, 181], ['1pm', 181, 182]] });
  assert.deepEqual(alone(dayItem({ start: '10:20', end: '12:40' })).place, ['bar', 21, 161, 2, 1], 'to the minute: 10:20 is line 21, 12:40 line 161');
  // NO END — a mark, and its length is the calendar's own marker (extent.ts): thirty rows, by no number of this step's.
  assert.equal(1 + MARKER_MINUTES, 31, 'the calendar’s marker is thirty minutes');
  assert.deepEqual(alone(dayItem({ start: '13:00', end: null })), { place: ['mark', 1, 1 + MARKER_MINUTES, 2, 1], when: '1pm', hours: [['1pm', 1, 61], ['2pm', 61, 62]] });
  assert.deepEqual(alone(dayItem({ start: '13:20', end: null })).place, ['mark', 21, 51, 2, 1]);
  // AN END BEFORE ITS START, ON ONE DAY — a mark at its start, the marker long; it says its start alone. An end at 00:00 of its own day is one too.
  assert.deepEqual(alone(dayItem({ start: '14:00', end: '13:00' })), { place: ['mark', 1, 31, 2, 1], when: '2pm', hours: [['2pm', 1, 61], ['3pm', 61, 62]] });
  assert.deepEqual(alone(dayItem({ start: '21:00', end: '00:00' })), { place: ['mark', 1, 31, 2, 1], when: '9pm', hours: [['9pm', 1, 61], ['10pm', 61, 62]] });
  // A FLIGHT — a mark AT ITS LANDING. Landing on a later day (it left at 22:00 the day before): at 02:00, and no line of the 22:00 hour… STOPPAGE-02 (2026-12-21): on top now, its when its landing still — and no hour line at all
  assert.deepEqual(alone(costItem('flight', { category: 'Trip Flights', kind: 'Night Flight', day: '2027-03-04', endDay: D, start: '22:00', end: '02:00' })), { place: ['top', 1, 2, 2, 1], when: '2am', hours: [] }); // STOPPAGE-02 (2026-12-21): re-pointed in place — { place: ['mark', 1, 31, 2, 1], when: '2am', hours: [['2am', 1, 61], ['3am', 61, 62]] } until then
  // …and landing on its own day, 09:00 to 13:00: a mark at 13:00 — never a bar from 09:00, whose hours would start at 9am and run four hours of rows. STOPPAGE-02 (2026-12-21): on top now, its when 1pm still
  assert.deepEqual(alone(costItem('flight', { category: 'Trip Flights', kind: 'Flight', start: '09:00', end: '13:00' })), { place: ['top', 1, 2, 2, 1], when: '1pm', hours: [] }); // STOPPAGE-02 (2026-12-21): re-pointed in place — { place: ['mark', 1, 31, 2, 1], when: '1pm', hours: [['1pm', 1, 61], ['2pm', 61, 62]] } until then
  // A STAY THAT ENDS ON A LATER DAY — a mark at its start, whatever clock it ends on: an end later in the day (17:00) draws no bar to it, and none to the day's end. STOPPAGE-02 (2026-12-21): on top now, its when its start still
  assert.deepEqual(alone(costItem('stay', { category: 'Trip Lodging', kind: 'Bunk Room', endDay: '2027-03-14', start: '15:00', end: '17:00' })), { place: ['top', 1, 2, 2, 1], when: '3pm', hours: [] }); // STOPPAGE-02 (2026-12-21): re-pointed in place — { place: ['mark', 1, 31, 2, 1], when: '3pm', hours: [['3pm', 1, 61], ['4pm', 61, 62]] } until then
  assert.deepEqual(alone(costItem('stay', { category: 'Trip Lodging', kind: 'Bunk Room', endDay: '2027-03-14', start: '15:00', end: '11:00' })).place, ['top', 1, 2, 2, 1]); // STOPPAGE-02 (2026-12-21): re-pointed in place — ['mark', 1, 31, 2, 1] until then
  // …and a rental, a cost row that ends two days on: a mark at 16:30.
  assert.deepEqual(alone(costItem('other', { kind: 'Bike Rental', booking: true, endDay: '2027-03-07', start: '16:30', end: '18:00' })), { place: ['mark', 31, 61, 2, 1], when: '4:30pm', hours: [['4pm', 1, 61], ['5pm', 61, 62]] });
  // A BOOKING WITH BOTH CLOCKS ON ITS OWN DAY — a bar; ground transport the same.
  assert.deepEqual(alone(costItem('other', { kind: 'Reef Pass', booking: true, start: '08:00', end: '09:00' })), { place: ['bar', 1, 61, 2, 1], when: '8–9am', hours: [['8am', 1, 61], ['9am', 61, 62]] });
  assert.deepEqual(alone(costItem('ground', { category: 'Trip Rides', kind: 'Harbor Ferry', start: '08:15', end: '09:00' })), { place: ['bar', 16, 61, 2, 1], when: '8:15–9am', hours: [['8am', 1, 61], ['9am', 61, 62]] });
  // A DAY ROW THAT ENDS ON THE NEXT DAY — to the day's end, and no further: at 00:00 of it (21:00 on: three hours, to line 181, the day's last)…
  assert.deepEqual(alone(dayItem({ kind: 'Night Out', start: '21:00', end: '00:00', endDay: NEXT })), { place: ['bar', 1, 181, 2, 1], when: '9pm–midnight', hours: [['9pm', 1, 61], ['10pm', 61, 121], ['11pm', 121, 181], ['12am', 181, 182]] });
  // …and at 02:00 of it (22:00 on: two hours, to line 121, the day's last — never the two hours more).
  assert.deepEqual(alone(dayItem({ kind: 'Late Set', start: '22:00', end: '02:00', endDay: NEXT })), { place: ['bar', 1, 121, 2, 1], when: '10pm–2am', hours: [['10pm', 1, 61], ['11pm', 61, 121], ['12am', 121, 122]] });
  // …while one that ends on the next day at NO clock is a mark: the day's end is given only to a row that says an end.
  assert.deepEqual(alone(dayItem({ start: '21:00', end: null, endDay: NEXT })).place, ['mark', 1, 31, 2, 1]);
  // A MARK AT 23:45 — fifteen minutes are left of the day: it ends on the day's last line (61 from the 23:00 hour), not thirty lines on (76), and no hour line stands past the day's end.
  assert.deepEqual(alone(dayItem({ start: '23:45', end: null })), { place: ['mark', 46, 61, 2, 1], when: '11:45pm', hours: [['11pm', 1, 61], ['12am', 61, 62]] });
  // A START THAT IS A WORD, AND NO CLOCK — on top: a row of its own, no hour line. A flight with no landing clock has no clock.
  assert.deepEqual(alone(costItem('ground', { category: 'Trip Rides', kind: 'Harbor Shuttle', start: 'all day' })), { place: ['top', 1, 2, 2, 1], when: 'all day', hours: [] });
  assert.deepEqual(alone(dayItem({ start: null })), { place: ['top', 1, 2, 2, 1], when: null, hours: [] });
  assert.deepEqual(alone(costItem('flight', { category: 'Trip Flights', kind: 'Flight', start: '09:00', end: null })), { place: ['top', 1, 2, 2, 1], when: null, hours: [] });
});

// ── T2 · THE GRID ────────────────────────────────────────────────────────────────────────────────────────────────

test('T2 THE GRID: the first hour is the one that holds the day’s first start and the last the one that ends its last end; a line per hour, each an hour of rows and the last one row; the top rows first, in the day’s order; no item with an extent — no hour line; every place a whole line, from 1', () => {
  // A day in the day's own order (liveDayItemsOf's: no clock first, then by clock, a word last): one with no clock, a bar 10:20–12:40, a mark at 15:10, an all-day line.
  const day = [dayItem({ kind: 'No Clock', start: null }), dayItem({ kind: 'A Bar', start: '10:20', end: '12:40' }), dayItem({ kind: 'A Mark', start: '15:10', end: null }), costItem('ground', { kind: 'All Day', start: 'all day' })];
  const bars = barsOf(day);
  assert.deepEqual(bars.items.map((item) => item.kind), ['No Clock', 'A Bar', 'A Mark', 'All Day'], 'the items come back in the order given');
  // TWO ON TOP, in the day's order — rows 1–2 and 2–3 — so a minute m stands on line 2 + (m − 600) + 1. THE FIRST HOUR is 10:00 (it holds 10:20) and THE LAST 16:00 (the mark ends 15:40).
  assert.deepEqual(placesOf(bars), [['top', 1, 2, 2, 1], ['bar', 23, 163, 2, 1], ['mark', 313, 343, 2, 1], ['top', 2, 3, 2, 1]]);
  // A LINE PER HOUR, 10am to 4pm: an hour of rows each, the last one row of its own.
  assert.deepEqual(hoursOf(bars), [['10am', 3, 63], ['11am', 63, 123], ['12pm', 123, 183], ['1pm', 183, 243], ['2pm', 243, 303], ['3pm', 303, 363], ['4pm', 363, 364]]);
  assert.equal(bars.columns, 1, 'no overlap: one column after the hours’');
  // NO ITEM WITH AN EXTENT — no hour line; and a day with no item at all hands nothing.
  const onTop = barsOf([dayItem({ start: null }), costItem('ground', { start: 'all day' })]);
  assert.deepEqual([placesOf(onTop), onTop.hours, onTop.columns], [[['top', 1, 2, 2, 1], ['top', 2, 3, 2, 1]], [], 1]);
  assert.deepEqual(barsOf([]), { items: [], hours: [], columns: 1 });
  // THE DAY'S FIRST HOUR — never midnight unless an item starts in it; and the day's last line is the last a day has.
  assert.deepEqual(hoursOf(barsOf([dayItem({ start: '00:10', end: '00:40' })])), [['12am', 1, 61], ['1am', 61, 62]]);
  assert.deepEqual(hoursOf(barsOf([dayItem({ start: '23:00', end: '23:59' })])), [['11pm', 1, 61], ['12am', 61, 62]]);
  // EVERY PLACE A WHOLE LINE, FROM 1 — over these days and T3's.
  for (const one of [bars, onTop, barsOf([]), barsOf([dayItem({ start: '23:45', end: null })]), barsOf([dayItem({ start: null }), dayItem({ start: '08:00', end: '09:00' }), dayItem({ start: '08:30', end: '09:30' }), dayItem({ start: '11:00', end: '13:00' }), dayItem({ start: '11:30', end: '12:30' }), dayItem({ start: '12:00', end: '13:00' })])]) wholeLines(one);
});

// ── T3 · SIDE BY SIDE ────────────────────────────────────────────────────────────────────────────────────────────

test('T3 SIDE BY SIDE (the calendar’s own lanes): two that share minutes — two columns, each half; a mark inside a bar; two that only touch — one column; a cluster of two and a cluster of three on one day — six columns, each its share', () => {
  // TWO THAT SHARE MINUTES (10:00–12:00 and 11:00–13:00): two columns after the hours', one each.
  const two = barsOf([dayItem({ start: '10:00', end: '12:00' }), dayItem({ start: '11:00', end: '13:00' })]);
  assert.deepEqual([two.columns, placesOf(two)], [2, [['bar', 1, 121, 2, 1], ['bar', 61, 181, 3, 1]]]);
  // A MARK INSIDE A BAR (a bar 10:00–13:00, a row at 11:00 with no end): side by side.
  const inside = barsOf([dayItem({ start: '10:00', end: '13:00' }), dayItem({ start: '11:00', end: null })]);
  assert.deepEqual([inside.columns, placesOf(inside)], [2, [['bar', 1, 181, 2, 1], ['mark', 61, 91, 3, 1]]]);
  // TWO THAT ONLY TOUCH (one ends at 11:00 as the other starts): one column, one under the other.
  const touch = barsOf([dayItem({ start: '10:00', end: '11:00' }), dayItem({ start: '11:00', end: '12:00' })]);
  assert.deepEqual([touch.columns, placesOf(touch)], [1, [['bar', 1, 61, 2, 1], ['bar', 61, 121, 2, 1]]]);
  // …and so do A MARK AND WHAT STARTS WHERE IT ENDS (a row at 10:00 with no end — the calendar's marker, to 10:30 — and a bar from 10:30): a mark is as long as the calendar says and no longer — no floor of this page's own is laid on it — so they stand one under the other.
  const markTouch = barsOf([dayItem({ start: '10:00', end: null }), dayItem({ start: '10:30', end: '11:30' })]);
  assert.deepEqual([markTouch.columns, placesOf(markTouch)], [1, [['mark', 1, 31, 2, 1], ['bar', 31, 91, 2, 1]]]);
  // A LANE IS TAKEN AGAIN once its last item has ended: of three, the third stands under the first.
  const again = barsOf([dayItem({ start: '10:00', end: '11:00' }), dayItem({ start: '10:30', end: '12:00' }), dayItem({ start: '11:00', end: '11:30' })]);
  assert.deepEqual([again.columns, placesOf(again)], [2, [['bar', 1, 61, 2, 1], ['bar', 31, 121, 3, 1], ['bar', 61, 91, 2, 1]]]);
  // A CLUSTER OF TWO AND A CLUSTER OF THREE on one day, under an item on top: six columns — the least number both divide — so each of the two takes three and each of the three takes two; the one on top takes all six. One row is on top, so a minute m stands on line 1 + (m − 480) + 1.
  const six = barsOf([dayItem({ start: null }), dayItem({ start: '08:00', end: '09:00' }), dayItem({ start: '08:30', end: '09:30' }), dayItem({ start: '11:00', end: '13:00' }), dayItem({ start: '11:30', end: '12:30' }), dayItem({ start: '12:00', end: '13:00' })]);
  assert.equal(six.columns, 6);
  assert.deepEqual(placesOf(six), [['top', 1, 2, 2, 6], ['bar', 2, 62, 2, 3], ['bar', 32, 92, 5, 3], ['bar', 182, 302, 2, 2], ['bar', 212, 272, 4, 2], ['bar', 242, 302, 6, 2]]);
  // …and a cluster of two beside a cluster of four: four columns, not eight.
  const four = barsOf([dayItem({ start: '08:00', end: '09:00' }), dayItem({ start: '08:30', end: '09:30' }), dayItem({ start: '11:00', end: '13:00' }), dayItem({ start: '11:10', end: '13:00' }), dayItem({ start: '11:20', end: '13:00' }), dayItem({ start: '11:30', end: '13:00' })]);
  assert.deepEqual([four.columns, placesOf(four).map((place) => [place[3], place[4]])], [4, [[2, 2], [4, 2], [2, 1], [3, 1], [4, 1], [5, 1]]]);
});

// ── THE MADE-UP STOP ─────────────────────────────────────────────────────────────────────────────────────────────
//
// The live tests' own made-up trip (liveStopFixture.ts): the stay at Port Lark, 2027-03-04 → 2027-03-13, its flight in the day before,
// its shuttle on a date and its pass — and nine made-up plans of this file's, eight on the 5th. Every clock is UTC. The page is read on
// the 5th at 09:45: the walk has gone and is recorded, so the 5th is the day the journal opens on; the pass's event and the stay's are
// past, and four events are ahead.

const BARS_DAY = '2027-03-05';
/** The stay, 15:00 to 11:00 the next day: a cost row whose endDay is after its day. */
const BUNK: Plan = { ...STAY, minutes: 1200 };
/** A day row that shares half an hour with the pass (08:00–09:00) — recorded: it went, with notes and a what. */
const WALK: Plan = { id: 'walk', kind: 'Tide Walk', account: '9960', day: BARS_DAY, start: '08:30', minutes: 60, dollars: 0, record: { outcome: 'done', cents: 0, notes: 'Low water, no wind', what: 'Counted the tide pools' } };
/** Two day rows with both clocks, one after the other — hosted: Open, and RSVP. */
const BRUNCH: Plan = { id: 'brunch', kind: 'Brunch', account: '9500', day: BARS_DAY, start: '10:00', minutes: 180, dollars: 10, vendor: { name: 'Blue Gull Noodles', why: 'closest bowl to the ferry' } };
const OUTING: Plan = { id: 'outing', kind: 'Outing', account: '9960', day: BARS_DAY, start: '13:00', minutes: 300, dollars: 25 };
/** Two day rows with NO END: each a TYPE that holds no hours — a Supper on the meals' account, and a Brunch on the OUTINGS' account, which is not the meals' Brunch. */
const SUPPER: Plan = { id: 'supper', kind: 'Supper', account: '9500', day: BARS_DAY, start: '18:00', minutes: null, dollars: 15, vendor: { name: 'Tin Roof Bar' } };
const OTHER_BRUNCH: Plan = { id: 'other-brunch', kind: 'Brunch', account: '9960', day: BARS_DAY, start: '19:30', minutes: null, dollars: 5 };
/** Two day rows that end on the next day — at 00:00 of it, and at 02:00 — and share their last two hours; hosted: an idea, and Apply. */
const NIGHT: Plan = { id: 'night', kind: 'Night Out', account: '9960', day: BARS_DAY, start: '21:00', minutes: 180, dollars: 20 };
const LATE: Plan = { id: 'late', kind: 'Late Set', account: '9400', day: BARS_DAY, start: '22:00', minutes: 240, dollars: 12 };
/** One day row alone on the 7th. The 6th and the 8th on hold none. */
const SWIM: Plan = { id: 'swim', kind: 'Morning Swim', account: '9960', day: '2027-03-07', start: '07:00', minutes: 45, dollars: 5 };
const PLANS: readonly Plan[] = [FLIGHT, BUNK, SHUTTLE, PASS, WALK, BRUNCH, OUTING, SUPPER, OTHER_BRUNCH, NIGHT, LATE, SWIM];

/** A hosted event as its table holds it: on its plan's one line, at that line's own instant. */
interface DbEvent { readonly id: string; readonly routine_id: null; readonly step_id: string; readonly occurrence_at: Date; readonly mode: HostMode; readonly spots: number | null; readonly rsvp_by: null; readonly invite: string | null; readonly guests: readonly { readonly status: string }[] } // HOST-05a (2026-12-19): and its guests, each its status alone, as the one read selects them and Prisma hands the relation — the eight columns alone until then
const eventOf = (plan: Plan, at: string, mode: HostMode, spots: number | null, invite: string | null): DbEvent => ({ id: `ev-${plan.id}`, routine_id: null, step_id: `${plan.id}-line`, occurrence_at: new Date(at), mode, spots, rsvp_by: null, invite, guests: [] }); // HOST-05a (2026-12-19): no guest — these tests are not about guests (host05a.test.ts is); `invite })` until then
const EVENTS: readonly DbEvent[] = [
  eventOf(BUNK, '2027-03-04T15:00:00.000Z', 'open', null, 'Share the bunk room (made up)'),
  eventOf(PASS, '2027-03-05T08:00:00.000Z', 'open', null, 'Three days on the reef (made up)'),
  eventOf(BRUNCH, '2027-03-05T10:00:00.000Z', 'open', null, 'Noodles first (made up)'),
  eventOf(OUTING, '2027-03-05T13:00:00.000Z', 'rsvp', 6, null),
  eventOf(NIGHT, '2027-03-05T21:00:00.000Z', 'idea', null, null),
  eventOf(LATE, '2027-03-05T22:00:00.000Z', 'apply', 4, null),
];
/** The 5th, a quarter to ten: after the pass and the walk, before the brunch. */
const READ_AT = '2027-03-05T09:45:00.000Z';

/** THE ONE READ, as liveStopsRead.ts makes it — the sheet's span, the sheet's answer, the pure reader — at one instant: the sheet's now, today (its UTC day) and readAt are one clock. The typed log is the fixture's made-up one. */
async function readAt(now: string, events: readonly DbEvent[]): Promise<LiveStopsAnswer> {
  const db = standIn({ ...tablesOf(PLANS), operations_hosted_events: events });
  const today = utcDay(new Date(now));
  const span = await allSpanAsked(db, OWNER, today);
  if (!span.ok) return assert.fail(`the made-up sheet's span was refused: ${span.message}`);
  const answer = await taskLedgerAnswerOf(db, OWNER, { from: span.from, to: span.to }, new Date(now));
  return liveStopsOf(answer.sheet, TYPED, { today, readAt: now });
}
/** A stop's page as the route draws its body (blogLive01.test.ts markupOf): the answer's one stop, read when the answer was. */
const markupOf = (answer: LiveStopsAnswer): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null, reels: [] })); // REELS-01 (2026-12-22): `reels: []` — the stop's reel series, none; a required prop of the view

// ── A RENDERED PAGE, READ ────────────────────────────────────────────────────────────────────────────────────────

/** An element of a rendered page: its tag, its attributes, and what it holds — elements and runs of text, in order. */
interface El { readonly tag: string; readonly attrs: Readonly<Record<string, string>>; readonly kids: (El | string)[] }
/** A run of the markup's text, or an attribute's value, as it reads. */
const plain = (s: string): string => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, '\'').replace(/&amp;/g, '&');
/** A rendered page, read whole: every tag closed by its own, and every character of the markup accounted for. */
function readPage(html: string): El {
  const page: El = { tag: '#page', attrs: {}, kids: [] };
  const opened: El[] = [page];
  const token = /<\/([a-z0-9]+)>|<([a-z0-9]+)((?:\s[A-Za-z-]+="[^"]*")*)\/?>|([^<]+)/gy; // CARDS-01 (2026-12-21): `\/?` — an <img/>, a Join me button's crest, closes itself; no tag did until then
  let at = 0;
  for (let m = token.exec(html); m !== null; m = token.exec(html)) {
    at = token.lastIndex;
    const top = opened[opened.length - 1];
    if (m[1] !== undefined) { assert.equal(top.tag, m[1], `</${m[1]}> closes <${top.tag}>`); opened.pop(); continue; }
    if (m[2] !== undefined) {
      const el: El = { tag: m[2], attrs: Object.fromEntries([...m[3].matchAll(/\s([A-Za-z-]+)="([^"]*)"/g)].map((a) => [a[1], plain(a[2])])), kids: [] };
      top.kids.push(el);
      if (m[0].endsWith('/>')) { assert.equal(m[2], 'img', `<${m[2]}/> closes itself: an <img> alone`); continue; } opened.push(el); // CARDS-01 (2026-12-21): an <img/> closes itself, and no other tag; every tag was pushed here until then
      continue;
    }
    top.kids.push(plain(m[4]));
  }
  assert.equal(at, html.length, `the markup was read to its end — it stopped at ${at}: ${JSON.stringify(html.slice(at, at + 80))}`);
  assert.equal(opened.length, 1, 'every tag is closed');
  return page;
}
const textOf = (node: El | string): string => (typeof node === 'string' ? node : node.kids.map(textOf).join(''));
const elements = (el: El): El[] => el.kids.filter((kid): kid is El => typeof kid !== 'string');
/** Every element under one that passes, in the page's order. */
function under(el: El, pass: (e: El) => boolean): El[] {
  return elements(el).flatMap((kid) => [...(pass(kid) ? [kid] : []), ...under(kid, pass)]);
}
const only = (els: El[], what: string): El => { assert.equal(els.length, 1, `one ${what}`); return els[0]; };
const classesOf = (el: El): string[] => (el.attrs.class === undefined ? [] : el.attrs.class.split(' '));
/** An element as its tag, its attributes and what it holds — nothing set aside, so a stray node or attribute fails. */
type Drawn = [string, Readonly<Record<string, string>>, (Drawn | string)[]];
const drawnOf = (el: El): Drawn => [el.tag, el.attrs, el.kids.map((kid) => (typeof kid === 'string' ? kid : drawnOf(kid)))];
/** A day's entry in the journal, its bars' lists, and a list's items. */
const entriesOf = (page: El): El[] => under(page, (e) => classesOf(e).includes('ts-post-entry'));
const dayEntry = (page: El, date: string): El => only(entriesOf(page).filter((e) => e.attrs['data-live-day'] === date), `entry of ${date}`);
const listsIn = (el: El): El[] => under(el, (e) => e.tag === 'ol' && classesOf(e).includes('ts-live-bars'));
const itemsIn = (el: El): El[] => under(el, (e) => e.attrs['data-live-word'] !== undefined);
const isChip = (e: El): boolean => e.tag === 'a' && classesOf(e).includes('ts-post-chip');

/** The stop's page with its events, and with none — each its stop, its markup, and its page read whole. Rendered once. */
async function drawn(events: readonly DbEvent[]): Promise<{ stop: LiveStop; html: string; page: El }> {
  const answer = await readAt(READ_AT, events);
  assert.equal(answer.stops.length, 1, 'one stop');
  const html = markupOf(answer);
  return { stop: answer.stops[0], html, page: readPage(html) };
}
const WITH_EVENTS = drawn(EVENTS);
const WITH_NONE = drawn([]);

const PLAIN_INK = 'ts-live-bars__ink--plain';
/** A mode as the page says it — typed here by hand, so the leaf's words are held against words, not against themselves. */
const MODE_SAID: Readonly<Record<HostMode, string>> = { idea: 'Idea', open: 'Open', rsvp: 'RSVP', apply: 'Apply' };
/** A TYPE, named by its account's category and its kind. */
const typeOf = (row: Pick<LiveStopRow, 'category' | 'kind'>): string => `${String(row.category)} / ${row.kind}`;
/** THE INKS OF THE HOURS BAR, read from the page: each TYPE that holds hours — by its category and its kind, in the bar's own order (the stop's hours) — and the one ink its dot wears in the bar's key. */
function pageInks(stop: LiveStop, page: El): Map<string, string> {
  const types = stop.hours.flatMap((account) => account.types.map((type) => typeOf({ category: account.category, kind: type.kind })));
  const routine = only(under(page, (e) => e.tag === 'section' && e.attrs.id === LIVE_SECTION_IDS.routine), 'routine section');
  const dots = under(routine, (e) => classesOf(e).includes('ts-post-key__item')).map((li) => classesOf(only(under(li, (e) => classesOf(e).includes('ts-post-dot')), 'dot')).filter((cls) => cls !== 'ts-post-dot'));
  assert.equal(dots.length, types.length, 'a dot a TYPE that holds hours');
  for (const inks of dots) assert.ok(inks.length === 1 && inks[0].startsWith('ts-post-ink--'), 'a dot wears one ink');
  return new Map(types.map((type, at) => [type, dots[at][0]]));
}

// ── T4 · THE WORDS, THE INK, THE MARK ────────────────────────────────────────────────────────────────────────────

test('T4 THE WORDS, THE INK, THE MARK: an exact extent says both clocks, as liveSpanWords says them; a mark and an item on top say liveWordItemOf’s own; an ink by category and kind, and null for a TYPE with no hours — never another’s; a mark’s words for each mode and its href; null with no event', async () => {
  // THE WORDS OF AN EXACT EXTENT — both clocks, by the page's own rule: two halves of the day; one half, said once; an end at midnight.
  const exact = [dayItem({ start: '10:00', end: '13:00' }), dayItem({ start: '13:00', end: '18:00' }), dayItem({ start: '21:00', end: '00:00', endDay: NEXT })];
  const exactBars = barsOf(exact).items;
  assert.deepEqual(exactBars.map((item) => [item.shape, item.when]), [['bar', '10am–1pm'], ['bar', '1–6pm'], ['bar', '9pm–midnight']]);
  for (const [at, item] of exact.entries()) assert.equal(exactBars[at].when, liveSpanWords(item.row.start, item.row.end), 'as liveSpanWords says them');
  // A MARK AND AN ITEM ON TOP say what the journal says of them today (liveWordItemOf): a mark that HOLDS two clocks says one — an end before its start its start, a flight its landing, a stay its start. STOPPAGE-02 (2026-12-21): a flight and a stay on top now, each saying its one clock still.
  const single = [dayItem({ start: '14:00', end: '13:00' }), costItem('flight', { category: 'Trip Flights', kind: 'Flight', start: '09:00', end: '13:00' }), costItem('stay', { category: 'Trip Lodging', kind: 'Bunk Room', endDay: '2027-03-14', start: '15:00', end: '11:00' }), dayItem({ start: '18:00', end: null }), costItem('ground', { start: 'all day' }), dayItem({ start: null })];
  assert.deepEqual(single.map((item) => { const bar = barsOf([item]).items[0]; return [bar.shape, bar.when]; }), [['mark', '2pm'], ['top', '1pm'], ['top', '3pm'], ['mark', '6pm'], ['top', 'all day'], ['top', null]]); // STOPPAGE-02 (2026-12-21): re-pointed in place — the flight and the stay on top; ['mark', '1pm'] and ['mark', '3pm'] until then
  for (const item of single) assert.equal(barsOf([item]).items[0].when, liveWordItemOf(item).when, 'liveWordItemOf’s own');
  // EVERY OTHER WORD is the journal's own for the item — its TYPE, its name (its vendor, else its label), its state, its lines as typed — and an item holds these nine things and no other: nothing of the row beside them.
  const worded = [
    dayItem({ kind: 'Brunch', category: 'Trip Meals', vendor: 'Blue Gull Noodles', why: 'closest bowl to the ferry', went: WENT_WORD, notes: 'Low water,\nno wind', what: '  two spaces kept  ', start: '10:00', end: '11:00' }),
    costItem('other', { kind: 'Reef Pass', items: 'three days of the reef', booking: true, went: SKIPPED_WORD, start: '12:00', end: null }),
    costItem('ground', { kind: 'Harbor Shuttle', category: 'Trip Rides', went: null, start: 'all day' }),
  ];
  const wordedBars = barsOf(worded).items;
  assert.deepEqual(wordedBars.map((item) => [item.kind, item.name, item.state, item.lines.map((line) => [line.key, line.label, line.text])]), [
    ['Brunch', 'Blue Gull Noodles', null, [['why', LIVE_WHY_LABEL, 'closest bowl to the ferry']]], // ITIN-01 (2026-12-20): its WHY alone — and ['notes', LIVE_NOTES_LABEL, 'Low water,\nno wind'], ['what', LIVE_WHAT_LABEL, '  two spaces kept  '] after it until then
    ['Reef Pass', 'three days of the reef', SKIPPED_WORD, []],
    ['Harbor Shuttle', 'Harbor Shuttle', PLANNED_WORD, []],
  ]);
  for (const [at, item] of worded.entries()) {
    const own = liveWordItemOf(item);
    assert.deepEqual([wordedBars[at].kind, wordedBars[at].name, wordedBars[at].state, wordedBars[at].lines], [own.kind, own.name, own.state, own.lines]);
    assert.deepEqual(Object.keys(wordedBars[at]), ['kind', 'name', 'when', 'state', 'lines', 'at', 'shape', 'ink', 'host']);
  }

  // THE INK, IN THE LEAF — asked of `inkOf` once an item, with the item's own row, in order; what it answers is handed on as it is: a string that string, null null — never a neighbour's.
  const three = [dayItem({ kind: 'First', start: '08:00', end: '09:00' }), dayItem({ kind: 'Second', start: '09:00', end: null }), costItem('ground', { kind: 'Third', start: 'all day' })];
  const asked: LiveStopRow[] = [];
  const inked = liveDayBarsOf(three, (row) => { asked.push(row); return row.kind === 'Second' ? null : `made-up-ink-${row.kind}`; }, DOOR);
  assert.deepEqual(inked.items.map((item) => item.ink), ['made-up-ink-First', null, 'made-up-ink-Third']);
  assert.ok(asked.length === 3 && asked.every((row, at) => row === three[at].row), 'asked with each item’s own row, once, in order');

  // THE INK, ON THE PAGE — a row's ink is the ink its TYPE wears in the hours bar, found by its category AND its kind among the stop's hours.
  const { stop, page } = await WITH_EVENTS;
  const inks = pageInks(stop, page);
  assert.deepEqual([...inks], [['Trip Meals / Brunch', 'ts-post-ink--meals'], ['Trip Outings / Outing', 'ts-post-ink--activity'], ['Trip Outings / Night Out', 'ts-post-ink--focus'], ['Trip Outings / Tide Walk', 'ts-post-ink--sleep'], ['Trip Outings / Morning Swim', 'ts-post-ink--entertainment'], ['Trip Shows / Late Set', 'ts-post-ink--moto']], 'the hours bar: six TYPES that hold hours, each its ink');
  // Every bar of the page, day by day: its TYPE, and the ink class it wears — one, always.
  const worn = stop.days.flatMap((day) => {
    const items = liveDayItemsOf(stop, day);
    const bars = itemsIn(dayEntry(page, day.date));
    assert.equal(bars.length, items.length, `${day.date}: a bar an item`);
    return items.map((item, at): [string, string[]] => [typeOf(item.row), classesOf(bars[at]).filter((cls) => cls.includes('ink--'))]);
  });
  assert.deepEqual(worn, [
    ['Trip Lodging / Harbor Hostel', [PLAIN_INK]], // the stay: a cost row holds no hours
    ['Trip Outings / Reef Pass', [PLAIN_INK]], // a booking, with both clocks: a cost row holds no hours — its account's TYPES do, and none is given to it
    ['Trip Outings / Tide Walk', ['ts-post-ink--sleep']],
    ['Trip Meals / Brunch', ['ts-post-ink--meals']],
    ['Trip Outings / Outing', ['ts-post-ink--activity']],
    ['Trip Meals / Supper', [PLAIN_INK]], // no end, so no hours: its account holds an inked TYPE — Brunch — and it is not given Brunch's
    ['Trip Outings / Brunch', [PLAIN_INK]], // a Brunch of ANOTHER account, with no hours: never the meals' Brunch's ink
    ['Trip Outings / Night Out', ['ts-post-ink--focus']],
    ['Trip Shows / Late Set', ['ts-post-ink--moto']],
    ['Trip Rides / Harbor Shuttle', [PLAIN_INK]], // an all-day line
    ['Trip Outings / Morning Swim', ['ts-post-ink--entertainment']],
  ]);
  for (const [type, classes] of worn) { const held = inks.get(type); assert.deepEqual(classes, [held === undefined ? PLAIN_INK : held], `${type}: its own TYPE’s ink, or the plain one — never another’s`); }

  // THE MARK — an item whose row hands a hosted event: the mode as it is said, the page's JOIN, then the join section's tab words — and the href it was handed. Each of the four modes; closed or not.
  const hostOf = (mode: HostMode, closed = false): LiveStopHost => ({ id: `ev-${mode}`, mode, spots: null, going: 0, applied: 0, spotsLeft: null, full: false, rsvpBy: null, closed, invite: null, past: false, whatsapp: null }); // STOPPAGE-01 (2026-12-21): and `whatsapp`, the twelfth fact — none here // BLOG-04 (2026-12-21): and `past`, the eleventh fact — each of these ahead; ten facts until then // HOST-05a (2026-12-19): and an event's id (made up), its guests counted (none), spots left (none) and full (not) — the bars read none of them; `({ mode, spots: null, rsvpBy: null, closed, invite: null })` until then
  assert.deepEqual([...HOST_MODES], ['idea', 'open', 'rsvp', 'apply']);
  assert.deepEqual(HOST_MODES.map((mode) => barsOf([dayItem({ start: '10:00', end: '11:00', host: hostOf(mode) })]).items[0].host), [
    { label: 'Idea · Made-up tab', href: '#made-up-door' }, { label: 'Open · Made-up tab', href: '#made-up-door' }, { label: 'RSVP · Made-up tab', href: '#made-up-door' }, { label: 'Apply · Made-up tab', href: '#made-up-door' },
  ]);
  assert.deepEqual(liveDayBarsOf([dayItem({ start: '10:00', end: '11:00', host: hostOf('rsvp', true) })], () => null, { tab: 'Join me', href: '#live-join' }).items[0].host, { label: 'RSVP · Join me', href: '#live-join' }, 'the tab words and the href are the ones handed in');
  // Whatever its shape: an item on top and a mark wear it as a bar does. NULL WITH NO EVENT.
  assert.deepEqual(barsOf([dayItem({ start: null, host: hostOf('open') }), dayItem({ start: '10:00', end: null, host: hostOf('idea') }), dayItem({ start: '12:00', end: '13:00' }), dayItem({ start: null })]).items.map((item) => [item.shape, item.host]), [['top', { label: 'Open · Made-up tab', href: '#made-up-door' }], ['mark', { label: 'Idea · Made-up tab', href: '#made-up-door' }], ['bar', null], ['top', null]]);
});

// ── T5 · THE PAGE ────────────────────────────────────────────────────────────────────────────────────────────────

const span = (wears: string, said: string): Drawn => ['span', { class: wears }, [said]];
/** An hour line as the journal must draw it: its rows inline, its label in a span, and aria-hidden. */
const hourLine = (label: string, rows: string): Drawn => ['li', { class: 'ts-live-bars__hour', 'aria-hidden': 'true', style: `grid-row:${rows}` }, [['span', {}, [label]]]];
/** An item as the journal must draw it: MAIN'S OWN item markup — its head (its TYPE, its name, its when and its state when it has them), then each line under its label — its li wearing the bar's classes and its place; and, after its state, its chip when it has one. */
const barItem = (wears: string, rows: string, columns: string, [kind, name, when, state, chip]: readonly [string, string, string | null, string | null, string | null], lines: readonly (readonly [string, string, string])[] = []): Drawn => ['li', { class: `ts-live-words__item ts-live-bars__bar${wears}`, 'data-live-word': 'true', style: `grid-row:${rows};grid-column:${columns}` }, [
  ['p', { class: 'ts-live-words__head' }, [
    span('ts-post-chip__kind', kind),
    span('ts-live-words__name', name),
    ...(when === null ? [] : [span('ts-live-words__when', when)]),
    ...(state === null ? [] : [span('ts-live-words__state', state)]),
    ...(chip === null ? [] : [['a', { href: '#live-picks', class: 'ts-post-chip', 'data-live-join-mark': 'true' }, [chip]] satisfies Drawn]), // BLOG-02 (2026-12-20): and data-live-join-mark — the events' body opens Join me on its press // BLOG-01 (2026-12-20): the chip opens the events — href: '#live-join' until then
  ]],
  ...lines.map(([key, label, text]): Drawn => ['div', { 'data-live-word-line': key }, [['p', { class: 'ts-live-words__label' }, [label]], ['p', { class: 'ts-live-words__text' }, [text]]]]),
]];
const barList = (columns: number, kids: Drawn[]): Drawn => ['ol', { class: 'ts-live-words ts-live-bars', style: `grid-template-columns:var(--ts-live-hours) repeat(${columns}, minmax(0, 1fr))` }, kids];
/**
 * THE OPEN DAY, typed by hand. One item is on top (the shuttle), so a minute m stands on line 1 + (m − 480) + 1: the first hour is
 * 8:00 (the pass), the last the day's end (the two rows that end on the next day). Two columns: the pass and the walk share half an
 * hour, the night out and the late set two hours. `chips`: the page with its events — each hosted row whose event is ahead wears one.
 */
const OPEN_DAY = (chips: boolean): Drawn => barList(2, [
  hourLine('8am', '2 / 62'), hourLine('9am', '62 / 122'), hourLine('10am', '122 / 182'), hourLine('11am', '182 / 242'), hourLine('12pm', '242 / 302'), hourLine('1pm', '302 / 362'),
  hourLine('2pm', '362 / 422'), hourLine('3pm', '422 / 482'), hourLine('4pm', '482 / 542'), hourLine('5pm', '542 / 602'), hourLine('6pm', '602 / 662'), hourLine('7pm', '662 / 722'),
  hourLine('8pm', '722 / 782'), hourLine('9pm', '782 / 842'), hourLine('10pm', '842 / 902'), hourLine('11pm', '902 / 962'), hourLine('12am', '962 / 963'),
  // the pass, a booking with both clocks: a bar 08:00–09:00 in the first column, plain. Its event is past: no chip.
  barItem(' ts-live-bars__ink--plain', '2 / 62', '2 / span 1', ['Reef Pass', 'three days of the reef', '8–9am', PLANNED_WORD, null]),
  // the walk, 08:30–09:30, beside it: it went — no state — and no line: it holds no WHY, and its notes and its what are drawn nowhere (ITIN-01, 2026-12-20; its two lines until then).
  barItem(' ts-post-ink--sleep', '32 / 92', '3 / span 1', ['Tide Walk', 'Tide Walk', '8:30–9:30am', null, null]), // ITIN-01 (2026-12-20): no line — [['notes', LIVE_NOTES_LABEL, 'Low water, no wind'], ['what', LIVE_WHAT_LABEL, 'Counted the tide pools']] until then
  barItem(' ts-post-ink--meals', '122 / 302', '2 / span 2', ['Brunch', 'Blue Gull Noodles', '10am–1pm', PLANNED_WORD, chips ? 'Open · Join me' : null], [['why', LIVE_WHY_LABEL, 'closest bowl to the ferry']]),
  barItem(' ts-post-ink--activity', '302 / 602', '2 / span 2', ['Outing', 'Outing', '1–6pm', PLANNED_WORD, chips ? 'RSVP · Join me' : null]),
  // two rows with no end: each a mark, thirty rows from its start, plain.
  barItem(' ts-live-bars__bar--mark ts-live-bars__ink--plain', '602 / 632', '2 / span 2', ['Supper', 'Tin Roof Bar', '6pm', PLANNED_WORD, null]),
  barItem(' ts-live-bars__bar--mark ts-live-bars__ink--plain', '692 / 722', '2 / span 2', ['Brunch', 'Brunch', '7:30pm', PLANNED_WORD, null]),
  // two rows that end on the next day: each to the day's last line (962), side by side.
  barItem(' ts-post-ink--focus', '782 / 962', '2 / span 1', ['Night Out', 'Night Out', '9pm–midnight', PLANNED_WORD, chips ? 'Idea · Join me' : null]),
  barItem(' ts-post-ink--moto', '842 / 962', '3 / span 1', ['Late Set', 'Late Set', '10pm–2am', PLANNED_WORD, chips ? 'Apply · Join me' : null]),
  // the shuttle, an all-day line: last in the day's order, and on top — the first row, across both columns.
  barItem(' ts-live-bars__bar--top ts-live-bars__ink--plain', '1 / 2', '2 / span 2', ['Harbor Shuttle', 'Harbor Shuttle', 'all day', PLANNED_WORD, null]),
]);
/** A day's list AS THE LEAF SAYS IT: its columns, a line per hour, then each item at its place, in its shape's class and its ink's. */
const asLeafSays = (bars: LiveDayBars): Drawn => barList(bars.columns, [
  ...bars.hours.map((hour) => hourLine(hour.label, `${hour.rowFrom} / ${hour.rowTo}`)),
  ...bars.items.map((item) => barItem(`${item.shape === 'bar' ? '' : ` ts-live-bars__bar--${item.shape}`} ${item.ink === null ? PLAIN_INK : item.ink}`, `${item.at.rowFrom} / ${item.at.rowTo}`, `${item.at.colFrom} / span ${item.at.colSpan}`, [item.kind, item.name, item.when, item.state, item.host === null ? null : item.host.label], item.lines.map((line) => [line.key, line.label, line.text] as const))),
]);

test('T5 THE PAGE (the view RENDERED — renderToStaticMarkup, as host04.test.ts T5 runs it): the open day’s list wears both classes and its columns; a line per hour, aria-hidden; each item placed as the leaf says, its head and its lines as main draws them; a hosted row’s chip opens the events (BLOG-01, 2026-12-20: the join section until then) (BLOG-02, 2026-12-20: and carries data-live-join-mark, by which the events open on Join me), and a row with no event has none; a day with no item draws no list; NOTHING EMPTY — no element of the list without a child or a word; EVERY CLASS RULED — each class the list wears has its rule in globals.css (BLOG-04, 2026-12-21: a chip on the bar of each join whose event is still ahead — an event that already happened is a join too, its bar unmarked (Alex’s ruling); the events drawn exactly where a row hands an event, Join me’s six cards — the stay’s and the pass’s, past, among them)', async () => {
  const css = code(GLOBALS);
  for (const [what, { stop, html, page }, chips] of [['with its events', await WITH_EVENTS, true], ['with no event', await WITH_NONE, false]] as const) {
    // EVERY DAY is in the markup, and ONE IS OPEN: the 5th — the newest day that holds a recorded item.
    const entries = entriesOf(page);
    assert.deepEqual(entries.map((e) => e.attrs['data-live-day']), stop.days.map((day) => day.date), `${what}: every day of the stay`);
    assert.deepEqual(entries.filter((e) => e.attrs.hidden === undefined).map((e) => e.attrs['data-live-day']), [BARS_DAY], `${what}: one day open`);
    const lists = listsIn(page);
    assert.equal(lists.length, 3, `${what}: three lists, one a day that holds an item`);

    // THE PAGE'S TWO HOUSE RULES, FIRST — each held on its own, before a list is held against the one typed by hand.
    // NOTHING EMPTY — every element of a list holds an element or a word, and every attribute a value.
    const all = lists.flatMap((ol) => [ol, ...under(ol, () => true)]);
    assert.ok(all.length > 100, `${what}: the lists were read (${all.length} elements)`);
    for (const el of all) {
      assert.ok(el.kids.some((kid) => typeof kid !== 'string' || kid.trim() !== ''), `${what}: nothing is drawn empty — <${el.tag} class="${String(el.attrs.class)}"> holds nothing`);
      for (const [name, value] of Object.entries(el.attrs)) assert.ok(value !== '', `${what}: <${el.tag}> ${name} holds a value`);
    }
    // EVERY CLASS RULED — each class a list wears stands in a selector of globals.css.
    const wornClasses = [...new Set(all.flatMap(classesOf))].sort();
    for (const cls of wornClasses) assert.match(css, new RegExp(`\\.${cls}(?![\\w-])[^{};]*\\{`), `${what}: ${cls} is ruled in globals.css`);

    // THE OPEN DAY: its two lines as they were, then ONE list — wearing both classes, its columns set inline…
    const open = dayEntry(page, BARS_DAY);
    assert.deepEqual(elements(open).map((e) => `${e.tag}.${e.attrs.class}`), ['p.ts-post-entry__day', 'p.ts-post-entry__week', 'ol.ts-live-words ts-live-bars'], `${what}: the day’s line, its week’s, its list`);
    const list = only(listsIn(open), 'list');
    assert.deepEqual(list.attrs, { class: 'ts-live-words ts-live-bars', style: 'grid-template-columns:var(--ts-live-hours) repeat(2, minmax(0, 1fr))' }, `${what}: both classes, and the hours’ column then two equal ones`);
    // …and the whole of it, tag by tag, against the list typed by hand: a line per hour first — aria-hidden — then each item at its place.
    assert.deepEqual(drawnOf(list), OPEN_DAY(chips), `${what}: the open day`);
    const lines = under(list, (e) => classesOf(e).includes('ts-live-bars__hour'));
    assert.deepEqual([lines.length, lines.every((li) => li.attrs['aria-hidden'] === 'true'), elements(list).slice(0, lines.length).every((li, at) => li === lines[at])], [17, true, true], `${what}: seventeen hour lines, each hidden from a screen reader, all before the items`);
    assert.equal(elements(list).length, 17 + 9, `${what}: and nine items`);

    // EVERY DAY THAT HOLDS AN ITEM: its one list AS THE LEAF SAYS IT — asked with the day's items, the hours bar's inks and the JOIN mark's word and href, the events' (BLOG-01, 2026-12-20: the join section's own tab words and href until then). A DAY WITH NO ITEM DRAWS NO LIST.
    const inks = pageInks(stop, page);
    const inkOf = (row: LiveStopRow): string | null => { const held = inks.get(typeOf(row)); return held === undefined ? null : held; };
    const perDay = stop.days.map((day): [string, number, number] => [day.date, liveDayItemsOf(stop, day).length, under(dayEntry(page, day.date), (e) => e.tag === 'ol' || e.tag === 'li').length]);
    assert.deepEqual(perDay, [['2027-03-04', 1, 2], ['2027-03-05', 9, 27], ['2027-03-06', 0, 0], ['2027-03-07', 1, 4], ['2027-03-08', 0, 0], ['2027-03-09', 0, 0], ['2027-03-10', 0, 0], ['2027-03-11', 0, 0], ['2027-03-12', 0, 0]], `${what}: each day’s items, and its list’s elements — none on a day with no item`); // STOPPAGE-02 (2026-12-21): the 4th's list two elements, its stay on top with no hour line — ['2027-03-04', 1, 4], two hour lines and the stay's mark, until then
    for (const day of stop.days) {
      const entry = dayEntry(page, day.date);
      const items = liveDayItemsOf(stop, day);
      if (items.length === 0) { assert.deepEqual(elements(entry).map((e) => `${e.tag}.${e.attrs.class}`), ['p.ts-post-entry__day', 'p.ts-post-entry__week'], `${what}, ${day.date}: its two lines and no list, as it was`); continue; }
      assert.deepEqual(drawnOf(only(listsIn(entry), `list on ${day.date}`)), asLeafSays(liveDayBarsOf(items, inkOf, { tab: 'Join me', href: '#live-picks' })), `${what}, ${day.date}: as the leaf says`); // BLOG-01 (2026-12-20): href: '#live-join' until then
    }
    // The stay — a cost row that ends on a later day — is on top on the 4th, its when its start (STOPPAGE-02, 2026-12-21: a mark where it starts, under two hour lines, until then); the swim a bar alone on the 7th.
    assert.deepEqual(drawnOf(only(listsIn(dayEntry(page, '2027-03-04')), 'list')), barList(1, [barItem(' ts-live-bars__bar--top ts-live-bars__ink--plain', '1 / 2', '2 / span 1', ['Harbor Hostel', 'Harbor Hostel', '3pm', PLANNED_WORD, null], [['why', LIVE_WHY_LABEL, 'a bunk by the harbor wall']])]), `${what}: the stay`); // STOPPAGE-02 (2026-12-21): re-pointed in place — [hourLine('3pm', '1 / 61'), hourLine('4pm', '61 / 62'), barItem(' ts-live-bars__bar--mark ts-live-bars__ink--plain', '1 / 31', …)] until then
    assert.deepEqual(drawnOf(only(listsIn(dayEntry(page, '2027-03-07')), 'list')), barList(1, [hourLine('7am', '1 / 61'), hourLine('8am', '61 / 62'), barItem(' ts-post-ink--entertainment', '1 / 46', '2 / span 1', ['Morning Swim', 'Morning Swim', '7–7:45am', PLANNED_WORD, null])]), `${what}: the swim`);

    // THE CHIP — on the bar of each row that hands an event, and on no other: the stop's joins, in their order; each opens the events, which are drawn (BLOG-01, 2026-12-20: the join section until then). With no event: no chip, and no section.
    const chipped = stop.days.flatMap((day) => itemsIn(dayEntry(page, day.date)).map((li, at): [string, string, El[]] => [day.date, liveDayItemsOf(stop, day)[at].row.kind, under(li, isChip)])).filter(([, , found]) => found.length > 0);
    assert.deepEqual(chipped.map(([date, kind, found]) => [date, kind, found.map((a) => [a.attrs, textOf(a)])]), liveJoinsOf(stop).filter(({ item }) => item.row.host?.past !== true).map(({ day, item }) => [day.date, item.row.kind, [[{ href: '#live-picks', class: 'ts-post-chip', 'data-live-join-mark': 'true' }, `${item.row.host === null ? assert.fail('a join hands an event') : MODE_SAID[item.row.host.mode]} · Join me`]]]), `${what}: a chip a join, on its own bar`); // BLOG-04 (2026-12-21): a chip each join whose event is still ahead — a join's event handed past too now, its bar unmarked (Alex's ruling); liveJoinsOf(stop) whole until then // BLOG-02 (2026-12-20): and data-live-join-mark on each // BLOG-01 (2026-12-20): href: '#live-picks' — '#live-join' until then
    assert.deepEqual(under(page, isChip).map((a) => [a.attrs.href, textOf(a)]), chips ? [['#live-picks', 'Open · Join me'], ['#live-picks', 'RSVP · Join me'], ['#live-picks', 'Idea · Join me'], ['#live-picks', 'Apply · Join me']] : [], `${what}: the chips, all told`); // BLOG-01 (2026-12-20): each '#live-picks' — '#live-join' until then
    assert.equal(`#${LIVE_SECTION_IDS.picks}`, '#live-picks'); // BLOG-01 (2026-12-20): `#${LIVE_SECTION_IDS.join}`, '#live-join', until then
    const joinSections = under(page, (e) => e.tag === 'section' && e.attrs.id === 'live-picks'); // BLOG-01 (2026-12-20): the events — e.attrs.id === 'live-join' until then
    assert.equal(joinSections.length, chips ? 1 : 0, `${what}: the section a chip opens is drawn exactly where a row hands a hosted event`); // BLOG-04 (2026-12-21): the events hold the hosted events alone — 1, '…drawn — with no chip too, the stop’s places on the plan in it', until then // BLOG-02 (2026-12-20): the events drawn wherever the stop holds a place on its plan, been or not — chips ? 1 : 0, '…drawn exactly when there is a chip', until then
    assert.equal(joinSections.flatMap((section) => under(section, (e) => e.attrs['data-live-joins'] !== undefined)).length, chips ? 1 : 0, `${what}: Join me’s list in it exactly when there is a chip`); // BLOG-04 (2026-12-21): over the sections drawn — none with no event; under(joinSections[0], …) until then // BLOG-02 (2026-12-20): the line above's "exactly when", re-said of Join me's list
    assert.equal(html.includes('ts-post-chip"'), chips, `${what}: no chip’s class anywhere without an event`);
    // JOIN ME'S OWN LIST: the events' row of cards, its entries cards with no bar's class, no place and no chip. BLOG-01 (2026-12-20): the join section's own list, `ts-live-words` alone, its entries the journal's items, until then.
    for (const section of chips ? joinSections : []) { // BLOG-02 (2026-12-20): the section with a chip — with none it holds no Join me (joinSections until then, drawn with a chip alone)
      const joins = only(under(section, (e) => e.attrs['data-live-joins'] !== undefined), 'list of joins'); // BLOG-01 (2026-12-20): e.tag === 'ol' until then
      assert.deepEqual(joins.attrs, { class: 'ts-live-events__cards', tabindex: '0', 'aria-label': 'Join me', 'data-live-joins': 'true' }); // BLOG-01 (2026-12-20): { class: 'ts-live-words', 'data-live-joins': 'true' } until then
      assert.deepEqual(elements(joins).map((li) => [li.attrs.class, li.attrs.style, under(li, isChip).length]), elements(joins).map(() => ['ts-live-events__card', undefined, 0])); // BLOG-01 (2026-12-20): 'ts-live-words__item' until then
      assert.equal(elements(joins).length, 6); // BLOG-04 (2026-12-21): six — the stay's event and the pass's, past and never recorded, among them, each its card; the four ahead alone until then
    }

    // AND, ALL TOLD: the attributes the lists carry — no hook but the journal's two, no data- attribute of this step's — and the classes they wear, each typed here.
    assert.deepEqual([...new Set(all.flatMap((el) => Object.keys(el.attrs)))].sort(), chips ? ['aria-hidden', 'class', 'data-live-join-mark', 'data-live-word', 'data-live-word-line', 'href', 'style'] : ['aria-hidden', 'class', 'data-live-word', 'data-live-word-line', 'style'], `${what}: the lists’ attributes — no data- attribute of this step’s`); // BLOG-02 (2026-12-20): and data-live-join-mark, BLOG-02's, on a chip
    assert.deepEqual(wornClasses, ['ts-live-bars', 'ts-live-bars__bar', 'ts-live-bars__bar--mark', 'ts-live-bars__bar--top', 'ts-live-bars__hour', 'ts-live-bars__ink--plain', 'ts-live-words', 'ts-live-words__head', 'ts-live-words__item', 'ts-live-words__label', 'ts-live-words__name', 'ts-live-words__state', 'ts-live-words__text', 'ts-live-words__when', ...(chips ? ['ts-post-chip'] : []), 'ts-post-chip__kind', 'ts-post-ink--activity', 'ts-post-ink--entertainment', 'ts-post-ink--focus', 'ts-post-ink--meals', 'ts-post-ink--moto', 'ts-post-ink--sleep'], `${what}: the classes the lists wear`);
  }
});

// ── WHAT MAIN HOLDS (fe613611) ───────────────────────────────────────────────────────────────────────────────────

/** The files this step does not change at all, each whole: the five the read stands on, the calendar's three, and the fourteen named. */
const MAIN_WHOLE: Readonly<Record<string, string>> = {
  // BLOG-01 (2026-12-20): liveStops.ts by its hash, as HOST-05a left it — a file DAYCAL-01 never changed, so removed, not re-pointed (PINS-01)
  // BLOG-01 (2026-12-20): liveStopWords.ts by its hash — a file DAYCAL-01 never changed, so removed, not re-pointed (PINS-01)
  // BLOG-04 (2026-12-21): liveJoinWords.ts by its hash, as HOST-05c left it — a file DAYCAL-01 never changed, so removed, not re-pointed (PINS-01)
  // BLOG-01 (2026-12-20): liveStopsLoad.ts by its hash, its key 'live-stops-11' as HOST-05a left it — a file DAYCAL-01 never changed, so removed, not re-pointed (PINS-01)
  // SHEETWORDS-01 (2026-12-21): hostedEvents.ts by its hash — a file DAYCAL-01 never changed, so removed, not re-pointed (PINS-01)
  [EXTENT]: '00a90321f98c8c0ac7d61c76217da4940e6d85de6dac1d31ee605fb9addce45c',
  [CLOCKS]: '703b0a45454dcb41fc42b98f6b5863b1fa15cd782a8538d49c1666d58f64fc79',
  // ADDEVENT-01 (2026-12-23): 'src/components/shared/CalendarGrid.tsx', whole — a file DAYCAL-01 never changed, so removed, not re-pointed (PINS-01)
  // STATEMENTS-01 (2026-12-20): 'scripts/assert-tool-registry.ts', whole — a file DAYCAL-01 never changed; removed
  // STATEMENTS-01 (2026-12-20): 'src/lib/toolRegistry.ts', whole — a file DAYCAL-01 never changed; removed
  'src/components/trip/TripPostJournal.tsx': 'f80fb5ae409dd97389ffc7ec6a303f55ed9b345e2c31f4a5f183b1c2d13937a7',
  'src/components/trip/TripPostTabs.tsx': 'ff3f283ffc5cc1a44fad4cf2590dee5bb2cced70bd95f8245ad319538e1b9266',
  // BLOG-02 (2026-12-20): 'src/components/trip/TripPostView.tsx', whole — a file DAYCAL-01 never changed, so removed, not re-pointed (PINS-01)
  'src/lib/liveStopCards.ts': '88b6bf9ede8be87994130526151586fd683ba6a7223acbb5812ea99efbdc9037',
  'src/lib/liveStopsFrontDoor.ts': '8989c03e40ae6b18cac7529657e649a6e311528e2efbdf3fdd19fc0e279da68d',
  'src/lib/liveStopsRead.ts': 'c54c2c4ec0cc147a1359d015e5f82c6cdad3900f028f4d3c2946ce043e7a744e',
  'src/lib/stopDays.ts': '4f83042c58cfd4a1dbf6f9801623fa1cfee99b96c25b32a7c36d9acc9c41990d',
  'src/lib/stopSummary.ts': '733b2b0695fa40283f15dd0c6874962fc6dcc63802a840186cd8fc7d541d7e64',
  // REELS-01 (2026-12-22): 'src/app/my-trip/[id]/page.tsx', whole — a file DAYCAL-01 never changed, so removed, not re-pointed (PINS-01)
  // SHEETWORDS-01 (2026-12-21): 'src/lib/operations/ledger.ts', whole — a file DAYCAL-01 never changed, so removed, not re-pointed (PINS-01)
  // STOPPAGE-01 (2026-12-21): ledgerAnswer.ts by its hash — a file DAYCAL-01 never changed, so removed, not re-pointed (PINS-01)
};

// CARDS-01 (2026-12-21): MAIN_GLOBALS — the stylesheet whole, main's but for :259, by its hash — removed with its check (T6): PINS-01, CARDS-01 changed :248, a Join me card's rule's line, which DAYCAL-01 never wrote
/** The words' last rule, as it stood (globals.css :259), and the nine that join its line — in the live block's own way: tokens alone. */
const WORDS_LAST_RULE = '.ts-live .ts-live-words__text { margin: 0; max-width: 660px; font-size: 15.5px; line-height: 1.65; color: var(--ts-fs-ink); white-space: pre-line; overflow-wrap: anywhere; }';
const NINE_RULES = [
  '.ts-live .ts-live-bars { --ts-live-hours: clamp(44px, 12vw, 52px); display: grid; grid-auto-rows: minmax(calc(44px / 60), auto); column-gap: 6px; padding-top: 8px; }',
  '.ts-live .ts-live-bars__hour { position: relative; grid-column: 1 / -1; pointer-events: none; font-family: var(--font-mono); font-size: 11px; line-height: 1; color: var(--ts-fs-ink-muted); }',
  ".ts-live .ts-live-bars__hour::after { content: ''; position: absolute; top: 0; right: 0; left: var(--ts-live-hours); border-top: 1px solid var(--ts-fs-rule); }",
  ".ts-live .ts-live-bars__hour span { display: block; width: var(--ts-live-hours); text-align: right; transform: translateY(-50%); padding-right: 6px; box-sizing: border-box; /* HOST-05c (2026-12-20): the hour's label keeps off its line */ }", // HOST-05c (2026-12-20): the hour's label gains padding-right: 6px and box-sizing: border-box, and its dated note — without them until then,
  '.ts-live .ts-live-bars .ts-live-bars__bar { position: relative; z-index: 1; margin: 2px 0 3px; padding: 9px 14px 11px 19px; border-top: 0; border-radius: 12px; background-image: linear-gradient(rgb(var(--ts-fs-white) / 0.85), rgb(var(--ts-fs-white) / 0.85)); background-position: 5px 0; background-repeat: no-repeat; min-width: 0; overflow-wrap: anywhere; /* HOST-05c (2026-12-20): a long word wraps inside its bar */ }', // HOST-05c (2026-12-20): the bar gains min-width: 0 and overflow-wrap: anywhere, and its dated note — without them until then
  '.ts-live .ts-live-bars .ts-live-bars__bar--top { margin-bottom: 8px; }',
  '.ts-live .ts-live-bars .ts-live-bars__bar--mark { background-image: linear-gradient(rgb(var(--ts-fs-white) / 0.93), rgb(var(--ts-fs-white) / 0.93)); }',
  '.ts-live-bars__ink--plain { background-color: var(--ts-fs-ink-muted); }',
  '.ts-live .ts-live-bars .ts-live-words__label { margin-top: 8px; }',
];

// ── T6 · BY CONTENT ──────────────────────────────────────────────────────────────────────────────────────────────

test('T6 BY CONTENT: the leaf imports the calendar’s two files and defines no marker length and no clock rule of its own; no `Date.now` and no `new Date` in it; the journal imports no leaf as a value and types no word; the three lengths (146 · 322 · 2,196 — STOPPAGE-02, 2026-12-21: the view’s no longer held, PINS-01); liveStops.ts, liveStopWords.ts and the loader’s key are main’s (BLOG-01, 2026-12-20: no longer held — files this step never changed) (HOST-05a, 2026-12-19: liveStops.ts as HOST-05a leaves it and the key live-stops-11 — a handed event’s id and counts; main’s, and live-stops-10, until then) (HOST-05c, 2026-12-20: the view mounts the join button, a trip page’s own; and two of the nine rules gain the bar fixes) (BLOG-02, 2026-12-20: the journal’s chip wears data-live-join-mark, and the stylesheet is as BLOG-02 leaves it) (BLOG-04, 2026-12-21: the mark none on an event that already happened, as written — Alex’s ruling; the ink handed three times, the TYPES’ rows gone) (PLANS-CASTLE-01, 2026-12-28: the stylesheet’s length is 2,327 — 131 more, the rules of the home page’s Financial Software section, every one of them below :1627; 2,196 until then)', () => {
  const leaf = code(LEAF);
  // THE LEAF'S IMPORTS: the calendar's two pure files, the reader's TYPES, the words' leaf, HOST_WORDS and JOIN — no prisma, nothing of next, no react, no component.
  assert.deepEqual(specsOf(leaf, LEAF), ['./calendar/extent', './calendar/day', './liveStops', './liveStopWords', './operations/hostedEvents', './tripPostPageWords']);
  for (const line of [
    "import { assignLanes, blockExtent, type Extent, type Lane } from './calendar/extent';",
    "import { minutesOf } from './calendar/day';",
    "import type { LiveDayItem, LiveStopRow } from './liveStops';",
    "import { liveClockWords, liveSpanWords, liveWordItemOf, type LiveWordLine } from './liveStopWords';",
    "import { HOST_WORDS } from './operations/hostedEvents';",
    "import { JOIN } from './tripPostPageWords';",
  ]) assert.equal(count(leaf, `${line}\n`), 1, line);
  // AN ITEM'S EXTENT — the five rules, in order, whole (STOPPAGE-02, 2026-12-21: the second split in two — a flight or a stay no extent, any other cost row that ends later the marker; four until then): every extent is blockExtent's, handed clocks minutesOf read.
  assert.equal(count(leaf, [
    'function extentOf(item: LiveDayItem): Extent | null {',
    '  const clock = minutesOf(item.clock);',
    '  if (clock === null) return null;',
    '  const endsLater = item.row.endDay > item.row.day;',
    "  if (item.cost !== null && (item.cost.role === 'flight' || item.cost.role === 'stay')) return null;", '  if (item.cost !== null && endsLater) return blockExtent(clock, null);', // STOPPAGE-02 (2026-12-21): re-pointed in place — "  if (item.cost !== null && (item.cost.role === 'flight' || endsLater)) return blockExtent(clock, null);", one rule, until then
    '  if (item.cost === null && endsLater && minutesOf(item.row.end) !== null) return blockExtent(clock, DAY_END);',
    '  return blockExtent(clock, minutesOf(item.row.end));',
    '}',
  ].join('\n')), 1, 'extentOf, as written');
  assert.deepEqual([count(leaf, 'blockExtent('), count(leaf, 'minutesOf('), count(leaf, 'assignLanes('), count(leaf, 'extentOf(')], [3, 3, 1, 2], 'asked nowhere else: three extents, three clocks read, the lanes once, extentOf typed once and called once');
  assert.equal(count(leaf, 'const lanes = assignLanes(timed, (one) => one.start, (one) => one.end);'), 1, 'the calendar’s own lanes, over the items that have an extent');
  assert.deepEqual([count(leaf, 'startMin:'), count(leaf, 'endMin:'), count(leaf, 'flag:')], [0, 0, 0], 'no extent is built here');
  assert.equal(count(leaf, "return extent === null ? null : { start: extent.startMin, end: Math.min(extent.endMin, DAY_END), exact: extent.flag === null };"), 1, 'an extent is read as blockExtent hands it: stopped at the day’s end, exact where it wears no flag');
  // NO MARKER LENGTH OF ITS OWN: the leaf names none, and every number its code holds — read by TypeScript's own parser — is an hour's minutes, a day's hours, or 0, 1, 2.
  assert.equal(count(leaf, 'MARKER_MINUTES'), 0, 'the leaf names no marker length — blockExtent holds the one there is');
  const tree = ts.createSourceFile(LEAF, leaf, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const numbers: string[] = [];
  const patterns: string[] = [];
  const calls: string[] = [];
  const walk = (node: ts.Node): void => {
    if (ts.isNumericLiteral(node)) numbers.push(node.text);
    if (node.kind === ts.SyntaxKind.RegularExpressionLiteral) patterns.push(node.getText(tree));
    if (ts.isCallExpression(node) || ts.isNewExpression(node)) calls.push(node.expression.getText(tree));
    ts.forEachChild(node, walk);
  };
  walk(tree);
  assert.ok(numbers.length > 10 && calls.length > 30, 'the leaf was read');
  assert.deepEqual([...new Set(numbers)].sort(), ['0', '1', '2', '24', '60'], 'no made-up length');
  assert.deepEqual([count(leaf, 'const HOUR = 60;'), count(leaf, 'const DAY_END = 24 * HOUR;'), numbers.filter((n) => n === '60').length, numbers.filter((n) => n === '24').length], [1, 1, 1, 2], 'the hour once; the day’s hours in its end and in an hour line’s clock');
  // NO CLOCK RULE OF ITS OWN: no pattern, and no text taken apart — a clock is read by minutesOf alone. The one clock the leaf WRITES is an hour line's, for the page's clock words.
  assert.deepEqual(patterns, [], 'no pattern');
  assert.deepEqual(calls.filter((name) => /(?:^|\.)(?:split|match|matchAll|exec|test|slice|substring|substr|parseInt|parseFloat|Number|indexOf)$/.test(name)), [], 'no text is taken apart');
  assert.equal(count(leaf, "const hourClock = (minute: number): string => `${String((minute / HOUR) % 24).padStart(2, '0')}:00`;"), 1);
  assert.equal(count(leaf, 'hours.push({ label: liveClockWords(hourClock(minute)), rowFrom: lineOf(minute), rowTo: lineOf(minute) + (minute === to ? 1 : HOUR) });'), 1);
  // NO CLOCK READ: no Date at all, and nothing else that tells the time or reaches out.
  assert.doesNotMatch(leaf, /Date\.now|new Date|\bDate\b|performance\.now|process\.hrtime|process\.env|\bfetch\s*\(|Math\.random/, 'the leaf reads no clock');
  // THE PLACES, THE WORDS AND THE MARK, as written — and the throw by name for an item with an extent and no lane.
  for (const part of [
    'const lineOf = (minute: number): number => top + (minute - from) + 1;',
    "at: { rowFrom: onTop, rowTo: onTop + 1, colFrom: 2, colSpan: columns }, shape: 'top', ink, host };",
    'const place = { rowFrom: lineOf(span.start), rowTo: lineOf(span.end), colFrom: 2 + lane.lane * share, colSpan: share };',
    "when: span.exact ? liveSpanWords(item.row.start, item.row.end) : said.when, state: said.state, lines: said.lines, at: place, shape: span.exact ? 'bar' : 'mark', ink, host };",
    'const host = item.row.host === null || item.row.host.past ? null : { label: `${HOST_WORDS[item.row.host.mode]}${JOIN}${join.tab}`, href: join.href };', // BLOG-04 (2026-12-21): none on an event that already happened (Alex's ruling) — 'const host = item.row.host === null ? null : …' until then
    'const ink = inkOf(item.row);',
    'if (lane === undefined) throw new LiveDayBarsError(`liveDayBarsOf: the ${item.row.kind} on ${item.row.day} has an extent and no lane — an item with an extent stands in one`);',
    'const columns = lanes.reduce((most, lane) => lcm(most, lane.lanes), 1);',
  ]) assert.equal(count(leaf, part), 1, part);
  const thrown = new LiveDayBarsError('made up');
  assert.ok(thrown instanceof Error && thrown.name === 'LiveDayBarsError' && thrown.message === 'made up');
  for (const words of ['Join me', 'Open', 'Idea', 'RSVP', 'Apply', ' · ', 'midnight', 'all day', 'planned']) assert.equal(count(leaf, words), 0, `the leaf types no "${words}"`);

  // THE JOURNAL — still a client piece that imports NO LEAF AS A VALUE: react, a type, and the typed days' two pure functions.
  const journal = code(JOURNAL);
  assert.ok(/^\s*'use client';/.test(journal), 'a client piece');
  assert.deepEqual(specsOf(journal, JOURNAL), ['react', '@/lib/tripFigures', './TripPostJournal']);
  const journalTree = ts.createSourceFile(JOURNAL, journal, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  assert.deepEqual(journalTree.statements.filter(ts.isImportDeclaration).map((one) => [one.moduleSpecifier.getText(journalTree), one.importClause !== undefined && one.importClause.isTypeOnly]), [["'react'", false], ["'@/lib/tripFigures'", true], ["'./TripPostJournal'", false]], 'the one import from a leaf is a type’s');
  for (const name of ['liveDayBars', 'liveDayBarsOf', 'LIVE_BAR_SHAPES', 'liveWordItemOf', 'liveSpanWords', 'liveClockWords', 'HOST_WORDS', 'blockExtent', 'assignLanes', 'minutesOf', 'MARKER_MINUTES']) assert.equal(count(journal, name), 0, `the journal names no ${name}`);
  // …and it TYPES NO WORD — read as TypeScript's own parser reads it: no text is typed in its markup at all, and under the list every string is a class, an attribute's value or a piece of a place.
  const typed: string[] = [];
  const everyText = (node: ts.Node): void => {
    if (ts.isJsxText(node) && !node.containsOnlyTriviaWhiteSpaces) typed.push(node.getText(journalTree));
    ts.forEachChild(node, everyText);
  };
  everyText(journalTree);
  assert.deepEqual(typed, [], 'no text node is drawn: not a word, not a space');
  const listsFound: ts.JsxElement[] = [];
  const find = (node: ts.Node): void => {
    if (ts.isJsxElement(node) && node.openingElement.tagName.getText(journalTree) === 'ol') listsFound.push(node);
    ts.forEachChild(node, find);
  };
  find(journalTree);
  assert.equal(listsFound.length, 1, 'the one list');
  const strings: string[] = [];
  const attributes: string[] = [];
  const tags: string[] = [];
  const read = (node: ts.Node): void => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) strings.push(node.text);
    else if (ts.isTemplateExpression(node)) strings.push(node.head.text, ...node.templateSpans.map((part) => part.literal.text));
    if (ts.isJsxAttribute(node)) attributes.push(node.name.getText(journalTree));
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) tags.push(node.tagName.getText(journalTree));
    ts.forEachChild(node, read);
  };
  read(listsFound[0]);
  assert.deepEqual(strings, [
    'ts-live-words ts-live-bars', 'var(--ts-live-hours) repeat(', ', minmax(0, 1fr))', // the list: its two classes, and its columns — the hours' own, then `columns` equal ones
    'ts-live-bars__hour', 'true', '', ' / ', '', // an hour line: its class, aria-hidden, its rows
    'ts-live-words__item ts-live-bars__bar', ' ', '', 'bar', '', ' ts-live-bars__bar--', '', 'ts-live-bars__ink--plain', // an item: its classes — a bar wears no shape class; the plain ink with none
    '', ' / ', '', '', ' / span ', '', // its rows and its columns
    'ts-live-words__head', 'ts-post-chip__kind', 'ts-live-words__name', 'ts-live-words__when', 'ts-live-words__state', 'ts-post-chip', 'ts-live-words__label', 'ts-live-words__text',
  ], 'every string under the list: a class, an attribute’s value, a piece of a place — no word');
  assert.deepEqual(tags, ['ol', 'li', 'span', 'li', 'p', 'span', 'span', 'span', 'span', 'a', 'div', 'p', 'p']);
  assert.deepEqual(attributes, ['className', 'style', 'key', 'className', 'aria-hidden', 'style', 'key', 'className', 'data-live-word', 'style', 'className', 'className', 'className', 'className', 'className', 'href', 'className', 'data-live-join-mark', 'key', 'data-live-word-line', 'className', 'className'], 'no data- attribute of this step’s joins the two that stood'); // BLOG-02 (2026-12-20): but data-live-join-mark on the chip, after its className — BLOG-02's, answered by the events' body; …, 'href', 'className', 'key', …, 'no data- attribute joins the two that stood', until then
  assert.equal(count(journal, '{item.host !== null && <a href={item.host.href} className="ts-post-chip" data-live-join-mark>{item.host.label}</a>}</p>'), 1, 'the chip: after the state, the last of the head — its href and its words the mark’s'); // BLOG-02 (2026-12-20): the chip wears data-live-join-mark — the events' body opens Join me on its press
  assert.equal(count(journal, '<li key={at} className="ts-live-bars__hour" aria-hidden="true" style={{ gridRow: `${hour.rowFrom} / ${hour.rowTo}` }}><span>{hour.label}</span></li>'), 1, 'an hour line');

  // THE VIEW — asks the leaf once, a day: with the day's items, a row's ink, and the JOIN mark's word and href, the events' (BLOG-01, 2026-12-20: the join section's tab words and href until then). The ink is worked out once, beside dayTypes, by category and kind; a TYPE with none is null.
  const view = code(VIEW);
  assert.equal(count(view, "...liveDayBarsOf(liveDayItemsOf(stop, day), typeInkOf, { tab: LIVE_EVENTS_JOIN, href: `#${LIVE_SECTION_IDS.picks}` }),"), 1); // BLOG-01 (2026-12-20): "{ tab: liveSectionWords('join', stop).tab, href: `#${LIVE_SECTION_IDS.join}` }" until then
  assert.deepEqual([count(view, 'liveDayBarsOf('), count(view, 'liveWordItemOf'), count(view, 'typeInkOf')], [1, 0, 3], 'asked once; the words’ own asked by the leaf now; the ink typed once and handed to the bars once — and to Join me’s cards'); // BLOG-04 (2026-12-21): three — the TYPES' rows, handed their ink, went; [1, 0, 4], '… — and to the events’ rows and cards', until then; // BLOG-01 (2026-12-20): [1, 0, 2], 'the ink typed once and handed once', until then
  assert.equal(count(view, 'const typeInks = stop.hours.flatMap((account) => account.types.map((type) => ({ category: account.category, kind: type.kind }))).map((held, at) => ({ category: held.category, kind: held.kind, ink: dayTypes[at].ink })); const typeInkOf = (row: { category: string | null; kind: string }): string | null => { const held = typeInks.find((one) => one.category === row.category && one.kind === row.kind); return held === undefined ? null : held.ink; };'), 1, 'a TYPE’s ink by its category and kind — and null, said, where it holds no hours');
  assert.ok(view.includes("import LiveStopJournal, { type LiveJournalDay, type LiveJournalWeek } from './LiveStopJournal'; import { liveDayBarsOf } from '@/lib/liveDayBars';"), 'the leaf’s import joins the journal’s line');
  assert.ok(view.includes("import { liveDayItemsOf, liveJournalOpenDay, liveRowFilled, type LiveStop } from '@/lib/liveStops';\n") && view.includes("import type { PublishedSummary } from '@/lib/stopSummaryRead'; import { LIVE_PLACES_JOIN_KEY, livePlacesOf } from '@/lib/livePlaces'; import LivePlaces from './LivePlaces';"), ':35 stands as it stood, and :41 holds the events’ leaf and body'); // BLOG-01 (2026-12-20): "…; import { liveJoinsOf } from '@/lib/liveStops'; import { liveJoinItemOf } from '@/lib/liveJoinWords';" on :41, ':35 and :41 stand as they stood', until then
  // NO CALENDAR COMPONENT is mounted on the trip page: of the components the three files import, each is the trip page's own.
  // STOPPAGE-02 (2026-12-21): assert.deepEqual(specsOf(view, VIEW).filter((spec) => spec.startsWith('.') || spec.includes('components/')), ['./LivePlaces', './TripPostTabs', './LiveStopJournal', './StopSummaryPanel', './TripPostView']), the view's components to the letter — removed (PINS-01: STOPPAGE-02's './LiveShareCard' joins :49, the owner's panel's line, never DAYCAL-01's); the next line, no calendar component in any of the three, stands // BLOG-01 (2026-12-20): the events' body first, a trip page's own, on :41 — './LiveJoinButton' there, which it mounts now, until then // HOST-05c (2026-12-20): the join button joins first, a trip page's own — imported on :41, above the others — the four until then
  for (const [file, src] of [[VIEW, view], [JOURNAL, journal], [LEAF, leaf]] as const) for (const spec of specsOf(src, file)) assert.doesNotMatch(spec, /CalendarGrid|HubCalendar|DayCalendarView|components\/(?:shared|hub|calendar)|prisma|^next\b/, `${file}: ${spec}`);

  // THE THREE LENGTHS: every addition joined a line that stood.
  assert.deepEqual([JOURNAL, GLOBALS].map((file) => linesOf(file).length), [146, 2327]); // STOPPAGE-02 (2026-12-21): the view's length second (VIEW, 322) removed — STOPPAGE-02 took the budget by category's sixteen lines out of the view (main's :288–:303) for a dated line and the card (LiveShareCard.tsx), lines DAYCAL-01 never wrote (PINS-01)
  // THE STYLES: the nine rules on the line of the words' last rule (:259), after it, byte for byte — tokens alone: no colour typed, the page's white the one colour laid, at the two veils. HOST-05c (2026-12-20): two of them as HOST-05c leaves them, the bar fixes joined in each.
  assert.equal(linesOf(GLOBALS)[258], [WORDS_LAST_RULE, ...NINE_RULES].join(' '), 'globals.css :259');
  // …AND NO OTHER LINE OF THE SHEET CHANGED: with the words' last rule alone put back on :259, the sheet is main's, byte for byte. BLOG-01 (2026-12-20): the sheet as BLOG-01 leaves it — the events' rules on the picks' lines, its sentence on the block's header.
  // CARDS-01 (2026-12-21): the sheet main's but for :259, by MAIN_GLOBALS — removed (PINS-01: CARDS-01 changed :248, a line DAYCAL-01 never wrote); the nine rules on :259 are held above and below
  for (const rule of NINE_RULES) {
    assert.equal(count(whole(GLOBALS), rule), 1, `${rule.slice(0, 50)}: once`);
    assert.doesNotMatch(rule, /#[0-9a-fA-F]{3,8}\b|rgba\(|hsl|!important|url\(/, `${rule.slice(0, 50)}: no colour typed`);
    assert.equal(count(rule, 'rgb('), count(rule, 'rgb(var(--ts-fs-white) / 0.85)') + count(rule, 'rgb(var(--ts-fs-white) / 0.93)'), `${rule.slice(0, 50)}: the page’s white alone, at 85% and 93%`);
    assert.deepEqual((rule.match(/var\((--[\w-]+)\)/g) ?? []).filter((token) => !['var(--ts-live-hours)', 'var(--font-mono)', 'var(--ts-fs-ink-muted)', 'var(--ts-fs-rule)', 'var(--ts-fs-white)'].includes(token)), [], `${rule.slice(0, 50)}: the page’s tokens, and the block’s one property`);
  }
  assert.equal(count(whole(GLOBALS), '--ts-live-hours:'), 1, 'the hours’ column’s width is set once');

  // BLOG-01 (2026-12-20): the reader and the words' leaf by their hashes, and the kept answer's key — files DAYCAL-01 never changed, so removed, not re-pointed (PINS-01)
  for (const name of ['liveDayBarsOf', 'liveDayBars']) for (const file of [LOAD, READER, WORDS, 'src/lib/liveStopsRead.ts']) assert.equal(count(code(file), name), 0, `${file} names no ${name}: the bars are worked out at render`);
});

// ── T7 · NOTHING ELSE MOVED ──────────────────────────────────────────────────────────────────────────────────────

test('T7 NOTHING ELSE MOVED: the five the read stands on — the join’s words (BLOG-01, 2026-12-20: the reader and the words’ leaf before it, and the loader after it, until then — files this step never changed) (HOST-05c, 2026-12-20: as HOST-05c leaves them — every entry’s Going line), the loader, the hosting rules — and the calendar’s three, byte for byte main’s (HOST-05a, 2026-12-19: the reader, the loader and the hosting rules as HOST-05a leaves them, and the sheet’s rules and its answer below; main’s until then); the law, the registry, the middleware, the typed post’s three components (BLOG-02, 2026-12-20: its two — TripPostView.tsx, a file this step never changed, no longer held), the cards, the front door, the one read, the two prompts’ files, the page file (REELS-01, 2026-12-22: no longer held — a file this step never changed), the sheet’s rules and its answer, and every file under prisma, src/app/api and the workbench, byte for byte main’s (HOST-05b, 2026-12-19: but the front door law’s clause, re-said by ruling, and the guests’ route under src/app/api) (AUTH-02, 2026-12-20: and the nextauth route under src/app/api, as AUTH-02 changes it); no migration (BLOG-04, 2026-12-21: the join’s words by their hash — a file this step never changed — removed (PINS-01))', () => {
  // The files this step does not change, each whole.
  for (const [file, sha] of Object.entries(MAIN_WHOLE)) assert.equal(sha256(whole(file)), sha, `${file} is main’s, byte for byte`);
  assert.equal(Object.keys(MAIN_WHOLE).length, 9); // ADDEVENT-01 (2026-12-23): 9 — the shared grid (CalendarGrid.tsx) removed (a file DAYCAL-01 never changed — PINS-01); 10 until then. REELS-01 (2026-12-22): 10 — the stop's page removed (a file DAYCAL-01 never changed — PINS-01); 11 until then. WORKLOG-01b (2026-12-22): 11 — src/middleware.ts removed (a comment there re-said, FD-1d’s line, a file DAYCAL-01 never changed — PINS-01); 12 until then. STOPPAGE-01 (2026-12-21): 12 — ledgerAnswer.ts removed; 13 until then. BLOG-04 (2026-12-21): 13 — liveJoinWords.ts removed; 14 until then. SHEETWORDS-01 (2026-12-21): 14 — hostedEvents.ts and ledger.ts removed; 16 until then. BLOG-02 (2026-12-20): 16 — the typed post's view removed; 17 until then. STATEMENTS-01 (2026-12-20): 17 — the law's entry and the registry's removed; 19 until then. BLOG-01 (2026-12-20): 19 — the reader, the words' leaf and the loader gone from it; 22 until then
  // The five lengths, and the calendar's leaf's.
  assert.deepEqual([LOAD, HOSTED, EXTENT].map((file) => linesOf(file).length), [40, 602, 96]); // CARDS-01 (2026-12-21): the join's words' length (79) removed — a file DAYCAL-01 never changed (PINS-01) // BLOG-01 (2026-12-20): the reader's and the words' leaf's lengths (771, 536) went — files DAYCAL-01 never changed (PINS-01)
  // PINS-01 (2026-12-20): three folders (prisma, src/app/api and src/components/workbench), each by its files' count and one hash — a snapshot of main; removed
  // NO MIGRATION: the folder as main lists it, its latest dated one HOST-02's; none names this step.
  const migrations = readdirSync(resolve(process.cwd(), MIGRATIONS)).sort();
  // PINS-01 (2026-12-20): the migrations list's hash, its count, its dated count and its newest — a snapshot of main; removed
  assert.deepEqual(migrations.filter((name) => /day_?cal/i.test(name)), []);
});
