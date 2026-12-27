/**
 * balanceSheetCard — THE BALANCE SHEETS ON /home, FROM THE BOOKS, PURE (WORTH-01, Alex, 2026-12-20; "AND ONE TRUTH" until
 * TRUTHOFF-01, 2026-12-21, when One truth left /home and what existed only for it left this file).
 * STATEMENTS-02 (Alex, 2026-12-20): each card stands in its book's section of the three statements (homeStatements.ts) —
 * no eyebrow of its own (the section's chip names the book), BALANCE_SHEET_TITLE its title in the card; one card per
 * Business book, always (Your equity $0.00 when it holds nothing); one column — the second — when the first column's day
 * is not before the second's (a wholly future span: WORTH-01's found item 12). TRUTHOFF-01 (2026-12-21): One truth said,
 * in place of a thrown error, a tie to a row no balance sheet holds (WORTH-01's found item 10) and a depository account
 * tied to a row that is not an asset, after its four ties (homeStatements.ts fourTiesOf), from STATEMENTS-02 until then.
 * DASH-01 (Alex, 2026-12-27): a book's three statements stand in ONE card, one at a time (HomeStatements.tsx) — so
 * BALANCE_SHEET_TITLE is the words of this statement's button, drawn in no heading of the statement's own; and a section's
 * name (the book's own, or PERSONAL_EYEBROW — Personal) is a heading beside a rule, where its chip stood.
 *
 * Under the Business book's profit and loss (statementCard.ts): the balance sheets of the caller's books — and under them
 * the page's checks of itself until TRUTHOFF-01 (2026-12-21). They are worked out from ONE read — GET /api/balance-sheet?day=…
 * (balanceSheetReads.ts readBalanceSheets): each of the caller's books' balance sheet through each day asked, from the
 * book's own accounts, in integer cents, and the caller's bank accounts with the balances their syncs saved and their
 * ties to the books (which only the checks read, and nothing here since TRUTHOFF-01). Every figure is the books'; this
 * file only picks, sums and words them.
 *
 * THE TWO DAYS, from the one Dates bar's span (homeDates.ts): the FIRST column is the books through the day before the
 *   bar's first day, headed with the first day — its start; the SECOND is the books through the bar's last day, or
 *   through today when today comes first, headed TODAY_WORD when it is today. Heads in work.ts dayWords. STATEMENTS-02: a
 *   first column whose day is not before the second's is not drawn — one column, the second.
 * THE BOOKS, by the type each is stored with, read by the ledger's rule (ledger.ts bookWordOf — a type outside the three
 *   is thrown by name): Personal (personal), Business (sole_prop), Trading (trading).
 * THE LLC CARD, one per Business book (STATEMENTS-02: every one — one with a balance until then): its title
 *   BALANCE_SHEET_TITLE (its eyebrow the book's own name until STATEMENTS-02); WHAT IT OWNS — its
 *   asset accounts; WHAT IT OWES — its liability accounts; then Your equity = owns − owes.
 * THE PERSONAL CARD: its title BALANCE_SHEET_TITLE (its eyebrow PERSONAL_EYEBROW until STATEMENTS-02 — the section's chip
 *   from then, and since DASH-01, Alex, 2026-12-27, the section's name, Personal, beside its rule); WHAT YOU OWN — every Personal book's
 *   asset accounts, then each Business book as one line (its name; its owns − owes), then each Trading book as one line
 *   (its name; its owns − owes) — then Total; WHAT YOU OWE — every Personal book's liability accounts — then Total; then
 *   Net worth = owned − owed.
 * THE ROWS: an account's figure on a day is its line on that day's sheet — 0 when the sheet holds no line of it, the sum
 *   of no lines. An account 0 on both days is not drawn; a book with no balance on either day — none of its asset or
 *   liability accounts other than 0 — draws no card and no line; accounts by code, then name; a group of one row draws
 *   no Total; a group with no row is not drawn. Every figure through functionalMoneyWords.
 * ONE TRUTH — TRUTHOFF-01 (2026-12-21): the page's checks of itself on today's sheets (each tied chart row, books against
 *   the bank; the bank accounts tied to no book; each account below zero; each book balancing on the cards' days) were
 *   worked out here — oneTruthOf, its lines' words and marks, and checkDaysOf (today read beside the cards' days) — from
 *   WORTH-01 (2026-12-20) until then, and left with One truth: the balance sheets are read over the cards' days alone.
 * THE MONEY: every figure through functionalMoneyWords; this directory is in the books currency lane
 *   (scripts/assert-tool-registry.ts, the books currency law).
 *
 * THIS FILE IS PURE: no database, no network, no clock, no environment, no React.
 */
