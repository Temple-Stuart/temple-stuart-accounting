/**
 * balanceSheetReads — the balance sheets' and the checks' read of the books (WORTH-01, Alex, 2026-12-20).
 *
 *   · GET /api/balance-sheet?day=…   readBalanceSheets — every book of the caller's through each day asked (one to three),
 *                                    and the caller's bank accounts with their saved balances and their ties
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
 */
import { readJson, type Read } from '@/components/workbench/operations/week/weekReads';
import type { BalanceSheetBook, BalanceSheetDay, BalanceSheetRead, BankAccountRead, BankTie } from '@/lib/home/balanceSheetCard';
import { statementFailedWords, type StatementLine } from '@/lib/home/statementCard';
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
