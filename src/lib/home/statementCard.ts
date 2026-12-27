/**
 * statementCard — THE BUSINESS BOOK'S PROFIT AND LOSS ON /home, OVER THE ONE DATES BAR, PURE (STATEMENTS-01, Alex, 2026-12-20).
 * STATEMENTS-02 (Alex, 2026-12-20): no page draws this card now — /home draws each book's three statements (homeStatements.ts:
 * the LLC's profit and loss by revenue stream, from the book's own accounts, with Actual $0.00 where the books hold nothing).
 * This file keeps its card (statementCardOf, unmounted) and lends the statements its words and its sums — knownSum,
 * strictLess and strictSum, exported; its intro left with the page's prose.
 * DASH-01 (Alex, 2026-12-27): the third head's word is Variance (VARIANCE_WORDS — vs Budget until then, wherever this header
 * says it below: the figure is the one it was), and two words are new, for the statements /home draws: ACCOUNT_HEAD_WORDS,
 * the first column's head on each, and VARIANCE_NOTE_WORDS, the line under an income statement.
 *
 * One card, under the compare cards, in the place of the Business month card (MONTHCARDS-01 — the Budget report's year
 * answer for the month of the day card's day, until then): the Business book's profit and loss over the span the one Dates
 * bar holds (src/lib/home/homeDates.ts), whatever span that is. It is worked out from TWO reads over that one span —
 *   · BUDGET from the Time tab's own read (GET /api/operations/ledger?from=&to= — ledgerReads.ts readLedger);
 *   · ACTUAL from the books' income statement (GET /api/statement?book=sole_prop&from=&to= — statementReads.ts
 *     readStatement: the one statements function over the one statements read, in integer cents).
 * Every figure is the Time tab's or the books'; this file only keys, groups, sums and words them.
 *
 * THE ROWS: the sheet's rows whose book is BOOK_WORDS.sole_prop. A Personal or a Trading row, or a row with no book, is
 *   none of the card's.
 * THE LINES, by account — one line per account that holds a budget or an actual:
 *   BUDGET: ledgerSummary(rows, 'coa') — each summary line's budgetCents (ledgerTotals: the BUDGET cells summed, null when
 *     none holds one) — under the account its rows hold (ledger.ts: deriveAccountString({ entityType, code })).
 *   ACTUAL: each line of the statement, under deriveAccountString({ entityType: 'sole_prop', code }) — its code read first
 *     by the rule every saved chart code is read by (TAB13-02c, reportInputs.ts readChartCode: parseBudgetCode with the
 *     book's type — "5100" and "B-5100" in a Business book are one account, 5100), the rule the Time tab's account is drawn
 *     by. A code the rule cannot read is refused by name.
 *   A LINE'S NAME is the chart's name for its account — the books' line names it, and so does the Time tab (the CATEGORY
 *     cell's words, ledger.ts accountNameCellWords); an account the chart gives no name prints its account (COMPARE-01's
 *     ruling, Alex, 2026-12-11), and an account named two ways is refused by name. Lines of one account are one line, their
 *     figures summed — one account is never two lines.
 * THE GROUPS, by the four-digit code, through monthCards.ts monthCardGroupOf's B rules, in their order: Revenue 4000–4999,
 *   Cost of revenue (COGS) 5000–5999, Operating 6000–8999, Travel 9000–9999. A code in no group — one outside 4000–9999 —
 *   throws by name, as monthCards.ts does, whether its line is drawn or not. The books' revenue lines are Revenue's and
 *   their expense lines a cost group's; anything else is refused by name. A group with no line is not drawn, as on the
 *   month cards; its lines keep their codes' order.
 * PER LINE: Budget, Actual and vs Budget — revenue: actual − budget; a cost: budget − actual — so + is better; blank when
 *   either side is blank (links.ts variance, as report.ts reads it). BLANK IS NOT ZERO: a figure no row and no line holds is
 *   null, never 0.
 * THE TOTALS: each group's row — every column summed over the figures that exist, null when none does (monthCards.ts's
 *   knownSum) — then GROSS MARGIN = Revenue − Cost of revenue and PROFIT = Revenue − every cost. NET IS STRICT (report.ts,
 *   as monthCards.ts holds it): Budget and Actual are the difference only when both sides are known, and vs Budget is the
 *   revenue's vs Budget plus the costs' only when both are known — no side imputed as 0. Until the Time tab plans revenue,
 *   Revenue holds no budget, so neither does Gross margin or Profit.
 * DRAWS ARE NOT COSTS: the statement holds revenue and expense accounts alone (statements.ts incomeStatementOf); an owner's
 *   draw is equity, on no line of it, and an equity code reaching this file is in no group — refused by name.
 * THE NAME: the book's word, then the span — its first day, the Dates bar's word between, its last
 *   ("Business · 2031-05-01 to 2031-05-31"). A card with no line says NOTHING_IN_DATES_WORDS in place of the ledger.
 * UNDER THE CARD: the statements' own sentence for the accounts whose type they do not read (statements.ts
 *   unclassifiedWords) when the answer names one — said, never dropped.
 * THE SPAN is the Time tab's read's own: a statement answered over any other from → to is refused by name ('bad-span').
 * THE MONEY: every figure through functionalMoneyWords, a null figure as BLANK — monthCards.ts's way; this directory is in
 *   the books currency lane (scripts/assert-tool-registry.ts, the books currency law).
 *
 * THIS FILE IS PURE: no database, no network, no clock, no environment, no React.
 */