import { functionalMoneyWords } from '@/lib/books/functionalCurrency';
import { isIsoDay } from '@/lib/budget/days';
import type { IsoDay } from '@/lib/budget/report';
import { shiftDay } from '@/lib/budget/reportView';
import type { HomeSpan } from '@/lib/home/homeDates';
import type { MonthCardAmount } from '@/lib/home/monthCards';
import { TOTAL_WORD, type StatementLine } from '@/lib/home/statementCard';
import { BOOK_WORDS, bookWordOf } from '@/lib/operations/ledger';
import { dayWords } from '@/lib/operations/work';

export type BalanceSheetCardErrorCode = 'bad-day' | 'no-day' | 'no-book' | 'not-on-sheet' | 'not-cents';

/** A day that is no day, a read that holds no sheet for a day the cards need, a book one day holds and another does not, or a sum past whole cents: refused by name. STATEMENTS-02 (2026-12-20): 'not-on-sheet' is thrown by nothing now — a tie to a row no balance sheet holds was refused by it until then, and One truth said that tie (notOnSheetWords) from then until TRUTHOFF-01 (2026-12-21). */
export class BalanceSheetCardError extends Error {
  readonly code: BalanceSheetCardErrorCode;
  constructor(code: BalanceSheetCardErrorCode, message: string) {
    super(`BALANCE SHEETS: ${message}`);
    this.name = 'BalanceSheetCardError';
    this.code = code;
  }
}

// ── THE WORDS ───────────────────────────────────────────────────────────────

export const BALANCE_SHEET_TITLE = 'Balance sheet';
/** The Personal section's name on /home (HomeStatements.tsx). DASH-01 (Alex, 2026-12-27): Personal, as the approved design names it — Personal and a long dash and you, until then; the constant keeps its name. */
export const PERSONAL_EYEBROW = 'Personal';
export const IT_OWNS_WORDS = 'WHAT IT OWNS';
export const IT_OWES_WORDS = 'WHAT IT OWES';
export const YOU_OWN_WORDS = 'WHAT YOU OWN';
export const YOU_OWE_WORDS = 'WHAT YOU OWE';
export const YOUR_EQUITY_WORDS = 'Your equity';
export const NET_WORTH_WORDS = 'Net worth';
/** The second column's head when it is today. */
export const TODAY_WORD = 'Today';
// TRUTHOFF-01 (2026-12-21): One truth's words stood here — its title (CHECKS_TITLE), its two marks (HOLDS_MARK, FAILS_MARK), the words of its lines and DEPOSITORY_TYPE (WORTH-01; STATEMENTS-02's two ties) — and left with it.
/** STATEMENTS-02 (2026-12-20): the Personal card's key — its section's balance sheet (the LLC cards are keyed by their book's id). */
export const PERSONAL_CARD_KEY = 'personal';

// ── THE READ ────────────────────────────────────────────────────────────────

/** One book's balance sheet through one day, as the route answers it: its lines (code, name, integer cents — each on its own type's side, signed), its totals and its difference. */
export interface BalanceSheetBook {
  readonly id: string;
  readonly name: string;
  /** entities.entity_type, as stored. */
  readonly type: string;
  readonly assets: readonly StatementLine[];
  readonly liabilities: readonly StatementLine[];
  readonly equity: readonly StatementLine[];
  readonly total_assets_cents: number;
  readonly total_liabilities_cents: number;
  /** The equity accounts and the earnings no closing entry has moved yet (statements.ts totalEquity). */
  readonly total_equity_cents: number;
  /** total_assets_cents − total_liabilities_cents − total_equity_cents. */
  readonly difference_cents: number;
}

/** Every book of the caller's through one day. */
export interface BalanceSheetDay {
  readonly day: IsoDay;
  readonly books: readonly BalanceSheetBook[];
}

/** A bank account's tie to the books: its book and that book's chart row (code, name, account type as saved) — or the refusal's own words. */
export type BankTie =
  | { readonly book_id: string; readonly code: string; readonly name: string; readonly type: string }
  | { readonly refused: string };

/** A bank account of the Banking tab's list: what the bank states and the sync saved, and its tie. */
export interface BankAccountRead {
  readonly name: string;
  readonly mask: string | null;
  readonly type: string;
  /** The currency the account states (isoCurrencyCode as saved); null when it states none. */
  readonly currency: string | null;
  /** The balance its sync saved, in whole cents; null when none is saved — never 0. */
  readonly saved_cents: number | null;
  readonly tie: BankTie;
}

