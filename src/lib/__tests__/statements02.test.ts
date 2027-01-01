/**
 * STATEMENTS-02 (Alex, 2026-12-20) — EACH BOOK'S THREE STATEMENTS ON /home, AND ONE TRUTH.
 *
 * Under the one Dates bar /home draws, for each Business book, its P&L by revenue stream, its cash flow and its balance
 * sheet; then yours — your P&L, your cash flow and your balance sheet; then One truth, which four ties now open: cash flow
 * to balance sheet, each P&L to its balance sheet, the LLC's draws to yours. GET /api/statement
 * (src/app/api/statement/route.ts — the verified cookie, then the users row, 401 and 404 before any read, every read the
 * caller's own) answers every book of the caller's over a span, each from its OWN accounts (src/lib/books/statementsRead.ts
 * readOwnAccountSpanRows), and a cash flow per Business book and one for every Personal book (readCashFlowLines), its cash
 * rows tied by the one tie (src/lib/books/bankTie.ts, which /api/balance-sheet calls too); src/components/home/statementReads.ts
 * checks the answer whole; the pure leaf src/lib/home/homeStatements.ts works the P&Ls, the cash flows and the four ties;
 * src/components/home/HomeStatements.tsx holds the page's three reads and draws it, mounted by
 * src/components/answers/AnswersClient.tsx under the Dates bar.
 * TRUTHOFF-01 (2026-12-21): re-pointed in place — One truth is off /home: its four ties (fourTiesOf), WORTH-01's lines
 * (oneTruthOf), its title (CHECKS_TITLE) and its days (checkDaysOf) are gone, and the balance sheets are read over the
 * cards' days alone; the tests of One truth left with it, each a dated line where it stood, and each test of the
 * statements that read it is re-pointed, with its dated note.
 * DASH-07 (2027-01-01): re-pointed in place — the route answers one cash flow more, every Trading book's, and /home draws one card of
 * statements (src/components/home/HomeReport.tsx) where it drew a section for each book: a section is drawn here by
 * StatementsSectionView itself, and the page where that card has words to say and no table.
 *
 *   S1 THE ROUTE · S2 THE LLC'S P&L · S3 YOUR P&L · S4 DRAWS · S5 CASH FLOW · S6 NO BOOKS DAY (ONE TRUTH until TRUTHOFF-01,
 *   2026-12-21) · S7 THE PAGE
 *
 * Made-up everything: the users, their books and their names, the chart's codes and names, the entries, the bank
 * accounts, the Time tab's rows, the days and the cents.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
Object.assign(globalThis, { React }); // the views' JSX reads React as a global under tsx (monthCards01.test.ts's way)
import { code, comments, functionBody } from '../sourceText';
import { signCookie, verifyCookie } from '../cookie-auth';
import * as statements from '../books/statements';
import * as statementsRead from '../books/statementsRead';
import { NO_CASH_ROW_ASKED_WORDS, NO_SPAN_BOOK_ASKED_WORDS, readCashFlowLines, readOwnAccountSpanRows } from '../books/statementsRead';
import * as bankTie from '../books/bankTie';
import * as budgetDays from '../budget/days';
import * as ledger from '../operations/ledger';
import { BOOK_WORDS, LEDGER_LOADING_WORDS, ONE_TIME_WORDS, PLANNED_WORD, type LedgerCoa, type LedgerPlanRow, type LedgerRow, type LedgerSheetRow } from '../operations/ledger';
import { BLANK } from '../table/words';
import { GROSS_MARGIN_WORDS } from '../home/monthCards';
import { NOTHING_IN_DATES_WORDS, type CompareRead } from '../home/compareCards';
import { homeDatesOf, type HomeSpan } from '../home/homeDates';
import * as statementCard from '../home/statementCard';
import { REPORT_TITLE } from '../home/homeReport';
import { ACCOUNT_HEAD_WORDS, STATEMENT_HEADS, TOTAL_WORD, statementFailedWords } from '../home/statementCard'; // DASH-01 (2026-12-27): and ACCOUNT_HEAD_WORDS — the head over the names, first in every statement's head row
// TRUTHOFF-01 (2026-12-21): CHECKS_TITLE, checkDaysOf, oneTruthOf and TruthLine were imported here and left with One truth.
import {
  BALANCE_SHEET_TITLE, PERSONAL_EYEBROW, balanceSheetDaysOf,
  type BalanceSheetBook, type BalanceSheetDays, type BalanceSheetRead,
} from '../home/balanceSheetCard';
import * as homeStatements from '../home/homeStatements';
// TRUTHOFF-01 (2026-12-21): fourTiesOf was imported here and left with One truth.
import {
  CASH_FLOW_TITLE, HomeStatementsError, NO_CASH_ROW_WORDS, PERSONAL_DRAWS_CODE, PERSONAL_FLOW_KEY, PNL_TITLE, TRADING_FLOW_KEY,
  booksOf, cashFlowOf, llcProfitAndLossOf, statementsSpanOf, yourProfitAndLossOf,
  type BookRef, type CashFlow, type CashFlowFigure, type CashFlowRow, type PnlRow, type ProfitAndLoss, type SpanStatementsRead,
} from '../home/homeStatements';
import { readStatements, statementsAnswerOf } from '@/components/home/statementReads';
import { balanceSheetAnswerOf } from '@/components/home/balanceSheetReads';
import { CashFlowCard, ProfitAndLossCard, type CardState } from '@/components/home/HomeStatementCard';
import { HomeStatementsView, StatementsSectionView, homeStatementsStateOf, type HomeStatementsState } from '@/components/home/HomeStatements';
import type { Read } from '@/components/workbench/operations/week/weekReads';

const ROUTE = 'src/app/api/statement/route.ts';
const SHEETS_ROUTE = 'src/app/api/balance-sheet/route.ts';
const READ_FILE = 'src/lib/books/statementsRead.ts';
const TIE = 'src/lib/books/bankTie.ts';
const READER = 'src/components/home/statementReads.ts';
const LEAF = 'src/lib/home/homeStatements.ts';
const CARD_LEAF = 'src/lib/home/statementCard.ts';
const HOST = 'src/components/home/HomeStatements.tsx';
const CARDS = 'src/components/home/HomeStatementCard.tsx';
const SHEET_VIEW = 'src/components/home/HomeBalanceSheets.tsx';
// TRUTHOFF-01 (2026-12-21): CHECKS_VIEW (src/components/home/HomeChecks.tsx) stood here; the file left with One truth.
const ANSWERS = 'src/components/answers/AnswersClient.tsx';
const LAW = 'scripts/assert-tool-registry.ts';
const count = (text: string, piece: string): number => text.split(piece).length - 1;
process.env.JWT_SECRET ??= 'statements02 made-up key'; // the cookie's key for this run, made up (auth01.test.ts's way)

/** The Dates bar: March and April 2033 — today the 20th of April, so the balance sheets' second day is today. */
const BAR: HomeSpan = { from: '2033-03-01', to: '2033-04-30' };
const TODAY = '2033-04-20';
/** The day before the bar's first day: the first column's books run through it. */
const FIRST_DAY = '2033-02-28';
/** The books' dates — the bar's first day through the balance sheets' second day — as the route is asked them. */
const SPAN = { from: BAR.from, through: TODAY } as const;

// ── Made-up users, books, chart rows, entries and bank accounts ──────────────

interface User { readonly id: string; readonly email: string }
interface Book { readonly id: string; readonly userId: string; readonly name: string; readonly entity_type: string }
interface Coa { readonly id: string; readonly userId: string; readonly entity_id: string; readonly code: string; readonly name: string; readonly account_type: string; readonly balance_type: string }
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

const OTTER: User = { id: 'user-otter', email: 'otter@made-up' };
const HERON: User = { id: 'user-heron', email: 'heron@made-up' };
/** A user with no book and no bank link. */
const MOTH: User = { id: 'user-moth', email: 'moth@made-up' };
const USERS: readonly User[] = [OTTER, HERON, MOTH];

/** The caller's books — a Business book, a Personal one, a Trading one — and another user's Business book; listed out of name order (the route asks for name order). */
const PINE: Book = { id: 'book-pine', userId: OTTER.id, name: 'Pine studio', entity_type: 'sole_prop' };
const OAK: Book = { id: 'book-oak', userId: OTTER.id, name: 'Oak home', entity_type: 'personal' };
const ELM: Book = { id: 'book-elm', userId: OTTER.id, name: 'Elm desk', entity_type: 'trading' };
const CEDAR: Book = { id: 'book-cedar', userId: HERON.id, name: 'Cedar yard', entity_type: 'sole_prop' };
const BOOKS: readonly Book[] = [PINE, CEDAR, OAK, ELM];
const refOf = (book: Book): BookRef => ({ id: book.id, name: book.name, type: book.entity_type });

const chartRow = (id: string, book: Book, saved: string, name: string, type: string, normal: string): Coa =>
  ({ id, userId: book.userId, entity_id: book.id, code: saved, name, account_type: type, balance_type: normal });
const P_CHECK = chartRow('coa-p-check', PINE, '1010', 'Pine checking', 'asset', 'D');
const P_CARD = chartRow('coa-p-card', PINE, '2010', 'Pine card', 'liability', 'C');
const P_CAPITAL = chartRow('coa-p-capital', PINE, '3010', 'Pine capital', 'equity', 'C');
/** The contra-equity draw account: its normal balance is debit. */
const P_DRAWS = chartRow('coa-p-draws', PINE, '3020', 'Pine draws', 'equity', 'D');
const P_COMM = chartRow('coa-p-comm', PINE, '4110', 'Ferry commissions', 'revenue', 'C');
const P_SUBS = chartRow('coa-p-subs', PINE, '4210', 'Lantern club', 'revenue', 'C');
const P_SERV = chartRow('coa-p-serv', PINE, '4310', 'Map consults', 'revenue', 'C');
const P_ODD = chartRow('coa-p-odd', PINE, '4900', 'Odd sales', 'revenue', 'C');
const P_COGS = chartRow('coa-p-cogs', PINE, '5010', 'Paper stock', 'expense', 'D');
const P_RENT = chartRow('coa-p-rent', PINE, '6010', 'Studio rent', 'expense', 'D');
const P_SOFT = chartRow('coa-p-soft', PINE, '7010', 'Studio software', 'expense', 'D');
const P_TRIP = chartRow('coa-p-trip', PINE, '9010', 'Field trips', 'expense', 'D');
const O_CHECK = chartRow('coa-o-check', OAK, '1010', 'Oak checking', 'asset', 'D');
const O_SAVE = chartRow('coa-o-save', OAK, '1020', 'Oak savings', 'asset', 'D');
const O_COINS = chartRow('coa-o-coins', OAK, '1030', 'Oak coins', 'asset', 'D');
const O_CARD = chartRow('coa-o-card', OAK, '2010', 'Oak card', 'liability', 'C');
const O_OPEN = chartRow('coa-o-open', OAK, '3010', 'Oak opening', 'equity', 'C');
const O_PAY = chartRow('coa-o-pay', OAK, '4010', 'Oak wages', 'revenue', 'C');
/** The Personal account the draws you receive are booked to. */
const O_DRAWS = chartRow('coa-o-draws', OAK, PERSONAL_DRAWS_CODE, 'Draws in', 'revenue', 'C');
const O_FEES = chartRow('coa-o-fees', OAK, '5010', 'Broker fees', 'expense', 'D');
const O_FOOD = chartRow('coa-o-food', OAK, '6010', 'Groceries', 'expense', 'D');
const O_FARE = chartRow('coa-o-fare', OAK, '7010', 'Fares', 'expense', 'D');
const O_GYM = chartRow('coa-o-gym', OAK, '8010', 'Gym', 'expense', 'D');
const O_HOTEL = chartRow('coa-o-hotel', OAK, '9010', 'Hotels', 'expense', 'D');
const E_CASH = chartRow('coa-e-cash', ELM, '1010', 'Elm cash', 'asset', 'D');
const E_CAPITAL = chartRow('coa-e-capital', ELM, '3010', 'Elm capital', 'equity', 'C');
const E_GAINS = chartRow('coa-e-gains', ELM, '4010', 'Elm gains', 'revenue', 'C');
const E_COSTS = chartRow('coa-e-costs', ELM, '5010', 'Elm costs', 'expense', 'D');
const C_CHECK = chartRow('coa-c-check', CEDAR, '1010', 'Cedar checking', 'asset', 'D');
const C_FARES = chartRow('coa-c-fares', CEDAR, '4110', 'Cedar fares', 'revenue', 'C');
/** A row of another user's on the caller's book and code — found first by any read that does not ask for the caller. */
const STRAY: Coa = { ...P_CHECK, id: 'coa-stray', userId: HERON.id, name: 'Stray checking' };
const CHART: readonly Coa[] = [
  STRAY, P_CHECK, P_CARD, P_CAPITAL, P_DRAWS, P_COMM, P_SUBS, P_SERV, P_ODD, P_COGS, P_RENT, P_SOFT, P_TRIP,
  O_CHECK, O_SAVE, O_COINS, O_CARD, O_OPEN, O_PAY, O_DRAWS, O_FEES, O_FOOD, O_FARE, O_GYM, O_HOTEL,
  E_CASH, E_CAPITAL, E_GAINS, E_COSTS, C_CHECK, C_FARES,
];

const debit = (on: Coa, cents: number): Posting => ({ account: on, side: 'D', cents });
const credit = (on: Coa, cents: number): Posting => ({ account: on, side: 'C', cents });
/** A live entry, made by hand. */
const entry = (id: string, user: User, book: Book, day: string, postings: readonly Posting[], over: Partial<Entry> = {}): Entry =>
  ({ id, userId: user.id, book: book.id, day, postings, reversal: false, reversedBy: null, source: 'manual', ...over });

const LEDGER: readonly Entry[] = [
  // Before the dates: the first column's books.
  entry('e-p-open', OTTER, PINE, '2033-02-01', [debit(P_CHECK, 500_000), credit(P_CAPITAL, 500_000)]),
  entry('e-o-open', OTTER, OAK, '2033-02-01', [debit(O_CHECK, 300_000), credit(O_OPEN, 300_000)]),
  entry('e-coins', OTTER, OAK, '2033-02-02', [debit(O_COINS, 1_000), credit(O_OPEN, 1_000)]),
  entry('e-e-open', OTTER, ELM, '2033-02-03', [debit(E_CASH, 200_000), credit(E_CAPITAL, 200_000)]),
  // March.
  entry('e-comm', OTTER, PINE, '2033-03-01', [debit(P_CHECK, 120_000), credit(P_COMM, 120_000)]), // the bar's first day: in
  entry('e-subs', OTTER, PINE, '2033-03-05', [debit(P_CHECK, 30_000), credit(P_SUBS, 30_000)]),
  entry('e-rent', OTTER, PINE, '2033-03-07', [debit(P_RENT, 80_000), credit(P_CHECK, 80_000)]),
  entry('e-cogs', OTTER, PINE, '2033-03-09', [debit(P_COGS, 10_000), credit(P_CARD, 10_000)]), // no cash: on the card
  entry('e-draw', OTTER, PINE, '2033-03-15', [debit(P_DRAWS, 40_000), credit(P_CHECK, 40_000)]),
  entry('e-draw-in', OTTER, OAK, '2033-03-15', [debit(O_CHECK, 40_000), credit(O_DRAWS, 40_000)]),
  entry('e-food', OTTER, OAK, '2033-03-20', [debit(O_FOOD, 12_000), credit(O_CHECK, 12_000)]),
  entry('e-gym', OTTER, OAK, '2033-03-21', [debit(O_GYM, 5_000), credit(O_CARD, 5_000)]),
  entry('e-gain', OTTER, ELM, '2033-03-22', [debit(E_CASH, 25_000), credit(E_GAINS, 25_000)]),
  entry('e-reversed', OTTER, PINE, '2033-03-25', [debit(P_CHECK, 77_000), credit(P_ODD, 77_000)], { reversedBy: 'e-reversal' }),
  entry('e-reversal', OTTER, PINE, '2033-03-28', [debit(P_ODD, 77_000), credit(P_CHECK, 77_000)], { reversal: true }),
  entry('e-close', OTTER, PINE, '2033-03-31', [debit(P_COMM, 120_000), credit(P_CAPITAL, 120_000)], { source: 'year_end_close' }), // a closing entry: out of the P&L and the equity lines
  // April, through today.
  entry('e-serv', OTTER, PINE, '2033-04-02', [debit(P_CHECK, 60_000), credit(P_SERV, 60_000)]),
  entry('e-cardpay', OTTER, PINE, '2033-04-04', [debit(P_CARD, 10_000), credit(P_CHECK, 10_000)]),
  entry('e-putin', OTTER, PINE, '2033-04-06', [debit(P_CHECK, 20_000), credit(P_CAPITAL, 20_000)]),
  entry('e-soft', OTTER, PINE, '2033-04-08', [debit(P_SOFT, 6_000), credit(P_CHECK, 6_000)]),
  entry('e-pay', OTTER, OAK, '2033-04-10', [debit(O_CHECK, 250_000), credit(O_PAY, 250_000)]),
  entry('e-save', OTTER, OAK, '2033-04-11', [debit(O_SAVE, 50_000), credit(O_CHECK, 50_000)]), // cash to cash: no money in or out
  entry('e-fare', OTTER, OAK, '2033-04-13', [debit(O_FARE, 7_000), credit(O_CHECK, 7_000)]),
  entry('e-hotel', OTTER, OAK, '2033-04-14', [debit(O_HOTEL, 30_000), credit(O_CARD, 30_000)]),
  entry('e-fees', OTTER, OAK, '2033-04-15', [debit(O_FEES, 1_500), credit(O_CHECK, 1_500)]),
  entry('e-ecost', OTTER, ELM, '2033-04-16', [debit(E_COSTS, 4_000), credit(E_CASH, 4_000)]),
  entry('e-late', OTTER, PINE, '2033-04-25', [debit(P_CHECK, 15_000), credit(P_COMM, 15_000)]), // after today: out
  // Another user's: their own book, and a line of theirs on the caller's account.
  entry('e-heron', HERON, CEDAR, '2033-03-10', [debit(C_CHECK, 900_000), credit(C_FARES, 900_000)]),
  entry('e-stray', HERON, CEDAR, '2033-03-12', [debit(P_CHECK, 44_000)]),
];
/** Oak's entry with a line on Pine's own expense account — Pine's by its account, whatever book the entry is in. */
const E_CROSS = entry('e-cross', OTTER, OAK, '2033-04-17', [debit(P_TRIP, 3_000), credit(O_CHECK, 3_000)]);
/** An entry that does not balance: the cash moves 50.00, its other line 40.00. */
const E_ODD = entry('e-odd', OTTER, PINE, '2033-04-09', [debit(P_CHECK, 5_000), credit(P_SERV, 4_000)]);
// TRUTHOFF-01 (2026-12-21): E_OAK_IN — money you put into your own book — and without (the ledger less the entries named) stood here, for the ties' words, and left with them.

