/**
 * homeDates — THE DATES OF /home, ONE PAIR FOR THE PAGE, PURE (DATES-01, Alex, 2026-12-20). One Dates bar stands first on the
 * page (src/components/home/HomeDatesBar.tsx) and both Personal cards read its one pair (src/components/home/HomeCompareCards.tsx).
 * Until DATES-01 each card held a pair of its own (?homeFrom=&homeTo=&travelFrom=&travelTo= — compareCards.ts COMPARE_PARAMS,
 * COMPARE-01, Alex, 2026-12-11); those four params read nothing now. The Business card reads the one pair too since STATEMENTS-01
 * (Alex, 2026-12-20 — HomeStatementCard.tsx); the Business month card kept its own ?date= until then (HomeMonthCards.tsx), which this file never read.
 *
 * THE RULE — the one rule for the page's dates, moved here from compareCards.ts (compareDatesOf, monthSpanOf and the words
 * they used) unchanged in substance. The dates are held in the URL, one pair — HOME_DATE_PARAMS (?from=&to=). With neither
 * param the page is on today's month, its first day to its last (period.ts periodOfDay). Otherwise each of the two params
 * must be a day: one that is missing, or there and not a day, is named by its own name and nothing is read — never filled
 * in from this month, never from the other side. From after To: said (FROM_AFTER_TO_WORDS), nothing read. A span
 * past the routes' own limit is the routes' to refuse, in their own words — both hold the one span rule (ledger.ts spanInput).
 *
 * THE PICKS, in their order (HOME_DATE_PICKS): This month — today's month, its first day to its last; Next 90 days — today
 * to today + 89 (reportView.ts shiftDay), 90 days with both ends counted; This year — January 1 to December 31 of today's
 * year; Last year — the year before. The dates light the pick whose span they read; dates that read a span that is no pick's
 * light CUSTOM_WORDS; dates that read nothing light nothing, Custom included.
 *
 * THE DAYS are the span's own, both ends counted (ledger.ts spanDays): "1 day" · "31 days".
 *
 * THE WRITE: a changed box or a pick hands back a pair (homePairWith, homePickSpanOf), and homeSearchOf writes it into the
 * query — ?from= and ?to= set, every other param kept as it is.
 *
 * THIS FILE IS PURE: no database, no network, no clock, no environment, no React. Today is handed in — the bar reads the
 * browser's (localToday) on mount; every word is a constant here.
 *
 * FRAME-01 (Alex, 2026-12-29) — SEVEN PICKS, IN A PANEL. The dates open from one button in the Dashboard's band
 * (src/components/home/HomeDatesBar.tsx), and the panel's words stand here with the rest. The picks are seven, in this order,
 * where they were four in another: This year; This quarter — the three months of the calendar quarter today is in; This month;
 * Last month; Last 30 days — today and the 29 before it; Next 90 days; Last year. Two of them can read the same days — on the
 * thirtieth of a month that has thirty, This month and Last 30 days do — and then the first in the order is the one that is
 * lit, as it was by the same search. The box that was To is named Through, since its day is counted, and the words for a From
 * past it say so; the param it writes is still ?to=. The rule for a pair, its other refusals and the write did not change, and
 * with neither param the page still opens on this month.
 *
 * DASH-06 (2026-12-31) — THE PAGE OPENS ON THIS YEAR. With neither param the dates are a pick's, HOME_OPENING_PICK: January 1 to
 * December 31 of today's year, where they were today's month — in the rule (homeDatesOf) and in a box changed before any date is in
 * the address (homePairWith) alike. The rule for a pair, its refusals, the picks and the write did not change.
 */
import { periodOfDay } from '@/lib/books/period';
import { isIsoDay } from '@/lib/budget/days';
import type { IsoDay } from '@/lib/budget/report';
import { shiftDay } from '@/lib/budget/reportView';
import { spanDays } from '@/lib/operations/ledger';

export type HomeDatesErrorCode = 'bad-today';

/** A today that is no day: refused by name. */
export class HomeDatesError extends Error {
  readonly code: HomeDatesErrorCode;
  constructor(code: HomeDatesErrorCode, message: string) {
    super(`HOME DATES: ${message}`);
    this.name = 'HomeDatesError';
    this.code = code;
  }
}

// ── THE WORDS ───────────────────────────────────────────────────────────────

