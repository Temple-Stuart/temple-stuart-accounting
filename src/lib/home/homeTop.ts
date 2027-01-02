/**
 * homeTop — THE FOUR NUMBERS OVER THE STATEMENTS, AND THE RING OF WHAT WAS SPENT, PURE (DASH-06, 2026-12-31). /home opens with
 * four numbers for its dates — Personal savings, Business profit, Trading P&L, Travel spend — each with a few words under it and
 * a small line, and with a ring of what was spent. src/components/home/HomeTop.tsx draws them and works nothing.
 *
 * EVERY FIGURE IS A ROW OF THE INCOME STATEMENTS under them (homeStatements.ts), added or taken away; no account is summed here
 * a second time, and none is read. A row is found by the statement's own keys — a heading's, and the lines under it; a total's.
 *   · Personal savings: the lines under from and income less those under homebase and travel, of your income statement.
 *   · Business profit: each company's profit, added; its margin is of their revenue, added.
 *   · Trading P&L: each Trading book's line less the Personal book's trading costs, the other lines under trading.
 *   · Travel spend: the lines under travel. It is part of Personal savings, and said so.
 *
 * THE TIE. Savings and trading are your whole income statement cut in two, so together they are Your net income to the cent, or
 * both are refused with the three figures — a line that fell between the two would be money no number says.
 *
 * THE LINE BESIDE A NUMBER (runningOf) is its running total by month, from nothing: each month the books were read over added on.
 * A month they were not read over is left out, never drawn as one nothing moved in. Dates inside one month have no month
 * columns, and so no line.
 *
 * A CLOSED TRADE IS AN ENTRY OF THE BOOKS — never a guess from a trade's card. Closing one posts one entry on its Trading book:
 * on 4100 when it won, on 5100 when it lost. So the win rate is counted from the entries behind those accounts' lines
 * (GET /api/statement/entries), each line's tied to it first (homeStatements.ts lineEntriesOf); an entry on both accounts is one
 * trade, by what it came to over the two; one that came to nothing neither won nor lost, and is not counted. The rate always
 * stands with the number of trades behind it; while they are read, and when they could not be, the words under the number say
 * that, and the number waits for neither.
 *
 * A TRAVEL DAY (travelDaysOf) is a day of the dates, up to the books' last, with a Personal row of the Time tab whose place is
 * Travel: the row's own day, and every night its booking covers — not the morning it ends. A day is counted once.
 *
 * THE RING (spendingOf, ringArcsOf) is one of four picks, and has four parts at most: a pick of more accounts than that shows its
 * three biggest, and adds up all the others as one. A share is of the parts above nothing: a refund keeps its figure, has the
 * long dash for its share, and no arc.
 *   WHAT A PART OPENS INTO (spentBehind, DASH-08, 2027-01-01) is read off the same accounts: one, or all of those that were added up as
 *   one. Each is held whole beside the parts: its row, and the days its own statement was read over, which are what its entries are asked by.
 *
 * WHAT WAS REALIZED (realizedCardOf, DASH-09, 2027-01-02) is the Trading page's own number (src/lib/home/bookTop.ts): of your Trading books'
 * accounts, the one a closed trade that won is posted on less the one a closed trade that lost is. Fees and the Personal book's trading costs
 * are not in it: Trading P&L is what is left once they are taken off. Under it stands how many trades closed, counted as the win rate counts
 * them, and the number waits for them no more than Trading P&L does.
 *
 * WHAT TRAVEL CAME TO, AND WHAT WAS PLANNED FOR IT (travelTotalsOf, DASH-10, 2027-01-02): the lines under travel, worked once for the
 * Dashboard's Travel spend and for the page of your travel (src/lib/home/travelTop.ts), and beside them the plan those same lines hold —
 * none when no line holds one, which is not a plan of nothing.
 *
 * THIS FILE IS PURE: no database, no network, no clock, no environment, no React. Every figure is integer cents, worded by the
 * books' one formatter (functionalCurrency.ts); every refusal is a HomeTopError with its code.
 */
