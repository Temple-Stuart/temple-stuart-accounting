/**
 * balanceSheetReads — the balance sheets' and the checks' read of the books (WORTH-01, Alex, 2026-12-20).
 *
 *   · GET /api/balance-sheet?day=…   readBalanceSheets — every book of the caller's through each day asked (one to three),
 *                                    and the caller's bank accounts with their saved balances and their ties
 *   · GET /api/balance-sheet/months?from=&through=   readBalanceSheetMonths (DASH-05, 2026-12-27) — every book's asset and
 *                                    liability lines at the end of each calendar month of a span
 *   · GET /api/balance-sheet/days?from=&through=   readBalanceMoves (DASH-06, 2026-12-31) — what each asset and liability
 *                                    account of every book moved by on each day of a span
 *
 * Through the week's reader (workbench/operations/week/weekReads.ts readJson — the one way an answer is read: ok, or the
 * route's own words; signed out by name; nothing filled in), in the statement reader's form (statementReads.ts). This file
 * makes no network call of its own, and neither do the two hosts (HomeBalanceSheets.tsx, HomeChecks.tsx).
 *
 * AN ANSWER IS OK only when it is the answer to what was asked, whole: its days are the days asked, in their order; each day
 * holds the same books in the same order — each an id, a name and a type that is one of the ledger's three (ledger.ts
 * BOOK_WORDS) — each with its asset, liability and equity lines ({ code: text, name: text, cents: a safe integer }), its
 * four totals in whole cents, the asset and liability totals their lines' sums and the difference assets − liabilities −
 * equity; and every bank account a name, a mask (text or null), a type, a currency (text or null), a saved balance in
 * whole cents or null — never read as 0 — and a tie: a book the answer holds, a code, a name and a type, or the refusal's
 * words. Anything else is not ok, in words — never a card over a guessed figure. Every failure, the reader's own included,
 * is said through the statement card's statementFailedWords: "Your books could not be read — …".
 *
 * A MONTH-ENDS ANSWER IS OK (DASH-05, 2026-12-27) only when it is the answer to what was asked, whole: its from and through the
 * ones asked; every book an id and a name, each once; every book with every calendar month of the span and no other, each in its
 * place and through its own last day (homeStatements.ts spanMonthsOf — the route's own rule for them); and each month's asset
 * and liability lines, each a code, a name and whole cents. Its lines are carried on as those three, and nothing else of what
 * came. Anything else is not ok, in words, said the same way — never a month over a guessed figure.
 *
 * A MOVES ANSWER IS OK (DASH-06, 2026-12-31) only when it is the answer to what was asked, whole: its from and through the ones
 * asked; its moves a list, each with its book and its code as text, a real day of the span that stands before no move it follows
 * (the first follows from), a side that is asset or liability, and whole cents. Its moves are carried on as those five, and
 * nothing else of what came. Anything else is not ok, in words, said the same way — never a day over a guessed figure. Whether
 * they add up to the balance sheets is not asked here: that is the chart's own tie (src/lib/home/worthChart.ts worthDaysOf).
 */
import { readJson, type Read } from '@/components/workbench/operations/week/weekReads';
import { isIsoDay } from '@/lib/budget/days';
import type {
  BalanceMonthRead, BalanceMonthsBook, BalanceMonthsRead, BalanceSheetBook, BalanceSheetDay, BalanceSheetRead, BankAccountRead, BankTie,
} from '@/lib/home/balanceSheetCard';
import { spanMonthsOf, type SpanMonth } from '@/lib/home/homeStatements';
import { statementFailedWords, type StatementLine } from '@/lib/home/statementCard';
import type { BalanceMove, BalanceMovesRead } from '@/lib/home/worthChart';
import { BOOK_WORDS } from '@/lib/operations/ledger';

const failed = (words: string): Read<BalanceSheetRead> => ({ ok: false, words: statementFailedWords(words) });

const isText = (value: unknown): value is string => typeof value === 'string';
const isCents = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value);
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isBookType = (type: unknown): boolean => Object.keys(BOOK_WORDS).some((key) => key === type);
const isLine = (line: unknown): line is StatementLine => isRecord(line) && isText(line.code) && isText(line.name) && isCents(line.cents);
const linesOf = (lines: readonly StatementLine[]): StatementLine[] => lines.map((line) => ({ code: line.code, name: line.name, cents: line.cents }));
const sumOf = (lines: readonly StatementLine[]): number => lines.reduce((sum, line) => sum + line.cents, 0);