/** What the cards read (balanceSheetReads.ts's checked answer is one) — and the checks, its bank accounts theirs alone, until TRUTHOFF-01 (2026-12-21). */
export interface BalanceSheetRead {
  readonly days: readonly BalanceSheetDay[];
  readonly bank: readonly BankAccountRead[];
}

// ── THE TWO DAYS ────────────────────────────────────────────────────────────

/** A column: the day its books run through, its head, and its day in words (said when a book is out on it). */
export interface BalanceSheetColumn {
  readonly through: IsoDay;
  readonly head: string;
  readonly dayWords: string;
}

export interface BalanceSheetDays {
  /** STATEMENTS-02 (2026-12-20): null when its day is not before the second's — a wholly future span draws one column. */
  readonly first: BalanceSheetColumn | null;
  readonly second: BalanceSheetColumn;
  /** The days the cards read, each once: the first column's, then the second's. */
  readonly asked: readonly IsoDay[];
}

const dayOf = (day: string, what: string): IsoDay => {
  if (!isIsoDay(day)) throw new BalanceSheetCardError('bad-day', `${what} ${JSON.stringify(day)} is not a day`);
  return day;
};

/** THE TWO DAYS of the bar's span: the books through the day before its first day, headed with the first day; and the books through its last day, or through today when today comes first, headed TODAY_WORD when it is today. STATEMENTS-02 (Alex, 2026-12-20): a first column whose day is not before the second's is none — one column, the second (both were drawn until then, a day asked once). */
export function balanceSheetDaysOf(span: HomeSpan, today: IsoDay): BalanceSheetDays {
  const from = dayOf(span.from, 'the first day');
  const to = dayOf(span.to, 'the last day');
  const now = dayOf(today, 'today');
  const firstDay = shiftDay(from, -1);
  const secondDay = now < to ? now : to;
  const second: BalanceSheetColumn = { through: secondDay, head: secondDay === now ? TODAY_WORD : dayWords(secondDay), dayWords: dayWords(secondDay) };
  if (firstDay >= secondDay) return { first: null, second, asked: [second.through] };
  const first: BalanceSheetColumn = { through: firstDay, head: dayWords(from), dayWords: dayWords(from) };
  return { first, second, asked: [first.through, second.through] };
}

// TRUTHOFF-01 (2026-12-21): checkDaysOf stood here — the cards' days, and today when it was not one of them: the days the checks read. The balance sheets are read over the cards' own days (BalanceSheetDays.asked) since.

// ── THE CARDS ───────────────────────────────────────────────────────────────

/** A row: its name and its figure in each column — the first none when the card has one column (STATEMENTS-02). */
export interface BalanceSheetCardRow {
  readonly key: string;
  readonly name: string;
  readonly first: MonthCardAmount | null;
  readonly second: MonthCardAmount;
}

/** A group: its name, its rows, and its Total — null when it holds one row. */
export interface BalanceSheetCardGroup {
  readonly name: string;
  readonly rows: readonly BalanceSheetCardRow[];
  readonly total: BalanceSheetCardRow | null;
}

/** A card: its title, its groups (only those with a row), and its last row — Your equity, or Net worth. STATEMENTS-02 (2026-12-20): no eyebrow — its section's chip names the book (the card held one until then). */
export interface BalanceSheetCard {
  readonly key: string;
  readonly title: string;
  readonly groups: readonly BalanceSheetCardGroup[];
  readonly bottom: BalanceSheetCardRow;
}

export interface BalanceSheetCards {
  /** The first null with one column (STATEMENTS-02). */
  readonly heads: { readonly first: string | null; readonly second: string };
  /** The LLC cards, one per Business book (STATEMENTS-02: every one — one with a balance until then), then the Personal card. */
  readonly cards: readonly BalanceSheetCard[];
}

/** A figure in each column, in integer cents — the first null when the card has one column (STATEMENTS-02): every first of a card is a figure, or every one is null. */
interface Pair {
  readonly first: number | null;
  readonly second: number;
}

