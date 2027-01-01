/**
 * homeReport — EACH STATEMENT AS THE ROWS OF ONE TABLE, PURE (DASH-07, 2027-01-01): /home's one card of statements
 * (src/components/home/HomeReport.tsx) draws an income statement, a balance sheet and a cash flow for your Personal books, for each company
 * and for Trading. This file makes each of them one shape, a Report. It reads no line of the books: it groups and adds the rows the leaves
 * have worked (homeStatements.ts, balanceSheetCard.ts, cashActivities.ts), and holds what it added to the figure they came to.
 *
 * A REPORT is the heads of the dates' months, the places after them, its rows, and a note under it — or words alone, in place of them all.
 * A place is the plan, the main figure, or how far apart the two are. A row is a group with the lines it opens into, a total, or the final
 * row; each, and each line, holds a figure under every month and every place, and its trend: what it came to in each month that was read.
 * WHAT IS NOT KNOWN IS THE LONG DASH, never nothing in cents: a plan nobody made, an account's month its books hold no line in, and every
 * row of a month the books were not read over.
 *
 * THE INCOME STATEMENTS. Yours is one statement in homeStatements.ts, and two here (yourIncomesOf). Personal is what came to you and what
 * you lived on; Trading is every Trading book's accounts, with the trading costs the Personal book paid. A company's is one (companyIncomeOf).
 * A group and a total add their accounts; the final row is what came in less what went out, planned only when both sides are.
 *   THE TIE: the two final rows add to the bottom line yours was cut from, and a company's is its own — or the statement is refused by
 *   name, with the figures. An account that fell between the two halves would be money no row says.
 * THE BALANCE SHEETS (balanceReportOf) are the cards' own rows: what is owned, what is owed, and what is left of it, opened into what it
 * was on the first day and how far it has moved since.
 *   THE TIE: what is owed and the card's last row add to what is owned, in every column — at the start and in each month as at the end.
 * THE CASH FLOWS (cashReportOf) are the three activities between the opening cash and the closing cash. Entries that do not balance are a
 * row of their own beside them.
 *   THE TIE: the opening cash and its net change come to the closing cash, in every month and over the dates.
 *
 * WHAT A LINE OPENS ON (ReportAsk): an income statement's account that the books hold a line of, on a statement read over some days. Its
 * entries are asked for by its own row and those days. Nothing else has any: the entries' route answers income and cost accounts alone.
 *   AN ACCOUNT BY ITSELF (accountLineOf, DASH-08, 2027-01-01) is that line with no month and no trend, under the places of an income
 *   statement (INCOME_PLACES): a part of the ring over the statements opens on it (HomeTop.tsx). A statement's own accounts are made by it.
 *
 * WHAT A NUMBER OPENS (REPORT_ASKS, DASH-09, 2027-01-02): a number of a book's page stands on a row of a statement under it, and pressed it asks
 * the card for that statement, with the groups it is made of open — what came in, what went out, the whole income statement, or the balance
 * sheet (askedStatementOf, askedGroupsOf). The card is on a page of its own too, and says there whose book it is of (bookTitleOf).
 *
 * THE MONEY: every figure through functionalMoneyWords; this directory is in the books currency lane
 * (scripts/assert-tool-registry.ts, the books currency law), and no currency is typed here.
 *
 * THIS FILE IS PURE: no database, no network, no clock, no environment, no React. Every refusal is a HomeReportError with its code.
 */
import { FUNCTIONAL_CURRENCY, functionalMoneyWords } from '@/lib/books/functionalCurrency';
import { shiftDay } from '@/lib/budget/reportView';
import {
  BALANCE_SHEET_TITLE, CHANGE_WORD, IT_OWES_WORDS, IT_OWNS_WORDS, NET_WORTH_WORDS, TODAY_WORD, YOU_OWE_WORDS, YOU_OWN_WORDS,
  type BalanceSheetCard, type BalanceSheetCardRow, type BalanceSheetDays, type BalanceSheetMonthCard, type BalanceSheetMonthRow, type MonthColumn,
} from '@/lib/home/balanceSheetCard';
import { CASH_ACTIVITIES, type CashActivities, type CashActivityLine } from '@/lib/home/cashActivities';
import { HOME_SPAN_DASH } from '@/lib/home/homeBanner';
import {
  CASH_FLOW_TITLE, PNL_TITLE, TOTAL_REVENUE_WORDS, accountSideOf,
  type BooksSpan, type LineEntry, type PnlRow, type ProfitAndLoss,
} from '@/lib/home/homeStatements';
import { NO_COMPANY_WORDS, TRADING_SPENDING_TITLE } from '@/lib/home/homeTop';
import { NOTE_JOIN } from '@/lib/home/monthCards';
import { STATEMENT_HEADS, TOTAL_WORD, knownSum, strictLess, strictSum } from '@/lib/home/statementCard';
import { chartDayWords, linePathOf } from '@/lib/home/worthChart';
import { BOOK_WORDS } from '@/lib/operations/ledger';
import { dayWords } from '@/lib/operations/work';
import { BLANK } from '@/lib/table/words';

