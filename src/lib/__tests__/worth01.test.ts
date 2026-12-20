/**
 * WORTH-01 (Alex, 2026-12-20) — THE BALANCE SHEETS ON /home, FROM THE BOOKS, AND ONE TRUTH.
 *
 * Under the Business book's profit and loss, /home draws the balance sheets of the caller's books — one card per Business
 * book, and the owner's card, which holds each Business and each Trading book as one line — through two days of the one
 * Dates bar, and under them ONE TRUTH, the page's checks of itself. One new route, GET /api/balance-sheet
 * (src/app/api/balance-sheet/route.ts — the verified cookie, then the users row, 401 and 404 before any read, every read
 * the caller's own, no Plaid call), over one new read (src/lib/books/statementsRead.ts readOwnAccountRows), checked whole
 * by src/components/home/balanceSheetReads.ts, worked by the pure leaf src/lib/home/balanceSheetCard.ts, drawn by
 * src/components/home/HomeBalanceSheets.tsx and src/components/home/HomeChecks.tsx, mounted fourth and fifth by
 * src/components/answers/AnswersClient.tsx; the old Net worth page, its route, its read and its menu link are gone.
 * STATEMENTS-02 (2026-12-20): re-pointed in place — the tie is src/lib/books/bankTie.ts's, which the route is handed (the
 * route's own function until then); every Business book has a card (one with a balance until then), with no eyebrow; the
 * views are pure, drawn by src/components/home/HomeStatements.tsx, which holds the one read for the cards and One truth
 * (each view read for itself, in its own boundary, until then).
 *
 *   W1 THE ROUTE · W2 THE FIGURES · W3 THE DAYS · W4 ONE TRUTH · W5 THE PAGE
 *
 * Made-up everything: the users, their books and their names, the chart's codes, the entries, the bank accounts, their
 * currencies, the days and the cents.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
Object.assign(globalThis, { React }); // the views' JSX reads React as a global under tsx (monthCards01.test.ts's way)
import { code, comments, functionBody } from '../sourceText';
import { signCookie, verifyCookie } from '../cookie-auth';
import * as statements from '../books/statements';
import { balanceSheetOf } from '../books/statements';
import * as statementsRead from '../books/statementsRead';
import { NO_OWN_BOOK_ASKED_WORDS, readOwnAccountRows } from '../books/statementsRead';
import * as bankTie from '../books/bankTie'; // STATEMENTS-02 (2026-12-20): re-pointed — the route is handed the one tie (the bank side and the reconciliation, whole, until then)
import { noAccountCodeWords, noEntityWords } from '../books/bankSide';
import { noCoaRowWords } from '../books/reconciliation';
import * as budgetDays from '../budget/days';
import { functionalMoneyWords } from '../books/functionalCurrency';
import { LEDGER_LOADING_WORDS } from '../operations/ledger';
import { dayWords } from '../operations/work';
import { FROM_AFTER_TO_WORDS, homeDatesOf, notADayWords } from '../home/homeDates';
import { statementFailedWords } from '../home/statementCard';
import {
  BalanceSheetCardError, FAILS_MARK, HOLDS_MARK, balanceSheetCardsOf, balanceSheetDaysOf, checkDaysOf, oneTruthOf,
  type BalanceSheetBook, type BalanceSheetCard, type BalanceSheetCardRow, type BalanceSheetDays, type BalanceSheetRead,
  type BankAccountRead, type BankTie, type TruthLine,
} from '../home/balanceSheetCard';
import type { CompareRead } from '../home/compareCards';
import * as answers from '../answers';
import { ANSWERS_HOME, ANSWER_READS } from '../answers';
import { navFamilies, navRows } from '../nav';
import { TOOL_GATE } from '../offer';
import { OWNER_UTILITIES } from '../shellMenu';
import { FAMILY_READS } from '../toolRegistry';
import { balanceSheetAnswerOf, readBalanceSheets } from '@/components/home/balanceSheetReads';
// STATEMENTS-02 (2026-12-20): re-pointed — pure views, drawn by the one statements component, which holds the read (each view read for itself until then).
import { BalanceSheetCardView, type BalanceSheetView } from '@/components/home/HomeBalanceSheets';
import { ChecksView } from '@/components/home/HomeChecks';
import type { CardState } from '@/components/home/HomeStatementCard';
import { HomeStatementsView, homeStatementsStateOf, type HomeStatementsState } from '@/components/home/HomeStatements';
import { SIGNED_OUT_WORDS, type Read } from '@/components/workbench/operations/week/weekReads';
import UtilitiesMenu from '@/components/ui/UtilitiesMenu';

const ROUTE = 'src/app/api/balance-sheet/route.ts';
const READ_FILE = 'src/lib/books/statementsRead.ts';
const READER = 'src/components/home/balanceSheetReads.ts';
const LEAF = 'src/lib/home/balanceSheetCard.ts';
const SHEETS_HOST = 'src/components/home/HomeBalanceSheets.tsx';
const CHECKS_HOST = 'src/components/home/HomeChecks.tsx';
const STATEMENTS_HOST = 'src/components/home/HomeStatements.tsx'; // STATEMENTS-02 (2026-12-20): the one component holding the page's reads
const TIE = 'src/lib/books/bankTie.ts'; // STATEMENTS-02 (2026-12-20): the one tie — the route's own function until then
const ANSWERS_CLIENT = 'src/components/answers/AnswersClient.tsx';
const ANSWERS_LEAF = 'src/lib/answers.ts';
const MIDDLEWARE = 'src/middleware.ts';
const LAW = 'scripts/assert-tool-registry.ts';
const OLD_PAGE = 'src/app/net-worth/page.tsx';
const OLD_ROUTE = 'src/app/api/net-worth/route.ts';
const count = (text: string, piece: string): number => text.split(piece).length - 1;
const money = functionalMoneyWords;
process.env.JWT_SECRET ??= 'worth01 made-up key'; // the cookie's key for this run, made up (auth01.test.ts's way)

/** May 2032 — the Dates bar's span in most runs here; today is the 20th. */
const MAY = { from: '2032-05-01', to: '2032-05-31' } as const;
const TODAY = '2032-05-20';
/** The day before the bar's first day: the first column's books run through it. */
const DAY_BEFORE = '2032-04-30';
const LATER = '2032-06-30';

// ── Made-up users, books, chart rows, entries and bank accounts ──────────────

interface User { readonly id: string; readonly email: string }
interface Book { readonly id: string; readonly userId: string; readonly name: string; readonly entity_type: string }
interface Coa { readonly id: string; readonly userId: string; readonly entity_id: string; readonly code: string; readonly name: string; readonly account_type: string }
interface Posting { readonly account: Coa; readonly side: 'D' | 'C'; readonly cents: number }
interface Entry {
  readonly id: string;
  readonly userId: string;
  /** The ENTRY's book. */
  readonly book: string;
  readonly day: string;
  readonly postings: readonly Posting[];
  readonly reversal: boolean;
  readonly reversedBy: string | null;
  readonly source: string;
}
interface BankAccount {
  readonly id: string;
  readonly name: string;
  readonly mask: string | null;
  readonly type: string;
  readonly currentBalance: number | null;
  readonly isoCurrencyCode: string | null;
  readonly accountCode: string | null;
  readonly entityType: string | null;
}
interface Item { readonly id: string; readonly userId: string; readonly createdAt: string; readonly retired_at: string | null; readonly accounts: readonly BankAccount[] }

const WREN: User = { id: 'user-wren', email: 'wren@made-up' };
const FINCH: User = { id: 'user-finch', email: 'finch@made-up' };
/** A user with no book and no bank link. */
const LARK: User = { id: 'user-lark', email: 'lark@made-up' };
const USERS: readonly User[] = [WREN, FINCH, LARK];

/** The caller's books: two Business books (the second with nothing on it), a Personal one and a Trading one; another user's Business book. Listed out of name order — the route asks for name order. */
const MOSS: Book = { id: 'book-moss', userId: WREN.id, name: 'Moss workshop', entity_type: 'sole_prop' };
const REED: Book = { id: 'book-reed', userId: WREN.id, name: 'Reed household', entity_type: 'personal' };
const SEDGE: Book = { id: 'book-sedge', userId: WREN.id, name: 'Sedge desk', entity_type: 'trading' };
const WISP: Book = { id: 'book-wisp', userId: WREN.id, name: 'Wisp studio', entity_type: 'sole_prop' };
const BRIAR: Book = { id: 'book-briar', userId: FINCH.id, name: 'Briar yard', entity_type: 'sole_prop' };
const BOOKS: readonly Book[] = [SEDGE, WISP, BRIAR, REED, MOSS];

const chartRow = (id: string, book: Book, saved: string, name: string, type: string): Coa => ({ id, userId: book.userId, entity_id: book.id, code: saved, name, account_type: type });
const M_CHECK = chartRow('coa-m-check', MOSS, '1010', 'Moss checking', 'asset');
const M_TILL = chartRow('coa-m-till', MOSS, '1020', 'Moss till', 'asset');
/** A chart row no line has touched — a bank account is tied to it. */
const M_RESERVE = chartRow('coa-m-reserve', MOSS, '1030', 'Moss reserve', 'asset');
const M_FLOAT = chartRow('coa-m-float', MOSS, '1040', 'Moss float', 'asset');
const M_CARD = chartRow('coa-m-card', MOSS, '2010', 'Moss card', 'liability');
const M_CAPITAL = chartRow('coa-m-capital', MOSS, '3010', 'Moss capital', 'equity');
const M_SALES = chartRow('coa-m-sales', MOSS, '4010', 'Moss sales', 'revenue');
const M_RENT = chartRow('coa-m-rent', MOSS, '6010', 'Moss rent', 'expense');
const R_CHECK = chartRow('coa-r-check', REED, '1010', 'Reed checking', 'asset');
const R_SAVE = chartRow('coa-r-save', REED, '1030', 'Reed savings', 'asset');
const R_WALLET = chartRow('coa-r-wallet', REED, '1050', 'Reed wallet', 'asset');
const R_CARD = chartRow('coa-r-card', REED, '2020', 'Reed card', 'liability');
const R_LOAN = chartRow('coa-r-loan', REED, '2030', 'Reed loan', 'liability');
const R_PAY = chartRow('coa-r-pay', REED, '4020', 'Reed pay', 'revenue');
const R_FOOD = chartRow('coa-r-food', REED, '6020', 'Reed groceries', 'expense');
const S_CASH = chartRow('coa-s-cash', SEDGE, '1040', 'Sedge cash', 'asset');
const S_MARGIN = chartRow('coa-s-margin', SEDGE, '2040', 'Sedge margin', 'liability');
const S_CAPITAL = chartRow('coa-s-capital', SEDGE, '3030', 'Sedge capital', 'equity');
const B_CHECK = chartRow('coa-b-check', BRIAR, '1010', 'Briar checking', 'asset');
const B_SALES = chartRow('coa-b-sales', BRIAR, '4010', 'Briar sales', 'revenue');
/** A row of another user's on the caller's book and code — found first by any read that does not ask for the caller. */
const STRAY: Coa = { ...M_RESERVE, id: 'coa-stray', userId: FINCH.id, name: 'Stray reserve' };
const CHART: readonly Coa[] = [STRAY, M_CHECK, M_TILL, M_RESERVE, M_FLOAT, M_CARD, M_CAPITAL, M_SALES, M_RENT, R_CHECK, R_SAVE, R_WALLET, R_CARD, R_LOAN, R_PAY, R_FOOD, S_CASH, S_MARGIN, S_CAPITAL, B_CHECK, B_SALES];

const debit = (on: Coa, cents: number): Posting => ({ account: on, side: 'D', cents });
const credit = (on: Coa, cents: number): Posting => ({ account: on, side: 'C', cents });
/** A live entry, made by hand. */
const entry = (id: string, user: User, book: Book, day: string, postings: readonly Posting[], over: Partial<Entry> = {}): Entry =>
  ({ id, userId: user.id, book: book.id, day, postings, reversal: false, reversedBy: null, source: 'manual', ...over });

