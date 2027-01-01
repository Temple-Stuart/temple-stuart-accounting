/**
 * STATEMENTS-01 (Alex, 2026-12-20) — THE BUSINESS BOOK'S PROFIT AND LOSS ON /home, OVER THE ONE DATES BAR.
 *
 * The Business month card left /home; in its place, third, under the compare cards, stands the Business book's profit and
 * loss over the span the one Dates bar holds: Budget from the Time tab's own read, Actual from the books' income statement
 * — GET /api/statement (src/app/api/statement/route.ts: the verified cookie, then the users row, 401 and 404 before anything
 * else, every read the caller's own), read by src/components/home/statementReads.ts — met by account, placed in the four
 * Business groups and totalled by the pure leaf (src/lib/home/statementCard.ts), drawn by
 * src/components/home/HomeStatementCard.tsx, mounted by src/components/answers/AnswersClient.tsx; the home month law
 * re-said in place.
 * STATEMENTS-02 (Alex, 2026-12-20): /api/statement answers every book of the caller's over a span, each from its own
 * accounts, and HomeStatements draws the page — the statement card's host, reader and mount gave way. S1, S4 and S5 are
 * re-pointed in place, each with a dated note; the made-up books gained names, and each account its own book and normal
 * balance. The statement card's leaf (S2, S3, the second S5) stands as it was.
 * DASH-07 (2027-01-01): re-pointed in place — the route asks each chart row's name and type too, and answers one cash flow more, every
 * Trading book's: here of no row, since no book of this world holds a cash account of that code.
 *
 *   S1 THE ROUTE · S2 THE LINES · S3 THE GROUPS AND TOTALS · S4 THE PAGE · S5 NO DRAWS
 *
 * Made-up everything: the users, their books, the chart's accounts, the entries, the sheet's rows, the days and the cents.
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
import { incomeStatementOf, unclassifiedWords, type StatementLine as BooksLine } from '../books/statements';
import * as statementsRead from '../books/statementsRead';
import { readOwnAccountSpanRows, readPeriodRows } from '../books/statementsRead';
import * as bankTie from '../books/bankTie'; // STATEMENTS-02 (2026-12-20): the route ties a bank account through it
import * as homeStatements from '../home/homeStatements'; // STATEMENTS-02 (2026-12-20): the route names the Personal cash flow by its key
import {
  COSTS_WORDS, LLC_PROFIT_WORDS, OTHER_REVENUE_WORDS, PNL_TITLE, TOTAL_REVENUE_WORDS, llcProfitAndLossOf,
  type BookRef, type ProfitAndLoss, type SpanStatementsRead,
} from '../home/homeStatements';
import type { BalanceSheetDay, BalanceSheetRead } from '../home/balanceSheetCard';
import * as ledger from '../operations/ledger';
import {
  BOOK_WORDS, LEDGER_LOADING_WORDS, LEDGER_SPAN_MAX_DAYS, ONE_TIME_WORDS, PLANNED_WORD, ledgerFailedWords, spanInput,
  type LedgerCoa, type LedgerPlanRow, type LedgerRow, type LedgerSheetRow,
} from '../operations/ledger';
import { BLANK } from '../table/words';
import { GROSS_MARGIN_WORDS, MonthCardsError } from '../home/monthCards';
import { NOTHING_IN_DATES_WORDS, type CompareRead } from '../home/compareCards';
import { FROM_AFTER_TO_WORDS, homeDatesOf, notADayWords } from '../home/homeDates';
import {
  PROFIT_WORDS, STATEMENT_EYEBROW, STATEMENT_HEADS, STATEMENT_TITLE, StatementCardError, // STATEMENTS-02 (2026-12-20): STATEMENT_INTRO is gone; STATEMENT_BOOK and statementCardNameOf are no longer read here
  groupTotalWords, statementCardOf, statementFailedWords,
  type StatementCard, type StatementCardRow, type StatementRead,
} from '../home/statementCard';
import { readStatements, statementsAnswerOf } from '@/components/home/statementReads'; // STATEMENTS-02 (2026-12-20): re-pointed — readStatement, statementAnswerOf and StatementAnswer until then
import { ProfitAndLossCard, type CardState } from '@/components/home/HomeStatementCard'; // STATEMENTS-02 (2026-12-20): re-pointed — StatementCardView, statementStateOf and StatementCardState until then
import { HomeStatementsView, homeStatementsStateOf } from '@/components/home/HomeStatements';
import { SIGNED_OUT_WORDS, type Read } from '@/components/workbench/operations/week/weekReads';

const ROUTE = 'src/app/api/statement/route.ts';
const READER = 'src/components/home/statementReads.ts';
const LEAF = 'src/lib/home/statementCard.ts';
const HOST = 'src/components/home/HomeStatementCard.tsx';
const STATEMENTS_HOST = 'src/components/home/HomeStatements.tsx'; // STATEMENTS-02 (2026-12-20): the page's reads moved here
const ANSWERS = 'src/components/answers/AnswersClient.tsx';
const MONTH_HOST = 'src/components/home/HomeMonthCards.tsx';
const LAW = 'scripts/assert-tool-registry.ts';
const count = (text: string, piece: string): number => text.split(piece).length - 1;
process.env.JWT_SECRET ??= 'statements01 made-up key'; // the cookie's key for this run, made up (auth01.test.ts's way)

/** May 2032 — 31 days: the span every run here reads. */
const MAY = { from: '2032-05-01', to: '2032-05-31' } as const;
/** STATEMENTS-02 (2026-12-20): May as the route asks it — its second day the route's through. */
const SPAN = { from: MAY.from, through: MAY.to } as const;

// ── Made-up users, books, accounts and entries ───────────────────────────────

interface User { readonly id: string; readonly email: string }
interface Book { readonly id: string; readonly userId: string; readonly name: string; readonly entity_type: string } // STATEMENTS-02 (2026-12-20): re-pointed — no name until then: the route answers each book with its name
interface Account { readonly id: string; readonly book: string; readonly code: string; readonly name: string; readonly type: string; readonly normal: 'D' | 'C' } // STATEMENTS-02 (2026-12-20): re-pointed — no book and no normal balance until then: the route reads each book's own accounts, and an equity line's normal balance
interface Posting { readonly account: Account; readonly side: 'D' | 'C'; readonly cents: number }
interface Entry {
  readonly id: string;
  readonly userId: string;
  readonly book: string;
  readonly day: string;
  readonly postings: readonly Posting[];
  readonly reversal: boolean;
  readonly reversedBy: string | null;
  readonly source: string;
}

const WREN: User = { id: 'user-wren', email: 'wren@made-up' };
const FINCH: User = { id: 'user-finch', email: 'finch@made-up' };
/** A user with no Business book. */
const LARK: User = { id: 'user-lark', email: 'lark@made-up' };
const USERS: readonly User[] = [WREN, FINCH, LARK];

/** The caller's two Business books, a Personal one and a Trading one; another user's Business book; the third user's Personal book. */
const MOSS: Book = { id: 'book-moss', userId: WREN.id, name: 'Moss lamps', entity_type: 'sole_prop' };
const FERN: Book = { id: 'book-fern', userId: WREN.id, name: 'Fern works', entity_type: 'sole_prop' };
const REED: Book = { id: 'book-reed', userId: WREN.id, name: 'Reed house', entity_type: 'personal' };
const SEDGE: Book = { id: 'book-sedge', userId: WREN.id, name: 'Sedge desk', entity_type: 'trading' };
const BRIAR: Book = { id: 'book-briar', userId: FINCH.id, name: 'Briar lamps', entity_type: 'sole_prop' };
const HEATH: Book = { id: 'book-heath', userId: LARK.id, name: 'Heath house', entity_type: 'personal' };
const BOOKS: readonly Book[] = [REED, MOSS, BRIAR, SEDGE, FERN, HEATH];

const account = (id: string, book: Book, saved: string, name: string, type: string, normal: 'D' | 'C'): Account => ({ id, book: book.id, code: saved, name, type, normal }); // STATEMENTS-02 (2026-12-20): re-pointed — (id, saved, name, type) until then
const LANTERN = account('coa-lantern', MOSS, '4417', 'Lantern repairs', 'revenue', 'C');
const KETTLE = account('coa-kettle', MOSS, '4428', 'Kettle tuning', 'revenue', 'C');
const OIL = account('coa-oil', MOSS, '5523', 'Lamp oil', 'expense', 'D');
const BENCH = account('coa-bench', MOSS, '6631', 'Bench rent', 'expense', 'D');
/** The same account in the second Business book — its own chart row, the same code and name: one line. */
const BENCH_FERN = account('coa-bench-fern', FERN, '6631', 'Bench rent', 'expense', 'D');
/** An account saved before COA-01, its book's letter and all: read as 9748 by the rule every saved code is read by. */
const FERRY = account('coa-ferry', MOSS, 'B-9748', 'Ferry passes', 'expense', 'D');
const TILL = account('coa-till', MOSS, '1061', 'Tin till', 'asset', 'D');
const TILL_FERN = account('coa-till-fern', FERN, '1061', 'Tin till', 'asset', 'D');
/** THE DRAW: the owner's — an equity account, its normal balance debit (the contra-equity draw account). */
const DRAWS = account('coa-draws', MOSS, '3270', 'Owner draws', 'equity', 'D');
/** A type the statements do not read. */
const SHELF = account('coa-shelf', FERN, '7719', 'Odd shelf', 'oddment', 'D');
/** The Personal book's — on a code a Business account holds too. */
const GARDEN = account('coa-garden', REED, '4417', 'Garden sale', 'revenue', 'C');
const JAR = account('coa-jar', REED, '1061', 'Reed jar', 'asset', 'D');
/** The Trading book's. */
const DESK = account('coa-desk', SEDGE, '6640', 'Desk fees', 'expense', 'D');
const BOX = account('coa-box', SEDGE, '1061', 'Sedge box', 'asset', 'D');
/** Another user's Business book's — the same code and name as the caller's. */
const FINCH_SALES = account('coa-finch-sales', BRIAR, '4417', 'Lantern repairs', 'revenue', 'C');
const FINCH_TILL = account('coa-finch-till', BRIAR, '1061', 'Tin till', 'asset', 'D');
/** STATEMENTS-02 (2026-12-20): the chart — every account above, each in its own book. */
const ACCOUNTS: readonly Account[] = [LANTERN, KETTLE, OIL, BENCH, BENCH_FERN, FERRY, TILL, TILL_FERN, DRAWS, SHELF, GARDEN, JAR, DESK, BOX, FINCH_SALES, FINCH_TILL];
const userOf = (on: Account): string => (BOOKS.find((book) => book.id === on.book) ?? assert.fail(`the book of ${on.id}`)).userId;

const debit = (on: Account, cents: number): Posting => ({ account: on, side: 'D', cents });
const credit = (on: Account, cents: number): Posting => ({ account: on, side: 'C', cents });
/** Money in: the till debited, the account credited. */
const takings = (into: Account, till: Account, cents: number): Posting[] => [debit(till, cents), credit(into, cents)];
/** Money out: the account debited, the till credited. */
const outlay = (on: Account, till: Account, cents: number): Posting[] => [debit(on, cents), credit(till, cents)];
/** A live entry, made by hand. */
const entry = (id: string, user: User, book: Book, day: string, postings: readonly Posting[]): Entry =>
  ({ id, userId: user.id, book: book.id, day, postings, reversal: false, reversedBy: null, source: 'manual' });