export type HomeReportErrorCode = 'no-row' | 'no-figure' | 'not-tied' | 'not-cents';

/** A row or a column a statement does not hold, a row with no figure where it must have one, totals that do not come to the figure they are of, or a sum past whole cents: refused by name. */
export class HomeReportError extends Error {
  readonly code: HomeReportErrorCode;
  constructor(code: HomeReportErrorCode, message: string) {
    super(`FINANCIAL STATEMENTS: ${message}`);
    this.name = 'HomeReportError';
    this.code = code;
  }
}

// ── THE WORDS ───────────────────────────────────────────────────────────────

/** The card's name. */
export const REPORT_TITLE = 'Financial statements';
/** The card's three picks, for a screen reader. */
export const BOOK_PICK_WORDS = 'Book';
export const STATEMENT_PICK_WORDS = 'Statement';
export const VIEW_PICK_WORDS = 'View';
/** The three statements, in their order, each by its own leaf's title. */
export const REPORT_STATEMENTS = [
  { key: 'income', title: PNL_TITLE },
  { key: 'balance', title: BALANCE_SHEET_TITLE },
  { key: 'cash', title: CASH_FLOW_TITLE },
] as const;
export type ReportStatement = (typeof REPORT_STATEMENTS)[number]['key'];
/** The two views, in their order: the dates as a whole, or a column for each of their months. */
export const REPORT_VIEW_KEYS = ['summary', 'months'] as const;
export type ReportView = (typeof REPORT_VIEW_KEYS)[number];
export const REPORT_VIEWS: Readonly<Record<ReportView, string>> = { summary: 'Summary', months: 'By month' };
/** Over the small lines. */
export const TREND_HEAD_WORDS = 'Trend';
export const EXPAND_ALL_WORDS = 'Expand all';
export const COLLAPSE_ALL_WORDS = 'Collapse all';
/** In place of a statement: no company, no Trading book, and a book picked that is gone. */
export const NO_BUSINESS_BOOK_WORDS: string = NO_COMPANY_WORDS;
export const NO_TRADING_BOOK_WORDS = 'No trading book yet';
export const BOOK_GONE_WORDS = 'That book is not among your books. Pick another.';
/** A line's panel: over its entries, its search, the rest of them, and a search that found none. */
export const ENTRIES_TITLE = 'Account activity';
export const SEARCH_ENTRIES_WORDS = 'Search entries';
export const SHOW_MORE_WORDS = 'Show more';
export const NO_ENTRIES_WORDS = 'No entries found.';
/** DASH-09 (2027-01-02): the small square button that ends the card's head — to the statements' page, and, on that page, to the panel that takes the statement away; and the card's title there, by its book's word. */
export const FULL_STATEMENTS_WORDS = 'Open full statements';
export const EXPORT_STATEMENT_WORDS = 'Export statement';
export const bookTitleOf = (word: string): string => `${word} book`;
/** Under every statement: the books' currency, and a note of its own. */
export const REPORT_CURRENCY_WORDS = `Totals are in ${FUNCTIONAL_CURRENCY}.`;
export const INCOME_NOTE_WORDS = 'Positive variance is favorable.';
export const balanceNoteWords = (day: string): string => `Closing balances as of ${day}.`;
export const CASH_NOTE_WORDS = 'Cash is what your linked bank accounts hold.';
export const TRADING_CASH_NOTE_WORDS = 'Cash is your Trading Cash account, where each closed trade is posted.';