/** One book's sheet, checked whole — or the words that say what is not. */
function bookOf(value: unknown, day: string, n: number): BalanceSheetBook | string {
  const where = `book ${n} on ${day}`;
  if (!isRecord(value)) return `the balance sheets came back with ${where} that is not a book`;
  const { id, name, type, assets, liabilities, equity } = value;
  if (!isText(id) || !isText(name)) return `the balance sheets came back with ${where} without its id and its name`;
  if (!isBookType(type)) return `the balance sheets came back with the book ${JSON.stringify(name)} of the type ${JSON.stringify(type)} — not one of ${Object.keys(BOOK_WORDS).join(', ')}`;
  for (const [lines, what, an] of [[assets, 'asset', 'an'], [liabilities, 'liability', 'a'], [equity, 'equity', 'an']] as const) {
    if (!Array.isArray(lines)) return `the balance sheets came back without the ${what} lines of ${JSON.stringify(name)} on ${day}`;
    const bad = lines.findIndex((line) => !isLine(line));
    if (bad !== -1) return `the balance sheets came back with ${an} ${what} line of ${JSON.stringify(name)} on ${day} that is not a code, a name and whole cents — line ${bad + 1} of ${lines.length}`;
  }
  const totals = [value.total_assets_cents, value.total_liabilities_cents, value.total_equity_cents, value.difference_cents];
  if (!totals.every(isCents)) return `the balance sheets came back without the four totals of ${JSON.stringify(name)} on ${day} in whole cents`;
  const [totalAssets, totalLiabilities, totalEquity, difference] = totals as number[];
  const assetLines = linesOf(assets as StatementLine[]);
  const liabilityLines = linesOf(liabilities as StatementLine[]);
  if (sumOf(assetLines) !== totalAssets || sumOf(liabilityLines) !== totalLiabilities) return `the balance sheets came back with totals of ${JSON.stringify(name)} on ${day} that are not its lines summed`;
  if (totalAssets - totalLiabilities - totalEquity !== difference) return `the balance sheets came back with a difference for ${JSON.stringify(name)} on ${day} that is not assets − liabilities − equity`;
  return {
    id, name, type: type as string,
    assets: assetLines, liabilities: liabilityLines, equity: linesOf(equity as StatementLine[]),
    total_assets_cents: totalAssets, total_liabilities_cents: totalLiabilities, total_equity_cents: totalEquity, difference_cents: difference,
  };
}

/** One bank account, checked whole — or the words that say what is not. Its tie's book must be one the answer holds. */
function bankOf(value: unknown, n: number, bookIds: readonly string[]): BankAccountRead | string {
  const where = `bank account ${n}`;
  if (!isRecord(value)) return `the balance sheets came back with ${where} that is not an account`;
  const { name, mask, type, currency, saved_cents: saved, tie } = value;
  if (!isText(name) || !isText(type)) return `the balance sheets came back with ${where} without its name and its type`;
  if (!(mask === null || isText(mask))) return `the balance sheets came back with the bank account ${JSON.stringify(name)} with a mask that is not text`;
  if (!(currency === null || isText(currency))) return `the balance sheets came back with the bank account ${JSON.stringify(name)} with a currency that is not text`;
  if (!(saved === null || isCents(saved))) return `the balance sheets came back with the bank account ${JSON.stringify(name)} with a saved balance that is not whole cents`;
  if (!isRecord(tie)) return `the balance sheets came back with the bank account ${JSON.stringify(name)} without its tie`;
  let read: BankTie;
  if ('refused' in tie) {
    if (!isText(tie.refused)) return `the balance sheets came back with the bank account ${JSON.stringify(name)} refused without the words`;
    read = { refused: tie.refused };
  } else {
    const { book_id: bookId, code, name: rowName, type: rowType } = tie;
    if (!isText(bookId) || !isText(code) || !isText(rowName) || !isText(rowType)) return `the balance sheets came back with the bank account ${JSON.stringify(name)} tied without a book, a code, a name and a type`;
    if (!bookIds.includes(bookId)) return `the balance sheets came back with the bank account ${JSON.stringify(name)} tied to a book the answer does not hold`;
    read = { book_id: bookId, code, name: rowName, type: rowType };
  }
  return { name, mask, type, currency, saved_cents: saved, tie: read };
}

