/**
 * monthCards — THE MONTH, PURE (MONTHCARDS-01, Alex, 2026-12-10): at the top of /home until COMPARE-01 (Alex, 2026-12-11), under the compare cards until STATEMENTS-01 (Alex, 2026-12-20); no page draws the month cards now.
 *
 * One card per book — Personal, then Business — for the month of the day card's day: what was planned (Budget) against
 * what the books hold (Actual), drawn from the Budget report's own YEAR answer (GET /api/budget/report — the read the
 * Budget tab and the month table already make). Every figure is the report's; this file only places and words them.
 *
 * THE COLUMN: the report's column whose key is the day's 'YYYY-MM' (report.ts ReportColumn). None → MonthCardsError by
 * name: the report is another year or view.
 * THE CARDS: the books of the letters the caller names ('P', 'B' — COMPARE-01, Alex, 2026-12-11: /home named 'B' alone, the Personal card the compare cards', until STATEMENTS-01, Alex, 2026-12-20; no page names a letter now), each in the report's order. 'T' is not drawn (trade metrics come later). A
 * letter with no book draws no card. A card's name is its book's label (report.ts ReportBook.label).
 * THE GROUPS, by the row's four-digit code, in this order —
 *   P: Income 4000–4999 · Fixed 8000–8999 · Living 6000–6999 · Travel 7000–7999 and 9000–9999 · Trading & investment
 *      costs 5000–5999;
 *   B: Revenue 4000–4999 · Cost of revenue (COGS) 5000–5999 · Operating 6000–8999 · Travel 9000–9999.
 *   The expense ranges are src/lib/coa/scheme.ts EXPENSE_BLOCKS'. A business book's 5000–5999 block as its cost of
 *   revenue is ruled here (Alex, 2026-12-10): cost of revenue is presented apart from operating expenses (SEC Regulation
 *   S-X Rule 5-03; ASC 705). A code in no group — or no four-digit code — throws by name.
 * THE ROWS: a row is drawn when its month cell has a budgetFull or an actual; Budget is budgetFull, Actual is actual. A
 *   group with no drawn row is not drawn; rows keep the report's order within their group.
 * THE FIGURES are the book's own totals for the column (ReportBook.totals → ColumnTotals: income, expense, net), read and
 *   never re-summed. COGS — for Gross margin alone — is the sum of the COGS rows' figures, null when none has one; Gross
 *   margin is income − COGS, null when either side is null: report.ts NET IS STRICT, and BLANK IS NOT ZERO.
 * THE TOTALS ROWS: P — Whole month (the expense total), then Net only when income has a budget or an actual figure;
 *   B — Gross margin, then Net.
 * THE HEADLINE is the expense total's budget — "a month to break even" — or, with none, NO_BUDGET_WORDS and no unit. The
 *   line under it says what the books hold so far, then the days it covers (none for a month still to come).
 * THE BAR: one part per drawn expense row whose budget is above 0, in drawn order, weighted by its cents; its ink is
 *   MONTH_CARD_INKS at the part's slot modulo five, and that row's dot wears the same ink. A row with no part has no dot.
 * THE MONEY: every figure through functionalMoneyWords, a null figure as BLANK — homeLedger.ts's way. src/lib/home is in
 *   the books currency lane (scripts/assert-tool-registry.ts, the books currency law: the lane, the refused formatter
 *   name, the empty allowance, the lane that keeps src/lib/home), and the lane writes every figure through that one
 *   formatter (MONTHCARDS-01's ruling A, 2026-12-10): a negative figure reads '-$12.00'.
 *
 * THIS FILE IS PURE: no database, no network, no clock, no environment, no React. Every word is a constant here but the
 * ledger's two heads, which are the trip page's (src/lib/wasHereWords.ts LIVE_COST_HEADS).
 */
import { functionalMoneyWords } from '@/lib/books/functionalCurrency';
import type { ColumnTotals, IsoDay, ReportBook, ReportCell, ReportColumn, ReportRow } from '@/lib/budget/report';
import type { BudgetReportResponse } from '@/lib/budget/reportInputs';
import { BLANK } from '@/lib/table/words';
import { LIVE_COST_HEADS } from '@/lib/wasHereWords';

export type MonthCardsErrorCode = 'no-month' | 'not-a-code' | 'no-group' | 'no-figures' | 'no-ink';

/** The day's month is not a column of the report, a row's code is in no group, or a column holds no figures — refused by name. */
export class MonthCardsError extends Error {
  readonly code: MonthCardsErrorCode;
  constructor(code: MonthCardsErrorCode, message: string) {
    super(`MONTH CARDS: ${message}`);
    this.name = 'MonthCardsError';
    this.code = code;
  }
}

// ── THE WORDS ───────────────────────────────────────────────────────────────