/** An income statement's totals and its groups that no leaf names. */
export const TOTAL_INCOME_WORDS = 'Total income';
export const TOTAL_EXPENSES_WORDS = 'Total expenses';
export const NET_SAVINGS_WORDS = 'Net savings';
export const TRADING_INCOME_WORDS = 'Trading income';
export const TOTAL_TRADING_INCOME_WORDS = 'Total trading income';
export const TOTAL_TRADING_COSTS_WORDS = 'Total losses & fees';
export const NET_TRADING_WORDS = 'Net trading P&L';
export const REVENUE_WORDS = 'Revenue';
export const NET_PROFIT_WORDS = 'Net profit';
/** A balance sheet's rows. */
export const ASSETS_WORDS = 'Assets';
export const TOTAL_ASSETS_WORDS = 'Total assets';
export const LIABILITIES_WORDS = 'Liabilities';
export const openingWords = (day: string): string => `Opening${NOTE_JOIN}${day}`;
export const CHANGE_SINCE_WORDS = 'Change since then';
/** A cash flow's. */
export const OPENING_CASH_WORDS = 'Opening cash';
export const NET_CHANGE_WORDS = 'Net change in cash';
export const CLOSING_CASH_WORDS = 'Closing cash';

// ── THE SHAPE ───────────────────────────────────────────────────────────────

/** Whose statements they are: yours, a company's, or your trading's. */
export type ReportBook = 'personal' | 'business' | 'trading';

/** A figure as a cell draws it: its cents — null, the long dash — its words, and the way an income statement's variance leans. */
export interface ReportFigure {
  readonly cents: number | null;
  readonly text: string;
  readonly lean: 'up' | 'down' | null;
}

/** What a line opens on: its row of the income statement, whose books lines its entries are asked by, and the days they are of. */
export interface ReportAsk {
  readonly row: PnlRow;
  readonly span: BooksSpan;
}

/** A line: a figure under each month and each place, what it came to in each month that was read — 0 where the books hold no line — and what it opens on, or null. */
export interface ReportLine {
  readonly key: string;
  readonly name: string;
  readonly months: readonly ReportFigure[];
  readonly places: readonly ReportFigure[];
  readonly trend: readonly number[];
  readonly ask: ReportAsk | null;
}

/** A row: a group and the lines it opens into, a total, or the final row — those two open into none. */
export interface ReportRow extends ReportLine {
  readonly kind: 'group' | 'total' | 'final';
  readonly lines: readonly ReportLine[];
}

/** A column after the months: the plan, the main figure, or how far apart they are. */
export interface ReportPlace {
  readonly head: string;
  readonly kind: 'plan' | 'main' | 'apart';
}

export type Report =
  | { readonly nothing: string }
  | {
    readonly nothing: null;
    /** The heads of the dates' months, first to last — none when they stand inside one. */
    readonly months: readonly string[];
    readonly places: readonly ReportPlace[];
    readonly rows: readonly ReportRow[];
    readonly note: string;
  };

// ── WHAT A NUMBER OPENS (DASH-09, 2027-01-02) ───────────────────────────────

/** What the card can be asked for by a number over it: nothing, which is what it is asked for until one is pressed; what came in; what went out; the income statement whole; or the balance sheet. */
export const REPORT_ASKS = ['nothing', 'came in', 'went out', 'income', 'balance'] as const;
export type ReportAsked = (typeof REPORT_ASKS)[number];
/** Something asked for. */
export type ReportOpened = Exclude<ReportAsked, 'nothing'>;

/** The statement a number stands on: the balance sheet for a balance, and the income statement for the other three. */
export const askedStatementOf = (asked: ReportOpened): ReportStatement => (asked === 'balance' ? 'balance' : 'income');

/**
 * The groups a number opens, by their rows' keys: of the rows that open into lines, those before the statement's first total for what came in,
 * those after it for what went out, and every one for the other two. A statement that is words alone has none.
 */
export function askedGroupsOf(report: Report, asked: ReportOpened): readonly string[] {
  if (report.nothing !== null) return [];
  const keys: string[] = [];
  let passed = false;
  for (const row of report.rows) {
    if (row.kind === 'total') passed = true;
    else if (row.lines.length > 0 && (asked === 'came in' ? !passed : asked === 'went out' ? passed : true)) keys.push(row.key);
  }
  return keys;
}

// ── THE WORKINGS ────────────────────────────────────────────────────────────

const whole = (cents: number, what: string): number => {
  if (!Number.isSafeInteger(cents)) throw new HomeReportError('not-cents', `${what} came to ${String(cents)}, not whole cents`);
  return cents;
};
const sumOf = (figures: readonly number[], what: string): number => whole(figures.reduce((sum, cents) => sum + cents, 0), what);
/** The sum of the figures that are known, held to whole cents — null when none is. */
const knownOf = (figures: readonly (number | null)[], what: string): number | null => {
  const sum = knownSum(figures);
  return sum === null ? null : whole(sum, what);
};
const known = (figures: readonly (number | null)[]): number[] => figures.flatMap((cents) => (cents === null ? [] : [cents]));
/** One figure less another, and two added, held to whole cents — null unless both are known. */
const lessOf = (a: number | null, b: number | null, what: string): number | null => knownOf([strictLess(a, b)], what);
const bothOf = (a: number | null, b: number | null, what: string): number | null => knownOf([strictSum(a, b)], what);

