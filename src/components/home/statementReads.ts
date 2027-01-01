/**
 * statementReads — the statements' read of the books over a span (STATEMENTS-02, Alex, 2026-12-20; STATEMENTS-01, Alex,
 * 2026-12-20: readStatement — one kind of book's income statement over a span, ?book=&from=&to= — until then).
 *
 *   · GET /api/statement?from=&through=     readStatements — every book of the caller's over the span, from the book's own
 *                                            accounts: its P&L lines, its equity lines, and the cash flows
 *   · GET /api/statement/entries?book=&code=&from=&through=     readStatementEntries (LINEDRILL-01, Alex, 2026-12-22) — the
 *                                            entries that make one book's income statement line over the span
 *   · GET /api/statement/months?from=&through=     readStatementMonths (DASH-04, 2026-12-27) — every book's revenue and expense
 *                                            lines of each calendar month of the span
 *
 * Through the week's reader (workbench/operations/week/weekReads.ts readJson — the one way an answer is read: ok, or the
 * route's own words; signed out by name; nothing filled in), in the balance sheets' reader's form (balanceSheetReads.ts).
 * This file makes no network call of its own, and neither does the page's statements (HomeStatements.tsx).
 *
 * AN ANSWER IS OK only when it is the answer to what was asked, whole: its from and through are the ones asked — an answer
 * over another span is refused by name; every book an id, a name and a type that is one of the ledger's three (ledger.ts
 * BOOK_WORDS), each once, with its revenue and expense lines ({ code: text, name: text, cents: a safe integer }), its
 * equity lines (the same, with its normal balance: text) and the codes whose type the statements do not read (text); every
 * cash flow a key — a Business book of the answer's, PERSONAL_FLOW_KEY, or TRADING_FLOW_KEY (DASH-07, 2027-01-01) — each
 * once, one for each Business book, one for the Personal books and one for the Trading ones; its cash rows (a book of the
 * answer's, a code, a name); and its months, each a 'YYYY-MM' of the
 * span, once, in order, with the cash rows' own debits and credits in whole cents and its lines (a book of the answer's, a
 * code, a name, a type, a normal balance, debits and credits in whole cents). Anything else is not ok, in words — never a
 * card over a guessed figure. Every failure, the reader's own included, is said through the statement card's
 * statementFailedWords: "Your books could not be read — …".
 *
 * AN ENTRIES ANSWER IS OK (LINEDRILL-01) only when it is the answer to what was asked, whole: the same book, code, from and
 * through; the row's name and its type — revenue or expense; at least one entry; every entry an id, a real day inside the
 * span, a description and whole cents; and its cents the entries' sum. Anything else is not ok, in words, said the same way.
 *
 * A MONTHS ANSWER IS OK (DASH-04, 2026-12-27) only when it is the answer to what was asked, whole: its from and through the
 * ones asked; every book an id and a name, each once; every book with every calendar month of the span and no other, each in
 * its place (homeStatements.ts spanMonthsOf — the route's own rule for them); and each month's revenue and expense lines, each
 * a code, a name and whole cents. Its lines are carried on as those three and nothing else of what came. Anything else is not
 * ok, in words, said the same way — never a month over a guessed figure.
 */
import { readJson, type Read } from '@/components/workbench/operations/week/weekReads';
import { functionalMoneyWords } from '@/lib/books/functionalCurrency';
import { isIsoDay } from '@/lib/budget/days';
import {
  PERSONAL_FLOW_KEY, TRADING_FLOW_KEY, spanMonthsOf,
  type BookMonthRead, type CashFlowRead, type CashLineRead, type CashMonthRead, type CashRowRead, type EquityLine, type MonthsBook, type SpanBook, type SpanMonth,
  type SpanMonthsRead, type SpanStatementsRead, type StatementEntriesRead, type StatementEntryRead,
} from '@/lib/home/homeStatements';
import { statementFailedWords, type StatementLine } from '@/lib/home/statementCard';
import { BOOK_WORDS } from '@/lib/operations/ledger';