export const MONTH_CARDS_EYEBROW = 'The month';
export const MONTH_CARDS_INTRO = 'Budget is what you planned. Actual is your books.';
/** Beside the headline (the expense budget): what the month must earn to break even. */
export const MONTH_CARD_UNIT = 'a month to break even';
/** The headline when the expense total has no budget — and no unit beside it. */
export const NO_BUDGET_WORDS = 'No budget this month';
/** In place of the ledger, for a card with no drawn row. */
export const NOTHING_THIS_MONTH_WORDS = 'Nothing planned or posted this month.';
export const WHOLE_MONTH_WORDS = 'Whole month';
export const GROSS_MARGIN_WORDS = 'Gross margin';
export const NET_WORDS = 'Net';
/** The months' full names, January first — a title's; a span's month is the first three letters of its name. */
export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;
/** Between the parts of the line under the headline. */
export const NOTE_JOIN = ' · ';

/** The bar's inks, by a part's slot modulo five — the trip page's five (src/components/trip/LiveStopView.tsx LIVE_STOP_ACCOUNT_INKS), held equal by a test, not imported from the component. */
export const MONTH_CARD_INKS = ['flight', 'stay', 'entertainment', 'meals', 'sleep'] as const;
export type MonthCardInk = (typeof MONTH_CARD_INKS)[number];

// ── THE GROUPS ──────────────────────────────────────────────────────────────

export type MonthCardLetter = 'P' | 'B';
export type MonthCardGroupKey = 'income' | 'fixed' | 'living' | 'travel' | 'trading' | 'revenue' | 'cogs' | 'operating';

export interface MonthCardGroupRule {
  readonly key: MonthCardGroupKey;
  readonly name: string;
  /** Inclusive [from, to] ranges of the four-digit code. */
  readonly ranges: readonly (readonly [number, number])[];
}

/** Each card's groups, in their order (MONTHCARDS-01, Alex, 2026-12-10). B's 'cogs': cost of revenue apart from operating expenses (SEC Regulation S-X Rule 5-03; ASC 705). */
export const MONTH_CARD_GROUPS: Readonly<Record<MonthCardLetter, readonly MonthCardGroupRule[]>> = {
  P: [
    { key: 'income', name: 'Income', ranges: [[4000, 4999]] },
    { key: 'fixed', name: 'Fixed', ranges: [[8000, 8999]] },
    { key: 'living', name: 'Living', ranges: [[6000, 6999]] },
    { key: 'travel', name: 'Travel', ranges: [[7000, 7999], [9000, 9999]] },
    { key: 'trading', name: 'Trading & investment costs', ranges: [[5000, 5999]] },
  ],
  B: [
    { key: 'revenue', name: 'Revenue', ranges: [[4000, 4999]] },
    { key: 'cogs', name: 'Cost of revenue (COGS)', ranges: [[5000, 5999]] },
    { key: 'operating', name: 'Operating', ranges: [[6000, 8999]] },
    { key: 'travel', name: 'Travel', ranges: [[9000, 9999]] },
  ],
};

/** The letters a card can be asked for, 'P' first. COMPARE-01 (Alex, 2026-12-11): monthCardsOf draws the letters its caller names — it drew these two, in this order, until then. */
export const MONTH_CARD_LETTERS: readonly MonthCardLetter[] = ['P', 'B'];

const FOUR_DIGITS = /^\d{4}$/;

/** The group a row's four-digit code falls in on a letter's card; no four-digit code, or one in no group, refused by name. */
export function monthCardGroupOf(letter: MonthCardLetter, row: Pick<ReportRow, 'code' | 'name'>): MonthCardGroupRule {
  if (!FOUR_DIGITS.test(row.code)) throw new MonthCardsError('not-a-code', `${JSON.stringify(row.code)} (${row.name}) is not a four-digit code`);
  const n = Number(row.code);
  const group = MONTH_CARD_GROUPS[letter].find((g) => g.ranges.some(([from, to]) => from <= n && n <= to));
  if (group === undefined) throw new MonthCardsError('no-group', `${row.code} (${row.name}) falls in no group of the ${letter} card`);
  return group;
}

// ── THE ANSWER ──────────────────────────────────────────────────────────────

/** One figure: its cents — null is blank, never 0 — and its words. */
export interface MonthCardAmount {
  readonly cents: number | null;
  readonly text: string;
}

export interface MonthCardRow {
  readonly code: string;
  readonly name: string;
  readonly budget: MonthCardAmount;
  readonly actual: MonthCardAmount;
  /** The ink of this row's part of the bar, worn by its dot; null when it has no part. */
  readonly ink: MonthCardInk | null;
}

export interface MonthCardGroup {
  readonly key: MonthCardGroupKey;
  readonly name: string;
  readonly rows: readonly MonthCardRow[];
}

