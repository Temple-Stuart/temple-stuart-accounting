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
 * THE MONTHS (DASH-05, 2026-12-27): when the bar's dates touch two calendar months or more the page asks for the cards by month
 *   (balanceSheetCardsByMonthOf), and every card holds a column for EVERY calendar month the dates touch — the income
 *   statement's own columns (homeStatements.ts monthColumnsOf) — then START_WORD, the first column's sheet, and CHANGE_WORD, the
 *   second column's sheet less it. A month's figure is the books' through that month's last day, from one more read (GET
 *   /api/balance-sheet/months — balanceSheetReads.ts readBalanceSheetMonths, BalanceMonthsRead); a month the books were not read
 *   over, one after their last day, is BLANK: never 0, never the last balance carried on. ONE WORKING (cardsOver) holds a figure
 *   in every column of a list of columns, and the two days' cards and the cards by month are both drawn from it: each group's
 *   Total and a card's last row are summed column by column, and an account is left out only when it is 0 in all of them.
 *   THE TIE: the last month read ends on the second column's own day, so every asset and liability account reads the same on
 *   both, or the cards are refused by name (balanceTieWords). REFUSED BY NAME too, before any card is worked: dates that hold
 *   no books day, month-ends read over another span than the two columns' own, a book of the balance sheets the month-ends do
 *   not hold, a book that holds other months than another, and a month the dates do not hold.
 * THE TRADING CARD (DASH-07, 2027-01-01): beside the cards, and not one of them, both answers hold a card of every Trading book's own
 *   accounts (TRADING_CARD_KEY; tradingCardOver), over the same columns and made as a company's is: what they own, what they owe, then
 *   Your equity. The cards are what they were: on the Personal card a Trading book is still one line, what it owns less what it owes.
 *   DASH-09 (2027-01-02): with two Trading books or more, each of its lines says whose it is — its name, then its book's. Two books
 *   hold the same accounts, and two lines of one name told a reader nothing of which was which. With one book nothing changes.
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
import { NOTE_JOIN, type MonthCardAmount } from '@/lib/home/monthCards';
import { TOTAL_WORD, type StatementLine } from '@/lib/home/statementCard';
import { BOOK_WORDS, bookWordOf } from '@/lib/operations/ledger';
import { dayWords } from '@/lib/operations/work';
import { BLANK } from '@/lib/table/words';

export type BalanceSheetCardErrorCode = 'bad-day' | 'no-day' | 'no-book' | 'not-on-sheet' | 'not-cents' | 'not-tied';

/** A day that is no day, a read that holds no sheet for a day the cards need, a book one day holds and another does not, or a sum past whole cents: refused by name. DASH-05 (2026-12-27): and month-ends of other days, books or months than the cards', or an account whose last month is not the balance sheet's own figure ('not-tied'). STATEMENTS-02 (2026-12-20): 'not-on-sheet' is thrown by nothing now — a tie to a row no balance sheet holds was refused by it until then, and One truth said that tie (notOnSheetWords) from then until TRUTHOFF-01 (2026-12-21). */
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
/** DASH-05 (2026-12-27): the heads of the two columns after a balance sheet's months — the first column's sheet, and the second column's less it. */
export const START_WORD = 'Start';
export const CHANGE_WORD = 'Change';
/** DASH-05 (2026-12-27): the tie of an account's last month to the balance sheet of the same day, broken — typed once here: the account, the day, and what each of the two reads says, each figure by the books' formatter. */
export const balanceTieWords = (account: string, day: string, month: string, sheet: string): string =>
  `${account}: by month it reads ${month} through ${day}; the balance sheet through ${day} reads ${sheet}. The two reads of your books disagree — reload the page.`;
// TRUTHOFF-01 (2026-12-21): One truth's words stood here — its title (CHECKS_TITLE), its two marks (HOLDS_MARK, FAILS_MARK), the words of its lines and DEPOSITORY_TYPE (WORTH-01; STATEMENTS-02's two ties) — and left with it.
/** STATEMENTS-02 (2026-12-20): the Personal card's key — its section's balance sheet (the LLC cards are keyed by their book's id). */
export const PERSONAL_CARD_KEY = 'personal';
/** DASH-07 (2027-01-01): the key of the card of every Trading book's own accounts. */
export const TRADING_CARD_KEY = 'trading';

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