const failed = (words: string): Read<SpanStatementsRead> => ({ ok: false, words: statementFailedWords(words) });

const isText = (value: unknown): value is string => typeof value === 'string';
const isCents = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value);
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isBookType = (type: unknown): boolean => Object.keys(BOOK_WORDS).some((key) => key === type);
const isLine = (line: unknown): line is StatementLine => isRecord(line) && isText(line.code) && isText(line.name) && isCents(line.cents);
const isEquityLine = (line: unknown): line is EquityLine => isLine(line) && isText((line as unknown as Record<string, unknown>).normal);
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

/** One book, checked whole — or the words that say what is not. */
function bookOf(value: unknown, n: number): SpanBook | string {
  const where = `book ${n}`;
  if (!isRecord(value)) return `the statements came back with ${where} that is not a book`;
  const { id, name, type, revenue, expenses, equity, unclassified } = value;
  if (!isText(id) || !isText(name)) return `the statements came back with ${where} without its id and its name`;
  if (!isBookType(type)) return `the statements came back with the book ${JSON.stringify(name)} of the type ${JSON.stringify(type)} — not one of ${Object.keys(BOOK_WORDS).join(', ')}`;
  for (const [lines, what, an] of [[revenue, 'revenue', 'a'], [expenses, 'expense', 'an']] as const) {
    if (!Array.isArray(lines)) return `the statements came back without the ${what} lines of ${JSON.stringify(name)}`;
    const bad = lines.findIndex((line) => !isLine(line));
    if (bad !== -1) return `the statements came back with ${an} ${what} line of ${JSON.stringify(name)} that is not a code, a name and whole cents — line ${bad + 1} of ${lines.length}`;
  }
  if (!Array.isArray(equity)) return `the statements came back without the equity lines of ${JSON.stringify(name)}`;
  const badEquity = equity.findIndex((line) => !isEquityLine(line));
  if (badEquity !== -1) return `the statements came back with an equity line of ${JSON.stringify(name)} that is not a code, a name, a normal balance and whole cents — line ${badEquity + 1} of ${equity.length}`;
  if (!Array.isArray(unclassified) || !unclassified.every(isText)) return `the statements came back without the codes of ${JSON.stringify(name)} whose type the statements do not read`;
  return {
    id,
    name,
    type: type as string,
    revenue: (revenue as StatementLine[]).map((line) => ({ code: line.code, name: line.name, cents: line.cents })),
    expenses: (expenses as StatementLine[]).map((line) => ({ code: line.code, name: line.name, cents: line.cents })),
    equity: (equity as EquityLine[]).map((line) => ({ code: line.code, name: line.name, normal: line.normal, cents: line.cents })),
    unclassified: [...(unclassified as string[])],
  };
}