const LEDGER: readonly Entry[] = [
  // IN — the caller's two Business books, the first day and the last day in.
  entry('e-first-day', WREN, MOSS, '2032-05-01', outlay(FERRY, TILL, 3_300)),
  entry('e-lantern', WREN, MOSS, '2032-05-03', takings(LANTERN, TILL, 30_000)),
  entry('e-refund', WREN, MOSS, '2032-05-09', outlay(LANTERN, TILL, 2_500)), // a refund lowers the revenue
  entry('e-oil', WREN, MOSS, '2032-05-12', outlay(OIL, TILL, 4_200)),
  entry('e-bench-fern', WREN, FERN, '2032-05-15', outlay(BENCH_FERN, TILL_FERN, 1_000)),
  entry('e-shelf', WREN, FERN, '2032-05-16', outlay(SHELF, TILL_FERN, 700)),
  entry('e-bench', WREN, MOSS, '2032-05-20', outlay(BENCH, TILL, 15_000)),
  entry('e-draw', WREN, MOSS, '2032-05-28', outlay(DRAWS, TILL, 50_000)), // THE DRAW: equity, on no line of the statement
  entry('e-last-day', WREN, MOSS, '2032-05-31', takings(KETTLE, TILL, 8_000)),
  // OUT — the day before, the day after, the caller's Personal and Trading books, another user's Business book, a reversed entry and its reversal.
  entry('e-day-before', WREN, MOSS, '2032-04-30', takings(LANTERN, TILL, 99_000)),
  entry('e-day-after', WREN, MOSS, '2032-06-01', outlay(BENCH, TILL, 88_000)),
  entry('e-garden', WREN, REED, '2032-05-10', takings(GARDEN, JAR, 77_000)),
  entry('e-desk', WREN, SEDGE, '2032-05-10', outlay(DESK, BOX, 11_000)),
  entry('e-finch', FINCH, BRIAR, '2032-05-11', takings(FINCH_SALES, FINCH_TILL, 66_000)),
  { ...entry('e-reversed', WREN, MOSS, '2032-05-13', takings(LANTERN, TILL, 5_000)), reversedBy: 'e-reversal' },
  { ...entry('e-reversal', WREN, MOSS, '2032-05-13', outlay(LANTERN, TILL, 5_000)), reversal: true },
];

/** The caller's Business statement for May over the made-up ledger, as STATEMENTS-01's route answered it — the statement card's books read (S2, S3, S5). STATEMENTS-02 (2026-12-20): re-pointed — a StatementAnswer, with its book and its two totals, until then: the route answers each book over its own accounts now (WREN_SPAN). */
const WREN_MAY: StatementRead = {
  from: MAY.from,
  to: MAY.to,
  revenue: [{ code: '4417', name: 'Lantern repairs', cents: 27_500 }, { code: '4428', name: 'Kettle tuning', cents: 8_000 }],
  expenses: [{ code: '5523', name: 'Lamp oil', cents: 4_200 }, { code: '6631', name: 'Bench rent', cents: 16_000 }, { code: 'B-9748', name: 'Ferry passes', cents: 3_300 }],
  unclassified: ['7719'],
};

/** STATEMENTS-02 (2026-12-20): the caller's books over May, as the route answers them over the made-up ledger — each from its own accounts, by name. */
const WREN_SPAN: SpanStatementsRead = {
  from: MAY.from,
  through: MAY.to,
  books: [
    { id: FERN.id, name: FERN.name, type: 'sole_prop', revenue: [], expenses: [{ code: '6631', name: 'Bench rent', cents: 1_000 }], equity: [], unclassified: ['7719'] },
    {
      id: MOSS.id, name: MOSS.name, type: 'sole_prop',
      revenue: [{ code: '4417', name: 'Lantern repairs', cents: 27_500 }, { code: '4428', name: 'Kettle tuning', cents: 8_000 }],
      expenses: [{ code: '5523', name: 'Lamp oil', cents: 4_200 }, { code: '6631', name: 'Bench rent', cents: 15_000 }, { code: 'B-9748', name: 'Ferry passes', cents: 3_300 }],
      equity: [{ code: '3270', name: 'Owner draws', normal: 'D', cents: -50_000 }],
      unclassified: [],
    },
    { id: REED.id, name: REED.name, type: 'personal', revenue: [{ code: '4417', name: 'Garden sale', cents: 77_000 }], expenses: [], equity: [], unclassified: [] },
    { id: SEDGE.id, name: SEDGE.name, type: 'trading', revenue: [], expenses: [{ code: '6640', name: 'Desk fees', cents: 11_000 }], equity: [], unclassified: [] },
  ],
  cash_flows: [{ key: FERN.id, rows: [], months: [] }, { key: MOSS.id, rows: [], months: [] }, { key: 'personal', rows: [], months: [] }, { key: 'trading', rows: [], months: [] }], // DASH-07 (2027-01-01): re-pointed — and the Trading books', last; three until then
};

// ── The route, run over stand-ins ────────────────────────────────────────────

type Db = Parameters<typeof readPeriodRows>[0];
interface Where { readonly sql: string; readonly values: readonly unknown[] }
/** What the span's read asked, read clause by clause: whose entries, which books — the entry's, or (STATEMENTS-02) the account's own — which days. */
interface Asked { readonly userId: unknown; readonly books: readonly unknown[]; readonly own: readonly unknown[]; readonly from: string; readonly to: string; readonly keep: (e: Entry, posting: Posting) => boolean } // STATEMENTS-02 (2026-12-20): re-pointed — no own books, and a rule over the entry alone, until then

/**
 * The WHERE the span's read handed over, as a rule over the made-up ledger: each clause read by its own text, each ? taking
 * the next value in order. A clause this stand-in does not know is a failure — nothing is kept or dropped by a guess.
 */
function askedOf(where: Where): Asked {
  let taken = 0;
  const take = (): unknown => {
    assert.ok(taken < where.values.length, 'a value stands for every ?');
    taken += 1;
    return where.values[taken - 1];
  };
  let userId: unknown = null;
  let books: unknown[] = [];
  let own: unknown[] = [];
  let from = '';
  let to = '';
  const rules = where.sql.split(' AND ').map((clause): ((e: Entry, posting: Posting) => boolean) => {
    if (clause === 'je."userId" = ?') { userId = take(); return (e) => e.userId === userId; }
    if (clause === 'je.is_reversal = false') return (e) => !e.reversal;
    if (clause === 'je.reversed_by_entry_id IS NULL') return (e) => e.reversedBy === null;
    const inBooks = /^je\.entity_id IN \((\?(?:,\?)*)\)$/.exec(clause);
    if (inBooks !== null) { books = inBooks[1].split(',').map(() => take()); return (e) => books.includes(e.book); }
    // STATEMENTS-02 (2026-12-20): a book's own accounts — the chart row's book, whatever book the entry is in.
    const ownBooks = /^coa\.entity_id IN \((\?(?:,\?)*)\)$/.exec(clause);
    if (ownBooks !== null) { own = ownBooks[1].split(',').map(() => take()); return (_e, posting) => own.includes(posting.account.book); }
    if (clause === 'je.date >= ?::date') { from = String(take()); return (e) => e.day >= from; }
    if (clause === 'je.date <= ?::date') { to = String(take()); return (e) => e.day <= to; }
    if (clause === "je.source_type <> 'year_end_close'") return (e) => e.source !== 'year_end_close';
    return assert.fail(`the stand-in knows no clause ${JSON.stringify(clause)}`);
  });
  assert.equal(taken, where.values.length, 'every value was asked for by a ?');
  return { userId, books, own, from, to, keep: (e, posting) => rules.every((rule) => rule(e, posting)) };
}

interface World {
  /** The cookie the request carries; null — none. */
  readonly cookie: string | null;
  /** Every read, in order: the cookie, then each query by its name. */
  readonly calls: string[];
  /** What each query was asked: the users row's where, the books' where, the span's read clause by clause. */
  readonly asked: { readonly call: string; readonly where: unknown }[];
  /** Each fault the route answered through failClosedResponse. */
  readonly faults: unknown[];
  /** When set, the span's read fails with it. */
  readonly lost: Error | null;
}
const worldOf = (cookie: string | null, lost: Error | null = null): World => ({ cookie, calls: [], asked: [], faults: [], lost });

/** A database that holds the made-up users, books, chart and ledger: it keeps what was asked of it, and answers the span's read one row an account — its debits and credits summed, as text, by code then name. STATEMENTS-02 (2026-12-20): the books by name, their chart rows, and no bank account. */
function prismaOf(world: World) {
  return {
    users: {
      findFirst: async ({ where }: { readonly where: { readonly email: string } }): Promise<User | null> => { // LOOKUP-EXACT-01 (2026-12-24): the stand-in finds the row whose email IS the address handed in (read as { equals, mode } and matched in any case until then)
        world.calls.push('users.findFirst');
        world.asked.push({ call: 'users.findFirst', where });
        const found = USERS.find((user) => user.email === where.email);
        return found === undefined ? null : found;
      },
    },
    entities: {
      findMany: async ({ where, select, orderBy }: { readonly where: Readonly<Record<string, unknown>>; readonly select: unknown; readonly orderBy: unknown }): Promise<{ id: string; name: string; entity_type: string }[]> => {
        world.calls.push('entities.findMany');
        world.asked.push({ call: 'entities.findMany', where });
        assert.deepEqual(select, { id: true, name: true, entity_type: true }, 'the books by id, name and type'); // STATEMENTS-02 (2026-12-20): re-pointed — { id: true }, the books by id alone, until then
        assert.deepEqual(orderBy, [{ name: 'asc' }, { id: 'asc' }], 'by name, then id');
        // As the database reads a where: every key a column, every value that column's — a key not given is no filter.
        return BOOKS.filter((book) => Object.entries(where).every(([key, value]) => (book as unknown as Record<string, unknown>)[key] === value))
          .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.id < b.id ? -1 : 1))
          .map((book) => ({ id: book.id, name: book.name, entity_type: book.entity_type }));
      },
      findFirst: (): never => assert.fail('no book is read one by one'),
    },
    // STATEMENTS-02 (2026-12-20): the chart rows of the caller's books, and the caller's bank accounts — none here.
    chart_of_accounts: {
      findMany: async ({ where, select }: { readonly where: { readonly userId: string; readonly entity_id: { readonly in: readonly string[] } }; readonly select: unknown }): Promise<{ id: string; entity_id: string; code: string; name: string; account_type: string; balance_type: string }[]> => {
        world.calls.push('chart_of_accounts.findMany');
        world.asked.push({ call: 'chart_of_accounts.findMany', where });
        assert.deepEqual(select, { id: true, entity_id: true, code: true, name: true, account_type: true, balance_type: true }, 'each row by id, book, code, name, type and normal balance'); // DASH-07 (2027-01-01): re-pointed — and its name and its type; neither was asked until then
        return ACCOUNTS.filter((on) => userOf(on) === where.userId && where.entity_id.in.includes(on.book)).map((on) => ({ id: on.id, entity_id: on.book, code: on.code, name: on.name, account_type: on.type, balance_type: on.normal }));
      },
      findFirst: (): never => assert.fail('no chart row is read one by one — no bank account is tied here'),
    },
    plaid_items: {
      findMany: async ({ where }: { readonly where: unknown }): Promise<never[]> => {
        world.calls.push('plaid_items.findMany');
        world.asked.push({ call: 'plaid_items.findMany', where });
        return [];
      },
    },
    $queryRaw: (strings: TemplateStringsArray, ...holes: unknown[]): Promise<unknown> => {
      world.calls.push('$queryRaw');
      assert.equal(holes.length, 1, 'the query text has one hole — its WHERE');
      assert.ok(strings.join('?').includes('GROUP BY coa.id, coa.code, coa.name, coa.account_type'), 'the summed rows’ query text — no cash flow is read here'); // STATEMENTS-02 (2026-12-20)
      const asked = askedOf(holes[0] as Where);
      world.asked.push({ call: '$queryRaw', where: asked });
      if (world.lost !== null) return Promise.reject(world.lost);
      const sums = new Map<string, { readonly account: Account; debits: number; credits: number }>();
      for (const e of LEDGER) {
        for (const posting of e.postings) {
          if (!asked.keep(e, posting)) continue; // STATEMENTS-02 (2026-12-20): re-pointed — the entries kept whole, LEDGER.filter(asked.keep), until then
          const known = sums.get(posting.account.id);
          const sum = known === undefined ? { account: posting.account, debits: 0, credits: 0 } : known;
          sums.set(posting.account.id, sum);
          if (posting.side === 'D') sum.debits += posting.cents;
          else sum.credits += posting.cents;
        }
      }
      const order = (a: Account, b: Account): number => (a.code < b.code ? -1 : a.code > b.code ? 1 : a.name < b.name ? -1 : a.name > b.name ? 1 : a.id < b.id ? -1 : 1);
      return Promise.resolve([...sums.values()].sort((a, b) => order(a.account, b.account)).map((sum) => ({ code: sum.account.code, name: sum.account.name, type: sum.account.type, debits: String(sum.debits), credits: String(sum.credits) })));
    },
  };
}

