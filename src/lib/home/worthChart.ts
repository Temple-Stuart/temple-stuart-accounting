/**
 * worthChart — NET WORTH, DAY BY DAY, PURE (DASH-06, 2026-12-31): the chart at the top of /home, worked whole — its days, what is
 * picked of them, and where every mark, point and word of it stands. src/components/home/WorthChart.tsx draws it and works
 * nothing; src/lib/home/homeTop.ts draws the numbers' small lines with the one line below (linePathOf).
 *
 * THE DAYS (worthDaysOf) are the balance sheets' own. The first is the balance sheets' first column — the books through the day
 * before the dates open (balanceSheetCard.ts balanceSheetDaysOf) — and each day after it is the day before with what every
 * account moved by that day added on (GET /api/balance-sheet/days), through the second column's day. A day no account moved on is
 * the day before it. Net worth is what is owned less what is owed; Total assets what is owned; Cash on hand the asset accounts a
 * bank account of the type depository is tied to, each once, however many bank accounts are tied to it. A tie that was refused,
 * and one to a row that is no asset, is none; with none at all there is no cash to say, on any day — null, never 0 and never
 * every asset.
 *
 * THE TIE. Every account the days carry, and every one the second balance sheet holds, must come to one figure on both: the days
 * are read by their own query, and a chart that ended on another figure than the balance sheet under it would be a second truth.
 * One that does not refuses the chart in words that name it (daysTieWords) — no line is drawn. An account is a book, a side and a
 * code; one no line is on is the sum of no lines. A move names no account, so one only the moves know is said by its code alone.
 *
 * WHAT IS SHOWN (worthViewOf): a measure over every day, or over the last of them (WORTH_WINDOWS), always with the day before
 * those shown — the figure the change is from. A share is of something: of nothing, or of a figure below nothing, there is none.
 *
 * A CHART FOR EACH PAGE (WORTH_SCOPES, DASH-09, 2027-01-02). The Dashboard's counts every book. A book's page has its own (bookDaysOf),
 * the same working over the lines it counts: Business and Trading each their own books', what they own less what they owe; Personal every
 * book's, since its balance sheet holds your business and trading books as lines and the chart ends on it. Cash is the page's own book's:
 * the accounts its linked bank accounts are tied to, or, for Trading, the cash account every closed trade is posted on, which no bank
 * account is tied to — with no line on it there is nothing in it, which is a figure. THE TIE IS HELD OVER THE LINES COUNTED: a book that
 * does not come to its balance sheet refuses the charts that count it, and no other. A page whose chart counts the books of its own kind has
 * none when there is no such book: null. Personal's counts every book, so it stands whatever books there are.
 *
 * THE PLOT (worthPlotOf) is worked for the room it is drawn in, in that room's own pixels: marks on whole steps, a line through
 * every point that never passes one, words under it by month or by day. One figure on every day holds no spread to choose a step
 * by; the step is then the one of which four cover the figure itself, a dollar for nothing at all.
 *
 * THIS FILE IS PURE: no database, no network, no clock, no environment, no React. Every figure is integer cents, worded by the
 * books' one formatter (functionalCurrency.ts); every refusal is a WorthChartError with its code.
 */
import { FUNCTIONAL_CURRENCY, functionalMoneyWords } from '@/lib/books/functionalCurrency';
import { parseBudgetCode } from '@/lib/budget/days';
import type { IsoDay } from '@/lib/budget/report';
import { shiftDay } from '@/lib/budget/reportView';
import { NET_WORTH_WORDS, type BalanceSheetDay, type BalanceSheetDays, type BalanceSheetRead } from '@/lib/home/balanceSheetCard';
import type { HomeBook } from '@/lib/home/dashboardPages';
import { homeSpanWords } from '@/lib/home/homeBanner';
import { TRADING_CASH_CODE } from '@/lib/home/homeStatements';
import { MONTH_NAMES, NOTE_JOIN } from '@/lib/home/monthCards';
import { BOOK_WORDS, bookWordOf, type BookWord } from '@/lib/operations/ledger';

export type WorthChartErrorCode = 'no-day' | 'bad-span' | 'no-book' | 'not-tied' | 'not-cents' | 'no-measure';

