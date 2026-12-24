/**
 * INCOME-01 (2026-12-18): THE BOOKS' INCOME AND THE NET ON THE TWO COMPARE CARDS OF /home — AND /income A REDIRECT.
 * The span's read (src/lib/books/statementsRead.ts readPeriodRows) is the statements' ONE query, over the books asked for and
 * a from → to; the route (src/app/api/income/route.ts) answers the ONE statements function over it for the caller's Personal
 * books, in integer cents; the reader (src/components/home/incomeReads.ts) takes an answer whole or not at all; the leaf
 * (src/lib/home/compareCards.ts) puts the income group first and the net last; the host
 * (src/components/home/HomeCompareCards.tsx) reads twice for a card, on the one Dates bar's dates (DATES-01, 2026-12-20 —
 * on that card's own dates until then).
 *   I1 THE READ · I2 THE ROUTE · I3 THE LEAF · I4 THE HOST · I5 DRAWN · I6 THE PAGE, THE MENU, THE LAWS.
 * Made-up everything: the two users, their books, the accounts with their codes and names, every amount and every day (2033 to 2035)
 * — no account, figure or day of anyone's. The database is a stand-in: a made-up ledger kept by the read's own WHERE, clause
 * by clause; React, for the host, is a stand-in too — state cells and effects, nothing drawn.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
Object.assign(globalThis, { React }); // the views' JSX reads React as a global under tsx (monthCards01.test.ts's way)
import { code, comments, functionBody } from '../sourceText';
import { incomeStatementOf, unclassifiedWords, type StatementRow } from '../books/statements';
import { NO_BOOK_ASKED_WORDS, readPeriodRows } from '../books/statementsRead';
import * as ledgerLeaf from '../operations/ledger';
import { BOOK_WORDS, LEDGER_LOADING_WORDS, LEDGER_SPAN_MAX_DAYS, ONE_TIME_WORDS, PLANNED_WORD, ledgerFailedWords, spanInput, type LedgerCoa, type LedgerPlanRow, type LedgerRow, type LedgerSheetRow } from '../operations/ledger';
import { BLANK } from '../table/words';
import * as wasHere from '../wasHereWords';
import { LIVE_COST_HEADS } from '../wasHereWords';
import { MONTH_CARD_INKS } from '../home/monthCards';
import * as compareLeaf from '../home/compareCards';
import {
  COMPARE_INCOME_KEY, COMPARE_INCOME_WORDS, COMPARE_INTRO, CompareCardsError, NET_SO_FAR_WORDS, NO_INCOME_WORDS, NOTHING_IN_DATES_WORDS, STAY_ON_ITS_ROW_WORDS, TOTAL_COST_WORDS,
  compareCardOf, incomeFailedWords, unlocatedWords,
  type CompareIncome, type CompareIncomeLine, type ComparePlace, type CompareRead,
} from '../home/compareCards';
// DATES-01 (2026-12-20): both cards read the one Dates bar, so the page's date rule is homeDates.ts's — the cards' own
// (compareParamsOf, compareDatesByPlace, compareParamsWith, CompareSide) stood in compareCards.ts until then, and the host
// took the month cards' leaf (monthLeaf, which the harness below handed it) for the word between its date boxes.
import * as datesLeaf from '../home/homeDates';
import { homeDatePairOf, homeDatesOf, homePairWith } from '../home/homeDates';
import { ANSWERS_HOME, ANSWER_READS } from '../answers'; // WORTH-01 (2026-12-20): NET_WORTH_READ left the import with the read
import { navFamilies, navRows } from '../nav';
import { TOOL_GATE } from '../offer';
import { OWNER_UTILITIES } from '../shellMenu';
import { FAMILIES, FAMILY_READS } from '../toolRegistry';
import { CompareCardsView, compareStateOf, type CompareCardState, type CompareCardView } from '@/components/home/HomeCompareCards';
import * as monthCardsHost from '@/components/home/HomeMonthCards';
import { incomeAnswerOf, readIncome } from '@/components/home/incomeReads';
import { SIGNED_OUT_WORDS, type Read } from '@/components/workbench/operations/week/weekReads';
import UtilitiesMenu from '@/components/ui/UtilitiesMenu';

const READ = 'src/lib/books/statementsRead.ts';
const ROUTE = 'src/app/api/income/route.ts';
const READER = 'src/components/home/incomeReads.ts';
const LEAF = 'src/lib/home/compareCards.ts';
const HOST = 'src/components/home/HomeCompareCards.tsx';
const PAGE = 'src/app/income/page.tsx';
const MENU = 'src/components/ui/UtilitiesMenu.tsx';
const REGISTRY = 'src/lib/toolRegistry.ts';
const LAW = 'scripts/assert-tool-registry.ts';
const count = (text: string, piece: string): number => text.split(piece).length - 1;
/** Where a piece stands in a text that holds it exactly once. */
const onceIn = (text: string, piece: string): number => {
  const at = text.indexOf(piece);
  assert.ok(at > -1, `it holds ${piece}`);
  assert.equal(text.indexOf(piece, at + 1), -1, `it holds ${piece} once`);
  return at;
};
const inOrder = (text: string, pieces: readonly string[], what: string): void => {
  let at = -1;
  for (const piece of pieces) {
    const found = text.indexOf(piece, at + 1);
    assert.ok(found > at, `${what}: ${piece} does not stand after what comes before it`);
    at = found;
  }
};

// ── A made-up ledger, and a stand-in for the database ────────────────────────

/** The caller, and another user. */
const WREN = 'user-wren';
const FINCH = 'user-finch';
/** Two Personal books of the caller's, a book of the caller's that was not asked for, and the other user's book. */
const MOSS = 'book-moss';
const FERN = 'book-fern';
const SLATE = 'book-slate';
const REED = 'book-reed';

interface Account { readonly id: string; readonly code: string; readonly name: string; readonly type: string }
interface Posting { readonly account: Account; readonly side: 'D' | 'C'; readonly cents: number }
interface Entry { readonly id: string; readonly userId: string; readonly book: string; readonly day: string; readonly reversal: boolean; readonly reversedBy: string | null; readonly source: string; readonly postings: readonly Posting[] }

/** A chart is a book's own: the same code and name in two books are two accounts. */
const account = (id: string, codeWord: string, name: string, type: string): Account => ({ id, code: codeWord, name, type });
const TILL_MOSS = account('a-till-moss', 'Q-7011', 'Tin till', 'asset');
const TILL_FERN = account('a-till-fern', 'Q-7011', 'Tin till', 'asset');
const TILL_SLATE = account('a-till-slate', 'Q-7011', 'Tin till', 'asset');
const TILL_REED = account('a-till-reed', 'Q-7011', 'Tin till', 'asset');
const KEPT_MOSS = account('a-kept-moss', 'Q-7311', 'Kept earnings', 'equity');
const KITE_MOSS = account('a-kite-moss', 'Q-7711', 'Kite lessons', 'revenue');
const KITE_FERN = account('a-kite-fern', 'Q-7711', 'Kite lessons', 'revenue');
const KITE_REED = account('a-kite-reed', 'Q-7711', 'Kite lessons', 'revenue');
const PUPPET_MOSS = account('a-puppet-moss', 'Q-7721', 'Puppet shows', 'revenue');
const WHISTLE_SLATE = account('a-whistle-slate', 'Q-7731', 'Whistle repairs', 'revenue');
const RIDDLE_MOSS = account('a-riddle-moss', 'Q-7741', 'Riddle prizes', 'revenue');
const DRUM_MOSS = account('a-drum-moss', 'Q-7811', 'Tin drum', 'expense');
/** An account whose type is none of the five the statements read. */
const SHELF_MOSS = account('a-shelf-moss', 'Q-7911', 'Odd shelf', 'curio');

const debit = (to: Account, cents: number): Posting => ({ account: to, side: 'D', cents });
const credit = (to: Account, cents: number): Posting => ({ account: to, side: 'C', cents });
/** Money in: the till debited, the income account credited. */
const sale = (income: Account, till: Account, cents: number): Posting[] => [debit(till, cents), credit(income, cents)];
const entry = (id: string, userId: string, book: string, day: string, postings: readonly Posting[], over: Partial<Pick<Entry, 'reversal' | 'reversedBy' | 'source'>> = {}): Entry =>
  ({ id, userId, book, day, reversal: false, reversedBy: null, source: 'made-up', postings, ...over });

/** 16 days, both ends counted. */
const APRIL = { from: '2033-04-05', to: '2033-04-20' } as const;
const DECEMBER = { from: '2033-12-20', to: '2033-12-31' } as const;

const LEDGER: readonly Entry[] = [
  // IN the April span: its first day, a day inside it, its last day (in the caller's other Personal book).
  entry('e-first-day', WREN, MOSS, '2033-04-05', sale(KITE_MOSS, TILL_MOSS, 41_000)),
  entry('e-inside', WREN, MOSS, '2033-04-12', sale(PUPPET_MOSS, TILL_MOSS, 9_050)),
  entry('e-last-day', WREN, FERN, '2033-04-20', sale(KITE_FERN, TILL_FERN, 12_000)),
  // A refund: the income account DEBITED.
  entry('e-refund', WREN, MOSS, '2033-04-15', [debit(KITE_MOSS, 3_500), credit(TILL_MOSS, 3_500)]),
  // An expense, and an account of a type the statements do not read.
  entry('e-drum', WREN, MOSS, '2033-04-13', [debit(DRUM_MOSS, 6_000), credit(TILL_MOSS, 6_000)]),
  entry('e-shelf', WREN, MOSS, '2033-04-14', sale(SHELF_MOSS, TILL_MOSS, 1_234)),
  // OUT: the day before the span, and the day after it.
  entry('e-day-before', WREN, MOSS, '2033-04-04', sale(PUPPET_MOSS, TILL_MOSS, 70_000)),
  entry('e-day-after', WREN, MOSS, '2033-04-21', sale(PUPPET_MOSS, TILL_MOSS, 80_000)),
  // OUT: a book that was not asked for; another user's entries — in a book of their own and, were one ever written, in the caller's.
  entry('e-other-book', WREN, SLATE, '2033-04-10', sale(WHISTLE_SLATE, TILL_SLATE, 55_500)),
  entry('e-other-user', FINCH, REED, '2033-04-10', sale(KITE_REED, TILL_REED, 99_900)),
  entry('e-other-user-here', FINCH, MOSS, '2033-04-10', sale(KITE_MOSS, TILL_MOSS, 77_700)),
  // OUT: an entry that was reversed, and its reversal.
  entry('e-reversed', WREN, MOSS, '2033-04-11', sale(PUPPET_MOSS, TILL_MOSS, 2_000), { reversedBy: 'e-reversal' }),
  entry('e-reversal', WREN, MOSS, '2033-04-11', [debit(PUPPET_MOSS, 2_000), credit(TILL_MOSS, 2_000)], { reversal: true }),
  // DECEMBER: a sale, and the year's closing entry — which zeroes the income account into equity on the year's last day.
  entry('e-riddle', WREN, MOSS, '2033-12-28', sale(RIDDLE_MOSS, TILL_MOSS, 30_000)),
  entry('e-close', WREN, MOSS, '2033-12-31', [debit(RIDDLE_MOSS, 30_000), credit(KEPT_MOSS, 30_000)], { source: 'year_end_close' }),
];

type Db = Parameters<typeof readPeriodRows>[0];
interface Asked { readonly text: string; readonly sql: string; readonly values: readonly unknown[] }

/**
 * The WHERE the read handed over, as a rule over the made-up ledger: each clause read by its own text, each ? taking the next
 * value in order. A clause this stand-in does not know is a failure — nothing is kept or dropped by a guess.
 */