const LEDGER: readonly Entry[] = [
  entry('e-capital', WREN, MOSS, '2032-04-02', [debit(M_CHECK, 500_000), credit(M_CAPITAL, 500_000)]),
  entry('e-till-in', WREN, MOSS, '2032-04-05', [debit(M_TILL, 10_000), credit(M_CHECK, 10_000)]),
  entry('e-till-out', WREN, MOSS, '2032-04-06', [debit(M_CHECK, 10_000), credit(M_TILL, 10_000)]), // the till back to 0
  entry('e-sale', WREN, MOSS, '2032-04-20', [debit(M_CHECK, 120_000), credit(M_SALES, 120_000)]),
  entry('e-close', WREN, MOSS, '2032-04-30', [debit(M_SALES, 120_000), credit(M_CAPITAL, 120_000)], { source: 'year_end_close' }), // a closing entry: in
  entry('e-float', WREN, MOSS, '2032-05-01', [debit(M_FLOAT, 3_000), credit(M_CHECK, 3_000)]), // the bar's first day: in the second column alone
  entry('e-rent', WREN, MOSS, '2032-05-03', [debit(M_RENT, 45_000), credit(M_CARD, 45_000)]),
  entry('e-reversed', WREN, MOSS, '2032-05-05', [debit(M_CHECK, 77_000), credit(M_SALES, 77_000)], { reversedBy: 'e-reversal' }),
  entry('e-cross', WREN, REED, '2032-05-10', [debit(M_CARD, 20_000), credit(R_CHECK, 20_000)]), // REED's entry, a line on MOSS's account
  entry('e-reversal', WREN, MOSS, '2032-05-15', [debit(M_SALES, 77_000), credit(M_CHECK, 77_000)], { reversal: true }),
  entry('e-after', WREN, MOSS, '2032-06-02', [debit(M_CHECK, 33_000), credit(M_SALES, 33_000)]),
  entry('e-loan', WREN, REED, '2032-04-01', [debit(R_SAVE, 1_000_000), credit(R_LOAN, 1_000_000)]),
  entry('e-pay', WREN, REED, '2032-04-25', [debit(R_CHECK, 300_000), credit(R_PAY, 300_000)]),
  entry('e-food', WREN, REED, '2032-05-06', [debit(R_FOOD, 8_000), credit(R_CARD, 8_000)]),
  entry('e-wallet', WREN, REED, '2032-05-12', [debit(R_FOOD, 1_500), credit(R_WALLET, 1_500)]), // the wallet below zero
  entry('e-desk', WREN, SEDGE, '2032-04-15', [debit(S_CASH, 250_000), credit(S_CAPITAL, 200_000), credit(S_MARGIN, 50_000)]),
  entry('e-finch', FINCH, BRIAR, '2032-04-10', [debit(B_CHECK, 900_000), credit(B_SALES, 900_000)]),
  entry('e-stray', FINCH, BRIAR, '2032-05-02', [debit(M_CHECK, 44_000)]), // another user's line on the caller's account
];

const bankAccount = (id: string, name: string, mask: string | null, type: string, currentBalance: number | null, isoCurrencyCode: string | null, accountCode: string | null, entityType: string | null): BankAccount =>
  ({ id, name, mask, type, currentBalance, isoCurrencyCode, accountCode, entityType });
const ITEMS: readonly Item[] = [
  // Made second: its accounts come after the first link's, by name.
  { id: 'item-a', userId: WREN.id, createdAt: '2032-02-07T10:00:00.000Z', retired_at: null, accounts: [
    bankAccount('acc-savings-b', 'Savings B', '0011', 'depository', 4000, 'USD', '1030', 'personal'),
    bankAccount('acc-odd', 'Odd code', '0008', 'depository', 20, 'USD', '1999', 'personal'), // a code the chart does not hold
    bankAccount('acc-desk', 'Desk cash', '0003', 'investment', null, 'USD', '1040', 'trading'), // no balance saved
    bankAccount('acc-loose', 'Loose card', '0005', 'credit', 1.15, 'USD', null, 'sole_prop'), // no code
    bankAccount('acc-euro', 'Euro margin', '0004', 'investment', 500, 'EUR', '2040', 'trading'), // another currency
    bankAccount('acc-reserve', 'Reserve box', '0009', 'depository', 125, 'usd ', '1030', 'sole_prop'), // the books' currency, as a bank may write it
    bankAccount('acc-mystery', 'Mystery', null, 'credit', 250, null, '2010', 'sole_prop'), // no currency stated
    bankAccount('acc-nobook', 'No book', '0007', 'depository', 10, 'USD', '1010', 'retirement'), // a book type the caller holds none of
    bankAccount('acc-savings-a', 'Savings A', '0010', 'depository', 6000, 'USD', '1030', 'personal'),
  ] },
  // Retired: never listed.
  { id: 'item-c', userId: WREN.id, createdAt: '2032-01-20T10:00:00.000Z', retired_at: '2032-03-01T00:00:00.000Z', accounts: [
    bankAccount('acc-old', 'Old card', '0006', 'credit', 99, 'USD', '2010', 'sole_prop'),
  ] },
  { id: 'item-b', userId: WREN.id, createdAt: '2032-01-05T10:00:00.000Z', retired_at: null, accounts: [
    bankAccount('acc-workshop', 'Workshop checking', '0001', 'depository', 6170, 'USD', '1010', 'sole_prop'),
    bankAccount('acc-house', 'House checking', '0002', 'depository', 2750.29, 'USD', '1010', 'personal'),
  ] },
  { id: 'item-f', userId: FINCH.id, createdAt: '2032-01-02T10:00:00.000Z', retired_at: null, accounts: [
    bankAccount('acc-briar', 'Briar bank', '0099', 'depository', 9000, 'USD', '1010', 'sole_prop'),
  ] },
];

// ── What the route answers over the made-up world ───────────────────────────

interface AnswerLine { readonly code: string; readonly name: string; readonly cents: number }
const line = (saved: string, name: string, cents: number): AnswerLine => ({ code: saved, name, cents });
/** One book's sheet as the route answers it — its totals given: assets, liabilities, equity, difference. */
const bookSheet = (book: Book, assets: readonly AnswerLine[], liabilities: readonly AnswerLine[], equity: readonly AnswerLine[], totals: readonly [number, number, number, number]) => ({
  id: book.id, name: book.name, type: book.entity_type, assets, liabilities, equity,
  total_assets_cents: totals[0], total_liabilities_cents: totals[1], total_equity_cents: totals[2], difference_cents: totals[3],
});
/** Through the day before May: the closing entry has moved the sales into capital; the till is back to 0. */
const MOSS_APR = bookSheet(MOSS, [line('1010', 'Moss checking', 620_000), line('1020', 'Moss till', 0)], [], [line('3010', 'Moss capital', 620_000)], [620_000, 0, 620_000, 0]);
/** Through today: the card is the rent less REED's entry's payment on it — so MOSS's own accounts are out by that payment. */
const MOSS_TODAY = bookSheet(MOSS, [line('1010', 'Moss checking', 617_000), line('1020', 'Moss till', 0), line('1040', 'Moss float', 3_000)], [line('2010', 'Moss card', 25_000)], [line('3010', 'Moss capital', 620_000)], [620_000, 25_000, 575_000, 20_000]);
const MOSS_LATER = bookSheet(MOSS, [line('1010', 'Moss checking', 650_000), line('1020', 'Moss till', 0), line('1040', 'Moss float', 3_000)], [line('2010', 'Moss card', 25_000)], [line('3010', 'Moss capital', 620_000)], [653_000, 25_000, 608_000, 20_000]);
const REED_APR = bookSheet(REED, [line('1010', 'Reed checking', 300_000), line('1030', 'Reed savings', 1_000_000)], [line('2030', 'Reed loan', 1_000_000)], [], [1_300_000, 1_000_000, 300_000, 0]);
const REED_TODAY = bookSheet(REED, [line('1010', 'Reed checking', 280_000), line('1030', 'Reed savings', 1_000_000), line('1050', 'Reed wallet', -1_500)], [line('2020', 'Reed card', 8_000), line('2030', 'Reed loan', 1_000_000)], [], [1_278_500, 1_008_000, 290_500, -20_000]);
const SEDGE_ANY = bookSheet(SEDGE, [line('1040', 'Sedge cash', 250_000)], [line('2040', 'Sedge margin', 50_000)], [line('3030', 'Sedge capital', 200_000)], [250_000, 50_000, 200_000, 0]);
const WISP_ANY = bookSheet(WISP, [], [], [], [0, 0, 0, 0]);

const tied = (book: Book, coa: Coa) => ({ book_id: book.id, code: coa.code, name: coa.name, type: coa.account_type });
/** The caller's bank accounts: the first link's, then the second's, each by name — the retired link's never. */
const WREN_BANK = [
  { name: 'House checking', mask: '0002', type: 'depository', currency: 'USD', saved_cents: 275_029, tie: tied(REED, R_CHECK) },
  { name: 'Workshop checking', mask: '0001', type: 'depository', currency: 'USD', saved_cents: 617_000, tie: tied(MOSS, M_CHECK) },
  { name: 'Desk cash', mask: '0003', type: 'investment', currency: 'USD', saved_cents: null, tie: tied(SEDGE, S_CASH) },
  { name: 'Euro margin', mask: '0004', type: 'investment', currency: 'EUR', saved_cents: 50_000, tie: tied(SEDGE, S_MARGIN) },
  { name: 'Loose card', mask: '0005', type: 'credit', currency: 'USD', saved_cents: 115, tie: { refused: noAccountCodeWords('Loose card') } },
  { name: 'Mystery', mask: null, type: 'credit', currency: null, saved_cents: 25_000, tie: tied(MOSS, M_CARD) },
  { name: 'No book', mask: '0007', type: 'depository', currency: 'USD', saved_cents: 1_000, tie: { refused: noEntityWords('No book') } },
  { name: 'Odd code', mask: '0008', type: 'depository', currency: 'USD', saved_cents: 2_000, tie: { refused: noCoaRowWords('1999', 'personal') } },
  { name: 'Reserve box', mask: '0009', type: 'depository', currency: 'usd ', saved_cents: 12_500, tie: tied(MOSS, M_RESERVE) },
  { name: 'Savings A', mask: '0010', type: 'depository', currency: 'USD', saved_cents: 600_000, tie: tied(REED, R_SAVE) },
  { name: 'Savings B', mask: '0011', type: 'depository', currency: 'USD', saved_cents: 400_000, tie: tied(REED, R_SAVE) },
];
const WREN_ANSWER = {
  days: [{ day: DAY_BEFORE, books: [MOSS_APR, REED_APR, SEDGE_ANY, WISP_ANY] }, { day: TODAY, books: [MOSS_TODAY, REED_TODAY, SEDGE_ANY, WISP_ANY] }],
  bank: WREN_BANK,
};

// ── The route, run over stand-ins ────────────────────────────────────────────

type Db = Parameters<typeof readOwnAccountRows>[0];
interface Where { readonly sql: string; readonly values: readonly unknown[] }
/** What the read asked, clause by clause: whose entries, which books — the account's own or the entry's — through which day. */
interface Asked {
  readonly clauses: readonly string[];
  readonly userId: unknown;
  readonly ownBooks: readonly unknown[] | null;
  readonly entryBooks: readonly unknown[] | null;
  readonly through: string | null;
  readonly keep: (e: Entry, p: Posting) => boolean;
}

/**
 * The WHERE the read handed over, as a rule over the made-up ledger's lines: each clause read by its own text, each ?
 * taking the next value in order. coa.entity_id is the LINE's account's book; je.entity_id the ENTRY's. A clause this
 * stand-in does not know is a failure — nothing is kept or dropped by a guess.
 */
function askedOf(where: Where): Asked {
  let taken = 0;
  const take = (): unknown => {
    assert.ok(taken < where.values.length, 'a value stands for every ?');
    taken += 1;
    return where.values[taken - 1];
  };
  let userId: unknown = null;
  let ownBooks: unknown[] | null = null;
  let entryBooks: unknown[] | null = null;
  let through: string | null = null;
  const clauses = where.sql.split(' AND ');
  const rules = clauses.map((clause): ((e: Entry, p: Posting) => boolean) => {
    if (clause === 'je."userId" = ?') { userId = take(); return (e) => e.userId === userId; }
    if (clause === 'je.is_reversal = false') return (e) => !e.reversal;
    if (clause === 'je.reversed_by_entry_id IS NULL') return (e) => e.reversedBy === null;
    const own = /^coa\.entity_id IN \((\?(?:,\?)*)\)$/.exec(clause);
    if (own !== null) { const books = own[1].split(',').map(() => take()); ownBooks = books; return (_e, p) => books.includes(p.account.entity_id); }
    const entries = /^je\.entity_id IN \((\?(?:,\?)*)\)$/.exec(clause);
    if (entries !== null) { const books = entries[1].split(',').map(() => take()); entryBooks = books; return (e) => books.includes(e.book); }
    if (clause === 'je.date <= ?::date') { const day = String(take()); through = day; return (e) => e.day <= day; }
    if (clause === "je.source_type <> 'year_end_close'") return (e) => e.source !== 'year_end_close';
    return assert.fail(`the stand-in knows no clause ${JSON.stringify(clause)}`);
  });
  assert.equal(taken, where.values.length, 'every value was asked for by a ?');
  return { clauses, userId, ownBooks, entryBooks, through, keep: (e, p) => rules.every((rule) => rule(e, p)) };
}

