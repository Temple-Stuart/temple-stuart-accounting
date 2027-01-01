/**
 * DASH-05 (2026-12-27) — THE BALANCE SHEET AND THE CASH FLOW BY MONTH, on the income statement's columns.
 *
 * GET /api/balance-sheet/months (src/app/api/balance-sheet/months/route.ts), behind the balance sheets route's own gate — the
 * verified cookie, then the users row, 401 and 404 before any other read — answers every book's asset and liability lines at the
 * end of each calendar month of a span, over the balance sheet's one read a month at a time;
 * src/components/home/balanceSheetReads.ts readBalanceSheetMonths checks the answer whole; the pure leaf
 * src/lib/home/balanceSheetCard.ts draws every card by month — each month, Start, Change — from the one working its two days'
 * cards are drawn from, and holds the last month read to the balance sheet of the same day (balanceSheetCardsByMonthOf); the pure
 * leaf src/lib/home/homeStatements.ts puts a cash flow on the same month columns (monthColumnsOf, cashFlowByMonthOf);
 * src/components/home/HomeStatements.tsx asks for the month-ends when the dates touch two calendar months or more;
 * src/components/home/HomeStatementCard.tsx and src/components/home/HomeBalanceSheets.tsx draw both on the income statement's
 * one sheet.
 *
 *   N1 THE ROUTE, BY CONTENT · N1 THE ROUTE, RUN · N2 THE READER · N3 THE CARDS BY MONTH · N3 REFUSED BY NAME ·
 *   N4 THE CASH FLOW BY MONTH · N5 THE PAGE'S STATE · N5 THE HOST, RUN · N6 DRAWN
 *
 * Made-up everything: the users, their books, the accounts, the entries, the days, the cents and the key the cookie is signed
 * under. No database, no browser, no network. It pins this step's own files; middleware.ts is read by name only.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
Object.assign(globalThis, { React }); // the views' JSX reads React as a global under tsx (monthCards01.test.ts's way)
import { code, functionBody } from '../sourceText';
import { signCookie, verifyCookie } from '../cookie-auth';
import * as statements from '../books/statements';
import * as statementsRead from '../books/statementsRead';
import * as balanceSheetCard from '../home/balanceSheetCard';
import {
  BalanceSheetCardError, balanceSheetCardsByMonthOf, balanceSheetCardsOf, balanceSheetDaysOf, balanceTieWords,
  type BalanceMonthRead, type BalanceMonthsRead, type BalanceSheetCard, type BalanceSheetCardErrorCode, type BalanceSheetCardRow, type BalanceSheetMonthCard,
  type BalanceSheetMonthCards, type BalanceSheetMonthRow, type BalanceSheetRead,
} from '../home/balanceSheetCard';
import type { CompareRead } from '../home/compareCards';
import { NOTHING_IN_DATES_WORDS } from '../home/compareCards';
import * as dashboardPages from '../home/dashboardPages'; // DASH-09 (2027-01-02): the leaf of the Dashboard's pages, which the host reads its address by
import * as homeDates from '../home/homeDates';
import { homeDatesOf, type HomeSpan } from '../home/homeDates';
import * as homeStatements from '../home/homeStatements';
import {
  HomeStatementsError, NO_CASH_ROW_WORDS, PERSONAL_FLOW_KEY, cashFlowByMonthOf, cashFlowOf, monthColumnsOf, spanMonthsOf,
  type BookRef, type CashFlow, type CashFlowByMonth, type CashFlowMonthFigure, type CashFlowMonthRow, type CashFlowRead, type CashLineRead, type SpanMonthsRead, type SpanStatementsRead,
} from '../home/homeStatements';
import type { MonthCardAmount } from '../home/monthCards';
import * as statementCard from '../home/statementCard';
import { statementFailedWords, type StatementLine } from '../home/statementCard';
import * as ledger from '../operations/ledger';
import { SIGNED_OUT_WORDS, type Read } from '@/components/workbench/operations/week/weekReads';
import { balanceMonthsAnswerOf, readBalanceSheetMonths } from '@/components/home/balanceSheetReads';
import * as homeBalanceSheets from '@/components/home/HomeBalanceSheets';
import { BalanceSheetCardView, type BalanceSheetMonthView, type BalanceSheetView } from '@/components/home/HomeBalanceSheets';
import * as homeReportCard from '@/components/home/HomeReport';
import * as homeStatementCard from '@/components/home/HomeStatementCard';
import { CashFlowCard, PNL_SHEET, pnlColumnsOf, type CardState } from '@/components/home/HomeStatementCard';
import { StatementsSectionView, homeStatementsByMonthStateOf, homeStatementsStateOf, type HomeStatementsState, type StatementsSection } from '@/components/home/HomeStatements';

const ROUTE = 'src/app/api/balance-sheet/months/route.ts';
const HOST = 'src/components/home/HomeStatements.tsx';
const CARDS = 'src/components/home/HomeStatementCard.tsx';
const SHEET_VIEW = 'src/components/home/HomeBalanceSheets.tsx';
const MIDDLEWARE = 'src/middleware.ts';
const count = (text: string, piece: string): number => text.split(piece).length - 1;
const squash = (text: string): string => text.replace(/\s+/g, ' ').trim();
const unescape = (html: string): string => html.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
process.env.JWT_SECRET = 'dash05 made-up key'; // the cookie's key for this run, made up — set outright, never defaulted

// ── N1's world: made-up users, books, chart rows and entries ─────────────────

interface User { readonly id: string; readonly email: string }
interface Book { readonly id: string; readonly userId: string; readonly name: string; readonly entity_type: string }
interface Coa { readonly book: Book; readonly code: string; readonly name: string; readonly type: string }
/** An entry of two lines, each on its own account whatever book that is in. */
interface Entry { readonly user: User; readonly day: string; readonly debit: Coa; readonly credit: Coa; readonly cents: number; readonly closing: boolean; readonly reversal: boolean; readonly reversedBy: string | null }

const WREN: User = { id: 'user-wren', email: 'wren@made-up' };
const HERON: User = { id: 'user-heron', email: 'heron@made-up' };
/** A user with no book. */
const DIPPER: User = { id: 'user-dipper', email: 'dipper@made-up' };
const USERS: readonly User[] = [HERON, WREN, DIPPER];

const DAIRY: Book = { id: 'book-dairy', userId: WREN.id, name: 'Bracken dairy', entity_type: 'sole_prop' };
/** A book of nothing: no account, no entry. */
const BARN: Book = { id: 'book-barn', userId: WREN.id, name: 'Empty barn', entity_type: 'personal' };
const FLINT: Book = { id: 'book-flint', userId: WREN.id, name: 'Flint desk', entity_type: 'trading' };
const WILLOW: Book = { id: 'book-willow', userId: WREN.id, name: 'Willow cottage', entity_type: 'personal' };
/** Another user's book, first by name. */
const FERRY: Book = { id: 'book-ferry', userId: HERON.id, name: 'Amber ferry', entity_type: 'sole_prop' };
const USER_BOOKS: readonly Book[] = [WILLOW, FERRY, FLINT, DAIRY, BARN];

const chart = (book: Book, saved: string, name: string, type: string): Coa => ({ book, code: saved, name, type });
const D_BANK = chart(DAIRY, '1015', 'Dairy checking', 'asset');
const D_LOAN = chart(DAIRY, '2040', 'Churn loan', 'liability');
const D_CAPITAL = chart(DAIRY, '3010', 'Dairy capital', 'equity');
const D_SALES = chart(DAIRY, '4120', 'Cheese sales', 'revenue');
const D_HAY = chart(DAIRY, '5220', 'Hay', 'expense');
const W_BANK = chart(WILLOW, '1016', 'Cottage checking', 'asset');
const W_CARD = chart(WILLOW, '2130', 'Cottage card', 'liability');
const W_WAGES = chart(WILLOW, '4010', 'Wages', 'revenue');
const W_FOOD = chart(WILLOW, '6300', 'Groceries', 'expense');
const F_CASH = chart(FLINT, '1017', 'Desk cash', 'asset');
const F_GAINS = chart(FLINT, '4220', 'Option gains', 'revenue');
const F_LOSSES = chart(FLINT, '5090', 'Option losses', 'expense');
const X_BANK = chart(FERRY, '1018', 'Ferry checking', 'asset');
const X_FARES = chart(FERRY, '4190', 'Fares', 'revenue');

const post = (user: User, day: string, debit: Coa, credit: Coa, cents: number, more: Partial<Pick<Entry, 'closing' | 'reversal' | 'reversedBy'>> = {}): Entry =>
  ({ user, day, debit, credit, cents, closing: false, reversal: false, reversedBy: null, ...more });

/** The span: from inside one December through mid-March, over a year's end and a leap February — four calendar months. */
const FROM = '2035-12-09';
const THROUGH = '2036-03-17';
const ENTRIES: readonly Entry[] = [
  post(WREN, '2035-06-02', D_BANK, D_CAPITAL, 150_000), // half a year before the span: a balance holds all that came before it
  post(WREN, '2035-10-20', D_BANK, D_LOAN, 80_000),
  post(WREN, '2035-12-20', W_BANK, W_WAGES, 60_000),
  post(WREN, '2035-12-31', D_BANK, D_SALES, 12_340), // a month's last day: in that month's end
  post(WREN, '2035-12-31', D_SALES, D_CAPITAL, 12_340, { closing: true }), // the closing entry
  post(WREN, '2036-01-01', D_HAY, D_BANK, 4_500), // the next month's first day: in the next one's, not in December's
  post(WREN, '2036-01-10', D_HAY, D_BANK, 900, { reversedBy: 'made-up' }), // reversed: out
  post(WREN, '2036-02-03', D_BANK, D_HAY, 900, { reversal: true }), // and its reversal, a month later: out
  post(WREN, '2036-01-15', W_FOOD, W_CARD, 2_345), // the card's first line: December's end holds no line of it
  post(HERON, '2036-01-05', X_BANK, X_FARES, 66_600),
  post(HERON, '2036-01-06', D_HAY, D_BANK, 7_000), // another user's entry on the caller's account: out
  post(WREN, '2036-02-10', D_LOAN, W_BANK, 5_000), // one entry over two books: each line in its own account's
  post(WREN, '2036-02-20', F_LOSSES, F_CASH, 1_250), // an asset below nothing
  post(WREN, '2036-02-29', D_LOAN, D_BANK, 30_000), // a leap day
  post(WREN, '2036-03-16', D_BANK, D_SALES, 7_000),
  post(WREN, THROUGH, F_CASH, F_GAINS, 9_900), // the span's last day: in
  post(WREN, '2036-03-18', D_BANK, D_SALES, 8_800), // the day after it: out
];

const held = (saved: string, name: string, cents: number): StatementLine => ({ code: saved, name, cents });
/** Each month of the span and the day its lines run through: its own last — February's the leap day — and the span's on the last. */
const MONTH_ENDS = [['2035-12', '2035-12-31'], ['2036-01', '2036-01-31'], ['2036-02', '2036-02-29'], ['2036-03', THROUGH]] as const;
type Sides = readonly [readonly StatementLine[], readonly StatementLine[]];
const byEnd = (...ends: readonly [Sides, Sides, Sides, Sides]): BalanceMonthRead[] => MONTH_ENDS.map(([month, through], i) => ({ month, through, assets: ends[i][0], liabilities: ends[i][1] }));
/** What the route must answer the caller over the span: every book of the caller's, by name, at every month's end. */
const ANSWERED = {
  from: FROM,
  through: THROUGH,
  books: [
    { id: DAIRY.id, name: DAIRY.name, months: byEnd(
      [[held('1015', 'Dairy checking', 242_340)], [held('2040', 'Churn loan', 80_000)]],
      [[held('1015', 'Dairy checking', 237_840)], [held('2040', 'Churn loan', 80_000)]],
      [[held('1015', 'Dairy checking', 207_840)], [held('2040', 'Churn loan', 45_000)]],
      [[held('1015', 'Dairy checking', 214_840)], [held('2040', 'Churn loan', 45_000)]],
    ) },
    { id: BARN.id, name: BARN.name, months: byEnd([[], []], [[], []], [[], []], [[], []]) },
    { id: FLINT.id, name: FLINT.name, months: byEnd([[], []], [[], []], [[held('1017', 'Desk cash', -1_250)], []], [[held('1017', 'Desk cash', 8_650)], []]) },
    { id: WILLOW.id, name: WILLOW.name, months: byEnd(
      [[held('1016', 'Cottage checking', 60_000)], []],
      [[held('1016', 'Cottage checking', 60_000)], [held('2130', 'Cottage card', 2_345)]],
      [[held('1016', 'Cottage checking', 55_000)], [held('2130', 'Cottage card', 2_345)]],
      [[held('1016', 'Cottage checking', 55_000)], [held('2130', 'Cottage card', 2_345)]],
    ) },
  ],
};