import { deriveAccountString } from '@/lib/accountString';
import { functionalMoneyWords } from '@/lib/books/functionalCurrency';
import { unclassifiedWords } from '@/lib/books/statements';
import { isIsoDay, parseBudgetCode } from '@/lib/budget/days';
import type { IsoDay } from '@/lib/budget/report';
import { variance } from '@/lib/calendar/links';
import { NOTHING_IN_DATES_WORDS, type CompareRead } from '@/lib/home/compareCards';
import { HOME_DATES_BETWEEN_WORD } from '@/lib/home/homeDates';
import { GROSS_MARGIN_WORDS, MONTH_CARD_GROUPS, NOTE_JOIN, monthCardGroupOf, type MonthCardAmount, type MonthCardGroupKey, type MonthCardGroupRule } from '@/lib/home/monthCards';
import { BOOK_WORDS, coaWords, ledgerSummary } from '@/lib/operations/ledger';
import { BLANK } from '@/lib/table/words';
import { LIVE_COST_HEADS } from '@/lib/wasHereWords';

export type StatementCardErrorCode = 'bad-span' | 'no-account' | 'not-a-code' | 'wrong-group' | 'two-names';

/** A read whose from → to is no span, a statement over another span, a line with no account, a code no rule reads, a line in the wrong group, or an account named two ways: refused by name. */
export class StatementCardError extends Error {
  readonly code: StatementCardErrorCode;
  constructor(code: StatementCardErrorCode, message: string) {
    super(`STATEMENT CARD: ${message}`);
    this.name = 'StatementCardError';
    this.code = code;
  }
}

// ── THE BOOK ────────────────────────────────────────────────────────────────

/** A kind of book, as the statement route takes it — one of BOOK_WORDS' keys. */
export type StatementBook = keyof typeof BOOK_WORDS;
/** The book the card reads: Business. */
export const STATEMENT_BOOK: StatementBook = 'sole_prop';
/** Its letter on the month cards, whose groups it is placed by (monthCards.ts MONTH_CARD_GROUPS). */
const STATEMENT_LETTER = 'B';

// ── THE WORDS ───────────────────────────────────────────────────────────────

