/**
 * balanceSheetCard — THE BALANCE SHEETS ON /home, FROM THE BOOKS, AND ONE TRUTH, PURE (WORTH-01, Alex, 2026-12-20).
 * STATEMENTS-02 (Alex, 2026-12-20): each card stands in its book's section of the three statements (homeStatements.ts) —
 * no eyebrow of its own (the section's chip names the book), BALANCE_SHEET_TITLE its title in the card; one card per
 * Business book, always (Your equity $0.00 when it holds nothing); one column — the second — when the first column's day
 * is not before the second's (a wholly future span: WORTH-01's found item 12); and One truth says, in place of a thrown
 * error, a tie to a row no balance sheet holds (WORTH-01's found item 10) and a depository account tied to a row that is
 * not an asset. One truth's four ties come before these lines (homeStatements.ts fourTiesOf).
 *
 * Under the Business book's profit and loss (statementCard.ts): the balance sheets of the caller's books, and under them
 * the page's checks of itself. Both are worked out from ONE read — GET /api/balance-sheet?day=… (balanceSheetReads.ts
 * readBalanceSheets): each of the caller's books' balance sheet through each day asked, from the book's own accounts, in
 * integer cents, and the caller's bank accounts with the balances their syncs saved and their ties to the books. Every
 * figure is the books' or the bank's; this file only picks, sums and words them.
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
 *   now); WHAT YOU OWN — every Personal book's
 *   asset accounts, then each Business book as one line (its name; its owns − owes), then each Trading book as one line
 *   (its name; its owns − owes) — then Total; WHAT YOU OWE — every Personal book's liability accounts — then Total; then
 *   Net worth = owned − owed.
 * THE ROWS: an account's figure on a day is its line on that day's sheet — 0 when the sheet holds no line of it, the sum
 *   of no lines. An account 0 on both days is not drawn; a book with no balance on either day — none of its asset or
 *   liability accounts other than 0 — draws no card and no line; accounts by code, then name; a group of one row draws
 *   no Total; a group with no row is not drawn. Every figure through functionalMoneyWords.
 * ONE TRUTH, on TODAY's sheets (the checks read today beside the two days):
 *   (1) each chart row a bank account is tied to — the tied bank accounts' saved balances summed: books = bank to the cent
 *       ✓, else ! with both figures. A tied bank account with no saved balance is named — never read as 0 — and so is one
 *       whose balance is in another currency, and one whose balance states no currency (WORTH-01's rulings, 2026-12-20:
 *       only a balance stated in the books' currency is compared and written in dollars); its row is then not compared.
 *       A tied row no line of the sheets holds is books 0 — its ledger balance, the sum of no lines (WORTH-01's ruling) —
 *       when its type is one a balance sheet holds (asset, liability, equity); a tie to a row of another type is said —
 *       "<bank account names>: tied to <code> <name>, not a balance sheet account" ! — never drawn as 0, and not compared
 *       (STATEMENTS-02; refused by name, a thrown error, until then); a depository account tied to a row that is not an
 *       asset is said too — "<bank account names>: tied to <code> <name>, not an asset" ! (STATEMENTS-02). A tie the route
 *       refused — a code the chart does not hold included — is (2)'s.
 *   (2) the bank accounts tied to no book, in one line.
 *   (3) each asset or liability account below zero on its own side.
 *   (4) each book on the cards' two days (one, with one column): own − owe = equity ✓ when every book's difference is 0 on
 *       each; otherwise each book that is out, by its difference, on its column's day.
 * THE MONEY: every figure through functionalMoneyWords; this directory is in the books currency lane
 *   (scripts/assert-tool-registry.ts, the books currency law).
 *
 * THIS FILE IS PURE: no database, no network, no clock, no environment, no React.
 */
import { CURRENCY_NOT_STATED_WORDS, FUNCTIONAL_CURRENCY, functionalMoneyWords } from '@/lib/books/functionalCurrency';
import { isIsoDay } from '@/lib/budget/days';
import type { IsoDay } from '@/lib/budget/report';
import { shiftDay } from '@/lib/budget/reportView';
import type { HomeSpan } from '@/lib/home/homeDates';
import type { MonthCardAmount } from '@/lib/home/monthCards';
import { TOTAL_WORD, type StatementLine } from '@/lib/home/statementCard';
import { BOOK_WORDS, bookWordOf } from '@/lib/operations/ledger';
import { dayWords } from '@/lib/operations/work';

export type BalanceSheetCardErrorCode = 'bad-day' | 'no-day' | 'no-book' | 'not-on-sheet' | 'not-cents';