import { functionalMoneyWords } from '@/lib/books/functionalCurrency';
import { parseBudgetCode } from '@/lib/budget/days';
import type { IsoDay } from '@/lib/budget/report';
import { shiftDay } from '@/lib/budget/reportView';
import { dayCentsOf } from '@/lib/home/compareCards';
import { lineEntriesOf, type BooksLine, type BooksSpan, type PnlRow, type ProfitAndLoss, type StatementEntriesRead } from '@/lib/home/homeStatements';
import type { MonthCardAmount } from '@/lib/home/monthCards';
import { knownSum } from '@/lib/home/statementCard';
import { linePathOf, shareWords } from '@/lib/home/worthChart';
import { BOOK_WORDS, type LedgerSheetRow } from '@/lib/operations/ledger';
import { LOCATION_WORDS } from '@/lib/operations/locationClass';
import { BLANK } from '@/lib/table/words';

export type HomeTopErrorCode = 'no-row' | 'not-tied' | 'not-cents' | 'not-a-code';

/** A row the statements do not hold, figures that do not add to the one they are part of, a figure that is not whole cents, or a code no rule reads: refused by name. */
export class HomeTopError extends Error {
  readonly code: HomeTopErrorCode;
  constructor(code: HomeTopErrorCode, message: string) {
    super(`DASHBOARD: ${message}`);
    this.name = 'HomeTopError';
    this.code = code;
  }
}

// ── THE WORDS ───────────────────────────────────────────────────────────────

/** The top's name for a screen reader. */
export const TOP_NAME = 'At a glance';
/** The four numbers, in their order — and the ring's four picks. */
export const TOP_KEYS = ['personal', 'business', 'trading', 'travel'] as const;
export type TopKey = (typeof TOP_KEYS)[number];
/** Each number's name, how it is worked — its card's title — and the ring's pick: the app's own word for that book, or that place. */
export const TOP_CARDS: Readonly<Record<TopKey, { readonly name: string; readonly rule: string; readonly pick: string }>> = {
  // DASH-07 (2027-01-01): each rule names the row of the statements under it that reads the same figure.
  personal: { name: 'Personal savings', rule: 'Your income less your Homebase and Travel costs: Net savings on your Personal income statement. Business and trading are not in it.', pick: BOOK_WORDS.personal },
  business: { name: 'Business profit', rule: 'The profit of your business books: Net profit on their income statements.', pick: BOOK_WORDS.sole_prop },
  trading: { name: 'Trading P&L', rule: 'What your trading made or lost: Net trading P&L on your Trading income statement.', pick: BOOK_WORDS.trading },
  travel: { name: 'Travel spend', rule: 'Your Travel costs, from your Personal income statement. They are part of Personal savings.', pick: LOCATION_WORDS.travel },
};
/** Under a number whose statement is still being read, and under one whose statement was not. */
export const READING_BOOKS_WORDS = 'Reading your books…';
export const NUMBER_NOT_READ_WORDS = 'Not read. See the statements below.';
/** After Personal savings' share, and in place of it. */
export const SAVED_WORDS = 'saved';
export const NOTHING_CAME_IN_WORDS = 'No income';
/** After Business profit's share, and in place of it. */
export const MARGIN_WORDS = 'margin';
export const NO_REVENUE_WORDS = 'No revenue';
export const NO_COMPANY_WORDS = 'No business book yet';
/** Under Trading P&L: its trades being read, not read, and none. */
export const READING_TRADES_WORDS = 'Reading your trades…';
export const WIN_RATE_NOT_READ_WORDS = 'Win rate not read';
export const NO_CLOSED_TRADES_WORDS = 'No closed trades';
/** After the share won: the number of trades behind it, always. */
export const winRateWords = (trades: number): string => `win rate, ${trades === 1 ? '1 trade' : `${trades} trades`}`;
/** Under Travel spend. */
export const costADayWords = (cents: number): string => `${functionalMoneyWords(cents)} / day`;
export const NO_TRAVEL_DAYS_WORDS = 'No travel days';
/** The ring's title and what it says of dates that hold no part — Trading's are losses and fees. */
export const SPENDING_TITLE = 'Spending';
export const TRADING_SPENDING_TITLE = 'Losses & fees';
export const spendingTitleOf = (pick: TopKey): string => (pick === 'trading' ? TRADING_SPENDING_TITLE : SPENDING_TITLE);
export const NO_SPENDING_WORDS = 'No spending in these dates';
export const NO_TRADING_SPENDING_WORDS = 'No losses or fees in these dates';
/** The parts past the largest, together. */
export const OTHER_PART_WORDS = 'Other';
/** DASH-09 (2027-01-02): the Trading page's number of what its closed trades came to; under it, how many closed, and its trades not read. */
export const REALIZED_WORDS = 'Realized P&L';
export const closedTradesWords = (trades: number): string => (trades === 1 ? '1 closed trade' : `${trades} closed trades`);
export const TRADES_NOT_READ_WORDS = 'Trades not read';