/** The section's eyebrow: the book's word. */
export const STATEMENT_EYEBROW: string = BOOK_WORDS[STATEMENT_BOOK];
export const STATEMENT_TITLE = 'Profit and loss.';
// STATEMENTS-02 (2026-12-20): STATEMENT_INTRO ('Budget is your Time tab. Actual is your books. Draws are not costs.') stood on this line — no intro anywhere on /home now
/** The third column's head — + is better, on every row. DASH-01 (Alex, 2026-12-27): Variance — VERSUS_BUDGET_WORDS, vs Budget, until then; the figure under it is the figure it was. */
export const VARIANCE_WORDS = 'Variance';
/** The card's three heads, in their order: the trip page's two (wasHereWords.ts LIVE_COST_HEADS), then Variance (vs Budget until DASH-01, 2026-12-27). */
export const STATEMENT_HEADS: Readonly<{ budget: string; actual: string; versus: string }> = { budget: LIVE_COST_HEADS.budget, actual: LIVE_COST_HEADS.actual, versus: VARIANCE_WORDS };
/** DASH-01 (Alex, 2026-12-27): the first column's head on every statement of /home — the income statement, the balance sheet and the cash flow. */
export const ACCOUNT_HEAD_WORDS = 'Account';
/** DASH-01 (Alex, 2026-12-27): the one line under an income statement, which says how its Variance reads — + is better, on every row. */
export const VARIANCE_NOTE_WORDS = 'Variance shows the effect on profit or savings. Positive amounts are favorable.';
export const PROFIT_WORDS = 'Profit';
export const TOTAL_WORD = 'Total';
/** A group's total row: "Total revenue" · "Total cost of revenue (COGS)". */
export const groupTotalWords = (groupName: string): string => `${TOTAL_WORD} ${groupName.charAt(0).toLowerCase()}${groupName.slice(1)}`;
/** The card's name: the book's word, then the span, the Dates bar's word between its days — "Business · 2031-05-01 to 2031-05-31". */
export const statementCardNameOf = (from: string, to: string): string => `${BOOK_WORDS[STATEMENT_BOOK]}${NOTE_JOIN}${from} ${HOME_DATES_BETWEEN_WORD} ${to}`;
/** The statement read's failure, in words — every way that read fails is said through this (statementReads.ts), as the Time sheet's is through ledgerFailedWords. */
export const statementFailedWords = (words: string): string => `Your books could not be read — ${words}`;

// ── THE ANSWER ──────────────────────────────────────────────────────────────

/** One line of the books' income statement, as the route answers it: an account's code as the chart saved it, its name, and its figure over the span in integer cents, signed on its own type's side (statements.ts). */
export interface StatementLine {
  readonly code: string;
  readonly name: string;
  readonly cents: number;
}

/** What the card reads of the statement's answer (statementReads.ts StatementAnswer is one): the span it answered, its revenue and expense lines, and the codes of the accounts whose type the statements do not read. */
export interface StatementRead {
  readonly from: string;
  readonly to: string;
  readonly revenue: readonly StatementLine[];
  readonly expenses: readonly StatementLine[];
  readonly unclassified: readonly string[];
}

/** A row of the card: its name and its three figures — null is blank, never 0. */
export interface StatementCardRow {
  readonly name: string;
  readonly budget: MonthCardAmount;
  readonly actual: MonthCardAmount;
  readonly versus: MonthCardAmount;
}

/** One line: its account ("B-6100" — the key both reads meet on) and four-digit code, and its row. */
export interface StatementCardLine extends StatementCardRow {
  readonly account: string;
  readonly code: string;
}

export interface StatementCardGroup {
  readonly key: MonthCardGroupKey;
  readonly name: string;
  readonly lines: readonly StatementCardLine[];
  /** groupTotalWords of the group's name: each column summed over the figures that exist. */
  readonly total: StatementCardRow;
}

export interface StatementCard {
  /** The book's word, then the span. */
  readonly label: string;
  /** The reads' own span. */
  readonly from: IsoDay;
  readonly to: IsoDay;
  /** The groups that hold a line, in the B order. */
  readonly groups: readonly StatementCardGroup[];
  readonly grossMargin: StatementCardRow;
  readonly profit: StatementCardRow;
  /** NOTHING_IN_DATES_WORDS, in place of the ledger, when no line is drawn; null otherwise. */
  readonly nothing: string | null;
  /** The statements' sentence for the accounts whose type they do not read; null when the answer names none. */
  readonly unclassified: string | null;
}

// ── THE WORKINGS ────────────────────────────────────────────────────────────

