/**
 * homeStatements — EACH BOOK'S THREE STATEMENTS ON /home, PURE (STATEMENTS-02, Alex, 2026-12-20; "AND ONE TRUTH'S FOUR TIES" until
 * TRUTHOFF-01, 2026-12-21, when One truth left /home and its ties left this file).
 *
 * /home holds, for each Business book, its P&L, its cash flow and its balance sheet; then yours — your P&L, your cash flow
 * and your balance sheet (then One truth, until TRUTHOFF-01, 2026-12-21). The balance sheets are WORTH-01's leaf
 * (balanceSheetCard.ts); this file works out the P&Ls and the cash flows (and the four ties One truth opened with, until
 * TRUTHOFF-01), from THREE reads over the one Dates bar (homeDates.ts):
 *   · the Time tab's (GET /api/operations/ledger?from=&to= — ledgerReads.ts readLedger): BUDGET, over the bar's whole span;
 *   · the span statements (GET /api/statement?from=&through= — statementReads.ts readStatements): every book's P&L lines,
 *     equity lines and cash flow, from the book's OWN accounts, from the bar's first day through the balance sheets' second
 *     day (balanceSheetCard.ts balanceSheetDaysOf) — the books' dates. With no books day in the dates (a wholly future span:
 *     the first column's day not before the second's) it is not asked: the books hold nothing over no day;
 *   · the balance sheets (GET /api/balance-sheet?day=… — balanceSheetReads.ts readBalanceSheets): the books, and each book's
 *     sheet through the two days (and today, for One truth, until TRUTHOFF-01, 2026-12-21).
 * Every figure is the Time tab's or the books'; this file only keys, groups, sums and words them.
 *
 * THE P&L'S FIGURES, per line (R4): drawn when the Time tab plans it (a budget figure) or the books hold a line of it over
 *   the dates (one that nets to 0 included). BUDGET: the Time tab's rows of that book (row.book — ledger.ts BOOK_WORDS),
 *   one summary line per account (ledgerSummary(rows, 'coa') — STATEMENTS-01's way), met with the books by account string
 *   (accountString.ts deriveAccountString, the codes read by budget/days.ts parseBudgetCode with the book's type) — null
 *   (BLANK) where nothing is planned. ACTUAL: the books' lines of the account summed — the sum of no lines, 0, where the
 *   books hold none: the books' dates were read (or are no day at all) and hold nothing, so the profit shows the loss. VS BUDGET: revenue
 *   actual − budget, a cost budget − actual, a net line actual − budget — + is better — blank when the budget is blank.
 *   Groups, families and totals sum by knownSum (statementCard.ts); a bottom line's budget is its two sides' difference only
 *   when both hold one, and its vs Budget the two sides' sum only when both hold one (strictLess, strictSum — NET IS STRICT).
 * THE LLC'S P&L (R2), one per Business book (sole_prop): each revenue account its own line under its family — 4100–4199
 *   "Travel commissions", 4200–4299 "Subscriptions", 4300–4399 "Professional services", every other 4000–4999 "Other
 *   revenue" — the families in that order, the lines in code order, a family with no line not drawn; then "Total revenue",
 *   always. Under "Costs", one line per cost group — "Cost of revenue" 5000–5999, "Operating costs" 6000–8999, "Travel"
 *   9000–9999 — the sum of its accounts, drawn when it holds a line, opening into its accounts. Then "LLC profit", always.
 * YOUR P&L (R3): every Personal book, each Trading book a line. "From <the Business books' names, joined ' · '>": Personal
 *   4700 (PERSONAL_DRAWS_CODE — under Income with no Business book); "Income": every other Personal 4000–4999; "Trading":
 *   each Trading book as one line — its revenue − expenses, opening into its accounts — then every Personal 5000–5999, and
 *   "Trading net" at two lines or more; "Life · Homebase": Personal 6000–6999 and 8000–8999, "Homebase total" at two lines or
 *   more; "Life · Travel": Personal 7000–7999 and 9000–9999, "Travel total" at two lines or more — each group drawn only
 *   when it holds a line. Then "Your net income", always: every revenue line − every cost line + each Trading book's net.
 * REFUSED BY NAME (HomeStatementsError — the page says it in the card, never a thrown render): a code no group holds, a
 *   code parseBudgetCode cannot read, a revenue line in a cost group or the reverse, an account named two ways, Business
 *   rows on the Time tab with two Business books (the rows name no book) — and, by the same rule, Trading rows with two
 *   Trading books, or with none — a balance_type other than D or C, a book one read holds and another does not.
 * DRAWS AND PUT IN (R5) — TRUTHOFF-01 (2026-12-21): worked out here for One truth's ties alone, and left with them (on a
 *   Business book its draws were its equity accounts whose normal balance is debit — chart_of_accounts.balance_type 'D' —
 *   their debits − credits over the dates; put in every other equity account's credits − debits, on any book; closing
 *   entries out of both). The cash flow's "Draws to you" goes by the same normal balance, on its own lines (R6).
 * THE CASH FLOW (R6), one per Business book and one for every Personal book: the chart rows a depository bank account is
 *   tied to (the route's cash rows). One column per calendar month of the books' dates, headed with its month's three
 *   letters — its year added when the dates hold two months of one name — then "Total" at two months or more. "Cash at the
 *   start": the cash rows' balance on the balance sheets' first column, then each month's start the month before's end.
 *   The month's money: each OTHER line of the entries that touched cash, credits − debits (in is +, out is −) — the LLC's
 *   "Revenue in" (its revenue accounts), "Costs out" (its expense accounts), "Draws to you" (its draw accounts), "Other in
 *   and out"; yours "Draws from the LLC in" (Personal 4700), "Life costs out" (Personal expense accounts 6000–9999), "Other
 *   in and out". "Other in and out" opens into its accounts, an account of another book with " · " and that book's name
 *   after it. A row 0 in every column is not drawn; "Cash at the end" = the start + the cash rows' own debits − credits.
 *   No cash row: NO_CASH_ROW_WORDS and nothing else; no books day: NOTHING_IN_DATES_WORDS. A month whose other lines do not
 *   add up to the cash rows' own movement is never forced to fit — One truth named it until TRUTHOFF-01 (2026-12-21).
 * ONE TRUTH'S FOUR TIES (R8) — TRUTHOFF-01 (2026-12-21): T1 each cash flow's end against its cash rows on the second column,
 *   and each month in balance; T2 each Business book's profit − draws + put in against the change in Your equity; T3 Your
 *   net income + what the LLC kept + put in against the change in Net worth; T4 the draws out of the company against the
 *   draws in (Personal 4700) — worked out here (fourTiesOf), before WORTH-01's lines, from STATEMENTS-02 until then, and
 *   left with One truth.
 * THE ENTRIES BEHIND A LINE (LINEDRILL-01, Alex, 2026-12-22): each account remembers the books' lines that made its Actual —
 *   for each, the book's id and the code as the books saved it (BooksLine) — and its row carries them (PnlRow.books: empty for
 *   a total, a group of costs, a Trading book's own line and an account the books hold no line of); a P&L carries the span its
 *   Actual was read over (ProfitAndLoss.span: null when the dates hold no books day). lineEntriesOf meets a row's Actual with
 *   the entries /api/statement/entries answered for its books (statementReads.ts readStatementEntries, which the card's
 *   LineEntries asks): the entries in day order — or, when they do not add to the Actual, the tie's words (lineTieWords),
 *   never a list that does not add up.
 * THE MONTHS (DASH-04, 2026-12-27): when the bar's dates touch two calendar months or more (holdsMonthColumns) the page asks for
 *   each P&L by month (llcProfitAndLossByMonthOf, yourProfitAndLossByMonthOf), and the P&L holds a column for EVERY calendar
 *   month the dates touch, headed as the cash flow's months are (ProfitAndLoss.months), and each of its rows a figure under
 *   each (PnlRow.months). Those figures come from one more read of the books — GET /api/statement/months, statementReads.ts
 *   readStatementMonths, SpanMonthsRead: every book's revenue and expense lines of each calendar month of the books' dates, the
 *   first and the last month cut to those dates (spanMonthsOf). An account holds the sum of its lines in a month, null — BLANK —
 *   where the books hold none. A total, a cost group, a Trading book's own line and a bottom line hold their figures' sum in a
 *   month the books were read over, 0 when that month holds nothing. In a month the books were not read over, one after their
 *   last day, every row is null: never 0, never the plan's figure, never a share of the Actual.
 *   THE TIE: every account's months sum to its Actual exactly, or the P&L is refused by name (monthsTieWords) — and so do a
 *   total's months to its own, and a bottom line's. REFUSED BY NAME too, before any figure is worked: months read over another
 *   span than the statements', months with no statements read, statements with no months, a book of the balance sheets the
 *   months do not hold; then a line in a month the dates do not hold, and a month's line on the wrong side. A P&L asked for no
 *   month (llcProfitAndLossOf, yourProfitAndLossOf) holds none, on itself and on every row, and is the P&L it was.
 * THE CASH FLOW BY MONTH (DASH-05, 2026-12-27): over the same dates the page asks for each cash flow by month too
 *   (cashFlowByMonthOf), on the dates' own month columns (monthColumnsOf — every calendar month they touch, headed as the P&L's
 *   are; the balance sheet by month stands on them as well, balanceSheetCard.ts): the same rows, a figure under EVERY month —
 *   BLANK in one the books were not read over, one after their last day: never 0, never the last cash carried on — and each
 *   row's total: the first month's start, the money's sum, the last month's end. One working (flowWorkedOf) is under both
 *   cashFlowOf, which holds the books' own months alone and their Total, and its twin. A month read that the columns do not hold
 *   is refused by name; with no cash row, or no books day, both hand back the one cash flow of words alone.
 * ONE CARD (DASH-07, 2027-01-01): /home draws these statements as the rows of one card (homeReport.ts) and works its cash flows in three
 *   activities, from this same read (cashActivities.ts). What that leaf works by is exported here as it stood — codeOf, sameBooks, FlowBooks,
 *   flowBooksOf, flowOf, cashOnSheet, sheetOn and CashFlowInput — beside the key of the Trading books' cash flow (TRADING_FLOW_KEY), the code
 *   of their cash account (TRADING_CASH_CODE) and one function more, the side an account's own row is on (accountSideOf). No figure moved.
 * DASH-07 (2027-01-01): the cash flow as this file works it (cashFlowOf, cashFlowByMonthOf) is drawn by nothing, until a step of its own takes it out.
 * THE MONEY: every figure through functionalMoneyWords, a null figure as BLANK; this directory is in the books currency
 *   lane (scripts/assert-tool-registry.ts, the books currency law).
 *
 * THIS FILE IS PURE: no database, no network, no clock, no environment, no React.
 */
