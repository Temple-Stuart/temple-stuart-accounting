/**
 * bookTop — THE FOUR NUMBERS OF A BOOK'S PAGE, PURE (DASH-09, 2027-01-02). The three books' pages under /home each open
 * with four numbers of that book alone, over its chart and its statements. This file names them (BOOK_NUMBERS) and makes each one's card;
 * src/components/home/HomeTop.tsx draws them and works nothing.
 *
 * A NUMBER IS A ROW OF THE STATEMENT UNDER IT, OR THE DAY THE PAGE'S CHART ENDS ON, and is worked no other way. So pressing it can open the
 * statement its figure is a row of, and the figure a reader finds there is the one that was pressed (`opens`, homeReport.ts REPORT_ASKS).
 *   · What came in and what went out (sideCardOf) are the two totals of the income statement as the card of statements draws it: the first
 *     and the second. A statement that holds any other number of totals is refused by name. Several statements, one for each business book,
 *     are added, each place as far as it is known.
 *   · What is left is the Dashboard's own number of that book (homeTop.ts), and what was realized is homeTop.ts's too.
 *   · Cash and equity (cashCardOf, equityCardOf) are the last day of the page's chart (worthChart.ts bookDaysOf), and their small line is
 *     its days: at most MOST_LINE_POINTS of them, evenly among them, the first and the last with them.
 *   · Open P&L (OPEN_CARD) has no price to stand on: the books hold none. It is the long dash and says why, never nothing in cents.
 *
 * UNDER WHAT CAME IN AND WHAT WENT OUT stands how far the row is from its plan, in a few words. The amount is said to the dollar, half up,
 * and one under a dollar with its cents: nothing is not said of something. It is the card's figure, so it goes when the amounts are hidden.
 *
 * WHAT IS NOT KNOWN IS THE LONG DASH: no statement, no day in the dates, no book of the kind, no bank account tied — each with its words.
 *
 * THIS FILE IS PURE: no database, no network, no clock, no environment, no React. Every figure is integer cents, worded by the books' one
 * formatter (functionalCurrency.ts), and no currency is typed here; every refusal is a HomeTopError with its code.
 */
import { functionalMoneyWords } from '@/lib/books/functionalCurrency';
import { NOTHING_IN_DATES_WORDS } from '@/lib/home/compareCards';
import type { HomeBook } from '@/lib/home/dashboardPages';
import { NET_PROFIT_WORDS, NET_SAVINGS_WORDS, NET_TRADING_WORDS, type Report, type ReportAsked, type ReportPlace } from '@/lib/home/homeReport';
import { HomeTopError, REALIZED_WORDS, TOP_CARDS, runningOf, wordsAlone, type TopCard, type TopUnder } from '@/lib/home/homeTop';
import { knownSum } from '@/lib/home/statementCard';
import { NO_BANK_LINKED_WORDS, type WorthDay } from '@/lib/home/worthChart';
import { BLANK } from '@/lib/table/words';

// ── THE NUMBERS ─────────────────────────────────────────────────────────────

/** Every key a number of a book's page goes by. */
export type BookNumberKey = 'in' | 'out' | 'left' | 'cash' | 'equity' | 'realized' | 'open';

/** One number: its key, its name, how it is worked — its card's title — and what a press on it asks the card of statements for. */
export interface BookNumber {
  readonly key: BookNumberKey;
  readonly name: string;
  readonly rule: string;
  readonly opens: ReportAsked;
}

/** What the cash of a page's book is named. */
const CASH_ON_HAND_WORDS = 'Cash on hand';