/** Dates with no books day or a day that is none, moves of another span or of a book the balance sheets do not hold, an account that reads two figures, or a sum past whole cents: refused by name. DASH-09 (2027-01-02): and a measure a page's chart does not offer. */
export class WorthChartError extends Error {
  readonly code: WorthChartErrorCode;
  constructor(code: WorthChartErrorCode, message: string) {
    super(`WORTH CHART: ${message}`);
    this.name = 'WorthChartError';
    this.code = code;
  }
}

// ── THE READ ────────────────────────────────────────────────────────────────

/** What one account moved by on one day, as the route answers it: signed as the balance sheet signs the account's line, in integer cents. */
export interface BalanceMove {
  readonly day: IsoDay;
  readonly book_id: string;
  readonly code: string;
  readonly side: 'asset' | 'liability';
  readonly cents: number;
}

/** The moves of a span (balanceSheetReads.ts's checked answer is one): in day order, every day of theirs inside the span. */
export interface BalanceMovesRead {
  readonly from: IsoDay;
  readonly through: IsoDay;
  readonly moves: readonly BalanceMove[];
}

// ── THE WORDS ───────────────────────────────────────────────────────────────

/** What the chart can be of, in its list's order. */
export const WORTH_KEYS = ['worth', 'cash', 'assets'] as const;
export type WorthKey = (typeof WORTH_KEYS)[number];
/** Each measure's name, and how it is worked. */
export const WORTH_MEASURES: Readonly<Record<WorthKey, { readonly name: string; readonly rule: string }>> = {
  worth: { name: NET_WORTH_WORDS, rule: 'Everything you own less everything you owe, across all of your books, at the end of each day. The change is from the day before these dates.' },
  cash: { name: 'Cash on hand', rule: 'What your books hold in the accounts your linked bank accounts are tied to, at the end of each day. The change is from the day before these dates.' },
  assets: { name: 'Total assets', rule: 'Everything you own, across all of your books, at the end of each day. The change is from the day before these dates.' },
};
/** In place of the chart of cash, when no bank account is tied to a row of the books. */
export const NO_LINKED_CASH_WORDS = 'No bank account is linked to your books';
/** The round button beside the measure's name, for a screen reader: it opens the measure's rule. */
export const WORTH_RULE_WORDS = 'How this is worked out';
/** Which way the change went, for a screen reader: its arrow's name. */
export const WENT_UP_WORDS = 'up';
export const WENT_DOWN_WORDS = 'down';

/** The windows a reader can pick, each the last of the days by its count. */
export const WORTH_WINDOWS = [
  { key: '1m', words: '1M', days: 30 },
  { key: '3m', words: '3M', days: 91 },
  { key: '6m', words: '6M', days: 183 },
] as const;
/** A window, or every day. */
export type WorthWindowKey = (typeof WORTH_WINDOWS)[number]['key'] | 'all';
export const ALL_DAYS_WORDS = 'All';
/** Every day, when the dates are this year. */
export const YEAR_TO_DATE_WORDS = 'YTD';

// ── A CHART FOR EACH PAGE (DASH-09, 2027-01-02) ─────────────────────────────

/** Whose chart it is: the Dashboard's, or the page's of one book. */
export type WorthOwner = 'dashboard' | HomeBook;
/** A book's page, as the word the books say its kind by. */
export const BOOK_WORD_OF: Readonly<Record<HomeBook, BookWord>> = { personal: BOOK_WORDS.personal, business: BOOK_WORDS.sole_prop, trading: BOOK_WORDS.trading };

/** One measure a chart offers: its key among the days' figures, its name, and how it is worked. */
export interface WorthMeasure {
  readonly key: WorthKey;
  readonly name: string;
  readonly rule: string;
}

/**
 * What a chart counts: `worth`, the books whose accounts are owned and owed — those of one word, or every book, null; `cash`, the books whose
 * cash it is, said the same way; `cashIs`, what cash is there — the asset rows linked bank accounts are tied to, or a Trading book's own cash
 * account; `measures`, what it offers, in their order; and `noCash`, the words in place of cash when no bank account is tied — null where
 * cash stands on none.
 */
export interface WorthScope {
  readonly worth: BookWord | null;
  readonly cash: BookWord | null;
  readonly cashIs: 'linked' | 'trading cash';
  readonly measures: readonly WorthMeasure[];
  readonly noCash: string | null;
}