import { deriveAccountString } from '@/lib/accountString';
import { functionalMoneyWords } from '@/lib/books/functionalCurrency';
import { periodOf } from '@/lib/books/period';
import { parseBudgetCode } from '@/lib/budget/days';
import type { IsoDay } from '@/lib/budget/report';
import type { BalanceSheetBook, BalanceSheetDay, BalanceSheetDays, BalanceSheetRead, MonthColumn } from '@/lib/home/balanceSheetCard';
import { NOTHING_IN_DATES_WORDS, type CompareRead } from '@/lib/home/compareCards';
import type { HomeSpan } from '@/lib/home/homeDates';
import { MONTH_NAMES, NOTE_JOIN, type MonthCardAmount } from '@/lib/home/monthCards';
import { TOTAL_WORD, knownSum, strictLess, strictSum, type StatementBook, type StatementLine } from '@/lib/home/statementCard';
import { BOOK_WORDS, coaWords, ledgerSummary, type LedgerSheetRow } from '@/lib/operations/ledger';
import { LOCATION_WORDS } from '@/lib/operations/locationClass';
import { BLANK } from '@/lib/table/words';

export type HomeStatementsErrorCode = 'bad-span' | 'no-day' | 'no-book' | 'no-account' | 'not-a-code' | 'no-group' | 'wrong-group' | 'two-names' | 'two-books' | 'not-normal' | 'no-flow' | 'not-cents' | 'not-tied';

/** A read over another span, a day the balance sheets do not hold, a book one read holds and another does not, a line with no account, a code no rule reads or no group holds, a line on the wrong side, an account named two ways, rows that name no book, a normal balance other than D or C, a missing cash flow, a sum past whole cents, or an account whose months do not add to its Actual (DASH-04, 2026-12-27): refused by name. */
export class HomeStatementsError extends Error {
  readonly code: HomeStatementsErrorCode;
  constructor(code: HomeStatementsErrorCode, message: string) {
    super(`STATEMENTS: ${message}`);
    this.name = 'HomeStatementsError';
    this.code = code;
  }
}

// ── THE WORDS ───────────────────────────────────────────────────────────────

/** Each card's title, in the card at its top (the balance sheet's is balanceSheetCard.ts BALANCE_SHEET_TITLE). INCOMENAME-01 (Alex, 2026-12-22) — 'P&L' until then; Books' reports name the same statement Income Statement (src/components/dashboard/FinancialStatementsTab.tsx, ThreeStatementSection.tsx, ThreeStatementAnalysisTab.tsx, CPAExport.tsx). */
export const PNL_TITLE = 'Income statement';
export const CASH_FLOW_TITLE = 'Cash flow';
/** STATEMENTS-02 (Alex, 2026-12-20): the Personal account the draws you receive are booked to — no default chart uses 4700 (src/lib/coaDefaults.ts, prisma/seed-coa.ts, prisma/seed-coa-complete.ts). */
export const PERSONAL_DRAWS_CODE = '4700';
/** The LLC's revenue families, in their order — then OTHER_REVENUE_WORDS for every other 4000–4999. */
export const REVENUE_FAMILIES: readonly { readonly key: string; readonly name: string; readonly from: number; readonly to: number }[] = [
  { key: 'commissions', name: 'Travel commissions', from: 4100, to: 4199 },
  { key: 'subscriptions', name: 'Subscriptions', from: 4200, to: 4299 },
  { key: 'services', name: 'Professional services', from: 4300, to: 4399 },
];
export const OTHER_REVENUE_WORDS = 'Other revenue';
export const TOTAL_REVENUE_WORDS = 'Total revenue';
export const COSTS_WORDS = 'Costs';
/** The LLC's cost groups, in their order. */
export const COST_GROUPS: readonly { readonly key: string; readonly name: string; readonly ranges: readonly (readonly [number, number])[] }[] = [
  { key: 'cost-of-revenue', name: 'Cost of revenue', ranges: [[5000, 5999]] },
  { key: 'operating', name: 'Operating costs', ranges: [[6000, 8999]] },
  { key: 'travel', name: 'Travel', ranges: [[9000, 9999]] },
];
export const LLC_PROFIT_WORDS = 'LLC profit';
/** Your P&L's first group: the Business books the draws come from, by name. */
export const fromBooksWords = (names: readonly string[]): string => `From ${names.join(NOTE_JOIN)}`;
export const INCOME_WORDS = 'Income';
export const TRADING_WORDS = 'Trading';
export const TRADING_NET_WORDS = 'Trading net';
export const LIFE_HOMEBASE_WORDS = `Life${NOTE_JOIN}${LOCATION_WORDS.homebase}`;
export const LIFE_TRAVEL_WORDS = `Life${NOTE_JOIN}${LOCATION_WORDS.travel}`;
export const HOMEBASE_TOTAL_WORDS = `${LOCATION_WORDS.homebase} total`;
export const TRAVEL_TOTAL_WORDS = `${LOCATION_WORDS.travel} total`;
export const YOUR_NET_INCOME_WORDS = 'Your net income';
export const CASH_START_WORDS = 'Cash at the start';
export const CASH_END_WORDS = 'Cash at the end';
export const REVENUE_IN_WORDS = 'Revenue in';
export const COSTS_OUT_WORDS = 'Costs out';
export const DRAWS_TO_YOU_WORDS = 'Draws to you';
export const OTHER_IN_OUT_WORDS = 'Other in and out';
export const DRAWS_FROM_LLC_WORDS = 'Draws from the LLC in';
export const LIFE_COSTS_OUT_WORDS = 'Life costs out';
export const NO_CASH_ROW_WORDS = 'No bank account is tied to this book';
/** The key of the cash flow of every Personal book (the route's answer names a Business book's by its id). */
export const PERSONAL_FLOW_KEY = 'personal';
/** DASH-07 (2027-01-01): the key of the cash flow of every Trading book, together. */
export const TRADING_FLOW_KEY = 'trading';
/** DASH-07 (2027-01-01): a Trading book's own cash account, as the chart saves its code. Every closed trade is posted against it (src/app/api/trading/commit-to-ledger/route.ts), so its row is cash with no bank account tied to it. */
export const TRADING_CASH_CODE = '1010';
// TRUTHOFF-01 (2026-12-21): One truth's four ties' words stood here (R8 — CASH_MATCHES_WORDS and the rest) and left with them.

// ── THE READ ────────────────────────────────────────────────────────────────

/** An equity line of a book over the span: code, name, cents (credits − debits) and its chart row's normal balance as stored. */
export interface EquityLine extends StatementLine {
  readonly normal: string;
}

/** One book over the span, from its OWN accounts: its P&L lines, its equity lines, the codes whose type the statements do not read. */
export interface SpanBook {
  readonly id: string;
  readonly name: string;
  /** entities.entity_type, as stored — one of BOOK_WORDS' keys. */
  readonly type: string;
  readonly revenue: readonly StatementLine[];
  readonly expenses: readonly StatementLine[];
  readonly equity: readonly EquityLine[];
  readonly unclassified: readonly string[];
}

/** A cash row: the chart row a depository bank account is tied to — its book, code and name. */
export interface CashRowRead {
  readonly book_id: string;
  readonly code: string;
  readonly name: string;
}

/** One chart row's lines in a month, of the entries that touched cash. */
export interface CashLineRead {
  readonly book_id: string;
  readonly code: string;
  readonly name: string;
  /** chart_of_accounts.account_type, as stored. */
  readonly type: string;
  /** chart_of_accounts.balance_type, as stored. */
  readonly normal: string;
  readonly debits_cents: number;
  readonly credits_cents: number;
}