/** A figure in words: functionalMoneyWords, or BLANK for null — never 0 (monthCards.ts's way). */
const amountOf = (cents: number | null): MonthCardAmount => ({ cents, text: cents === null ? BLANK : functionalMoneyWords(cents) });
/** The sum of the figures that are known; null when none is (BLANK IS NOT ZERO) — monthCards.ts knownSum's rule. STATEMENTS-02 (2026-12-20): exported — the statements sum by it. */
export function knownSum(figures: readonly (number | null)[]): number | null {
  const known = figures.filter((f): f is number => f !== null);
  return known.length === 0 ? null : known.reduce((sum, f) => sum + f);
}
/** a − b, and a + b, only when both are known (report.ts NET IS STRICT); null otherwise — no side imputed as 0. STATEMENTS-02 (2026-12-20): exported — the statements' bottom lines are strict by them. */
export const strictLess = (a: number | null, b: number | null): number | null => (a === null || b === null ? null : a - b);
export const strictSum = (a: number | null, b: number | null): number | null => (a === null || b === null ? null : a + b);
const rowOf = (name: string, budget: number | null, actual: number | null, versus: number | null): StatementCardRow => ({ name, budget: amountOf(budget), actual: amountOf(actual), versus: amountOf(versus) });

/** A saved code read by the rule every chart code is read by, for a Business book — the four digits, or refused by name. */
function fourDigitsOf(saved: string, what: string): string {
  const read = parseBudgetCode(saved, STATEMENT_BOOK);
  if (!read.ok) throw new StatementCardError('not-a-code', `${what} ${JSON.stringify(saved)} is not a Business account — ${read.detail === null ? read.reason : `${read.reason}: ${read.detail}`}`);
  return read.code;
}

/** What one account holds while both reads are walked: its code and group, the names it is given, its figures. */
interface Held {
  readonly code: string;
  readonly group: MonthCardGroupRule;
  readonly names: string[];
  budget: number | null;
  actual: number | null;
}

/**
 * THE CARD from one answer of the Time tab's read and one of the books' statement over the same span: the Business rows'
 * budget and the statement's lines, met by account, placed in the four groups, totalled, then Gross margin and Profit. A
 * read whose from → to is not a span of days, or a statement answered over another span, is refused by name.
 */