/** One cash flow, checked whole — its key one of `keys`, every book one of `bookIds`, its months in the span, each once, in order — or the words that say what is not. */
function flowOf(value: unknown, n: number, keys: readonly string[], bookIds: readonly string[], from: string, through: string): CashFlowRead | string {
  const where = `cash flow ${n}`;
  if (!isRecord(value)) return `the statements came back with ${where} that is not a cash flow`;
  const { key, rows, months } = value;
  if (!isText(key) || !keys.includes(key)) return `the statements came back with ${where} for ${JSON.stringify(key)} — not a Business book of the answer's, nor ${PERSONAL_FLOW_KEY} or ${TRADING_FLOW_KEY}`;
  if (!Array.isArray(rows)) return `the statements came back without the cash rows of the cash flow ${JSON.stringify(key)}`;
  const cashRows: CashRowRead[] = [];
  for (const [i, row] of rows.entries()) {
    if (!isRecord(row) || !isText(row.book_id) || !isText(row.code) || !isText(row.name)) return `the statements came back with cash row ${i + 1} of the cash flow ${JSON.stringify(key)} that is not a book, a code and a name`;
    if (!bookIds.includes(row.book_id)) return `the statements came back with a cash row of the cash flow ${JSON.stringify(key)} in a book the answer does not hold`;
    cashRows.push({ book_id: row.book_id, code: row.code, name: row.name });
  }
  if (!Array.isArray(months)) return `the statements came back without the months of the cash flow ${JSON.stringify(key)}`;
  const checked: CashMonthRead[] = [];
  for (const [i, month] of months.entries()) {
    if (!isRecord(month) || !isText(month.month) || !MONTH.test(month.month)) return `the statements came back with month ${i + 1} of the cash flow ${JSON.stringify(key)} that is not a 'YYYY-MM'`;
    if (month.month < from.slice(0, 7) || month.month > through.slice(0, 7)) return `the statements came back with the month ${month.month} in the cash flow ${JSON.stringify(key)}, outside ${from} to ${through}`;
    if (checked.length > 0 && month.month <= checked[checked.length - 1].month) return `the statements came back with the months of the cash flow ${JSON.stringify(key)} out of order, or one twice`;
    if (!isCents(month.cash_debits_cents) || !isCents(month.cash_credits_cents)) return `the statements came back with the cash of ${month.month} in the cash flow ${JSON.stringify(key)} not in whole cents`;
    if (!Array.isArray(month.lines)) return `the statements came back without the lines of ${month.month} in the cash flow ${JSON.stringify(key)}`;
    const lines: CashLineRead[] = [];
    for (const [j, line] of month.lines.entries()) {
      if (!isRecord(line) || !isText(line.book_id) || !isText(line.code) || !isText(line.name) || !isText(line.type) || !isText(line.normal) || !isCents(line.debits_cents) || !isCents(line.credits_cents)) {
        return `the statements came back with line ${j + 1} of ${month.month} in the cash flow ${JSON.stringify(key)} that is not a book, a code, a name, a type, a normal balance, and debits and credits in whole cents`;
      }
      if (!bookIds.includes(line.book_id)) return `the statements came back with a line of ${month.month} in the cash flow ${JSON.stringify(key)} in a book the answer does not hold`;
      lines.push({ book_id: line.book_id, code: line.code, name: line.name, type: line.type, normal: line.normal, debits_cents: line.debits_cents, credits_cents: line.credits_cents });
    }
    checked.push({ month: month.month, cash_debits_cents: month.cash_debits_cents, cash_credits_cents: month.cash_credits_cents, lines });
  }
  return { key, rows: cashRows, months: checked };
}

/** The one check of a statements answer, for the span that was asked: the route's failure in its own words, or the answer — whole, or not ok by name. */
export function statementsAnswerOf(read: Read<Record<string, unknown>>, from: string, through: string): Read<SpanStatementsRead> {
  if (!read.ok) return failed(read.words);
  const { from: answeredFrom, through: answeredThrough, books, cash_flows: cashFlows } = read.value;
  if (answeredFrom !== from || answeredThrough !== through) return failed(`the statements came back for ${JSON.stringify(answeredFrom)} → ${JSON.stringify(answeredThrough)}, not the ${from} → ${through} that was asked`);
  if (!Array.isArray(books)) return failed('the statements came back without their books');
  const checked: SpanBook[] = [];
  for (const [n, value] of books.entries()) {
    const book = bookOf(value, n + 1);
    if (typeof book === 'string') return failed(book);
    if (checked.some((b) => b.id === book.id)) return failed(`the statements came back with the book ${JSON.stringify(book.name)} twice`);
    checked.push(book);
  }
  if (!Array.isArray(cashFlows)) return failed('the statements came back without their cash flows');
  const keys = [...checked.filter((b) => b.type === 'sole_prop').map((b) => b.id), PERSONAL_FLOW_KEY, TRADING_FLOW_KEY];
  const bookIds = checked.map((b) => b.id);
  const flows: CashFlowRead[] = [];
  for (const [n, value] of cashFlows.entries()) {
    const flow = flowOf(value, n + 1, keys, bookIds, from, through);
    if (typeof flow === 'string') return failed(flow);
    if (flows.some((f) => f.key === flow.key)) return failed(`the statements came back with the cash flow ${JSON.stringify(flow.key)} twice`);
    flows.push(flow);
  }
  const missing = keys.find((key) => !flows.some((f) => f.key === key));
  if (missing !== undefined) return failed(`the statements came back without the cash flow ${JSON.stringify(missing)}`);
  return { ok: true, value: { from, through, books: checked, cash_flows: flows } };
}

