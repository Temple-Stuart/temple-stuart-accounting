'use client';

import { useState, useMemo, useRef, useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import ResponsiveViewController from './ResponsiveViewController';
import { formatMoney, moneyColorClass, kindForSource } from '@/lib/money';
import { instantToZoned } from '@/lib/time';
import { FLAG_TEXT, assignLanes, blockExtent, unverifiedDurationExtent, type ExtentFlag } from '@/lib/calendar/extent';
import { isDateOnlyTripType } from '@/lib/calendar/tripItem';
import type { TileAccount, TileAccountState } from '@/lib/hub/tileAccount';
import { chipShows, legendOf, sharesColourWords, tileQuartetOf, toggleShown } from '@/lib/calendar/accountPalette';

// RUNWAY-DEEP: house toolbar treatments for the DARK mount (HubCalendar).

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

export interface CalendarEvent {
  id: string;
  source: string;
  title: string;
  icon?: string | null;
  startDate: string;        // YYYY-MM-DD
  endDate?: string | null;  // YYYY-MM-DD (for multi-day events)
  startTime?: string | null; // HH:MM (24h) for time-based positioning
  endTime?: string | null;   // HH:MM (24h)
  /** PR-Flight-Duration-Render: a flight's TRUE elapsed minutes. When present, block
   *  geometry is depart → depart+duration (NOT the naive stored end, which is a different
   *  zone → a 34h span). Null → an explicit flagged marker, never start→end. */
  durationMinutes?: number | null;
  /** PR-tz-3a: the true UTC instant anchor (ISO string) + the airport IANA zones, plumbed
   *  from calendar_events (snake→camel like durationMinutes). tz-3b renders the grid from
   *  these via instantToZoned when present; null → the naive path. Carried, not yet consumed. */
  startAt?: string | null;
  endAt?: string | null;
  startZone?: string | null;
  endZone?: string | null;
  isRecurring?: boolean;
  location?: string | null;
  budgetAmount?: number;
  /**
   * CAL-BOOK (Alex, 2026-12-04): A BOOKING'S DAYS AND ITS MONEY ON THEM, set by the tile's owner. bookedDays: the days it covers ('YYYY-MM-DD', COVERS
   * FROM through the day before COVERS TO) — the grid files the tile under each (eventsByDateKey). budgetByDay: its BUDGET placed on those days, in
   * dollars, by the time sheet's own split — a day's money reads it (perDayBudget). A tile that covers no days carries neither.
   */
  bookedDays?: readonly string[];
  budgetByDay?: Readonly<Record<string, number>>;
  /** PR-Hotel-Daily-Amortize: the event's COA code (e.g. 'P-9200'), plumbed from
   *  calendar_events.coa_code (snake→camel like durationMinutes). Used in the per-day footer
   *  to identify lodging (suffix '9200') for nightly amortization. Null on non-trip/old rows. */
  coaCode?: string | null;
  /**
   *  CAL-02 (Alex, 2026-10-27): a routine tile's ACCOUNT — book, code and the chart's
   *  name (null for a code the chart lacks) — and its state: 'account' · 'several' (a
   *  lined routine coded to more than one, account null) · 'none' (account null) ·
   *  'missing'. Read on the server by the window route, decided for the tile by
   *  tileAccount.ts; the drill panel prints the words. CAL-03 (Alex, 2026-10-27): the
   *  grid colours a routine tile by them — accountPalette.ts tileQuartetOf — and lists
   *  the accounts in the legend (legendOf). Absent on every other source.
   */
  account?: TileAccount | null;
  accountState?: TileAccountState;
  /**
   *  DAY-01: the event's stored coordinates (calendar_events.latitude/longitude,
   *  snake→camel like coaCode). Nothing writes them now: their one writer, the legacy planner's trip
   *  commit (trips/[id]/commit/route.ts), was deleted (LEGACY-DEL-01, 2026-09-29); stored rows keep theirs,
   *  every other source leaves them null. The grid itself does not draw them — the day view plots what is stored.
   */
  latitude?: number | null;
  longitude?: number | null;
  /**
   *  EVENT-01: the row's own category (calendar_events.category). The grid does
   *  not read it — it colours by source — but the day view hands it back when a
   *  hand-entered event is corrected, so the picker starts on what is stored.
   */
  category?: string | null;
  /**
   *  TRAVEL-01: a committed trip item's vendor, the provider it was booked
   *  through, and its trip_itinerary id — overlaid by the calendar feed. The
   *  grid draws none of them itself (the vendor rides `details`); the panel does.
   */
  vendor?: string | null;
  provider?: string | null;
  tripItemId?: string | null;
  /**
   *  TRAVEL-01: the item's type (trip_itinerary.vendorOptionType). The grid reads
   *  THIS one: a date-only type (activity, transfer, vehicle) carries the block
   *  window the feed overlaid — a same-zone clock, drawn exactly as stored by the
   *  non-trip path; only a flight takes the duration path.
   */
  itemType?: string | null;
  details?: string[];        // compact detail lines (e.g. "PYPL | Iron Condor", "B-6210 · $250")
  /**
   * Internal navigation target. When set, clicking the event routes to
   * this path via the Next router (client-side). Takes precedence over
   * onEventClick so per-event click targets work without requiring every
   * caller to thread a callback. PR-Ops-5.3.
   */
  href?: string;
}

export interface SourceConfig {
  label: string;
  icon: string;
  bg: string;
  dot: string;
  badge?: string;
  text?: string;
}

export interface CalendarGridProps {
  events: CalendarEvent[];
  sourceConfig: Record<string, SourceConfig>;
  defaultView?: 'week' | 'month' | 'day';
  anchorDate?: string;
  highlightStart?: string;
  highlightEnd?: string;
  onEventClick?: (event: CalendarEvent, mouseEvent?: MouseEvent) => void;
  showBudgetTotals?: boolean;
  showCategoryLegend?: boolean;
  compact?: boolean;
  /**
   * Opt-in (PR-Ops-Cal-4): enables the Day view + the mobile auto-default to
   * Day below 768px. Default false — when off there is no Day button, the
   * auto-default effect is inert, and `calendarView` can never become 'day',
   * so existing callers (Trading, both Trips) render byte-identically.
   */
  enableDayView?: boolean;
  /**
   * Opt-in (PR-Ops-Hub-Header-1): applies Hub header chrome to the toolbar zone
   * — a purple-wash background + strong purple top border so the control surface
   * reads as its own zone, plus solid-purple active / muted-purple inactive view
   * buttons. Default false — when off the toolbar markup is byte-identical to
   * before, so Trading and both Trips are unaffected.
   */
  enableHubChrome?: boolean; /** ADDEVENT-01 (2026-12-23): one more control at the head of the toolbar's right side, before Today — the caller's own node, drawn as handed; without it the toolbar is the one it was. On this line, so no line below it moves. */ toolbarAction?: ReactNode;
  /**
   * Opt-in (PR-Calendar-Native): on phone (<768px, via the enableDayView/enableHubChrome
   * mobile signal) show ONLY the Day view — hide the Week/Month buttons — and surface a
   * horizontal week strip (S M T W T F S + dates) to tap between days. Default false →
   * desktop and the other callers keep Day/Week/Month unchanged.
   */
  phoneDayOnly?: boolean;
  /**
   * Opt-in (PR-Calendar-Native): fires when the grid's own nav changes the visible
   * month, so the parent can refetch that month's events. This lets the grid's toolbar
   * be the single date nav (the parent drops its own redundant month-nav). Default
   * undefined → no-op for the other callers.
   */
  onMonthChange?: (year: number, month: number) => void;
  /**
   * PR-calendar-visible-range: fires with the VISIBLE window (inclusive 'YYYY-MM-DD')
   * whenever the view/nav changes — day→[day,day], week→[weekStart,weekStart+6],
   * month→[month-01,month-lastDay]. Lets the parent fetch exactly what's on screen, so a
   * week/day spanning a month boundary loads ALL its events. Additive — onMonthChange stays.
   */
  onRangeChange?: (from: string, to: string) => void;
  /**
   * Opt-in (PR-Calendar-Seamless): drop the outer card chrome (rounded corners, border,
   * shadow) so the grid sits FLUSH inside a parent that already provides the frame —
   * one continuous surface under a header band (a flush day-view look). Default false →
   * the other callers keep their floating card.
   */
  flush?: boolean;
  /**
   * DAY-01 STEP 2: clicking a DAY (a month cell, or the week view's day header)
   * hands the parent that day's key, 'YYYY-MM-DD'. Additive and optional — the
   * month cell already wore `cursor-pointer` with nothing behind it; every
   * caller that does not pass this keeps exactly the behaviour it had.
   */
  onDayClick?: (dateKey: string) => void;
  /**
   * CAL-FILL (2026-12-04): fill the parent's height from sm. The card is a column as tall as its parent and its body
   * takes what the toolbar and the legend leave: in Day and Week the hours' box runs down to the day's totals at the
   * parent's foot and scrolls on its own, never the page; in Month the weeks share the height. Below sm, and for every
   * caller that does not pass it (only /calendar's HubCalendar does), each class is the one it was.
   */
  fillRoom?: boolean;
  /**
   * CAL-MONTH (2026-12-04): a month day lists its stops by name under its total — the day and week's own blocks in start
   * order, a stop over several days on each day it runs, and "+N more" when they do not fit (monthStopRowsOf, MonthStops) —
   * in place of the detail lines and the dots. Without it the month cell is the one it was (Trade Log's month).
   */
  monthStops?: boolean;
  /** CAL-DS-THEME: light default (byte-identical); HubCalendar passes 'dark'. */
}

// ═══════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const HOUR_HEIGHT = 52; // Calendar redesign: roomier rows, day-view spacing
const START_HOUR = 0;   // 12 AM
const END_HOUR = 24;    // 12 AM next day
const TOTAL_HOURS = END_HOUR - START_HOUR; // 24
// GRID-01 (2026-09-18): the render FLOOR is ONE TEXT LINE. A block shorter than
// that is drawn one line tall so its first characters show (the whole label rides
// its hover). It prevents an unreadable sliver and claims no time — the subtitle
// never prints an end the row does not have. The old floor was 1.5 hours
// (HOUR_HEIGHT * 1.5): every block shorter than 90 minutes was drawn as 90.
const MIN_BLOCK_PX = 26;
// The same floor in minutes at this scale — what the lane layout treats as a
// block's drawn span, so two slivers that would overlap on screen share no lane.
const MIN_BLOCK_MINUTES = (MIN_BLOCK_PX / HOUR_HEIGHT) * 60;

const parseDate = (dateStr: string): Date => {
  const [year, month, day] = dateStr.split('T')[0].split('-').map(Number);
  return new Date(year, month - 1, day);
};

const dateToKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const timeToMinutes = (time: string): number => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + (m || 0);
};

