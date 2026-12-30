/**
 * homeBanner — THE WORDS AND THE PICTURE OF THE DASHBOARD'S BANNER, PURE (DASH-03, Alex, 2026-12-27). Under the top bar /home
 * opens with a band (src/components/home/HomeBanner.tsx): the page's name and, under it, one line — the days the page reads
 * and the books' currency. This file holds that line's words and the path of the band's picture.
 *
 * A SPAN'S WORDS (homeSpanWords). A day is its month's first three letters (monthCards.ts MONTH_NAMES) and its number with no
 * leading nought: Jan 1. One day is said with its year: Jan 1, 2027. Two days of one year say the year once, after the last:
 * Jan 1 – Dec 31, 2027. Two years say each: Dec 15, 2026 – Jan 14, 2027. A day whose month is not 01 to 12 is refused by
 * name (HomeBannerError, no-month) — never drawn blank.
 *
 * THE LINE (homeBannerLine): the span's words, the join of the house (monthCards.ts NOTE_JOIN), the books' currency
 * (functionalCurrency.ts FUNCTIONAL_CURRENCY — read, never typed: src/lib/home types no currency code). When no span is read
 * the line is the currency alone; no span is made up.
 *
 * THE PICTURE is the public hero's own file, its path typed here and in the landing page alone.
 *
 * FRAME-01 (Alex, 2026-12-29) — THE LINE IS A LIST NOW, AND THE PICTURE LEFT. The band is the frame's own
 * (src/components/shell/PageBand.tsx): it is handed the phrases one by one and draws the dot between two itself, so
 * homeBannerLine hands back the span's words and the currency as two phrases, and the currency alone when no span is read.
 * The picture's path left with the picture — the stylesheet draws the band — and the landing page types it alone.
 *
 * THIS FILE IS PURE: no database, no network, no clock, no environment, no React.
 */
import { FUNCTIONAL_CURRENCY } from '@/lib/books/functionalCurrency';
import type { HomeSpan } from './homeDates';
import { MONTH_NAMES } from './monthCards';

/** Between a span's first day and its last. */
export const HOME_SPAN_DASH = ' – ';

export type HomeBannerErrorCode = 'no-month';

/** A day that names no month: refused by name. */
export class HomeBannerError extends Error {
  readonly code: HomeBannerErrorCode;
  constructor(code: HomeBannerErrorCode, message: string) {
    super(`HOME BANNER: ${message}`);
    this.name = 'HomeBannerError';
    this.code = code;
  }
}

/** A day without its year: its month's first three letters and its number, no leading nought. */
function dayWordsOf(day: string): string {
  const name = MONTH_NAMES[Number(day.slice(5, 7)) - 1];
  if (name === undefined) throw new HomeBannerError('no-month', `${JSON.stringify(day)} names no month`);
  return `${name.slice(0, 3)} ${Number(day.slice(8, 10))}`;
}

/** A span in words: one day with its year; two days of one year, the year once after the last; two years, each said. */
export function homeSpanWords(span: HomeSpan): string {
  const first = dayWordsOf(span.from);
  const last = dayWordsOf(span.to);
  const firstYear = span.from.slice(0, 4);
  const lastYear = span.to.slice(0, 4);
  if (span.from === span.to) return `${first}, ${firstYear}`;
  if (firstYear === lastYear) return `${first}${HOME_SPAN_DASH}${last}, ${lastYear}`;
  return `${first}, ${firstYear}${HOME_SPAN_DASH}${last}, ${lastYear}`;
}

/** The phrases under the page's name (FRAME-01, 2026-12-29: a list, one string until then): the span's words, then the books' currency; with no span read, the currency alone. */
export function homeBannerLine(span: HomeSpan | null): readonly string[] {
  return span === null ? [FUNCTIONAL_CURRENCY] : [homeSpanWords(span), FUNCTIONAL_CURRENCY];
}