// ── THE ROWS ────────────────────────────────────────────────────────────────

function whole(cents: number, what: string): number {
  if (!Number.isSafeInteger(cents)) throw new HomeTopError('not-cents', `${what} comes to ${String(cents)}, which is not a whole number of cents`);
  return cents;
}
const sumOf = (figures: readonly number[], what: string): number => whole(figures.reduce((sum, cents) => sum + cents, 0), what);

/** A row's Actual. Every row has one; one that has none is refused by name. */
function actualOf(row: PnlRow): number {
  if (row.actual.cents === null) throw new HomeTopError('not-cents', `${row.name} has no figure`);
  return row.actual.cents;
}

/** The lines under a heading, by the heading's key — none when the statement does not draw it. */
function linesUnder(statement: ProfitAndLoss, key: string): readonly PnlRow[] {
  const at = statement.items.findIndex((item) => item.kind === 'label' && item.key === key);
  if (at === -1) return [];
  const lines: PnlRow[] = [];
  for (const item of statement.items.slice(at + 1)) {
    if (item.kind !== 'line') break;
    lines.push(item.row);
  }
  return lines;
}

/** A total, by its row's key — a statement without it is refused by name. */
function totalRowOf(statement: ProfitAndLoss, key: string): PnlRow {
  for (const item of statement.items) if (item.kind === 'total' && item.row.key === key) return item.row;
  throw new HomeTopError('no-row', `the income statement holds no ${key}`);
}

/** A figure worked from rows of one statement: what it comes to, and what it came to in each month column — null in a month the books were not read over. DASH-10 (2027-01-02): exported, for the numbers of the travel page (travelTop.ts). */
export interface Worked {
  readonly cents: number;
  readonly months: readonly (number | null)[];
}

/** Some rows added and some taken away, over the dates and in each month. The statement's bottom line says which months the books were read over; a row that holds no line in one of them adds nothing to it. */
function workedOf(name: string, bottom: PnlRow, added: readonly PnlRow[], taken: readonly PnlRow[]): Worked {
  const inMonth = (rows: readonly PnlRow[], at: number): number => sumOf(rows.flatMap((row) => { const { cents } = row.months[at]; return cents === null ? [] : [cents]; }), name);
  return {
    cents: whole(sumOf(added.map(actualOf), name) - sumOf(taken.map(actualOf), name), name),
    months: bottom.months.map(({ cents }, at) => (cents === null ? null : whole(inMonth(added, at) - inMonth(taken, at), name))),
  };
}

