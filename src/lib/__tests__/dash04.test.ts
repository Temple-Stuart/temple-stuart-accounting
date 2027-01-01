/**
 * DASH-04 (2026-12-27) — THE INCOME STATEMENT BY MONTH: a column for each calendar month the dates touch, from the books.
 *
 * GET /api/statement/months (src/app/api/statement/months/route.ts), behind the statements route's own gate — the verified
 * cookie, then the users row, 401 and 404 before any other read — answers every book's revenue and expense lines of each
 * calendar month of a span, over the statements' one read a month at a time; src/components/home/statementReads.ts
 * readStatementMonths checks the answer whole; the pure leaf src/lib/home/homeStatements.ts cuts a span into its months
 * (spanMonthsOf), gives every row its figure in each month and holds an account's months to its Actual
 * (llcProfitAndLossByMonthOf, yourProfitAndLossByMonthOf); src/components/home/HomeStatements.tsx asks for the months when the
 * dates touch two calendar months or more; src/components/home/HomeStatementCard.tsx draws such a statement on one sheet, and
 * src/components/home/LineEntries.tsx a line's entries on it.
 *
 *   M1 THE MONTHS OF A SPAN · M2 THE ROUTE, BY CONTENT · M2 THE ROUTE, RUN · M3 THE READER · M4 THE STATEMENT, BY MONTH ·
 *   M4 REFUSED BY NAME · M5 THE PAGE'S STATE, BY MONTH · M5 THE HOST, RUN · M6 THE SHEET, DRAWN · M7 A LINE'S ENTRIES ON
 *   THE SHEET · M7 THE CLASSES
 *
 * Made-up everything: the users, their books, the accounts, the entries, the days, the cents and the key the cookie is
 * signed under. No database, no browser, no network. It pins this step's own files; globals.css and middleware.ts are read
 * by name only.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import postcss, { type Declaration } from 'postcss';
import tailwindcss from 'tailwindcss';
import ts from 'typescript';
Object.assign(globalThis, { React }); // the views' JSX reads React as a global under tsx (monthCards01.test.ts's way)
import tailwindConfig from '../../../tailwind.config';
import { code, functionBody } from '../sourceText';
import { signCookie, verifyCookie } from '../cookie-auth';
import * as statements from '../books/statements';
import * as statementsRead from '../books/statementsRead';
import { dayWords } from '../experienceWords';
import * as balanceSheetCard from '../home/balanceSheetCard';
import type { BalanceSheetRead } from '../home/balanceSheetCard';
import type { CompareRead } from '../home/compareCards';
import * as dashboardPages from '../home/dashboardPages'; // DASH-09 (2027-01-02): the leaf of the Dashboard's pages, which the host reads its address by
import * as homeDates from '../home/homeDates';
import { homeDatesOf, type HomeSpan } from '../home/homeDates';
import * as homeStatements from '../home/homeStatements';
import {
  HomeStatementsError, PERSONAL_DRAWS_CODE, PERSONAL_FLOW_KEY,
  holdsMonthColumns, llcProfitAndLossByMonthOf, llcProfitAndLossOf, monthsTieWords, spanMonthsOf, yourProfitAndLossByMonthOf, yourProfitAndLossOf,
  type BookMonthRead, type BookRef, type HomeStatementsErrorCode, type MonthsBook, type PnlItem, type PnlRow, type ProfitAndLoss, type SpanMonthsRead, type SpanStatementsRead,
} from '../home/homeStatements';
import type { MonthCardAmount } from '../home/monthCards';
import * as statementCard from '../home/statementCard';
import { VARIANCE_NOTE_WORDS, statementFailedWords, type StatementLine } from '../home/statementCard';
import * as ledger from '../operations/ledger';
import { BOOK_WORDS, LEDGER_LOADING_WORDS, ONE_TIME_WORDS, PLANNED_WORD, ledgerFailedWords, type BookWord, type LedgerPlanRow } from '../operations/ledger';
import { SIGNED_OUT_WORDS, type Read } from '@/components/workbench/operations/week/weekReads';
import { readStatementMonths, statementMonthsAnswerOf } from '@/components/home/statementReads';
import * as homeBalanceSheets from '@/components/home/HomeBalanceSheets';
import * as homeReportCard from '@/components/home/HomeReport';
import * as homeStatementCard from '@/components/home/HomeStatementCard';
import { CardWords, ProfitAndLossCard, READING, REFUSED, pnlColumnsOf, pnlPlaceColumn, type CardState } from '@/components/home/HomeStatementCard';
import { homeStatementsByMonthStateOf, homeStatementsStateOf, type HomeStatementsState, type StatementsSection } from '@/components/home/HomeStatements';
import { LineEntries, LineEntriesView, type LineEntriesState } from '@/components/home/LineEntries';

const ROUTE = 'src/app/api/statement/months/route.ts';
const HOST = 'src/components/home/HomeStatements.tsx';
const MIDDLEWARE = 'src/middleware.ts';
const GLOBALS = 'src/app/globals.css';
const count = (text: string, piece: string): number => text.split(piece).length - 1;
const squash = (text: string): string => text.replace(/\s+/g, ' ').trim();
const unescape = (html: string): string => html.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
process.env.JWT_SECRET = 'dash04 made-up key'; // the cookie's key for this run, made up — set outright, never defaulted

// ── M2's world: made-up users, books, chart rows and entries ─────────────────

interface User { readonly id: string; readonly email: string }
interface Book { readonly id: string; readonly userId: string; readonly name: string; readonly entity_type: string }
interface Coa { readonly id: string; readonly book: Book; readonly code: string; readonly name: string; readonly type: string }
interface Posting { readonly account: Coa; readonly side: 'D' | 'C'; readonly cents: number }
interface Entry {
  readonly id: string;
  readonly user: User;
  /** The ENTRY's book. */
  readonly book: Book;
  readonly day: string;
  readonly source: string;
  readonly reversal: boolean;
  readonly reversedBy: string | null;
  readonly postings: readonly Posting[];
}

const LINNET: User = { id: 'user-linnet', email: 'linnet@made-up' };
const PLOVER: User = { id: 'user-plover', email: 'plover@made-up' };
/** A user with no book. */
const SISKIN: User = { id: 'user-siskin', email: 'siskin@made-up' };
const USERS: readonly User[] = [PLOVER, LINNET, SISKIN];

const PRESS: Book = { id: 'book-press', userId: LINNET.id, name: 'Cinder press', entity_type: 'sole_prop' };
const HOUSE: Book = { id: 'book-house', userId: LINNET.id, name: 'Alder house', entity_type: 'personal' };
const DESK: Book = { id: 'book-desk', userId: LINNET.id, name: 'Basin desk', entity_type: 'trading' };
/** Another user's book, first by name. */
const BOATS: Book = { id: 'book-boats', userId: PLOVER.id, name: 'Aarde boats', entity_type: 'sole_prop' };
const USER_BOOKS: readonly Book[] = [PRESS, BOATS, DESK, HOUSE];

const chart = (id: string, book: Book, saved: string, name: string, type: string): Coa => ({ id, book, code: saved, name, type });
const P_BANK = chart('coa-p-bank', PRESS, '1041', 'Press checking', 'asset');
const P_FEES = chart('coa-p-fees', PRESS, '4312', 'Binding fees', 'revenue');
const P_RENT = chart('coa-p-rent', PRESS, '6051', 'Press rent', 'expense');
const P_PAPER = chart('coa-p-paper', PRESS, '5062', 'Paper stock', 'expense');
const P_CAPITAL = chart('coa-p-capital', PRESS, '3071', 'Press capital', 'equity');
const H_BANK = chart('coa-h-bank', HOUSE, '1042', 'House checking', 'asset');
const H_CLASSES = chart('coa-h-classes', HOUSE, '4033', 'Evening classes', 'revenue');
const H_FOOD = chart('coa-h-food', HOUSE, '6071', 'Groceries', 'expense');
const D_CASH = chart('coa-d-cash', DESK, '1043', 'Desk cash', 'asset');
const D_GAINS = chart('coa-d-gains', DESK, '4091', 'Option gains', 'revenue');
const D_FEES = chart('coa-d-fees', DESK, '5094', 'Desk fees', 'expense');
const B_BANK = chart('coa-b-bank', BOATS, '1044', 'Boats checking', 'asset');
const B_HIRE = chart('coa-b-hire', BOATS, '4177', 'Boat hire', 'revenue');

const debit = (account: Coa, cents: number): Posting => ({ account, side: 'D', cents });
const credit = (account: Coa, cents: number): Posting => ({ account, side: 'C', cents });
const entry = (id: string, user: User, book: Book, day: string, postings: readonly Posting[], more: Partial<Pick<Entry, 'source' | 'reversal' | 'reversedBy'>> = {}): Entry =>
  ({ id, user, book, day, source: 'manual', reversal: false, reversedBy: null, postings, ...more });

/** The span: from inside one November through early March, over a year's end and a leap February — five calendar months. */
const FROM = '2035-11-19';
const THROUGH = '2036-03-06';
const ENTRIES: readonly Entry[] = [
  entry('e-before', LINNET, PRESS, '2035-11-18', [debit(P_BANK, 9_900), credit(P_FEES, 9_900)]), // the day before the span: out
  entry('e-first', LINNET, PRESS, FROM, [debit(P_BANK, 41_000), credit(P_FEES, 41_000)]), // the span's first day: in
  entry('e-paper', LINNET, PRESS, '2035-11-30', [debit(P_PAPER, 6_350), credit(P_BANK, 6_350)]), // a month's last day
  entry('e-rent-dec', LINNET, PRESS, '2035-12-01', [debit(P_RENT, 80_000), credit(P_BANK, 80_000)]), // the next month's first
  entry('e-fees-dec', LINNET, PRESS, '2035-12-31', [debit(P_BANK, 12_500), credit(P_FEES, 12_500)]),
  entry('e-close', LINNET, PRESS, '2035-12-31', [debit(P_FEES, 53_500), credit(P_RENT, 80_000), credit(P_PAPER, 6_350), debit(P_CAPITAL, 32_850)], { source: 'year_end_close' }), // the closing entry: out
  entry('e-wrong', LINNET, PRESS, '2036-01-10', [debit(P_RENT, 80_000), credit(P_BANK, 80_000)], { reversedBy: 'e-wrong-back' }), // reversed: out
  entry('e-wrong-back', LINNET, PRESS, '2036-01-10', [credit(P_RENT, 80_000), debit(P_BANK, 80_000)], { reversal: true }), // and its reversal: out
  entry('e-rent-jan', LINNET, PRESS, '2036-01-11', [debit(P_RENT, 80_500), credit(P_BANK, 80_500)]),
  entry('e-cross', LINNET, HOUSE, '2036-01-15', [debit(P_PAPER, 1_275), credit(H_BANK, 1_275)]), // another book's entry on this book's account: in
  entry('e-stray', PLOVER, BOATS, '2036-01-06', [debit(P_RENT, 4_400), credit(B_BANK, 4_400)]), // another user's entry on the caller's account: out
  entry('e-hire', PLOVER, BOATS, '2036-01-05', [debit(B_BANK, 66_600), credit(B_HIRE, 66_600)]),
  entry('e-desk', LINNET, DESK, '2036-01-20', [debit(D_CASH, 29_485), debit(D_FEES, 640), credit(D_GAINS, 30_125)]),
  entry('e-classes', LINNET, HOUSE, '2036-02-01', [debit(H_BANK, 90_000), credit(H_CLASSES, 90_000)]),
  entry('e-food', LINNET, HOUSE, '2036-02-14', [debit(H_FOOD, 5_480), credit(H_BANK, 5_480)]),
  entry('e-refund', LINNET, PRESS, '2036-02-29', [debit(P_BANK, 2_100), credit(P_PAPER, 2_100)]), // paper sent back on a leap day: the month's line below nothing
  entry('e-last', LINNET, PRESS, THROUGH, [debit(P_BANK, 7_700), credit(P_FEES, 7_700)]), // the span's last day: in
  entry('e-after', LINNET, PRESS, '2036-03-07', [debit(P_BANK, 8_800), credit(P_FEES, 8_800)]), // the day after it: out
];