/** The read's clauses: the caller, live entries alone, the book's own accounts, the day it runs through — and no closing entry left out. */
const CLAUSES = ['je."userId" = ?', 'je.is_reversal = false', 'je.reversed_by_entry_id IS NULL', 'coa.entity_id IN (?)', 'je.date <= ?::date'];
interface Asked { readonly user: unknown; readonly book: unknown; readonly through: unknown }
/** The WHERE a read handed over, as what it asks: each clause by its own text, each ? the next value. A clause this stand-in does not know is a failure — nothing kept or dropped by a guess. */
function whereAsked(where: { readonly sql: string; readonly values: readonly unknown[] }): Asked {
  assert.deepEqual(where.sql.split(' AND '), CLAUSES, 'the balance sheet read’s own clauses, each once, in its order');
  assert.equal(where.values.length, 3, 'a value for every ?');
  const [user, book, through] = where.values;
  return { user, book, through };
}

interface World {
  /** The cookie the request carries; null — none. */
  readonly cookie: string | null;
  /** When set, the books' reads fail with it. */
  readonly lost: Error | null;
  /** Every read, in order: the cookie, then each query by its name. */
  readonly calls: string[];
  /** What each query was asked. */
  readonly asked: unknown[];
  /** The rows' reads still waiting, and the most that ever waited at once. */
  readonly waiting: { now: number; most: number };
  /** Each fault the route answered through failClosedResponse. */
  readonly faults: unknown[];
}
const worldOf = (cookie: string | null, lost: Error | null = null): World => ({ cookie, lost, calls: [], asked: [], waiting: { now: 0, most: 0 }, faults: [] });
const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** A database that holds the made-up world — the users row, the books and the one summed-rows read, and nothing else: another query is a failure. */
function prismaOf(world: World) {
  const note = (call: string, args: unknown): void => { world.calls.push(call); world.asked.push(args); };
  return {
    users: {
      findFirst: async (args: { readonly where: { readonly email: string } }): Promise<User | null> => {
        note('users.findFirst', args);
        const found = USERS.find((user) => user.email === args.where.email);
        return found === undefined ? null : found;
      },
    },
    entities: {
      findMany: async (args: { readonly where: Readonly<Record<string, unknown>>; readonly select: Readonly<Record<string, unknown>> }) => {
        note('entities.findMany', args);
        // As the database reads a where: every key a column, every value that column's; none, every book.
        const found = USER_BOOKS.filter((book) => Object.entries(args.where).every(([key, value]) => (book as unknown as Record<string, unknown>)[key] === value));
        return found.sort((a, b) => byText(a.name, b.name) || byText(a.id, b.id)).map((book) => Object.fromEntries(Object.keys(args.select).map((key) => [key, (book as unknown as Record<string, unknown>)[key]])));
      },
    },
    $queryRaw: async (strings: TemplateStringsArray, ...holes: unknown[]): Promise<unknown> => {
      assert.ok(squash(strings.join('?')).includes('GROUP BY coa.id, coa.code, coa.name, coa.account_type'), 'the one summed-rows read, and no other text');
      assert.equal(holes.length, 1, 'one hole — its WHERE');
      const asked = whereAsked(holes[0] as { readonly sql: string; readonly values: readonly unknown[] });
      note('$queryRaw', asked);
      world.waiting.now += 1;
      world.waiting.most = Math.max(world.waiting.most, world.waiting.now);
      await new Promise<void>((resolve) => setImmediate(resolve));
      world.waiting.now -= 1;
      if (world.lost !== null) throw world.lost;
      const sums = new Map<Coa, { debits: number; credits: number }>();
      for (const entry of ENTRIES) {
        if (entry.user.id !== asked.user || entry.reversal || entry.reversedBy !== null || entry.day > String(asked.through)) continue;
        for (const [account, side] of [[entry.debit, 'debits'], [entry.credit, 'credits']] as const) {
          if (account.book.id !== asked.book) continue;
          const known = sums.get(account);
          const sum = known === undefined ? { debits: 0, credits: 0 } : known;
          sums.set(account, sum);
          sum[side] += entry.cents;
        }
      }
      return [...sums.entries()].sort(([a], [b]) => byText(a.code, b.code)).map(([account, sum]) => ({ code: account.code, name: account.name, type: account.type, debits: String(sum.debits), credits: String(sum.credits) }));
    },
  };
}

interface Answer { readonly status: number; readonly body: Record<string, unknown> }
/** The route's eight imports, whole and in order. */
const IMPORTS = [
  "import { NextRequest, NextResponse } from 'next/server';",
  "import { failClosedResponse } from '@/lib/http/failClosedResponse';",
  "import { prisma } from '@/lib/prisma';",
  "import { getVerifiedEmail } from '@/lib/cookie-auth';",
  "import { balanceSheetOf, type StatementLine } from '@/lib/books/statements';",
  "import { readOwnAccountRows } from '@/lib/books/statementsRead';",
  "import { spanMonthsOf } from '@/lib/home/homeStatements';",
  "import { spanInput } from '@/lib/operations/ledger';",
];
const compiled = (source: string): string => ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React } }).outputText;
let routeJs: string | null = null;
/** The route's own code, compiled and run over its imports: the database and the gate's helper stood in, the books' read and rules, the months and the span rule the real ones. */
function routeOf(world: World): { readonly GET: (request: unknown) => Promise<Answer> } {
  const hand = (name: string): unknown => {
    switch (name) {
      case 'next/server': return { NextResponse: { json: (body: Record<string, unknown>, init: { readonly status: number } | undefined): Answer => ({ status: init === undefined ? 200 : init.status, body }) } };
      case '@/lib/http/failClosedResponse': return { failClosedResponse: (stage: string, message: string, error: unknown): Answer => { world.faults.push(error); return { status: 500, body: { error: message, stage } }; } };
      case '@/lib/prisma': return { prisma: prismaOf(world) };
      // The cookie as the gate reads it: none, or its signature checked by the real verifyCookie under the run's key.
      case '@/lib/cookie-auth': return { getVerifiedEmail: async (): Promise<string | null> => { world.calls.push('cookie'); return world.cookie === null ? null : verifyCookie(world.cookie); } };
      case '@/lib/books/statements': return statements;
      case '@/lib/books/statementsRead': return statementsRead;
      case '@/lib/home/homeStatements': return homeStatements;
      case '@/lib/operations/ledger': return ledger;
      default: throw new Error(`dash05: ${ROUTE} imports ${name}, which is not one of its eight`);
    }
  };
  if (routeJs === null) routeJs = compiled(code(ROUTE));
  const exported: Record<string, unknown> = {};
  new Function('require', 'exports', routeJs)(hand, exported);
  return exported as { GET: (request: unknown) => Promise<Answer> };
}
/** One request of the route: its query, read through request.nextUrl.searchParams. */
const ask = (world: World, query: Readonly<Record<string, string>>): Promise<Answer> => routeOf(world).GET({ nextUrl: { searchParams: new URLSearchParams(query) } });

// ── N3's world: a Business, a Trading and a Personal book, every read cut from the same dated money ──

const KILN: BookRef = { id: 'book-kiln', name: 'Marsh kiln', type: 'sole_prop' };
const QUAY: BookRef = { id: 'book-quay', name: 'Quay desk', type: 'trading' };
const REED: BookRef = { id: 'book-reed', name: 'Reed house', type: 'personal' };
const BOOKS: readonly BookRef[] = [KILN, QUAY, REED];

/** Money in (above nothing) or out of a cash account, and the account the entry's other line is on. */
interface Moved { readonly flow: string; readonly day: string; readonly cents: number; readonly other: Omit<CashLineRead, 'debits_cents' | 'credits_cents'> }
const on = (book: BookRef, saved: string, name: string, type: string, normal: string): Moved['other'] => ({ book_id: book.id, code: saved, name, type, normal });
const TILES = on(KILN, '4150', 'Tile sales', 'revenue', 'C');
const CLAY = on(KILN, '6110', 'Clay', 'expense', 'D');
const DRAWN = on(KILN, '3200', 'Kiln drawings', 'equity', 'D');
const GLAZE = on(KILN, '1190', 'Glaze deposit', 'asset', 'D');
const LOAN = on(KILN, '2210', 'Kiln loan', 'liability', 'C');
const WAGES = on(REED, '4010', 'Wages', 'revenue', 'C');
const DRAWS = on(REED, '4700', 'Draws from the kiln', 'revenue', 'C');
const FOOD = on(REED, '8110', 'Groceries', 'expense', 'D');
const kiln = (day: string, cents: number, other: Moved['other']): Moved => ({ flow: KILN.id, day, cents, other });
const reed = (day: string, cents: number, other: Moved['other']): Moved => ({ flow: PERSONAL_FLOW_KEY, day, cents, other });
const MONEY: readonly Moved[] = [
  kiln('2041-09-20', 8_000, TILES),
  kiln('2041-10-03', -4_200, CLAY), kiln('2041-10-10', -3_300, GLAZE), kiln('2041-10-31', -5_000, LOAN),
  kiln('2041-11-08', 3_300, GLAZE), kiln('2041-11-30', 800, TILES),
  kiln('2041-12-05', 6_500, TILES), kiln('2041-12-06', -2_500, DRAWN), kiln('2041-12-11', -5_000, LOAN),
  reed('2041-09-30', 1_500, WAGES), reed('2041-10-15', -2_000, FOOD), reed('2041-11-20', 750, FOOD), reed('2041-12-01', -250, FOOD), reed('2041-12-06', 2_500, DRAWS),
];

/** An account of a balance sheet: what it moved by, each on its day. */
interface Account { readonly book: BookRef; readonly side: 'assets' | 'liabilities'; readonly code: string; readonly name: string; readonly moves: readonly (readonly [string, number])[] }
const cashOf = (flow: string): (readonly [string, number])[] => MONEY.filter((m) => m.flow === flow).map((m) => [m.day, m.cents] as const);
const ACCOUNTS: readonly Account[] = [
  { book: KILN, side: 'assets', code: '1110', name: 'Kiln checking', moves: [['2041-08-02', 52_000], ...cashOf(KILN.id)] },
  { book: KILN, side: 'assets', code: '1190', name: 'Glaze deposit', moves: [['2041-10-10', 3_300], ['2041-11-08', -3_300]] }, // held through October's end alone
  { book: KILN, side: 'assets', code: '1195', name: 'Old float', moves: [['2041-07-01', 700], ['2041-07-02', -700]] }, // a line of 0 on every sheet
  { book: KILN, side: 'liabilities', code: '2210', name: 'Kiln loan', moves: [['2041-06-15', 40_000], ['2041-10-31', -5_000], ['2041-12-11', -5_000]] },
  { book: QUAY, side: 'assets', code: '1130', name: 'Quay cash', moves: [['2041-08-20', 20_000], ['2041-10-20', -25_000], ['2041-11-25', 45_000]] },
  { book: REED, side: 'assets', code: '1120', name: 'House checking', moves: [['2041-08-30', 9_000], ...cashOf(PERSONAL_FLOW_KEY)] },
  { book: REED, side: 'liabilities', code: '2320', name: 'House card', moves: [['2041-11-02', 1_275], ['2041-12-09', 300]] },
];
const added = (cents: readonly number[]): number => cents.reduce((sum, c) => sum + c, 0);
/** A book's lines on one side through a day, as its read answers them: every account with a move by then, its moves summed — one that sums to 0 a line too. */
const through = (book: BookRef, side: Account['side'], day: string): StatementLine[] => ACCOUNTS.filter((a) => a.book.id === book.id && a.side === side).flatMap((a) => {
  const moved = a.moves.filter(([moveDay]) => moveDay <= day).map(([, cents]) => cents);
  return moved.length === 0 ? [] : [held(a.code, a.name, added(moved))];
});