/** A day that is no day, a read that holds no sheet for a day the cards need, a book one day holds and another does not, or a sum past whole cents: refused by name. STATEMENTS-02 (2026-12-20): 'not-on-sheet' is thrown by nothing now — One truth says that tie (notOnSheetWords); a tie to a row no balance sheet holds was refused by it until then. */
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
export const PERSONAL_EYEBROW = 'Personal — you';
export const IT_OWNS_WORDS = 'WHAT IT OWNS';
export const IT_OWES_WORDS = 'WHAT IT OWES';
export const YOU_OWN_WORDS = 'WHAT YOU OWN';
export const YOU_OWE_WORDS = 'WHAT YOU OWE';
export const YOUR_EQUITY_WORDS = 'Your equity';
export const NET_WORTH_WORDS = 'Net worth';
/** The second column's head when it is today. */
export const TODAY_WORD = 'Today';
export const CHECKS_TITLE = 'One truth — the page checks itself';
export const BALANCED_WORDS = 'Balance sheets: own − owe = equity';
/** A check that holds, and one that does not. */
export const HOLDS_MARK = '✓';
export const FAILS_MARK = '!';
export const booksBankWords = (name: string, books: number, bank: number): string => `${name}: books ${functionalMoneyWords(books)} · bank ${functionalMoneyWords(bank)}`;
export const booksAreBankWords = (name: string, cents: number): string => `${name}: books = bank · ${functionalMoneyWords(cents)}`;
export const noBankBalanceWords = (bankName: string): string => `${bankName}: no bank balance saved`;
export const notInBooksCurrencyWords = (bankName: string): string => `${bankName}: bank balance not in ${FUNCTIONAL_CURRENCY}`;
export const currencyNotStatedWords = (bankName: string): string => `${bankName}: bank balance's ${CURRENCY_NOT_STATED_WORDS}`;
export const notTiedWords = (bankNames: readonly string[]): string => `${bankNames.join(', ')}: not tied to your books`;
export const belowZeroWords = (name: string): string => `${name}: below zero`;
export const outByWords = (bookName: string, difference: number, day: string): string => `${bookName}: out by ${functionalMoneyWords(difference)} on ${day}`;
/** STATEMENTS-02 (Alex, 2026-12-20): a tie to a row no balance sheet holds, and a depository account tied to a row that is not an asset — said, never thrown. */
export const notOnSheetWords = (bankNames: readonly string[], code: string, name: string): string => `${bankNames.join(', ')}: tied to ${code} ${name}, not a balance sheet account`;
export const notAnAssetWords = (bankNames: readonly string[], code: string, name: string): string => `${bankNames.join(', ')}: tied to ${code} ${name}, not an asset`;
/** The bank account type a checking or savings account is stated with (Plaid's; accounts.type) — the one a cash flow's cash is. */
export const DEPOSITORY_TYPE = 'depository';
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

/** What the cards and the checks read (balanceSheetReads.ts's checked answer is one). */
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

/** The days the checks read: the cards' two, and today when it is not one of them. */
export function checkDaysOf(days: BalanceSheetDays, today: IsoDay): readonly IsoDay[] {
  const now = dayOf(today, 'today');
  return days.asked.includes(now) ? days.asked : [...days.asked, now];
}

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

/** One check: whether it holds, and its words. */
export interface TruthLine {
  readonly holds: boolean;
  readonly words: string;
}

/** The types a balance sheet holds a line of, read as the statements read a type (trimmed, lower-cased). */
const SHEET_TYPES = ['asset', 'liability', 'equity'] as const;
type SheetType = (typeof SHEET_TYPES)[number];
const sheetTypeOf = (type: string): SheetType | null => SHEET_TYPES.find((t) => t === type.trim().toLowerCase()) ?? null;
const linesOfType = (book: BalanceSheetBook, type: SheetType): readonly StatementLine[] => (type === 'asset' ? book.assets : type === 'liability' ? book.liabilities : book.equity);
/** The currency a bank account states, read as the Banking tab writes it (functionalCurrency.ts bankCentsWords: trimmed, upper-cased, a blank none) — null when it states none. */
const statedCurrencyOf = (currency: string | null): string | null => (currency !== null && currency.trim() !== '' ? currency.trim().toUpperCase() : null);
/** Why a tied bank account's balance is not compared — no balance saved, no currency stated, another currency — or null when it is compared. */
function notComparedWords(account: BankAccountRead): string | null {
  if (account.saved_cents === null) return noBankBalanceWords(account.name);
  const currency = statedCurrencyOf(account.currency);
  if (currency === null) return currencyNotStatedWords(account.name);
  if (currency !== FUNCTIONAL_CURRENCY) return notInBooksCurrencyWords(account.name);
  return null;
}

