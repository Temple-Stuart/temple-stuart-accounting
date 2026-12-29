/**
 * LINEDRILL-01 (2026-12-22) — AN INCOME STATEMENT LINE OPENS ONTO THE ENTRIES THAT MAKE ITS ACTUAL.
 *
 * GET /api/statement/entries (src/app/api/statement/entries/route.ts), behind the statements route's own gate — the verified
 * cookie, then the users row, 401 and 404 before any read — answers the live lines on ONE chart row of the caller's over a
 * span (src/lib/books/statementsRead.ts readRowSpanLines), each with its entry and signed as the statement signs the row, and
 * their sum; src/components/home/statementReads.ts readStatementEntries checks the answer whole; the pure leaf
 * src/lib/home/homeStatements.ts carries each account's books lines and each P&L's span and meets a line's Actual with the
 * answers (lineEntriesOf); src/components/home/LineEntries.tsx asks and draws; src/components/home/HomeStatementCard.tsx
 * opens a line into it, and still reads nothing.
 *
 * LINEDRILL-01c (2026-12-22): the Books tab's gate after it — requireTabAccess(user.id, 'tab:books') once the user is found;
 * a caller without the plan answers the gate's own 403 before any book, row or line is read.
 *
 *   R1 THE ROUTE, RUN · R2 THE GATE · R3 THE READER · R4 THE LEAF · R5 THE VIEW AND THE CARD
 *   G1 THE LOCK, RUN · G2 THE PLAN HOLDER, RUN (R1's and R2's runs, the gate third in each) · G3 BY THE ROUTE'S OWN SYNTAX
 *   TREE · G4 WHAT THE VIEWER READS — LINEDRILL-01c, 2026-12-22
 *
 * Made-up everything: the users, their books and their names, the chart's codes and names, the entries and their
 * descriptions, the days and the cents.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
Object.assign(globalThis, { React }); // the views' JSX reads React as a global under tsx (monthCards01.test.ts's way)
import { code, functionBody } from '../sourceText';
import { signCookie, verifyCookie } from '../cookie-auth';
import * as statements from '../books/statements';
import * as statementsRead from '../books/statementsRead';
import { readRowSpanLines } from '../books/statementsRead';
import * as bankTie from '../books/bankTie';
import { functionalMoneyWords } from '../books/functionalCurrency';
import * as ledger from '../operations/ledger';
import { BOOK_WORDS, LEDGER_LOADING_WORDS, ONE_TIME_WORDS, PLANNED_WORD, type BookWord, type LedgerCoa, type LedgerPlanRow, type LedgerSheetRow } from '../operations/ledger';
import * as homeStatements from '../home/homeStatements';
import {
  lineEntriesOf, lineTieWords, llcProfitAndLossOf, yourProfitAndLossOf,
  type BookRef, type PnlRow, type ProfitAndLoss, type SpanStatementsRead, type StatementEntriesRead,
} from '../home/homeStatements';
import { STATEMENT_HEADS, statementFailedWords } from '../home/statementCard';
import type { CompareRead } from '../home/compareCards';
import type { HomeSpan } from '../home/homeDates';
import { dayWords } from '../experienceWords';
import { lapsedLine, type LapsedEntitlement } from '../lapse';
import { readStatementEntries, readStatements, statementEntriesAnswerOf, statementsAnswerOf } from '@/components/home/statementReads';
import { ProfitAndLossCard, READING, REFUSED, type CardState } from '@/components/home/HomeStatementCard';
import { LineEntries, LineEntriesView, lineEntriesStateOf, type LineEntriesState } from '@/components/home/LineEntries';
import { SIGNED_OUT_WORDS, type Read } from '@/components/workbench/operations/week/weekReads';

const ROUTE = 'src/app/api/statement/entries/route.ts';
const STATEMENT_ROUTE = 'src/app/api/statement/route.ts';
const READ_FILE = 'src/lib/books/statementsRead.ts';
const VIEW = 'src/components/home/LineEntries.tsx';
const CARDS = 'src/components/home/HomeStatementCard.tsx';
const MIDDLEWARE = 'src/middleware.ts';
const GLOBALS = 'src/app/globals.css';
const count = (text: string, piece: string): number => text.split(piece).length - 1;
process.env.JWT_SECRET = 'lineDrill01 made-up key'; // the cookie's key for this run, made up — set outright, never defaulted

// ── Made-up users, books, chart rows and entries ─────────────────────────────

/** The span a line was read over: across a year's end, so the closing entry falls inside it. */
const SPAN = { from: '2034-12-04', through: '2035-01-17' } as const;
const DAY_BEFORE = '2034-12-03';
const DAY_AFTER = '2035-01-18';

interface User { readonly id: string; readonly email: string }
interface Book { readonly id: string; readonly userId: string; readonly name: string; readonly entity_type: string }
interface Coa { readonly id: string; readonly userId: string; readonly entity_id: string; readonly code: string; readonly name: string; readonly account_type: string; readonly balance_type: string }
/** A line: its own id (ledger_entries.id, the lines' fourth key — LINEDRILL-01b, 2026-12-22), its account, its side, its cents. */
interface Posting { readonly id: string; readonly account: Coa; readonly side: 'D' | 'C'; readonly cents: number }
interface Entry {
  readonly id: string;
  readonly userId: string;
  /** The ENTRY's book. */
  readonly book: string;
  readonly day: string;
  /** journal_entries.created_at — the lines' second key. */
  readonly createdAt: string;
  readonly description: string;
  readonly source: string;
  readonly postings: readonly Posting[];
  readonly reversal: boolean;
  readonly reversedBy: string | null;
}

const LARK: User = { id: 'user-lark', email: 'lark@made-up' };
const WREN: User = { id: 'user-wren', email: 'wren@made-up' };
const USERS: readonly User[] = [LARK, WREN];

/** A user's standing with the Books plan, as the Books tab's gate reads it (LINEDRILL-01c, 2026-12-22): held; never held; or
 *  lapsed — its made-up lapse, in src/lib/lapse.ts's own shape. */
type Plan = { readonly kind: 'held' } | { readonly kind: 'never' } | { readonly kind: 'lapsed'; readonly lapsed: LapsedEntitlement };
const HELD: Plan = { kind: 'held' };
const NEVER: Plan = { kind: 'never' };
/** Two made-up lapses: the plan canceled, and Everything ended on a failed payment. */
const CANCELED: Plan = { kind: 'lapsed', lapsed: { key: 'tab:books', endedAt: '2034-11-28T16:00:00.000Z', reason: 'canceled' } };
const PAYMENT_FAILED: Plan = { kind: 'lapsed', lapsed: { key: 'bundle:all', endedAt: '2034-10-09T03:00:00.000Z', reason: 'payment_failed' } };
/** Who holds the plan in this world: the caller does; the other user never did. Every user is listed — none guessed. */
const PLANS: ReadonlyMap<string, Plan> = new Map<string, Plan>([[LARK.id, HELD], [WREN.id, NEVER]]);

/** The caller's Business book and Personal book, and another user's Business book. */
const QUILL: Book = { id: 'book-quill', userId: LARK.id, name: 'Quill works', entity_type: 'sole_prop' };
const FERN: Book = { id: 'book-fern', userId: LARK.id, name: 'Fern home', entity_type: 'personal' };
const YARD: Book = { id: 'book-yard', userId: WREN.id, name: 'Yard of wrens', entity_type: 'sole_prop' };
const BOOKS: readonly Book[] = [YARD, QUILL, FERN];

const chartRow = (id: string, book: Book, saved: string, name: string, type: string, normal: string): Coa =>
  ({ id, userId: book.userId, entity_id: book.id, code: saved, name, account_type: type, balance_type: normal });
const Q_CHECK = chartRow('coa-q-check', QUILL, '1083', 'Quill checking', 'asset', 'D');
const Q_CARD = chartRow('coa-q-card', QUILL, '2091', 'Quill card', 'liability', 'C');
const Q_CAPITAL = chartRow('coa-q-capital', QUILL, '3044', 'Quill capital', 'equity', 'C');
/** A row of a type statements.ts reads as none of the five. */
const Q_HOLD = chartRow('coa-q-hold', QUILL, '1997', 'Quill holding', 'suspense', 'D');
const Q_SALES = chartRow('coa-q-sales', QUILL, '4137', 'Kiln commissions', 'revenue', 'C');
/** Its type stored with a capital and spaces — read trimmed and lower-cased, as statements.ts reads every type: revenue. */
const Q_VISITS = chartRow('coa-q-visits', QUILL, '4226', 'Studio visits', ' Revenue ', 'C');
const Q_FAIR = chartRow('coa-q-fair', QUILL, '4918', 'Fair takings', 'revenue', 'C');
const Q_RENT = chartRow('coa-q-rent', QUILL, '6047', 'Kiln rent', 'expense', 'D');
const Q_TOOLS = chartRow('coa-q-tools', QUILL, '7063', 'Kiln tools', 'expense', 'D');
const F_CHECK = chartRow('coa-f-check', FERN, '1083', 'Fern checking', 'asset', 'D');
/** The same codes as Quill's revenue and rent rows, in another book of the caller's. */
const F_SALES = chartRow('coa-f-sales', FERN, '4137', 'Chair sales', 'revenue', 'C');
const F_RENT = chartRow('coa-f-rent', FERN, '6047', 'Cottage rent', 'expense', 'D');
const Y_FARES = chartRow('coa-y-fares', YARD, '4137', 'Yard fares', 'revenue', 'C');
/** Another user's row on the caller's book and code. */
const STRAY_RENT: Coa = { ...Q_RENT, id: 'coa-stray-rent', userId: WREN.id, name: 'Stray rent' };
/** Another user's row on the caller's book, of a code the caller holds no row of. */
const STRAY_CODE: Coa = { ...Q_TOOLS, id: 'coa-stray-code', userId: WREN.id, code: '6981', name: 'Wren storage' };
/** Listed so that a read which drops the caller, or the book, finds another's row first. */
const CHART: readonly Coa[] = [STRAY_RENT, STRAY_CODE, Y_FARES, F_SALES, F_RENT, F_CHECK, Q_CHECK, Q_CARD, Q_CAPITAL, Q_HOLD, Q_SALES, Q_VISITS, Q_FAIR, Q_RENT, Q_TOOLS];

// Each line is written with its own id, the first argument (LINEDRILL-01b, 2026-12-22).
const debit = (id: string, on: Coa, cents: number): Posting => ({ id, account: on, side: 'D', cents });
const credit = (id: string, on: Coa, cents: number): Posting => ({ id, account: on, side: 'C', cents });
/** A live entry, made by hand: neither a reversal nor reversed. */
const live = (id: string, user: User, book: Book, day: string, createdAt: string, description: string, source: string, postings: readonly Posting[]): Entry =>
  ({ id, userId: user.id, book: book.id, day, createdAt, description, source, postings, reversal: false, reversedBy: null });