/** A Trading book's line of your income statement — the other lines under trading are the Personal book's trading costs. */
const isTradingBook = (row: PnlRow): boolean => row.key.startsWith('trading\u0000');
const tradingBooksOf = (yours: ProfitAndLoss): readonly PnlRow[] => linesUnder(yours, 'trading').filter(isTradingBook);
const tradingCostsOf = (yours: ProfitAndLoss): readonly PnlRow[] => linesUnder(yours, 'trading').filter((row) => !isTradingBook(row));

/** Your income statement cut in two — savings, with what came in, and trading — and THE TIE: together they are its bottom line. */
function halvesOf(yours: ProfitAndLoss): { readonly cameIn: number; readonly savings: Worked; readonly trading: Worked } {
  const bottom = totalRowOf(yours, 'net income');
  const cameIn = [...linesUnder(yours, 'from'), ...linesUnder(yours, 'income')];
  const savings = workedOf(TOP_CARDS.personal.name, bottom, cameIn, [...linesUnder(yours, 'homebase'), ...linesUnder(yours, 'travel')]);
  const trading = workedOf(TOP_CARDS.trading.name, bottom, tradingBooksOf(yours), tradingCostsOf(yours));
  if (savings.cents + trading.cents !== actualOf(bottom)) {
    throw new HomeTopError('not-tied', `${TOP_CARDS.personal.name} of ${functionalMoneyWords(savings.cents)} and ${TOP_CARDS.trading.name} of ${functionalMoneyWords(trading.cents)} do not add to ${bottom.name}, which reads ${bottom.actual.text}`);
  }
  return { cameIn: sumOf(cameIn.map(actualOf), 'what came in'), savings, trading };
}

// ── THE FOUR NUMBERS ────────────────────────────────────────────────────────

/** What stands under a number: a figure that leads the words — null when there is none — and the way it leans; the words; and why, when they are of a read that failed. */
export interface TopUnder {
  readonly figure: string | null;
  readonly lean: 'up' | 'down' | null;
  readonly words: string;
  readonly why?: string;
}

/** A number as its card draws it: its words, what stands under it, and its running total by month — none, no line. */
export interface TopCard {
  readonly value: string;
  readonly under: TopUnder;
  readonly line: readonly number[];
}

/** Words with no figure before them. DASH-09 (2027-01-02): exported, for the numbers of a book's page (bookTop.ts). */
export const wordsAlone = (words: string): TopUnder => ({ figure: null, lean: null, words });
/** A share of something, leaning the way its part does — or the words for no share, when there is nothing it is of. */
function shareUnder(part: number, of: number, words: string, none: string): TopUnder {
  const figure = shareWords(part, of);
  return figure === null ? wordsAlone(none) : { figure, lean: part > 0 ? 'up' : part < 0 ? 'down' : null, words };
}

/** A running total from nothing: each month that was read added on, one that was not left out. No month read, no line. */
export function runningOf(months: readonly (number | null)[]): readonly number[] {
  const read = months.flatMap((cents) => (cents === null ? [] : [cents]));
  if (read.length === 0) return [];
  const line = [0];
  for (const cents of read) line.push(whole(line[line.length - 1] + cents, 'a running total'));
  return line;
}

/** PERSONAL SAVINGS: your statement's income with its two groups of living costs taken off, and how large a part of that income is left. */
export function personalCardOf(yours: ProfitAndLoss): TopCard {
  const { cameIn, savings } = halvesOf(yours);
  return { value: functionalMoneyWords(savings.cents), under: shareUnder(savings.cents, cameIn, SAVED_WORDS, NOTHING_CAME_IN_WORDS), line: runningOf(savings.months) };
}