/** A figure of a month, a plan or a main place. */
const plainOf = (cents: number | null): ReportFigure => ({ cents, text: cents === null ? BLANK : functionalMoneyWords(cents), lean: null });
/** A figure of an apart place: a plus before one above nothing. */
const apartOf = (cents: number | null): ReportFigure => {
  const figure = plainOf(cents);
  return cents !== null && cents > 0 ? { ...figure, text: `+${figure.text}` } : figure;
};
/** An income statement's variance: above nothing it helps, and leans up; below nothing it leans down. */
const varianceOf = (cents: number | null): ReportFigure => ({ ...apartOf(cents), lean: cents === null || cents === 0 ? null : cents > 0 ? 'up' : 'down' });

/** The cents of a figure its row must have — one that has none is refused by name. */
function centsOf(figure: { readonly cents: number | null } | null, what: string): number {
  if (figure === null || figure.cents === null) throw new HomeReportError('no-figure', `${what} has no figure`);
  return figure.cents;
}

// ── THE INCOME STATEMENTS ───────────────────────────────────────────────────

/** An account under the name its statement gives it here. */
interface Account {
  readonly row: PnlRow;
  readonly name: string;
}
interface AccountGroup {
  readonly key: string;
  readonly name: string;
  readonly accounts: readonly Account[];
}

/** What some accounts come to: their plans and their variances as far as they are known, their actuals, and each month that was read. */
interface Sums {
  readonly plan: number | null;
  readonly actual: number;
  readonly variance: number | null;
  readonly months: readonly (number | null)[];
}

const actualOf = (row: PnlRow): number => centsOf(row.actual, `the actual of ${row.name}`);
const named = (row: PnlRow): Account => ({ row, name: row.name });

/** The lines under the headings whose keys pass, in their order: a heading's own end at the next heading, or at a total. */
function linesUnder(statement: ProfitAndLoss, heading: (key: string) => boolean): PnlRow[] {
  const lines: PnlRow[] = [];
  let under = false;
  for (const item of statement.items) {
    if (item.kind === 'line') { if (under) lines.push(item.row); } else under = item.kind === 'label' && heading(item.key);
  }
  return lines;
}

/** The groups of your statement by their headings' keys, each under its own heading — one the statement does not draw holds no account, and is none. */
const groupsOf = (statement: ProfitAndLoss, keys: readonly string[]): AccountGroup[] =>
  keys.flatMap((key) => statement.items.flatMap((item) => (item.kind === 'label' && item.key === key ? [{ key, name: item.name, accounts: linesUnder(statement, (at) => at === key).map(named) }] : [])));

/** A statement's bottom line, by its row's key — a statement without it is refused by name. */
function bottomOf(statement: ProfitAndLoss, key: string): PnlRow {
  for (const item of statement.items) if (item.kind === 'total' && item.row.key === key) return item.row;
  throw new HomeReportError('no-row', `the income statement holds no ${key}`);
}

/** The three places of an income statement (DASH-08, 2027-01-01: named; they stood in the statement alone until then). */
export const INCOME_PLACES: readonly ReportPlace[] = [{ head: STATEMENT_HEADS.budget, kind: 'plan' }, { head: STATEMENT_HEADS.actual, kind: 'main' }, { head: STATEMENT_HEADS.versus, kind: 'apart' }];

/** AN ACCOUNT OF AN INCOME STATEMENT, BY ITSELF (DASH-08, 2027-01-01): its plan, its actual and its variance, with no month and no trend. It opens on its entries over the span its statement was read over — on none when the books hold no line of it, or there is no such span. */
export const accountLineOf = (row: PnlRow, span: BooksSpan | null): ReportLine => ({
  key: row.key,
  name: row.name,
  months: [],
  places: [plainOf(row.budget.cents), plainOf(actualOf(row)), varianceOf(row.versus.cents)],
  trend: [],
  ask: row.books.length === 0 || span === null ? null : { row, span },
});

