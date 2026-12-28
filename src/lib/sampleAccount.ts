/**
 * FRONT-PAGE-01 (Alex, design canvas, 2026-12-28) — THE SAMPLE ACCOUNT, which the guest home page's panel opens on
 * (src/components/front-page/FrontSoftware.tsx). Three made-up accounts, one for each module; the page says they are a sample.
 * The spec is design-refs/front-page-01/README.md, the section named The sample account: its table and its rule stand here, typed once.
 *
 * THE LINE — 366 daily points, the same on every render. A base runs straight from the first day of the year to the day of the half year,
 * 183 days before the end, then to the end on a curve. Each day drifts a little off it, by the next draw of one small generator with a
 * seed of its own; the first day, the half year's and the last stand on the base, and the draw is made on those days too.
 *
 * PURE: no clock and no chance. The day the marks count back from is handed in, and the draws are arithmetic, so the server and the
 * browser draw one line. A range or an account it does not hold cannot be asked for: both are typed.
 */

import { functionalMoneyWords } from './books/functionalCurrency';
import { shortDayWords } from './experienceWords';
import type { ModuleId } from './offer/plans';

// ── THE TABLE ────────────────────────────────────────────────────────────────

interface Sample {
  /** The words over the amount. */
  readonly figure: string;
  readonly endsAtCents: number;
  /** How far the figure rose over the half year and over the year, as shares. */
  readonly half: number;
  readonly year: number;
  readonly foot: { readonly words: string; readonly cents: number };
  readonly seed: number;
  readonly wobble: number;
}

const SAMPLES: Readonly<Record<ModuleId, Sample>> = {
  personal: { figure: 'Net worth', endsAtCents: 8426042, half: 0.3022, year: 0.4448, foot: { words: 'Cash on hand', cents: 2391012 }, seed: 7, wobble: 0.026 },
  business: { figure: 'Cash balance', endsAtCents: 5218356, half: 0.093, year: 0.171, foot: { words: 'Invoices outstanding', cents: 387600 }, seed: 21, wobble: 0.03 },
  trading: { figure: 'Portfolio value', endsAtCents: 3925904, half: 0.0406, year: 0.1184, foot: { words: 'Available cash', cents: 418657 }, seed: 33, wobble: 0.034 },
};

/** The four ranges, in the order of their buttons: how many of the last points each draws. */
export const SAMPLE_RANGES = ['1M', '3M', '6M', '1Y'] as const;
export type SampleRange = (typeof SAMPLE_RANGES)[number];
const POINTS: Readonly<Record<SampleRange, number>> = { '1M': 31, '3M': 92, '6M': 184, '1Y': 366 };

// ── THE LINE ─────────────────────────────────────────────────────────────────

const DAYS = POINTS['1Y'];
/** The days from the half year's day to the last. */
const HALF = 183;
const BEND = 1.12;
const DRAW_BY = 48271;
const DRAW_OVER = 2147483647;
const DRIFT_KEPT = 0.93;

/** An account's 366 points, in dollars, oldest first. */
export function samplePoints(module: ModuleId): readonly number[] {
  const { endsAtCents, half, year, seed, wobble } = SAMPLES[module];
  const end = endsAtCents / 100;
  const atHalf = end / (1 + half);
  const atStart = end / (1 + year);
  const halfDay = DAYS - 1 - HALF;
  let draw = seed;
  let drift = 0;
  return Array.from({ length: DAYS }, (_, day) => {
    const back = DAYS - 1 - day;
    draw = (draw * DRAW_BY) % DRAW_OVER;
    drift = drift * DRIFT_KEPT + (draw / DRAW_OVER - 0.5);
    const base = back >= HALF ? atStart + (atHalf - atStart) * (day / halfDay) : atHalf + (end - atHalf) * (1 - back / HALF) ** BEND;
    return day === 0 || day === halfDay || back === 0 ? base : base * (1 + drift * wobble);
  });
}

const LINES: Readonly<Record<ModuleId, readonly number[]>> = { personal: samplePoints('personal'), business: samplePoints('business'), trading: samplePoints('trading') };

// ── THE MARKS UNDER IT ───────────────────────────────────────────────────────

