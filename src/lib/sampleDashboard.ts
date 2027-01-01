/**
 * FRONT-DASH-01 (Alex, design canvas, 2027-01-02) — THE SAMPLE ACCOUNT BEHIND THE GUEST HOME PAGE'S DASHBOARD, PURE.
 *
 * The software section's window opens on the app's own Dashboard, drawn for one made-up person over the last whole year before the
 * day the page is handed (design-refs/front-dash-01/README.md). THE 22 ACCOUNTS ARE TYPED ONCE, below, in whole cents by month, with
 * the two counts and what each book holds on the last day. EVERYTHING ELSE IS WORKED FROM THEM: the statements, the four numbers and
 * what stands under them, the small lines, the ring, net worth, its change, its line in both sizes and its marks.
 *
 * sampleDashboard(plan, view, day) answers everything src/components/front-page/FrontDash.tsx draws, in words and in shapes; that
 * part works nothing and types no word. The four places and net worth are the plan's, whatever is in view; the ring and the statement
 * are those of the book in view, whatever the plan. So there are eight pictures: each of the four plans with each of its books in view.
 *
 * THE DAY GIVES THE YEAR AND NOTHING ELSE: the year before its own.
 *
 * REFUSED BY NAME (SampleDashboardError): a plan out of order, a book in view that is not in the plan, and a day that is none.
 *
 * THE PAGE STAYS LIGHT. From src/lib/home this file imports homeName.ts, which imports nothing, and no other file: the rest of that
 * folder brings the ledger with it. So the rest of the picture's words are typed here once, and src/lib/__tests__/frontPage01.test.ts
 * holds each to its home on the signed-in side, where a rename is caught. It holds there too what the shapes share with the signed-in
 * Dashboard: a mark's words and the chart's distances (src/lib/home/worthChart.ts), and the ring's arcs (src/lib/home/homeTop.ts). The
 * marks' scale is that chart's rule, copied below, and the README's table of plans is its check.
 *
 * THIS FILE IS PURE: no React, no clock, no chance. Money is worded by the books' one formatter (functionalCurrency.ts) and the dates
 * by the house's (wasHereWords.ts stayWords).
 */

import { FUNCTIONAL_CURRENCY, functionalMoneyWords } from './books/functionalCurrency';
import { HOME_NAME } from './home/homeName';
import { listWords, stayWords } from './wasHereWords';

export type SampleDashboardErrorCode = 'plan-out-of-order' | 'not-in-plan' | 'no-day' | 'no-line';

/** A plan out of order, a book in view that is not in the plan, a day that is none, or a line no figure gives a height: refused by name. */
export class SampleDashboardError extends Error {
  readonly code: SampleDashboardErrorCode;
  constructor(code: SampleDashboardErrorCode, message: string) {
    super(`SAMPLE DASHBOARD: ${message}`);
    this.name = 'SampleDashboardError';
    this.code = code;
  }
}

// ── THE BOOKS ───────────────────────────────────────────────────────────────

/** The three books, in the plan's order. Personal is in every plan. */
export const SAMPLE_BOOKS = ['personal', 'business', 'trading'] as const;
export type SampleBook = (typeof SAMPLE_BOOKS)[number];

// ── THE WORDS ───────────────────────────────────────────────────────────────

/** This page's own two: whose account it is, and what a screen reader hears for the chart. */
export const SAMPLE_ACCOUNT_WORDS = 'Sample account';
export const SAMPLE_CHART_WORDS = 'Sample net worth over time';

