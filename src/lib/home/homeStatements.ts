/**
 * homeStatements — EACH BOOK'S THREE STATEMENTS ON /home, AND ONE TRUTH'S FOUR TIES, PURE (STATEMENTS-02, Alex, 2026-12-20).
 *
 * /home holds, for each Business book, its P&L, its cash flow and its balance sheet; then yours — your P&L, your cash flow
 * and your balance sheet; then One truth. The balance sheets are WORTH-01's leaf (balanceSheetCard.ts); this file works out
 * the P&Ls, the cash flows and the four ties One truth opens with, from THREE reads over the one Dates bar (homeDates.ts):
 *   · the Time tab's (GET /api/operations/ledger?from=&to= — ledgerReads.ts readLedger): BUDGET, over the bar's whole span;
 *   · the span statements (GET /api/statement?from=&through= — statementReads.ts readStatements): every book's P&L lines,
 *     equity lines and cash flow, from the book's OWN accounts, from the bar's first day through the balance sheets' second
 *     day (balanceSheetCard.ts balanceSheetDaysOf) — the books' dates. With no books day in the dates (a wholly future span:
 *     the first column's day not before the second's) it is not asked: the books hold nothing over no day;
 *   · the balance sheets (GET /api/balance-sheet?day=… — balanceSheetReads.ts readBalanceSheets): the books, and each book's
 *     sheet through the two days and today.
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
 * DRAWS AND PUT IN (R5): on a Business book, its draws are its equity accounts whose normal balance is debit
 *   (chart_of_accounts.balance_type 'D'): their debits − credits over the dates; put in is every other equity account's
 *   credits − debits, on any book. Closing entries are out of both (the span read leaves them out).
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
 *   add up to the cash rows' own movement is One truth's — never forced to fit.
 * ONE TRUTH'S FOUR TIES (R8), only when the dates hold a books day, before WORTH-01's lines (balanceSheetCard.ts oneTruthOf):
 *   T1 each cash flow's end = its cash rows on the second column, and each month in balance; T2 each Business book's profit −
 *   draws + put in = the change in Your equity; T3 Your net income + what the LLC kept + put in on your books = the change in
 *   Net worth; T4 draws out of the company = draws in (Personal 4700).
 * THE MONEY: every figure through functionalMoneyWords, a null figure as BLANK; this directory is in the books currency
 *   lane (scripts/assert-tool-registry.ts, the books currency law).
 *
 * THIS FILE IS PURE: no database, no network, no clock, no environment, no React.
 */
import { deriveAccountString } from '@/lib/accountString';
import { functionalMoneyWords } from '@/lib/books/functionalCurrency';
import { parseBudgetCode } from '@/lib/budget/days';
import type { IsoDay } from '@/lib/budget/report';
import type { BalanceSheetBook, BalanceSheetDay, BalanceSheetDays, BalanceSheetRead, TruthLine } from '@/lib/home/balanceSheetCard';
import { NOTHING_IN_DATES_WORDS, type CompareRead } from '@/lib/home/compareCards';
import type { HomeSpan } from '@/lib/home/homeDates';
import { MONTH_NAMES, NOTE_JOIN, type MonthCardAmount } from '@/lib/home/monthCards';
import { TOTAL_WORD, knownSum, strictLess, strictSum, type StatementBook, type StatementLine } from '@/lib/home/statementCard';
import { BOOK_WORDS, coaWords, ledgerSummary, type LedgerSheetRow } from '@/lib/operations/ledger';
import { LOCATION_WORDS } from '@/lib/operations/locationClass';
import { BLANK } from '@/lib/table/words';

export type HomeStatementsErrorCode = 'bad-span' | 'no-day' | 'no-book' | 'no-account' | 'not-a-code' | 'no-group' | 'wrong-group' | 'two-names' | 'two-books' | 'not-normal' | 'no-flow' | 'not-cents';