function keepOf(where: { readonly sql: string; readonly values: readonly unknown[] }): (e: Entry) => boolean {
  let taken = 0;
  const take = (): unknown => {
    assert.ok(taken < where.values.length, 'a value stands for every ?');
    taken += 1;
    return where.values[taken - 1];
  };
  const rules = where.sql.split(' AND ').map((clause): ((e: Entry) => boolean) => {
    if (clause === 'je."userId" = ?') { const userId = take(); return (e) => e.userId === userId; }
    if (clause === 'je.is_reversal = false') return (e) => !e.reversal;
    if (clause === 'je.reversed_by_entry_id IS NULL') return (e) => e.reversedBy === null;
    const books = /^je\.entity_id IN \((\?(?:,\?)*)\)$/.exec(clause);
    if (books !== null) { const ids = books[1].split(',').map(() => take()); return (e) => ids.includes(e.book); }
    if (clause === 'je.date >= ?::date') { const from = String(take()); return (e) => e.day >= from; }
    if (clause === 'je.date <= ?::date') { const to = String(take()); return (e) => e.day <= to; }
    if (clause === "je.source_type <> 'year_end_close'") return (e) => e.source !== 'year_end_close';
    return assert.fail(`the stand-in knows no clause ${JSON.stringify(clause)}`);
  });
  assert.equal(taken, where.values.length, 'every value was asked for by a ?');
  return (e) => rules.every((rule) => rule(e));
}

/** A database that holds the made-up ledger: it keeps what was asked of it, and answers one row an account — its debits and credits summed, as text. */
function standIn(ledger: readonly Entry[]): { readonly db: Db; readonly asked: Asked[] } {
  const asked: Asked[] = [];
  const $queryRaw = (strings: TemplateStringsArray, ...holes: unknown[]): Promise<unknown> => {
    assert.equal(holes.length, 1, 'the query text has one hole — its WHERE');
    const where = holes[0] as { readonly sql: string; readonly values: readonly unknown[] };
    asked.push({ text: strings.join('${where}'), sql: where.sql, values: [...where.values] });
    const keep = keepOf(where);
    const sums = new Map<string, { readonly account: Account; debits: number; credits: number }>();
    for (const e of ledger.filter(keep)) {
      for (const posting of e.postings) {
        let sum = sums.get(posting.account.id);
        if (sum === undefined) {
          sum = { account: posting.account, debits: 0, credits: 0 };
          sums.set(posting.account.id, sum);
        }
        if (posting.side === 'D') sum.debits += posting.cents;
        else sum.credits += posting.cents;
      }
    }
    // By code, then by name — the query's own order; two accounts alike in both stand by their id here (SQL leaves that open).
    const rows = [...sums.values()].sort((a, b) => (a.account.code < b.account.code ? -1 : a.account.code > b.account.code ? 1 : a.account.name < b.account.name ? -1 : a.account.name > b.account.name ? 1 : a.account.id < b.account.id ? -1 : 1));
    return Promise.resolve(rows.map((sum) => ({ code: sum.account.code, name: sum.account.name, type: sum.account.type, debits: String(sum.debits), credits: String(sum.credits) })));
  };
  const entities = { findFirst: (): never => assert.fail('the span’s read asks the database for no book'), findMany: (): never => assert.fail('the span’s read asks the database for no book') };
  return { db: { $queryRaw, entities } as unknown as Db, asked };
}

/** What the April read of the two Personal books comes to: seven accounts, the two Kite lessons accounts side by side. */
const APRIL_ROWS: readonly StatementRow[] = [
  { code: 'Q-7011', name: 'Tin till', type: 'asset', debits: 12_000, credits: 0 },
  { code: 'Q-7011', name: 'Tin till', type: 'asset', debits: 51_284, credits: 9_500 },
  { code: 'Q-7711', name: 'Kite lessons', type: 'revenue', debits: 0, credits: 12_000 },
  { code: 'Q-7711', name: 'Kite lessons', type: 'revenue', debits: 3_500, credits: 41_000 },
  { code: 'Q-7721', name: 'Puppet shows', type: 'revenue', debits: 0, credits: 9_050 },
  { code: 'Q-7811', name: 'Tin drum', type: 'expense', debits: 6_000, credits: 0 },
  { code: 'Q-7911', name: 'Odd shelf', type: 'curio', debits: 0, credits: 1_234 },
];

// ── I1 · THE READ ────────────────────────────────────────────────────────────