/** A month ('YYYY-MM') that holds a line: the cash rows' own debits and credits, and every other line. */
export interface CashMonthRead {
  readonly month: string;
  readonly cash_debits_cents: number;
  readonly cash_credits_cents: number;
  readonly lines: readonly CashLineRead[];
}

/** One cash flow: its key (a Business book's id, or PERSONAL_FLOW_KEY — or, DASH-07, 2027-01-01, TRADING_FLOW_KEY), its cash rows, its months that hold a line. */
export interface CashFlowRead {
  readonly key: string;
  readonly rows: readonly CashRowRead[];
  readonly months: readonly CashMonthRead[];
}

/** What the statements read of the span (statementReads.ts's checked answer is one). */
export interface SpanStatementsRead {
  readonly from: string;
  readonly through: string;
  readonly books: readonly SpanBook[];
  readonly cash_flows: readonly CashFlowRead[];
}

/** One book's revenue and expense lines of one calendar month, from its OWN accounts (DASH-04, 2026-12-27): no list is left out — a month that holds no line holds two empty ones. */
export interface BookMonthRead {
  /** 'YYYY-MM'. */
  readonly month: string;
  readonly revenue: readonly StatementLine[];
  readonly expenses: readonly StatementLine[];
}

/** One book by month: every calendar month of the span, first to last. */
export interface MonthsBook {
  readonly id: string;
  readonly name: string;
  readonly months: readonly BookMonthRead[];
}

/** What the months' read holds of the span (statementReads.ts's checked answer is one): the statements' own span, and every book by month. */
export interface SpanMonthsRead {
  readonly from: string;
  readonly through: string;
  readonly books: readonly MonthsBook[];
}

/** What a P&L asked for months is handed: the months' read — null when the dates hold no books day, and the books hold nothing over no day. */
export interface PnlMonthsInput {
  readonly read: SpanMonthsRead | null;
}

/** A book as the balance sheets name it: id, name, type. */
export interface BookRef {
  readonly id: string;
  readonly name: string;
  readonly type: string;
}

/** The caller's books, as the balance sheets read them (every day holds the same books — balanceSheetReads.ts). */
export function booksOf(sheets: BalanceSheetRead): readonly BookRef[] {
  const first = sheets.days[0];
  if (first === undefined) throw new HomeStatementsError('no-book', 'the balance sheets hold no day — no book is known');
  return first.books.map((book) => ({ id: book.id, name: book.name, type: book.type }));
}

/** The span the statements are read over: the bar's first day through the balance sheets' second day — null when the dates hold no books day (no first column). */
export function statementsSpanOf(span: HomeSpan, days: BalanceSheetDays): { readonly from: IsoDay; readonly through: IsoDay } | null {
  return days.first === null ? null : { from: span.from, through: days.second.through };
}

// ── THE MONTHS (DASH-04, 2026-12-27) ────────────────────────────────────────

/** One calendar month of a span, cut to the span's own days: its first day and its last inside it. */
export interface SpanMonth {
  /** 'YYYY-MM'. */
  readonly month: string;
  readonly from: IsoDay;
  readonly through: IsoDay;
}

/** A span's calendar months, first to last, each over its own days alone (period.ts periodOf holds a month's first day and its last): the first month opens on the span's first day, the last closes on the span's last. A first day after the last holds no month. Strings alone — no clock, no zone. */
export function spanMonthsOf(from: IsoDay, through: IsoDay): SpanMonth[] {
  if (from > through) return [];
  return monthsOf(from, through).map((month) => {
    const { period_month: opens, period_end: closes } = periodOf(Number(month.slice(0, 4)), Number(month.slice(5, 7)));
    return { month, from: from > opens ? from : opens, through: through < closes ? through : closes };
  });
}

/** Whether a P&L holds month columns over these dates: they touch two calendar months or more. */
export const holdsMonthColumns = (span: HomeSpan): boolean => monthsOf(span.from, span.to).length > 1;

/** The dates' month columns (DASH-05, 2026-12-27): every calendar month they touch, first to last, whether the books were read over it or not, each with its head — what the balance sheet and the cash flow by month stand on, as the P&L stands on its own. */
export function monthColumnsOf(span: HomeSpan): MonthColumn[] {
  const months = monthsOf(span.from, span.to);
  const heads = monthHeadsOf(months);
  return months.map((month, i) => ({ month, head: heads[i] }));
}

/** The tie of an account's months to its Actual, broken — typed once here: the account, what its months add to and what its Actual reads, each figure by the books' formatter. */
export const monthsTieWords = (account: string, sum: string, actual: string): string =>
  `${account}: its months add to ${sum}; its Actual reads ${actual}. The two reads of your books disagree — reload the page.`;

// ── THE WORKINGS ────────────────────────────────────────────────────────────

const whole = (cents: number, what: string): number => {
  if (!Number.isSafeInteger(cents)) throw new HomeStatementsError('not-cents', `${what} came to ${String(cents)}, not whole cents`);
  return cents;
};
const sumOf = (figures: readonly number[], what: string): number => whole(figures.reduce((sum, f) => sum + f, 0), what);
/** A figure in words: functionalMoneyWords, or BLANK for null — never 0 (monthCards.ts's way). */
const amountOf = (cents: number | null): MonthCardAmount => ({ cents, text: cents === null ? BLANK : functionalMoneyWords(cents) });
const typeOf = (type: string): string => type.trim().toLowerCase();
const inRange = (n: number, ranges: readonly (readonly [number, number])[]): boolean => ranges.some(([from, to]) => from <= n && n <= to);
const REVENUE_RANGE: readonly (readonly [number, number])[] = [[4000, 4999]];
const COST_RANGE: readonly (readonly [number, number])[] = [[5000, 9999]];

/** A saved code read by the rule every chart code is read by, for a book of that kind — the four digits, or refused by name. */
export function codeOf(saved: string, what: string, book: StatementBook): string {
  const read = parseBudgetCode(saved, book);
  if (!read.ok) throw new HomeStatementsError('not-a-code', `${what} ${JSON.stringify(saved)} is not a ${BOOK_WORDS[book]} account — ${read.detail === null ? read.reason : `${read.reason}: ${read.detail}`}`);
  return read.code;
}

/** The span read's book of this id — one the read does not hold is refused by name. */
function spanBookOf(read: SpanStatementsRead, book: BookRef): SpanBook {
  const found = read.books.find((b) => b.id === book.id);
  if (found === undefined) throw new HomeStatementsError('no-book', `the book ${JSON.stringify(book.name)} is on the balance sheets and not in the statements of ${read.from} to ${read.through}`);
  return found;
}

/** The span read and the balance sheets hold the same books — else refused by name, never one read's figures drawn against another's books. */
export function sameBooks(read: SpanStatementsRead, books: readonly BookRef[]): void {
  for (const book of books) spanBookOf(read, book);
  for (const b of read.books) if (!books.some((book) => book.id === b.id)) throw new HomeStatementsError('no-book', `the book ${JSON.stringify(b.name)} is in the statements and not on the balance sheets`);
}

/** A P&L's month columns (DASH-04): their months ('YYYY-MM') and heads, first to last; whether the books were read over a day of each; and the books by month. None of each when the P&L is asked for no month. */
interface PnlMonths {
  readonly months: readonly string[];
  readonly heads: readonly string[];
  readonly read: readonly boolean[];
  readonly books: readonly MonthsBook[];
}

/**
 * THE MONTH COLUMNS of a P&L (DASH-04): every calendar month the BAR's span touches, whether the books were read over it or not. The months'
 * read is the statements' twin — the same span, every book the balance sheets hold — or refused by name; with no books day there is neither,
 * and no column was read.
 */
function pnlMonthsOf(input: PnlMonthsInput | null, span: HomeSpan, read: SpanStatementsRead | null, books: readonly BookRef[], what: string): PnlMonths {
  if (input === null) return { months: [], heads: [], read: [], books: [] };
  const months = monthsOf(span.from, span.to);
  const heads = monthHeadsOf(months);
  const held = input.read;
  if (held === null) {
    if (read !== null) throw new HomeStatementsError('bad-span', `${what}: your books were read over ${read.from} to ${read.through}, and their months were not`);
    return { months, heads, read: months.map(() => false), books: [] };
  }
  if (read === null) throw new HomeStatementsError('bad-span', `${what}: the months of your books were read over ${held.from} to ${held.through}, and their statements were not`);
  if (held.from !== read.from || held.through !== read.through) throw new HomeStatementsError('bad-span', `${what}: the months of your books were read over ${held.from} to ${held.through}, not the statements' ${read.from} to ${read.through}`);
  for (const book of books) if (!held.books.some((b) => b.id === book.id)) throw new HomeStatementsError('no-book', `${what}: the book ${JSON.stringify(book.name)} is on the balance sheets and not in the months of ${held.from} to ${held.through}`);
  const over = monthsOf(held.from, held.through);
  return { months, heads, read: months.map((month) => over.includes(month)), books: held.books };
}

/** Which side of a P&L an account is on: in (revenue, 4000–4999), out (a cost, 5000–9999), or net (a Trading book's line). */
type Side = 'in' | 'out' | 'net';