/** The ledger, listed out of the lines' order — the read orders them. */
const LEDGER: readonly Entry[] = [
  // IN, on Kiln rent: a card charge on the span's first day; a move to Kiln tools and a top-up by hand on one day — the move
  // made first, its id after; Fern home's entry with a line on Quill's own account, on the span's last day.
  live('e-rent-cross', LARK, FERN, SPAN.through, '2035-01-17T10:00:00.000Z', 'Fern paid the kiln rent', 'manual', [debit('l-rent-cross-1', Q_RENT, 3_000), credit('l-rent-cross-2', F_CHECK, 3_000)]),
  live('e-rent-hand', LARK, QUILL, '2034-12-20', '2034-12-20T16:00:00.000Z', 'Rent top-up by hand', 'manual', [debit('l-rent-hand-1', Q_RENT, 1_250), credit('l-rent-hand-2', Q_CHECK, 1_250)]),
  live('e-rent-move', LARK, QUILL, '2034-12-20', '2034-12-20T08:00:00.000Z', 'Tool shelf moved off rent', 'reclass', [debit('l-rent-move-1', Q_TOOLS, 5_000), credit('l-rent-move-2', Q_RENT, 5_000)]),
  live('e-rent-charge', LARK, QUILL, SPAN.from, '2034-12-04T09:00:00.000Z', 'Kiln rent, December', 'plaid_txn', [debit('l-rent-charge-1', Q_RENT, 80_000), credit('l-rent-charge-2', Q_CARD, 80_000)]),
  // IN, on Kiln commissions: two gallery payments made at one instant (by id, then), a move from Fair takings, a refund by hand.
  live('e-sale-west', LARK, QUILL, '2034-12-09', '2034-12-09T12:00:00.000Z', 'Commission, west gallery', 'plaid_txn', [debit('l-sale-west-1', Q_CHECK, 25_000), credit('l-sale-west-2', Q_SALES, 25_000)]),
  live('e-sale-east', LARK, QUILL, '2034-12-09', '2034-12-09T12:00:00.000Z', 'Commission, east gallery', 'plaid_txn', [debit('l-sale-east-1', Q_CHECK, 40_000), credit('l-sale-east-2', Q_SALES, 40_000)]),
  live('e-sale-move', LARK, QUILL, '2034-12-22', '2034-12-22T09:30:00.000Z', 'Fair takings moved to commissions', 'reclass', [debit('l-sale-move-1', Q_FAIR, 7_500), credit('l-sale-move-2', Q_SALES, 7_500)]),
  live('e-sale-refund', LARK, QUILL, '2035-01-06', '2035-01-06T14:00:00.000Z', 'Commission refunded by hand', 'manual', [debit('l-sale-refund-1', Q_SALES, 2_000), credit('l-sale-refund-2', Q_CHECK, 2_000)]),
  live('e-visit', LARK, QUILL, '2034-12-18', '2034-12-18T10:00:00.000Z', 'Studio visit fee', 'plaid_txn', [debit('l-visit-1', Q_CHECK, 3_000), credit('l-visit-2', Q_VISITS, 3_000)]),
  // OUT of both: a reversed entry and its reversal, the closing entry, the day before the span, the day after it.
  { ...live('e-netted', LARK, QUILL, '2034-12-12', '2034-12-12T10:00:00.000Z', 'Stall rent netted from takings', 'manual', [debit('l-netted-1', Q_RENT, 9_000), credit('l-netted-2', Q_SALES, 9_000)]), reversedBy: 'e-netted-back' },
  { ...live('e-netted-back', LARK, QUILL, '2034-12-13', '2034-12-13T10:00:00.000Z', 'Reversal: stall rent netted from takings', 'reversal', [debit('l-netted-back-1', Q_SALES, 9_000), credit('l-netted-back-2', Q_RENT, 9_000)]), reversal: true },
  live('e-close', LARK, QUILL, '2034-12-31', '2034-12-31T23:00:00.000Z', 'Closing the year', 'year_end_close', [debit('l-close-1', Q_SALES, 70_000), credit('l-close-2', Q_RENT, 60_000), credit('l-close-3', Q_CAPITAL, 10_000)]),
  live('e-before', LARK, QUILL, DAY_BEFORE, '2034-12-03T10:00:00.000Z', 'Stall rent netted, the day before', 'manual', [debit('l-before-1', Q_RENT, 7_700), credit('l-before-2', Q_SALES, 7_700)]),
  live('e-after', LARK, QUILL, DAY_AFTER, '2035-01-18T10:00:00.000Z', 'Stall rent netted, the day after', 'manual', [debit('l-after-1', Q_RENT, 6_600), credit('l-after-2', Q_SALES, 6_600)]),
  // OUT of both: another account's lines, another book's same codes, another user's lines on the caller's rows and on their own.
  live('e-tools', LARK, QUILL, '2034-12-15', '2034-12-15T10:00:00.000Z', 'Glaze brushes', 'plaid_txn', [debit('l-tools-1', Q_TOOLS, 2_500), credit('l-tools-2', Q_CARD, 2_500)]),
  live('e-fair', LARK, QUILL, '2034-12-14', '2034-12-14T10:00:00.000Z', 'Fair takings', 'plaid_txn', [debit('l-fair-1', Q_CHECK, 11_000), credit('l-fair-2', Q_FAIR, 11_000)]),
  live('e-fern-rent', LARK, FERN, '2034-12-05', '2034-12-05T10:00:00.000Z', 'Cottage rent, December', 'plaid_txn', [debit('l-fern-rent-1', F_RENT, 120_000), credit('l-fern-rent-2', F_CHECK, 120_000)]),
  live('e-fern-sale', LARK, FERN, '2034-12-10', '2034-12-10T10:00:00.000Z', 'Sold a chair', 'plaid_txn', [debit('l-fern-sale-1', F_CHECK, 15_000), credit('l-fern-sale-2', F_SALES, 15_000)]),
  live('e-wren', WREN, YARD, '2034-12-08', '2034-12-08T10:00:00.000Z', 'Another user on the kiln rows', 'manual', [debit('l-wren-1', Q_RENT, 4_400), credit('l-wren-2', Q_SALES, 4_400)]),
  live('e-stray', WREN, YARD, '2034-12-16', '2034-12-16T10:00:00.000Z', 'Another user on their own row', 'manual', [debit('l-stray-1', STRAY_RENT, 3_300), credit('l-stray-2', Y_FARES, 3_300)]),
];

/** The lines the drill of Kiln rent and of Kiln commissions answers over the span: by day, then created_at, then id, then the line's own id (LINEDRILL-01b, 2026-12-22); each signed by its row's type. */
const answerEntry = (id: string, day: string, description: string, cents: number) => ({ id, day, description, cents });
const RENT_ANSWER = {
  book: QUILL.id, code: '6047', name: 'Kiln rent', type: 'expense', from: SPAN.from, through: SPAN.through, cents: 79_250,
  entries: [
    answerEntry('e-rent-charge', SPAN.from, 'Kiln rent, December', 80_000),
    answerEntry('e-rent-move', '2034-12-20', 'Tool shelf moved off rent', -5_000), // a credit on a cost lowers it
    answerEntry('e-rent-hand', '2034-12-20', 'Rent top-up by hand', 1_250),
    answerEntry('e-rent-cross', SPAN.through, 'Fern paid the kiln rent', 3_000),
  ],
};
const SALES_ANSWER = {
  book: QUILL.id, code: '4137', name: 'Kiln commissions', type: 'revenue', from: SPAN.from, through: SPAN.through, cents: 70_500,
  entries: [
    answerEntry('e-sale-east', '2034-12-09', 'Commission, east gallery', 40_000),
    answerEntry('e-sale-west', '2034-12-09', 'Commission, west gallery', 25_000),
    answerEntry('e-sale-move', '2034-12-22', 'Fair takings moved to commissions', 7_500),
    answerEntry('e-sale-refund', '2035-01-06', 'Commission refunded by hand', -2_000), // a debit on revenue lowers it
  ],
};
/** What was asked for those two. */
const RENT_ASKED = { book: QUILL.id, code: '6047', from: SPAN.from, through: SPAN.through } as const;
const SALES_ASKED = { book: QUILL.id, code: '4137', from: SPAN.from, through: SPAN.through } as const;

// ── The routes, run over stand-ins (statements02.test.ts S1's way) ───────────

interface Where { readonly sql: string; readonly values: readonly unknown[] }
/** What a read asked, clause by clause: whose entries, which account's book or which one row, which days. */
interface Asked {
  readonly clauses: readonly string[];
  readonly userId: unknown;
  readonly ownBooks: readonly unknown[] | null;
  readonly rowId: unknown;
  readonly from: unknown;
  readonly through: unknown;
  readonly keepEntry: (e: Entry) => boolean;
  readonly keepLine: (p: Posting) => boolean;
}

/** A WHERE's clauses: split on AND where no parenthesis is open. */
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

/** The WHERE a read handed over, as a rule over the made-up ledger: each clause by its own text, each ? the next value. A clause this stand-in does not know is a failure — nothing kept or dropped by a guess. */
function askedOf(where: Where): Asked {
  let taken = 0;
  const take = (): unknown => {
    assert.ok(taken < where.values.length, 'a value stands for every ?');
    taken += 1;
    return where.values[taken - 1];
  };
  let userId: unknown = null;
  let ownBooks: unknown[] | null = null;
  let rowId: unknown = null;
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
    if (clause === 'le.account_id = ?::uuid') { const id = take(); rowId = id; lineRules.push((p) => p.account.id === id); continue; }
    if (clause === 'je.date >= ?::date') { const day = String(take()); from = day; entryRules.push((e) => e.day >= day); continue; }
    if (clause === 'je.date <= ?::date') { const day = String(take()); through = day; entryRules.push((e) => e.day <= day); continue; }
    if (clause === "je.source_type <> 'year_end_close'") { entryRules.push((e) => e.source !== 'year_end_close'); continue; }
    assert.fail(`the stand-in knows no clause ${JSON.stringify(clause)}`);
  }
  assert.equal(taken, where.values.length, 'every value was asked for by a ?');
  return { clauses, userId, ownBooks, rowId, from, through, keepEntry: (e) => entryRules.every((rule) => rule(e)), keepLine: (p) => lineRules.every((rule) => rule(p)) };
}

/** The one row's lines' query text, whitespace closed up, its WHERE a ?; its ORDER BY ends with the line's own id (LINEDRILL-01b, 2026-12-22). */
const LINES_TEXT = "SELECT je.id, to_char(je.date, 'YYYY-MM-DD') AS day, je.description, le.entry_type AS side, le.amount::text AS amount FROM ledger_entries le JOIN journal_entries je ON le.journal_entry_id = je.id WHERE ? ORDER BY je.date ASC, je.created_at ASC, je.id ASC, le.id ASC";
/** The one row's lines' clauses: the standing filters, the row asked for, the span, the closing entry out. */
const LINE_CLAUSES = ['je."userId" = ?', 'je.is_reversal = false', 'je.reversed_by_entry_id IS NULL', 'le.account_id = ?::uuid', 'je.date >= ?::date', 'je.date <= ?::date', "je.source_type <> 'year_end_close'"];
const squash = (text: string): string => text.replace(/\s+/g, ' ').trim();
/** A line the stand-in keeps, with its entry (LINEDRILL-01b, 2026-12-22). */
interface Kept { readonly e: Entry; readonly p: Posting }
/** The lines' order as LINES_TEXT names it: the entry's day, then its created_at, then its id, then the line's own id (LINEDRILL-01b, 2026-12-22). */
const byDayCreatedIdLine = (a: Kept, b: Kept): number =>
  (a.e.day < b.e.day ? -1 : a.e.day > b.e.day ? 1 : a.e.createdAt < b.e.createdAt ? -1 : a.e.createdAt > b.e.createdAt ? 1 : a.e.id < b.e.id ? -1 : a.e.id > b.e.id ? 1
    : a.p.id < b.p.id ? -1 : a.p.id > b.p.id ? 1 : 0);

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
  readonly asked: { readonly call: string; readonly where: unknown }[];
  /** The user every record handed back belongs to. */
  readonly owners: string[];
  /** Each fault the route answered through failClosedResponse. */
  readonly faults: unknown[];
  /** Each user's standing with the Books plan (LINEDRILL-01c, 2026-12-22). */
  readonly plans: ReadonlyMap<string, Plan>;
  /** Each answer the Books tab's gate gave, in order: null, or its 403 (LINEDRILL-01c, 2026-12-22). */
  readonly gated: (Answer | null)[];
}
// LINEDRILL-01c, 2026-12-22: each world holds its plans — this world's own (PLANS), or the caller's standing changed (lockedWorldOf).
const worldOf = (cookie: string | null, ledgerOf: readonly Entry[]): World => ({ cookie, ledger: ledgerOf, lost: null, calls: [], asked: [], owners: [], faults: [], plans: PLANS, gated: [] });
const lostWorldOf = (cookie: string, lost: Error): World => ({ cookie, ledger: LEDGER, lost, calls: [], asked: [], owners: [], faults: [], plans: PLANS, gated: [] });
/** This world, but the caller does not hold the plan: never held, or lapsed (LINEDRILL-01c, 2026-12-22). */
const lockedWorldOf = (cookie: string | null, standing: Plan): World =>
  ({ cookie, ledger: LEDGER, lost: null, calls: [], asked: [], owners: [], faults: [], plans: new Map<string, Plan>([...PLANS, [LARK.id, standing]]), gated: [] });

const byNameThenId = (a: { readonly name: string; readonly id: string }, b: { readonly name: string; readonly id: string }): number =>
  (a.name < b.name ? -1 : a.name > b.name ? 1 : a.id < b.id ? -1 : 1);
/** As the database reads a where: every key a column, every value that column's. */
const matches = (record: object, where: Readonly<Record<string, unknown>>): boolean =>
  Object.entries(where).every(([key, value]) => (record as Record<string, unknown>)[key] === value);
/** The columns a select asks for, of a record. */
const picked = (record: object, select: Readonly<Record<string, unknown>>): Record<string, unknown> =>
  Object.fromEntries(Object.keys(select).map((key) => [key, (record as Record<string, unknown>)[key]]));