/** The balance sheets over some days. */
const sheetsOver = (days: readonly string[]): BalanceSheetRead => ({
  days: days.map((day) => ({
    day,
    books: BOOKS.map((book) => {
      const [assets, liabilities] = [through(book, 'assets', day), through(book, 'liabilities', day)];
      const [owns, owes] = [added(assets.map((l) => l.cents)), added(liabilities.map((l) => l.cents))];
      return { ...book, assets, liabilities, equity: [], total_assets_cents: owns, total_liabilities_cents: owes, total_equity_cents: owns - owes, difference_cents: 0 };
    }),
  })),
  bank: [],
});
/** The month-ends over a span. */
const endsOver = (from: string, last: string): BalanceMonthsRead => ({
  from, through: last,
  books: BOOKS.map((book) => ({ id: book.id, name: book.name, months: spanMonthsOf(from, last).map((m) => ({ month: m.month, through: m.through, assets: through(book, 'assets', m.through), liabilities: through(book, 'liabilities', m.through) })) })),
});
/** One cash flow over a span: its cash row, and each month's money by the account it moved. */
const flowOver = (key: string, from: string, last: string): CashFlowRead => {
  const inSpan = MONEY.filter((m) => m.flow === key && m.day >= from && m.day <= last);
  return {
    key,
    rows: [key === KILN.id ? { book_id: KILN.id, code: '1110', name: 'Kiln checking' } : { book_id: REED.id, code: '1120', name: 'House checking' }],
    months: [...new Set(inSpan.map((m) => m.day.slice(0, 7)))].map((month) => {
      const inMonth = inSpan.filter((m) => m.day.slice(0, 7) === month);
      const [ins, outs] = [inMonth.filter((m) => m.cents > 0), inMonth.filter((m) => m.cents < 0)];
      return {
        month, cash_debits_cents: added(ins.map((m) => m.cents)), cash_credits_cents: added(outs.map((m) => -m.cents)),
        lines: [...ins.map((m) => ({ ...m.other, debits_cents: 0, credits_cents: m.cents })), ...outs.map((m) => ({ ...m.other, debits_cents: -m.cents, credits_cents: 0 }))],
      };
    }),
  };
};
/** The span statements: the cash flows; no income statement line. */
const statementsOver = (from: string, last: string): SpanStatementsRead => ({
  from, through: last, books: BOOKS.map((book) => ({ ...book, revenue: [], expenses: [], equity: [], unclassified: [] })), cash_flows: [flowOver(KILN.id, from, last), flowOver(PERSONAL_FLOW_KEY, from, last)],
});
const monthsOver = (from: string, last: string): SpanMonthsRead => ({
  from, through: last, books: BOOKS.map((book) => ({ id: book.id, name: book.name, months: spanMonthsOf(from, last).map((m) => ({ month: m.month, revenue: [], expenses: [] })) })),
});
const timeOver = (bar: HomeSpan): CompareRead => ({ from: bar.from, to: bar.to, sheet: [] });

/** The dates: inside one September to inside one January — five calendar months. Today is in December, so the books are read through it, and January is after their last day. */
const BAR: HomeSpan = { from: '2041-09-14', to: '2042-01-25' };
const TODAY = '2041-12-11';
/** Dates wholly after today: no books day. */
const AHEAD: HomeSpan = { from: '2042-03-04', to: '2042-05-09' };
const DAYS = balanceSheetDaysOf(BAR, TODAY);
const SHEETS = sheetsOver(DAYS.asked);
const ENDS = endsOver(BAR.from, TODAY);
const COLUMNS = monthColumnsOf(BAR);
const cardsByMonth = (ends: BalanceMonthsRead = ENDS): BalanceSheetMonthCards => balanceSheetCardsByMonthOf(SHEETS, DAYS, COLUMNS, ends);
const kilnInput = { key: KILN.id, books: BOOKS, read: statementsOver(BAR.from, TODAY), sheets: SHEETS, days: DAYS };
const yourInput = { ...kilnInput, key: PERSONAL_FLOW_KEY };
/** The month-ends with one book's month changed. */
const withEnd = (book: BookRef, month: string, change: (m: BalanceMonthRead) => BalanceMonthRead, ends: BalanceMonthsRead = ENDS): BalanceMonthsRead =>
  ({ ...ends, books: ends.books.map((b) => (b.id !== book.id ? b : { ...b, months: b.months.map((m) => (m.month === month ? change(m) : m)) })) });

/** A card's rows, first to last: each group's rows and its Total, then the last row. */
const rowsOf = <Row,>(card: BalanceSheetCard<Row>): Row[] => [...card.groups.flatMap((g) => [...g.rows, ...(g.total === null ? [] : [g.total])]), card.bottom];
const rowText = (row: BalanceSheetMonthRow): string[] => [row.name, ...row.months.map((m) => m.text), row.start.text, row.change.text];
/** A card by month as its reader reads it: a group's name; a row's name, its months, its start and its change. */
const cardText = (card: BalanceSheetMonthCard): (string | string[])[] => [...card.groups.flatMap((g) => [g.name, ...g.rows.map(rowText), ...(g.total === null ? [] : [rowText(g.total)])]), rowText(card.bottom)];
const flowRowText = (row: CashFlowMonthRow, inner = false): string[][] => [[inner ? `· ${row.name}` : row.name, ...row.months.map((m) => m.text), row.total.text], ...row.opens.flatMap((account) => flowRowText(account, true))];
/** A cash flow by month as its reader reads it — an account a line opens into set in after it; one of words alone is a failure. */
const flowText = (flow: CashFlow | CashFlowByMonth): string[][] => ('months' in flow ? flow.rows.flatMap((row) => flowRowText(row)) : assert.fail(`the cash flow holds no months: ${String(flow.nothing)}`));
const byMonthOf = (flow: CashFlow | CashFlowByMonth): CashFlowByMonth => ('months' in flow ? flow : assert.fail(`the cash flow holds no months: ${String(flow.nothing)}`));

// ── The page's reads, and its state ──────────────────────────────────────────

const fine = <T,>(value: T): Read<T> => ({ ok: true, value });
const lost = (words: string): { readonly ok: false; readonly words: string } => ({ ok: false, words });
/** The page's other reads over some dates, every one answered. */
const readsOver = (bar: HomeSpan): Parameters<typeof homeStatementsStateOf>[0] => {
  const days = balanceSheetDaysOf(bar, TODAY);
  return { dates: homeDatesOf(bar, TODAY), today: TODAY, time: fine(timeOver(bar)), span: days.first === null ? null : fine(statementsOver(bar.from, days.second.through)), sheets: fine(sheetsOver(days.asked)) };
};
const sectionsOf = (state: HomeStatementsState): readonly StatementsSection[] => (state.kind === 'ok' ? state.sections : assert.fail(`the statements are ${state.kind}`));
const okOf = <T,>(card: CardState<T>): T => (card.kind === 'ok' ? card.value : assert.fail(`the card is ${JSON.stringify(card)}`));
const kindsOf = (state: HomeStatementsState): string[][] => sectionsOf(state).map((s) => [s.pnl.kind, s.balanceSheet.kind, s.cashFlow.kind]);

// ── Drawing, and a component run ─────────────────────────────────────────────

const htmlOf = (node: React.ReactElement): string => unescape(renderToStaticMarkup(node));
type El = React.ReactElement<Record<string, unknown>>;
/** Every React element of a tree, its children walked. */
const elementsIn = (node: React.ReactNode): El[] => {
  if (Array.isArray(node)) return node.flatMap((kid: React.ReactNode) => elementsIn(kid));
  if (!React.isValidElement(node)) return [];
  const el = node as El;
  return [el, ...elementsIn(el.props.children as React.ReactNode)];
};
const dispatcherHolder = (): { current: unknown } =>
  (React as unknown as { __SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED: { ReactCurrentDispatcher: { current: unknown } } }).__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;