/** The app's word for each book (src/lib/operations/ledger.ts BOOK_WORDS, read through src/lib/home/homeTop.ts TOP_CARDS). */
const BOOK_WORDS: Readonly<Record<SampleBook, string>> = { personal: 'Personal', business: 'Business', trading: 'Trading' };
/** The side menu (src/lib/shellFrame.ts): the heading over the everyday tools, those tools, and the row that finds any tool. */
const SHORTCUTS_WORDS = 'Shortcuts';
const SHORTCUT_TOOLS = [{ key: 'calendar', name: 'Calendar' }, { key: 'tasks', name: 'Tasks' }, { key: 'time', name: 'Time' }] as const;
export type SampleToolKey = (typeof SHORTCUT_TOOLS)[number]['key'];
const FIND_TOOL_WORDS = 'Find a tool';
/** The four numbers, each book's and Travel's, and what stands under them (src/lib/home/homeTop.ts). */
export type SampleNumberKey = SampleBook | 'travel';
const NUMBER_WORDS: Readonly<Record<SampleNumberKey, string>> = { personal: 'Personal savings', business: 'Business profit', trading: 'Trading P&L', travel: 'Travel spend' };
const SAVED_WORDS = 'saved';
const MARGIN_WORDS = 'margin';
const winRateWords = (trades: number): string => `win rate, ${trades} trades`;
const costADayWords = (cents: number): string => `${functionalMoneyWords(cents)} / day`;
/** The chart's name (src/lib/home/balanceSheetCard.ts) and its spans, the last of them picked (src/lib/home/worthChart.ts). */
const NET_WORTH_WORDS = 'Net worth';
const SPAN_WORDS = ['1M', '3M', '6M', 'All'] as const;
/** The ring (src/lib/home/homeTop.ts), and the word in its middle (src/lib/home/statementCard.ts). */
const SPENDING_TITLE = 'Spending';
const TRADING_SPENDING_TITLE = 'Losses & fees';
const OTHER_PART_WORDS = 'Other';
const TOTAL_WORD = 'Total';
/** The statements' card (src/lib/home/homeReport.ts), its three statements (homeStatements.ts, balanceSheetCard.ts) and its heads (statementCard.ts, homeReport.ts). */
const REPORT_TITLE = 'Financial statements';
const STATEMENT_WORDS = ['Income statement', 'Balance sheet', 'Cash flow'] as const;
const BOOK_PICK_WORDS = 'Book';
const ACCOUNT_HEAD_WORDS = 'Account';
const TREND_HEAD_WORDS = 'Trend';
/** A statement's rows that are no account's (src/lib/home/homeReport.ts). */
const TOTAL_EXPENSES_WORDS = 'Total expenses';
/** The months' three letters, as the chart and the statement head them (src/lib/home/worthChart.ts chartDayWords). */
const MONTH_WORDS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

// ── THE ACCOUNTS ────────────────────────────────────────────────────────────

/**
 * A statement's headings, in its order: what comes in, then what is spent. Their names are the signed-in statement's own: Income and the
 * two groups of costs (src/lib/home/homeStatements.ts), Homebase and Travel (src/lib/operations/locationClass.ts), and the rest with
 * each book's last row (src/lib/home/homeReport.ts). Trading income stands open, its accounts under it.
 */
const HEADINGS = {
  income: { book: 'personal', name: 'Income', side: 'in', open: false },
  homebase: { book: 'personal', name: 'Homebase', side: 'out', open: false },
  travel: { book: 'personal', name: 'Travel', side: 'out', open: false },
  revenue: { book: 'business', name: 'Revenue', side: 'in', open: false },
  costOfRevenue: { book: 'business', name: 'Cost of revenue', side: 'out', open: false },
  operating: { book: 'business', name: 'Operating costs', side: 'out', open: false },
  tradingIncome: { book: 'trading', name: 'Trading income', side: 'in', open: true },
  tradingCosts: { book: 'trading', name: TRADING_SPENDING_TITLE, side: 'out', open: false },
} as const satisfies Readonly<Record<string, { readonly book: SampleBook; readonly name: string; readonly side: 'in' | 'out'; readonly open: boolean }>>;
type HeadingKey = keyof typeof HEADINGS;
const HEADING_KEYS = Object.keys(HEADINGS) as readonly HeadingKey[];
/** Each book's last row: what came in less what was spent. */
const NET_WORDS: Readonly<Record<SampleBook, string>> = { personal: 'Net savings', business: 'Net profit', trading: 'Net trading P&L' };