/** A books line behind an account's Actual (LINEDRILL-01, 2026-12-22): the book's id and the code as the books saved it — what /api/statement/entries is asked for. */
export interface BooksLine {
  readonly book: string;
  readonly code: string;
}

/** An account over both reads: its account string, code, side, name, budget (null: nothing planned) and actual (the sum of its lines; 0 when the books hold none) — and the books lines that made the actual, each once, in the order met (LINEDRILL-01; none when the books hold none). */
interface AccountFigures {
  readonly account: string;
  readonly code: string;
  readonly n: number;
  readonly side: 'in' | 'out';
  readonly name: string;
  readonly budget: number | null;
  readonly actual: number;
  /** DASH-04 (2026-12-27): its figure in each month column — the sum of its lines in that month; null where the books hold none. */
  readonly months: readonly (number | null)[];
  readonly books: readonly BooksLine[];
}

/** The side a code is on — a code outside 4000–9999 is in no group of a P&L: refused by name. */
function sideOfCode(code: string, name: string, what: string): 'in' | 'out' {
  const n = Number(code);
  if (inRange(n, REVENUE_RANGE)) return 'in';
  if (inRange(n, COST_RANGE)) return 'out';
  throw new HomeStatementsError('no-group', `${what}: ${code} (${name}) falls in no group — an income statement holds revenue 4000–4999 and costs 5000–9999`); // INCOMENAME-01 (Alex, 2026-12-22) — 'P&L' until then; Books' reports name the same statement Income Statement (PNL_TITLE's note).
}

/** The side of an account's own row (DASH-07, 2027-01-01): in or out, by sideOfCode of the four digits its key ends in — the key of an account's row ends in its account string, and that in its code. */
export const accountSideOf = (row: PnlRow): 'in' | 'out' => sideOfCode(row.key.slice(-4), row.name, 'The income statement');

/**
 * THE ACCOUNTS of one kind of book over both reads: the Time tab's rows (already the book's) summed per account, and the
 * books' revenue and expense lines of the given books, met by account string. Drawn: an account the Time tab plans or the
 * books hold a line of. In code order. `key` keeps one Trading book's accounts apart from another's.
 * DASH-04 (2026-12-27): and, in the month columns (`plan`), the same books' lines of each month, met the same way; then THE TIE.
 */
function accountsOf(input: { readonly rows: readonly LedgerSheetRow[]; readonly books: readonly SpanBook[]; readonly type: StatementBook; readonly what: string; readonly key: string; readonly plan: PnlMonths }): AccountFigures[] {
  const { rows, books, type, what, key, plan } = input;
  const held = new Map<string, { code: string; side: 'in' | 'out'; names: string[]; budget: number | null; held: boolean; actual: number; months: (number | null)[]; books: BooksLine[] }>();
  const holdOf = (code: string, side: 'in' | 'out'): { code: string; side: 'in' | 'out'; names: string[]; budget: number | null; held: boolean; actual: number; months: (number | null)[]; books: BooksLine[] } => {
    const account = deriveAccountString({ entityType: type, code });
    const known = held.get(account);
    if (known !== undefined) return known;
    const fresh = { code, side, names: [] as string[], budget: null as number | null, held: false, actual: 0, months: plan.months.map((): number | null => null), books: [] as BooksLine[] };
    held.set(account, fresh);
    return fresh;
  };
  const nameIt = (hold: { names: string[] }, name: string | null): void => {
    if (name !== null && !hold.names.includes(name)) hold.names.push(name);
  };
  /** The account a books line falls on, its code and its side read by the one rule — a line of the span, or (DASH-04, 2026-12-27: `when`, its month in words) of a month. */
  const holdOfLine = (line: StatementLine, revenue: boolean, when: string) => {
    const kind = revenue ? 'revenue' : 'expense';
    const code = codeOf(line.code, `${what}: the books' ${kind} line ${JSON.stringify(line.name)}${when} has the code`, type);
    const side = sideOfCode(code, line.name, what);
    if ((side === 'in') !== revenue) throw new HomeStatementsError('wrong-group', `${what}: the books' ${kind} line ${code} (${line.name})${when} falls among the ${side === 'in' ? 'revenue' : 'costs'} — revenue is 4000–4999, a cost 5000–9999`);
    return holdOf(code, side);
  };

  // BUDGET — the Time tab's rows of the book, one summary line per account (STATEMENTS-01's way).
  for (const line of ledgerSummary(rows, 'coa')) {
    const named = rows.find((row) => coaWords(row) === line.key);
    if (named === undefined || named.coa === null) throw new HomeStatementsError('no-account', `${what}: your Time tab's line ${JSON.stringify(line.key)} holds no account`);
    const code = codeOf(named.coa.account, `${what}: your Time tab's account`, type);
    const hold = holdOf(code, sideOfCode(code, named.coa.name === null ? named.coa.account : named.coa.name, what));
    hold.budget = knownSum([hold.budget, line.totals.budgetCents]);
    nameIt(hold, named.coa.name);
  }

  // ACTUAL — the books' revenue lines, then their expense lines, each under the account its code reads as.
  for (const book of books) {
    for (const [lines, revenue] of [[book.revenue, true], [book.expenses, false]] as const) {
      for (const line of lines) {
        const hold = holdOfLine(line, revenue, '');
        hold.held = true;
        hold.actual = whole(hold.actual + line.cents, `${what}: account ${hold.code}`);
        // LINEDRILL-01 (2026-12-22): the line's book and its code as the books saved it — each once, in the order met.
        if (!hold.books.some((b) => b.book === book.id && b.code === line.code)) hold.books.push({ book: book.id, code: line.code });
        nameIt(hold, line.name);
      }
    }
  }

  // THE MONTHS (DASH-04, 2026-12-27) — the same books' lines of each month, each under its account in its month's column.
  for (const book of plan.books.filter((b) => books.some((own) => own.id === b.id))) {
    for (const month of book.months) {
      const at = plan.months.indexOf(month.month);
      for (const [lines, revenue] of [[month.revenue, true], [month.expenses, false]] as const) {
        for (const line of lines) {
          if (at === -1) throw new HomeStatementsError('bad-span', `${what}: the books' ${revenue ? 'revenue' : 'expense'} line ${JSON.stringify(line.name)} is in ${month.month}, a month the dates do not hold`);
          const hold = holdOfLine(line, revenue, ` in ${month.month}`);
          const was = hold.months[at];
          hold.months[at] = whole(was === null ? line.cents : was + line.cents, `${what}: account ${hold.code} in ${month.month}`);
          nameIt(hold, line.name);
        }
      }
    }
  }
  // THE TIE (DASH-04) — every account held, drawn or not: its months add to its Actual, or the P&L is refused by name.
  if (plan.read.includes(true)) {
    for (const [account, hold] of held) {
      const sum = sumOf(hold.months.flatMap((cents) => (cents === null ? [] : [cents])), `${what}: account ${hold.code} by month`);
      if (sum !== hold.actual) throw new HomeStatementsError('not-tied', `${what}: ${monthsTieWords(hold.names.length === 1 ? `${hold.code} (${hold.names[0]})` : account, functionalMoneyWords(sum), functionalMoneyWords(hold.actual))}`);
    }
  }

  // THE LINES — one per account the Time tab plans or the books hold a line of; one account, one name.
  const drawn: AccountFigures[] = [];
  for (const [account, hold] of held) {
    if (hold.budget === null && !hold.held) continue;
    if (hold.names.length > 1) throw new HomeStatementsError('two-names', `${what}: ${account} is named ${hold.names.map((name) => JSON.stringify(name)).join(' and ')} — one account, one name`);
    drawn.push({ account: `${key}${account}`, code: hold.code, n: Number(hold.code), side: hold.side, name: hold.names.length === 1 ? hold.names[0] : account, budget: hold.budget, actual: hold.actual, months: hold.months, books: hold.books });
  }
  return drawn.sort((a, b) => a.n - b.n || (a.account < b.account ? -1 : a.account > b.account ? 1 : 0));
}

/** A line's vs Budget: revenue actual − budget, a cost budget − actual, a net line actual − budget — blank when the budget is. */
const versusOf = (side: Side, budget: number | null, actual: number): number | null => (budget === null ? null : side === 'out' ? budget - actual : actual - budget);

/** A P&L row: its name, Budget · Actual · vs Budget — null is blank, never 0 — and the rows it opens into (none: it does not open). */
export interface PnlRow {
  readonly key: string;
  readonly name: string;
  readonly budget: MonthCardAmount;
  readonly actual: MonthCardAmount;
  readonly versus: MonthCardAmount;
  /** DASH-04 (2026-12-27): its figure under each month column, in the columns' order (ProfitAndLoss.months) — a blank where it holds none; no figure on a P&L asked for no month. */
  readonly months: readonly MonthCardAmount[];
  readonly opens: readonly PnlRow[];
  /** LINEDRILL-01 (2026-12-22): the books lines that made its Actual, an account's: empty for a total, a group of costs, a Trading book's own line, and an account the books hold no line of. */
  readonly books: readonly BooksLine[];
}