/** A database that holds the made-up world — the entries route's queries, and those of /api/statement it is held to; no bank is linked in it. */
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
      findMany: async ({ where, select }: { readonly where: Readonly<Record<string, unknown>>; readonly select: Readonly<Record<string, unknown>> }) => {
        world.calls.push('entities.findMany');
        world.asked.push({ call: 'entities.findMany', where });
        const found = BOOKS.filter((book) => matches(book, where)).sort(byNameThenId);
        for (const book of found) world.owners.push(book.userId);
        return found.map((book) => picked(book, select));
      },
      findFirst: async ({ where, select }: { readonly where: Readonly<Record<string, unknown>>; readonly select: unknown }) => {
        world.calls.push('entities.findFirst');
        world.asked.push({ call: 'entities.findFirst', where });
        assert.deepEqual(select, { id: true }, 'the book: its id alone');
        const found = BOOKS.find((book) => matches(book, where));
        if (found === undefined) return null;
        world.owners.push(found.userId);
        return { id: found.id };
      },
    },
    chart_of_accounts: {
      findMany: async ({ where, select }: { readonly where: { readonly userId: string; readonly entity_id: { readonly in: readonly string[] } }; readonly select: Readonly<Record<string, unknown>> }) => {
        world.calls.push('chart_of_accounts.findMany');
        world.asked.push({ call: 'chart_of_accounts.findMany', where });
        const found = CHART.filter((row) => row.userId === where.userId && where.entity_id.in.includes(row.entity_id));
        for (const row of found) world.owners.push(row.userId);
        return found.map((row) => picked(row, select));
      },
      findFirst: async ({ where, select }: { readonly where: Readonly<Record<string, unknown>>; readonly select: unknown }) => {
        world.calls.push('chart_of_accounts.findFirst');
        world.asked.push({ call: 'chart_of_accounts.findFirst', where });
        assert.deepEqual(select, { id: true, code: true, name: true, account_type: true }, 'the row: its id, its code, its name and its type');
        const found = CHART.find((row) => matches(row, where));
        if (found === undefined) return null;
        world.owners.push(found.userId);
        return { id: found.id, code: found.code, name: found.name, account_type: found.account_type };
      },
    },
    plaid_items: {
      findMany: async ({ where }: { readonly where: Readonly<Record<string, unknown>> }) => {
        world.calls.push('plaid_items.findMany');
        world.asked.push({ call: 'plaid_items.findMany', where });
        return []; // no bank is linked in this world: no cash row, so no cash flow's lines are read
      },
    },
    $queryRaw: (strings: TemplateStringsArray, ...holes: unknown[]): Promise<unknown> => {
      const text = squash(strings.join('?'));
      const lines = text.includes('le.amount::text AS amount');
      const summed = text.includes('GROUP BY coa.id, coa.code, coa.name, coa.account_type');
      assert.ok(lines !== summed, `a query text this world knows: ${text}`);
      const call = lines ? '$queryRaw:lines' : '$queryRaw:rows';
      world.calls.push(call);
      assert.equal(holes.length, 1, 'the query text has one hole — its WHERE');
      if (lines) assert.equal(text, LINES_TEXT, 'the one row’s lines: each line’s entry id, day and description, its side and amount — by the entry’s day, then created_at, then id, then the line’s own id (LINEDRILL-01b, 2026-12-22); no chart join');
      const asked = askedOf(holes[0] as Where);
      world.asked.push({ call, where: asked });
      if (world.lost !== null) return Promise.reject(world.lost);
      const kept: { readonly e: Entry; readonly p: Posting }[] = [];
      for (const e of world.ledger) {
        if (!asked.keepEntry(e)) continue;
        for (const p of e.postings) {
          if (!asked.keepLine(p)) continue;
          world.owners.push(e.userId, p.account.userId);
          kept.push({ e, p });
        }
      }
      if (lines) {
        return Promise.resolve([...kept].sort(byDayCreatedIdLine).map(({ e, p }) => ({ id: e.id, day: e.day, description: e.description, side: p.side, amount: String(p.cents) })));
      }
      const sums = new Map<string, { readonly account: Coa; debits: number; credits: number }>();
      for (const { p } of kept) {
        const known = sums.get(p.account.id);
        const sum = known === undefined ? { account: p.account, debits: 0, credits: 0 } : known;
        sums.set(p.account.id, sum);
        if (p.side === 'D') sum.debits += p.cents;
        else sum.credits += p.cents;
      }
      const sorted = [...sums.values()].sort((a, b) => (a.account.code < b.account.code ? -1 : a.account.code > b.account.code ? 1 : byNameThenId(a.account, b.account)));
      return Promise.resolve(sorted.map((s) => ({ code: s.account.code, name: s.account.name, type: s.account.account_type, debits: String(s.debits), credits: String(s.credits) })));
    },
  };
}

interface Answer { readonly status: number; readonly body: Record<string, unknown> }
/** The entries route's eight imports, in the file's order: the gate's own helper, then the Books tab's gate (LINEDRILL-01c, 2026-12-22), the statements' one function, the books' read, the Time tab's span rule — no Plaid client, no fetch. */
const ENTRIES_IMPORTS = ['next/server', '@/lib/http/failClosedResponse', '@/lib/prisma', '@/lib/cookie-auth', '@/lib/auth-helpers', '@/lib/books/statements', '@/lib/books/statementsRead', '@/lib/operations/ledger'];
/** The Books tab's gate's 403 for a caller without the plan, as src/lib/auth-helpers.ts requireTabAccess answers it (:57–:67): its
 *  error, its key, its message — never held, or the lapse's own line (src/lib/lapse.ts lapsedLine) — and the lapse (LINEDRILL-01c, 2026-12-22). */
const lockedOf = (tabKey: string, lapsed: LapsedEntitlement | null): Answer => {
  const moduleName = tabKey.replace('tab:', '');
  const message = lapsed === null ? `This requires the ${moduleName} module — subscribe to unlock it.` : `${lapsedLine(lapsed)} Subscribe again to unlock the ${moduleName} module.`;
  return { status: 403, body: { error: 'Tab not unlocked', tab: tabKey, message, lapsed } };
};
/** The gate's 403 a caller of this standing is answered — never held, or lapsed. */
const lockedFor = (standing: Plan): Answer => {
  if (standing.kind === 'held') return assert.fail('a user who holds the plan is not locked');
  return lockedOf('tab:books', standing.kind === 'lapsed' ? standing.lapsed : null);
};
/** The real modules handed to a route run here — the statements route's among them. */
const REAL: Readonly<Record<string, unknown>> = {
  '@/lib/books/bankTie': bankTie, '@/lib/books/statements': statements, '@/lib/books/statementsRead': statementsRead,
  '@/lib/home/homeStatements': homeStatements, '@/lib/operations/ledger': ledger,
};
const compiled = new Map<string, string>();

/** A route's own code, compiled and run over stand-ins: the gate's helpers and the database stood in, the books' read and rules the real ones. */
function routeOf(file: string, world: World): { readonly GET: (request: unknown) => Promise<Answer> } {
  const prisma = prismaOf(world);
  const hand = (name: string): unknown => {
    if (file === ROUTE && !ENTRIES_IMPORTS.includes(name)) throw new Error(`lineDrill01: ${file} imports ${name} — not one of its ${ENTRIES_IMPORTS.length}`);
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
      // The Books tab's gate (LINEDRILL-01c, 2026-12-22): each ask recorded among the run's calls — its key and the id it was
      // asked with — then null for a user who holds the plan, else the gate's own 403; a user this world does not list, thrown.
      case '@/lib/auth-helpers': return {
        requireTabAccess: async (userId: string, tabKey: string): Promise<Answer | null> => {
          world.calls.push(`tab ${tabKey} for ${userId}`);
          const standing = world.plans.get(userId);
          if (standing === undefined) throw new Error(`lineDrill01: the gate was asked about ${userId}, whom this world does not list`);
          const answer = standing.kind === 'held' ? null : lockedOf(tabKey, standing.kind === 'lapsed' ? standing.lapsed : null);
          world.gated.push(answer);
          return answer;
        },
      };
      default:
        if (!(name in REAL)) throw new Error(`lineDrill01: ${file} imports ${name}, which this run does not hand in`);
        return REAL[name];
    }
  };
  let js = compiled.get(file);
  if (js === undefined) {
    js = ts.transpileModule(code(file), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
    compiled.set(file, js);
  }
  const exported: Record<string, unknown> = {};
  new Function('require', 'exports', js)(hand, exported);
  if (file === ROUTE) assert.deepEqual(Object.keys(exported).filter((key) => key !== '__esModule'), ['GET'], `${file} exports GET alone`);
  return exported as { GET: (request: unknown) => Promise<Answer> };
}

/** One request of a route: its query, read through request.nextUrl.searchParams. */
const ask = (world: World, query: Readonly<Record<string, string>>): Promise<Answer> =>
  routeOf(ROUTE, world).GET({ nextUrl: { searchParams: new URLSearchParams(query) } });
const askStatement = (world: World, query: Readonly<Record<string, string>>): Promise<Answer> =>
  routeOf(STATEMENT_ROUTE, world).GET({ nextUrl: { searchParams: new URLSearchParams(query) } });

/** The Books tab's gate as the stand-in records its ask: its key, and the caller's id (LINEDRILL-01c, 2026-12-22). */
const BOOKS_GATE = `tab tab:books for ${LARK.id}`;

/** The entries route's reads in one run: the users row, the book by its id AND the caller's, the row by the caller's id AND the book AND the code, its lines by the caller's id and the row — every record the caller's; the Books tab's gate asked third, once, after the user and before the book (G2, LINEDRILL-01c, 2026-12-22). */
function allByTheCaller(world: World, book: Book, row: Coa): void {
  const read: string[] = [];
  for (const { call, where } of world.asked) {
    if (call === 'users.findFirst') assert.deepEqual(where, { email: LARK.email }, 'the users row, by the verified email'); // LOOKUP-EXACT-01 (2026-12-24): re-pointed — the user is found by equality on its address (a case-insensitive equals on it until then)
    else if (call === 'entities.findFirst') assert.deepEqual(where, { id: book.id, userId: LARK.id }, 'the book, by its id AND the caller’s');
    else if (call === 'chart_of_accounts.findFirst') assert.deepEqual(where, { userId: LARK.id, entity_id: book.id, code: row.code }, 'the row, by the caller’s id AND the book AND the code as saved');
    else if (call === '$queryRaw:lines') {
      const asked = where as Asked;
      assert.deepEqual(asked.clauses, LINE_CLAUSES);
      assert.equal(asked.userId, LARK.id, 'the lines, by the caller’s id');
      assert.equal(asked.rowId, row.id, 'on the row read under the gate');
      assert.deepEqual([asked.from, asked.through], [SPAN.from, SPAN.through], 'over the span asked');
    } else assert.fail(`a read the entries route does not make: ${call}`);
    read.push(call);
  }
  assert.deepEqual(read, ['users.findFirst', 'entities.findFirst', 'chart_of_accounts.findFirst', '$queryRaw:lines']);
  // G2 (LINEDRILL-01c, 2026-12-22): the plan holder's run — the gate third, after the user, before the book; it answered null.
  assert.deepEqual(world.calls, ['cookie', read[0], BOOKS_GATE, ...read.slice(1)], 'the cookie first; the Books tab’s gate third');
  assert.deepEqual(world.gated, [null], 'the gate asked once, and the caller holds the plan');
  assert.deepEqual([...new Set(world.owners)], [LARK.id], 'every record read is the caller’s');
  assert.deepEqual(world.faults, []);
}

type AnswerLine = { readonly code: string; readonly name: string; readonly cents: number };
type AnswerBook = { readonly id: string; readonly name: string; readonly revenue: readonly AnswerLine[]; readonly expenses: readonly AnswerLine[] };
/** An account's figure in /api/statement's own answer. */
function figureOf(answer: Answer, book: Book, side: 'revenue' | 'expenses', saved: string): number {
  const found = (answer.body.books as readonly AnswerBook[]).find((b) => b.id === book.id);
  if (found === undefined) return assert.fail(`the statement holds ${book.name}`);
  const line = found[side].find((l) => l.code === saved);
  if (line === undefined) return assert.fail(`${book.name} holds a ${side} line ${saved}`);
  return line.cents;
}
const idsOf = (answer: Answer): string[] => (answer.body.entries as readonly { readonly id: string }[]).map((entry) => entry.id);

// ── The leaf's world: four books' span lines and a Time tab ──────────────────

const QUILL_REF: BookRef = { id: QUILL.id, name: QUILL.name, type: 'sole_prop' };
const FERN_REF: BookRef = { id: FERN.id, name: FERN.name, type: 'personal' };
/** A second Personal book: its groceries saved under the lettered form of the same code. */
const MOSS_REF: BookRef = { id: 'book-moss', name: 'Moss cabin', type: 'personal' };
const KITE_REF: BookRef = { id: 'book-kite', name: 'Kite desk', type: 'trading' };
const LEAF_BOOKS: readonly BookRef[] = [QUILL_REF, FERN_REF, MOSS_REF, KITE_REF];
/** The Dates bar the Time tab is read over. */
const BAR: HomeSpan = { from: SPAN.from, to: SPAN.through };

const spanLine = (saved: string, name: string, cents: number) => ({ code: saved, name, cents });
const spanBook = (ref: BookRef, revenue: readonly ReturnType<typeof spanLine>[], expenses: readonly ReturnType<typeof spanLine>[]) =>
  ({ id: ref.id, name: ref.name, type: ref.type, revenue, expenses, equity: [], unclassified: [] });
const LEAF_READ: SpanStatementsRead = {
  from: SPAN.from,
  through: SPAN.through,
  books: [
    spanBook(QUILL_REF, [spanLine('4137', 'Kiln commissions', 70_500)], [spanLine('6047', 'Kiln rent', 79_250), spanLine('7063', 'Kiln tools', 7_500)]),
    spanBook(FERN_REF, [], [spanLine('6047', 'Pantry stock', 9_000)]),
    spanBook(MOSS_REF, [], [spanLine('P-6047', 'Pantry stock', 3_500)]),
    spanBook(KITE_REF, [spanLine('4029', 'Kite gains', 30_000)], [spanLine('5071', 'Kite costs', 1_200)]),
  ],
  cash_flows: [],
};