export interface MonthCardTotal {
  readonly name: string;
  readonly budget: MonthCardAmount;
  readonly actual: MonthCardAmount;
}

/** One part of the bar: a budgeted expense row's budget cents, in its ink. */
export interface MonthCardPart {
  readonly code: string;
  readonly cents: number;
  readonly ink: MonthCardInk;
}

export interface MonthCard {
  readonly entityId: string;
  readonly letter: MonthCardLetter;
  /** The book's label. */
  readonly label: string;
  /** The headline: the expense total's budget, or NO_BUDGET_WORDS. */
  readonly big: string;
  /** MONTH_CARD_UNIT beside a budget; null with none. */
  readonly unit: string | null;
  /** The line under the headline. */
  readonly note: string;
  readonly parts: readonly MonthCardPart[];
  readonly groups: readonly MonthCardGroup[];
  readonly totals: readonly MonthCardTotal[];
  /** NOTHING_THIS_MONTH_WORDS, in place of the ledger, when no row is drawn; null otherwise. */
  readonly nothing: string | null;
}

export interface MonthCards {
  readonly eyebrow: string;
  /** "May 2031." — the month's full name, its year, a full stop. */
  readonly title: string;
  readonly intro: string;
  /** The ledger's two heads — the trip page's. */
  readonly heads: Readonly<{ budget: string; actual: string }>;
  readonly cards: readonly MonthCard[];
}

// ── THE WORKINGS ────────────────────────────────────────────────────────────

/** A figure in words: functionalMoneyWords, or BLANK for null — never 0. */
const amountOf = (cents: number | null): MonthCardAmount => ({ cents, text: cents === null ? BLANK : functionalMoneyWords(cents) });

/** The sum of the figures that are known; null when none is (BLANK IS NOT ZERO). */
function knownSum(figures: readonly (number | null)[]): number | null {
  const known = figures.filter((f): f is number => f !== null);
  return known.length === 0 ? null : known.reduce((sum, f) => sum + f);
}

/** a − b only when both are known (report.ts NET IS STRICT); null otherwise — no side imputed as 0. */
const strictLess = (a: number | null, b: number | null): number | null => (a === null || b === null ? null : a - b);

/** A month's full name from its 'YYYY-MM' key or 'YYYY-MM-DD' day; a month that is not 01–12 refused by name. */
function monthNameOf(day: string): string {
  const name = MONTH_NAMES[Number(day.slice(5, 7)) - 1];
  if (name === undefined) throw new MonthCardsError('no-month', `${JSON.stringify(day)} names no month`);
  return name;
}

/** "May 1–10" — the days [from, to] of one month; one day: "May 1". */
export function spanWords(from: IsoDay, to: IsoDay): string {
  const month = monthNameOf(from).slice(0, 3);
  const first = Number(from.slice(8, 10));
  const last = Number(to.slice(8, 10));
  return first === last ? `${month} ${first}` : `${month} ${first}–${last}`;
}

/** The days a column covers so far: from its first to min(its last, the report's asOf); null for a month still to come. */
function columnSpan(column: ReportColumn, asOf: IsoDay): string | null {
  if (column.state === 'future') return null;
  return spanWords(column.from, column.to < asOf ? column.to : asOf);
}

/** "spent $A of $B so far" · with no budget "spent $A so far" · with no actual "nothing spent yet". */
function spentWords(actual: number | null, budget: number | null): string {
  if (actual === null) return 'nothing spent yet';
  return budget === null ? `spent ${functionalMoneyWords(actual)} so far` : `spent ${functionalMoneyWords(actual)} of ${functionalMoneyWords(budget)} so far`;
}

/** "revenue $R of $B so far" · with no budget "revenue $R so far" · with no revenue "no revenue yet". $B is the headline's budget, as on Personal's line. */
function revenueWords(revenue: number | null, budget: number | null): string {
  if (revenue === null) return 'no revenue yet';
  return budget === null ? `revenue ${functionalMoneyWords(revenue)} so far` : `revenue ${functionalMoneyWords(revenue)} of ${functionalMoneyWords(budget)} so far`;
}

/** The line under the headline, from the book's own totals: P — income first when it has an actual; B — revenue, then what is spent; then the span. */
function noteOf(letter: MonthCardLetter, t: ColumnTotals, span: string | null): string {
  const parts: string[] = [];
  if (letter === 'P') {
    if (t.income.actual !== null) parts.push(`income ${functionalMoneyWords(t.income.actual)}`);
    parts.push(spentWords(t.expense.actual, t.expense.budgetFull));
  } else {
    parts.push(revenueWords(t.income.actual, t.expense.budgetFull));
    parts.push(t.expense.actual === null ? 'nothing spent yet' : `spent ${functionalMoneyWords(t.expense.actual)}`);
  }
  if (span !== null) parts.push(span);
  return parts.join(NOTE_JOIN);
}

