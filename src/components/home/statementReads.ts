/**
 * statementReads — the statement card's read of the books (STATEMENTS-01, Alex, 2026-12-20).
 *
 *   · GET /api/statement?book=&from=&to=     readStatement — the caller's income statement of one kind of book over a span of days
 *
 * Through the week's reader (workbench/operations/week/weekReads.ts readJson — the one way an answer is read: ok, or the
 * route's own words; signed out by name; nothing filled in), in the income reader's form (incomeReads.ts). This file makes
 * no network call of its own, and the card's host (HomeStatementCard.tsx) makes none either.
 *
 * AN ANSWER IS OK only when it is the answer to what was asked and every figure in it is whole cents: its book, from and to
 * are the ones asked — an answer over another span is refused by name, never drawn beside the Time tab's figures for other
 * days; revenue and expenses are each a list of { code: text, name: text, cents: a safe integer }; total_revenue_cents and
 * total_expense_cents are safe integers; unclassified is a list of text. Anything else is not ok, in words — never a card
 * over a guessed figure. Every failure, the reader's own included, is said through the leaf's statementFailedWords.
 */
import { readJson, type Read } from '@/components/workbench/operations/week/weekReads';
import { statementFailedWords, type StatementBook, type StatementLine } from '@/lib/home/statementCard';

/** The route's answer (src/app/api/statement/route.ts) — the statement card's read of the books (statementCard.ts StatementRead) is one. */
export interface StatementAnswer {
  readonly from: string;
  readonly to: string;
  readonly book: StatementBook;
  readonly revenue: readonly StatementLine[];
  readonly expenses: readonly StatementLine[];
  readonly total_revenue_cents: number;
  readonly total_expense_cents: number;
  readonly unclassified: readonly string[];
}

const failed = (words: string): Read<StatementAnswer> => ({ ok: false, words: statementFailedWords(words) });
const isLine = (line: unknown): line is StatementLine => {
  if (typeof line !== 'object' || line === null) return false;
  const { code, name, cents } = line as { readonly code?: unknown; readonly name?: unknown; readonly cents?: unknown };
  return typeof code === 'string' && typeof name === 'string' && Number.isSafeInteger(cents);
};
/** A list of lines, or the words that say which is not one — null when the list is whole. */
const badLinesWords = (lines: unknown, what: string): string | null => {
  if (!Array.isArray(lines)) return `the statement came back without its ${what} lines`;
  const bad = lines.findIndex((line) => !isLine(line));
  return bad === -1 ? null : `the statement came back with a ${what} line that is not a code, a name and whole cents — line ${bad + 1} of ${lines.length}`;
};
const linesOf = (lines: unknown): readonly StatementLine[] => (lines as readonly StatementLine[]).map((line) => ({ code: line.code, name: line.name, cents: line.cents }));

/** The one check of a statement answer, for the book and the span that were asked: the route's failure in its own words, or the answer — whole, or not ok by name. */
export function statementAnswerOf(read: Read<Record<string, unknown>>, book: StatementBook, from: string, to: string): Read<StatementAnswer> {
  if (!read.ok) return failed(read.words);
  const { from: answeredFrom, to: answeredTo, book: answeredBook, revenue, expenses, total_revenue_cents: totalRevenue, total_expense_cents: totalExpense, unclassified } = read.value;
  if (answeredFrom !== from || answeredTo !== to) return failed(`the statement came back for ${JSON.stringify(answeredFrom)} → ${JSON.stringify(answeredTo)}, not the ${from} → ${to} that was asked`);
  if (answeredBook !== book) return failed(`the statement came back for the book ${JSON.stringify(answeredBook)}, not the ${book} that was asked`);
  const badRevenue = badLinesWords(revenue, 'revenue');
  if (badRevenue !== null) return failed(badRevenue);
  const badExpenses = badLinesWords(expenses, 'expense');
  if (badExpenses !== null) return failed(badExpenses);
  if (!Number.isSafeInteger(totalRevenue) || !Number.isSafeInteger(totalExpense)) return failed('the statement came back without its two totals in whole cents');
  if (!Array.isArray(unclassified) || !unclassified.every((code) => typeof code === 'string')) return failed('the statement came back without the list of the accounts whose type the statements do not read');
  return {
    ok: true,
    value: {
      from,
      to,
      book,
      revenue: linesOf(revenue),
      expenses: linesOf(expenses),
      total_revenue_cents: totalRevenue as number,
      total_expense_cents: totalExpense as number,
      unclassified: unclassified as readonly string[],
    },
  };
}

/** The caller's income statement of one kind of book over a span of days — asked of the route, read by the one check above. */
export async function readStatement(book: StatementBook, from: string, to: string): Promise<Read<StatementAnswer>> {
  return statementAnswerOf(await readJson(`/api/statement?${new URLSearchParams({ book, from, to }).toString()}`), book, from, to);
}
