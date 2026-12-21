/**
 * DAYCAL-01 (2026-12-19) — A DAY OF A LIVE STOP AS BARS ON ITS HOURS. The journal's open day lists its items one under another
 * no longer: each stands on a grid of the day's hours, and this leaf works out every place on that grid. PURE: no prisma, nothing
 * of next, no react and no clock — the items, a row's ink and the join section's words are arguments. Nothing is worked out twice:
 *
 *   an item's EXTENT   the calendar's own and no other — src/lib/calendar/extent.ts blockExtent, the one place a block's extent is
 *                      decided, handed clocks read by the calendar's own rule (src/lib/calendar/day.ts minutesOf)
 *   side by side       the calendar's own lanes (extent.ts assignLanes), over the items that have an extent, in the day's order
 *   an item's WORDS    the journal's own (src/lib/liveStopWords.ts liveWordItemOf); a span of two clocks and an hour's label are
 *                      the live page's (liveSpanWords, liveClockWords)
 *   a MARK's words     the mode as the hosting rules say it (src/lib/operations/hostedEvents.ts HOST_WORDS), the page's JOIN
 *                      (src/lib/tripPostPageWords.ts), then the join section's tab words, which the view hands in with its href
 *
 * AN ITEM'S EXTENT — the first that holds (extentOf):
 *   1. its clock (LiveDayItem.clock: a flight's landing, any other row's start) is none, or is a word (an all-day line's)
 *        → NO EXTENT: it stands on top
 *   2. it is a cost row of role 'flight' or 'stay' → NO EXTENT: on top of its day, full width, its when kept (STOPPAGE-02, Alex,
 *        2026-12-21: rule 2 split — a flight, or any cost row whose endDay is after its day, a stay too, stood in a lane as the marker until then)
 *   3. it is any other cost row whose endDay is after its day (a rental)
 *        → blockExtent(its clock, no end): the calendar's marker, a point on the clock, as before
 *   4. it is a day row (no cost) whose endDay is after its day and whose end is a clock
 *        → blockExtent(its start, the day's end)
 *   5. every other
 *        → blockExtent(its start, its end): exact — the calendar's marker when it has no end, or an end before its start
 * A flight's start is another clock's, so a flight is never drawn from its start to its end: its when is its landing.
 * No length is made up here: a marker's is the calendar's own (extent.ts MARKER_MINUTES), which this file neither defines nor reads.
 * Nothing is placed past the day's end (DAY_END): an extent that would pass it stops there.
 *
 * THE GRID — every place handed is a grid line, counted from 1:
 *   rows      one a minute, from the hour that holds the day's first start (`from`) to the hour that ends its last end, never past
 *             DAY_END. Above them one row for each item with no extent, in the day's order (`top` of them). So a minute m stands
 *             on line top + (m − from) + 1.
 *   columns   the first is the hours'. After it `columns` equal ones — the least common multiple of the lanes' counts, 1 with no
 *             overlap — so every item's share of the width is a whole number of them.
 *   an item on top           rows k to k + 1 (k its place among those on top, from 1); columns 2 to the end
 *   an item with an extent   rows the lines of its start and its end; first column 2 + lane × (columns ÷ lanes), spanning
 *                            columns ÷ lanes
 *   an hour line             one per hour from the first to the last: an hour of rows each, the last one row of its own; none when
 *                            no item has an extent
 *
 *   liveDayBarsOf(items, inkOf, join)   { items, hours, columns }
 *     items     the day's items in the order given (src/lib/liveStops.ts liveDayItemsOf's), each: kind, name, when, state, lines —
 *               the journal's words, `when` both clocks where its extent is exact — then at, shape, ink and host (BLOG-04, 2026-12-21: none on an item whose event already happened)
 *     hours     the hour lines, each { label, rowFrom, rowTo }
 *     columns   as above
 *
 * AN ITEM'S INK is asked of `inkOf`, the row's own: a string, or null where its TYPE has none — handed on as it is, never swapped
 * for another's. An item that has an extent and no lane is thrown by name.
 */

import { assignLanes, blockExtent, type Extent, type Lane } from './calendar/extent';
import { minutesOf } from './calendar/day';
import type { LiveDayItem, LiveStopRow } from './liveStops';
import { liveClockWords, liveSpanWords, liveWordItemOf, type LiveWordLine } from './liveStopWords';
import { HOST_WORDS } from './operations/hostedEvents';
import { JOIN } from './tripPostPageWords';

export class LiveDayBarsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LiveDayBarsError';
  }
}

/** How an item stands on its day: on top (no extent) · a bar (an exact extent) · a mark (the calendar's marker). */
export const LIVE_BAR_SHAPES = ['top', 'bar', 'mark'] as const;
export type LiveBarShape = (typeof LIVE_BAR_SHAPES)[number];