/** One book's asset and liability lines at the end of one calendar month (DASH-05, 2026-12-27): no list is left out — a month that holds no line holds two empty ones. */
export interface BalanceMonthRead {
  /** 'YYYY-MM'. */
  readonly month: string;
  /** The day its lines run through: the month's own last day, or the span's. */
  readonly through: string;
  readonly assets: readonly StatementLine[];
  readonly liabilities: readonly StatementLine[];
}

/** One book by month: the end of every calendar month of the span, first to last. */
export interface BalanceMonthsBook {
  readonly id: string;
  readonly name: string;
  readonly months: readonly BalanceMonthRead[];
}

/** What the month-ends' read holds of a span (balanceSheetReads.ts's checked answer is one): the span, and every book by month. */
export interface BalanceMonthsRead {
  readonly from: string;
  readonly through: string;
  readonly books: readonly BalanceMonthsBook[];
}

/** A calendar month's column — the month, 'YYYY-MM', and its head (homeStatements.ts monthColumnsOf): the balance sheet and the cash flow by month stand on one list of them (DASH-05, 2026-12-27). */
export interface MonthColumn {
  readonly month: string;
  readonly head: string;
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

/** A group: its name, its rows, and its Total — null when it holds one row. DASH-05 (2026-12-27): over the two days' row, or the row by month. */
export interface BalanceSheetCardGroup<Row = BalanceSheetCardRow> {
  readonly name: string;
  readonly rows: readonly Row[];
  readonly total: Row | null;
}

/** A card: its title, its groups (only those with a row), and its last row — Your equity, or Net worth. STATEMENTS-02 (2026-12-20): no eyebrow — its section's chip names the book (the card held one until then). DASH-05 (2026-12-27): over the two days' row, or the row by month. */
export interface BalanceSheetCard<Row = BalanceSheetCardRow> {
  readonly key: string;
  readonly title: string;
  readonly groups: readonly BalanceSheetCardGroup<Row>[];
  readonly bottom: Row;
}

export interface BalanceSheetCards {
  /** The first null with one column (STATEMENTS-02). */
  readonly heads: { readonly first: string | null; readonly second: string };
  /** The LLC cards, one per Business book (STATEMENTS-02: every one — one with a balance until then), then the Personal card. */
  readonly cards: readonly BalanceSheetCard[];
  /** DASH-07 (2027-01-01): the card of every Trading book's own accounts. */
  readonly trading: BalanceSheetCard;
}

/** A row by month (DASH-05, 2026-12-27): its name, its figure at each month's end — BLANK, with no cents, in a month the books were not read over — its start and its change. */
export interface BalanceSheetMonthRow {
  readonly key: string;
  readonly name: string;
  /** One a month column, in the columns' order. */
  readonly months: readonly MonthCardAmount[];
  /** The first column's sheet: the books through the day before the dates. */
  readonly start: MonthCardAmount;
  /** The second column's sheet less the first's. */
  readonly change: MonthCardAmount;
}
/** A group and a card by month (DASH-05): the two days' own shapes over that row. */
export type BalanceSheetMonthGroup = BalanceSheetCardGroup<BalanceSheetMonthRow>;
export type BalanceSheetMonthCard = BalanceSheetCard<BalanceSheetMonthRow>;

export interface BalanceSheetMonthCards {
  /** The month columns' heads, first to last. */
  readonly heads: { readonly months: readonly string[] };
  /** The LLC cards, one per Business book, then the Personal card — as the two days' are. */
  readonly cards: readonly BalanceSheetMonthCard[];
  /** DASH-07 (2027-01-01): the card of every Trading book's own accounts, as the two days' is. */
  readonly trading: BalanceSheetMonthCard;
}

/** A figure in every column, in integer cents, in the columns' order (DASH-05, 2026-12-27; a pair of them until then, the first none when the card had one column). */
type Figures = readonly number[];

/** A book's asset and liability lines in one column: a day's sheet of it, or the end of a month (DASH-05). */
interface BookLines {
  readonly assets: readonly StatementLine[];
  readonly liabilities: readonly StatementLine[];
}

const whole = (cents: number, what: string): number => {
  if (!Number.isSafeInteger(cents)) throw new BalanceSheetCardError('not-cents', `${what} came to ${String(cents)}, not whole cents`);
  return cents;
};
/** A figure in words: functionalMoneyWords, or BLANK for null — never 0 (DASH-05, 2026-12-27: a figure alone until then). */
const amountOf = (cents: number | null): MonthCardAmount => ({ cents, text: cents === null ? BLANK : functionalMoneyWords(cents) });
const sumOf = (lines: readonly StatementLine[], what: string): number => whole(lines.reduce((sum, line) => sum + line.cents, 0), what);
/** Rows summed column by column — in each, the sum of no rows is 0. `names` are the columns', in order: a sum past whole cents is refused by its column's. */
const columnSums = (rows: readonly Figures[], what: string, names: readonly string[]): Figures =>
  names.map((name, i) => whole(rows.reduce((sum, row) => sum + row[i], 0), `${what} (${name})`));
const minus = (a: Figures, b: Figures, what: string): Figures => a.map((cents, i) => whole(cents - b[i], what));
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

/** An account of one book over the columns. */
interface AccountOver {
  readonly bookId: string;
  readonly code: string;
  readonly name: string;
  readonly figures: Figures;
}

/** One list of a book's accounts over the columns, `columns` its lines in each: each account's figure in every column — its line there, or 0 when the column holds none (the sum of no lines) — in code order, an account 0 in every column left out. */
function accountsOf(bookId: string, columns: readonly (readonly StatementLine[])[]): AccountOver[] {
  const held = new Map<string, { code: string; name: string; figures: number[] }>();
  for (const [i, lines] of columns.entries()) {
    for (const line of lines) {
      const key = `${line.code}\u0000${line.name}`;
      let account = held.get(key);
      if (account === undefined) {
        account = { code: line.code, name: line.name, figures: columns.map(() => 0) };
        held.set(key, account);
      }
      account.figures[i] = whole(account.figures[i] + line.cents, `account ${line.code}`);
    }
  }
  return [...held.values()].filter((a) => a.figures.some((cents) => cents !== 0)).sort(byCode).map((a) => ({ bookId, code: a.code, name: a.name, figures: a.figures }));
}

/** A book over the columns: its asset and liability accounts and its owns − owes. */
interface BookOver {
  readonly book: BalanceSheetBook;
  readonly word: string;
  readonly assets: readonly AccountOver[];
  readonly liabilities: readonly AccountOver[];
  readonly ownsLessOwes: Figures;
}

/** `book` is the second day's — its name and its kind; `columns` its lines in every column. */
function bookOver(book: BalanceSheetBook, columns: readonly BookLines[]): BookOver {
  const owns = columns.map((column) => sumOf(column.assets, `${book.name}’s assets`));
  const owes = columns.map((column) => sumOf(column.liabilities, `${book.name}’s liabilities`));
  return {
    book,
    word: bookWordOf(book.type),
    assets: accountsOf(book.id, columns.map((column) => column.assets)),
    liabilities: accountsOf(book.id, columns.map((column) => column.liabilities)),
    ownsLessOwes: minus(owns, owes, `${book.name}’s owns less owes`),
  };
}

/** A book with a balance in any column: one of its asset or liability accounts other than 0. */
const hasBalance = (over: BookOver): boolean => over.assets.length > 0 || over.liabilities.length > 0;

/** A line of a group, on its way to a row: an account, or a book as one line. */
interface CardLine {
  readonly key: string;
  readonly name: string;
  readonly figures: Figures;
}
const accountLineOf = (account: AccountOver): CardLine => ({ key: `${account.bookId}\u0000${account.code}\u0000${account.name}`, name: account.name, figures: account.figures });

/** What a row of the cards is made of its key, its name and its figures: the two days' row, or the row by month. */
type RowOf<Row> = (key: string, name: string, figures: Figures) => Row;

/** A group of rows — none when it has no line; a Total when it has two or more. */
function groupOf<Row>(name: string, lines: readonly CardLine[], names: readonly string[], rowOf: RowOf<Row>): BalanceSheetCardGroup<Row>[] {
  if (lines.length === 0) return [];
  return [{
    name,
    rows: lines.map((line) => rowOf(line.key, line.name, line.figures)),
    total: lines.length === 1 ? null : rowOf(`${name}\u0000total`, TOTAL_WORD, columnSums(lines.map((line) => line.figures), `${name} total`, names)),
  }];
}

/**
 * THE CARDS OVER A LIST OF COLUMNS (DASH-05, 2026-12-27 — balanceSheetCardsOf's own working, over its two days alone, until then): one LLC
 * card per Business book — every one (STATEMENTS-02; one with a balance until then) — then the Personal card. `books` are the books over
 * the columns, in the second day's order; `names` the columns' own, for a refusal; `rowOf` what a row is made of.
 */
function cardsOver<Row>(books: readonly BookOver[], names: readonly string[], rowOf: RowOf<Row>): BalanceSheetCard<Row>[] {
  const ofWord = (word: string): BookOver[] => books.filter((over) => over.word === word);
  // STATEMENTS-02 (2026-12-20): every Business book's card is drawn — its section's balance sheet (one with a balance until then).
  const business = ofWord(BOOK_WORDS.sole_prop);
  const trading = ofWord(BOOK_WORDS.trading).filter(hasBalance);
  const personal = ofWord(BOOK_WORDS.personal);

  const llcCards = business.map((over): BalanceSheetCard<Row> => ({
    key: over.book.id,
    title: BALANCE_SHEET_TITLE,
    groups: [
      ...groupOf(IT_OWNS_WORDS, over.assets.map(accountLineOf), names, rowOf),
      ...groupOf(IT_OWES_WORDS, over.liabilities.map(accountLineOf), names, rowOf),
    ],
    bottom: rowOf(`${over.book.id}\u0000equity`, YOUR_EQUITY_WORDS, over.ownsLessOwes),
  }));

  const ownAccounts = personal.flatMap((over) => over.assets).sort(byCode);
  const oweAccounts = personal.flatMap((over) => over.liabilities).sort(byCode);
  // The owner's card names a Business book with a balance, as it did — one with none adds a line of 0 to nothing.
  const bookLines = [...business.filter(hasBalance), ...trading];
  const owned: CardLine[] = [...ownAccounts.map(accountLineOf), ...bookLines.map((over): CardLine => ({ key: `${over.book.id}\u0000book`, name: over.book.name, figures: over.ownsLessOwes }))];
  const owed = oweAccounts.map(accountLineOf);
  const sumsOf = (lines: readonly CardLine[], what: string): Figures => columnSums(lines.map((line) => line.figures), what, names);
  const personalCard: BalanceSheetCard<Row> = {
    key: PERSONAL_CARD_KEY,
    title: BALANCE_SHEET_TITLE,
    groups: [
      ...groupOf(YOU_OWN_WORDS, owned, names, rowOf),
      ...groupOf(YOU_OWE_WORDS, owed, names, rowOf),
    ],
    bottom: rowOf('personal\u0000net worth', NET_WORTH_WORDS, minus(sumsOf(owned, YOU_OWN_WORDS), sumsOf(owed, YOU_OWE_WORDS), NET_WORTH_WORDS)),
  };

  return [...llcCards, personalCard];
}

/**
 * THE TRADING CARD OVER THE SAME COLUMNS (DASH-07, 2027-01-01): every Trading book's own accounts in one card, made as a company's is — what
 * they own and what they owe, each in code order, then Your equity, the one less the other. With no Trading book it holds no group, and nothing.
 * DASH-09 (2027-01-02): with two Trading books or more, a line's name is followed by its book's; with one it is the account's alone.
 */
function tradingCardOver<Row>(books: readonly BookOver[], names: readonly string[], rowOf: RowOf<Row>): BalanceSheetCard<Row> {
  const trading = books.filter((over) => over.word === BOOK_WORDS.trading);
  const several = trading.length > 1;
  /** One side of every Trading book, in code order: each account a line, which says whose it is when there are several books. */
  const linesOf = (side: 'assets' | 'liabilities'): CardLine[] => trading
    .flatMap((over) => over[side].map((account) => ({ account, book: over.book.name })))
    .sort((a, b) => byCode(a.account, b.account))
    .map(({ account, book }): CardLine => {
      const line = accountLineOf(account);
      return several ? { ...line, name: `${line.name}${NOTE_JOIN}${book}` } : line;
    });
  return {
    key: TRADING_CARD_KEY,
    title: BALANCE_SHEET_TITLE,
    groups: [
      ...groupOf(IT_OWNS_WORDS, linesOf('assets'), names, rowOf),
      ...groupOf(IT_OWES_WORDS, linesOf('liabilities'), names, rowOf),
    ],
    bottom: rowOf(`${TRADING_CARD_KEY}\u0000equity`, YOUR_EQUITY_WORDS, columnSums(trading.map((over) => over.ownsLessOwes), YOUR_EQUITY_WORDS, names)),
  };
}

/** The two days' columns, as a refusal names them. */
const FIRST_COLUMN = 'first column';
const SECOND_COLUMN = 'second column';

/** The two days hold the same books: one a day holds and the other does not is refused by name. */
function sameBooks(first: BalanceSheetDay, second: BalanceSheetDay): void {
  for (const book of second.books) sameBook(first, book);
  for (const book of first.books) sameBook(second, book);
}

/** THE CARDS of the two days (one, with one column): one LLC card per Business book, then the Personal card — cardsOver, over the two columns or the one. DASH-07 (2027-01-01): and, beside them, the Trading card over the same. */
export function balanceSheetCardsOf(read: BalanceSheetRead, days: BalanceSheetDays): BalanceSheetCards {
  if (days.first === null) {
    const only = sheetOf(read, days.second.through);
    const books = only.books.map((book) => bookOver(book, [book]));
    const rowOf: RowOf<BalanceSheetCardRow> = (key, name, [now]) => ({ key, name, first: null, second: amountOf(now) });
    return { heads: { first: null, second: days.second.head }, cards: cardsOver(books, [SECOND_COLUMN], rowOf), trading: tradingCardOver(books, [SECOND_COLUMN], rowOf) };
  }
  const first = sheetOf(read, days.first.through);
  const second = sheetOf(read, days.second.through);
  sameBooks(first, second);
  const books = second.books.map((book) => bookOver(book, [sameBook(first, book), book]));
  const names = [FIRST_COLUMN, SECOND_COLUMN];
  const rowOf: RowOf<BalanceSheetCardRow> = (key, name, [then, now]) => ({ key, name, first: amountOf(then), second: amountOf(now) });
  return { heads: { first: days.first.head, second: days.second.head }, cards: cardsOver(books, names, rowOf), trading: tradingCardOver(books, names, rowOf) };
}

/** Months in words, for a refusal: each 'YYYY-MM' — or that there is none. */
const monthsWords = (months: readonly string[]): string => (months.length === 0 ? 'no month' : months.join(', '));

/** The months the month-ends hold, first to last — every book the same ones; with no book, none was read. A book that holds others than the first's is refused by name. */
function monthsHeldOf(ends: BalanceMonthsRead): readonly string[] {
  if (ends.books.length === 0) return [];
  const [first, ...others] = ends.books;
  const held = first.months.map((m) => m.month);
  for (const book of others) {
    const months = book.months.map((m) => m.month);
    if (months.length !== held.length || months.some((month, i) => month !== held[i])) throw new BalanceSheetCardError('bad-day', `the month-ends hold ${monthsWords(months)} of the book ${JSON.stringify(book.name)} and ${monthsWords(held)} of ${JSON.stringify(first.name)} — every book is read over the same months`);
  }
  return held;
}

/** A book of the balance sheets, by month — one the month-ends do not hold is refused by name. */
function monthsOfBook(ends: BalanceMonthsRead, book: BalanceSheetBook): readonly BalanceMonthRead[] {
  const found = ends.books.find((b) => b.id === book.id);
  if (found === undefined) throw new BalanceSheetCardError('no-book', `the book ${JSON.stringify(book.name)} is on the balance sheets and not in the month-ends of ${ends.from} to ${ends.through}`);
  return found.months;
}

/**
 * THE CARDS BY MONTH (DASH-05, 2026-12-27): the same cards over the first column's sheet, the end of each month the month-ends hold, and the
 * second column's sheet. A row's months are `columns`, in their order — one the month-ends do not hold is BLANK, never 0 and never a balance
 * carried on; its start is the first sheet's figure; its change the second sheet's less the first's. Refused by name: dates that hold no
 * books day; month-ends of another span than the two columns' own; books of other months than each other's; a month the columns do not hold;
 * a book of the balance sheets the month-ends do not; and THE TIE — the last month read ends on the second sheet's own day, so every asset
 * and liability account reads the same on both.
 */
export function balanceSheetCardsByMonthOf(read: BalanceSheetRead, days: BalanceSheetDays, columns: readonly MonthColumn[], ends: BalanceMonthsRead): BalanceSheetMonthCards {
  if (days.first === null) throw new BalanceSheetCardError('no-day', 'the dates hold no day of your books — a balance sheet by month opens on the balance before them');
  const opens = shiftDay(days.first.through, 1);
  if (ends.from !== opens || ends.through !== days.second.through) throw new BalanceSheetCardError('bad-day', `the month-ends were read over ${ends.from} to ${ends.through}, not the balance sheets' ${opens} to ${days.second.through}`);
  const held = monthsHeldOf(ends);
  for (const month of held) if (!columns.some((column) => column.month === month)) throw new BalanceSheetCardError('bad-day', `the month-ends hold ${month}, a month the dates do not hold`);

  const first = sheetOf(read, days.first.through);
  const second = sheetOf(read, days.second.through);
  sameBooks(first, second);
  // Every row's figures: the first sheet's, then each month's the month-ends hold, then the second sheet's.
  const books = second.books.map((book) => bookOver(book, [sameBook(first, book), ...monthsOfBook(ends, book), book]));
  const [lastMonth, end] = [held.length, held.length + 1];

  // THE TIE — the last month read and the second sheet run through one day.
  if (held.length > 0) {
    for (const { code, name, figures } of books.flatMap((over) => [...over.assets, ...over.liabilities])) {
      if (figures[lastMonth] !== figures[end]) throw new BalanceSheetCardError('not-tied', balanceTieWords(`${code} (${name})`, days.second.dayWords, functionalMoneyWords(figures[lastMonth]), functionalMoneyWords(figures[end])));
    }
  }

  const at = columns.map((column) => held.indexOf(column.month));
  const names = [FIRST_COLUMN, ...held, SECOND_COLUMN];
  const rowOf: RowOf<BalanceSheetMonthRow> = (key, name, figures) => ({
    key,
    name,
    months: at.map((i) => amountOf(i === -1 ? null : figures[i + 1])),
    start: amountOf(figures[0]),
    change: amountOf(whole(figures[end] - figures[0], `${name}’s change`)),
  });
  return { heads: { months: columns.map((column) => column.head) }, cards: cardsOver(books, names, rowOf), trading: tradingCardOver(books, names, rowOf) };
}

// ── ONE TRUTH ───────────────────────────────────────────────────────────────
// TRUTHOFF-01 (2026-12-21): One truth stood here — TruthLine, oneTruthOf and the helpers only it read (SHEET_TYPES,
// sheetTypeOf, linesOfType, statedCurrencyOf, notComparedWords), WORTH-01's with STATEMENTS-02's two ties said in place of
// a thrown error — and left /home with its card.