/** BUSINESS PROFIT: every company's, added, and its share of all of their revenue — the long dash with no company. */
export function businessCardOf(companies: readonly ProfitAndLoss[]): TopCard {
  if (companies.length === 0) return { value: BLANK, under: wordsAlone(NO_COMPANY_WORDS), line: [] };
  const { name } = TOP_CARDS.business;
  const bottoms = companies.map((company) => totalRowOf(company, 'llc profit'));
  const revenue = sumOf(companies.map((company) => actualOf(totalRowOf(company, 'total revenue'))), 'the revenue of your business books');
  // The companies are read over the same months: the first one's bottom line says which, for all of them.
  const profit = workedOf(name, bottoms[0], bottoms, []);
  return { value: functionalMoneyWords(profit.cents), under: shareUnder(profit.cents, revenue, MARGIN_WORDS, NO_REVENUE_WORDS), line: runningOf(profit.months) };
}

/** How many trades closed over the dates, and how many of them came to more than nothing. */
export interface ClosedTrades {
  readonly count: number;
  readonly won: number;
}

/** The words under Trading P&L: the trades still being read (null), the words of a read that failed, none closed, or the share won — which leans neither way — and how many it is of. */
function winRateUnder(trades: ClosedTrades | string | null): TopUnder {
  if (trades === null) return wordsAlone(READING_TRADES_WORDS);
  if (typeof trades === 'string') return { ...wordsAlone(WIN_RATE_NOT_READ_WORDS), why: trades };
  if (trades.count === 0) return wordsAlone(NO_CLOSED_TRADES_WORDS);
  return { figure: shareWords(trades.won, trades.count), lean: null, words: winRateWords(trades.count) };
}

/** TRADING P&L: each Trading book's line less the Personal book's trading costs, a plus before a figure above nothing. It does not wait for its trades. */
export function tradingCardOf(yours: ProfitAndLoss, trades: ClosedTrades | string | null): TopCard {
  const { trading } = halvesOf(yours);
  const words = functionalMoneyWords(trading.cents);
  return { value: trading.cents > 0 ? `+${words}` : words, under: winRateUnder(trades), line: runningOf(trading.months) };
}

/**
 * THE TOTALS OF YOUR TRAVEL (DASH-10, 2027-01-02): `spent`, the lines under travel by the statement's bottom line, as Travel spend was worked in its
 * own function until then; and `planned`, the budgets of those same lines that hold one, added and held to whole cents — null when none does.
 */
export function travelTotalsOf(yours: ProfitAndLoss): { readonly spent: Worked; readonly planned: number | null } {
  const { name } = TOP_CARDS.travel;
  const lines = linesUnder(yours, 'travel');
  const planned = knownSum(lines.map((row) => row.budget.cents));
  return { spent: workedOf(name, totalRowOf(yours, 'net income'), lines, []), planned: planned === null ? null : whole(planned, `the plan of ${name}`) };
}

/** TRAVEL SPEND: the lines under travel, and what they come to a day on the road, half up. DASH-10 (2027-01-02): read of the totals the travel page reads (travelTotalsOf); its figures are as they were. */
export function travelCardOf(yours: ProfitAndLoss, days: number): TopCard {
  const { spent } = travelTotalsOf(yours);
  return { value: functionalMoneyWords(spent.cents), under: wordsAlone(days === 0 ? NO_TRAVEL_DAYS_WORDS : costADayWords(dayCentsOf(spent.cents, days))), line: runningOf(spent.months) };
}

/** A number's small line: the room it is drawn in, which its card stretches to its place; how wide its stroke is; and how the area under it fades, from the line down. */
export const TOP_LINE = { width: 100, height: 36, stroke: 1.7, fadesFrom: 0.19, fadesTo: 0.015 } as const;
/** The room kept over the line and under it, so that its stroke is whole at both. */
const TOP_LINE_EDGE = 2;

/** A running total drawn for that room: its line, and the area under it — null under two points; one figure all along stands in the middle. */
export function topLineOf(line: readonly number[]): { readonly line: string; readonly area: string } | null {
  if (line.length < 2) return null;
  const highest = Math.max(...line);
  const lowest = Math.min(...line);
  const room = TOP_LINE.height - 2 * TOP_LINE_EDGE;
  const path = linePathOf(line.map((cents, i) => ({
    x: (i * TOP_LINE.width) / (line.length - 1),
    y: TOP_LINE_EDGE + room * (highest === lowest ? 0.5 : (highest - cents) / (highest - lowest)),
  })));
  return { line: path, area: `${path}L${TOP_LINE.width} ${TOP_LINE.height}L0 ${TOP_LINE.height}Z` };
}