/** A read over another span, a day the balance sheets do not hold, a book one read holds and another does not, a line with no account, a code no rule reads or no group holds, a line on the wrong side, an account named two ways, rows that name no book, a normal balance other than D or C, a missing cash flow, or a sum past whole cents: refused by name. */
export class HomeStatementsError extends Error {
  readonly code: HomeStatementsErrorCode;
  constructor(code: HomeStatementsErrorCode, message: string) {
    super(`STATEMENTS: ${message}`);
    this.name = 'HomeStatementsError';
    this.code = code;
  }
}

// ── THE WORDS ───────────────────────────────────────────────────────────────

/** Each card's title, in the card at its top (the balance sheet's is balanceSheetCard.ts BALANCE_SHEET_TITLE). */
export const PNL_TITLE = 'P&L';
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
/** One truth's four ties (R8) — their words exactly. */
export const CASH_MATCHES_WORDS = 'Cash flow ↔ balance sheet: cash at the end matches';
export const BOTH_BOOKS_WORDS = ', both books';
export const cashFlowSheetWords = (bookName: string, flow: number, sheet: number): string => `${bookName}: cash flow ${functionalMoneyWords(flow)} · balance sheet ${functionalMoneyWords(sheet)}`;
export const cashFlowOutWords = (bookName: string, difference: number, month: string): string => `${bookName}: cash flow out by ${functionalMoneyWords(difference)} in ${month}`;
/** The Business book in T2's words — this word with one Business book, the book's own name with two or more. */
export const LLC_WORD = 'LLC';
export const llcTieHoldsWords = (llc: string, putIn: boolean): string => `${llc}: P&L ↔ balance sheet: profit − draws${putIn ? ' + put in' : ''} = change in your equity`;
export const llcTieWords = (llc: string, profit: number, draws: number, putIn: number, change: number): string =>
  `${llc}: profit ${functionalMoneyWords(profit)} − draws ${functionalMoneyWords(draws)}${putIn === 0 ? '' : ` + put in ${functionalMoneyWords(putIn)}`} = ${functionalMoneyWords(profit - draws + putIn)} · change in your equity ${functionalMoneyWords(change)}`;
export const youTieHoldsWords = (llcKept: boolean, putIn: boolean): string => `You: P&L ↔ balance sheet: net income${llcKept ? ' + what the LLC kept' : ''}${putIn ? ' + put in' : ''} = change in net worth`;
export const youTieWords = (net: number, kept: number | null, putIn: number, change: number): string =>
  `You: net income ${functionalMoneyWords(net)}${kept === null ? '' : ` + what the LLC kept ${functionalMoneyWords(kept)}`}${putIn === 0 ? '' : ` + put in ${functionalMoneyWords(putIn)}`} = ${functionalMoneyWords(net + (kept === null ? 0 : kept) + putIn)} · change in net worth ${functionalMoneyWords(change)}`;
export const DRAWS_TIE_HOLDS_WORDS = 'LLC ↔ you: draws out of the company = draws into your accounts';
export const drawsTieWords = (out: number, into: number): string => `LLC ↔ you: draws out ${functionalMoneyWords(out)} · draws in ${functionalMoneyWords(into)}`;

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