/** An income statement's rows, from the accounts of its two sides: `bottom` is the statement's own last row, which says the months the books were read over. Its final actual is handed back beside it, for the tie. */
function incomeOf(statement: ProfitAndLoss, bottom: PnlRow, sides: {
  readonly ins: readonly AccountGroup[];
  readonly totalIn: string;
  readonly outs: readonly AccountGroup[];
  readonly totalOut: string;
  readonly final: string;
}): { readonly report: Report; readonly actual: number } {
  const read = bottom.months.map(({ cents }) => cents !== null);
  const sumsOf = (accounts: readonly Account[], what: string): Sums => ({
    plan: knownOf(accounts.map(({ row }) => row.budget.cents), `the plan of ${what}`),
    actual: sumOf(accounts.map(({ row }) => actualOf(row)), what),
    variance: knownOf(accounts.map(({ row }) => row.versus.cents), `the variance of ${what}`),
    months: read.map((was, at) => (was ? sumOf(known(accounts.map(({ row }) => row.months[at].cents)), what) : null)),
  });
  const rowOf = (kind: ReportRow['kind'], key: string, name: string, { plan, actual, variance, months }: Sums, lines: readonly ReportLine[]): ReportRow =>
    ({ kind, key, name, months: months.map(plainOf), places: [plainOf(plan), plainOf(actual), varianceOf(variance)], trend: known(months), ask: null, lines });
  /** An account of the statement: itself (accountLineOf), under the name given here, with its months and its trend. */
  const lineOf = ({ row, name }: Account): ReportLine => ({
    ...accountLineOf(row, statement.span),
    name,
    months: row.months.map(({ cents }) => plainOf(cents)),
    trend: row.months.flatMap(({ cents }, at) => (read[at] ? [cents === null ? 0 : cents] : [])),
  });
  /** One side: a row for each of its groups that holds an account, and what they all come to. */
  const sideOf = (groups: readonly AccountGroup[], total: string): { readonly rows: readonly ReportRow[]; readonly sums: Sums } => {
    const sums = sumsOf(groups.flatMap(({ accounts }) => accounts), total);
    return {
      rows: [
        ...groups.filter(({ accounts }) => accounts.length > 0).map(({ key, name, accounts }) => rowOf('group', key, name, sumsOf(accounts, name), accounts.map(lineOf))),
        rowOf('total', total, total, sums, []),
      ],
      sums,
    };
  };

  const ins = sideOf(sides.ins, sides.totalIn);
  const outs = sideOf(sides.outs, sides.totalOut);
  const final: Sums = {
    plan: lessOf(ins.sums.plan, outs.sums.plan, `the plan of ${sides.final}`),
    actual: whole(ins.sums.actual - outs.sums.actual, sides.final),
    variance: bothOf(ins.sums.variance, outs.sums.variance, `the variance of ${sides.final}`),
    months: ins.sums.months.map((cameIn, at) => lessOf(cameIn, outs.sums.months[at], sides.final)),
  };
  return {
    report: {
      nothing: null,
      months: statement.months,
      places: INCOME_PLACES,
      rows: [...ins.rows, ...outs.rows, rowOf('final', sides.final, sides.final, final, [])],
      note: INCOME_NOTE_WORDS,
    },
    actual: final.actual,
  };
}

/** YOUR INCOME STATEMENT CUT IN TWO: Personal — what came to you, and what you lived on — and Trading, with the trading costs the Personal book paid. Their final rows add to its bottom line, or both are refused. */
export function yourIncomesOf(yours: ProfitAndLoss): { readonly personal: Report; readonly trading: Report } {
  const bottom = bottomOf(yours, 'net income');
  const personal = incomeOf(yours, bottom, {
    ins: groupsOf(yours, ['from', 'income']),
    totalIn: TOTAL_INCOME_WORDS,
    outs: groupsOf(yours, ['homebase', 'travel']),
    totalOut: TOTAL_EXPENSES_WORDS,
    final: NET_SAVINGS_WORDS,
  });

  // The lines under trading: a Trading book's, which opens into its accounts, and the Personal book's trading costs.
  const lines = linesUnder(yours, (key) => key === 'trading');
  const isBook = (row: PnlRow): boolean => row.key.startsWith('trading\u0000');
  const books = lines.filter(isBook);
  const accounts = books.flatMap((book) => book.opens.map((row): Account => ({ row, name: books.length < 2 ? row.name : `${row.name}${NOTE_JOIN}${book.name}` })));
  const costs = lines.filter((row) => !isBook(row)).map((row): Account => ({ row, name: `${row.name}${NOTE_JOIN}${BOOK_WORDS.personal}` }));
  const trading = incomeOf(yours, bottom, {
    ins: [{ key: 'trading income', name: TRADING_INCOME_WORDS, accounts: accounts.filter(({ row }) => accountSideOf(row) === 'in') }],
    totalIn: TOTAL_TRADING_INCOME_WORDS,
    outs: [{ key: 'trading costs', name: TRADING_SPENDING_TITLE, accounts: [...accounts.filter(({ row }) => accountSideOf(row) === 'out'), ...costs] }],
    totalOut: TOTAL_TRADING_COSTS_WORDS,
    final: NET_TRADING_WORDS,
  });

  if (personal.actual + trading.actual !== actualOf(bottom)) {
    throw new HomeReportError('not-tied', `${NET_SAVINGS_WORDS} of ${functionalMoneyWords(personal.actual)} and ${NET_TRADING_WORDS} of ${functionalMoneyWords(trading.actual)} do not add to ${bottom.name}, which reads ${bottom.actual.text}`);
  }
  return { personal: personal.report, trading: trading.report };
}