/** What a book's chart of cash is named, and what it says with no bank account tied. */
const CASH_BALANCE_WORDS = 'Cash balance';
export const NO_BANK_LINKED_WORDS = 'No bank account linked';
/** After each rule of a book's chart, as the Dashboard's three end already. */
const CHANGE_FROM_WORDS = 'The change is from the day before these dates.';
/** A book's two measures: what it is worth, then its cash. */
const bookMeasures = (worth: string, worthRule: string, cashRule: string): readonly WorthMeasure[] => [
  { key: 'worth', name: worth, rule: `${worthRule} ${CHANGE_FROM_WORDS}` },
  { key: 'cash', name: CASH_BALANCE_WORDS, rule: `${cashRule} ${CHANGE_FROM_WORDS}` },
];

export const WORTH_SCOPES: Readonly<Record<WorthOwner, WorthScope>> = {
  dashboard: { worth: null, cash: null, cashIs: 'linked', measures: WORTH_KEYS.map((key) => ({ key, ...WORTH_MEASURES[key] })), noCash: NO_LINKED_CASH_WORDS },
  // Personal's worth is every book's: its balance sheet holds your business and trading books as lines, and the chart ends on it.
  personal: {
    worth: null,
    cash: BOOK_WORD_OF.personal,
    cashIs: 'linked',
    measures: bookMeasures(NET_WORTH_WORDS, 'Everything you own less everything you owe, your business and trading books with it, at the end of each day.', 'What your Personal book holds in the accounts your linked bank accounts are tied to, at the end of each day.'),
    noCash: NO_BANK_LINKED_WORDS,
  },
  business: {
    worth: BOOK_WORD_OF.business,
    cash: BOOK_WORD_OF.business,
    cashIs: 'linked',
    measures: bookMeasures('Business equity', 'What your business books own less what they owe, at the end of each day.', 'What your business books hold in the accounts your linked bank accounts are tied to, at the end of each day.'),
    noCash: NO_BANK_LINKED_WORDS,
  },
  // No bank account is tied to a Trading book's cash account: with no line on it there is nothing in it, and that is said as a figure.
  trading: {
    worth: BOOK_WORD_OF.trading,
    cash: BOOK_WORD_OF.trading,
    cashIs: 'trading cash',
    measures: bookMeasures('Trading equity', 'What your trading books own less what they owe, at the end of each day.', 'What your Trading Cash account holds, where each closed trade is posted, at the end of each day.'),
    noCash: null,
  },
};

/** A chart's measure by its key — one its page does not offer is refused by name. */
export function worthMeasureOf(owner: WorthOwner, key: WorthKey): WorthMeasure {
  const measure = WORTH_SCOPES[owner].measures.find((one) => one.key === key);
  if (measure === undefined) throw new WorthChartError('no-measure', `the chart of ${owner} offers no ${key}`);
  return measure;
}

/** The tie of an account's last day to the balance sheet of the same day, broken — typed once here: the account, the day, and what each of the two reads says, each figure by the books' formatter. */
export const daysTieWords = (account: string, day: string, carried: string, sheet: string): string =>
  `${account}: day by day it reads ${carried} through ${day}; the balance sheet through ${day} reads ${sheet}. The two reads of your books disagree — reload the page.`;

// ── THE DAYS ────────────────────────────────────────────────────────────────

/** The books at the end of one day: what is owned less what is owed, the cash among it — null when no bank account is tied — and what is owned. */
export interface WorthDay {
  readonly day: IsoDay;
  readonly worth: number;
  readonly cash: number | null;
  readonly assets: number;
}

/** A figure of one account — a balance sheet's line, or a move: its key says which account; its name is null on a move, which carries none. DASH-09 (2027-01-02): and the book it is of. */
interface AccountLine {
  readonly key: string;
  readonly book: string;
  readonly side: BalanceMove['side'];
  readonly code: string;
  readonly name: string | null;
  readonly cents: number;
}

/** A sum, held to whole cents. */
function whole(cents: number, what: string): number {
  if (!Number.isSafeInteger(cents)) throw new WorthChartError('not-cents', `${what} comes to ${String(cents)}, which is not a whole number of cents`);
  return cents;
}

const accountKeyOf = (book: string, side: BalanceMove['side'], code: string): string => `${book}\u0000${side}\u0000${code}`;