/** What a P&L draws, in order: a heading (a family, "Costs", a group of yours), a line, or a whole row (a total, the bottom line). */
export type PnlItem =
  | { readonly kind: 'label'; readonly key: string; readonly name: string }
  | { readonly kind: 'line'; readonly row: PnlRow }
  | { readonly kind: 'total'; readonly row: PnlRow };

/** The span a P&L's Actual was read over: the span statements' from and through (LINEDRILL-01, 2026-12-22). */
export interface BooksSpan {
  readonly from: string;
  readonly through: string;
}

export interface ProfitAndLoss {
  /** The book's id, or PERSONAL_FLOW_KEY. */
  readonly key: string;
  readonly items: readonly PnlItem[];
  /** DASH-04 (2026-12-27): its month columns' heads, first to last — none when it is asked for no month. */
  readonly months: readonly string[];
  /** LINEDRILL-01 (2026-12-22): the span its Actual was read over — null when the dates hold no books day. */
  readonly span: BooksSpan | null;
}

/** A figure on its way into a total: its side's sign in that total (+1, or −1 for a cost in a net), its budget, actual and vs Budget — and, DASH-04 (2026-12-27), its figure in each month column, null where it holds none. */
interface Fig {
  readonly sign: 1 | -1;
  readonly budget: number | null;
  readonly actual: number;
  readonly versus: number | null;
  readonly months: readonly (number | null)[];
}

// LINEDRILL-01 (2026-12-22): `opens` and `books` are each given at every call — `opens` was [] when not given until then. DASH-04 (2026-12-27): and `months`, before them.
const rowOf = (key: string, name: string, budget: number | null, actual: number, versus: number | null, months: readonly (number | null)[], opens: readonly PnlRow[], books: readonly BooksLine[]): PnlRow =>
  ({ key, name, budget: amountOf(budget), actual: amountOf(actual), versus: amountOf(versus), months: months.map((cents) => amountOf(cents)), opens, books });
const accountRowOf = (a: AccountFigures): PnlRow => rowOf(a.account, a.name, a.budget, a.actual, versusOf(a.side, a.budget, a.actual), a.months, [], a.books);
const figOf = (a: AccountFigures, sign: 1 | -1): Fig => ({ sign, budget: a.budget, actual: a.actual, versus: versusOf(a.side, a.budget, a.actual), months: a.months });

/** Some figures' sum in one month column (DASH-04), each by its sign: a figure that holds none there adds nothing, so the sum is 0 when none does. */
const monthSumOf = (figs: readonly Fig[], at: number, what: string): number =>
  sumOf(figs.flatMap((f) => { const cents = f.months[at]; return cents === null ? [] : [f.sign * cents]; }), what);
/** A worked row's figure in each month column (DASH-04): its working in a month the books were read over; null — blank, never 0 — in one they were not. */
const readMonthsOf = (plan: PnlMonths, work: (at: number) => number): (number | null)[] => plan.read.map((read, at) => (read ? work(at) : null));
/** What comes in less what goes out, in each month column (DASH-04) — a bottom line's months, and a Trading book's own line's. */
const netMonthsOf = (plan: PnlMonths, name: string, ins: readonly Fig[], outs: readonly Fig[]): (number | null)[] =>
  readMonthsOf(plan, (at) => whole(monthSumOf(ins, at, `${name} in`) - monthSumOf(outs, at, `${name} out`), name));

/** A total: its figures summed, each by its sign — the budget and vs Budget over the figures that exist (knownSum), the months over the columns the books were read over (DASH-04). */
function totalOf(plan: PnlMonths, key: string, name: string, figs: readonly Fig[], opens: readonly PnlRow[] = []): PnlRow {
  return rowOf(
    key,
    name,
    knownSum(figs.map((f) => (f.budget === null ? null : f.sign * f.budget))),
    sumOf(figs.map((f) => f.sign * f.actual), name),
    knownSum(figs.map((f) => f.versus)),
    readMonthsOf(plan, (at) => monthSumOf(figs, at, name)),
    opens,
    [], // LINEDRILL-01 (2026-12-22): a total, a cost group, holds no books line of its own — its accounts do.
  );
}

/** A bottom line: what comes in less what goes out — its budget and vs Budget only when both sides hold one (NET IS STRICT), its months where the books were read (DASH-04). */
function bottomOf(plan: PnlMonths, key: string, name: string, ins: readonly Fig[], outs: readonly Fig[]): PnlRow {
  return rowOf(
    key,
    name,
    strictLess(knownSum(ins.map((f) => f.budget)), knownSum(outs.map((f) => f.budget))),
    whole(sumOf(ins.map((f) => f.actual), `${name} in`) - sumOf(outs.map((f) => f.actual), `${name} out`), name),
    strictSum(knownSum(ins.map((f) => f.versus)), knownSum(outs.map((f) => f.versus))),
    netMonthsOf(plan, name, ins, outs),
    [],
    [], // LINEDRILL-01 (2026-12-22): a bottom line opens into nothing and holds no books line.
  );
}

/** The Time tab's read is the bar's — one over another span is refused by name. */
function timeOf(time: CompareRead, span: HomeSpan): readonly LedgerSheetRow[] {
  if (time.from !== span.from || time.to !== span.to) throw new HomeStatementsError('bad-span', `your Time tab answered ${JSON.stringify(time.from)} → ${JSON.stringify(time.to)}, not the dates' ${span.from} → ${span.to}`);
  return time.sheet;
}

/** The books of a kind, by the type each is stored with. */
const ofType = (books: readonly BookRef[], type: StatementBook): BookRef[] => books.filter((book) => book.type === type);

/**
 * THE LLC'S P&L (R2) of one Business book: its revenue by family, Total revenue, its costs by group, LLC profit. `read` is
 * the span statements — null when the dates hold no books day (the books hold nothing over no day: every actual 0).
 * DASH-04 (2026-12-27): asked for no month — it holds none, on itself and on every row; the one working below does both.
 */
export function llcProfitAndLossOf(input: { readonly book: BookRef; readonly books: readonly BookRef[]; readonly time: CompareRead; readonly span: HomeSpan; readonly read: SpanStatementsRead | null }): ProfitAndLoss {
  return llcStatementOf(input, null);
}

/** THE LLC'S P&L BY MONTH (DASH-04, 2026-12-27): the same P&L, asked for its months too — a column for every calendar month the dates touch. */
export function llcProfitAndLossByMonthOf(input: Parameters<typeof llcProfitAndLossOf>[0], months: PnlMonthsInput): ProfitAndLoss {
  return llcStatementOf(input, months);
}

/** The one working of the LLC's P&L — asked for no month (null), or for its months (DASH-04: llcProfitAndLossOf's own, until 2026-12-27). */
function llcStatementOf(input: Parameters<typeof llcProfitAndLossOf>[0], months: PnlMonthsInput | null): ProfitAndLoss {
  const { book, books, time, span, read } = input;
  const what = `${book.name}'s income statement`; // INCOMENAME-01 (Alex, 2026-12-22) — 'P&L' until then; Books' reports name the same statement Income Statement (PNL_TITLE's note).
  const business = ofType(books, 'sole_prop');
  const rows = timeOf(time, span).filter((row) => row.book === BOOK_WORDS.sole_prop);
  if (business.length > 1 && rows.length > 0) throw new HomeStatementsError('two-books', `${what}: your Time tab's Business rows name no book, and you have ${business.length} Business books — ${business.map((b) => b.name).join(NOTE_JOIN)}`);
  if (read !== null) sameBooks(read, books);
  const plan = pnlMonthsOf(months, span, read, books, what);
  const accounts = accountsOf({ rows, books: read === null ? [] : [spanBookOf(read, book)], type: 'sole_prop', what, key: `${book.id}\u0000`, plan });
  const revenue = accounts.filter((a) => a.side === 'in');
  const costs = accounts.filter((a) => a.side === 'out');
  const items: PnlItem[] = [];

  // REVENUE — each account its own line under its family, the families in their order; a family with no line not drawn.
  const familyOf = (a: AccountFigures): string => {
    const family = REVENUE_FAMILIES.find((f) => f.from <= a.n && a.n <= f.to);
    return family === undefined ? 'other' : family.key;
  };
  for (const family of [...REVENUE_FAMILIES, { key: 'other', name: OTHER_REVENUE_WORDS }]) {
    const members = revenue.filter((a) => familyOf(a) === family.key);
    if (members.length === 0) continue;
    items.push({ kind: 'label', key: `family\u0000${family.key}`, name: family.name });
    for (const a of members) items.push({ kind: 'line', row: accountRowOf(a) });
  }
  items.push({ kind: 'total', row: totalOf(plan, 'total revenue', TOTAL_REVENUE_WORDS, revenue.map((a) => figOf(a, 1))) });

  // COSTS — one line per cost group that holds a line, the sum of its accounts, opening into them.
  const groupLines: PnlItem[] = [];
  for (const group of COST_GROUPS) {
    const members = costs.filter((a) => inRange(a.n, group.ranges));
    if (members.length === 0) continue;
    groupLines.push({ kind: 'line', row: totalOf(plan, `cost\u0000${group.key}`, group.name, members.map((a) => figOf(a, 1)), members.map(accountRowOf)) });
  }
  if (groupLines.length > 0) items.push({ kind: 'label', key: 'costs', name: COSTS_WORDS }, ...groupLines);

  // LLC PROFIT — always drawn.
  items.push({ kind: 'total', row: bottomOf(plan, 'llc profit', LLC_PROFIT_WORDS, revenue.map((a) => figOf(a, 1)), costs.map((a) => figOf(a, 1))) });
  return { key: book.id, items, months: plan.heads, span: booksSpanOf(read) };
}