/** A COMPANY'S INCOME STATEMENT: every account of its revenue in one group, then each group of its costs. Its final row is the company's own bottom line, or it is refused. */
export function companyIncomeOf(company: ProfitAndLoss): Report {
  const bottom = bottomOf(company, 'llc profit');
  const { report, actual } = incomeOf(company, bottom, {
    ins: [{ key: 'revenue', name: REVENUE_WORDS, accounts: linesUnder(company, (key) => key.startsWith('family\u0000')).map(named) }],
    totalIn: TOTAL_REVENUE_WORDS,
    outs: linesUnder(company, (key) => key === 'costs').map((group): AccountGroup => ({ key: group.key, name: group.name, accounts: group.opens.map(named) })),
    totalOut: TOTAL_EXPENSES_WORDS,
    final: NET_PROFIT_WORDS,
  });
  if (actual !== actualOf(bottom)) throw new HomeReportError('not-tied', `${NET_PROFIT_WORDS} of ${functionalMoneyWords(actual)} is not ${bottom.name}, which reads ${bottom.actual.text}`);
  return report;
}

// ── THE BALANCE SHEETS ──────────────────────────────────────────────────────

/** What is left of what is owned once what is owed is taken off: its group's name, its total's, and the last row's. */
const LEFT_WORDS: Readonly<Record<ReportBook, { readonly group: string; readonly total: string; readonly final: string }>> = {
  personal: { group: NET_WORTH_WORDS, total: 'Total net worth', final: 'Liabilities & net worth' },
  business: { group: 'Equity', total: 'Total equity', final: 'Liabilities & equity' },
  trading: { group: 'Equity', total: 'Total equity', final: 'Liabilities & equity' },
};

/** A card's row in every column: the first day's, each month's — null in one that was not read — and the second day's. With no first day, the second's alone. */
function columnsOf(row: BalanceSheetCardRow | BalanceSheetMonthRow, { first }: BalanceSheetDays): readonly (number | null)[] {
  if ('months' in row) {
    const opens = centsOf(row.start, `the start of ${row.name}`);
    return [opens, ...row.months.map(({ cents }) => cents), whole(opens + centsOf(row.change, `the change of ${row.name}`), row.name)];
  }
  const closes = centsOf(row.second, `the last day of ${row.name}`);
  return first === null ? [closes] : [centsOf(row.first, `the first day of ${row.name}`), closes];
}