const AT = '2034-12-06T09:00:00.000Z';
const coa = (account: string, name: string): LedgerCoa => ({ account, name });
/** A plan line of the Time sheet with no record, in the book given, its budget the cents given (statements02.test.ts's plan). */
const plan = (name: string, on: LedgerCoa, cents: number, book: BookWord): LedgerPlanRow => ({
  id: null, key: `routine_line:${name}:${AT}`, address: { kind: 'routine_line', id: name, instant: AT }, match: null,
  day: '2034-12-06', time: '09:00', place: null, book, location: null, segments: null, coa: on,
  vendor: null, instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: name, rating: null, note: null, plannedItems: null, itemsAt: null, notes: null, what: null,
  cents, outcome: null, actualCents: null, varianceCents: null, plannedMinutes: null, loggedMinutes: null,
  endDay: '2034-12-06', recurring: ONE_TIME_WORDS, frequency: null, covers: null, allDay: false, went: PLANNED_WORD,
});
/** The Time tab: Fair takings and Climbing wall planned — the books hold no line of either — and Kiln rent planned and held. */
const LEAF_TIME: readonly LedgerSheetRow[] = [
  plan('fair-plan', coa('B-4918', 'Fair takings'), 5_000, BOOK_WORDS.sole_prop),
  plan('rent-plan', coa('B-6047', 'Kiln rent'), 75_000, BOOK_WORDS.sole_prop),
  plan('gym-plan', coa('P-8052', 'Climbing wall'), 4_000, BOOK_WORDS.personal),
];
const timeOver = (sheet: readonly LedgerSheetRow[]): CompareRead => ({ from: BAR.from, to: BAR.to, sheet });
const llcOf = (read: SpanStatementsRead | null): ProfitAndLoss => llcProfitAndLossOf({ book: QUILL_REF, books: LEAF_BOOKS, time: timeOver(LEAF_TIME), span: BAR, read });
const yoursOf = (read: SpanStatementsRead | null): ProfitAndLoss => yourProfitAndLossOf({ books: LEAF_BOOKS, time: timeOver(LEAF_TIME), span: BAR, read });

/** Every row of a P&L: its lines and totals, and the accounts each opens into. */
const rowsIn = (pnl: ProfitAndLoss): PnlRow[] => pnl.items.flatMap((item) => (item.kind === 'label' ? [] : [item.row, ...item.row.opens]));
function rowNamed(pnl: ProfitAndLoss, name: string): PnlRow {
  const found = rowsIn(pnl).filter((row) => row.name === name);
  assert.equal(found.length, 1, `one row ${name}`);
  return found[0];
}

/** The entries behind Pantry stock in each of its two books, as the reader hands them back — Fern home's two on one day in its read's order. */
const FERN_ENTRIES: StatementEntriesRead = {
  book: FERN_REF.id, code: '6047', name: 'Pantry stock', type: 'expense', from: SPAN.from, through: SPAN.through, cents: 9_000,
  entries: [
    { id: 'e-f-basket', day: '2034-12-06', description: 'Market basket', cents: 2_500 },
    { id: 'e-f-greens', day: '2034-12-06', description: 'Eggs and greens', cents: 1_500 },
    { id: 'e-f-bakery', day: '2035-01-09', description: 'Bakery run', cents: 5_000 },
  ],
};
const MOSS_ENTRIES: StatementEntriesRead = {
  book: MOSS_REF.id, code: 'P-6047', name: 'Pantry stock', type: 'expense', from: SPAN.from, through: SPAN.through, cents: 3_500,
  entries: [
    { id: 'e-m-pantry', day: '2034-12-06', description: 'Cabin pantry', cents: 2_000 },
    { id: 'e-m-snow', day: '2034-12-28', description: 'Snow-day stock', cents: 1_500 },
  ],
};

// ── Drawing ──────────────────────────────────────────────────────────────────

const unescape = (html: string): string => html.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const cardHtml = (state: CardState<ProfitAndLoss>): string => unescape(renderToStaticMarkup(createElement(ProfitAndLossCard, { state })));
const viewHtml = (state: LineEntriesState, inner: boolean): string => unescape(renderToStaticMarkup(createElement(LineEntriesView, { state, inner, months: 0 }))); // DASH-04 (2026-12-27): re-pointed — the view is told how many months its statement holds, none here; it was handed state and inner alone until then
const READING_HTML = `<div class="${READING}" data-line-entries="reading">${LEDGER_LOADING_WORDS}</div>`;
/** One entry's row as the view must draw it: the card's own row and columns; the day and the description in the name cell, set in, the day at regular weight (LINEDRILL-01b, 2026-12-22); nothing under Budget; the amount under Actual; nothing under vs Budget. */
const entryRowHtml = (day: string, description: string, amount: string, inner: boolean): string =>
  '<div class="ts-live-ledger__row" style="grid-template-columns:minmax(0, 1fr) 96px 96px 96px" data-line-entry="true">'
  + `<p class="ts-live-ledger__type ${inner ? 'pl-8' : 'pl-4'}" data-entry-cell="name"><span class="mr-2 font-mono text-[11px] font-normal text-fs-ink-muted">${dayWords(day)}</span><span class="text-[13px] font-normal">${description}</span></p>`
  + '<p class="ts-live-ledger__amount ts-live-ledger__amount--budget" data-entry-cell="budget"></p>'
  + `<p class="ts-live-ledger__amount ts-live-ledger__amount--actual" aria-label="${STATEMENT_HEADS.actual} ${amount}" data-entry-cell="actual"><span class="font-medium">${amount}</span></p>`
  + '<p class="ts-live-ledger__amount" data-entry-cell="versus"></p></div>';
const classesDrawn = (html: string): Set<string> => new Set([...html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/).filter((c) => c !== '')));

/** Every React element of a tree, its children walked. */
type El = React.ReactElement<Record<string, unknown>>;
const elementsIn = (node: React.ReactNode): El[] => {
  if (Array.isArray(node)) return node.flatMap((kid: React.ReactNode) => elementsIn(kid));
  if (!React.isValidElement(node)) return [];
  const el = node as El;
  return [el, ...elementsIn(el.props.children as React.ReactNode)];
};
const dispatcherHolder = (): { current: unknown } =>
  (React as unknown as { __SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED: { ReactCurrentDispatcher: { current: unknown } } }).__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;