const formatTime12h = (time: string): string => {
  const [h, m] = time.split(':').map(Number);
  if (isNaN(h)) return time;
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m || 0).padStart(2, '0')} ${ampm}`;
};

type TzMode = 'local' | 'home';

// PR-tz-3b: the FIXED home-base anchor. Trip events with a stored UTC instant (start_at)
// render their wall-clock in THIS zone, so geometry + label agree on one timeline. tz-4 will
// swap this for the tzMode-selected (trip-local) zone — tz-3b is the fixed anchor only.
const HOME_ANCHOR = 'America/Los_Angeles';

// PR-tz-4: resolve the DISPLAY zone for one end of an event from the live Trip-Local toggle.
// 'home' → the fixed HOME_ANCHOR (tz-3b behavior, one timeline). 'local' (Trip Local) → the
// event's OWN stored trip zone (depart uses start_zone, arrival uses end_zone). When Trip Local
// is selected but this row carries no trip zone (non-flight/old rows have null zones — nothing
// to localize), fall to HOME_ANCHOR: there is no trip clock to show, so the anchor is the only
// honest zone. This is NOT a fallback that hides data — it's "no trip zone ⇒ show the anchor".
function resolveDisplayZone(tzMode: TzMode, eventZone: string | null | undefined): string {
  return tzMode === 'home' ? HOME_ANCHOR : (eventZone ?? HOME_ANCHOR);
}

// FOOT-01 (Alex, 2026-12-03): THE FIRST DAY THE GRID FILES A TILE UNDER, and its start minute — the one rule eventsByDateKey
// files a tile by and perDayBudget counts its money on. PR-tz-3b/4: a tile with a stored instant (startAt) departs on that
// instant's day and minute in the DEPART zone resolved from the toggle (Home → HOME_ANCHOR; Trip Local → start_zone), so
// day-membership matches getBlocksForDay's depart-day geometry; any other tile on its startDate, at its naive startTime (none on
// an all-day tile). Moved here from eventsByDateKey, unchanged, so the two read one rule.
function firstDayOf(e: CalendarEvent, tzMode: TzMode): { readonly key: string; readonly minute: number | null } {
  if (e.startAt) {
    const dep = instantToZoned(new Date(e.startAt), resolveDisplayZone(tzMode, e.startZone));
    return { key: dep.date, minute: timeToMinutes(dep.time) };
  }
  return { key: dateToKey(parseDate(e.startDate)), minute: e.startTime ? timeToMinutes(e.startTime) : null };
}

// PR-Hotel-Daily-Amortize: lodging is identified by its travel COA — '9200' is the lodging
// account (VENDOR_TYPE_TO_COA.lodging, vendor-commit/route.ts:13); coa_code is stored as
// '<prefix>-<number>' (e.g. 'P-9200'). Suffix-match is retroactive (every committed hotel carries
// it) and uniquely lodging (flight 9100, vehicle 9300, activity 9400, transfer 9600). NO
// icon/title sniffing in the money path — the COA is the accounting truth.
const LODGING_COA_CODE = '9200';
const isLodgingCoa = (c?: string | null): boolean => !!c && c.split('-').pop() === LODGING_COA_CODE;

// PR-Hotel-Daily-Amortize: a multi-day lodging stay's per-day FOOTER contribution. A hotel is a
// CONTINUOUS occupancy span (Span-Fill: a member of every day check-in→check-out inclusive), but
// its cost is one whole-stay total — so the per-day footer shows the AMORTIZED nightly rate
// (total ÷ nights) on each occupied night and $0 on the check-out day (= endDate), so the per-day
// sum reconciles to the stored total exactly. FOOT-01 (Alex, 2026-12-03): every other tile (flights,
// timed stops, single-day, non-lodging) counts its amount ONCE, on the first day the grid files it
// under (firstDayOf — its instant's day in the display zone, else its startDate), and 0 on every other
// day it spans; until then it was added on each of them, and since CAL-END a stop past midnight spans
// its days. nights is the explicit date-diff (NO +1 — that would be days). NO FALLBACK:
// nights <= 0 (bad dates) → full amount on the start day only, left visibly wrong, never
// divide-by-zero or silently defaulted.
// CAL-BOOK (Alex, 2026-12-04): A TILE WHOSE OWNER PLACED ITS MONEY ON ITS DAYS — budgetByDay, a booking's BUDGET by the time sheet's own split
// (ledger.ts bookingDaysOf) — counts the amount it names for this day and 0 on a day it does not name; that is read first. Every other tile as
// above: FOOT-01's one day, and a lodging stay's nightly split, untouched.
export function perDayBudget(e: CalendarEvent, dayKey: string, tzMode: TzMode): number {
  if (e.budgetByDay !== undefined) return dayKey in e.budgetByDay ? e.budgetByDay[dayKey] : 0;
  const full = e.budgetAmount || 0;
  const isLodgingSpannedAllDay =
    isLodgingCoa(e.coaCode) && !e.startTime && !!e.endDate && e.endDate !== e.startDate;
  if (!isLodgingSpannedAllDay) return dayKey === firstDayOf(e, tzMode).key ? full : 0;
  const startD = parseDate(e.startDate);
  const endD = parseDate(e.endDate!);
  const nights = Math.round((endD.getTime() - startD.getTime()) / 86_400_000);
  if (nights <= 0) return dayKey === dateToKey(startD) ? full : 0;
  return dayKey === dateToKey(endD) ? 0 : full / nights;
}

/**
 * HOTEL-01: the words an all-day tile is drawn with — a stay whose check-in time is not stated says so. CAL-MONTH (2026-12-04):
 * one function, read by the week's all-day row and by a month day's list (monthStopRowsOf), so the two say the same; the
 * expression is the all-day row's own, moved here unchanged.
 */
function allDayWords(event: CalendarEvent): string {
  return event.itemType === 'lodging' ? `⚠ ${event.title} · check-in time not stated` : event.title;
}

/** CAL-MONTH (2026-12-04): a stop a month day lists is this many pixels tall — the drawing and the count of what fits read this one number. */
const MONTH_STOP_ROW_PX = 18;

/** CAL-MONTH (2026-12-04): one stop a month day lists — its dot's class, its words, and its time at the right (null: none is drawn). */
interface MonthStopRow {
  readonly key: string;
  readonly dot: string;
  readonly words: string;
  readonly time: string | null;
}

/**
 * CAL-BOOK (Alex, 2026-12-04): THE TILES A DAY HOLDS THAT THE BUILDER DRAWS NO BLOCK FOR ON IT — each timed tile among the day's whose block
 * getBlocksForDay does not build for that day: a booking's covered days between its ends, a long stop's days between. ONE function, read by the
 * week's all-day row (after the day's all-day tiles, each by its title) and by a month day's list (monthStopRowsOf, rule b).
 */
function tilesBetween(dayEvents: readonly CalendarEvent[], blocks: readonly DayBlock[]): CalendarEvent[] {
  return dayEvents.filter((event) => !!event.startTime && !blocks.some((block) => block.event === event));
}

/**
 * CAL-MONTH (Alex, 2026-12-04): WHAT A MONTH DAY LISTS, over the tiles the day holds (getEventsForDate's — the legend's
 * toggles read), in this order:
 *   a. each all-day tile: its all-day words (allDayWords), no time;
 *   b. each timed tile the day holds that getBlocksForDay builds no block for on this day — a stop over more than one
 *      midnight, on the days between its ends: its title, no time;
 *   c. each block getBlocksForDay builds for the day — the blocks the day and week views draw — in start order: its label
 *      (the week's own words: "arr …", "⚠ … · no end time"), and its start at the right unless it is an arrival half.
 * A row's dot is the tile's account swatch when it wears one (tileQuartetOf), else its source's dot in the grid's
 * sourceConfig; a source with no entry there is thrown, named — every source a grid is handed has its colour. A block that
 * is not an arrival half and carries no start is thrown too: getBlocksForDay gives every block it builds one. Pure.
 */
export function monthStopRowsOf(dayKey: string, dayEvents: readonly CalendarEvent[], tzMode: TzMode, sourceConfig: Record<string, SourceConfig>): MonthStopRow[] {
  const dotOf = (event: CalendarEvent): string => {
    const quartet = tileQuartetOf(event);
    if (quartet !== null) return quartet.swatch;
    const config = sourceConfig[event.source];
    if (config === undefined) throw new Error(`CalendarGrid: the source '${event.source}' has no colour in this grid's sourceConfig — every source a grid is handed is named there`);
    return config.dot;
  };
  const timeOf = (block: DayBlock): string | null => {
    if (block.isArrive) return null;
    if (block.startLabel === undefined) throw new Error(`CalendarGrid: the block for '${block.event.title}' on ${dayKey} carries no start — getBlocksForDay gives every block it builds one`);
    return block.startLabel;
  };
  const blocks = getBlocksForDay(dayKey, [...dayEvents], tzMode);
  const allDay = dayEvents.filter((event) => !event.startTime).map((event) => ({ key: event.id, dot: dotOf(event), words: allDayWords(event), time: null }));
  const between = tilesBetween(dayEvents, blocks).map((event) => ({ key: event.id, dot: dotOf(event), words: event.title, time: null }));
  const timed = [...blocks].sort((a, b) => a.startMin - b.startMin).map((block) => ({ key: block.event.id, dot: dotOf(block.event), words: block.label, time: timeOf(block) }));
  return [...allDay, ...between, ...timed];
}