/** The one check of a balance-sheet answer, for the days that were asked: the route's failure in its own words, or the answer — whole, or not ok by name. */
export function balanceSheetAnswerOf(read: Read<Record<string, unknown>>, days: readonly string[]): Read<BalanceSheetRead> {
  if (!read.ok) return failed(read.words);
  const { days: answeredDays, bank } = read.value;
  if (!Array.isArray(answeredDays)) return failed('the balance sheets came back without their days');
  const answered = answeredDays.map((d) => (isRecord(d) ? d.day : undefined));
  if (answered.length !== days.length || answered.some((day, i) => day !== days[i])) return failed(`the balance sheets came back for ${JSON.stringify(answered)}, not the ${days.join(', ')} that were asked`);
  const sheets: BalanceSheetDay[] = [];
  for (const [i, value] of answeredDays.entries()) {
    const day = days[i];
    const books = (value as Record<string, unknown>).books;
    if (!Array.isArray(books)) return failed(`the balance sheets came back without the books of ${day}`);
    const checked: BalanceSheetBook[] = [];
    for (const [n, book] of books.entries()) {
      const one = bookOf(book, day, n + 1);
      if (typeof one === 'string') return failed(one);
      checked.push(one);
    }
    if (sheets.length > 0) {
      const firstBooks = sheets[0].books;
      const same = checked.length === firstBooks.length && checked.every((b, n) => b.id === firstBooks[n].id && b.name === firstBooks[n].name && b.type === firstBooks[n].type);
      if (!same) return failed(`the balance sheets came back with other books on ${day} than on ${sheets[0].day}`);
    }
    sheets.push({ day, books: checked });
  }
  if (!Array.isArray(bank)) return failed('the balance sheets came back without the bank accounts');
  const bookIds = sheets.length === 0 ? [] : sheets[0].books.map((b) => b.id);
  const accounts: BankAccountRead[] = [];
  for (const [n, value] of bank.entries()) {
    const one = bankOf(value, n + 1, bookIds);
    if (typeof one === 'string') return failed(one);
    accounts.push(one);
  }
  return { ok: true, value: { days: sheets, bank: accounts } };
}

/** The caller's balance sheets through each day asked, and their bank accounts — asked of the route, read by the one check above. */
export async function readBalanceSheets(days: readonly string[]): Promise<Read<BalanceSheetRead>> {
  const query = new URLSearchParams(days.map((day): [string, string] => ['day', day]));
  return balanceSheetAnswerOf(await readJson(`/api/balance-sheet?${query.toString()}`), days);
}

/** A month-ends read that is not ok, in words — said as every failed read here is (statementFailedWords). */
const monthsFailed = (words: string): Read<BalanceMonthsRead> => ({ ok: false, words: statementFailedWords(words) });

/** One list of a book's month, checked whole (DASH-05) — its lines, each its code, its name and its cents alone — or the words that say what is not. */
function monthLinesOf(lines: unknown, what: 'asset' | 'liability', name: string, month: string): StatementLine[] | string {
  const where = `of ${JSON.stringify(name)} in ${month}`;
  if (!Array.isArray(lines)) return `the month-ends came back without the ${what} lines ${where}`;
  const bad = lines.findIndex((line) => !isLine(line));
  if (bad !== -1) return `the month-ends came back with ${what === 'asset' ? 'an' : 'a'} ${what} line ${where} that is not a code, a name and whole cents — line ${bad + 1} of ${lines.length}`;
  return linesOf(lines as StatementLine[]);
}

/** One book by month, checked whole (DASH-05) — every month that was asked and no other, each in its place, through its own last day — or the words that say what is not. */
function monthsBookOf(value: unknown, n: number, asked: readonly SpanMonth[], from: string, through: string): BalanceMonthsBook | string {
  if (!isRecord(value) || !isText(value.id) || !isText(value.name)) return `the month-ends came back with book ${n} without its id and its name`;
  const { id, name, months } = value;
  if (!Array.isArray(months)) return `the month-ends came back without the months of ${JSON.stringify(name)}`;
  if (months.length !== asked.length) return `the month-ends came back with ${months.length} of ${JSON.stringify(name)}, not the ${asked.length} of ${from} to ${through}`;
  const checked: BalanceMonthRead[] = [];
  for (const [i, { month, through: day }] of asked.entries()) {
    const held: unknown = months[i];
    if (!isRecord(held) || held.month !== month) return `the month-ends came back with ${isRecord(held) ? JSON.stringify(held.month) : 'no month'} as month ${i + 1} of ${JSON.stringify(name)}, not ${month}`;
    if (held.through !== day) return `the month-ends came back with ${month} of ${JSON.stringify(name)} through ${JSON.stringify(held.through)}, not ${day}`;
    const assets = monthLinesOf(held.assets, 'asset', name, month);
    if (typeof assets === 'string') return assets;
    const liabilities = monthLinesOf(held.liabilities, 'liability', name, month);
    if (typeof liabilities === 'string') return liabilities;
    checked.push({ month, through: day, assets, liabilities });
  }
  return { id, name, months: checked };
}