const held = (saved: string, name: string, cents: number) => ({ code: saved, name, cents });
const month = (name: string, revenue: readonly ReturnType<typeof held>[], expenses: readonly ReturnType<typeof held>[]) => ({ month: name, revenue, expenses });
/** What the route must answer the caller over the span: every book of the caller's, by name, with every month. */
const ANSWERED = {
  from: FROM,
  through: THROUGH,
  books: [
    { id: HOUSE.id, name: HOUSE.name, months: [
      month('2035-11', [], []), month('2035-12', [], []), month('2036-01', [], []),
      month('2036-02', [held('4033', 'Evening classes', 90_000)], [held('6071', 'Groceries', 5_480)]),
      month('2036-03', [], []),
    ] },
    { id: DESK.id, name: DESK.name, months: [
      month('2035-11', [], []), month('2035-12', [], []),
      month('2036-01', [held('4091', 'Option gains', 30_125)], [held('5094', 'Desk fees', 640)]),
      month('2036-02', [], []), month('2036-03', [], []),
    ] },
    { id: PRESS.id, name: PRESS.name, months: [
      month('2035-11', [held('4312', 'Binding fees', 41_000)], [held('5062', 'Paper stock', 6_350)]),
      month('2035-12', [held('4312', 'Binding fees', 12_500)], [held('6051', 'Press rent', 80_000)]),
      month('2036-01', [], [held('5062', 'Paper stock', 1_275), held('6051', 'Press rent', 80_500)]),
      month('2036-02', [], [held('5062', 'Paper stock', -2_100)]),
      month('2036-03', [held('4312', 'Binding fees', 7_700)], []),
    ] },
  ],
};
/** Each month's own days of the span: the first opens on the span's first day, the last closes on its last, February to its leap day. */
const MONTH_DAYS = [['2035-11-19', '2035-11-30'], ['2035-12-01', '2035-12-31'], ['2036-01-01', '2036-01-31'], ['2036-02-01', '2036-02-29'], ['2036-03-01', '2036-03-06']];
/** The read's clauses: the caller, live entries alone, the book's own accounts, the days, the closing entry out. */
const CLAUSES = ['je."userId" = ?', 'je.is_reversal = false', 'je.reversed_by_entry_id IS NULL', 'coa.entity_id IN (?)', 'je.date >= ?::date', 'je.date <= ?::date', "je.source_type <> 'year_end_close'"];

interface Rows { readonly user: unknown; readonly books: readonly unknown[]; readonly from: unknown; readonly through: unknown; readonly keepEntry: (e: Entry) => boolean; readonly keepLine: (p: Posting) => boolean }
/** The WHERE a read handed over, as a rule over the made-up entries: each clause by its own text, each ? the next value. A clause this stand-in does not know is a failure — nothing kept or dropped by a guess. */
function rowsAsked(where: { readonly sql: string; readonly values: readonly unknown[] }): Rows {
  const clauses = where.sql.split(' AND ');
  assert.deepEqual(clauses, CLAUSES, 'the span read’s own clauses, each once, in its order');
  assert.equal(where.values.length, 4, 'a value for every ?');
  const [user, book, from, through] = where.values;
  return {
    user, books: [book], from, through,
    keepEntry: (e) => e.user.id === user && !e.reversal && e.reversedBy === null && e.day >= String(from) && e.day <= String(through) && e.source !== 'year_end_close',
    keepLine: (p) => p.account.book.id === book,
  };
}

interface World {
  /** The cookie the request carries; null — none. */
  readonly cookie: string | null;
  /** When set, the books' reads fail with it. */
  readonly lost: Error | null;
  /** Every read, in order: the cookie, then each query by its name. */
  readonly calls: string[];
  /** What each query was asked. */
  readonly asked: { readonly call: string; readonly args: unknown }[];
  /** The rows' reads still waiting, and the most that ever waited at once. */
  readonly waiting: { now: number; most: number };
  /** Each fault the route answered through failClosedResponse. */
  readonly faults: unknown[];
}
const worldOf = (cookie: string | null, lost: Error | null = null): World => ({ cookie, lost, calls: [], asked: [], waiting: { now: 0, most: 0 }, faults: [] });
const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** A database that holds the made-up world — the users row, the books and the one summed-rows read, and nothing else: another query is a failure. */
function prismaOf(world: World) {
  const note = (call: string, args: unknown): void => { world.calls.push(call); world.asked.push({ call, args }); };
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
      const asked = rowsAsked(holes[0] as { readonly sql: string; readonly values: readonly unknown[] });
      note('$queryRaw', asked);
      world.waiting.now += 1;
      world.waiting.most = Math.max(world.waiting.most, world.waiting.now);
      await new Promise<void>((resolve) => setImmediate(resolve));
      world.waiting.now -= 1;
      if (world.lost !== null) throw world.lost;
      const sums = new Map<string, { readonly account: Coa; debits: number; credits: number }>();
      for (const e of ENTRIES) {
        if (!asked.keepEntry(e)) continue;
        for (const p of e.postings) {
          if (!asked.keepLine(p)) continue;
          const known = sums.get(p.account.id);
          const sum = known === undefined ? { account: p.account, debits: 0, credits: 0 } : known;
          sums.set(p.account.id, sum);
          if (p.side === 'D') sum.debits += p.cents;
          else sum.credits += p.cents;
        }
      }
      return [...sums.values()].sort((a, b) => byText(a.account.code, b.account.code)).map((s) => ({ code: s.account.code, name: s.account.name, type: s.account.type, debits: String(s.debits), credits: String(s.credits) }));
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
  "import { incomeStatementOf, type StatementLine } from '@/lib/books/statements';",
  "import { readOwnAccountSpanRows } from '@/lib/books/statementsRead';",
  "import { spanMonthsOf } from '@/lib/home/homeStatements';",
  "import { spanInput } from '@/lib/operations/ledger';",
];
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
      default: throw new Error(`dash04: ${ROUTE} imports ${name}, which is not one of its eight`);
    }
  };
  if (routeJs === null) routeJs = ts.transpileModule(code(ROUTE), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const exported: Record<string, unknown> = {};
  new Function('require', 'exports', routeJs)(hand, exported);
  return exported as { GET: (request: unknown) => Promise<Answer> };
}
/** One request of the route: its query, read through request.nextUrl.searchParams. */
const ask = (world: World, query: Readonly<Record<string, string>>): Promise<Answer> => routeOf(world).GET({ nextUrl: { searchParams: new URLSearchParams(query) } });

// ── M4's world: made-up books, a Time tab, and dated lines both reads are cut from ──

const FORGE: BookRef = { id: 'book-forge', name: 'Fell forge', type: 'sole_prop' };
const HEARTH: BookRef = { id: 'book-hearth', name: 'Hearth cottage', type: 'personal' };
/** A second Personal book: its groceries saved under the lettered form of the same code. */
const HUT: BookRef = { id: 'book-hut', name: 'Moor hut', type: 'personal' };
const SKIFF: BookRef = { id: 'book-skiff', name: 'Skiff desk', type: 'trading' };
const BOOKS: readonly BookRef[] = [FORGE, HEARTH, HUT, SKIFF];

interface Dated { readonly book: BookRef; readonly code: string; readonly name: string; readonly day: string; readonly cents: number }
const dated = (book: BookRef, saved: string, name: string, days: Readonly<Record<string, number>>): Dated[] => Object.entries(days).map(([day, cents]) => ({ book, code: saved, name, day, cents }));
/** What the books hold, by day and signed as a statement signs it. */
const LINES: readonly Dated[] = [
  ...dated(FORGE, '4150', 'Tour commissions', { '2033-11-12': 7_000, '2033-11-30': 5_000, '2034-01-08': 3_000 }),
  ...dated(FORGE, '4260', 'Newsletter', { '2033-12-05': 2_500, '2034-01-05': 2_500, '2034-02-05': 2_500 }),
  ...dated(FORGE, '5010', 'Iron stock', { '2033-11-20': 1_100 }),
  ...dated(FORGE, '6020', 'Forge rent', { '2033-11-15': 4_000, '2033-12-15': 4_000, '2034-01-15': 4_000, '2034-02-08': 4_000 }),
  ...dated(FORGE, '6030', 'Forge tools', { '2033-12-22': 900, '2034-02-09': -350 }), // tools sent back in February: below nothing
  ...dated(HEARTH, PERSONAL_DRAWS_CODE, 'Draws in', { '2033-12-20': 5_000, '2034-02-02': 1_000 }),
  ...dated(HEARTH, '4010', 'Wages', { '2033-11-25': 9_000, '2033-12-25': 9_000, '2034-01-25': 9_000, '2034-02-01': 4_500 }),
  ...dated(HEARTH, '5200', 'Data feed', { '2034-01-02': 700 }),
  ...dated(HEARTH, '6110', 'Groceries', { '2033-11-13': 810, '2033-12-13': 2_220, '2034-01-13': 2_030, '2034-02-03': 640 }),
  ...dated(HUT, 'P-6110', 'Groceries', { '2033-11-27': 400 }),
  ...dated(HEARTH, '7030', 'Train fares', { '2034-01-19': 1_900 }),
  ...dated(HEARTH, '8020', 'Choir dues', { '2033-12-09': 300 }),
  ...dated(SKIFF, '4020', 'Option gains', { '2033-11-16': 5_000, '2034-01-17': -1_250, '2034-02-07': 800 }),
  ...dated(SKIFF, '5080', 'Desk fees', { '2033-11-16': 150, '2033-12-01': 90 }),
];
/** One side of a book over some days: its lines dated inside them, one for each account, by code. */
function sideOver(book: BookRef, from: string, through: string, revenue: boolean): StatementLine[] {
  const sums = new Map<string, { code: string; name: string; cents: number }>();
  for (const l of LINES) {
    if (l.book.id !== book.id || l.day < from || l.day > through || /^(?:[A-Z]-)?4/.test(l.code) !== revenue) continue;
    const known = sums.get(l.code);
    if (known === undefined) sums.set(l.code, { code: l.code, name: l.name, cents: l.cents });
    else known.cents += l.cents;
  }
  return [...sums.values()].sort((a, b) => byText(a.code, b.code));
}
/** The statements' read over some days: each book's sums over them all. No bank account is tied, so no cash flow holds a row. */
const statementsOver = (from: string, through: string): SpanStatementsRead => ({
  from,
  through,
  books: BOOKS.map((book) => ({ ...book, revenue: sideOver(book, from, through, true), expenses: sideOver(book, from, through, false), equity: [], unclassified: [] })),
  cash_flows: [FORGE.id, PERSONAL_FLOW_KEY].map((key) => ({ key, rows: [], months: [] })),
});
/** The months' read over the same days: each book's sums of each month named, a day outside the span out. */
const monthsOver = (from: string, through: string, months: readonly string[]): SpanMonthsRead => ({
  from,
  through,
  books: BOOKS.map((book): MonthsBook => ({
    id: book.id,
    name: book.name,
    months: months.map((name): BookMonthRead => {
      const first = `${name}-01` > from ? `${name}-01` : from;
      const last = `${name}-31` < through ? `${name}-31` : through;
      return { month: name, revenue: sideOver(book, first, last, true), expenses: sideOver(book, first, last, false) };
    }),
  })),
});

const AT = '2033-12-06T09:00:00.000Z';
/** A plan line of the Time sheet with no record, in the book given, its budget the cents given. */
const plan = (account: string, name: string, cents: number, book: BookWord): LedgerPlanRow => ({
  id: null, key: `routine_line:${name}:${AT}`, address: { kind: 'routine_line', id: name, instant: AT }, match: null,
  day: '2033-12-06', time: '09:00', place: null, book, location: null, segments: null, coa: { account, name },
  vendor: null, instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: name, rating: null, note: null, plannedItems: null, itemsAt: null, notes: null, what: null,
  cents, outcome: null, actualCents: null, varianceCents: null, plannedMinutes: null, loggedMinutes: null,
  endDay: '2033-12-06', recurring: ONE_TIME_WORDS, frequency: null, covers: null, allDay: false, went: PLANNED_WORD,
});
/** The Time tab over some dates: Forge rent planned and held; Trade fair planned, and the books hold no line of it. */
const timeOver = (bar: HomeSpan): CompareRead => ({ from: bar.from, to: bar.to, sheet: [plan('B-6020', 'Forge rent', 20_000, BOOK_WORDS.sole_prop), plan('B-9010', 'Trade fair', 5_000, BOOK_WORDS.sole_prop)] });