/**
 * YOUR P&L (R3): every Personal book's accounts and each Trading book as a line, in the five groups, then Your net income.
 * `read` as llcProfitAndLossOf's. DASH-04 (2026-12-27): asked for no month, as it is.
 */
export function yourProfitAndLossOf(input: { readonly books: readonly BookRef[]; readonly time: CompareRead; readonly span: HomeSpan; readonly read: SpanStatementsRead | null }): ProfitAndLoss {
  return yourStatementOf(input, null);
}

/** YOUR P&L BY MONTH (DASH-04, 2026-12-27): the same P&L, asked for its months too — a column for every calendar month the dates touch. */
export function yourProfitAndLossByMonthOf(input: Parameters<typeof yourProfitAndLossOf>[0], months: PnlMonthsInput): ProfitAndLoss {
  return yourStatementOf(input, months);
}

/** The one working of your P&L — asked for no month (null), or for its months (DASH-04: yourProfitAndLossOf's own, until 2026-12-27). */
function yourStatementOf(input: Parameters<typeof yourProfitAndLossOf>[0], months: PnlMonthsInput | null): ProfitAndLoss {
  const { books, time, span, read } = input;
  const what = 'Your income statement'; // INCOMENAME-01 (Alex, 2026-12-22) — 'P&L' until then; Books' reports name the same statement Income Statement (PNL_TITLE's note).
  const sheet = timeOf(time, span);
  if (read !== null) sameBooks(read, books);
  const plan = pnlMonthsOf(months, span, read, books, what);
  const business = ofType(books, 'sole_prop');
  const personal = ofType(books, 'personal');
  const trading = ofType(books, 'trading');
  const tradingRows = sheet.filter((row) => row.book === BOOK_WORDS.trading);
  if (tradingRows.length > 0 && trading.length !== 1) {
    throw new HomeStatementsError(trading.length === 0 ? 'no-book' : 'two-books', `${what}: your Time tab holds Trading rows, which name no book, and you have ${trading.length === 0 ? 'no Trading book' : `${trading.length} Trading books — ${trading.map((b) => b.name).join(NOTE_JOIN)}`}`);
  }
  const mine = accountsOf({
    rows: sheet.filter((row) => row.book === BOOK_WORDS.personal),
    books: read === null ? [] : personal.map((book) => spanBookOf(read, book)),
    type: 'personal',
    what,
    key: 'personal\u0000',
    plan,
  });
  const ins = mine.filter((a) => a.side === 'in');
  const outs = mine.filter((a) => a.side === 'out');
  const draws = business.length === 0 ? [] : ins.filter((a) => a.code === PERSONAL_DRAWS_CODE);
  const income = ins.filter((a) => !draws.includes(a));

  // Each Trading book as one line: its revenue − expenses, opening into its accounts — drawn when it holds an account.
  const tradingLines: { readonly row: PnlRow; readonly fig: Fig }[] = [];
  for (const book of trading) {
    const accounts = accountsOf({ rows: tradingRows, books: read === null ? [] : [spanBookOf(read, book)], type: 'trading', what: `${what} (${book.name})`, key: `${book.id}\u0000`, plan });
    if (accounts.length === 0) continue;
    const tIns = accounts.filter((a) => a.side === 'in');
    const tOuts = accounts.filter((a) => a.side === 'out');
    const budget = strictLess(knownSum(tIns.map((a) => a.budget)), knownSum(tOuts.map((a) => a.budget)));
    const actual = whole(sumOf(tIns.map((a) => a.actual), book.name) - sumOf(tOuts.map((a) => a.actual), book.name), book.name);
    const versus = versusOf('net', budget, actual);
    // DASH-04 (2026-12-27): its months, revenue less expenses — in its row and in its figure, so Trading net and the bottom line count them.
    const byMonth = netMonthsOf(plan, book.name, tIns.map((a) => figOf(a, 1)), tOuts.map((a) => figOf(a, 1)));
    // LINEDRILL-01 (2026-12-22): a Trading book's own line holds no books line — each account it opens into holds its own.
    tradingLines.push({ row: rowOf(`trading\u0000${book.id}`, book.name, budget, actual, versus, byMonth, accounts.map(accountRowOf), []), fig: { sign: 1, budget, actual, versus, months: byMonth } });
  }

  const items: PnlItem[] = [];
  const group = (key: string, name: string, lines: readonly PnlRow[], total: PnlRow | null): void => {
    if (lines.length === 0) return;
    items.push({ kind: 'label', key, name });
    for (const row of lines) items.push({ kind: 'line', row });
    if (total !== null) items.push({ kind: 'total', row: total });
  };
  group('from', fromBooksWords(business.map((b) => b.name)), draws.map(accountRowOf), null);
  group('income', INCOME_WORDS, income.map(accountRowOf), null);
  const tradingCosts = outs.filter((a) => inRange(a.n, [[5000, 5999]]));
  const tradingCount = tradingLines.length + tradingCosts.length;
  group('trading', TRADING_WORDS, [...tradingLines.map((t) => t.row), ...tradingCosts.map(accountRowOf)],
    tradingCount < 2 ? null : totalOf(plan, 'trading net', TRADING_NET_WORDS, [...tradingLines.map((t) => t.fig), ...tradingCosts.map((a) => figOf(a, -1))]));
  const homebase = outs.filter((a) => inRange(a.n, [[6000, 6999], [8000, 8999]]));
  group('homebase', LIFE_HOMEBASE_WORDS, homebase.map(accountRowOf), homebase.length < 2 ? null : totalOf(plan, 'homebase total', HOMEBASE_TOTAL_WORDS, homebase.map((a) => figOf(a, 1))));
  const travel = outs.filter((a) => inRange(a.n, [[7000, 7999], [9000, 9999]]));
  group('travel', LIFE_TRAVEL_WORDS, travel.map(accountRowOf), travel.length < 2 ? null : totalOf(plan, 'travel total', TRAVEL_TOTAL_WORDS, travel.map((a) => figOf(a, 1))));

  // YOUR NET INCOME — always drawn: every revenue line − every cost line + each Trading book's net.
  items.push({ kind: 'total', row: bottomOf(plan, 'net income', YOUR_NET_INCOME_WORDS, [...ins.map((a) => figOf(a, 1)), ...tradingLines.map((t) => t.fig)], outs.map((a) => figOf(a, 1))) });
  return { key: PERSONAL_FLOW_KEY, items, months: plan.heads, span: booksSpanOf(read) };
}

// ── THE ENTRIES BEHIND A LINE (LINEDRILL-01, Alex, 2026-12-22) ──────────────

/** One entry behind a books line, as /api/statement/entries answers it: its entry's id, day ('YYYY-MM-DD') and description, and its cents — signed as the statement signs the line's row. */
export interface StatementEntryRead {
  readonly id: string;
  readonly day: string;
  readonly description: string;
  readonly cents: number;
}

/** The entries behind one books line over a span (statementReads.ts's checked answer is one): the book, the code as saved, the row's name and type, the span, their sum and the entries in the books' order. */
export interface StatementEntriesRead {
  readonly book: string;
  readonly code: string;
  readonly name: string;
  readonly type: string;
  readonly from: string;
  readonly through: string;
  readonly cents: number;
  readonly entries: readonly StatementEntryRead[];
}

/** An entry as its line draws it: a key, its day ('YYYY-MM-DD'), its description and its amount in words. */
export interface LineEntry {
  readonly key: string;
  readonly day: string;
  readonly description: string;
  readonly amount: MonthCardAmount;
}

/** What a line opened draws: its entries in day order — or the tie's words, and no entry. */
export type EntriesToDraw =
  | { readonly ok: true; readonly entries: readonly LineEntry[] }
  | { readonly ok: false; readonly words: string };

/** The tie of a line to its entries, broken — typed once here: the entries' sum and what the line reads, each by the books' formatter. */
export const lineTieWords = (sum: string, actual: string): string =>
  `These entries add to ${sum}; the line reads ${actual}. The books changed after this page read them — reload the page.`;

/** The span a P&L's Actual was read over: the span statements' — none when the dates hold no books day. */
function booksSpanOf(read: SpanStatementsRead | null): BooksSpan | null {
  return read === null ? null : { from: read.from, through: read.through };
}

/**
 * THE ENTRIES TO DRAW under a line: a row's Actual and the answers for its books (one per BooksLine, in the row's order)
 * → every entry, in day order — each answer's own order kept within a day (a stable sort over the answers in turn) — when
 * the entries add to the Actual to the cent; else the tie's words and no entry, never a list that does not add up. The sum
 * is worked in BigInt: exact, never rounded. The line's Actual is in its own words (a blank Actual is one no sum equals).
 */