/** One cash flow: its key (a Business book's id, or PERSONAL_FLOW_KEY), its cash rows, its months that hold a line. */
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
function codeOf(saved: string, what: string, book: StatementBook): string {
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
function sameBooks(read: SpanStatementsRead, books: readonly BookRef[]): void {
  for (const book of books) spanBookOf(read, book);
  for (const b of read.books) if (!books.some((book) => book.id === b.id)) throw new HomeStatementsError('no-book', `the book ${JSON.stringify(b.name)} is in the statements and not on the balance sheets`);
}

/** Which side of a P&L an account is on: in (revenue, 4000–4999), out (a cost, 5000–9999), or net (a Trading book's line). */
type Side = 'in' | 'out' | 'net';

/** An account over both reads: its account string, code, side, name, budget (null: nothing planned) and actual (the sum of its lines; 0 when the books hold none). */
interface AccountFigures {
  readonly account: string;
  readonly code: string;
  readonly n: number;
  readonly side: 'in' | 'out';
  readonly name: string;
  readonly budget: number | null;
  readonly actual: number;
}

/** The side a code is on — a code outside 4000–9999 is in no group of a P&L: refused by name. */
function sideOfCode(code: string, name: string, what: string): 'in' | 'out' {
  const n = Number(code);
  if (inRange(n, REVENUE_RANGE)) return 'in';
  if (inRange(n, COST_RANGE)) return 'out';
  throw new HomeStatementsError('no-group', `${what}: ${code} (${name}) falls in no group — a P&L holds revenue 4000–4999 and costs 5000–9999`);
}

/**
 * THE ACCOUNTS of one kind of book over both reads: the Time tab's rows (already the book's) summed per account, and the
 * books' revenue and expense lines of the given books, met by account string. Drawn: an account the Time tab plans or the
 * books hold a line of. In code order. `key` keeps one Trading book's accounts apart from another's.
 */
function accountsOf(input: { readonly rows: readonly LedgerSheetRow[]; readonly books: readonly SpanBook[]; readonly type: StatementBook; readonly what: string; readonly key: string }): AccountFigures[] {
  const { rows, books, type, what, key } = input;
  const held = new Map<string, { code: string; side: 'in' | 'out'; names: string[]; budget: number | null; held: boolean; actual: number }>();
  const holdOf = (code: string, side: 'in' | 'out'): { code: string; side: 'in' | 'out'; names: string[]; budget: number | null; held: boolean; actual: number } => {
    const account = deriveAccountString({ entityType: type, code });
    const known = held.get(account);
    if (known !== undefined) return known;
    const fresh = { code, side, names: [] as string[], budget: null as number | null, held: false, actual: 0 };
    held.set(account, fresh);
    return fresh;
  };
  const nameIt = (hold: { names: string[] }, name: string | null): void => {
    if (name !== null && !hold.names.includes(name)) hold.names.push(name);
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
        const code = codeOf(line.code, `${what}: the books' ${revenue ? 'revenue' : 'expense'} line ${JSON.stringify(line.name)} has the code`, type);
        const side = sideOfCode(code, line.name, what);
        if ((side === 'in') !== revenue) throw new HomeStatementsError('wrong-group', `${what}: the books' ${revenue ? 'revenue' : 'expense'} line ${code} (${line.name}) falls among the ${side === 'in' ? 'revenue' : 'costs'} — revenue is 4000–4999, a cost 5000–9999`);
        const hold = holdOf(code, side);
        hold.held = true;
        hold.actual = whole(hold.actual + line.cents, `${what}: account ${code}`);
        nameIt(hold, line.name);
      }
    }
  }

  // THE LINES — one per account the Time tab plans or the books hold a line of; one account, one name.
  const drawn: AccountFigures[] = [];
  for (const [account, hold] of held) {
    if (hold.budget === null && !hold.held) continue;
    if (hold.names.length > 1) throw new HomeStatementsError('two-names', `${what}: ${account} is named ${hold.names.map((name) => JSON.stringify(name)).join(' and ')} — one account, one name`);
    drawn.push({ account: `${key}${account}`, code: hold.code, n: Number(hold.code), side: hold.side, name: hold.names.length === 1 ? hold.names[0] : account, budget: hold.budget, actual: hold.actual });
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
  readonly opens: readonly PnlRow[];
}

/** What a P&L draws, in order: a heading (a family, "Costs", a group of yours), a line, or a whole row (a total, the bottom line). */
export type PnlItem =
  | { readonly kind: 'label'; readonly key: string; readonly name: string }
  | { readonly kind: 'line'; readonly row: PnlRow }
  | { readonly kind: 'total'; readonly row: PnlRow };

export interface ProfitAndLoss {
  /** The book's id, or PERSONAL_FLOW_KEY. */
  readonly key: string;
  readonly items: readonly PnlItem[];
}