/** The one check of a month-ends answer, for the span that was asked (DASH-05): the route's failure in its own words, or the answer — whole, or not ok by name. */
export function balanceMonthsAnswerOf(read: Read<Record<string, unknown>>, from: string, through: string): Read<BalanceMonthsRead> {
  if (!read.ok) return monthsFailed(read.words);
  const { from: answeredFrom, through: answeredThrough, books } = read.value;
  if (answeredFrom !== from || answeredThrough !== through) return monthsFailed(`the month-ends came back for ${JSON.stringify(answeredFrom)} → ${JSON.stringify(answeredThrough)}, not the ${from} → ${through} that was asked`);
  if (!Array.isArray(books)) return monthsFailed('the month-ends came back without their books');
  const asked = spanMonthsOf(from, through);
  const checked: BalanceMonthsBook[] = [];
  for (const [n, value] of books.entries()) {
    const book = monthsBookOf(value, n + 1, asked, from, through);
    if (typeof book === 'string') return monthsFailed(book);
    if (checked.some((b) => b.id === book.id)) return monthsFailed(`the month-ends came back with the book ${JSON.stringify(book.name)} twice`);
    checked.push(book);
  }
  return { ok: true, value: { from, through, books: checked } };
}

/** Every book's balances at the end of each calendar month of a span (DASH-05) — asked of the route, read by the one check above. */
export async function readBalanceSheetMonths(from: string, through: string): Promise<Read<BalanceMonthsRead>> {
  return balanceMonthsAnswerOf(await readJson(`/api/balance-sheet/months?${new URLSearchParams({ from, through }).toString()}`), from, through);
}

/** A moves read that is not ok, in words — said as every failed read here is (statementFailedWords). */
const movesFailed = (words: string): Read<BalanceMovesRead> => ({ ok: false, words: statementFailedWords(words) });

/** The one check of a moves answer, for the span that was asked (DASH-06): the route's failure in its own words, or the answer — whole, or not ok by name. */
export function balanceMovesAnswerOf(read: Read<Record<string, unknown>>, from: string, through: string): Read<BalanceMovesRead> {
  if (!read.ok) return movesFailed(read.words);
  const { from: answeredFrom, through: answeredThrough, moves } = read.value;
  if (answeredFrom !== from || answeredThrough !== through) return movesFailed(`the days came back for ${JSON.stringify(answeredFrom)} → ${JSON.stringify(answeredThrough)}, not the ${from} → ${through} that was asked`);
  if (!Array.isArray(moves)) return movesFailed('the days came back without their moves');
  const checked: BalanceMove[] = [];
  let after = from;
  for (const [i, value] of moves.entries()) {
    const where = `move ${i + 1} of ${moves.length}`;
    if (!isRecord(value) || !isText(value.book_id) || !isText(value.code)) return movesFailed(`the days came back with ${where} without its book and its code`);
    const { day, book_id, code, side, cents } = value;
    if (!isIsoDay(day)) return movesFailed(`the days came back with ${where}, of ${code}, on ${JSON.stringify(day)} — not a day`);
    if (day > through) return movesFailed(`the days came back with ${where}, of ${code}, on ${day} — past ${through}`);
    if (day < after) return movesFailed(`the days came back with ${where}, of ${code}, on ${day} — before ${after}, the day it follows`);
    if (side !== 'asset' && side !== 'liability') return movesFailed(`the days came back with ${where}, of ${code}, on the side ${JSON.stringify(side)} — neither asset nor liability`);
    if (!isCents(cents)) return movesFailed(`the days came back with ${where}, of ${code}, not in whole cents`);
    checked.push({ day, book_id, code, side, cents });
    after = day;
  }
  return { ok: true, value: { from, through, moves: checked } };
}

/** What every book's asset and liability accounts moved by, day by day over a span (DASH-06) — asked of the route, read by the one check above. */
export async function readBalanceMoves(from: string, through: string): Promise<Read<BalanceMovesRead>> {
  return balanceMovesAnswerOf(await readJson(`/api/balance-sheet/days?${new URLSearchParams({ from, through }).toString()}`), from, through);
}