/**
 * CAL-MONTH (2026-12-04): how many of a day's `count` listed stops are drawn when `fits` rows fit its list (null: not
 * measured yet). Every row when every row fits; else the rows that fit less one, and a last line saying "+N more" for the N
 * not drawn — nothing is cut off unsaid. Not measured: none, and no "+N". Pure.
 */
export function monthStopsShown(count: number, fits: number | null): { readonly shown: number; readonly more: number } {
  if (fits === null) return { shown: 0, more: 0 };
  if (count <= fits) return { shown: count, more: 0 };
  const shown = fits === 0 ? 0 : fits - 1;
  return { shown, more: count - shown };
}

/**
 * CAL-MONTH (2026-12-04): a month day's list, under its total — each stop monthStopRowsOf names as a dot, its words and its
 * time at the right, MONTH_STOP_ROW_PX tall. It takes what the day's number and total leave; its height is measured as the day
 * deck measures its plate (a ResizeObserver), and until it is measured no row is drawn.
 */
function MonthStops({ rows }: { readonly rows: readonly MonthStopRow[] }) {
  const list = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);
  useEffect(() => {
    const el = list.current;
    if (el === null) return;
    const measure = () => setHeight(el.clientHeight);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();
    return () => ro.disconnect();
  }, []);
  const { shown, more } = monthStopsShown(rows.length, height === null ? null : Math.floor(height / MONTH_STOP_ROW_PX));
  return (
    <div ref={list} className="flex-1 min-h-0 overflow-hidden" data-month-stops={rows.length}>
      {rows.slice(0, shown).map((row) => (
        <div key={row.key} className="flex items-center gap-1 text-[10px] leading-none" style={{ height: MONTH_STOP_ROW_PX }} title={row.time === null ? row.words : `${row.time} ${row.words}`} data-month-stop>
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${row.dot}`} />
          <span className="min-w-0 flex-1 truncate text-text-secondary">{row.words}</span>
          {row.time !== null && <span className="shrink-0 tabular-nums text-text-muted">{row.time}</span>}
        </div>
      ))}
      {more > 0 && <div className="flex items-center text-[10px] leading-none text-text-faint" style={{ height: MONTH_STOP_ROW_PX }} data-month-more={more}>+{more} more</div>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Multi-day event splitter
// ═══════════════════════════════════════════════════════════════

interface DayBlock {
  event: CalendarEvent;
  startMin: number;  // minutes from midnight
  endMin: number;    // minutes from midnight
  /** GRID-01: null = the extent is the row's own; else why this block is a marker (src/lib/calendar/extent.ts). */
  flag: ExtentFlag | null;
  label: string;     // display label
  isDepart: boolean; // true = departure half
  isArrive: boolean; // true = arrival half
  // PR-tz-4: the time-range subtitle, pre-resolved in the toggle-selected zone so the block's
  // subtitle agrees with its title (both depart→arrival in the same toggled zone). Naive clock
  // for non-trip rows + naive-path trip rows; resolved wall-clock when the instant is present.
  startLabel?: string;
  endLabel?: string;
}

function getBlocksForDay(dayKey: string, events: CalendarEvent[], tzMode: TzMode): DayBlock[] {
  const blocks: DayBlock[] = [];

  for (const event of events) {
    if (!event.startTime) continue;
    // Normalize to the SAME "YYYY-MM-DD" key dayKey uses (dateToKey). event.startDate/endDate
    // can arrive as a full ISO datetime — trip events come from calendar_events (@db.Date),
    // serialized as "2026-07-01T00:00:00.000Z" — and comparing that raw against dayKey
    // ("2026-07-01") silently failed, so timed trip blocks were dropped entirely. parseDate
    // handles both ISO and plain "YYYY-MM-DD", so other sources are unaffected.
    const evtStartKey = dateToKey(parseDate(event.startDate));
    const evtEndKey = event.endDate ? dateToKey(parseDate(event.endDate)) : evtStartKey;
    const startMin = timeToMinutes(event.startTime);

    // ── PR-Flight-Duration-Render: trip events that reach here are FLIGHTS (only flights
    // get a start_time in calendar_events — non-flight trip rows are all-day and skipped
    // above). Draw their geometry from the TRUE elapsed duration, NOT the naive stored end
    // (which is in the arrival's DIFFERENT zone → a 34h span). Day-membership is by the
    // DERIVED end (start + duration), so the block lives only on the days the duration
    // actually covers — no phantom on the stored end_date. Zone reconciliation of the
    // arrival LABEL vs the geometry is PR-4, intentionally NOT done here.
    // TRAVEL-01 (2026-09-19): a DATE-ONLY trip item (an activity, a transfer, a
    // vehicle) reaches here with the block window the calendar feed overlaid —
    // a same-zone clock, so it takes the non-trip path below and draws exactly
    // as stored (blockExtent). Only a FLIGHT takes the duration path: its stored
    // end is an arrival in another zone, never a length.
    if (event.source === 'trip' && !isDateOnlyTripType(event.itemType)) {
      // PR-tz-3b: when the true UTC instant is stored, position the block by the HOME_ANCHOR
      // wall-clock — the depart DAY + depart MINUTE + arrival LABEL all move to the anchor, so
      // geometry and label agree on one timeline. durationMinutes (elapsed time) is zone-
      // independent, so the span is unchanged. startAt null → the naive path below, UNCHANGED.
      // Strict presence gate (not a fallback): instant-path iff startAt is set.
      let tripStartKey = evtStartKey;
      let tripStartMin = startMin;
      let arriveLabelTime = event.endTime ? formatTime12h(event.endTime) : '';
      // PR-tz-4: subtitle range, resolved alongside the title so they always agree.
      let subStart = event.startTime ? formatTime12h(event.startTime) : undefined;
      let subEnd = event.endTime ? formatTime12h(event.endTime) : undefined;
      if (event.startAt) {
        // PR-tz-4: depart end uses start_zone, arrival end uses end_zone — each routed through the
        // live toggle (Home → HOME_ANCHOR; Trip Local → that end's own trip zone). Geometry + the
        // day key follow the DEPART zone (mirrored in eventsByDateKey, so bucketing agrees).
        const departZone = resolveDisplayZone(tzMode, event.startZone);
        const arriveZone = resolveDisplayZone(tzMode, event.endZone);
        const dep = instantToZoned(new Date(event.startAt), departZone);
        tripStartKey = dep.date;
        tripStartMin = timeToMinutes(dep.time);
        subStart = formatTime12h(dep.time);
        if (event.endAt) {
          const arr = instantToZoned(new Date(event.endAt), arriveZone);
          arriveLabelTime = formatTime12h(arr.time);
          subEnd = formatTime12h(arr.time);
        }
      }

      const dayOffset = Math.round((parseDate(dayKey).getTime() - parseDate(tripStartKey).getTime()) / 86_400_000);
      if (dayOffset < 0) continue;

      if (event.durationMinutes == null) {
        // POLICY (decided): unknown duration → a MINIMAL fixed-height marker on the depart
        // day ONLY, visibly flagged. NEVER reconstruct start→end (that is the 34h bug). This
        // is an explicit "we don't trust this" state, not a silent fallback. GRID-01: the
        // marker's extent comes from the one leaf (unverifiedDurationExtent), which the
        // non-trip path shares now.
        if (dayOffset === 0) {
          const ext = unverifiedDurationExtent(tripStartMin);
          blocks.push({ event, startMin: ext.startMin, endMin: ext.endMin, flag: ext.flag, label: `⚠ duration unverified · ${event.title}`, isDepart: true, isArrive: false, startLabel: subStart, endLabel: subEnd });
        }
        continue;
      }

      const totalEndMin = tripStartMin + event.durationMinutes; // absolute minutes from depart-day midnight (anchor)
      const dayStartAbs = dayOffset * 1440;
      if (dayStartAbs >= totalEndMin) continue; // duration doesn't reach this day → no phantom
      const segStart = dayOffset === 0 ? tripStartMin : 0;
      const segEnd = Math.min(totalEndMin - dayStartAbs, 1440);
      const isArriveSeg = dayStartAbs + 1440 >= totalEndMin; // this day contains the duration end
      const label = isArriveSeg
        ? `arr ${arriveLabelTime} ${event.title.replace(/^\d+:\d+\s*(AM|PM)\s*/i, '')}`.trim()
        : event.title;
      // GRID-01: the segment is exactly as long as the duration says — the old
      // `Math.max(segEnd, segStart + 30)` stretched a short final segment to 30
      // minutes. Legibility is the render floor's job, not the extent's.
      blocks.push({ event, startMin: segStart, endMin: segEnd, flag: null, label, isDepart: dayOffset === 0, isArrive: isArriveSeg, startLabel: subStart, endLabel: subEnd });
      continue;
    }

    // ── Non-trip (operations / project / routine / manual) ──
    // GRID-01 (2026-09-18): A BLOCK IS AS LONG AS IT SAYS. The extent comes from the
    // one leaf (src/lib/calendar/extent.ts): a row with an end draws start → end,
    // exactly; a row with NO end draws the minimal marker, flagged "no end time",
    // its subtitle carrying the start only. Gone: the silent `startMin + 120` a
    // no-end row used to get, and the `Math.max(endMin, startMin + 60)` that
    // stretched every block shorter than an hour to an hour.
    // PR-tz-4: non-trip rows have no zones (null start_zone/end_zone) — the toggle has nothing to
    // localize, so the subtitle stays the naive stored clock (same as the pre-tz-4 render).
    const storedEndMin = event.endTime ? timeToMinutes(event.endTime) : null;
    const naiveStart = event.startTime ? formatTime12h(event.startTime) : undefined;
    const naiveEnd = event.endTime ? formatTime12h(event.endTime) : undefined;
    // A flagged marker says so in its label — the trip marker's own idiom — with the
    // title's first characters right after the glyph, so a narrow lane still names it.
    const flagged = (ext: { flag: ExtentFlag | null }, title: string) => (ext.flag ? `⚠ ${title} · ${FLAG_TEXT[ext.flag]}` : title);

    if (evtStartKey === evtEndKey || !event.endDate) {
      // Same-day event — only show on its start date
      if (dayKey === evtStartKey) {
        const ext = blockExtent(startMin, storedEndMin);
        blocks.push({ event, startMin: ext.startMin, endMin: ext.endMin, flag: ext.flag, label: flagged(ext, event.title), isDepart: false, isArrive: false, startLabel: naiveStart, endLabel: ext.flag ? undefined : naiveEnd });
      }
    } else {
      // Multi-day event
      if (dayKey === evtStartKey) {
        // Departure day: from departure time to end of day — the row continues past
        // midnight, so this is its extent on this day, not an invented one.
        blocks.push({ event, startMin, endMin: 24 * 60, flag: null, label: event.title, isDepart: true, isArrive: false, startLabel: naiveStart, endLabel: naiveEnd });
      } else if (dayKey === evtEndKey) {
        // Arrival day: from start of day to the stored arrival time, exactly. No end
        // time → the marker at midnight, flagged (the old code drew the DEPARTURE
        // start + 120 minutes from midnight here, then stretched it to an hour).
        const ext = blockExtent(0, storedEndMin);
        const arrTitle = `arr ${event.endTime ? formatTime12h(event.endTime) : ''} ${event.title.replace(/^\d+:\d+\s*(AM|PM)\s*/i, '')}`.trim();
        blocks.push({ event, startMin: ext.startMin, endMin: ext.endMin, flag: ext.flag, label: flagged(ext, arrTitle), isDepart: false, isArrive: true, startLabel: naiveStart, endLabel: ext.flag ? undefined : naiveEnd });
      }
    }
  }
  return blocks;
}

// ═══════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════

export default function CalendarGrid({
  events,
  sourceConfig,
  defaultView = 'week',
  anchorDate,
  highlightStart,
  highlightEnd,
  onEventClick,
  showBudgetTotals = false,
  showCategoryLegend = false,
  compact = false,
  enableDayView = false,
  onDayClick,
  enableHubChrome = false, toolbarAction,
  phoneDayOnly = false,
  onMonthChange,
  onRangeChange,
  flush = false,
  fillRoom = false,
  monthStops = false,
}: CalendarGridProps) {
  const router = useRouter();
  const now = new Date();
  const anchor = anchorDate ? parseDate(anchorDate) : now;
  const scrollRef = useRef<HTMLDivElement>(null);

  /**
   * Tile-click dispatch: per-event `href` (PR-Ops-5.3) takes precedence
   * over the legacy onEventClick callback so per-source click targets
   * (e.g., Operations blocks → /workbench/operations) work without
   * every caller threading a handler.
   */
  const handleTileClick = (event: CalendarEvent, nativeEvent: MouseEvent) => {
    if (event.href) {
      router.push(event.href);
      return;
    }
    onEventClick?.(event, nativeEvent);
  };

  const [calendarView, setCalendarView] = useState<'week' | 'month' | 'day'>(defaultView);
  const [selectedYear, setSelectedYear] = useState(anchor.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(anchor.getMonth());
  const [selectedWeekStart, setSelectedWeekStart] = useState<Date>(() => {
    const d = new Date(anchor);
    d.setDate(d.getDate() - d.getDay());
    return d;
  });
  // Day-view anchor (PR-Ops-Cal-4). Unused in week/month; day nav moves it.
  const [selectedDay, setSelectedDay] = useState<Date>(anchor);
  // Once the user taps any view button, auto-default never re-forces on resize.
  const [userPickedView, setUserPickedView] = useState(false);
  const [tzMode, setTzMode] = useState<TzMode>('local');

  const allSources = Object.keys(sourceConfig);
  const [visibleCategories, setVisibleCategories] = useState<Record<string, boolean>>(
    () => Object.fromEntries(allSources.map(s => [s, true]))
  );
  // CAL-03b (Alex, 2026-10-27; built in COCKPIT-PERF-01): the legend's account chips — and the neutral ones (several ·
  // no account · not read) — toggle their routine tiles exactly as a source chip toggles its source's: shown until
  // clicked, hidden on a click, shown again on the next (accountPalette.ts toggleShown / chipShows). React state only.
  const [visibleChips, setVisibleChips] = useState<Record<string, boolean>>({});

  // ── Highlight range ──
  const hlStart = highlightStart ? parseDate(highlightStart) : null;
  const hlEnd = highlightEnd ? parseDate(highlightEnd) : null;
  const isInHighlight = (d: Date) => {
    if (!hlStart || !hlEnd) return false;
    const t = d.getTime();
    return t >= hlStart.getTime() && t <= hlEnd.getTime();
  };

  // ── Derived data ──
  const getDaysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
  const getFirstDayOfMonth = (y: number, m: number) => new Date(y, m, 1).getDay();

  const daysInMonth = getDaysInMonth(selectedYear, selectedMonth);
  const firstDay = getFirstDayOfMonth(selectedYear, selectedMonth);

  const eventsByDateKey = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    const pushOn = (key: string, e: CalendarEvent) => {
      if (!map[key]) map[key] = [];
      if (!map[key].some(x => x.id === e.id)) map[key].push(e);
    };
    events.forEach(e => {
      // PR-tz-3b: anchor the depart day + the span's start minute to the stored instant when
      // present (else the naive startDate/startTime). Day-membership then covers the days the
      // duration spans IN THE ANCHOR — same coverage rule as PR-Month-Phantom-Fix.
      // FOOT-01 (2026-12-03): the anchor is firstDayOf's — the one rule perDayBudget counts a tile's money on (PR-tz-4's depart zone moved there with it).
      const { key: startKey, minute: startMinForSpan } = firstDayOf(e, tzMode);
      pushOn(startKey, e);
      // CAL-BOOK (2026-12-04): a booking is filed under each day it covers too — its owner names them (bookedDays).
      if (e.bookedDays !== undefined) for (const day of e.bookedDays) pushOn(day, e);

      if (e.durationMinutes != null) {
        // A flight belongs to the days its TRUE elapsed time covers — start → start+duration —
        // NOT the stored end_date (the arrival's different zone). A day at offset d is covered
        // iff d*1440 < startMin+duration. (00:00 + 1145min = 19:05 same day → Jul 1 only.)
        // Needs a start minute; if absent (no instant + no naive time) → start day only.
        if (startMinForSpan != null) {
          const totalEndMin = startMinForSpan + e.durationMinutes;
          const lastDayOffset = Math.ceil(totalEndMin / 1440) - 1; // 0 = same day
          const startD = parseDate(startKey);
          for (let off = 1; off <= lastDayOffset; off++) {
            const d = new Date(startD);
            d.setDate(d.getDate() + off);
            pushOn(dateToKey(d), e);
          }
        }
      } else if (!e.startAt && e.endDate && e.endDate !== e.startDate) {
        // PR-Hotel-Span-Fill: a multi-day ALL-DAY event (hotel/lodging, multi-day op) is a
        // CONTINUOUS occupancy span — push membership on EVERY day from start through the stored
        // end_date INCLUSIVE, not just the two endpoints (the prior end-only push left the middle
        // nights blank). Mirrors the flight day-loop above; end_date is inclusive (standard
        // all-day convention — a Jul 1→Jul 31 stay is a member of all 31 days). Guarded on
        // !startAt so an instant-bearing row never spills here.
        // NO FALLBACK: if end_date < start_date (bad data) dayDiff <= 0 → the loop never runs →
        // start-day-only membership, left visibly wrong rather than swapped or clamped.
        const startD = parseDate(startKey);
        const endD = parseDate(e.endDate);
        const dayDiff = Math.round((endD.getTime() - startD.getTime()) / 86_400_000);
        for (let off = 1; off <= dayDiff; off++) {
          const d = new Date(startD);
          d.setDate(d.getDate() + off);
          pushOn(dateToKey(d), e);
        }
      }
    });
    return map;
  }, [events, tzMode]);

  const getEventsForDate = (date: Date) => {
    const key = dateToKey(date);
    return (eventsByDateKey[key] || []).filter(e => visibleCategories[e.source] !== false && chipShows(e, visibleChips));
  };

  // ── Navigation ──
  const prevMonth = () => { if (selectedMonth === 0) { setSelectedMonth(11); setSelectedYear(y => y - 1); } else { setSelectedMonth(m => m - 1); } };
  const nextMonth = () => { if (selectedMonth === 11) { setSelectedMonth(0); setSelectedYear(y => y + 1); } else { setSelectedMonth(m => m + 1); } };
  const prevWeek = () => { const ns = new Date(selectedWeekStart); ns.setDate(ns.getDate() - 7); setSelectedWeekStart(ns); setSelectedMonth(ns.getMonth()); setSelectedYear(ns.getFullYear()); };
  const nextWeek = () => { const ns = new Date(selectedWeekStart); ns.setDate(ns.getDate() + 7); setSelectedWeekStart(ns); setSelectedMonth(ns.getMonth()); setSelectedYear(ns.getFullYear()); };
  const goToDay = (d: Date) => {
    setSelectedDay(d);
    setSelectedYear(d.getFullYear()); setSelectedMonth(d.getMonth());
    const s = new Date(d); s.setDate(d.getDate() - d.getDay()); setSelectedWeekStart(s);
  };
  const prevDay = () => { const d = new Date(selectedDay); d.setDate(d.getDate() - 1); goToDay(d); };
  const nextDay = () => { const d = new Date(selectedDay); d.setDate(d.getDate() + 1); goToDay(d); };
  const goToToday = () => {
    const t = anchorDate ? parseDate(anchorDate) : new Date();
    setSelectedYear(t.getFullYear()); setSelectedMonth(t.getMonth());
    const s = new Date(t); s.setDate(t.getDate() - t.getDay()); setSelectedWeekStart(s);
    setSelectedDay(t);
  };
  const selectView = (v: 'week' | 'month' | 'day') => { setCalendarView(v); setUserPickedView(true); };

  // ── Calendar arrays ──
  const calendarDays: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) calendarDays.push(null);
  for (let d = 1; d <= daysInMonth; d++) calendarDays.push(d);

  const weekDays: Date[] = [];
  for (let i = 0; i < 7; i++) { const d = new Date(selectedWeekStart); d.setDate(selectedWeekStart.getDate() + i); weekDays.push(d); }

  // Time-grid columns: a single day in Day view, the full week otherwise.
  const gridDays = calendarView === 'day' ? [selectedDay] : weekDays;

  const headerTitle = calendarView === 'day'
    ? `${DAYS[selectedDay.getDay()]} ${MONTHS[selectedDay.getMonth()]} ${selectedDay.getDate()}, ${selectedDay.getFullYear()}`
    : calendarView === 'week'
    ? `${MONTHS[weekDays[0].getMonth()]} ${weekDays[0].getFullYear()}`
    : `${MONTHS[selectedMonth]} ${selectedYear}`;

  const hours = Array.from({ length: TOTAL_HOURS }, (_, i) => START_HOUR + i);

  // ── Toolbar chrome (PR-Ops-Hub-Header-1) ── off => byte-identical to before.
  // ── Mobile toolbar stack (PR-Ops-Hub-Mobile-Header-1) ──────────────────────
  // No `useMediaQuery` lives here. The `<768px` signal is owned by the
  // Cal-4 `ResponsiveViewController`, which is mounted ONLY when `enableDayView`
  // and mirrors the signal up via `onMobileChange` ONLY when `enableHubChrome`
  // (see the controller mount below). Callers that opt into neither (Trading,
  // both Trips) mount no controller, call no hook, subscribe no listener, and
  // never set this state — so `isMobile` stays `false`, `hubMobileToolbar` stays
  // `false`, and every class string below is byte-identical to before with zero
  // extra re-renders.
  const [isMobile, setIsMobile] = useState(false);
  const hubMobileToolbar = enableHubChrome && isMobile;
  // RUNWAY-DEEP (dk): the SECTION_HEADER family — bg-white/5 + hairline; the
  // light branches are byte-identical (bg-brand-purple-wash / border-t-brand-purple
  // never mapped on dark and read as the washed unreadable bar).
  const toolbarBarClass = enableHubChrome
    ? (hubMobileToolbar
        ? 'flex flex-col gap-3 px-4 py-3 border-b border-border border-t-[3px] border-t-brand-purple bg-brand-purple-wash'
        : 'flex items-center justify-between px-4 py-3 border-b border-border border-t-[3px] border-t-brand-purple bg-brand-purple-wash')
    : 'flex items-center justify-between px-4 py-3 border-b border-border bg-bg-row/50';
  const toolbarLeftClass = hubMobileToolbar ? 'flex flex-col gap-2' : 'flex items-center gap-4';
  const viewTrackExtra = hubMobileToolbar ? 'w-full ' : '';
  const viewBtnExtra = hubMobileToolbar ? 'flex-1 ' : '';
  const toolbarTitleClass = hubMobileToolbar ? 'text-sm font-semibold text-text-primary text-center' : 'text-sm font-semibold text-text-primary';
  const toolbarRightClass = hubMobileToolbar ? 'flex items-center justify-center gap-2' : 'flex items-center gap-2';
  // dk: the SEGMENT active/inactive treatment (ds.ts SEGMENT.item) at this
  // toolbar's existing sizing.
  const viewBtnActive = enableHubChrome ? 'bg-brand-purple-hover text-white shadow-sm' : 'bg-white shadow-sm text-text-primary';
  const viewBtnInactive = enableHubChrome ? 'text-brand-purple/70 hover:text-brand-purple' : 'text-text-muted hover:text-text-secondary';

  // PR-Calendar-Native: when phone-day-only is on, hide Week/Month → keep the mobile
  // signal so the toolbar + body know to show the week strip + a single day.
  const phoneOnlyActive = phoneDayOnly && isMobile;

  // PR-Calendar-Native: tell the parent when our nav crosses into a new month so it can
  // refetch — lets our toolbar be the single date nav.
  useEffect(() => {
    onMonthChange?.(selectedYear, selectedMonth);
  }, [selectedYear, selectedMonth]); // eslint-disable-line react-hooks/exhaustive-deps

  // PR-calendar-visible-range: emit the VISIBLE window (inclusive YYYY-MM-DD) so the parent
  // fetches exactly what's on screen — fixing the boundary-week gap. Day→[day,day],
  // week→[weekStart,weekStart+6], month→[month-01,month-lastDay]. Always derivable from view
  // state (no fallback). Keyed on every input that moves the window.
  useEffect(() => {
    if (!onRangeChange) return;
    let from: Date;
    let to: Date;
    if (calendarView === 'day') {
      from = selectedDay;
      to = selectedDay;
    } else if (calendarView === 'week') {
      from = selectedWeekStart;
      to = new Date(selectedWeekStart);
      to.setDate(to.getDate() + 6);
    } else {
      from = new Date(selectedYear, selectedMonth, 1);
      to = new Date(selectedYear, selectedMonth + 1, 0); // last day of the month
    }
    onRangeChange(dateToKey(from), dateToKey(to));
  }, [calendarView, selectedWeekStart, selectedDay, selectedYear, selectedMonth]); // eslint-disable-line react-hooks/exhaustive-deps

  // PR-Calendar-Native: on phone-day-only, force the Day view (Week/Month are hidden).
  useEffect(() => {
    if (phoneOnlyActive && calendarView !== 'day') setCalendarView('day');
  }, [phoneOnlyActive]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Auto-scroll to first timed event ──
  useEffect(() => {
    if (calendarView === 'month' || !scrollRef.current) return;
    const allWeekEvents = gridDays.flatMap(d => getEventsForDate(d));
    const timedEvents = allWeekEvents.filter(e => e.startTime);
    if (timedEvents.length > 0) {
      const earliest = timedEvents.reduce((min, e) => {
        const m = timeToMinutes(e.startTime!);
        return m < min ? m : min;
      }, 24 * 60);
      const scrollTo = Math.max(0, ((earliest / 60) - 1) * HOUR_HEIGHT);
      scrollRef.current.scrollTop = scrollTo;
    } else {
      scrollRef.current.scrollTop = 7 * HOUR_HEIGHT; // default: 7 AM
    }
  }, [calendarView, selectedWeekStart, selectedDay]);

  // ═══════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════

  return (
    <div className={`${flush ? 'bg-white overflow-hidden' : `bg-white ${hubMobileToolbar ? 'rounded-lg' : 'rounded'} border border-border overflow-hidden shadow-sm`}${fillRoom ? ' sm:flex sm:min-h-0 sm:flex-1 sm:flex-col' : ''}`}>
      {/* Mobile auto-default to Day view (PR-Ops-Cal-4) — opt-in only.
          Mounting the controller only when enableDayView keeps the responsive
          hook/listener off the prop-off path entirely. */}
      {enableDayView && (
        <ResponsiveViewController
          userPickedView={userPickedView}
          defaultView={defaultView}
          setCalendarView={setCalendarView}
          onMobileChange={enableHubChrome ? setIsMobile : undefined}
        />
      )}
      {/* Header bar */}
      <div className={toolbarBarClass}>
        <div className={toolbarLeftClass}>
          {/* PR-Mobile-Calendar-Declutter: on phone-day-only the view is locked to Day, so
              hide the WHOLE Day/Week/Month track — the lone "Day" button was dead UI eating
              a row. Desktop (a real Day/Week/Month choice) keeps it. */}
          {!phoneOnlyActive && (
            <div className={`${viewTrackExtra}${'flex bg-border/70 rounded p-0.5'}`}>
              {enableDayView && (
                <button onClick={() => selectView('day')} className={`${viewBtnExtra}px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${calendarView === 'day' ? viewBtnActive : viewBtnInactive}`}>Day</button>
              )}
              <button onClick={() => selectView('week')} className={`${viewBtnExtra}px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${calendarView === 'week' ? viewBtnActive : viewBtnInactive}`}>Week</button>
              <button onClick={() => selectView('month')} className={`${viewBtnExtra}px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${calendarView === 'month' ? viewBtnActive : viewBtnInactive}`}>Month</button>
            </div>
          )}
          {/* Timezone toggle */}
          {calendarView !== 'month' && (
            <select
              value={tzMode}
              onChange={e => setTzMode(e.target.value as TzMode)}
              className="text-xs border border-border rounded px-2 py-1 text-text-secondary bg-white"
            >
              <option value="local">Trip Local</option>
              <option value="home">Home (PST)</option>
            </select>
          )}
        </div>
        <h2 className={toolbarTitleClass}>{headerTitle}</h2>
        <div className={toolbarRightClass}>{toolbarAction}
          <button onClick={goToToday} className="px-3 py-1.5 text-sm font-medium text-text-secondary hover:bg-bg-row rounded border border-border transition-colors">
            {anchorDate ? 'Start' : 'Today'}
          </button>
          <button onClick={calendarView === 'day' ? prevDay : calendarView === 'week' ? prevWeek : prevMonth} className="w-8 h-8 flex items-center justify-center text-text-muted rounded hover:bg-bg-row transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          </button>
          <button onClick={calendarView === 'day' ? nextDay : calendarView === 'week' ? nextWeek : nextMonth} className="w-8 h-8 flex items-center justify-center text-text-muted rounded hover:bg-bg-row transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
      </div>

      {/* Compact horizontal legend — CAL-03 (Alex, 2026-10-27): the accounts the fetched range holds
          come first (accountPalette.ts legendOf — one chip per account with its swatch, by book then
          code, a collision declared on the chip), then the neutral chips present, then the sources as
          before — only sources with events, deduplicated; the routines source has no chip of its own
          now, its tiles wear their accounts.
          CAL-03b (Alex, 2026-10-27): an account chip and a neutral chip are a <label> that toggles its tiles, as a
          source chip is — the swatch greys and the words strike through while its tiles are hidden; a source chip is
          unchanged. */}
      {showCategoryLegend && (() => {
        const accountChips = legendOf(events);
        const activeSources = new Set(events.map(e => e.source));
        const seen = new Set<string>();
        const legendItems = Object.entries(sourceConfig).filter(([source, config]) => {
          if (tileQuartetOf({ source }) !== null) return false;
          if (!activeSources.has(source)) return false;
          if (seen.has(config.label)) return false;
          seen.add(config.label);
          return true;
        });
        return accountChips.length > 0 || legendItems.length > 0 ? (
          <div className="px-4 py-2 border-b border-border flex flex-wrap gap-x-4 gap-y-1" data-calendar-legend>
            {accountChips.map((chip) => (
              <label key={chip.key} className="flex items-center gap-1.5 cursor-pointer" data-legend-chip={chip.kind} data-legend-words={chip.words} onClick={() => setVisibleChips(prev => toggleShown(prev, chip.key))}>
                <span className={`w-2.5 h-2.5 rounded-sm border ${visibleChips[chip.key] !== false ? `${chip.quartet.swatch} ${chip.quartet.border}` : 'bg-border border-border'}`} />
                <span className={`text-xs ${visibleChips[chip.key] !== false ? 'text-text-secondary' : 'text-text-faint line-through'}`}>{chip.words}</span>
                {chip.sharesWith.map((other) => (
                  <span key={other} className="text-[10px] text-text-muted" data-legend-shares={other}>{sharesColourWords(other)}</span>
                ))}
              </label>
            ))}
            {legendItems.map(([source, config]) => (
              <label key={source} className="flex items-center gap-1.5 cursor-pointer" onClick={() => setVisibleCategories(prev => ({ ...prev, [source]: prev[source] === false ? true : false }))}>
                <div className={`w-2.5 h-2.5 rounded-sm ${visibleCategories[source] !== false ? (config.badge || config.dot) : 'bg-border'}`} />
                <span className={`text-xs ${visibleCategories[source] !== false ? 'text-text-secondary' : 'text-text-faint line-through'}`}>{config.label}</span>
              </label>
            ))}
          </div>
        ) : null;
      })()}

      <div className={fillRoom ? 'flex sm:min-h-0 sm:flex-1' : 'flex'}>
        {/* Calendar body */}
        <div className={fillRoom ? 'flex-1 min-w-0 sm:flex sm:flex-col' : 'flex-1 min-w-0'}>
          {calendarView !== 'month' ? (
            <div className={fillRoom ? 'sm:flex sm:min-h-0 sm:flex-1 sm:flex-col' : undefined}>
              {/* PR-Calendar-Native: phone-day-only → a tappable week strip (S M T W T F
                  S + dates, selected day in a purple circle, today in red). Tap a day to
                  switch; the toolbar arrows move day-by-day and the strip follows across
                  weeks. Otherwise the normal sticky Week/Day header. */}
              {phoneOnlyActive ? (
                <div className="flex border-b border-border sticky top-0 z-10 bg-white">
                  {weekDays.map((day, idx) => {
                    const isSel = day.toDateString() === selectedDay.toDateString();
                    const isToday = day.toDateString() === now.toDateString();
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => goToDay(day)}
                        aria-current={isSel ? 'date' : undefined}
                        className="flex flex-1 flex-col items-center py-2"
                      >
                        <span className="text-[10px] uppercase tracking-wide text-text-muted">{DAYS[day.getDay()][0]}</span>
                        <span className={`mt-1 flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium ${isSel ? 'bg-brand-purple text-white' : isToday ? 'text-red-500' : 'text-text-primary'}`}>{day.getDate()}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
              <div className="flex border-b border-border sticky top-0 z-10 bg-white">
                <div className="w-14 flex-shrink-0" />
                {gridDays.map((day, idx) => {
                  const isToday = day.toDateString() === now.toDateString();
                  const hl = isInHighlight(day);
                  return (
                    <div
                      key={idx}
                      /* DAY-01: the week/day header opens that day whole, the same as a month cell. */
                      onClick={onDayClick ? () => onDayClick(dateToKey(day)) : undefined}
                      data-day-cell={dateToKey(day)}
                      className={`flex-1 text-center py-2 border-l border-border-light ${onDayClick ? 'cursor-pointer hover:bg-bg-row' : ''} ${isToday ? 'bg-red-50' : hl ? 'bg-purple-50/40' : ''}`}
                    >
                      <div className="text-xs text-text-muted uppercase tracking-wide font-medium">{DAYS[day.getDay()]}</div>
                      <div className={`text-sm font-medium mt-0.5 ${isToday ? 'bg-red-500 text-white w-7 h-7 rounded-full flex items-center justify-center mx-auto' : 'text-text-primary'}`}>{day.getDate()}</div>
                    </div>
                  );
                })}
              </div>
              )}

              {/* All-day events row */}
              {(() => {
                // CAL-BOOK (2026-12-04): after a day's all-day tiles, the tiles it holds that the builder draws no block for on that day — a
                // booking's covered days between its ends, a long stop's days between (tilesBetween) — each by its title.
                const allDayEvents = gridDays.map(day => {
                  const dayEvts = getEventsForDate(day);
                  return [...dayEvts.filter(e => !e.startTime), ...tilesBetween(dayEvts, getBlocksForDay(dateToKey(day), dayEvts, tzMode))];
                });
                const hasAnyAllDay = allDayEvents.some(evts => evts.length > 0);
                if (!hasAnyAllDay) return null;
                return (
                  <div className="flex border-b border-border">
                    <div className="w-14 flex-shrink-0 text-right pr-2 py-1">
                      <span className="text-[10px] text-text-faint">all day</span>
                    </div>
                    {gridDays.map((day, idx) => {
                      const evts = allDayEvents[idx];
                      return (
                        <div key={idx} className="flex-1 min-w-0 border-l border-border-light p-0.5 min-h-[28px]">
                          {evts.slice(0, 3).map((event, i) => {
                            const config = sourceConfig[event.source] || { badge: 'bg-gray-400', dot: 'bg-gray-400' };
                            // CAL-03 (Alex, 2026-10-27): a routine tile wears its account's quartet (accountPalette.ts); every other tile its source's badge, as before.
                            const quartet = tileQuartetOf(event);
                            return (
                              <div key={event.id || i}
                                onClick={(e) => handleTileClick(event, e.nativeEvent)}
                                className={`${quartet ? `${quartet.bg} ${quartet.text} border ${quartet.border}` : `${config.badge || config.dot} text-white`} text-[10px] px-1.5 py-0.5 rounded truncate mb-0.5 ${(event.href || onEventClick) ? 'cursor-pointer hover:opacity-90' : ''}`}
                                title={event.title}
                                data-tile-quartet={quartet ? quartet.swatch : undefined}
                                data-lodging-unstated={!event.startTime && event.itemType === 'lodging' ? 'true' : undefined}>
                                {/* HOTEL-01 (2026-09-22): a stay here has NO stated check-in time (a stated
                                    one draws below at its clock) — flagged, exactly as GRID-01 flags a row
                                    without a stated end; no clock is invented to draw a marker at.
                                    CAL-BOOK (2026-12-04): a tile with a clock here is one of tilesBetween's — named by its title. */}
                                {event.startTime ? event.title : allDayWords(event)}
                              </div>
                            );
                          })}
                          {evts.length > 3 && <div className="text-[10px] text-text-muted px-1">+{evts.length - 3}</div>}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              {/* Scrollable time grid */}
              <div ref={scrollRef} className={fillRoom ? 'overflow-y-auto max-h-[600px] sm:max-h-none sm:min-h-0 sm:flex-1 sm:overscroll-contain' : 'overflow-y-auto'} style={fillRoom ? undefined : { maxHeight: '600px' }}>
                <div className="flex relative" style={{ height: `${TOTAL_HOURS * HOUR_HEIGHT}px` }}>
                  {/* Time gutter — calendar redesign: roomier width + clearer labels */}
                  <div className="w-16 flex-shrink-0 relative">
                    {hours.map(hour => (
                      <div key={hour} className="absolute w-full text-right pr-2" style={{ top: `${(hour - START_HOUR) * HOUR_HEIGHT}px` }}>
                        <span className="text-xs text-text-muted leading-none relative -top-1.5">
                          {hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Day columns */}
                  {gridDays.map((day, dayIdx) => {
                    const isToday = day.toDateString() === now.toDateString();
                    const hl = isInHighlight(day);
                    const dayKey = dateToKey(day);
                    const dayEvents = getEventsForDate(day);
                    const blocks = getBlocksForDay(dayKey, dayEvents, tzMode);
                    // GRID-01: blocks that intersect share the column side by side — the
                    // interval partition in the extent leaf. Geometry only; the order is
                    // the blocks' own.
                    const lanes = assignLanes(blocks, (b) => b.startMin, (b) => b.endMin, MIN_BLOCK_MINUTES);

                    return (
                      <div key={dayIdx} data-day-column={dayKey} className={`flex-1 relative border-l border-border-light ${isToday ? 'bg-red-50/20' : hl ? 'bg-purple-50/10' : ''}`}>
                        {/* Hour grid lines */}
                        {hours.map(hour => (
                          <div key={hour} className="absolute w-full border-t border-border-light/60" style={{ top: `${(hour - START_HOUR) * HOUR_HEIGHT}px` }} />
                        ))}
                        {hours.map(hour => (
                          <div key={`half-${hour}`} className="absolute w-full border-t border-border-light/30" style={{ top: `${(hour - START_HOUR) * HOUR_HEIGHT + HOUR_HEIGHT / 2}px` }} />
                        ))}

                        {/* Current time indicator — a crisp red "now" line with the
                            current time on a small pill. */}
                        {isToday && (() => {
                          const nowMin = now.getHours() * 60 + now.getMinutes();
                          const top = (nowMin / 60) * HOUR_HEIGHT;
                          return (
                            <div className="absolute w-full z-20" style={{ top: `${top}px` }}>
                              <div className="flex items-center -translate-y-1/2">
                                <span className="rounded bg-red-500 px-1 py-0.5 text-[9px] font-bold leading-none text-white shadow-sm">
                                  {formatTime12h(`${now.getHours()}:${now.getMinutes()}`)}
                                </span>
                                <div className="flex-1 h-[2px] bg-red-500" />
                              </div>
                            </div>
                          );
                        })()}

                        {/* Timed events as positioned blocks */}
                        {blocks.map((block, blockIdx) => {
                          const top = (block.startMin / 60) * HOUR_HEIGHT;
                          // The drawn height is the extent's, floored at one text line (GRID-01).
                          const height = Math.max(((block.endMin - block.startMin) / 60) * HOUR_HEIGHT, MIN_BLOCK_PX);
                          const { lane, lanes: laneCount } = lanes[blockIdx];
                          const config = sourceConfig[block.event.source] || { badge: 'bg-gray-400', dot: 'bg-gray-400' };
                          const badgeColor = config.badge || config.dot;
                          // CAL-03 (Alex, 2026-10-27): a routine block wears its account's quartet; every other block its source's badge, as before.
                          const quartet = tileQuartetOf(block.event);
                          // No rounding on split edges
                          const roundClass = block.isDepart ? 'rounded-t' : block.isArrive ? 'rounded-b' : 'rounded';
                          // The whole label rides the hover/focus title, so a marker too short
                          // for its title at this scale is never an empty block (GRID-01).
                          const hoverTitle = `${block.label}${block.startLabel ? ` · ${block.startLabel}${block.endLabel ? ` — ${block.endLabel}` : ''}` : ''}${block.event.budgetAmount ? ' · ' + formatMoney(block.event.budgetAmount, { kind: kindForSource(block.event.source), fractionDigits: 0 }) : ''}`;

                          return (
                            <div
                              key={`${block.event.id}-${blockIdx}`}
                              onClick={(e) => handleTileClick(block.event, e.nativeEvent)}
                              className={`absolute ${quartet ? `${quartet.bg} ${quartet.text} border ${quartet.border}` : `${badgeColor} text-white`} ${roundClass} overflow-hidden z-10 ${(block.event.href || onEventClick) ? 'cursor-pointer hover:opacity-90' : ''} transition-opacity`}
                              style={{ top: `${top}px`, height: `${height}px`, left: `calc(${(lane / laneCount) * 100}% + 2px)`, width: `calc(${100 / laneCount}% - 4px)` }}
                              title={hoverTitle}
                              aria-label={hoverTitle}
                              tabIndex={0}
                              data-block={block.event.id}
                              data-block-lane={lane}
                              data-block-lanes={laneCount}
                              data-block-flag={block.flag ?? undefined}
                              data-block-start={block.startMin}
                              data-block-end={block.endMin}
                              data-tile-quartet={quartet ? quartet.swatch : undefined}
                            >
                              <div className="px-2 py-1.5 h-full overflow-hidden">
                                <div className="text-[11px] font-semibold leading-tight truncate">{block.label}</div>
                                {block.startLabel && (
                                  <div className="text-[10px] opacity-80 leading-tight mt-0.5 truncate">
                                    {block.startLabel}
                                    {block.endLabel ? ` — ${block.endLabel}` : ''}
                                  </div>
                                )}
                                {block.event.location && (
                                  <div className="text-[10px] opacity-70 leading-tight mt-0.5 truncate">{block.event.location}</div>
                                )}
                                {block.event.details && block.event.details[0] && (
                                  <div className="text-[10px] opacity-80 leading-tight mt-0.5 truncate">{block.event.details[0]}</div>
                                )}
                                {/* On a source-colored badge (white text) the SIGN only is applied
                                    (moneyColorClass would be unreadable here, so color stays the badge's). */}
                                {!block.event.startTime && block.event.budgetAmount && block.event.budgetAmount > 0 && (
                                  <div className="text-[10px] opacity-80 leading-tight mt-0.5">{formatMoney(block.event.budgetAmount, { kind: kindForSource(block.event.source), fractionDigits: 0 })}</div>
                                )}
                              </div>
                              {/* Recurrence signal — quiet corner glyph, NOT a text
                                  replacement (full title+time stay on every block).
                                  Absolutely positioned so it never steals width from
                                  the truncating title: the title keeps the full row
                                  and the badge yields visually in the tightest column. */}
                              {block.event.isRecurring && (
                                <span
                                  className="absolute top-0.5 right-1 text-[10px] leading-none opacity-60 pointer-events-none select-none"
                                  aria-label="Recurring"
                                  title="Recurring"
                                >
                                  ↻
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Budget totals row */}
              {showBudgetTotals && (
                <div className="flex border-t border-border">
                  <div className="w-14 flex-shrink-0" />
                  {gridDays.map((day, idx) => {
                    const dayEvents = getEventsForDate(day);
                    // PR-Hotel-Daily-Amortize: per-day footer uses perDayBudget so a multi-day
                    // lodging stay shows its nightly rate (total ÷ nights), $0 on checkout — not
                    // the full stay total repeated on every spanned day. FOOT-01 (2026-12-03): every other tile once, on the first
                    // day the grid files it under — the toggle (tzMode) decides that day for a tile with a stored instant.
                    const total = dayEvents.reduce((s, e) => s + perDayBudget(e, dateToKey(day), tzMode), 0);
                    const totalKind = dayEvents.some(e => kindForSource(e.source) === 'pnl') ? 'pnl' : 'expense';
                    return (
                      <div key={idx} className="flex-1 border-l border-border-light px-1 py-1 text-center">
                        {total !== 0 && <div className={`text-[10px] font-bold tabular-nums ${moneyColorClass(total, totalKind)}`}>{formatMoney(total, { kind: totalKind, fractionDigits: 0 })}</div>}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            /* Month view — CAL-MONTH (2026-12-04): with monthStops a day lists its stops under its total (MonthStops, over
               monthStopRowsOf's rows) in place of its detail lines and its dots; without it, the day is drawn as it was. */
            <div className={fillRoom ? 'p-4 sm:flex sm:min-h-0 sm:flex-1 sm:flex-col' : 'p-4'}>
              <div className="grid grid-cols-7 gap-1 mb-2">
                {DAYS.map(day => <div key={day} className="text-center text-sm font-semibold text-text-muted py-2">{day}</div>)}
              </div>
              <div className={fillRoom ? 'grid grid-cols-7 gap-1 sm:min-h-0 sm:flex-1 sm:auto-rows-fr' : 'grid grid-cols-7 gap-1'}>
                {calendarDays.map((day, idx) => {
                  if (!day) return <div key={`empty-${idx}`} className={fillRoom ? 'min-h-[90px] sm:min-h-0' : 'min-h-[90px]'} />;
                  const date = new Date(selectedYear, selectedMonth, day);
                  const dayEvents = getEventsForDate(date);
                  // PR-Hotel-Daily-Amortize: same nightly amortization as the week/day footer. FOOT-01 (2026-12-03): and every other tile once, on its first day.
                  const dayTotal = dayEvents.reduce((sum, e) => sum + perDayBudget(e, dateToKey(date), tzMode), 0);
                  const isToday = day === now.getDate() && selectedMonth === now.getMonth() && selectedYear === now.getFullYear();
                  const hl = isInHighlight(date);
                  const showDayTotal = showBudgetTotals && dayEvents.length > 0 && dayTotal !== 0;
                  // PR-Money-Convention: direction comes from the events' source. Trade days
                  // ('win'/'loss', SIGNED amounts) keep the green/red win-loss glow; trip /
                  // expense days do NOT (an expense is money out, not a "win").
                  const dayKind = dayEvents.some(e => kindForSource(e.source) === 'pnl') ? 'pnl' : 'expense';
                  const isWin = showDayTotal && dayKind === 'pnl' && dayTotal > 0;
                  const isLoss = showDayTotal && dayKind === 'pnl' && dayTotal < 0;

                  let cellClass: string;
                  let cellStyle: React.CSSProperties = {};
                  if (isWin) {
                    cellClass = 'border-emerald-400/50 bg-emerald-50/60';
                    cellStyle = { boxShadow: '0 0 12px rgba(22,163,74,0.2)' };
                  } else if (isLoss) {
                    cellClass = 'border-red-400/50 bg-red-50/60';
                    cellStyle = { boxShadow: '0 0 12px rgba(220,38,38,0.2)' };
                  } else if (hl) {
                    cellClass = 'border-purple-300 bg-purple-50/30';
                  } else {
                    cellClass = 'border-border-light bg-bg-row/50';
                  }

                  if (isToday) {
                    cellClass += ' ring-2 ring-brand-purple ring-offset-1';
                  }

                  // Collect detail lines from all events on this day
                  const allDetails = dayEvents.flatMap(e => e.details || []);

                  return (
                    <div
                      key={day}
                      /* DAY-01: the month cell's cursor-pointer had nothing behind it — this is
                         the click it always advertised. Without onDayClick nothing changes. */
                      onClick={onDayClick ? () => onDayClick(dateToKey(date)) : undefined}
                      data-day-cell={dateToKey(date)}
                      className={`min-h-[90px] ${fillRoom ? 'sm:min-h-0 ' : ''}p-1.5 rounded-lg border overflow-hidden transition-all cursor-pointer hover:border-border ${cellClass}`}
                      style={cellStyle}
                    >
                      <div className="flex flex-col h-full">
                        <div className={`text-xs font-semibold mb-0.5 ${isToday ? 'text-brand-purple' : 'text-text-secondary'}`}>{day}</div>
                        {dayEvents.length > 0 && (
                          <div className={monthStops ? 'flex-1 min-h-0 flex flex-col' : 'flex-1 flex flex-col'}>
                            {showDayTotal && (
                              <div className={`text-sm font-bold font-mono tabular-nums ${moneyColorClass(dayTotal, dayKind)}`}>
                                {formatMoney(dayTotal, { kind: dayKind, fractionDigits: 0 })}
                              </div>
                            )}
                            {monthStops && <MonthStops rows={monthStopRowsOf(dateToKey(date), dayEvents, tzMode, sourceConfig)} />}
                            {!monthStops && allDetails.length > 0 && (
                              <div className="mt-0.5 space-y-px">
                                {allDetails.slice(0, 2).map((detail, i) => (
                                  <div key={i} className="text-[10px] text-text-muted truncate leading-tight">{detail}</div>
                                ))}
                                {allDetails.length > 2 && <div className="text-[9px] text-text-faint">+{allDetails.length - 2} more</div>}
                              </div>
                            )}
                            {!monthStops && !showDayTotal && (
                              <div className="flex flex-wrap gap-0.5 mt-auto">
                                {dayEvents.slice(0, 4).map((e, i) => {
                                  const config = sourceConfig[e.source] || { dot: 'bg-gray-400' };
                                  // CAL-03: a routine's dot is its account's swatch.
                                  const quartet = tileQuartetOf(e);
                                  return <div key={i} className={`w-2 h-2 rounded-full ${quartet ? quartet.swatch : config.dot}`} title={e.title} />;
                                })}
                                {dayEvents.length > 4 && <span className="text-[8px] text-text-faint">+{dayEvents.length - 4}</span>}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
