/**
 * travelTop — THE FOUR NUMBERS OF THE TRAVEL PAGE, PURE (DASH-10, 2027-01-02). The page of your travel under /home opens with four numbers,
 * over the ring of what was spent on it: what your travel came to, what that is a day on the road, how many days those were, and what is
 * left of its plan. This file names them (TRAVEL_NUMBERS) and makes each one's card; src/components/home/HomeTop.tsx draws them and works
 * nothing.
 *
 * EACH IS READ OF WHAT THE DASHBOARD'S TRAVEL SPEND IS READ OF (homeTop.ts travelTotalsOf, travelDaysOf): the lines under travel of your
 * income statement, the plan those same lines hold, and the days the Time tab puts you on the road. No account is summed here a second time,
 * so the first number is the Dashboard's own figure, and the second the figure under it.
 *
 * WHAT CANNOT BE SAID IS THE LONG DASH, WITH ITS WORDS — never a figure in its place.
 *   · With no plan there is nothing left of one, and the spending is not said below nothing. A plan of nothing is a plan, and is said.
 *   · With no day on the road there is no cost of a day, and the whole of what was spent is not said as one.
 *   · Dates that hold no books day hold no travel day: there is no count to say, and nothing is not said as one.
 *
 * THE PLAN UNDER WHAT IS LEFT is said to the dollar (bookTop.ts toTheDollar), and is the card's figure: so it goes when the amounts are
 * hidden (hiddenAmounts.ts hiddenCardOf). How many days is no amount, and stays.
 *
 * THIS FILE IS PURE: no database, no network, no clock, no environment, no React. Every figure is integer cents, worded by the books' one
 * formatter (functionalCurrency.ts), and no currency is typed here; every refusal is a HomeTopError with its code.
 */
import { functionalMoneyWords } from '@/lib/books/functionalCurrency';
import type { IsoDay } from '@/lib/budget/report';
import { toTheDollar } from '@/lib/home/bookTop';
import { NOTHING_IN_DATES_WORDS, dayCentsOf } from '@/lib/home/compareCards';
import { HomeTopError, NO_TRAVEL_DAYS_WORDS, runningOf, travelDaysOf, wordsAlone, type TopCard, type Worked } from '@/lib/home/homeTop';
import { spanDays, type LedgerSheetRow } from '@/lib/operations/ledger';
import { BLANK } from '@/lib/table/words';

// ── THE NUMBERS ─────────────────────────────────────────────────────────────

/** The four numbers, in their order. */
export const TRAVEL_NUMBER_KEYS = ['spent', 'daily', 'days', 'left'] as const;
export type TravelNumberKey = (typeof TRAVEL_NUMBER_KEYS)[number];

/** Each number's name, and how it is worked: its card's title. */
export const TRAVEL_NUMBERS: Readonly<Record<TravelNumberKey, { readonly name: string; readonly rule: string }>> = {
  spent: { name: 'Total spend', rule: 'Your Travel costs, from your Personal income statement: the Dashboard’s Travel spend.' },
  daily: { name: 'Daily cost', rule: 'Total spend over your travel days.' },
  days: { name: 'Travel days', rule: 'The days of these dates, up to your books’ last, with a Personal row of your Time tab whose place is Travel: its own day, and each night its booking covers.' },
  left: { name: 'Budget remaining', rule: 'What your Time tab plans for Travel over these dates, less Total spend.' },
};

// ── THE WORDS ───────────────────────────────────────────────────────────────

/** Under what was spent. */
export const IN_PERSONAL_BOOKS_WORDS = 'In personal books';
/** Under what a day cost. */
export const PER_TRAVEL_DAY_WORDS = 'Per travel day';
/** Under how many days were on the road: how many days they are counted among. */
export const ofDaysWords = (days: number): string => (days === 1 ? 'of 1 day' : `of ${days} days`);
/** After the plan, under what is left of it — and in place of both, with no plan. */
export const PLANNED_WORDS = 'planned';
export const NO_BUDGET_WORDS = 'No budget set';

// ── THE DAYS ────────────────────────────────────────────────────────────────

/** The days of the dates, up to the books' last: how many of them were on the road, and how many there are. */
export interface TravelDays {
  readonly on: number;
  readonly of: number;
}

/** THE DAYS, COUNTED over the span the statements were read over — null when there is none: dates that hold no books day hold no day to count. */
export function travelDaysCountOf(sheet: readonly LedgerSheetRow[], books: { readonly from: IsoDay; readonly through: IsoDay } | null): TravelDays | null {
  return books === null ? null : { on: travelDaysOf(sheet, books.from, books.through).length, of: spanDays(books.from, books.through) };
}

// ── THE FOUR CARDS ──────────────────────────────────────────────────────────

/** What your travel came to, and what was planned for it — null with no plan (homeTop.ts travelTotalsOf). */
export interface TravelTotals {
  readonly spent: Worked;
  readonly planned: number | null;
}

function whole(cents: number, what: string): number {
  if (!Number.isSafeInteger(cents)) throw new HomeTopError('not-cents', `${what} comes to ${String(cents)}, which is not a whole number of cents`);
  return cents;
}

/** A card with no figure: the long dash, and the words for why. */
const saidOf = (words: string): TopCard => ({ value: BLANK, under: wordsAlone(words), line: [] });

/**
 * THE FOUR NUMBERS, each as its card draws it. `days` is null for dates that hold no books day — and while the numbers that do not read the
 * days are all that is asked for (HomeTop.tsx travelTopStateOf).
 *   · spent: what the lines under travel come to, and its running total by month.
 *   · daily: that, over the days on the road, half up — the long dash with no such day, and with no day at all.
 *   · days: how many days were on the road, and how many they are counted among. It is no amount.
 *   · left: the plan less what was spent, below nothing when more was spent than planned; under it the plan, to the dollar; its small line
 *     the plan less the running total. With no plan, the long dash.
 */
export function travelNumbersOf({ spent, planned }: TravelTotals, days: TravelDays | null): Readonly<Record<TravelNumberKey, TopCard>> {
  const { name } = TRAVEL_NUMBERS.left;
  const noDay = saidOf(NOTHING_IN_DATES_WORDS);
  return {
    spent: { value: functionalMoneyWords(spent.cents), under: wordsAlone(IN_PERSONAL_BOOKS_WORDS), line: runningOf(spent.months) },
    daily: days === null ? noDay
      : days.on === 0 ? saidOf(NO_TRAVEL_DAYS_WORDS)
        : { value: functionalMoneyWords(dayCentsOf(spent.cents, days.on)), under: wordsAlone(PER_TRAVEL_DAY_WORDS), line: [] },
    days: days === null ? noDay : { value: String(days.on), under: wordsAlone(ofDaysWords(days.of)), line: [] },
    left: planned === null ? saidOf(NO_BUDGET_WORDS) : {
      value: functionalMoneyWords(whole(planned - spent.cents, name)),
      under: { figure: toTheDollar(planned), lean: null, words: PLANNED_WORDS },
      line: runningOf(spent.months).map((cents) => whole(planned - cents, name)),
    },
  };
}