const bankAccount = (id: string, name: string, mask: string | null, type: string, currentBalance: number | null, accountCode: string | null, entityType: string | null): BankAccount =>
  ({ id, name, mask, type, currentBalance, isoCurrencyCode: 'USD', accountCode, entityType });
const ITEMS: readonly Item[] = [
  { id: 'item-2', userId: OTTER.id, createdAt: '2033-01-09T10:00:00.000Z', retired_at: null, accounts: [
    bankAccount('acc-oak-save', 'Oak savings bank', '0204', 'depository', 500, '1020', 'personal'),
    bankAccount('acc-loose', 'Loose bank', '0203', 'depository', 1, null, 'personal'), // no code: tied to no row
    bankAccount('acc-elm', 'Elm broker', '0202', 'investment', 2210, '1010', 'trading'),
    bankAccount('acc-coins', 'Coin tin', '0201', 'investment', 10, '1030', 'personal'), // an asset, and no depository: no cash
  ] },
  { id: 'item-1', userId: OTTER.id, createdAt: '2033-01-05T10:00:00.000Z', retired_at: null, accounts: [
    bankAccount('acc-sales', 'Sales deposit', '0105', 'depository', 12, '4110', 'sole_prop'), // tied to a revenue row
    bankAccount('acc-pine', 'Pine bank', '0104', 'depository', 5940, '1010', 'sole_prop'),
    bankAccount('acc-odd', 'Odd deposit', '0103', 'depository', 0, '2010', 'sole_prop'), // a depository tied to a liability
    bankAccount('acc-oak-card', 'Oak card bank', '0102', 'credit', 350, '2010', 'personal'),
    bankAccount('acc-oak-bank', 'Oak bank', '0101', 'depository', 5195, '1010', 'personal'),
  ] },
  // Retired: never listed.
  { id: 'item-old', userId: OTTER.id, createdAt: '2032-12-01T10:00:00.000Z', retired_at: '2033-01-01T00:00:00.000Z', accounts: [
    bankAccount('acc-old', 'Old box', '0301', 'depository', 99, '1010', 'personal'),
  ] },
  { id: 'item-h', userId: HERON.id, createdAt: '2033-01-02T10:00:00.000Z', retired_at: null, accounts: [
    bankAccount('acc-cedar', 'Cedar bank', '0401', 'depository', 9000, '1010', 'sole_prop'),
  ] },
];

// ── The routes, run over stand-ins ───────────────────────────────────────────

interface Where { readonly sql: string; readonly values: readonly unknown[] }
/** What a read asked, clause by clause: whose entries, which books — the account's own or the entry's — which days, which cash rows. */
interface Asked {
  readonly clauses: readonly string[];
  readonly userId: unknown;
  readonly ownBooks: readonly unknown[] | null;
  readonly entryBooks: readonly unknown[] | null;
  readonly cashRows: readonly unknown[] | null;
  readonly from: unknown;
  readonly through: unknown;
  readonly keepEntry: (e: Entry) => boolean;
  readonly keepLine: (p: Posting) => boolean;
}

/** A WHERE's clauses: split on AND where no parenthesis is open — the cash flow's EXISTS holds an AND of its own. */
function clausesOf(sql: string): string[] {
  const clauses: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < sql.length; i += 1) {
    if (sql[i] === '(') depth += 1;
    else if (sql[i] === ')') depth -= 1;
    else if (depth === 0 && sql.startsWith(' AND ', i)) {
      clauses.push(sql.slice(start, i));
      start = i + 5;
      i += 4;
    }
  }
  clauses.push(sql.slice(start));
  return clauses;
}

/**
 * The WHERE a read handed over, as a rule over the made-up ledger: each clause read by its own text, each ? taking the
 * next value in order. coa.entity_id is the LINE's account's book; je.entity_id the ENTRY's. A clause this stand-in does
 * not know is a failure — nothing is kept or dropped by a guess.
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
  let cashRows: unknown[] | null = null;
  let from: unknown = null;
  let through: unknown = null;
  const entryRules: ((e: Entry) => boolean)[] = [];
  const lineRules: ((p: Posting) => boolean)[] = [];
  const clauses = clausesOf(where.sql);
  for (const clause of clauses) {
    if (clause === 'je."userId" = ?') { const id = take(); userId = id; entryRules.push((e) => e.userId === id); continue; }
    if (clause === 'je.is_reversal = false') { entryRules.push((e) => !e.reversal); continue; }
    if (clause === 'je.reversed_by_entry_id IS NULL') { entryRules.push((e) => e.reversedBy === null); continue; }
    const own = /^coa\.entity_id IN \((\?(?:,\?)*)\)$/.exec(clause);
    if (own !== null) { const books = own[1].split(',').map(() => take()); ownBooks = books; lineRules.push((p) => books.includes(p.account.entity_id)); continue; }
    const entries = /^je\.entity_id IN \((\?(?:,\?)*)\)$/.exec(clause);
    if (entries !== null) { const books = entries[1].split(',').map(() => take()); entryBooks = books; entryRules.push((e) => books.includes(e.book)); continue; }
    if (clause === 'je.date >= ?::date') { const day = String(take()); from = day; entryRules.push((e) => e.day >= day); continue; }
    if (clause === 'je.date <= ?::date') { const day = String(take()); through = day; entryRules.push((e) => e.day <= day); continue; }
    if (clause === "je.source_type <> 'year_end_close'") { entryRules.push((e) => e.source !== 'year_end_close'); continue; }
    const cash = /^EXISTS \(SELECT 1 FROM ledger_entries cash WHERE cash\.journal_entry_id = je\.id AND cash\.account_id IN \((\?::uuid(?:,\?::uuid)*)\)\)$/.exec(clause);
    if (cash !== null) { const ids = cash[1].split(',').map(() => take()); cashRows = ids; entryRules.push((e) => e.postings.some((p) => ids.includes(p.account.id))); continue; }
    assert.fail(`the stand-in knows no clause ${JSON.stringify(clause)}`);
  }
  assert.equal(taken, where.values.length, 'every value was asked for by a ?');
  return { clauses, userId, ownBooks, entryBooks, cashRows, from, through, keepEntry: (e) => entryRules.every((rule) => rule(e)), keepLine: (p) => lineRules.every((rule) => rule(p)) };
}

interface World {
  /** The cookie the request carries; null — none. */
  readonly cookie: string | null;
  /** The ledger the database holds. */
  readonly ledger: readonly Entry[];
  /** When set, the books' reads fail with it. */
  readonly lost: Error | null;
  /** Every read, in order: the cookie, then each query by its name. */
  readonly calls: string[];
  /** What each query was asked. */
  readonly asked: { readonly call: string; readonly where: unknown; readonly select?: unknown }[];
  /** The user every record handed back belongs to. */
  readonly owners: string[];
  /** Each fault the route answered through failClosedResponse. */
  readonly faults: unknown[];
}
const worldOf = (cookie: string | null, over: { readonly ledger?: readonly Entry[]; readonly lost?: Error } = {}): World =>
  ({ cookie, ledger: over.ledger ?? LEDGER, lost: over.lost ?? null, calls: [], asked: [], owners: [], faults: [] });

const byNameThenId = (a: { readonly name: string; readonly id: string }, b: { readonly name: string; readonly id: string }): number =>
  (a.name < b.name ? -1 : a.name > b.name ? 1 : a.id < b.id ? -1 : 1);
/** As the database reads a where: every key a column, every value that column's — a key not given is no filter. */
const matches = (record: object, where: Readonly<Record<string, unknown>>): boolean =>
  Object.entries(where).every(([key, value]) => (record as Record<string, unknown>)[key] === value);