interface World {
  /** The cookie the request carries; null — none. */
  readonly cookie: string | null;
  /** Every read, in order: the cookie, then each query by its name. */
  readonly calls: string[];
  /** What each query was asked. */
  readonly asked: { readonly call: string; readonly where: unknown }[];
  /** The user every record handed back belongs to. */
  readonly owners: string[];
  /** Each fault the route answered through failClosedResponse. */
  readonly faults: unknown[];
  /** When set, the books' read fails with it. */
  readonly lost: Error | null;
}
const worldOf = (cookie: string | null, lost: Error | null = null): World => ({ cookie, calls: [], asked: [], owners: [], faults: [], lost });

const byNameThenId = (a: { readonly name: string; readonly id: string }, b: { readonly name: string; readonly id: string }): number =>
  (a.name < b.name ? -1 : a.name > b.name ? 1 : a.id < b.id ? -1 : 1);
/** As the database reads a where: every key a column, every value that column's — a key not given is no filter. */
const matches = (record: object, where: Readonly<Record<string, unknown>>): boolean =>
  Object.entries(where).every(([key, value]) => (record as Record<string, unknown>)[key] === value);

/** A database that holds the made-up world: it keeps what was asked of it and who owns each record it hands back. */
function prismaOf(world: World) {
  return {
    users: {
      findFirst: async ({ where }: { readonly where: { readonly email: { readonly equals: string; readonly mode: string } } }): Promise<User | null> => {
        world.calls.push('users.findFirst');
        world.asked.push({ call: 'users.findFirst', where });
        const found = USERS.find((user) => user.email.toLowerCase() === where.email.equals.toLowerCase());
        if (found === undefined) return null;
        world.owners.push(found.id);
        return found;
      },
    },
    entities: {
      findMany: async ({ where, select, orderBy }: { readonly where: Readonly<Record<string, unknown>>; readonly select: unknown; readonly orderBy: unknown }) => {
        world.calls.push('entities.findMany');
        world.asked.push({ call: 'entities.findMany', where });
        assert.deepEqual(select, { id: true, name: true, entity_type: true }, 'the books: id, name and type');
        assert.deepEqual(orderBy, [{ name: 'asc' }, { id: 'asc' }], 'by name, then id');
        const found = BOOKS.filter((book) => matches(book, where)).sort(byNameThenId);
        for (const book of found) world.owners.push(book.userId);
        return found.map((book) => ({ id: book.id, name: book.name, entity_type: book.entity_type }));
      },
      findFirst: (): never => assert.fail('no book is read one by one'),
    },
    $queryRaw: (strings: TemplateStringsArray, ...holes: unknown[]): Promise<unknown> => {
      world.calls.push('$queryRaw');
      assert.ok(strings.join('?').includes('JOIN chart_of_accounts coa ON le.account_id = coa.id'), 'the one query text: each line on its account');
      assert.equal(holes.length, 1, 'the query text has one hole — its WHERE');
      const asked = askedOf(holes[0] as Where);
      world.asked.push({ call: '$queryRaw', where: asked });
      if (world.lost !== null) return Promise.reject(world.lost);
      const sums = new Map<string, { readonly account: Coa; debits: number; credits: number }>();
      for (const e of LEDGER) {
        for (const p of e.postings) {
          if (!asked.keep(e, p)) continue;
          world.owners.push(e.userId, p.account.userId);
          const known = sums.get(p.account.id);
          const sum = known === undefined ? { account: p.account, debits: 0, credits: 0 } : known;
          sums.set(p.account.id, sum);
          if (p.side === 'D') sum.debits += p.cents;
          else sum.credits += p.cents;
        }
      }
      const order = (a: Coa, b: Coa): number => (a.code < b.code ? -1 : a.code > b.code ? 1 : byNameThenId(a, b));
      return Promise.resolve([...sums.values()].sort((a, b) => order(a.account, b.account)).map((sum) => ({ code: sum.account.code, name: sum.account.name, type: sum.account.account_type, debits: String(sum.debits), credits: String(sum.credits) })));
    },
    plaid_items: {
      findMany: async ({ where, orderBy, select }: { readonly where: Readonly<Record<string, unknown>>; readonly orderBy: unknown; readonly select: unknown }) => {
        world.calls.push('plaid_items.findMany');
        world.asked.push({ call: 'plaid_items.findMany', where });
        assert.deepEqual(orderBy, [{ createdAt: 'asc' }, { id: 'asc' }], 'the links by when they were made, then id');
        assert.deepEqual(select, { accounts: { orderBy: [{ name: 'asc' }, { id: 'asc' }], select: { name: true, mask: true, type: true, currentBalance: true, isoCurrencyCode: true, accountCode: true, entityType: true } } }, 'each link’s accounts by name: what the bank states, the balance its sync saved, and the two fields of the tie');
        const found = ITEMS.filter((item) => matches(item, where)).sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : a.id < b.id ? -1 : 1));
        for (const item of found) world.owners.push(item.userId);
        return found.map((item) => ({
          accounts: [...item.accounts].sort(byNameThenId).map((a) => ({ name: a.name, mask: a.mask, type: a.type, currentBalance: a.currentBalance, isoCurrencyCode: a.isoCurrencyCode, accountCode: a.accountCode, entityType: a.entityType })),
        }));
      },
    },
    chart_of_accounts: {
      findFirst: async ({ where, select }: { readonly where: Readonly<Record<string, unknown>>; readonly select: unknown }) => {
        world.calls.push('chart_of_accounts.findFirst');
        world.asked.push({ call: 'chart_of_accounts.findFirst', where });
        assert.deepEqual(select, { code: true, name: true, account_type: true }, 'the tied row: its code, name and type');
        const found = CHART.find((row) => matches(row, where));
        if (found === undefined) return null;
        world.owners.push(found.userId);
        return { code: found.code, name: found.name, account_type: found.account_type };
      },
    },
  };
}

interface Answer { readonly status: number; readonly body: Record<string, unknown> }