/** The bar's two date boxes, in their order — and the word between them is the second's (FRAME-01, 2026-12-29: the panel names each box and draws no word between; a statement card's name still says it, statementCard.ts). */
export const HOME_DATE_SIDES = ['from', 'to'] as const;
export type HomeDateSide = (typeof HOME_DATE_SIDES)[number];
export const HOME_DATES_BETWEEN_WORD: HomeDateSide = 'to';
/** The URL's two params, by side: one pair for the whole page. */
export const HOME_DATE_PARAMS: Readonly<Record<HomeDateSide, string>> = { from: 'from', to: 'to' };
/** The bar's name for a screen reader. */
export const HOME_DATES_NAME = 'Dates';
/** FRAME-01 (2026-12-29): the panel's title, the heading over its two boxes and the button under them. */
export const HOME_DATES_TITLE = 'Reporting period';
export const CUSTOM_DATES_WORDS = 'Custom dates';
export const APPLY_DATES_WORDS = 'Apply dates';
/** Each date box's name (FRAME-01, 2026-12-29: the second is Through; it was To, and each a name for a screen reader alone, until then). */
export const HOME_DATE_BOX_NAMES: Readonly<Record<HomeDateSide, string>> = { from: 'From', to: 'Through' };
export const FROM_AFTER_TO_WORDS = 'From is after Through';
/** Lit when the dates read a span that is no pick's. */
export const CUSTOM_WORDS = 'Custom';
/** How many days Next 90 days holds, both ends counted. */
export const NEXT_DAYS = 90;
/** FRAME-01 (2026-12-29): how many days Last 30 days holds, today counted. */
export const LAST_DAYS = 30;

/** The quick picks, in their order — each a key and its words (FRAME-01, 2026-12-29: seven; four, This month first, until then). */
export const HOME_DATE_PICKS = [
  { key: 'this-year', words: 'This year' },
  { key: 'this-quarter', words: 'This quarter' },
  { key: 'this-month', words: 'This month' },
  { key: 'last-month', words: 'Last month' },
  { key: 'last-30-days', words: `Last ${LAST_DAYS} days` },
  { key: 'next-90-days', words: `Next ${NEXT_DAYS} days` },
  { key: 'last-year', words: 'Last year' },
] as const;
export type HomeDatePick = (typeof HOME_DATE_PICKS)[number]['key'];
/** DASH-06 (2026-12-31): the pick the page is on with neither param in the address — this month's until then. */
export const HOME_OPENING_PICK: HomeDatePick = 'this-year';
/** What the dates light: a pick, or CUSTOM when they read a span that is no pick's. */
export type HomeDatesLit = HomeDatePick | 'custom';

/** "1 day" · "31 days". */
export const homeDaysWords = (days: number): string => (days === 1 ? '1 day' : `${days} days`);
/** A URL param that is not a day, named by its own name: "?from= is not a day (YYYY-MM-DD)". */
export const notADayWords = (param: string): string => `?${param}= is not a day (YYYY-MM-DD)`;

// ── THE RULE ────────────────────────────────────────────────────────────────

/** A span of days, its first and its last. */
export interface HomeSpan {
  readonly from: IsoDay;
  readonly to: IsoDay;
}

/** The pair as the URL holds it: each side its text, or null when it is not there. */
export type HomeDatePair = Readonly<Record<HomeDateSide, string | null>>;

/** The pair, read from a query — `get` is URLSearchParams' own: a param's text, or null when it is not there. */
export function homeDatePairOf(query: { get(name: string): string | null }): HomeDatePair {
  return { from: query.get(HOME_DATE_PARAMS.from), to: query.get(HOME_DATE_PARAMS.to) };
}

const todayOf = (today: IsoDay): IsoDay => {
  if (!isIsoDay(today)) throw new HomeDatesError('bad-today', `today ${JSON.stringify(today)} is not a day`);
  return today;
};

/** Today's month, its first day to its last — calendar arithmetic on the string (period.ts periodOfDay); a today that is no day refused by name. */
export function monthSpanOf(today: IsoDay): HomeSpan {
  const month = periodOfDay(todayOf(today));
  return { from: month.period_month, to: month.period_end };
}

export interface HomeDates {
  /** What each date box holds: a day — or nothing ('') when its param is not one, which the bar says by name. */
  readonly from: string;
  readonly to: string;
  /** The span both cards read; null when nothing is read. */
  readonly read: HomeSpan | null;
  /** "31 days", after the boxes; null when nothing is read. */
  readonly daysWords: string | null;
  /** Why nothing is read, each in its own words; empty when the dates read. */
  readonly refusals: readonly string[];
}

/**
 * THE PAGE'S DATES from its one pair. Neither there: today's year (DASH-06, 2026-12-31: HOME_OPENING_PICK — today's month until
 * then). Otherwise both must be days — one that is missing, or there and not a day, is named by its own name and nothing is read;
 * no date is filled in. From after To: said, and nothing read.
 */