/** Whether a book is of a word — every book is, when none is named. */
const isOf = (word: BookWord | null, type: string): boolean => word === null || bookWordOf(type) === word;

/** Every asset and liability line of one day's balance sheets. DASH-09 (2027-01-02): of the books of one word, when one is named. */
const sheetLinesOf = (sheet: BalanceSheetDay, word: BookWord | null): AccountLine[] => sheet.books.filter((book) => isOf(word, book.type)).flatMap((book) =>
  ([['asset', book.assets], ['liability', book.liabilities]] as const).flatMap(([side, lines]) =>
    lines.map((line): AccountLine => ({ key: accountKeyOf(book.id, side, line.code), book: book.id, side, code: line.code, name: line.name, cents: line.cents }))));

/** The ids of a day's books of one word — null when none is named, which is every book. */
const bookIdsOf = (sheet: BalanceSheetDay, word: BookWord | null): ReadonlySet<string> | null =>
  (word === null ? null : new Set(sheet.books.filter((book) => isOf(word, book.type)).map((book) => book.id)));
const among = (books: ReadonlySet<string> | null, book: string): boolean => books === null || books.has(book);

/** Some lines added up — none add to nothing. */
const sumOf = (lines: readonly AccountLine[], what: string): number => whole(lines.reduce((sum, line) => sum + line.cents, 0), what);

/** The day's balance sheets, held by the read — or refused. */
function sheetOf(sheets: BalanceSheetRead, day: IsoDay): BalanceSheetDay {
  const sheet = sheets.days.find((held) => held.day === day);
  if (sheet === undefined) throw new WorthChartError('no-day', `the balance sheets hold no ${day}`);
  return sheet;
}

/** The accounts that are cash: each asset row a depository bank account is tied to, once. DASH-09 (2027-01-02): in `books` alone, when some are named. */
function cashKeysOf(sheets: BalanceSheetRead, books: ReadonlySet<string> | null): ReadonlySet<string> {
  const keys = new Set<string>();
  for (const { type, tie } of sheets.bank) {
    if (type !== 'depository' || 'refused' in tie || !among(books, tie.book_id)) continue;
    // A row's type is read as the statements read it (statements.ts): trimmed, in lower case.
    if (tie.type.trim().toLowerCase() === 'asset') keys.add(accountKeyOf(tie.book_id, 'asset', tie.code));
  }
  return keys;
}

/** Whether a code is a Trading book's own cash account, read as every saved code is (days.ts parseBudgetCode). */
function isTradingCash(code: string): boolean {
  const read = parseBudgetCode(code, 'trading');
  return read.ok && read.code === TRADING_CASH_CODE;
}

/** THE TIE: every account of either — the days carried forward, or the balance sheet they end on — comes to one figure on both, or the first that does not is named. */
function holdTie(carried: readonly AccountLine[], sheet: readonly AccountLine[], day: string): void {
  const apart = new Map<string, number>();
  const add = (key: string, cents: number): void => {
    const held = apart.get(key);
    apart.set(key, held === undefined ? cents : held + cents);
  };
  for (const line of carried) add(line.key, line.cents);
  for (const line of sheet) add(line.key, -line.cents);
  const broken = [...apart].find(([, cents]) => cents !== 0);
  if (broken === undefined) return;
  const of = (lines: readonly AccountLine[]): AccountLine[] => lines.filter((line) => line.key === broken[0]);
  const lines = [...of(sheet), ...of(carried)];
  const { code } = lines[0];
  const named = lines.find((line) => line.name !== null);
  const account = named === undefined ? code : `${code} (${named.name})`;
  throw new WorthChartError('not-tied', daysTieWords(account, day, functionalMoneyWords(sumOf(of(carried), account)), functionalMoneyWords(sumOf(of(sheet), account))));
}

/**
 * THE DAYS of the dates, the day before them first: the balance sheets' first column carried forward by the moves to their
 * second. Refused by name: dates that hold no books day, or a day the balance sheets do not hold; moves of another span than the
 * day after the first column's through the second's; a move in a book the balance sheets do not hold; and the tie.
 * DASH-09 (2027-01-02): over the lines a scope counts, and the tie over those — worthDaysOf's own working until then, and what it answers is what it was.
 */