/** The dates: inside one November to inside one March — five calendar months. Today is in February, so the books are read through it, and March is after their last day. */
const BAR: HomeSpan = { from: '2033-11-12', to: '2034-03-20' };
const TODAY = '2034-02-09';
const READ = statementsOver(BAR.from, TODAY);
const MONTHS = monthsOver(BAR.from, TODAY, ['2033-11', '2033-12', '2034-01', '2034-02']);
/** Dates wholly after today: no books day. */
const AHEAD: HomeSpan = { from: '2034-05-03', to: '2034-06-21' };

const llcInput = { book: FORGE, books: BOOKS, time: timeOver(BAR), span: BAR, read: READ };
const yourInput = { books: BOOKS, time: timeOver(BAR), span: BAR, read: READ };

/** Every row of a statement: its lines and totals, and the accounts each opens into. */
const rowsIn = (pnl: ProfitAndLoss): PnlRow[] => pnl.items.flatMap((item) => (item.kind === 'label' ? [] : [item.row, ...item.row.opens]));
/** A statement as its reader reads it: a heading's name; a row's name, Budget, Actual, Variance, then each month — an account a line opens into set in after it. */
const readOf = (pnl: ProfitAndLoss): (string | string[])[] => pnl.items.flatMap((item): (string | string[])[] => {
  if (item.kind === 'label') return [item.name];
  const cells = (row: PnlRow, inner: boolean): string[] => [inner ? `· ${row.name}` : row.name, row.budget.text, row.actual.text, row.versus.text, ...row.months.map((m) => m.text)];
  return [cells(item.row, false), ...item.row.opens.map((account) => cells(account, true))];
});
/** A statement with its months taken off it, on itself and on every row. */
const withoutMonths = (pnl: ProfitAndLoss): ProfitAndLoss => {
  const bare = (row: PnlRow): PnlRow => ({ ...row, months: [], opens: row.opens.map(bare) });
  return { ...pnl, months: [], items: pnl.items.map((item): PnlItem => (item.kind === 'label' ? item : { ...item, row: bare(item.row) })) };
};
/** The months' read with one book's month changed. */
const withMonth = (book: BookRef, name: string, change: (held: BookMonthRead) => BookMonthRead): SpanMonthsRead =>
  ({ ...MONTHS, books: MONTHS.books.map((b) => (b.id !== book.id ? b : { ...b, months: b.months.map((m) => (m.month === name ? change(m) : m)) })) });

// ── The page's other reads, and its state ────────────────────────────────────