export function homeDatesOf(pair: HomeDatePair, today: IsoDay): HomeDates {
  if (pair.from === null && pair.to === null) {
    const opening = homePickSpanOf(HOME_OPENING_PICK, today);
    return { from: opening.from, to: opening.to, read: opening, daysWords: homeDaysWords(spanDays(opening.from, opening.to)), refusals: [] };
  }
  const from = pair.from !== null && isIsoDay(pair.from) ? pair.from : null;
  const to = pair.to !== null && isIsoDay(pair.to) ? pair.to : null;
  if (from === null || to === null) {
    const refusals = HOME_DATE_SIDES.filter((side) => (side === 'from' ? from : to) === null).map((side) => notADayWords(HOME_DATE_PARAMS[side]));
    return { from: from === null ? '' : from, to: to === null ? '' : to, read: null, daysWords: null, refusals };
  }
  if (from > to) return { from, to, read: null, daysWords: null, refusals: [FROM_AFTER_TO_WORDS] };
  return { from, to, read: { from, to }, daysWords: homeDaysWords(spanDays(from, to)), refusals: [] };
}

// ── THE PICKS ───────────────────────────────────────────────────────────────

const yearSpanOf = (year: number): HomeSpan => {
  const y = String(year).padStart(4, '0');
  return { from: `${y}-01-01`, to: `${y}-12-31` };
};

/** FRAME-01 (2026-12-29): the calendar quarter a day is in — its three months, from the first day of the first to the last day of the third. */
const quarterSpanOf = (day: IsoDay): HomeSpan => {
  const first = Math.floor((Number(day.slice(5, 7)) - 1) / 3) * 3 + 1;
  const monthOf = (month: number): HomeSpan => monthSpanOf(`${day.slice(0, 4)}-${String(month).padStart(2, '0')}-01`);
  return { from: monthOf(first).from, to: monthOf(first + 2).to };
};

/** A pick's span for a today — calendar arithmetic on the string; a today that is no day refused by name. */
export function homePickSpanOf(pick: HomeDatePick, today: IsoDay): HomeSpan {
  const day = todayOf(today);
  const year = Number(day.slice(0, 4));
  switch (pick) {
    case 'this-year':
      return yearSpanOf(year);
    case 'this-quarter':
      return quarterSpanOf(day);
    case 'this-month':
      return monthSpanOf(day);
    case 'last-month':
      return monthSpanOf(shiftDay(monthSpanOf(day).from, -1));
    case 'last-30-days':
      return { from: shiftDay(day, 1 - LAST_DAYS), to: day };
    case 'next-90-days':
      return { from: day, to: shiftDay(day, NEXT_DAYS - 1) };
    case 'last-year':
      return yearSpanOf(year - 1);
  }
}

/** What the dates light: the pick whose span they read — the first in the order, when two read it; 'custom' when they read a span that is no pick's; null when they read nothing. */
export function homePickOf(dates: HomeDates, today: IsoDay): HomeDatesLit | null {
  const read = dates.read;
  if (read === null) return null;
  const lit = HOME_DATE_PICKS.find(({ key }) => {
    const span = homePickSpanOf(key, today);
    return span.from === read.from && span.to === read.to;
  });
  return lit === undefined ? 'custom' : lit.key;
}

// ── THE WRITE ───────────────────────────────────────────────────────────────

/**
 * ONE BOX CHANGED: the pair with that side replaced by what the box holds. With neither param the page is on today's year (DASH-06,
 * 2026-12-31: HOME_OPENING_PICK — today's month until then) — the dates its boxes show — so both are written; otherwise the other
 * side is kept as it is, missing or not a day included.
 */
export function homePairWith(pair: HomeDatePair, side: HomeDateSide, value: string, today: IsoDay): HomeDatePair {
  const held: HomeDatePair = pair.from === null && pair.to === null ? homePickSpanOf(HOME_OPENING_PICK, today) : pair;
  return { ...held, [side]: value };
}

/** A query with the pair written into it — ?from= and ?to= set, every other param kept as it is; a side that holds null is not in it. */
export function homeSearchOf(search: string, pair: HomeDatePair): string {
  const query = new URLSearchParams(search);
  for (const side of HOME_DATE_SIDES) {
    const value = pair[side];
    if (value === null) query.delete(HOME_DATE_PARAMS[side]);
    else query.set(HOME_DATE_PARAMS[side], value);
  }
  return query.toString();
}