/** The route's own code, compiled and run over stand-ins: its eight imports handed in — the books' read, the statements, the one tie (STATEMENTS-02, 2026-12-20: re-pointed — the bank side and the reconciliation's words, nine imports, until then) and the days' rule the real ones; no Plaid client among them. */
function routeOf(world: World): { readonly GET: (request: unknown) => Promise<Answer> } {
  const prisma = prismaOf(world);
  const hand = (name: string): unknown => {
    switch (name) {
      case 'next/server': return { NextResponse: { json: (body: Record<string, unknown>, init: { readonly status: number } | undefined): Answer => ({ status: init === undefined ? 200 : init.status, body }) } };
      case '@/lib/http/failClosedResponse': return { failClosedResponse: (stage: string, message: string, error: unknown): Answer => { world.faults.push(error); return { status: 500, body: { error: message, stage } }; } };
      case '@/lib/prisma': return { prisma };
      // The cookie as the gate reads it: none, or its signature checked by the real verifyCookie under the run's key.
      case '@/lib/cookie-auth': return {
        getVerifiedEmail: async (): Promise<string | null> => {
          world.calls.push('cookie');
          if (world.cookie === null) return null;
          const email = verifyCookie(world.cookie);
          return email === null ? null : email.toLowerCase();
        },
      };
      case '@/lib/books/bankTie': return bankTie; // STATEMENTS-02 (2026-12-20): the one tie, over the stand-in client the route hands it
      case '@/lib/books/statements': return statements;
      case '@/lib/books/statementsRead': return statementsRead;
      case '@/lib/budget/days': return budgetDays;
      default: throw new Error(`worth01: the route imports ${name} — not one of the eight it is handed`);
    }
  };
  const js = ts.transpileModule(code(ROUTE), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const exported: Record<string, unknown> = {};
  new Function('require', 'exports', js)(hand, exported);
  assert.deepEqual(Object.keys(exported).filter((key) => key !== '__esModule'), ['GET'], 'the route exports GET alone');
  return exported as { GET: (request: unknown) => Promise<Answer> };
}

/** One request: ?day= once for each day given, read by the route through request.nextUrl.searchParams. */
const ask = (world: World, days: readonly string[]): Promise<Answer> =>
  routeOf(world).GET({ nextUrl: { searchParams: new URLSearchParams(days.map((day): [string, string] => ['day', day])) } });

/** The calls of a run that reads books and bank accounts: the gate, the books, one read per day per book, the links, then one chart row per bank account that has a book and a code. */
const readCalls = (books: number, days: number, chartReads: number): string[] =>
  ['cookie', 'users.findFirst', 'entities.findMany', ...Array<string>(books * days).fill('$queryRaw'), 'plaid_items.findMany', ...Array<string>(chartReads).fill('chart_of_accounts.findFirst')];

/** Every query the run made named the caller, and every record handed back is the caller's. */
function allByTheCaller(world: World, user: User, days: readonly string[]): void {
  const books = BOOKS.filter((book) => book.userId === user.id).map((book) => book.id);
  for (const { call, where } of world.asked) {
    if (call === 'users.findFirst') assert.deepEqual(where, { email: { equals: user.email, mode: 'insensitive' } }, 'the users row, by the verified email');
    else if (call === 'entities.findMany') assert.deepEqual(where, { userId: user.id }, 'the books, by the caller’s id');
    else if (call === '$queryRaw') {
      const asked = where as Asked;
      assert.equal(asked.userId, user.id, 'the lines, by the caller’s id');
      assert.ok(asked.ownBooks !== null && asked.ownBooks.length === 1 && books.includes(String(asked.ownBooks[0])), 'one of the caller’s books');
      assert.ok(asked.through !== null && days.includes(asked.through), 'through a day asked');
    } else if (call === 'plaid_items.findMany') assert.deepEqual(where, { userId: user.id, retired_at: null }, 'the links, by the caller’s id, not retired');
    else if (call === 'chart_of_accounts.findFirst') {
      const asked = where as Readonly<Record<string, unknown>>;
      assert.equal(asked.userId, user.id, 'the tied row, by the caller’s id');
      assert.ok(books.includes(String(asked.entity_id)), 'in one of the caller’s books');
    } else assert.fail(`a query the run does not know: ${call}`);
  }
  assert.deepEqual([...new Set(world.owners)], [user.id], 'every record read is the caller’s');
}

// ── Made-up reads for the leaf, and the views drawn ──────────────────────────

/** A book's sheet made by hand: its totals its lines' sums, its equity what makes the difference the one given. */
const madeBook = (id: string, name: string, type: string, assets: readonly AnswerLine[], liabilities: readonly AnswerLine[], difference = 0): BalanceSheetBook => {
  const owns = assets.reduce((sum, l) => sum + l.cents, 0);
  const owes = liabilities.reduce((sum, l) => sum + l.cents, 0);
  return { id, name, type, assets, liabilities, equity: [], total_assets_cents: owns, total_liabilities_cents: owes, total_equity_cents: owns - owes - difference, difference_cents: difference };
};
const MAY_DAYS: BalanceSheetDays = balanceSheetDaysOf(MAY, TODAY);
/** A read of the May cards' two days: the first column's sheets, then today's, and the bank accounts. */
const readOf = (first: readonly BalanceSheetBook[], now: readonly BalanceSheetBook[], bank: readonly BankAccountRead[]): BalanceSheetRead =>
  ({ days: [{ day: DAY_BEFORE, books: first }, { day: TODAY, books: now }], bank });
const tieTo = (bookId: string, to: { readonly code: string; readonly name: string }, type: string): BankTie => ({ book_id: bookId, code: to.code, name: to.name, type });
const bankOf = (name: string, saved: number | null, tie: BankTie, currency: string | null = 'USD'): BankAccountRead => ({ name, mask: null, type: 'depository', currency, saved_cents: saved, tie });
/** One truth's lines, each its mark and its words. */
const truthOf = (read: BalanceSheetRead): string[] => oneTruthOf(read, MAY_DAYS, TODAY).map((l) => `${l.holds ? '✓' : '!'} ${l.words}`);
const BALANCED = '✓ Balance sheets: own − owe = equity';

const unescape = (html: string): string => html.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
/** A card's rows as words: a group's label, then its rows — a total or the last row marked = — each its name and its two figures. */
const cardLinesOf = (card: BalanceSheetCard): string[] => {
  // STATEMENTS-02 (2026-12-20): a row's first figure is none on a card of one column — every card here has two.
  const words = (row: BalanceSheetCardRow, whole: boolean): string => `${whole ? '= ' : ''}${row.name} · ${(row.first ?? assert.fail('two columns')).text} · ${row.second.text}`;
  return [
    ...card.groups.flatMap((group) => [group.name, ...group.rows.map((row) => words(row, false)), ...(group.total === null ? [] : [words(group.total, true)])]),
    words(card.bottom, true),
  ];
};
/** The cards as the view draws them: each card's key, title, heads, and its rows as words (cardLinesOf's form). STATEMENTS-02 (2026-12-20): re-pointed — each card its own pure view, its title in the card, no eyebrow: its section's chip names the book (an eyebrow and a section title each, until then). */
function drawnCardsOf(html: string): { key: string; title: string; heads: string[]; lines: string[] }[] {
  return html.split(' data-balance-sheet-card="').slice(1).map((chunk) => {
    const key = chunk.slice(0, chunk.indexOf('"'));
    const title = /<h3 class="ts-post-card__title">([^<]*)<\/h3>/.exec(chunk)?.[1] ?? assert.fail('a title');
    const head = /<div class="ts-live-ledger__row ts-live-ledger__row--head" aria-hidden="true"><p class="ts-live-ledger__col ts-live-ledger__col--budget">([^<]*)<\/p><p class="ts-live-ledger__col">([^<]*)<\/p><\/div>/.exec(chunk) ?? assert.fail('the heads');
    const lines = [...chunk.matchAll(/<p class="ts-post-card__label[^"]*">([^<]*)<\/p>|<div class="ts-live-ledger__row( ts-live-ledger__row--whole)?" data-balance-sheet-row="([^"]*)"><p class="ts-live-ledger__type">([^<]*)<\/p><p class="ts-live-ledger__amount" aria-label="([^"]*)">([^<]*)<\/p><p class="ts-live-ledger__amount" aria-label="([^"]*)">([^<]*)<\/p><\/div>/g)].map((m) => {
      if (m[1] !== undefined) return m[1];
      assert.equal(m[3], m[4], 'the row is named by its name');
      assert.equal(m[5], `${head[1]} ${m[6]}`, 'the first figure, named by its column');
      assert.equal(m[7], `${head[2]} ${m[8]}`, 'the second figure, named by its column');
      return `${m[2] === undefined ? '' : '= '}${m[4]} · ${m[6]} · ${m[8]}`;
    });
    return { key, title, heads: [head[1], head[2]], lines };
  });
}
// STATEMENTS-02 (2026-12-20): re-pointed — a card and One truth drawn by their pure views, the page by the one statements component's view (the balance sheets and the checks drew their own states until then).
const drawnCard = (view: BalanceSheetView): string => unescape(renderToStaticMarkup(createElement(BalanceSheetCardView, { state: { kind: 'ok', value: view } })));
const drawnChecks = (state: CardState<readonly TruthLine[]>): string => unescape(renderToStaticMarkup(createElement(ChecksView, { state })));
const drawnStatements = (state: HomeStatementsState): string => unescape(renderToStaticMarkup(createElement(HomeStatementsView, { state })));
/** The checks as drawn: each line's mark, its ink and its words. */
const checkLinesOf = (html: string): string[] =>
  [...html.matchAll(/<p class="ts-post-card__text" data-check="(holds|fails)"><span class="(text-brand-green|text-brand-red)">([^<]*)<\/span> ([^<]*)<\/p>/g)].map((m) => `${m[1]} ${m[2]} ${m[3]} ${m[4]}`);

// ── W1 · THE ROUTE ───────────────────────────────────────────────────────────

test('W1 THE ROUTE, by content: GET alone; its eight imports (STATEMENTS-02, 2026-12-20: re-pointed — nine until then, the tie’s two among them) — the gate’s own helper and no Plaid client; the gate opens the handler as /api/statement holds it, then the days, the caller’s books, each book’s sheet through each day from the one read and the one statements function, then the caller’s links not retired and each account’s tie, through the one tieOf (src/lib/books/bankTie.ts — the route’s own function until then); every query names the caller; one rounding, of the saved balance to the cent; a fault through failClosedResponse; not public', () => {
  const route = code(ROUTE);
  const get = functionBody(route, 'GET') ?? assert.fail('GET is exported');
  assert.deepEqual([...route.matchAll(/export (?:async )?function (\w+)/g)].map((m) => m[1]), ['GET'], 'the route answers GET alone');
  assert.deepEqual([...route.matchAll(/from '([^']+)';/g)].map((m) => m[1]), ['next/server', '@/lib/http/failClosedResponse', '@/lib/prisma', '@/lib/cookie-auth', '@/lib/books/bankTie', '@/lib/books/statements', '@/lib/books/statementsRead', '@/lib/budget/days'], 'its imports — the gate’s own helper; no Plaid client');
  // THE GATE OPENS THE HANDLER, in /api/statement's own words: nothing before the verified cookie, nothing between it and the users row.
  assert.match(get, /^export async function GET\(request: NextRequest\) \{\s*try \{\s*const userEmail = await getVerifiedEmail\(\);\s*if \(!userEmail\) \{\s*return NextResponse\.json\(\{ error: 'Unauthorized' \}, \{ status: 401 \}\);\s*\}\s*const user = await prisma\.users\.findFirst\(\{ where: \{ email: \{ equals: userEmail, mode: 'insensitive' \} \} \}\);\s*if \(!user\) \{\s*return NextResponse\.json\(\{ error: 'User not found' \}, \{ status: 404 \}\);\s*\}/, 'the gate first');
  const order = [
    'const userEmail = await getVerifiedEmail();',
    "const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });",
    "const asked = daysOf(request.nextUrl.searchParams.getAll('day'));",
    'const books = await prisma.entities.findMany({',
    'const sheet = balanceSheetOf(await readOwnAccountRows(prisma, { userId: user.id, entityIds: [book.id], through: day }));',
    'const items = await prisma.plaid_items.findMany({',
    'tie: await tieOf(prisma, user.id, account, books),', // STATEMENTS-02 (2026-12-20): the one tie, handed the route's client
    'return NextResponse.json({ days, bank });',
  ];
  for (const piece of order) assert.equal(count(get, piece), 1, `once: ${piece}`);
  const at = (piece: string): number => get.indexOf(piece);
  assert.deepEqual(order.map(at), [...order.map(at)].sort((a, b) => a - b), 'in this order');
  assert.match(get, /if \(!asked\.ok\) return NextResponse\.json\(\{ error: 'Validation', field: 'day', message: asked\.message \}, \{ status: 400 \}\);/, '400 by field');
  // EVERY QUERY NAMES THE CALLER: three of the handler's own, and the tie's one — STATEMENTS-02 (2026-12-20): re-pointed, the tie is src/lib/books/bankTie.ts's, over the client the route hands it (the route's own function until then).
  assert.deepEqual([...route.matchAll(/prisma\.(\w+)\.(\w+)\(/g)].map((m) => `${m[1]}.${m[2]}`), ['users.findFirst', 'entities.findMany', 'plaid_items.findMany']);
  const tie = code(TIE);
  assert.deepEqual([...tie.matchAll(/db\.(\w+)\.(\w+)\(/g)].map((m) => `${m[1]}.${m[2]}`), ['chart_of_accounts.findFirst'], 'the tie’s one query');
  assert.match(get, /prisma\.entities\.findMany\(\{\s*where: \{ userId: user\.id \},\s*select: \{ id: true, name: true, entity_type: true \},\s*orderBy: \[\{ name: 'asc' \}, \{ id: 'asc' \}\],\s*\}\)/);
  assert.match(get, /prisma\.plaid_items\.findMany\(\{\s*where: \{ userId: user\.id, retired_at: null \},/);
  assert.match(tie, /db\.chart_of_accounts\.findFirst\(\{\s*where: \{ userId, entity_id: side\.entityId, code: side\.accountCode \},/);
  assert.match(tie, /export async function tieOf\(db: Db, userId: string, account: BankSideAccount, books: readonly BankSideEntity\[\]\): Promise<BookTie> \{\s*const side = bankSideOf\(account, books\);\s*if \(!side\.ok\) return \{ refused: side\.error \};/, 'the tie: bankSideOf first, its refusal in its own words');
  assert.match(tie, /if \(coa === null\) return \{ refused: noCoaRowWords\(side\.accountCode, entityType\) \};/, 'a code the chart does not hold: the reconciliation’s own words');
  assert.doesNotMatch(route, /function tieOf|bankSideOf|noCoaRowWords|chart_of_accounts/, 'no second copy of the tie in the route');
  assert.doesNotMatch(tie, /plaidClient|@\/lib\/plaid|from 'plaid'|\bfetch\(|requireTier|console\./, 'the tie: no Plaid call, no call out, no paid gate, no log');
  // THE MONEY: one rounding — the saved balance to the cent — and null stays null.
  assert.equal(count(route, 'Math.round('), 1);
  assert.match(route, /if \(balance === null\) return null;\s*const cents = Math\.round\(balance \* 100\);/, 'null stays null; × 100, rounded once');
  assert.doesNotMatch(route, /parseFloat|parseInt|toFixed|Number\(|\/\s*100\b|\?\?\s*0(?![.\d])|\|\|\s*0(?![.\d])/, 'no other rounding, and no 0 for a missing figure');
  assert.match(get, /\} catch \(error\) \{\s*return failClosedResponse\('Balance sheet GET', 'Failed to load the balance sheets', error\);\s*\}/);
  assert.doesNotMatch(route, /plaidClient|@\/lib\/plaid|from 'plaid'|\bfetch\(|requireTier|console\.|error\.message|String\(error\)/, 'no Plaid call, no call out, no paid gate, no log, no raw error');
  // NOT PUBLIC: the middleware names no part of the route.
  assert.doesNotMatch(code(MIDDLEWARE), /balance-sheet/, 'not in PUBLIC_PATHS, and no bypass');
});

test('W1 THE ROUTE, RUN — the gate before any read: no cookie, a cookie whose signature was changed, one signed under another key, one with no signature and an empty one each answer 401 { error: Unauthorized } having read nothing but the cookie — a bad day behind it included; a good cookie of an email with no users row answers 404 { error: User not found } having read that row alone', async () => {
  const good = signCookie(WREN.email);
  const changed = `${good.slice(0, -1)}${good.endsWith('0') ? '1' : '0'}`;
  const otherKey = `${WREN.email}.${createHmac('sha256', 'another made-up key').update(WREN.email).digest('hex')}`;
  for (const cookie of [null, changed, otherKey, WREN.email, '']) {
    for (const days of [[TODAY], ['soon', 'soon', 'later', 'never']]) {
      const world = worldOf(cookie);
      assert.deepEqual(await ask(world, days), { status: 401, body: { error: 'Unauthorized' } }, `${JSON.stringify(cookie)}: 401`);
      assert.deepEqual(world.calls, ['cookie'], `${JSON.stringify(cookie)}: nothing read but the cookie`);
      assert.deepEqual([world.owners, world.faults], [[], []]);
    }
  }
  const stranger = worldOf(signCookie('nobody@made-up'));
  assert.deepEqual(await ask(stranger, [TODAY]), { status: 404, body: { error: 'User not found' } });
  assert.deepEqual(stranger.calls, ['cookie', 'users.findFirst'], 'the users row alone, then 404');
  assert.deepEqual(stranger.asked, [{ call: 'users.findFirst', where: { email: { equals: 'nobody@made-up', mode: 'insensitive' } } }]);
  // The same good cookie opens the gate.
  assert.equal((await ask(worldOf(good), [TODAY])).status, 200);
});

test('W1 THE ROUTE, RUN — the days: none, one that is not a day, a day given twice and a fourth day each answer 400 by field, after the gate and before any book, line or bank account is read; one to three days are read, in the order asked', async () => {
  const cookie = signCookie(WREN.email);
  const refused: readonly [readonly string[], string][] = [
    [[], 'day is required — one to 3 days, each YYYY-MM-DD'],
    [['soon'], 'day "soon" is not a day (YYYY-MM-DD)'],
    [[''], 'day "" is not a day (YYYY-MM-DD)'],
    [['2032-02-30'], 'day "2032-02-30" is not a day (YYYY-MM-DD)'],
    [['2032-5-20'], 'day "2032-5-20" is not a day (YYYY-MM-DD)'],
    [[TODAY, 'soon'], 'day "soon" is not a day (YYYY-MM-DD)'],
    [[TODAY, TODAY], `day ${TODAY} is given more than once`],
    [[DAY_BEFORE, TODAY, DAY_BEFORE], `day ${DAY_BEFORE} is given more than once`],
    [[DAY_BEFORE, TODAY, LATER, '2032-07-31'], 'day is given 4 times — one to 3 days'],
  ];
  for (const [days, message] of refused) {
    const world = worldOf(cookie);
    assert.deepEqual(await ask(world, days), { status: 400, body: { error: 'Validation', field: 'day', message } }, JSON.stringify(days));
    assert.deepEqual(world.calls, ['cookie', 'users.findFirst'], `${JSON.stringify(days)}: no book, no line, no bank account read`);
  }
  // One to three days, in the order asked.
  for (const days of [[TODAY], [TODAY, DAY_BEFORE], [DAY_BEFORE, TODAY, LATER]]) {
    const answer = await ask(worldOf(cookie), days);
    assert.equal(answer.status, 200);
    assert.deepEqual((answer.body.days as { day: string }[]).map((d) => d.day), days);
  }
});

test('W1 THE ROUTE, RUN — every query the caller’s: the books by the caller’s id, one read per book per day by the caller’s id over that book, the links by the caller’s id and not retired, each tied row by the caller’s id in the caller’s book; another user’s books, lines, chart rows and bank accounts never read — for the caller, for another user and for a user with none; no Plaid call; a fault in a read answers failClosedResponse’s words', async () => {
  const wren = worldOf(signCookie(WREN.email));
  const answer = await ask(wren, [DAY_BEFORE, TODAY]);
  assert.deepEqual(wren.faults, []);
  assert.equal(answer.status, 200);
  assert.deepEqual(wren.calls, readCalls(4, 2, 9), 'the gate, the four books, eight reads, the links, nine tied rows — the two accounts with no code or no book of their type read none');
  allByTheCaller(wren, WREN, [DAY_BEFORE, TODAY]);
  assert.deepEqual(answer.body, WREN_ANSWER);
  // ANOTHER USER: their book and their bank account alone — none of the caller's; their stray line on the caller's account is the caller's book's, never read for them.
  const finch = worldOf(signCookie(FINCH.email));
  assert.deepEqual((await ask(finch, [TODAY])).body, {
    days: [{ day: TODAY, books: [bookSheet(BRIAR, [line('1010', 'Briar checking', 900_000)], [], [], [900_000, 0, 900_000, 0])] }],
    bank: [{ name: 'Briar bank', mask: '0099', type: 'depository', currency: 'USD', saved_cents: 900_000, tie: tied(BRIAR, B_CHECK) }],
  });
  assert.deepEqual(finch.calls, readCalls(1, 1, 1));
  allByTheCaller(finch, FINCH, [TODAY]);
  // A USER WITH NO BOOK AND NO LINK: no line and no chart row read; the days with no books, and no bank account — never a zero.
  const lark = worldOf(signCookie(LARK.email));
  assert.deepEqual(await ask(lark, [TODAY]), { status: 200, body: { days: [{ day: TODAY, books: [] }], bank: [] } });
  assert.deepEqual(lark.calls, ['cookie', 'users.findFirst', 'entities.findMany', 'plaid_items.findMany']);
  allByTheCaller(lark, LARK, [TODAY]);
  // A FAULT: failClosedResponse's words, the raw error kept on the server — never a sheet of zeros.
  const lost = new Error('made-up: the connection was lost');
  const broken = worldOf(signCookie(WREN.email), lost);
  assert.deepEqual(await ask(broken, [TODAY]), { status: 500, body: { error: 'Failed to load the balance sheets', stage: 'Balance sheet GET' } });
  assert.deepEqual(broken.faults, [lost]);
});

// ── W2 · THE FIGURES ─────────────────────────────────────────────────────────

test('W2 THE FIGURES, RUN — an account’s balance through a day is every live line on it dated through that day, whatever book the entry is in: another book’s entry’s line on it in, a reversed entry and its reversal out, a line dated after the day out, a closing entry in; signed by type — an asset debits − credits, a liability and equity credits − debits — nothing made absolute', async () => {
  const world = worldOf(signCookie(WREN.email));
  const answer = await ask(world, [DAY_BEFORE, TODAY, LATER]);
  assert.equal(answer.status, 200);
  const days = answer.body.days as { day: string; books: unknown[] }[];
  assert.deepEqual(days, [
    { day: DAY_BEFORE, books: [MOSS_APR, REED_APR, SEDGE_ANY, WISP_ANY] },
    { day: TODAY, books: [MOSS_TODAY, REED_TODAY, SEDGE_ANY, WISP_ANY] },
    { day: LATER, books: [MOSS_LATER, REED_TODAY, SEDGE_ANY, WISP_ANY] },
  ]);
  // …which is, by name:
  // · whatever book the entry is in: MOSS's card is the rent on it less REED's entry's payment of it; REED's checking that payment less.
  assert.deepEqual(MOSS_TODAY.liabilities, [line('2010', 'Moss card', 45_000 - 20_000)]);
  assert.equal(REED_TODAY.assets[0].cents, 300_000 - 20_000);
  // · the reversed entry (+77,000 on the 5th) and its reversal (−77,000 on the 15th) both out, each on its own.
  assert.equal(MOSS_TODAY.assets[0].cents, 620_000 - 3_000);
  // · a line dated after the day out: the June sale is in June's sheet alone.
  assert.equal(MOSS_LATER.assets[0].cents, MOSS_TODAY.assets[0].cents + 33_000);
  // · a closing entry in: the April sales sit in capital, and the sales account nets to nothing on any day.
  assert.deepEqual(MOSS_APR.equity, [line('3010', 'Moss capital', 500_000 + 120_000)]);
  // · signs by type: an asset credited alone is below zero; a liability and equity are their credits less their debits.
  assert.deepEqual(REED_TODAY.assets[2], line('1050', 'Reed wallet', -1_500));
  assert.deepEqual(SEDGE_ANY.liabilities, [line('2040', 'Sedge margin', 50_000)]);
  assert.deepEqual(SEDGE_ANY.equity, [line('3030', 'Sedge capital', 200_000)]);
  // Each sheet is the ONE statements function over the ONE read: read again here for the same book and day, it is the same.
  for (const [book, sheet] of [[MOSS, MOSS_TODAY], [REED, REED_TODAY]] as const) {
    const again = balanceSheetOf(await readOwnAccountRows(prismaOf(worldOf(null)) as unknown as Db, { userId: WREN.id, entityIds: [book.id], through: TODAY }));
    assert.deepEqual([again.totalAssets, again.totalLiabilities, again.totalEquity, again.difference], [sheet.total_assets_cents, sheet.total_liabilities_cents, sheet.total_equity_cents, sheet.difference_cents]);
  }
});

test('W2 THE READ — readOwnAccountRows asks the standing filters word for word, then the ACCOUNT’s own book (coa.entity_id), then the day — no entry’s book, no closing entry left out; it refuses no book and a book id that is not text by name', async () => {
  const world = worldOf(null);
  const rows = await readOwnAccountRows(prismaOf(world) as unknown as Db, { userId: WREN.id, entityIds: [MOSS.id], through: TODAY });
  const asked = world.asked[0].where as Asked;
  assert.deepEqual(asked.clauses, ['je."userId" = ?', 'je.is_reversal = false', 'je.reversed_by_entry_id IS NULL', 'coa.entity_id IN (?)', 'je.date <= ?::date']);
  assert.deepEqual([asked.userId, asked.ownBooks, asked.entryBooks, asked.through], [WREN.id, [MOSS.id], null, TODAY]);
  assert.deepEqual(rows, [
    { code: '1010', name: 'Moss checking', type: 'asset', debits: 630_000, credits: 13_000 },
    { code: '1020', name: 'Moss till', type: 'asset', debits: 10_000, credits: 10_000 },
    { code: '1040', name: 'Moss float', type: 'asset', debits: 3_000, credits: 0 },
    { code: '2010', name: 'Moss card', type: 'liability', debits: 20_000, credits: 45_000 },
    { code: '3010', name: 'Moss capital', type: 'equity', debits: 0, credits: 620_000 },
    { code: '4010', name: 'Moss sales', type: 'revenue', debits: 120_000, credits: 120_000 },
    { code: '6010', name: 'Moss rent', type: 'expense', debits: 45_000, credits: 0 },
  ], 'one row an account of the book, by code — the line of REED’s entry on its card in');
  // The read's own text: the standing filters as the year's read says them, the account's book, the day — nothing else.
  const source = code(READ_FILE);
  const own = functionBody(source, 'readOwnAccountRows') ?? assert.fail('readOwnAccountRows is exported');
  for (const clause of ['Prisma.sql`je."userId" = ${userId}`', 'Prisma.sql`je.is_reversal = false`', 'Prisma.sql`je.reversed_by_entry_id IS NULL`']) {
    assert.equal(count(own, clause), 1, `word for word: ${clause}`);
    assert.ok(count(functionBody(source, 'readStatements') ?? '', clause) === 1, `as the year’s read says it: ${clause}`);
  }
  assert.equal(count(own, 'Prisma.sql`coa.entity_id IN (${Prisma.join(entityIds)})`'), 1);
  assert.equal(count(own, 'Prisma.sql`je.date <= ${through}::date`'), 1);
  assert.equal(count(own, 'summedRows(db, '), 1, 'the one query text');
  assert.doesNotMatch(own, /je\.entity_id|year_end_close|\$queryRaw/, 'never the entry’s book; closing entries in; no query of its own');
  await assert.rejects(readOwnAccountRows(prismaOf(worldOf(null)) as unknown as Db, { userId: WREN.id, entityIds: [], through: TODAY }), { message: NO_OWN_BOOK_ASKED_WORDS });
  await assert.rejects(readOwnAccountRows(prismaOf(worldOf(null)) as unknown as Db, { userId: WREN.id, entityIds: [7 as unknown as string], through: TODAY }), { message: 'statements: the accounts of a book were asked for with a book id that is not a string — 7' });
});

test('W2 THE CARDS — one card per Business book (STATEMENTS-02, 2026-12-20: re-pointed — every one, its section’s balance sheet; one with a balance until then), then the owner’s; an LLC card is its asset accounts under WHAT IT OWNS, its liability accounts under WHAT IT OWES, then Your equity = owns − owes; the owner’s is the Personal book’s accounts, then each Business book and each Trading book as one line of its owns − owes, then Total; WHAT YOU OWE, Total; Net worth = owned − owed; an account 0 on both days not drawn, a book with no balance no line on the owner’s card (and no card of its own until STATEMENTS-02), a group of one row no Total — every figure the books’ formatter’s words, drawn so', async () => {
  const read = balanceSheetAnswerOf({ ok: true, value: WREN_ANSWER }, MAY_DAYS.asked);
  assert.ok(read.ok, 'the route’s answer, checked whole');
  const cards = balanceSheetCardsOf(read.value, MAY_DAYS);
  assert.deepEqual(cards.heads, { first: dayWords(MAY.from), second: 'Today' });
  // STATEMENTS-02 (2026-12-20): re-pointed — an LLC card for every Business book, Wisp studio’s with no balance included, then the owner’s; no eyebrow, the section’s chip names the book (the one Business book with a balance, each card with its book’s name as its eyebrow, until then).
  assert.deepEqual(cards.cards.map((card) => [card.key, card.title]), [[MOSS.id, 'Balance sheet'], [WISP.id, 'Balance sheet'], ['personal', 'Balance sheet']], 'every Business book’s card, then the owner’s');
  const mossOwns = MOSS_TODAY.total_assets_cents - MOSS_TODAY.total_liabilities_cents;
  const sedgeOwns = SEDGE_ANY.total_assets_cents - SEDGE_ANY.total_liabilities_cents;
  assert.deepEqual([mossOwns, sedgeOwns], [595_000, 200_000], 'each book’s line: its owns − owes');
  assert.deepEqual(cardLinesOf(cards.cards[0]), [
    'WHAT IT OWNS',
    `Moss checking · ${money(620_000)} · ${money(617_000)}`,
    `Moss float · ${money(0)} · ${money(3_000)}`, // the till, 0 on both days, is not drawn; the reserve has no line at all
    `= Total · ${money(620_000)} · ${money(620_000)}`,
    'WHAT IT OWES',
    `Moss card · ${money(0)} · ${money(25_000)}`, // a group of one row: no Total
    `= Your equity · ${money(620_000)} · ${money(mossOwns)}`,
  ]);
  assert.deepEqual(cardLinesOf(cards.cards[1]), [`= Your equity · ${money(0)} · ${money(0)}`], 'STATEMENTS-02: a Business book with nothing on it — Your equity $0.00, drawn');
  assert.deepEqual(cardLinesOf(cards.cards[2]), [
    'WHAT YOU OWN',
    `Reed checking · ${money(300_000)} · ${money(280_000)}`,
    `Reed savings · ${money(1_000_000)} · ${money(1_000_000)}`,
    `Reed wallet · ${money(0)} · ${money(-1_500)}`,
    `Moss workshop · ${money(620_000)} · ${money(mossOwns)}`, // the Business book, one line; Wisp studio, with no balance, none
    `Sedge desk · ${money(sedgeOwns)} · ${money(sedgeOwns)}`, // the Trading book, one line
    `= Total · ${money(2_120_000)} · ${money(2_073_500)}`,
    'WHAT YOU OWE',
    `Reed card · ${money(0)} · ${money(8_000)}`,
    `Reed loan · ${money(1_000_000)} · ${money(1_000_000)}`,
    `= Total · ${money(1_000_000)} · ${money(1_008_000)}`,
    `= Net worth · ${money(2_120_000 - 1_000_000)} · ${money(2_073_500 - 1_008_000)}`,
  ]);
  assert.deepEqual([(cards.cards[2].bottom.first ?? assert.fail('two columns')).cents, cards.cards[2].bottom.second.cents], [1_120_000, 1_065_500], 'Net worth in integer cents');
  // DRAWN: the same cards, rows and words — each figure named by its column for a screen reader. STATEMENTS-02 (2026-12-20): re-pointed — each card drawn alone, by the view its book’s section draws (the cards side by side in one section of their own until then).
  const drawn = cards.cards.map((card) => drawnCard({ heads: cards.heads, card }));
  for (const html of drawn) assert.ok(html.startsWith('<div class="ts-post-card ts-post-card--stack" data-statement-card="balance-sheet" data-card-state="ok" data-balance-sheet-card="'), html.slice(0, 160));
  assert.deepEqual(drawn.flatMap(drawnCardsOf), cards.cards.map((card) => ({ key: card.key, title: card.title, heads: [cards.heads.first, cards.heads.second], lines: cardLinesOf(card) })));
  const html = drawn.join('');
  assert.ok(!html.includes('Wisp studio') && !html.includes('Moss till') && !html.includes('Moss reserve'), 'nothing drawn of an account 0 on both days; no line for a book with no balance — its own card names no book, its section’s chip does');
  // THE LEAF IS PURE, and in the books currency lane: no clock, no read, no React, no 0 for a missing figure, no currency of its own.
  assert.doesNotMatch(code(LEAF), /prisma|\bfetch\(|new Date\b|Date\.now|process\.env|from 'react'|\|\|\s*0(?![.\d])|\?\?\s*0(?![.\d])|'USD'|Intl\.|\$\$\{/, 'the leaf is pure');
});

// ── W3 · THE DAYS ────────────────────────────────────────────────────────────

test('W3 THE DAYS — the first column is the books through the day before the bar’s first day, headed with that first day; the second through the bar’s last day or today, whichever comes first, headed “Today” when it is today and with its own day when it is not; each day asked once; the checks read today beside them', () => {
  assert.deepEqual(MAY_DAYS, {
    first: { through: DAY_BEFORE, head: dayWords(MAY.from), dayWords: dayWords(MAY.from) },
    second: { through: TODAY, head: 'Today', dayWords: dayWords(TODAY) },
    asked: [DAY_BEFORE, TODAY],
  }, 'May, today the 20th: through April 30, and through today — never past it');
  // A span in the past: through its last day, headed with that day — and the day before a leap year's March 1 is February 29.
  const march = balanceSheetDaysOf({ from: '2032-03-01', to: '2032-03-31' }, TODAY);
  assert.deepEqual(march, {
    first: { through: '2032-02-29', head: dayWords('2032-03-01'), dayWords: dayWords('2032-03-01') },
    second: { through: '2032-03-31', head: dayWords('2032-03-31'), dayWords: dayWords('2032-03-31') },
    asked: ['2032-02-29', '2032-03-31'],
  });
  // Today the bar's last day: through today, headed Today. A span reaching months past today: through today all the same.
  assert.deepEqual(balanceSheetDaysOf({ from: MAY.from, to: TODAY }, TODAY).second, { through: TODAY, head: 'Today', dayWords: dayWords(TODAY) });
  assert.deepEqual(balanceSheetDaysOf({ from: MAY.from, to: '2032-12-31' }, TODAY).second, { through: TODAY, head: 'Today', dayWords: dayWords(TODAY) });
  // A bar that starts tomorrow: one day, asked once — STATEMENTS-02 (2026-12-20): one column, today’s (both columns ran through today until then).
  assert.deepEqual(balanceSheetDaysOf({ from: '2032-05-21', to: MAY.to }, TODAY).asked, [TODAY]);
  // The checks read the cards' days and today: added when it is not one of them, never twice.
  assert.deepEqual(checkDaysOf(MAY_DAYS, TODAY), [DAY_BEFORE, TODAY]);
  assert.deepEqual(checkDaysOf(march, TODAY), ['2032-02-29', '2032-03-31', TODAY]);
  // A day that is no day is refused by name.
  for (const [span, today, words] of [
    [{ from: 'soon', to: MAY.to }, TODAY, 'the first day "soon" is not a day'],
    [{ from: MAY.from, to: '2032-05-32' }, TODAY, 'the last day "2032-05-32" is not a day'],
    [MAY, 'today', 'today "today" is not a day'],
  ] as const) {
    assert.throws(() => balanceSheetDaysOf(span, today), (error: unknown) => error instanceof BalanceSheetCardError && error.code === 'bad-day' && error.message === `BALANCE SHEETS: ${words}`, words);
  }
});

test('W3 THE DAYS, RUN — the cards of a span before today: the first column the books through the day before its first day, the second through its last day, each headed with its day; the one statements component reads the two and today, once, for the cards and One truth (STATEMENTS-02, 2026-12-20: re-pointed — the cards’ host the two and the checks’ host the two and today, each its own read, until then), through the one reader, one request', async () => {
  const april = balanceSheetDaysOf({ from: '2032-04-10', to: DAY_BEFORE }, TODAY);
  assert.deepEqual(april.asked, ['2032-04-09', DAY_BEFORE]);
  const answer = await ask(worldOf(signCookie(WREN.email)), april.asked);
  const read = balanceSheetAnswerOf({ ok: true, value: answer.body }, april.asked);
  assert.ok(read.ok);
  const cards = balanceSheetCardsOf(read.value, april);
  assert.deepEqual(cards.heads, { first: dayWords('2032-04-10'), second: dayWords(DAY_BEFORE) }, 'no Today: the bar ended before it');
  assert.deepEqual(cards.cards.map(cardLinesOf), [
    ['WHAT IT OWNS', `Moss checking · ${money(500_000)} · ${money(620_000)}`, `= Your equity · ${money(500_000)} · ${money(620_000)}`], // nothing owed: no WHAT IT OWES; one row: no Total
    [`= Your equity · ${money(0)} · ${money(0)}`], // STATEMENTS-02 (2026-12-20): Wisp studio’s card, every Business book’s drawn (none until then)
    [
      'WHAT YOU OWN',
      `Reed checking · ${money(0)} · ${money(300_000)}`,
      `Reed savings · ${money(1_000_000)} · ${money(1_000_000)}`,
      `Moss workshop · ${money(500_000)} · ${money(620_000)}`,
      `Sedge desk · ${money(0)} · ${money(200_000)}`, // a balance on the second day alone: drawn
      `= Total · ${money(1_500_000)} · ${money(2_120_000)}`,
      'WHAT YOU OWE',
      `Reed loan · ${money(1_000_000)} · ${money(1_000_000)}`,
      `= Net worth · ${money(500_000)} · ${money(1_120_000)}`,
    ],
  ]);
  // THE HOST: the one statements component reads the days through the one hook, once, over the one reader — no request of its own. STATEMENTS-02 (2026-12-20): re-pointed — the balance sheets’ and the checks’ hosts each read through the hook until then; they are views now, reading nothing.
  const host = code(STATEMENTS_HOST);
  assert.equal(count(host, 'useBalanceSheetsRead(today === null || days === null ? null : checkDaysOf(days, today))'), 1);
  assert.equal(count(host, 'await readBalanceSheets('), 1, 'the hook reads through the reader, once');
  assert.equal(count(host, 'homeDatesOf(homeDatePairOf(search), today)'), 1, 'the bar’s one pair, by the one rule');
  assert.equal(count(host, 'setToday(localToday());'), 1, 'today the browser’s, read on mount');
  assert.doesNotMatch(host, /\bfetch\(|localStorage|sessionStorage|document\.cookie|router\.|history\.|new Date\b|Date\.now/, 'no request, storage, address or clock of its own');
  for (const view of [code(SHEETS_HOST), code(CHECKS_HOST)]) assert.doesNotMatch(view, /useBalanceSheetsRead|readBalanceSheets|useEffect|useState|useSearchParams|\bfetch\(/, 'the views read nothing');
  assert.equal(count(code(READER), 'readJson('), 1);
  assert.doesNotMatch(code(READER), /\bfetch\(/);
  // THE ONE REQUEST each: the days asked, in order, each as ?day=.
  const realFetch = globalThis.fetch;
  const asked: string[] = [];
  globalThis.fetch = (async (url: string) => { asked.push(url); return new Response(JSON.stringify(WREN_ANSWER), { status: 200, headers: { 'content-type': 'application/json' } }); }) as unknown as typeof fetch;
  try {
    assert.ok((await readBalanceSheets(MAY_DAYS.asked)).ok);
    await readBalanceSheets(checkDaysOf(april, TODAY));
  } finally {
    globalThis.fetch = realFetch;
  }
  assert.deepEqual(asked, [`/api/balance-sheet?day=${DAY_BEFORE}&day=${TODAY}`, `/api/balance-sheet?day=2032-04-09&day=${DAY_BEFORE}&day=${TODAY}`]);
});

// ── W4 · ONE TRUTH ───────────────────────────────────────────────────────────

test('W4 ONE TRUTH, RUN — on today’s sheets: each tied chart row, books against its bank accounts’ saved balances summed (✓ equal to the cent, else ! with both figures; a row no line holds is books $0.00); a balance not saved, in another currency or in none named and not compared; the bank accounts tied to no book in one line — a code the chart does not hold among them; every asset or liability account under zero, named; every book out on a column, by its difference — drawn green and red', async () => {
  const days = checkDaysOf(MAY_DAYS, TODAY);
  const answer = await ask(worldOf(signCookie(WREN.email)), days);
  const read = balanceSheetAnswerOf({ ok: true, value: answer.body }, days);
  assert.ok(read.ok, 'the route’s answer, checked whole by the reader');
  const lines = [
    `✓ Moss checking: books = bank · ${money(617_000)}`,
    `! Moss reserve: books ${money(0)} · bank ${money(12_500)}`, // tied, no line: books $0.00; its bank stated 'usd ', read as USD
    '! Mystery: bank balance\'s currency not stated', // tied to the card: not compared
    `! Reed checking: books ${money(280_000)} · bank ${money(275_029)}`,
    `✓ Reed savings: books = bank · ${money(1_000_000)}`, // two bank accounts on one row, summed
    '! Desk cash: no bank balance saved', // never read as 0
    '! Euro margin: bank balance not in USD', // never compared as dollars — its 500 is the margin's 500 all the same
    '! Loose card, No book, Odd code: not tied to your books', // no code; no book of its type; a code the chart does not hold
    '! Reed wallet: below zero',
    `! Moss workshop: out by ${money(20_000)} on ${dayWords(TODAY)}`,
    `! Reed household: out by ${money(-20_000)} on ${dayWords(TODAY)}`,
  ];
  assert.deepEqual(truthOf(read.value), lines);
  // The tie answers the chart row's own name; the bank account's name is said only where the row is not compared.
  assert.ok(!truthOf(read.value).some((l) => l.includes('Workshop checking') || l.includes('House checking') || l.includes('Savings A')));
  // DRAWN: the title, then each line — ✓ in the house's green, ! in its red. STATEMENTS-02 (2026-12-20): re-pointed — the lines drawn by the pure view the one statements component draws, after its four ties (the checks’ own state of their own read until then).
  assert.deepEqual([HOLDS_MARK, FAILS_MARK], ['✓', '!']);
  const html = drawnChecks({ kind: 'ok', value: oneTruthOf(read.value, MAY_DAYS, TODAY) });
  assert.ok(html.startsWith('<section aria-label="One truth — the page checks itself" data-home-checks="true" data-checks-state="ok"><h2 class="ts-post-section__title">One truth — the page checks itself</h2>'));
  assert.deepEqual(checkLinesOf(html), lines.map((l) => (l.startsWith('✓') ? `holds text-brand-green ${l}` : `fails text-brand-red ${l}`)));
});

test('W4 ONE TRUTH — equal to the cent ✓; unequal ! with both figures; two bank accounts on one row summed; a balance not saved named and its row not compared — never read as 0; the tied rows by book, then code; balanced books ✓ in one line', () => {
  const PINE = 'book-pine';
  const jar = line('1100', 'Pine jar', 5_000);
  const tin = line('1110', 'Pine tin', 900);
  const pine = (assets: readonly AnswerLine[]) => madeBook(PINE, 'Pine household', 'personal', assets, []);
  const toJar = tieTo(PINE, jar, 'asset');
  const once = (bank: readonly BankAccountRead[]): string[] => truthOf(readOf([pine([jar])], [pine([jar, tin])], bank));
  assert.deepEqual(once([bankOf('Jar bank', 5_000, toJar)]), [`✓ Pine jar: books = bank · ${money(5_000)}`, BALANCED]);
  assert.deepEqual(once([bankOf('Jar bank', 4_999, toJar)]), [`! Pine jar: books ${money(5_000)} · bank ${money(4_999)}`, BALANCED]);
  assert.deepEqual(once([bankOf('Jar A', 3_000, toJar), bankOf('Jar B', 2_000, toJar)]), [`✓ Pine jar: books = bank · ${money(5_000)}`, BALANCED], 'two on one row, summed');
  assert.deepEqual(once([bankOf('Jar A', 3_000, toJar), bankOf('Jar B', 1_000, toJar)]), [`! Pine jar: books ${money(5_000)} · bank ${money(4_000)}`, BALANCED]);
  assert.deepEqual(once([bankOf('Jar bank', null, toJar)]), ['! Jar bank: no bank balance saved', BALANCED], 'named — never compared as 0');
  assert.deepEqual(once([bankOf('Jar A', 5_000, toJar), bankOf('Jar B', null, toJar)]), ['! Jar B: no bank balance saved', BALANCED], 'one of two not saved: the row is not compared on half its bank');
  // By book, then code — the tied rows in the order the sheets hold their books, whatever order the bank accounts come in.
  const ASH = 'book-ash';
  const ashBox = line('1000', 'Ash box', 700);
  const read = readOf(
    [madeBook(ASH, 'Ash shop', 'sole_prop', [ashBox], []), pine([jar])],
    [madeBook(ASH, 'Ash shop', 'sole_prop', [ashBox], []), pine([jar, tin])],
    [bankOf('Tin bank', 900, tieTo(PINE, tin, 'asset')), bankOf('Jar bank', 5_000, toJar), bankOf('Box bank', 700, tieTo(ASH, ashBox, 'asset'))],
  );
  assert.deepEqual(truthOf(read), [`✓ Ash box: books = bank · ${money(700)}`, `✓ Pine jar: books = bank · ${money(5_000)}`, `✓ Pine tin: books = bank · ${money(900)}`, BALANCED]);
});

test('W4 ONE TRUTH — the rulings: a tied row no line holds is books $0.00, its ledger balance; a code the chart does not hold is the route’s refusal and its bank account is listed with those tied to no book; only a balance stated in USD is compared and written in dollars — another currency, and none, named and never compared', () => {
  const PINE = 'book-pine';
  const jar = line('1100', 'Pine jar', 5_000);
  const box = { code: '1200', name: 'Pine box' };
  const sheets = [madeBook(PINE, 'Pine household', 'personal', [jar], [])];
  const once = (bank: readonly BankAccountRead[]): string[] => truthOf(readOf(sheets, sheets, bank));
  // NO LINE: books $0.00 — compared, so a 0 bank is ✓ and any other balance is !.
  assert.deepEqual(once([bankOf('Box bank', 0, tieTo(PINE, box, 'asset'))]), [`✓ Pine box: books = bank · ${money(0)}`, BALANCED]);
  assert.deepEqual(once([bankOf('Box bank', 1_250, tieTo(PINE, box, 'asset'))]), [`! Pine box: books ${money(0)} · bank ${money(1_250)}`, BALANCED]);
  // A CODE THE CHART DOES NOT HOLD: the route answers the reconciliation's refusal; the leaf lists the account with the untied.
  assert.deepEqual(once([bankOf('Odd bank', 300, { refused: noCoaRowWords('1999', 'personal') }), bankOf('Loose bank', 400, { refused: noAccountCodeWords('Loose bank') })]), ['! Odd bank, Loose bank: not tied to your books', BALANCED]);
  // THE CURRENCY: another one, or none, is named — even where the figures would meet; a blank is none; 'usd' written loosely is USD.
  const toJar = tieTo(PINE, jar, 'asset');
  assert.deepEqual(once([bankOf('Euro bank', 5_000, toJar, 'EUR')]), ['! Euro bank: bank balance not in USD', BALANCED]);
  assert.deepEqual(once([bankOf('Pound bank', 4_000, toJar, 'GBP')]), ['! Pound bank: bank balance not in USD', BALANCED]);
  for (const none of [null, '', '   ']) assert.deepEqual(once([bankOf('Blank bank', 5_000, toJar, none)]), ['! Blank bank: bank balance\'s currency not stated', BALANCED], JSON.stringify(none));
  assert.deepEqual(once([bankOf('Loose usd', 5_000, toJar, ' usd')]), [`✓ Pine jar: books = bank · ${money(5_000)}`, BALANCED]);
  // A tie to a row no balance sheet holds is said by name, and not compared — never drawn as 0. STATEMENTS-02 (2026-12-20): re-pointed — a line of One truth, never a thrown error (refused by name, thrown, until then — WORTH-01’s found item 10).
  assert.deepEqual(once([bankOf('Sales bank', 100, tieTo(PINE, { code: '4100', name: 'Pine sales' }, 'revenue'))]), ['! Sales bank: tied to 4100 Pine sales, not a balance sheet account', BALANCED]);
});

test('W4 ONE TRUTH — today’s sheet, never the first column’s: the bank is met with today’s books and an account below zero today is named — an asset or a liability, each on its own side — while one below zero on the first day alone is not; each book out on a column named by its difference and that column’s day', () => {
  const PINE = 'book-pine';
  const jarThen = line('1100', 'Pine jar', 4_000);
  const jarNow = line('1100', 'Pine jar', 5_000);
  const toJar = tieTo(PINE, jarNow, 'asset');
  const pine = (assets: readonly AnswerLine[], liabilities: readonly AnswerLine[] = [], difference = 0) => madeBook(PINE, 'Pine household', 'personal', assets, liabilities, difference);
  // THE BANK MET WITH TODAY: the first column's 40.00 would not meet it; today's 50.00 does.
  assert.deepEqual(truthOf(readOf([pine([jarThen])], [pine([jarNow])], [bankOf('Jar bank', 5_000, toJar)])), [`✓ Pine jar: books = bank · ${money(5_000)}`, BALANCED]);
  assert.deepEqual(truthOf(readOf([pine([jarNow])], [pine([jarThen])], [bankOf('Jar bank', 5_000, toJar)])), [`! Pine jar: books ${money(4_000)} · bank ${money(5_000)}`, BALANCED]);
  // BELOW ZERO, TODAY: an asset credited past zero and a liability debited past zero; the first column's alone is not named.
  const purse = line('1300', 'Pine purse', -100);
  const tab = line('2100', 'Pine tab', -250);
  const owedThen = line('2200', 'Pine debt', -75);
  assert.deepEqual(truthOf(readOf([pine([jarNow], [owedThen])], [pine([jarNow, purse], [tab, line('2200', 'Pine debt', 75)])], [])), ['! Pine purse: below zero', '! Pine tab: below zero', BALANCED]);
  // OUT OF BALANCE: by its difference, on each column it is out on — the first column's day is the bar's first day.
  assert.deepEqual(truthOf(readOf([pine([jarNow], [], 300)], [pine([jarNow], [], -700)], [])), [
    `! Pine household: out by ${money(300)} on ${dayWords(MAY.from)}`,
    `! Pine household: out by ${money(-700)} on ${dayWords(TODAY)}`,
  ]);
  assert.deepEqual(truthOf(readOf([pine([jarNow])], [pine([jarNow], [], 1)], [])), [`! Pine household: out by ${money(1)} on ${dayWords(TODAY)}`], 'a cent is out');
});

test('W4 ONE TRUTH, IN WORDS — dates the rule refuses read nothing and draw nothing, the bar says them; until the read answers, the page is reading, once; a failed read — signed out, refused by the route, a fault, an answer that is not whole, offline — is said in words, once; an answer the leaf refuses is said in words in the cards it stops — never a figure, never a zero (STATEMENTS-02, 2026-12-20: re-pointed — the one statements component’s state; the balance sheets and the checks each said these, in their own state, until then)', async () => {
  const realFetch = globalThis.fetch;
  let answer: () => Response = () => assert.fail('no answer set');
  globalThis.fetch = (async () => answer()) as unknown as typeof fetch;
  const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const days = MAY_DAYS.asked;
  const failures: readonly [() => Response, string][] = [
    [() => json({ error: 'Unauthorized' }, 401), SIGNED_OUT_WORDS],
    [() => json({ error: 'Validation', field: 'day', message: 'day "soon" is not a day (YYYY-MM-DD)' }, 400), 'Validation: day "soon" is not a day (YYYY-MM-DD)'],
    [() => json({ error: 'Failed to load the balance sheets', stage: 'Balance sheet GET' }, 500), 'Failed to load the balance sheets'],
    [() => json({ ...WREN_ANSWER, days: [WREN_ANSWER.days[1], WREN_ANSWER.days[0]] }), `the balance sheets came back for ${JSON.stringify([TODAY, DAY_BEFORE])}, not the ${DAY_BEFORE}, ${TODAY} that were asked`],
    [() => json({ ...WREN_ANSWER, days: [WREN_ANSWER.days[0], { day: TODAY, books: [{ ...MOSS_TODAY, assets: [line('1010', 'Moss checking', 617_000.5)] }, REED_TODAY, SEDGE_ANY, WISP_ANY] }] }), `the balance sheets came back with an asset line of "Moss workshop" on ${TODAY} that is not a code, a name and whole cents — line 1 of 1`],
    [() => json({ ...WREN_ANSWER, days: [WREN_ANSWER.days[0], { day: TODAY, books: [{ ...MOSS_TODAY, total_assets_cents: 1 }, REED_TODAY, SEDGE_ANY, WISP_ANY] }] }), `the balance sheets came back with totals of "Moss workshop" on ${TODAY} that are not its lines summed`],
    [() => json({ ...WREN_ANSWER, days: [WREN_ANSWER.days[0], { day: TODAY, books: [{ ...MOSS_TODAY, type: 'llc' }, REED_TODAY, SEDGE_ANY, WISP_ANY] }] }), 'the balance sheets came back with the book "Moss workshop" of the type "llc" — not one of personal, sole_prop, trading'],
    [() => json({ ...WREN_ANSWER, bank: [{ ...WREN_BANK[0], saved_cents: 0.5 }] }), 'the balance sheets came back with the bank account "House checking" with a saved balance that is not whole cents'],
    [() => json({ ...WREN_ANSWER, bank: [{ ...WREN_BANK[0], tie: { ...WREN_BANK[0].tie, book_id: BRIAR.id } }] }), 'the balance sheets came back with the bank account "House checking" tied to a book the answer does not hold'],
    [() => json({ days: WREN_ANSWER.days }), 'the balance sheets came back without the bank accounts'],
  ];
  const dates = homeDatesOf({ from: MAY.from, to: MAY.to }, TODAY);
  try {
    for (const [give, words] of failures) {
      answer = give;
      const read = await readBalanceSheets(days);
      assert.deepEqual(read, { ok: false, words: statementFailedWords(words) }, words);
      // STATEMENTS-02 (2026-12-20): re-pointed — said once, by the one statements component: its sections are the books this read names (the balance sheets and the checks each said it until then).
      const html = drawnStatements(homeStatementsStateOf({ dates, today: TODAY, time: null, span: null, sheets: read }));
      assert.equal(count(html, statementFailedWords(words)), 1, `${words}: said once`);
      assert.ok(html.includes(`>${statementFailedWords(words)}</div>`), `${words}: said`);
      assert.ok(!html.replace(statementFailedWords(words), '').includes('$'), `${words}: no figure`);
      assert.ok(!html.includes('data-check=') && !html.includes('data-balance-sheet-card='), `${words}: no line, no card`);
    }
    globalThis.fetch = (async () => { throw new Error('made-up: offline'); }) as unknown as typeof fetch;
    assert.deepEqual(await readBalanceSheets(days), { ok: false, words: statementFailedWords('the request did not reach the server: made-up: offline') });
  } finally {
    globalThis.fetch = realFetch;
  }
  // REFUSED DATES: nothing is read and nothing drawn — even with an answer in hand; the rule's own words are the bar's to say, once (HomeDatesBar.tsx). STATEMENTS-02 (2026-12-20): re-pointed — the balance sheets and the checks each said them too until then.
  const good: Read<BalanceSheetRead> = { ok: true, value: readOf([], [], []) };
  for (const [pair, words] of [[{ from: MAY.to, to: MAY.from }, FROM_AFTER_TO_WORDS], [{ from: 'soon', to: MAY.to }, notADayWords('from')]] as const) {
    const refused = homeDatesOf(pair, TODAY);
    assert.deepEqual(refused.refusals, [words], words);
    assert.deepEqual(homeStatementsStateOf({ dates: refused, today: TODAY, time: null, span: null, sheets: good }), { kind: 'refused' });
    assert.equal(drawnStatements({ kind: 'refused' }), '', words);
  }
  // READING: until the read answers — once, for the page (STATEMENTS-02, 2026-12-20: re-pointed — each section until then).
  assert.deepEqual(homeStatementsStateOf({ dates, today: TODAY, time: null, span: null, sheets: null }), { kind: 'reading' });
  const reading = drawnStatements({ kind: 'reading' });
  assert.ok(reading.includes(`data-home-statements-reading="true">${LEDGER_LOADING_WORDS}</div>`));
  assert.equal(count(reading, LEDGER_LOADING_WORDS), 1, 'once');
  // THE LEAF REFUSES: an answer without a day the cards need — said in its words in the balance sheet card it stops and in One truth, never a thrown render. STATEMENTS-02 (2026-12-20): re-pointed — the one component’s state (the balance sheets’ and the checks’ own, until then); dates wholly ahead of today hold no books day, so One truth is these lines alone, no tie.
  const noToday: Read<BalanceSheetRead> = { ok: true, value: { days: [{ day: DAY_BEFORE, books: [] }], bank: [] } };
  const missing = statementFailedWords(`BALANCE SHEETS: the read holds no balance sheet through ${TODAY}`);
  const ahead = homeDatesOf({ from: '2032-05-21', to: MAY.to }, TODAY);
  const time: Read<CompareRead> = { ok: true, value: { from: '2032-05-21', to: MAY.to, sheet: [] } };
  const stopped = homeStatementsStateOf({ dates: ahead, today: TODAY, time, span: null, sheets: noToday });
  assert.ok(stopped.kind === 'ok', 'the books are known: the sections are drawn');
  assert.deepEqual(stopped.sections.map((section) => [section.key, section.balanceSheet]), [['personal', { kind: 'failed', words: [missing] }]]);
  assert.deepEqual(stopped.truth, { kind: 'failed', words: [missing] });
  const stoppedHtml = drawnStatements(stopped);
  assert.equal(count(stoppedHtml, missing), 2, 'in the card it stops and in One truth');
  assert.ok(!stoppedHtml.includes('data-check=') && !stoppedHtml.includes('data-balance-sheet-card='), 'no line, no card');
});

// ── W5 · THE PAGE ────────────────────────────────────────────────────────────

/** The home month law's mount check, its own lines, run over a page's code: what it says of it. */
function mountLawOver(page: string): string[] {
  const lines = code(LAW).split('\n');
  const opens = lines.flatMap((l, i) => (l.startsWith("  const answersAt = hmAnswers.indexOf('data-answers');") ? [i] : []));
  assert.equal(opens.length, 1, 'one line opens the mount check');
  const block = lines.slice(opens[0], opens[0] + 7);
  assert.ok(block[6].startsWith("  const mainTags = [...hmAnswers.slice(hmAnswers.indexOf('<main'), hmAnswers.indexOf('</main>')).matchAll("), 'the check closes on the main’s tags');
  const js = ts.transpileModule(`{\n${block.join('\n')}\n}`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const said: string[] = [];
  new Function('hmAnswers', 'HM_ANSWERS', 'hmFail', js)(page, ANSWERS_CLIENT, (words: string): void => { said.push(words); });
  return said;
}

interface Door { readonly route: string; readonly kind: string; readonly via: string }
/**
 * The reachability law's own lines, run (income01.test.ts I6's way), over the family reads given: the guest routes, the page
 * walk, the redirect reader, the doors — closing on the line that asks every family read to open a page — the fixpoint, the
 * page-by-page verdict and the pass line.
 */
function reachabilityOver(familyReads: typeof FAMILY_READS): { violations: string[]; said: string[]; doors: Door[] } {
  const lines = code(LAW).split('\n');
  const from = (start: string): number => {
    const at = lines.findIndex((l) => l.startsWith(start));
    assert.ok(at > -1 && lines.findIndex((l, i) => i > at && l.startsWith(start)) === -1, `one line opens with ${start}`);
    return at;
  };
  const upTo = (at: number, end: string): string[] => {
    const to = lines.findIndex((l, i) => i > at && l.startsWith(end));
    assert.ok(to > at, `${lines[at].slice(0, 40)} closes`);
    return lines.slice(at, to + 1);
  };
  const program = [
    ...upTo(from('const GUEST_ROUTES: ReadonlyArray<{ route: string; why: string }> = ['), '];'),
    ...upTo(from('function pageRoutes(): Array<{ route: string; file: string }> {'), '}'),
    ...upTo(from('function doorCovers(door: string, route: string): boolean {'), '}'),
    ...upTo(from('function redirectTarget(file: string): string | null {'), '}'),
    lines[from('const pages = pageRoutes();')],
    lines[from('const reach = new Map<string, Door | null>();')],
    ...upTo(from('const doors: Door[] = [];'), 'for (const [family, reads] of Object.entries(FAMILY_READS)) for (const r of reads ?? []) if (!pages.some('),
    ...upTo(from('const findDoor = (route: string) => {'), '};'),
    lines[from('for (const p of pages) reach.set(p.route, findDoor(p.route));')],
    lines[from('let changed = true;')],
    ...upTo(from('while (changed) {'), '}'),
    ...upTo(from("console.log('REACHABILITY — every page under src/app and its door');"), '}'),
    lines[from('console.log(`✔ Reachability law passed — ')],
  ].join('\n');
  const compiled = `${ts.transpileModule(program, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText}\nreturn { doors };`;
  const violations: string[] = [];
  const said: string[] = [];
  const built = new Function('violations', 'console', 'navRows', 'navFamilies', 'TOOL_GATE', 'FAMILY_READS', 'OWNER_UTILITIES', 'ANSWER_READS', 'ANSWERS_HOME', 'codeOf', 'ROOT', 'readdirSync', 'statSync', 'resolve', compiled)(
    violations, { log: (words: string): void => { said.push(words); } }, navRows, navFamilies, TOOL_GATE, familyReads, OWNER_UTILITIES, ANSWER_READS, ANSWERS_HOME, code, process.cwd(), readdirSync, statSync, resolve,
  ) as { doors: Door[] };
  return { violations, said, doors: built.doors };
}

test('W5 THE PAGE — /home mounts the dates bar, then the statements (STATEMENTS-02, 2026-12-20: re-pointed — the dates bar, the compare cards, the statement card, the balance sheets, then the checks until then): each once, each in its own Suspense boundary, the only components in its main, in that order, the mount with a dated note; the balance sheets and the checks neither imported nor mounted — views the statements draw; the home month law’s own lines pass it and refuse the statements above the bar, the statements missing and the statements twice', () => {
  const page = code(ANSWERS_CLIENT);
  assert.equal(count(page, "import HomeBalanceSheets from '@/components/home/HomeBalanceSheets';"), 0);
  assert.equal(count(page, "import HomeChecks from '@/components/home/HomeChecks';"), 0);
  assert.equal(count(page, '<HomeBalanceSheets />'), 0);
  assert.equal(count(page, '<HomeChecks />'), 0);
  assert.equal(count(page, "import HomeStatements from '@/components/home/HomeStatements';"), 1);
  assert.equal(count(page, '<HomeStatements />'), 1);
  assert.match(page, /<div className="mb-6 sm:mb-8" data-home-statements-mount>\s*<Suspense>\s*<HomeStatements \/>\s*<\/Suspense>\s*<\/div>/, 'the statements in their own boundary');
  const main = page.slice(page.indexOf('<main'), page.indexOf('</main>'));
  assert.deepEqual([...main.matchAll(/<([A-Z]\w*)\b/g)].map((m) => m[1]), ['Suspense', 'HomeDatesBar', 'Suspense', 'HomeStatements']);
  const notes = comments(ANSWERS_CLIENT);
  assert.ok(notes.includes('STATEMENTS-02 (Alex, 2026-12-20): EACH BOOK\'S THREE STATEMENTS, AND ONE TRUTH'), 'the statements’ mount is dated');
  assert.ok(notes.includes('checks (WORTH-01, Alex, 2026-12-20) — pure views now, drawn by the one component.'), 'the balance sheets’ and the checks’ mounts, said where they stood');
  // THE LAW, in place: its clause names the two, dated; its own lines pass the page and refuse it changed.
  assert.ok(comments(LAW).includes('1. THE MOUNT on /home: /home mounts the dates bar, then the statements — STATEMENTS-02 (Alex, 2026-12-20): <HomeDatesBar /> then <HomeStatements />, each once, each in its Suspense boundary, the only components in the page\'s <main>, in that order (WORTH-01, Alex, 2026-12-20: <HomeDatesBar /> then <HomeCompareCards /> then <HomeStatementCard /> then <HomeBalanceSheets /> then <HomeChecks /> until then'));
  assert.deepEqual(mountLawOver(page), [], 'the page as it stands');
  const bar = '<Suspense>\n            <HomeDatesBar />\n          </Suspense>';
  const statementsMount = '<Suspense>\n            <HomeStatements />\n          </Suspense>';
  assert.equal(count(page, bar), 1);
  assert.equal(count(page, statementsMount), 1);
  const swapped = page.replace(bar, '@@').replace(statementsMount, bar).replace('@@', statementsMount);
  const missing = page.replace(statementsMount, '');
  const twice = page.replace('</main>', `${statementsMount}</main>`);
  for (const [changed, tags] of [[swapped, 'HomeStatements HomeDatesBar'], [missing, 'HomeDatesBar'], [twice, 'HomeDatesBar HomeStatements HomeStatements']] as const) {
    const said = mountLawOver(changed);
    assert.equal(said.length, 1, tags);
    assert.ok(said[0].startsWith(`${ANSWERS_CLIENT} mounts [${tags}] in its main — STATEMENTS-02 (Alex, 2026-12-20): /home mounts the dates bar, then the statements, each once, nothing beside them`), said[0]);
  }
});

test('W5 THE OLD NET WORTH IS GONE — its page and its route deleted; no Net worth read in the answers; no family read in the registry and none in the menu, for any viewer; no file under src outside the tests links the page or its route; the shell’s page list holds none — and the reachability law, run, passes, while the read put back is named a door to no page', () => {
  for (const gone of [OLD_PAGE, OLD_ROUTE, 'src/app/net-worth', 'src/app/api/net-worth']) assert.equal(existsSync(gone), false, `${gone} is gone`);
  assert.ok(!('NET_WORTH_READ' in answers), 'no Net worth read in the answers');
  assert.doesNotMatch(code(ANSWERS_LEAF), /net-worth|NET_WORTH|netWorth/, 'the answers name no Net worth');
  assert.deepEqual(Object.values(ANSWER_READS).filter((read) => JSON.stringify(read).includes('net-worth')), []);
  assert.deepEqual({ ...FAMILY_READS }, {}, 'no family read');
  for (const isAdmin of [false, true]) {
    const menu = renderToStaticMarkup(createElement(UtilitiesMenu, { isAdmin }));
    assert.doesNotMatch(menu, /data-menu-read|\/net-worth|>Net worth</, `the menu, ${isAdmin ? 'for an admin' : 'for a viewer who is no admin'}: no read, no Net worth`);
  }
  // No file under src outside the tests links the page or its route.
  const walk = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? (name === '__tests__' ? [] : walk(path)) : [path];
  });
  const linking = walk('src').filter((f) => /\.(ts|tsx)$/.test(f)).filter((f) => /['"`]\/net-worth\b|\/api\/net-worth\b/.test(code(f)));
  assert.deepEqual(linking, [], 'no link to /net-worth or /api/net-worth');
  const law = code(LAW);
  assert.doesNotMatch(law, /\{ route: '\/net-worth'/, 'the shell’s page list holds no /net-worth');
  assert.ok(comments(LAW).includes('WORTH-01 (Alex, 2026-12-20): the entry for /net-worth stood on this line and left the list'), 'the line it left is dated');
  // THE REACHABILITY LAW, RUN: nothing to say of the tree; every family read opens a page — there are none.
  const { violations, said, doors } = reachabilityOver(FAMILY_READS);
  assert.deepEqual(violations, [], 'of the tree as it stands the law says nothing');
  assert.deepEqual(doors.filter((d) => d.route === '/net-worth'), [], 'no door is pushed for /net-worth');
  const pass = said.filter((l) => l.startsWith('✔ Reachability law passed — '));
  assert.equal(pass.length, 1);
  assert.ok(pass[0].includes('every family read: none (WORTH-01, 2026-12-20: the Net worth read left it with its page, /net-worth;') && pass[0].includes('every family read opens a page (WORTH-01, 2026-12-20)'), pass[0]);
  // THE READ PUT BACK: the same lines name it — a door to no page is none.
  const back = reachabilityOver({ 'WHAT YOU OWN': [{ label: 'Net worth', href: '/net-worth' }] } as unknown as typeof FAMILY_READS);
  assert.equal(back.violations.length, 1, back.violations.join('\n'));
  assert.ok(back.violations[0].startsWith('WHAT YOU OWN · read "Net worth" · /net-worth opens no page — a family read is a door, and a door to no page is none (WORTH-01, Alex, 2026-12-20'), back.violations[0]);
});