/** The balance sheets over some days: every book of M4's, nothing in it. */
const sheetsOver = (days: readonly string[]): BalanceSheetRead => ({
  days: days.map((day) => ({ day, books: BOOKS.map((book) => ({ ...book, assets: [], liabilities: [], equity: [], total_assets_cents: 0, total_liabilities_cents: 0, total_equity_cents: 0, difference_cents: 0 })) })),
  bank: [],
});
const fine = <T,>(value: T): Read<T> => ({ ok: true, value });
const lost = (words: string): { readonly ok: false; readonly words: string } => ({ ok: false, words });
/** The page's other reads over some dates, every one answered. */
const readsOver = (bar: HomeSpan): Parameters<typeof homeStatementsStateOf>[0] => {
  const days = balanceSheetCard.balanceSheetDaysOf(bar, TODAY);
  return { dates: homeDatesOf(bar, TODAY), today: TODAY, time: fine(timeOver(bar)), span: days.first === null ? null : fine(statementsOver(bar.from, days.second.through)), sheets: fine(sheetsOver(days.asked)) };
};
const sectionsOf = (state: HomeStatementsState): readonly StatementsSection[] => (state.kind === 'ok' ? state.sections : assert.fail(`the statements are ${state.kind}`));
const pnlsOf = (state: HomeStatementsState): CardState<ProfitAndLoss>[] => sectionsOf(state).map((section) => section.pnl);
const drawnOf = (card: CardState<ProfitAndLoss>): ProfitAndLoss => (card.kind === 'ok' ? card.value : assert.fail(`the income statement is ${JSON.stringify(card)}`));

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
async function withFetch<T>(answer: (url: string) => { readonly status: number; readonly body: unknown }, work: () => Promise<T>): Promise<{ readonly value: T; readonly asked: readonly (readonly [string, unknown])[] }> {
  const asked: [string, unknown][] = [];
  const real = globalThis.fetch;
  globalThis.fetch = (async (url: unknown, init: unknown) => {
    asked.push([String(url), init]);
    const { status, body } = answer(String(url));
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  try { return { value: await work(), asked }; } finally { globalThis.fetch = real; }
}

// ── M1 · THE MONTHS OF A SPAN ────────────────────────────────────────────────

test('M1 THE MONTHS OF A SPAN — a whole year’s twelve, each from its first day through its last, February by the leap rule, a century’s included; a span that opens and closes inside months keeps its own first and last day; one day is one month, that day; a first day after the last holds none, inside one month too; month columns from two calendar months, none for dates inside one', () => {
  assert.deepEqual(spanMonthsOf('2035-01-01', '2035-12-31'), [
    { month: '2035-01', from: '2035-01-01', through: '2035-01-31' },
    { month: '2035-02', from: '2035-02-01', through: '2035-02-28' },
    { month: '2035-03', from: '2035-03-01', through: '2035-03-31' },
    { month: '2035-04', from: '2035-04-01', through: '2035-04-30' },
    { month: '2035-05', from: '2035-05-01', through: '2035-05-31' },
    { month: '2035-06', from: '2035-06-01', through: '2035-06-30' },
    { month: '2035-07', from: '2035-07-01', through: '2035-07-31' },
    { month: '2035-08', from: '2035-08-01', through: '2035-08-31' },
    { month: '2035-09', from: '2035-09-01', through: '2035-09-30' },
    { month: '2035-10', from: '2035-10-01', through: '2035-10-31' },
    { month: '2035-11', from: '2035-11-01', through: '2035-11-30' },
    { month: '2035-12', from: '2035-12-01', through: '2035-12-31' },
  ]);
  // THE LEAP RULE: a fourth year's February has 29 days; a century's 28; a fourth century's 29.
  for (const [year, last] of [['2036', '29'], ['2037', '28'], ['2100', '28'], ['2400', '29']]) {
    assert.deepEqual(spanMonthsOf(`${year}-02-01`, `${year}-03-01`), [{ month: `${year}-02`, from: `${year}-02-01`, through: `${year}-02-${last}` }, { month: `${year}-03`, from: `${year}-03-01`, through: `${year}-03-01` }], `February ${year}`);
  }
  // ITS OWN FIRST AND LAST DAY, over a year's end.
  assert.deepEqual(spanMonthsOf(FROM, THROUGH).map((m) => [m.from, m.through]), MONTH_DAYS);
  assert.deepEqual(spanMonthsOf(FROM, THROUGH).map((m) => m.month), ['2035-11', '2035-12', '2036-01', '2036-02', '2036-03']);
  assert.deepEqual(spanMonthsOf('2034-05-06', '2034-05-19'), [{ month: '2034-05', from: '2034-05-06', through: '2034-05-19' }], 'inside one month: its own days');
  assert.deepEqual(spanMonthsOf('2034-05-17', '2034-05-17'), [{ month: '2034-05', from: '2034-05-17', through: '2034-05-17' }], 'one day: one month, that day');
  // UPSIDE DOWN: no month — inside one month, over two, over a year's end.
  for (const [from, through] of [['2034-05-18', '2034-05-17'], ['2034-06-01', '2034-05-31'], ['2035-01-01', '2034-12-31']]) assert.deepEqual(spanMonthsOf(from, through), [], `${from} → ${through}`);
  // WHETHER A STATEMENT HOLDS MONTH COLUMNS.
  for (const [from, to] of [['2034-05-31', '2034-06-01'], ['2034-12-31', '2035-01-01'], [BAR.from, BAR.to], ['2035-01-01', '2035-12-31']]) assert.equal(holdsMonthColumns({ from, to }), true, `${from} → ${to}`);
  for (const [from, to] of [['2034-05-01', '2034-05-31'], ['2034-05-06', '2034-05-19'], ['2034-05-17', '2034-05-17']]) assert.equal(holdsMonthColumns({ from, to }), false, `${from} → ${to}`);
});

// ── M2 · THE ROUTE ───────────────────────────────────────────────────────────

test('M2 THE ROUTE, BY CONTENT — GET alone; its eight imports and no other; the gate’s lines open the handler, then the span, the months, the caller’s books by the caller’s id, and the one read a book a month over the month’s own days; every query names the caller; no write, no call out, nothing made absolute, no raw error, no tab gate; the path stands under no entry of PUBLIC_PATHS', () => {
  const route = code(ROUTE);
  const source = ts.createSourceFile(ROUTE, route, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS);
  assert.deepEqual(source.statements.filter(ts.isImportDeclaration).map((statement) => statement.getText()), IMPORTS);
  const exported = source.statements.filter((statement) => ts.canHaveModifiers(statement) && ts.getModifiers(statement)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword));
  assert.deepEqual(exported.map((statement) => (ts.isFunctionDeclaration(statement) && statement.name !== undefined ? statement.name.text : statement.getText())), ['GET'], 'GET, and nothing else exported');
  const handler = functionBody(route, 'GET');
  if (handler === null) return assert.fail('the route holds GET');
  // IN ORDER, NOTHING BETWEEN: the gate, the span, the months, the caller's books.
  const opens = [
    "export async function GET(request: NextRequest) { try { const userEmail = await getVerifiedEmail(); if (!userEmail) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }",
    "const user = await prisma.users.findFirst({ where: { email: userEmail } }); if (!user) { return NextResponse.json({ error: 'User not found' }, { status: 404 }); }",
    "const span = spanInput(request.nextUrl.searchParams.get('from'), request.nextUrl.searchParams.get('through'));",
    "if (!span.ok) return NextResponse.json({ error: 'Validation', field: span.field === 'from' ? 'from' : 'through', message: span.message }, { status: 400 });",
    'const { from, to: through } = span;',
    'const months = spanMonthsOf(from, through);',
    "const books = await prisma.entities.findMany({ where: { userId: user.id }, select: { id: true, name: true }, orderBy: [{ name: 'asc' }, { id: 'asc' }], });",
  ].join(' ');
  const body = squash(handler);
  assert.ok(body.startsWith(opens), `the handler opens: ${body.slice(0, opens.length)}`);
  // THEN each month of each book, by the one read, over the month's own days; the answer names the span it answers; the fault's one line closes it.
  const rest = body.slice(opens.length);
  const pieces = [
    'for (const month of months) {',
    'const statement = incomeStatementOf(await readOwnAccountSpanRows(prisma, { userId: user.id, entityIds: [book.id], from: month.from, through: month.through }));',
    'held.push({ month: month.month, revenue: linesOf(statement.revenue), expenses: linesOf(statement.expenses) });',
    'return { id: book.id, name: book.name, months: held };',
    'return NextResponse.json({ from, through, books: answered });',
    "catch (error) { return failClosedResponse('Statement months GET', 'Failed to load the months', error); }",
  ];
  const at = pieces.map((piece) => { assert.equal(count(rest, piece), 1, piece); return rest.indexOf(piece); });
  assert.deepEqual(at, [...at].sort((a, b) => a - b), 'in this order');
  // EVERY QUERY NAMES THE CALLER: two through the client, one read handed it — and it reads no more.
  assert.deepEqual([...handler.matchAll(/\bprisma\b(?:\.\w+)*/g)].map((m) => m[0]), ['prisma.users.findFirst', 'prisma.entities.findMany', 'prisma'], 'the users row, the books, and the client handed to the one read');
  assert.equal(count(route, 'readOwnAccountSpanRows('), 1);
  assert.equal(count(route, 'userId: user.id'), 2, 'the books and the read, each by the caller’s id');
  assert.doesNotMatch(route, /\.(?:create|update|upsert|delete)(?:Many)?\(|\$(?:queryRaw|executeRaw|transaction)|\b(?:INSERT|UPDATE|DELETE|SELECT)\b/, 'no write, and no query text of its own');
  assert.doesNotMatch(route, /\bfetch\(|https?:|plaid|stripe|openai|anthropic/i, 'no call out');
  assert.doesNotMatch(route, /Math\.|toFixed|parseFloat/, 'nothing made absolute, nothing rounded');
  assert.doesNotMatch(route, /error\.|String\(error|console\./, 'no raw error');
  assert.doesNotMatch(route, /requireTabAccess|requireTier|requireAdmin|tab:|cookies\(/, 'no tab gate, and no raw cookie value');
  // THE PATH IS NOT PUBLIC: no entry of the list is the path or stands above it (the list's own rule: p, or p + /).
  const middleware = ts.createSourceFile(MIDDLEWARE, code(MIDDLEWARE), ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS);
  const listed: string[] = [];
  for (const statement of middleware.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const { name, initializer } of statement.declarationList.declarations) {
      if (name.getText() !== 'PUBLIC_PATHS' || initializer === undefined || !ts.isArrayLiteralExpression(initializer)) continue;
      for (const element of initializer.elements) listed.push(ts.isStringLiteralLike(element) ? element.text : assert.fail(`an entry of PUBLIC_PATHS that is no text: ${element.getText()}`));
    }
  }
  assert.ok(listed.includes('/'), 'PUBLIC_PATHS is read');
  const path = '/api/statement/months';
  assert.deepEqual(listed.filter((p) => path === p || path.startsWith(`${p}/`)), [], 'the path stands under no entry of PUBLIC_PATHS');
});

test('M2 THE ROUTE, RUN — no cookie, a cookie whose signature was changed, one signed under another key and one with no signature each answer 401 having read nothing but the cookie; a signed cookie of no user answers 404 having read the users row alone; a span that is no span, upside down or past the longest answers 400 by its field before a book is read; then every book of the caller’s and no other’s, with every calendar month of the span, each read once over its own days: the span’s first and last days in, a day outside it out, a reversed entry and its reversal out, the closing entry out, another book’s entry on this book’s account in, another user’s entry out, a refund’s month signed, a month that holds nothing two empty lists; a user with no book, no book and no read; a read that fails, 500 with no raw error', async () => {
  const cookie = signCookie(LINNET.email);
  const span = { from: FROM, through: THROUGH };
  // THE GATE: four cookies that are no one's.
  const signature = cookie.slice(LINNET.email.length + 1);
  const cookies: readonly (readonly [string, string | null])[] = [
    ['no cookie', null],
    ['a signature changed', `${LINNET.email}.${signature.slice(0, -1)}${signature.endsWith('0') ? '1' : '0'}`],
    ['signed under another key', `${LINNET.email}.${createHmac('sha256', 'another made-up key').update(LINNET.email).digest('hex')}`],
    ['no signature', LINNET.email],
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
    [{ from: FROM, through: '2035-11-31' }, 'through', "to \"2035-11-31\" is not a 'YYYY-MM-DD' day"],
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
  // WHAT IT READ: the cookie, the users row by the verified email, the books by the caller's id, then one read a book a month.
  assert.deepEqual(world.calls, ['cookie', 'users.findFirst', 'entities.findMany', ...Array.from({ length: 15 }, () => '$queryRaw')]);
  assert.deepEqual(world.asked[0].args, { where: { email: LINNET.email } });
  assert.deepEqual(world.asked[1].args, { where: { userId: LINNET.id }, select: { id: true, name: true }, orderBy: [{ name: 'asc' }, { id: 'asc' }] });
  const rows = world.asked.slice(2).map((a) => a.args as Rows);
  assert.deepEqual([...new Set(rows.map((r) => r.user))], [LINNET.id], 'every read by the caller’s id');
  for (const book of [HOUSE, DESK, PRESS]) assert.deepEqual(rows.filter((r) => r.books[0] === book.id).map((r) => [r.from, r.through]), MONTH_DAYS, `${book.name}: each month once, in turn, over its own days`);
  assert.equal(world.waiting.most, 3, 'the three books at once, one month of each at a time');
  // THE MONTHS ADD to the same read over the whole span: every account of every book, and no account more.
  for (const book of ANSWERED.books) {
    const whole = statements.incomeStatementOf(await statementsRead.readOwnAccountSpanRows(prismaOf(worldOf(cookie)) as never, { userId: LINNET.id, entityIds: [book.id], from: FROM, through: THROUGH }));
    for (const [side, lines] of [['revenue', whole.revenue], ['expenses', whole.expenses]] as const) {
      const sums = new Map<string, number>();
      for (const m of book.months) for (const l of m[side]) { const known = sums.get(l.code); sums.set(l.code, known === undefined ? l.cents : known + l.cents); }
      assert.deepEqual([...sums.entries()].sort(([a], [b]) => byText(a, b)), lines.map((l) => [l.code, l.amount]), `${book.name}, its ${side}`);
    }
  }
  // INSIDE ONE MONTH: one month, its own days.
  const short = worldOf(cookie);
  const answer = await ask(short, { from: '2036-02-10', through: '2036-02-14' });
  assert.deepEqual((answer.body.books as typeof ANSWERED.books).map((b) => b.months), [[month('2036-02', [], [held('6071', 'Groceries', 5_480)])], [month('2036-02', [], [])], [month('2036-02', [], [])]]);
  // NO BOOK: none answered, no row read.
  const none = worldOf(signCookie(SISKIN.email));
  assert.deepEqual(await ask(none, span), { status: 200, body: { ...span, books: [] } });
  assert.deepEqual(none.calls, ['cookie', 'users.findFirst', 'entities.findMany']);
  // A READ THAT FAILS: the raw error stays on the server.
  const fault = new Error('made-up: the ledger went away');
  const failing = worldOf(cookie, fault);
  assert.deepEqual(await ask(failing, span), { status: 500, body: { error: 'Failed to load the months', stage: 'Statement months GET' } });
  assert.deepEqual(failing.faults, [fault]);
});

// ── M3 · THE READER ──────────────────────────────────────────────────────────

test('M3 THE READER — a months answer checked whole for the span that was asked: the route’s failure in its own words; another span, no books, a book with no id, a book twice, no months, too few, too many, a month out of its place, lines that are no list and a line that is not whole cents each not ok by name; what an answer carries beyond a line’s code, name and cents is not carried on; the one request and its address', async () => {
  const [from, through] = ['2034-04-12', '2034-06-05'];
  const loft = { id: 'book-loft', name: 'Linen loft', months: [
    month('2034-04', [held('4210', 'Cloth club', 1_900)], []),
    month('2034-05', [held('4210', 'Cloth club', 2_050)], [held('6010', 'Loft rent', 3_100), held('6080', 'Dyes', -75)]),
    month('2034-06', [], []),
  ] };
  const shed = { id: 'book-shed', name: 'Tin shed', months: [month('2034-04', [], []), month('2034-05', [], []), month('2034-06', [], [])] };
  const whole = { from, through, books: [loft, shed] };
  const readAs = (value: Record<string, unknown>) => statementMonthsAnswerOf({ ok: true, value }, from, through);
  assert.deepEqual(readAs(whole), { ok: true, value: whole });
  assert.deepEqual(readAs({ ...whole, books: [] }), { ok: true, value: { from, through, books: [] } }, 'no book: whole all the same');
  // NOTHING ELSE OF WHAT CAME is carried on.
  const more = { ...whole, made: 'up', books: [{ ...loft, type: 'personal', months: loft.months.map((m) => ({ ...m, note: 'more', revenue: m.revenue.map((l) => ({ ...l, amount: 1 })), expenses: m.expenses.map((l) => ({ ...l, type: 'expense' })) })) }, shed] };
  assert.deepEqual(readAs(more), { ok: true, value: whole });
  // NOT OK, BY NAME.
  const second = (change: Record<string, unknown>) => ({ ...whole, books: [{ ...loft, months: [loft.months[0], { ...loft.months[1], ...change }, loft.months[2]] }, shed] });
  const refused: readonly (readonly [Record<string, unknown>, string])[] = [
    [{ ...whole, from: '2034-04-13' }, `the months came back for "2034-04-13" → "${through}", not the ${from} → ${through} that was asked`],
    [{ ...whole, through: '2034-06-06' }, `the months came back for "${from}" → "2034-06-06", not the ${from} → ${through} that was asked`],
    [{ from, through }, 'the months came back without their books'],
    [{ ...whole, books: { loft } }, 'the months came back without their books'],
    [{ ...whole, books: [loft, { name: shed.name, months: shed.months }] }, 'the months came back with book 2 without its id and its name'],
    [{ ...whole, books: [{ id: loft.id, months: loft.months }, shed] }, 'the months came back with book 1 without its id and its name'],
    [{ ...whole, books: [loft, null] }, 'the months came back with book 2 without its id and its name'],
    [{ ...whole, books: [loft, shed, { ...loft }] }, 'the months came back with the book "Linen loft" twice'],
    [{ ...whole, books: [{ id: loft.id, name: loft.name }, shed] }, 'the months came back without the months of "Linen loft"'],
    [{ ...whole, books: [{ ...loft, months: loft.months.slice(0, 2) }, shed] }, `the months came back with 2 of "Linen loft", not the 3 of ${from} to ${through}`],
    [{ ...whole, books: [loft, { ...shed, months: [...shed.months, month('2034-07', [], [])] }] }, `the months came back with 4 of "Tin shed", not the 3 of ${from} to ${through}`],
    [{ ...whole, books: [{ ...loft, months: [loft.months[0], loft.months[2], loft.months[1]] }, shed] }, 'the months came back with "2034-06" as month 2 of "Linen loft", not 2034-05'],
    [{ ...whole, books: [{ ...loft, months: [loft.months[0], 'May', loft.months[2]] }, shed] }, 'the months came back with no month as month 2 of "Linen loft", not 2034-05'],
    [second({ revenue: undefined }), 'the months came back without the revenue lines of "Linen loft" in 2034-05'],
    [second({ expenses: {} }), 'the months came back without the expense lines of "Linen loft" in 2034-05'],
    [second({ revenue: [{ code: '4210', name: 'Cloth club', cents: 20.5 }] }), 'the months came back with a revenue line of "Linen loft" in 2034-05 that is not a code, a name and whole cents — line 1 of 1'],
    [second({ expenses: [loft.months[1].expenses[0], { code: '6080', name: 'Dyes', cents: '-75' }] }), 'the months came back with an expense line of "Linen loft" in 2034-05 that is not a code, a name and whole cents — line 2 of 2'],
    [second({ expenses: [{ name: 'Dyes', cents: -75 }] }), 'the months came back with an expense line of "Linen loft" in 2034-05 that is not a code, a name and whole cents — line 1 of 1'],
  ];
  for (const [value, words] of refused) assert.deepEqual(readAs(value), { ok: false, words: statementFailedWords(words) });
  // THE ROUTE'S FAILURE, in its own words.
  assert.deepEqual(statementMonthsAnswerOf(lost('made-up: the months would not come'), from, through), { ok: false, words: 'Your books could not be read — made-up: the months would not come' });
  // THE ONE REQUEST: its address, and the way every read here is asked.
  const asked = await withFetch(() => ({ status: 200, body: whole }), () => readStatementMonths(from, through));
  assert.deepEqual(asked.value, { ok: true, value: whole });
  assert.deepEqual(asked.asked, [[`/api/statement/months?from=${from}&through=${through}`, { cache: 'no-store', redirect: 'manual' }]], 'asked once');
  const signedOut = await withFetch(() => ({ status: 401, body: { error: 'Unauthorized' } }), () => readStatementMonths(from, through));
  assert.deepEqual(signedOut.value, { ok: false, words: statementFailedWords(SIGNED_OUT_WORDS) });
  const invalid = await withFetch(() => ({ status: 400, body: { error: 'Validation', field: 'through', message: 'made-up: no such day' } }), () => readStatementMonths(from, through));
  assert.deepEqual(invalid.value, { ok: false, words: statementFailedWords('Validation: made-up: no such day') });
});

// ── M4 · THE STATEMENT, BY MONTH ─────────────────────────────────────────────

test('M4 THE STATEMENT, BY MONTH — a column for each calendar month the dates touch, headed with its three letters; an account’s month the sum of its lines in it, blank where the books hold none; a total, a cost group, a Trading book’s line and a bottom line hold their sum in a month the books were read over, $0.00 when it holds nothing, and are blank in one they were not; every row’s months add to its Actual; asked for no month a statement holds none and is the one it was; with no books day every month is blank; two months of one name carry their year', () => {
  // THE BUSINESS BOOK'S. Budget, Actual, Variance, then November to March — the books read through February 9.
  const llc = llcProfitAndLossByMonthOf(llcInput, { read: MONTHS });
  assert.deepEqual(llc.months, ['Nov', 'Dec', 'Jan', 'Feb', 'Mar']);
  assert.deepEqual(readOf(llc), [
    'Travel commissions',
    ['Tour commissions', '—', '$150.00', '—', '$120.00', '—', '$30.00', '—', '—'],
    'Subscriptions',
    ['Newsletter', '—', '$75.00', '—', '—', '$25.00', '$25.00', '$25.00', '—'],
    ['Total revenue', '—', '$225.00', '—', '$120.00', '$25.00', '$55.00', '$25.00', '—'],
    'Costs',
    ['Cost of revenue', '—', '$11.00', '—', '$11.00', '$0.00', '$0.00', '$0.00', '—'],
    ['· Iron stock', '—', '$11.00', '—', '$11.00', '—', '—', '—', '—'],
    ['Operating costs', '$200.00', '$165.50', '$40.00', '$40.00', '$49.00', '$40.00', '$36.50', '—'],
    ['· Forge rent', '$200.00', '$160.00', '$40.00', '$40.00', '$40.00', '$40.00', '$40.00', '—'],
    ['· Forge tools', '—', '$5.50', '—', '—', '$9.00', '—', '-$3.50', '—'],
    ['Travel', '$50.00', '$0.00', '$50.00', '$0.00', '$0.00', '$0.00', '$0.00', '—'],
    ['· Trade fair', '$50.00', '$0.00', '$50.00', '—', '—', '—', '—', '—'],
    ['LLC profit', '—', '$48.50', '—', '$69.00', '-$24.00', '$15.00', '-$11.50', '—'],
  ]);
  // YOURS: two Personal books' groceries under one account; the Trading book's line its revenue less its expenses.
  const yours = yourProfitAndLossByMonthOf(yourInput, { read: MONTHS });
  assert.deepEqual(yours.months, ['Nov', 'Dec', 'Jan', 'Feb', 'Mar']);
  assert.deepEqual(readOf(yours), [
    'From Fell forge',
    ['Draws in', '—', '$60.00', '—', '—', '$50.00', '—', '$10.00', '—'],
    'Income',
    ['Wages', '—', '$315.00', '—', '$90.00', '$90.00', '$90.00', '$45.00', '—'],
    'Trading',
    ['Skiff desk', '—', '$43.10', '—', '$48.50', '-$0.90', '-$12.50', '$8.00', '—'],
    ['· Option gains', '—', '$45.50', '—', '$50.00', '—', '-$12.50', '$8.00', '—'],
    ['· Desk fees', '—', '$2.40', '—', '$1.50', '$0.90', '—', '—', '—'],
    ['Data feed', '—', '$7.00', '—', '—', '—', '$7.00', '—', '—'],
    ['Trading net', '—', '$36.10', '—', '$48.50', '-$0.90', '-$19.50', '$8.00', '—'],
    'Life · Homebase',
    ['Groceries', '—', '$61.00', '—', '$12.10', '$22.20', '$20.30', '$6.40', '—'],
    ['Choir dues', '—', '$3.00', '—', '—', '$3.00', '—', '—', '—'],
    ['Homebase total', '—', '$64.00', '—', '$12.10', '$25.20', '$20.30', '$6.40', '—'],
    'Life · Travel',
    ['Train fares', '—', '$19.00', '—', '—', '—', '$19.00', '—', '—'],
    ['Your net income', '—', '$328.10', '—', '$126.40', '$113.90', '$31.20', '$56.60', '—'],
  ]);
  // EVERY ROW'S MONTHS SUM TO ITS ACTUAL — an account's, a total's, a group's, a Trading book's, a bottom line's; a blank is null, never 0.
  for (const row of [...rowsIn(llc), ...rowsIn(yours)]) {
    assert.equal(row.months.length, 5, `${row.name}: a figure under each head`);
    assert.equal(row.months.reduce((sum, m) => (m.cents === null ? sum : sum + m.cents), 0), row.actual.cents, `${row.name}: its months add to its Actual`);
    for (const m of row.months) assert.equal(m.text === '—', m.cents === null, `${row.name}: a blank holds no figure`);
  }
  // ASKED FOR NO MONTH: none, on itself and on every row — and in every other way the statement by month.
  const noMonth = [llcProfitAndLossOf(llcInput), yourProfitAndLossOf(yourInput)];
  for (const pnl of noMonth) {
    assert.deepEqual(pnl.months, []);
    for (const row of rowsIn(pnl)) assert.deepEqual(row.months, [], row.name);
  }
  assert.deepEqual([withoutMonths(llc), withoutMonths(yours)], noMonth);
  // NO BOOKS DAY: a column for each month all the same, and every one blank — a total's too, never $0.00.
  const ahead = { books: BOOKS, time: timeOver(AHEAD), span: AHEAD, read: null };
  for (const pnl of [llcProfitAndLossByMonthOf({ ...ahead, book: FORGE }, { read: null }), yourProfitAndLossByMonthOf(ahead, { read: null })]) {
    assert.deepEqual(pnl.months, ['May', 'Jun']);
    assert.ok(rowsIn(pnl).length > 0, 'a statement is drawn');
    for (const row of rowsIn(pnl)) assert.deepEqual([row.actual.text, ...row.months.map((m) => m.text)], ['$0.00', '—', '—'], row.name);
  }
  // TWO MONTHS OF ONE NAME: each carries its year; the others do not.
  const long: HomeSpan = { from: '2033-02-10', to: '2034-03-05' };
  const names = ['2033-02', '2033-03', '2033-04', '2033-05', '2033-06', '2033-07', '2033-08', '2033-09', '2033-10', '2033-11', '2033-12', '2034-01', '2034-02', '2034-03'];
  const over = llcProfitAndLossByMonthOf({ book: FORGE, books: BOOKS, time: timeOver(long), span: long, read: statementsOver(long.from, long.to) }, { read: monthsOver(long.from, long.to, names) });
  assert.deepEqual(over.months, ['Feb 2033', 'Mar 2033', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb 2034', 'Mar 2034']);
  const newsletter = rowsIn(over).find((row) => row.name === 'Newsletter');
  assert.deepEqual(newsletter?.months.map((m) => m.text), ['—', '—', '—', '—', '—', '—', '—', '—', '—', '—', '$25.00', '$25.00', '$25.00', '—'], 'each month under its own head');
});

/** A statement refused by name: the error's own class, its code, and its words whole. */
function refusedAs(work: () => unknown, what: HomeStatementsErrorCode, words: string): void {
  assert.throws(work, (error: unknown) => {
    assert.ok(error instanceof HomeStatementsError, String(error));
    assert.deepEqual([error.code, error.message], [what, `STATEMENTS: ${words}`]);
    return true;
  }, words);
}

test('M4 REFUSED BY NAME — months that do not add to the Actual, said with both figures; an account the months hold a line of and the statement does not; months over another span than the statements’; months with no statements read, and statements with no months; a book the balance sheets hold and the months do not; a line in a month the dates do not hold; a month’s revenue line in a cost range — each a HomeStatementsError with its code and its words', () => {
  const llcOf = (read: SpanMonthsRead | null) => () => llcProfitAndLossByMonthOf(llcInput, { read });
  const yoursOf = (read: SpanMonthsRead | null) => () => yourProfitAndLossByMonthOf(yourInput, { read });
  const RELOAD = 'The two reads of your books disagree — reload the page.';
  const span = `${BAR.from} to ${TODAY}`;
  assert.equal(monthsTieWords('4150 (Tour commissions)', '$149.00', '$150.00'), `4150 (Tour commissions): its months add to $149.00; its Actual reads $150.00. ${RELOAD}`);
  // THE TIE: a month a dollar short; a month's line gone; the Trading book's and yours, each by its own statement's name.
  const lines = (side: 'revenue' | 'expenses', change: (held: readonly StatementLine[]) => readonly StatementLine[]) => (m: BookMonthRead): BookMonthRead => ({ ...m, [side]: change(m[side]) });
  const cents = (saved: string, to: number) => (held: readonly StatementLine[]) => held.map((l) => (l.code === saved ? { ...l, cents: to } : l));
  const without = (saved: string) => (held: readonly StatementLine[]) => held.filter((l) => l.code !== saved);
  const and = (...more: readonly StatementLine[]) => (held: readonly StatementLine[]) => [...held, ...more];
  refusedAs(llcOf(withMonth(FORGE, '2034-01', lines('revenue', cents('4150', 2_900)))), 'not-tied', `Fell forge's income statement: 4150 (Tour commissions): its months add to $149.00; its Actual reads $150.00. ${RELOAD}`);
  refusedAs(llcOf(withMonth(FORGE, '2034-02', lines('expenses', without('6030')))), 'not-tied', `Fell forge's income statement: 6030 (Forge tools): its months add to $9.00; its Actual reads $5.50. ${RELOAD}`);
  refusedAs(yoursOf(withMonth(HUT, '2033-11', lines('expenses', without('P-6110')))), 'not-tied', `Your income statement: 6110 (Groceries): its months add to $57.00; its Actual reads $61.00. ${RELOAD}`);
  refusedAs(yoursOf(withMonth(SKIFF, '2034-01', lines('revenue', cents('4020', 1_250)))), 'not-tied', `Your income statement (Skiff desk): 4020 (Option gains): its months add to $70.50; its Actual reads $45.50. ${RELOAD}`);
  // AN ACCOUNT THE STATEMENT HOLDS NO LINE OF: one it draws nowhere, and one it draws because it was planned.
  refusedAs(llcOf(withMonth(FORGE, '2033-11', lines('revenue', and(held('4310', 'Gate mending', 1_500))))), 'not-tied', `Fell forge's income statement: 4310 (Gate mending): its months add to $15.00; its Actual reads $0.00. ${RELOAD}`);
  refusedAs(llcOf(withMonth(FORGE, '2033-12', lines('expenses', and(held('9010', 'Trade fair', 200))))), 'not-tied', `Fell forge's income statement: 9010 (Trade fair): its months add to $2.00; its Actual reads $0.00. ${RELOAD}`);
  // ONE ACCOUNT, TWO NAMES: not tied, by the account's string; tied, by both names.
  const renamed = (to: number) => withMonth(FORGE, '2034-01', lines('revenue', (all) => all.map((l) => (l.code === '4150' ? held('4150', 'Tour fees', to) : l))));
  refusedAs(llcOf(renamed(2_900)), 'not-tied', `Fell forge's income statement: B-4150: its months add to $149.00; its Actual reads $150.00. ${RELOAD}`);
  refusedAs(llcOf(renamed(3_000)), 'two-names', "Fell forge's income statement: B-4150 is named \"Tour commissions\" and \"Tour fees\" — one account, one name");
  // ANOTHER SPAN, by its first day and by its last; one read without the other.
  refusedAs(llcOf({ ...MONTHS, from: '2033-11-13' }), 'bad-span', `Fell forge's income statement: the months of your books were read over 2033-11-13 to ${TODAY}, not the statements' ${span}`);
  refusedAs(yoursOf({ ...MONTHS, through: BAR.to }), 'bad-span', `Your income statement: the months of your books were read over ${BAR.from} to ${BAR.to}, not the statements' ${span}`);
  refusedAs(() => llcProfitAndLossByMonthOf({ ...llcInput, read: null }, { read: MONTHS }), 'bad-span', `Fell forge's income statement: the months of your books were read over ${span}, and their statements were not`);
  refusedAs(llcOf(null), 'bad-span', `Fell forge's income statement: your books were read over ${span}, and their months were not`);
  refusedAs(yoursOf(null), 'bad-span', `Your income statement: your books were read over ${span}, and their months were not`);
  // A BOOK of the balance sheets the months do not hold — by the statement it is on, and by the one it is not.
  const noHut = { ...MONTHS, books: MONTHS.books.filter((b) => b.id !== HUT.id) };
  refusedAs(yoursOf(noHut), 'no-book', `Your income statement: the book "Moor hut" is on the balance sheets and not in the months of ${span}`);
  refusedAs(llcOf(noHut), 'no-book', `Fell forge's income statement: the book "Moor hut" is on the balance sheets and not in the months of ${span}`);
  // A LINE IN A MONTH THE DATES DO NOT HOLD — of nothing in cents too, which no sum would show.
  const april = (more: Partial<BookMonthRead>): SpanMonthsRead => ({ ...MONTHS, books: MONTHS.books.map((b) => (b.id !== FORGE.id ? b : { ...b, months: [...b.months, { month: '2034-04', revenue: [], expenses: [], ...more }] })) });
  refusedAs(llcOf(april({ revenue: [held('4150', 'Tour commissions', 0)] })), 'bad-span', "Fell forge's income statement: the books' revenue line \"Tour commissions\" is in 2034-04, a month the dates do not hold");
  refusedAs(llcOf(april({ expenses: [held('6020', 'Forge rent', 4_000)] })), 'bad-span', "Fell forge's income statement: the books' expense line \"Forge rent\" is in 2034-04, a month the dates do not hold");
  // A LINE ON THE WRONG SIDE, and one whose code is no code, each by its month.
  refusedAs(llcOf(withMonth(FORGE, '2033-12', lines('revenue', and(held('6020', 'Forge rent', 0))))), 'wrong-group', "Fell forge's income statement: the books' revenue line 6020 (Forge rent) in 2033-12 falls among the costs — revenue is 4000–4999, a cost 5000–9999");
  refusedAs(llcOf(withMonth(FORGE, '2033-12', lines('expenses', and(held('4260', 'Newsletter', 0))))), 'wrong-group', "Fell forge's income statement: the books' expense line 4260 (Newsletter) in 2033-12 falls among the revenue — revenue is 4000–4999, a cost 5000–9999");
  assert.throws(llcOf(withMonth(FORGE, '2033-12', lines('expenses', and(held('60x0', 'Forge rent', 0))))), (error: unknown) => error instanceof HomeStatementsError && error.code === 'not-a-code' && error.message.startsWith("STATEMENTS: Fell forge's income statement: the books' expense line \"Forge rent\" in 2033-12 has the code \"60x0\" is not a Business account"));
});

// ── M5 · THE PAGE ────────────────────────────────────────────────────────────

test('M5 THE PAGE’S STATE, BY MONTH — reading until the months have answered, the cash flows and the balance sheets drawn meanwhile; the months’ failure in its own words, after the Time tab’s and the statements’; a statement the leaf refuses said in its card, the page drawn on; with no books day the months’ read is not looked at and every month is blank; homeStatementsStateOf over the same reads holds statements of no month', () => {
  const reads = readsOver(BAR);
  // READING until the months have answered: each income statement, and nothing else.
  const waiting = homeStatementsByMonthStateOf(reads, null, null); // DASH-05 (2026-12-27): re-pointed, as every call here is — a third read, the month-ends', not answered yet in this test: each balance sheet by month waits for it alone (dash05.test.ts holds what it draws)
  assert.deepEqual(sectionsOf(waiting).map((s) => [s.key, s.pnl.kind, s.cashFlow.kind, s.balanceSheet.kind]), [[FORGE.id, 'reading', 'ok', 'reading'], [PERSONAL_FLOW_KEY, 'reading', 'ok', 'reading']]); // DASH-05 (2026-12-27): re-pointed — the balance sheets ok until then: they wait for the month-ends now, not for the months
  for (const part of [{ time: null }, { span: null }]) assert.deepEqual(pnlsOf(homeStatementsByMonthStateOf({ ...reads, ...part }, fine(MONTHS), null)).map((p) => p.kind), ['reading', 'reading'], `${Object.keys(part)[0]} not answered yet`); // DASH-05 (2026-12-27): re-pointed — the third read
  // ANSWERED: each statement by month, the leaf's twins' own.
  const state = homeStatementsByMonthStateOf(reads, fine(MONTHS), null); // DASH-05 (2026-12-27): re-pointed — the third read
  assert.deepEqual(pnlsOf(state).map(drawnOf), [llcProfitAndLossByMonthOf(llcInput, { read: MONTHS }), yourProfitAndLossByMonthOf(yourInput, { read: MONTHS })]);
  // THE MONTHS' FAILURE: alone; after the two others', in this order; the cash flows and the balance sheets drawn on.
  const gone = lost('made-up: the months are gone');
  const failed = homeStatementsByMonthStateOf(reads, gone, null); // DASH-05 (2026-12-27): re-pointed — the third read
  assert.deepEqual(sectionsOf(failed).map((s) => [s.pnl, s.cashFlow.kind, s.balanceSheet.kind]), Array.from({ length: 2 }, () => [{ kind: 'failed', words: [gone.words] }, 'ok', 'reading'])); // DASH-05 (2026-12-27): re-pointed — the balance sheets ok until then: the month-ends have not answered here, and the months' failure is no failure of theirs
  const every = homeStatementsByMonthStateOf({ ...reads, time: lost(ledgerFailedWords('made-up: no Time tab')), span: lost('made-up: no statements') }, gone, null); // DASH-05 (2026-12-27): re-pointed — the third read
  assert.deepEqual(pnlsOf(every), Array.from({ length: 2 }, () => ({ kind: 'failed', words: ['The ledger could not be read — made-up: no Time tab', 'made-up: no statements', gone.words] })));
  // TWO READS LOST IN THE SAME WORDS: each said, in a box of its own, under a key of its own.
  const same = lost(statementFailedWords(SIGNED_OUT_WORDS));
  const twice = pnlsOf(homeStatementsByMonthStateOf({ ...reads, span: same }, same, null))[0]; // DASH-05 (2026-12-27): re-pointed — the third read
  assert.deepEqual(twice, { kind: 'failed', words: [same.words, same.words] });
  if (twice.kind === 'ok') return assert.fail('the income statement failed');
  assert.equal(count(htmlOf(createElement(ProfitAndLossCard, { state: twice })), `<div class="${REFUSED}" data-card-failed="pnl">${same.words}</div>`), 2);
  assert.equal(new Set(elementsIn(CardWords({ state: twice, card: 'pnl' })).filter((el) => el.type === 'div').map((el) => el.key)).size, 2);
  // REFUSED BY THE LEAF: said in that card alone.
  const short = withMonth(FORGE, '2034-01', (m) => ({ ...m, revenue: m.revenue.filter((l) => l.code !== '4150') }));
  const refused = sectionsOf(homeStatementsByMonthStateOf(reads, fine(short), null)); // DASH-05 (2026-12-27): re-pointed — the third read
  assert.deepEqual(refused[0].pnl, { kind: 'failed', words: [statementFailedWords("STATEMENTS: Fell forge's income statement: 4150 (Tour commissions): its months add to $120.00; its Actual reads $150.00. The two reads of your books disagree — reload the page.")] });
  assert.deepEqual([refused[0].cashFlow.kind, refused[0].balanceSheet.kind, refused[1].pnl.kind, refused[1].cashFlow.kind, refused[1].balanceSheet.kind], ['ok', 'reading', 'ok', 'ok', 'reading'], 'the page drawn on'); // DASH-05 (2026-12-27): re-pointed — the balance sheets ok until then: the month-ends have not answered here
  // NO BOOKS DAY: whatever stands where the months' read would — nothing yet, a failure, an answer — every month is blank.
  for (const months of [null, gone, fine(MONTHS)]) {
    const pnls = pnlsOf(homeStatementsByMonthStateOf(readsOver(AHEAD), months, null)).map(drawnOf); // DASH-05 (2026-12-27): re-pointed — the third read
    assert.deepEqual(pnls.map((pnl) => pnl.months), [['May', 'Jun'], ['May', 'Jun']]);
    for (const row of pnls.flatMap(rowsIn)) assert.deepEqual(row.months.map((m) => m.text), ['—', '—'], row.name);
  }
  // ASKED FOR NO MONTH: the same reads, statements of no month — on themselves and on every row.
  const plain = pnlsOf(homeStatementsStateOf(reads)).map(drawnOf);
  assert.deepEqual(plain, [llcProfitAndLossOf(llcInput), yourProfitAndLossOf(yourInput)]);
  assert.deepEqual(plain.map((pnl) => pnl.months), [[], []]);
  for (const row of plain.flatMap(rowsIn)) assert.deepEqual(row.months, [], row.name);
});

/** What the host asked its four readers: each call's arguments, in order. */
interface Asked { readonly ledger: string[][]; readonly statements: string[][]; readonly months: string[][]; readonly sheets: string[][] }
/**
 * HomeStatements.tsx's own code, compiled and run (truthoff01.test.ts's way): its four readers stand-ins that note what they
 * are asked and answer M4's made-up books over it — the months only when they are let through; the address a pair the test
 * moves; today the made-up one; the views and the leaves the real ones.
 */
function hostOver(first: HomeSpan) {
  const asked: Asked = { ledger: [], statements: [], months: [], sheets: [] };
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
      case '@/components/home/balanceSheetReads': return { readBalanceSheets: async (days: readonly string[]) => { asked.sheets.push([...days]); return fine(sheetsOver(days)); }, readBalanceSheetMonths: () => new Promise<never>(() => {}) }; // DASH-05 (2026-12-27): re-pointed — the host's fifth reader, the month-ends', which never answers here (dash05.test.ts runs it)
      case '@/components/home/statementReads': return {
        readStatements: async (from: string, through: string) => { asked.statements.push([from, through]); return fine(statementsOver(from, through)); },
        readStatementMonths: async (from: string, through: string) => {
          asked.months.push([from, through]);
          await new Promise<void>((resolve) => { waiting.push(resolve); });
          return fine(monthsOver(from, through, [...new Set(['2033-12', '2034-01', '2034-02'].filter((m) => m >= from.slice(0, 7) && m <= through.slice(0, 7)))]));
        },
      };
      case '@/components/workbench/operations/ledger/ledgerReads': return { readLedger: async (from: string, to: string) => { asked.ledger.push([from, to]); return fine(timeOver({ from, to })); } };
      case '@/lib/home/balanceSheetCard': return balanceSheetCard;
      case '@/lib/home/homeDates': return homeDates;
      case '@/lib/home/homeStatements': return homeStatements;
      case '@/lib/home/statementCard': return statementCard;
      case '@/lib/localToday': return { localToday: () => TODAY };
      case '@/lib/operations/ledger': return ledger;
      default: throw new Error(`dash04: ${HOST} imports ${name}, which this run does not hand in`);
    }
  };
  const js = ts.transpileModule(code(HOST), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React } }).outputText;
  const exported: Record<string, unknown> = {};
  new Function('require', 'exports', js)(hand, exported);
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
  return { asked, state, move: (to: HomeSpan): void => { bar = to; }, letMonthsThrough: (): void => { for (const go of waiting.splice(0)) go(); } };
}

test('M5 THE HOST, RUN — dates that touch two calendar months ask the months once, over the very span the statements are asked over, and draw each income statement by month; when the address moves, the months held are never handed to the new dates; dates inside one calendar month never ask them; dates that hold no books day ask neither the statements nor the months and draw every month blank; by source, one fourth reader, asked under one rule', async () => {
  // TWO CALENDAR MONTHS, today inside the second: asked over the statements' span — through today, not through the dates' last day.
  const host = hostOver({ from: '2034-01-08', to: '2034-02-20' });
  const before = await host.state();
  assert.deepEqual(host.asked, { ledger: [['2034-01-08', '2034-02-20']], statements: [['2034-01-08', TODAY]], months: [['2034-01-08', TODAY]], sheets: [['2034-01-07', TODAY]] });
  assert.deepEqual(sectionsOf(before).map((s) => [s.pnl.kind, s.cashFlow.kind, s.balanceSheet.kind]), [['reading', 'ok', 'reading'], ['reading', 'ok', 'reading']], 'the income statements wait for the months, the balance sheets for the month-ends, the cash flows for neither'); // DASH-05 (2026-12-27): re-pointed — the balance sheets ok until then
  host.letMonthsThrough();
  const drawn = pnlsOf(await host.state()).map(drawnOf);
  assert.deepEqual(drawn.map((pnl) => pnl.months), [['Jan', 'Feb'], ['Jan', 'Feb']]);
  assert.deepEqual(rowsIn(drawn[0]).find((row) => row.name === 'Total revenue')?.months.map((m) => m.text), ['$30.00', '$25.00'], 'January from its 8th day, February through its 9th');
  assert.equal(host.asked.months.length, 1, 'asked once, however often it is drawn');
  // THE ADDRESS MOVES to two other months: the statements answer first, and the months held for the old dates are not handed to the new.
  host.move({ from: '2033-12-10', to: '2034-01-31' });
  const moved = await host.state();
  assert.deepEqual(host.asked.statements.slice(1), [['2033-12-10', '2034-01-31']]);
  assert.deepEqual(host.asked.months.slice(1), [['2033-12-10', '2034-01-31']]);
  assert.deepEqual(sectionsOf(moved).map((s) => [s.pnl.kind, s.cashFlow.kind]), [['reading', 'ok'], ['reading', 'ok']], 'reading, never the old months');
  host.letMonthsThrough();
  assert.deepEqual(pnlsOf(await host.state()).map((p) => drawnOf(p).months), [['Dec', 'Jan'], ['Dec', 'Jan']]);
  // DATES INSIDE ONE CALENDAR MONTH: the months are never asked, and each statement holds none.
  const one = hostOver({ from: '2034-01-01', to: '2034-01-31' });
  const single = pnlsOf(await one.state()).map(drawnOf);
  assert.deepEqual(one.asked, { ledger: [['2034-01-01', '2034-01-31']], statements: [['2034-01-01', '2034-01-31']], months: [], sheets: [['2033-12-31', '2034-01-31']] });
  assert.deepEqual(single.map((pnl) => pnl.months), [[], []]);
  // NO BOOKS DAY: neither the statements nor the months are asked; every month is drawn, blank.
  const ahead = hostOver(AHEAD);
  const blank = pnlsOf(await ahead.state()).map(drawnOf);
  assert.deepEqual(ahead.asked, { ledger: [[AHEAD.from, AHEAD.to]], statements: [], months: [], sheets: [[TODAY]] });
  assert.deepEqual(blank.map((pnl) => pnl.months), [['May', 'Jun'], ['May', 'Jun']]);
  for (const row of blank.flatMap(rowsIn)) assert.deepEqual(row.months.map((m) => m.text), ['—', '—'], row.name);
  // BY SOURCE: one fourth reader, asked under one rule, its answer handed back only under the span it answered.
  const source = code(HOST);
  assert.equal(count(source, 'readStatementMonths('), 1);
  assert.equal(count(source, 'const byMonth = span !== null && holdsMonthColumns(span);'), 1);
  assert.equal(count(source, 'const monthsSpan = span === null || days === null || !byMonth ? null : statementsSpanOf(span, days);\n  const months = useStatementMonthsRead(monthsSpan);'), 1); // DASH-05 (2026-12-27): re-pointed — the span stood inside the call until then: the month-ends are asked over the same one
  assert.equal(count(source, 'return held !== null && held.span === span ? held.read : null;'), 1);
  assert.equal(count(source, 'const state = byMonth ? homeStatementsByMonthStateOf(reads, months, ends) : homeStatementsStateOf(reads);'), 1); // DASH-05 (2026-12-27): re-pointed — the month-ends' read handed on beside the months'. DASH-06 (2026-12-31): re-pointed — the state is named, and handed to the page's top and to the view; it stood inside the view's own line until then
});

// ── M6 · THE SHEET, DRAWN ────────────────────────────────────────────────────

const amount = (cents: number | null, text: string): MonthCardAmount => ({ cents, text });
const NONE = amount(null, '—');
const pnlRow = (name: string, budget: MonthCardAmount, actual: MonthCardAmount, versus: MonthCardAmount, months: readonly MonthCardAmount[], opens: readonly PnlRow[] = [], books: PnlRow['books'] = []): PnlRow =>
  ({ key: `row ${name}`, name, budget, actual, versus, months, opens, books });
/** A made-up statement of two months: a line that opens into nothing, a line that opens into two accounts, and a total. */
const HINGES = pnlRow('Gate hinges', NONE, amount(12_000, '$120.00'), NONE, [amount(12_000, '$120.00'), NONE]);
const COKE = pnlRow('Coke', amount(6_000, '$60.00'), amount(6_200, '$62.00'), amount(-200, '-$2.00'), [amount(4_000, '$40.00'), amount(2_200, '$22.00')]);
const CHARCOAL = pnlRow('Charcoal', NONE, amount(3_700, '$37.00'), NONE, [NONE, amount(3_700, '$37.00')]);
const COAL = pnlRow('Fuel', amount(6_000, '$60.00'), amount(9_900, '$99.00'), amount(-3_900, '-$39.00'), [amount(4_000, '$40.00'), amount(5_900, '$59.00')], [COKE, CHARCOAL]);
const OVER = pnlRow('Left over', amount(1_000, '$10.00'), amount(2_100, '$21.00'), amount(1_100, '$11.00'), [amount(8_000, '$80.00'), amount(-5_900, '-$59.00')]);
const itemsOf = (rows: readonly [PnlRow, PnlRow, PnlRow]): readonly PnlItem[] => [
  { kind: 'label', key: 'sells', name: 'What the forge sells' }, { kind: 'line', row: rows[0] },
  { kind: 'label', key: 'spends', name: 'What it spends' }, { kind: 'line', row: rows[1] }, { kind: 'total', row: rows[2] },
];
const BY_MONTH: ProfitAndLoss = { key: 'book-forge', items: itemsOf([HINGES, COAL, OVER]), months: ['Nov', 'Dec'], span: null };
const NO_MONTH: ProfitAndLoss = withoutMonths(BY_MONTH);
const cardHtml = (statement: ProfitAndLoss): string => htmlOf(createElement(ProfitAndLossCard, { state: { kind: 'ok', value: statement } }));

/** The sheet's classes, as this step types them: the stylesheet's one, then five of its own. */
const SHEET_CLASS = 'ts-live-dash__sheet !gap-x-[10px] [&>div]:!gap-x-[10px] [&>p]:col-span-full [&>[data-line-entries]]:col-span-full [&>div>:first-child]:text-balance';
/** A figure's cell: the classes it wears after the amount's own, the head it is named by, its words. */
const cell = (wears: string, head: string, text: string): string => `<p class="ts-live-ledger__amount${wears}" aria-label="${head} ${text}">${text}</p>`;
const [BUDGET, ACTUAL, UP, DOWN, NO] = [' ts-live-ledger__amount--budget', ' ts-live-ledger__amount--actual', ' ts-live-ledger__amount--up', ' ts-live-ledger__amount--down', ' ts-live-ledger__amount--none'];
const rowHtml = (name: string, whole: boolean, opens: boolean, style: string, cells: readonly string[]): string =>
  `<div class="ts-live-ledger__row${whole ? ' ts-live-ledger__row--whole' : ''}"${style} data-pnl-row="${name}">`
  + (opens ? `<button type="button" class="ts-live-ledger__type text-left" aria-expanded="false" data-row-opens="closed">${name} <span aria-hidden="true" class="inline-block">›</span></button>` : `<p class="ts-live-ledger__type">${name}</p>`)
  + `${cells.join('')}</div>`;
const labelHtml = (name: string, first: boolean): string => `<p class="ts-post-card__label ts-live-ledger__label${first ? ' ts-live-ledger__label--first' : ''}" data-pnl-label="${name}">${name}</p>`;
const NOTE_HTML = `<p class="ts-live-dash__note" data-pnl-note="true">${VARIANCE_NOTE_WORDS}</p>`;
const PANE = '<div class="ts-live-dash__pane" data-statement-card="pnl" data-card-state="ok">';

/** A line of a drawn statement, opened as a click opens it: what it draws once it is pressed. */
function pressed(statement: ProfitAndLoss, name: string): El[] {
  const card = ProfitAndLossCard({ state: { kind: 'ok', value: statement } }) as El;
  const sheet = card.type as (props: Record<string, unknown>) => React.ReactNode;
  const lines = elementsIn(typeof card.type === 'function' ? sheet(card.props) : card).filter((el) => typeof el.type === 'function' && (el.props.row as PnlRow | undefined)?.name === name);
  assert.equal(lines.length, 1, `one line ${name}`);
  const line = mounted(lines[0].type as (props: never) => React.ReactNode, lines[0].props);
  const named = elementsIn(line.draw()).filter((el) => typeof el.type === 'function' && 'onToggle' in el.props);
  assert.equal(named.length, 1, 'one name to press');
  (named[0].props.onToggle as () => void)();
  return elementsIn(line.draw());
}

test('M6 THE SHEET, DRAWN — the pane, its scroll box and ONE sheet, its classes as typed, with the columns set once: the name at least 160px wide with four shares of the room to spare, then a column for each month and for the three, none narrower than its widest figure; the head row — Account, each month over its own column, then the three; every row with no style of its own, an account a line opens into too; a month’s figure wears the amount’s class alone, a blank the blank’s, and is named by its month; a heading as it was; under the box the one line that says how the Variance reads, and nothing before it; a statement of no month drawn as it was, each row on its own four columns', () => {
  const html = cardHtml(BY_MONTH);
  assert.equal(html, `${PANE}<div class="ts-live-dash__scroll" data-pnl-scroll="true">`
    + `<div class="${SHEET_CLASS}" style="grid-template-columns:minmax(160px, 4fr) repeat(5, minmax(max-content, 1fr))" data-pnl-sheet="2">`
    + '<div class="ts-live-ledger__row ts-live-ledger__row--head" aria-hidden="true"><p class="ts-live-ledger__col ts-live-ledger__col--name">Account</p>'
    + '<p class="ts-live-ledger__col" style="grid-column:2" data-pnl-month="Nov">Nov</p><p class="ts-live-ledger__col" style="grid-column:3" data-pnl-month="Dec">Dec</p>'
    + '<p class="ts-live-ledger__col" style="grid-column:4">Budget</p><p class="ts-live-ledger__col" style="grid-column:5">Actual</p>'
    + '<p class="ts-live-ledger__col ts-live-ledger__col--versus" style="grid-column:6">Variance</p></div>'
    + labelHtml('What the forge sells', true)
    + rowHtml('Gate hinges', false, false, '', [cell('', 'Nov', '$120.00'), cell(NO, 'Dec', '—'), cell(`${BUDGET}${NO}`, 'Budget', '—'), cell(ACTUAL, 'Actual', '$120.00'), cell(NO, 'Variance', '—')])
    + labelHtml('What it spends', false)
    + rowHtml('Fuel', false, true, '', [cell('', 'Nov', '$40.00'), cell('', 'Dec', '$59.00'), cell(BUDGET, 'Budget', '$60.00'), cell(ACTUAL, 'Actual', '$99.00'), cell(DOWN, 'Variance', '-$39.00')])
    + rowHtml('Left over', true, false, '', [cell('', 'Nov', '$80.00'), cell('', 'Dec', '-$59.00'), cell(BUDGET, 'Budget', '$10.00'), cell(ACTUAL, 'Actual', '$21.00'), cell(UP, 'Variance', '$11.00')])
    + `</div></div>${NOTE_HTML}</div>`);
  // A LINE OPENED: its accounts on the same sheet, their months between their names and their Budget, no style of their own.
  const accounts = pressed(BY_MONTH, 'Fuel').filter((el) => el.props.inner === true && typeof el.type === 'function' && 'row' in el.props);
  assert.deepEqual(accounts.map((el) => (el.props.row as PnlRow).name), ['Coke', 'Charcoal']);
  assert.deepEqual(accounts.map((el) => htmlOf(el)), [
    `<div class="ts-live-ledger__row" data-pnl-row="Coke"><p class="ts-live-ledger__type pl-4">Coke</p>${[cell('', 'Nov', '$40.00'), cell('', 'Dec', '$22.00'), cell(BUDGET, 'Budget', '$60.00'), cell(ACTUAL, 'Actual', '$62.00'), cell(DOWN, 'Variance', '-$2.00')].join('')}</div>`,
    `<div class="ts-live-ledger__row" data-pnl-row="Charcoal"><p class="ts-live-ledger__type pl-4">Charcoal</p>${[cell(NO, 'Nov', '—'), cell('', 'Dec', '$37.00'), cell(`${BUDGET}${NO}`, 'Budget', '—'), cell(ACTUAL, 'Actual', '$37.00'), cell(NO, 'Variance', '—')].join('')}</div>`,
  ]);
  // A YEAR: fifteen columns of money after the name; each head over its own; the three after the twelve.
  const YEAR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const year = cardHtml({ ...BY_MONTH, months: YEAR, items: [{ kind: 'total', row: { ...OVER, months: YEAR.map((_, i) => amount(i * 100, `$${i}.00`)) } }] });
  assert.ok(year.includes(`style="grid-template-columns:minmax(160px, 4fr) repeat(15, minmax(max-content, 1fr))" data-pnl-sheet="12"`), year.slice(0, 700));
  assert.equal(count(year, 'grid-template-columns'), 1, 'the columns are set once, on the sheet');
  assert.deepEqual([...year.matchAll(/style="grid-column:(\d+)"[^>]*>([^<]*)</g)].map((m) => [Number(m[1]), m[2]]), [...YEAR, 'Budget', 'Actual', 'Variance'].map((head, i) => [i + 2, head]));
  assert.deepEqual([pnlColumnsOf(12), pnlPlaceColumn(12, 1), pnlPlaceColumn(12, 2), pnlPlaceColumn(12, 3)], [{ gridTemplateColumns: 'minmax(160px, 4fr) repeat(15, minmax(max-content, 1fr))' }, 14, 15, 16]);
  // NO MONTH: drawn as it was — no scroll box, no sheet, each row on its own four columns.
  const four = ' style="grid-template-columns:minmax(0, 1fr) 96px 96px 96px"';
  assert.equal(cardHtml(NO_MONTH), `${PANE}<div class="ts-live-ledger__row ts-live-ledger__row--head"${four} aria-hidden="true"><p class="ts-live-ledger__col ts-live-ledger__col--name">Account</p>`
    + '<p class="ts-live-ledger__col ts-live-ledger__col--budget">Budget</p><p class="ts-live-ledger__col">Actual</p><p class="ts-live-ledger__col ts-live-ledger__col--versus">Variance</p></div>'
    + labelHtml('What the forge sells', true)
    + rowHtml('Gate hinges', false, false, four, [cell(`${BUDGET}${NO}`, 'Budget', '—'), cell(ACTUAL, 'Actual', '$120.00'), cell(NO, 'Variance', '—')])
    + labelHtml('What it spends', false)
    + rowHtml('Fuel', false, true, four, [cell(BUDGET, 'Budget', '$60.00'), cell(ACTUAL, 'Actual', '$99.00'), cell(DOWN, 'Variance', '-$39.00')])
    + rowHtml('Left over', true, false, four, [cell(BUDGET, 'Budget', '$10.00'), cell(ACTUAL, 'Actual', '$21.00'), cell(UP, 'Variance', '$11.00')])
    + `${NOTE_HTML}</div>`);
  // THE LEAF'S OWN STATEMENT, drawn: every row a figure for every head, a month after the books' last day blank on every one.
  const forge = llcProfitAndLossByMonthOf(llcInput, { read: MONTHS });
  const drawn = cardHtml(forge);
  const rows = forge.items.filter((item) => item.kind !== 'label').length;
  for (const head of forge.months) assert.equal(count(drawn, `aria-label="${head} `), rows, `${head}: a figure on each of ${rows} rows`);
  assert.equal(count(drawn, 'aria-label="Mar —"'), rows, 'March, after the books’ last day');
  assert.ok(drawn.includes(cell('', 'Dec', '$0.00')), 'a month read that holds nothing, on a cost group');
  assert.ok(drawn.includes(rowHtml('LLC profit', true, false, '', [
    cell('', 'Nov', '$69.00'), cell('', 'Dec', '-$24.00'), cell('', 'Jan', '$15.00'), cell('', 'Feb', '-$11.50'), cell(NO, 'Mar', '—'),
    cell(`${BUDGET}${NO}`, 'Budget', '—'), cell(ACTUAL, 'Actual', '$48.50'), cell(NO, 'Variance', '—'),
  ])), 'its bottom line, a month below nothing in the amount’s class alone');
  // AND ASKED FOR NO MONTH: no sheet, and every row on its own four columns.
  const bare = cardHtml(llcProfitAndLossOf(llcInput));
  assert.doesNotMatch(bare, /data-pnl-sheet|data-pnl-scroll|data-pnl-month/);
  assert.deepEqual([count(bare, `${four} data-pnl-row=`), count(bare, 'data-pnl-row=')], [rows, rows]);
});

// ── M7 · A LINE'S ENTRIES, AND THE CLASSES ───────────────────────────────────

/** One entry's row as the view must draw it, on a sheet of some months or, `months` 0, on the card's own four columns. */
const entryHtml = (day: string, words: string, text: string, inner: boolean, months: number): string => {
  const at = (style: string): string => (months === 0 ? '' : ` style="grid-column:${style}"`);
  return `<div class="ts-live-ledger__row"${months === 0 ? ' style="grid-template-columns:minmax(0, 1fr) 96px 96px 96px"' : ''} data-line-entry="true">`
    + `<p class="ts-live-ledger__type ${inner ? 'pl-8' : 'pl-4'}"${at(`1 / ${months + 2}`)} data-entry-cell="name"><span class="mr-2 font-mono text-[11px] font-normal text-fs-ink-muted">${dayWords(day)}</span><span class="text-[13px] font-normal">${words}</span></p>`
    + `<p class="ts-live-ledger__amount ts-live-ledger__amount--budget"${at(String(months + 2))} data-entry-cell="budget"></p>`
    + `<p class="ts-live-ledger__amount ts-live-ledger__amount--actual"${at(String(months + 3))} aria-label="Actual ${text}" data-entry-cell="actual"><span class="font-medium">${text}</span></p>`
    + `<p class="ts-live-ledger__amount"${at(String(months + 4))} data-entry-cell="versus"></p></div>`;
};
const viewHtml = (state: LineEntriesState, inner: boolean, months: number): string => htmlOf(createElement(LineEntriesView, { state, inner, months }));

test('M7 A LINE’S ENTRIES ON THE SHEET — under a statement that holds months an entry’s row types no columns: its name cell runs from the sheet’s first column to its Budget’s, and nothing stands under Budget, its amount under Actual, nothing under Variance, each in its own column; under a statement of no month it is drawn as it was; the reading line and the red box as they were', async () => {
  const state: LineEntriesState = { kind: 'ok', entries: [
    { key: 'e1', day: '2033-11-12', description: 'Morning tour', amount: amount(7_000, '$70.00') },
    { key: 'e2', day: '2034-01-08', description: 'Late tour, sent back', amount: amount(-400, '-$4.00') },
  ] };
  for (const inner of [false, true]) {
    for (const months of [0, 2, 5, 12]) {
      assert.equal(viewHtml(state, inner, months), entryHtml('2033-11-12', 'Morning tour', '$70.00', inner, months) + entryHtml('2034-01-08', 'Late tour, sent back', '-$4.00', inner, months), `${months} months${inner ? ', an account’s' : ''}`);
    }
  }
  // THE READING LINE AND THE RED BOX: the same on a sheet as off it.
  for (const months of [0, 5]) {
    assert.equal(viewHtml({ kind: 'reading' }, false, months), `<div class="${READING}" data-line-entries="reading">${LEDGER_LOADING_WORDS}</div>`);
    for (const kind of ['failed', 'refused'] as const) assert.equal(viewHtml({ kind, words: 'made-up: they would not come' }, true, months), `<div class="${REFUSED}" data-line-entries="${kind}">made-up: they would not come</div>`);
  }
  // FROM THE LINE ITSELF: a line of the leaf's statement pressed, its entries read, drawn on that statement's sheet — five months, or none.
  const tours = LINES.filter((l) => l.code === '4150').map((l) => ({ id: `entry ${l.day}`, day: l.day, description: `Tour of ${l.day}`, cents: l.cents }));
  const answer = { book: FORGE.id, code: '4150', name: 'Tour commissions', type: 'revenue', from: BAR.from, through: TODAY, cents: 15_000, entries: tours };
  for (const [statement, months] of [[llcProfitAndLossByMonthOf(llcInput, { read: MONTHS }), 5], [llcProfitAndLossOf(llcInput), 0]] as const) {
    const opened = pressed(statement, 'Tour commissions').filter((el) => el.type === LineEntries);
    assert.equal(opened.length, 1, 'the line opens into its entries');
    const { value } = await withFetch(() => ({ status: 200, body: answer }), async () => {
      const entries = mounted(LineEntries, opened[0].props);
      const first = htmlOf(entries.draw() as El);
      await settled();
      return [first, htmlOf(entries.draw() as El)];
    });
    assert.deepEqual(value, [
      `<div class="${READING}" data-line-entries="reading">${LEDGER_LOADING_WORDS}</div>`,
      entryHtml('2033-11-12', 'Tour of 2033-11-12', '$70.00', false, months) + entryHtml('2033-11-30', 'Tour of 2033-11-30', '$50.00', false, months) + entryHtml('2034-01-08', 'Tour of 2034-01-08', '$30.00', false, months),
    ], `on a statement of ${months} months`);
  }
});

test('M7 THE CLASSES — the sheet’s five classes of its own compile with the repo’s Tailwind config, each to one rule on the very element it names: the sheet’s columns 10px apart and each row’s, both marked important; a paragraph that is the sheet’s own child and a line’s reading or refusal each from the sheet’s first line to its last; a row’s first child balanced over its lines; the card’s own classes stand in globals.css by name, and this step rules nothing there', async () => {
  // Compiled as calFill.test.ts compiles its classes: the repo's config, its content these strings.
  const built = await postcss([tailwindcss({ ...tailwindConfig, content: [{ raw: `<div class="${SHEET_CLASS}">`, extension: 'html' }] })]).process('@tailwind utilities;', { from: undefined });
  const rules: Record<string, string> = {};
  built.root.walkRules((rule) => {
    assert.equal(rule.selector in rules, false, `one rule for ${rule.selector}`);
    assert.equal(rule.parent?.type, 'root', `${rule.selector}: at every width`);
    rules[rule.selector] = rule.nodes.filter((node): node is Declaration => node.type === 'decl').map((decl) => `${decl.prop}: ${decl.value}${decl.important ? ' !important' : ''}`).join('; ');
  });
  assert.deepEqual(rules, {
    '.\\!gap-x-\\[10px\\]': 'column-gap: 10px !important',
    '.\\[\\&\\>div\\]\\:\\!gap-x-\\[10px\\]>div': 'column-gap: 10px !important',
    '.\\[\\&\\>p\\]\\:col-span-full>p': 'grid-column: 1 / -1',
    '.\\[\\&\\>\\[data-line-entries\\]\\]\\:col-span-full>[data-line-entries]': 'grid-column: 1 / -1',
    '.\\[\\&\\>div\\>\\:first-child\\]\\:text-balance>div>:first-child': 'text-wrap: balance',
  });
  // THE CARD'S OWN CLASSES the sheet stands on, each worn as drawn and ruled in the stylesheet by name; none of this step's marks is ruled there.
  const sheet = code(GLOBALS);
  const worn = new Set([...cardHtml(BY_MONTH).matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(' ')));
  for (const cls of ['ts-live-dash__scroll', 'ts-live-dash__sheet', 'ts-live-dash__note', 'ts-live-ledger__row', 'ts-live-ledger__col', 'ts-live-ledger__type', 'ts-live-ledger__amount', 'ts-live-ledger__amount--none']) {
    assert.ok(worn.has(cls), `${cls} is worn`);
    assert.ok(new RegExp(`\\.${cls}(?![\\w-])`).test(sheet), `${cls} is ruled in globals.css`);
  }
  assert.doesNotMatch(sheet, /data-pnl-sheet|data-pnl-scroll|data-pnl-month|data-line-entr/, 'no rule of this step’s');
});