/** THE 22 ACCOUNTS, each under its heading, January to December, in whole cents (the README's table, row for row). */
const ACCOUNTS: readonly { readonly heading: HeadingKey; readonly name: string; readonly months: readonly number[] }[] = [
  { heading: 'income', name: 'Salary', months: [540000, 540000, 540000, 540000, 540000, 540000, 540000, 540000, 540000, 540000, 540000, 540000] },
  { heading: 'homebase', name: 'Rent', months: [145000, 145000, 145000, 145000, 145000, 145000, 145000, 145000, 145000, 145000, 145000, 145000] },
  { heading: 'homebase', name: 'Groceries', months: [39218, 37142, 40566, 38290, 21435, 39877, 9620, 18754, 41108, 38961, 24312, 42897] },
  { heading: 'homebase', name: 'Dining', months: [26450, 24175, 28820, 25110, 14260, 27645, 6140, 11890, 29735, 26280, 17195, 34225] },
  { heading: 'homebase', name: 'Phone & internet', months: [9500, 9500, 9500, 9500, 9500, 9500, 9500, 9500, 9500, 9500, 9500, 9500] },
  { heading: 'travel', name: 'Flights', months: [0, 41860, 0, 0, 51230, 0, 128490, 38600, 0, 0, 74240, 64200] },
  { heading: 'travel', name: 'Hotels', months: [0, 61200, 0, 0, 114850, 0, 211600, 109425, 0, 0, 86800, 38000] },
  { heading: 'travel', name: 'Food on trips', months: [0, 24135, 0, 0, 48620, 0, 94215, 43180, 0, 0, 38460, 21920] },
  { heading: 'travel', name: 'Activities', months: [0, 12600, 0, 0, 31000, 0, 54825, 21250, 0, 0, 19685, 10000] },
  { heading: 'travel', name: 'Getting around', months: [0, 8840, 0, 0, 16475, 0, 26830, 12160, 0, 0, 10940, 6000] },
  { heading: 'revenue', name: 'Client work', months: [335000, 360000, 427500, 386000, 452000, 525000, 419000, 487500, 547000, 595000, 578500, 604000] },
  { heading: 'revenue', name: 'Sponsorships', months: [50000, 60000, 70000, 60000, 80000, 90000, 70000, 80000, 95000, 110000, 110000, 120000] },
  { heading: 'costOfRevenue', name: 'Contractors', months: [70000, 78000, 92000, 83000, 98000, 113000, 90000, 104000, 118000, 128500, 124500, 131000] },
  { heading: 'costOfRevenue', name: 'Hosting & APIs', months: [11240, 12315, 14820, 13575, 16260, 18890, 14935, 17480, 19625, 21340, 20710, 22065] },
  { heading: 'operating', name: 'Advertising', months: [42000, 38000, 46500, 41000, 52000, 59000, 37500, 48000, 61000, 64000, 58500, 69000] },
  { heading: 'operating', name: 'Software', months: [42820, 42820, 43160, 43160, 43675, 43675, 43675, 44195, 44195, 44650, 44650, 45235] },
  { heading: 'operating', name: 'Insurance', months: [14200, 14200, 14200, 14200, 14200, 14200, 14200, 14200, 14200, 14200, 14200, 14200] },
  { heading: 'operating', name: 'Bank fees', months: [2150, 1865, 2430, 2210, 2640, 3120, 1980, 2560, 3340, 3515, 3280, 3690] },
  { heading: 'tradingIncome', name: 'Options', months: [98050, 64425, 119875, 83640, 57210, 147560, 99835, 70820, 130490, 108275, 86730, 118685] },
  { heading: 'tradingIncome', name: 'Stocks', months: [26000, 22000, 32000, 26000, 17000, 36000, 28000, 26000, 34000, 30000, 26000, 29000] },
  { heading: 'tradingCosts', name: 'Options losses', months: [90230, 110440, 65860, 92685, 87420, 79845, 73870, 101865, 69425, 93240, 61455, 72290] },
  { heading: 'tradingCosts', name: 'Commissions & fees', months: [8400, 8800, 8400, 8700, 8400, 9300, 8600, 8600, 9200, 8900, 8400, 9000] },
];

/** THE TWO COUNTS: the days on the road, and the trades closed with those of them that won. */
const TRAVEL_DAYS = 98;
const TRADES = { closed: 87, won: 54 } as const;
/** WHAT EACH BOOK HOLDS ON THE LAST DAY, in whole cents. */
const HOLDS: Readonly<Record<SampleBook, number>> = { personal: 8426042, business: 5218356, trading: 3925904 };

// ── THE SUMS ────────────────────────────────────────────────────────────────

/** Figures by month, and what they come to over the year. */
interface Figures {
  readonly months: readonly number[];
  readonly cents: number;
}

const sumOf = (figures: readonly number[]): number => figures.reduce((sum, cents) => sum + cents, 0);
const figuresOf = (months: readonly number[]): Figures => ({ months, cents: sumOf(months) });
/** Some rows added up, month by month. */
const addedUp = (rows: readonly Figures[]): Figures => figuresOf(MONTH_WORDS.map((_, at) => sumOf(rows.map(({ months }) => months[at]))));
/** One row less another, month by month. */
const lessOf = (from: Figures, taken: Figures): Figures => figuresOf(from.months.map((cents, at) => cents - taken.months[at]));