export function lineEntriesOf(actual: MonthCardAmount, answers: readonly StatementEntriesRead[]): EntriesToDraw {
  const all = answers.flatMap((answer) => answer.entries.map((entry, i) => ({ key: `${answer.book}\u0000${answer.code}\u0000${i}`, entry })));
  const sum = all.reduce((total, { entry }) => total + BigInt(entry.cents), BigInt(0));
  if (actual.cents === null || sum !== BigInt(actual.cents)) return { ok: false, words: lineTieWords(functionalMoneyWords(sum), actual.text) };
  const inDayOrder = [...all].sort((a, b) => (a.entry.day < b.entry.day ? -1 : a.entry.day > b.entry.day ? 1 : 0));
  return { ok: true, entries: inDayOrder.map(({ key, entry }) => ({ key, day: entry.day, description: entry.description, amount: amountOf(entry.cents) })) };
}

// ── THE CASH FLOW ───────────────────────────────────────────────────────────

/** The calendar months of the books' dates, 'YYYY-MM', first to last. */
function monthsOf(from: IsoDay, through: IsoDay): string[] {
  const months: string[] = [];
  let year = Number(from.slice(0, 4));
  let month = Number(from.slice(5, 7));
  const lastYear = Number(through.slice(0, 4));
  const lastMonth = Number(through.slice(5, 7));
  while (year < lastYear || (year === lastYear && month <= lastMonth)) {
    months.push(`${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`);
    month += 1;
    if (month > 12) { month = 1; year += 1; }
  }
  return months;
}

/** Each month's head: its three letters — its year added when the months hold two of that name. */
function monthHeadsOf(months: readonly string[]): string[] {
  const nameOf = (month: string): string => MONTH_NAMES[Number(month.slice(5, 7)) - 1].slice(0, 3);
  return months.map((month) => {
    const same = months.filter((m) => m.slice(5, 7) === month.slice(5, 7)).length;
    return same > 1 ? `${nameOf(month)} ${month.slice(0, 4)}` : nameOf(month);
  });
}

/** A cash flow's figure: its cents and words, and its tone — in (+) or out (−) on a row of money; none on the start and the end. */
export interface CashFlowFigure {
  readonly cents: number;
  readonly text: string;
  readonly tone: 'in' | 'out' | null;
}

/** A cash flow row: its name, a figure per column, whether it is the card's whole row (Cash at the end), and the rows it opens into. */
export interface CashFlowRow {
  readonly key: string;
  readonly name: string;
  readonly whole: boolean;
  readonly figures: readonly CashFlowFigure[];
  readonly opens: readonly CashFlowRow[];
}

export interface CashFlow {
  /** A Business book's id, or PERSONAL_FLOW_KEY. */
  readonly key: string;
  /** The columns' heads: each month's, then TOTAL_WORD at two months or more. */
  readonly heads: readonly string[];
  readonly rows: readonly CashFlowRow[];
  /** NO_CASH_ROW_WORDS or NOTHING_IN_DATES_WORDS in place of the rows — and nothing else; null when the rows are drawn. */
  readonly nothing: string | null;
}

/** A cash flow's figure under a month column (DASH-05, 2026-12-27): a cash flow's figure — or, in a month the books were not read over, BLANK, with no cents and no tone. */
export interface CashFlowMonthFigure {
  readonly cents: number | null;
  readonly text: string;
  readonly tone: 'in' | 'out' | null;
}

/** A cash flow row by month (DASH-05): a figure under every month column, then its total over the months read — the first one's start, the money's sum, the last one's end — and the rows it opens into. */
export interface CashFlowMonthRow {
  readonly key: string;
  readonly name: string;
  readonly whole: boolean;
  readonly months: readonly CashFlowMonthFigure[];
  readonly total: CashFlowFigure;
  readonly opens: readonly CashFlowMonthRow[];
}

/** A cash flow on the dates' month columns (DASH-05): their heads, first to last, and its rows. */
export interface CashFlowByMonth {
  /** A Business book's id, or PERSONAL_FLOW_KEY. */
  readonly key: string;
  readonly months: readonly string[];
  readonly rows: readonly CashFlowMonthRow[];
}

const balanceFigure = (cents: number): CashFlowFigure => ({ cents, text: functionalMoneyWords(cents), tone: null });
const moneyFigure = (cents: number): CashFlowFigure => (cents > 0 ? { cents, text: `+${functionalMoneyWords(cents)}`, tone: 'in' } : { cents, text: functionalMoneyWords(cents), tone: cents < 0 ? 'out' : null });

/** The rows of the month's money a cash flow draws, in order, by kind of book. */
type FlowRowKey = 'revenue' | 'costs' | 'draws' | 'draws-in' | 'life' | 'other';
const FLOW_ROWS: Readonly<Record<'llc' | 'personal', readonly { readonly key: FlowRowKey; readonly name: string }[]>> = {
  llc: [{ key: 'revenue', name: REVENUE_IN_WORDS }, { key: 'costs', name: COSTS_OUT_WORDS }, { key: 'draws', name: DRAWS_TO_YOU_WORDS }, { key: 'other', name: OTHER_IN_OUT_WORDS }],
  personal: [{ key: 'draws-in', name: DRAWS_FROM_LLC_WORDS }, { key: 'life', name: LIFE_COSTS_OUT_WORDS }, { key: 'other', name: OTHER_IN_OUT_WORDS }],
};

/** One month of a cash flow, worked out: its start, its rows' money, the other lines' accounts, its end, and how far its rows are from the cash's own movement. */
interface CashMonth {
  readonly month: string;
  readonly head: string;
  readonly start: number;
  readonly money: ReadonlyMap<FlowRowKey, number>;
  readonly others: ReadonlyMap<string, { readonly own: boolean; readonly code: string; readonly name: string; readonly cents: number }>;
  readonly end: number;
  /** The rows' sum − the cash rows' own debits − credits: 0 when the month's entries balance. */
  readonly difference: number;
}

/** A cash flow's book or books: the Business book, or every Personal book — and its name in its refusals' words (and in One truth's, until TRUTHOFF-01, 2026-12-21). */
export interface FlowBooks {
  readonly kind: 'llc' | 'personal';
  readonly ids: readonly string[];
  readonly name: string;
}

export function flowBooksOf(key: string, books: readonly BookRef[]): FlowBooks {
  if (key === PERSONAL_FLOW_KEY) {
    const personal = ofType(books, 'personal');
    return { kind: 'personal', ids: personal.map((b) => b.id), name: personal.map((b) => b.name).join(NOTE_JOIN) };
  }
  const book = books.find((b) => b.id === key && b.type === 'sole_prop');
  if (book === undefined) throw new HomeStatementsError('no-flow', `a cash flow was asked for ${JSON.stringify(key)}, which is no Business book of the balance sheets`);
  return { kind: 'llc', ids: [book.id], name: book.name };
}

/** The cash flow of a key — the route answers one per Business book and one for every Personal book; one missing is refused by name. */
export function flowOf(read: SpanStatementsRead, key: string, name: string): CashFlowRead {
  const flow = read.cash_flows.find((f) => f.key === key);
  if (flow === undefined) throw new HomeStatementsError('no-flow', `the statements came back without the cash flow of ${name}`);
  return flow;
}

/** The cash rows' balance on a sheet: each row's line on its book's sheet — the sum of no lines, 0, when the sheet holds none. */
export function cashOnSheet(rows: readonly CashRowRead[], sheet: BalanceSheetDay, what: string): number {
  const figures: number[] = [];
  for (const row of rows) {
    const book: BalanceSheetBook | undefined = sheet.books.find((b) => b.id === row.book_id);
    if (book === undefined) throw new HomeStatementsError('no-book', `${what}: the cash row ${row.code} ${row.name} is in a book the balance sheet through ${sheet.day} does not hold`);
    for (const line of book.assets) if (line.code === row.code) figures.push(line.cents);
  }
  return sumOf(figures, `${what}: the cash on ${sheet.day}`);
}

export const sheetOn = (sheets: BalanceSheetRead, day: IsoDay): BalanceSheetDay => {
  const sheet = sheets.days.find((d) => d.day === day);
  if (sheet === undefined) throw new HomeStatementsError('no-day', `the balance sheets hold no sheet through ${day}`);
  return sheet;
};