interface Answer { readonly status: number; readonly body: Record<string, unknown> }

/** The route's own code, compiled and run over stand-ins: its nine imports handed in — the books' read, the statements, the tie, the statements' key and the Time tab's rules the real ones (STATEMENTS-02, 2026-12-20: seven until then). */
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
      case '@/lib/books/bankTie': return bankTie;
      case '@/lib/books/statements': return statements;
      case '@/lib/books/statementsRead': return statementsRead;
      case '@/lib/home/homeStatements': return homeStatements;
      case '@/lib/operations/ledger': return ledger;
      default: throw new Error(`statements01: the route imports ${name} — not one of the nine it is handed`);
    }
  };
  const js = ts.transpileModule(code(ROUTE), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const exported: Record<string, unknown> = {};
  new Function('require', 'exports', js)(hand, exported);
  assert.deepEqual(Object.keys(exported).filter((key) => key !== '__esModule'), ['GET'], 'the route exports GET alone');
  return exported as { GET: (request: unknown) => Promise<Answer> };
}

/** One request: its query, read by the route through request.nextUrl.searchParams. */
const ask = (world: World, query: Readonly<Record<string, string>>): Promise<Answer> => routeOf(world).GET({ nextUrl: { searchParams: new URLSearchParams(query) } });

/** Every query the run made named the caller: the users row by the verified email, the books and their chart rows by the caller's id, each book's read by the caller's id over that book's own accounts alone, over the span asked, and the bank accounts by the caller's id. STATEMENTS-02 (2026-12-20): re-pointed — the books by the caller's id and the type asked, and one read over them by the entry's book, until then. */
function allByTheCaller(world: World, user: User, books: readonly Book[]): void {
  const read: unknown[] = [];
  for (const { call, where } of world.asked) {
    if (call === 'users.findFirst') assert.deepEqual(where, { email: user.email }, 'the users row, by the verified email'); // LOOKUP-EXACT-01 (2026-12-24): re-pointed — the user is found by equality on its address (a case-insensitive equals on it until then)
    else if (call === 'entities.findMany') assert.deepEqual(where, { userId: user.id }, 'the books, by the caller’s id');
    else if (call === 'chart_of_accounts.findMany') assert.deepEqual(where, { userId: user.id, entity_id: { in: books.map((book) => book.id) } }, 'their chart rows, by the caller’s id and those books');
    else if (call === 'plaid_items.findMany') assert.deepEqual(where, { userId: user.id, retired_at: null }, 'the bank accounts, by the caller’s id');
    else if (call === '$queryRaw') {
      const asked = where as Asked;
      assert.equal(asked.userId, user.id, 'a book’s read, by the caller’s id');
      assert.deepEqual(asked.books, [], 'never by the entry’s book');
      assert.equal(asked.own.length, 1, 'one book a read');
      read.push(asked.own[0]);
      assert.deepEqual([asked.from, asked.to], [MAY.from, MAY.to], 'over the span asked');
    } else assert.fail(`a query the run does not know: ${call}`);
  }
  assert.deepEqual(read, books.map((book) => book.id), 'each of the caller’s books read once, in their order — and no other');
}

/** The statement's lines as the route answers them: code, name, cents. */
const answerLinesOf = (lines: readonly BooksLine[]): { code: string; name: string; cents: number }[] => lines.map((line) => ({ code: line.code, name: line.name, cents: line.amount }));

// ── Made-up rows of a made-up Time sheet ─────────────────────────────────────

const AT = '2032-05-06T09:00:00.000Z';
const coa = (accountString: string, name: string | null): LedgerCoa => ({ account: accountString, name });
/** A plan line of the sheet with no record: a Business row on 2032-05-06, its budget the cents given. */
const plan = (name: string, on: LedgerCoa, cents: number | null, over: Partial<LedgerPlanRow> = {}): LedgerPlanRow => ({
  id: null, key: `routine_line:${name}:${AT}`, address: { kind: 'routine_line', id: name, instant: AT }, match: null,
  day: '2032-05-06', time: '09:00', place: null, book: BOOK_WORDS.sole_prop, location: null, segments: null, coa: on,
  vendor: null, instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: name, rating: null, note: null, plannedItems: null, itemsAt: null, notes: null, what: null,
  cents, outcome: null, actualCents: null, varianceCents: null, plannedMinutes: null, loggedMinutes: null,
  endDay: '2032-05-06', recurring: ONE_TIME_WORDS, frequency: null, covers: null, allDay: false, went: PLANNED_WORD, ...over,
});
/** A recorded row of the sheet: a Business record on 2032-05-06, its budget and its own actual the cents given; a record no line matched holds no book and no account. */
const record = (name: string, on: LedgerCoa | null, cents: number | null, actualCents: number | null, over: Partial<LedgerRow> = {}): LedgerRow => ({
  id: `record-${name}`, key: `routine_line:${name}:${AT}`, address: { kind: 'routine_line', id: name, instant: AT }, match: null,
  day: '2032-05-06', time: '09:00', place: null, book: BOOK_WORDS.sole_prop, location: null, segments: null, coa: on,
  vendor: null, instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: name, rating: null, note: null, notes: null, what: null,
  cents, budgetState: 'matched', outcome: 'done', actualCents, varianceCents: null, plannedMinutes: null, loggedMinutes: null,
  endDay: '2032-05-06', recurring: ONE_TIME_WORDS, frequency: null, covers: null, ...over,
});
const timeOf = (sheet: readonly LedgerSheetRow[]): CompareRead => ({ from: MAY.from, to: MAY.to, sheet });
const booksOf = (revenue: readonly { code: string; name: string; cents: number }[], expenses: readonly { code: string; name: string; cents: number }[], unclassified: readonly string[] = []): StatementRead =>
  ({ from: MAY.from, to: MAY.to, revenue, expenses, unclassified });

/** NONE OF THE CARD'S: a Personal row and a Trading row on the same four digits as a Business line, a Personal row on a code in no Business group, a record no line matched — no book. */
const NOT_BUSINESS: readonly LedgerSheetRow[] = [
  plan('reed-bench', coa('P-6631', 'Bench rent'), 99_900, { book: BOOK_WORDS.personal }),
  plan('sedge-desk', coa('T-6631', 'Desk fees'), 77_700, { book: BOOK_WORDS.trading }),
  plan('reed-barrel', coa('P-1105', 'Rain barrel'), 1_000, { book: BOOK_WORDS.personal }),
  record('loose', null, null, 55_500, { book: null }),
];
/** The caller's May on the Time tab: Business budgets on five accounts — one with no figure — a record whose own actual is the Time tab's, and the rows of the other books. */
const TIME_MAY: readonly LedgerSheetRow[] = [
  plan('bench-plan', coa('B-6631', 'Bench rent'), 18_000),
  record('bench-went', coa('B-6631', 'Bench rent'), null, 99_999), // the Time tab's own actual — never the card's: Actual is the books'
  plan('oil-plan', coa('B-5523', 'Lamp oil'), 4_000),
  plan('ferry-plan', coa('B-9748', 'Ferry passes'), 3_000),
  plan('chalk-plan', coa('B-7735', 'Chalk boards'), 2_400),
  plan('paint-plan', coa('B-8814', 'Paint tins'), null),
  ...NOT_BUSINESS,
];

type Words = readonly [name: string, budget: string, actual: string, versus: string];
const wordsOf = (row: StatementCardRow): Words => [row.name, row.budget.text, row.actual.text, row.versus.text];
type Figures = readonly [account: string, code: string, name: string, budget: number | null, actual: number | null, versus: number | null];
const figuresOf = (card: StatementCard): Figures[] => card.groups.flatMap((group) => group.lines.map((line): Figures => [line.account, line.code, line.name, line.budget.cents, line.actual.cents, line.versus.cents]));
const refused = (run: () => unknown, codeWord: string, what: string): void => {
  assert.throws(run, (e: unknown) => e instanceof StatementCardError && e.code === codeWord && e.message.startsWith('STATEMENT CARD: '), what);
};
const noGroup = (run: () => unknown, words: string, what: string): void => {
  assert.throws(run, (e: unknown) => e instanceof MonthCardsError && e.code === 'no-group' && e.message === `MONTH CARDS: ${words}`, what);
};

// ── S1 · THE ROUTE ───────────────────────────────────────────────────────────