const accountsUnder = (heading: HeadingKey): readonly { readonly name: string; readonly figures: Figures }[] =>
  ACCOUNTS.filter((account) => account.heading === heading).map(({ name, months }) => ({ name, figures: figuresOf(months) }));
const headingFigures = (heading: HeadingKey): Figures => addedUp(accountsUnder(heading).map(({ figures }) => figures));
const headingsOf = (book: SampleBook, side: 'in' | 'out'): readonly HeadingKey[] => HEADING_KEYS.filter((key) => HEADINGS[key].book === book && HEADINGS[key].side === side);
/** What a book spent, and what it made: what came in less that. */
const costsOf = (book: SampleBook): Figures => addedUp(headingsOf(book, 'out').map(headingFigures));
const netOf = (book: SampleBook): Figures => lessOf(addedUp(headingsOf(book, 'in').map(headingFigures)), costsOf(book));

// ── THE SHAPES ──────────────────────────────────────────────────────────────

/** A place in a path: to one decimal, with no nought after it. */
const placeOf = (n: number): string => String(Math.round(n * 10) / 10);
/** A straight line from each place to the next. */
const pathOf = (places: readonly { readonly x: number; readonly y: number }[]): string => places.map(({ x, y }, at) => `${at === 0 ? 'M' : 'L'}${placeOf(x)} ${placeOf(y)}`).join('');

/** How high a figure stands between the highest, at the top, and the lowest, at the foot. A line whose figures are all one has no height to give, and is refused. */
function downOf(cents: number, highest: number, lowest: number, top: number, foot: number, what: string): number {
  if (highest === lowest) throw new SampleDashboardError('no-line', `${what} is one figure all along, so no line of it can be drawn`);
  return top + ((highest - cents) * (foot - top)) / (highest - lowest);
}

/** The small line beside a number: its room; its running total from nothing, the highest at the top and the lowest at the foot; and the ground under it. */
const NUMBER_LINE = { width: 100, height: 36, top: 2, foot: 34 } as const;
function numberLineOf(months: readonly number[], what: string): { readonly line: string; readonly area: string } {
  const running = [0];
  for (const cents of months) running.push(running[running.length - 1] + cents);
  const highest = Math.max(...running);
  const lowest = Math.min(...running);
  const { width, height, top, foot } = NUMBER_LINE;
  const line = pathOf(running.map((cents, at) => ({ x: (at * width) / (running.length - 1), y: downOf(cents, highest, lowest, top, foot, what) })));
  return { line, area: `${line}L${width} ${height}L0 ${height}Z` };
}

/** The small line in a row, where the months give way: its room; the highest month at the top; at the foot the lowest when it is below nothing, and nothing when no month is. */
const TREND_LINE = { width: 82, height: 24, left: 1, right: 81, top: 3, foot: 21 } as const;
function trendOf(months: readonly number[], what: string): string {
  const { left, right, top, foot } = TREND_LINE;
  const highest = Math.max(...months);
  const lowest = Math.min(0, ...months);
  return pathOf(months.map((cents, at) => ({ x: left + (at * (right - left)) / (months.length - 1), y: downOf(cents, highest, lowest, top, foot, what) })));
}

/** The ring: its room, its round, and the hair left after each part. */
const RING = { size: 160, radius: 67, stroke: 18, round: 100, hair: 0.7 } as const;
const thousandths = (n: number): number => Math.round(n * 1000) / 1000;
/** The most parts a ring has: the largest accounts, and past them all the others as one. */
const RING_PARTS = 4;

/**
 * NET WORTH'S LINE has thirty steps to a month. Each month runs from what the last one left to what its book adds, and drifts on the
 * way: for each step the seed is multiplied and cut, the drift is the one before it pulled back with a share of the seed added, and
 * the drift the month ends on is taken off evenly over its steps, so a month ends on its books. The drift starts from nothing each
 * month; the seed goes on. One whole drift is worth each book its own figure, and each step is rounded to the cent.
 */
const LINE = { steps: 30, pull: 0.86, times: 48271, modulo: 2147483647, middle: 0.5 } as const;
const DRIFTS: Readonly<Record<SampleBook, { readonly seed: number; readonly worth: number }>> = {
  personal: { seed: 7, worth: 42000 },
  business: { seed: 21, worth: 36000 },
  trading: { seed: 33, worth: 52000 },
};