const whole = (cents: number, what: string): number => {
  if (!Number.isSafeInteger(cents)) throw new BalanceSheetCardError('not-cents', `${what} came to ${String(cents)}, not whole cents`);
  return cents;
};
const amountOf = (cents: number): MonthCardAmount => ({ cents, text: functionalMoneyWords(cents) });
const rowOf = (key: string, name: string, figures: Pair): BalanceSheetCardRow => ({ key, name, first: figures.first === null ? null : amountOf(figures.first), second: amountOf(figures.second) });
const sumOf = (lines: readonly StatementLine[], what: string): number => whole(lines.reduce((sum, line) => sum + line.cents, 0), what);
/** The first column's figures summed — none when the card has one column (`two` false); a first column with no figure on a two-column card is refused by name. */
function firstSum(figures: readonly (number | null)[], two: boolean, what: string): number | null {
  if (!two) return null;
  const known: number[] = [];
  for (const f of figures) {
    if (f === null) throw new BalanceSheetCardError('not-cents', `${what} has a first column with no figure`);
    known.push(f);
  }
  return whole(known.reduce((sum, f) => sum + f, 0), `${what} (first column)`);
}
const pairSum = (rows: readonly Pair[], what: string, two: boolean): Pair => ({
  first: firstSum(rows.map((row) => row.first), two, what),
  second: whole(rows.reduce((sum, row) => sum + row.second, 0), `${what} (second column)`),
});
const minus = (a: Pair, b: Pair, what: string): Pair => ({ first: a.first === null || b.first === null ? null : whole(a.first - b.first, what), second: whole(a.second - b.second, what) });
/** By code, then by name — the order every statement lists its accounts in (statements.ts). */
const byCode = (a: { readonly code: string; readonly name: string }, b: { readonly code: string; readonly name: string }): number =>
  a.code < b.code ? -1 : a.code > b.code ? 1 : a.name < b.name ? -1 : a.name > b.name ? 1 : 0;

/** The sheet of one day, from the read — a day the read does not hold is refused by name. */
function sheetOf(read: BalanceSheetRead, day: IsoDay): BalanceSheetDay {
  const sheet = read.days.find((d) => d.day === day);
  if (sheet === undefined) throw new BalanceSheetCardError('no-day', `the read holds no balance sheet through ${day}`);
  return sheet;
}

/** A book on another day's sheet — one that sheet does not hold is refused by name. */
function sameBook(sheet: BalanceSheetDay, book: BalanceSheetBook): BalanceSheetBook {
  const found = sheet.books.find((b) => b.id === book.id);
  if (found === undefined) throw new BalanceSheetCardError('no-book', `the book ${JSON.stringify(book.name)} is on one day’s balance sheets and not on ${sheet.day}’s`);
  return found;
}

/** An account of one book over the two days. */
interface AccountPair extends Pair {
  readonly bookId: string;
  readonly code: string;
  readonly name: string;
}

/** One list of a book's accounts over the two days: each account's figure on each day — its line, or 0 when that day's sheet holds none (the sum of no lines) — in code order, an account 0 on both days left out. STATEMENTS-02 (2026-12-20): `first` null — one column — leaves every first figure none, and an account 0 on the one day out. */
function accountsOf(bookId: string, first: readonly StatementLine[] | null, second: readonly StatementLine[]): AccountPair[] {
  const held = new Map<string, { code: string; name: string; first: number; second: number }>();
  const add = (line: StatementLine, column: 'first' | 'second'): void => {
    const key = `${line.code}\u0000${line.name}`;
    let account = held.get(key);
    if (account === undefined) {
      account = { code: line.code, name: line.name, first: 0, second: 0 };
      held.set(key, account);
    }
    account[column] = whole(account[column] + line.cents, `account ${line.code}`);
  };
  if (first !== null) for (const line of first) add(line, 'first');
  for (const line of second) add(line, 'second');
  return [...held.values()].filter((a) => a.first !== 0 || a.second !== 0).sort(byCode).map((a) => ({ bookId, code: a.code, name: a.name, first: first === null ? null : a.first, second: a.second }));
}

/** A book over the two days: its asset and liability accounts and its owns − owes. */
interface BookPair {
  readonly book: BalanceSheetBook;
  readonly word: string;
  readonly assets: readonly AccountPair[];
  readonly liabilities: readonly AccountPair[];
  readonly ownsLessOwes: Pair;
}

/** STATEMENTS-02 (2026-12-20): `first` null with one column — the book is the second day's. */
function bookPairOf(first: BalanceSheetBook | null, second: BalanceSheetBook): BookPair {
  const owns: Pair = { first: first === null ? null : sumOf(first.assets, `${second.name}’s assets`), second: sumOf(second.assets, `${second.name}’s assets`) };
  const owes: Pair = { first: first === null ? null : sumOf(first.liabilities, `${second.name}’s liabilities`), second: sumOf(second.liabilities, `${second.name}’s liabilities`) };
  return {
    book: second,
    word: bookWordOf(second.type),
    assets: accountsOf(second.id, first === null ? null : first.assets, second.assets),
    liabilities: accountsOf(second.id, first === null ? null : first.liabilities, second.liabilities),
    ownsLessOwes: minus(owns, owes, `${second.name}’s owns less owes`),
  };
}