// ── CLOSED TRADES ───────────────────────────────────────────────────────────

/** The two accounts a closed trade is posted on: one that won, and one that lost. */
const TRADE_ACCOUNTS: Readonly<Record<string, TradeLine['side'] | undefined>> = { '4100': 'gains', '5100': 'losses' };

/** One line of your income statement whose entries are trades: its side, what it reads, and the books lines behind it — what its entries are asked by. */
export interface TradeLine {
  readonly side: 'gains' | 'losses';
  readonly actual: MonthCardAmount;
  readonly books: readonly BooksLine[];
}

/** A Trading book's account's code, read as every saved code is (days.ts parseBudgetCode) — null for one the books hold no line of. */
function tradingCodeOf(account: PnlRow): string | null {
  const [line] = account.books;
  if (line === undefined) return null;
  const read = parseBudgetCode(line.code, 'trading');
  if (!read.ok) throw new HomeTopError('not-a-code', `${account.name}: ${JSON.stringify(line.code)} is no account of a Trading book — ${read.detail === null ? read.reason : read.detail}`);
  return read.code;
}

/** The gains and the losses of your Trading books: the lines whose entries are their closed trades. */
export function tradeLinesOf(yours: ProfitAndLoss): readonly TradeLine[] {
  return tradingBooksOf(yours).flatMap((book) => book.opens).flatMap((account) => {
    const code = tradingCodeOf(account);
    const side = code === null ? undefined : TRADE_ACCOUNTS[code];
    return side === undefined ? [] : [{ side, actual: account.actual, books: account.books }];
  });
}

/** The words under Realized P&L (DASH-09, 2027-01-02): the trades still being read (null), the words of a read that failed, none closed, or how many did. */
function closedUnder(trades: ClosedTrades | string | null): TopUnder {
  if (trades === null) return wordsAlone(READING_TRADES_WORDS);
  if (typeof trades === 'string') return { ...wordsAlone(TRADES_NOT_READ_WORDS), why: trades };
  return wordsAlone(trades.count === 0 ? NO_CLOSED_TRADES_WORDS : closedTradesWords(trades.count));
}

/**
 * REALIZED P&L (DASH-09, 2027-01-02): of your Trading books' accounts, those a closed trade that won is posted on less those one that lost is
 * (TRADE_ACCOUNTS) — no fee, and none of the Personal book's trading costs. A plus before a figure above nothing; its small line its running
 * total. It does not wait for its trades.
 */
export function realizedCardOf(yours: ProfitAndLoss, trades: ClosedTrades | string | null): TopCard {
  const accounts = tradingBooksOf(yours).flatMap((book) => book.opens);
  const onSide = (side: TradeLine['side']): readonly PnlRow[] => accounts.filter((account) => {
    const code = tradingCodeOf(account);
    return code !== null && TRADE_ACCOUNTS[code] === side;
  });
  const realized = workedOf(REALIZED_WORDS, totalRowOf(yours, 'net income'), onSide('gains'), onSide('losses'));
  const words = functionalMoneyWords(realized.cents);
  return { value: realized.cents > 0 ? `+${words}` : words, under: closedUnder(trades), line: runningOf(realized.months) };
}