/** What a book held at every step of the year, from the day before it to its last: 361 figures in whole cents. */
function bookLineOf(book: SampleBook): readonly number[] {
  const made = netOf(book);
  const { worth } = DRIFTS[book];
  let { seed } = DRIFTS[book];
  let from = HOLDS[book] - made.cents;
  const line = [from];
  for (const month of made.months) {
    const drifts: number[] = [];
    let drift = 0;
    for (let step = 0; step < LINE.steps; step += 1) {
      seed = (seed * LINE.times) % LINE.modulo;
      drift = drift * LINE.pull + seed / LINE.modulo - LINE.middle;
      drifts.push(drift);
    }
    const ends = drifts[LINE.steps - 1];
    for (const [at, held] of drifts.entries()) {
      const part = (at + 1) / LINE.steps;
      line.push(Math.round(from + month * part + worth * (held - ends * part)));
    }
    from += month;
  }
  return line;
}

/** The chart's two rooms: the box its line stands in, which steps it draws, and which months it names. */
const PLOTS = {
  wide: { width: 614, height: 138, left: 51, right: 603, top: 14, foot: 106, every: 3, months: 1 },
  phone: { width: 310, height: 150, left: 44, right: 299, top: 14, foot: 118, every: 5, months: 2 },
} as const;
export type SamplePlotSize = keyof typeof PLOTS;
const PLOT_SIZES = Object.keys(PLOTS) as readonly SamplePlotSize[];
/** How far the marks' words end before the box, how far under it the months stand, and the last point's pale round and its dot. */
const MARK_GAP = 9;
const WORDS_DROP = 22;
const HALO = 9;
const BEAD = 5;
/** The marks' scale, as the signed-in chart's: what a step is, times a power of ten, and how many steps cover the spread of the figures. */
const STEPS = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10] as const;
const STEPS_OVER = 4;

/** The least step, in whole cents, of which four cover a spread. */
function stepOver(spread: number): number {
  for (let power = 1; ; power *= 10) {
    const step = STEPS.map((n) => n * power).find((n) => Number.isInteger(n) && n * STEPS_OVER >= spread);
    if (step !== undefined) return step;
  }
}

/** A mark's figure, in thousands with a k: the books' own words for it, its noughts cut. */
const markWords = (cents: number): string => `${functionalMoneyWords(cents / 1000).replace(/\.?0+$/, '')}k`;

// ── WHAT THE PICTURE DRAWS ──────────────────────────────────────────────────

/** Words at a place of a chart. */
export interface SampleMark {
  readonly x: string;
  readonly y: string;
  readonly words: string;
}

/** Net worth's chart in one of its two rooms: its box; the marks over the foot, and the foot; each mark's words and each month's; the ground under the line, and the line; and the last point, with its pale round and its dot. */
export interface SamplePlot {
  readonly size: SamplePlotSize;
  readonly box: string;
  readonly marks: string;
  readonly foot: string;
  readonly steps: readonly SampleMark[];
  readonly months: readonly SampleMark[];
  readonly area: string;
  readonly line: string;
  readonly last: { readonly x: string; readonly y: string; readonly halo: number; readonly bead: number };
}

/** One of the four places over the chart: a number, or the place that waits for a book. */
export type SamplePlace =
  | {
    readonly kind: 'number';
    readonly key: SampleNumberKey;
    readonly name: string;
    readonly value: string;
    /** What stands under it: a figure that leads the words, none for Travel; whether it is said in green; and the words. */
    readonly under: { readonly figure: string | null; readonly up: boolean; readonly words: string };
    readonly box: string;
    readonly area: string;
    readonly line: string;
    /** A book's number that was added, which comes in; Personal's and Travel's were there from the start. */
    readonly comes: boolean;
  }
  | { readonly kind: 'empty'; readonly book: SampleBook; readonly name: string };

/** A part of the ring: its name, its figure, its share, and its arc: how long, and where it opens, as the stroke is told. */
export interface SampleRingPart {
  readonly name: string;
  readonly amount: string;
  readonly share: string;
  readonly dash: string;
  readonly offset: string;
}

/** A row of the statement: a heading, shut or open; an account under an open one; the total of two headings of costs; or the last row. */
export interface SampleRow {
  readonly kind: 'heading' | 'open' | 'account' | 'sum' | 'net';
  readonly name: string;
  /** Each month: its words, and whether it is below nothing. */
  readonly months: readonly { readonly words: string; readonly below: boolean }[];
  readonly trend: string;
  readonly total: { readonly words: string; readonly below: boolean };
}

