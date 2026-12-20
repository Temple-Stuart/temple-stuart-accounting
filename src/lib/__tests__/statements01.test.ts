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
import { readPeriodRows } from '../books/statementsRead';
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
  PROFIT_WORDS, STATEMENT_BOOK, STATEMENT_EYEBROW, STATEMENT_HEADS, STATEMENT_INTRO, STATEMENT_TITLE, StatementCardError,
  groupTotalWords, statementCardNameOf, statementCardOf, statementFailedWords,
  type StatementCard, type StatementCardRow, type StatementRead,
} from '../home/statementCard';
import { readStatement, statementAnswerOf, type StatementAnswer } from '@/components/home/statementReads';
import { StatementCardView, statementStateOf, type StatementCardState } from '@/components/home/HomeStatementCard';
import { SIGNED_OUT_WORDS, type Read } from '@/components/workbench/operations/week/weekReads';

const ROUTE = 'src/app/api/statement/route.ts';
const READER = 'src/components/home/statementReads.ts';
const LEAF = 'src/lib/home/statementCard.ts';
const HOST = 'src/components/home/HomeStatementCard.tsx';
const ANSWERS = 'src/components/answers/AnswersClient.tsx';
const MONTH_HOST = 'src/components/home/HomeMonthCards.tsx';
const LAW = 'scripts/assert-tool-registry.ts';
const count = (text: string, piece: string): number => text.split(piece).length - 1;
process.env.JWT_SECRET ??= 'statements01 made-up key'; // the cookie's key for this run, made up (auth01.test.ts's way)

/** May 2032 — 31 days: the span every run here reads. */
const MAY = { from: '2032-05-01', to: '2032-05-31' } as const;

// ── Made-up users, books, accounts and entries ───────────────────────────────

interface User { readonly id: string; readonly email: string }
interface Book { readonly id: string; readonly userId: string; readonly entity_type: string }
interface Account { readonly id: string; readonly code: string; readonly name: string; readonly type: string }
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
const MOSS: Book = { id: 'book-moss', userId: WREN.id, entity_type: 'sole_prop' };
const FERN: Book = { id: 'book-fern', userId: WREN.id, entity_type: 'sole_prop' };
const REED: Book = { id: 'book-reed', userId: WREN.id, entity_type: 'personal' };
const SEDGE: Book = { id: 'book-sedge', userId: WREN.id, entity_type: 'trading' };
const BRIAR: Book = { id: 'book-briar', userId: FINCH.id, entity_type: 'sole_prop' };
const HEATH: Book = { id: 'book-heath', userId: LARK.id, entity_type: 'personal' };
const BOOKS: readonly Book[] = [REED, MOSS, BRIAR, SEDGE, FERN, HEATH];

const account = (id: string, saved: string, name: string, type: string): Account => ({ id, code: saved, name, type });
const LANTERN = account('coa-lantern', '4417', 'Lantern repairs', 'revenue');
const KETTLE = account('coa-kettle', '4428', 'Kettle tuning', 'revenue');
const OIL = account('coa-oil', '5523', 'Lamp oil', 'expense');
const BENCH = account('coa-bench', '6631', 'Bench rent', 'expense');
/** The same account in the second Business book — its own chart row, the same code and name: one line. */
const BENCH_FERN = account('coa-bench-fern', '6631', 'Bench rent', 'expense');
/** An account saved before COA-01, its book's letter and all: read as 9748 by the rule every saved code is read by. */
const FERRY = account('coa-ferry', 'B-9748', 'Ferry passes', 'expense');
const TILL = account('coa-till', '1061', 'Tin till', 'asset');
const TILL_FERN = account('coa-till-fern', '1061', 'Tin till', 'asset');
/** THE DRAW: the owner's — an equity account. */
const DRAWS = account('coa-draws', '3270', 'Owner draws', 'equity');
/** A type the statements do not read. */
const SHELF = account('coa-shelf', '7719', 'Odd shelf', 'oddment');
/** The Personal book's — on a code a Business account holds too. */
const GARDEN = account('coa-garden', '4417', 'Garden sale', 'revenue');
const JAR = account('coa-jar', '1061', 'Reed jar', 'asset');
/** The Trading book's. */
const DESK = account('coa-desk', '6640', 'Desk fees', 'expense');
const BOX = account('coa-box', '1061', 'Sedge box', 'asset');
/** Another user's Business book's — the same code and name as the caller's. */
const FINCH_SALES = account('coa-finch-sales', '4417', 'Lantern repairs', 'revenue');
const FINCH_TILL = account('coa-finch-till', '1061', 'Tin till', 'asset');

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

/** The caller's Business statement for May, as the route answers it over the made-up ledger. */
const WREN_MAY: StatementAnswer = {
  from: MAY.from,
  to: MAY.to,
  book: 'sole_prop',
  revenue: [{ code: '4417', name: 'Lantern repairs', cents: 27_500 }, { code: '4428', name: 'Kettle tuning', cents: 8_000 }],
  expenses: [{ code: '5523', name: 'Lamp oil', cents: 4_200 }, { code: '6631', name: 'Bench rent', cents: 16_000 }, { code: 'B-9748', name: 'Ferry passes', cents: 3_300 }],
  total_revenue_cents: 35_500,
  total_expense_cents: 23_500,
  unclassified: ['7719'],
};