/** An item's place on the grid: its rows and its columns, each a grid line counted from 1. */
export interface LiveBarPlace { rowFrom: number; rowTo: number; colFrom: number; colSpan: number }
/** A hosted item's mark: its words, and the section it opens. */
export interface LiveBarHost { label: string; href: string }
/** An item of the day as its bar says it: the journal's words for it, then its place, its shape, its ink (null: its TYPE has none) and its mark (null: its row hands no event — BLOG-04, 2026-12-21: or hands one that already happened). */
export interface LiveBarItem { kind: string; name: string; when: string | null; state: string | null; lines: LiveWordLine[]; at: LiveBarPlace; shape: LiveBarShape; ink: string | null; host: LiveBarHost | null }
/** An hour line: its label in the page's clock words, and its rows. */
export interface LiveBarHour { label: string; rowFrom: number; rowTo: number }
/** A day as bars: its items, its hour lines, and how many equal columns stand after the hours'. */
export interface LiveDayBars { items: LiveBarItem[]; hours: LiveBarHour[]; columns: number }
/** The join section, as the view hands it: its tab words and its href. */
export interface LiveBarJoin { tab: string; href: string }

/** An hour, in minutes. */
const HOUR = 60;
/** The day's end, in minutes past midnight: nothing is placed past it. */
const DAY_END = 24 * HOUR;

/** An item's extent by the first rule that holds — null where it has none. Every extent handed back is blockExtent's own. */
function extentOf(item: LiveDayItem): Extent | null {
  const clock = minutesOf(item.clock);
  if (clock === null) return null;
  const endsLater = item.row.endDay > item.row.day;
  if (item.cost !== null && (item.cost.role === 'flight' || item.cost.role === 'stay')) return null;
  if (item.cost !== null && endsLater) return blockExtent(clock, null);
  if (item.cost === null && endsLater && minutesOf(item.row.end) !== null) return blockExtent(clock, DAY_END);
  return blockExtent(clock, minutesOf(item.row.end));
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const lcm = (a: number, b: number): number => (a / gcd(a, b)) * b;
/** An hour line's minute as a clock's text, for the page's clock words: 600 → '10:00'; the day's end reads as the hour it is, '00:00'. */
const hourClock = (minute: number): string => `${String((minute / HOUR) % 24).padStart(2, '0')}:00`;

/**
 * A day's items as bars on its hours (this file's header holds the rule whole). `items`: the day's items, in the order they are
 * drawn. `inkOf`: a row's ink, or null. `join`: the join section's tab words and its href, read only for an item whose row hands
 * a hosted event.
 */
export function liveDayBarsOf(items: readonly LiveDayItem[], inkOf: (row: LiveStopRow) => string | null, join: LiveBarJoin): LiveDayBars {
  // each item's extent, none past the day's end
  const spans = items.map((item) => {
    const extent = extentOf(item);
    return extent === null ? null : { start: extent.startMin, end: Math.min(extent.endMin, DAY_END), exact: extent.flag === null };
  });
  // the items that have an extent, in the day's order, and the calendar's own lanes over them
  const timed = spans.flatMap((span, at) => (span === null ? [] : [{ at, start: span.start, end: span.end }]));
  const lanes = assignLanes(timed, (one) => one.start, (one) => one.end);
  const laneOf = new Map<number, Lane>(timed.map((one, n) => [one.at, lanes[n]]));
  const columns = lanes.reduce((most, lane) => lcm(most, lane.lanes), 1);
  // the rows: those on top first, then a row a minute from the first hour
  const top = spans.filter((span) => span === null).length;
  const from = timed.length === 0 ? 0 : Math.floor(Math.min(...timed.map((one) => one.start)) / HOUR) * HOUR;
  const to = timed.length === 0 ? 0 : Math.ceil(Math.max(...timed.map((one) => one.end)) / HOUR) * HOUR;
  const lineOf = (minute: number): number => top + (minute - from) + 1;
  let onTop = 0;
  const bars = items.map((item, at): LiveBarItem => {
    const said = liveWordItemOf(item);
    const span = spans[at];
    const ink = inkOf(item.row);
    const host = item.row.host === null || item.row.host.past ? null : { label: `${HOST_WORDS[item.row.host.mode]}${JOIN}${join.tab}`, href: join.href }; // BLOG-04 (Alex, 2026-12-21): no mark on an event that already happened — its card in the events draws no button, nothing is left to join; the reader handed a past event none until then, so the day bars mark what they marked — `item.row.host === null ? null` alone until then
    if (span === null) {
      onTop += 1;
      return { kind: said.kind, name: said.name, when: said.when, state: said.state, lines: said.lines, at: { rowFrom: onTop, rowTo: onTop + 1, colFrom: 2, colSpan: columns }, shape: 'top', ink, host };
    }
    const lane = laneOf.get(at);
    if (lane === undefined) throw new LiveDayBarsError(`liveDayBarsOf: the ${item.row.kind} on ${item.row.day} has an extent and no lane — an item with an extent stands in one`);
    const share = columns / lane.lanes;
    const place = { rowFrom: lineOf(span.start), rowTo: lineOf(span.end), colFrom: 2 + lane.lane * share, colSpan: share };
    return { kind: said.kind, name: said.name, when: span.exact ? liveSpanWords(item.row.start, item.row.end) : said.when, state: said.state, lines: said.lines, at: place, shape: span.exact ? 'bar' : 'mark', ink, host };
  });
  // an hour line an hour, from the first to the last: an hour of rows each, the last one row of its own
  const hours: LiveBarHour[] = [];
  if (timed.length > 0) for (let minute = from; minute <= to; minute += HOUR) hours.push({ label: liveClockWords(hourClock(minute)), rowFrom: lineOf(minute), rowTo: lineOf(minute) + (minute === to ? 1 : HOUR) });
  return { items: bars, hours, columns };
}