/** A P&L line as the card hands it over: the one element of the card's tree drawing the row of that name. */
function lineIn(pnl: ProfitAndLoss, name: string): El {
  const found = elementsIn(ProfitAndLossCard({ state: { kind: 'ok', value: pnl } })).filter((el) => typeof el.type === 'function' && (el.props.row as PnlRow | undefined)?.name === name);
  assert.equal(found.length, 1, `one line ${name}`);
  return found[0];
}
/** A line driven: drawn under a dispatcher that keeps its one state, its name pressed as a click presses it — what it draws beneath itself read. */
function drive(el: El) {
  const Line = el.type as (props: Record<string, unknown>) => React.ReactNode;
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
    const holder = dispatcherHolder();
    const before = holder.current;
    holder.current = dispatcher;
    let drawn: React.ReactNode;
    try { drawn = Line(el.props); } finally { holder.current = before; }
    assert.equal(states, 1, 'one state: whether the line is open');
    const els = elementsIn(drawn);
    const names = els.filter((e) => typeof e.type === 'function' && 'onToggle' in e.props);
    assert.equal(names.length, 1, 'one name');
    return {
      name: unescape(renderToStaticMarkup(createElement(names[0].type as React.FC<Record<string, unknown>>, names[0].props))),
      press: names[0].props.onToggle as () => void,
      accounts: els.filter((e) => e.type === Line && e.props.inner === true),
      entries: els.filter((e) => e.type === LineEntries),
    };
  };
  return { render };
}
/** A component run as React runs it, as far as LineEntries needs: its states kept in call order; after each draw, every effect whose deps changed runs, its last cleanup first (truthoff01.test.ts's way). */
function mounted<P>(component: (props: P) => React.ReactNode) {
  const states: unknown[] = [];
  const effects: { deps: readonly unknown[] | undefined; cleanup: unknown; run: (() => unknown) | null }[] = [];
  let first = true;
  const draw = (props: P): React.ReactNode => {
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
    try { tree = component(props); } finally { holder.current = before; }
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
/** A stand-in route's answer, as fetch hands it back. */
const jsonAnswer = (body: unknown): Response => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

// ── R1 · THE ROUTE, RUN ──────────────────────────────────────────────────────

// LINEDRILL-01b, 2026-12-22: the name says the lines' fourth key, the line's own id, and R1 runs one entry with two lines on one row.
test('R1 THE ROUTE, RUN — one account over a span: a card charge, a reclass and an entry made by hand in (another book’s entry on the account in too, the span’s first and last days in); a reversed entry and its reversal, the closing entry, the day before the span, the day after it, another account’s lines, another book’s same code and another user’s lines out; by day, then created_at, then id, then the line’s own id — one entry’s two lines on one row by their own ids, both under the entry’s id; each entry signed by its row’s type; `cents` that account’s figure in /api/statement’s own answer over the same span — for an expense row and a revenue row', async () => {
  const cookie = signCookie(LARK.email);
  const statement = await askStatement(worldOf(cookie, LEDGER), SPAN);
  assert.equal(statement.status, 200, JSON.stringify(statement.body));

  // THE EXPENSE ROW: Kiln rent.
  const rentWorld = worldOf(cookie, LEDGER);
  const rent = await ask(rentWorld, { ...RENT_ASKED });
  assert.deepEqual(rent, { status: 200, body: RENT_ANSWER });
  assert.equal(rent.body.cents, figureOf(statement, QUILL, 'expenses', '6047'), 'the sum is Kiln rent’s figure on the statement');
  assert.deepEqual(idsOf(rent), ['e-rent-charge', 'e-rent-move', 'e-rent-hand', 'e-rent-cross'], 'the charge, the move, the hand entry, another book’s entry on the account — the move first on its day, made first');
  for (const out of ['e-netted', 'e-netted-back', 'e-close', 'e-before', 'e-after', 'e-tools', 'e-fern-rent', 'e-wren', 'e-stray']) assert.ok(!idsOf(rent).includes(out), `${out} is not one of Kiln rent’s entries`);
  allByTheCaller(rentWorld, QUILL, Q_RENT);

  // THE REVENUE ROW: Kiln commissions.
  const salesWorld = worldOf(cookie, LEDGER);
  const sales = await ask(salesWorld, { ...SALES_ASKED });
  assert.deepEqual(sales, { status: 200, body: SALES_ANSWER });
  assert.equal(sales.body.cents, figureOf(statement, QUILL, 'revenue', '4137'), 'the sum is Kiln commissions’ figure on the statement');
  assert.deepEqual(idsOf(sales), ['e-sale-east', 'e-sale-west', 'e-sale-move', 'e-sale-refund'], 'two made at one instant, by id');
  for (const out of ['e-netted', 'e-netted-back', 'e-close', 'e-before', 'e-after', 'e-fair', 'e-fern-sale', 'e-wren']) assert.ok(!idsOf(sales).includes(out), `${out} is not one of Kiln commissions’ entries`);
  allByTheCaller(salesWorld, QUILL, Q_SALES);

  // THE FOURTH KEY (LINEDRILL-01b, 2026-12-22): one entry with two lines on Kiln rent, of different amounts, written in the
  // ledger the later id first — answered by the line's own id, both under the one entry's id; the sum still the statement's.
  const splitLedger = [...LEDGER, live('e-rent-split', LARK, QUILL, '2034-12-27', '2034-12-27T10:00:00.000Z', 'Kiln rent, the bay and the yard', 'manual', [debit('l-rent-split-2', Q_RENT, 350), debit('l-rent-split-1', Q_RENT, 2_200), credit('l-rent-split-3', Q_CARD, 2_550)])];
  const splitStatement = await askStatement(worldOf(cookie, splitLedger), SPAN);
  assert.equal(splitStatement.status, 200, JSON.stringify(splitStatement.body));
  const split = await ask(worldOf(cookie, splitLedger), { ...RENT_ASKED });
  const bayAndYard = (cents: number) => answerEntry('e-rent-split', '2034-12-27', 'Kiln rent, the bay and the yard', cents);
  assert.deepEqual(split, { status: 200, body: { ...RENT_ANSWER, cents: 81_800, entries: [...RENT_ANSWER.entries.slice(0, 3), bayAndYard(2_200), bayAndYard(350), ...RENT_ANSWER.entries.slice(3)] } }, 'the two lines by their own ids, not as the ledger wrote them — both under the entry’s id');
  assert.equal(split.body.cents, figureOf(splitStatement, QUILL, 'expenses', '6047'), 'the sum is still Kiln rent’s figure on the statement');

  // EVERY LINE of the caller's books on /api/statement: its drill adds to its figure, read as the same type.
  let lines = 0;
  for (const book of statement.body.books as readonly AnswerBook[]) {
    for (const side of ['revenue', 'expenses'] as const) {
      for (const line of book[side]) {
        const drilled = await ask(worldOf(cookie, LEDGER), { book: book.id, code: line.code, ...SPAN });
        assert.equal(drilled.status, 200, JSON.stringify(drilled.body));
        assert.deepEqual([drilled.body.name, drilled.body.type, drilled.body.cents], [line.name, side === 'revenue' ? 'revenue' : 'expense', line.cents], `${book.name} ${line.code}`);
        lines += 1;
      }
    }
  }
  assert.equal(lines, 7, 'Quill works’ five lines and Fern home’s two');

  // THE STANDING FILTERS WORD FOR WORD, in readOwnAccountSpanRows's order — the one row asked for where it names the account's book.
  const spanWorld = worldOf(cookie, LEDGER);
  assert.equal((await askStatement(spanWorld, SPAN)).status, 200);
  const spanRead = spanWorld.asked.find((a) => a.call === '$queryRaw:rows');
  const lineRead = rentWorld.asked.find((a) => a.call === '$queryRaw:lines');
  if (spanRead === undefined || lineRead === undefined) return assert.fail('both reads made');
  assert.deepEqual((lineRead.where as Asked).clauses, (spanRead.where as Asked).clauses.map((clause) => (/^coa\.entity_id IN \(/.test(clause) ? 'le.account_id = ?::uuid' : clause)));

  // END TO END: the statement read as the page reads it, each P&L built by the leaf, every line that carries books lines
  // drilled through the reader — its entries add to its Actual.
  const read = statementsAnswerOf({ ok: true, value: statement.body }, SPAN.from, SPAN.through);
  if (!read.ok) return assert.fail(read.words);
  const refs: BookRef[] = read.value.books.map((b) => ({ id: b.id, name: b.name, type: b.type }));
  const quill = refs.find((b) => b.id === QUILL.id);
  if (quill === undefined) return assert.fail('Quill works is read');
  const empty = timeOver([]);
  let drilledRows = 0;
  for (const pnl of [llcProfitAndLossOf({ book: quill, books: refs, time: empty, span: BAR, read: read.value }), yourProfitAndLossOf({ books: refs, time: empty, span: BAR, read: read.value })]) {
    assert.deepEqual(pnl.span, { from: SPAN.from, through: SPAN.through });
    for (const row of rowsIn(pnl)) {
      if (row.books.length === 0) continue;
      const answers: StatementEntriesRead[] = [];
      for (const b of row.books) {
        const answer = await ask(worldOf(cookie, LEDGER), { book: b.book, code: b.code, ...SPAN });
        assert.equal(answer.status, 200, JSON.stringify(answer.body));
        const checked = statementEntriesAnswerOf({ ok: true, value: answer.body }, { book: b.book, code: b.code, from: SPAN.from, through: SPAN.through });
        if (!checked.ok) return assert.fail(checked.words);
        answers.push(checked.value);
      }
      const drawn = lineEntriesOf(row.actual, answers);
      assert.ok(drawn.ok, `${row.name}: its entries add to its Actual`);
      drilledRows += 1;
    }
  }
  assert.equal(drilledRows, lines, 'every account the books hold a line of opens, and its tie holds');
});

test('R1 THE READ REFUSES BY NAME — a row id that is no text, before any query; a line on neither side, thrown — never read as a debit or a credit — and the route answers it failClosedResponse', async () => {
  const cookie = signCookie(LARK.email);
  const world = worldOf(cookie, LEDGER);
  const db = prismaOf(world) as unknown as Parameters<typeof readRowSpanLines>[0];
  await assert.rejects(readRowSpanLines(db, { userId: LARK.id, rowId: 7 as unknown as string, from: SPAN.from, through: SPAN.through }), { message: 'statements: the lines of a chart row were asked for with a row id that is not a string — 7' });
  assert.deepEqual(world.calls, [], 'nothing read');
  const odd = worldOf(cookie, [live('e-odd', LARK, QUILL, '2034-12-19', '2034-12-19T10:00:00.000Z', 'A line of no side', 'manual', [{ id: 'l-odd-1', account: Q_RENT, side: 'X' as unknown as 'D', cents: 100 }])]);
  assert.deepEqual(await ask(odd, { ...RENT_ASKED }), { status: 500, body: { error: 'Failed to load the entries', stage: 'Statement entries GET' } });
  assert.deepEqual(odd.faults.map((fault) => (fault as Error).message), ['statements: a line of entry e-odd on the chart row asked for is side "X" — neither D nor C']);
});

// ── R2 · THE GATE ────────────────────────────────────────────────────────────

// LINEDRILL-01c, 2026-12-22: the name says the Books tab's gate follows the statements route's, and is never asked before the user is found.
test('R2 THE GATE, RUN — the statements route’s own, then the Books tab’s: no cookie, or a cookie whose signature was changed, answers 401 { error: Unauthorized } having read nothing but the cookie, a bad span and no book behind it included; a good cookie of an email with no users row answers 404 { error: User not found } having read the users row alone — each as /api/statement answers it, the Books tab’s gate never asked', async () => {
  const good = signCookie(LARK.email);
  const changed = `${good.slice(0, -1)}${good.endsWith('0') ? '1' : '0'}`;
  for (const cookie of [null, changed]) {
    for (const query of [{ ...RENT_ASKED }, { from: 'soon' }] as readonly Readonly<Record<string, string>>[]) {
      const world = worldOf(cookie, LEDGER);
      const answer = await ask(world, query);
      assert.deepEqual(answer, { status: 401, body: { error: 'Unauthorized' } }, `${JSON.stringify(cookie)}: 401`);
      assert.deepEqual(world.calls, ['cookie'], 'nothing read but the cookie');
      assert.deepEqual([world.owners, world.faults], [[], []]);
      assert.deepEqual(await askStatement(worldOf(cookie, LEDGER), query), answer, 'as the statements route answers it');
    }
  }
  const stranger = worldOf(signCookie('nobody@made-up'), LEDGER);
  const unknown = await ask(stranger, { ...RENT_ASKED });
  assert.deepEqual(unknown, { status: 404, body: { error: 'User not found' } });
  assert.deepEqual(stranger.calls, ['cookie', 'users.findFirst'], 'the users row alone, then 404');
  assert.deepEqual(stranger.asked, [{ call: 'users.findFirst', where: { email: 'nobody@made-up' } }]); // LOOKUP-EXACT-01 (2026-12-24): re-pointed — the user is found by equality on its address (a case-insensitive equals on it until then)
  assert.deepEqual(await askStatement(worldOf(signCookie('nobody@made-up'), LEDGER), SPAN), unknown, 'as the statements route answers it');
  assert.equal((await ask(worldOf(good, LEDGER), { ...RENT_ASKED })).status, 200, 'the same good cookie opens the gate');
});

test('R2 THE SPAN, THE BOOK AND THE CODE — a refused span answers 400 in the very words /api/statement answers it, before the book or the code is read; then the book and the code, each a text of 1 to 100 characters — missing, empty or over 100 answers 400 { error: Validation, field, message }, before any book is read; 100 characters is a text, read and not found', async () => {
  const good = signCookie(LARK.email);
  const refusedSpans: readonly Readonly<Record<string, string>>[] = [
    { through: SPAN.through }, { from: 'soon', through: 'later' }, { from: SPAN.from }, { from: SPAN.from, through: '2035-02-30' },
    { from: SPAN.through, through: SPAN.from }, { from: '2033-01-01', through: SPAN.through },
  ];
  for (const span of refusedSpans) {
    const theirs = await askStatement(worldOf(good, LEDGER), span);
    assert.equal(theirs.status, 400, JSON.stringify(span));
    for (const query of [span, { ...span, book: QUILL.id, code: '6047' }]) {
      const world = worldOf(good, LEDGER);
      assert.deepEqual(await ask(world, query), theirs, `${JSON.stringify(query)}: the statements route’s own answer`);
      assert.deepEqual(world.calls, ['cookie', 'users.findFirst', BOOKS_GATE], 'the gate third (G2, LINEDRILL-01c, 2026-12-22); no book read');
    }
  }
  const refused: readonly [Readonly<Record<string, string>>, string, string][] = [
    [{ ...SPAN, code: '6047' }, 'book', 'book is required'],
    [{ ...SPAN, book: '', code: '6047' }, 'book', 'book is empty'],
    [{ ...SPAN, book: 'b'.repeat(101), code: '6047' }, 'book', 'book exceeds 100 characters'],
    [{ ...SPAN, book: QUILL.id }, 'code', 'code is required'],
    [{ ...SPAN, book: QUILL.id, code: '' }, 'code', 'code is empty'],
    [{ ...SPAN, book: QUILL.id, code: '6'.repeat(101) }, 'code', 'code exceeds 100 characters'],
  ];
  for (const [query, field, message] of refused) {
    const world = worldOf(good, LEDGER);
    assert.deepEqual(await ask(world, query), { status: 400, body: { error: 'Validation', field, message } }, JSON.stringify(query));
    assert.deepEqual(world.calls, ['cookie', 'users.findFirst', BOOKS_GATE], `${message}: the gate third (G2, LINEDRILL-01c, 2026-12-22); no book read`);
  }
  const hundred = worldOf(good, LEDGER);
  assert.deepEqual(await ask(hundred, { ...SPAN, book: 'b'.repeat(100), code: '6'.repeat(100) }), { status: 404, body: { error: 'Not found' } });
  assert.deepEqual(hundred.calls, ['cookie', 'users.findFirst', BOOKS_GATE, 'entities.findFirst'], 'the gate third (G2, LINEDRILL-01c, 2026-12-22)');
});

test('R2 NOT FOUND, IN ONE ANSWER — another user’s book (with a code it holds), another user’s code on the caller’s book, a code the caller’s book holds no row of, and the code as saved but spaced, each answer 404 { error: Not found }, the very words a book that does not exist gets — reading no row in a book not the caller’s, no line of a row not found, no record of another user’s', async () => {
  const good = signCookie(LARK.email);
  const none = await ask(worldOf(good, LEDGER), { ...SPAN, book: 'book-none', code: '6047' });
  assert.deepEqual(none, { status: 404, body: { error: 'Not found' } });
  // G2 (LINEDRILL-01c, 2026-12-22): each run's calls hold the Books tab's gate third, after the user, before the book.
  const cases: readonly [Readonly<Record<string, string>>, readonly string[]][] = [
    [{ ...SPAN, book: YARD.id, code: Y_FARES.code }, ['cookie', 'users.findFirst', BOOKS_GATE, 'entities.findFirst']],
    [{ ...SPAN, book: QUILL.id, code: STRAY_CODE.code }, ['cookie', 'users.findFirst', BOOKS_GATE, 'entities.findFirst', 'chart_of_accounts.findFirst']],
    [{ ...SPAN, book: QUILL.id, code: '6993' }, ['cookie', 'users.findFirst', BOOKS_GATE, 'entities.findFirst', 'chart_of_accounts.findFirst']],
    [{ ...SPAN, book: QUILL.id, code: ' 6047' }, ['cookie', 'users.findFirst', BOOKS_GATE, 'entities.findFirst', 'chart_of_accounts.findFirst']],
  ];
  for (const [query, calls] of cases) {
    const world = worldOf(good, LEDGER);
    assert.deepEqual(await ask(world, query), none, `${JSON.stringify(query)}: the very words a book that does not exist gets`);
    assert.deepEqual(world.calls, calls, `${JSON.stringify(query)}: read no further`);
    assert.deepEqual([...new Set(world.owners)], [LARK.id], 'no record of another user’s');
  }
});

test('R2 A ROW OFF THE INCOME STATEMENT — an asset, a liability, an equity row and one of a type statements.ts reads as none of the five each answer 400 { error: Validation, field: code } in plain words, reading no line; a type stored " Revenue " is read as statements.ts reads it — revenue', async () => {
  const good = signCookie(LARK.email);
  for (const row of [Q_CHECK, Q_CARD, Q_CAPITAL, Q_HOLD]) {
    const world = worldOf(good, LEDGER);
    assert.deepEqual(await ask(world, { ...SPAN, book: QUILL.id, code: row.code }), {
      status: 400,
      body: { error: 'Validation', field: 'code', message: `The account ${row.code} is not a revenue or an expense account, so no income statement line holds its entries.` },
    }, row.name);
    assert.deepEqual(world.calls, ['cookie', 'users.findFirst', BOOKS_GATE, 'entities.findFirst', 'chart_of_accounts.findFirst'], `${row.name}: the gate third (G2, LINEDRILL-01c, 2026-12-22); no line read`);
  }
  const visits = await ask(worldOf(good, LEDGER), { ...SPAN, book: QUILL.id, code: Q_VISITS.code });
  assert.deepEqual(visits, { status: 200, body: { book: QUILL.id, code: '4226', name: 'Studio visits', type: 'revenue', from: SPAN.from, through: SPAN.through, cents: 3_000, entries: [answerEntry('e-visit', '2034-12-18', 'Studio visit fee', 3_000)] } });
});

// LINEDRILL-01c, 2026-12-22: the name says eight imports — the Books tab's gate's among them (G3 reads the gate itself).
test('R2 BY THE ROUTE’S OWN SYNTAX TREE — GET alone and its eight imports; four reads in order — the user, the book, the row, its lines — every read after the user is found naming the caller’s id; the client handed to nothing else; no write call; the read writes nothing; a fault answers failClosedResponse; the path is not public', async () => {
  const tree = ts.createSourceFile(ROUTE, code(ROUTE), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  assert.deepEqual(tree.statements.filter(ts.isImportDeclaration).map((d) => (d.moduleSpecifier as ts.StringLiteral).text), ENTRIES_IMPORTS, 'its imports');
  const exported = tree.statements.flatMap((s) => {
    const modifiers = ts.canHaveModifiers(s) ? ts.getModifiers(s) : undefined;
    if (modifiers === undefined || !modifiers.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) return [];
    return ts.isFunctionDeclaration(s) && s.name !== undefined ? [s.name.text] : [s.getText(tree)];
  });
  assert.deepEqual(exported, ['GET'], 'it answers GET alone');
  const calls: ts.CallExpression[] = [];
  const tagged: ts.TaggedTemplateExpression[] = [];
  const clients: ts.Identifier[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node)) calls.push(node);
    if (ts.isTaggedTemplateExpression(node)) tagged.push(node);
    if (ts.isIdentifier(node) && node.text === 'prisma' && !ts.isImportSpecifier(node.parent)) clients.push(node);
    ts.forEachChild(node, visit);
  };
  visit(tree);
  const reads = calls.flatMap((call) => {
    const callee = call.expression;
    if (ts.isPropertyAccessExpression(callee) && ts.isPropertyAccessExpression(callee.expression) && callee.expression.expression.getText(tree) === 'prisma') return [{ name: `${callee.expression.name.text}.${callee.name.text}`, call }];
    if (ts.isIdentifier(callee) && callee.text === 'readRowSpanLines') return [{ name: 'readRowSpanLines', call }];
    return [];
  });
  assert.deepEqual(reads.map((r) => r.name), ['users.findFirst', 'entities.findFirst', 'chart_of_accounts.findFirst', 'readRowSpanLines'], 'the user, the book, the row, its lines');
  const property = (node: ts.Node | undefined, name: string): ts.Expression | undefined => {
    if (node === undefined || !ts.isObjectLiteralExpression(node)) return undefined;
    const found = node.properties.find((p): p is ts.PropertyAssignment => ts.isPropertyAssignment(p) && ts.isIdentifier(p.name) && p.name.text === name);
    return found === undefined ? undefined : found.initializer;
  };
  for (const { name, call } of reads.slice(1)) {
    const asked = name === 'readRowSpanLines' ? call.arguments[1] : property(call.arguments[0], 'where');
    assert.equal(property(asked, 'userId')?.getText(tree), 'user.id', `${name} names the caller’s id`);
  }
  // The one client, used by those four reads alone — never handed to another helper.
  assert.equal(clients.length, reads.length);
  for (const client of clients) {
    const parent = client.parent;
    const callee = ts.isPropertyAccessExpression(parent) && parent.expression === client && ts.isPropertyAccessExpression(parent.parent) && ts.isCallExpression(parent.parent.parent) && parent.parent.parent.expression === parent.parent;
    const handed = ts.isCallExpression(parent) && parent.arguments[0] === client && parent.expression.getText(tree) === 'readRowSpanLines';
    assert.ok(callee || handed, `prisma, at ${client.getStart(tree)}, by a read alone`);
  }
  // No write call — no raw query, no call out.
  const WRITES = ['create', 'createMany', 'createManyAndReturn', 'update', 'updateMany', 'upsert', 'delete', 'deleteMany', '$executeRaw', '$executeRawUnsafe', '$queryRaw', '$queryRawUnsafe', '$transaction', '$runCommandRaw', 'fetch'];
  for (const call of calls) {
    const callee = call.expression;
    const name = ts.isPropertyAccessExpression(callee) ? callee.name.text : ts.isIdentifier(callee) ? callee.text : null;
    assert.ok(name === null || !WRITES.includes(name), `no write call: ${call.getText(tree)}`);
  }
  assert.deepEqual(tagged.map((t) => t.getText(tree)), [], 'no query text of its own');
  // The read: one query text, read through the tag alone — and nothing written.
  const read = functionBody(code(READ_FILE), 'readRowSpanLines');
  if (read === null) return assert.fail('readRowSpanLines is exported');
  assert.equal(count(read, 'db.'), 1, 'the database named once');
  assert.equal(count(read, 'await db.$queryRaw<RowSpanLine'), 1, 'by its one query');
  assert.doesNotMatch(read, /\$executeRaw|Unsafe|\.(?:create|createMany|update|updateMany|upsert|delete|deleteMany)\s*\(|\$transaction/, 'it writes nothing');
  // A fault answers failClosedResponse — the raw error kept from the answer.
  const lost = new Error('made-up: the books went away');
  const world = lostWorldOf(signCookie(LARK.email), lost);
  assert.deepEqual(await ask(world, { ...RENT_ASKED }), { status: 500, body: { error: 'Failed to load the entries', stage: 'Statement entries GET' } });
  assert.deepEqual(world.faults, [lost]);
  // Not public: isPublic's rule — the path or a path under it — over PUBLIC_PATHS as written.
  const middleware = code(MIDDLEWARE);
  const start = middleware.indexOf('const PUBLIC_PATHS = [');
  assert.ok(start >= 0, 'PUBLIC_PATHS is read');
  const listed = [...middleware.slice(start, middleware.indexOf('];', start)).matchAll(/'([^']*)'/g)].map((m) => m[1]);
  assert.ok(listed.length > 0);
  for (const path of ['/api/statement/entries', '/api/statement']) assert.ok(!listed.some((p) => path === p || path.startsWith(`${p}/`)), `${path} is not public`);
});

// ── R3 · THE READER ──────────────────────────────────────────────────────────

test('R3 THE READER — an answer is ok only whole and for what was asked: another book, code or span, an entry on a day outside the span or on no day, cents that are not whole, `cents` that is not the entries’ sum, an answer of no type and one with no entry each refused in words, as every failed read of the statements is said; the route’s failure in its own words; signed out said as the house says it; the one request', async () => {
  assert.deepEqual(statementEntriesAnswerOf({ ok: true, value: RENT_ANSWER as unknown as Record<string, unknown> }, RENT_ASKED), { ok: true, value: RENT_ANSWER });
  const notOk = (value: unknown, words: string): void =>
    assert.deepEqual(statementEntriesAnswerOf({ ok: true, value: value as Record<string, unknown> }, RENT_ASKED), { ok: false, words: statementFailedWords(words) }, words);
  const withEntry = (i: number, change: Readonly<Record<string, unknown>>) => ({ ...RENT_ANSWER, entries: RENT_ANSWER.entries.map((entry, n) => (n === i ? { ...entry, ...change } : entry)) });
  notOk({ ...RENT_ANSWER, book: FERN.id }, `the entries came back for the book "${FERN.id}" and the code "6047", not the "${QUILL.id}" and "6047" that were asked`);
  notOk({ ...RENT_ANSWER, code: '4137' }, `the entries came back for the book "${QUILL.id}" and the code "4137", not the "${QUILL.id}" and "6047" that were asked`);
  notOk({ ...RENT_ANSWER, from: '2034-12-05' }, `the entries came back for "2034-12-05" → "${SPAN.through}", not the ${SPAN.from} → ${SPAN.through} that was asked`);
  notOk({ ...RENT_ANSWER, through: DAY_AFTER }, `the entries came back for "${SPAN.from}" → "${DAY_AFTER}", not the ${SPAN.from} → ${SPAN.through} that was asked`);
  notOk(withEntry(0, { day: DAY_BEFORE }), `the entries came back with entry 1 of 4 of 6047 on "${DAY_BEFORE}" — not a day from ${SPAN.from} through ${SPAN.through}`);
  notOk(withEntry(3, { day: DAY_AFTER }), `the entries came back with entry 4 of 4 of 6047 on "${DAY_AFTER}" — not a day from ${SPAN.from} through ${SPAN.through}`);
  notOk(withEntry(1, { day: '2034-12-32' }), `the entries came back with entry 2 of 4 of 6047 on "2034-12-32" — not a day from ${SPAN.from} through ${SPAN.through}`);
  notOk(withEntry(2, { cents: 1_250.5 }), 'the entries came back with entry 3 of 4 of 6047 not in whole cents');
  notOk(withEntry(0, { id: 7 }), 'the entries came back with entry 1 of 4 of 6047 that is not an id and a description');
  notOk({ ...RENT_ANSWER, cents: 79_250.5 }, 'the entries of 6047 came back with a sum that is not whole cents');
  notOk({ ...RENT_ANSWER, cents: 79_251 }, 'the entries of 6047 came back adding to $792.50, not the $792.51 the answer says');
  notOk({ ...RENT_ANSWER, type: 'asset' }, 'the entries of 6047 came back without the account\'s name and its type — revenue or expense');
  notOk({ ...RENT_ANSWER, cents: 0, entries: [] }, 'the entries of 6047 came back with no entry');
  assert.deepEqual(statementEntriesAnswerOf({ ok: false, words: 'Not found' }, RENT_ASKED), { ok: false, words: statementFailedWords('Not found') }, 'the route’s failure, in its own words');
  // THE ONE REQUEST, run against a stand-in fetch — and signed out, as the statements' own read says it.
  const asked: unknown[] = [];
  let status = 200;
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (url: unknown, init: unknown) => {
    asked.push([url, init]);
    return status === 200 ? jsonAnswer(RENT_ANSWER) : new Response(null, { status });
  }) as typeof fetch;
  try {
    assert.deepEqual(await readStatementEntries(QUILL.id, '6047', SPAN.from, SPAN.through), { ok: true, value: RENT_ANSWER });
    assert.deepEqual(asked, [[`/api/statement/entries?book=${QUILL.id}&code=6047&from=${SPAN.from}&through=${SPAN.through}`, { cache: 'no-store', redirect: 'manual' }]]);
    status = 401;
    const signedOut = await readStatementEntries(QUILL.id, '6047', SPAN.from, SPAN.through);
    assert.deepEqual(signedOut, { ok: false, words: statementFailedWords(SIGNED_OUT_WORDS) });
    assert.deepEqual(await readStatements(SPAN.from, SPAN.through), signedOut, 'the very words the statements’ own read says');
  } finally {
    globalThis.fetch = realFetch;
  }
});

// ── R4 · THE LEAF ────────────────────────────────────────────────────────────

test('R4 THE LEAF — an account’s list holds every book whose lines made its Actual, each with the code as the books saved it: two Personal books with one code are one row with two; a budget-only account, a total, a cost group and a Trading book’s own line hold none, the accounts they open into their own; a P&L carries the span its Actual was read over — null, and every list empty, with no books day', () => {
  const llc = llcOf(LEAF_READ);
  assert.deepEqual(llc.span, { from: SPAN.from, through: SPAN.through }, 'the span its Actual was read over');
  assert.deepEqual(rowNamed(llc, 'Kiln commissions').books, [{ book: QUILL.id, code: '4137' }]);
  const fair = rowNamed(llc, 'Fair takings');
  assert.deepEqual([fair.budget.cents, fair.actual.cents, fair.books], [5_000, 0, []], 'a budget-only account holds none');
  const operating = rowNamed(llc, 'Operating costs');
  assert.deepEqual(operating.books, [], 'a cost group holds none');
  assert.deepEqual(operating.opens.map((row) => [row.name, row.books]), [['Kiln rent', [{ book: QUILL.id, code: '6047' }]], ['Kiln tools', [{ book: QUILL.id, code: '7063' }]]], 'its accounts hold their own');
  for (const total of ['Total revenue', 'LLC profit']) assert.deepEqual(rowNamed(llc, total).books, [], `${total}: a total holds none`);

  const yours = yoursOf(LEAF_READ);
  assert.deepEqual(yours.span, { from: SPAN.from, through: SPAN.through });
  const groceries = rowNamed(yours, 'Pantry stock');
  assert.deepEqual(groceries.books, [{ book: FERN_REF.id, code: '6047' }, { book: MOSS_REF.id, code: 'P-6047' }], 'two Personal books, one code: one row with two — each code as saved');
  assert.equal(groceries.actual.cents, 12_500, 'its Actual both books’ lines');
  assert.deepEqual(rowNamed(yours, 'Climbing wall').books, [], 'a budget-only account holds none');
  const kite = rowNamed(yours, 'Kite desk');
  assert.deepEqual(kite.books, [], 'a Trading book’s own line holds none');
  assert.deepEqual(kite.opens.map((row) => [row.name, row.books]), [['Kite gains', [{ book: KITE_REF.id, code: '4029' }]], ['Kite costs', [{ book: KITE_REF.id, code: '5071' }]]], 'its accounts hold their own');
  for (const pnl of [llc, yours]) {
    for (const item of pnl.items) if (item.kind === 'total') assert.deepEqual(item.row.books, [], `${item.row.name}: a total holds none`);
  }

  for (const none of [llcOf(null), yoursOf(null)]) {
    assert.equal(none.span, null, 'no books day: no span');
    assert.deepEqual(rowsIn(none).filter((row) => row.books.length > 0), [], 'and no list');
  }
});

test('R4 THE ENTRIES TO DRAW — equal sums: every entry in day order, each read’s own order kept within a day; one cent apart either way, or a book’s answer missing: the tie’s words, typed once here, both figures by the books’ formatter — and no entry', () => {
  const groceries = rowNamed(yoursOf(LEAF_READ), 'Pantry stock');
  const drawn = lineEntriesOf(groceries.actual, [FERN_ENTRIES, MOSS_ENTRIES]);
  if (!drawn.ok) return assert.fail(drawn.words);
  assert.deepEqual(drawn.entries.map((entry) => [entry.day, entry.description, entry.amount]), [
    ['2034-12-06', 'Market basket', { cents: 2_500, text: '$25.00' }],
    ['2034-12-06', 'Eggs and greens', { cents: 1_500, text: '$15.00' }],
    ['2034-12-06', 'Cabin pantry', { cents: 2_000, text: '$20.00' }],
    ['2034-12-28', 'Snow-day stock', { cents: 1_500, text: '$15.00' }],
    ['2035-01-09', 'Bakery run', { cents: 5_000, text: '$50.00' }],
  ], 'by day; within a day, Fern home’s two in its read’s order, then Moss cabin’s');
  assert.equal(new Set(drawn.entries.map((entry) => entry.key)).size, drawn.entries.length, 'each entry its own key');
  const tie = 'These entries add to $125.01; the line reads $125.00. The books changed after this page read them — reload the page.';
  assert.equal(lineTieWords(functionalMoneyWords(12_501), groceries.actual.text), tie);
  const off = (cents: number): StatementEntriesRead => ({ ...MOSS_ENTRIES, cents: 3_500 + cents, entries: [MOSS_ENTRIES.entries[0], { ...MOSS_ENTRIES.entries[1], cents: 1_500 + cents }] });
  assert.deepEqual(lineEntriesOf(groceries.actual, [FERN_ENTRIES, off(1)]), { ok: false, words: tie }, 'a cent over');
  assert.deepEqual(lineEntriesOf(groceries.actual, [FERN_ENTRIES, off(-1)]), { ok: false, words: 'These entries add to $124.99; the line reads $125.00. The books changed after this page read them — reload the page.' }, 'a cent short');
  assert.deepEqual(lineEntriesOf(groceries.actual, [FERN_ENTRIES]), { ok: false, words: lineTieWords('$90.00', '$125.00') }, 'a book’s answer missing');
  assert.equal(count(code('src/lib/home/homeStatements.ts'), 'The books changed after this page read them'), 1, 'the tie’s words typed once, in the leaf');
});

// ── R5 · THE VIEW AND THE CARD ───────────────────────────────────────────────

test('R5 THE CARD, DRAWN — a line with the list draws ›, a budget-only line none, and none with no span; opened, a line mounts LineEntries under itself with its row and the span, set in as it is; an account under a cost group, or under a Trading book, opens the same way, its entries set in once more; closed again, nothing under it', () => {
  const llc = llcOf(LEAF_READ);
  const html = cardHtml({ kind: 'ok', value: llc });
  assert.match(html, /data-pnl-row="Kiln commissions"><button type="button" class="ts-live-ledger__type text-left" aria-expanded="false" data-row-opens="closed">Kiln commissions <span aria-hidden="true" class="inline-block">›<\/span><\/button>/, 'a line with the list draws ›');
  assert.match(html, /data-pnl-row="Fair takings"><p class="ts-live-ledger__type">Fair takings<\/p>/, 'a budget-only line draws none');
  assert.match(cardHtml({ kind: 'ok', value: { ...llc, span: null } }), /data-pnl-row="Kiln commissions"><p class="ts-live-ledger__type">Kiln commissions<\/p>/, 'no span, no ›');

  const kiln = drive(lineIn(llc, 'Kiln commissions'));
  let drawn = kiln.render();
  assert.deepEqual(drawn.entries, [], 'closed: nothing under it');
  drawn.press();
  drawn = kiln.render();
  assert.equal(drawn.name, '<button type="button" class="ts-live-ledger__type text-left" aria-expanded="true" data-row-opens="open">Kiln commissions <span aria-hidden="true" class="inline-block rotate-90">›</span></button>');
  assert.deepEqual(drawn.entries.map((el) => el.props), [{ row: rowNamed(llc, 'Kiln commissions'), span: llc.span, inner: false }], 'opened: LineEntries, with the row and the span');
  drawn.press();
  assert.deepEqual(kiln.render().entries, [], 'closed again: nothing under it');

  const fair = drive(lineIn(llc, 'Fair takings'));
  fair.render().press();
  assert.deepEqual(fair.render().entries, [], 'a budget-only line opens into nothing');

  // UNDER A COST GROUP: the group opens into its accounts; an account opens into its entries, set in once more.
  const operating = drive(lineIn(llc, 'Operating costs'));
  operating.render().press();
  const accounts = operating.render().accounts;
  assert.deepEqual(accounts.map((el) => (el.props.row as PnlRow).name), ['Kiln rent', 'Kiln tools']);
  const rent = drive(accounts[0]);
  assert.equal(rent.render().name, '<button type="button" class="ts-live-ledger__type text-left pl-4" aria-expanded="false" data-row-opens="closed">Kiln rent <span aria-hidden="true" class="inline-block">›</span></button>', 'set in, and draws ›');
  rent.render().press();
  assert.deepEqual(rent.render().entries.map((el) => el.props), [{ row: rowNamed(llc, 'Kiln rent'), span: llc.span, inner: true }]);

  // UNDER A TRADING BOOK, the same.
  const yours = yoursOf(LEAF_READ);
  const kite = drive(lineIn(yours, 'Kite desk'));
  kite.render().press();
  const gains = drive(kite.render().accounts[0]);
  gains.render().press();
  assert.deepEqual(gains.render().entries.map((el) => el.props), [{ row: rowNamed(yours, 'Kite gains'), span: yours.span, inner: true }]);
});

// LINEDRILL-01b, 2026-12-22: the name says the day is regular weight.
test('R5 THE VIEW, IN ITS FOUR STATES — reading: the house’s loading words; failed: the red box in the reader’s words; refused: the red box in the tie’s words; ok: a row per entry on the card’s own row and columns — the day (mono, 11px, regular weight, the muted ink) and the description (13px, regular) in the name cell set in 16px more than its line’s, nothing under Budget, the amount under Actual in its ink at medium weight, nothing under vs Budget', () => {
  assert.equal(viewHtml({ kind: 'reading' }, false), READING_HTML);
  const failed = statementFailedWords(SIGNED_OUT_WORDS);
  assert.equal(viewHtml({ kind: 'failed', words: failed }, false), `<div class="${REFUSED}" data-line-entries="failed">${failed}</div>`);
  const tie = lineTieWords('$125.01', '$125.00');
  assert.equal(viewHtml({ kind: 'refused', words: tie }, false), `<div class="${REFUSED}" data-line-entries="refused">${tie}</div>`);
  const groceries = rowNamed(yoursOf(LEAF_READ), 'Pantry stock');
  const drawn = lineEntriesOf(groceries.actual, [FERN_ENTRIES, MOSS_ENTRIES]);
  if (!drawn.ok) return assert.fail(drawn.words);
  for (const inner of [false, true]) {
    assert.equal(viewHtml({ kind: 'ok', entries: drawn.entries }, inner), drawn.entries.map((entry) => entryRowHtml(entry.day, entry.description, entry.amount.text, inner)).join(''), inner ? 'under a cost group: set in once more' : 'a row per entry');
  }
  assert.equal(entryRowHtml('2034-12-06', 'Market basket', '$25.00', false).includes('<span class="mr-2 font-mono text-[11px] font-normal text-fs-ink-muted">Dec 6, 2034</span>'), true, 'the day by dayWords, at regular weight (LINEDRILL-01b, 2026-12-22)');
  // The state, from the reads: the first that failed, in its words; else the leaf's — the entries, or the tie's words.
  const ok = (value: StatementEntriesRead): Read<StatementEntriesRead> => ({ ok: true, value });
  assert.deepEqual(lineEntriesStateOf(groceries, [ok(FERN_ENTRIES), { ok: false, words: failed }]), { kind: 'failed', words: failed });
  assert.deepEqual(lineEntriesStateOf(groceries, [ok(FERN_ENTRIES)]), { kind: 'refused', words: lineTieWords('$90.00', '$125.00') });
  assert.deepEqual(lineEntriesStateOf(groceries, [ok(FERN_ENTRIES), ok(MOSS_ENTRIES)]), { kind: 'ok', entries: drawn.entries });
});

test('R5 LINEENTRIES, MOUNTED — it asks the reader once for each book behind the line, the code as saved, and holds the answers with the line and the span they answered: a new span draws the loading words until its own answers land, never the old; answers that do not add up draw the tie’s words; a read signed out, the reader’s words', async () => {
  const yours = yoursOf(LEAF_READ);
  const span = yours.span;
  if (span === null) return assert.fail('your P&L holds a span');
  const groceries = rowNamed(yours, 'Pantry stock');
  const later = { from: SPAN.from, through: '2035-01-10' };
  const last = { from: SPAN.from, through: '2035-01-12' };
  const url = (book: BookRef, saved: string, over: { readonly from: string; readonly through: string }): string => `/api/statement/entries?book=${book.id}&code=${saved}&from=${over.from}&through=${over.through}`;
  // The stand-in route: each book's entries over the span asked — Moss cabin's to the 10th one fewer; signed out to the 12th.
  const asked: string[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (to: unknown, init: unknown) => {
    assert.deepEqual(init, { cache: 'no-store', redirect: 'manual' });
    asked.push(String(to));
    const query = new URLSearchParams(String(to).split('?')[1]);
    const over = { from: query.get('from'), through: query.get('through') };
    if (query.get('book') === FERN_REF.id) return jsonAnswer({ ...FERN_ENTRIES, ...over });
    if (query.get('book') !== MOSS_REF.id) return assert.fail(`a book this world does not hold: ${String(to)}`);
    if (over.through === last.through) return new Response(null, { status: 401 });
    if (over.through === later.through) return jsonAnswer({ ...MOSS_ENTRIES, ...over, cents: 2_000, entries: [MOSS_ENTRIES.entries[0]] });
    return jsonAnswer({ ...MOSS_ENTRIES, ...over });
  }) as typeof fetch;
  try {
    const line = mounted(LineEntries);
    const drawnOf = (props: { readonly row: PnlRow; readonly span: { readonly from: string; readonly through: string }; readonly inner: boolean }): string =>
      unescape(renderToStaticMarkup(line.draw(props) as React.ReactElement));
    const first = { row: groceries, span, inner: false };
    assert.equal(drawnOf(first), READING_HTML, 'mounted: the loading words');
    await settled();
    assert.deepEqual(asked, [url(FERN_REF, '6047', span), url(MOSS_REF, 'P-6047', span)], 'once for each book, the code as saved');
    const ok = lineEntriesOf(groceries.actual, [FERN_ENTRIES, MOSS_ENTRIES]);
    if (!ok.ok) return assert.fail(ok.words);
    assert.equal(drawnOf(first), viewHtml({ kind: 'ok', entries: ok.entries }, false), 'the entries, with the line and the span');
    assert.equal(asked.length, 2, 'drawn again: nothing asked again');
    const second = { row: groceries, span: later, inner: false };
    assert.equal(drawnOf(second), READING_HTML, 'a new span: the loading words — never the answers of the old');
    await settled();
    assert.deepEqual(asked.slice(2), [url(FERN_REF, '6047', later), url(MOSS_REF, 'P-6047', later)]);
    assert.equal(drawnOf(second), viewHtml({ kind: 'refused', words: lineTieWords('$110.00', '$125.00') }, false), 'answers that do not add to the line: the tie’s words');
    const third = { row: groceries, span: last, inner: true };
    assert.equal(drawnOf(third), READING_HTML);
    await settled();
    assert.equal(drawnOf(third), viewHtml({ kind: 'failed', words: statementFailedWords(SIGNED_OUT_WORDS) }, true), 'signed out: the reader’s words');
    assert.equal(asked.length, 6);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('R5 BY SOURCE — the cards’ file holds no fetch, no reader and no effect, and mounts LineEntries; the view holds the one effect and the one reader call, and no fetch; it draws the card’s classes and utilities only — none of its own in globals.css', () => {
  const cards = code(CARDS);
  assert.doesNotMatch(cards, /\bfetch\(|statementReads|readStatementEntries|readStatements\b|readJson|useEffect|useLayoutEffect/, 'the cards’ file reads nothing');
  assert.equal(count(cards, "import { LineEntries } from '@/components/home/LineEntries';"), 1);
  const view = code(VIEW);
  assert.equal(count(view, 'useEffect('), 1, 'one effect');
  assert.equal(count(view, 'readStatementEntries('), 1, 'one reader call');
  assert.doesNotMatch(view, /\bfetch\(|localStorage|sessionStorage|document\.cookie/);
  // LINEDRILL-01b, 2026-12-22: the day's span names font-normal, once — the name cell's own rule (globals.css) is weight 600.
  assert.equal(count(view, '{dayWords(entry.day)}'), 1, 'one span holds the day');
  const daySpan = /<span className="([^"]+)">\{dayWords\(entry\.day\)\}<\/span>/.exec(view);
  if (daySpan === null) return assert.fail('the day’s span');
  assert.equal(daySpan[1].split(' ').filter((name) => name === 'font-normal').length, 1, 'the day’s span names font-normal, once');
  // Classes: every one the view draws, in its four states and set in, is one the card draws — or a utility.
  const llc = llcOf(LEAF_READ);
  const card = new Set([
    ...classesDrawn(cardHtml({ kind: 'ok', value: llc })), ...classesDrawn(cardHtml({ kind: 'reading' })), ...classesDrawn(cardHtml({ kind: 'failed', words: ['made-up words'] })),
  ]);
  const drawn = lineEntriesOf(rowNamed(yoursOf(LEAF_READ), 'Pantry stock').actual, [FERN_ENTRIES, MOSS_ENTRIES]);
  if (!drawn.ok) return assert.fail(drawn.words);
  const views = [
    viewHtml({ kind: 'reading' }, false), viewHtml({ kind: 'failed', words: 'made-up words' }, false), viewHtml({ kind: 'refused', words: 'made-up words' }, false),
    viewHtml({ kind: 'ok', entries: drawn.entries }, false), viewHtml({ kind: 'ok', entries: drawn.entries }, true),
  ];
  const own = [...new Set(views.flatMap((html) => [...classesDrawn(html)]))].filter((c) => !card.has(c)).sort();
  assert.deepEqual(own, ['font-medium', 'font-mono', 'font-normal', 'mr-2', 'pl-4', 'pl-8', 'text-[11px]', 'text-[13px]', 'text-fs-ink-muted'], 'beyond the card’s own: utilities only');
  assert.doesNotMatch(code(GLOBALS), /line-entr|entry-cell|LineEntries/, 'no rule of its own in globals.css');
});

// ── G · THE BOOKS TAB'S GATE (LINEDRILL-01c, 2026-12-22) ─────────────────────
// G2 THE PLAN HOLDER, RUN is R1's and R2's runs, re-pointed in place: the caller holds the plan, every answer is as they hold it,
// and each run's calls hold the gate third (allByTheCaller, and each run-call check of R2).

test('G1 THE LOCK, RUN — a caller without the Books plan, never granted or lapsed (canceled, or a payment that failed), answers the gate’s own 403, untouched, having read the cookie and the users row and asked the gate once, with tab:books and the caller’s id — no book, no chart row, no line read; the same for a bad span, no book or no code, a book or a code not found, and another user’s book; signed out 401 and an email with no user 404, the gate never asked', async () => {
  const cookie = signCookie(LARK.email);
  const queries: readonly Readonly<Record<string, string>>[] = [
    { ...RENT_ASKED }, { ...SALES_ASKED },
    { from: 'soon', through: 'later' }, { ...RENT_ASKED, from: SPAN.through, through: SPAN.from },
    { ...SPAN, code: '6047' }, { ...SPAN, book: QUILL.id },
    { ...SPAN, book: 'book-none', code: '6047' }, { ...SPAN, book: QUILL.id, code: '6993' },
    { ...SPAN, book: YARD.id, code: Y_FARES.code },
  ];
  for (const standing of [NEVER, CANCELED, PAYMENT_FAILED]) {
    for (const query of queries) {
      const world = lockedWorldOf(cookie, standing);
      const answer = await ask(world, query);
      const said = `${standing.kind} ${JSON.stringify(query)}`;
      assert.deepEqual(answer, lockedFor(standing), `${said}: the gate’s 403`);
      assert.equal(world.gated.length, 1, `${said}: the gate asked once`);
      assert.equal(answer, world.gated[0], `${said}: the gate’s own answer, untouched`);
      assert.deepEqual(world.calls, ['cookie', 'users.findFirst', BOOKS_GATE], `${said}: the cookie, the users row, the gate — no book, no row, no line`);
      assert.deepEqual(world.asked, [{ call: 'users.findFirst', where: { email: LARK.email } }], `${said}: the users row alone was asked`); // LOOKUP-EXACT-01 (2026-12-24): re-pointed — the user is found by equality on its address (a case-insensitive equals on it until then)
      assert.deepEqual([world.owners, world.faults], [[LARK.id], []], `${said}: the caller’s row alone, no fault`);
    }
  }
  // Before the user is found the gate is never asked: as R2 holds it, the caller locked.
  const changed = `${cookie.slice(0, -1)}${cookie.endsWith('0') ? '1' : '0'}`;
  for (const standing of [NEVER, CANCELED, PAYMENT_FAILED]) {
    for (const signedOut of [null, changed]) {
      const world = lockedWorldOf(signedOut, standing);
      assert.deepEqual(await ask(world, { ...RENT_ASKED }), { status: 401, body: { error: 'Unauthorized' } }, `${standing.kind}: 401`);
      assert.deepEqual([world.calls, world.gated], [['cookie'], []], `${standing.kind}: the cookie alone; the gate never asked`);
    }
    const stranger = lockedWorldOf(signCookie('nobody@made-up'), standing);
    assert.deepEqual(await ask(stranger, { ...RENT_ASKED }), { status: 404, body: { error: 'User not found' } }, `${standing.kind}: 404`);
    assert.deepEqual([stranger.calls, stranger.gated], [['cookie', 'users.findFirst'], []], `${standing.kind}: the users row alone; the gate never asked`);
  }
});

test('G3 BY THE ROUTE’S OWN SYNTAX TREE — eight imports, requireTabAccess the one name from @/lib/auth-helpers; in GET, the gate’s two statements right after the user’s 404 and before the span: the key the literal tab:books, asked with the caller’s id and awaited, its answer returned as it is — the gate asked once in the file', () => {
  const tree = ts.createSourceFile(ROUTE, code(ROUTE), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const imports = tree.statements.filter(ts.isImportDeclaration);
  assert.deepEqual(imports.map((d) => (d.moduleSpecifier as ts.StringLiteral).text), ENTRIES_IMPORTS, 'eight imports, in the file’s order');
  const gateImport = imports.find((d) => (d.moduleSpecifier as ts.StringLiteral).text === '@/lib/auth-helpers');
  const clause = gateImport === undefined ? undefined : gateImport.importClause;
  if (clause === undefined || clause.namedBindings === undefined || !ts.isNamedImports(clause.namedBindings)) return assert.fail('the gate’s import names what it takes');
  assert.deepEqual([clause.isTypeOnly, clause.name, clause.namedBindings.elements.map((e) => e.getText(tree))], [false, undefined, ['requireTabAccess']], 'requireTabAccess, the one name — no default, no alias, no type');
  // GET's body is one try: the user read, its 404, then the gate's two statements, then the span.
  const get = tree.statements.find((s): s is ts.FunctionDeclaration => ts.isFunctionDeclaration(s) && s.name !== undefined && s.name.text === 'GET');
  if (get === undefined || get.body === undefined) return assert.fail('GET is declared');
  const [only] = get.body.statements;
  if (get.body.statements.length !== 1 || !ts.isTryStatement(only)) return assert.fail('GET’s body is one try');
  const body = only.tryBlock.statements;
  const userRead = body.findIndex((s) => ts.isVariableStatement(s) && s.declarationList.declarations[0].name.getText(tree) === 'user');
  assert.ok(userRead > 0, 'the user is read');
  const notFound = body[userRead + 1];
  assert.ok(ts.isIfStatement(notFound) && notFound.expression.getText(tree) === '!user' && /status: 404/.test(notFound.thenStatement.getText(tree)), 'then the user’s 404');
  const [asking, answering, params, span] = body.slice(userRead + 2, userRead + 6);
  // The ask: one const, its value the gate awaited — the caller's id, the literal key.
  if (asking === undefined || !ts.isVariableStatement(asking)) return assert.fail('right after the user’s 404, the gate’s answer is declared');
  assert.equal(asking.declarationList.flags & ts.NodeFlags.Const, ts.NodeFlags.Const, 'a const');
  assert.equal(asking.declarationList.declarations.length, 1);
  const [declared] = asking.declarationList.declarations;
  assert.equal(declared.name.getText(tree), 'tabGate');
  const awaited = declared.initializer;
  if (awaited === undefined || !ts.isAwaitExpression(awaited) || !ts.isCallExpression(awaited.expression)) return assert.fail('the gate, awaited');
  const call = awaited.expression;
  assert.equal(call.expression.getText(tree), 'requireTabAccess');
  assert.equal(call.arguments.length, 2, 'its id and its key');
  const [id, key] = call.arguments;
  assert.ok(ts.isPropertyAccessExpression(id) && ts.isIdentifier(id.expression) && id.expression.text === 'user' && id.name.text === 'id', 'asked with the caller’s id');
  assert.ok(ts.isStringLiteral(key) && key.text === 'tab:books', 'the key, the literal tab:books');
  // The answer: returned as it is when there is one.
  if (answering === undefined || !ts.isIfStatement(answering)) return assert.fail('right after the ask, its answer is read');
  const then = answering.thenStatement;
  assert.ok(ts.isIdentifier(answering.expression) && answering.expression.text === 'tabGate' && answering.elseStatement === undefined, 'if there is an answer, and nothing else');
  assert.ok(ts.isReturnStatement(then) && then.expression !== undefined && ts.isIdentifier(then.expression) && then.expression.text === 'tabGate', 'the gate’s answer returned as it is');
  // Then the span: its params, then its rule.
  assert.equal(params === undefined ? null : params.getText(tree), 'const params = request.nextUrl.searchParams;', 'then the span’s params');
  assert.ok(span !== undefined && ts.isVariableStatement(span) && span.declarationList.declarations[0].name.getText(tree) === 'span', 'then the span');
  // The gate asked once in the file; its answer named in those two statements alone.
  const asks: ts.CallExpression[] = [];
  const named: ts.Identifier[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node) && node.expression.getText(tree) === 'requireTabAccess') asks.push(node);
    if (ts.isIdentifier(node) && node.text === 'tabGate') named.push(node);
    ts.forEachChild(node, visit);
  };
  visit(tree);
  assert.deepEqual([asks.length, named.length], [1, 3], 'one ask; tabGate declared, read and returned');
});

test('G4 WHAT THE VIEWER READS — over the gate’s 403, the plan never granted or lapsed, the reader answers not ok in the words every failed read of the statements is said in, the gate’s error then its message as the house joins them; the line, mounted, asks once for each of its books and draws those words in its red box, and no entry', async () => {
  const groceries = rowNamed(yoursOf(LEAF_READ), 'Pantry stock');
  const span = { from: SPAN.from, through: SPAN.through };
  let locked = lockedFor(NEVER);
  const asked: string[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (to: unknown, init: unknown) => {
    assert.deepEqual(init, { cache: 'no-store', redirect: 'manual' });
    asked.push(String(to));
    return new Response(JSON.stringify(locked.body), { status: locked.status, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  try {
    for (const standing of [NEVER, CANCELED, PAYMENT_FAILED]) {
      locked = lockedFor(standing);
      const { error, message } = locked.body;
      if (typeof error !== 'string' || typeof message !== 'string') return assert.fail('the gate words its 403');
      const words = statementFailedWords(`${error}: ${message}`);
      asked.length = 0;
      assert.deepEqual(await readStatementEntries(QUILL.id, '6047', SPAN.from, SPAN.through), { ok: false, words }, `${standing.kind}: the reader`);
      assert.deepEqual(asked, [`/api/statement/entries?book=${QUILL.id}&code=6047&from=${SPAN.from}&through=${SPAN.through}`]);
      asked.length = 0;
      const line = mounted(LineEntries);
      const drawnOf = (): string => unescape(renderToStaticMarkup(line.draw({ row: groceries, span, inner: false }) as React.ReactElement));
      assert.equal(drawnOf(), READING_HTML, `${standing.kind}: mounted, the loading words`);
      await settled();
      assert.equal(asked.length, 2, `${standing.kind}: once for each of its books`);
      const drawn = drawnOf();
      assert.equal(drawn, `<div class="${REFUSED}" data-line-entries="failed">${words}</div>`, `${standing.kind}: the red box, in those words`);
      assert.ok(!drawn.includes('data-line-entry='), `${standing.kind}: no entry`);
    }
  } finally {
    globalThis.fetch = realFetch;
  }
});