/** ONE TRUTH: (1) the tied rows, books against the bank — a tie to a row no balance sheet holds, and a depository account tied to a row that is not an asset, said in place of a thrown error (STATEMENTS-02); (2) the bank accounts tied to no book; (3) the accounts below zero; (4) each book balancing on the cards' two days (one, with one column). (1)–(3) on today's sheets. */
export function oneTruthOf(read: BalanceSheetRead, days: BalanceSheetDays, today: IsoDay): readonly TruthLine[] {
  const now = sheetOf(read, dayOf(today, 'today'));
  const lines: TruthLine[] = [];

  // (1) each chart row a bank account is tied to — its book's order, then its code.
  const rows = new Map<string, { readonly book: BalanceSheetBook; readonly code: string; readonly name: string; readonly type: string; readonly accounts: BankAccountRead[] }>();
  for (const account of read.bank) {
    const tie = account.tie;
    if ('refused' in tie) continue;
    const key = `${tie.book_id}\u0000${tie.code}`;
    const row = rows.get(key);
    if (row !== undefined) { row.accounts.push(account); continue; }
    const book = now.books.find((b) => b.id === tie.book_id);
    if (book === undefined) throw new BalanceSheetCardError('no-book', `the bank account ${JSON.stringify(account.name)} is tied to a book no balance sheet holds`);
    rows.set(key, { book, code: tie.code, name: tie.name, type: tie.type, accounts: [account] });
  }
  const bookAt = (book: BalanceSheetBook): number => now.books.indexOf(book);
  const tied = [...rows.values()].sort((a, b) => bookAt(a.book) - bookAt(b.book) || byCode(a, b));
  for (const row of tied) {
    const type = sheetTypeOf(row.type);
    // STATEMENTS-02 (Alex, 2026-12-20): a tie to a row no balance sheet holds is said, and not compared (refused by name, a thrown 'not-on-sheet', until then — WORTH-01's found item 10).
    if (type === null) { lines.push({ holds: false, words: notOnSheetWords(row.accounts.map((a) => a.name), row.code, row.name) }); continue; }
    // STATEMENTS-02 (Alex, 2026-12-20): a depository account tied to a row that is not an asset is said — its row is no cash.
    const depository = row.accounts.filter((a) => a.type === DEPOSITORY_TYPE).map((a) => a.name);
    if (type !== 'asset' && depository.length > 0) lines.push({ holds: false, words: notAnAssetWords(depository, row.code, row.name) });
    // A balance not saved, or not stated in the books' currency, is named — and the row is not compared.
    const notCompared = row.accounts.map(notComparedWords).filter((words): words is string => words !== null);
    for (const words of notCompared) lines.push({ holds: false, words });
    if (notCompared.length > 0) continue;
    // The books: the row's lines on today's sheet, summed — none is the sum of no lines.
    const books = sumOf(linesOfType(row.book, type).filter((line) => line.code === row.code), `${row.code} ${row.name}`);
    const saved: number[] = [];
    for (const account of row.accounts) if (account.saved_cents !== null) saved.push(account.saved_cents);
    const bank = whole(saved.reduce((sum, cents) => sum + cents, 0), `the bank balances of ${row.code} ${row.name}`);
    lines.push(books === bank ? { holds: true, words: booksAreBankWords(row.name, books) } : { holds: false, words: booksBankWords(row.name, books, bank) });
  }

  // (2) the bank accounts tied to no book, in one line.
  const untied = read.bank.filter((account) => 'refused' in account.tie).map((account) => account.name);
  if (untied.length > 0) lines.push({ holds: false, words: notTiedWords(untied) });

  // (3) each asset or liability account below zero on its own side.
  for (const book of now.books) {
    for (const line of [...book.assets, ...book.liabilities]) if (line.cents < 0) lines.push({ holds: false, words: belowZeroWords(line.name) });
  }

  // (4) each book on the cards' two days — each day once (STATEMENTS-02: the second alone, with one column).
  const columns = days.first === null ? [days.second] : [days.first, days.second];
  const out: TruthLine[] = [];
  const firstSheet = sheetOf(read, columns[0].through);
  for (const book of firstSheet.books) {
    for (const column of columns) {
      const sheetBook = sameBook(sheetOf(read, column.through), book);
      if (sheetBook.difference_cents !== 0) out.push({ holds: false, words: outByWords(book.name, sheetBook.difference_cents, column.dayWords) });
    }
  }
  lines.push(...(out.length === 0 ? [{ holds: true, words: BALANCED_WORDS }] : out));
  return lines;
}