// ── The route, run over stand-ins ────────────────────────────────────────────

type Db = Parameters<typeof readPeriodRows>[0];
interface Where { readonly sql: string; readonly values: readonly unknown[] }
/** What the span's read asked, read clause by clause: whose entries, which books, which days. */
interface Asked { readonly userId: unknown; readonly books: readonly unknown[]; readonly from: string; readonly to: string; readonly keep: (e: Entry) => boolean }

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
  let from = '';
  let to = '';
  const rules = where.sql.split(' AND ').map((clause): ((e: Entry) => boolean) => {
    if (clause === 'je."userId" = ?') { userId = take(); return (e) => e.userId === userId; }
    if (clause === 'je.is_reversal = false') return (e) => !e.reversal;
    if (clause === 'je.reversed_by_entry_id IS NULL') return (e) => e.reversedBy === null;
    const inBooks = /^je\.entity_id IN \((\?(?:,\?)*)\)$/.exec(clause);
    if (inBooks !== null) { books = inBooks[1].split(',').map(() => take()); return (e) => books.includes(e.book); }
    if (clause === 'je.date >= ?::date') { from = String(take()); return (e) => e.day >= from; }
    if (clause === 'je.date <= ?::date') { to = String(take()); return (e) => e.day <= to; }
    if (clause === "je.source_type <> 'year_end_close'") return (e) => e.source !== 'year_end_close';
    return assert.fail(`the stand-in knows no clause ${JSON.stringify(clause)}`);
  });
  assert.equal(taken, where.values.length, 'every value was asked for by a ?');
  return { userId, books, from, to, keep: (e) => rules.every((rule) => rule(e)) };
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