test('I1 THE READ, by content: readPeriodRows asks the file’s summed-rows query text through summedRows (STATEMENTS-02, 2026-12-20: the file’s ONE query text until then), under the three standing filters, for the books asked for by the ENTRY’s book, between two days each cast to date, with the closing entry left out by name; an empty list of books — or an id that is no text — is thrown by name before any query; it writes nothing and looks up no book', async () => {
  const src = code(READ);
  const read = functionBody(src, 'readPeriodRows') ?? assert.fail('readPeriodRows is exported');
  // The summed rows' query text — the year's read and the span's share it (the file's ONE until STATEMENTS-02, 2026-12-20; the cash flow's lines hold the second).
  assert.equal(count(src, 'db.$queryRaw<'), 3, 'three query texts in the file — the summed rows, the cash flow’s lines, and one chart row’s lines (LINEDRILL-01, Alex, 2026-12-22)'); // LINEDRILL-01 (2026-12-22): re-pointed — 2, 'two query texts in the file', until then: readRowSpanLines lists one chart row's lines in a query of its own. STATEMENTS-02 (2026-12-20): re-pointed — 1, 'one query text in the file', until then: readCashFlowLines sums by month and chart row in a query of its own
  assert.equal(count(read, 'summedRows(db, '), 1, 'the span’s read goes through it, once');
  assert.doesNotMatch(read, /\$queryRaw|SELECT|\bJOIN\b|GROUP BY/, 'no query text of its own');
  assert.match(src, /FROM ledger_entries le\n\s*JOIN journal_entries je ON le\.journal_entry_id = je\.id\n\s*JOIN chart_of_accounts coa ON le\.account_id = coa\.id\n\s*WHERE \$\{where\}\n\s*GROUP BY coa\.id, coa\.code, coa\.name, coa\.account_type\n\s*ORDER BY coa\.code ASC, coa\.name ASC/);
  assert.doesNotMatch(src, /EXTRACT\(|JOIN entities/, 'never by month, never through the books table');
  // The three standing filters, then the books, the two days, the closing entry — one list, joined by AND.
  assert.match(read, /const rows = await summedRows\(db, Prisma\.join\(\[\s*Prisma\.sql`je\."userId" = \$\{userId\}`,\n\s*Prisma\.sql`je\.is_reversal = false`,\n\s*Prisma\.sql`je\.reversed_by_entry_id IS NULL`,\n\s*Prisma\.sql`je\.entity_id IN \(\$\{Prisma\.join\(entityIds\)\}\)`,\n\s*Prisma\.sql`je\.date >= \$\{from\}::date`,\n\s*Prisma\.sql`je\.date <= \$\{to\}::date`,\n\s*Prisma\.sql`je\.source_type <> 'year_end_close'`,\n\s*\], ' AND '\)\);/);
  assert.equal(count(read, 'Prisma.sql`'), 7, 'seven clauses, no more');
  assert.equal(count(src, 'year_end_close'), 4, 'the closing entry is named once in each read that leaves it out'); // LINEDRILL-01 (2026-12-22): re-pointed — 3 until then: readRowSpanLines leaves the closing entry out by name too. STATEMENTS-02 (2026-12-20): re-pointed — 2 until then: readOwnAccountSpanRows leaves the closing entry out by name too
  assert.match(read, /return rows\.map\(statementRowOf\);/, 'the sums are read as the year’s are');
  // An empty list, or an id that is no text, is thrown by name — before the query.
  assert.ok(onceIn(read, 'if (entityIds.length === 0) throw new Error(NO_BOOK_ASKED_WORDS);') < onceIn(read, 'const rows = await summedRows(db, '), 'the refusal stands before the query');
  assert.equal(NO_BOOK_ASKED_WORDS, 'statements: the rows of a span were asked for with no book');
  const silent = { $queryRaw: (): never => assert.fail('a refused read asks the database nothing'), entities: {} } as unknown as Db;
  await assert.rejects(readPeriodRows(silent, { userId: WREN, entityIds: [], ...APRIL }), { message: NO_BOOK_ASKED_WORDS });
  await assert.rejects(readPeriodRows(silent, { userId: WREN, entityIds: [MOSS, 7 as unknown as string], ...APRIL }), { message: 'statements: the rows of a span were asked for with a book id that is not a string — 7' });
  // It writes nothing, and asks for no book: the books are the route's to read under its gate.
  assert.doesNotMatch(src, /\.(create|createMany|update|updateMany|upsert|delete|deleteMany)\s*\(|\$executeRaw|\$transaction/, 'the file writes nothing');
  assert.doesNotMatch(read, /db\.entities|findFirst|findMany/, 'the span’s read looks up no book');
});

test('I1 THE READ, RUN over a made-up ledger: one query a read; the caller’s live entries in the books asked for, the first day and the last day in; out — the day before, the day after, a book not asked for, another user’s entries, a reversed entry and its reversal, and the closing entry', async () => {
  const { db, asked } = standIn(LEDGER);
  const rows = await readPeriodRows(db, { userId: WREN, entityIds: [MOSS, FERN], ...APRIL });
  assert.equal(asked.length, 1, 'one query');
  assert.equal(asked[0].sql, 'je."userId" = ? AND je.is_reversal = false AND je.reversed_by_entry_id IS NULL AND je.entity_id IN (?,?) AND je.date >= ?::date AND je.date <= ?::date AND je.source_type <> \'year_end_close\'');
  assert.deepEqual(asked[0].values, [WREN, MOSS, FERN, '2033-04-05', '2033-04-20'], 'the caller, the books, the two days — as values, never typed into the text');
  assert.match(asked[0].text, /WHERE \$\{where\}\n\s*GROUP BY coa\.id, coa\.code, coa\.name, coa\.account_type\n\s*ORDER BY coa\.code ASC, coa\.name ASC/);
  // Seven accounts. The till of each book; Kite lessons in each book; the refund on its debit side; the expense and the odd type as they stand.
  // 51,284 = 41,000 + 9,050 + 1,234 into the till; 9,500 = 3,500 + 6,000 out of it. None of 70,000 · 80,000 · 55,500 · 99,900 · 77,700 · 2,000 is in any sum.
  assert.deepEqual(rows, APRIL_ROWS);
  // ONE BOOK asked for: that book's entries alone.
  assert.deepEqual(await readPeriodRows(db, { userId: WREN, entityIds: [FERN], ...APRIL }), [
    { code: 'Q-7011', name: 'Tin till', type: 'asset', debits: 12_000, credits: 0 },
    { code: 'Q-7711', name: 'Kite lessons', type: 'revenue', debits: 0, credits: 12_000 },
  ]);
  assert.match(asked[1].sql, / AND je\.entity_id IN \(\?\) AND /, 'one ? a book');
  // ONE DAY: from and to the same day — that day's entries.
  assert.deepEqual(await readPeriodRows(db, { userId: WREN, entityIds: [MOSS, FERN], from: '2033-04-12', to: '2033-04-12' }), [
    { code: 'Q-7011', name: 'Tin till', type: 'asset', debits: 9_050, credits: 0 },
    { code: 'Q-7721', name: 'Puppet shows', type: 'revenue', debits: 0, credits: 9_050 },
  ]);
  // THE CLOSING ENTRY, dated the year's last day, is left out: the income it would zero stands, and the equity account it credits is not read.
  assert.deepEqual(await readPeriodRows(db, { userId: WREN, entityIds: [MOSS, FERN], ...DECEMBER }), [
    { code: 'Q-7011', name: 'Tin till', type: 'asset', debits: 30_000, credits: 0 },
    { code: 'Q-7741', name: 'Riddle prizes', type: 'revenue', debits: 0, credits: 30_000 },
  ]);
  // The other user's own read holds none of the caller's rows; days with no entry answer no row.
  assert.deepEqual(await readPeriodRows(db, { userId: FINCH, entityIds: [REED], ...APRIL }), [
    { code: 'Q-7011', name: 'Tin till', type: 'asset', debits: 99_900, credits: 0 },
    { code: 'Q-7711', name: 'Kite lessons', type: 'revenue', debits: 0, credits: 99_900 },
  ]);
  assert.deepEqual(await readPeriodRows(db, { userId: WREN, entityIds: [MOSS, FERN], from: '2033-08-01', to: '2033-08-31' }), []);
  assert.equal(asked.length, 6, 'one query a read');
});

// ── I2 · THE ROUTE ───────────────────────────────────────────────────────────

test('I2 THE ROUTE, by content: the gate first and as it stood — no verified email 401, then no user 404 — before the span is read and before any book is; spanInput, a refused span 400; the Personal books by userId and entity type, ids alone; readPeriodRows, then incomeStatementOf; five keys in the answer; no float and no rounding; a fault through failClosedResponse', () => {
  const route = code(ROUTE);
  const get = functionBody(route, 'GET') ?? assert.fail('GET is exported');
  assert.deepEqual([...route.matchAll(/export (?:async )?function (\w+)/g)].map((m) => m[1]), ['GET'], 'the route answers GET alone');
  assert.deepEqual([...route.matchAll(/from '([^']+)';/g)].map((m) => m[1]), ['next/server', '@/lib/http/failClosedResponse', '@/lib/prisma', '@/lib/cookie-auth', '@/lib/books/statements', '@/lib/books/statementsRead', '@/lib/operations/ledger'], 'its imports — the gate’s own helper, and no other gate');
  // THE GATE, as it stood, and in this order — then the span, the books, the read, the statement.
  assert.match(get, /try \{\s*const userEmail = await getVerifiedEmail\(\);\n\s*if \(!userEmail\) \{\n\s*return NextResponse\.json\(\{ error: 'Unauthorized' \}, \{ status: 401 \}\);\n\s*\}\n\s*const user = await prisma\.users\.findFirst\(\{ where: \{ email: userEmail \} \}\);\n\s*if \(!user\) \{\n\s*return NextResponse\.json\(\{ error: 'User not found' \}, \{ status: 404 \}\);\n\s*\}/, 'the gate opens the handler, as it stood'); // LOOKUP-EXACT-01 (2026-12-24): re-pointed — the user is found by equality on its address (a case-insensitive equals on it until then)
  const steps = [
    'const userEmail = await getVerifiedEmail();',
    "return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });",
    'const user = await prisma.users.findFirst(',
    "return NextResponse.json({ error: 'User not found' }, { status: 404 });",
    "const span = spanInput(request.nextUrl.searchParams.get('from'), request.nextUrl.searchParams.get('to'));",
    "if (!span.ok) return NextResponse.json({ error: 'Validation', field: span.field, message: span.message }, { status: 400 });",
    'const books = await prisma.entities.findMany({ where: { userId: user.id, entity_type: PERSONAL_BOOK }, select: { id: true } });',
    'if (books.length === 0) return NextResponse.json({ from, to, lines: [], total_cents: 0, unclassified: [] });',
    'const rows = await readPeriodRows(prisma, { userId: user.id, entityIds: books.map((book) => book.id), from, to });',
    'const statement = incomeStatementOf(rows);',
  ].map((step) => onceIn(get, step));
  assert.deepEqual(steps, [...steps].sort((a, b) => a - b), 'each step stands after the one before it');
  // Before the 401 the database is not touched; before the 404 it is asked for the caller alone.
  assert.ok(get.indexOf('prisma') > steps[0] && get.indexOf('prisma') === steps[2] + 'const user = await '.length, 'the first database call is the gate’s own lookup, after the 401');
  assert.equal(count(get.slice(0, steps[3]), 'prisma'), 1, 'nothing else is read before the 404');
  assert.equal(count(get, 'prisma.'), 2, 'two lookups — the caller, then the caller’s Personal books');
  assert.equal(count(get, 'readPeriodRows('), 1);
  assert.equal(count(get, 'incomeStatementOf('), 1);
  // THE PERSONAL BOOKS: the entity type the book's own word is keyed by.
  assert.match(route, /const PERSONAL_BOOK: keyof typeof BOOK_WORDS = 'personal';/);
  assert.equal(BOOK_WORDS.personal, 'Personal');
  // THE ANSWER: five keys — the statement's own lines, total and unclassified codes.
  const answer = /return NextResponse\.json\(\{\n([\s\S]*?)\n\s*\}\);\n\s*\} catch \(error\) \{/.exec(get) ?? assert.fail('the answer stands last in the try');
  assert.deepEqual([...answer[1].matchAll(/^\s*(\w+)[,:]/gm)].map((m) => m[1]), ['from', 'to', 'lines', 'total_cents', 'unclassified']);
  assert.match(answer[1], /lines: statement\.revenue\.map\(\(line\) => \(\{ code: line\.code, name: line\.name, cents: line\.amount \}\)\),\n\s*total_cents: statement\.totalRevenue,\n\s*unclassified: statement\.unclassified\.map\(\(account\) => account\.code\),/);
  // NO FLOAT, NO ROUNDING — the cents are the statement's own.
  assert.doesNotMatch(route, /Math\.|parseFloat|parseInt|toFixed|Number\(|\/\s*100\b|\*\s*100\b/, 'no dollars, no rounding');
  // A FAULT: failClosedResponse — the raw error stays on the server.
  assert.match(get, /\} catch \(error\) \{\n\s*return failClosedResponse\('Income GET', 'Failed to load income', error\);\n\s*\}/);
  assert.doesNotMatch(route, /console\.|error\.message|String\(error\)/);
  // THE SPAN's own rule, run: real days, in order, no longer than the limit.
  assert.deepEqual(spanInput('2033-04-05', '2033-04-20'), { ok: true, from: '2033-04-05', to: '2033-04-20' });
  const missing = spanInput(null, '2033-04-20');
  assert.ok(!missing.ok && missing.field === 'from');
  const backwards = spanInput('2033-04-20', '2033-04-05');
  assert.ok(!backwards.ok);
  assert.equal(LEDGER_SPAN_MAX_DAYS, 400);
  const tooLong = spanInput('2033-01-01', '2034-02-05');
  assert.ok(!tooLong.ok && tooLong.field === 'to', 'a span past the limit is refused');
  assert.ok(spanInput('2033-01-01', '2034-02-04').ok, 'the limit itself is taken');
});

test('I2 THE ROUTE’s one reader: across src, outside the tests, the route’s URL is typed in one file — the compare cards’ income reader', () => {
  const under = (dir: string): string[] => readdirSync(resolve(process.cwd(), dir)).flatMap((name) => {
    const rel = `${dir}/${name}`;
    if (statSync(resolve(process.cwd(), rel)).isDirectory()) return name === '__tests__' ? [] : under(rel);
    return /\.tsx?$/.test(name) ? [rel] : [];
  });
  assert.deepEqual(under('src').filter((file) => code(file).includes('/api/income')), [READER]);
});

test('I2 THE FIGURES, RUN: the read’s rows through the ONE statements function — an income line is its credits less its debits, so a refund lowers it; one account in two Personal books is one line; an expense is no income line; an account of a type the statements do not read is named and enters no total', async () => {
  const { db } = standIn(LEDGER);
  const statement = incomeStatementOf(await readPeriodRows(db, { userId: WREN, entityIds: [MOSS, FERN], ...APRIL }));
  // Kite lessons: 41,000 − 3,500 in one book, 12,000 in the other — 49,500. As credits alone it would read 53,000.
  assert.deepEqual(statement.revenue, [{ code: 'Q-7711', name: 'Kite lessons', amount: 49_500 }, { code: 'Q-7721', name: 'Puppet shows', amount: 9_050 }]);
  assert.equal(statement.totalRevenue, 58_550);
  assert.deepEqual(statement.unclassified, [{ code: 'Q-7911', name: 'Odd shelf', type: 'curio' }]);
  assert.ok(!statement.revenue.some((line) => line.code === 'Q-7811' || line.code === 'Q-7911' || line.code === 'Q-7011'), 'no expense, no odd type, no till among the income lines');
  // These are the figures the cards below are handed.
  assert.deepEqual(INCOME.lines, statement.revenue.map((line) => ({ code: line.code, name: line.name, cents: line.amount })));
  assert.equal(INCOME.total_cents, statement.totalRevenue);
  // Refunds past the income: the line goes below zero and is not made absolute.
  assert.deepEqual(incomeStatementOf([{ code: 'Q-7741', name: 'Riddle prizes', type: 'revenue', debits: 5_000, credits: 2_000 }]).revenue, [{ code: 'Q-7741', name: 'Riddle prizes', amount: -3_000 }]);
  // The closing entry out: December's income stands.
  assert.equal(incomeStatementOf(await readPeriodRows(db, { userId: WREN, entityIds: [MOSS, FERN], ...DECEMBER })).totalRevenue, 30_000);
  // Days with no entry: no line, and a total of 0 that the leaf never draws as income (I3).
  const none = incomeStatementOf([]);
  assert.deepEqual([none.revenue, none.totalRevenue, none.unclassified], [[], 0, []]);
});

// ── Made-up rows of a made-up sheet, and the income answers beside them ──────

const HORN: LedgerCoa = { account: 'Q-7821', name: 'Fog horn' };
const DRUM: LedgerCoa = { account: 'Q-7811', name: 'Tin drum' };
const STALL: LedgerCoa = { account: 'Q-7831', name: 'Marble stall' };
const HUT: LedgerCoa = { account: 'Q-7841', name: 'Reed hut' };

const AT = '2033-04-09T09:00:00.000Z';
/** A plan line of the sheet with no record: a Personal Homebase row on 2033-04-09 with no figure, unless said otherwise. */
const plan = (name: string, over: Partial<LedgerPlanRow> = {}): LedgerPlanRow => ({
  id: null, key: `routine_line:${name}:${AT}`, address: { kind: 'routine_line', id: name, instant: AT }, match: null,
  day: '2033-04-09', time: '09:00', place: null, book: BOOK_WORDS.personal, location: 'homebase', segments: null, coa: DRUM,
  vendor: null, instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: name, rating: null, note: null, plannedItems: null, itemsAt: null, notes: null, what: null, // HOST-03 (2026-12-18): and its hosted event — none here
  cents: null, outcome: null, actualCents: null, varianceCents: null, plannedMinutes: null, loggedMinutes: null,
  endDay: '2033-04-09', recurring: ONE_TIME_WORDS, frequency: null, covers: null, allDay: false, went: PLANNED_WORD, ...over,
});
/** A recorded row of the sheet: a Personal Homebase record on 2033-04-09 with no figure, unless said otherwise. */
const record = (name: string, over: Partial<LedgerRow> = {}): LedgerRow => ({
  id: `record-${name}`, key: `routine_line:${name}:${AT}`, address: { kind: 'routine_line', id: name, instant: AT }, match: null,
  day: '2033-04-09', time: '09:00', place: null, book: BOOK_WORDS.personal, location: 'homebase', segments: null, coa: DRUM,
  vendor: null, instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: name, rating: null, note: null, notes: null, what: null, // HOST-03 (2026-12-18): and its hosted event — none here
  cents: null, budgetState: 'matched', outcome: 'done', actualCents: null, varianceCents: null, plannedMinutes: null, loggedMinutes: null,
  endDay: '2033-04-09', recurring: ONE_TIME_WORDS, frequency: null, covers: null, ...over,
});

/** The sheet: a Fixed row, two Homebase rows, a Travel row. Homebase's card: 500.00 planned, 207.50 spent. Travel's: 620.00 planned, 115.00 spent. */
const SHEET: readonly LedgerSheetRow[] = [
  record('f-horn', { location: 'fixed', coa: HORN, cents: 12_000, actualCents: 11_500, varianceCents: -500 }),
  plan('h-drum', { coa: DRUM, cents: 30_000 }),
  record('h-stall', { coa: STALL, cents: 8_000, actualCents: 9_250, varianceCents: 1_250 }),
  plan('t-drum', { location: 'travel', coa: DRUM, cents: 50_000 }),
];
type Span = { readonly from: string; readonly to: string };
const readOf = (sheet: readonly LedgerSheetRow[], span: Span = APRIL): CompareRead => ({ from: span.from, to: span.to, sheet });
/** An income answer over a span: its lines, their sum, and the codes of the accounts the statements do not read. */
const incomeOf = (lines: readonly CompareIncomeLine[], unclassified: readonly string[] = [], span: Span = APRIL): CompareIncome =>
  ({ from: span.from, to: span.to, lines, total_cents: lines.reduce((sum, line) => sum + line.cents, 0), unclassified });
/** The April income of I2: two lines, 585.50 in all. */
const INCOME = incomeOf([{ code: 'Q-7711', name: 'Kite lessons', cents: 49_500 }, { code: 'Q-7721', name: 'Puppet shows', cents: 9_050 }]);
const NO_INCOME = incomeOf([]);
const NO_FIGURE = { cents: null, text: BLANK };
const refuses = (run: () => unknown, codeWord: string, message: string): void => {
  assert.throws(run, (e: unknown) => e instanceof CompareCardsError && e.code === codeWord && e.message === message, message);
};

// ── I3 · THE LEAF ────────────────────────────────────────────────────────────

test('I3 THE LEAF — the income group and the bar: the income group stands first, one row for each line of the answer in the answer’s order — its name, no figure under Budget, its cents under Actual, no ink; the cost groups, the bar’s parts, the headline and its note are what they are with no income at all; no part of the bar is an income line', () => {
  const card = compareCardOf(readOf(SHEET), 'homebase', INCOME);
  const bare = compareCardOf(readOf(SHEET), 'homebase', NO_INCOME);
  assert.deepEqual([COMPARE_INCOME_KEY, COMPARE_INCOME_WORDS], ['income', 'Income']);
  assert.deepEqual(card.groups.map((g) => [g.key, g.name]), [['income', 'Income'], ['fixed', 'Fixed'], ['homebase', 'Homebase']]);
  assert.deepEqual(card.groups[0].rows, [
    { code: 'income:Q-7711', name: 'Kite lessons', budget: NO_FIGURE, actual: { cents: 49_500, text: '$495.00' }, ink: null },
    { code: 'income:Q-7721', name: 'Puppet shows', budget: NO_FIGURE, actual: { cents: 9_050, text: '$90.50' }, ink: null },
  ]);
  // The answer's own order: the leaf does not sort the lines again.
  const turned = compareCardOf(readOf(SHEET), 'homebase', incomeOf([...INCOME.lines].reverse()));
  assert.deepEqual(turned.groups[0].rows.map((row) => row.name), ['Puppet shows', 'Kite lessons']);
  // THE COSTS do not move: the same cost groups, the same bar, the same headline — with the income or without it.
  assert.deepEqual(card.groups.slice(1), bare.groups);
  assert.deepEqual(card.parts, bare.parts);
  for (const key of ['place', 'label', 'from', 'to', 'days', 'budgetCents', 'actualCents', 'monthCents', 'dayCents', 'big', 'unit', 'note', 'stay', 'unlocatedRows', 'unlocated'] as const) {
    assert.deepEqual(card[key], bare[key], `${key} is the costs’ alone`);
  }
  // 50,000 over 16 days: 18,250,000 ÷ 192 = 95,052.08 → 950.52 a month; 3,125 a day.
  assert.deepEqual([card.days, card.budgetCents, card.actualCents, card.big, card.unit, card.note], [16, 50_000, 20_750, '$950.52', 'a month', '$31.25 a day · $500.00 over the period · spent $207.50 so far']);
  // THE BAR: the cost lines with a budget above 0, in drawn order — and no income line, though the income is the largest figure on the card.
  assert.deepEqual(card.parts.map((part) => [part.cents, part.ink]), [[12_000, MONTH_CARD_INKS[0]], [30_000, MONTH_CARD_INKS[1]], [8_000, MONTH_CARD_INKS[2]]]);
  const costRows = card.groups.slice(1).flatMap((g) => g.rows);
  assert.deepEqual(card.parts.map((part) => part.code), costRows.map((row) => row.code), 'every part is a cost line’s');
  assert.ok(card.parts.every((part) => !part.code.startsWith('income:')), 'no part is an income line’s');
  assert.deepEqual(costRows.map((row) => [row.name, row.ink]), [['Fog horn', MONTH_CARD_INKS[0]], ['Tin drum', MONTH_CARD_INKS[1]], ['Marble stall', MONTH_CARD_INKS[2]]], 'the dots are the cost lines’');
  // The Travel card over the same answer: its own costs, the same income rows.
  const road = compareCardOf(readOf(SHEET), 'travel', INCOME);
  assert.deepEqual(road.groups.map((g) => g.key), ['income', 'fixed', 'travel']);
  assert.deepEqual(road.groups[0], card.groups[0]);
  assert.deepEqual([road.budgetCents, road.actualCents, road.big], [62_000, 11_500, '$1,178.65']);
});

test('I3 THE LEAF — the totals: Total cost, then Net so far; the net is the income less what is spent ONLY when both are known — with no income line it is no figure (never the cost with a minus), with nothing spent it is no figure (never the income); below zero it keeps its minus; and a 0 on either side is a figure', () => {
  const card = compareCardOf(readOf(SHEET), 'homebase', INCOME);
  assert.deepEqual([TOTAL_COST_WORDS, NET_SO_FAR_WORDS], ['Total cost', 'Net so far']);
  // BOTH KNOWN: 58,550 − 20,750.
  assert.deepEqual(card.totals, [
    { name: 'Total cost', budget: { cents: 50_000, text: '$500.00' }, actual: { cents: 20_750, text: '$207.50' } },
    { name: 'Net so far', budget: NO_FIGURE, actual: { cents: 37_800, text: '$378.00' } },
  ]);
  assert.deepEqual([card.incomeCents, card.netCents], [58_550, 37_800]);
  const road = compareCardOf(readOf(SHEET), 'travel', INCOME);
  assert.deepEqual(road.totals[1], { name: 'Net so far', budget: NO_FIGURE, actual: { cents: 47_050, text: '$470.50' } });
  // NO INCOME LINE: no income figure and no net — the cost stands alone, and is not drawn again with a minus.
  const bare = compareCardOf(readOf(SHEET), 'homebase', NO_INCOME);
  assert.deepEqual([bare.incomeCents, bare.actualCents, bare.netCents], [null, 20_750, null]);
  assert.deepEqual(bare.totals, [
    { name: 'Total cost', budget: { cents: 50_000, text: '$500.00' }, actual: { cents: 20_750, text: '$207.50' } },
    { name: 'Net so far', budget: NO_FIGURE, actual: NO_FIGURE },
  ]);
  // NOTHING SPENT: no actual and no net — the income is not drawn again as the net.
  const planned = compareCardOf(readOf([plan('h-drum', { coa: DRUM, cents: 30_000 })]), 'homebase', INCOME);
  assert.deepEqual([planned.incomeCents, planned.actualCents, planned.netCents], [58_550, null, null]);
  assert.deepEqual(planned.totals[1], { name: 'Net so far', budget: NO_FIGURE, actual: NO_FIGURE });
  // BELOW ZERO: 15,125 − 20,750.
  const lean = compareCardOf(readOf(SHEET), 'homebase', incomeOf([{ code: 'Q-7711', name: 'Kite lessons', cents: 15_125 }]));
  assert.deepEqual(lean.totals[1].actual, { cents: -5_625, text: '-$56.25' });
  // A 0 IS A FIGURE, on either side: an income line of 0 is income known; 0 spent is spent known.
  const zeroIn = compareCardOf(readOf(SHEET), 'homebase', incomeOf([{ code: 'Q-7741', name: 'Riddle prizes', cents: 0 }]));
  assert.deepEqual([zeroIn.incomeCents, zeroIn.netCents, zeroIn.noIncome], [0, -20_750, null]);
  assert.deepEqual(zeroIn.groups[0].rows[0].actual, { cents: 0, text: '$0.00' });
  assert.deepEqual(zeroIn.totals[1].actual, { cents: -20_750, text: '-$207.50' });
  const zeroOut = compareCardOf(readOf([record('h-free', { coa: STALL, actualCents: 0 })]), 'homebase', INCOME);
  assert.deepEqual([zeroOut.actualCents, zeroOut.netCents], [0, 58_550]);
  assert.deepEqual(zeroOut.totals[1].actual, { cents: 58_550, text: '$585.50' });
  // An income line below zero — refunds past the income — keeps its sign in its row and in the net.
  const refunded = compareCardOf(readOf(SHEET), 'homebase', incomeOf([{ code: 'Q-7741', name: 'Riddle prizes', cents: -3_000 }]));
  assert.deepEqual(refunded.groups[0].rows[0].actual, { cents: -3_000, text: '-$30.00' });
  assert.deepEqual(refunded.totals[1].actual, { cents: -23_750, text: '-$237.50' });
});

test('I3 THE LEAF — no income, the unread types, the span: an answer with no income line draws no income group and says NO_INCOME_WORDS; a card of income alone is not an empty card; the accounts whose type the statements do not read are said in the statements’ own sentence; an income answered over another span is refused by name; and a figure that is not known is never turned into a 0', () => {
  const card = compareCardOf(readOf(SHEET), 'homebase', INCOME);
  const bare = compareCardOf(readOf(SHEET), 'homebase', NO_INCOME);
  assert.equal(NO_INCOME_WORDS, 'No income in your books for these dates');
  assert.deepEqual(bare.groups.map((g) => g.key), ['fixed', 'homebase'], 'no income group');
  assert.deepEqual([bare.noIncome, card.noIncome], [NO_INCOME_WORDS, null]);
  // NOTHING AT ALL: the card's own words for its ledger, and the no-income words too — and no figure anywhere.
  const empty = compareCardOf(readOf([]), 'travel', NO_INCOME);
  assert.deepEqual([empty.nothing, empty.noIncome, empty.groups, empty.parts], [NOTHING_IN_DATES_WORDS, NO_INCOME_WORDS, [], []]);
  assert.deepEqual(empty.totals.map((total) => [total.name, total.budget, total.actual]), [['Total cost', NO_FIGURE, NO_FIGURE], ['Net so far', NO_FIGURE, NO_FIGURE]]);
  // INCOME ALONE: a group is drawn, so the card does not say it is empty — and with nothing spent its net is no figure.
  const incomeAlone = compareCardOf(readOf([]), 'travel', INCOME);
  assert.deepEqual([incomeAlone.groups.map((g) => g.key), incomeAlone.nothing, incomeAlone.noIncome, incomeAlone.parts], [['income'], null, null, []]);
  assert.deepEqual([incomeAlone.incomeCents, incomeAlone.actualCents, incomeAlone.netCents], [58_550, null, null]);
  // THE UNREAD TYPES: the statements' own sentence, each code once.
  assert.equal(card.unclassified, null);
  assert.equal(compareCardOf(readOf(SHEET), 'homebase', incomeOf(INCOME.lines, ['Q-7911'])).unclassified, '1 account carries a type the statements do not read: Q-7911');
  assert.equal(compareCardOf(readOf(SHEET), 'homebase', incomeOf([], ['Q-7911', 'Q-7921'])).unclassified, '2 accounts carry a type the statements do not read: Q-7911, Q-7921');
  assert.equal(compareCardOf(readOf(SHEET), 'homebase', incomeOf([], ['Q-7911', 'Q-7921'])).unclassified, unclassifiedWords(['Q-7911', 'Q-7921']));
  // THE SPAN: the income must be answered over the read's own from → to.
  refuses(() => compareCardOf(readOf(SHEET), 'homebase', incomeOf(INCOME.lines, [], { from: '2033-04-05', to: '2033-04-19' })), 'bad-span', 'COMPARE CARDS: the income answered "2033-04-05" → "2033-04-19" — not the read\'s own 2033-04-05 → 2033-04-20');
  refuses(() => compareCardOf(readOf(SHEET), 'travel', incomeOf([], [], { from: '2033-04-06', to: '2033-04-20' })), 'bad-span', 'COMPARE CARDS: the income answered "2033-04-06" → "2033-04-20" — not the read\'s own 2033-04-05 → 2033-04-20');
  // BY SOURCE: the income is required, and no unknown figure is made a 0.
  const leaf = code(LEAF);
  assert.match(leaf, /export function compareCardOf\(answer: CompareRead, place: ComparePlace, income: CompareIncome\): CompareCard \{/, 'the income is a required argument — no default');
  assert.doesNotMatch(leaf, /\?\?\s*0(?![.\d])|\|\|\s*0(?![.\d])/, 'no ?? 0, no || 0');
  assert.ok(leaf.includes('const incomeCents = income.lines.length > 0 ? income.total_cents : null;') && leaf.includes('const netCents = incomeCents !== null && actualCents !== null ? incomeCents - actualCents : null;'));
  assert.doesNotMatch(leaf, /prisma|\bfetch\(|new Date\b|Date\.now|process\.env|from 'react'|useState|useEffect|window\.|document\./, 'the leaf stays pure');
});

// ── I4 · THE HOST ────────────────────────────────────────────────────────────

const TODAY = '2033-04-09';
// DATES-01 (2026-12-20): the one pair of the Dates bar, which both cards read. Each card's own pair stood here until then
// (homeFrom=2033-04-05&homeTo=2033-04-20&travelFrom=2033-06-01&travelTo=2033-06-30), with Travel's own span (JUNE).
const QUERY = 'from=2033-04-05&to=2033-04-20';
const SHEET_FAILED = ledgerFailedWords('made-up words of the sheet');
const INCOME_FAILED = incomeFailedWords('made-up words of the books');

test('I4 THE HOST — what two reads come to: refused dates read nothing; a card is reading until BOTH reads have answered, whichever is first and whatever it says; both ok — the leaf’s card of the two; one failed — that read’s words alone; both failed — both, the sheet’s first; and a failed card holds nothing of either read', () => {
  // DATES-01 (2026-12-20): the page's one dates and the card's place, handed beside them — a card's own dates until then.
  const dates = homeDatesOf(homeDatePairOf(new URLSearchParams(QUERY)), TODAY);
  const sheetOk: Read<CompareRead> = { ok: true, value: readOf(SHEET) };
  const incomeOk: Read<CompareIncome> = { ok: true, value: INCOME };
  const sheetFailed: Read<CompareRead> = { ok: false, words: SHEET_FAILED };
  const incomeFailed: Read<CompareIncome> = { ok: false, words: INCOME_FAILED };
  // READING until both — an answer that came first, ok or failed, draws nothing yet.
  for (const [read, income] of [[null, null], [sheetOk, null], [null, incomeOk], [sheetFailed, null], [null, incomeFailed]] as const) {
    assert.deepEqual(compareStateOf('homebase', dates, read, income), { kind: 'reading' });
  }
  // BOTH OK: the leaf's card, of this card's place.
  assert.deepEqual(compareStateOf('homebase', dates, sheetOk, incomeOk), { kind: 'ok', card: compareCardOf(readOf(SHEET), 'homebase', INCOME) });
  // FAILED: the words of each read that failed — the sheet's first — and nothing else.
  assert.deepEqual(compareStateOf('homebase', dates, sheetFailed, incomeOk), { kind: 'failed', words: [SHEET_FAILED] });
  assert.deepEqual(compareStateOf('homebase', dates, sheetOk, incomeFailed), { kind: 'failed', words: [INCOME_FAILED] });
  assert.deepEqual(compareStateOf('homebase', dates, sheetFailed, incomeFailed), { kind: 'failed', words: [SHEET_FAILED, INCOME_FAILED] });
  assert.deepEqual([SHEET_FAILED, INCOME_FAILED], ['The ledger could not be read — made-up words of the sheet', 'Your income could not be read — made-up words of the books']);
  // REFUSED dates read nothing, whatever is handed in.
  const refused = homeDatesOf(homeDatePairOf(new URLSearchParams('from=2033-04-20&to=2033-04-05')), TODAY);
  assert.deepEqual([compareStateOf('homebase', refused, null, null), compareStateOf('homebase', refused, sheetOk, incomeOk), compareStateOf('travel', refused, sheetFailed, incomeFailed)], [{ kind: 'refused' }, { kind: 'refused' }, { kind: 'refused' }]);
  // BY SOURCE: the card is the leaf's of BOTH values, only when both are ok — no value is made up for a read that failed.
  const state = functionBody(code(HOST), 'compareStateOf') ?? assert.fail('compareStateOf is exported');
  assert.ok(state.includes('if (read === null || income === null) return { kind: \'reading\' };'));
  assert.ok(state.includes('if (read.ok && income.ok) return { kind: \'ok\', card: compareCardOf(read.value, place, income.value) };')); // DATES-01: the place handed in — dates.place until then
  assert.equal(count(state, 'compareCardOf('), 1);
  assert.doesNotMatch(state, /lines:|total_cents|unclassified|\?\?|\? income\.value|\? read\.value/, 'no income and no sheet made up in the host');
});

test('I4 THE HOST — the reader: readIncome asks GET /api/income with the card’s from and to, through the week’s reader; an answer is ok only when it is the answer to what was asked and whole — its span, its lines each a code, a name and whole cents, its total, its list of codes; anything else, and every failure of the request, is said through incomeFailedWords', async () => {
  const ok = { from: '2033-04-05', to: '2033-04-20', lines: [{ code: 'Q-7711', name: 'Kite lessons', cents: 49_500 }, { code: 'Q-7721', name: 'Puppet shows', cents: 9_050 }], total_cents: 58_550, unclassified: ['Q-7911'] };
  const answered = (value: Record<string, unknown>): Read<Record<string, unknown>> => ({ ok: true, value });
  const failedWith = (read: Read<unknown>): string => (read.ok ? assert.fail('the answer was taken') : read.words);
  // WHOLE: taken — its five keys and nothing else of the answer.
  assert.deepEqual(incomeAnswerOf(answered({ ...ok, extra: 'a key the cards do not read' }), '2033-04-05', '2033-04-20'), { ok: true, value: ok });
  assert.deepEqual(incomeAnswerOf(answered({ ...ok, lines: [], total_cents: 0, unclassified: [] }), '2033-04-05', '2033-04-20'), { ok: true, value: { ...ok, lines: [], total_cents: 0, unclassified: [] } });
  // NOT WHOLE, each by name.
  assert.equal(failedWith(incomeAnswerOf(answered(ok), '2033-04-05', '2033-04-19')), 'Your income could not be read — the income came back for "2033-04-05" → "2033-04-20", not the 2033-04-05 → 2033-04-19 that was asked');
  assert.equal(failedWith(incomeAnswerOf(answered({ ...ok, lines: 'two' }), '2033-04-05', '2033-04-20')), 'Your income could not be read — the income came back without its lines');
  for (const bad of [{ code: 'Q-7721', name: 'Puppet shows', cents: 90.5 }, { code: 'Q-7721', name: 'Puppet shows', cents: '9050' }, { code: 'Q-7721', cents: 9_050 }, { code: 7721, name: 'Puppet shows', cents: 9_050 }, null]) {
    assert.equal(failedWith(incomeAnswerOf(answered({ ...ok, lines: [ok.lines[0], bad] }), '2033-04-05', '2033-04-20')), 'Your income could not be read — the income came back with a line that is not a code, a name and whole cents — line 2 of 2');
  }
  for (const total of [585.5, '58550', null, undefined]) {
    assert.equal(failedWith(incomeAnswerOf(answered({ ...ok, total_cents: total }), '2033-04-05', '2033-04-20')), 'Your income could not be read — the income came back without its total in whole cents');
  }
  for (const unclassified of [undefined, 'Q-7911', [7911]]) {
    assert.equal(failedWith(incomeAnswerOf(answered({ ...ok, unclassified }), '2033-04-05', '2033-04-20')), 'Your income could not be read — the income came back without the list of the accounts whose type the statements do not read');
  }
  // An answer in the shape the route gave before — dollars by code and by month — is not an income answer.
  assert.ok(!incomeAnswerOf(answered({ byCode: [{ code: 'Q-7711', name: 'Kite lessons', total: 495 }], summary: { total: 585.5 } }), '2033-04-05', '2033-04-20').ok);
  // The request's own failure keeps its words, under the income's.
  assert.deepEqual(incomeAnswerOf({ ok: false, words: 'made-up words' }, '2033-04-05', '2033-04-20'), { ok: false, words: 'Your income could not be read — made-up words' });

  // THROUGH THE WEEK'S READER — one request, to the route, with the two days.
  const realFetch = globalThis.fetch;
  const sent: string[] = [];
  let reply: () => Response = () => assert.fail('no reply was set');
  globalThis.fetch = (async (url: string) => { sent.push(url); return reply(); }) as typeof fetch;
  const json = (status: number, body: unknown): Response => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  try {
    reply = () => json(200, ok);
    assert.deepEqual(await readIncome('2033-04-05', '2033-04-20'), { ok: true, value: ok });
    assert.deepEqual(sent, ['/api/income?from=2033-04-05&to=2033-04-20']);
    reply = () => json(401, { error: 'Unauthorized' });
    assert.deepEqual(await readIncome('2033-04-05', '2033-04-20'), { ok: false, words: incomeFailedWords(SIGNED_OUT_WORDS) });
    reply = () => json(400, { error: 'Validation', field: 'to', message: 'made-up words of a refused span' });
    assert.deepEqual(await readIncome('2033-04-05', '2035-04-20'), { ok: false, words: 'Your income could not be read — Validation: made-up words of a refused span' });
    reply = () => json(500, { error: 'Failed to load income' });
    assert.deepEqual(await readIncome('2033-04-05', '2033-04-20'), { ok: false, words: 'Your income could not be read — Failed to load income' });
    reply = () => { throw new Error('made-up outage'); };
    assert.deepEqual(await readIncome('2033-04-05', '2033-04-20'), { ok: false, words: 'Your income could not be read — the request did not reach the server: made-up outage' });
    assert.equal(sent.length, 5, 'one request a read');
  } finally {
    globalThis.fetch = realFetch;
  }
  // BY SOURCE: the reader goes through readJson and makes no request of its own.
  const reader = code(READER);
  assert.match(reader, /import \{ readJson, type Read \} from '@\/components\/workbench\/operations\/week\/weekReads';/);
  assert.ok(reader.includes('return incomeAnswerOf(await readJson(`/api/income?${new URLSearchParams({ from, to }).toString()}`), from, to);'));
  assert.doesNotMatch(reader, /\bfetch\(|XMLHttpRequest|axios|\?\?\s*0|\|\|\s*0/, 'no request of its own, no figure filled in');
});

// A stand-in for React's state and effects — enough to run the host's own code: a cell a useState, an effect run after the
// render when a dependency changed (Object.is), its cleanup first. Nothing is drawn; the host's answer is the element it returns.
function standInReact(): { readonly useState: (init: unknown) => [unknown, (next: unknown) => void]; readonly useEffect: (run: () => unknown, deps: readonly unknown[]) => void; readonly render: <T>(component: () => T) => T } {
  const cells: unknown[] = [];
  const effects: Array<{ readonly deps: readonly unknown[]; readonly cleanup: (() => void) | null }> = [];
  let cell = 0;
  let effect = 0;
  let queued: Array<() => void> = [];
  let dirty = false;
  const useState = (init: unknown): [unknown, (next: unknown) => void] => {
    const at = cell;
    cell += 1;
    if (at === cells.length) cells.push(typeof init === 'function' ? (init as () => unknown)() : init);
    return [cells[at], (next: unknown): void => {
      assert.notEqual(typeof next, 'function', 'the stand-in holds values, not updaters');
      cells[at] = next;
      dirty = true;
    }];
  };
  const useEffect = (run: () => unknown, deps: readonly unknown[]): void => {
    const at = effect;
    effect += 1;
    const held = at < effects.length ? effects[at] : null;
    if (held !== null && held.deps.length === deps.length && held.deps.every((dep, i) => Object.is(dep, deps[i]))) return;
    queued.push(() => {
      if (held !== null && held.cleanup !== null) held.cleanup();
      const cleanup = run();
      effects[at] = { deps, cleanup: typeof cleanup === 'function' ? (cleanup as () => void) : null };
    });
  };
  /** Render until nothing is left to do: the effects of a render run after it, and a state they set renders again. */
  const render = <T>(component: () => T): T => {
    for (let turn = 0; turn < 12; turn += 1) {
      cell = 0;
      effect = 0;
      dirty = false;
      const out = component();
      const run = queued;
      queued = [];
      for (const effectRun of run) effectRun();
      if (!dirty) return out;
    }
    return assert.fail('the host did not settle');
  };
  return { useState, useEffect, render };
}

interface HostAsk { readonly reader: 'sheet' | 'income'; readonly from: string; readonly to: string; readonly answer: (read: unknown) => void }
/** DATES-01 (2026-12-20): the cards alone — the view's date handler (onDate) stood beside them until then. */
interface HostDrawn { readonly props: { readonly cards: readonly CompareCardView[] } }

/**
 * The host's own code, run: its imports handed in — React's state and effects, the URL, today and the two readers as stand-ins; the leaves and the words as they are.
 * DATES-01 (2026-12-20): move(query) stands for the Dates bar's own replace — the address the host reads through useSearchParams moves, and the next draw reads it;
 * replaced holds what the host itself wrote to the address, which is nothing now (it wrote its cards' dates until then).
 */
function hostOver(query: string): { readonly draw: () => HostDrawn | null; readonly move: (next: string) => void; readonly asked: HostAsk[]; readonly replaced: string[]; readonly required: string[] } {
  const react = standInReact();
  const asked: HostAsk[] = [];
  const replaced: string[] = [];
  let address = query;
  const readerOf = (reader: 'sheet' | 'income') => (from: string, to: string): Promise<unknown> => new Promise((answer) => { asked.push({ reader, from, to, answer }); });
  const location = { search: `?${query}`, pathname: '/home', hash: '' };
  const browser = {
    location,
    history: { replaceState: (_state: unknown, _title: string, url: string): void => {
      replaced.push(url);
      location.search = url.includes('?') ? url.slice(url.indexOf('?')) : '';
    } },
  };
  const modules: Readonly<Record<string, unknown>> = {
    react: { useState: react.useState, useEffect: react.useEffect },
    'next/navigation': { useSearchParams: (): URLSearchParams => new URLSearchParams(address) },
    '@/components/home/HomeMonthCards': monthCardsHost,
    '@/components/home/incomeReads': { readIncome: readerOf('income') },
    '@/components/workbench/operations/ledger/ledgerReads': { readLedger: readerOf('sheet') },
    '@/lib/home/compareCards': compareLeaf,
    '@/lib/home/homeDates': datesLeaf,
    '@/lib/localToday': { localToday: (): string => TODAY },
    '@/lib/operations/ledger': ledgerLeaf,
    '@/lib/wasHereWords': wasHere,
  };
  const required: string[] = [];
  const hand = (name: string): unknown => {
    required.push(name);
    if (!Object.hasOwn(modules, name)) assert.fail(`the host imports ${name}, and this test hands it no such thing`);
    return modules[name];
  };
  const js = ts.transpileModule(code(HOST), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React } }).outputText;
  const exported: { default?: () => HostDrawn | null } = {};
  new Function('require', 'exports', 'React', 'window', js)(hand, exported, React, browser);
  const Host = exported.default ?? assert.fail('the host has a default export');
  const move = (next: string): void => {
    address = next;
    location.search = `?${next}`;
  };
  return { draw: () => react.render(Host), move, asked, replaced, required };
}
/** Every promise that is ready runs to its end. */
const settled = (): Promise<void> => new Promise((done) => { setImmediate(done); });
const kindsOf = (drawn: HostDrawn | null): string[] => (drawn ?? assert.fail('the host drew nothing')).props.cards.map((card) => `${card.place}:${card.state.kind}`);
const stateOf = (drawn: HostDrawn | null, place: ComparePlace): CompareCardState =>
  ((drawn ?? assert.fail('the host drew nothing')).props.cards.find((card) => card.place === place) ?? assert.fail(`no ${place} card`)).state;
const asks = (asked: readonly HostAsk[]): string[] => asked.map((ask) => `${ask.reader} ${ask.from} → ${ask.to}`);

test('I4 THE HOST, RUN — its own code over stand-ins for React, the URL and the two readers: it reads twice for a card, both cards on the one Dates bar’s dates (DATES-01, 2026-12-20 — each card on its own dates until then); a card is reading until both of its reads answer; the other card’s answers do not move it; a change of the bar’s dates reads both cards’ two again, and the cards write no address; the answers of the old dates are not drawn under the new ones', async () => {
  const host = hostOver(QUERY);
  // The first draw: the browser's today is read, then four reads start — the sheet and the income of each card, both on the bar's one pair.
  let drawn = host.draw();
  assert.deepEqual(asks(host.asked), ['sheet 2033-04-05 → 2033-04-20', 'sheet 2033-04-05 → 2033-04-20', 'income 2033-04-05 → 2033-04-20', 'income 2033-04-05 → 2033-04-20']);
  assert.deepEqual(kindsOf(drawn), ['homebase:reading', 'travel:reading']);
  // Homebase's sheet answers: still reading — its income has not.
  host.asked[0].answer({ ok: true, value: readOf(SHEET) });
  await settled();
  drawn = host.draw();
  assert.deepEqual(kindsOf(drawn), ['homebase:reading', 'travel:reading']);
  // Homebase's income answers: its card, of both. Travel is still reading — Homebase's answers are not its own.
  host.asked[2].answer({ ok: true, value: INCOME });
  await settled();
  drawn = host.draw();
  assert.deepEqual(kindsOf(drawn), ['homebase:ok', 'travel:reading']);
  assert.deepEqual(stateOf(drawn, 'homebase'), { kind: 'ok', card: compareCardOf(readOf(SHEET), 'homebase', INCOME) });
  // Travel: its income answers first and well, then its sheet fails — failed, in the sheet's words alone.
  host.asked[3].answer({ ok: true, value: INCOME });
  await settled();
  assert.deepEqual(kindsOf(host.draw()), ['homebase:ok', 'travel:reading']);
  host.asked[1].answer({ ok: false, words: SHEET_FAILED });
  await settled();
  drawn = host.draw();
  assert.deepEqual(stateOf(drawn, 'travel'), { kind: 'failed', words: [SHEET_FAILED] });
  assert.equal(host.asked.length, 4, 'no read was asked again');
  // A CHANGE OF THE BAR'S DATES (DATES-01, 2026-12-20 — the bar's own replace, which move stands for; a change of one card's
  // own dates until then, which read that card's two alone): both cards' two reads again, on the new pair — and no address
  // written by the cards.
  host.move('from=2033-04-05&to=2033-07-15');
  drawn = host.draw();
  assert.deepEqual(asks(host.asked.slice(4)), ['sheet 2033-04-05 → 2033-07-15', 'sheet 2033-04-05 → 2033-07-15', 'income 2033-04-05 → 2033-07-15', 'income 2033-04-05 → 2033-07-15']);
  assert.deepEqual(host.replaced, [], 'the cards write no address — the bar does');
  assert.deepEqual(kindsOf(drawn), ['homebase:reading', 'travel:reading'], 'the answers of the old dates are not drawn under the new ones');
  // Both of Travel's reads fail — the income's answer first: both are said, the sheet's first.
  host.asked[7].answer({ ok: false, words: INCOME_FAILED });
  await settled();
  assert.deepEqual(kindsOf(host.draw()), ['homebase:reading', 'travel:reading']);
  host.asked[5].answer({ ok: false, words: SHEET_FAILED });
  await settled();
  assert.deepEqual(stateOf(host.draw(), 'travel'), { kind: 'failed', words: [SHEET_FAILED, INCOME_FAILED] });
  // Homebase's sheet answers well and its income fails — failed, in the income's words alone.
  host.asked[4].answer({ ok: true, value: readOf(SHEET, { from: '2033-04-05', to: '2033-07-15' }) });
  host.asked[6].answer({ ok: false, words: INCOME_FAILED });
  await settled();
  drawn = host.draw();
  assert.deepEqual(kindsOf(drawn), ['homebase:failed', 'travel:failed']);
  assert.deepEqual(stateOf(drawn, 'homebase'), { kind: 'failed', words: [INCOME_FAILED] });
  // AN ANSWER THAT COMES LATE — after the bar's dates moved on — is dropped: the cards wait for the reads of the dates the bar holds.
  host.move('from=2033-04-02&to=2033-04-20');
  host.draw();
  host.move('from=2033-04-03&to=2033-04-20');
  drawn = host.draw();
  assert.deepEqual(asks(host.asked.slice(8)), [
    'sheet 2033-04-02 → 2033-04-20', 'sheet 2033-04-02 → 2033-04-20', 'income 2033-04-02 → 2033-04-20', 'income 2033-04-02 → 2033-04-20',
    'sheet 2033-04-03 → 2033-04-20', 'sheet 2033-04-03 → 2033-04-20', 'income 2033-04-03 → 2033-04-20', 'income 2033-04-03 → 2033-04-20',
  ]);
  const early = { from: '2033-04-02', to: '2033-04-20' } as const;
  const late = { from: '2033-04-03', to: '2033-04-20' } as const;
  for (const at of [8, 9]) host.asked[at].answer({ ok: true, value: readOf(SHEET, early) });
  for (const at of [10, 11]) host.asked[at].answer({ ok: true, value: incomeOf(INCOME.lines, [], early) });
  await settled();
  assert.deepEqual(kindsOf(host.draw()), ['homebase:reading', 'travel:reading']);
  for (const at of [12, 13]) host.asked[at].answer({ ok: true, value: readOf(SHEET, late) });
  for (const at of [14, 15]) host.asked[at].answer({ ok: true, value: incomeOf(INCOME.lines, [], late) });
  await settled();
  drawn = host.draw();
  assert.deepEqual(stateOf(drawn, 'homebase'), { kind: 'ok', card: compareCardOf(readOf(SHEET, late), 'homebase', incomeOf(INCOME.lines, [], late)) });
  assert.deepEqual(stateOf(drawn, 'travel'), { kind: 'ok', card: compareCardOf(readOf(SHEET, late), 'travel', incomeOf(INCOME.lines, [], late)) });
  assert.equal(host.asked.length, 16, 'four reads for each change of the bar’s dates — two a card — and no other');
  assert.deepEqual(host.replaced, [], 'and still no address written by the cards');
  // What the host imports: the two readers, the leaves, the words — and nothing that reaches the network. DATES-01: the
  // dates leaf in place of the month cards' leaf, whose join word stood between a card's two boxes until then.
  assert.deepEqual([...new Set(host.required)].sort(), ['@/components/home/HomeMonthCards', '@/components/home/incomeReads', '@/components/workbench/operations/ledger/ledgerReads', '@/lib/home/compareCards', '@/lib/home/homeDates', '@/lib/localToday', '@/lib/operations/ledger', '@/lib/wasHereWords', 'next/navigation', 'react']);
});

test('I4 THE HOST, by source: one call of each reader, each in its own hook hung on its own from and to; a card’s two hooks are handed the one Dates bar’s span (DATES-01, 2026-12-20 — that card’s own dates until then); the card’s state is worked out of its own two reads; and the host makes no request of its own', () => {
  const host = code(HOST);
  assert.deepEqual([count(host, 'readLedger('), count(host, 'readIncome(')], [1, 1], 'one call of each reader');
  assert.match(host, /import \{ readIncome, type IncomeAnswer \} from '@\/components\/home\/incomeReads';/);
  const sheetHook = host.slice(onceIn(host, 'function useCompareRead('), onceIn(host, 'function useIncomeRead('));
  const incomeHook = host.slice(onceIn(host, 'function useIncomeRead('), onceIn(host, 'export default function HomeCompareCards'));
  for (const [hook, call] of [[sheetHook, 'const read = await readLedger(from, to);'], [incomeHook, 'const read = await readIncome(from, to);']] as const) {
    assert.equal(count(hook, call), 1);
    assert.ok(hook.includes('const from = span === null ? null : span.from;') && hook.includes('const to = span === null ? null : span.to;'), 'its from and to are its span’s');
    assert.ok(hook.includes('if (from === null || to === null) return;'), 'no span, no read');
    assert.equal(count(hook, '}, [from, to]);'), 1, 'the read hangs on its own from and to alone');
    assert.ok(hook.includes('if (live) setHeld({ from, to, read });') && hook.includes('return () => { live = false; };'), 'an answer that comes late is dropped');
    assert.ok(hook.includes('return held !== null && held.from === from && held.to === to ? held.read : null;'), 'an answer is handed back only under the span it answered');
    assert.doesNotMatch(hook, /dates|params|today|place/, 'it reads nothing of the other card');
  }
  // DATES-01 (2026-12-20): every hook is handed the one span — the Dates bar's pair, as the rule reads it; each card's own until then.
  onceIn(host, 'const span = dates === null ? null : dates.read;');
  for (const call of [
    'const homebase = useCompareRead(span);',
    'const travel = useCompareRead(span);',
    'const homebaseIncome = useIncomeRead(span);',
    'const travelIncome = useIncomeRead(span);',
  ]) onceIn(host, call);
  assert.deepEqual([count(host, 'useCompareRead('), count(host, 'useIncomeRead(')], [3, 3], 'each hook is called once a card');
  assert.ok(host.includes('const reads = { homebase, travel };') && host.includes('const incomes = { homebase: homebaseIncome, travel: travelIncome };'));
  assert.ok(host.includes('state: compareStateOf(place, dates, reads[place], incomes[place])'), 'a card’s state is worked out of its own two reads'); // DATES-01: dates[place] until then
  assert.doesNotMatch(host, /\bfetch\(|readJson|XMLHttpRequest|axios/, 'no request of its own');
  assert.doesNotMatch(host, /localStorage|sessionStorage|document\.cookie|indexedDB/, 'nothing kept in the browser');
  // ONE PAIR (DATES-01, 2026-12-20): a change of the bar's To moves the one span every hook hangs on. Until then the dates of
  // one card did not move the other's: the unchanged card's from and to stayed the same two texts.
  const pair = homeDatePairOf(new URLSearchParams(QUERY));
  const before = homeDatesOf(pair, TODAY).read;
  const after = homeDatesOf(homePairWith(pair, 'to', '2033-07-15', TODAY), TODAY).read;
  assert.deepEqual([before, after], [{ from: '2033-04-05', to: '2033-04-20' }, { from: '2033-04-05', to: '2033-07-15' }]);
});

// ── I5 · DRAWN ───────────────────────────────────────────────────────────────

/** Text as react-dom/server writes it. */
const esc = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
/** One card's HTML: from its own marker to the next card's, or the end. */
const cardHtml = (html: string, place: ComparePlace): string => {
  const start = html.indexOf(`data-compare-card="${place}"`);
  assert.ok(start > -1, `the ${place} card is drawn`);
  const next = html.indexOf('data-compare-card="', start + 1);
  return html.slice(start, next === -1 ? html.length : next);
};
const amountCell = (column: 'budget' | 'actual', text: string): string => `<p class="ts-live-ledger__amount ts-live-ledger__amount--${column}${text === BLANK ? ' ts-live-ledger__amount--none' : ''}" aria-label="${LIVE_COST_HEADS[column]} ${text}">${text}</p>`;
const lineRow = (name: string, ink: string | null, budget: string, actual: string): string =>
  `<div class="ts-live-ledger__row"><p class="ts-live-ledger__type">${ink === null ? '' : `<span aria-hidden="true" class="ts-post-dot ts-post-ink--${ink} mr-2 inline-block"></span>`}${name}</p>${amountCell('budget', budget)}${amountCell('actual', actual)}</div>`;
const groupBlock = (name: string, first: boolean, rows: readonly string[]): string => `<div><p class="ts-post-card__label ts-live-ledger__label${first ? ' ts-live-ledger__label--first' : ''}">${name}</p>${rows.join('')}</div>`;
const HEAD_ROW = `<div class="ts-live-ledger__row ts-live-ledger__row--head" aria-hidden="true"><p class="ts-live-ledger__col ts-live-ledger__col--budget">${LIVE_COST_HEADS.budget}</p><p class="ts-live-ledger__col">${LIVE_COST_HEADS.actual}</p></div>`;
const totalsRow = (name: string, budget: string, actual: string): string => `<div class="ts-live-ledger__row ts-live-ledger__row--whole"><p class="ts-live-ledger__type">${name}</p>${amountCell('budget', budget)}${amountCell('actual', actual)}</div>`;
const barOf = (parts: ReadonlyArray<readonly [ink: string, cents: number]>): string =>
  `<div class="ts-post-bar ts-post-bar--split" aria-hidden="true">${parts.map(([ink, cents]) => `<span class="ts-post-bar__part ts-post-ink--${ink}" style="flex-grow:${cents}"></span>`).join('')}</div>`;
const footLine = (marker: string, words: string): string => `<p class="mt-4 text-xs leading-relaxed text-text-muted" data-compare-${marker}="true">${esc(words)}</p>`;
const failedBox = (words: string): string => `<div class="mt-3 text-xs px-3 py-2 rounded border bg-red-50 border-red-200 text-red-800" data-compare-failed="true">${esc(words)}</div>`;
// DATES-01 (2026-12-20): noDate, the no-op handed to the view for its date boxes, stood here — the view takes the cards alone now.
const [INK_A, INK_B, INK_C] = MONTH_CARD_INKS;

test('I5 DRAWN: CompareCardsView draws the income group above Fixed with no dot on an income row and no income in the bar; the two totals rows, the cost then the net; under them, in this order, the no-income words, the statements’ sentence for the unread types, the stay words and the unlocated words; and a failed card draws one box for each read that failed and no figure of either', () => {
  // A stay on the road and a row with no LOCATION, so every line under the totals has its cause.
  const sheet: LedgerSheetRow[] = [
    ...SHEET,
    plan('reed-hut', { location: 'travel', coa: HUT, cents: 44_000, day: '2033-04-18', endDay: '2033-04-23', covers: { from: '2033-04-18', to: '2033-04-23' } }),
    plan('nowhere', { location: null, coa: DRUM, cents: 700 }),
  ];
  // DATES-01 (2026-12-20): the bar's one pair — each card's own (homeFrom= … travelTo=) until then.
  const dates = homeDatesOf(homeDatePairOf(new URLSearchParams('from=2033-04-05&to=2033-04-20')), TODAY);
  const sheetOk: Read<CompareRead> = { ok: true, value: readOf(sheet) };
  const cards: CompareCardView[] = [
    // Homebase: two income lines, and one account of a type the statements do not read.
    { place: 'homebase', state: compareStateOf('homebase', dates, sheetOk, { ok: true, value: incomeOf(INCOME.lines, ['Q-7911']) }) },
    // Travel: no income line, two accounts of such a type, the stay.
    { place: 'travel', state: compareStateOf('travel', dates, sheetOk, { ok: true, value: incomeOf([], ['Q-7911', 'Q-7921']) }) },
  ];
  const html = renderToStaticMarkup(createElement(CompareCardsView, { cards }));
  // DATES-01 (2026-12-20): the intro says both cards read the dates above — 'Pick the dates for each card. …' until then.
  assert.equal(COMPARE_INTRO, 'Both cards read the dates above. Fixed bills count on both. Income comes from your books. Costs come from your Time tab.');
  assert.ok(html.includes(`<p class="ts-post-section__intro">${COMPARE_INTRO}</p>`), 'the intro names both reads');
  const unlocated = footLine('unlocated', unlocatedWords(1));

  // HOMEBASE: the bar of the costs; Income first, with no dot; Fixed, Homebase; the cost, then the net; then the unread types and the unlocated row.
  const home = cardHtml(html, 'homebase');
  const homeBar = barOf([[INK_A, 12_000], [INK_B, 30_000], [INK_C, 8_000]]);
  const incomeGroup = groupBlock('Income', true, [lineRow('Kite lessons', null, BLANK, '$495.00'), lineRow('Puppet shows', null, BLANK, '$90.50')]);
  const homeLedger = [
    HEAD_ROW,
    incomeGroup,
    groupBlock('Fixed', false, [lineRow('Fog horn', INK_A, '$120.00', '$115.00')]),
    groupBlock('Homebase', false, [lineRow('Tin drum', INK_B, '$300.00', BLANK), lineRow('Marble stall', INK_C, '$80.00', '$92.50')]),
    totalsRow('Total cost', '$500.00', '$207.50'),
    totalsRow('Net so far', BLANK, '$378.00'),
  ].join('');
  assert.ok(home.includes(`${homeBar}${homeLedger}${footLine('unclassified', '1 account carries a type the statements do not read: Q-7911')}${unlocated}</div>`), home);
  assert.ok(!incomeGroup.includes('ts-post-dot'), 'an income row wears no dot');
  assert.equal(count(home, 'ts-post-dot'), 3, 'three dots — the three cost lines with a budget');
  assert.equal(count(home, 'ts-post-bar__part'), 3, 'three parts — the same three');
  assert.equal(count(home, 'ts-live-ledger__row--whole'), 2, 'two totals rows');
  assert.equal(count(home, 'ts-live-ledger__label--first'), 1, 'the income group is the first');
  assert.ok(!home.includes('data-compare-no-income') && !home.includes('data-compare-stay'), 'no words for what this card does not hold');
  inOrder(home, ['>Income<', '>Kite lessons<', '>Puppet shows<', '>Fixed<', '>Homebase<', '>Total cost<', '>Net so far<', 'data-compare-unclassified', 'data-compare-unlocated'], 'the Homebase card');

  // TRAVEL: no income group — Fixed is first; the net is no figure; then all four lines, in their order.
  const road = cardHtml(html, 'travel');
  const roadLedger = [
    HEAD_ROW,
    groupBlock('Fixed', true, [lineRow('Fog horn', INK_A, '$120.00', '$115.00')]),
    groupBlock('Travel', false, [lineRow('Tin drum', INK_B, '$500.00', BLANK), lineRow('Reed hut', INK_C, '$440.00', BLANK)]),
    totalsRow('Total cost', '$1,060.00', '$115.00'),
    totalsRow('Net so far', BLANK, BLANK),
  ].join('');
  const roadFoot = [
    footLine('no-income', NO_INCOME_WORDS),
    footLine('unclassified', '2 accounts carry a type the statements do not read: Q-7911, Q-7921'),
    footLine('stay', STAY_ON_ITS_ROW_WORDS),
    unlocated,
  ].join('');
  assert.ok(road.includes(`${barOf([[INK_A, 12_000], [INK_B, 50_000], [INK_C, 44_000]])}${roadLedger}${roadFoot}</div>`), road);
  assert.ok(!road.includes('>Income<'), 'no income group for an answer with no income line');
  assert.equal(count(html, 'data-compare-no-income'), 1);

  // A FAILED CARD: its name, its boxes, one box for each read that failed — the sheet's first — and no figure, though one of its reads may have answered well.
  const failedCards: CompareCardView[] = [
    { place: 'homebase', state: compareStateOf('homebase', dates, { ok: false, words: SHEET_FAILED }, { ok: false, words: INCOME_FAILED }) },
    { place: 'travel', state: compareStateOf('travel', dates, sheetOk, { ok: false, words: INCOME_FAILED }) },
  ];
  const failedHtml = renderToStaticMarkup(createElement(CompareCardsView, { cards: failedCards }));
  const both = cardHtml(failedHtml, 'homebase');
  assert.ok(both.startsWith('data-compare-card="homebase" data-compare-state="failed"><p class="ts-post-card__label">Personal · Homebase</p>'), both);
  // DATES-01 (2026-12-20): the boxes follow the card's name — the card's dates row, ending in its days words, stood between them until then.
  const labelOf = (name: string): string => `<p class="ts-post-card__label">${name}</p>`;
  assert.ok(both.includes(`${labelOf('Personal · Homebase')}${failedBox(SHEET_FAILED)}${failedBox(INCOME_FAILED)}</div>`), both);
  assert.equal(count(both, 'data-compare-failed'), 2, 'two boxes — the sheet’s, then the income’s');
  const one = cardHtml(failedHtml, 'travel');
  assert.ok(one.includes(`${labelOf('Personal · Travel')}${failedBox(INCOME_FAILED)}</div>`) && count(one, 'data-compare-failed') === 1, one);
  assert.equal(count(failedHtml, 'data-compare-failed'), 3, 'one box a failed read');
  for (const card of [both, one]) {
    assert.ok(!card.includes('ts-post-rate') && !card.includes('ts-live-ledger') && !card.includes('ts-post-bar') && !card.includes('$'), 'no figure of either read under a failed card');
    assert.ok(!card.includes('Fog horn') && !card.includes('Kite lessons'), 'and no line of either');
    assert.equal(count(card, '<input '), 0, 'no date box — the bar holds them (DATES-01, 2026-12-20; a card kept its two until then)');
  }
  // A CARD THAT IS READING draws the same words whichever of its reads it waits for.
  const waiting = renderToStaticMarkup(createElement(CompareCardsView, { cards: [{ place: 'homebase', state: compareStateOf('homebase', dates, sheetOk, null) }] }));
  assert.ok(waiting.includes(`<div class="mt-3 text-xs text-text-muted" data-compare-reading="true">${LEDGER_LOADING_WORDS}</div>`) && !waiting.includes('ts-live-ledger') && !waiting.includes('$'), waiting);

  // BY SOURCE: the view is pure and retypes none of the leaf's words.
  const view = functionBody(code(HOST), 'CompareCardsView') ?? assert.fail('CompareCardsView is exported');
  assert.doesNotMatch(view, /useState|useEffect|useSearchParams|readLedger|readIncome|window\./, 'no state, no read');
  inOrder(view, ['data-compare-no-income', 'data-compare-unclassified', 'data-compare-stay', 'data-compare-unlocated'], 'the lines under the totals');
  assert.ok(view.includes('{state.kind === \'failed\' && state.words.map((words) => <div key={words} className={REFUSED} data-compare-failed>{words}</div>)}'), 'one box for each of the failed card’s words');
  assert.doesNotMatch(code(HOST), /Total cost|Net so far|No income in|Income comes|could not be read|do not read/, 'every word is the leaf’s, the statements’ or a reader’s');
});

// ── I6 · THE PAGE, THE MENU, THE LAWS ────────────────────────────────────────

/** The menu's links, as drawn: each <a>'s href and its words. */
const linksOn = (html: string): Array<{ href: string; label: string }> => [...html.matchAll(/<a [^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g)].map((m) => ({ href: m[1], label: m[2] }));

test('I6 THE PAGE, THE REGISTRY, THE MENU: src/app/income/page.tsx is a redirect to /home and nothing else — no read, no state, no markup; the registry’s family reads hold none (WORTH-01, 2026-12-20: Net worth alone until then); and the menu, drawn for a viewer who is no admin, holds no read — no Net worth (WORTH-01, 2026-12-20: Net worth until then) and no Income', () => {
  // THE PAGE: one import, one function, one redirect — to the home.
  const page = code(PAGE);
  assert.match(page, /^import \{ redirect \} from 'next\/navigation';\s*export default function IncomeRedirect\(\) \{\s*redirect\('\/home'\);\s*\}\s*$/);
  assert.equal(ANSWERS_HOME, '/home');
  assert.doesNotMatch(page, /use client|useState|useEffect|fetch\(|<\w/, 'no client code, no read, no markup');
  assert.ok(comments(PAGE).includes('INCOME-01 (Alex, 2026-12-18)'), 'the redirect is dated');
  // THE REGISTRY: no family read — WORTH-01 (2026-12-20): one, Net worth, until then.
  assert.deepEqual({ ...FAMILY_READS }, {}); // WORTH-01 (2026-12-20): re-pointed — { 'WHAT YOU OWN': [{ label: 'Net worth', href: '/net-worth' }] } until then
  assert.deepEqual(FAMILIES.flatMap((family) => (FAMILY_READS[family] ?? []).map((read) => [family, read.label, read.href])), []); // WORTH-01 (2026-12-20): re-pointed — [['WHAT YOU OWN', 'Net worth', '/net-worth']] until then
  assert.doesNotMatch(code(REGISTRY), /href: '\/income'/, 'the registry links no /income');
  // THE MENU, for a viewer who is no admin: no read — WORTH-01 (2026-12-20): Net worth until then — and no Income by href or by word.
  const customer = renderToStaticMarkup(createElement(UtilitiesMenu, { isAdmin: false }));
  const links = linksOn(customer);
  assert.deepEqual(links.filter((link) => link.href === '/net-worth' || link.label === 'Net worth'), []); // WORTH-01 (2026-12-20): re-pointed — [{ href: '/net-worth', label: 'Net worth' }] until then
  assert.deepEqual([...customer.matchAll(/data-menu-read="([^"]*)"/g)].map((m) => m[1]), [], 'no read in the menu'); // WORTH-01 (2026-12-20): re-pointed — ['/net-worth'], one read, until then
  assert.ok(!links.some((link) => link.href.startsWith('/income') || link.label === 'Income'), 'no link to /income, no link named Income');
  assert.ok(!customer.includes('/income') && !customer.includes('>Income<'));
  for (const u of OWNER_UTILITIES) assert.ok(!customer.includes(`href="${u.href}"`), `no ${u.href} for a viewer who is no admin`);
  // The menu draws the registry's reads — it types none of its own, so the read that left the registry left the menu.
  const menu = code(MENU);
  assert.match(menu, /import \{ FAMILIES, FAMILY_READS \} from '@\/lib\/toolRegistry';/);
  assert.doesNotMatch(menu, /'\/income'|'\/net-worth'|>Income<|>Net worth</, 'no read retyped');
});

interface Door { readonly route: string; readonly kind: string; readonly via: string }
/**
 * The reachability law's own lines, run (homeClear01.test.ts H4's way) — here with the lines that follow a redirect to its
 * target's door and the lines that name a page with no door: the guest routes, the page walk, the redirect reader, the doors,
 * the fixpoint over the redirects, the page-by-page verdict and the pass line. `codeOf` is the law's reader of a file's code.
 */
function reachabilityOver(codeOf: (file: string) => string): { violations: string[]; said: string[]; doors: Door[]; reach: Map<string, Door | null> } {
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
    ...upTo(from('const doors: Door[] = [];'), 'for (const [family, reads] of Object.entries(FAMILY_READS)) for (const r of reads ?? []) if (!pages.some('), // WORTH-01 (2026-12-20): re-pointed — the doors close on the line that asks every family read to open a page; on the line that asked Net worth's home to keep a door until then
    ...upTo(from('const findDoor = (route: string) => {'), '};'),
    lines[from('for (const p of pages) reach.set(p.route, findDoor(p.route));')],
    lines[from('let changed = true;')],
    ...upTo(from('while (changed) {'), '}'),
    ...upTo(from("console.log('REACHABILITY — every page under src/app and its door');"), '}'),
    lines[from('console.log(`✔ Reachability law passed — ')],
  ].join('\n');
  const compiled = `${ts.transpileModule(program, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText}\nreturn { doors, reach };`;
  const violations: string[] = [];
  const said: string[] = [];
  // WORTH-01 (2026-12-20): re-pointed — NET_WORTH_READ left the lines' names and their values with the read (between ANSWER_READS and ANSWERS_HOME until then).
  const built = new Function('violations', 'console', 'navRows', 'navFamilies', 'TOOL_GATE', 'FAMILY_READS', 'OWNER_UTILITIES', 'ANSWER_READS', 'ANSWERS_HOME', 'codeOf', 'ROOT', 'readdirSync', 'statSync', 'resolve', compiled)(
    violations, { log: (words: string): void => { said.push(words); } }, navRows, navFamilies, TOOL_GATE, FAMILY_READS, OWNER_UTILITIES, ANSWER_READS, ANSWERS_HOME, codeOf, process.cwd(), readdirSync, statSync, resolve,
  ) as { doors: Door[]; reach: Map<string, Door | null> };
  return { violations, said, doors: built.doors, reach: built.reach };
}

test('I6 THE LAWS, RUN: the reachability law’s own lines say nothing of the tree as it stands — /income, with no door pushed for it, takes the door of /home through its redirect; the same lines name /income as a page with no door were its page anything but a redirect; and the shell’s page list holds no /income (WORTH-01, 2026-12-20: nor /net-worth, whose page is gone)', () => {
  const { violations, said, doors, reach } = reachabilityOver(code);
  assert.deepEqual(violations, [], 'of the tree as it stands the law says nothing');
  // No door is pushed for /income — not from the registry's reads, not from any list — and it has one all the same: its redirect's target's.
  assert.deepEqual(doors.filter((d) => d.route.split('?')[0] === '/income'), []);
  assert.deepEqual(reach.get('/income'), { route: '/home', kind: 'redirect', via: '→ /home (rail: Home · the rail\'s first entry)' });
  assert.deepEqual(reach.get('/home'), { route: '/home', kind: 'rail', via: 'Home · the rail\'s first entry' });
  assert.ok(said.includes(`${'/income'.padEnd(48)} ${'redirect'.padEnd(15)} → /home (rail: Home · the rail's first entry)`), 'the law prints /income as a redirect');
  assert.ok(!said.some((line) => line.includes('NO DOOR')), 'no page is printed without a door');
  const pass = said.filter((line) => line.startsWith('✔ Reachability law passed — '));
  assert.equal(pass.length, 1);
  assert.ok(pass[0].includes('the utilities menu — holding, for every signed-in viewer, every family read: none (WORTH-01, 2026-12-20: the Net worth read left it with its page, /net-worth; INCOME-01, 2026-12-18: the Income read left it when /income became a redirect to /home;'), pass[0]); // WORTH-01 (2026-12-20): re-pointed — 'every family read: /net-worth (INCOME-01, …' until then
  assert.deepEqual(doors.filter((d) => d.route === '/net-worth'), [], 'no door is pushed for /net-worth'); // WORTH-01 (2026-12-20): re-pointed — the one family read kept the menu’s door, its family then its label ([['/net-worth', 'utilities menu', ['WHAT YOU OWN', 'read "Net worth"']]]), until then
  // THE SAME LINES over a made-up /income that is a page of its own: with its read gone from the registry it has no door, and the law says so by name.
  const asPage = reachabilityOver((file) => (file === PAGE ? 'export default function MadeUpPage() {\n  return null;\n}\n' : code(file)));
  assert.equal(asPage.reach.get('/income'), null);
  assert.deepEqual(asPage.violations, ['/income (src/app/income/page.tsx) has no door — not on the rail, in the utilities menu, GUEST_ROUTES, or a redirect (the sheet on HOME and the answer cards were doors too until HOME-CLEAR-01, Alex, 2026-12-10)']);
  // THE SHELL'S PAGE LIST: no entry for /income — the line it stood on is a dated comment.
  const law = code(LAW);
  assert.doesNotMatch(law, /\{ route: '\/income'/, 'the shell’s page list holds no /income');
  assert.doesNotMatch(law, /\{ route: '\/net-worth'/, 'the shell’s page list holds no /net-worth'); // WORTH-01 (2026-12-20): re-pointed — it named the menu as the door of /net-worth until then
  assert.ok(comments(LAW).split('\n').some((line) => line.includes('INCOME-01 (Alex, 2026-12-18): the entry for /income stood on this line and left the list')), 'the line it left is dated');
});