function daysOver(scope: WorthScope, read: BalanceMovesRead, sheets: BalanceSheetRead, days: BalanceSheetDays): readonly WorthDay[] {
  const { first, second } = days;
  if (first === null) throw new WorthChartError('no-day', 'these dates hold no day of your books');
  const opening = sheetOf(sheets, first.through);
  const closing = sheetOf(sheets, second.through);
  const opens = shiftDay(first.through, 1);
  if (read.from !== opens || read.through !== second.through) throw new WorthChartError('bad-span', `the days came for ${read.from} → ${read.through}, not the ${opens} → ${second.through} between the two balance sheets`);
  const stray = read.moves.find((move) => !closing.books.some((book) => book.id === move.book_id));
  if (stray !== undefined) throw new WorthChartError('no-book', `the days hold ${stray.code} of the book ${JSON.stringify(stray.book_id)}, which the balance sheets do not hold`);

  const counted = bookIdsOf(closing, scope.worth);
  const movedOn = new Map<IsoDay, AccountLine[]>();
  for (const { day, book_id, code, side, cents } of read.moves) {
    if (!among(counted, book_id)) continue;
    const line: AccountLine = { key: accountKeyOf(book_id, side, code), book: book_id, side, code, name: null, cents };
    const lines = movedOn.get(day);
    if (lines === undefined) movedOn.set(day, [line]);
    else lines.push(line);
  }

  // What is cash: the rows linked bank accounts are tied to — with none tied there is no cash to say — or a Trading book's own cash account, which stands on no tie.
  const cashBooks = bookIdsOf(closing, scope.cash);
  const cashKeys = scope.cashIs === 'linked' ? cashKeysOf(sheets, cashBooks) : null;
  const isCash = (line: AccountLine): boolean => (cashKeys === null ? line.side === 'asset' && among(cashBooks, line.book) && isTradingCash(line.code) : cashKeys.has(line.key));
  const noCash = cashKeys !== null && cashKeys.size === 0;
  const carried: AccountLine[] = [];
  const closed: WorthDay[] = [];
  let owned = 0;
  let owed = 0;
  let cash = 0;
  /** A day's lines added on, and the books at its end. */
  const close = (day: IsoDay, lines: readonly AccountLine[]): void => {
    carried.push(...lines);
    owned = whole(owned + sumOf(lines.filter((line) => line.side === 'asset'), `what is owned on ${day}`), `what is owned on ${day}`);
    owed = whole(owed + sumOf(lines.filter((line) => line.side === 'liability'), `what is owed on ${day}`), `what is owed on ${day}`);
    cash = whole(cash + sumOf(lines.filter(isCash), `the cash on ${day}`), `the cash on ${day}`);
    closed.push({ day, worth: whole(owned - owed, `the net worth on ${day}`), cash: noCash ? null : cash, assets: owned });
  };
  close(first.through, sheetLinesOf(opening, scope.worth));
  for (let day = opens; day <= second.through; day = shiftDay(day, 1)) {
    const lines = movedOn.get(day);
    close(day, lines === undefined ? [] : lines);
  }
  holdTie(carried, sheetLinesOf(closing, scope.worth), second.dayWords);
  return closed;
}

/** THE DASHBOARD'S DAYS: every book's. */
export function worthDaysOf(read: BalanceMovesRead, sheets: BalanceSheetRead, days: BalanceSheetDays): readonly WorthDay[] {
  return daysOver(WORTH_SCOPES.dashboard, read, sheets, days);
}

/** A BOOK'S PAGE'S DAYS (DASH-09, 2027-01-02): what its scope counts — null when it counts the books of one kind, and the balance sheets hold no book of it. */
export function bookDaysOf(book: HomeBook, read: BalanceMovesRead, sheets: BalanceSheetRead, days: BalanceSheetDays): readonly WorthDay[] | null {
  const scope = WORTH_SCOPES[book];
  const { worth } = scope;
  const held = worth === null || sheetOf(sheets, days.second.through).books.some(({ type }) => isOf(worth, type));
  return held ? daysOver(scope, read, sheets, days) : null;
}

// ── WHAT IS SHOWN ───────────────────────────────────────────────────────────

/** One day's figure of one measure. */
export interface WorthPoint {
  readonly day: IsoDay;
  readonly cents: number;
}

/** A measure over the days shown: its points, the day before them first; its last figure in words; and what it changed by from the first — its cents, its words and its share of the first, null when there is none. */
export interface WorthView {
  readonly points: readonly WorthPoint[];
  readonly end: string;
  readonly change: { readonly cents: number; readonly text: string; readonly share: string | null };
}