/** A component run as React runs it, as far as these need: its states kept in call order; after each draw, every effect whose deps changed runs, its last cleanup first (truthoff01.test.ts's way). */
function mounted(component: (props: never) => React.ReactNode, props: unknown): { readonly draw: () => React.ReactNode } {
  const states: unknown[] = [];
  const effects: { deps: readonly unknown[] | undefined; cleanup: unknown; run: (() => unknown) | null }[] = [];
  let first = true;
  const draw = (): React.ReactNode => {
    let s = 0;
    let e = 0;
    const dispatcher = {
      useState: (initial: unknown) => {
        const at = s++;
        if (first) states[at] = initial;
        return [states[at], (next: unknown) => { states[at] = typeof next === 'function' ? (next as (was: unknown) => unknown)(states[at]) : next; }];
      },
      useEffect: (run: () => unknown, deps?: readonly unknown[]) => {
        const at = e++;
        const was = effects[at];
        if (was === undefined) { effects[at] = { deps, cleanup: undefined, run }; return; }
        const same = deps !== undefined && was.deps !== undefined && deps.length === was.deps.length && deps.every((d, i) => Object.is(d, (was.deps as readonly unknown[])[i]));
        if (!same) { was.deps = deps; was.run = run; }
      },
    };
    const holder = dispatcherHolder();
    const before = holder.current;
    holder.current = dispatcher;
    let tree: React.ReactNode;
    try { tree = component(props as never); } finally { holder.current = before; }
    first = false;
    for (const fx of effects) {
      if (fx.run === null) continue;
      if (typeof fx.cleanup === 'function') (fx.cleanup as () => void)();
      fx.cleanup = fx.run();
      fx.run = null;
    }
    return tree;
  };
  return { draw };
}
/** Let every pending answer land. */
const settled = async (): Promise<void> => { for (let i = 0; i < 25; i += 1) await new Promise<void>((resolve) => setImmediate(resolve)); };
/** The network stood in while some work runs: each address asked kept with how it was asked, and answered as given. */
async function withFetch<T>(answer: { readonly status: number; readonly body: unknown }, work: () => Promise<T>): Promise<{ readonly value: T; readonly asked: readonly (readonly [string, unknown])[] }> {
  const asked: [string, unknown][] = [];
  const real = globalThis.fetch;
  globalThis.fetch = (async (url: unknown, init: unknown) => {
    asked.push([String(url), init]);
    return new Response(JSON.stringify(answer.body), { status: answer.status, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  try { return { value: await work(), asked }; } finally { globalThis.fetch = real; }
}

// ── N1 · THE ROUTE ───────────────────────────────────────────────────────────

test('N1 THE ROUTE, BY CONTENT — GET alone; its eight imports and no other; the balance sheets route’s own gate opens the handler, nothing before it, then the span, then the caller’s books by the caller’s id; the one read a book a month, through the month’s own last day; every query names the caller; no tab gate, no write, no call out, nothing made absolute, no raw error; the path is public by no entry of PUBLIC_PATHS, by the middleware’s own rule', () => {
  const route = code(ROUTE);
  const source = ts.createSourceFile(ROUTE, route, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS);
  assert.deepEqual(source.statements.filter(ts.isImportDeclaration).map((statement) => statement.getText()), IMPORTS);
  const exported = source.statements.filter((statement) => ts.canHaveModifiers(statement) && ts.getModifiers(statement)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword));
  assert.deepEqual(exported.map((statement) => (ts.isFunctionDeclaration(statement) && statement.name !== undefined ? statement.name.text : statement.getText())), ['GET'], 'GET, and nothing else exported');
  const handler = functionBody(route, 'GET');
  if (handler === null) return assert.fail('the route holds GET');
  // THE GATE, nothing before it: the verified cookie or 401, the users row by that email or 404.
  const gate = [
    "export async function GET(request: NextRequest) { try { const userEmail = await getVerifiedEmail(); if (!userEmail) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }",
    "const user = await prisma.users.findFirst({ where: { email: userEmail } }); if (!user) { return NextResponse.json({ error: 'User not found' }, { status: 404 }); }",
  ].join(' ');
  const body = squash(handler);
  assert.ok(body.startsWith(gate), `the handler opens: ${body.slice(0, gate.length)}`);
  // THEN the span, the months, the books, the one read a book a month — in this order, each once.
  const pieces = [
    "const span = spanInput(request.nextUrl.searchParams.get('from'), request.nextUrl.searchParams.get('through'));",
    'const months = spanMonthsOf(from, through);',
    "const books = await prisma.entities.findMany({ where: { userId: user.id }, select: { id: true, name: true }, orderBy: [{ name: 'asc' }, { id: 'asc' }], });",
    'for (const month of months) {',
    'const sheet = balanceSheetOf(await readOwnAccountRows(prisma, { userId: user.id, entityIds: [book.id], through: month.through }));',
    'return NextResponse.json({ from, through, books: answered });',
    "catch (error) { return failClosedResponse('Balance sheet months GET', ",
  ];
  const rest = body.slice(gate.length);
  const at = pieces.map((piece) => { assert.equal(count(rest, piece), 1, piece); return rest.indexOf(piece); });
  assert.deepEqual(at, [...at].sort((a, b) => a - b), 'in this order');
  // EVERY QUERY NAMES THE CALLER: two through the client, one read handed it — and it reads no more.
  assert.deepEqual([...handler.matchAll(/\bprisma\b(?:\.\w+)*/g)].map((m) => m[0]), ['prisma.users.findFirst', 'prisma.entities.findMany', 'prisma'], 'the users row, the books, and the client handed to the one read');
  assert.equal(count(route, 'readOwnAccountRows('), 1);
  assert.equal(count(route, 'userId: user.id'), 2, 'the books and the read, each by the caller’s id');
  assert.doesNotMatch(route, /requireTabAccess|requireTier|requireAdmin|tab:|cookies\(/, 'no tab gate, and no raw cookie value');
  assert.doesNotMatch(route, /\.(?:create|update|upsert|delete)(?:Many)?\(|\$(?:queryRaw|executeRaw|transaction)|\b(?:INSERT|UPDATE|DELETE|SELECT)\b/, 'no write, and no query text of its own');
  assert.doesNotMatch(route, /\bfetch\(|https?:|plaid|stripe|openai|anthropic/i, 'no call out');
  assert.doesNotMatch(route, /Math\.|toFixed|parseFloat/, 'nothing made absolute, nothing rounded');
  assert.doesNotMatch(route, /error\.|String\(error|console\./, 'no raw error');
  // THE PATH IS NOT PUBLIC: the middleware's own list and its own rule, run.
  const middleware = ts.createSourceFile(MIDDLEWARE, code(MIDDLEWARE), ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS);
  const own = middleware.statements.filter((statement) => (ts.isVariableStatement(statement) && statement.declarationList.declarations.some((d) => d.name.getText() === 'PUBLIC_PATHS')) || (ts.isFunctionDeclaration(statement) && statement.name?.text === 'isPublic'));
  assert.equal(own.length, 2, 'the list and the rule');
  const isPublic = new Function(`${compiled(own.map((statement) => statement.getText()).join('\n'))}\nreturn isPublic;`)() as (path: string) => boolean;
  assert.deepEqual([isPublic('/'), isPublic('/api/balance-sheet/months')], [true, false]);
});

test('N1 THE ROUTE, RUN — no cookie, a cookie whose signature was changed, one signed under another key and one with no signature each answer 401 having read nothing but the cookie; a signed cookie of no user answers 404 having read the users row alone; a span that is no span, upside down or past the longest answers 400 by its field before a book is read; then every book of the caller’s and no other’s at each month’s end — each month’s own last day, the last one’s the span’s — its assets and its liabilities: all that came before the span in, a month’s last day in and the next one’s first out, a reversed entry and its reversal out, one entry over two books in each, another user’s entry out, an asset below nothing signed; a book of nothing, two empty lists a month; a user with no book, no book and no read; a read that fails, 500 with no raw error', async () => {
  const cookie = signCookie(WREN.email);
  const span = { from: FROM, through: THROUGH };
  // THE GATE: four cookies that are no one's.
  const signature = cookie.slice(WREN.email.length + 1);
  const cookies: readonly (readonly [string, string | null])[] = [
    ['no cookie', null],
    ['a signature changed', `${WREN.email}.${signature.slice(0, -1)}${signature.endsWith('0') ? '1' : '0'}`],
    ['signed under another key', `${WREN.email}.${createHmac('sha256', 'another made-up key').update(WREN.email).digest('hex')}`],
    ['no signature', WREN.email],
  ];
  for (const [what, value] of cookies) {
    const world = worldOf(value);
    assert.deepEqual(await ask(world, span), { status: 401, body: { error: 'Unauthorized' } }, what);
    assert.deepEqual(world.calls, ['cookie'], `${what}: nothing read but the cookie`);
  }
  // A SIGNED COOKIE OF NO USER.
  const nobody = worldOf(signCookie('nobody@made-up'));
  assert.deepEqual(await ask(nobody, span), { status: 404, body: { error: 'User not found' } });
  assert.deepEqual(nobody.calls, ['cookie', 'users.findFirst'], 'the users row alone');
  // A SPAN THAT IS NO SPAN: by its field, in the span rule's words, before a book is read.
  const refused: readonly (readonly [Readonly<Record<string, string>>, string, string])[] = [
    [{}, 'from', "from null is not a 'YYYY-MM-DD' day"],
    [{ from: FROM }, 'through', "to null is not a 'YYYY-MM-DD' day"],
    [{ from: '2035-11-31', through: THROUGH }, 'from', "from \"2035-11-31\" is not a 'YYYY-MM-DD' day"],
    [{ from: THROUGH, through: FROM }, 'through', `to ${FROM} is before from ${THROUGH}`],
    [{ from: '2035-01-01', through: '2036-02-05' }, 'through', 'from and to span 401 days — at most 400'],
  ];
  for (const [query, field, message] of refused) {
    const world = worldOf(cookie);
    assert.deepEqual(await ask(world, query), { status: 400, body: { error: 'Validation', field, message } }, JSON.stringify(query));
    assert.deepEqual(world.calls, ['cookie', 'users.findFirst'], `${JSON.stringify(query)}: no book read`);
  }
  // THE ANSWER, whole.
  const world = worldOf(cookie);
  assert.deepEqual(await ask(world, span), { status: 200, body: ANSWERED });
  assert.deepEqual(world.faults, []);
  // WHAT IT READ: the cookie, the users row by the verified email, the books by the caller's id, then one read a book a month, through that month's end.
  assert.deepEqual(world.calls, ['cookie', 'users.findFirst', 'entities.findMany', ...Array.from({ length: 16 }, () => '$queryRaw')]);
  assert.deepEqual(world.asked[0], { where: { email: WREN.email } });
  assert.deepEqual(world.asked[1], { where: { userId: WREN.id }, select: { id: true, name: true }, orderBy: [{ name: 'asc' }, { id: 'asc' }] });
  const reads = world.asked.slice(2) as Asked[];
  for (const book of [DAIRY, BARN, FLINT, WILLOW]) assert.deepEqual(reads.filter((r) => r.book === book.id), MONTH_ENDS.map(([, day]) => ({ user: WREN.id, book: book.id, through: day })), `${book.name}: each month once, in turn, by the caller’s id`);
  assert.equal(world.waiting.most, 4, 'the four books at once, one month of each at a time');
  // INSIDE ONE MONTH: one month, through the span's last day.
  const short = await ask(worldOf(cookie), { from: '2036-02-04', through: '2036-02-19' });
  assert.deepEqual((short.body.books as typeof ANSWERED.books).map((b) => b.months), [
    [{ month: '2036-02', through: '2036-02-19', assets: [held('1015', 'Dairy checking', 237_840)], liabilities: [held('2040', 'Churn loan', 75_000)] }],
    [{ month: '2036-02', through: '2036-02-19', assets: [], liabilities: [] }],
    [{ month: '2036-02', through: '2036-02-19', assets: [], liabilities: [] }],
    [{ month: '2036-02', through: '2036-02-19', assets: [held('1016', 'Cottage checking', 55_000)], liabilities: [held('2130', 'Cottage card', 2_345)] }],
  ]);
  // NO BOOK: none answered, no row read.
  const none = worldOf(signCookie(DIPPER.email));
  assert.deepEqual(await ask(none, span), { status: 200, body: { ...span, books: [] } });
  assert.deepEqual(none.calls, ['cookie', 'users.findFirst', 'entities.findMany']);
  // A READ THAT FAILS: the raw error stays on the server.
  const fault = new Error('made-up: the ledger went away');
  const failing = worldOf(cookie, fault);
  assert.deepEqual(await ask(failing, span), { status: 500, body: { error: 'Failed to load the balance sheets by month', stage: 'Balance sheet months GET' } });
  assert.deepEqual(failing.faults, [fault]);
});

// ── N2 · THE READER ──────────────────────────────────────────────────────────

test('N2 THE READER — a month-ends answer checked whole for the span that was asked: the route’s failure in its own words; another span, no books, a book with no id or no name, a book twice, no months, too few, too many, a month out of its place, one that closes on another day, lines that are no list and a line that is not a code, a name and whole cents each not ok by name; what an answer carries beyond that is not carried on; the one request and its address', async () => {
  const [from, last] = ['2034-04-12', '2034-06-05'];
  const end = (month: string, day: string, assets: readonly StatementLine[], liabilities: readonly StatementLine[]): BalanceMonthRead => ({ month, through: day, assets, liabilities });
  const loft = { id: 'book-loft', name: 'Linen loft', months: [
    end('2034-04', '2034-04-30', [held('1210', 'Loft checking', 1_900)], []),
    end('2034-05', '2034-05-31', [held('1210', 'Loft checking', -2_050)], [held('2010', 'Loom loan', 3_100), held('2080', 'Loft card', 75)]),
    end('2034-06', last, [], []),
  ] };
  const shed = { id: 'book-shed', name: 'Tin shed', months: [end('2034-04', '2034-04-30', [], []), end('2034-05', '2034-05-31', [], []), end('2034-06', last, [], [])] };
  const whole = { from, through: last, books: [loft, shed] };
  const readAs = (value: Record<string, unknown>) => balanceMonthsAnswerOf({ ok: true, value }, from, last);
  assert.deepEqual(readAs(whole), { ok: true, value: whole });
  assert.deepEqual(readAs({ ...whole, books: [] }), { ok: true, value: { from, through: last, books: [] } }, 'no book: whole all the same');
  // NOTHING ELSE OF WHAT CAME is carried on.
  const more = { ...whole, made: 'up', books: [{ ...loft, type: 'personal', months: loft.months.map((m) => ({ ...m, equity: [], assets: m.assets.map((l) => ({ ...l, amount: 1 })), liabilities: m.liabilities.map((l) => ({ ...l, type: 'liability' })) })) }, shed] };
  assert.deepEqual(readAs(more), { ok: true, value: whole });
  // NOT OK, BY NAME.
  const second = (change: Record<string, unknown>) => ({ ...whole, books: [{ ...loft, months: [loft.months[0], { ...loft.months[1], ...change }, loft.months[2]] }, shed] });
  const refused: readonly (readonly [Record<string, unknown>, string])[] = [
    [{ ...whole, from: '2034-04-13' }, `the month-ends came back for "2034-04-13" → "${last}", not the ${from} → ${last} that was asked`],
    [{ ...whole, through: '2034-06-06' }, `the month-ends came back for "${from}" → "2034-06-06", not the ${from} → ${last} that was asked`],
    [{ from, through: last }, 'the month-ends came back without their books'],
    [{ ...whole, books: { loft } }, 'the month-ends came back without their books'],
    [{ ...whole, books: [loft, { name: shed.name, months: shed.months }] }, 'the month-ends came back with book 2 without its id and its name'],
    [{ ...whole, books: [{ id: loft.id, months: loft.months }, shed] }, 'the month-ends came back with book 1 without its id and its name'],
    [{ ...whole, books: [loft, null] }, 'the month-ends came back with book 2 without its id and its name'],
    [{ ...whole, books: [loft, shed, { ...loft }] }, 'the month-ends came back with the book "Linen loft" twice'],
    [{ ...whole, books: [{ id: loft.id, name: loft.name }, shed] }, 'the month-ends came back without the months of "Linen loft"'],
    [{ ...whole, books: [{ ...loft, months: loft.months.slice(0, 2) }, shed] }, `the month-ends came back with 2 of "Linen loft", not the 3 of ${from} to ${last}`],
    [{ ...whole, books: [loft, { ...shed, months: [...shed.months, end('2034-07', '2034-07-31', [], [])] }] }, `the month-ends came back with 4 of "Tin shed", not the 3 of ${from} to ${last}`],
    [{ ...whole, books: [{ ...loft, months: [loft.months[0], loft.months[2], loft.months[1]] }, shed] }, 'the month-ends came back with "2034-06" as month 2 of "Linen loft", not 2034-05'],
    [{ ...whole, books: [{ ...loft, months: [loft.months[0], 'May', loft.months[2]] }, shed] }, 'the month-ends came back with no month as month 2 of "Linen loft", not 2034-05'],
    [second({ through: '2034-05-30' }), 'the month-ends came back with 2034-05 of "Linen loft" through "2034-05-30", not 2034-05-31'],
    [{ ...whole, books: [loft, { ...shed, months: [shed.months[0], shed.months[1], { ...shed.months[2], through: '2034-06-30' }] }] }, `the month-ends came back with 2034-06 of "Tin shed" through "2034-06-30", not ${last}`],
    [second({ assets: undefined }), 'the month-ends came back without the asset lines of "Linen loft" in 2034-05'],
    [second({ liabilities: {} }), 'the month-ends came back without the liability lines of "Linen loft" in 2034-05'],
    [second({ assets: [{ code: '1210', name: 'Loft checking', cents: 20.5 }] }), 'the month-ends came back with an asset line of "Linen loft" in 2034-05 that is not a code, a name and whole cents — line 1 of 1'],
    [second({ liabilities: [loft.months[1].liabilities[0], { code: '2080', name: 'Loft card', cents: '75' }] }), 'the month-ends came back with a liability line of "Linen loft" in 2034-05 that is not a code, a name and whole cents — line 2 of 2'],
    [second({ liabilities: [{ name: 'Loft card', cents: 75 }] }), 'the month-ends came back with a liability line of "Linen loft" in 2034-05 that is not a code, a name and whole cents — line 1 of 1'],
    [second({ assets: [loft.months[1].assets[0], { code: '1215', cents: 40 }] }), 'the month-ends came back with an asset line of "Linen loft" in 2034-05 that is not a code, a name and whole cents — line 2 of 2'],
    [second({ assets: [null] }), 'the month-ends came back with an asset line of "Linen loft" in 2034-05 that is not a code, a name and whole cents — line 1 of 1'],
  ];
  for (const [value, words] of refused) assert.deepEqual(readAs(value), { ok: false, words: statementFailedWords(words) });
  // THE ROUTE'S FAILURE, in its own words.
  assert.deepEqual(balanceMonthsAnswerOf(lost('made-up: the month-ends would not come'), from, last), { ok: false, words: 'Your books could not be read — made-up: the month-ends would not come' });
  // THE ONE REQUEST: its address, and the way every read here is asked.
  const asked = await withFetch({ status: 200, body: whole }, () => readBalanceSheetMonths(from, last));
  assert.deepEqual(asked.value, { ok: true, value: whole });
  assert.deepEqual(asked.asked, [[`/api/balance-sheet/months?from=${from}&through=${last}`, { cache: 'no-store', redirect: 'manual' }]], 'asked once');
  const signedOut = await withFetch({ status: 401, body: { error: 'Unauthorized' } }, () => readBalanceSheetMonths(from, last));
  assert.deepEqual(signedOut.value, { ok: false, words: statementFailedWords(SIGNED_OUT_WORDS) });
});

// ── N3 · THE CARDS BY MONTH ──────────────────────────────────────────────────

test('N3 THE CARDS BY MONTH — a figure at the end of every month, then Start and Change, over a Business, a Trading and a Personal book: the LLC’s card and the owner’s; a month the books were not read over blank, with no cents, on every row; an account with a balance in a middle month alone drawn, one 0 in every column not; every Total, Your equity and Net worth summed in every column; each row the two days’ cards draw starts and ends where the row by month does, and its change is between them; a cash account stands, at each month’s end, where that month’s cash flow ends; one month read of four, three blank', () => {
  const { heads, cards } = cardsByMonth();
  assert.deepEqual(heads, { months: ['Sep', 'Oct', 'Nov', 'Dec', 'Jan'] });
  assert.deepEqual(cards.map((card) => [card.key, card.title]), [[KILN.id, 'Balance sheet'], ['personal', 'Balance sheet']]);
  //                    Sep 30     Oct 31     Nov 30     Dec 11     Jan  Start      Change
  assert.deepEqual(cardText(cards[0]), [
    'WHAT IT OWNS',
    ['Kiln checking', '$600.00', '$475.00', '$516.00', '$506.00', '—', '$520.00', '-$14.00'],
    ['Glaze deposit', '$0.00', '$33.00', '$0.00', '$0.00', '—', '$0.00', '$0.00'],
    ['Total', '$600.00', '$508.00', '$516.00', '$506.00', '—', '$520.00', '-$14.00'],
    'WHAT IT OWES',
    ['Kiln loan', '$400.00', '$350.00', '$350.00', '$300.00', '—', '$400.00', '-$100.00'],
    ['Your equity', '$200.00', '$158.00', '$166.00', '$206.00', '—', '$120.00', '$86.00'],
  ]);
  assert.deepEqual(cardText(cards[1]), [
    'WHAT YOU OWN',
    ['House checking', '$105.00', '$85.00', '$92.50', '$115.00', '—', '$90.00', '$25.00'],
    ['Marsh kiln', '$200.00', '$158.00', '$166.00', '$206.00', '—', '$120.00', '$86.00'],
    ['Quay desk', '$200.00', '-$50.00', '$400.00', '$400.00', '—', '$200.00', '$200.00'],
    ['Total', '$505.00', '$193.00', '$658.50', '$721.00', '—', '$410.00', '$311.00'],
    'WHAT YOU OWE',
    ['House card', '$0.00', '$0.00', '$12.75', '$15.75', '—', '$0.00', '$15.75'],
    ['Net worth', '$505.00', '$193.00', '$645.75', '$705.25', '—', '$410.00', '$295.25'],
  ]);
  // A BLANK holds no cents; every other figure its own.
  const all = cards.flatMap((card) => rowsOf(card));
  for (const row of all) assert.deepEqual([row.months.length, row.months[4]], [5, { cents: null, text: '—' }], row.name);
  assert.deepEqual(all[0].months.map((m) => m.cents), [60_000, 47_500, 51_600, 50_600, null]);
  assert.deepEqual([all[0].start, all[0].change], [{ cents: 52_000, text: '$520.00' }, { cents: -1_400, text: '-$14.00' }]);
  // THE TWO DAYS' CARDS, over the same reads: each of their rows is a row here, from its start to its last month, its change between them.
  const twoDays = balanceSheetCardsOf(SHEETS, DAYS);
  for (const [i, card] of twoDays.cards.entries()) {
    const here = rowsOf(cards[i]);
    for (const row of rowsOf(card)) {
      const same = here.find((r) => r.key === row.key);
      assert.ok(same !== undefined && row.first !== null && row.first.cents !== null && row.second.cents !== null, row.name);
      assert.deepEqual([same.name, same.start, same.months[3], same.change.cents], [row.name, row.first, row.second, row.second.cents - row.first.cents], row.name);
    }
  }
  const namesOf = (rows: readonly { readonly name: string }[]): string[] => rows.map((row) => row.name);
  assert.deepEqual(namesOf(rowsOf<BalanceSheetCardRow>(twoDays.cards[0])), ['Kiln checking', 'Kiln loan', 'Your equity'], 'over two days the deposit is on neither, and one account is its own total');
  assert.deepEqual(namesOf(rowsOf<BalanceSheetCardRow>(twoDays.cards[1])), namesOf(rowsOf(cards[1])));
  // THE CASH OF THE TWO STATEMENTS: a cash account stands, at each month's end, where that month's cash flow ends.
  for (const [input, card, account] of [[kilnInput, cards[0], 'Kiln checking'], [yourInput, cards[1], 'House checking']] as const) {
    const cash = rowsOf(card).find((row) => row.name === account);
    const end = byMonthOf(cashFlowByMonthOf(input, COLUMNS)).rows.find((row) => row.key === 'end');
    assert.ok(cash !== undefined && end !== undefined, account);
    assert.deepEqual(end.months.slice(0, 4).map((m) => m.cents), cash.months.slice(0, 4).map((m) => m.cents), account);
  }
  // ONE MONTH READ OF FOUR: through a day inside September, and three blank.
  const [early, bar] = ['2041-09-28', { from: BAR.from, to: '2041-12-31' }];
  const days = balanceSheetDaysOf(bar, early);
  const one = balanceSheetCardsByMonthOf(sheetsOver(days.asked), days, monthColumnsOf(bar), endsOver(bar.from, early));
  assert.deepEqual(one.heads, { months: ['Sep', 'Oct', 'Nov', 'Dec'] });
  assert.deepEqual(cardText(one.cards[0]), [
    'WHAT IT OWNS', ['Kiln checking', '$600.00', '—', '—', '—', '$520.00', '$80.00'],
    'WHAT IT OWES', ['Kiln loan', '$400.00', '—', '—', '—', '$400.00', '$0.00'],
    ['Your equity', '$200.00', '—', '—', '—', '$120.00', '$80.00'],
  ]);
});

/** Some work refused by a balance sheet's own error, with its code and its words. */
function refusedAs(work: () => unknown, what: BalanceSheetCardErrorCode, words: string): void {
  assert.throws(work, (error: unknown) => {
    assert.ok(error instanceof BalanceSheetCardError, String(error));
    assert.deepEqual([error.code, error.message], [what, `BALANCE SHEETS: ${words}`]);
    return true;
  }, words);
}

test('N3 REFUSED BY NAME — dates that hold no books day; month-ends read over another span than the two columns’ own; a book that holds other months than another; a month the dates do not hold; a book of the balance sheets the month-ends do not hold; and THE TIE — an asset or a liability whose last month is not the balance sheet’s own figure for the same day, one that either read alone holds, each in the tie’s words with both figures', () => {
  // NO BOOKS DAY.
  const ahead = balanceSheetDaysOf(AHEAD, TODAY);
  refusedAs(() => balanceSheetCardsByMonthOf(sheetsOver(ahead.asked), ahead, monthColumnsOf(AHEAD), ENDS), 'no-day', 'the dates hold no day of your books — a balance sheet by month opens on the balance before them');
  // ANOTHER SPAN: a first day later, a last day earlier.
  refusedAs(() => cardsByMonth({ ...ENDS, from: '2041-09-15' }), 'bad-day', 'the month-ends were read over 2041-09-15 to 2041-12-11, not the balance sheets\' 2041-09-14 to 2041-12-11');
  refusedAs(() => cardsByMonth(endsOver(BAR.from, '2041-12-10')), 'bad-day', 'the month-ends were read over 2041-09-14 to 2041-12-10, not the balance sheets\' 2041-09-14 to 2041-12-11');
  // A BOOK OF OTHER MONTHS than another's: one fewer, one another, none.
  const cut = (months: (held: readonly BalanceMonthRead[]) => readonly BalanceMonthRead[]): BalanceMonthsRead => ({ ...ENDS, books: ENDS.books.map((b) => (b.id === QUAY.id ? { ...b, months: months(b.months) } : b)) });
  const others = (months: string): string => `the month-ends hold ${months} of the book "Quay desk" and 2041-09, 2041-10, 2041-11, 2041-12 of "Marsh kiln" — every book is read over the same months`;
  refusedAs(() => cardsByMonth(cut((m) => m.slice(1))), 'bad-day', others('2041-10, 2041-11, 2041-12'));
  refusedAs(() => cardsByMonth(cut((m) => [m[0], { ...m[1], month: '2040-10' }, m[2], m[3]])), 'bad-day', others('2041-09, 2040-10, 2041-11, 2041-12'));
  refusedAs(() => cardsByMonth(cut(() => [])), 'bad-day', others('no month'));
  // A MONTH THE DATES DO NOT HOLD.
  refusedAs(() => balanceSheetCardsByMonthOf(SHEETS, DAYS, COLUMNS.slice(1), ENDS), 'bad-day', 'the month-ends hold 2041-09, a month the dates do not hold');
  // A BOOK THE MONTH-ENDS DO NOT HOLD.
  refusedAs(() => cardsByMonth({ ...ENDS, books: ENDS.books.filter((b) => b.id !== QUAY.id) }), 'no-book', 'the book "Quay desk" is on the balance sheets and not in the month-ends of 2041-09-14 to 2041-12-11');
  // THE TIE, on the last month's day.
  const tie = (account: string, month: string, sheet: string): string => `${account}: by month it reads ${month} through Dec 11, 2041; the balance sheet through Dec 11, 2041 reads ${sheet}. The two reads of your books disagree — reload the page.`;
  const last = '2041-12';
  const swapped = (lines: readonly StatementLine[], saved: string, cents: number): StatementLine[] => lines.map((l) => (l.code === saved ? { ...l, cents } : l));
  refusedAs(() => cardsByMonth(withEnd(KILN, last, (m) => ({ ...m, assets: swapped(m.assets, '1110', 50_700) }))), 'not-tied', tie('1110 (Kiln checking)', '$507.00', '$506.00'));
  refusedAs(() => cardsByMonth(withEnd(REED, last, (m) => ({ ...m, liabilities: swapped(m.liabilities, '2320', -1_575) }))), 'not-tied', tie('2320 (House card)', '-$15.75', '$15.75'));
  refusedAs(() => cardsByMonth(withEnd(QUAY, last, (m) => ({ ...m, assets: [] }))), 'not-tied', tie('1130 (Quay cash)', '$0.00', '$400.00'));
  refusedAs(() => cardsByMonth(withEnd(QUAY, last, (m) => ({ ...m, liabilities: [held('2900', 'Margin', 45)] }))), 'not-tied', tie('2900 (Margin)', '$0.45', '$0.00'));
  assert.equal(balanceTieWords('1999 (Made up)', 'Feb 3, 2050', '$1.00', '$2.00'), '1999 (Made up): by month it reads $1.00 through Feb 3, 2050; the balance sheet through Feb 3, 2050 reads $2.00. The two reads of your books disagree — reload the page.');
  // AN EARLIER MONTH is held to nothing: the balance sheets hold no figure for its day.
  assert.equal(rowsOf(cardsByMonth(withEnd(KILN, '2041-10', (m) => ({ ...m, assets: swapped(m.assets, '1110', 1) }))).cards[0])[0].months[1].text, '$0.01');
});

// ── N4 · THE CASH FLOW BY MONTH ──────────────────────────────────────────────

test('N4 THE CASH FLOW BY MONTH — a column for every calendar month the dates touch, headed with its three letters, two of one name with their year; every row a figure in each month, blank in one the books were not read over, and its total: the first month’s start, the money’s sum, the last month’s end; the accounts a line opens into on the same columns; money in and money out in their tones, a balance, a month of nothing and a blank in none; the figures cashFlowOf hands back over the same reads; the words that stand in the rows’ place; a month read that the columns do not hold refused by name', () => {
  // THE COLUMNS.
  assert.deepEqual(COLUMNS, [['2041-09', 'Sep'], ['2041-10', 'Oct'], ['2041-11', 'Nov'], ['2041-12', 'Dec'], ['2042-01', 'Jan']].map(([month, head]) => ({ month, head })));
  const long = monthColumnsOf({ from: '2041-09-14', to: '2042-09-03' });
  assert.deepEqual(long.map((c) => c.head), ['Sep 2041', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep 2042']);
  assert.deepEqual([long[0].month, long[12].month], ['2041-09', '2042-09']);
  // THE ROWS.
  const llc = cashFlowByMonthOf(kilnInput, COLUMNS);
  const yours = cashFlowByMonthOf(yourInput, COLUMNS);
  assert.deepEqual([byMonthOf(llc).key, byMonthOf(yours).key], [KILN.id, PERSONAL_FLOW_KEY]);
  for (const flow of [llc, yours]) assert.deepEqual(byMonthOf(flow).months, ['Sep', 'Oct', 'Nov', 'Dec', 'Jan']);
  //                         Sep        Oct         Nov        Dec         Jan  Total
  assert.deepEqual(flowText(llc), [
    ['Cash at the start', '$520.00', '$600.00', '$475.00', '$516.00', '—', '$520.00'],
    ['Revenue in', '+$80.00', '$0.00', '+$8.00', '+$65.00', '—', '+$153.00'],
    ['Costs out', '$0.00', '-$42.00', '$0.00', '$0.00', '—', '-$42.00'],
    ['Draws to you', '$0.00', '$0.00', '$0.00', '-$25.00', '—', '-$25.00'],
    ['Other in and out', '$0.00', '-$83.00', '+$33.00', '-$50.00', '—', '-$100.00'],
    ['· Glaze deposit', '$0.00', '-$33.00', '+$33.00', '$0.00', '—', '$0.00'],
    ['· Kiln loan', '$0.00', '-$50.00', '$0.00', '-$50.00', '—', '-$100.00'],
    ['Cash at the end', '$600.00', '$475.00', '$516.00', '$506.00', '—', '$506.00'],
  ]);
  assert.deepEqual(flowText(yours), [
    ['Cash at the start', '$90.00', '$105.00', '$85.00', '$92.50', '—', '$90.00'],
    ['Draws from the LLC in', '$0.00', '$0.00', '$0.00', '+$25.00', '—', '+$25.00'],
    ['Life costs out', '$0.00', '-$20.00', '+$7.50', '-$2.50', '—', '-$15.00'],
    ['Other in and out', '+$15.00', '$0.00', '$0.00', '$0.00', '—', '+$15.00'],
    ['· Wages', '+$15.00', '$0.00', '$0.00', '$0.00', '—', '+$15.00'],
    ['Cash at the end', '$105.00', '$85.00', '$92.50', '$115.00', '—', '$115.00'],
  ]);
  // THE TONES, and a blank's cents.
  const rows = byMonthOf(llc).rows;
  assert.deepEqual(rows.map((row) => [row.name, row.whole, ...[...row.months, row.total].map((f) => f.tone)]), [
    ['Cash at the start', false, null, null, null, null, null, null],
    ['Revenue in', false, 'in', null, 'in', 'in', null, 'in'],
    ['Costs out', false, null, 'out', null, null, null, 'out'],
    ['Draws to you', false, null, null, null, 'out', null, 'out'],
    ['Other in and out', false, null, 'out', 'in', 'out', null, 'out'],
    ['Cash at the end', true, null, null, null, null, null, null],
  ]);
  for (const row of [...rows, ...rows[4].opens]) assert.deepEqual(row.months[4], { cents: null, text: '—', tone: null }, row.name);
  assert.deepEqual([rows[1].total.cents, rows[2].total.cents], [15_300, -4_200]);
  // THE SAME FIGURES cashFlowOf hands back, over the books' own months and their Total.
  for (const [input, flow] of [[kilnInput, llc], [yourInput, yours]] as const) {
    const own = cashFlowOf(input);
    assert.deepEqual([own.heads, own.nothing], [['Sep', 'Oct', 'Nov', 'Dec', 'Total'], null]);
    const same = (a: readonly homeStatements.CashFlowRow[], b: readonly CashFlowMonthRow[]): void => {
      assert.deepEqual(a.map((row) => [row.key, row.name, row.whole, row.figures]), b.map((row) => [row.key, row.name, row.whole, [...row.months.slice(0, 4), row.total]]));
      for (const [i, row] of a.entries()) same(row.opens, b[i].opens);
    };
    same(own.rows, byMonthOf(flow).rows);
  }
  // THE WORDS in the rows' place, as cashFlowOf hands them back: no cash row; no books day; nothing read.
  const untied = { ...kilnInput, read: { ...kilnInput.read, cash_flows: [{ key: KILN.id, rows: [], months: [] }] } };
  for (const [input, words] of [[untied, NO_CASH_ROW_WORDS], [{ ...kilnInput, read: null }, NOTHING_IN_DATES_WORDS], [{ ...kilnInput, days: balanceSheetDaysOf(AHEAD, TODAY) }, NOTHING_IN_DATES_WORDS]] as const) {
    assert.deepEqual(cashFlowByMonthOf(input, COLUMNS), { key: KILN.id, heads: [], rows: [], nothing: words });
    assert.deepEqual(cashFlowOf(input), { key: KILN.id, heads: [], rows: [], nothing: words });
  }
  // A MONTH THE COLUMNS DO NOT HOLD.
  assert.throws(() => cashFlowByMonthOf(kilnInput, COLUMNS.slice(1)), (error: unknown) => {
    assert.ok(error instanceof HomeStatementsError, String(error));
    assert.deepEqual([error.code, error.message], ['bad-span', "STATEMENTS: Marsh kiln's cash flow: your books were read over 2041-09, a month the dates do not hold"]);
    return true;
  });
});

// ── N5 · THE PAGE ────────────────────────────────────────────────────────────

const MONTHS_READ = fine(monthsOver(BAR.from, TODAY));

test('N5 THE PAGE’S STATE — each balance sheet waits for the month-ends and for nothing else, the income statements and the cash flows drawn meanwhile; answered, each statement by month on one set of heads; the month-ends’ failure in their own words, a refusal of the leaf’s in the card, the page drawn on; dates that hold no books day draw today’s balance sheet and the cash flow’s words whatever stands where the month-ends would; asked for no month, every statement as it was', () => {
  const reads = readsOver(BAR);
  // THE MONTH-ENDS NOT ANSWERED: every balance sheet reading, everything else drawn.
  assert.deepEqual(kindsOf(homeStatementsByMonthStateOf(reads, MONTHS_READ, null)), [['ok', 'reading', 'ok'], ['ok', 'reading', 'ok']]);
  // AND THEY ALONE are waited for: the Time tab, the statements and the months not answered, and the balance sheets drawn.
  assert.deepEqual(kindsOf(homeStatementsByMonthStateOf({ ...reads, time: null, span: null }, null, fine(ENDS))), [['reading', 'ok', 'reading'], ['reading', 'ok', 'reading']]);
  // ANSWERED: each statement by month — the leaves' own, on the same heads.
  const state = homeStatementsByMonthStateOf(reads, MONTHS_READ, fine(ENDS));
  const { heads, cards } = cardsByMonth();
  assert.deepEqual(sectionsOf(state).map((s) => okOf(s.balanceSheet)), cards.map((card) => ({ heads, card })));
  assert.deepEqual(sectionsOf(state).map((s) => okOf(s.cashFlow)), [cashFlowByMonthOf(kilnInput, COLUMNS), cashFlowByMonthOf(yourInput, COLUMNS)]);
  for (const s of sectionsOf(state)) assert.deepEqual([okOf(s.pnl).months, byMonthOf(okOf(s.cashFlow)).months], [heads.months, heads.months], s.chip);
  // THE MONTH-ENDS' FAILURE, in their own words, in each balance sheet; the rest drawn on.
  const gone = lost('made-up: the month-ends are gone');
  const failed = homeStatementsByMonthStateOf(reads, MONTHS_READ, gone);
  assert.deepEqual(kindsOf(failed), [['ok', 'failed', 'ok'], ['ok', 'failed', 'ok']]);
  for (const s of sectionsOf(failed)) assert.deepEqual(s.balanceSheet, { kind: 'failed', words: [gone.words] });
  // A REFUSAL OF THE LEAF'S: a book of the balance sheets the month-ends do not hold, said in the cards.
  const without = homeStatementsByMonthStateOf(reads, MONTHS_READ, fine({ ...ENDS, books: ENDS.books.filter((b) => b.id !== QUAY.id) }));
  assert.deepEqual(kindsOf(without), [['ok', 'failed', 'ok'], ['ok', 'failed', 'ok']]);
  for (const s of sectionsOf(without)) assert.deepEqual(s.balanceSheet, { kind: 'failed', words: [statementFailedWords('BALANCE SHEETS: the book "Quay desk" is on the balance sheets and not in the month-ends of 2041-09-14 to 2041-12-11')] });
  // AND A CASH FLOW'S: its own, in its card alone.
  const other = homeStatementsByMonthStateOf({ ...reads, span: fine(statementsOver('2041-08-20', TODAY)) }, MONTHS_READ, fine(ENDS));
  for (const s of sectionsOf(other)) assert.deepEqual([s.balanceSheet.kind, s.cashFlow.kind], ['ok', 'failed'], s.chip);
  // NO BOOKS DAY: nothing yet, a failure, an answer — whatever stands where the month-ends would, today's balance sheet and the words.
  const days = balanceSheetDaysOf(AHEAD, TODAY);
  const today = balanceSheetCardsOf(sheetsOver(days.asked), days);
  assert.deepEqual(today.heads, { first: null, second: 'Today' });
  for (const ends of [null, gone, fine(ENDS)]) {
    const ahead = sectionsOf(homeStatementsByMonthStateOf(readsOver(AHEAD), null, ends));
    assert.deepEqual(ahead.map((s) => okOf(s.balanceSheet)), today.cards.map((card) => ({ heads: today.heads, card })));
    assert.deepEqual(ahead.map((s) => okOf(s.cashFlow)), [KILN.id, PERSONAL_FLOW_KEY].map((key) => ({ key, heads: [], rows: [], nothing: NOTHING_IN_DATES_WORDS })));
  }
  // ASKED FOR NO MONTH: the same reads, every statement as it was.
  const plain = sectionsOf(homeStatementsStateOf(reads));
  const twoDays = balanceSheetCardsOf(SHEETS, DAYS);
  assert.deepEqual(plain.map((s) => okOf(s.balanceSheet)), twoDays.cards.map((card) => ({ heads: twoDays.heads, card })));
  assert.deepEqual(plain.map((s) => okOf(s.cashFlow)), [cashFlowOf(kilnInput), cashFlowOf(yourInput)]);
  assert.deepEqual(plain.map((s) => okOf(s.pnl).months), [[], []]);
});

/** What the host asked its five readers: each call's arguments, in order. */
interface HostAsked { readonly ledger: string[][]; readonly statements: string[][]; readonly months: string[][]; readonly sheets: string[][]; readonly ends: string[][] }
/**
 * HomeStatements.tsx's own code, compiled and run (truthoff01.test.ts's way): its five readers stand-ins that note what they are
 * asked and answer the made-up books over it — the month-ends only when they are let through, by `answer`; the address a pair the
 * test moves; today the made-up one; the views and the leaves the real ones.
 */
function hostOver(first: HomeSpan, answer: (from: string, last: string) => BalanceMonthsRead = endsOver) {
  const asked: HostAsked = { ledger: [], statements: [], months: [], sheets: [], ends: [] };
  let bar = first;
  const waiting: (() => void)[] = [];
  const hand = (name: string): unknown => {
    switch (name) {
      case 'react': return React;
      case 'next/navigation': return { usePathname: () => dashboardPages.homePagePath('dashboard'), useSearchParams: () => new URLSearchParams({ from: bar.from, to: bar.to }) }; // DASH-09 (2027-01-02): re-pointed — the host asks which page of the Dashboard its address is, so it is handed an address, /home, and the leaf of the pages
      case '@/lib/home/dashboardPages': return dashboardPages; // DASH-09 (2027-01-02)
      case '@/components/home/HomeBalanceSheets': return homeBalanceSheets;
      case '@/components/home/HomeStatementCard': return homeStatementCard;
      case '@/components/home/HomeReport': return homeReportCard; // DASH-07 (2027-01-01): re-pointed — the page draws its one card of statements; the real one
      case '@/components/home/HomeTop': return { default: () => null }; // DASH-06 (2026-12-31): re-pointed — the page mounts its top over the statements; stood in, drawing nothing (dash06.test.ts runs its own code)
      case '@/components/home/balanceSheetReads': return {
        readBalanceSheets: async (days: readonly string[]) => { asked.sheets.push([...days]); return fine(sheetsOver(days)); },
        readBalanceSheetMonths: async (from: string, last: string) => {
          asked.ends.push([from, last]);
          await new Promise<void>((resolve) => { waiting.push(resolve); });
          return fine(answer(from, last));
        },
      };
      case '@/components/home/statementReads': return {
        readStatements: async (from: string, last: string) => { asked.statements.push([from, last]); return fine(statementsOver(from, last)); },
        readStatementMonths: async (from: string, last: string) => { asked.months.push([from, last]); return fine(monthsOver(from, last)); },
      };
      case '@/components/workbench/operations/ledger/ledgerReads': return { readLedger: async (from: string, to: string) => { asked.ledger.push([from, to]); return fine(timeOver({ from, to })); } };
      case '@/lib/home/balanceSheetCard': return balanceSheetCard;
      case '@/lib/home/homeDates': return homeDates;
      case '@/lib/home/homeStatements': return homeStatements;
      case '@/lib/home/statementCard': return statementCard;
      case '@/lib/localToday': return { localToday: () => TODAY };
      case '@/lib/operations/ledger': return ledger;
      default: throw new Error(`dash05: ${HOST} imports ${name}, which this run does not hand in`);
    }
  };
  const exported: Record<string, unknown> = {};
  new Function('require', 'exports', compiled(code(HOST)))(hand, exported);
  const host = mounted(exported.default as () => React.ReactNode, undefined);
  /** The state the host hands its view, after every answer let through has landed. */
  const state = async (): Promise<HomeStatementsState> => {
    host.draw();
    await settled();
    host.draw();
    await settled();
    const drawn = host.draw();
    return (React.isValidElement(drawn) ? drawn.props as { readonly state: HomeStatementsState } : assert.fail('the host draws its view')).state;
  };
  return { asked, state, move: (to: HomeSpan): void => { bar = to; }, letEndsThrough: (): void => { for (const go of waiting.splice(0)) go(); } };
}

test('N5 THE HOST, RUN — dates that touch two calendar months ask the month-ends once, over the very span the statements are asked over, and draw each balance sheet by month when they answer; when the address moves, those held are never handed to the new dates; month-ends that disagree with the balance sheets’ own read are refused in the cards; dates inside one calendar month, and dates that hold no books day, never ask them and draw the balance sheets they drew; by source, one fifth reader, asked over the months’ own span', async () => {
  // FIVE CALENDAR MONTHS, today inside the fourth: asked over the statements' span — through today, not through the dates' last day.
  const host = hostOver(BAR);
  const before = await host.state();
  assert.deepEqual(host.asked, { ledger: [[BAR.from, BAR.to]], statements: [[BAR.from, TODAY]], months: [[BAR.from, TODAY]], sheets: [['2041-09-13', TODAY]], ends: [[BAR.from, TODAY]] });
  assert.deepEqual(kindsOf(before), [['ok', 'reading', 'ok'], ['ok', 'reading', 'ok']], 'the balance sheets wait, and nothing else does');
  host.letEndsThrough();
  const { heads, cards } = cardsByMonth();
  assert.deepEqual(sectionsOf(await host.state()).map((s) => okOf(s.balanceSheet)), cards.map((card) => ({ heads, card })));
  assert.equal(host.asked.ends.length, 1, 'asked once, however often it is drawn');
  // THE ADDRESS MOVES to two other months: everything else answers, and the month-ends held for the old dates are not handed to the new.
  host.move({ from: '2041-10-05', to: '2041-11-30' });
  assert.deepEqual(kindsOf(await host.state()), [['ok', 'reading', 'ok'], ['ok', 'reading', 'ok']], 'reading, never the old month-ends');
  assert.deepEqual([host.asked.statements.slice(1), host.asked.ends.slice(1)], [[['2041-10-05', '2041-11-30']], [['2041-10-05', '2041-11-30']]]);
  host.letEndsThrough();
  const [moved] = sectionsOf(await host.state());
  assert.deepEqual([okOf(moved.balanceSheet).heads, byMonthOf(okOf(moved.cashFlow)).months], [{ months: ['Oct', 'Nov'] }, ['Oct', 'Nov']]);
  // THE TWO READS DISAGREE: the cards refused, by name, in each section; the rest drawn on.
  const torn = hostOver(BAR, (from, last) => withEnd(KILN, '2041-12', (m) => ({ ...m, liabilities: [held('2210', 'Kiln loan', 30_100)] }), endsOver(from, last)));
  await torn.state();
  torn.letEndsThrough();
  const refused = await torn.state();
  assert.deepEqual(kindsOf(refused), [['ok', 'failed', 'ok'], ['ok', 'failed', 'ok']]);
  for (const s of sectionsOf(refused)) assert.deepEqual(s.balanceSheet, { kind: 'failed', words: [statementFailedWords(`BALANCE SHEETS: ${balanceTieWords('2210 (Kiln loan)', 'Dec 11, 2041', '$301.00', '$300.00')}`)] });
  // DATES INSIDE ONE CALENDAR MONTH: never asked, and the two days' cards.
  const one = hostOver({ from: '2041-11-01', to: '2041-11-30' });
  const single = sectionsOf(await one.state());
  assert.deepEqual([one.asked.statements, one.asked.months, one.asked.ends], [[['2041-11-01', '2041-11-30']], [], []]);
  assert.deepEqual(single.map((s) => okOf(s.balanceSheet).heads), Array.from({ length: 2 }, () => ({ first: 'Nov 1, 2041', second: 'Nov 30, 2041' })));
  assert.deepEqual(single.map((s) => (okOf(s.cashFlow) as CashFlow).heads), [['Nov'], ['Nov']]);
  // NO BOOKS DAY: never asked, and today's balance sheet alone.
  const ahead = hostOver(AHEAD);
  const blank = sectionsOf(await ahead.state());
  assert.deepEqual([ahead.asked.statements, ahead.asked.months, ahead.asked.ends, ahead.asked.sheets], [[], [], [], [[TODAY]]]);
  assert.deepEqual(blank.map((s) => okOf(s.balanceSheet).heads), Array.from({ length: 2 }, () => ({ first: null, second: 'Today' })));
  // BY SOURCE: one fifth reader, asked over the one span the months are.
  const source = code(HOST);
  for (const line of [
    'readBalanceSheetMonths(',
    'const monthsSpan = span === null || days === null || !byMonth ? null : statementsSpanOf(span, days);',
    'const months = useStatementMonthsRead(monthsSpan);',
    'const ends = useBalanceSheetMonthsRead(monthsSpan);',
  ]) assert.equal(count(source, line), 1, line);
});

// ── N6 · DRAWN ───────────────────────────────────────────────────────────────

const amount = (cents: number | null, text: string): MonthCardAmount => ({ cents, text });
const NONE = amount(null, '—');
const figure = (cents: number | null, text: string, tone: CashFlowMonthFigure['tone'] = null): CashFlowMonthFigure => ({ cents, text, tone });
const sheetRow = (name: string, months: readonly MonthCardAmount[], start: MonthCardAmount, change: MonthCardAmount): BalanceSheetMonthRow => ({ key: `row ${name}`, name, months, start, change });
/** A made-up balance sheet of two months, the second not read: a group of two rows and their Total, a group of one, and the last row. */
const PIER: BalanceSheetMonthView = {
  heads: { months: ['Nov', 'Dec'] },
  card: {
    key: 'book-pier', title: 'Balance sheet',
    groups: [
      { name: 'WHAT IT OWNS', rows: [sheetRow('Till', [amount(1_000, '$10.00'), NONE], amount(900, '$9.00'), amount(100, '$1.00')), sheetRow('Rope', [amount(2_050, '$20.50'), NONE], amount(2_100, '$21.00'), amount(-50, '-$0.50'))], total: sheetRow('Total', [amount(3_050, '$30.50'), NONE], amount(3_000, '$30.00'), amount(50, '$0.50')) },
      { name: 'WHAT IT OWES', rows: [sheetRow('Boat loan', [amount(700, '$7.00'), NONE], amount(800, '$8.00'), amount(-100, '-$1.00'))], total: null },
    ],
    bottom: sheetRow('Your equity', [amount(2_350, '$23.50'), NONE], amount(2_200, '$22.00'), amount(150, '$1.50')),
  },
};
const flowRow = (name: string, whole: boolean, months: readonly CashFlowMonthFigure[], total: homeStatements.CashFlowFigure, opens: readonly CashFlowMonthRow[] = []): CashFlowMonthRow => ({ key: `row ${name}`, name, whole, months, total, opens });
const total = (cents: number, text: string, tone: homeStatements.CashFlowFigure['tone'] = null): homeStatements.CashFlowFigure => ({ cents, text, tone });
/** A made-up cash flow of the same two months: a line that opens into an account. */
const TIDE: CashFlowByMonth = {
  key: 'book-pier', months: ['Nov', 'Dec'],
  rows: [
    flowRow('Cash at the start', false, [figure(900, '$9.00'), figure(null, '—')], total(900, '$9.00')),
    flowRow('Other in and out', false, [figure(-300, '-$3.00', 'out'), figure(null, '—')], total(-300, '-$3.00', 'out'), [flowRow('Nets', false, [figure(-300, '-$3.00', 'out'), figure(null, '—')], total(-300, '-$3.00', 'out'))]),
    flowRow('Cash at the end', true, [figure(600, '$6.00'), figure(null, '—')], total(600, '$6.00')),
  ],
};

const sheetHtml = (view: BalanceSheetView | BalanceSheetMonthView): string => htmlOf(createElement(BalanceSheetCardView, { state: { kind: 'ok', value: view } }));
const flowHtml = (flow: CashFlow | CashFlowByMonth): string => htmlOf(createElement(CashFlowCard, { state: { kind: 'ok', value: flow } }));
/** A head over its column of the sheet. */
const headHtml = (heads: readonly (readonly [number, string])[]): string =>
  `<div class="ts-live-ledger__row ts-live-ledger__row--head" aria-hidden="true"><p class="ts-live-ledger__col ts-live-ledger__col--name">Account</p>${heads.map(([column, head]) => `<p class="ts-live-ledger__col" style="grid-column:${column}">${head}</p>`).join('')}</div>`;
const sheetOpens = (columns: number, attribute: string, months: number): string => `<div class="${PNL_SHEET}" style="grid-template-columns:minmax(160px, 4fr) repeat(${columns}, minmax(max-content, 1fr))" data-${attribute}="${months}">`;
/** A balance's cell: the head it is named by, its words; a blank wears the blank's class. */
const cell = (head: string, text: string): string => `<p class="ts-live-ledger__amount${text === '—' ? ' ts-live-ledger__amount--none' : ''}" aria-label="${head} ${text}">${text}</p>`;
const balanceHtml = (name: string, whole: boolean, cells: readonly (readonly [string, string])[], style = ''): string =>
  `<div class="ts-live-ledger__row${whole ? ' ts-live-ledger__row--whole' : ''}"${style} data-balance-sheet-row="${name}"><p class="ts-live-ledger__type">${name}</p>${cells.map(([head, text]) => cell(head, text)).join('')}</div>`;
/** A cash flow's cell: its tone's class or the blank's, and — a total's — the sheet's column it stands in. */
const cashHtml = (head: string, text: string, tone: 'in' | 'out' | 'none', column: number | null = null): string =>
  `<p class="ts-live-ledger__amount${tone === 'in' ? ' text-brand-green' : tone === 'out' ? ' text-brand-red' : ''}${text === '—' ? ' ts-live-ledger__amount--none' : ''}"${column === null ? '' : ` style="grid-column:${column}"`} aria-label="${head} ${text}" data-cash-tone="${tone}">${text}</p>`;
const cashRowHtml = (name: string, whole: boolean, named: string, cells: readonly string[]): string => `<div class="ts-live-ledger__row${whole ? ' ts-live-ledger__row--whole' : ''}" data-cash-flow-row="${name}">${named}${cells.join('')}</div>`;
const plainName = (name: string): string => `<p class="ts-live-ledger__type">${name}</p>`;
const FIRST_LABEL = 'ts-post-card__label ts-live-ledger__label ts-live-ledger__label--first';
const LABEL = 'ts-post-card__label ts-live-ledger__label';

test('N6 DRAWN — the balance sheet and the cash flow by month on the income statement’s own sheet, its columns set once, on it: the head row — Account, each month over its own column, then Start and Change over the first two of the last three, or Total over the second alone; every row whole, cell by cell, with no style of its own but a total’s column; a blank in the blank’s class; a group’s name a paragraph of the sheet and no box around its rows; a line opened, its accounts on the same sheet; the three statements of a section on the same columns; and the two days’ balance sheet, today’s alone, the cash flow of its own heads and the words of one with nothing, drawn as they were', () => {
  // THE BALANCE SHEET, whole.
  assert.equal(sheetHtml(PIER), '<div class="ts-live-dash__pane" data-statement-card="balance-sheet" data-card-state="ok" data-balance-sheet-card="book-pier"><div class="ts-live-dash__scroll" data-balance-sheet-scroll="true">'
    + sheetOpens(5, 'balance-sheet-months', 2)
    + headHtml([[2, 'Nov'], [3, 'Dec'], [4, 'Start'], [5, 'Change']])
    + `<p class="${FIRST_LABEL}" data-balance-sheet-group="WHAT IT OWNS">WHAT IT OWNS</p>`
    + balanceHtml('Till', false, [['Nov', '$10.00'], ['Dec', '—'], ['Start', '$9.00'], ['Change', '$1.00']])
    + balanceHtml('Rope', false, [['Nov', '$20.50'], ['Dec', '—'], ['Start', '$21.00'], ['Change', '-$0.50']])
    + balanceHtml('Total', true, [['Nov', '$30.50'], ['Dec', '—'], ['Start', '$30.00'], ['Change', '$0.50']])
    + `<p class="${LABEL}" data-balance-sheet-group="WHAT IT OWES">WHAT IT OWES</p>`
    + balanceHtml('Boat loan', false, [['Nov', '$7.00'], ['Dec', '—'], ['Start', '$8.00'], ['Change', '-$1.00']])
    + balanceHtml('Your equity', true, [['Nov', '$23.50'], ['Dec', '—'], ['Start', '$22.00'], ['Change', '$1.50']])
    + '</div></div></div>');
  // THE CASH FLOW, whole — its total in the second of the last three columns, and a line that opens.
  const opener = '<button type="button" class="ts-live-ledger__type text-left" aria-expanded="false" data-row-opens="closed">Other in and out <span aria-hidden="true" class="inline-block">›</span></button>';
  assert.equal(flowHtml(TIDE), '<div class="ts-live-dash__pane" data-statement-card="cash-flow" data-card-state="ok"><div class="ts-live-dash__scroll" data-cash-flow-scroll="true">'
    + sheetOpens(5, 'cash-flow-months', 2)
    + headHtml([[2, 'Nov'], [3, 'Dec'], [5, 'Total']])
    + cashRowHtml('Cash at the start', false, plainName('Cash at the start'), [cashHtml('Nov', '$9.00', 'none'), cashHtml('Dec', '—', 'none'), cashHtml('Total', '$9.00', 'none', 5)])
    + cashRowHtml('Other in and out', false, opener, [cashHtml('Nov', '-$3.00', 'out'), cashHtml('Dec', '—', 'none'), cashHtml('Total', '-$3.00', 'out', 5)])
    + cashRowHtml('Cash at the end', true, plainName('Cash at the end'), [cashHtml('Nov', '$6.00', 'none'), cashHtml('Dec', '—', 'none'), cashHtml('Total', '$6.00', 'none', 5)])
    + '</div></div></div>');
  // A LINE OPENED: its account on the same sheet, set in, its total in the same column.
  const card = CashFlowCard({ state: { kind: 'ok', value: TIDE } }) as El;
  const lines = elementsIn((card.type as (props: Record<string, unknown>) => React.ReactNode)(card.props)).filter((el) => typeof el.type === 'function' && (el.props.row as CashFlowMonthRow | undefined)?.name === 'Other in and out');
  assert.equal(lines.length, 1, 'one line to press');
  const line = mounted(lines[0].type as (props: never) => React.ReactNode, lines[0].props);
  const [named] = elementsIn(line.draw()).filter((el) => typeof el.type === 'function' && 'onToggle' in el.props);
  (named.props.onToggle as () => void)();
  const accounts = elementsIn(line.draw()).filter((el) => el.props.inner === true && typeof el.type === 'function' && 'row' in el.props);
  assert.deepEqual(accounts.map((el) => htmlOf(el)), [cashRowHtml('Nets', false, '<p class="ts-live-ledger__type pl-4">Nets</p>', [cashHtml('Nov', '-$3.00', 'out'), cashHtml('Dec', '—', 'none'), cashHtml('Total', '-$3.00', 'out', 5)])]);
  // THE LEAVES' OWN, drawn: a whole row of each over five months, January blank.
  const { heads, cards } = cardsByMonth();
  const kilnHtml = sheetHtml({ heads, card: cards[0] });
  assert.ok(kilnHtml.includes(sheetOpens(8, 'balance-sheet-months', 5) + headHtml([[2, 'Sep'], [3, 'Oct'], [4, 'Nov'], [5, 'Dec'], [6, 'Jan'], [7, 'Start'], [8, 'Change']])), kilnHtml.slice(0, 900));
  const over = (texts: readonly string[], ends: readonly string[]): (readonly [string, string])[] => [...['Sep', 'Oct', 'Nov', 'Dec', 'Jan'], ...ends].map((head, i) => [head, texts[i]] as const);
  assert.ok(kilnHtml.includes(balanceHtml('Kiln checking', false, over(['$600.00', '$475.00', '$516.00', '$506.00', '—', '$520.00', '-$14.00'], ['Start', 'Change']))));
  assert.ok(kilnHtml.includes(balanceHtml('Glaze deposit', false, over(['$0.00', '$33.00', '$0.00', '$0.00', '—', '$0.00', '$0.00'], ['Start', 'Change']))));
  const tilesHtml = flowHtml(cashFlowByMonthOf(kilnInput, COLUMNS));
  assert.ok(tilesHtml.includes(sheetOpens(8, 'cash-flow-months', 5) + headHtml([[2, 'Sep'], [3, 'Oct'], [4, 'Nov'], [5, 'Dec'], [6, 'Jan'], [8, 'Total']])), tilesHtml.slice(0, 900));
  assert.ok(tilesHtml.includes(cashRowHtml('Revenue in', false, plainName('Revenue in'), [cashHtml('Sep', '+$80.00', 'in'), cashHtml('Oct', '$0.00', 'none'), cashHtml('Nov', '+$8.00', 'in'), cashHtml('Dec', '+$65.00', 'in'), cashHtml('Jan', '—', 'none'), cashHtml('Total', '+$153.00', 'in', 8)])));
  // THE SAME COLUMNS: the three statements of each section stand on sheets of one class, their columns the same text, each set once.
  const page = htmlOf(createElement('div', null, sectionsOf(homeStatementsByMonthStateOf(readsOver(BAR), MONTHS_READ, fine(ENDS))).map((section) => createElement(StatementsSectionView, { key: section.key, section })))); // DASH-07 (2027-01-01): re-pointed — the sections by themselves; the page drew them until then
  const sheets = [...page.matchAll(/<div class="(ts-live-dash__sheet[^"]*)" style="([^"]*)" data-([a-z-]+)="(\d+)"/g)].map((m) => m.slice(1, 5));
  const { gridTemplateColumns } = pnlColumnsOf(5);
  assert.deepEqual(sheets, Array.from({ length: 2 }, () => ['pnl-sheet', 'balance-sheet-months', 'cash-flow-months']).flat().map((name) => [PNL_SHEET, `grid-template-columns:${String(gridTemplateColumns)}`, name, '5']));
  assert.equal(count(page, 'grid-template-columns'), 6, 'the columns are set once a statement, on its sheet');
  assert.deepEqual([CARDS, SHEET_VIEW].map((file) => count(code(file), '<div className={PNL_SHEET} style={pnlColumnsOf(months.length)} data-')), [2, 1], 'the income statement’s and the cash flow’s; the balance sheet’s');
  // THE TWO DAYS' BALANCE SHEET, as it was: a group in its own box, each row on the ledger's own three columns.
  const plain = (name: string, first: string, second: string): BalanceSheetCardRow => ({ key: `row ${name}`, name, first: amount(1, first), second: amount(2, second) });
  const twoDays: BalanceSheetView = { heads: { first: 'Nov 1, 2041', second: 'Today' }, card: { key: 'book-pier', title: 'Balance sheet', groups: [{ name: 'WHAT IT OWNS', rows: [plain('Till', '$9.00', '$10.00'), plain('Rope', '$21.00', '$20.50')], total: plain('Total', '$30.00', '$30.50') }], bottom: plain('Your equity', '$30.00', '$30.50') } };
  const pane = '<div class="ts-live-dash__pane" data-statement-card="balance-sheet" data-card-state="ok" data-balance-sheet-card="book-pier">';
  assert.equal(sheetHtml(twoDays), `${pane}<div class="ts-live-ledger__row ts-live-ledger__row--head" aria-hidden="true"><p class="ts-live-ledger__col ts-live-ledger__col--name">Account</p><p class="ts-live-ledger__col ts-live-ledger__col--budget">Nov 1, 2041</p><p class="ts-live-ledger__col">Today</p></div>`
    + `<div data-balance-sheet-group="WHAT IT OWNS"><p class="${FIRST_LABEL}">WHAT IT OWNS</p>`
    + balanceHtml('Till', false, [['Nov 1, 2041', '$9.00'], ['Today', '$10.00']]) + balanceHtml('Rope', false, [['Nov 1, 2041', '$21.00'], ['Today', '$20.50']]) + balanceHtml('Total', true, [['Nov 1, 2041', '$30.00'], ['Today', '$30.50']])
    + `</div>${balanceHtml('Your equity', true, [['Nov 1, 2041', '$30.00'], ['Today', '$30.50']])}</div>`);
  // TODAY'S ALONE, as it was: each row on its own two columns.
  const alone = ' style="grid-template-columns:minmax(0, 1fr) 96px"';
  assert.equal(sheetHtml({ heads: { first: null, second: 'Today' }, card: { key: 'book-pier', title: 'Balance sheet', groups: [], bottom: { ...plain('Your equity', '', '$30.50'), first: null } } }),
    `${pane}<div class="ts-live-ledger__row ts-live-ledger__row--head"${alone} aria-hidden="true"><p class="ts-live-ledger__col ts-live-ledger__col--name">Account</p><p class="ts-live-ledger__col ts-live-ledger__col--budget">Today</p></div>${balanceHtml('Your equity', true, [['Today', '$30.50']], alone)}</div>`);
  // THE CASH FLOW OF ITS OWN HEADS, as it was: its own sheet and columns, a Total right after its months, no figure with a column of its own.
  const own: CashFlow = { key: 'book-pier', heads: ['Nov', 'Dec', 'Total'], nothing: null, rows: [{ key: 'row', name: 'Revenue in', whole: false, figures: [total(100, '+$1.00', 'in'), total(0, '$0.00'), total(100, '+$1.00', 'in')], opens: [] }] };
  assert.equal(flowHtml(own), '<div class="ts-live-dash__pane" data-statement-card="cash-flow" data-card-state="ok"><div class="ts-live-dash__scroll" data-cash-flow-scroll="true">'
    + '<div class="ts-live-dash__sheet" style="grid-template-columns:minmax(160px, 1fr) repeat(3, minmax(max-content, 1fr))" data-cash-flow-sheet="3">'
    + headHtml([[2, 'Nov'], [3, 'Dec'], [4, 'Total']])
    + cashRowHtml('Revenue in', false, plainName('Revenue in'), [cashHtml('Nov', '+$1.00', 'in'), cashHtml('Dec', '$0.00', 'none'), cashHtml('Total', '+$1.00', 'in')])
    + '</div></div></div>');
  // AND THE WORDS of one with nothing, alone in the words' pane.
  assert.equal(flowHtml({ key: 'book-pier', heads: [], rows: [], nothing: NO_CASH_ROW_WORDS }), `<div class="ts-live-dash__pane ts-live-dash__pane--words" data-statement-card="cash-flow" data-card-state="ok"><p class="ts-post-card__text" data-cash-flow-nothing="true">${NO_CASH_ROW_WORDS}</p></div>`);
});