/** How far back each mark stands from the day handed in, oldest first: days for a month, months for the longer ranges. A year's run from the month a year ago, where its line begins. */
const MARKS: Readonly<Record<SampleRange, { readonly by: 'days' | 'months'; readonly back: readonly number[] }>> = {
  '1M': { by: 'days', back: [30, 20, 10, 0] },
  '3M': { by: 'months', back: [2, 1, 0] },
  '6M': { by: 'months', back: [6, 5, 4, 3, 2, 1, 0] },
  '1Y': { by: 'months', back: [12, 9, 6, 3, 0] },
};
const DAY_MS = 86_400_000;

/** The words under the line, counted back from a day (YYYY-MM-DD): a month's short name, or its name and the day. A text that is not a day throws by name. */
export function sampleMarks(range: SampleRange, today: string): readonly string[] {
  const todayWords = shortDayWords(today);
  const { by, back } = MARKS[range];
  if (by === 'days') {
    const at = Date.parse(`${today}T00:00:00.000Z`);
    return back.map((days) => (days === 0 ? todayWords : shortDayWords(new Date(at - days * DAY_MS).toISOString().slice(0, 10))));
  }
  const month = Number(today.slice(0, 4)) * 12 + Number(today.slice(5, 7)) - 1;
  return back.map((months) => {
    const then = month - months;
    const first = `${String(Math.floor(then / 12)).padStart(4, '0')}-${String((then % 12) + 1).padStart(2, '0')}-01`;
    return shortDayWords(first).slice(0, 3);
  });
}

// ── THE VIEW ─────────────────────────────────────────────────────────────────

/** The chart's own box, and where the line stands in it: its last point leaves room for the dot. */
export const SAMPLE_CHART = { width: 464, height: 122, right: 461, top: 8, bottom: 114, floor: 119 } as const;

/** Everything the panel draws for one account over one range. */
export interface SampleView {
  readonly figure: string;
  readonly amount: string;
  readonly change: string;
  readonly chart: string;
  readonly line: string;
  readonly area: string;
  readonly dot: string;
  readonly marks: readonly string[];
  readonly foot: { readonly words: string; readonly amount: string };
}

/** A share as the panel says it: a sign, two decimals, a percent. */
function changeWords(from: number, to: number): string {
  const percent = (to / from - 1) * 100;
  return `${percent < 0 ? '−' : '+'}${Math.abs(percent).toFixed(2)}%`;
}

/** The point under a pointer: how far along the chart it stands, 0 to 1, as the place of one of the range's points. */
export function samplePointAt(range: SampleRange, share: number): number {
  const last = POINTS[range] - 1;
  return Math.min(last, Math.max(0, Math.round((share * SAMPLE_CHART.width * last) / SAMPLE_CHART.right)));
}

/**
 * One account over one range, on a day. The amount, the change and the dot are those of the point named by at, counted from the range's
 * first; with none named, the last. The change is measured from the range's first point.
 */
export function sampleView(module: ModuleId, range: SampleRange, today: string, at: number | null = null): SampleView {
  const { figure, foot } = SAMPLES[module];
  const points = LINES[module].slice(DAYS - POINTS[range]);
  const last = points.length - 1;
  const here = at === null ? last : at;
  if (!Number.isInteger(here) || here < 0 || here > last) throw new RangeError(`sampleAccount: ${range} has no point ${String(at)}; it holds ${points.length}`);
  const low = Math.min(...points);
  const high = Math.max(...points);
  const { right, top, bottom, floor } = SAMPLE_CHART;
  const places = points.map((point, i) => `${((i / last) * right).toFixed(1)} ${(bottom - ((point - low) / (high - low)) * (bottom - top)).toFixed(1)}`);
  const line = `M${places.join('L')}`;
  return {
    figure,
    amount: functionalMoneyWords(Math.round(points[here] * 100)),
    change: changeWords(points[0], points[here]),
    chart: `Sample ${figure.toLowerCase()} over time`,
    line,
    area: `${line}L${right} ${floor}L0 ${floor}Z`,
    dot: `M${places[here]}h.01`,
    marks: sampleMarks(range, today),
    foot: { words: foot.words, amount: functionalMoneyWords(foot.cents) },
  };
}