/** A part of a whole, to one decimal, its minus the books' own — null when the whole is nothing, or below it. */
export function shareWords(part: number, of: number): string | null {
  if (of <= 0) return null;
  const tenths = Math.round((Math.abs(part) * 1000) / of);
  const words = `${Math.floor(tenths / 10)}.${tenths % 10}%`;
  return part < 0 && tenths > 0 ? `-${words}` : words;
}

/**
 * The windows offered over some days: each that is shorter than the dates by more than a day — a calendar month is offered no
 * window of a month — then every day, said YEAR_TO_DATE_WORDS when the dates are this year. When only that is left there is
 * nothing to choose, and none is offered.
 */
export function worthWindowsOf(days: readonly WorthDay[], thisYear: boolean): readonly { readonly key: WorthWindowKey; readonly words: string }[] {
  const dates = days.length - 1; // the first is the day before them
  const shorter = WORTH_WINDOWS.filter((window) => dates - window.days > 1);
  if (shorter.length === 0) return [];
  return [...shorter.map(({ key, words }) => ({ key, words })), { key: 'all', words: thisYear ? YEAR_TO_DATE_WORDS : ALL_DAYS_WORDS }];
}

/** A measure over a window of the days, or over all of them — null when it has no figure (cash with no account tied). */
export function worthViewOf(days: readonly WorthDay[], measure: WorthKey, window: WorthWindowKey): WorthView | null {
  const length = WORTH_WINDOWS.find(({ key }) => key === window);
  const shown = length === undefined ? days : days.slice(-(length.days + 1)); // the day before them with them
  const points: WorthPoint[] = [];
  for (const { day, [measure]: cents } of shown) {
    if (cents === null) return null;
    points.push({ day, cents });
  }
  if (points.length === 0) throw new WorthChartError('no-day', 'the chart was asked for with no day');
  const first = points[0].cents;
  const last = points[points.length - 1].cents;
  const change = whole(last - first, 'the change');
  return { points, end: functionalMoneyWords(last), change: { cents: change, text: functionalMoneyWords(change), share: shareWords(change, first) } };
}

/** The days a view shows, the day before them left out, and the books' currency — under the measure's rule. */
export const shownDaysWords = ({ points }: WorthView): string =>
  [homeSpanWords({ from: points[1].day, to: points[points.length - 1].day }), FUNCTIONAL_CURRENCY].join(NOTE_JOIN);

/** A month's three letters, from a day of it. */
function monthWordsOf(day: IsoDay): string {
  const name = MONTH_NAMES[Number(day.slice(5, 7)) - 1];
  if (name === undefined) throw new WorthChartError('no-day', `${JSON.stringify(day)} names no month`);
  return name.slice(0, 3);
}

/** A day as the chart says it: Mar 5 — or, with its year, Mar 5, 2027. */
export function chartDayWords(day: IsoDay, year: boolean): string {
  const words = `${monthWordsOf(day)} ${Number(day.slice(8, 10))}`;
  return year ? `${words}, ${day.slice(0, 4)}` : words;
}

/** A point as a screen reader hears it: its day, with its year, and its figure. */
export const pointWords = ({ day, cents }: WorthPoint): string => `${chartDayWords(day, true)}: ${functionalMoneyWords(cents)}`;

// ── THE PLOT ────────────────────────────────────────────────────────────────

/** A place in the room, in its pixels: across, and down from its top. */
export interface PlotPoint {
  readonly x: number;
  readonly y: number;
}

/** Everything a plot is drawn from: the box its line stands in; its marks, the highest first, each its height and its words; a place for each point; the words under it; its line, and the area under that. */
export interface WorthPlot {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly foot: number;
  readonly marks: readonly { readonly y: number; readonly words: string }[];
  readonly points: readonly PlotPoint[];
  readonly words: readonly { readonly x: number; readonly words: string }[];
  readonly line: string;
  readonly area: string;
}