/** A book with a balance on either day: one of its asset or liability accounts other than 0. */
const hasBalance = (pair: BookPair): boolean => pair.assets.length > 0 || pair.liabilities.length > 0;

const accountRowOf = (account: AccountPair): BalanceSheetCardRow => rowOf(`${account.bookId}\u0000${account.code}\u0000${account.name}`, account.name, account);

/** A group of rows — none when it has no row; a Total when it has two or more. */
function groupOf(name: string, rows: readonly BalanceSheetCardRow[], figures: readonly Pair[], two: boolean): BalanceSheetCardGroup[] {
  if (rows.length === 0) return [];
  return [{ name, rows, total: rows.length === 1 ? null : rowOf(`${name}\u0000total`, TOTAL_WORD, pairSum(figures, `${name} total`, two)) }];
}

/** THE CARDS of the two days (one, with one column): one LLC card per Business book — every one (STATEMENTS-02; one with a balance until then) — then the Personal card. */
export function balanceSheetCardsOf(read: BalanceSheetRead, days: BalanceSheetDays): BalanceSheetCards {
  const two = days.first !== null;
  const firstSheet = days.first === null ? null : sheetOf(read, days.first.through);
  const secondSheet = sheetOf(read, days.second.through);
  const books = secondSheet.books.map((book) => bookPairOf(firstSheet === null ? null : sameBook(firstSheet, book), book));
  if (firstSheet !== null) for (const book of firstSheet.books) sameBook(secondSheet, book);
  const ofWord = (word: string): BookPair[] => books.filter((pair) => pair.word === word);
  // STATEMENTS-02 (2026-12-20): every Business book's card is drawn — its section's balance sheet (one with a balance until then).
  const business = ofWord(BOOK_WORDS.sole_prop);
  const trading = ofWord(BOOK_WORDS.trading).filter(hasBalance);
  const personal = ofWord(BOOK_WORDS.personal);

  const llcCards = business.map((pair): BalanceSheetCard => ({
    key: pair.book.id,
    title: BALANCE_SHEET_TITLE,
    groups: [
      ...groupOf(IT_OWNS_WORDS, pair.assets.map(accountRowOf), pair.assets, two),
      ...groupOf(IT_OWES_WORDS, pair.liabilities.map(accountRowOf), pair.liabilities, two),
    ],
    bottom: rowOf(`${pair.book.id}\u0000equity`, YOUR_EQUITY_WORDS, pair.ownsLessOwes),
  }));

  const ownAccounts = personal.flatMap((pair) => pair.assets).sort(byCode);
  const oweAccounts = personal.flatMap((pair) => pair.liabilities).sort(byCode);
  // The owner's card names a Business book with a balance, as it did — one with none adds a line of 0 to nothing.
  const bookLines = [...business.filter(hasBalance), ...trading];
  const owned: Pair[] = [...ownAccounts, ...bookLines.map((pair) => pair.ownsLessOwes)];
  const ownRows = [...ownAccounts.map(accountRowOf), ...bookLines.map((pair) => rowOf(`${pair.book.id}\u0000book`, pair.book.name, pair.ownsLessOwes))];
  const personalCard: BalanceSheetCard = {
    key: PERSONAL_CARD_KEY,
    title: BALANCE_SHEET_TITLE,
    groups: [
      ...groupOf(YOU_OWN_WORDS, ownRows, owned, two),
      ...groupOf(YOU_OWE_WORDS, oweAccounts.map(accountRowOf), oweAccounts, two),
    ],
    bottom: rowOf('personal\u0000net worth', NET_WORTH_WORDS, minus(pairSum(owned, YOU_OWN_WORDS, two), pairSum(oweAccounts, YOU_OWE_WORDS, two), NET_WORTH_WORDS)),
  };

  return { heads: { first: days.first === null ? null : days.first.head, second: days.second.head }, cards: [...llcCards, personalCard] };
}

// ── ONE TRUTH ───────────────────────────────────────────────────────────────
// TRUTHOFF-01 (2026-12-21): One truth stood here — TruthLine, oneTruthOf and the helpers only it read (SHEET_TYPES,
// sheetTypeOf, linesOfType, statedCurrencyOf, notComparedWords), WORTH-01's with STATEMENTS-02's two ties said in place of
// a thrown error — and left /home with its card.