/** A figure on its way into a total: its side's sign in that total (+1, or −1 for a cost in a net), its budget, actual and vs Budget. */
interface Fig {
  readonly sign: 1 | -1;
  readonly budget: number | null;
  readonly actual: number;
  readonly versus: number | null;
}

const rowOf = (key: string, name: string, budget: number | null, actual: number, versus: number | null, opens: readonly PnlRow[] = []): PnlRow =>
  ({ key, name, budget: amountOf(budget), actual: amountOf(actual), versus: amountOf(versus), opens });
const accountRowOf = (a: AccountFigures): PnlRow => rowOf(a.account, a.name, a.budget, a.actual, versusOf(a.side, a.budget, a.actual));
const figOf = (a: AccountFigures, sign: 1 | -1): Fig => ({ sign, budget: a.budget, actual: a.actual, versus: versusOf(a.side, a.budget, a.actual) });

/** A total: its figures summed, each by its sign — the budget and vs Budget over the figures that exist (knownSum). */
function totalOf(key: string, name: string, figs: readonly Fig[], opens: readonly PnlRow[] = []): PnlRow {
  return rowOf(
    key,
    name,
    knownSum(figs.map((f) => (f.budget === null ? null : f.sign * f.budget))),
    sumOf(figs.map((f) => f.sign * f.actual), name),
    knownSum(figs.map((f) => f.versus)),
    opens,
  );
}