/** The caller's books over a span of days — asked of the route, read by the one check above. */
export async function readStatements(from: string, through: string): Promise<Read<SpanStatementsRead>> {
  return statementsAnswerOf(await readJson(`/api/statement?${new URLSearchParams({ from, through }).toString()}`), from, through);
}

/** An entries read that is not ok, in words — said as every failed read here is (statementFailedWords). */
const entriesFailed = (words: string): Read<StatementEntriesRead> => ({ ok: false, words: statementFailedWords(words) });

/** The one check of an entries answer, for the line that was asked (LINEDRILL-01): the route's failure in its own words, or the answer — whole, or not ok by name. */
export function statementEntriesAnswerOf(read: Read<Record<string, unknown>>, asked: { readonly book: string; readonly code: string; readonly from: string; readonly through: string }): Read<StatementEntriesRead> {
  if (!read.ok) return entriesFailed(read.words);
  const { book, code, name, type, from, through, cents, entries } = read.value;
  if (book !== asked.book || code !== asked.code) return entriesFailed(`the entries came back for the book ${JSON.stringify(book)} and the code ${JSON.stringify(code)}, not the ${JSON.stringify(asked.book)} and ${JSON.stringify(asked.code)} that were asked`);
  if (from !== asked.from || through !== asked.through) return entriesFailed(`the entries came back for ${JSON.stringify(from)} → ${JSON.stringify(through)}, not the ${asked.from} → ${asked.through} that was asked`);
  if (!isText(name) || (type !== 'revenue' && type !== 'expense')) return entriesFailed(`the entries of ${asked.code} came back without the account's name and its type — revenue or expense`);
  if (!isCents(cents)) return entriesFailed(`the entries of ${asked.code} came back with a sum that is not whole cents`);
  if (!Array.isArray(entries) || entries.length === 0) return entriesFailed(`the entries of ${asked.code} came back with no entry`);
  const checked: StatementEntryRead[] = [];
  for (const [i, entry] of entries.entries()) {
    const where = `entry ${i + 1} of ${entries.length} of ${asked.code}`;
    if (!isRecord(entry) || !isText(entry.id) || !isText(entry.description)) return entriesFailed(`the entries came back with ${where} that is not an id and a description`);
    if (!isIsoDay(entry.day) || entry.day < asked.from || entry.day > asked.through) return entriesFailed(`the entries came back with ${where} on ${JSON.stringify(entry.day)} — not a day from ${asked.from} through ${asked.through}`);
    if (!isCents(entry.cents)) return entriesFailed(`the entries came back with ${where} not in whole cents`);
    checked.push({ id: entry.id, day: entry.day, description: entry.description, cents: entry.cents });
  }
  const sum = checked.reduce((total, entry) => total + BigInt(entry.cents), BigInt(0));
  if (sum !== BigInt(cents)) return entriesFailed(`the entries of ${asked.code} came back adding to ${functionalMoneyWords(sum)}, not the ${functionalMoneyWords(cents)} the answer says`);
  return { ok: true, value: { book: asked.book, code: asked.code, name, type, from: asked.from, through: asked.through, cents, entries: checked } };
}

/** The entries behind one book's line over a span (LINEDRILL-01) — asked of the route, read by the one check above. */
export async function readStatementEntries(book: string, code: string, from: string, through: string): Promise<Read<StatementEntriesRead>> {
  return statementEntriesAnswerOf(await readJson(`/api/statement/entries?${new URLSearchParams({ book, code, from, through }).toString()}`), { book, code, from, through });
}