/** A database that holds the made-up world — both routes' queries: it keeps what was asked of it and who owns each record it hands back. */
function prismaOf(world: World) {
  return {
    users: {
      findFirst: async ({ where }: { readonly where: { readonly email: string } }): Promise<User | null> => { // LOOKUP-EXACT-01 (2026-12-24): the stand-in finds the row whose email IS the address handed in (read as { equals, mode } and matched in any case until then)
        world.calls.push('users.findFirst');
        world.asked.push({ call: 'users.findFirst', where });
        const found = USERS.find((user) => user.email === where.email);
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
    chart_of_accounts: {
      findMany: async ({ where, select }: { readonly where: { readonly userId: string; readonly entity_id: { readonly in: readonly string[] } }; readonly select: unknown }) => {
        world.calls.push('chart_of_accounts.findMany');
        world.asked.push({ call: 'chart_of_accounts.findMany', where });
        assert.deepEqual(select, { id: true, entity_id: true, code: true, name: true, account_type: true, balance_type: true }, 'each row: its id, its book, its code, its name, its type, its normal balance'); // DASH-07 (2027-01-01): re-pointed — and its name and its type, for a Trading book's own cash row; neither was asked until then
        const found = CHART.filter((row) => row.userId === where.userId && where.entity_id.in.includes(row.entity_id));
        for (const row of found) world.owners.push(row.userId);
        return found.map((row) => ({ id: row.id, entity_id: row.entity_id, code: row.code, name: row.name, account_type: row.account_type, balance_type: row.balance_type }));
      },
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
    plaid_items: {
      findMany: async ({ where, orderBy, select }: { readonly where: Readonly<Record<string, unknown>>; readonly orderBy: unknown; readonly select: { readonly accounts: { readonly orderBy: unknown; readonly select: Readonly<Record<string, boolean>> } } }) => {
        world.calls.push('plaid_items.findMany');
        world.asked.push({ call: 'plaid_items.findMany', where, select });
        assert.deepEqual(orderBy, [{ createdAt: 'asc' }, { id: 'asc' }], 'the links by when they were made, then id');
        assert.deepEqual(select.accounts.orderBy, [{ name: 'asc' }, { id: 'asc' }], 'each link’s accounts by name, then id');
        const keys = Object.keys(select.accounts.select);
        const found = ITEMS.filter((item) => matches(item, where)).sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : a.id < b.id ? -1 : 1));
        for (const item of found) world.owners.push(item.userId);
        return found.map((item) => ({ accounts: [...item.accounts].sort(byNameThenId).map((a) => Object.fromEntries(keys.map((key) => [key, (a as unknown as Record<string, unknown>)[key]]))) }));
      },
    },
    $queryRaw: (strings: TemplateStringsArray, ...holes: unknown[]): Promise<unknown> => {
      const text = strings.join('?');
      const cash = text.includes("to_char(je.date, 'YYYY-MM') AS month");
      const call = cash ? '$queryRaw:cash' : '$queryRaw:rows';
      world.calls.push(call);
      assert.equal(holes.length, 1, 'the query text has one hole — its WHERE');
      assert.ok(text.includes('JOIN chart_of_accounts coa ON le.account_id = coa.id'), 'each line on its account');
      if (cash) assert.ok(text.includes("GROUP BY to_char(je.date, 'YYYY-MM'), coa.id, coa.entity_id, coa.code, coa.name, coa.account_type, coa.balance_type"), 'the cash flow’s text: by month and chart row');
      else assert.ok(text.includes('GROUP BY coa.id, coa.code, coa.name, coa.account_type'), 'the summed rows’ text: by account');
      const asked = askedOf(holes[0] as Where);
      world.asked.push({ call, where: asked });
      if (world.lost !== null) return Promise.reject(world.lost);
      const sums = new Map<string, { readonly month: string; readonly account: Coa; debits: number; credits: number }>();
      for (const e of world.ledger) {
        if (!asked.keepEntry(e)) continue;
        for (const p of e.postings) {
          if (!asked.keepLine(p)) continue;
          world.owners.push(e.userId, p.account.userId);
          const month = cash ? e.day.slice(0, 7) : '';
          const key = `${month} ${p.account.id}`;
          const known = sums.get(key);
          const sum = known === undefined ? { month, account: p.account, debits: 0, credits: 0 } : known;
          sums.set(key, sum);
          if (p.side === 'D') sum.debits += p.cents;
          else sum.credits += p.cents;
        }
      }
      const order = (a: { readonly month: string; readonly account: Coa }, b: { readonly month: string; readonly account: Coa }): number =>
        (a.month < b.month ? -1 : a.month > b.month ? 1 : a.account.code < b.account.code ? -1 : a.account.code > b.account.code ? 1 : byNameThenId(a.account, b.account));
      const sorted = [...sums.values()].sort(order);
      return Promise.resolve(cash
        ? sorted.map((s) => ({ month: s.month, row_id: s.account.id, book_id: s.account.entity_id, code: s.account.code, name: s.account.name, type: s.account.account_type, normal: s.account.balance_type, debits: String(s.debits), credits: String(s.credits) }))
        : sorted.map((s) => ({ code: s.account.code, name: s.account.name, type: s.account.account_type, debits: String(s.debits), credits: String(s.credits) })));
    },
  };
}

interface Answer { readonly status: number; readonly body: Record<string, unknown> }
/** The span route's nine imports: the gate's own helper, the one tie, the statements and their read, the cash flows' key and the Time tab's span rule — no Plaid client among them. */
const STATEMENT_IMPORTS = ['next/server', '@/lib/http/failClosedResponse', '@/lib/prisma', '@/lib/cookie-auth', '@/lib/books/bankTie', '@/lib/books/statements', '@/lib/books/statementsRead', '@/lib/home/homeStatements', '@/lib/operations/ledger'];
/** The balance sheets' route's eight — run here for the reads the page draws its balance sheets from (and One truth, until TRUTHOFF-01, 2026-12-21). */
const SHEETS_IMPORTS = ['next/server', '@/lib/http/failClosedResponse', '@/lib/prisma', '@/lib/cookie-auth', '@/lib/books/bankTie', '@/lib/books/statements', '@/lib/books/statementsRead', '@/lib/budget/days'];
const REAL: Readonly<Record<string, unknown>> = {
  '@/lib/books/bankTie': bankTie, '@/lib/books/statements': statements, '@/lib/books/statementsRead': statementsRead,
  '@/lib/home/homeStatements': homeStatements, '@/lib/operations/ledger': ledger, '@/lib/budget/days': budgetDays,
};
const compiled = new Map<string, string>();

/** A route's own code, compiled and run over stand-ins: its imports handed in — the books' reads, the statements, the tie and the rules the real ones. */
function routeOf(file: string, imports: readonly string[], world: World): { readonly GET: (request: unknown) => Promise<Answer> } {
  const prisma = prismaOf(world);
  const hand = (name: string): unknown => {
    if (!imports.includes(name)) throw new Error(`statements02: ${file} imports ${name} — not one of the ${imports.length} it is handed`);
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
      default: return REAL[name] ?? assert.fail(`no module for ${name}`);
    }
  };
  let js = compiled.get(file);
  if (js === undefined) {
    js = ts.transpileModule(code(file), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
    compiled.set(file, js);
  }
  const exported: Record<string, unknown> = {};
  new Function('require', 'exports', js)(hand, exported);
  assert.deepEqual(Object.keys(exported).filter((key) => key !== '__esModule'), ['GET'], `${file} exports GET alone`);
  return exported as { GET: (request: unknown) => Promise<Answer> };
}

/** One request of the span route: its query, read through request.nextUrl.searchParams. */
const askSpan = (world: World, query: Readonly<Record<string, string>>): Promise<Answer> =>
  routeOf(ROUTE, STATEMENT_IMPORTS, world).GET({ nextUrl: { searchParams: new URLSearchParams(query) } });
/** One request of the balance sheets' route: ?day= once for each day. */
const askSheets = (world: World, days: readonly string[]): Promise<Answer> =>
  routeOf(SHEETS_ROUTE, SHEETS_IMPORTS, world).GET({ nextUrl: { searchParams: new URLSearchParams(days.map((day): [string, string] => ['day', day])) } });

/** The span read's clauses, word for word — the standing filters, the account's own book, the span, the closing entry out. */
const SPAN_CLAUSES = ['je."userId" = ?', 'je.is_reversal = false', 'je.reversed_by_entry_id IS NULL', 'coa.entity_id IN (?)', 'je.date >= ?::date', 'je.date <= ?::date', "je.source_type <> 'year_end_close'"];
/** The cash flow's clauses: the standing filters, the span, the entries that touched one of the cash rows. */
const cashClauses = (rows: number): string[] => ['je."userId" = ?', 'je.is_reversal = false', 'je.reversed_by_entry_id IS NULL', 'je.date >= ?::date', 'je.date <= ?::date',
  `EXISTS (SELECT 1 FROM ledger_entries cash WHERE cash.journal_entry_id = je.id AND cash.account_id IN (${Array<string>(rows).fill('?::uuid').join(',')}))`];

/** Every query the span route made named the caller, and every record handed back is the caller's: each book read once over its own accounts, in name order. */
function allByTheCaller(world: World, user: User, span: { readonly from: string; readonly through: string }): void {
  const books = BOOKS.filter((book) => book.userId === user.id).sort(byNameThenId).map((book) => book.id);
  const rows = CHART.filter((row) => row.userId === user.id).map((row) => row.id);
  const read: unknown[] = [];
  for (const { call, where, select } of world.asked) {
    if (call === 'users.findFirst') assert.deepEqual(where, { email: user.email }, 'the users row, by the verified email'); // LOOKUP-EXACT-01 (2026-12-24): re-pointed — the user is found by equality on its address (a case-insensitive equals on it until then)
    else if (call === 'entities.findMany') assert.deepEqual(where, { userId: user.id }, 'the books, by the caller’s id');
    else if (call === 'chart_of_accounts.findMany') assert.deepEqual(where, { userId: user.id, entity_id: { in: books } }, 'their chart rows, by the caller’s id and those books');
    else if (call === 'chart_of_accounts.findFirst') {
      const asked = where as Readonly<Record<string, unknown>>;
      assert.equal(asked.userId, user.id, 'the tied row, by the caller’s id');
      assert.ok(books.includes(String(asked.entity_id)), 'in one of the caller’s books');
    } else if (call === 'plaid_items.findMany') {
      assert.deepEqual(where, { userId: user.id, retired_at: null }, 'the links, by the caller’s id, not retired');
      assert.deepEqual(select, { accounts: { orderBy: [{ name: 'asc' }, { id: 'asc' }], select: { name: true, type: true, accountCode: true, entityType: true } } }, 'each account: its name, its type, and the two fields of the tie — no balance');
    } else if (call === '$queryRaw:rows') {
      const asked = where as Asked;
      assert.deepEqual(asked.clauses, SPAN_CLAUSES);
      assert.equal(asked.userId, user.id, 'a book’s lines, by the caller’s id');
      assert.equal(asked.entryBooks, null, 'never by the entry’s book');
      assert.ok(asked.ownBooks !== null && asked.ownBooks.length === 1, 'one book a read');
      read.push(asked.ownBooks[0]);
      assert.deepEqual([asked.from, asked.through], [span.from, span.through], 'over the span asked');
    } else if (call === '$queryRaw:cash') {
      const asked = where as Asked;
      assert.ok(asked.cashRows !== null && asked.cashRows.length > 0 && asked.cashRows.every((id) => rows.includes(String(id))), 'cash rows of the caller’s');
      assert.deepEqual(asked.clauses, cashClauses(asked.cashRows.length));
      assert.equal(asked.userId, user.id, 'the cash flow’s lines, by the caller’s id');
      assert.deepEqual([asked.from, asked.through], [span.from, span.through], 'over the span asked');
    } else assert.fail(`a query the run does not know: ${call}`);
  }
  assert.deepEqual(read, books, 'each of the caller’s books read once, in name order — and no other');
  assert.deepEqual([...new Set(world.owners)], [user.id], 'every record read is the caller’s');
}

// ── What the span route answers over the made-up world ──────────────────────

const answerLine = (saved: string, name: string, cents: number) => ({ code: saved, name, cents });
const equityLine = (saved: string, name: string, normal: string, cents: number) => ({ code: saved, name, normal, cents });
const cashRowOf = (on: Coa) => ({ book_id: on.entity_id, code: on.code, name: on.name });
const cashLine = (on: Coa, debits: number, credits: number) =>
  ({ book_id: on.entity_id, code: on.code, name: on.name, type: on.account_type, normal: on.balance_type, debits_cents: debits, credits_cents: credits });
const ELM_SPAN = { id: ELM.id, name: ELM.name, type: 'trading', revenue: [answerLine('4010', 'Elm gains', 25_000)], expenses: [answerLine('5010', 'Elm costs', 4_000)], equity: [], unclassified: [] };
const OAK_SPAN = {
  id: OAK.id, name: OAK.name, type: 'personal',
  revenue: [answerLine('4010', 'Oak wages', 250_000), answerLine('4700', 'Draws in', 40_000)],
  expenses: [answerLine('5010', 'Broker fees', 1_500), answerLine('6010', 'Groceries', 12_000), answerLine('7010', 'Fares', 7_000), answerLine('8010', 'Gym', 5_000), answerLine('9010', 'Hotels', 30_000)],
  equity: [], unclassified: [],
};
/** Pine over the span: its closing entry out — Ferry commissions whole, the capital only what was put in; the reversed sale and its reversal out; the sale after today out. */
const PINE_SPAN = {
  id: PINE.id, name: PINE.name, type: 'sole_prop',
  revenue: [answerLine('4110', 'Ferry commissions', 120_000), answerLine('4210', 'Lantern club', 30_000), answerLine('4310', 'Map consults', 60_000)],
  expenses: [answerLine('5010', 'Paper stock', 10_000), answerLine('6010', 'Studio rent', 80_000), answerLine('7010', 'Studio software', 6_000)],
  equity: [equityLine('3010', 'Pine capital', 'C', 20_000), equityLine('3020', 'Pine draws', 'D', -40_000)],
  unclassified: [],
};
const PINE_FLOW = {
  key: PINE.id,
  rows: [cashRowOf(P_CHECK)],
  months: [
    { month: '2033-03', cash_debits_cents: 150_000, cash_credits_cents: 120_000, lines: [cashLine(P_DRAWS, 40_000, 0), cashLine(P_COMM, 0, 120_000), cashLine(P_SUBS, 0, 30_000), cashLine(P_RENT, 80_000, 0)] },
    { month: '2033-04', cash_debits_cents: 80_000, cash_credits_cents: 16_000, lines: [cashLine(P_CARD, 10_000, 0), cashLine(P_CAPITAL, 0, 20_000), cashLine(P_SERV, 0, 60_000), cashLine(P_SOFT, 6_000, 0)] },
  ],
};
/** Every Personal book's cash flow: Oak checking and Oak savings — the savings move is cash to cash, no line of money. */
const PERSONAL_FLOW = {
  key: PERSONAL_FLOW_KEY,
  rows: [cashRowOf(O_CHECK), cashRowOf(O_SAVE)],
  months: [
    { month: '2033-03', cash_debits_cents: 40_000, cash_credits_cents: 12_000, lines: [cashLine(O_DRAWS, 0, 40_000), cashLine(O_FOOD, 12_000, 0)] },
    { month: '2033-04', cash_debits_cents: 300_000, cash_credits_cents: 58_500, lines: [cashLine(O_PAY, 0, 250_000), cashLine(O_FEES, 1_500, 0), cashLine(O_FARE, 7_000, 0)] },
  ],
};
/** DASH-07 (2027-01-01): every Trading book's cash flow: Elm's own cash account, by its code — the bank account tied to it is an investment one, which makes no cash row. */
const TRADING_FLOW = {
  key: TRADING_FLOW_KEY,
  rows: [cashRowOf(E_CASH)],
  months: [
    { month: '2033-03', cash_debits_cents: 25_000, cash_credits_cents: 0, lines: [cashLine(E_GAINS, 0, 25_000)] },
    { month: '2033-04', cash_debits_cents: 0, cash_credits_cents: 4_000, lines: [cashLine(E_COSTS, 4_000, 0)] },
  ],
};
const OTTER_ANSWER = { from: SPAN.from, through: SPAN.through, books: [ELM_SPAN, OAK_SPAN, PINE_SPAN], cash_flows: [PINE_FLOW, PERSONAL_FLOW, TRADING_FLOW] }; // DASH-07 (2027-01-01): re-pointed — and the Trading books' cash flow, last; two until then

// ── The page's three reads, from the routes, checked by their readers ────────

const AT = '2033-03-06T09:00:00.000Z';
const coa = (accountString: string, name: string | null): LedgerCoa => ({ account: accountString, name });
/** A plan line of the Time sheet with no record: a Business row unless said, its budget the cents given. */
const plan = (name: string, on: LedgerCoa, cents: number | null, over: Partial<LedgerPlanRow> = {}): LedgerPlanRow => ({
  id: null, key: `routine_line:${name}:${AT}`, address: { kind: 'routine_line', id: name, instant: AT }, match: null,
  day: '2033-03-06', time: '09:00', place: null, book: BOOK_WORDS.sole_prop, location: null, segments: null, coa: on,
  vendor: null, instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: name, rating: null, note: null, plannedItems: null, itemsAt: null, notes: null, what: null,
  cents, outcome: null, actualCents: null, varianceCents: null, plannedMinutes: null, loggedMinutes: null,
  endDay: '2033-03-06', recurring: ONE_TIME_WORDS, frequency: null, covers: null, allDay: false, went: PLANNED_WORD, ...over,
});
/** A recorded row of the Time sheet: its budget and its own actual the cents given; a record no line matched holds no book and no account. */
const record = (name: string, on: LedgerCoa | null, cents: number | null, actualCents: number | null, over: Partial<LedgerRow> = {}): LedgerRow => ({
  id: `record-${name}`, key: `routine_line:${name}:${AT}`, address: { kind: 'routine_line', id: name, instant: AT }, match: null,
  day: '2033-03-06', time: '09:00', place: null, book: BOOK_WORDS.sole_prop, location: null, segments: null, coa: on,
  vendor: null, instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: name, rating: null, note: null, notes: null, what: null,
  cents, budgetState: 'matched', outcome: 'done', actualCents, varianceCents: null, plannedMinutes: null, loggedMinutes: null,
  endDay: '2033-03-06', recurring: ONE_TIME_WORDS, frequency: null, covers: null, ...over,
});
/** The Time tab's Business rows: budgets on six accounts — none on Map consults or Studio software — and a record whose own actual is the Time tab's. */
const BUSINESS_TIME: readonly LedgerSheetRow[] = [
  plan('ferry-plan', coa('B-4110', 'Ferry commissions'), 100_000),
  plan('club-plan', coa('B-4210', 'Lantern club'), 40_000),
  plan('odd-plan', coa('B-4900', 'Odd sales'), 5_000),
  plan('paper-plan', coa('B-5010', 'Paper stock'), 12_000),
  plan('rent-plan', coa('B-6010', 'Studio rent'), 80_000),
  record('rent-went', coa('B-6010', 'Studio rent'), null, 99_999), // the Time tab's own actual — never the P&L's: Actual is the books'
  plan('trip-plan', coa('B-9010', 'Field trips'), 15_000),
];
/** Your rows: Personal and Trading — none on Oak wages, Broker fees or Fares — and a record no line matched. */
const YOUR_TIME: readonly LedgerSheetRow[] = [
  plan('draws-plan', coa('P-4700', 'Draws in'), 50_000, { book: BOOK_WORDS.personal }),
  plan('food-plan', coa('P-6010', 'Groceries'), 20_000, { book: BOOK_WORDS.personal }),
  plan('gym-plan', coa('P-8010', 'Gym'), 5_000, { book: BOOK_WORDS.personal }),
  plan('hotel-plan', coa('P-9010', 'Hotels'), 25_000, { book: BOOK_WORDS.personal }),
  plan('gains-plan', coa('T-4010', 'Elm gains'), 30_000, { book: BOOK_WORDS.trading }),
  plan('costs-plan', coa('T-5010', 'Elm costs'), 2_000, { book: BOOK_WORDS.trading }),
  record('loose', null, null, 55_500, { book: null }),
];
const TIME: readonly LedgerSheetRow[] = [...BUSINESS_TIME, ...YOUR_TIME];
const timeFor = (span: HomeSpan, sheet: readonly LedgerSheetRow[] = TIME): CompareRead => ({ from: span.from, to: span.to, sheet });

interface Reads {
  readonly bar: HomeSpan;
  readonly today: string;
  readonly days: BalanceSheetDays;
  readonly books: readonly BookRef[];
  readonly sheets: BalanceSheetRead;
  /** The span statements; null when the dates hold no books day (not asked). */
  readonly span: SpanStatementsRead | null;
}

/** The page's books reads over a ledger, as the page asks them: the balance sheets over the two days (TRUTHOFF-01, 2026-12-21: re-pointed — and today, for One truth, until then), the span statements over the books' dates — each route run, each answer checked by its own reader. */
async function readsOver(ledgerOf: readonly Entry[] = LEDGER, bar: HomeSpan = BAR, today: string = TODAY): Promise<Reads> {
  const cookie = signCookie(OTTER.email);
  const days = balanceSheetDaysOf(bar, today);
  const sheetsAnswer = await askSheets(worldOf(cookie, { ledger: ledgerOf }), days.asked);
  assert.equal(sheetsAnswer.status, 200, JSON.stringify(sheetsAnswer.body));
  const sheets = balanceSheetAnswerOf({ ok: true, value: sheetsAnswer.body }, days.asked);
  if (!sheets.ok) return assert.fail(sheets.words);
  const asked = statementsSpanOf(bar, days);
  let span: SpanStatementsRead | null = null;
  if (asked !== null) {
    const answer = await askSpan(worldOf(cookie, { ledger: ledgerOf }), { from: asked.from, through: asked.through });
    assert.equal(answer.status, 200, JSON.stringify(answer.body));
    const read = statementsAnswerOf({ ok: true, value: answer.body }, asked.from, asked.through);
    if (!read.ok) return assert.fail(read.words);
    span = read.value;
  }
  return { bar, today, days, books: booksOf(sheets.value), sheets: sheets.value, span };
}
const MAIN = readsOver();
const spanOf = (r: Reads): SpanStatementsRead => r.span ?? assert.fail('a span read');

/** A read with each book's span lines changed. */
const withSpanBook = (r: Reads, id: string, change: (book: SpanStatementsRead['books'][number]) => SpanStatementsRead['books'][number]): Reads =>
  ({ ...r, span: { ...spanOf(r), books: spanOf(r).books.map((b) => (b.id === id ? change(b) : b)) } });
/** A second Business book with nothing on it, held by every read. */
const BIRCH: BookRef = { id: 'book-birch', name: 'Birch lab', type: 'sole_prop' };
function withBirch(r: Reads): Reads {
  const empty: BalanceSheetBook = { id: BIRCH.id, name: BIRCH.name, type: BIRCH.type, assets: [], liabilities: [], equity: [], total_assets_cents: 0, total_liabilities_cents: 0, total_equity_cents: 0, difference_cents: 0 };
  const span = spanOf(r);
  return {
    ...r,
    books: [BIRCH, ...r.books],
    sheets: { ...r.sheets, days: r.sheets.days.map((d) => ({ ...d, books: [empty, ...d.books] })) },
    span: { ...span, books: [{ id: BIRCH.id, name: BIRCH.name, type: BIRCH.type, revenue: [], expenses: [], equity: [], unclassified: [] }, ...span.books], cash_flows: [{ key: BIRCH.id, rows: [], months: [] }, ...span.cash_flows] },
  };
}
/** The reads with no Business book: Pine out of every one, and its bank accounts with it. */
function withoutPine(r: Reads): Reads {
  const span = spanOf(r);
  return {
    ...r,
    books: r.books.filter((b) => b.id !== PINE.id),
    sheets: { days: r.sheets.days.map((d) => ({ ...d, books: d.books.filter((b) => b.id !== PINE.id) })), bank: r.sheets.bank.filter((a) => 'refused' in a.tie || a.tie.book_id !== PINE.id) },
    span: { ...span, books: span.books.filter((b) => b.id !== PINE.id), cash_flows: span.cash_flows.filter((f) => f.key !== PINE.id) },
  };
}

/** What the page's state comes to over the reads — the Time tab's read the given rows over the bar, unless said. */
function stateOf(r: Reads, over: { readonly time?: Read<CompareRead> | null; readonly span?: Read<SpanStatementsRead> | null; readonly sheets?: Read<BalanceSheetRead> | null } = {}): HomeStatementsState {
  return homeStatementsStateOf({
    dates: homeDatesOf({ from: r.bar.from, to: r.bar.to }, r.today),
    today: r.today,
    time: over.time !== undefined ? over.time : { ok: true, value: timeFor(r.bar) },
    span: over.span !== undefined ? over.span : r.span === null ? null : { ok: true, value: r.span },
    sheets: over.sheets !== undefined ? over.sheets : { ok: true, value: r.sheets },
  });
}
const sectionsOf = (state: HomeStatementsState) => (state.kind === 'ok' ? state.sections : assert.fail(`the statements are ${state.kind}`));
const okCard = <T>(card: CardState<T>): T => (card.kind === 'ok' ? card.value : assert.fail(`the card is ${card.kind}${card.kind === 'failed' ? `: ${card.words.join(' / ')}` : ''}`));

// ── Words, and the views drawn ───────────────────────────────────────────────

const unescape = (html: string): string => html.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const rowWords = (row: PnlRow, whole: boolean): string => `${whole ? '= ' : ''}${row.name}${row.opens.length > 0 ? ' ›' : ''} · ${row.budget.text} · ${row.actual.text} · ${row.versus.text}`;
/** A P&L as words: a heading '# name'; a row its name (› when it opens), Budget · Actual · vs Budget; a total or the bottom line marked =. */
const pnlWordsOf = (pnl: ProfitAndLoss): string[] => pnl.items.map((item) => (item.kind === 'label' ? `# ${item.name}` : rowWords(item.row, item.kind === 'total')));
const rowOf = (pnl: ProfitAndLoss, name: string): PnlRow => pnl.items.flatMap((item) => (item.kind === 'label' ? [] : [item.row])).find((row) => row.name === name) ?? assert.fail(`a row ${name}`);
const opensOf = (pnl: ProfitAndLoss, name: string): string[] => rowOf(pnl, name).opens.map((row) => rowWords(row, false));
const PNL_STYLE = 'grid-template-columns:minmax(0, 1fr) 96px 96px 96px';
const drawnPnlHtml = (state: CardState<ProfitAndLoss>): string => unescape(renderToStaticMarkup(createElement(ProfitAndLossCard, { state })));
/** A P&L as the view draws it, in pnlWordsOf's form — each figure named by its column, each row its own name. DASH-01 (2026-12-27): re-pointed — the statement is a pane of its book's one card (no box and no h3 of its own: its title is its button's), its head row opens on the head over the names and its third money head wears its own class; a variance may wear its sign. The port's card stacked, an h3 holding PNL_TITLE and three heads until then. */
function drawnPnlOf(html: string): string[] {
  assert.ok(html.startsWith(`<div class="ts-live-dash__pane" data-statement-card="pnl" data-card-state="ok"><div class="ts-live-ledger__row ts-live-ledger__row--head" style="${PNL_STYLE}" aria-hidden="true"><p class="ts-live-ledger__col ts-live-ledger__col--name">${ACCOUNT_HEAD_WORDS}</p><p class="ts-live-ledger__col ts-live-ledger__col--budget">${STATEMENT_HEADS.budget}</p><p class="ts-live-ledger__col">${STATEMENT_HEADS.actual}</p><p class="ts-live-ledger__col ts-live-ledger__col--versus">${STATEMENT_HEADS.versus}</p></div>`), html.slice(0, 400));
  const pattern = new RegExp([
    '<p class="ts-post-card__label ts-live-ledger__label(?: ts-live-ledger__label--first)?" data-pnl-label="([^"]*)">([^<]*)</p>',
    '|<div class="ts-live-ledger__row( ts-live-ledger__row--whole)?" style="([^"]*)" data-pnl-row="([^"]*)">',
    '(?:<p class="ts-live-ledger__type(?: pl-4)?">([^<]*)</p>|<button type="button" class="ts-live-ledger__type text-left" aria-expanded="(?:true|false)" data-row-opens="(?:open|closed)">([^<]*) <span aria-hidden="true" class="inline-block(?: rotate-90)?">›</span></button>)',
    '<p class="ts-live-ledger__amount ts-live-ledger__amount--budget(?: ts-live-ledger__amount--none)?" aria-label="([^"]*)">([^<]*)</p>',
    '<p class="ts-live-ledger__amount ts-live-ledger__amount--actual(?: ts-live-ledger__amount--none)?" aria-label="([^"]*)">([^<]*)</p>',
    '<p class="ts-live-ledger__amount(?: ts-live-ledger__amount--(?:up|down))?(?: ts-live-ledger__amount--none)?" aria-label="([^"]*)">([^<]*)</p></div>', // DASH-01 (2026-12-27): re-pointed — a variance may wear its sign's class, up or down (dash01.test.ts K5 holds which); the bare class, or the blank's, until then
  ].join(''), 'g');
  return [...html.matchAll(pattern)].map((m) => {
    if (m[1] !== undefined) { assert.equal(m[1], m[2], 'a heading named by its name'); return `# ${m[2]}`; }
    const name = m[6] ?? m[7];
    assert.equal(m[4], PNL_STYLE, 'three money columns');
    assert.equal(m[5], name, 'the row named by its name');
    assert.equal(m[8], `${STATEMENT_HEADS.budget} ${m[9]}`);
    assert.equal(m[10], `${STATEMENT_HEADS.actual} ${m[11]}`);
    assert.equal(m[12], `${STATEMENT_HEADS.versus} ${m[13]}`);
    return `${m[3] === undefined ? '' : '= '}${name}${m[7] === undefined ? '' : ' ›'} · ${m[9]} · ${m[11]} · ${m[13]}`;
  });
}

const figureWords = (f: CashFlowFigure): string => (f.tone === null ? f.text : `${f.text} ${f.tone}`);
const flowRowWords = (row: CashFlowRow): string => `${row.whole ? '= ' : ''}${row.name}${row.opens.length > 0 ? ' ›' : ''} · ${row.figures.map(figureWords).join(' · ')}`;
/** A cash flow as words: its heads; each row its name (› when it opens) and its figures — in or out after a figure of money that moved; the end marked =. */
const flowWordsOf = (flow: CashFlow): { heads: string[]; rows: string[]; nothing: string | null } => ({ heads: [...flow.heads], rows: flow.rows.map(flowRowWords), nothing: flow.nothing });
const flowOpensOf = (flow: CashFlow, name: string): string[] => (flow.rows.find((row) => row.name === name) ?? assert.fail(`a row ${name}`)).opens.map(flowRowWords);
const drawnFlowHtml = (state: CardState<CashFlow>): string => unescape(renderToStaticMarkup(createElement(CashFlowCard, { state })));
/** A cash flow as the view draws it, in flowWordsOf's form — each figure named by its head, its ink its tone. DASH-01 (2026-12-27): re-pointed — the statement is a pane of its book's one card (no box and no h3 of its own); with nothing to draw it is the words' pane, its words alone; else its scroll box holds ONE sheet, the columns set once on it, whose head row opens on the head over the names — and no row holds a style. The port's card stacked under an h3 holding CASH_FLOW_TITLE, a least width, and the columns typed on every row until then. */
function drawnFlowOf(html: string): { heads: string[]; rows: string[]; nothing: string | null } {
  const nothing = /<p class="ts-post-card__text" data-cash-flow-nothing="true">([^<]*)<\/p><\/div>$/.exec(html);
  assert.ok(html.startsWith(`<div class="ts-live-dash__pane${nothing === null ? '' : ' ts-live-dash__pane--words'}" data-statement-card="cash-flow" data-card-state="ok">${nothing === null ? '<div class="ts-live-dash__scroll" data-cash-flow-scroll="true">' : '<p class="ts-post-card__text" data-cash-flow-nothing="true">'}`) && !html.includes('<h3'), html.slice(0, 300));
  if (nothing !== null) {
    assert.doesNotMatch(html, /data-cash-flow-row|ts-live-ledger__col/, 'its words, and nothing else');
    return { heads: [], rows: [], nothing: nothing[1] };
  }
  const heads = [...html.matchAll(/<p class="ts-live-ledger__col" style="grid-column:(\d+)">([^<]*)<\/p>/g)].map((m, i) => { assert.equal(Number(m[1]), i + 2, 'each head over its column'); return m[2]; });
  const columns = `grid-template-columns:minmax(160px, 1fr) repeat(${heads.length}, minmax(max-content, 1fr))`; // DASH-01 (2026-12-27): re-pointed — the name at least 160px, a month never narrower than the widest figure it holds; minmax(140px, 1fr) repeat(n, 96px) until then
  assert.ok(html.includes(`<div class="ts-live-dash__scroll" data-cash-flow-scroll="true"><div class="ts-live-dash__sheet" style="${columns}" data-cash-flow-sheet="${heads.length}"><div class="ts-live-ledger__row ts-live-ledger__row--head" aria-hidden="true"><p class="ts-live-ledger__col ts-live-ledger__col--name">${ACCOUNT_HEAD_WORDS}</p>`) && count(html, columns) === 1, 'its months scroll sideways inside the card'); // DASH-01 (2026-12-27): re-pointed — the scroll box, then one sheet holding the columns, once, and the head row with no style of its own; a least width of 140 + 110 a head, and the columns on the head row, until then
  const rows = [...html.matchAll(/<div class="ts-live-ledger__row( ts-live-ledger__row--whole)?"(?: style="([^"]*)")? data-cash-flow-row="([^"]*)">(?:<p class="ts-live-ledger__type(?: pl-4)?">([^<]*)<\/p>|<button type="button" class="ts-live-ledger__type text-left" aria-expanded="(?:true|false)" data-row-opens="(?:open|closed)">([^<]*) <span aria-hidden="true" class="inline-block(?: rotate-90)?">›<\/span><\/button>)((?:<p class="[^"]*" aria-label="[^"]*" data-cash-tone="[^"]*">[^<]*<\/p>)*)<\/div>/g)].map((m) => {
    const name = m[4] ?? m[5];
    assert.equal(m[2], undefined, 'a column for each head — the sheet’s: no row holds a style'); // DASH-01 (2026-12-27): re-pointed — a row is its sheet's subgrid; assert.equal(m[2], columns), the columns typed on the row itself, until then
    assert.equal(m[3], name);
    const figures = [...m[6].matchAll(/<p class="ts-live-ledger__amount( text-brand-green| text-brand-red)?" aria-label="([^"]*)" data-cash-tone="(in|out|none)">([^<]*)<\/p>/g)].map((f, i) => {
      assert.equal(f[2], `${heads[i]} ${f[4]}`, 'named by its head');
      assert.equal(f[1] === ' text-brand-green' ? 'in' : f[1] === ' text-brand-red' ? 'out' : 'none', f[3], 'in the house’s green, out in its red');
      return f[3] === 'none' ? f[4] : `${f[4]} ${f[3]}`;
    });
    assert.equal(figures.length, heads.length, 'a figure for each head');
    return `${m[1] === undefined ? '' : '= '}${name}${m[5] === undefined ? '' : ' ›'} · ${figures.join(' · ')}`;
  });
  return { heads, rows, nothing: null };
}

// TRUTHOFF-01 (2026-12-21): truthWords (One truth's lines as words) and drawnTruthOf (the checks as drawn) stood here and left with One truth.
const drawnPage = (state: HomeStatementsState): string => unescape(renderToStaticMarkup(createElement(HomeStatementsView, { state })));
/** DASH-07 (2027-01-01): each section of the state, drawn by StatementsSectionView under a plain div — the page drew them so until then, and draws one card of statements since. */
const drawnSections = (state: HomeStatementsState): string =>
  unescape(renderToStaticMarkup(createElement('div', null, sectionsOf(state).map((section) => createElement(StatementsSectionView, { key: section.key, section })))));

// ── What the leaves come to over the made-up world ──────────────────────────

const PINE_PNL = [
  '# Travel commissions', 'Ferry commissions · $1,000.00 · $1,200.00 · $200.00',
  '# Subscriptions', 'Lantern club · $400.00 · $300.00 · -$100.00',
  '# Professional services', `Map consults · ${BLANK} · $600.00 · ${BLANK}`,
  '# Other revenue', 'Odd sales · $50.00 · $0.00 · -$50.00',
  '= Total revenue · $1,450.00 · $2,100.00 · $50.00',
  '# Costs',
  'Cost of revenue › · $120.00 · $100.00 · $20.00',
  'Operating costs › · $800.00 · $860.00 · $0.00',
  'Travel › · $150.00 · $0.00 · $150.00',
  '= LLC profit · $380.00 · $1,140.00 · $220.00',
];
const YOUR_PNL = [
  '# From Pine studio', 'Draws in · $500.00 · $400.00 · -$100.00',
  '# Income', `Oak wages · ${BLANK} · $2,500.00 · ${BLANK}`,
  '# Trading', 'Elm desk › · $280.00 · $210.00 · -$70.00', `Broker fees · ${BLANK} · $15.00 · ${BLANK}`, '= Trading net · $280.00 · $195.00 · -$70.00',
  '# Life · Homebase', 'Groceries · $200.00 · $120.00 · $80.00', 'Gym · $50.00 · $50.00 · $0.00', '= Homebase total · $250.00 · $170.00 · $80.00',
  '# Life · Travel', `Fares · ${BLANK} · $70.00 · ${BLANK}`, 'Hotels · $250.00 · $300.00 · -$50.00', '= Travel total · $250.00 · $370.00 · -$50.00',
  '= Your net income · $280.00 · $2,555.00 · -$140.00',
];
const PINE_CASH = {
  heads: ['Mar', 'Apr', TOTAL_WORD],
  rows: [
    'Cash at the start · $5,000.00 · $5,300.00 · $5,000.00',
    'Revenue in · +$1,500.00 in · +$600.00 in · +$2,100.00 in',
    'Costs out · -$800.00 out · -$60.00 out · -$860.00 out',
    'Draws to you · -$400.00 out · $0.00 · -$400.00 out',
    'Other in and out › · $0.00 · +$100.00 in · +$100.00 in',
    '= Cash at the end · $5,300.00 · $5,940.00 · $5,940.00',
  ],
  nothing: null,
};
const PERSONAL_CASH = {
  heads: ['Mar', 'Apr', TOTAL_WORD],
  rows: [
    'Cash at the start · $3,000.00 · $3,280.00 · $3,000.00',
    'Draws from the LLC in · +$400.00 in · $0.00 · +$400.00 in',
    'Life costs out · -$120.00 out · -$70.00 out · -$190.00 out',
    'Other in and out › · $0.00 · +$2,485.00 in · +$2,485.00 in',
    '= Cash at the end · $3,280.00 · $5,695.00 · $5,695.00',
  ],
  nothing: null,
};
// TRUTHOFF-01 (2026-12-21): FOUR_TIES_HOLD (the four ties, each holding) and BANK_LINES (WORTH-01's lines over today's sheets) stood here and left with One truth.

const pineOf = (r: Reads, time: readonly LedgerSheetRow[] = TIME): ProfitAndLoss =>
  llcProfitAndLossOf({ book: refOf(PINE), books: r.books, time: timeFor(r.bar, time), span: r.bar, read: r.span });
const yoursOf = (r: Reads, time: readonly LedgerSheetRow[] = TIME): ProfitAndLoss =>
  yourProfitAndLossOf({ books: r.books, time: timeFor(r.bar, time), span: r.bar, read: r.span });
const flowOf = (r: Reads, key: string): CashFlow => cashFlowOf({ key, books: r.books, read: r.span, sheets: r.sheets, days: r.days });
// TRUTHOFF-01 (2026-12-21): tiesOf (the four ties' words over a read) stood here and left with One truth.
/** A leaf's refusal: a HomeStatementsError of the code given, in the words given. */
const refusedBy = (run: () => unknown, codeWord: string, words: string | RegExp): void => {
  assert.throws(run, (error: unknown) => {
    assert.ok(error instanceof HomeStatementsError, String(error));
    assert.equal(error.code, codeWord);
    if (typeof words === 'string') assert.equal(error.message, words);
    else assert.match(error.message, words);
    return true;
  });
};

// ── S1 · THE ROUTE ───────────────────────────────────────────────────────────

test('S1 THE ROUTE, by content: GET alone; its nine imports — the gate’s own helper, the one tie, no Plaid client; the gate opens the handler exactly as it stood (the verified email, then the users row: 401, 404), then the span by the Time tab’s rule, the caller’s books, their chart rows, each book’s own accounts over the span, the caller’s links and each depository account’s tie, the cash flows; every query names the caller; no write, no paid call, no raw error; a fault through failClosedResponse', () => {
  const route = code(ROUTE);
  const get = functionBody(route, 'GET') ?? assert.fail('GET is exported');
  assert.deepEqual([...route.matchAll(/export (?:async )?function (\w+)/g)].map((m) => m[1]), ['GET'], 'the route answers GET alone');
  assert.deepEqual([...route.matchAll(/from '([^']+)';/g)].map((m) => m[1]), STATEMENT_IMPORTS, 'its imports');
  // THE GATE OPENS THE HANDLER, as it stood: nothing before the verified cookie, nothing between it and the users row.
  assert.match(get, /^export async function GET\(request: NextRequest\) \{\s*try \{\s*const userEmail = await getVerifiedEmail\(\);\s*if \(!userEmail\) \{\s*return NextResponse\.json\(\{ error: 'Unauthorized' \}, \{ status: 401 \}\);\s*\}\s*const user = await prisma\.users\.findFirst\(\{ where: \{ email: userEmail \} \}\);\s*if \(!user\) \{\s*return NextResponse\.json\(\{ error: 'User not found' \}, \{ status: 404 \}\);\s*\}/, 'the gate first'); // LOOKUP-EXACT-01 (2026-12-24): re-pointed — the user is found by equality on its address (a case-insensitive equals on it until then)
  const order = [
    'const userEmail = await getVerifiedEmail();',
    "const user = await prisma.users.findFirst({ where: { email: userEmail } });", // LOOKUP-EXACT-01 (2026-12-24): re-pointed — the user is found by equality on its address (a case-insensitive equals on it until then)
    "const span = spanInput(request.nextUrl.searchParams.get('from'), request.nextUrl.searchParams.get('through'));",
    'const books = await prisma.entities.findMany({',
    'const chart = books.length === 0 ? [] : await prisma.chart_of_accounts.findMany({',
    'const rows = await readOwnAccountSpanRows(prisma, { userId: user.id, entityIds: [book.id], from, through });',
    'const items = await prisma.plaid_items.findMany({',
    'const tie = await tieOf(prisma, user.id, account, books);',
    'months: rows.length === 0 ? [] : monthsOf(await readCashFlowLines(prisma, { userId: user.id, cashRowIds: rows.map((row) => row.id), from, through }), rows),',
    'return NextResponse.json({ from, through, books: answered, cash_flows: cashFlows });',
  ];
  for (const piece of order) assert.equal(count(get, piece), 1, `once: ${piece}`);
  const at = (piece: string): number => get.indexOf(piece);
  assert.deepEqual(order.map(at), [...order.map(at)].sort((a, b) => a - b), 'in this order');
  assert.match(get, /if \(!span\.ok\) return NextResponse\.json\(\{ error: 'Validation', field: span\.field === 'from' \? 'from' : 'through', message: span\.message \}, \{ status: 400 \}\);/, '400 by field, the field the param’s own name');
  // EVERY QUERY NAMES THE CALLER: the handler's four, the tie's one, the reads' by userId.
  assert.deepEqual([...route.matchAll(/prisma\.(\w+)\.(\w+)\(/g)].map((m) => `${m[1]}.${m[2]}`), ['users.findFirst', 'entities.findMany', 'chart_of_accounts.findMany', 'plaid_items.findMany']);
  assert.match(get, /prisma\.entities\.findMany\(\{\s*where: \{ userId: user\.id \},\s*select: \{ id: true, name: true, entity_type: true \},\s*orderBy: \[\{ name: 'asc' \}, \{ id: 'asc' \}\],\s*\}\)/);
  assert.match(get, /prisma\.chart_of_accounts\.findMany\(\{\s*where: \{ userId: user\.id, entity_id: \{ in: books\.map\(\(book\) => book\.id\) \} \},\s*select: \{ id: true, entity_id: true, code: true, name: true, account_type: true, balance_type: true \},\s*\}\)/); // DASH-07 (2027-01-01): re-pointed — with name and account_type; the four others alone until then
  assert.match(get, /prisma\.plaid_items\.findMany\(\{\s*where: \{ userId: user\.id, retired_at: null \},/);
  assert.match(get, /if \(account\.type !== 'depository'\) continue;/, 'a depository account’s tie alone');
  assert.match(get, /if \('refused' in tie \|\| tie\.type\.trim\(\)\.toLowerCase\(\) !== 'asset'\) continue;/, 'a refused tie, or one to a row that is not an asset, is no cash row');
  assert.doesNotMatch(route, /function tieOf|bankSideOf|noCoaRowWords|chart_of_accounts\.findFirst/, 'no second copy of the tie');
  assert.deepEqual([...code(TIE).matchAll(/db\.(\w+)\.(\w+)\(/g)].map((m) => `${m[1]}.${m[2]}`), ['chart_of_accounts.findFirst'], 'the tie’s one query');
  assert.match(code(SHEETS_ROUTE), /tie: await tieOf\(prisma, user\.id, account, books\),/, 'the balance sheets call the one tie');
  assert.doesNotMatch(code(SHEETS_ROUTE), /function tieOf|bankSideOf|noCoaRowWords/, 'and keep no copy of it');
  // NO WRITE, NO PAID CALL, NO RAW ERROR.
  assert.doesNotMatch(route, /plaidClient|@\/lib\/plaid|from 'plaid'|\bfetch\(|requireTier|console\.|error\.message|String\(error\)|\.create\(|\.update\(|\.delete\(|\.upsert\(|\$executeRaw/, 'no write, no Plaid call, no call out, no paid gate, no log, no raw error');
  assert.doesNotMatch(route, /parseFloat|toFixed|Math\.round|\/\s*100\b|\?\?\s*0(?![.\d])|\|\|\s*0(?![.\d])/, 'integer cents, nothing rounded, no 0 for a missing figure');
  assert.match(get, /\} catch \(error\) \{\s*return failClosedResponse\('Statement GET', 'Failed to load the statement', error\);\s*\}/);
  // THE READS: one query text each, beside the others, the standing filters word for word.
  const read = code(READ_FILE);
  assert.equal(count(functionBody(read, 'readOwnAccountSpanRows') ?? assert.fail('readOwnAccountSpanRows'), 'summedRows(db,'), 1, 'the span read: the one summed rows text');
  assert.equal(count(functionBody(read, 'readCashFlowLines') ?? assert.fail('readCashFlowLines'), 'db.$queryRaw<'), 1, 'the cash flow: one query');
});

test('S1 THE ROUTE, RUN — the gate before any read: no cookie, a cookie whose signature was changed, one signed under another key, one with no signature and an empty one each answer 401 { error: Unauthorized } having read nothing but the cookie — a bad span behind it included; a good cookie of an email with no users row answers 404 { error: User not found } having read that row alone', async () => {
  const good = signCookie(OTTER.email);
  const changed = `${good.slice(0, -1)}${good.endsWith('0') ? '1' : '0'}`;
  const otherKey = `${OTTER.email}.${createHmac('sha256', 'another made-up key').update(OTTER.email).digest('hex')}`;
  for (const cookie of [null, changed, otherKey, OTTER.email, '']) {
    for (const query of [{ ...SPAN }, { from: 'soon', through: 'later' }] as readonly Readonly<Record<string, string>>[]) {
      const world = worldOf(cookie);
      assert.deepEqual(await askSpan(world, query), { status: 401, body: { error: 'Unauthorized' } }, `${JSON.stringify(cookie)}: 401`);
      assert.deepEqual(world.calls, ['cookie'], `${JSON.stringify(cookie)}: nothing read but the cookie`);
      assert.deepEqual([world.owners, world.faults], [[], []]);
    }
  }
  const stranger = worldOf(signCookie('nobody@made-up'));
  assert.deepEqual(await askSpan(stranger, SPAN), { status: 404, body: { error: 'User not found' } });
  assert.deepEqual(stranger.calls, ['cookie', 'users.findFirst'], 'the users row alone, then 404');
  assert.deepEqual(stranger.asked, [{ call: 'users.findFirst', where: { email: 'nobody@made-up' } }]); // LOOKUP-EXACT-01 (2026-12-24): re-pointed — the user is found by equality on its address (a case-insensitive equals on it until then)
  assert.equal((await askSpan(worldOf(good), SPAN)).status, 200, 'the same good cookie opens the gate');
});

test('S1 THE ROUTE, RUN — the span by the Time tab’s rule: a missing first or last day, one that is no day, a span reversed and one past LEDGER_SPAN_MAX_DAYS each answer 400 { error: Validation } by field — the param’s own name — after the gate and before any book is read', async () => {
  const cookie = signCookie(OTTER.email);
  const refused: readonly [Readonly<Record<string, string>>, string, string][] = [
    [{ through: SPAN.through }, 'from', "from null is not a 'YYYY-MM-DD' day"],
    [{ from: 'soon', through: 'later' }, 'from', 'from "soon" is not a \'YYYY-MM-DD\' day'],
    [{ from: SPAN.from }, 'through', "to null is not a 'YYYY-MM-DD' day"],
    [{ from: SPAN.from, through: '2033-02-30' }, 'through', 'to "2033-02-30" is not a \'YYYY-MM-DD\' day'],
    [{ from: SPAN.through, through: SPAN.from }, 'through', 'to 2033-03-01 is before from 2033-04-20'],
    [{ from: '2032-01-01', through: '2033-12-31' }, 'through', 'from and to span 731 days — at most 400'],
  ];
  for (const [query, field, message] of refused) {
    const world = worldOf(cookie);
    assert.deepEqual(await askSpan(world, query), { status: 400, body: { error: 'Validation', field, message } }, JSON.stringify(query));
    assert.deepEqual(world.calls, ['cookie', 'users.findFirst'], `${JSON.stringify(query)}: no book read`);
  }
});

test('S1 THE ROUTE, RUN — every query the caller’s: the books by the caller’s id, their chart rows by the caller’s id and those books, each book’s own accounts by the caller’s id, the links by the caller’s id and not retired, each tied row by the caller’s id in the caller’s book, each cash flow by the caller’s id over the caller’s cash rows — another user’s books, lines, chart rows and bank accounts never read; the answer whole; another user’s and a user with none; a fault answers failClosedResponse’s words', async () => {
  const otter = worldOf(signCookie(OTTER.email));
  const answer = await askSpan(otter, SPAN);
  assert.deepEqual(otter.faults, []);
  assert.deepEqual(answer, { status: 200, body: OTTER_ANSWER });
  assert.deepEqual(otter.calls, [
    'cookie', 'users.findFirst', 'entities.findMany', 'chart_of_accounts.findMany', '$queryRaw:rows', '$queryRaw:rows', '$queryRaw:rows',
    'plaid_items.findMany', ...Array<string>(5).fill('chart_of_accounts.findFirst'), '$queryRaw:cash', '$queryRaw:cash', '$queryRaw:cash',
  ], 'the gate, the books, their chart rows, one read a book, the links, a tied row for each depository account with a code and a book, one read a cash flow with a cash row'); // DASH-07 (2027-01-01): re-pointed — three reads of a cash flow, the last the Trading book's; two until then
  allByTheCaller(otter, OTTER, SPAN);
  // ANOTHER USER: their book and their bank account alone — their stray line on the caller's account is the caller's account's, never read for them.
  const heron = worldOf(signCookie(HERON.email));
  assert.deepEqual((await askSpan(heron, SPAN)).body, {
    from: SPAN.from, through: SPAN.through,
    books: [{ id: CEDAR.id, name: CEDAR.name, type: 'sole_prop', revenue: [answerLine('4110', 'Cedar fares', 900_000)], expenses: [], equity: [], unclassified: [] }],
    cash_flows: [
      { key: CEDAR.id, rows: [cashRowOf(C_CHECK)], months: [{ month: '2033-03', cash_debits_cents: 900_000, cash_credits_cents: 0, lines: [cashLine(C_FARES, 0, 900_000)] }] },
      { key: PERSONAL_FLOW_KEY, rows: [], months: [] },
      { key: TRADING_FLOW_KEY, rows: [], months: [] }, // DASH-07 (2027-01-01): re-pointed — and the Trading books' cash flow, of no row; none until then
    ],
  });
  assert.deepEqual(heron.calls, ['cookie', 'users.findFirst', 'entities.findMany', 'chart_of_accounts.findMany', '$queryRaw:rows', 'plaid_items.findMany', 'chart_of_accounts.findFirst', '$queryRaw:cash'], 'no Personal cash row, and no Trading one: their lines not read');
  allByTheCaller(heron, HERON, SPAN);
  // A USER WITH NO BOOK AND NO LINK: no chart row and no line read — the Personal cash flow holds no row and no month, never a zero (DASH-07, 2027-01-01: re-pointed — nor does the Trading one).
  const moth = worldOf(signCookie(MOTH.email));
  assert.deepEqual(await askSpan(moth, SPAN), { status: 200, body: { from: SPAN.from, through: SPAN.through, books: [], cash_flows: [{ key: PERSONAL_FLOW_KEY, rows: [], months: [] }, { key: TRADING_FLOW_KEY, rows: [], months: [] }] } });
  assert.deepEqual(moth.calls, ['cookie', 'users.findFirst', 'entities.findMany', 'plaid_items.findMany']);
  allByTheCaller(moth, MOTH, SPAN);
  // A FAULT: failClosedResponse's words, the raw error kept on the server — never a statement of zeros.
  const lost = new Error('made-up: the connection was lost');
  const broken = worldOf(signCookie(OTTER.email), { lost });
  assert.deepEqual(await askSpan(broken, SPAN), { status: 500, body: { error: 'Failed to load the statement', stage: 'Statement GET' } });
  assert.deepEqual(broken.faults, [lost]);
});

test('S1 THE ROUTE, RUN — the lines: a reversed entry and its reversal out, a closing entry out of the P&L and the equity lines, a line after the span out, the bar’s first day in; an account read by its OWN book, not the entry’s — another book’s entry’s line on it is its book’s; the reads refuse no book and no cash row by name, reading nothing', async () => {
  const cookie = signCookie(OTTER.email);
  // The main answer already holds it: no Odd sales (reversed, then reversed back), Ferry commissions whole (its closing entry out, the sale after today out), the capital only what was put in.
  assert.deepEqual(PINE_SPAN.revenue.map((l) => l.code), ['4110', '4210', '4310'], 'no 4900: the reversed sale and its reversal out');
  // OAK'S ENTRY ON PINE'S ACCOUNT: Pine's expense, by its account; Oak's cash flow names it.
  const cross = await askSpan(worldOf(cookie, { ledger: [...LEDGER, E_CROSS] }), SPAN);
  assert.deepEqual(cross.body, {
    ...OTTER_ANSWER,
    books: [ELM_SPAN, OAK_SPAN, { ...PINE_SPAN, expenses: [...PINE_SPAN.expenses, answerLine('9010', 'Field trips', 3_000)] }],
    cash_flows: [PINE_FLOW, { ...PERSONAL_FLOW, months: [PERSONAL_FLOW.months[0], { ...PERSONAL_FLOW.months[1], cash_credits_cents: 61_500, lines: [...PERSONAL_FLOW.months[1].lines, cashLine(P_TRIP, 3_000, 0)] }] }, TRADING_FLOW], // DASH-07 (2027-01-01): re-pointed — the Trading book's cash flow last, as it was: no line of this entry touches it
  });
  // THE READS REFUSE BY NAME, reading nothing: no book, no cash row, an id that is no string.
  const world = worldOf(cookie);
  const db = prismaOf(world) as unknown as Parameters<typeof readOwnAccountSpanRows>[0];
  await assert.rejects(readOwnAccountSpanRows(db, { userId: OTTER.id, entityIds: [], from: SPAN.from, through: SPAN.through }), { message: NO_SPAN_BOOK_ASKED_WORDS });
  await assert.rejects(readOwnAccountSpanRows(db, { userId: OTTER.id, entityIds: [7 as unknown as string], from: SPAN.from, through: SPAN.through }), { message: 'statements: the accounts of a book over a span were asked for with a book id that is not a string — 7' });
  await assert.rejects(readCashFlowLines(db, { userId: OTTER.id, cashRowIds: [], from: SPAN.from, through: SPAN.through }), { message: NO_CASH_ROW_ASKED_WORDS });
  await assert.rejects(readCashFlowLines(db, { userId: OTTER.id, cashRowIds: [null as unknown as string], from: SPAN.from, through: SPAN.through }), { message: 'statements: the lines of a cash flow were asked for with a cash row id that is not a string — null' });
  assert.deepEqual(world.calls, [], 'nothing read');
});

test('S1 THE READER — the answer checked whole for the span asked: the route’s failure in its own words; another span, a book of no known type, cents that are not whole, a cash flow of no book, a month out of the span and a cash flow missing each answered not ok by name; the one request, /api/statement?from=&through=', async () => {
  const fine = statementsAnswerOf({ ok: true, value: OTTER_ANSWER as unknown as Record<string, unknown> }, SPAN.from, SPAN.through);
  assert.deepEqual(fine, { ok: true, value: OTTER_ANSWER });
  const notOk = (value: unknown, words: string): void =>
    assert.deepEqual(statementsAnswerOf({ ok: true, value: value as Record<string, unknown> }, SPAN.from, SPAN.through), { ok: false, words: statementFailedWords(words) }, words);
  notOk({ ...OTTER_ANSWER, from: '2033-03-02' }, `the statements came back for "2033-03-02" → "${SPAN.through}", not the ${SPAN.from} → ${SPAN.through} that was asked`);
  notOk({ ...OTTER_ANSWER, books: [{ ...ELM_SPAN, type: 'hobby' }, OAK_SPAN, PINE_SPAN] }, 'the statements came back with the book "Elm desk" of the type "hobby" — not one of personal, sole_prop, trading');
  notOk({ ...OTTER_ANSWER, books: [{ ...ELM_SPAN, revenue: [answerLine('4010', 'Elm gains', 250.5)] }, OAK_SPAN, PINE_SPAN] }, 'the statements came back with a revenue line of "Elm desk" that is not a code, a name and whole cents — line 1 of 1');
  notOk({ ...OTTER_ANSWER, cash_flows: [PINE_FLOW, PERSONAL_FLOW, { key: ELM.id, rows: [], months: [] }] }, `the statements came back with cash flow 3 for "${ELM.id}" — not a Business book of the answer's, nor ${PERSONAL_FLOW_KEY} or ${TRADING_FLOW_KEY}`); // DASH-07 (2027-01-01): re-pointed — and the Trading books' key named; the Personal one alone until then
  notOk({ ...OTTER_ANSWER, cash_flows: [{ ...PINE_FLOW, months: [{ ...PINE_FLOW.months[0], month: '2033-05' }] }, PERSONAL_FLOW] }, `the statements came back with the month 2033-05 in the cash flow "${PINE.id}", outside ${SPAN.from} to ${SPAN.through}`);
  notOk({ ...OTTER_ANSWER, cash_flows: [PINE_FLOW] }, `the statements came back without the cash flow "${PERSONAL_FLOW_KEY}"`);
  notOk({ ...OTTER_ANSWER, cash_flows: [PINE_FLOW, PERSONAL_FLOW] }, `the statements came back without the cash flow "${TRADING_FLOW_KEY}"`); // DASH-07 (2027-01-01): an answer with no Trading cash flow, whole until then
  assert.deepEqual(statementsAnswerOf({ ok: false, words: 'Validation: made-up' }, SPAN.from, SPAN.through), { ok: false, words: statementFailedWords('Validation: made-up') });
  // THE ONE REQUEST, run against a stand-in fetch.
  const asked: unknown[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (url: unknown, init: unknown) => {
    asked.push([url, init]);
    return new Response(JSON.stringify(OTTER_ANSWER), { status: 200, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  try {
    assert.deepEqual(await readStatements(SPAN.from, SPAN.through), { ok: true, value: OTTER_ANSWER });
  } finally {
    globalThis.fetch = realFetch;
  }
  assert.deepEqual(asked, [[`/api/statement?from=${SPAN.from}&through=${SPAN.through}`, { cache: 'no-store', redirect: 'manual' }]]);
  assert.equal(count(code(READER), 'readJson('), 3, 'one request for the statements, one for the entries behind a line, one for the months'); // DASH-04 (2026-12-27): re-pointed — 2, 'one request for the statements, one for the entries behind a line', until then: readStatementMonths reads the books by month through readJson too, asked only for dates of two calendar months or more // LINEDRILL-01 (2026-12-22): re-pointed — 1, 'one request', until then: readStatementEntries reads through readJson too, asked only when a line is opened
});

// ── S2 · THE LLC'S P&L ───────────────────────────────────────────────────────

test('S2 THE LLC’S P&L — Budget · Actual · vs Budget (DASH-01, 2026-12-27: re-pointed — Account over the names, then Budget · Actual · Variance, each figure the figure it was); each revenue account its own line under its family by code, the families in order — Travel commissions, Subscriptions, Professional services, Other revenue; Total revenue; under Costs one line per cost group, each opening into its accounts; LLC profit; Actual from the books (never the Time tab’s own), $0.00 where they hold nothing; Budget blank where nothing is planned; no Gross margin — drawn as worked', async () => {
  const r = await MAIN;
  const pnl = pineOf(r);
  assert.equal(pnl.key, PINE.id);
  assert.deepEqual(pnlWordsOf(pnl), PINE_PNL);
  assert.deepEqual(opensOf(pnl, 'Cost of revenue'), ['Paper stock · $120.00 · $100.00 · $20.00']);
  assert.deepEqual(opensOf(pnl, 'Operating costs'), ['Studio rent · $800.00 · $800.00 · $0.00', `Studio software · ${BLANK} · $60.00 · ${BLANK}`]);
  assert.deepEqual(opensOf(pnl, 'Travel'), ['Field trips · $150.00 · $0.00 · $150.00']);
  assert.ok(!pnlWordsOf(pnl).some((w) => w.includes(GROSS_MARGIN_WORDS)), 'no Gross margin');
  // Drawn: the title in the card, the three heads, the rows — every figure named by its column.
  const html = drawnPnlHtml({ kind: 'ok', value: pnl });
  assert.deepEqual(drawnPnlOf(html), pnl.items.map((item, i) => (item.kind !== 'label' && item.row.books.length > 0 ? PINE_PNL[i].replace(' · ', ' › · ') : PINE_PNL[i]))); // LINEDRILL-01 (2026-12-22): re-pointed — PINE_PNL as it stands until then: a line the books hold lines of draws › too, opening into its entries
  assert.doesNotMatch(html, new RegExp(GROSS_MARGIN_WORDS));
  assert.match(html, /<p class="ts-post-card__label ts-live-ledger__label ts-live-ledger__label--first" data-pnl-label="Travel commissions">Travel commissions<\/p>/, 'the first heading as the first');
  assert.match(html, /<div class="ts-live-ledger__row ts-live-ledger__row--whole" style="[^"]*" data-pnl-row="LLC profit"><p class="ts-live-ledger__type">LLC profit<\/p>/, 'the bottom line whole');
  assert.match(html, /<p class="ts-live-ledger__amount ts-live-ledger__amount--budget ts-live-ledger__amount--none" aria-label="Budget —">—<\/p>/, 'a blank budget marked none');
});

test('S2 WHAT THE BOOKS HOLD NOTHING OF — Actual $0.00 on every line, total and bottom line, so the profit shows the loss; Total revenue and LLC profit always drawn; a family or a group with no line not drawn; NET IS STRICT — the profit’s budget only when both sides hold one', async () => {
  const r = await MAIN;
  // No budget at all: a family with no line is not drawn (no Other revenue), nor a group (no Travel).
  assert.deepEqual(pnlWordsOf(pineOf(r, [])), [
    '# Travel commissions', `Ferry commissions · ${BLANK} · $1,200.00 · ${BLANK}`,
    '# Subscriptions', `Lantern club · ${BLANK} · $300.00 · ${BLANK}`,
    '# Professional services', `Map consults · ${BLANK} · $600.00 · ${BLANK}`,
    `= Total revenue · ${BLANK} · $2,100.00 · ${BLANK}`,
    '# Costs', `Cost of revenue › · ${BLANK} · $100.00 · ${BLANK}`, `Operating costs › · ${BLANK} · $860.00 · ${BLANK}`,
    `= LLC profit · ${BLANK} · $1,140.00 · ${BLANK}`,
  ]);
  // NET IS STRICT: revenue planned, no cost — the profit's budget and vs Budget blank; Odd sales, neither planned nor in the books, not drawn.
  assert.deepEqual(pnlWordsOf(pineOf(r, [BUSINESS_TIME[0]])), [
    '# Travel commissions', 'Ferry commissions · $1,000.00 · $1,200.00 · $200.00',
    '# Subscriptions', `Lantern club · ${BLANK} · $300.00 · ${BLANK}`,
    '# Professional services', `Map consults · ${BLANK} · $600.00 · ${BLANK}`,
    '= Total revenue · $1,000.00 · $2,100.00 · $200.00',
    '# Costs', `Cost of revenue › · ${BLANK} · $100.00 · ${BLANK}`, `Operating costs › · ${BLANK} · $860.00 · ${BLANK}`,
    `= LLC profit · ${BLANK} · $1,140.00 · ${BLANK}`,
  ]);
  // A LOSS: no revenue in the books — Total revenue $0.00, the profit below zero.
  const noRevenue = withSpanBook(r, PINE.id, (b) => ({ ...b, revenue: [] }));
  assert.deepEqual(pnlWordsOf(pineOf(noRevenue, [])), [
    `= Total revenue · ${BLANK} · $0.00 · ${BLANK}`,
    '# Costs', `Cost of revenue › · ${BLANK} · $100.00 · ${BLANK}`, `Operating costs › · ${BLANK} · $860.00 · ${BLANK}`,
    `= LLC profit · ${BLANK} · -$960.00 · ${BLANK}`,
  ]);
  // NOTHING AT ALL: the two always drawn, each $0.00 — never blank.
  const nothing = withSpanBook(r, PINE.id, (b) => ({ ...b, revenue: [], expenses: [] }));
  assert.deepEqual(pnlWordsOf(pineOf(nothing, [])), [`= Total revenue · ${BLANK} · $0.00 · ${BLANK}`, `= LLC profit · ${BLANK} · $0.00 · ${BLANK}`]);
  // Planned and not in the books: $0.00, so the plan shows against nothing.
  assert.equal(rowWords(rowOf(pineOf(r), 'Odd sales'), false), 'Odd sales · $50.00 · $0.00 · -$50.00');
  assert.equal(rowWords(rowOf(pineOf(r), 'Travel'), false), 'Travel › · $150.00 · $0.00 · $150.00');
});

/** Every React element of a tree, its children walked. */
type El = React.ReactElement<Record<string, unknown>>;
const elementsIn = (node: React.ReactNode): El[] => {
  if (Array.isArray(node)) return node.flatMap((kid: React.ReactNode) => elementsIn(kid));
  if (!React.isValidElement(node)) return [];
  const el = node as El;
  return [el, ...elementsIn(el.props.children as React.ReactNode)];
};
/** One line of a drawn P&L, driven: rendered under a dispatcher that keeps its one state (blog02.test.ts E5's way), its name pressed as a click presses it. */
function driveLine(pnl: ProfitAndLoss, name: string) {
  const found = elementsIn(ProfitAndLossCard({ state: { kind: 'ok', value: pnl } })).filter((el) => typeof el.type === 'function' && (el.props.row as PnlRow | undefined)?.name === name);
  assert.equal(found.length, 1, `one line ${name}`);
  const Line = found[0].type as (props: Record<string, unknown>) => React.ReactNode;
  let open: unknown;
  let set = false;
  const render = () => {
    let states = 0;
    const dispatcher = {
      useState: (first: unknown) => {
        states += 1;
        if (!set) { open = first; set = true; }
        return [open, (next: unknown) => { open = typeof next === 'function' ? (next as (was: unknown) => unknown)(open) : next; }];
      },
    };
    const internals = (React as unknown as { __SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED: { ReactCurrentDispatcher: { current: unknown } } }).__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;
    const prev = internals.current;
    internals.current = dispatcher;
    let drawn: React.ReactNode;
    try { drawn = Line(found[0].props); } finally { internals.current = prev; }
    assert.equal(states, 1, 'one state: whether the line is open');
    const els = elementsIn(drawn);
    const names = els.filter((el) => typeof el.type === 'function' && 'onToggle' in el.props);
    assert.equal(names.length, 1, 'one name');
    return {
      name: unescape(renderToStaticMarkup(createElement(names[0].type as React.FC<Record<string, unknown>>, names[0].props))),
      press: names[0].props.onToggle as () => void,
      inner: els.filter((el) => el.type === Line && el.props.inner === true).map((el) => unescape(renderToStaticMarkup(createElement(Line as React.FC<Record<string, unknown>>, el.props)))),
    };
  };
  return { render, open: () => open };
}

test('S2 A COST LINE OPENS INTO ITS ACCOUNTS — › beside its name; a click opens it, its accounts set in beneath it, and a second click closes it — React state alone: no storage, no address, no cookie; an account’s line the books hold no line of does not open (LINEDRILL-01, 2026-12-22: “an account’s line does not open” until then — one the books hold lines of opens into its entries)', async () => {
  const pnl = pineOf(await MAIN);
  const line = driveLine(pnl, 'Operating costs');
  let drawn = line.render();
  assert.equal(line.open(), false, 'closed at first');
  assert.equal(drawn.name, '<button type="button" class="ts-live-ledger__type text-left" aria-expanded="false" data-row-opens="closed">Operating costs <span aria-hidden="true" class="inline-block">›</span></button>');
  assert.deepEqual(drawn.inner, []);
  drawn.press();
  drawn = line.render();
  assert.equal(line.open(), true, 'a click opens it');
  assert.equal(drawn.name, '<button type="button" class="ts-live-ledger__type text-left" aria-expanded="true" data-row-opens="open">Operating costs <span aria-hidden="true" class="inline-block rotate-90">›</span></button>');
  assert.deepEqual(drawn.inner.map((html) => /data-pnl-row="([^"]*)"><(?:p|button type="button") class="ts-live-ledger__type (?:text-left )?pl-4"/.exec(html)?.[1]), ['Studio rent', 'Studio software'], 'its accounts, set in, in code order'); // LINEDRILL-01 (2026-12-22): re-pointed — <p class="ts-live-ledger__type pl-4"> alone until then: an account the books hold lines of is set in as a button, opening into its entries
  assert.ok(drawn.inner[1].includes('aria-label="Actual $60.00">$60.00</p>'), 'each with its own figures');
  drawn.press();
  drawn = line.render();
  assert.equal(line.open(), false, 'a second click closes it');
  assert.deepEqual(drawn.inner, []);
  // An account's line the books hold no line of: its name, no button.
  assert.match(drawnPnlHtml({ kind: 'ok', value: pnl }), /data-pnl-row="Odd sales"><p class="ts-live-ledger__type">Odd sales<\/p>/); // LINEDRILL-01 (2026-12-22): re-pointed — Ferry commissions until then, which the books hold lines of and which opens into its entries now; Odd sales is planned and holds no live line
  assert.doesNotMatch(code(CARDS), /localStorage|sessionStorage|document\.cookie|useRouter|useSearchParams|history\.|location\.|fetch\(/, 'React state alone');
});

test('S2 REFUSED BY NAME, said in the card — a Time tab code no group holds, a code no rule reads, a books revenue line in a cost range, an account named two ways, Business rows with two Business books: each a HomeStatementsError in its words; on the page the P&L says it in its card and the page draws on — never a thrown render', async () => {
  const r = await MAIN;
  const capital = plan('capital-plan', coa('B-3010', 'Pine capital'), 1_000);
  const noGroup = "STATEMENTS: Pine studio's income statement: 3010 (Pine capital) falls in no group — an income statement holds revenue 4000–4999 and costs 5000–9999"; // INCOMENAME-01 (2026-12-22): re-pointed — "Pine studio's P&L" and "a P&L holds" until then.
  refusedBy(() => pineOf(r, [...TIME, capital]), 'no-group', noGroup);
  refusedBy(() => pineOf(r, [...TIME, plan('odd-code', coa('B-41X0', 'Odd code'), 1_000)]), 'not-a-code', /^STATEMENTS: Pine studio's income statement: your Time tab's account "B-41X0" is not a Business account — /); // INCOMENAME-01 (2026-12-22): re-pointed — "Pine studio's P&L" until then.
  refusedBy(() => pineOf(withSpanBook(r, PINE.id, (b) => ({ ...b, revenue: [...b.revenue, answerLine('6020', 'Odd refund', 500)] }))), 'wrong-group', "STATEMENTS: Pine studio's income statement: the books' revenue line 6020 (Odd refund) falls among the costs — revenue is 4000–4999, a cost 5000–9999"); // INCOMENAME-01 (2026-12-22): re-pointed — "Pine studio's P&L" until then.
  refusedBy(() => pineOf(r, [...TIME, plan('ferry-other', coa('B-4110', 'Ferry fares'), 1_000)]), 'two-names', "STATEMENTS: Pine studio's income statement: B-4110 is named \"Ferry commissions\" and \"Ferry fares\" — one account, one name"); // INCOMENAME-01 (2026-12-22): re-pointed — "Pine studio's P&L" until then.
  const two = withBirch(r);
  refusedBy(() => pineOf(two), 'two-books', "STATEMENTS: Pine studio's income statement: your Time tab's Business rows name no book, and you have 2 Business books — Birch lab · Pine studio"); // INCOMENAME-01 (2026-12-22): re-pointed — "Pine studio's P&L" until then.
  assert.deepEqual(pnlWordsOf(pineOf(two, YOUR_TIME)), pnlWordsOf(pineOf(r, YOUR_TIME)), 'with no Business row, each Business book’s P&L is its own');
  // ON THE PAGE: the P&L's card says it; its cash flow, its balance sheet and your cards are drawn.
  const state = stateOf(r, { time: { ok: true, value: timeFor(r.bar, [...TIME, capital]) } });
  const [pine, personal] = sectionsOf(state);
  assert.deepEqual(pine.pnl, { kind: 'failed', words: [statementFailedWords(noGroup)] });
  assert.equal(pine.cashFlow.kind, 'ok');
  assert.equal(pine.balanceSheet.kind, 'ok');
  assert.equal(personal.pnl.kind, 'ok');
  const html = drawnSections(state); // DASH-07 (2027-01-01): re-pointed — the sections by themselves; the page drew them until then
  assert.ok(html.includes(`<div class="ts-live-dash__pane ts-live-dash__pane--words" data-statement-card="pnl" data-card-state="failed"><div class="mt-3 text-xs px-3 py-2 rounded border bg-red-50 border-red-200 text-red-800" data-card-failed="pnl">${statementFailedWords(noGroup)}</div></div>`), 'said in the card, no figure'); // DASH-01 (2026-12-27): re-pointed — the refusal alone in the statement's pane of words, in the book's one card; in a box of its own (the port's card stacked) under an h3 holding PNL_TITLE until then
});

// ── S3 · YOUR P&L ────────────────────────────────────────────────────────────

test('S3 YOUR P&L — From the Business book: Personal 4700, the draws you receive; Income: every other Personal revenue account; Trading: each Trading book one line, its net, opening into its accounts, then the Personal 5000s, Trading net at two lines; Life · Homebase: the 6000s and 8000s, Homebase total; Life · Travel: the 7000s and 9000s, Travel total; Your net income — drawn as worked', async () => {
  const r = await MAIN;
  const yours = yoursOf(r);
  assert.equal(yours.key, PERSONAL_FLOW_KEY);
  assert.deepEqual(pnlWordsOf(yours), YOUR_PNL);
  assert.deepEqual(opensOf(yours, 'Elm desk'), ['Elm gains · $300.00 · $250.00 · -$50.00', 'Elm costs · $20.00 · $40.00 · -$20.00']);
  assert.deepEqual(drawnPnlOf(drawnPnlHtml({ kind: 'ok', value: yours })), yours.items.map((item, i) => (item.kind !== 'label' && item.row.books.length > 0 ? YOUR_PNL[i].replace(' · ', ' › · ') : YOUR_PNL[i]))); // LINEDRILL-01 (2026-12-22): re-pointed — YOUR_PNL as it stands until then: a line the books hold lines of draws › too, opening into its entries
  const line = driveLine(yours, 'Elm desk');
  line.render().press();
  assert.deepEqual(line.render().inner.map((html) => /data-pnl-row="([^"]*)"/.exec(html)?.[1]), ['Elm gains', 'Elm costs'], 'the Trading book opens into its accounts');
});

test('S3 YOUR P&L’S GROUPS — with no Business book 4700 is under Income; a group of one line draws no total; two Business books are named From each, joined ·', async () => {
  const r = await MAIN;
  assert.deepEqual(pnlWordsOf(yoursOf(withoutPine(r))), [
    '# Income', `Oak wages · ${BLANK} · $2,500.00 · ${BLANK}`, 'Draws in · $500.00 · $400.00 · -$100.00',
    ...YOUR_PNL.slice(4),
  ]);
  const few = withSpanBook(r, OAK.id, (b) => ({ ...b, revenue: [], expenses: b.expenses.filter((l) => l.code === '6010' || l.code === '9010') }));
  assert.deepEqual(pnlWordsOf(yoursOf(few, [])), [
    '# Trading', `Elm desk › · ${BLANK} · $210.00 · ${BLANK}`,
    '# Life · Homebase', `Groceries · ${BLANK} · $120.00 · ${BLANK}`,
    '# Life · Travel', `Hotels · ${BLANK} · $300.00 · ${BLANK}`,
    `= Your net income · ${BLANK} · -$210.00 · ${BLANK}`,
  ]);
  assert.deepEqual(pnlWordsOf(yoursOf(withBirch(r), YOUR_TIME)).slice(0, 2), ['# From Birch lab · Pine studio', 'Draws in · $500.00 · $400.00 · -$100.00']);
});

// ── S4 · DRAWS ───────────────────────────────────────────────────────────────

test('S4 DRAWS AND PUT IN — the route answers each equity line with its chart row’s normal balance, the closing entry out; a normal balance other than D or C refused by name — said in the card, the page drawn on (TRUTHOFF-01, 2026-12-21: re-pointed — the ties’ draws and put in, picked by balance_type and never by name, a debit-normal equity account on your books put in, until then; they left with One truth)', async () => {
  const r = await MAIN;
  // The route: each equity line with its chart row's normal balance; the closing entry out (the capital 200.00 — what was put in — not 1,400.00).
  assert.deepEqual(spanOf(r).books.find((b) => b.id === PINE.id)?.equity, PINE_SPAN.equity);
  // TRUTHOFF-01 (2026-12-21): the ties' draws and put in — by the normal balance, never by name; a debit-normal equity account on your books put in — were pinned here, and left with One truth's four ties.
  // A normal balance other than D or C: refused by name — in the card it feeds, the page drawn on.
  // The equity line alone: the sections drawn whole — nothing on the page reads it since TRUTHOFF-01 (2026-12-21); the LLC's tie refused it, said in One truth's card, until then.
  const odd = withSpanBook(r, PINE.id, (b) => ({ ...b, equity: b.equity.map((l) => (l.code === '3020' ? { ...l, normal: 'X' } : l)) }));
  // TRUTHOFF-01 (2026-12-21): the tie's refusal of it, and the state's One truth failed in its words, were pinned here; they left with One truth.
  const equityState = stateOf(odd);
  assert.deepEqual(sectionsOf(equityState).map((s) => [s.pnl.kind, s.cashFlow.kind, s.balanceSheet.kind]), [['ok', 'ok', 'ok'], ['ok', 'ok', 'ok']]);
  // The cash flow's line too: the cash flow refuses it in its card (and One truth, whose first tie was the cash flow's, said the same words until TRUTHOFF-01, 2026-12-21).
  const flowWords = "STATEMENTS: Pine studio's cash flow: the equity account 3020 Pine draws has the normal balance \"X\" — D or C";
  const oddFlow: Reads = { ...odd, span: { ...spanOf(odd), cash_flows: spanOf(odd).cash_flows.map((f) => (f.key !== PINE.id ? f : { ...f, months: f.months.map((m) => ({ ...m, lines: m.lines.map((l) => (l.code === '3020' ? { ...l, normal: 'X' } : l)) })) })) } };
  const flowState = stateOf(oddFlow);
  assert.deepEqual(sectionsOf(flowState)[0].cashFlow, { kind: 'failed', words: [statementFailedWords(flowWords)] });
  // TRUTHOFF-01 (2026-12-21): the state's One truth, failed in the same words, was pinned here; the state holds none since.
  assert.deepEqual(sectionsOf(flowState).map((s) => [s.pnl.kind, s.cashFlow.kind, s.balanceSheet.kind]), [['ok', 'failed', 'ok'], ['ok', 'ok', 'ok']], 'the rest drawn');
});

// ── S5 · CASH FLOW ───────────────────────────────────────────────────────────

test('S5 CASH FLOW — cash is the chart rows a depository bank account is tied to (an investment account’s asset is not, nor a depository tied to a liability or to revenue); a column per month, Total at two; Cash at the start the first column’s cash, then each month’s the month before’s end; each row of money from the OTHER lines of the entries that touched cash, in + out −; Other in and out opening into its accounts; Cash at the end the start + the cash rows’ own movement — drawn as worked', async () => {
  const r = await MAIN;
  assert.deepEqual(r.sheets.days.map((d) => d.day), [FIRST_DAY, TODAY], 'the balance sheets: the day before the bar’s first, and today — the first column is the first month’s Cash at the start');
  assert.deepEqual(spanOf(r).cash_flows.map((f) => [f.key, f.rows.map((row) => `${row.code} ${row.name}`)]), [[PINE.id, ['1010 Pine checking']], [PERSONAL_FLOW_KEY, ['1010 Oak checking', '1020 Oak savings']], [TRADING_FLOW_KEY, ['1010 Elm cash']]], 'depository ties to assets alone — and the Trading book’s own cash account'); // DASH-07 (2027-01-01): re-pointed — the third, every Trading book's, by its code; the first two until then
  const pine = flowOf(r, PINE.id);
  assert.deepEqual(flowWordsOf(pine), PINE_CASH);
  assert.deepEqual(flowOpensOf(pine, 'Other in and out'), ['Pine card · $0.00 · -$100.00 out · -$100.00 out', 'Pine capital · $0.00 · +$200.00 in · +$200.00 in']);
  assert.deepEqual(drawnFlowOf(drawnFlowHtml({ kind: 'ok', value: pine })), PINE_CASH);
  const personal = flowOf(r, PERSONAL_FLOW_KEY);
  assert.deepEqual(flowWordsOf(personal), PERSONAL_CASH);
  assert.deepEqual(flowOpensOf(personal, 'Other in and out'), ['Oak wages · $0.00 · +$2,500.00 in · +$2,500.00 in', 'Broker fees · $0.00 · -$15.00 out · -$15.00 out']);
  assert.deepEqual(drawnFlowOf(drawnFlowHtml({ kind: 'ok', value: personal })), PERSONAL_CASH);
});

test('S5 THE MONTHS — one month: its column alone, no Total, a row 0 in it not drawn; a year of months: the year added to a repeated name; Oak’s entry on Pine’s account under Other in and out with Pine’s name; no cash row: its words and nothing else; no books day: Nothing in these dates; a month whose lines do not add up to the cash’s own movement: the end never forced to fit (TRUTHOFF-01, 2026-12-21: re-pointed — and One truth’s line, until then)', async () => {
  // ONE MONTH: March alone — Other in and out 0, not drawn.
  const march = await readsOver(LEDGER, { from: '2033-03-01', to: '2033-03-31' });
  assert.deepEqual(flowWordsOf(flowOf(march, PINE.id)), { heads: ['Mar'], rows: ['Cash at the start · $5,000.00', 'Revenue in · +$1,500.00 in', 'Costs out · -$800.00 out', 'Draws to you · -$400.00 out', '= Cash at the end · $5,300.00'], nothing: null });
  assert.deepEqual(flowWordsOf(flowOf(march, PERSONAL_FLOW_KEY)), { heads: ['Mar'], rows: ['Cash at the start · $3,000.00', 'Draws from the LLC in · +$400.00 in', 'Life costs out · -$120.00 out', '= Cash at the end · $3,280.00'], nothing: null });
  // A YEAR OF MONTHS: thirteen, the two Marches each with its year.
  const long = { from: '2033-03-01', to: '2034-03-31' };
  const longToday = '2034-03-20';
  const pineSheet = (cents: number): BalanceSheetBook => ({ id: PINE.id, name: PINE.name, type: 'sole_prop', assets: [{ code: '1010', name: 'Pine checking', cents }], liabilities: [], equity: [], total_assets_cents: cents, total_liabilities_cents: 0, total_equity_cents: cents, difference_cents: 0 });
  const longRead: SpanStatementsRead = {
    from: long.from, through: longToday,
    books: [{ id: PINE.id, name: PINE.name, type: 'sole_prop', revenue: [{ code: '4110', name: 'Ferry commissions', cents: 1_000 }], expenses: [], equity: [], unclassified: [] }],
    cash_flows: [{ key: PINE.id, rows: [cashRowOf(P_CHECK)], months: [{ month: '2034-03', cash_debits_cents: 1_000, cash_credits_cents: 0, lines: [cashLine(P_COMM, 0, 1_000)] }] }, { key: PERSONAL_FLOW_KEY, rows: [], months: [] }],
  };
  const longFlow = cashFlowOf({ key: PINE.id, books: [refOf(PINE)], read: longRead, sheets: { days: [{ day: FIRST_DAY, books: [pineSheet(500_000)] }, { day: longToday, books: [pineSheet(501_000)] }], bank: [] }, days: balanceSheetDaysOf(long, longToday) });
  assert.deepEqual(longFlow.heads, ['Mar 2033', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar 2034', TOTAL_WORD]);
  assert.deepEqual(flowWordsOf(longFlow).rows, [
    `Cash at the start · ${Array<string>(13).fill('$5,000.00').join(' · ')} · $5,000.00`,
    `Revenue in · ${Array<string>(12).fill('$0.00').join(' · ')} · +$10.00 in · +$10.00 in`,
    `= Cash at the end · ${Array<string>(12).fill('$5,000.00').join(' · ')} · $5,010.00 · $5,010.00`,
  ]);
  // ANOTHER BOOK'S ACCOUNT: Oak's entry on Pine's expense — under Other in and out, with Pine's name, after Oak's own.
  const crossed = await readsOver([...LEDGER, E_CROSS]);
  assert.deepEqual(flowOpensOf(flowOf(crossed, PERSONAL_FLOW_KEY), 'Other in and out'), ['Oak wages · $0.00 · +$2,500.00 in · +$2,500.00 in', 'Broker fees · $0.00 · -$15.00 out · -$15.00 out', 'Field trips · Pine studio · $0.00 · -$30.00 out · -$30.00 out']);
  assert.equal(flowWordsOf(flowOf(crossed, PERSONAL_FLOW_KEY)).rows[4], '= Cash at the end · $3,280.00 · $5,665.00 · $5,665.00');
  // NO CASH ROW: its words, nothing else.
  const r = await MAIN;
  const untied: Reads = { ...r, span: { ...spanOf(r), cash_flows: spanOf(r).cash_flows.map((f) => (f.key === PINE.id ? { ...f, rows: [], months: [] } : f)) } };
  assert.deepEqual(flowWordsOf(flowOf(untied, PINE.id)), { heads: [], rows: [], nothing: NO_CASH_ROW_WORDS });
  assert.deepEqual(drawnFlowOf(drawnFlowHtml({ kind: 'ok', value: flowOf(untied, PINE.id) })), { heads: [], rows: [], nothing: NO_CASH_ROW_WORDS });
  // TRUTHOFF-01 (2026-12-21): the first tie's words with one book's cash flow (no “both books”) were pinned here, and left with One truth.
  // NO BOOKS DAY: a wholly future span.
  const future = await readsOver(LEDGER, { from: '2033-04-21', to: '2033-05-31' });
  assert.equal(future.span, null, 'the span statements not asked');
  assert.deepEqual(flowWordsOf(flowOf(future, PINE.id)), { heads: [], rows: [], nothing: NOTHING_IN_DATES_WORDS });
  // A MONTH OUT OF BALANCE: the end is the cash's own (TRUTHOFF-01, 2026-12-21: re-pointed — One truth said the month until then).
  const odd = await readsOver([...LEDGER, E_ODD]);
  assert.deepEqual(flowWordsOf(flowOf(odd, PINE.id)).rows.slice(1, 2).concat(flowWordsOf(flowOf(odd, PINE.id)).rows.slice(-1)), ['Revenue in · +$1,500.00 in · +$640.00 in · +$2,140.00 in', '= Cash at the end · $5,300.00 · $5,990.00 · $5,990.00']);
  // TRUTHOFF-01 (2026-12-21): One truth's line for the month (cash flow out by its difference) was pinned here, and left with it.
});

// ── S6 · NO BOOKS DAY ────────────────────────────────────────────────────────
// TRUTHOFF-01 (2026-12-21): re-pointed — S6 · ONE TRUTH until then; One truth is off /home, and its tests left with it.

// TRUTHOFF-01 (2026-12-21): 'S6 ONE TRUTH' (the four ties first, each holding, then WORTH-01's lines — drawn as worked) stood here and left with One truth (PINS-01).

// TRUTHOFF-01 (2026-12-21): 'S6 EACH TIE BROKEN' (each of the four ties ! with its figures) stood here and left with One truth (PINS-01).

test('S6 A WHOLLY FUTURE SPAN — no books day: the balance sheet one column, Today; the P&L’s actuals $0.00; the cash flow its words (TRUTHOFF-01, 2026-12-21: re-pointed — S6 THE WORDS FOLLOW THE BOOKS until then: the ties’ words by the books, and here no tie, One truth WORTH-01’s lines alone; they left with One truth)', async () => {
  // TRUTHOFF-01 (2026-12-21): the ties' words by the books — no put in, put in on your books, no Business book, two Business books — were pinned here, and left with One truth's four ties.
  // A WHOLLY FUTURE SPAN: no books day — the balance sheet one column; the P&L's actuals $0.00; the cash flow its words (and no tie, until TRUTHOFF-01, 2026-12-21).
  const future = await readsOver(LEDGER, { from: '2033-04-21', to: '2033-05-31' });
  assert.equal(future.days.first, null);
  // TRUTHOFF-01 (2026-12-21): no tie, and the state's One truth WORTH-01's lines alone, were pinned here; the state holds none since.
  const state = stateOf(future);
  const [pine, personal] = sectionsOf(state);
  assert.deepEqual(pnlWordsOf(okCard(pine.pnl)), [
    '# Travel commissions', 'Ferry commissions · $1,000.00 · $0.00 · -$1,000.00',
    '# Subscriptions', 'Lantern club · $400.00 · $0.00 · -$400.00',
    '# Other revenue', 'Odd sales · $50.00 · $0.00 · -$50.00',
    '= Total revenue · $1,450.00 · $0.00 · -$1,450.00',
    '# Costs', 'Cost of revenue › · $120.00 · $0.00 · $120.00', 'Operating costs › · $800.00 · $0.00 · $800.00', 'Travel › · $150.00 · $0.00 · $150.00',
    '= LLC profit · $380.00 · $0.00 · -$380.00',
  ]);
  assert.deepEqual(okCard(personal.cashFlow), { key: PERSONAL_FLOW_KEY, heads: [], rows: [], nothing: NOTHING_IN_DATES_WORDS });
  const sheet = okCard(personal.balanceSheet);
  assert.deepEqual(sheet.heads, { first: null, second: 'Today' });
  const html = drawnSections(state); // DASH-07 (2027-01-01): re-pointed — the sections by themselves; the page drew them until then
  assert.ok(html.includes(`data-balance-sheet-card="personal"><div class="ts-live-ledger__row ts-live-ledger__row--head" style="grid-template-columns:minmax(0, 1fr) 96px" aria-hidden="true"><p class="ts-live-ledger__col ts-live-ledger__col--name">${ACCOUNT_HEAD_WORDS}</p><p class="ts-live-ledger__col ts-live-ledger__col--budget">Today</p></div>`), 'one column, headed Today'); // DASH-01 (2026-12-27): re-pointed — no h3 over the balance sheet (its title is its button's), and the head over the names stands before the day's; the h3 holding BALANCE_SHEET_TITLE, then the head row of Today alone, until then
  // TRUTHOFF-01 (2026-12-21): the page's lines of One truth (data-check), WORTH-01's alone, were counted here; it draws none since.
});

// ── S7 · THE PAGE ────────────────────────────────────────────────────────────

/** The home month law's own mount check, run (worth01.test.ts W5's way) over the page given. */
function mountLawOver(page: string): string[] {
  const lines = code(LAW).split('\n');
  const opens = lines.flatMap((l, i) => (l.startsWith("  const answersAt = hmAnswers.indexOf('data-answers');") ? [i] : []));
  assert.equal(opens.length, 1, 'one line opens the mount check');
  const block = lines.slice(opens[0], opens[0] + 7);
  assert.ok(block[6].startsWith("  const mainTags = [...hmAnswers.slice(hmAnswers.indexOf('<main'), hmAnswers.indexOf('</main>')).matchAll("), 'the check closes on the main’s tags');
  const js = ts.transpileModule(`{\n${block.join('\n')}\n}`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const said: string[] = [];
  new Function('hmAnswers', 'HM_ANSWERS', 'hmFail', js)(page, ANSWERS, (words: string): void => { said.push(words); });
  return said;
}

test('S7 THE MOUNT — /home mounts the Dates bar (FRAME-01, 2026-12-29: before its main, in the band over it; first in the main until then), then HomeStatements, then — for the owner alone — HomeBlog (REELS-01, 2026-12-22; nothing after HomeStatements until then), each once, each in its Suspense boundary, nothing beside them, in that order, the mount dated; the compare cards neither imported nor mounted; the home month law’s own lines pass the page and refuse the compare cards mounted again', () => {
  const page = code(ANSWERS);
  const main = page.slice(page.indexOf('<main'), page.indexOf('</main>'));
  assert.deepEqual([...main.matchAll(/<([A-Z]\w*)\b/g)].map((m) => m[1]), ['Suspense', 'HomeStatements', 'Suspense', 'HomeBlog']); // FRAME-01 (2026-12-29): re-pointed — the dates bar stands before the main, in the band over the page; ['Suspense', 'HomeDatesBar', 'Suspense', 'HomeStatements', 'Suspense', 'HomeBlog'] until then // REELS-01 (2026-12-22): re-pointed — the blog box third, in its own boundary, the owner's alone ({isAdmin && (…)}); ['Suspense', 'HomeDatesBar', 'Suspense', 'HomeStatements'] until then
  assert.equal(count(page, "import HomeStatements from '@/components/home/HomeStatements';"), 1);
  assert.match(page, /<div className="mb-6 sm:mb-8" data-home-statements-mount>\s*<Suspense>\s*<HomeStatements \/>\s*<\/Suspense>\s*<\/div>/, 'in its own boundary');
  assert.ok(page.indexOf('<HomeDatesBar />') < page.indexOf('<HomeStatements />'), 'the bar first');
  assert.equal(count(page, 'HomeCompareCards'), 0, 'the compare cards neither imported nor mounted');
  assert.ok(comments(ANSWERS).includes('STATEMENTS-02 (Alex, 2026-12-20): EACH BOOK\'S THREE STATEMENTS (TRUTHOFF-01, 2026-12-21: "AND ONE TRUTH" until'), 'the mount dated'); // TRUTHOFF-01 (2026-12-21): re-pointed — the mount's words corrected in place (", AND ONE TRUTH" until then)
  // THE LAW, in place: dated, and its own lines run.
  assert.ok(comments(LAW).includes('1. THE MOUNT on /home: /home mounts the dates bar, then the statements, then — for the owner alone — the blog box — REELS-01 (Alex, 2026-12-22): <HomeDatesBar /> then <HomeStatements /> then <HomeBlog />, each once, each in its Suspense boundary') && comments(LAW).includes('(STATEMENTS-02, Alex, 2026-12-20: <HomeDatesBar /> then <HomeStatements /> until then;')); // REELS-01 (2026-12-22): re-pointed — the clause names the blog box third, STATEMENTS-02's two dated after it; '1. THE MOUNT on /home: /home mounts the dates bar, then the statements — STATEMENTS-02 (Alex, 2026-12-20): <HomeDatesBar /> then <HomeStatements />, each once, each in its Suspense boundary' until then
  assert.deepEqual(mountLawOver(page), [], 'the page as it stands');
  const bar = '<Suspense>\n            <HomeDatesBar />\n          </Suspense>';
  assert.equal(count(page, bar), 1);
  assert.ok(page.indexOf(bar) < page.indexOf('<main'), 'FRAME-01 (2026-12-29): the bar, before the main');
  const compare = page.replace('<main className="fr-page">', '<main className="fr-page">\n          <Suspense>\n            <HomeCompareCards />\n          </Suspense>'); // FRAME-01 (2026-12-29): re-pointed — the cards put back at the head of the main; after the bar, which stood in it, until then
  const said = mountLawOver(compare);
  assert.equal(said.length, 1, said.join('\n'));
  assert.ok(said[0].startsWith(`${ANSWERS} mounts [HomeCompareCards HomeStatements HomeBlog] in its main — REELS-01 (Alex, 2026-12-22): /home mounts the dates bar, then the statements, then — for the owner alone — the blog box`), said[0]); // REELS-01 (2026-12-22): re-pointed — '[HomeDatesBar HomeCompareCards HomeStatements] in its main — STATEMENTS-02 (Alex, 2026-12-20): /home mounts the dates bar, then the statements' until then // FRAME-01 (2026-12-29): re-pointed — '[HomeDatesBar HomeCompareCards HomeStatements HomeBlog]' until then
});

test('S7 THE READS — one component holds the page’s three reads, one each: the Time tab’s over the bar, the span statements over the books’ dates (none with no books day), the balance sheets over the two days (TRUTHOFF-01, 2026-12-21: re-pointed — and today, for One truth, until then) — each held with what it answered; today the browser’s, read on mount; the views read nothing and keep no state but a line’s open', () => {
  const host = code(HOST);
  for (const reader of ['readLedger(', 'readStatements(', 'readBalanceSheets(']) assert.equal(count(host, reader), 1, `once: ${reader}`);
  assert.doesNotMatch(host, /\bfetch\(|readJson|localStorage|sessionStorage|document\.cookie/, 'no network call of its own, nothing stored');
  for (const line of [
    'const time = useLedgerRead(span);',
    'const statements = useStatementsRead(span === null || days === null ? null : statementsSpanOf(span, days));',
    'const sheets = useBalanceSheetsRead(today === null || days === null ? null : days.asked);', // TRUTHOFF-01 (2026-12-21): re-pointed — the cards' days alone (checkDaysOf(days, today) until then)
    'return held !== null && held.from === from && held.through === through ? held.read : null;',
    'return held !== null && held.key === key ? held.read : null;',
    'setToday(localToday());',
    'if (today === null || dates === null) return null;',
  ]) assert.equal(count(host, line), 1, line);
  // TRUTHOFF-01 (2026-12-21): re-pointed — the two views left (the checks' view, CHECKS_VIEW, read here too until it left with One truth).
  for (const view of [CARDS, SHEET_VIEW]) {
    assert.doesNotMatch(code(view), /\buseEffect\b|\bfetch\(|readJson|readLedger|readStatements|readBalanceSheets|useSearchParams|localStorage|sessionStorage/, `${view} reads nothing`);
  }
  assert.equal(count(code(CARDS), 'useState('), 3, 'a P&L line’s open, a cash flow line’s open and a cash flow line’s by month — nothing else'); // DASH-05 (2026-12-27): re-pointed — 2 until then: a cash flow by month draws its lines on the P&L's sheet, each opening as a cash flow's line does
  assert.doesNotMatch(code(SHEET_VIEW), /useState/, 'no state');
  assert.doesNotMatch(code(LEAF), /prisma|\bfetch\(|new Date\b|Date\.now|process\.env|from 'react'/, 'the leaf is pure');
});

test('S7 THE PAGE, DRAWN — for the Business book a section: its chip (its own name, on the dark green), a thin rule, the grid — left its P&L then its cash flow, right its balance sheet; then Personal — you: the violet chip, left your P&L, right your cash flow then your balance sheet (then One truth, until TRUTHOFF-01, 2026-12-21); two columns from 1024px, the left wider; each card’s title in it; no intro, no eyebrow, no note (DASH-01, 2026-12-27: re-pointed — a section is its name, an h2 beside a thin rule, then ONE card: three buttons, each its statement’s title, over three panes in their order — the income statement, the balance sheet, the cash flow — in the Business book’s section and in yours alike; no chip, no green typed, no grid and no sides, no title in a statement; the one line under an income statement is DASH-01’s own, not the port’s note; DASH-07, 2027-01-01: re-pointed — the sections as StatementsSectionView draws them; the page draws one card of statements in their place since)', async () => {
  const r = await MAIN;
  const state = stateOf(r);
  const html = drawnSections(state); // DASH-07 (2027-01-01): re-pointed — the sections by themselves; the page drew them until then
  assert.ok(html.startsWith('<div><section aria-label="Pine studio" class="mb-8 sm:mb-10" data-statements-section="llc">'), html.slice(0, 200)); // DASH-07 (2027-01-01): re-pointed — under a plain div; under the page's own, the live look's root, until then
  const heading = (kind: string, name: string): string => `<div class="ts-live-dash__heading"><h2 class="ts-live-dash__name" data-statements-chip="${kind}">${name}</h2><span class="ts-live-dash__rule" aria-hidden="true"></span></div>`; // DASH-01 (2026-12-27): re-pointed — a section's name is an h2 beside a thin rule; const chip, the chip's classes (white mono capitals on a rounded ground), until then
  assert.ok(html.includes(`data-statements-section="llc">${heading('llc', 'Pine studio')}<div class="ts-live-dash" data-statements-card="pnl">`), 'the LLC’s chip'); // DASH-01 (2026-12-27): re-pointed — the book's name, then its one card, open on its income statement; a paragraph in the chip's classes on a typed dark green, over a rule, until then
  assert.ok(html.includes(`data-statements-section="personal">${heading('personal', PERSONAL_EYEBROW)}<div class="ts-live-dash" data-statements-card="pnl">`), 'yours'); // DASH-01 (2026-12-27): re-pointed — as the Business book's; the chip on the titles' violet until then
  assert.ok(!comments(HOST).includes('#134e4a') && !code(HOST).includes('#134e4a') && !code(HOST).includes('bg-['), 'the green named by its page'); // DASH-01 (2026-12-27): re-pointed — the chips left, and the typed green with them: the host names no colour, in its code or its notes; its note named the green by its page (the dark green of the agreed page of /home, STATEMENTS-02) until then
  assert.equal(count(html, 'data-statements-grid'), 0, 'the grid, each section'); // DASH-01 (2026-12-27): re-pointed — no grid: a section is one card; the grid of two columns from 1024px, the left the wider, drawn twice until then
  const sections = html.split('<section aria-label="').slice(1).map((chunk) => ({
    label: chunk.slice(0, chunk.indexOf('"')),
    sides: chunk.split(' data-statements-pane="').slice(1).map((pane) => [pane.slice(0, pane.indexOf('"')), ...[...pane.matchAll(/data-statement-card="([^"]*)" data-card-state="ok"/g)].map((m) => m[1])]), tabs: [...chunk.matchAll(/data-statements-tab="([^"]*)">([^<]*)<\/button>/g)].map((m) => `${m[1]}: ${m[2]}`), // DASH-01 (2026-12-27): re-pointed — each pane and the statement it holds, and each statement's title on its button; each side of the grid, left then right, and its cards' titles, each in an h3 in its card, until then
  }));
  assert.deepEqual(sections, [
    { label: 'Pine studio', sides: [['pnl', 'pnl'], ['balance-sheet', 'balance-sheet'], ['cash-flow', 'cash-flow']], tabs: [`pnl: ${PNL_TITLE}`, `balance-sheet: ${BALANCE_SHEET_TITLE}`, `cash-flow: ${CASH_FLOW_TITLE}`] }, // DASH-01 (2026-12-27): re-pointed — [['left', pnl, cash-flow], ['right', balance-sheet]], each with its title, until then
    { label: PERSONAL_EYEBROW, sides: [['pnl', 'pnl'], ['balance-sheet', 'balance-sheet'], ['cash-flow', 'cash-flow']], tabs: [`pnl: ${PNL_TITLE}`, `balance-sheet: ${BALANCE_SHEET_TITLE}`, `cash-flow: ${CASH_FLOW_TITLE}`] }, // DASH-01 (2026-12-27): re-pointed — [['left', pnl], ['right', cash-flow, balance-sheet]], each with its title, until then
    // TRUTHOFF-01 (2026-12-21): One truth's section, titled CHECKS_TITLE, stood here, last; it left the page.
  ]);
  assert.ok(html.includes('data-balance-sheet-card="book-pine"') && html.includes('data-balance-sheet-card="personal"'), 'each balance sheet in its book’s section');
  assert.ok(html.endsWith('</section></div>'), 'the Personal section last'); // TRUTHOFF-01 (2026-12-21): re-pointed — One truth last until then
  assert.doesNotMatch(html, /ts-post-section__eyebrow|ts-post-section__intro|ts-post-card__eyebrow|ts-post-card__note/, 'no eyebrow, no intro, no note');
  // The cards drawn as their leaves work them.
  const [pine, personal] = sectionsOf(state);
  assert.deepEqual(pnlWordsOf(okCard(pine.pnl)), PINE_PNL);
  assert.deepEqual(pnlWordsOf(okCard(personal.pnl)), YOUR_PNL);
  assert.deepEqual(flowWordsOf(okCard(pine.cashFlow) as CashFlow), PINE_CASH); // DASH-05 (2026-12-27): re-pointed — named: a section's cash flow may be one by month, and a page asked for no month holds none
  assert.deepEqual(flowWordsOf(okCard(personal.cashFlow) as CashFlow), PERSONAL_CASH); // DASH-05 (2026-12-27): re-pointed — named, as the line above
  assert.deepEqual(okCard(pine.balanceSheet).heads, { first: 'Mar 1, 2033', second: 'Today' });
});

test('S7 THE READ STATES — the balance sheets reading: the loading words once; failed: their words once, nothing else; the Time tab reading or failed: in each P&L, the cash flows and balance sheets drawn; the span read failed: in each P&L and each cash flow — its words (TRUTHOFF-01, 2026-12-21: re-pointed — and in One truth, until then), never a zero, never a budget without its actual; both failed: the Time tab’s first; dates the bar refuses: nothing drawn (DASH-07, 2027-01-01: re-pointed — the page reading, and not read, is said once in its one card, in the table’s place; each statement’s own state is read off its section) (DASH-08, 2027-01-01: re-pointed — the card’s Export panel stands after it, shut and empty)', async () => {
  const r = await MAIN;
  // DASH-07 (2027-01-01): re-pointed — the page is its one card, which stands and says the words once, with no table and no figure; the words in a line of their own, and nothing else, until then.
  const saidInTheCard = (state: HomeStatementsState, said: string, words: string): void => {
    const html = drawnPage(state);
    assert.ok(html.startsWith(`<div data-home-statements="${state.kind}"><section aria-label="${REPORT_TITLE}" class="fr-block fr-report"`) && html.endsWith('</section><dialog aria-label="Export report" class="fr-dialog" data-frame-dialog="export"></dialog></div>'), html.slice(0, 200)); // DASH-08 (2027-01-01): re-pointed — the card the last thing on the page until then
    assert.deepEqual([count(html, said), count(html, words)], [1, 1], 'the words, once');
    assert.doesNotMatch(html, /<table|data-report-row|\$\d/, 'no table and no figure');
  };
  saidInTheCard(stateOf(r, { sheets: null }), `<p class="fr-none">${LEDGER_LOADING_WORDS}</p>`, LEDGER_LOADING_WORDS);
  const sheetsWords = statementFailedWords('made-up: the balance sheets were not read');
  saidInTheCard(stateOf(r, { sheets: { ok: false, words: sheetsWords } }), `<p class="fr-none fr-down" role="alert">${sheetsWords}</p>`, sheetsWords);
  const timeWords = 'made-up: the Time tab was not read';
  const spanWords = statementFailedWords('made-up: the span was not read');
  // TRUTHOFF-01 (2026-12-21): re-pointed — each section's three cards (and One truth's, 'truth …', last, until then).
  const kinds = (state: HomeStatementsState): string[] => sectionsOf(state).flatMap((s) => [`${s.key} pnl ${s.pnl.kind}`, `${s.key} cash ${s.cashFlow.kind}`, `${s.key} sheet ${s.balanceSheet.kind}`]);
  const timeReading = stateOf(r, { time: null });
  assert.deepEqual(kinds(timeReading), [`${PINE.id} pnl reading`, `${PINE.id} cash ok`, `${PINE.id} sheet ok`, 'personal pnl reading', 'personal cash ok', 'personal sheet ok']);
  assert.equal(count(drawnSections(timeReading), LEDGER_LOADING_WORDS), 2, 'each card that waits says so'); // TRUTHOFF-01 (2026-12-21): re-pointed — the two P&Ls (and One truth, three, until then) // DASH-07 (2027-01-01): re-pointed — in the sections by themselves; in the page until then
  const timeFailed = stateOf(r, { time: { ok: false, words: timeWords } });
  assert.deepEqual(kinds(timeFailed), [`${PINE.id} pnl failed`, `${PINE.id} cash ok`, `${PINE.id} sheet ok`, 'personal pnl failed', 'personal cash ok', 'personal sheet ok']);
  assert.deepEqual(sectionsOf(timeFailed)[0].pnl, { kind: 'failed', words: [timeWords] });
  // TRUTHOFF-01 (2026-12-21): the state's One truth, failed in the Time tab's words, was pinned here; the state holds none since.
  const spanFailed = stateOf(r, { span: { ok: false, words: spanWords } });
  assert.deepEqual(kinds(spanFailed), [`${PINE.id} pnl failed`, `${PINE.id} cash failed`, `${PINE.id} sheet ok`, 'personal pnl failed', 'personal cash failed', 'personal sheet ok']);
  assert.deepEqual(sectionsOf(spanFailed)[1].cashFlow, { kind: 'failed', words: [spanWords] });
  const both = stateOf(r, { time: { ok: false, words: timeWords }, span: { ok: false, words: spanWords } });
  assert.deepEqual(sectionsOf(both)[0].pnl, { kind: 'failed', words: [timeWords, spanWords] }, 'the Time tab’s first');
  const bothHtml = drawnSections(both); // DASH-07 (2027-01-01): re-pointed — the sections by themselves; the page drew them until then
  assert.doesNotMatch(bothHtml.slice(0, bothHtml.indexOf('data-statement-card="balance-sheet"')), /\$\d/, 'no figure in a P&L whose read failed'); // DASH-01 (2026-12-27): re-pointed — the balance sheet follows the income statement in a book's card, so the P&L ends at the first balance sheet; cut at the first cash flow until then, which stood under the Business book's P&L
  // DATES THE BAR REFUSES: nothing drawn — the bar says it.
  const refused = homeStatementsStateOf({ dates: homeDatesOf({ from: 'soon', to: BAR.to }, TODAY), today: TODAY, time: null, span: null, sheets: null });
  assert.deepEqual(refused, { kind: 'refused' });
  assert.equal(drawnPage(refused), '');
});

test('S7 WHAT LEFT — the P&L’s intro is gone from its leaf and every view; the stale words of /home’s holdings re-said, each with its dated note: no Net worth read, no Homebase vs Travel', () => {
  assert.ok(!('STATEMENT_INTRO' in statementCard), 'the intro is no export');
  assert.doesNotMatch(code(CARD_LEAF), /STATEMENT_INTRO/);
  // TRUTHOFF-01 (2026-12-21): re-pointed — the checks' view (CHECKS_VIEW) read here too, until it left with One truth.
  for (const view of [HOST, CARDS, SHEET_VIEW, ANSWERS]) assert.doesNotMatch(code(view), /STATEMENT_INTRO|STATEMENT_EYEBROW|STATEMENT_TITLE/, `${view}: no intro, no eyebrow, no section title`);
  // Each file's prose through its reader (TEST-TRUTH-01): a markdown file through code(), as pins01, previewdb01 and toolLaw read
  // these two; a source file's notes through comments(). A phrase gone is gone from both halves.
  const stale: readonly { readonly file: string; readonly text: string; readonly now: readonly string[]; readonly gone: string }[] = [
    { file: 'CLAUDE.md', text: code('CLAUDE.md'), now: ["`/home` holds each book's three statements under the one Dates bar (STATEMENTS-02, 2026-12-20)", 'Homebase vs Travel and a Net worth read are no longer on it'], gone: 'holds PERSONAL (Homebase next to Travel' },
    { file: 'README.md', text: code('README.md'), now: ['`/home` holds the three statements of each book under the one Dates bar (STATEMENTS-02, 2026-12-20)', 'Homebase vs Travel and a Net worth read are no longer on it'], gone: 'holds Personal (Homebase next to Travel' },
    { file: 'src/app/home/page.tsx', text: comments('src/app/home/page.tsx'), now: ["STATEMENTS-02 (Alex, 2026-12-20): it holds each book's three statements", 'with no Homebase vs Travel', 'and no Net worth read'], gone: 'COMPARE-01 (Alex, 2026-12-11): it holds' },
    { file: 'src/components/shell/TheSheet.tsx', text: comments('src/components/shell/TheSheet.tsx'), now: ['FAMILY_READS — none now, STATEMENTS-02 (2026-12-20)'], gone: 'FAMILY_READS — Income, Net worth:' },
    { file: 'src/components/ui/UtilitiesMenu.tsx', text: comments('src/components/ui/UtilitiesMenu.tsx'), now: ['STATEMENTS-02 (2026-12-20): none is left'], gone: 'they stay here until they' },
    { file: 'src/lib/toolRegistry.ts', text: comments('src/lib/toolRegistry.ts'), now: ['while any is left — none is (STATEMENTS-02, 2026-12-20'], gone: 'until they move onto /home — the rail' },
  ];
  for (const { file, text, now, gone } of stale) {
    for (const words of now) assert.ok(text.includes(words), `${file} says: ${words}`);
    for (const half of [code(file), comments(file)]) assert.ok(!half.includes(gone), `${file} no longer says: ${gone}`);
  }
});