/** THE MONTHS of a cash flow: each month's start (the first the first column's cash), its rows' money from the other lines, its end and its difference. */
function cashMonthsOf(flow: CashFlowRead, owner: FlowBooks, books: readonly BookRef[], read: SpanStatementsRead, firstSheet: BalanceSheetDay): CashMonth[] {
  const months = monthsOf(read.from, read.through);
  const heads = monthHeadsOf(months);
  const bookName = (id: string): string => {
    const book = books.find((b) => b.id === id);
    if (book === undefined) throw new HomeStatementsError('no-book', `${owner.name}'s cash flow: a line is in a book the balance sheets do not hold`);
    return book.name;
  };
  const rowKeyOf = (line: CashLineRead): FlowRowKey => {
    const own = owner.ids.includes(line.book_id);
    const type = typeOf(line.type);
    if (owner.kind === 'llc') {
      if (!own) return 'other';
      if (type === 'revenue') return 'revenue';
      if (type === 'expense') return 'costs';
      if (type === 'equity') {
        if (line.normal === 'D') return 'draws';
        if (line.normal === 'C') return 'other';
        throw new HomeStatementsError('not-normal', `${owner.name}'s cash flow: the equity account ${line.code} ${line.name} has the normal balance ${JSON.stringify(line.normal)} — D or C`);
      }
      return 'other';
    }
    if (!own) return 'other';
    const code = codeOf(line.code, `${owner.name}'s cash flow: the line ${JSON.stringify(line.name)} has the code`, 'personal');
    if (code === PERSONAL_DRAWS_CODE) return 'draws-in';
    if (type === 'expense' && inRange(Number(code), [[6000, 9999]])) return 'life';
    return 'other';
  };

  let start = cashOnSheet(flow.rows, firstSheet, `${owner.name}'s cash flow`);
  return months.map((month, i) => {
    const held = flow.months.find((m) => m.month === month);
    const money = new Map<FlowRowKey, number>();
    const others = new Map<string, { own: boolean; code: string; name: string; cents: number }>();
    let moved = 0;
    let lines = 0;
    if (held !== undefined) {
      moved = whole(held.cash_debits_cents - held.cash_credits_cents, `${owner.name}'s cash in ${month}`);
      for (const line of held.lines) {
        const cents = whole(line.credits_cents - line.debits_cents, `${owner.name}'s ${line.code} in ${month}`);
        const key = rowKeyOf(line);
        money.set(key, whole((money.has(key) ? (money.get(key) as number) : 0) + cents, `${owner.name}'s ${key} in ${month}`));
        lines = whole(lines + cents, `${owner.name}'s lines in ${month}`);
        if (key === 'other') {
          const at = `${line.book_id}\u0000${line.code}\u0000${line.name}`;
          const own = owner.ids.includes(line.book_id);
          const name = own ? line.name : `${line.name}${NOTE_JOIN}${bookName(line.book_id)}`;
          const before = others.get(at);
          others.set(at, { own, code: line.code, name, cents: whole((before === undefined ? 0 : before.cents) + cents, `${owner.name}'s ${line.code} in ${month}`) });
        }
      }
    }
    const end = whole(start + moved, `${owner.name}'s cash at the end of ${month}`);
    const worked: CashMonth = { month, head: heads[i], start, money, others, end, difference: whole(lines - moved, `${owner.name}'s difference in ${month}`) };
    start = end;
    return worked;
  });
}

/** What a cash flow is worked from (cashFlowOf's own, named with DASH-05, 2026-12-27): its key, the books, the span statements — null when the dates hold no books day — and the balance sheets with their two days. */
export interface CashFlowInput {
  readonly key: string;
  readonly books: readonly BookRef[];
  readonly read: SpanStatementsRead | null;
  readonly sheets: BalanceSheetRead;
  readonly days: BalanceSheetDays;
}

/** A cash flow's row, worked (DASH-05): its cents in each month read, its total over them, and the way its figures are worded — a balance's or money's. */
interface FlowRowWorked {
  readonly key: string;
  readonly name: string;
  readonly whole: boolean;
  readonly cents: readonly number[];
  readonly total: number;
  readonly figureOf: (cents: number) => CashFlowFigure;
  readonly opens: readonly FlowRowWorked[];
}

/** A cash flow, worked (DASH-05): its book's or books' name, the months read and its rows over them — or, with no books day or no cash row, the words that stand in the rows' place. */
type FlowWorked =
  | { readonly nothing: string }
  | { readonly nothing: null; readonly name: string; readonly months: readonly CashMonth[]; readonly rows: readonly FlowRowWorked[] };

/**
 * THE CASH FLOW (R6) of one key — a Business book's id, or PERSONAL_FLOW_KEY — worked once for both its exports (DASH-05, 2026-12-27:
 * cashFlowOf's own until then). `read` is the span statements, null when the dates hold no books day (NOTHING_IN_DATES_WORDS); the first
 * column's sheet gives the first month's start.
 */
function flowWorkedOf({ key, books, read, sheets, days }: CashFlowInput): FlowWorked {
  if (read === null || days.first === null) return { nothing: NOTHING_IN_DATES_WORDS };
  sameBooks(read, books);
  const owner = flowBooksOf(key, books);
  const flow = flowOf(read, key, owner.name);
  if (flow.rows.length === 0) return { nothing: NO_CASH_ROW_WORDS };
  const months = cashMonthsOf(flow, owner, books, read, sheetOn(sheets, days.first.through));
  const rows: FlowRowWorked[] = [];

  // Cash at the start — always drawn; over all the months, the first one's.
  rows.push({ key: 'start', name: CASH_START_WORDS, whole: false, cents: months.map((m) => m.start), total: months[0].start, figureOf: balanceFigure, opens: [] });
  // The month's money, by what each entry that touched cash moved it for — a row 0 in every month not drawn.
  for (const row of FLOW_ROWS[owner.kind]) {
    const cents = months.map((m) => (m.money.has(row.key) ? (m.money.get(row.key) as number) : 0));
    const total = sumOf(cents, `${owner.name}'s ${row.name}`);
    if (cents.every((c) => c === 0)) continue;
    const opens: FlowRowWorked[] = [];
    if (row.key === 'other') {
      // Its accounts: the book's own first, then another book's — each by code, then name.
      const accounts = new Map<string, { readonly own: boolean; readonly code: string; readonly name: string }>();
      for (const m of months) for (const [at, held] of m.others) accounts.set(at, held);
      const order = (a: { own: boolean; code: string; name: string }, b: { own: boolean; code: string; name: string }): number =>
        Number(b.own) - Number(a.own) || (a.code < b.code ? -1 : a.code > b.code ? 1 : a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
      for (const [at, account] of [...accounts.entries()].sort(([, a], [, b]) => order(a, b))) {
        const ofAccount = months.map((m) => { const held = m.others.get(at); return held === undefined ? 0 : held.cents; });
        const sum = sumOf(ofAccount, `${owner.name}'s ${account.name}`);
        if (ofAccount.every((c) => c === 0)) continue;
        opens.push({ key: `other\u0000${at}`, name: account.name, whole: false, cents: ofAccount, total: sum, figureOf: moneyFigure, opens: [] });
      }
    }
    rows.push({ key: row.key, name: row.name, whole: false, cents, total, figureOf: moneyFigure, opens });
  }
  // Cash at the end — always drawn; over all the months, the last one's.
  rows.push({ key: 'end', name: CASH_END_WORDS, whole: true, cents: months.map((m) => m.end), total: months[months.length - 1].end, figureOf: balanceFigure, opens: [] });
  return { nothing: null, name: owner.name, months, rows };
}

/** A cash flow of words alone: no cash row, or no books day. */
const wordsAloneOf = (key: string, nothing: string): CashFlow => ({ key, heads: [], rows: [], nothing });

/** THE CASH FLOW of one key over the months the books were read over: a column each, then their Total at two months or more. */
export function cashFlowOf(input: CashFlowInput): CashFlow {
  const worked = flowWorkedOf(input);
  if (worked.nothing !== null) return wordsAloneOf(input.key, worked.nothing);
  const withTotal = worked.months.length > 1;
  const flowRowOf = (row: FlowRowWorked): CashFlowRow => ({ key: row.key, name: row.name, whole: row.whole, figures: (withTotal ? [...row.cents, row.total] : row.cents).map(row.figureOf), opens: row.opens.map(flowRowOf) });
  return { key: input.key, heads: [...worked.months.map((m) => m.head), ...(withTotal ? [TOTAL_WORD] : [])], rows: worked.rows.map(flowRowOf), nothing: null };
}

/**
 * THE SAME CASH FLOW ON THE DATES' MONTH COLUMNS (DASH-05, 2026-12-27): its rows, a figure under every column — BLANK in one the books were
 * not read over — and their total. A month read that the columns do not hold is refused by name; with no cash row, or no books day, the
 * cash flow of words alone, as cashFlowOf hands it back.
 */
export function cashFlowByMonthOf(input: CashFlowInput, columns: readonly MonthColumn[]): CashFlow | CashFlowByMonth {
  const worked = flowWorkedOf(input);
  if (worked.nothing !== null) return wordsAloneOf(input.key, worked.nothing);
  const read = worked.months.map((m) => m.month);
  for (const month of read) if (!columns.some((column) => column.month === month)) throw new HomeStatementsError('bad-span', `${worked.name}'s cash flow: your books were read over ${month}, a month the dates do not hold`);
  const at = columns.map((column) => read.indexOf(column.month));
  const monthRowOf = (row: FlowRowWorked): CashFlowMonthRow => ({
    key: row.key,
    name: row.name,
    whole: row.whole,
    months: at.map((i): CashFlowMonthFigure => (i === -1 ? { cents: null, text: BLANK, tone: null } : row.figureOf(row.cents[i]))),
    total: row.figureOf(row.total),
    opens: row.opens.map(monthRowOf),
  });
  return { key: input.key, months: columns.map((column) => column.head), rows: worked.rows.map(monthRowOf) };
}

// ── ONE TRUTH'S FOUR TIES ───────────────────────────────────────────────────
// TRUTHOFF-01 (2026-12-21): One truth's four ties stood here — fourTiesOf and the helpers only it read (drawsAndPutInOf,
// profitOf, ownsLessOwesOf) — and left /home with One truth.