/** The room kept round the box: over it, under it for the words, and beside its last day. */
const OVER_BOX = 14;
const UNDER_BOX = 32;
const PAST_BOX = 11;
/** The room before the box, for the marks' words — less in a narrow room, and in any room as much as the widest needs: its letters, and a gap after them. */
const BEFORE_BOX = 51;
const NARROW_BEFORE_BOX = 44;
const NARROW_ROOM = 400;
const MARK_LETTER = 7;
/** How far the marks' words end before the box, and how far under it the months or the days stand. */
export const MARK_GAP = 9;
export const WORDS_DROP = 22;
/** The day looked at, or the last: the pale round and the dot on it, each by its radius. */
export const HALO = 9;
export const BEAD = 5;

/** What a step is, times a power of ten. */
const STEPS = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10] as const;
/** How many steps cover the spread of the figures. */
const STEPS_OVER = 4;
const A_DOLLAR = 100;
/** The step from which a mark is said in thousands: a thousand dollars. */
const A_THOUSAND = 1000 * A_DOLLAR;

/** The words under the box: months from this many, every other one past MOST_MONTHS in a room narrower than MONTHS_ROOM; else days, fewer in one narrower than DAYS_ROOM. */
const LEAST_MONTHS = 5;
const MOST_MONTHS = 7;
const MONTHS_ROOM = 545;
const MOST_DAYS = 6;
const FEW_DAYS = 4;
const DAYS_ROOM = 490;

/** A place to a hundredth of a pixel. */
const hundredths = (n: number): number => Math.round(n * 100) / 100;

/**
 * A SMOOTH LINE THROUGH EVERY POINT THAT NEVER PASSES ONE. Between two points it is one curve, and it leaves each at that point's
 * own slope: the harmonic mean of the slopes on its two sides, and flat where they do not go the same way — at a turn, or beside
 * a level stretch. An end has one side, and its slope. So each curve's two handles stand between the two figures it joins, and
 * so does the curve: a line never says a figure no day had.
 */