/** The four numbers of each book's page, in their order. Each book's keys are kept as they are typed, so that what makes its cards is held to them. */
export const BOOK_NUMBERS = {
  personal: [
    { key: 'in', name: 'Income', rule: 'What came to you: Total income on your Personal income statement, beside its budget.', opens: 'came in' },
    { key: 'out', name: 'Spending', rule: 'Your Homebase and Travel costs: Total expenses on your Personal income statement, beside their budget.', opens: 'went out' },
    { key: 'left', name: NET_SAVINGS_WORDS, rule: TOP_CARDS.personal.rule, opens: 'income' },
    { key: 'cash', name: CASH_ON_HAND_WORDS, rule: 'What your Personal book holds in the accounts your linked bank accounts are tied to, at the end of these dates.', opens: 'balance' },
  ],
  business: [
    { key: 'in', name: 'Revenue', rule: 'What your business books earned: Total revenue on their income statements, beside its budget.', opens: 'came in' },
    { key: 'out', name: 'Expenses', rule: 'What your business books spent: Total expenses on their income statements, beside their budget.', opens: 'went out' },
    { key: 'left', name: NET_PROFIT_WORDS, rule: TOP_CARDS.business.rule, opens: 'income' },
    { key: 'cash', name: CASH_ON_HAND_WORDS, rule: 'What your business books hold in the accounts your linked bank accounts are tied to, at the end of these dates.', opens: 'balance' },
  ],
  trading: [
    { key: 'equity', name: 'Account equity', rule: 'What your trading books own less what they owe, at the end of these dates: Total equity on your Trading balance sheet.', opens: 'balance' },
    { key: 'realized', name: REALIZED_WORDS, rule: 'What your closed trades won less what they lost. Trading costs are not in it.', opens: 'income' },
    { key: 'open', name: 'Open P&L', rule: 'What your open trades would make or lose at today’s prices. Your books hold no live prices.', opens: 'nothing' },
    { key: 'left', name: NET_TRADING_WORDS, rule: TOP_CARDS.trading.rule, opens: 'income' },
  ],
} as const satisfies Readonly<Record<HomeBook, readonly BookNumber[]>>;

/** The keys of one book's numbers. */
export type BookKeyOf<Book extends HomeBook> = (typeof BOOK_NUMBERS)[Book][number]['key'];

// ── THE WORDS ───────────────────────────────────────────────────────────────

/** Under what came in and what went out: no plan, a row that is on it, and after the amount it is off by. */
export const NO_PLAN_WORDS = 'No plan';
export const ON_PLAN_WORDS = 'On plan';
export const VS_PLAN_WORDS = 'vs plan';
export const OVER_PLAN_WORDS = 'over plan';
export const UNDER_PLAN_WORDS = 'under plan';
/** Under cash, and under equity. */
export const CLOSING_BALANCE_WORDS = 'Closing balance';
export const NET_OF_MARGIN_WORDS = 'Net of margin';
/** Under Open P&L. */
export const NO_LIVE_PRICES_WORDS = 'No live prices yet';

// ── THE WORKINGS ────────────────────────────────────────────────────────────

function whole(cents: number, what: string): number {
  if (!Number.isSafeInteger(cents)) throw new HomeTopError('not-cents', `${what} comes to ${String(cents)}, which is not a whole number of cents`);
  return cents;
}

/** The sum of the figures that are known, held to whole cents — null when none is. */
function knownOf(figures: readonly (number | null)[], what: string): number | null {
  const sum = knownSum(figures);
  return sum === null ? null : whole(sum, what);
}

/** A card with no figure: the long dash, and the words for why. */
const saidOf = (words: string): TopCard => ({ value: BLANK, under: wordsAlone(words), line: [] });

// ── WHAT CAME IN, AND WHAT WENT OUT ─────────────────────────────────────────

/** The two sides of an income statement, in the order its two totals stand in. */
export const BOOK_SIDES = ['in', 'out'] as const;
export type BookSide = (typeof BOOK_SIDES)[number];

/** A total as a number reads it: what it came to, how far that is from its plan, and each month — each null where it is not known. */
interface SideTotal {
  readonly actual: number | null;
  readonly variance: number | null;
  readonly months: readonly (number | null)[];
}

/** Where a statement's place of one kind stands — a statement without it is refused by name. */
function placeAt(report: Extract<Report, { readonly nothing: null }>, kind: ReportPlace['kind']): number {
  const at = report.places.findIndex((place) => place.kind === kind);
  if (at === -1) throw new HomeTopError('no-row', `the income statement has no ${kind} place`);
  return at;
}

/** One side's total of an income statement as it is drawn: its two totals are what came in, then what went out — any other number of them is refused by name. */
function sideTotalOf(side: BookSide, report: Report): SideTotal {
  const totals = report.nothing !== null ? [] : report.rows.filter(({ kind }) => kind === 'total');
  if (report.nothing !== null || totals.length !== BOOK_SIDES.length) {
    throw new HomeTopError('no-row', `the income statement holds ${totals.length} totals, not the two of what came in and what went out`);
  }
  const row = totals[BOOK_SIDES.indexOf(side)];
  return { actual: row.places[placeAt(report, 'main')].cents, variance: row.places[placeAt(report, 'apart')].cents, months: row.months.map(({ cents }) => cents) };
}