/** The trades behind those lines: `answers` holds, for each line in their order, one answer for each of its books lines. Refused by name when a line's entries do not add to it. */
export function closedTradesOf(lines: readonly TradeLine[], answers: readonly (readonly StatementEntriesRead[])[]): ClosedTrades {
  const trades = new Map<string, number>();
  for (const [i, { side, actual }] of lines.entries()) {
    const held = answers[i];
    if (held === undefined) throw new HomeTopError('no-row', `the entries behind ${actual.text} of ${side} were not handed over`);
    const tied = lineEntriesOf(actual, held);
    if (!tied.ok) throw new HomeTopError('not-tied', tied.words);
    for (const { book, entries } of held) {
      for (const { id, cents } of entries) {
        const trade = `${book}\u0000${id}`; // one entry of one book is one trade, on either account or on both
        const came = trades.get(trade);
        const more = side === 'gains' ? cents : -cents;
        trades.set(trade, whole(came === undefined ? more : came + more, 'a trade'));
      }
    }
  }
  const closed = [...trades.values()].filter((cents) => cents !== 0);
  return { count: closed.length, won: closed.filter((cents) => cents > 0).length };
}

// ── DAYS ON THE ROAD ────────────────────────────────────────────────────────

/** The days of a span, both ends in, with a Personal row of the Time tab whose place is Travel: its own, and each night it covers. Each once, in order. */
export function travelDaysOf(sheet: readonly LedgerSheetRow[], from: IsoDay, through: IsoDay): readonly IsoDay[] {
  const days = new Set<IsoDay>();
  const count = (day: IsoDay): void => { if (from <= day && day <= through) days.add(day); };
  for (const row of sheet) {
    if (row.book !== BOOK_WORDS.personal || row.location !== 'travel') continue;
    count(row.day);
    if (row.covers === null) continue;
    const first = row.covers.from < from ? from : row.covers.from;
    for (let night = first; night < row.covers.to && night <= through; night = shiftDay(night, 1)) count(night);
  }
  return [...days].sort();
}

// ── THE RING ────────────────────────────────────────────────────────────────

/** How many parts a ring has at most: past it, the largest but one, and the rest together. */
export const MOST_PARTS = 4;

/** One part of what was spent: an account, or the rest together — its figure, and its share of the parts above nothing: the long dash for one that is not. */
export interface SpendingPart {
  readonly key: string;
  readonly name: string;
  readonly cents: number;
  readonly amount: string;
  readonly share: string;
}

/** An account of what was spent (DASH-08, 2027-01-01): its figure and its words, its row of its own income statement, and the span that statement was read over — null when the dates hold no books day. */
export interface SpentAccount {
  readonly key: string;
  readonly name: string;
  readonly cents: number;
  readonly amount: string;
  readonly row: PnlRow;
  readonly span: BooksSpan | null;
}

/** What a pick of the ring says: its title; its parts and the total of all of them; and, with no part, the words for that. DASH-08 (2027-01-01): and every account the parts are made of, in their order. */
export interface Spending {
  readonly title: string;
  readonly parts: readonly SpendingPart[];
  readonly accounts: readonly SpentAccount[];
  readonly total: string;
  readonly none: string | null;
}

/** The accounts behind a pick, each with the span its own statement was read over (DASH-08, 2027-01-01: its row alone until then). `yours` is null while your income statement is not read; Business alone does not ask for it. */
function spentRowsOf(pick: TopKey, yours: ProfitAndLoss | null, companies: readonly ProfitAndLoss[]): readonly Pick<SpentAccount, 'row' | 'span'>[] {
  const over = ({ span }: ProfitAndLoss, rows: readonly PnlRow[]): readonly Pick<SpentAccount, 'row' | 'span'>[] => rows.map((row) => ({ row, span }));
  if (pick === 'business') return companies.flatMap((company) => over(company, linesUnder(company, 'costs').flatMap((group) => group.opens)));
  if (yours === null) throw new HomeTopError('no-row', `${TOP_CARDS[pick].pick} was asked for without your income statement`);
  switch (pick) {
    case 'personal':
      return over(yours, [...linesUnder(yours, 'homebase'), ...linesUnder(yours, 'travel')]);
    case 'trading': {
      const isCost = (account: PnlRow): boolean => { const code = tradingCodeOf(account); return code !== null && Number(code) >= 5000; };
      return over(yours, [...tradingBooksOf(yours).flatMap((book) => book.opens).filter(isCost), ...tradingCostsOf(yours)]);
    }
    case 'travel':
      return over(yours, linesUnder(yours, 'travel'));
  }
}