/** A months read that is not ok, in words — said as every failed read here is (statementFailedWords). */
const monthsFailed = (words: string): Read<SpanMonthsRead> => ({ ok: false, words: statementFailedWords(words) });

/** One side of a book's month, checked whole (DASH-04) — its lines, each its code, its name and its cents alone — or the words that say what is not. */
function monthLinesOf(lines: unknown, what: 'revenue' | 'expense', name: string, month: string): StatementLine[] | string {
  const where = `of ${JSON.stringify(name)} in ${month}`;
  if (!Array.isArray(lines)) return `the months came back without the ${what} lines ${where}`;
  const bad = lines.findIndex((line) => !isLine(line));
  if (bad !== -1) return `the months came back with ${what === 'revenue' ? 'a' : 'an'} ${what} line ${where} that is not a code, a name and whole cents — line ${bad + 1} of ${lines.length}`;
  return (lines as StatementLine[]).map((line) => ({ code: line.code, name: line.name, cents: line.cents }));
}

/** One book by month, checked whole (DASH-04) — every month that was asked and no other, each in its place — or the words that say what is not. */
function monthsBookOf(value: unknown, n: number, asked: readonly SpanMonth[], from: string, through: string): MonthsBook | string {
  if (!isRecord(value) || !isText(value.id) || !isText(value.name)) return `the months came back with book ${n} without its id and its name`;
  const { id, name, months } = value;
  if (!Array.isArray(months)) return `the months came back without the months of ${JSON.stringify(name)}`;
  if (months.length !== asked.length) return `the months came back with ${months.length} of ${JSON.stringify(name)}, not the ${asked.length} of ${from} to ${through}`;
  const checked: BookMonthRead[] = [];
  for (const [i, { month }] of asked.entries()) {
    const held: unknown = months[i];
    if (!isRecord(held) || held.month !== month) return `the months came back with ${isRecord(held) ? JSON.stringify(held.month) : 'no month'} as month ${i + 1} of ${JSON.stringify(name)}, not ${month}`;
    const revenue = monthLinesOf(held.revenue, 'revenue', name, month);
    if (typeof revenue === 'string') return revenue;
    const expenses = monthLinesOf(held.expenses, 'expense', name, month);
    if (typeof expenses === 'string') return expenses;
    checked.push({ month, revenue, expenses });
  }
  return { id, name, months: checked };
}

/** The one check of a months answer, for the span that was asked (DASH-04): the route's failure in its own words, or the answer — whole, or not ok by name. */
export function statementMonthsAnswerOf(read: Read<Record<string, unknown>>, from: string, through: string): Read<SpanMonthsRead> {
  if (!read.ok) return monthsFailed(read.words);
  const { from: answeredFrom, through: answeredThrough, books } = read.value;
  if (answeredFrom !== from || answeredThrough !== through) return monthsFailed(`the months came back for ${JSON.stringify(answeredFrom)} → ${JSON.stringify(answeredThrough)}, not the ${from} → ${through} that was asked`);
  if (!Array.isArray(books)) return monthsFailed('the months came back without their books');
  const asked = spanMonthsOf(from, through);
  const checked: MonthsBook[] = [];
  for (const [n, value] of books.entries()) {
    const book = monthsBookOf(value, n + 1, asked, from, through);
    if (typeof book === 'string') return monthsFailed(book);
    if (checked.some((b) => b.id === book.id)) return monthsFailed(`the months came back with the book ${JSON.stringify(book.name)} twice`);
    checked.push(book);
  }
  return { ok: true, value: { from, through, books: checked } };
}

/** Every book's income statement lines by month over a span (DASH-04) — asked of the route, read by the one check above. */
export async function readStatementMonths(from: string, through: string): Promise<Read<SpanMonthsRead>> {
  return statementMonthsAnswerOf(await readJson(`/api/statement/months?${new URLSearchParams({ from, through }).toString()}`), from, through);
}