/** A bottom line: what comes in less what goes out — its budget and vs Budget only when both sides hold one (NET IS STRICT). */
function bottomOf(key: string, name: string, ins: readonly Fig[], outs: readonly Fig[]): PnlRow {
  return rowOf(
    key,
    name,
    strictLess(knownSum(ins.map((f) => f.budget)), knownSum(outs.map((f) => f.budget))),
    whole(sumOf(ins.map((f) => f.actual), `${name} in`) - sumOf(outs.map((f) => f.actual), `${name} out`), name),
    strictSum(knownSum(ins.map((f) => f.versus)), knownSum(outs.map((f) => f.versus))),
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
 */
export function llcProfitAndLossOf(input: { readonly book: BookRef; readonly books: readonly BookRef[]; readonly time: CompareRead; readonly span: HomeSpan; readonly read: SpanStatementsRead | null }): ProfitAndLoss {
  const { book, books, time, span, read } = input;
  const what = `${book.name}'s P&L`;
  const business = ofType(books, 'sole_prop');
  const rows = timeOf(time, span).filter((row) => row.book === BOOK_WORDS.sole_prop);
  if (business.length > 1 && rows.length > 0) throw new HomeStatementsError('two-books', `${what}: your Time tab's Business rows name no book, and you have ${business.length} Business books — ${business.map((b) => b.name).join(NOTE_JOIN)}`);
  if (read !== null) sameBooks(read, books);
  const accounts = accountsOf({ rows, books: read === null ? [] : [spanBookOf(read, book)], type: 'sole_prop', what, key: `${book.id}\u0000` });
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
  items.push({ kind: 'total', row: totalOf('total revenue', TOTAL_REVENUE_WORDS, revenue.map((a) => figOf(a, 1))) });

  // COSTS — one line per cost group that holds a line, the sum of its accounts, opening into them.
  const groupLines: PnlItem[] = [];
  for (const group of COST_GROUPS) {
    const members = costs.filter((a) => inRange(a.n, group.ranges));
    if (members.length === 0) continue;
    groupLines.push({ kind: 'line', row: totalOf(`cost\u0000${group.key}`, group.name, members.map((a) => figOf(a, 1)), members.map(accountRowOf)) });
  }
  if (groupLines.length > 0) items.push({ kind: 'label', key: 'costs', name: COSTS_WORDS }, ...groupLines);

  // LLC PROFIT — always drawn.
  items.push({ kind: 'total', row: bottomOf('llc profit', LLC_PROFIT_WORDS, revenue.map((a) => figOf(a, 1)), costs.map((a) => figOf(a, 1))) });
  return { key: book.id, items };
}

/**
 * YOUR P&L (R3): every Personal book's accounts and each Trading book as a line, in the five groups, then Your net income.
 * `read` as llcProfitAndLossOf's.
 */
export function yourProfitAndLossOf(input: { readonly books: readonly BookRef[]; readonly time: CompareRead; readonly span: HomeSpan; readonly read: SpanStatementsRead | null }): ProfitAndLoss {
  const { books, time, span, read } = input;
  const what = 'Your P&L';
  const sheet = timeOf(time, span);
  if (read !== null) sameBooks(read, books);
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
  });
  const ins = mine.filter((a) => a.side === 'in');
  const outs = mine.filter((a) => a.side === 'out');
  const draws = business.length === 0 ? [] : ins.filter((a) => a.code === PERSONAL_DRAWS_CODE);
  const income = ins.filter((a) => !draws.includes(a));

  // Each Trading book as one line: its revenue − expenses, opening into its accounts — drawn when it holds an account.
  const tradingLines: { readonly row: PnlRow; readonly fig: Fig }[] = [];
  for (const book of trading) {
    const accounts = accountsOf({ rows: tradingRows, books: read === null ? [] : [spanBookOf(read, book)], type: 'trading', what: `${what} (${book.name})`, key: `${book.id}\u0000` });
    if (accounts.length === 0) continue;
    const tIns = accounts.filter((a) => a.side === 'in');
    const tOuts = accounts.filter((a) => a.side === 'out');
    const budget = strictLess(knownSum(tIns.map((a) => a.budget)), knownSum(tOuts.map((a) => a.budget)));
    const actual = whole(sumOf(tIns.map((a) => a.actual), book.name) - sumOf(tOuts.map((a) => a.actual), book.name), book.name);
    const versus = versusOf('net', budget, actual);
    tradingLines.push({ row: rowOf(`trading\u0000${book.id}`, book.name, budget, actual, versus, accounts.map(accountRowOf)), fig: { sign: 1, budget, actual, versus } });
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
    tradingCount < 2 ? null : totalOf('trading net', TRADING_NET_WORDS, [...tradingLines.map((t) => t.fig), ...tradingCosts.map((a) => figOf(a, -1))]));
  const homebase = outs.filter((a) => inRange(a.n, [[6000, 6999], [8000, 8999]]));
  group('homebase', LIFE_HOMEBASE_WORDS, homebase.map(accountRowOf), homebase.length < 2 ? null : totalOf('homebase total', HOMEBASE_TOTAL_WORDS, homebase.map((a) => figOf(a, 1))));
  const travel = outs.filter((a) => inRange(a.n, [[7000, 7999], [9000, 9999]]));
  group('travel', LIFE_TRAVEL_WORDS, travel.map(accountRowOf), travel.length < 2 ? null : totalOf('travel total', TRAVEL_TOTAL_WORDS, travel.map((a) => figOf(a, 1))));

  // YOUR NET INCOME — always drawn: every revenue line − every cost line + each Trading book's net.
  items.push({ kind: 'total', row: bottomOf('net income', YOUR_NET_INCOME_WORDS, [...ins.map((a) => figOf(a, 1)), ...tradingLines.map((t) => t.fig)], outs.map((a) => figOf(a, 1))) });
  return { key: PERSONAL_FLOW_KEY, items };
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

/** A cash flow's book or books: the Business book, or every Personal book — and its name in One truth's words. */
interface FlowBooks {
  readonly kind: 'llc' | 'personal';
  readonly ids: readonly string[];
  readonly name: string;
}

function flowBooksOf(key: string, books: readonly BookRef[]): FlowBooks {
  if (key === PERSONAL_FLOW_KEY) {
    const personal = ofType(books, 'personal');
    return { kind: 'personal', ids: personal.map((b) => b.id), name: personal.map((b) => b.name).join(NOTE_JOIN) };
  }
  const book = books.find((b) => b.id === key && b.type === 'sole_prop');
  if (book === undefined) throw new HomeStatementsError('no-flow', `a cash flow was asked for ${JSON.stringify(key)}, which is no Business book of the balance sheets`);
  return { kind: 'llc', ids: [book.id], name: book.name };
}

/** The cash flow of a key — the route answers one per Business book and one for every Personal book; one missing is refused by name. */
function flowOf(read: SpanStatementsRead, key: string, name: string): CashFlowRead {
  const flow = read.cash_flows.find((f) => f.key === key);
  if (flow === undefined) throw new HomeStatementsError('no-flow', `the statements came back without the cash flow of ${name}`);
  return flow;
}

/** The cash rows' balance on a sheet: each row's line on its book's sheet — the sum of no lines, 0, when the sheet holds none. */
function cashOnSheet(rows: readonly CashRowRead[], sheet: BalanceSheetDay, what: string): number {
  const figures: number[] = [];
  for (const row of rows) {
    const book: BalanceSheetBook | undefined = sheet.books.find((b) => b.id === row.book_id);
    if (book === undefined) throw new HomeStatementsError('no-book', `${what}: the cash row ${row.code} ${row.name} is in a book the balance sheet through ${sheet.day} does not hold`);
    for (const line of book.assets) if (line.code === row.code) figures.push(line.cents);
  }
  return sumOf(figures, `${what}: the cash on ${sheet.day}`);
}

const sheetOn = (sheets: BalanceSheetRead, day: IsoDay): BalanceSheetDay => {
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

/**
 * THE CASH FLOW (R6) of one key — a Business book's id, or PERSONAL_FLOW_KEY. `read` is the span statements, null when the
 * dates hold no books day (NOTHING_IN_DATES_WORDS); the first column's sheet gives the first month's start.
 */
export function cashFlowOf(input: { readonly key: string; readonly books: readonly BookRef[]; readonly read: SpanStatementsRead | null; readonly sheets: BalanceSheetRead; readonly days: BalanceSheetDays }): CashFlow {
  const { key, books, read, sheets, days } = input;
  if (read === null || days.first === null) return { key, heads: [], rows: [], nothing: NOTHING_IN_DATES_WORDS };
  sameBooks(read, books);
  const owner = flowBooksOf(key, books);
  const flow = flowOf(read, key, owner.name);
  if (flow.rows.length === 0) return { key, heads: [], rows: [], nothing: NO_CASH_ROW_WORDS };
  const months = cashMonthsOf(flow, owner, books, read, sheetOn(sheets, days.first.through));
  const withTotal = months.length > 1;
  const heads = [...months.map((m) => m.head), ...(withTotal ? [TOTAL_WORD] : [])];
  const across = (figure: (m: CashMonth) => number, total: number): number[] => [...months.map(figure), ...(withTotal ? [total] : [])];
  const rows: CashFlowRow[] = [];

  // Cash at the start — always drawn.
  rows.push({ key: 'start', name: CASH_START_WORDS, whole: false, figures: across((m) => m.start, months[0].start).map(balanceFigure), opens: [] });
  // The month's money, by what each entry that touched cash moved it for — a row 0 in every column not drawn.
  for (const row of FLOW_ROWS[owner.kind]) {
    const ofMonth = (m: CashMonth): number => (m.money.has(row.key) ? (m.money.get(row.key) as number) : 0);
    const cents = across(ofMonth, sumOf(months.map(ofMonth), `${owner.name}'s ${row.name}`));
    if (cents.every((c) => c === 0)) continue;
    const opens: CashFlowRow[] = [];
    if (row.key === 'other') {
      // Its accounts: the book's own first, then another book's — each by code, then name.
      const accounts = new Map<string, { readonly own: boolean; readonly code: string; readonly name: string }>();
      for (const m of months) for (const [at, held] of m.others) accounts.set(at, held);
      const order = (a: { own: boolean; code: string; name: string }, b: { own: boolean; code: string; name: string }): number =>
        Number(b.own) - Number(a.own) || (a.code < b.code ? -1 : a.code > b.code ? 1 : a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
      for (const [at, account] of [...accounts.entries()].sort(([, a], [, b]) => order(a, b))) {
        const ofAccount = (m: CashMonth): number => { const held = m.others.get(at); return held === undefined ? 0 : held.cents; };
        const figures = across(ofAccount, sumOf(months.map(ofAccount), `${owner.name}'s ${account.name}`));
        if (figures.every((c) => c === 0)) continue;
        opens.push({ key: `other\u0000${at}`, name: account.name, whole: false, figures: figures.map(moneyFigure), opens: [] });
      }
    }
    rows.push({ key: row.key, name: row.name, whole: false, figures: cents.map(moneyFigure), opens });
  }
  // Cash at the end — always drawn.
  rows.push({ key: 'end', name: CASH_END_WORDS, whole: true, figures: across((m) => m.end, months[months.length - 1].end).map(balanceFigure), opens: [] });
  return { key, heads, rows, nothing: null };
}

// ── ONE TRUTH'S FOUR TIES ───────────────────────────────────────────────────

/** A book's draws and put in over the span (R5): on a Business book its debit-normal equity accounts' debits − credits are draws; every other equity account's credits − debits are put in. A normal other than D or C is refused by name. */
function drawsAndPutInOf(book: SpanBook): { readonly draws: number; readonly putIn: number } {
  const draws: number[] = [];
  const putIn: number[] = [];
  for (const line of book.equity) {
    if (line.normal !== 'D' && line.normal !== 'C') throw new HomeStatementsError('not-normal', `${book.name}: the equity account ${line.code} ${line.name} has the normal balance ${JSON.stringify(line.normal)} — D or C`);
    if (book.type === 'sole_prop' && line.normal === 'D') draws.push(-line.cents);
    else putIn.push(line.cents);
  }
  return { draws: sumOf(draws, `${book.name}'s draws`), putIn: sumOf(putIn, `${book.name}'s put in`) };
}

/** A book's profit over the span: its revenue lines − its expense lines. */
const profitOf = (book: SpanBook): number => whole(sumOf(book.revenue.map((l) => l.cents), `${book.name}'s revenue`) - sumOf(book.expenses.map((l) => l.cents), `${book.name}'s expenses`), `${book.name}'s profit`);

/** A book's owns − owes on a sheet. */
function ownsLessOwesOf(sheet: BalanceSheetDay, book: BookRef): number {
  const found = sheet.books.find((b) => b.id === book.id);
  if (found === undefined) throw new HomeStatementsError('no-book', `the book ${JSON.stringify(book.name)} is not on the balance sheet through ${sheet.day}`);
  return whole(found.total_assets_cents - found.total_liabilities_cents, `${book.name}'s owns − owes on ${sheet.day}`);
}

/**
 * ONE TRUTH'S FOUR TIES (R8), in order — T1 the cash flows against the balance sheets' second column, and each month out of
 * balance; T2 each Business book's P&L against its equity; T3 yours against Net worth; T4 the draws out against the draws in.
 * Only when the dates hold a books day: with no first column there is no tie, and none is drawn.
 */
export function fourTiesOf(input: { readonly books: readonly BookRef[]; readonly read: SpanStatementsRead; readonly sheets: BalanceSheetRead; readonly days: BalanceSheetDays }): TruthLine[] {
  const { books, read, sheets, days } = input;
  if (days.first === null) return [];
  sameBooks(read, books);
  const firstSheet = sheetOn(sheets, days.first.through);
  const secondSheet = sheetOn(sheets, days.second.through);
  const lines: TruthLine[] = [];
  const business = ofType(books, 'sole_prop');

  // T1 — each cash flow with a cash row: its end against its cash rows on the second column; then each month out of balance.
  const flows = [...business.map((b) => b.id), PERSONAL_FLOW_KEY].map((key) => {
    const owner = flowBooksOf(key, books);
    return { owner, flow: flowOf(read, key, owner.name) };
  }).filter(({ flow }) => flow.rows.length > 0);
  const off: TruthLine[] = [];
  const outOfBalance: TruthLine[] = [];
  for (const { owner, flow } of flows) {
    const months = cashMonthsOf(flow, owner, books, read, firstSheet);
    const end = months[months.length - 1].end;
    const sheet = cashOnSheet(flow.rows, secondSheet, `${owner.name}'s cash flow`);
    if (end !== sheet) off.push({ holds: false, words: cashFlowSheetWords(owner.name, end, sheet) });
    for (const m of months) if (m.difference !== 0) outOfBalance.push({ holds: false, words: cashFlowOutWords(owner.name, m.difference, m.head) });
  }
  if (flows.length > 0) lines.push(...(off.length === 0 ? [{ holds: true, words: `${CASH_MATCHES_WORDS}${flows.length === 2 ? BOTH_BOOKS_WORDS : ''}` }] : off));
  lines.push(...outOfBalance);

  // T2 — each Business book: profit − draws + put in = the change in Your equity.
  const checked = books.map((book) => ({ book, span: spanBookOf(read, book), moved: drawsAndPutInOf(spanBookOf(read, book)) }));
  let kept = 0;
  let drawsOut = 0;
  for (const { book, span, moved } of checked.filter((c) => c.book.type === 'sole_prop')) {
    const profit = profitOf(span);
    const change = whole(ownsLessOwesOf(secondSheet, book) - ownsLessOwesOf(firstSheet, book), `${book.name}'s change in equity`);
    const llc = business.length === 1 ? LLC_WORD : book.name;
    const sum = whole(profit - moved.draws + moved.putIn, `${book.name}'s profit − draws + put in`);
    lines.push(sum === change ? { holds: true, words: llcTieHoldsWords(llc, moved.putIn !== 0) } : { holds: false, words: llcTieWords(llc, profit, moved.draws, moved.putIn, change) });
    kept = whole(kept + sum, 'what the LLC kept');
    drawsOut = whole(drawsOut + moved.draws, 'the draws out of the company');
  }

  // T3 — your net income + what the LLC kept + put in on your Personal and Trading books = the change in Net worth.
  const yours = checked.filter((c) => c.book.type === 'personal' || c.book.type === 'trading');
  const net = sumOf(yours.map((c) => profitOf(c.span)), 'your net income');
  const putIn = sumOf(yours.map((c) => c.moved.putIn), 'put in on your books');
  const worth = (sheet: BalanceSheetDay): number => sumOf(books.map((book) => ownsLessOwesOf(sheet, book)), `net worth on ${sheet.day}`);
  const change = whole(worth(secondSheet) - worth(firstSheet), 'the change in net worth');
  const llcKept = business.length > 0;
  const total = whole(net + kept + putIn, 'your net income and what you kept');
  lines.push(total === change ? { holds: true, words: youTieHoldsWords(llcKept, putIn !== 0) } : { holds: false, words: youTieWords(net, llcKept ? kept : null, putIn, change) });

  // T4 — with a Business book: the draws out of the company = the draws into your accounts (Personal 4700).
  if (llcKept) {
    const into: number[] = [];
    for (const c of checked.filter((x) => x.book.type === 'personal')) {
      for (const line of c.span.revenue) if (codeOf(line.code, `${c.book.name}: the revenue line ${JSON.stringify(line.name)} has the code`, 'personal') === PERSONAL_DRAWS_CODE) into.push(line.cents);
    }
    const drawsIn = sumOf(into, 'the draws into your accounts');
    lines.push(drawsOut === drawsIn ? { holds: true, words: DRAWS_TIE_HOLDS_WORDS } : { holds: false, words: drawsTieWords(drawsOut, drawsIn) });
  }
  return lines;
}