export function linePathOf(points: readonly PlotPoint[]): string {
  const slopeAfter = (i: number): number => (points[i + 1].y - points[i].y) / (points[i + 1].x - points[i].x);
  const slopes = points.map((_, i) => {
    if (points.length === 1) return 0;
    if (i === 0) return slopeAfter(0);
    if (i === points.length - 1) return slopeAfter(i - 1);
    const before = slopeAfter(i - 1);
    const after = slopeAfter(i);
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  return points.map((point, i) => {
    if (i === 0) return `M${hundredths(point.x)} ${hundredths(point.y)}`;
    const last = points[i - 1];
    const third = (point.x - last.x) / 3;
    const leaves = `${hundredths(last.x + third)} ${hundredths(last.y + slopes[i - 1] * third)}`;
    const arrives = `${hundredths(point.x - third)} ${hundredths(point.y - slopes[i] * third)}`;
    return `C${leaves} ${arrives} ${hundredths(point.x)} ${hundredths(point.y)}`;
  }).join('');
}

/** A mark's figure: the books' own words without the cents; on steps of a thousand dollars and more, in thousands with a k. */
export function markWords(cents: number, step: number): string {
  if (step < A_THOUSAND || cents === 0) return functionalMoneyWords(cents).replace(/\.\d\d$/, '');
  return `${functionalMoneyWords(cents / 1000).replace(/\.?0+$/, '')}k`;
}

/** The least step, in whole cents, of which four cover a spread. */
function stepOver(spread: number): number {
  for (let power = 1; ; power *= 10) {
    const step = STEPS.map((n) => n * power).find((n) => Number.isInteger(n) && n * STEPS_OVER >= spread);
    if (step !== undefined) return step;
  }
}

/** The marks' scale: the step, and the whole steps from the one over the highest figure to the one under the lowest — three at least. */
function scaleOf(highest: number, lowest: number): { readonly step: number; readonly over: number; readonly under: number } {
  const step = stepOver(highest === lowest ? Math.max(Math.abs(highest), STEPS_OVER * A_DOLLAR) : highest - lowest);
  let over = Math.ceil(highest / step);
  let under = Math.floor(lowest / step);
  if (over === under) { over += 1; under -= 1; } // one figure, on a step: the one over it, and the one under
  if (over - under === 1) {
    // Two marks: a third on the side the figures stand nearer to.
    if (highest + lowest >= (over + under) * step) over += 1;
    else under -= 1;
  }
  return { step, over, under };
}

/** The words under the box: the months the dates touch, each at the middle of its days — or, when they are few, some of the days, the first and the last among them. */
function wordsUnder(points: readonly WorthPoint[], places: readonly PlotPoint[], width: number): { readonly x: number; readonly words: string }[] {
  const months: { readonly month: string; readonly first: number; last: number }[] = [];
  for (const [i, { day }] of points.entries()) {
    if (i === 0) continue; // the day before the dates names no month of theirs
    const month = day.slice(0, 7);
    const held = months[months.length - 1];
    if (held === undefined || held.month !== month) months.push({ month, first: i, last: i });
    else held.last = i;
  }
  if (months.length >= LEAST_MONTHS) {
    const shown = months.length > MOST_MONTHS && width < MONTHS_ROOM ? months.filter((_, i) => i % 2 === 0) : months;
    return shown.map(({ first, last }) => ({ x: hundredths((places[first].x + places[last].x) / 2), words: monthWordsOf(points[first].day) }));
  }
  const most = Math.min(points.length, width < DAYS_ROOM ? FEW_DAYS : MOST_DAYS);
  return Array.from({ length: most }, (_, i) => Math.round((i * (points.length - 1)) / (most - 1)))
    .map((at) => ({ x: places[at].x, words: chartDayWords(points[at].day, false) }));
}

/** A view's points drawn for a room: its box, its marks, a place for each point, the words under them, the line and the area. */
export function worthPlotOf(points: readonly WorthPoint[], width: number, height: number): WorthPlot {
  if (points.length < 2) throw new WorthChartError('no-day', `a line is drawn between two days at least, and ${points.length} came`);
  const figures = points.map(({ cents }) => whole(cents, 'a day of the chart'));
  const { step, over, under } = scaleOf(Math.max(...figures), Math.min(...figures));
  const steps = Array.from({ length: over - under + 1 }, (_, i) => (over - i) * step);
  const said = steps.map((cents) => markWords(cents, step));
  const left = Math.max(width < NARROW_ROOM ? NARROW_BEFORE_BOX : BEFORE_BOX, Math.max(...said.map((words) => words.length)) * MARK_LETTER + MARK_GAP);
  const right = width - PAST_BOX;
  const top = OVER_BOX;
  const foot = height - UNDER_BOX;
  const downOf = (cents: number): number => hundredths(top + ((over * step - cents) / ((over - under) * step)) * (foot - top));
  const places = figures.map((cents, i): PlotPoint => ({ x: hundredths(left + (i * (right - left)) / (figures.length - 1)), y: downOf(cents) }));
  const line = linePathOf(places);
  return {
    left, right, top, foot,
    marks: steps.map((cents, i) => ({ y: downOf(cents), words: said[i] })),
    points: places,
    words: wordsUnder(points, places, width),
    line,
    area: `${line}L${right} ${foot}L${left} ${foot}Z`,
  };
}

/** The point of a plot nearest a place across it, by its number. */
export const nearestOf = (plot: WorthPlot, x: number): number =>
  plot.points.reduce((nearest, point, i) => (Math.abs(point.x - x) < Math.abs(plot.points[nearest].x - x) ? i : nearest), 0);

/** A range input's own thumb: its middle stands half of it inside the input at either end. */
const THUMB = 16;

/** Where the input that walks the days stands: over the plot's box, and half a thumb past it at both ends — so that its first step is the first point, and its last the last. */
export const walkBoxOf = (plot: WorthPlot): { readonly left: number; readonly width: number } =>
  ({ left: plot.left - THUMB / 2, width: plot.right - plot.left + THUMB });

/** The words of a day looked at: their box as the frame's stylesheet sizes it (src/components/shell/frame.css .fr-plot__day), and how far it stands from its point. */
export const DAY_BOX = { width: 132, height: 56, apart: 14 } as const;

/** Where that box stands in the plot's own: over its point and centred on it — held inside at both ends, and under the point where there is no room over it. */
export function dayBoxOf(plot: WorthPlot, point: PlotPoint): { readonly left: number; readonly top: number } {
  const over = point.y - DAY_BOX.apart - DAY_BOX.height;
  const under = Math.min(point.y + DAY_BOX.apart, plot.foot - DAY_BOX.height);
  return {
    left: hundredths(Math.min(Math.max(point.x - DAY_BOX.width / 2, plot.left), plot.right - DAY_BOX.width)),
    top: hundredths(over < plot.top ? under : over),
  };
}