/**
 * Everything the picture draws, for one plan with one of its books in view. What changes with a press carries a key: net worth the
 * plan's, as one word, and the ring and the statement the book's in view.
 */
export interface SampleDashboard {
  readonly name: string;
  readonly menu: { readonly group: string; readonly tools: readonly { readonly key: SampleToolKey; readonly name: string }[]; readonly find: string; readonly who: string; readonly initial: string };
  readonly line: string;
  readonly dates: string;
  readonly places: readonly SamplePlace[];
  readonly worth: {
    readonly key: string;
    readonly name: string;
    readonly spans: readonly { readonly words: string; readonly on: boolean }[];
    readonly total: string;
    readonly change: string;
    readonly label: string;
    readonly plots: readonly SamplePlot[];
  };
  readonly ring: {
    readonly key: SampleBook;
    readonly title: string;
    readonly pick: string;
    readonly box: string;
    readonly middle: number;
    readonly radius: number;
    readonly stroke: number;
    readonly round: number;
    readonly turn: string;
    readonly total: { readonly words: string; readonly amount: string };
    readonly parts: readonly SampleRingPart[];
  };
  readonly report: {
    readonly key: SampleBook;
    readonly title: string;
    readonly kinds: readonly { readonly words: string; readonly on: boolean }[];
    readonly pick: string;
    readonly books: readonly { readonly book: SampleBook; readonly name: string; readonly added: boolean; readonly on: boolean }[];
    readonly name: string;
    readonly heads: { readonly account: string; readonly months: readonly string[]; readonly trend: string; readonly total: string };
    readonly trendBox: string;
    readonly rows: readonly SampleRow[];
  };
}

/** A part of a whole, to the nearest whole share of a hundred. */
const shareOf = (part: number, of: number): string => `${Math.round((part * 100) / of)}%`;
/** A change as a share of where it began, to one decimal. */
function changeShare(change: number, from: number): string {
  const tenths = Math.round((Math.abs(change) * 1000) / from);
  const words = `${Math.floor(tenths / 10)}.${tenths % 10}%`;
  return change < 0 && tenths > 0 ? `-${words}` : words;
}

const boxOf = (width: number, height: number): string => `0 0 ${width} ${height}`;

function numberOf(key: SampleNumberKey, figures: Figures, value: string, under: { readonly figure: string | null; readonly up: boolean; readonly words: string }, comes: boolean): SamplePlace {
  return { kind: 'number', key, name: NUMBER_WORDS[key], value, under, box: boxOf(NUMBER_LINE.width, NUMBER_LINE.height), ...numberLineOf(figures.months, NUMBER_WORDS[key]), comes };
}

/** The four places, in their order: Personal's number, Business's or the place that waits for it, Trading's or its place, and Travel's, which comes with Personal. */
function placesOf(plan: readonly SampleBook[]): readonly SamplePlace[] {
  const empty = (book: SampleBook): SamplePlace => ({ kind: 'empty', book, name: BOOK_WORDS[book] });
  const savings = netOf('personal');
  const profit = netOf('business');
  const trading = netOf('trading');
  const travel = headingFigures('travel');
  const moneyIn = (book: SampleBook): number => addedUp(headingsOf(book, 'in').map(headingFigures)).cents;
  const tradingWords = functionalMoneyWords(trading.cents);
  return [
    numberOf('personal', savings, functionalMoneyWords(savings.cents), { figure: shareOf(savings.cents, moneyIn('personal')), up: savings.cents > 0, words: SAVED_WORDS }, false),
    plan.includes('business')
      ? numberOf('business', profit, functionalMoneyWords(profit.cents), { figure: shareOf(profit.cents, moneyIn('business')), up: profit.cents > 0, words: MARGIN_WORDS }, true)
      : empty('business'),
    plan.includes('trading')
      ? numberOf('trading', trading, trading.cents > 0 ? `+${tradingWords}` : tradingWords, { figure: shareOf(TRADES.won, TRADES.closed), up: false, words: winRateWords(TRADES.closed) }, true)
      : empty('trading'),
    numberOf('travel', travel, functionalMoneyWords(travel.cents), { figure: null, up: false, words: costADayWords(Math.round(travel.cents / TRAVEL_DAYS)) }, false),
  ];
}

