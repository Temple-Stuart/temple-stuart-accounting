/**
 * incomeReads — the compare cards' income read (INCOME-01, Alex, 2026-12-18).
 *
 *   · GET /api/income?from=&to=     readIncome — the caller's Personal income over a span of days, from the books
 *
 * Through the week's reader (workbench/operations/week/weekReads.ts readJson — the one way an answer is read: ok, or
 * the route's own words; signed out by name; nothing filled in). This file makes no network call of its own, and the
 * cards' host (HomeCompareCards.tsx) makes none either.
 *
 * AN ANSWER IS OK only when it is the answer to what was asked and every figure in it is whole cents: its from and to
 * are the ones asked; lines is a list of { code: text, name: text, cents: a safe integer }; total_cents is a safe
 * integer; unclassified is a list of text. Anything else is not ok, in words — never a card over a guessed figure.
 * Every failure, the reader's own included, is said through the leaf's incomeFailedWords.
 */
import { readJson, type Read } from '@/components/workbench/operations/week/weekReads';
import { incomeFailedWords } from '@/lib/home/compareCards';

/** One income line of the books: an account's code and name, and its income over the span in integer cents, signed. */
export interface IncomeLine {
  readonly code: string;
  readonly name: string;
  readonly cents: number;
}

/** The route's answer (src/app/api/income/route.ts) — a compare card's income read (compareCards.ts CompareIncome) is one. */
export interface IncomeAnswer {
  readonly from: string;
  readonly to: string;
  readonly lines: readonly IncomeLine[];
  readonly total_cents: number;
  readonly unclassified: readonly string[];
}

const failed = (words: string): Read<IncomeAnswer> => ({ ok: false, words: incomeFailedWords(words) });
const isLine = (line: unknown): line is IncomeLine => {
  if (typeof line !== 'object' || line === null) return false;
  const { code, name, cents } = line as { readonly code?: unknown; readonly name?: unknown; readonly cents?: unknown };
  return typeof code === 'string' && typeof name === 'string' && Number.isSafeInteger(cents);
};

/** The one check of an income answer, for the span that was asked: the route's failure in its own words, or the answer — whole, or not ok by name. */
export function incomeAnswerOf(read: Read<Record<string, unknown>>, from: string, to: string): Read<IncomeAnswer> {
  if (!read.ok) return failed(read.words);
  const { from: answeredFrom, to: answeredTo, lines, total_cents: totalCents, unclassified } = read.value;
  if (answeredFrom !== from || answeredTo !== to) return failed(`the income came back for ${JSON.stringify(answeredFrom)} → ${JSON.stringify(answeredTo)}, not the ${from} → ${to} that was asked`);
  if (!Array.isArray(lines)) return failed('the income came back without its lines');
  const badLine = lines.findIndex((line) => !isLine(line));
  if (badLine !== -1) return failed(`the income came back with a line that is not a code, a name and whole cents — line ${badLine + 1} of ${lines.length}`);
  if (!Number.isSafeInteger(totalCents)) return failed('the income came back without its total in whole cents');
  if (!Array.isArray(unclassified) || !unclassified.every((code) => typeof code === 'string')) return failed('the income came back without the list of the accounts whose type the statements do not read');
  return {
    ok: true,
    value: {
      from,
      to,
      lines: (lines as readonly IncomeLine[]).map((line) => ({ code: line.code, name: line.name, cents: line.cents })),
      total_cents: totalCents as number,
      unclassified: unclassified as readonly string[],
    },
  };
}

/** The caller's Personal income from the books over a span of days — asked of the route, read by the one check above. */
export async function readIncome(from: string, to: string): Promise<Read<IncomeAnswer>> {
  return incomeAnswerOf(await readJson(`/api/income?${new URLSearchParams({ from, to }).toString()}`), from, to);
}