test('S1 THE ROUTE, by content: GET alone; its nine imports — the gate’s own helper and no other; the verified cookie, then the users row, 401 then 404, open the handler; then the span by the Time tab’s rule (its second day the route’s through), the caller’s books by name, their chart rows, each book’s own accounts through the one statements read and the one statements functions, the bank accounts tied through the one tieOf, the cash flows’ read; no float, no rounding; a fault through failClosedResponse (STATEMENTS-02, 2026-12-20: seven imports, the span, the book by BOOK_WORDS’ keys, the caller’s books of that type by id, the one statements read and the one statements function, until then)', () => {
  const route = code(ROUTE);
  const get = functionBody(route, 'GET') ?? assert.fail('GET is exported');
  assert.deepEqual([...route.matchAll(/export (?:async )?function (\w+)/g)].map((m) => m[1]), ['GET'], 'the route answers GET alone');
  assert.deepEqual([...route.matchAll(/from '([^']+)';/g)].map((m) => m[1]), ['next/server', '@/lib/http/failClosedResponse', '@/lib/prisma', '@/lib/cookie-auth', '@/lib/books/bankTie', '@/lib/books/statements', '@/lib/books/statementsRead', '@/lib/home/homeStatements', '@/lib/operations/ledger'], 'its imports — the gate’s own helper, and no other gate'); // STATEMENTS-02 (2026-12-20): re-pointed — the seven, without bankTie and homeStatements, until then
  // THE GATE OPENS THE HANDLER: nothing stands before the verified cookie, and nothing between it and the users row.
  assert.match(get, /^export async function GET\(request: NextRequest\) \{\s*try \{\s*const userEmail = await getVerifiedEmail\(\);\s*if \(!userEmail\) \{\s*return NextResponse\.json\(\{ error: 'Unauthorized' \}, \{ status: 401 \}\);\s*\}\s*const user = await prisma\.users\.findFirst\(\{ where: \{ email: userEmail \} \}\);\s*if \(!user\) \{\s*return NextResponse\.json\(\{ error: 'User not found' \}, \{ status: 404 \}\);\s*\}/, 'the gate first, as /api/income holds it'); // LOOKUP-EXACT-01 (2026-12-24): re-pointed — the user is found by equality on its address (a case-insensitive equals on it until then)
  const at = (piece: string): number => get.indexOf(piece);
  const order = [
    'const userEmail = await getVerifiedEmail();',
    "const user = await prisma.users.findFirst({ where: { email: userEmail } });", // LOOKUP-EXACT-01 (2026-12-24): re-pointed — the user is found by equality on its address (a case-insensitive equals on it until then)
    "const span = spanInput(request.nextUrl.searchParams.get('from'), request.nextUrl.searchParams.get('through'));",
    'const books = await prisma.entities.findMany({',
    'const chart = books.length === 0 ? [] : await prisma.chart_of_accounts.findMany({',
    'const rows = await readOwnAccountSpanRows(prisma, { userId: user.id, entityIds: [book.id], from, through });',
    'const statement = incomeStatementOf(rows);',
    'equity: balanceSheetOf(rows).equity.map(',
    'const items = await prisma.plaid_items.findMany({',
    'const tie = await tieOf(prisma, user.id, account, books);',
    'monthsOf(await readCashFlowLines(prisma, { userId: user.id, cashRowIds: rows.map((row) => row.id), from, through }), rows)',
    'return NextResponse.json({ from, through, books: answered, cash_flows: cashFlows });',
  ]; // STATEMENTS-02 (2026-12-20): re-pointed — the span by from and to, the book by ?book=, the books of that type by id, readPeriodRows over them and incomeStatementOf, until then
  for (const piece of order) assert.equal(count(get, piece), 1, `once: ${piece}`);
  assert.deepEqual(order.map(at), [...order.map(at)].sort((a, b) => a - b), 'in this order');
  for (const piece of ['prisma.users.findFirst(', 'prisma.entities.findMany(', 'prisma.chart_of_accounts.findMany(', 'prisma.plaid_items.findMany(', 'readOwnAccountSpanRows(', 'readCashFlowLines(', 'incomeStatementOf(', 'balanceSheetOf(', 'tieOf(', 'getVerifiedEmail(']) assert.equal(count(get, piece), 1, `one ${piece}`);
  assert.deepEqual([...get.matchAll(/prisma\.(\w+)\.(\w+)\(/g)].map((m) => `${m[1]}.${m[2]}`), ['users.findFirst', 'entities.findMany', 'chart_of_accounts.findMany', 'plaid_items.findMany'], 'four queries of its own: the users row, the books, their chart rows, the bank accounts'); // STATEMENTS-02 (2026-12-20): re-pointed — two, the users row then the books, until then
  assert.match(get, /where: \{ userId: user\.id \},\s*select: \{ id: true, name: true, entity_type: true \},\s*orderBy: \[\{ name: 'asc' \}, \{ id: 'asc' \}\],/, 'every book of the caller’s, by name');
  assert.match(get, /where: \{ userId: user\.id, entity_id: \{ in: books\.map\(\(book\) => book\.id\) \} \},/, 'their chart rows, by the caller’s id too');
  assert.match(get, /where: \{ userId: user\.id, retired_at: null \},/, 'the caller’s live bank accounts');
  assert.match(get, /if \(!span\.ok\) return NextResponse\.json\(\{ error: 'Validation', field: span\.field === 'from' \? 'from' : 'through', message: span\.message \}, \{ status: 400 \}\);/); // STATEMENTS-02 (2026-12-20): re-pointed — field: span.field until then
  assert.doesNotMatch(route, /searchParams\.get\('book'\)|BOOK_KEYS|isBookKey/, 'no book is asked for: every book is answered'); // STATEMENTS-02 (2026-12-20): re-pointed — ?book= checked against BOOK_WORDS’ keys until then
  assert.match(get, /\} catch \(error\) \{\s*return failClosedResponse\('Statement GET', 'Failed to load the statement', error\);\s*\}/);
  assert.doesNotMatch(route, /Math\.|parseFloat|parseInt|toFixed|Number\(|\/\s*100\b|\*\s*100\b/, 'no dollars, no rounding');
  assert.doesNotMatch(route, /console\.|error\.message|String\(error\)|requireTier|fetch\(/, 'no log, no raw error, no paid gate, no call out');
});

test('S1 THE ROUTE, RUN — the gate before any read: no cookie, a cookie whose signature was changed, one signed under another key, one with no signature and an empty one each answer 401 { error: Unauthorized } having read nothing but the cookie — a bad span behind them included; a good cookie of an email with no users row answers 404 { error: User not found } having read that row alone', async () => {
  const good = signCookie(WREN.email);
  const changed = `${good.slice(0, -1)}${good.endsWith('0') ? '1' : '0'}`;
  const otherKey = `${WREN.email}.${createHmac('sha256', 'another made-up key').update(WREN.email).digest('hex')}`;
  for (const cookie of [null, changed, otherKey, WREN.email, '']) {
    for (const query of [{ ...SPAN }, { book: 'nonsense', from: 'soon', through: 'later' }] as readonly Readonly<Record<string, string>>[]) { // STATEMENTS-02 (2026-12-20): re-pointed — { book: 'sole_prop', ...MAY } and { book: 'nonsense', from: 'soon', to: 'later' } until then
      const world = worldOf(cookie);
      assert.deepEqual(await ask(world, query), { status: 401, body: { error: 'Unauthorized' } }, `${JSON.stringify(cookie)}: 401`);
      assert.deepEqual(world.calls, ['cookie'], `${JSON.stringify(cookie)}: nothing read but the cookie`);
      assert.deepEqual(world.faults, []);
    }
  }
  const stranger = worldOf(signCookie('nobody@made-up'));
  assert.deepEqual(await ask(stranger, SPAN), { status: 404, body: { error: 'User not found' } });
  assert.deepEqual(stranger.calls, ['cookie', 'users.findFirst'], 'the users row alone, then 404');
  assert.deepEqual(stranger.asked, [{ call: 'users.findFirst', where: { email: 'nobody@made-up' } }]); // LOOKUP-EXACT-01 (2026-12-24): re-pointed — the user is found by equality on its address (a case-insensitive equals on it until then)
  // The same good cookie opens the gate.
  const wren = worldOf(good);
  assert.equal((await ask(wren, SPAN)).status, 200);
});

test('S1 THE ROUTE, RUN — a bad from or through answers 400 by field in the Time tab’s own words (spanInput), its second day refused at through; each after the gate, and before any book or entry is read; a book asked for is not read — every book is answered, as without it (STATEMENTS-02, 2026-12-20: a bad from or to by field, and a book outside BOOK_WORDS’ keys by field, until then)', async () => {
  const cookie = signCookie(WREN.email);
  const spans: readonly [Readonly<Record<string, string>>, 'from' | 'through'][] = [
    [{ through: MAY.to }, 'from'],
    [{ from: '2032-02-30', through: MAY.to }, 'from'],
    [{ from: MAY.from, through: 'soon' }, 'through'],
    [{ from: MAY.from }, 'through'],
    [{ from: MAY.to, through: MAY.from }, 'through'],
    [{ from: '2031-01-01', through: MAY.to }, 'through'], // 517 days
  ]; // STATEMENTS-02 (2026-12-20): re-pointed — the second day asked as to, and refused at to, until then
  assert.ok(LEDGER_SPAN_MAX_DAYS < 517, 'the last span is longer than the Time tab reads');
  for (const [span, field] of spans) {
    const world = worldOf(cookie);
    const said = spanInput('from' in span ? span.from : null, 'through' in span ? span.through : null);
    assert.ok(!said.ok && said.field === (field === 'through' ? 'to' : 'from'), `${JSON.stringify(span)}: refused at ${field}`);
    assert.deepEqual(await ask(world, span), { status: 400, body: { error: 'Validation', field, message: said.message } }, JSON.stringify(span));
    assert.deepEqual(world.calls, ['cookie', 'users.findFirst'], `${JSON.stringify(span)}: no book and no entry read`);
  }
  // ?book= is no question now: whatever it says, every book is answered, as without it.
  const plain = await ask(worldOf(cookie), SPAN);
  assert.equal(plain.status, 200);
  for (const book of ['Business', 'nonsense', 'toString', '']) {
    assert.deepEqual(await ask(worldOf(cookie), { book, ...SPAN }), plain, JSON.stringify(book)); // STATEMENTS-02 (2026-12-20): re-pointed — 400 by field, 'book must be one of personal, sole_prop, trading', until then
  }
});

test('S1 THE ROUTE, RUN — the caller’s books alone, each through the one statements read of its OWN accounts and the one statements functions: every book by the caller’s id, by name; their chart rows by the caller’s id; each book’s read by the caller’s id over that book’s accounts alone — never another user’s; the answer each read’s statement, line for line, with its equity lines and their normal balance (STATEMENTS-02, 2026-12-20: the Business books by the caller’s id and type, ids only, one read over them all by the entry’s book, the answer that read’s one statement, until then)', async () => {
  const world = worldOf(signCookie(WREN.email));
  const answer = await ask(world, SPAN);
  assert.deepEqual(world.faults, []);
  assert.equal(answer.status, 200);
  assert.deepEqual(world.calls, ['cookie', 'users.findFirst', 'entities.findMany', 'chart_of_accounts.findMany', '$queryRaw', '$queryRaw', '$queryRaw', '$queryRaw', 'plaid_items.findMany']); // STATEMENTS-02 (2026-12-20): re-pointed — ['cookie', 'users.findFirst', 'entities.findMany', '$queryRaw'] until then
  allByTheCaller(world, WREN, [FERN, MOSS, REED, SEDGE]);
  // THE ONE FUNCTION OVER THE ONE READ, book by book — the same rows, read again here for the same book and span.
  const body = answer.body as unknown as SpanStatementsRead;
  for (const book of [FERN, MOSS, REED, SEDGE]) {
    const again = incomeStatementOf(await readOwnAccountSpanRows(prismaOf(worldOf(null)) as unknown as Db, { userId: WREN.id, entityIds: [book.id], ...SPAN }));
    const answered = body.books.find((b) => b.id === book.id) ?? assert.fail(`${book.name} is answered`);
    assert.deepEqual([answered.revenue, answered.expenses, answered.unclassified], [answerLinesOf(again.revenue), answerLinesOf(again.expenses), again.unclassified.map((u) => u.code)], book.name);
  }
  // …which, over the made-up ledger, is: each book from its own accounts — the bench rent of each Business book on its own
  // book, a refund lowering a revenue, a code saved with its letter as saved, the first day and the last day in, the draw on
  // the equity lines with its debit normal balance, the unread type by its code in its own book, the Personal and Trading
  // books with the rest (the Personal book read only when asked for by its own key until then).
  assert.deepEqual(answer.body, WREN_SPAN);
  // ANOTHER USER, the same span and the same codes: their own book alone — none of the caller's, and the caller none of theirs.
  const finch = worldOf(signCookie(FINCH.email));
  assert.deepEqual((await ask(finch, SPAN)).body, {
    from: MAY.from,
    through: MAY.to,
    books: [{ id: BRIAR.id, name: BRIAR.name, type: 'sole_prop', revenue: [{ code: '4417', name: 'Lantern repairs', cents: 66_000 }], expenses: [], equity: [], unclassified: [] }],
    cash_flows: [{ key: BRIAR.id, rows: [], months: [] }, { key: 'personal', rows: [], months: [] }, { key: 'trading', rows: [], months: [] }], // DASH-07 (2027-01-01): re-pointed — and the Trading books', of no row; two until then
  });
  allByTheCaller(finch, FINCH, [BRIAR]);
});

test('S1 THE ROUTE, RUN — a caller with no Business book: their Personal book alone is read, and the answer holds it with no line, no Business book and no Business cash flow; a fault in a read answers failClosedResponse’s words — never a statement of zeros (STATEMENTS-02, 2026-12-20: no entry read, and the statement of no entries, until then)', async () => {
  const lark = worldOf(signCookie(LARK.email));
  assert.deepEqual(await ask(lark, SPAN), { status: 200, body: { from: MAY.from, through: MAY.to, books: [{ id: HEATH.id, name: HEATH.name, type: 'personal', revenue: [], expenses: [], equity: [], unclassified: [] }], cash_flows: [{ key: 'personal', rows: [], months: [] }, { key: 'trading', rows: [], months: [] }] } }); // DASH-07 (2027-01-01): re-pointed — and the Trading books', of no row; the Personal one alone until then
  assert.deepEqual(lark.calls, ['cookie', 'users.findFirst', 'entities.findMany', 'chart_of_accounts.findMany', '$queryRaw', 'plaid_items.findMany'], 'the one book read, then the bank accounts');
  allByTheCaller(lark, LARK, [HEATH]);
  const lost = new Error('made-up: the connection was lost');
  const broken = worldOf(signCookie(WREN.email), lost);
  assert.deepEqual(await ask(broken, SPAN), { status: 500, body: { error: 'Failed to load the statement', stage: 'Statement GET' } });
  assert.deepEqual(broken.faults, [lost], 'the raw error stays on the server');
});

// ── S2 · THE LINES ───────────────────────────────────────────────────────────

test('S2 THE LINES — by account: a Time tab budget and a books actual on one account meet on one line (a code the books saved with its letter included), its budget the Business rows’ BUDGET cells summed and its actual the books’ line alone — the Time tab’s own actual is never read; an account on one side holds a blank on the other, and so does its vs Budget; an account with neither figure is on no line', () => {
  const card = statementCardOf(timeOf(TIME_MAY), WREN_MAY);
  assert.deepEqual(figuresOf(card), [
    ['B-4417', '4417', 'Lantern repairs', null, 27_500, null], // the books alone
    ['B-4428', '4428', 'Kettle tuning', null, 8_000, null],
    ['B-5523', '5523', 'Lamp oil', 4_000, 4_200, -200], // both, on one line
    ['B-6631', '6631', 'Bench rent', 18_000, 16_000, 2_000], // both — the record's 99,999 of the Time tab's own is not the card's actual
    ['B-7735', '7735', 'Chalk boards', 2_400, null, null], // the Time tab alone
    ['B-9748', '9748', 'Ferry passes', 3_000, 3_300, -300], // the books saved B-9748, the Time tab drew B-9748: one account
  ]);
  const lines = card.groups.flatMap((group) => group.lines);
  assert.deepEqual(lines.filter((line) => line.budget.cents === null).map((line) => [line.name, line.budget.text, line.versus.text]), [['Lantern repairs', BLANK, BLANK], ['Kettle tuning', BLANK, BLANK]], 'no budget: a blank, never $0.00');
  assert.deepEqual(lines.filter((line) => line.actual.cents === null).map((line) => [line.name, line.actual.text, line.versus.text]), [['Chalk boards', BLANK, BLANK]], 'no actual: a blank, never $0.00');
  assert.ok(!lines.some((line) => line.name === 'Paint tins'), 'a row with no figure and no books line is no line');
  // One account, one name: the chart's, from either side; an account the chart gives no name prints its account; named two ways, refused.
  const unnamed = statementCardOf(timeOf([plan('nameless', coa('B-7790', null), 500)]), booksOf([], []));
  assert.deepEqual(figuresOf(unnamed), [['B-7790', '7790', 'B-7790', 500, null, null]]);
  refused(() => statementCardOf(timeOf([plan('bench-plan', coa('B-6631', 'Bench hire'), 18_000)]), WREN_MAY), 'two-names', 'one account, one name');
});

test('S2 THE LINES — a Personal or a Trading row on the Time tab, or a row with no book, never reaches the card: not its budget, not its line, not even its group — the card of the Business rows with them is the card without them', () => {
  const business = TIME_MAY.filter((row) => row.book === BOOK_WORDS.sole_prop);
  assert.equal(business.length, TIME_MAY.length - NOT_BUSINESS.length);
  assert.deepEqual(statementCardOf(timeOf(TIME_MAY), WREN_MAY), statementCardOf(timeOf(business), WREN_MAY));
  const figures = figuresOf(statementCardOf(timeOf(TIME_MAY), WREN_MAY)).flatMap(([, , , budget]) => [budget]);
  for (const cents of [99_900, 77_700, 1_000, 55_500]) assert.ok(!figures.includes(cents) && !figures.includes(18_000 + cents), `${cents} is in no budget`);
  // The other books' rows alone: nothing on the card — and a Personal code in no Business group refused nothing.
  const none = statementCardOf(timeOf(NOT_BUSINESS), booksOf([], []));
  assert.deepEqual([none.groups, none.nothing], [[], NOTHING_IN_DATES_WORDS]);
});

// ── S3 · THE GROUPS AND TOTALS ───────────────────────────────────────────────

test('S3 THE GROUPS — each four-digit range to its Business group, in their order, from either side: 4000–4999 Revenue, 5000–5999 Cost of revenue (COGS), 6000–8999 Operating, 9000–9999 Travel; each group’s total row named by its group; a group with no line not drawn', () => {
  const edges = ['4000', '4999', '5000', '5999', '6000', '8999', '9000', '9999'];
  const placed = [
    ['revenue', 'Revenue', ['4000', '4999']],
    ['cogs', 'Cost of revenue (COGS)', ['5000', '5999']],
    ['operating', 'Operating', ['6000', '8999']],
    ['travel', 'Travel', ['9000', '9999']],
  ];
  const byTime = statementCardOf(timeOf(edges.map((edge, i) => plan(`edge-${edge}`, coa(`B-${edge}`, `Edge ${edge}`), 100 * (i + 1)))), booksOf([], []));
  assert.deepEqual(byTime.groups.map((group) => [group.key, group.name, group.lines.map((line) => line.code)]), placed);
  const byBooks = statementCardOf(timeOf([]), booksOf(edges.slice(0, 2).map((edge) => ({ code: edge, name: `Edge ${edge}`, cents: 100 })), edges.slice(2).map((edge) => ({ code: edge, name: `Edge ${edge}`, cents: 100 }))));
  assert.deepEqual(byBooks.groups.map((group) => [group.key, group.name, group.lines.map((line) => line.code)]), placed);
  assert.deepEqual(byBooks.groups.map((group) => group.total.name), ['Total revenue', 'Total cost of revenue (COGS)', 'Total operating', 'Total travel']);
  assert.equal(groupTotalWords('Operating'), 'Total operating');
  const travelOnly = statementCardOf(timeOf([plan('ferry-plan', coa('B-9748', 'Ferry passes'), 3_000)]), booksOf([], []));
  assert.deepEqual(travelOnly.groups.map((group) => group.key), ['travel'], 'the groups with no line are not drawn');
});

test('S3 THE GROUPS — a code in no group throws by name, as the month cards do, whether its line would be drawn or not; a code no rule reads, a revenue line outside Revenue and an expense line inside it are refused by name', () => {
  noGroup(() => statementCardOf(timeOf([plan('draw-plan', coa('B-3270', 'Owner draws'), 50_000)]), booksOf([], [])), '3270 (Owner draws) falls in no group of the B card', 'a Business row on an equity code');
  noGroup(() => statementCardOf(timeOf([plan('till-plan', coa('B-1061', 'Tin till'), null)]), booksOf([], [])), '1061 (Tin till) falls in no group of the B card', 'with no figure too');
  noGroup(() => statementCardOf(timeOf([]), booksOf([], [{ code: '2105', name: 'Card owed', cents: 100 }])), '2105 (Card owed) falls in no group of the B card', 'a books line on a liability code');
  refused(() => statementCardOf(timeOf([]), booksOf([], [{ code: 'P-6631', name: 'Bench rent', cents: 100 }])), 'not-a-code', 'another book’s letter');
  refused(() => statementCardOf(timeOf([]), booksOf([{ code: '0999', name: 'Lead zero', cents: 100 }], [])), 'not-a-code', 'a leading 0');
  refused(() => statementCardOf(timeOf([plan('odd-plan', coa('T-6631', 'Desk fees'), 100)]), booksOf([], [])), 'not-a-code', 'a Business row whose account is another book’s');
  refused(() => statementCardOf(timeOf([]), booksOf([{ code: '6631', name: 'Bench rent', cents: 100 }], [])), 'wrong-group', 'revenue outside Revenue');
  refused(() => statementCardOf(timeOf([]), booksOf([], [{ code: '4417', name: 'Lantern repairs', cents: 100 }])), 'wrong-group', 'an expense inside Revenue');
});

test('S3 THE TOTALS — vs Budget is + when better on every row: revenue its actual less its budget, a cost its budget less its actual; each group’s total sums each column over the figures that exist; Gross margin = Revenue − Cost of revenue, Profit = Revenue − every cost, column by column — vs Budget the revenue’s plus the costs’; every figure through the books’ formatter', () => {
  const card = statementCardOf(timeOf([
    plan('lantern-plan', coa('B-4417', 'Lantern repairs'), 40_000),
    plan('kettle-plan', coa('B-4428', 'Kettle tuning'), 10_000),
    plan('oil-plan', coa('B-5523', 'Lamp oil'), 4_000),
    plan('bench-plan', coa('B-6631', 'Bench rent'), 18_000),
    plan('ferry-plan', coa('B-9748', 'Ferry passes'), 3_000),
  ]), booksOf(
    [{ code: '4417', name: 'Lantern repairs', cents: 50_000 }, { code: '4428', name: 'Kettle tuning', cents: 6_000 }],
    [{ code: '5523', name: 'Lamp oil', cents: 4_200 }, { code: '6631', name: 'Bench rent', cents: 16_000 }, { code: '9748', name: 'Ferry passes', cents: 3_300 }],
  ));
  assert.deepEqual(card.groups.map((group) => [group.lines.map(wordsOf), wordsOf(group.total)]), [
    [[['Lantern repairs', '$400.00', '$500.00', '$100.00'], ['Kettle tuning', '$100.00', '$60.00', '-$40.00']], ['Total revenue', '$500.00', '$560.00', '$60.00']], // more revenue than planned is better
    [[['Lamp oil', '$40.00', '$42.00', '-$2.00']], ['Total cost of revenue (COGS)', '$40.00', '$42.00', '-$2.00']], // a cost over its budget is worse
    [[['Bench rent', '$180.00', '$160.00', '$20.00']], ['Total operating', '$180.00', '$160.00', '$20.00']], // a cost under its budget is better
    [[['Ferry passes', '$30.00', '$33.00', '-$3.00']], ['Total travel', '$30.00', '$33.00', '-$3.00']],
  ]);
  assert.deepEqual(wordsOf(card.grossMargin), [GROSS_MARGIN_WORDS, '$460.00', '$518.00', '$58.00']); // 500 − 40 · 560 − 42 · 60 − 2
  assert.deepEqual(wordsOf(card.profit), [PROFIT_WORDS, '$250.00', '$325.00', '$75.00']); // 500 − 250 · 560 − 235 · 60 − 2 + 20 − 3
  assert.deepEqual([card.profit.budget.cents, card.profit.actual.cents, card.profit.versus.cents], [25_000, 32_500, 7_500]);
  assert.equal((card.profit.actual.cents as number) - (card.profit.budget.cents as number), card.profit.versus.cents, 'vs Budget is the Profit’s own difference');
});

test('S3 THE TOTALS — a blank is never read as zero: with no revenue budget, Gross margin and Profit hold no budget and no vs Budget while their actuals stand; with no cost of revenue, no Gross margin at all; with no cost actual, no Profit actual; a group whose lines hold no budget totals a blank — and a 0 the books hold is a figure', () => {
  const may = statementCardOf(timeOf(TIME_MAY), WREN_MAY);
  assert.deepEqual(may.groups.map((group) => wordsOf(group.total)), [
    ['Total revenue', BLANK, '$355.00', BLANK],
    ['Total cost of revenue (COGS)', '$40.00', '$42.00', '-$2.00'],
    ['Total operating', '$204.00', '$160.00', '$20.00'],
    ['Total travel', '$30.00', '$33.00', '-$3.00'],
  ]);
  assert.deepEqual(wordsOf(may.grossMargin), [GROSS_MARGIN_WORDS, BLANK, '$313.00', BLANK], 'not −$40.00: the revenue’s budget is a blank, not 0');
  assert.deepEqual(wordsOf(may.profit), [PROFIT_WORDS, BLANK, '$120.00', BLANK], 'not −$274.00: the revenue’s budget is a blank, not 0');
  const noCogs = statementCardOf(timeOf([plan('bench-plan', coa('B-6631', 'Bench rent'), 18_000)]), booksOf([{ code: '4417', name: 'Lantern repairs', cents: 27_500 }], [{ code: '6631', name: 'Bench rent', cents: 16_000 }]));
  assert.deepEqual(wordsOf(noCogs.grossMargin), [GROSS_MARGIN_WORDS, BLANK, BLANK, BLANK], 'no cost of revenue: no Gross margin — never the revenue itself');
  assert.deepEqual(wordsOf(noCogs.profit), [PROFIT_WORDS, BLANK, '$115.00', BLANK]);
  const noCostActual = statementCardOf(timeOf([plan('bench-plan', coa('B-6631', 'Bench rent'), 18_000)]), booksOf([{ code: '4417', name: 'Lantern repairs', cents: 27_500 }], []));
  assert.deepEqual(wordsOf(noCostActual.profit), [PROFIT_WORDS, BLANK, BLANK, BLANK], 'no cost holds an actual: no Profit actual — never the revenue itself');
  const zero = statementCardOf(timeOf([]), booksOf([{ code: '4417', name: 'Lantern repairs', cents: 0 }], [{ code: '5523', name: 'Lamp oil', cents: 4_200 }]));
  assert.deepEqual(zero.groups.map((group) => wordsOf(group.total)), [['Total revenue', BLANK, '$0.00', BLANK], ['Total cost of revenue (COGS)', BLANK, '$42.00', BLANK]], 'a sale refunded in full is $0.00 — a figure');
  assert.deepEqual(wordsOf(zero.grossMargin), [GROSS_MARGIN_WORDS, BLANK, '-$42.00', BLANK]);
  assert.deepEqual(wordsOf(zero.profit), [PROFIT_WORDS, BLANK, '-$42.00', BLANK]);
});

// ── S4 · THE PAGE ────────────────────────────────────────────────────────────

/** The home month law's mount check, its own lines, run over a page's code: what it says of it. */
function mountLawOver(answers: string): string[] {
  const lines = code(LAW).split('\n');
  const opens = lines.flatMap((line, i) => (line.startsWith("  const answersAt = hmAnswers.indexOf('data-answers');") ? [i] : []));
  assert.equal(opens.length, 1, 'one line opens the mount check');
  const block = lines.slice(opens[0], opens[0] + 7);
  assert.ok(block[6].startsWith("  const mainTags = [...hmAnswers.slice(hmAnswers.indexOf('<main'), hmAnswers.indexOf('</main>')).matchAll("), 'the check closes on the main’s tags');
  const js = ts.transpileModule(`{\n${block.join('\n')}\n}`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const said: string[] = [];
  new Function('hmAnswers', 'HM_ANSWERS', 'hmFail', js)(answers, ANSWERS, (words: string): void => { said.push(words); });
  return said;
}

test('S4 THE PAGE — AnswersClient mounts no statement card: the statements (HomeStatements) once, first in its main (FRAME-01, 2026-12-29: second, the dates bar first in it, until then), in their own Suspense boundary, under the dates bar, with a dated note; it neither imports nor mounts the month cards; HomeMonthCards keeps no component of its own to mount and no read; the statements read through the Time tab’s reader and the statements’, on the one Dates bar’s pair, and write nothing; the P&L’s file reads nothing (STATEMENTS-02, 2026-12-20: the statement card once, third, under the compare cards, reading through the two readers, until then)', () => {
  const answers = code(ANSWERS);
  assert.equal(count(answers, "import HomeStatementCard from '@/components/home/HomeStatementCard';"), 0, 'the statement card: not imported'); // STATEMENTS-02 (2026-12-20): re-pointed — imported once until then
  assert.equal(count(answers, '<HomeStatementCard />'), 0, 'not mounted'); // STATEMENTS-02 (2026-12-20): re-pointed — mounted once until then
  assert.equal(count(answers, "import HomeStatements from '@/components/home/HomeStatements';"), 1, 'the statements, imported once');
  assert.equal(count(answers, '<HomeStatements />'), 1, 'mounted once');
  assert.match(answers, /<div className="mb-6 sm:mb-8" data-home-statements-mount>\s*<Suspense>\s*<HomeStatements \/>\s*<\/Suspense>\s*<\/div>/, 'in their own boundary'); // STATEMENTS-02 (2026-12-20): re-pointed — the statement card in data-home-statement-card-mount until then
  const main = answers.slice(answers.indexOf('<main'), answers.indexOf('</main>'));
  assert.deepEqual([...main.matchAll(/<([A-Z]\w*)\b/g)].map((m) => m[1]), ['Suspense', 'HomeStatements', 'Suspense', 'HomeBlog'], 'first, each in its own boundary — nothing after them but the owner’s blog box'); // FRAME-01 (2026-12-29): re-pointed — the dates bar stands before the main, in the band over the page; ['Suspense', 'HomeDatesBar', 'Suspense', 'HomeStatements', 'Suspense', 'HomeBlog'] until then // REELS-01 (2026-12-22): re-pointed — the blog box third, in its own boundary, the owner's alone ({isAdmin && (…)}); ['Suspense', 'HomeDatesBar', 'Suspense', 'HomeStatements'] until then, and its message '… — nothing after them' // STATEMENTS-02 (2026-12-20): re-pointed — the compare cards, then the statement card third, then the balance sheets and the checks, until then. WORTH-01 (2026-12-20): re-pointed — the statement card last until then
  assert.doesNotMatch(answers, /HomeMonthCards/, 'the month cards: neither imported nor mounted');
  assert.ok(comments(ANSWERS).includes('STATEMENTS-02 (Alex, 2026-12-20): EACH BOOK\'S THREE STATEMENTS under the Dates bar'), 'the mount is dated'); // STATEMENTS-02 (2026-12-20): re-pointed — the STATEMENTS-01 note on the statement card's import until then
  // The month cards' file: no default component, no read — what it draws, it is handed.
  const monthHost = code(MONTH_HOST);
  assert.doesNotMatch(monthHost, /export default|\bfetch\(|readBudget|ReadWords|reportQuery|useSearchParams|useEffect|useState|underLabel/);
  // The statements' host: the readers, once each, on the bar's one pair; no request, storage or address of its own.
  const host = code(STATEMENTS_HOST); // STATEMENTS-02 (2026-12-20): re-pointed — the statement card's host (HomeStatementCard.tsx) until then
  assert.equal(count(host, 'await readLedger(from, to)'), 1);
  assert.equal(count(host, 'await readStatements(from, through)'), 1); // STATEMENTS-02 (2026-12-20): re-pointed — 'await readStatement(STATEMENT_BOOK, from, to)' until then
  assert.equal(count(host, 'homeDatesOf(homeDatePairOf(search), today)'), 1);
  assert.doesNotMatch(host, /\bfetch\(|localStorage|sessionStorage|document\.cookie|router\.|history\./);
  // The P&L's file: a view — it draws what it is handed.
  assert.doesNotMatch(code(HOST), /readLedger|readStatements?\b|\bfetch\(|useSearchParams|useEffect|localStorage|sessionStorage/, 'the P&L’s file reads nothing');
  const reader = code(READER);
  assert.equal(count(reader, 'readJson('), 3); // DASH-04 (2026-12-27): re-pointed — 2 until then: readStatementMonths reads the books by month through readJson too // LINEDRILL-01 (2026-12-22): re-pointed — 1 until then: readStatementEntries reads the entries behind a line through readJson too
  assert.doesNotMatch(reader, /\bfetch\(/);
  assert.doesNotMatch(code(LEAF), /prisma|\bfetch\(|new Date\b|Date\.now|process\.env|from 'react'|\|\|\s*0(?![.\d])|\?\?\s*0(?![.\d])/, 'the leaf is pure, and holds no || 0 or ?? 0');
});

test('S4 THE LAW — the home month law names the dates bar, then the statements, then — for the owner alone — the blog box, in that order, dated (REELS-01, 2026-12-22; the dates bar, then the statements, until then) (STATEMENTS-02, 2026-12-20; the dates bar, the compare cards and the statement card, then the balance sheets and the checks, until then); its own mount lines, run, pass the page and refuse the month cards mounted again, the month cards in the statements’ place and the statement card mounted beside them', () => {
  assert.match(comments(LAW), /1\. THE MOUNT on \/home: \/home mounts the dates bar, then the statements, then — for the owner alone — the blog box — REELS-01 \(Alex, 2026-12-22\): <HomeDatesBar \/> then <HomeStatements \/> then <HomeBlog \/>, each once, each in its Suspense boundary, the only components in the page's <main>, in that order, the third inside `\{isAdmin && \(` alone, in its wrapper data-home-blog-mount \(STATEMENTS-02, Alex, 2026-12-20: <HomeDatesBar \/> then <HomeStatements \/> until then; WORTH-01, Alex, 2026-12-20: <HomeDatesBar \/> then <HomeCompareCards \/> then <HomeStatementCard \/> then <HomeBalanceSheets \/> then <HomeChecks \/> until then; STATEMENTS-01, Alex, 2026-12-20: <HomeDatesBar \/> then <HomeCompareCards \/> then <HomeStatementCard \/> until then/); // REELS-01 (2026-12-22): re-pointed — the clause names the blog box third, the owner's alone; '… then the statements — STATEMENTS-02 (Alex, 2026-12-20): <HomeDatesBar /> then <HomeStatements />, … in that order (WORTH-01, …' until then // STATEMENTS-02 (2026-12-20): re-pointed — '… then the compare cards, then the statement card, then the balance sheets, then the checks — WORTH-01 (Alex, 2026-12-20): …' until then. WORTH-01 (2026-12-20): re-pointed — '… then the statement card — STATEMENTS-01 (Alex, 2026-12-20): …' before that
  const answers = code(ANSWERS);
  assert.deepEqual(mountLawOver(answers), [], 'the page as it stands');
  const statementsMount = '<Suspense>\n            <HomeStatements />\n          </Suspense>';
  assert.equal(count(answers, statementsMount), 1);
  const again = answers.replace('</main>', '<Suspense><HomeMonthCards /></Suspense></main>');
  const inItsPlace = answers.replace('<HomeStatements />', '<HomeMonthCards />');
  const beside = answers.replace('</main>', '<Suspense><HomeStatementCard /></Suspense></main>');
  for (const [page, tags] of [[again, 'HomeStatements HomeBlog HomeMonthCards'], [inItsPlace, 'HomeMonthCards HomeBlog'], [beside, 'HomeStatements HomeBlog HomeStatementCard']] as const) { // FRAME-01 (2026-12-29): re-pointed — the dates bar left the main's tags, where it stood first in each of the three until then // REELS-01 (2026-12-22): re-pointed — the blog box in the main's tags, after the statements; [again, 'HomeDatesBar HomeStatements HomeMonthCards'], [inItsPlace, 'HomeDatesBar HomeMonthCards'], [beside, 'HomeDatesBar HomeStatements HomeStatementCard'] until then // STATEMENTS-02 (2026-12-20): re-pointed — the compare cards, the statement card, the balance sheets and the checks in each main, and the statement card above the compare cards, until then
    const said = mountLawOver(page);
    assert.equal(said.length, 1, tags);
    assert.ok(said[0].startsWith(`${ANSWERS} mounts [${tags}] in its main — REELS-01 (Alex, 2026-12-22): /home mounts the dates bar, then the statements, then — for the owner alone — the blog box, each once, nothing beside them`), said[0]); // REELS-01 (2026-12-22): re-pointed — the law's words name the blog box third, and the main's tags it last; '… — STATEMENTS-02 (Alex, 2026-12-20): /home mounts the dates bar, then the statements, each once, nothing beside them' until then // STATEMENTS-02 (2026-12-20): re-pointed — '… — WORTH-01 (Alex, 2026-12-20): /home mounts the dates bar, then the compare cards, then the statement card, then the balance sheets, then the checks, …' until then
  }
});

const unescape = (html: string): string => html.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
/** The P&L, drawn. STATEMENTS-02 (2026-12-20): re-pointed — the statement card (StatementCardView over its state) until then. */
const drawn = (state: CardState<ProfitAndLoss>): string => unescape(renderToStaticMarkup(createElement(ProfitAndLossCard, { state })));
/** Each row the P&L draws, in order: its name, then its three figures' words. STATEMENTS-02 (2026-12-20): re-pointed — the statement card's four cells until then. */
const rowsOf = (html: string): string[][] =>
  [...html.matchAll(/data-pnl-row="([^"]*)">(.*?)<\/div>/g)].map((m) => [m[1], ...[...m[2].matchAll(/<p class="ts-live-ledger__amount[^"]*" aria-label="[^"]*">([^<]*)<\/p>/g)].map((p) => p[1])]);
const TODAY = '2032-05-06';
/** STATEMENTS-02 (2026-12-20): one Business book's May — the caller's first Business book alone, as the route answers its own accounts — the books the balance sheets name with it, and their two days' sheets, none holding a line. */
const MOSS_REF: BookRef = { id: MOSS.id, name: MOSS.name, type: 'sole_prop' };
const MOSS_MAY: SpanStatementsRead = { from: MAY.from, through: MAY.to, books: WREN_SPAN.books.filter((book) => book.id === MOSS.id), cash_flows: [{ key: MOSS.id, rows: [], months: [] }, { key: 'personal', rows: [], months: [] }, { key: 'trading', rows: [], months: [] }] }; // DASH-07 (2027-01-01): re-pointed — and the Trading books', of no row; two until then
const mossSheetOn = (day: string): BalanceSheetDay => ({ day, books: [{ id: MOSS.id, name: MOSS.name, type: 'sole_prop', assets: [], liabilities: [], equity: [], total_assets_cents: 0, total_liabilities_cents: 0, total_equity_cents: 0, difference_cents: 0 }] });
const MOSS_SHEETS: BalanceSheetRead = { days: [mossSheetOn('2032-04-30'), mossSheetOn(TODAY)], bank: [] };

test('S4 THE PAGE, DRAWN — the P&L: its title “Income statement” in the card (DASH-01, 2026-12-27: re-pointed — no h3 and no title in the statement: it is a pane of its book’s one card, its title on its button), no eyebrow and no intro (STATEMENT_INTRO is gone); the three heads (DASH-01, 2026-12-27: four — Account over the names, and the third money head Variance); the revenue by family, its lines, Total revenue; Costs, its groups each closed on its accounts; LLC profit — every figure the books’ formatter’s words, every blank a blank; no Gross margin, and no sentence under it (STATEMENTS-02, 2026-12-20: the statement card — the book’s word its eyebrow, “Profit and loss.” and its intro, the card’s name, the four Business groups each with its total, Gross margin and Profit, the statements’ sentence for the unread types — until then)', () => { // INCOMENAME-01 (2026-12-22): re-pointed — its title “P&L” until then.
  const span = homeDatesOf({ from: MAY.from, to: MAY.to }, TODAY).read ?? assert.fail('May is read');
  const html = drawn({ kind: 'ok', value: llcProfitAndLossOf({ book: MOSS_REF, books: [MOSS_REF], time: timeOf(TIME_MAY), span, read: MOSS_MAY }) });
  assert.equal(PNL_TITLE, 'Income statement'); // INCOMENAME-01 (2026-12-22): re-pointed — 'P&L' until then.
  assert.ok(html.includes('data-statement-card="pnl" data-card-state="ok"><div class="ts-live-ledger__row ts-live-ledger__row--head"') && !html.includes('<h3') && !html.includes(PNL_TITLE), 'no h3 and no title of its own: the statement opens on its head row'); // DASH-01 (2026-12-27): re-pointed — a statement is a pane of its book's one card and its title stands on its button there (dash01.test.ts draws it); the h3 of the port's card title class, holding PNL_TITLE, directly after the two data- attributes — the title in the card, at its top — until then
  assert.ok(!html.includes('ts-post-section__eyebrow') && !html.includes('ts-post-section__intro') && !html.includes(STATEMENT_TITLE) && !html.includes(STATEMENT_EYEBROW), 'no eyebrow, no intro, no title of its own above the card');
  assert.doesNotMatch(code(LEAF), /STATEMENT_INTRO|Draws are not costs/, 'the intro is gone'); // STATEMENTS-02 (2026-12-20): re-pointed — 'Budget is your Time tab. Actual is your books. Draws are not costs.' until then
  assert.deepEqual([...html.matchAll(/<div class="ts-live-ledger__row ts-live-ledger__row--head"[^>]*>((?:<p[^>]*>[^<]*<\/p>)+)<\/div>/g)].map((m) => [...m[1].matchAll(/<p[^>]*>([^<]*)<\/p>/g)].map((p) => p[1])), [['Account', 'Budget', 'Actual', 'Variance']]); // DASH-01 (2026-12-27): re-pointed — four heads: Account over the names, first, and the third money head Variance; [['Budget', 'Actual', 'vs Budget']] until then
  assert.deepEqual([STATEMENT_HEADS.budget, STATEMENT_HEADS.actual, STATEMENT_HEADS.versus], ['Budget', 'Actual', 'Variance']); // DASH-01 (2026-12-27): re-pointed — the third head is Variance, the figure under it the figure it was; 'vs Budget' until then
  assert.deepEqual([...html.matchAll(/data-pnl-label="([^"]*)"/g)].map((m) => m[1]), [OTHER_REVENUE_WORDS, COSTS_WORDS], 'the family of its revenue, then Costs');
  assert.deepEqual(rowsOf(html), [
    ['Lantern repairs', BLANK, '$275.00', BLANK], ['Kettle tuning', BLANK, '$80.00', BLANK], [TOTAL_REVENUE_WORDS, BLANK, '$355.00', BLANK],
    ['Cost of revenue', '$40.00', '$42.00', '-$2.00'], ['Operating costs', '$204.00', '$150.00', '$54.00'], ['Travel', '$30.00', '$33.00', '-$3.00'],
    [LLC_PROFIT_WORDS, BLANK, '$130.00', BLANK],
  ]);
  assert.equal(count(html, 'ts-live-ledger__row ts-live-ledger__row--whole'), 2, 'Total revenue and LLC profit are whole rows');
  assert.equal(count(html, 'data-row-opens="closed"'), 5, 'each cost group opens into its accounts, and each revenue line the books hold lines of into its entries — closed when drawn'); // LINEDRILL-01 (2026-12-22): re-pointed — 3, 'each cost group opens into its accounts', until then: Lantern repairs and Kettle tuning hold books lines over the span, so each draws › too
  assert.ok(!html.includes(GROSS_MARGIN_WORDS) && !html.includes(`>${PROFIT_WORDS}<`), 'no Gross margin, no Profit of the statement card');
  assert.ok(!html.includes(unclassifiedWords(['7719'])) && !html.includes('data-statement-unclassified'), 'no sentence under it');
  // With no line in the books and nothing planned: Total revenue and LLC profit, at $0.00 — the books were read and hold nothing.
  const empty = drawn({ kind: 'ok', value: llcProfitAndLossOf({ book: MOSS_REF, books: [MOSS_REF], time: timeOf([]), span, read: { ...MOSS_MAY, books: [{ ...MOSS_MAY.books[0], revenue: [], expenses: [], equity: [] }] } }) });
  assert.deepEqual(rowsOf(empty), [[TOTAL_REVENUE_WORDS, BLANK, '$0.00', BLANK], [LLC_PROFIT_WORDS, BLANK, '$0.00', BLANK]]); // STATEMENTS-02 (2026-12-20): re-pointed — NOTHING_IN_DATES_WORDS in place of the ledger until then
});

test('S4 THE PAGE, IN WORDS — dates the bar refuses read nothing and draw nothing here, the refusal said under the bar; the P&L is reading until both its reads answer; a failed read is its own words — the Time sheet’s first, then the books’, a span the route refuses and a signed-out reader included — and never a figure, never a zero (STATEMENTS-02, 2026-12-20: the statement card’s state over its two reads — the book’s word alone on refused dates — and its reader, until then)', async () => {
  const time: Read<CompareRead> = { ok: true, value: timeOf(TIME_MAY) };
  const books: Read<SpanStatementsRead> = { ok: true, value: MOSS_MAY };
  const sheets: Read<BalanceSheetRead> = { ok: true, value: MOSS_SHEETS };
  for (const pair of [{ from: MAY.to, to: MAY.from }, { from: 'soon', to: MAY.to }]) {
    const dates = homeDatesOf(pair, TODAY);
    assert.deepEqual(dates.refusals, pair.from === 'soon' ? [notADayWords('from')] : [FROM_AFTER_TO_WORDS], 'said, in words, under the bar');
    const state = homeStatementsStateOf({ dates, today: TODAY, time, span: books, sheets });
    assert.deepEqual(state, { kind: 'refused' }, 'nothing read, even with answers in hand');
    assert.equal(renderToStaticMarkup(createElement(HomeStatementsView, { state })), '', 'nothing drawn here — the bar says it'); // STATEMENTS-02 (2026-12-20): re-pointed — the book's word alone until then
  }
  const dates = homeDatesOf({ from: MAY.from, to: MAY.to }, TODAY);
  const pnlOf = (input: { time: Read<CompareRead> | null; span: Read<SpanStatementsRead> | null }) => {
    const state = homeStatementsStateOf({ dates, today: TODAY, ...input, sheets });
    return state.kind === 'ok' ? state.sections[0].pnl : assert.fail(state.kind);
  };
  for (const [t, b] of [[null, null], [time, null], [null, books]] as const) {
    const state = pnlOf({ time: t, span: b });
    assert.deepEqual(state, { kind: 'reading' });
    const html = drawn(state);
    assert.ok(html.includes(`data-card-reading="pnl">${LEDGER_LOADING_WORDS}</div>`) && !html.includes('$'));
  }
  // THE READER: every way the statements' read fails is said through the card's words — never an answer of zeros.
  const realFetch = globalThis.fetch;
  const asked: string[] = [];
  let answer: () => Response = () => assert.fail('no answer set');
  globalThis.fetch = (async (url: string) => { asked.push(url); return answer(); }) as unknown as typeof fetch;
  const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const moss = MOSS_MAY.books[0];
  try {
    answer = () => json(MOSS_MAY);
    assert.deepEqual(await readStatements(MAY.from, MAY.to), { ok: true, value: MOSS_MAY });
    assert.deepEqual(asked, ['/api/statement?from=2032-05-01&through=2032-05-31'], 'one request, to the route, with the two days'); // STATEMENTS-02 (2026-12-20): re-pointed — '?book=sole_prop&from=2032-05-01&to=2032-05-31' until then
    const refusedSpan = spanInput(MAY.from, '2033-12-31');
    assert.ok(!refusedSpan.ok);
    const failures: readonly [() => Response, string][] = [
      [() => json({ error: 'Validation', field: 'through', message: refusedSpan.message }, 400), `Validation: ${refusedSpan.message}`],
      [() => json({ error: 'Unauthorized' }, 401), SIGNED_OUT_WORDS],
      [() => json({ error: 'Failed to load the statement' }, 500), 'Failed to load the statement'],
      [() => json({ ...MOSS_MAY, from: '2032-04-01' }), `the statements came back for "2032-04-01" → "2032-05-31", not the ${MAY.from} → ${MAY.to} that was asked`],
      [() => json({ ...MOSS_MAY, books: [{ ...moss, type: 'llc' }] }), `the statements came back with the book "${MOSS.name}" of the type "llc" — not one of personal, sole_prop, trading`],
      [() => json({ ...MOSS_MAY, books: [{ ...moss, revenue: [{ code: '4417', name: 'Lantern repairs', cents: 275.5 }] }] }), `the statements came back with a revenue line of "${MOSS.name}" that is not a code, a name and whole cents — line 1 of 1`],
      [() => json({ ...MOSS_MAY, books: [{ ...moss, expenses: null }] }), `the statements came back without the expense lines of "${MOSS.name}"`],
      [() => json({ ...MOSS_MAY, books: [{ ...moss, unclassified: [7719] }] }), `the statements came back without the codes of "${MOSS.name}" whose type the statements do not read`],
      [() => json({ ...MOSS_MAY, cash_flows: [MOSS_MAY.cash_flows[1]] }), `the statements came back without the cash flow "${MOSS.id}"`],
    ]; // STATEMENTS-02 (2026-12-20): re-pointed — the one statement's span, book, lines, two totals and unread list until then
    for (const [give, words] of failures) {
      answer = give;
      const read = await readStatements(MAY.from, MAY.to);
      assert.deepEqual(read, { ok: false, words: statementFailedWords(words) }, words);
      // Drawn beside a good Time sheet: that read's words alone, no figure of either read.
      const state = pnlOf({ time, span: read });
      assert.deepEqual(state, { kind: 'failed', words: [statementFailedWords(words)] });
      const html = drawn(state);
      assert.ok(html.includes(`data-card-failed="pnl">${statementFailedWords(words)}</div>`), words);
      assert.ok(!html.replace(statementFailedWords(words), '').includes('$') && !html.includes('data-pnl-row'), `${words}: no figure`);
    }
    globalThis.fetch = (async () => { throw new Error('made-up: offline'); }) as unknown as typeof fetch;
    assert.deepEqual(await readStatements(MAY.from, MAY.to), { ok: false, words: statementFailedWords('the request did not reach the server: made-up: offline') });
  } finally {
    globalThis.fetch = realFetch;
  }
  // BOTH FAILED — the Time sheet's words first, then the books'; nothing else.
  const timeWords = ledgerFailedWords('Validation: made-up refusal');
  const bookWords = statementFailedWords('Validation: made-up refusal');
  const state = pnlOf({ time: { ok: false, words: timeWords }, span: { ok: false, words: bookWords } });
  assert.deepEqual(state, { kind: 'failed', words: [timeWords, bookWords] });
  const html = drawn(state);
  assert.deepEqual([...html.matchAll(/data-card-failed="pnl">([^<]*)<\/div>/g)].map((m) => m[1]), [timeWords, bookWords]);
  assert.ok(!html.includes('$'), 'never a figure, never a zero');
  assert.deepEqual(pnlOf({ time: { ok: false, words: timeWords }, span: books }), { kind: 'failed', words: [timeWords] }, 'the books’ answer is not drawn without its budget');
});

// ── S5 · NO DRAWS ────────────────────────────────────────────────────────────

test('S5 NO DRAWS, RUN — the owner’s draw in the books: the route’s answer holds it on its book’s equity lines, its normal balance debit — on no revenue or expense line, among no unread types; the LLC’s P&L made of that answer through the statements’ reader draws no line of it, and its LLC profit is the revenue less the costs alone (STATEMENTS-02, 2026-12-20: on no line of the one statement at all, and the statement card’s Profit, until then)', async () => {
  assert.ok(LEDGER.some((e) => e.postings.some((posting) => posting.account === DRAWS && posting.side === 'D' && posting.cents === 50_000) && e.userId === WREN.id && e.book === MOSS.id && e.day >= MAY.from && e.day <= MAY.to), 'the made-up books hold a draw in the span');
  const world = worldOf(signCookie(WREN.email));
  const answer = await ask(world, SPAN);
  const read = statementsAnswerOf({ ok: true, value: answer.body }, MAY.from, MAY.to); // STATEMENTS-02 (2026-12-20): re-pointed — statementAnswerOf(…, 'sole_prop', …) until then
  assert.ok(read.ok, 'the reader takes the route’s answer whole');
  const moss = read.value.books.find((book) => book.id === MOSS.id) ?? assert.fail('the book of the draw');
  const named = [...moss.revenue, ...moss.expenses].flatMap((line) => [line.code, line.name]);
  assert.ok(!named.includes(DRAWS.code) && !named.includes(DRAWS.name) && !moss.unclassified.includes(DRAWS.code), 'the draw is on no revenue or expense line, and among no unread types');
  assert.deepEqual(moss.equity, [{ code: DRAWS.code, name: DRAWS.name, normal: 'D', cents: -50_000 }], 'an equity line, its normal balance debit — the draws by R5');
  const centsOf = (lines: readonly { readonly cents: number }[]): number => lines.reduce((sum, line) => sum + line.cents, 0);
  assert.deepEqual([centsOf(moss.revenue), centsOf(moss.expenses)], [35_500, 22_500], 'the costs are the expenses alone — not the 50,000 drawn');
  const books: BookRef[] = read.value.books.map((book) => ({ id: book.id, name: book.name, type: book.type }));
  const span = homeDatesOf({ from: MAY.from, to: MAY.to }, TODAY).read ?? assert.fail('May is read');
  const pnl = llcProfitAndLossOf({ book: books.find((book) => book.id === MOSS.id) ?? assert.fail('MOSS'), books, time: timeOf(NOT_BUSINESS), span, read: read.value });
  const rows = pnl.items.flatMap((item) => (item.kind === 'label' ? [] : [item.row, ...item.row.opens]));
  assert.ok(!rows.some((row) => row.name === DRAWS.name || row.key.endsWith(DRAWS.code)), 'no line of the draw');
  const profit = rows.find((row) => row.name === LLC_PROFIT_WORDS) ?? assert.fail('LLC profit');
  assert.deepEqual([profit.budget.text, profit.actual.text, profit.versus.text], [BLANK, '$130.00', BLANK], '355 − 225: the draw is not taken from the profit');
  assert.ok(!drawn({ kind: 'ok', value: pnl }).includes(DRAWS.name));
});

test('S5 NO DRAWS — an equity line handed to the card, as a books line of either side or as a Business row on the Time tab, is refused by name: it never becomes a line, never a cost', () => {
  noGroup(() => statementCardOf(timeOf([]), booksOf([], [{ code: DRAWS.code, name: DRAWS.name, cents: 50_000 }])), '3270 (Owner draws) falls in no group of the B card', 'as a cost');
  noGroup(() => statementCardOf(timeOf([]), booksOf([{ code: DRAWS.code, name: DRAWS.name, cents: 50_000 }], [])), '3270 (Owner draws) falls in no group of the B card', 'as revenue');
  noGroup(() => statementCardOf(timeOf([...TIME_MAY, plan('draw-plan', coa('B-3270', 'Owner draws'), 50_000)]), WREN_MAY), '3270 (Owner draws) falls in no group of the B card', 'as a planned draw on the Time tab');
});