/** A BALANCE SHEET, from its card, over its days — and, by month, over the dates' month columns. */
export function balanceReportOf(kind: ReportBook, card: BalanceSheetCard | BalanceSheetMonthCard, days: BalanceSheetDays, columns: readonly MonthColumn[] | null): Report {
  const { first, second } = days;
  const months = columns === null ? [] : columns.map(({ head }) => head);
  const secondHead = second.head === TODAY_WORD ? TODAY_WORD : chartDayWords(second.through, false);
  const firstHead = first === null ? [] : [chartDayWords(shiftDay(first.through, 1), false)];
  const names = [...firstHead, ...months, secondHead];

  // What is left, in every column: the card's own last row, which has a figure in each one that was read and no other.
  const left = columnsOf(card.bottom, days);
  if (left.length !== names.length) throw new HomeReportError('no-row', `the balance sheet holds ${left.length} columns, and these dates ${names.length}`);
  const over = (work: (at: number) => number): (number | null)[] => left.map((cents, at) => (cents === null ? null : work(at)));
  /** A row's figures under the months and the places: the last place is how far the second day is from the first. */
  const figuresOf = (cents: readonly (number | null)[]): Pick<ReportLine, 'months' | 'places' | 'trend' | 'ask'> => {
    if (first === null) return { months: [], places: [plainOf(cents[0])], trend: [], ask: null };
    const between = cents.slice(1, -1);
    const [opens, closes] = [cents[0], cents[cents.length - 1]];
    return { months: between.map(plainOf), places: [plainOf(opens), plainOf(closes), apartOf(lessOf(closes, opens, CHANGE_WORD))], trend: known(between), ask: null };
  };
  const lineOf = (key: string, name: string, cents: readonly (number | null)[]): ReportLine => ({ key, name, ...figuresOf(cents) });
  const rowOf = (rowKind: ReportRow['kind'], key: string, name: string, cents: readonly (number | null)[], lines: readonly ReportLine[]): ReportRow => ({ kind: rowKind, lines, ...lineOf(key, name, cents) });
  /** One of the card's groups — one the card does not draw holds no row, and comes to nothing. */
  const groupOf = (key: string, name: string, drawnAs: string): { readonly row: ReportRow; readonly cents: readonly (number | null)[] } => {
    const held: readonly (BalanceSheetCardRow | BalanceSheetMonthRow)[] = card.groups.flatMap((group) => (group.name === drawnAs ? [...group.rows] : []));
    const lines = held.map((row) => ({ key: row.key, name: row.name, cents: columnsOf(row, days) }));
    const cents = over((at) => sumOf(known(lines.map((line) => line.cents[at])), name));
    return { row: rowOf('group', key, name, cents, lines.map((line) => lineOf(line.key, line.name, line.cents))), cents };
  };

  const [owns, owes] = kind === 'personal' ? [YOU_OWN_WORDS, YOU_OWE_WORDS] : [IT_OWNS_WORDS, IT_OWES_WORDS];
  const assets = groupOf('assets', ASSETS_WORDS, owns);
  const liabilities = groupOf('liabilities', LIABILITIES_WORDS, owes);
  const words = LEFT_WORDS[kind];
  const together = left.map((cents, at) => bothOf(liabilities.cents[at], cents, words.final));
  for (const [at, cents] of together.entries()) {
    if (cents !== assets.cents[at]) throw new HomeReportError('not-tied', `under ${names[at]}, ${LIABILITIES_WORDS} of ${plainOf(liabilities.cents[at]).text} and ${words.group} of ${plainOf(left[at]).text} do not add to ${ASSETS_WORDS}, which read ${plainOf(assets.cents[at]).text}`);
  }

  const opened = first === null ? [] : [rowOf('group', 'left', words.group, left, [
    lineOf('opening', openingWords(first.head), left.map((cents) => (cents === null ? null : left[0]))),
    lineOf('since', CHANGE_SINCE_WORDS, left.map((cents) => lessOf(cents, left[0], CHANGE_SINCE_WORDS))),
  ])];
  return {
    nothing: null,
    months,
    places: first === null
      ? [{ head: secondHead, kind: 'main' }]
      : [{ head: firstHead[0], kind: 'plan' }, { head: secondHead, kind: 'main' }, { head: CHANGE_WORD, kind: 'apart' }],
    rows: [
      assets.row,
      rowOf('total', 'total assets', TOTAL_ASSETS_WORDS, assets.cents, []),
      liabilities.row,
      ...opened,
      rowOf('total', 'total left', words.total, left, []),
      rowOf('final', 'final', words.final, together, []),
    ],
    note: balanceNoteWords(second.dayWords),
  };
}

// ── THE CASH FLOWS ──────────────────────────────────────────────────────────