/** One book's card for the column at `at`. */
function cardOf(letter: MonthCardLetter, book: ReportBook, at: number, span: string | null): MonthCard {
  const t = book.totals[at];
  if (t === undefined) throw new MonthCardsError('no-figures', `${book.label} holds no totals for column ${at}`);
  const cellOf = (row: ReportRow): ReportCell => {
    const cell = row.cells[at];
    if (cell === undefined) throw new MonthCardsError('no-figures', `${row.code} (${row.name}) holds no cell for column ${at}`);
    return cell;
  };
  // Every row of the book has its group — a code in none is refused, drawn or not.
  const placed = book.rows.map((row) => ({ row, group: monthCardGroupOf(letter, row), cell: cellOf(row) }));
  const parts: MonthCardPart[] = [];
  const groups: MonthCardGroup[] = [];
  for (const rule of MONTH_CARD_GROUPS[letter]) {
    const rows: MonthCardRow[] = [];
    for (const { row, group, cell } of placed) {
      if (group.key !== rule.key) continue;
      if (cell.budgetFull === null && cell.actual === null) continue;
      let ink: MonthCardInk | null = null;
      if (row.family === 'expense' && cell.budgetFull !== null && cell.budgetFull > 0) {
        const slotInk = MONTH_CARD_INKS[parts.length % MONTH_CARD_INKS.length];
        if (slotInk === undefined) throw new MonthCardsError('no-ink', `the slot ${parts.length} holds no ink`);
        ink = slotInk;
        parts.push({ code: row.code, cents: cell.budgetFull, ink });
      }
      rows.push({ code: row.code, name: row.name, budget: amountOf(cell.budgetFull), actual: amountOf(cell.actual), ink });
    }
    if (rows.length > 0) groups.push({ key: rule.key, name: rule.name, rows });
  }
  const net: MonthCardTotal = { name: NET_WORDS, budget: amountOf(t.net.budgetFull), actual: amountOf(t.net.actual) };
  let totals: readonly MonthCardTotal[];
  if (letter === 'P') {
    const whole: MonthCardTotal = { name: WHOLE_MONTH_WORDS, budget: amountOf(t.expense.budgetFull), actual: amountOf(t.expense.actual) };
    totals = t.income.budgetFull !== null || t.income.actual !== null ? [whole, net] : [whole];
  } else {
    const cogs = placed.filter((p) => p.group.key === 'cogs');
    const cogsBudget = knownSum(cogs.map((p) => p.cell.budgetFull));
    const cogsActual = knownSum(cogs.map((p) => p.cell.actual));
    const margin: MonthCardTotal = { name: GROSS_MARGIN_WORDS, budget: amountOf(strictLess(t.income.budgetFull, cogsBudget)), actual: amountOf(strictLess(t.income.actual, cogsActual)) };
    totals = [margin, net];
  }
  return {
    entityId: book.entityId,
    letter,
    label: book.label,
    big: t.expense.budgetFull === null ? NO_BUDGET_WORDS : functionalMoneyWords(t.expense.budgetFull),
    unit: t.expense.budgetFull === null ? null : MONTH_CARD_UNIT,
    note: noteOf(letter, t, span),
    parts,
    groups,
    totals,
    nothing: groups.length === 0 ? NOTHING_THIS_MONTH_WORDS : null,
  };
}

/**
 * THE MONTH of `day` in the report's YEAR answer: the column whose key is the day's 'YYYY-MM', and one card per book of
 * each of `letters`, in the order given — required, no default (COMPARE-01, Alex, 2026-12-11: /home asked for ['B'] until STATEMENTS-01, Alex, 2026-12-20, and no page asks now; 'P', then 'B', always, until COMPARE-01). No such column → MonthCardsError ('no-month') by name.
 */
export function monthCardsOf(response: BudgetReportResponse, day: IsoDay, letters: readonly MonthCardLetter[]): MonthCards {
  const { report } = response;
  const key = day.slice(0, 7);
  const at = report.columns.findIndex((c) => c.key === key);
  if (at < 0) throw new MonthCardsError('no-month', `the report holds no column ${JSON.stringify(key)} — it is another year or view`);
  const column = report.columns[at];
  const span = columnSpan(column, report.asOf);
  const cards: MonthCard[] = [];
  for (const letter of letters) {
    for (const book of report.books) if (book.letter === letter) cards.push(cardOf(letter, book, at, span));
  }
  return {
    eyebrow: MONTH_CARDS_EYEBROW,
    title: `${monthNameOf(column.key)} ${column.key.slice(0, 4)}.`,
    intro: MONTH_CARDS_INTRO,
    heads: LIVE_COST_HEADS,
    cards,
  };
}