/** A database that holds the made-up users, books and ledger: it keeps what was asked of it, and answers the span's read one row an account — its debits and credits summed, as text, by code then name. */
function prismaOf(world: World) {
  return {
    users: {
      findFirst: async ({ where }: { readonly where: { readonly email: { readonly equals: string; readonly mode: string } } }): Promise<User | null> => {
        world.calls.push('users.findFirst');
        world.asked.push({ call: 'users.findFirst', where });
        const found = USERS.find((user) => user.email.toLowerCase() === where.email.equals.toLowerCase());
        return found === undefined ? null : found;
      },
    },
    entities: {
      findMany: async ({ where, select }: { readonly where: Readonly<Record<string, unknown>>; readonly select: unknown }): Promise<{ id: string }[]> => {
        world.calls.push('entities.findMany');
        world.asked.push({ call: 'entities.findMany', where });
        assert.deepEqual(select, { id: true }, 'the books are read by id alone');
        // As the database reads a where: every key a column, every value that column's — a key not given is no filter.
        return BOOKS.filter((book) => Object.entries(where).every(([key, value]) => (book as unknown as Record<string, unknown>)[key] === value)).map((book) => ({ id: book.id }));
      },
      findFirst: (): never => assert.fail('no book is read one by one'),
    },
    $queryRaw: (strings: TemplateStringsArray, ...holes: unknown[]): Promise<unknown> => {
      world.calls.push('$queryRaw');
      assert.equal(holes.length, 1, 'the query text has one hole — its WHERE');
      const asked = askedOf(holes[0] as Where);
      world.asked.push({ call: '$queryRaw', where: asked });
      if (world.lost !== null) return Promise.reject(world.lost);
      const sums = new Map<string, { readonly account: Account; debits: number; credits: number }>();
      for (const e of LEDGER.filter(asked.keep)) {
        for (const posting of e.postings) {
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

/** The route's own code, compiled and run over stand-ins: its seven imports handed in — the books' read, the statements and the Time tab's rules the real ones. */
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
      case '@/lib/books/statements': return statements;
      case '@/lib/books/statementsRead': return statementsRead;
      case '@/lib/operations/ledger': return ledger;
      default: throw new Error(`statements01: the route imports ${name} — not one of the seven it is handed`);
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

/** Every query the run made named the caller: the users row by the verified email, the books by the caller's id and the type asked, the span's read by the caller's id over those books alone. */
function allByTheCaller(world: World, user: User, type: string, books: readonly string[]): void {
  for (const { call, where } of world.asked) {
    if (call === 'users.findFirst') assert.deepEqual(where, { email: { equals: user.email, mode: 'insensitive' } }, 'the users row, by the verified email');
    else if (call === 'entities.findMany') assert.deepEqual(where, { userId: user.id, entity_type: type }, 'the books, by the caller’s id and the type asked');
    else if (call === '$queryRaw') {
      const asked = where as Asked;
      assert.equal(asked.userId, user.id, 'the span’s read, by the caller’s id');
      assert.deepEqual(asked.books, books, 'over the caller’s books of that type alone');
      assert.deepEqual([asked.from, asked.to], [MAY.from, MAY.to], 'over the span asked');
    } else assert.fail(`a query the run does not know: ${call}`);
  }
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

test('S1 THE ROUTE, by content: GET alone; its seven imports — the gate’s own helper and no other; the verified cookie, then the users row, 401 then 404, open the handler; then the span by the Time tab’s rule, the book by BOOK_WORDS’ keys, the caller’s books of that type by id, the one statements read and the one statements function; no float, no rounding; a fault through failClosedResponse', () => {
  const route = code(ROUTE);
  const get = functionBody(route, 'GET') ?? assert.fail('GET is exported');
  assert.deepEqual([...route.matchAll(/export (?:async )?function (\w+)/g)].map((m) => m[1]), ['GET'], 'the route answers GET alone');
  assert.deepEqual([...route.matchAll(/from '([^']+)';/g)].map((m) => m[1]), ['next/server', '@/lib/http/failClosedResponse', '@/lib/prisma', '@/lib/cookie-auth', '@/lib/books/statements', '@/lib/books/statementsRead', '@/lib/operations/ledger'], 'its imports — the gate’s own helper, and no other gate');
  // THE GATE OPENS THE HANDLER: nothing stands before the verified cookie, and nothing between it and the users row.
  assert.match(get, /^export async function GET\(request: NextRequest\) \{\s*try \{\s*const userEmail = await getVerifiedEmail\(\);\s*if \(!userEmail\) \{\s*return NextResponse\.json\(\{ error: 'Unauthorized' \}, \{ status: 401 \}\);\s*\}\s*const user = await prisma\.users\.findFirst\(\{ where: \{ email: \{ equals: userEmail, mode: 'insensitive' \} \} \}\);\s*if \(!user\) \{\s*return NextResponse\.json\(\{ error: 'User not found' \}, \{ status: 404 \}\);\s*\}/, 'the gate first, as /api/income holds it');
  const at = (piece: string): number => get.indexOf(piece);
  const order = [
    'const userEmail = await getVerifiedEmail();',
    "const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });",
    "const span = spanInput(request.nextUrl.searchParams.get('from'), request.nextUrl.searchParams.get('to'));",
    "const book = request.nextUrl.searchParams.get('book');",
    'const books = await prisma.entities.findMany({ where: { userId: user.id, entity_type: book }, select: { id: true } });',
    'const rows = books.length === 0 ? [] : await readPeriodRows(prisma, { userId: user.id, entityIds: books.map((entity) => entity.id), from, to });',
    'const statement = incomeStatementOf(rows);',
  ];
  for (const piece of order) assert.equal(count(get, piece), 1, `once: ${piece}`);
  assert.deepEqual(order.map(at), [...order.map(at)].sort((a, b) => a - b), 'in this order');
  for (const piece of ['prisma.users.findFirst(', 'prisma.entities.findMany(', 'readPeriodRows(', 'incomeStatementOf(', 'getVerifiedEmail(']) assert.equal(count(get, piece), 1, `one ${piece}`);
  assert.deepEqual([...get.matchAll(/prisma\.(\w+)\.(\w+)\(/g)].map((m) => `${m[1]}.${m[2]}`), ['users.findFirst', 'entities.findMany'], 'two queries of its own: the users row, then the books');
  assert.match(get, /if \(!span\.ok\) return NextResponse\.json\(\{ error: 'Validation', field: span\.field, message: span\.message \}, \{ status: 400 \}\);/);
  assert.match(get, /if \(!isBookKey\(book\)\) return NextResponse\.json\(\{ error: 'Validation', field: 'book', message: `book must be one of \$\{BOOK_KEYS\.join\(', '\)\}` \}, \{ status: 400 \}\);/);
  assert.match(route, /const BOOK_KEYS = Object\.keys\(BOOK_WORDS\) as readonly \(keyof typeof BOOK_WORDS\)\[\];/, 'the keys a caller may ask for are BOOK_WORDS’ own');
  assert.match(get, /\} catch \(error\) \{\s*return failClosedResponse\('Statement GET', 'Failed to load the statement', error\);\s*\}/);
  assert.doesNotMatch(route, /Math\.|parseFloat|parseInt|toFixed|Number\(|\/\s*100\b|\*\s*100\b/, 'no dollars, no rounding');
  assert.doesNotMatch(route, /console\.|error\.message|String\(error\)|requireTier|fetch\(/, 'no log, no raw error, no paid gate, no call out');
});

test('S1 THE ROUTE, RUN — the gate before any read: no cookie, a cookie whose signature was changed, one signed under another key, one with no signature and an empty one each answer 401 { error: Unauthorized } having read nothing but the cookie — a bad span and a bad book behind them included; a good cookie of an email with no users row answers 404 { error: User not found } having read that row alone', async () => {
  const good = signCookie(WREN.email);
  const changed = `${good.slice(0, -1)}${good.endsWith('0') ? '1' : '0'}`;
  const otherKey = `${WREN.email}.${createHmac('sha256', 'another made-up key').update(WREN.email).digest('hex')}`;
  for (const cookie of [null, changed, otherKey, WREN.email, '']) {
    for (const query of [{ book: 'sole_prop', ...MAY }, { book: 'nonsense', from: 'soon', to: 'later' }]) {
      const world = worldOf(cookie);
      assert.deepEqual(await ask(world, query), { status: 401, body: { error: 'Unauthorized' } }, `${JSON.stringify(cookie)}: 401`);
      assert.deepEqual(world.calls, ['cookie'], `${JSON.stringify(cookie)}: nothing read but the cookie`);
      assert.deepEqual(world.faults, []);
    }
  }
  const stranger = worldOf(signCookie('nobody@made-up'));
  assert.deepEqual(await ask(stranger, { book: 'sole_prop', ...MAY }), { status: 404, body: { error: 'User not found' } });
  assert.deepEqual(stranger.calls, ['cookie', 'users.findFirst'], 'the users row alone, then 404');
  assert.deepEqual(stranger.asked, [{ call: 'users.findFirst', where: { email: { equals: 'nobody@made-up', mode: 'insensitive' } } }]);
  // The same good cookie opens the gate.
  const wren = worldOf(good);
  assert.equal((await ask(wren, { book: 'sole_prop', ...MAY })).status, 200);
});

test('S1 THE ROUTE, RUN — a bad from or to answers 400 by field in the Time tab’s own words (spanInput); a book outside BOOK_WORDS’ keys answers 400 by field; each after the gate, and before any book or entry is read', async () => {
  const cookie = signCookie(WREN.email);
  const spans: readonly [Readonly<Record<string, string>>, 'from' | 'to'][] = [
    [{ to: MAY.to }, 'from'],
    [{ from: '2032-02-30', to: MAY.to }, 'from'],
    [{ from: MAY.from, to: 'soon' }, 'to'],
    [{ from: MAY.from }, 'to'],
    [{ from: MAY.to, to: MAY.from }, 'to'],
    [{ from: '2031-01-01', to: MAY.to }, 'to'], // 517 days
  ];
  assert.ok(LEDGER_SPAN_MAX_DAYS < 517, 'the last span is longer than the Time tab reads');
  for (const [span, field] of spans) {
    const world = worldOf(cookie);
    const said = spanInput('from' in span ? span.from : null, 'to' in span ? span.to : null);
    assert.ok(!said.ok && said.field === field, `${JSON.stringify(span)}: refused at ${field}`);
    assert.deepEqual(await ask(world, { book: 'sole_prop', ...span }), { status: 400, body: { error: 'Validation', field, message: said.message } }, JSON.stringify(span));
    assert.deepEqual(world.calls, ['cookie', 'users.findFirst'], `${JSON.stringify(span)}: no book and no entry read`);
  }
  for (const book of [null, 'Business', 'business', 'llc', 'toString', '']) {
    const world = worldOf(cookie);
    assert.deepEqual(await ask(world, book === null ? { ...MAY } : { book, ...MAY }), { status: 400, body: { error: 'Validation', field: 'book', message: 'book must be one of personal, sole_prop, trading' } }, JSON.stringify(book));
    assert.deepEqual(world.calls, ['cookie', 'users.findFirst'], `${JSON.stringify(book)}: no book and no entry read`);
  }
});

test('S1 THE ROUTE, RUN — the caller’s books alone, through the one statements function over the one statements read: the Business books by the caller’s id and type, ids only; the span’s read by the caller’s id over those books alone — never another user’s, never the caller’s Personal or Trading book; the answer that read’s statement, line for line and total for total', async () => {
  const world = worldOf(signCookie(WREN.email));
  const answer = await ask(world, { book: 'sole_prop', ...MAY });
  assert.deepEqual(world.faults, []);
  assert.equal(answer.status, 200);
  assert.deepEqual(world.calls, ['cookie', 'users.findFirst', 'entities.findMany', '$queryRaw']);
  allByTheCaller(world, WREN, 'sole_prop', [MOSS.id, FERN.id]);
  // THE ONE FUNCTION OVER THE ONE READ — the same rows, read again here for the same books and span.
  const again = incomeStatementOf(await readPeriodRows(prismaOf(worldOf(null)) as unknown as Db, { userId: WREN.id, entityIds: [MOSS.id, FERN.id], ...MAY }));
  assert.deepEqual(answer.body, {
    from: MAY.from,
    to: MAY.to,
    book: 'sole_prop',
    revenue: answerLinesOf(again.revenue),
    expenses: answerLinesOf(again.expenses),
    total_revenue_cents: again.totalRevenue,
    total_expense_cents: again.totalExpenses,
    unclassified: again.unclassified.map((u) => u.code),
  });
  // …which, over the made-up ledger, is: a refund lowering a revenue, one account in two Business books one line, a code saved with
  // its letter as saved, the first day and the last day in, the draw on no line, the unread type by its code.
  assert.deepEqual(answer.body, WREN_MAY);
  // ANOTHER USER, the same span and the same codes: their own book alone — none of the caller's, and the caller none of theirs.
  const finch = worldOf(signCookie(FINCH.email));
  assert.deepEqual((await ask(finch, { book: 'sole_prop', ...MAY })).body, { from: MAY.from, to: MAY.to, book: 'sole_prop', revenue: [{ code: '4417', name: 'Lantern repairs', cents: 66_000 }], expenses: [], total_revenue_cents: 66_000, total_expense_cents: 0, unclassified: [] });
  allByTheCaller(finch, FINCH, 'sole_prop', [BRIAR.id]);
  // The caller's Personal book is read only when the Personal book is asked for — by its own key, under the same gate.
  const personal = worldOf(signCookie(WREN.email));
  assert.deepEqual((await ask(personal, { book: 'personal', ...MAY })).body.revenue, [{ code: '4417', name: 'Garden sale', cents: 77_000 }]);
  allByTheCaller(personal, WREN, 'personal', [REED.id]);
});

test('S1 THE ROUTE, RUN — a caller with no Business book: no entry is read, and the answer is the statement of no entries; a fault in the read answers failClosedResponse’s words — never a statement of zeros', async () => {
  const lark = worldOf(signCookie(LARK.email));
  assert.deepEqual(await ask(lark, { book: 'sole_prop', ...MAY }), { status: 200, body: { from: MAY.from, to: MAY.to, book: 'sole_prop', revenue: [], expenses: [], total_revenue_cents: 0, total_expense_cents: 0, unclassified: [] } });
  assert.deepEqual(lark.calls, ['cookie', 'users.findFirst', 'entities.findMany'], 'no book of that type: no entry read');
  allByTheCaller(lark, LARK, 'sole_prop', []);
  const lost = new Error('made-up: the connection was lost');
  const broken = worldOf(signCookie(WREN.email), lost);
  assert.deepEqual(await ask(broken, { book: 'sole_prop', ...MAY }), { status: 500, body: { error: 'Failed to load the statement', stage: 'Statement GET' } });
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

test('S4 THE PAGE — AnswersClient mounts the statement card once, third in its main, in its own Suspense boundary, under the compare cards, with a dated note; it neither imports nor mounts the month cards; HomeMonthCards keeps no component of its own to mount and no read; the card reads through the Time tab’s reader and the statement’s, on the one Dates bar’s pair, and writes nothing', () => {
  const answers = code(ANSWERS);
  assert.equal(count(answers, "import HomeStatementCard from '@/components/home/HomeStatementCard';"), 1, 'imported once');
  assert.equal(count(answers, '<HomeStatementCard />'), 1, 'mounted once');
  assert.match(answers, /<div className="mb-6 sm:mb-8" data-home-statement-card-mount>\s*<Suspense>\s*<HomeStatementCard \/>\s*<\/Suspense>\s*<\/div>/, 'in its own boundary');
  const main = answers.slice(answers.indexOf('<main'), answers.indexOf('</main>'));
  assert.deepEqual([...main.matchAll(/<([A-Z]\w*)\b/g)].map((m) => m[1]), ['Suspense', 'HomeDatesBar', 'Suspense', 'HomeCompareCards', 'Suspense', 'HomeStatementCard', 'Suspense', 'HomeBalanceSheets', 'Suspense', 'HomeChecks'], 'third, each in its own boundary — the balance sheets and the checks after it'); // WORTH-01 (2026-12-20): re-pointed — the statement card last until then
  assert.doesNotMatch(answers, /HomeMonthCards/, 'the month cards: neither imported nor mounted');
  assert.ok(comments(ANSWERS).includes('STATEMENTS-01 (Alex, 2026-12-20): BUSINESS — the Business book\'s profit and loss over the one Dates bar\'s'), 'the mount is dated');
  // The month cards' file: no default component, no read — what it draws, it is handed.
  const monthHost = code(MONTH_HOST);
  assert.doesNotMatch(monthHost, /export default|\bfetch\(|readBudget|ReadWords|reportQuery|useSearchParams|useEffect|useState|underLabel/);
  // The card's host: the two readers, once each, on the bar's one pair; no request, storage or address of its own.
  const host = code(HOST);
  assert.equal(count(host, 'await readLedger(from, to)'), 1);
  assert.equal(count(host, 'await readStatement(STATEMENT_BOOK, from, to)'), 1);
  assert.equal(count(host, 'homeDatesOf(homeDatePairOf(search), today)'), 1);
  assert.doesNotMatch(host, /\bfetch\(|localStorage|sessionStorage|document\.cookie|router\.|history\./);
  const reader = code(READER);
  assert.equal(count(reader, 'readJson('), 1);
  assert.doesNotMatch(reader, /\bfetch\(/);
  assert.doesNotMatch(code(LEAF), /prisma|\bfetch\(|new Date\b|Date\.now|process\.env|from 'react'|\|\|\s*0(?![.\d])|\?\?\s*0(?![.\d])/, 'the leaf is pure, and holds no || 0 or ?? 0');
});

test('S4 THE LAW — the home month law names the dates bar, the compare cards and the statement card, in that order, dated (WORTH-01, 2026-12-20: then the balance sheets and the checks); its own mount lines, run, pass the page and refuse the month cards mounted again, the month cards in the statement card’s place and the statement card above the compare cards', () => {
  assert.match(comments(LAW), /1\. THE MOUNT on \/home: \/home mounts the dates bar, then the compare cards, then the statement card, then the balance sheets, then the checks — WORTH-01 \(Alex, 2026-12-20\): <HomeDatesBar \/> then <HomeCompareCards \/> then <HomeStatementCard \/> then <HomeBalanceSheets \/> then <HomeChecks \/>, each once, each in its Suspense boundary, the only components in the page's <main>, in that order \(STATEMENTS-01, Alex, 2026-12-20: <HomeDatesBar \/> then <HomeCompareCards \/> then <HomeStatementCard \/> until then/); // WORTH-01 (2026-12-20): re-pointed — '… then the statement card — STATEMENTS-01 (Alex, 2026-12-20): <HomeDatesBar /> then <HomeCompareCards /> then <HomeStatementCard />, …' until then
  const answers = code(ANSWERS);
  assert.deepEqual(mountLawOver(answers), [], 'the page as it stands');
  const card = '<Suspense>\n            <HomeStatementCard />\n          </Suspense>';
  assert.equal(count(answers, card), 1);
  const again = answers.replace('</main>', '<Suspense><HomeMonthCards /></Suspense></main>');
  const inItsPlace = answers.replace('<HomeStatementCard />', '<HomeMonthCards />');
  const compare = '<Suspense>\n            <HomeCompareCards />\n          </Suspense>';
  assert.equal(count(answers, compare), 1);
  const above = answers.replace(compare, '@@').replace(card, compare).replace('@@', card);
  for (const [page, tags] of [[again, 'HomeDatesBar HomeCompareCards HomeStatementCard HomeBalanceSheets HomeChecks HomeMonthCards'], [inItsPlace, 'HomeDatesBar HomeCompareCards HomeMonthCards HomeBalanceSheets HomeChecks'], [above, 'HomeDatesBar HomeStatementCard HomeCompareCards HomeBalanceSheets HomeChecks']] as const) { // WORTH-01 (2026-12-20): re-pointed — the balance sheets and the checks in each main, after the statement card’s place
    const said = mountLawOver(page);
    assert.equal(said.length, 1, tags);
    assert.ok(said[0].startsWith(`${ANSWERS} mounts [${tags}] in its main — WORTH-01 (Alex, 2026-12-20): /home mounts the dates bar, then the compare cards, then the statement card, then the balance sheets, then the checks, each once, nothing beside them`), said[0]); // WORTH-01 (2026-12-20): re-pointed — '… — STATEMENTS-01 (Alex, 2026-12-20): /home mounts the dates bar, then the compare cards, then the statement card, each once, …' until then
  }
});

const unescape = (html: string): string => html.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const drawn = (state: StatementCardState): string => unescape(renderToStaticMarkup(createElement(StatementCardView, { state })));
/** Each row the card draws, in order: its four cells' words. */
const rowsOf = (html: string): string[][] =>
  [...html.matchAll(/<div class="ts-live-ledger__row(?: ts-live-ledger__row--whole)?" style="[^"]*">((?:<p[^>]*>[^<]*<\/p>)+)<\/div>/g)].map((m) => [...m[1].matchAll(/<p[^>]*>([^<]*)<\/p>/g)].map((p) => p[1]));
const TODAY = '2032-05-06';

test('S4 THE PAGE, DRAWN — the eyebrow is the book’s word, the title “Profit and loss.”, the intro in its own words; the card’s name is the book’s word and the span; the three heads; each group’s label, its lines, its total; Gross margin and Profit; the statements’ sentence for the unread types under them — every figure the books’ formatter’s words, every blank a blank', () => {
  const dates = homeDatesOf({ from: MAY.from, to: MAY.to }, TODAY);
  const state = statementStateOf(dates, { ok: true, value: timeOf(TIME_MAY) }, { ok: true, value: WREN_MAY });
  assert.equal(state.kind, 'ok');
  const html = drawn(state);
  assert.deepEqual([STATEMENT_EYEBROW, STATEMENT_TITLE, STATEMENT_INTRO], ['Business', 'Profit and loss.', 'Budget is your Time tab. Actual is your books. Draws are not costs.']);
  assert.ok(html.includes(`<p class="ts-post-section__eyebrow">${STATEMENT_EYEBROW}</p><h2 class="ts-post-section__title">${STATEMENT_TITLE}</h2><p class="ts-post-section__intro">${STATEMENT_INTRO}</p>`));
  assert.ok(html.includes(`data-statement-card="${STATEMENT_BOOK}" data-statement-state="ok"><p class="ts-post-card__label">Business · 2032-05-01 to 2032-05-31</p>`));
  assert.equal(statementCardNameOf(MAY.from, MAY.to), 'Business · 2032-05-01 to 2032-05-31');
  assert.deepEqual([...html.matchAll(/<div class="ts-live-ledger__row ts-live-ledger__row--head"[^>]*>((?:<p[^>]*>[^<]*<\/p>)+)<\/div>/g)].map((m) => [...m[1].matchAll(/<p[^>]*>([^<]*)<\/p>/g)].map((p) => p[1])), [['Budget', 'Actual', 'vs Budget']]);
  assert.deepEqual([STATEMENT_HEADS.budget, STATEMENT_HEADS.actual, STATEMENT_HEADS.versus], ['Budget', 'Actual', 'vs Budget']);
  assert.deepEqual([...html.matchAll(/data-statement-group="(\w+)"><p class="ts-post-card__label ts-live-ledger__label[^"]*">([^<]*)<\/p>/g)].map((m) => [m[1], m[2]]), [['revenue', 'Revenue'], ['cogs', 'Cost of revenue (COGS)'], ['operating', 'Operating'], ['travel', 'Travel']]);
  assert.deepEqual(rowsOf(html), [
    ['Lantern repairs', BLANK, '$275.00', BLANK], ['Kettle tuning', BLANK, '$80.00', BLANK], ['Total revenue', BLANK, '$355.00', BLANK],
    ['Lamp oil', '$40.00', '$42.00', '-$2.00'], ['Total cost of revenue (COGS)', '$40.00', '$42.00', '-$2.00'],
    ['Bench rent', '$180.00', '$160.00', '$20.00'], ['Chalk boards', '$24.00', BLANK, BLANK], ['Total operating', '$204.00', '$160.00', '$20.00'],
    ['Ferry passes', '$30.00', '$33.00', '-$3.00'], ['Total travel', '$30.00', '$33.00', '-$3.00'],
    [GROSS_MARGIN_WORDS, BLANK, '$313.00', BLANK], [PROFIT_WORDS, BLANK, '$120.00', BLANK],
  ]);
  assert.equal(count(html, 'ts-live-ledger__row ts-live-ledger__row--whole'), 6, 'the four totals, Gross margin and Profit are whole rows');
  assert.ok(html.includes(`data-statement-unclassified="true">${unclassifiedWords(['7719'])}</p>`), 'the unread type, said under the card');
  assert.ok(html.indexOf('data-statement-unclassified') > html.indexOf(`>${PROFIT_WORDS}<`));
  // With no line: the card's words in place of the ledger.
  const empty = drawn(statementStateOf(dates, { ok: true, value: timeOf([]) }, { ok: true, value: booksOf([], []) }));
  assert.ok(empty.includes(`<p class="ts-post-card__text">${NOTHING_IN_DATES_WORDS}</p>`));
  assert.deepEqual(rowsOf(empty), []);
});

test('S4 THE PAGE, IN WORDS — dates the bar refuses read nothing and draw the book’s word alone, the refusal said under the bar; a card is reading until both reads answer; a failed read is its own words — the Time sheet’s first, then the books’, a span the routes refuse and a signed-out reader included — and never a figure, never a zero', async () => {
  const both = { time: { ok: true, value: timeOf(TIME_MAY) } as Read<CompareRead>, books: { ok: true, value: WREN_MAY } as Read<StatementRead> };
  for (const pair of [{ from: MAY.to, to: MAY.from }, { from: 'soon', to: MAY.to }]) {
    const dates = homeDatesOf(pair, TODAY);
    assert.deepEqual(dates.refusals, pair.from === 'soon' ? [notADayWords('from')] : [FROM_AFTER_TO_WORDS], 'said, in words, under the bar');
    const state = statementStateOf(dates, both.time, both.books);
    assert.deepEqual(state, { kind: 'refused' }, 'nothing read, even with answers in hand');
    const html = drawn(state);
    assert.ok(html.includes(`data-statement-state="refused"><p class="ts-post-card__label">${STATEMENT_EYEBROW}</p></div>`), 'the book’s word alone');
    assert.ok(!html.includes('$') && !html.includes('data-statement-group') && !html.includes(LEDGER_LOADING_WORDS), 'no figure, no group, nothing reading');
  }
  const dates = homeDatesOf({ from: MAY.from, to: MAY.to }, TODAY);
  for (const [time, books] of [[null, null], [both.time, null], [null, both.books]] as const) {
    const state = statementStateOf(dates, time, books);
    assert.deepEqual(state, { kind: 'reading', from: MAY.from, to: MAY.to });
    const html = drawn(state);
    assert.ok(html.includes(`data-statement-reading="true">${LEDGER_LOADING_WORDS}</div>`) && !html.includes('$'));
  }
  // THE READER: every way the statement's read fails is said through the card's words — never an answer of zeros.
  const realFetch = globalThis.fetch;
  const asked: string[] = [];
  let answer: () => Response = () => assert.fail('no answer set');
  globalThis.fetch = (async (url: string) => { asked.push(url); return answer(); }) as unknown as typeof fetch;
  const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  try {
    answer = () => json(WREN_MAY);
    assert.deepEqual(await readStatement('sole_prop', MAY.from, MAY.to), { ok: true, value: WREN_MAY });
    assert.deepEqual(asked, ['/api/statement?book=sole_prop&from=2032-05-01&to=2032-05-31'], 'one request, to the route, with the book and the two days');
    const refusedSpan = spanInput(MAY.from, '2033-12-31');
    assert.ok(!refusedSpan.ok);
    const failures: readonly [() => Response, string][] = [
      [() => json({ error: 'Validation', field: 'to', message: refusedSpan.message }, 400), `Validation: ${refusedSpan.message}`],
      [() => json({ error: 'Unauthorized' }, 401), SIGNED_OUT_WORDS],
      [() => json({ error: 'Failed to load the statement' }, 500), 'Failed to load the statement'],
      [() => json({ ...WREN_MAY, from: '2032-04-01' }), `the statement came back for "2032-04-01" → "2032-05-31", not the ${MAY.from} → ${MAY.to} that was asked`],
      [() => json({ ...WREN_MAY, book: 'personal' }), 'the statement came back for the book "personal", not the sole_prop that was asked'],
      [() => json({ ...WREN_MAY, revenue: [{ code: '4417', name: 'Lantern repairs', cents: 275.5 }] }), 'the statement came back with a revenue line that is not a code, a name and whole cents — line 1 of 1'],
      [() => json({ ...WREN_MAY, expenses: null }), 'the statement came back without its expense lines'],
      [() => json({ ...WREN_MAY, total_revenue_cents: '35500' }), 'the statement came back without its two totals in whole cents'],
      [() => json({ ...WREN_MAY, unclassified: [7719] }), 'the statement came back without the list of the accounts whose type the statements do not read'],
    ];
    for (const [give, words] of failures) {
      answer = give;
      const read = await readStatement('sole_prop', MAY.from, MAY.to);
      assert.deepEqual(read, { ok: false, words: statementFailedWords(words) }, words);
      // Drawn beside a good Time sheet: that read's words alone, no figure of either read.
      const state = statementStateOf(dates, both.time, read);
      assert.deepEqual(state, { kind: 'failed', from: MAY.from, to: MAY.to, words: [statementFailedWords(words)] });
      const html = drawn(state);
      assert.ok(html.includes(`data-statement-failed="true">${statementFailedWords(words)}</div>`), words);
      assert.ok(!html.replace(statementFailedWords(words), '').includes('$') && !html.includes('data-statement-group'), `${words}: no figure`);
    }
    globalThis.fetch = (async () => { throw new Error('made-up: offline'); }) as unknown as typeof fetch;
    assert.deepEqual(await readStatement('sole_prop', MAY.from, MAY.to), { ok: false, words: statementFailedWords('the request did not reach the server: made-up: offline') });
  } finally {
    globalThis.fetch = realFetch;
  }
  // BOTH FAILED — the Time sheet's words first, then the books'; nothing else.
  const timeWords = ledgerFailedWords('Validation: made-up refusal');
  const bookWords = statementFailedWords('Validation: made-up refusal');
  const state = statementStateOf(dates, { ok: false, words: timeWords }, { ok: false, words: bookWords });
  assert.deepEqual(state, { kind: 'failed', from: MAY.from, to: MAY.to, words: [timeWords, bookWords] });
  const html = drawn(state);
  assert.deepEqual([...html.matchAll(/data-statement-failed="true">([^<]*)<\/div>/g)].map((m) => m[1]), [timeWords, bookWords]);
  assert.ok(!html.includes('$'), 'never a figure, never a zero');
  assert.deepEqual(statementStateOf(dates, { ok: false, words: timeWords }, both.books), { kind: 'failed', from: MAY.from, to: MAY.to, words: [timeWords] }, 'the books’ answer is not drawn without its budget');
});

// ── S5 · NO DRAWS ────────────────────────────────────────────────────────────

test('S5 NO DRAWS, RUN — the owner’s draw in the books: the route’s answer holds no line of it, in no list and in no total; the card made of that answer through the statement’s reader draws no line of it, and its Profit is the revenue less the costs alone', async () => {
  assert.ok(LEDGER.some((e) => e.postings.some((posting) => posting.account === DRAWS && posting.side === 'D' && posting.cents === 50_000) && e.userId === WREN.id && e.book === MOSS.id && e.day >= MAY.from && e.day <= MAY.to), 'the made-up books hold a draw in the span');
  const world = worldOf(signCookie(WREN.email));
  const answer = await ask(world, { book: 'sole_prop', ...MAY });
  const body = answer.body as unknown as StatementAnswer;
  const named = [...body.revenue, ...body.expenses].flatMap((line) => [line.code, line.name]);
  assert.ok(!named.includes(DRAWS.code) && !named.includes(DRAWS.name) && !body.unclassified.includes(DRAWS.code), 'the draw is on no line, and among no unread types');
  assert.deepEqual([body.total_revenue_cents, body.total_expense_cents], [35_500, 23_500], 'the costs are the expenses alone — not the 50,000 drawn');
  const read = statementAnswerOf({ ok: true, value: answer.body }, 'sole_prop', MAY.from, MAY.to);
  assert.ok(read.ok, 'the reader takes the route’s answer whole');
  const card = statementCardOf(timeOf(TIME_MAY), read.value);
  assert.ok(!card.groups.some((group) => group.lines.some((line) => line.name === DRAWS.name || line.code === DRAWS.code)), 'no line of the draw');
  assert.deepEqual(wordsOf(card.profit), [PROFIT_WORDS, BLANK, '$120.00', BLANK], '355 − 235: the draw is not taken from the profit');
  assert.ok(!drawn({ kind: 'ok', card }).includes(DRAWS.name));
});

test('S5 NO DRAWS — an equity line handed to the card, as a books line of either side or as a Business row on the Time tab, is refused by name: it never becomes a line, never a cost', () => {
  noGroup(() => statementCardOf(timeOf([]), booksOf([], [{ code: DRAWS.code, name: DRAWS.name, cents: 50_000 }])), '3270 (Owner draws) falls in no group of the B card', 'as a cost');
  noGroup(() => statementCardOf(timeOf([]), booksOf([{ code: DRAWS.code, name: DRAWS.name, cents: 50_000 }], [])), '3270 (Owner draws) falls in no group of the B card', 'as revenue');
  noGroup(() => statementCardOf(timeOf([...TIME_MAY, plan('draw-plan', coa('B-3270', 'Owner draws'), 50_000)]), WREN_MAY), '3270 (Owner draws) falls in no group of the B card', 'as a planned draw on the Time tab');
});