/** Net worth's chart in one room, from the plan's line. */
function plotOf(size: SamplePlotSize, line: readonly number[], scale: { readonly step: number; readonly over: number; readonly under: number }): SamplePlot {
  const { width, height, left, right, top, foot, every, months } = PLOTS[size];
  const { step, over, under } = scale;
  const highest = over * step;
  const lowest = under * step;
  const down = (cents: number): number => downOf(cents, highest, lowest, top, foot, NET_WORTH_WORDS);
  const drawn = line.filter((_, at) => at % every === 0);
  const places = drawn.map((cents, at) => ({ x: left + (at * (right - left)) / (drawn.length - 1), y: down(cents) }));
  const marks = Array.from({ length: over - under + 1 }, (_, at) => (over - at) * step);
  const path = pathOf(places);
  const last = places[places.length - 1];
  const month = (right - left) / MONTH_WORDS.length;
  return {
    size,
    box: boxOf(width, height),
    marks: marks.slice(0, -1).map((cents) => `M${left} ${placeOf(down(cents))}H${right}`).join(''),
    foot: `M${left} ${foot}H${right}`,
    steps: marks.map((cents) => ({ x: placeOf(left - MARK_GAP), y: placeOf(down(cents)), words: markWords(cents) })),
    months: MONTH_WORDS.flatMap((words, at) => (at % months === 0 ? [{ x: placeOf(left + (at + 0.5) * month), y: placeOf(foot + WORDS_DROP), words }] : [])),
    area: `${path}L${right} ${foot}L${left} ${foot}Z`,
    line: path,
    last: { x: placeOf(last.x), y: placeOf(last.y), halo: HALO, bead: BEAD },
  };
}

/** Net worth: what the plan's books hold together; what it rose by, which is what those books made; its share of where it began; and its line in both rooms. */
function worthOf(plan: readonly SampleBook[]): SampleDashboard['worth'] {
  const lines = plan.map(bookLineOf);
  const line = lines[0].map((_, at) => sumOf(lines.map((held) => held[at])));
  const first = line[0];
  const last = line[line.length - 1];
  const highest = Math.max(...line);
  const lowest = Math.min(...line);
  const step = stepOver(highest - lowest);
  const scale = { step, over: Math.ceil(highest / step), under: Math.floor(lowest / step) };
  return {
    key: plan.join(' '),
    name: NET_WORTH_WORDS,
    spans: SPAN_WORDS.map((words, at) => ({ words, on: at === SPAN_WORDS.length - 1 })),
    total: functionalMoneyWords(last),
    change: `${functionalMoneyWords(last - first)} (${changeShare(last - first, first)})`,
    label: SAMPLE_CHART_WORDS,
    plots: PLOT_SIZES.map((size) => plotOf(size, line, scale)),
  };
}

/** The ring of the book in view: its accounts of costs, the largest first; four parts at most, the last of them all the others as one. */
function ringOf(view: SampleBook): SampleDashboard['ring'] {
  const accounts = headingsOf(view, 'out').flatMap(accountsUnder).map(({ name, figures }) => ({ name, cents: figures.cents })).sort((a, b) => b.cents - a.cents);
  const parts = accounts.length > RING_PARTS
    ? [...accounts.slice(0, RING_PARTS - 1), { name: OTHER_PART_WORDS, cents: sumOf(accounts.slice(RING_PARTS - 1).map(({ cents }) => cents)) }]
    : accounts;
  const all = sumOf(parts.map(({ cents }) => cents));
  let before = 0;
  const { size, radius, stroke, round, hair } = RING;
  return {
    key: view,
    title: view === 'trading' ? TRADING_SPENDING_TITLE : SPENDING_TITLE,
    pick: BOOK_WORDS[view],
    box: boxOf(size, size),
    middle: size / 2,
    radius,
    stroke,
    round,
    turn: `rotate(-90 ${size / 2} ${size / 2})`,
    total: { words: TOTAL_WORD, amount: functionalMoneyWords(all) },
    parts: parts.map(({ name, cents }) => {
      const opens = (before * round) / all;
      const share = (cents * round) / all;
      before += cents;
      return { name, amount: functionalMoneyWords(cents), share: shareOf(cents, all), dash: `${thousandths(share - hair)} ${round}`, offset: String(thousandths(-opens) + 0) };
    }),
  };
}