/** The key of the parts past the largest, together: no account's, which each hold the book they are of. */
const OTHER_PART_KEY = 'other';

/** WHAT WAS SPENT, of one pick: its accounts, largest first and then by name — past MOST_PARTS, the largest and the rest together. An account of nothing is none. */
export function spendingOf(pick: TopKey, yours: ProfitAndLoss | null, companies: readonly ProfitAndLoss[]): Spending {
  const accounts = spentRowsOf(pick, yours, companies)
    .map(({ row, span }) => ({ key: row.key, name: row.name, cents: actualOf(row), row, span }))
    .filter(({ cents }) => cents !== 0)
    .sort((a, b) => b.cents - a.cents || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const largest = accounts.slice(0, MOST_PARTS - 1);
  const rest = accounts.slice(MOST_PARTS - 1);
  const parts = accounts.length <= MOST_PARTS ? accounts : [...largest, { key: OTHER_PART_KEY, name: OTHER_PART_WORDS, cents: sumOf(rest.map(({ cents }) => cents), OTHER_PART_WORDS) }];
  const title = spendingTitleOf(pick);
  const above = sumOf(parts.map(({ cents }) => Math.max(cents, 0)), title);
  return {
    title,
    parts: parts.map(({ key, name, cents }) => ({ key, name, cents, amount: functionalMoneyWords(cents), share: cents > 0 ? `${Math.round((cents * 100) / above)}%` : BLANK })),
    accounts: accounts.map((account) => ({ ...account, amount: functionalMoneyWords(account.cents) })),
    total: functionalMoneyWords(sumOf(parts.map(({ cents }) => cents), title)),
    none: parts.length > 0 ? null : pick === 'trading' ? NO_TRADING_SPENDING_WORDS : NO_SPENDING_WORDS,
  };
}

/** WHAT A PART OPENS INTO (DASH-08, 2027-01-01): the rest together, every account in it, in their order; an account, itself, whether it is a part of its own or one of the rest; any other key, none. */
export function spentBehind({ accounts }: Spending, key: string): readonly SpentAccount[] {
  if (key !== OTHER_PART_KEY) return accounts.filter((account) => account.key === key);
  return accounts.length <= MOST_PARTS ? [] : accounts.slice(MOST_PARTS - 1);
}

/** The ring as it is drawn: its box, a square; how far round its middle it stands; and how wide it is. */
export const RING = { box: 160, round: 67, wide: 18 } as const;
/** The whole way round, and the hair left after each arc, in the same hundredths. */
export const RING_ROUND = 100;
export const RING_HAIR = 0.7;

/** Where an arc opens, from the top on, and how long it is — in hundredths of the ring. */
export interface RingArc {
  readonly opens: number;
  readonly length: number;
}

const thousandths = (n: number): number => Math.round(n * 1000) / 1000;

/** The arc of each part, in the parts' order: null for one that is not above nothing. A hair is left after each — less after one too short to spare it — and none when one part is all of the ring. */
export function ringArcsOf(parts: readonly SpendingPart[]): readonly (RingArc | null)[] {
  const drawn = parts.filter(({ cents }) => cents > 0);
  const all = sumOf(drawn.map(({ cents }) => cents), SPENDING_TITLE);
  let before = 0;
  return parts.map(({ cents }) => {
    if (cents <= 0) return null;
    const opens = (before * RING_ROUND) / all;
    const share = (cents * RING_ROUND) / all;
    before += cents;
    return { opens: thousandths(opens), length: thousandths(drawn.length === 1 ? RING_ROUND : share - Math.min(RING_HAIR, share / 2)) };
  });
}