/** A CASH FLOW, from its three activities — and, by month, over the dates' month columns. */
export function cashReportOf(kind: ReportBook, cash: CashActivities, columns: readonly MonthColumn[] | null): Report {
  if (cash.nothing !== null) return { nothing: cash.nothing };
  const { months: read, opens, closes, lines, unbalanced } = cash;
  const months = columns === null ? [] : columns;
  if (columns !== null) {
    for (const month of read) if (!columns.some((column) => column.month === month)) throw new HomeReportError('no-row', `the cash flow was read over ${month}, a month the dates hold no column for`);
  }
  const places = months.map(({ month }) => read.indexOf(month));
  const lineOf = (key: string, name: string, cents: readonly number[], over: number): ReportLine =>
    ({ key, name, months: places.map((at) => plainOf(at === -1 ? null : cents[at])), places: [plainOf(over)], trend: cents, ask: null });
  const rowOf = (rowKind: ReportRow['kind'], key: string, name: string, cents: readonly number[], over: number, opensInto: readonly ReportLine[]): ReportRow =>
    ({ kind: rowKind, lines: opensInto, ...lineOf(key, name, cents, over) });

  // The activities, and beside them the entries that do not balance; then what they all come to.
  const sumsOf = (added: readonly Pick<CashActivityLine, 'months' | 'total'>[], what: string): Pick<CashActivityLine, 'months' | 'total'> =>
    ({ months: read.map((_, at) => sumOf(added.map((line) => line.months[at]), what)), total: sumOf(added.map((line) => line.total), what) });
  const activities = CASH_ACTIVITIES.map(({ key, name }) => ({ key, name, lines: lines[key], ...sumsOf(lines[key], name) }));
  const apart = unbalanced === null ? [] : [{ ...unbalanced, lines: [] }];
  const net = sumsOf([...activities, ...apart], NET_CHANGE_WORDS);

  const tie = (when: string, opening: number, change: number, closing: number): void => {
    if (opening + change !== closing) throw new HomeReportError('not-tied', `${when}, ${OPENING_CASH_WORDS} of ${functionalMoneyWords(opening)} and ${NET_CHANGE_WORDS} of ${functionalMoneyWords(change)} do not come to ${CLOSING_CASH_WORDS}, which reads ${functionalMoneyWords(closing)}`);
  };
  for (const [at, month] of read.entries()) tie(`in ${month}`, opens[at], net.months[at], closes[at]);
  const [opening, closing] = [opens[0], closes[closes.length - 1]];
  tie('over these dates', opening, net.total, closing);

  return {
    nothing: null,
    months: months.map(({ head }) => head),
    places: [{ head: TOTAL_WORD, kind: 'main' }],
    rows: [
      rowOf('total', 'opening', OPENING_CASH_WORDS, opens, opening, []),
      ...[...activities, ...apart].map((group) => rowOf('group', group.key, group.name, group.months, group.total, group.lines.map((line) => lineOf(line.key, line.name, line.months, line.total)))),
      rowOf('total', 'net change', NET_CHANGE_WORDS, net.months, net.total, []),
      rowOf('final', 'closing', CLOSING_CASH_WORDS, closes, closing, []),
    ],
    note: kind === 'trading' ? TRADING_CASH_NOTE_WORDS : CASH_NOTE_WORDS,
  };
}

// ── THE SMALL LINE ──────────────────────────────────────────────────────────

/** The room a row's small line is drawn in, how far it keeps from each edge, and how wide its stroke is. */
export const TREND_LINE = { width: 82, height: 24, edge: 2, stroke: 1.6 } as const;

/** A trend drawn for that room, the largest figure at the top — in the middle when it is one figure all along. Null under two months. */
export function trendPathOf(trend: readonly number[]): string | null {
  if (trend.length < 2) return null;
  const { width, height, edge } = TREND_LINE;
  const highest = Math.max(...trend);
  const lowest = Math.min(...trend);
  return linePathOf(trend.map((cents, i) => ({
    x: edge + (i * (width - 2 * edge)) / (trend.length - 1),
    y: edge + (height - 2 * edge) * (highest === lowest ? 0.5 : (highest - cents) / (highest - lowest)),
  })));
}

// ── A LINE'S ENTRIES ────────────────────────────────────────────────────────

/** How many entries a line's panel draws at first, and how many more each time. */
export const FIRST_ENTRIES = 25;
export const MORE_ENTRIES = 50;

/** A line's entries from the newest to the oldest — those whose description, day or amount holds what is searched for, when something is. */
export function entriesFoundOf(entries: readonly LineEntry[], search: string): readonly LineEntry[] {
  const latest = [...entries].reverse();
  const asked = search.trim().toLowerCase();
  return asked === '' ? latest : latest.filter(({ description, day, amount }) => [description, dayWords(day), amount.text].some((words) => words.toLowerCase().includes(asked)));
}

/** The days a line's entries are of, and the books' currency. */
export const lineSpanWords = ({ from, through }: BooksSpan): string =>
  `${from === through ? dayWords(from) : `${dayWords(from)}${HOME_SPAN_DASH}${dayWords(through)}`}${NOTE_JOIN}${FUNCTIONAL_CURRENCY}`;