export function statementCardOf(time: CompareRead, statement: StatementRead): StatementCard {
  if (!isIsoDay(time.from) || !isIsoDay(time.to) || time.to < time.from) {
    throw new StatementCardError('bad-span', `your Time tab answered ${JSON.stringify(time.from)} → ${JSON.stringify(time.to)} — not a from and a to, in order`);
  }
  if (statement.from !== time.from || statement.to !== time.to) {
    throw new StatementCardError('bad-span', `the statement answered ${JSON.stringify(statement.from)} → ${JSON.stringify(statement.to)} — not your Time tab's own ${time.from} → ${time.to}`);
  }
  const held = new Map<string, Held>();
  const holdOf = (account: string, code: string, group: MonthCardGroupRule): Held => {
    const known = held.get(account);
    if (known !== undefined) return known;
    const fresh: Held = { code, group, names: [], budget: null, actual: null };
    held.set(account, fresh);
    return fresh;
  };
  const nameIt = (hold: Held, name: string | null): void => {
    if (name !== null && !hold.names.includes(name)) hold.names.push(name);
  };

  // BUDGET — the Time tab's Business rows, one summary line per category, each under the account its rows hold.
  const rows = time.sheet.filter((row) => row.book === BOOK_WORDS[STATEMENT_BOOK]);
  for (const line of ledgerSummary(rows, 'coa')) {
    // The line's own row — every row of a line shares its account, so the first names it.
    const named = rows.find((row) => coaWords(row) === line.key);
    if (named === undefined || named.coa === null) throw new StatementCardError('no-account', `your Time tab's Business line ${JSON.stringify(line.key)} holds no account`);
    const code = fourDigitsOf(named.coa.account, "your Time tab's account");
    // Every account has its group — a code in none is refused, drawn or not (monthCards.ts).
    const hold = holdOf(named.coa.account, code, monthCardGroupOf(STATEMENT_LETTER, { code, name: named.coa.name === null ? named.coa.account : named.coa.name }));
    hold.budget = knownSum([hold.budget, line.totals.budgetCents]);
    nameIt(hold, named.coa.name);
  }

  // ACTUAL — the books' revenue lines, then their expense lines, each under the account its code reads as.
  const booksLines = [...statement.revenue.map((line) => ({ line, revenue: true })), ...statement.expenses.map((line) => ({ line, revenue: false }))];
  for (const { line, revenue } of booksLines) {
    const code = fourDigitsOf(line.code, `the books' ${revenue ? 'revenue' : 'expense'} line ${JSON.stringify(line.name)} has the code`);
    const group = monthCardGroupOf(STATEMENT_LETTER, { code, name: line.name });
    if ((group.key === 'revenue') !== revenue) {
      throw new StatementCardError('wrong-group', `the books' ${revenue ? 'revenue' : 'expense'} line ${code} (${line.name}) falls in ${group.name} — revenue is Revenue's, an expense a cost group's`);
    }
    const hold = holdOf(deriveAccountString({ entityType: STATEMENT_BOOK, code }), code, group);
    hold.actual = knownSum([hold.actual, line.cents]);
    nameIt(hold, line.name);
  }

  // THE LINES — one per account that holds a budget or an actual; vs Budget by its group's side: + is better.
  const drawn: { readonly group: MonthCardGroupRule; readonly line: StatementCardLine; readonly budget: number | null; readonly actual: number | null; readonly versus: number | null }[] = [];
  for (const [account, hold] of held) {
    if (hold.budget === null && hold.actual === null) continue;
    if (hold.names.length > 1) throw new StatementCardError('two-names', `${account} is named ${hold.names.map((name) => JSON.stringify(name)).join(' and ')} — one account, one name`);
    const versus = hold.group.key === 'revenue' ? variance(hold.actual, hold.budget) : variance(hold.budget, hold.actual);
    const name = hold.names.length === 1 ? hold.names[0] : account;
    drawn.push({ group: hold.group, budget: hold.budget, actual: hold.actual, versus, line: { account, code: hold.code, ...rowOf(name, hold.budget, hold.actual, versus) } });
  }
  drawn.sort((a, b) => (a.line.code < b.line.code ? -1 : a.line.code > b.line.code ? 1 : 0));

  // THE GROUPS, in the B order — a group with no line is not drawn.
  const groups: StatementCardGroup[] = [];
  for (const rule of MONTH_CARD_GROUPS[STATEMENT_LETTER]) {
    const members = drawn.filter((d) => d.group.key === rule.key);
    if (members.length === 0) continue;
    groups.push({
      key: rule.key,
      name: rule.name,
      lines: members.map((d) => d.line),
      total: rowOf(groupTotalWords(rule.name), knownSum(members.map((d) => d.budget)), knownSum(members.map((d) => d.actual)), knownSum(members.map((d) => d.versus))),
    });
  }

  // GROSS MARGIN and PROFIT — NET IS STRICT, column by column.
  const sumOf = (side: 'revenue' | 'cogs' | 'costs', figure: 'budget' | 'actual' | 'versus'): number | null =>
    knownSum(drawn.filter((d) => (side === 'revenue' ? d.group.key === 'revenue' : side === 'cogs' ? d.group.key === 'cogs' : d.group.key !== 'revenue')).map((d) => d[figure]));
  const grossMargin = rowOf(GROSS_MARGIN_WORDS, strictLess(sumOf('revenue', 'budget'), sumOf('cogs', 'budget')), strictLess(sumOf('revenue', 'actual'), sumOf('cogs', 'actual')), strictSum(sumOf('revenue', 'versus'), sumOf('cogs', 'versus')));
  const profit = rowOf(PROFIT_WORDS, strictLess(sumOf('revenue', 'budget'), sumOf('costs', 'budget')), strictLess(sumOf('revenue', 'actual'), sumOf('costs', 'actual')), strictSum(sumOf('revenue', 'versus'), sumOf('costs', 'versus')));

  return {
    label: statementCardNameOf(time.from, time.to),
    from: time.from,
    to: time.to,
    groups,
    grossMargin,
    profit,
    nothing: drawn.length === 0 ? NOTHING_IN_DATES_WORDS : null,
    unclassified: statement.unclassified.length === 0 ? null : unclassifiedWords(statement.unclassified),
  };
}