/** The income statement of the book in view: a row for each heading; under an open one its accounts; Total expenses where it has two headings of costs; and its last row. */
function rowsOf(view: SampleBook): readonly SampleRow[] {
  const rowOf = (kind: SampleRow['kind'], name: string, { months, cents }: Figures): SampleRow => ({
    kind,
    name,
    months: months.map((month) => ({ words: functionalMoneyWords(month), below: month < 0 })),
    trend: trendOf(months, name),
    total: { words: functionalMoneyWords(cents), below: cents < 0 },
  });
  const under = (key: HeadingKey): readonly SampleRow[] => {
    const { name, open } = HEADINGS[key];
    return open
      ? [rowOf('open', name, headingFigures(key)), ...accountsUnder(key).map((account) => rowOf('account', account.name, account.figures))]
      : [rowOf('heading', name, headingFigures(key))];
  };
  const costs = headingsOf(view, 'out');
  return [
    ...headingsOf(view, 'in').flatMap(under),
    ...costs.flatMap(under),
    ...(costs.length > 1 ? [rowOf('sum', TOTAL_EXPENSES_WORDS, costsOf(view))] : []),
    rowOf('net', NET_WORDS[view], netOf(view)),
  ];
}

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

/** The year before a day's own. A day that is no day of the calendar is refused. */
function yearBefore(day: string): number {
  const read = typeof day === 'string' ? ISO_DAY.exec(day) : null;
  const year = read === null ? 0 : Number(read[1]);
  const month = read === null ? 0 : Number(read[2]);
  const date = read === null ? 0 : Number(read[3]);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  if (read === null || year < 2 || month < 1 || month > 12 || date < 1 || date > MONTH_DAYS[month - 1] + (month === 2 && leap ? 1 : 0)) {
    throw new SampleDashboardError('no-day', `${JSON.stringify(day)} is no day (YYYY-MM-DD), and the sample's year is the one before its day's`);
  }
  return year - 1;
}

/** The plan must hold Personal first, and then Business and Trading in that order, each once at most. */
function planOf(plan: readonly SampleBook[]): readonly SampleBook[] {
  const inOrder = SAMPLE_BOOKS.filter((book) => plan.includes(book));
  if (plan[0] !== SAMPLE_BOOKS[0] || plan.length !== inOrder.length || plan.some((book, at) => book !== inOrder[at])) {
    throw new SampleDashboardError('plan-out-of-order', `the plan [${plan.join(', ')}] is out of order: ${SAMPLE_BOOKS[0]} first, then any of ${SAMPLE_BOOKS.slice(1).join(' and ')} in that order, each once`);
  }
  return inOrder;
}

/**
 * THE PICTURE: the Dashboard of the sample account for a plan, with one of its books in view, over the year before the day handed.
 * Refused by name: a plan out of order, a book in view that is not in the plan, and a day that is none.
 */
export function sampleDashboard(plan: readonly SampleBook[], view: SampleBook, day: string): SampleDashboard {
  const books = planOf(plan);
  if (!books.includes(view)) throw new SampleDashboardError('not-in-plan', `${view} is in view and is not in the plan [${books.join(', ')}]`);
  const year = String(yearBefore(day)).padStart(4, '0');
  return {
    name: HOME_NAME,
    menu: { group: SHORTCUTS_WORDS, tools: SHORTCUT_TOOLS, find: FIND_TOOL_WORDS, who: SAMPLE_ACCOUNT_WORDS, initial: SAMPLE_ACCOUNT_WORDS.charAt(0) },
    line: listWords([SAMPLE_ACCOUNT_WORDS, FUNCTIONAL_CURRENCY]),
    dates: stayWords({ start: `${year}-01-01`, end: `${year}-12-31` }),
    places: placesOf(books),
    worth: worthOf(books),
    ring: ringOf(view),
    report: {
      key: view,
      title: REPORT_TITLE,
      kinds: STATEMENT_WORDS.map((words, at) => ({ words, on: at === 0 })),
      pick: BOOK_PICK_WORDS,
      books: SAMPLE_BOOKS.map((book) => ({ book, name: BOOK_WORDS[book], added: books.includes(book), on: book === view })),
      name: STATEMENT_WORDS[0],
      heads: { account: ACCOUNT_HEAD_WORDS, months: MONTH_WORDS, trend: TREND_HEAD_WORDS, total: TOTAL_WORD },
      trendBox: boxOf(TREND_LINE.width, TREND_LINE.height),
      rows: rowsOf(view),
    },
  };
}