/** The cents of a whole number of dollars, as the books' formatter writes them: they say nothing, and are left out. */
const NO_CENTS = /\.00$/;
/** An amount above nothing, to the dollar, half up — and one under a dollar with its cents. DASH-10 (2027-01-02): exported, for the plan under a number of the travel page (travelTop.ts). */
export const toTheDollar = (cents: number): string => (cents < 100 ? functionalMoneyWords(cents) : functionalMoneyWords(whole(Math.floor((cents + 50) / 100) * 100, 'an amount to the dollar')).replace(NO_CENTS, ''));

/** How far a side is from its plan, in a few words. A variance above nothing helps: more came in than was planned, or less went out. The amount is the figure, and leans no way. */
function planUnder(side: BookSide, variance: number | null): TopUnder {
  if (variance === null) return wordsAlone(NO_PLAN_WORDS);
  if (variance === 0) return wordsAlone(ON_PLAN_WORDS);
  const amount = toTheDollar(Math.abs(variance));
  if (side === 'in') return { figure: `${variance > 0 ? '+' : '-'}${amount}`, lean: null, words: VS_PLAN_WORDS };
  return { figure: amount, lean: null, words: variance > 0 ? UNDER_PLAN_WORDS : OVER_PLAN_WORDS };
}

/**
 * WHAT CAME IN, OR WHAT WENT OUT: that side's total of each income statement, added — its actual the value, its months the small line, and its
 * variance the words under it. With no statement it is the long dash, and `none`.
 */
export function sideCardOf(side: BookSide, reports: readonly Report[], none: string): TopCard {
  if (reports.length === 0) return saidOf(none);
  const totals = reports.map((report) => sideTotalOf(side, report));
  const [{ months }] = totals;
  const other = totals.find((total) => total.months.length !== months.length);
  if (other !== undefined) throw new HomeTopError('no-row', `one income statement holds ${months.length} months, and another ${other.months.length}`);
  const what = `what ${side === 'in' ? 'came in' : 'went out'}`;
  const actual = knownOf(totals.map((total) => total.actual), what);
  return {
    value: actual === null ? BLANK : functionalMoneyWords(actual),
    under: planUnder(side, knownOf(totals.map((total) => total.variance), `the variance of ${what}`)),
    line: runningOf(months.map((_, at) => knownOf(totals.map((total) => total.months[at]), what))),
  };
}

// ── THE DAY THE CHART ENDS ON ───────────────────────────────────────────────

/** How many points a small line of days has at most. */
export const MOST_LINE_POINTS = 49;

/** The figures a small line is drawn through: all of them up to MOST_LINE_POINTS, and past that as many, evenly among them, the first and the last with them. */
function lineOf(figures: readonly number[]): readonly number[] {
  if (figures.length <= MOST_LINE_POINTS) return figures;
  return Array.from({ length: MOST_LINE_POINTS }, (_, at) => figures[Math.round((at * (figures.length - 1)) / (MOST_LINE_POINTS - 1))]);
}

/** What a card of the chart's last day is handed: the chart's days — null for dates that hold none — or the words in their place. */
export type ChartDays = readonly WorthDay[] | string | null;

/** A card worked from the chart's days — or, in their place, the long dash: for null, with the words that nothing is in the dates; for words, with them. */
function overDays(days: ChartDays, work: (held: readonly WorthDay[]) => TopCard): TopCard {
  if (days === null) return saidOf(NOTHING_IN_DATES_WORDS);
  if (typeof days === 'string') return saidOf(days);
  if (days.length === 0) throw new HomeTopError('no-row', 'the chart holds no day');
  return work(days);
}

/** The last figure as the value, every figure as the small line, and the words under them. */
const closingCardOf = (figures: readonly number[], under: string): TopCard =>
  ({ value: functionalMoneyWords(figures[figures.length - 1]), under: wordsAlone(under), line: lineOf(figures) });

/** CASH: what the page's chart says of the last of its days. With no bank account tied there is none on any day, and that is said. */
export const cashCardOf = (days: ChartDays): TopCard => overDays(days, (held) => {
  const cash = held.flatMap(({ cash: cents }) => (cents === null ? [] : [cents]));
  return cash.length === held.length ? closingCardOf(cash, CLOSING_BALANCE_WORDS) : saidOf(NO_BANK_LINKED_WORDS);
});

/** EQUITY: what the page's books own less what they owe, on the last of the chart's days. */
export const equityCardOf = (days: ChartDays): TopCard => overDays(days, (held) => closingCardOf(held.map(({ worth }) => worth), NET_OF_MARGIN_WORDS));

/** OPEN P&L: the books hold no live price, so there is no figure to say — the long dash, never nothing in cents. */
export const OPEN_CARD: TopCard = saidOf(NO_LIVE_PRICES_WORDS);
