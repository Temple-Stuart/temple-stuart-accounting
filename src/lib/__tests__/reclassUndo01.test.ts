/**
 * RECLASS-UNDO-01 (Alex, 2026-12-22): A MOVE BETWEEN ACCOUNTS CAN BE UNDONE — BY POSTING ITS REVERSAL. The rule
 * (src/lib/coa/reclassify.ts planReclassUndo) refuses by name anything that is not a move that still counts, and mirrors the move:
 * every line on its opposite side, the same amount, each balance back by the rule the move used. The posting (postReclassUndo) is
 * one transaction: the period-close guard, the reversal, then the move marked reversed. One new route carries the house's gate; an
 * opened move on Books → Journal entries asks, under its lines, and nothing else on that screen moves.
 *   U1 THE RULE · U2 THE POSTING · U3 THE ROUTE · U4 THE STATEMENTS · U5 THE BUTTON · U6 THE BANK PATH
 * The rule runs pure; the posting runs on a stand-in port; the route RUNS on a stand-in prisma (its code transpiled, every import
 * handed in — the posting port, the period guard and this step's rule the real ones, and a made-up clock for its today); the
 * statements' read RUNS over the same stand-in and its own WHERE is read clause by clause; the undo line is RENDERED
 * (renderToStaticMarkup) and its handlers CALLED. Every file is read through the one reader (src/lib/sourceText.ts). It pins this
 * step's own files alone (PINS-01) — and, as the ruling orders by name, the bank's reversal path as main holds it (U6). No
 * database, no browser, no network, no clock but the made-up one. Every user, book, account, code, name, memo, amount, day and id
 * here is made up.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { code, comments, rejoin } from '../sourceText';
import { ValidationError } from '../errors/ValidationError';
import * as reclassRule from '../coa/reclassify';
import {
  RECLASS_UNDO_ROUTE, RECLASS_UNDO_WORDS, planReclassUndo, planReclassification, postReclassUndo, postReclassification, reclassUndoRefusal,
  type ReclassUndoEntry, type UndoFacts, type UndoPostingDb, type UndoPostingTx,
} from '../coa/reclassify';
import * as postingPort from '../posting/postJournal';
import * as periodGuard from '../period-close-guard';
import { PeriodClosedError } from '../period-close-guard';
import * as stopRecord from '../operations/stopRecord';
import { failClosed } from '../http/failClosed';
import { readStatements } from '../books/statementsRead';
import { noReasonWords, notJsonWords } from '../books/rowsInSlices';
import { exportedMethods, handlerIdentity, inScope, judgeWrites, writeSites } from '../security/ownershipLaw';
import { ReclassUndoView, sendReclassUndo } from '@/components/dashboard/JournalEntryEngine';

Object.assign(globalThis, { React });

const RULE = 'src/lib/coa/reclassify.ts';
const ROUTE = 'src/app/api/chart-of-accounts/reclassify/undo/route.ts';
const ENGINE = 'src/components/dashboard/JournalEntryEngine.tsx';
const BANK_PATH = 'src/lib/journal-entry-service.ts';

const count = (text: string, piece: string): number => text.split(piece).length - 1;
/** ONE top-level declaration of a file's code: from the text that opens it — standing once — to the brace that closes it at the margin. */
function declarationOf(source: string, opens: string): string {
  assert.equal(count(source, opens), 1, `${opens}: once in the file`);
  const from = source.indexOf(opens);
  const to = source.indexOf('\n}\n', from);
  assert.notEqual(to, -1, `${opens}: closed at the margin`);
  return source.slice(from, to + 2);
}
/** This step's own part of the rule's file — from the undo's words to the end of its posting. The move's lines above it are not this file's to pin (PINS-01). */
function undoPartOf(rule: string): string {
  const posting = declarationOf(rule, 'export async function postReclassUndo(');
  const from = rule.indexOf('export const RECLASS_UNDO_WORDS = {');
  assert.ok(from > 0 && from < rule.indexOf(posting), 'the undo’s words stand above its posting');
  return rule.slice(from, rule.indexOf(posting) + posting.length);
}
const cents = (n: number): bigint => BigInt(n);
/** A made-up day at noon UTC — the same day and month in every zone a test may run in. */
const day = (iso: string): Date => new Date(`${iso}T12:00:00.000Z`);
const dayOf = (date: Date): string => date.toISOString().slice(0, 10);

// ── The made-up world ────────────────────────────────────────────────────────

type Row = Record<string, unknown>;
interface Answer { readonly status: number; readonly body: Row }

const CALLER = { id: 'user-made-up-tansy', email: 'tansy@made-up.example' };
const OTHER = { id: 'user-made-up-sorrel', email: 'sorrel@made-up.example' };
const USERS = [CALLER, OTHER];
const TARN = { id: 'book-made-up-tarn', userId: CALLER.id, name: 'Tarn Workshop (made up)' };
const FELL = { id: 'book-made-up-fell', userId: OTHER.id, name: 'Fell Studio (made up)' };
const BOOKS = [TARN, FELL];

/** The made-up today the route's clock answers — the day its reversal is dated. */
const TODAY = day('2031-05-17');
const MOVE_DAY = day('2031-03-09');
/** The clock handed to the route: it answers the made-up today, and builds no other date. */
class MadeUpClock extends Date {
  constructor(...given: unknown[]) {
    assert.equal(given.length, 0, 'the route reads the clock and builds no other date');
    super(TODAY.getTime());
  }
}

interface AccountRow {
  id: string; userId: string; entity_id: string; entity_type: string | null; code: string; name: string; account_type: string; balance_type: string;
  sub_type: string | null; module: string | null; settled_balance: bigint; is_archived: boolean; version: number;
}
interface EntryRow {
  id: string; userId: string; entity_id: string; date: Date; description: string; source_type: string; source_id: string | null; status: string;
  is_reversal: boolean; reverses_entry_id: string | null; reversed_by_entry_id: string | null; request_id: string | null; created_by: string | null;
  vendor_id: string | null; metadata: unknown; document_reservation_id: string | null; document_money_event_id: string | null;
}
interface LineRow { id: string; journal_entry_id: string; account_id: string; entry_type: string; amount: bigint; created_by: string | null }

interface World {
  accounts: AccountRow[];
  entries: EntryRow[];
  lines: LineRow[];
  /** The closed months, each row shaped as the period guard asks for one. */
  closed: Row[];
  /** The cookie's verified email; null — none. */
  email: string | null;
  /** What the tab gate answers; null — the Books tab is the caller's. */
  tab: Answer | null;
  /** Every call the route and what it calls made, in order. */
  calls: string[];
  /** What each read and each write was asked. */
  asked: Array<[string, unknown]>;
  /** Transactions opened, and how many of them were rolled back. */
  opened: number;
  rolledBack: number;
  /** When set: just before the named call, this runs — a fault thrown, or another request getting there first. */
  hook: { readonly at: string; readonly run: () => void } | null;
  /** How many entries the stand-in has made — the next one's id. */
  made: number;
}

const account = (id: string, book: { id: string; userId: string }, codeDigits: string, name: string, type: string, normal: 'D' | 'C'): AccountRow => ({
  id, userId: book.userId, entity_id: book.id, entity_type: 'sole_prop', code: codeDigits, name, account_type: type, balance_type: normal,
  sub_type: null, module: null, settled_balance: BigInt(0), is_archived: false, version: 0,
});
const KILN = 'acct-made-up-kiln';
const GLAZE = 'acct-made-up-glaze';
const MUGS = 'acct-made-up-mugs';
const BOWLS = 'acct-made-up-bowls';
const TILL = 'acct-made-up-till';
const INK = 'acct-made-up-ink';
const NIB = 'acct-made-up-nib';
const BOX = 'acct-made-up-box';
const BANK_ENTRY = 'je-made-up-bank';
const HAND_ENTRY = 'je-made-up-open-1';

/** A made-up posting, hand-made: an entry and its two lines. */
function posting(id: string, book: { id: string; userId: string }, on: string, source: string, sourceId: string | null, debit: string, credit: string, amount: number): { entry: EntryRow; lines: LineRow[] } {
  return {
    entry: {
      id, userId: book.userId, entity_id: book.id, date: day(on), description: `made-up posting ${id}`, source_type: source, source_id: sourceId, status: 'posted',
      is_reversal: false, reverses_entry_id: null, reversed_by_entry_id: null, request_id: `request-${id}`, created_by: 'made-up', vendor_id: null, metadata: null,
      document_reservation_id: null, document_money_event_id: null,
    },
    lines: [
      { id: `${id}-debit`, journal_entry_id: id, account_id: debit, entry_type: 'D', amount: cents(amount), created_by: 'made-up' },
      { id: `${id}-credit`, journal_entry_id: id, account_id: credit, entry_type: 'C', amount: cents(amount), created_by: 'made-up' },
    ],
  };
}

/** What every line an account holds sums to, by its normal side — every entry's lines, a reversal's and a reversed entry's too: the balance the ledger keeps. */
function sumOfLines(world: World, accountId: string): bigint {
  const normal = (world.accounts.find((a) => a.id === accountId) ?? assert.fail(`no account ${accountId}`)).balance_type;
  return world.lines.filter((l) => l.account_id === accountId).reduce((sum, l) => sum + (l.entry_type === normal ? l.amount : -l.amount), BigInt(0));
}

/** A fresh made-up world: two users, a book each, their accounts, and a few hand-made postings — a bank entry among them. Each balance is what its lines sum to. */
function worldOf(): World {
  const made = [
    posting(HAND_ENTRY, TARN, '2031-01-04', 'manual', null, TILL, MUGS, 120_000),
    posting('je-made-up-open-2', TARN, '2031-01-11', 'manual', null, KILN, TILL, 73_500),
    posting('je-made-up-open-3', TARN, '2031-01-18', 'manual', null, GLAZE, TILL, 12_000),
    posting('je-made-up-open-4', TARN, '2031-02-02', 'manual', null, TILL, BOWLS, 5_000),
    posting(BANK_ENTRY, TARN, '2031-02-14', 'plaid_txn', 'bank-row-made-up-1', KILN, TILL, 4_400),
    posting('je-made-up-fell-open', FELL, '2031-01-09', 'manual', null, INK, BOX, 9_000),
  ];
  const world: World = {
    accounts: [
      account(KILN, TARN, '6417', 'Kiln fuel (made up)', 'expense', 'D'),
      account(GLAZE, TARN, '6431', 'Glaze stock (made up)', 'expense', 'D'),
      account(MUGS, TARN, '4208', 'Mug sales (made up)', 'revenue', 'C'),
      account(BOWLS, TARN, '4219', 'Bowl sales (made up)', 'revenue', 'C'),
      account(TILL, TARN, '1012', 'Till (made up)', 'asset', 'D'),
      account(INK, FELL, '6417', 'Ink (made up)', 'expense', 'D'),
      account(NIB, FELL, '6431', 'Nibs (made up)', 'expense', 'D'),
      account(BOX, FELL, '1012', 'Cash box (made up)', 'asset', 'D'),
    ],
    entries: made.map((m) => m.entry),
    lines: made.flatMap((m) => m.lines),
    closed: [], email: CALLER.email, tab: null, calls: [], asked: [], opened: 0, rolledBack: 0, hook: null, made: 0,
  };
  for (const a of world.accounts) a.settled_balance = sumOfLines(world, a.id);
  return world;
}

const balanceOf = (world: World, accountId: string): bigint => (world.accounts.find((a) => a.id === accountId) ?? assert.fail(`no account ${accountId}`)).settled_balance;
const entryOf = (world: World, id: string): EntryRow => world.entries.find((e) => e.id === id) ?? assert.fail(`no entry ${id}`);
const linesOf = (world: World, id: string): LineRow[] => world.lines.filter((l) => l.journal_entry_id === id);
/** The tables as they stand — what "nothing written" is compared against. */
const tablesOf = (world: World) => structuredClone({ accounts: world.accounts, entries: world.entries, lines: world.lines });
/** The world's log cleared: what follows is the request under test alone. */
const quiet = (world: World): void => { world.calls = []; world.asked = []; world.opened = 0; world.rolledBack = 0; };

/**
 * As the database reads a where: every key a column; an undefined value no filter at all (as Prisma reads one); { in } a list;
 * { equals, mode: 'insensitive' } a case-blind match; null is NULL. An operator this stand-in does not know is a failure.
 */
function matches(row: Row, where: Row): boolean {
  return Object.entries(where).every(([key, want]) => {
    if (want === undefined) return true;
    assert.ok(key in row, `the stand-in's rows hold no column ${key}`);
    const have = row[key];
    if (want === null || typeof want !== 'object') return have === want;
    const op = want as Row;
    const keys = Object.keys(op);
    if (keys.length === 1 && Array.isArray(op.in)) return (op.in as unknown[]).includes(have);
    if (keys.length === 2 && typeof op.equals === 'string' && op.mode === 'insensitive') return typeof have === 'string' && have.toLowerCase() === op.equals.toLowerCase();
    return assert.fail(`the stand-in knows no where on ${key}: ${Object.keys(op).join(', ')}`);
  });
}
/** A row cut to a select: `true` a column, { select } a relation read the same way. */
function pick(row: Row, select: Row): Row {
  return Object.fromEntries(Object.entries(select).map(([key, how]) => {
    assert.ok(key in row, `the stand-in's rows hold no ${key}`);
    if (how === true) return [key, row[key]];
    const inner = (how as { select: Row }).select;
    const value = row[key];
    return [key, Array.isArray(value) ? value.map((one) => pick(one as Row, inner)) : pick(value as Row, inner)];
  }));
}

const JOURNAL_COLUMNS = ['userId', 'entity_id', 'date', 'description', 'source_type', 'source_id', 'status', 'is_reversal', 'reverses_entry_id', 'request_id',
  'created_by', 'vendor_id', 'metadata', 'document_reservation_id', 'document_money_event_id'];

/**
 * A database that holds the made-up world. Reads honour every where; writes exist ONLY inside a transaction, and a transaction that
 * throws puts every table back. It keeps the ledger's own rules: an entry's lines arrive in one statement and balance; a posted
 * entry changes its status and its reversed_by_entry_id and nothing else; one entry is reversed by at most one reversal.
 */
function prismaOf(world: World) {
  const call = (name: string, askedOf?: unknown): void => {
    if (world.hook !== null && world.hook.at === name) world.hook.run();
    world.calls.push(name);
    if (askedOf !== undefined) world.asked.push([name, askedOf]);
  };
  const withLines = (entry: EntryRow): Row => ({
    ...entry,
    ledger_entries: world.lines.filter((l) => l.journal_entry_id === entry.id).map((l) => ({ ...l, account: world.accounts.find((a) => a.id === l.account_id) ?? assert.fail(`line ${l.id} names no account`) })),
  });
  const tx = {
    $executeRawUnsafe: async (sql: string): Promise<number> => { call(`tx sql ${sql}`); return 0; },
    closing_periods: {
      findFirst: async ({ where }: { where: Row }): Promise<Row | null> => { call('tx closing_periods.findFirst', where); return world.closed.find((c) => matches(c, where)) ?? null; },
    },
    entities: {
      findFirst: async ({ where, select }: { where: Row; select: Row }): Promise<Row | null> => {
        call('tx entities.findFirst', where);
        const book = BOOKS.find((b) => matches(b, where));
        return book === undefined ? null : pick(book, select);
      },
    },
    journal_entries: {
      create: async ({ data, select }: { data: Row; select: Row }): Promise<Row> => {
        call('tx journal_entries.create', data);
        assert.deepEqual(Object.keys(data).filter((k) => !JOURNAL_COLUMNS.includes(k)), [], 'a journal entry is made of its own columns');
        if (data.reverses_entry_id !== null && world.entries.some((e) => e.reverses_entry_id === data.reverses_entry_id)) {
          throw Object.assign(new Error('made-up database: an entry is reversed by one reversal'), { code: 'P2002' });
        }
        world.made += 1;
        const entry = { ...data, id: `je-made-up-${world.made}`, reversed_by_entry_id: null } as unknown as EntryRow;
        world.entries.push(entry);
        return pick(entry as unknown as Row, select);
      },
      updateMany: async ({ where, data }: { where: Row; data: Row }): Promise<{ count: number }> => {
        call('tx journal_entries.updateMany', { where, data });
        assert.deepEqual(Object.keys(data).sort(), ['reversed_by_entry_id', 'status'], 'a posted entry changes its status and its reversed_by_entry_id — the ledger refuses anything else');
        const hit = world.entries.filter((e) => matches(e as unknown as Row, where));
        for (const e of hit) Object.assign(e, data);
        return { count: hit.length };
      },
    },
    ledger_entries: {
      createMany: async ({ data }: { data: LineRow[] }): Promise<{ count: number }> => {
        call('tx ledger_entries.createMany', data);
        assert.equal(new Set(data.map((l) => l.journal_entry_id)).size, 1, 'one entry’s lines, in one statement');
        const side = (t: string): bigint => data.filter((l) => l.entry_type === t).reduce((sum, l) => sum + l.amount, BigInt(0));
        if (side('D') !== side('C')) throw new Error('made-up database: the entry does not balance');
        world.lines.push(...data.map((l) => ({ ...l })));
        return { count: data.length };
      },
    },
    chart_of_accounts: {
      update: async ({ where, data }: { where: { id: string }; data: { settled_balance: { increment: bigint }; version: { increment: number } } }): Promise<Row> => {
        call('tx chart_of_accounts.update', { where, data });
        const row = world.accounts.find((a) => a.id === where.id) ?? assert.fail(`no account ${where.id}`);
        row.settled_balance += data.settled_balance.increment;
        row.version += data.version.increment;
        return row as unknown as Row;
      },
    },
  };
  return {
    users: {
      findFirst: async ({ where }: { where: Row }): Promise<Row | null> => { call('users.findFirst', where); return USERS.find((u) => matches(u, where)) ?? null; },
    },
    journal_entries: {
      findFirst: async ({ where, select }: { where: Row; select: Row }): Promise<Row | null> => {
        call('journal_entries.findFirst', where);
        const found = world.entries.find((e) => matches(e as unknown as Row, where));
        return found === undefined ? null : pick(withLines(found), select);
      },
      findMany: async ({ where, select }: { where: Row; select: Row }): Promise<Row[]> => {
        call('journal_entries.findMany', where);
        return world.entries.filter((e) => matches(e as unknown as Row, where)).map((e) => pick(e as unknown as Row, select));
      },
    },
    $transaction: async <T>(body: (client: typeof tx) => Promise<T>): Promise<T> => {
      call('$transaction');
      world.opened += 1;
      const before = structuredClone({ accounts: world.accounts, entries: world.entries, lines: world.lines, made: world.made });
      try {
        return await body(tx);
      } catch (thrown) {
        Object.assign(world, before);
        world.rolledBack += 1;
        world.calls.push('ROLLBACK');
        throw thrown;
      }
    },
  };
}

/**
 * A made-up move, posted the way the house posts one (the move's own rule and port, through postJournal) — so the undo runs against
 * what a move IS. Nothing of the move's own shape is asserted in this file. Answers the move's id.
 */
async function postMove(world: World, by: { id: string; email: string }, fromId: string, toId: string, amount: number, memo: string): Promise<string> {
  const row = (id: string) => world.accounts.find((a) => a.id === id) ?? assert.fail(`no account ${id}`);
  const from = row(fromId);
  const plan = planReclassification({ from, to: row(toId), amountCents: cents(amount), memo, date: MOVE_DAY });
  const { result } = await postingPort.postJournal(prismaOf(world) as never, async (_tx, post) =>
    postReclassification({ postEntry: post }, { userId: by.id, entityId: from.entity_id, requestId: `request-made-up-move-${world.made + 1}`, createdBy: by.email }, plan));
  quiet(world);
  return result.journalEntryId;
}

/** The route, its code transpiled and run with every import handed in — the posting port, the period guard and this step's rule the real ones — over the stand-in prisma and the made-up clock. */
function routeOf(world: World) {
  const prisma = prismaOf(world);
  let requests = 0;
  const hand = (name: string): unknown => {
    switch (name) {
      case 'crypto': return { randomUUID: (): string => { requests += 1; return `request-made-up-${requests}`; } };
      case 'next/server': return { NextResponse: { json: (body: Row, init?: { status?: number }): Answer => ({ status: init?.status ?? 200, body }) } };
      case '@/lib/prisma': return { prisma };
      case '@/lib/cookie-auth': return { getVerifiedEmail: async (): Promise<string | null> => { world.calls.push('getVerifiedEmail'); return world.email; } };
      case '@/lib/auth-helpers': return { requireTabAccess: async (userId: string, tab: string): Promise<Answer | null> => { world.calls.push(`tab ${tab} for ${userId}`); return world.tab; } };
      case '@/lib/http/failClosedResponse': return { failClosedResponse: (stage: string, message: string, error: unknown): Answer => { const failed = failClosed(stage, message, error); return { status: failed.status, body: { ...failed.body } }; } };
      case '@/lib/period-close-guard': return periodGuard;
      case '@/lib/coa/reclassify': return reclassRule;
      case '@/lib/posting/postJournal': return postingPort;
      case '@/lib/operations/stopRecord': return stopRecord;
      default: throw new Error(`reclassUndo01: ${ROUTE} imports ${name} — not one it is handed`);
    }
  };
  const js = ts.transpileModule(code(ROUTE), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const exported: Record<string, unknown> = {};
  new Function('require', 'exports', 'Date', js)(hand, exported, MadeUpClock);
  assert.deepEqual(Object.keys(exported).filter((k) => k !== '__esModule'), ['POST'], 'the route answers POST and nothing else');
  return exported as { POST: (request: unknown) => Promise<Answer> };
}
const bodyOf = (body: unknown) => ({ json: async (): Promise<unknown> => body });
const notJson = { json: async (): Promise<unknown> => { throw new SyntaxError('made-up: Unexpected token'); } };
const GATE = ['getVerifiedEmail', 'users.findFirst', `tab tab:books for ${CALLER.id}`];
const undo = (world: World, journalEntryId: unknown): Promise<Answer> => routeOf(world).POST(bodyOf({ journalEntryId }));
/** The answer a refusal is given: the rule's own words at 409, in the house's envelope. */
const refusedWith = (words: string): Answer => ({ status: 409, body: { ok: false, stage: 'COA reclassify undo', error: words, message: words } });

// ── U1 THE RULE ──────────────────────────────────────────────────────────────

/** A made-up move as the rule reads one: debit-normal accounts — taken off the first, put on the second. */
const moveOf = (over: Partial<ReclassUndoEntry> = {}): ReclassUndoEntry => ({
  id: 'je-made-up-move',
  entity_id: TARN.id,
  description: 'Reclassify B-6417 → B-6431: made-up memo — the wrong shelf',
  source_type: 'reclass',
  is_reversal: false,
  reversed_by_entry_id: null,
  ledger_entries: [
    { account_id: KILN, entry_type: 'C', amount: cents(21_300), account: { balance_type: 'D' } },
    { account_id: GLAZE, entry_type: 'D', amount: cents(21_300), account: { balance_type: 'D' } },
  ],
  ...over,
});
/** The balance rule, as an oracle: a line of the account's own side adds, the other side subtracts. */
const deltaOf = (side: string, normal: string, amount: bigint): bigint => (side === normal ? amount : -amount);
const refusal = (entry: ReclassUndoEntry): ValidationError => {
  try { planReclassUndo(entry); } catch (thrown) { assert.ok(thrown instanceof ValidationError, `refused by name, not by ${String(thrown)}`); return thrown; }
  return assert.fail('the rule planned what it must refuse');
};

test('U1 THE RULE — the undo’s words: the three refusals, the question and the two buttons, exact; typed once, in the move’s own file — the route and the screen type none of them', () => {
  assert.deepEqual({ ...RECLASS_UNDO_WORDS }, {
    notAMove: 'Only a move between accounts can be undone here.',
    alreadyUndone: 'This move was already undone.',
    aReversal: 'A reversal cannot be undone here.',
    ask: 'Undo this move? Both entries leave every statement, and each account\'s balance goes back.',
    undo: 'undo this move',
    keep: 'keep it',
  });
  assert.equal(RECLASS_UNDO_ROUTE, '/api/chart-of-accounts/reclassify/undo');
  assert.equal(`src/app${RECLASS_UNDO_ROUTE}/route.ts`, ROUTE, 'the path the screen posts to is the route’s own folder');
  const rule = code(RULE);
  for (const words of [...Object.values(RECLASS_UNDO_WORDS), RECLASS_UNDO_ROUTE]) {
    assert.equal(count(rule, words), 1, `${JSON.stringify(words)}: typed once, in ${RULE}`);
    for (const file of [ROUTE, ENGINE]) assert.equal(count(code(file), words), 0, `${file} types no ${JSON.stringify(words)}`);
  }
  // The undo's part of the file is pure — no database, no request, no clock, no environment — and it holds the rule, the port and the posting.
  const undoPart = undoPartOf(rule);
  assert.doesNotMatch(undoPart, /prisma|PrismaClient|\bfetch\s*\(|new Date\s*\(|Date\.now\s*\(|process\.env|\bimport\b|\brequire\s*\(/);
  for (const declared of ['export function reclassUndoRefusal(', 'export function planReclassUndo(', 'export interface UndoPostingTx {', 'export interface UndoPostingDb {', 'export async function postReclassUndo(']) {
    assert.equal(count(undoPart, declared), 1, `${declared}: once, in the undo’s part`);
  }
});

test('U1 THE RULE — a move plans its mirror: each line’s side flipped, the amounts kept, each balance by its account’s own balance_type — debit-normal and credit-normal; the description; the move and its book named', () => {
  // Debit-normal accounts: the move took 21,300 off the first with a credit and put it on the second with a debit.
  const move = moveOf();
  const plan = planReclassUndo(move);
  assert.deepEqual(plan, {
    moveId: 'je-made-up-move',
    entityId: TARN.id,
    description: 'REVERSAL: Reclassify B-6417 → B-6431: made-up memo — the wrong shelf',
    lines: [
      { account_id: KILN, entry_type: 'D', amount: cents(21_300), balanceDelta: cents(21_300) },
      { account_id: GLAZE, entry_type: 'C', amount: cents(21_300), balanceDelta: cents(-21_300) },
    ],
  });
  assert.equal(plan.description, `REVERSAL: ${move.description}`, 'the move’s own description, whatever it says');

  // Credit-normal accounts: the move took 9,900 off the first with a debit and put it on the second with a credit.
  const income = planReclassUndo(moveOf({
    id: 'je-made-up-income-move',
    description: 'Reclassify B-4208 → B-4219: made-up memo — bowls, not mugs',
    ledger_entries: [
      { account_id: MUGS, entry_type: 'D', amount: cents(9_900), account: { balance_type: 'C' } },
      { account_id: BOWLS, entry_type: 'C', amount: cents(9_900), account: { balance_type: 'C' } },
    ],
  }));
  assert.deepEqual(income.lines, [
    { account_id: MUGS, entry_type: 'C', amount: cents(9_900), balanceDelta: cents(9_900) },
    { account_id: BOWLS, entry_type: 'D', amount: cents(9_900), balanceDelta: cents(-9_900) },
  ]);

  // EVERY line, whatever the entry holds: three lines over both kinds of account — each mirrored by its OWN account's normal side.
  const three = moveOf({
    ledger_entries: [
      { account_id: KILN, entry_type: 'D', amount: cents(5_000), account: { balance_type: 'D' } },
      { account_id: MUGS, entry_type: 'C', amount: cents(3_000), account: { balance_type: 'C' } },
      { account_id: GLAZE, entry_type: 'C', amount: cents(2_000), account: { balance_type: 'D' } },
    ],
  });
  const mirrored = planReclassUndo(three).lines;
  assert.deepEqual(mirrored, [
    { account_id: KILN, entry_type: 'C', amount: cents(5_000), balanceDelta: cents(-5_000) },
    { account_id: MUGS, entry_type: 'D', amount: cents(3_000), balanceDelta: cents(-3_000) },
    { account_id: GLAZE, entry_type: 'D', amount: cents(2_000), balanceDelta: cents(2_000) },
  ]);
  // Line by line, the undo takes back exactly what the move's line did to its account; and the mirror balances as the move did.
  for (const [i, line] of three.ledger_entries.entries()) {
    assert.equal(mirrored[i].balanceDelta + deltaOf(line.entry_type, line.account.balance_type, line.amount), BigInt(0), `line ${i}: the two cancel on ${line.account_id}`);
    assert.notEqual(mirrored[i].entry_type, line.entry_type, `line ${i}: the opposite side`);
    assert.equal(mirrored[i].amount, line.amount, `line ${i}: the same amount`);
  }
  const side = (t: string): bigint => mirrored.filter((l) => l.entry_type === t).reduce((sum, l) => sum + l.amount, BigInt(0));
  assert.equal(side('D'), side('C'), 'debits equal credits');
});

test('U1 THE RULE — it refuses by name, at 409: a bank entry and any entry that is not a move; a reversal, in its own words and first; a move a reversal already answers — and the one reading says so of each column alone', () => {
  const bank = refusal(moveOf({ source_type: 'plaid_txn' }));
  assert.equal(bank.message, RECLASS_UNDO_WORDS.notAMove);
  assert.equal(bank.status, 409);
  for (const source of ['manual', 'investment_txn', 'trading_position', 'year_end_close', 'Reclass', '', null]) {
    assert.equal(refusal(moveOf({ source_type: source })).message, RECLASS_UNDO_WORDS.notAMove, `source_type ${JSON.stringify(source)} is not a move`);
  }
  // A reversal — as the undo itself posts one — is refused in ITS words, though it is no move either.
  const reversal = refusal(moveOf({ source_type: 'reversal', is_reversal: true }));
  assert.equal(reversal.message, RECLASS_UNDO_WORDS.aReversal);
  assert.equal(reversal.status, 409);
  assert.equal(refusal(moveOf({ is_reversal: true })).message, RECLASS_UNDO_WORDS.aReversal, 'whatever its source says');
  assert.equal(refusal(moveOf({ is_reversal: true, reversed_by_entry_id: 'je-made-up-later' })).message, RECLASS_UNDO_WORDS.aReversal, 'a reversal first');
  // A move a reversal already answers.
  const undone = refusal(moveOf({ reversed_by_entry_id: 'je-made-up-its-reversal' }));
  assert.equal(undone.message, RECLASS_UNDO_WORDS.alreadyUndone);
  assert.equal(undone.status, 409);
  assert.equal(refusal(moveOf({ source_type: 'plaid_txn', reversed_by_entry_id: 'je-made-up-its-reversal' })).message, RECLASS_UNDO_WORDS.notAMove, 'a reversed bank entry is still not a move');

  // The one reading the rule and the screen share: null for a live move alone — and never by a column the row does not carry.
  assert.equal(reclassUndoRefusal({ source_type: 'reclass', is_reversal: false, reversed_by_entry_id: null }), null);
  const partial = (facts: Partial<UndoFacts>): string | null => reclassUndoRefusal(facts as UndoFacts);
  assert.equal(partial({ source_type: 'reclass', reversed_by_entry_id: null }), RECLASS_UNDO_WORDS.aReversal, 'is_reversal not carried');
  assert.equal(partial({ is_reversal: false, reversed_by_entry_id: null }), RECLASS_UNDO_WORDS.notAMove, 'source_type not carried');
  assert.equal(partial({ source_type: 'reclass', is_reversal: false }), RECLASS_UNDO_WORDS.alreadyUndone, 'reversed_by_entry_id not carried');
  assert.equal(partial({}), RECLASS_UNDO_WORDS.aReversal);
});

test('U1 THE RULE — a side that is neither D nor C is a failure that names it, never taken for the other side: a line’s, or its account’s normal balance', () => {
  const line = { account_id: KILN, entry_type: 'C', amount: cents(700), account: { balance_type: 'D' } };
  for (const [broken, named] of [
    [{ ...line, entry_type: 'X' }, /entry je-made-up-move: a line's side is "X", not D or C/],
    [{ ...line, entry_type: '' }, /a line's side is "", not D or C/],
    [{ ...line, entry_type: 'd' }, /a line's side is "d", not D or C/],
    [{ ...line, account: { balance_type: 'Z' } }, /entry je-made-up-move: account acct-made-up-kiln's normal balance is "Z", not D or C/],
    [{ ...line, account: { balance_type: '' } }, /normal balance is "", not D or C/],
  ] as const) {
    assert.throws(() => planReclassUndo(moveOf({ ledger_entries: [broken, { ...line, account_id: GLAZE, entry_type: 'D' }] })), (thrown: unknown) => thrown instanceof Error && !(thrown instanceof ValidationError) && named.test(thrown.message));
  }
});

// ── U2 THE POSTING ───────────────────────────────────────────────────────────

type Posted = Parameters<UndoPostingTx['postEntry']>[0];
interface PortState { posted: Posted[]; marks: Array<{ moveId: string; reversalId: string }> }
/** A stand-in port: ONE store, a transaction that puts it back when its body throws, and a log of everything asked of it, in order. */
function portOf(how: { readonly closed?: boolean; readonly marks?: number } = {}) {
  const log: string[] = [];
  let state: PortState = { posted: [], marks: [] };
  const tx: UndoPostingTx = {
    assertPeriodOpen: async (entityId, date) => {
      log.push(`guard ${entityId} ${dayOf(date)}`);
      if (how.closed === true) throw new PeriodClosedError('made-up: that month is closed');
    },
    postEntry: async (input) => { log.push('post'); state.posted.push(input); return { id: `je-made-up-reversal-${state.posted.length}` }; },
    markReversed: async (input) => { log.push('mark'); if (how.marks === 0) return 0; state.marks.push(input); return 1; },
  };
  const db: UndoPostingDb = {
    inOneTransaction: async <T>(body: (inside: UndoPostingTx) => Promise<T>): Promise<T> => {
      log.push('transaction opened');
      const before = structuredClone(state);
      try {
        const out = await body(tx);
        log.push('committed');
        return out;
      } catch (thrown) {
        state = before;
        log.push('rolled back');
        throw thrown;
      }
    },
  };
  return { db, log, state: (): PortState => state };
}
const CTX = { userId: CALLER.id, requestId: 'request-made-up-7', createdBy: CALLER.email, today: TODAY };

test('U2 THE POSTING (on a stand-in port) — ONE transaction: the period-close guard on today first, then the reversal — source_type reversal, posted, is_reversal, reverses_entry_id the move’s id, dated today — then the move marked with the reversal’s id', async () => {
  const move = moveOf();
  const plan = planReclassUndo(move);
  const port = portOf();
  assert.deepEqual(await postReclassUndo(port.db, CTX, plan), { reversalId: 'je-made-up-reversal-1' });
  assert.deepEqual(port.log, ['transaction opened', `guard ${TARN.id} 2031-05-17`, 'post', 'mark', 'committed'], 'one transaction; the guard before any write; the reversal, then the mark');
  const { posted, marks } = port.state();
  assert.equal(posted.length, 1, 'one posting of the whole reversal');
  assert.deepEqual(posted[0].entry, {
    userId: CALLER.id,
    entity_id: TARN.id,
    date: TODAY,
    description: `REVERSAL: ${move.description}`,
    source_type: 'reversal',
    source_id: null,
    status: 'posted',
    is_reversal: true,
    reverses_entry_id: move.id,
    request_id: 'request-made-up-7',
    created_by: CALLER.email,
  });
  assert.equal(posted[0].entry.date.getTime(), TODAY.getTime(), 'dated today — the day it was handed');
  assert.deepEqual(posted[0].lines, plan.lines.map((line) => ({ ...line, created_by: CALLER.email })), 'the plan’s lines, each as planned');
  assert.deepEqual(marks, [{ moveId: move.id, reversalId: 'je-made-up-reversal-1' }], 'the move, marked with the reversal it was answered by');
});

test('U2 THE POSTING — a closed period is refused before any write, and nothing is written; a move another undo marked first is refused inside the transaction, and its reversal goes back with it', async () => {
  const plan = planReclassUndo(moveOf());
  const closed = portOf({ closed: true });
  await assert.rejects(() => postReclassUndo(closed.db, CTX, plan), (thrown: unknown) => thrown instanceof PeriodClosedError && thrown.message === 'made-up: that month is closed');
  assert.deepEqual(closed.log, ['transaction opened', `guard ${TARN.id} 2031-05-17`, 'rolled back'], 'the guard, and nothing after it');
  assert.deepEqual(closed.state(), { posted: [], marks: [] });

  const raced = portOf({ marks: 0 });
  await assert.rejects(() => postReclassUndo(raced.db, CTX, plan), (thrown: unknown) => thrown instanceof ValidationError && thrown.status === 409 && thrown.message === RECLASS_UNDO_WORDS.alreadyUndone);
  assert.deepEqual(raced.log, ['transaction opened', `guard ${TARN.id} 2031-05-17`, 'post', 'mark', 'rolled back']);
  assert.deepEqual(raced.state(), { posted: [], marks: [] }, 'the reversal it had posted is gone with the transaction');
});

// ── U3 THE ROUTE ─────────────────────────────────────────────────────────────

/** What the period guard asks the database for — read off the guard itself, run on a probe; nothing of its shape is typed here. */
async function guardAsks(userId: string, bookId: string, date: Date): Promise<Row> {
  const asked: Row[] = [];
  await periodGuard.assertPeriodOpen({ closing_periods: { findFirst: async ({ where }: { where: Row }): Promise<null> => { asked.push(where); return null; } } }, userId, bookId, date);
  assert.equal(asked.length, 1, 'the guard asks once');
  return asked[0];
}
/** The words the period guard refuses a closed month with — the guard's own, read off it on a probe. */
async function guardWords(userId: string, book: { id: string; name: string }, date: Date): Promise<string> {
  try {
    await periodGuard.assertPeriodOpen({ closing_periods: { findFirst: async (): Promise<Row> => ({ made: 'up' }) }, entities: { findFirst: async (): Promise<Row> => ({ name: book.name }) } }, userId, book.id, date);
  } catch (thrown) {
    assert.ok(thrown instanceof PeriodClosedError);
    return thrown.message;
  }
  return assert.fail('the guard let a closed month through');
}
const WRITE = /^tx (journal_entries|ledger_entries|chart_of_accounts)\./;

test('U3 THE ROUTE (RUN on a stand-in prisma) — the gate, in the reclassify route’s order: 401 before anything is read; the user’s 404 before any entry is read; tab:books before the entry is read; then the body — not JSON 400, no journalEntryId 400 — and nothing written', async () => {
  const world = worldOf();
  const moveId = await postMove(world, CALLER, KILN, GLAZE, 21_300, 'made-up memo — the wrong shelf');
  const start = tablesOf(world);
  const post = async (request: unknown, change: (w: World) => void = () => {}): Promise<{ answer: Answer; calls: string[]; asked: Array<[string, unknown]> }> => {
    quiet(world);
    world.email = CALLER.email;
    world.tab = null;
    change(world);
    const answer = await routeOf(world).POST(request);
    assert.deepEqual(tablesOf(world), start, 'nothing written');
    assert.equal(world.opened, 0, 'no transaction opened');
    return { answer, calls: world.calls, asked: world.asked };
  };
  const good = bodyOf({ journalEntryId: moveId });

  const noCookie = await post(good, (w) => { w.email = null; });
  assert.deepEqual(noCookie.answer, { status: 401, body: { error: 'Unauthorized' } });
  assert.deepEqual(noCookie.calls, ['getVerifiedEmail'], 'nothing is read');

  const nobody = await post(good, (w) => { w.email = 'nobody@made-up.example'; });
  assert.deepEqual(nobody.answer, { status: 404, body: { error: 'User not found' } });
  assert.deepEqual(nobody.calls, ['getVerifiedEmail', 'users.findFirst'], 'the user is looked for, and nothing else is read');
  assert.deepEqual(nobody.asked, [['users.findFirst', { email: 'nobody@made-up.example' }]], 'by the verified email, the address itself'); // LOOKUP-EXACT-01 (2026-12-24): re-pointed — the user is found by equality on its address (a case-insensitive equals on it until then)

  const noTab = await post(good, (w) => { w.tab = { status: 403, body: { error: 'made-up: no Books tab' } }; });
  assert.deepEqual(noTab.answer, { status: 403, body: { error: 'made-up: no Books tab' } }, 'the tab gate’s own answer');
  assert.deepEqual(noTab.calls, GATE, 'tab:books, for the caller — and the entry is not read');

  const bad = await post(notJson);
  assert.deepEqual(bad.answer, { status: 400, body: { error: stopRecord.BODY_NOT_JSON_WORDS } });
  assert.deepEqual(bad.calls, GATE);

  for (const body of [{}, { journalEntryId: '' }, { journalEntryId: 7 }, { journalEntryId: null }, { journalEntryId: [moveId] }, { id: moveId }, null, moveId, [moveId]]) {
    const refused = await post(bodyOf(body));
    assert.deepEqual(refused.answer, { status: 400, body: { error: 'journalEntryId is required', field: 'journalEntryId' } }, JSON.stringify(body));
    assert.deepEqual(refused.calls, GATE, `${JSON.stringify(body)}: no entry is read without an id — never the caller’s first one`);
  }

  // The same order in the route's own text: who is asking, the user, the tab, the body, the entry, the rule, the posting.
  const route = code(ROUTE);
  let at = 0;
  for (const step of ['await getVerifiedEmail()', 'await prisma.users.findFirst(', 'await requireTabAccess(user.id, \'tab:books\')', 'await request.json()', 'await prisma.journal_entries.findFirst(', 'planReclassUndo(move)', 'await postReclassUndo(']) {
    assert.equal(count(route, step), 1, `${step}: once`);
    const i = route.indexOf(step, at);
    assert.notEqual(i, -1, `${step} stands after the step before it`);
    at = i + step.length;
  }
});

test('U3 THE ROUTE — the entry is read WHERE id AND userId = the caller: another user’s move answers the 404 an unknown id does, word for word, and stays as it was; its owner undoes it', async () => {
  const world = worldOf();
  const theirs = await postMove(world, OTHER, INK, NIB, 2_500, 'made-up memo — nibs, not ink');
  const start = tablesOf(world);
  const entryReads = (): Array<[string, unknown]> => world.asked.filter(([call]) => call === 'journal_entries.findFirst');

  const unknown = await undo(world, 'je-made-up-nowhere');
  assert.deepEqual(unknown, { status: 404, body: { error: 'Not found' } });
  assert.deepEqual(entryReads(), [['journal_entries.findFirst', { id: 'je-made-up-nowhere', userId: CALLER.id }]]);

  quiet(world);
  const answer = await undo(world, theirs);
  assert.deepEqual(answer, unknown, 'another user’s entry: the same answer — it confirms nothing');
  assert.deepEqual(world.calls, [...GATE, 'journal_entries.findFirst'], 'read once, by id and caller — and nothing after it');
  assert.deepEqual(entryReads(), [['journal_entries.findFirst', { id: theirs, userId: CALLER.id }]]);
  assert.deepEqual(tablesOf(world), start, 'nothing written');
  assert.equal(world.opened, 0);

  // It IS a move that still counts — its owner undoes it.
  quiet(world);
  world.email = OTHER.email;
  const own = await undo(world, theirs);
  assert.equal(own.status, 200);
  assert.deepEqual(entryReads(), [['journal_entries.findFirst', { id: theirs, userId: OTHER.id }]]);
  assert.equal(entryOf(world, theirs).reversed_by_entry_id, own.body.reversalId);
  assert.equal(balanceOf(world, INK), cents(9_000));
  assert.equal(balanceOf(world, NIB), BigInt(0));
});

test('U3 THE ROUTE — the rule’s refusals, each 409 in its own words with nothing written and no transaction opened: a bank entry, an entry posted by hand, a reversal, a move already undone', async () => {
  const world = worldOf();
  const moveId = await postMove(world, CALLER, KILN, GLAZE, 21_300, 'made-up memo — the wrong shelf');
  const first = await undo(world, moveId);
  assert.equal(first.status, 200);
  const reversalId = String(first.body.reversalId);
  const start = tablesOf(world);
  for (const [id, words] of [
    [BANK_ENTRY, RECLASS_UNDO_WORDS.notAMove],
    [HAND_ENTRY, RECLASS_UNDO_WORDS.notAMove],
    [reversalId, RECLASS_UNDO_WORDS.aReversal],
    [moveId, RECLASS_UNDO_WORDS.alreadyUndone],
  ] as const) {
    quiet(world);
    assert.deepEqual(await undo(world, id), refusedWith(words), id);
    assert.deepEqual(world.calls, [...GATE, 'journal_entries.findFirst'], `${id}: refused on what was read`);
    assert.equal(world.opened, 0, `${id}: no transaction`);
    assert.deepEqual(tablesOf(world), start, `${id}: nothing written`);
  }
});

test('U3 THE ROUTE — the posting: ONE transaction — the guard on today, the reversal, then the move’s mark — and the answer { ok: true, reversalId }; the reversal’s every column; the move changed in two columns alone; every balance back where it stood', async () => {
  const world = worldOf();
  const before = tablesOf(world);
  const moveId = await postMove(world, CALLER, KILN, GLAZE, 21_300, 'made-up memo — the wrong shelf');
  assert.equal(balanceOf(world, KILN), cents(56_600), 'the move counted');
  assert.equal(balanceOf(world, GLAZE), cents(33_300), 'the move counted');
  const move = structuredClone(entryOf(world, moveId));
  const moveLines = structuredClone(linesOf(world, moveId));

  world.email = CALLER.email;   // LOOKUP-EXACT-01 (2026-12-24): the cookie's address is the caller's own — the user is found by equality (until then: its upper case, "the cookie's email in another case: the same user")
  const answer = await undo(world, moveId);
  const reversal = world.entries[world.entries.length - 1];
  assert.deepEqual(answer, { status: 200, body: { ok: true, reversalId: reversal.id } });
  assert.notEqual(reversal.id, moveId);

  // ONE transaction. Inside it: the guard before any write; the reversal's writes, then the mark. Nothing is written outside it.
  assert.equal(world.opened, 1);
  assert.equal(world.rolledBack, 0);
  assert.deepEqual(world.calls.slice(0, 5), [...GATE, 'journal_entries.findFirst', '$transaction']);
  const inside = world.calls.slice(5);
  const guardAt = inside.indexOf('tx closing_periods.findFirst');
  const writes = inside.map((call, i) => (WRITE.test(call) ? i : -1)).filter((i) => i >= 0);
  assert.notEqual(guardAt, -1, 'the period-close guard ran, inside the transaction');
  assert.ok(guardAt < writes[0], 'the guard before any write');
  assert.equal(count(inside.join('\n'), 'tx journal_entries.create'), 1, 'one reversal');
  assert.equal(count(inside.join('\n'), 'tx journal_entries.updateMany'), 1, 'one mark');
  assert.equal(inside[writes[writes.length - 1]], 'tx journal_entries.updateMany', 'the mark is the last write — after the reversal and its balance moves');
  assert.deepEqual(world.asked.filter(([call]) => call === 'tx closing_periods.findFirst'), [['tx closing_periods.findFirst', await guardAsks(CALLER.id, TARN.id, TODAY)]], 'the guard, asked of the caller, the move’s own book and today');

  // The reversal: every column.
  assert.deepEqual(reversal, {
    id: reversal.id,
    userId: CALLER.id,
    entity_id: TARN.id,
    date: reversal.date,
    description: `REVERSAL: ${move.description}`,
    source_type: 'reversal',
    source_id: null,
    status: 'posted',
    is_reversal: true,
    reverses_entry_id: moveId,
    reversed_by_entry_id: null,
    request_id: 'request-made-up-1',
    created_by: CALLER.email, // LOOKUP-EXACT-01 (2026-12-24): re-pointed with :717 — CALLER.email.toUpperCase() until then
    vendor_id: null,
    metadata: undefined,
    document_reservation_id: null,
    document_money_event_id: null,
  });
  assert.equal(reversal.date.getTime(), TODAY.getTime(), 'dated today — the route’s clock');
  assert.ok(move.description.length > 0 && reversal.description === `REVERSAL: ${move.description}`);
  // Its lines: the move's, each on its opposite side, the same amount.
  assert.deepEqual(
    linesOf(world, reversal.id).map((l) => ({ account_id: l.account_id, entry_type: l.entry_type, amount: l.amount, created_by: l.created_by })),
    moveLines.map((l) => ({ account_id: l.account_id, entry_type: l.entry_type === 'D' ? 'C' : 'D', amount: l.amount, created_by: CALLER.email })), // LOOKUP-EXACT-01 (2026-12-24): re-pointed with :717 — CALLER.email.toUpperCase() until then
  );
  assert.equal(moveLines.length, 2);

  // The move: marked — status and reversed_by_entry_id, by a WHERE that names the caller and takes only a move no reversal answers — and nothing else of it changed.
  assert.deepEqual(world.asked.filter(([call]) => call === 'tx journal_entries.updateMany'), [['tx journal_entries.updateMany', {
    where: { id: moveId, userId: CALLER.id, reversed_by_entry_id: null },
    data: { status: 'reversed', reversed_by_entry_id: reversal.id },
  }]]);
  assert.deepEqual(entryOf(world, moveId), { ...move, status: 'reversed', reversed_by_entry_id: reversal.id });
  assert.deepEqual(linesOf(world, moveId), moveLines, 'the move’s own lines stand as posted');

  // Every balance is back where it stood before the move, and each is still what its lines sum to; every other entry is untouched.
  for (const was of before.accounts) {
    assert.equal(balanceOf(world, was.id), was.settled_balance, `${was.name}: back where it stood`);
    assert.equal(sumOfLines(world, was.id), was.settled_balance, `${was.name}: what its lines sum to`);
  }
  assert.equal(balanceOf(world, KILN), cents(77_900));
  assert.equal(balanceOf(world, GLAZE), cents(12_000));
  assert.deepEqual(world.accounts.map((a) => [a.id, a.version]), before.accounts.map((a) => [a.id, a.id === KILN || a.id === GLAZE ? 2 : 0]), 'the two accounts moved twice — by the move, and back');
  assert.deepEqual(world.entries.filter((e) => e.id !== moveId && e.id !== reversal.id), before.entries);
  assert.deepEqual(world.lines.filter((l) => l.journal_entry_id !== moveId && l.journal_entry_id !== reversal.id), before.lines);

  // Credit-normal accounts, through the same route: the two balances go back the same way.
  const incomeMove = await postMove(world, CALLER, MUGS, BOWLS, 9_900, 'made-up memo — bowls, not mugs');
  assert.equal(balanceOf(world, MUGS), cents(110_100));
  assert.equal(balanceOf(world, BOWLS), cents(14_900));
  const incomeLines = structuredClone(linesOf(world, incomeMove));
  world.email = CALLER.email;
  const second = await undo(world, incomeMove);
  assert.equal(second.status, 200);
  assert.deepEqual(
    linesOf(world, String(second.body.reversalId)).map((l) => [l.account_id, l.entry_type, l.amount]),
    incomeLines.map((l) => [l.account_id, l.entry_type === 'D' ? 'C' : 'D', l.amount]),
  );
  assert.equal(balanceOf(world, MUGS), cents(120_000));
  assert.equal(balanceOf(world, BOWLS), cents(5_000));
  for (const a of world.accounts) assert.equal(sumOfLines(world, a.id), a.settled_balance, `${a.name}: what its lines sum to`);
});

test('U3 THE ROUTE — a closed period: 409 in the guard’s own words and nothing written; a fault inside the transaction: the fixed line at 500 and everything put back; a move marked by another undo in the meantime: 409, and this undo’s reversal gone with its transaction', async () => {
  const world = worldOf();
  const moveId = await postMove(world, CALLER, KILN, GLAZE, 21_300, 'made-up memo — the wrong shelf');
  const start = tablesOf(world);

  // The made-up today's month is closed for the move's book — the closed row is what the guard itself asks for.
  world.closed = [await guardAsks(CALLER.id, TARN.id, TODAY)];
  const closed = await undo(world, moveId);
  assert.deepEqual(closed, { status: 409, body: { error: await guardWords(CALLER.id, TARN, TODAY) } });
  assert.equal(world.opened, 1);
  assert.equal(world.rolledBack, 1);
  assert.deepEqual(world.calls.filter((call) => WRITE.test(call)), [], 'the guard refused before any write was asked for');
  assert.deepEqual(tablesOf(world), start, 'nothing written');
  // Another book's closed month, and another user's, close nothing here.
  world.closed = [await guardAsks(CALLER.id, FELL.id, TODAY), await guardAsks(OTHER.id, TARN.id, TODAY), await guardAsks(CALLER.id, TARN.id, MOVE_DAY)];
  quiet(world);
  const open = structuredClone(world);
  assert.equal((await undo(open, moveId)).status, 200, 'only today’s month, for the caller and the move’s book, is asked about');
  world.closed = [];

  // The mark fails: the fixed line, the fault's own text nowhere in the answer — and the reversal and both balance moves are put back.
  quiet(world);
  world.hook = { at: 'tx journal_entries.updateMany', run: () => { throw new Error('made-up database fault: the connection dropped'); } };
  const logged = console.error;
  console.error = (): void => {};
  let fault: Answer;
  try { fault = await undo(world, moveId); } finally { console.error = logged; world.hook = null; }
  assert.deepEqual(fault, { status: 500, body: { ok: false, stage: 'COA reclassify undo', error: 'Failed to undo the move', message: 'Failed to undo the move' } });
  assert.ok(world.calls.includes('tx journal_entries.create') && world.calls.includes('tx chart_of_accounts.update'), 'the reversal had been posted');
  assert.equal(world.calls[world.calls.length - 1], 'ROLLBACK');
  assert.deepEqual(tablesOf(world), start, 'and it went back, with its balance moves');

  // Another undo marks the move after this one read it: this one's mark finds nothing to take, and its own reversal goes back.
  quiet(world);
  world.hook = { at: 'tx journal_entries.updateMany', run: () => { Object.assign(entryOf(world, moveId), { status: 'reversed', reversed_by_entry_id: 'je-made-up-the-other-undo' }); } };
  let raced: Answer;
  try { raced = await undo(world, moveId); } finally { world.hook = null; }
  assert.deepEqual(raced, refusedWith(RECLASS_UNDO_WORDS.alreadyUndone));
  assert.equal(world.rolledBack, 1);
  assert.equal(world.entries.some((e) => e.reverses_entry_id === moveId), false, 'no reversal of this undo’s is left');
  assert.deepEqual(world.accounts, start.accounts, 'no balance moved');
});

test('U3 THE ROUTE — its one write names the caller and takes only a move no reversal answers; who is asking is proven before it; the reversal is postJournal’s to write, inside its one transaction; no audit row, no entity setup, no other write', () => {
  const route = code(ROUTE);
  assert.deepEqual(exportedMethods(route).map((m) => m.method), ['POST']);
  assert.equal(inScope(route), true, 'a writing route — the ownership law reads it');
  const handlers = handlerIdentity(route);
  assert.equal(handlers.length, 1);
  for (const h of handlers) assert.ok(h.identityAt !== null && h.firstWriteAt !== null && h.identityAt < h.firstWriteAt, 'who is asking, before the first write');
  const verdicts = judgeWrites(route);
  assert.deepEqual(verdicts.map((v) => [v.site.model, v.site.op, v.ok, v.how]), [['journal_entries', 'updateMany', true, 'caller']]);
  assert.equal((verdicts[0].site.where ?? '').replace(/\s+/g, ' '), '{ id: moveId, userId: user.id, reversed_by_entry_id: null }');
  assert.deepEqual(writeSites(route).map((s) => `${s.model}.${s.op}`), ['journal_entries.updateMany'], 'it creates no journal or ledger row of its own');
  assert.equal(count(route, 'data: { status: \'reversed\', reversed_by_entry_id: reversal },'), 1);
  assert.equal(count(route, 'postJournal(prisma, '), 1, 'one transaction — postJournal’s');
  assert.equal(count(route, 'postEntry: post,'), 1, 'the reversal goes through its `post`');
  assert.equal(count(route, 'assertPeriodOpen: (entityId, date) => assertPeriodOpen(tx, user.id, entityId, date),'), 1, 'the guard reads inside the transaction, for the caller');
  assert.equal(count(route, 'where: { id: journalEntryId, userId: user.id },'), 1);
  assert.equal(count(route, '{ userId: user.id, requestId: randomUUID(), createdBy: userEmail, today: new Date() },'), 1, 'today is the route’s clock, read once');
  assert.doesNotMatch(route, /requireEntitySetup|writeAuditLog|audit_log|auditTrail/);
  assert.doesNotMatch(route, /\$queryRaw|\$executeRaw|\.delete\(|\.deleteMany\(|\.upsert\(|\.create\(|\.createMany\(/);
  assert.deepEqual([...route.matchAll(/from '([^']+)'/g)].map((m) => m[1]), ['crypto', 'next/server', '@/lib/prisma', '@/lib/cookie-auth', '@/lib/auth-helpers',
    '@/lib/http/failClosedResponse', '@/lib/period-close-guard', '@/lib/coa/reclassify', '@/lib/posting/postJournal', '@/lib/operations/stopRecord']);
  // The posting's own order, in the rule's file: the guard, the reversal, the mark — inside the one transaction.
  const rule = code(RULE);
  const posting = declarationOf(rule, 'export async function postReclassUndo(');
  let at = 0;
  for (const step of ['return db.inOneTransaction(async (tx) => {', 'await tx.assertPeriodOpen(plan.entityId, ctx.today);', 'await tx.postEntry({', 'await tx.markReversed({ moveId: plan.moveId, reversalId: reversal.id });', 'if (marked !== 1) throw new ValidationError(RECLASS_UNDO_WORDS.alreadyUndone, { status: 409 });']) {
    assert.equal(count(posting, step), 1, `${step}: once`);
    const i = posting.indexOf(step, at);
    assert.notEqual(i, -1, `${step} stands after the step before it`);
    at = i + step.length;
  }
});

// ── U4 THE STATEMENTS ────────────────────────────────────────────────────────

interface Where { readonly sql: string; readonly values: readonly unknown[] }
interface Clause { readonly clause: string; readonly keeps: (entry: EntryRow) => boolean }
/**
 * The WHERE the statements' read handed its query, as rules over the made-up entries: each clause read by its own text, each ?
 * taking the next value in order. A clause this stand-in does not know is a failure — nothing is kept or dropped by a guess.
 */
function clausesOf(where: Where): Clause[] {
  let taken = 0;
  const take = (): unknown => {
    assert.ok(taken < where.values.length, 'a value stands for every ?');
    taken += 1;
    return where.values[taken - 1];
  };
  const rules = where.sql.split(' AND ').map((clause): Clause => {
    if (clause === 'je."userId" = ?') { const user = take(); return { clause, keeps: (e) => e.userId === user }; }
    if (clause === 'je.is_reversal = false') return { clause, keeps: (e) => e.is_reversal === false };
    if (clause === 'je.reversed_by_entry_id IS NULL') return { clause, keeps: (e) => e.reversed_by_entry_id === null };
    if (clause === 'je.entity_id = ?') { const book = take(); return { clause, keeps: (e) => e.entity_id === book }; }
    if (clause === 'je.date >= ?::date') { const from = String(take()); return { clause, keeps: (e) => dayOf(e.date) >= from }; }
    if (clause === 'je.date <= ?::date') { const to = String(take()); return { clause, keeps: (e) => dayOf(e.date) <= to }; }
    if (clause === 'je.source_type <> \'year_end_close\'') return { clause, keeps: (e) => e.source_type !== 'year_end_close' };
    return assert.fail(`the stand-in knows no clause ${JSON.stringify(clause)}`);
  });
  assert.equal(taken, where.values.length, 'every value was asked for by a ?');
  return rules;
}
/** The clauses of a WHERE that hold an entry out — none: the read counts it. */
const heldOutBy = (where: Where, entry: EntryRow): string[] => clausesOf(where).filter((rule) => !rule.keeps(entry)).map((rule) => rule.clause);

/** The statements' own read, RUN over the made-up world: its query answered by the WHERE it handed over, one row an account. */
async function statementsOf(world: World, entityId: string | null) {
  const seen: Where[] = [];
  const db = {
    entities: {
      findFirst: async ({ where, select }: { where: Row; select: Row }): Promise<Row | null> => {
        const book = BOOKS.find((b) => matches(b, where));
        return book === undefined ? null : pick(book, select);
      },
    },
    $queryRaw: (_strings: TemplateStringsArray, ...holes: unknown[]): Promise<unknown> => {
      assert.equal(holes.length, 1, 'the query text has one hole — its WHERE');
      const where = holes[0] as Where;
      seen.push(where);
      const rules = clausesOf(where);
      const sums = new Map<string, { readonly account: AccountRow; debits: bigint; credits: bigint }>();
      for (const entry of world.entries) {
        if (!rules.every((rule) => rule.keeps(entry))) continue;
        for (const line of linesOf(world, entry.id)) {
          const row = world.accounts.find((a) => a.id === line.account_id) ?? assert.fail(`line ${line.id} names no account`);
          const known = sums.get(row.id);
          const sum = known === undefined ? { account: row, debits: BigInt(0), credits: BigInt(0) } : known;
          sums.set(row.id, sum);
          if (line.entry_type === 'D') sum.debits += line.amount;
          else sum.credits += line.amount;
        }
      }
      const order = (a: AccountRow, b: AccountRow): number => (a.code < b.code ? -1 : a.code > b.code ? 1 : a.name < b.name ? -1 : 1);
      return Promise.resolve([...sums.values()].sort((a, b) => order(a.account, b.account)).map((sum) => ({
        code: sum.account.code, name: sum.account.name, type: sum.account.account_type, debits: sum.debits.toString(), credits: sum.credits.toString(),
      })));
    },
  };
  const read = await readStatements(db as never, { userId: CALLER.id, entityId, year: 2031 });
  assert.equal(seen.length, 2, 'the year’s two row sets: through its last day, and within it');
  return { toDate: read.toDate, inPeriod: read.inPeriod, seen };
}

test('U4 THE STATEMENTS — a move and its reversal are not live: the read’s own standing filters hold both out, each by one clause of its WHERE; the year’s rows read after the undo exactly as they read before the move — all books, and the one book', async () => {
  const world = worldOf();
  const rowOf = (rows: readonly { code: string; debits: number; credits: number }[], codeDigits: string) => {
    const row = rows.find((r) => r.code === codeDigits) ?? assert.fail(`no row ${codeDigits}`);
    return { debits: row.debits, credits: row.credits };
  };
  const before = await statementsOf(world, null);
  const beforeBook = await statementsOf(world, TARN.id);
  assert.deepEqual(rowOf(before.toDate, '6417'), { debits: 77_900, credits: 0 });
  assert.deepEqual(rowOf(before.toDate, '6431'), { debits: 12_000, credits: 0 });

  // The move counts while it is live: no clause holds it out, and both accounts' rows move.
  const moveId = await postMove(world, CALLER, KILN, GLAZE, 21_300, 'made-up memo — the wrong shelf');
  const moved = await statementsOf(world, null);
  for (const where of moved.seen) assert.deepEqual(heldOutBy(where, entryOf(world, moveId)), [], 'a live move is counted');
  for (const rows of [moved.toDate, moved.inPeriod]) {
    assert.deepEqual(rowOf(rows, '6417'), { debits: 77_900, credits: 21_300 });
    assert.deepEqual(rowOf(rows, '6431'), { debits: 33_300, credits: 0 });
  }

  const answer = await undo(world, moveId);
  assert.equal(answer.status, 200);
  const reversalId = String(answer.body.reversalId);

  // After the undo: each is held out by ONE clause of the read's own WHERE — the move by the reversal that answers it, the reversal by being one.
  const after = await statementsOf(world, null);
  const afterBook = await statementsOf(world, TARN.id);
  for (const where of [...after.seen, ...afterBook.seen]) {
    assert.deepEqual(heldOutBy(where, entryOf(world, moveId)), ['je.reversed_by_entry_id IS NULL'], 'the move: a reversal answers it');
    assert.deepEqual(heldOutBy(where, entryOf(world, reversalId)), ['je.is_reversal = false'], 'the reversal: it is one');
    assert.deepEqual(heldOutBy(where, entryOf(world, BANK_ENTRY)), [], 'a live entry is still counted');
  }
  // So every row reads as it did before the move was made.
  assert.deepEqual({ toDate: after.toDate, inPeriod: after.inPeriod }, { toDate: before.toDate, inPeriod: before.inPeriod }, 'all books: as before the move');
  assert.deepEqual({ toDate: afterBook.toDate, inPeriod: afterBook.inPeriod }, { toDate: beforeBook.toDate, inPeriod: beforeBook.inPeriod }, 'the one book: as before the move');
  assert.deepEqual(rowOf(after.toDate, '6417'), { debits: 77_900, credits: 0 });
  assert.deepEqual(rowOf(after.toDate, '6431'), { debits: 12_000, credits: 0 });
});

// ── U5 THE BUTTON ────────────────────────────────────────────────────────────

/** Markup as it reads: no tags, React's escapes turned back. */
const wordsIn = (html: string): string => html.replace(/<[^>]+>/g, '').replace(/&#x27;/g, '\'').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
/** The one opening tag that carries an attribute. */
const tagWith = (html: string, attr: string): string => {
  const found = html.match(new RegExp(`<[a-z]+(?: [^<>]*)? ${attr}(?:="[^"]*")?(?: [^<>]*)?/?>`, 'g')) ?? [];
  assert.equal(found.length, 1, `${attr}: ${found.length} in the markup`);
  return found[0];
};
/** A button's tag carries the disabled attribute — the attribute itself, not the `disabled:` its class names a look for. */
const standsDown = (tag: string): boolean => tag.includes(' disabled=""');
/** The three columns of an entry, as the journal's route puts them on the wire. */
const wireOf = (entry: EntryRow): UndoFacts => ({ source_type: entry.source_type, is_reversal: entry.is_reversal, reversed_by_entry_id: entry.reversed_by_entry_id });
const nothing = (): void => {};
const lineOf = (entry: UndoFacts, sending: boolean, refused: string | null): string =>
  renderToStaticMarkup(React.createElement(ReclassUndoView, { entry, sending, refused, onUndo: nothing, onKeep: nothing }));
/** Every <button> in a file: its class, the attributes it carries and what stands in it — read off the file's own syntax tree. */
function buttonsOf(file: string): Array<{ className: string; attrs: string[]; says: string }> {
  const tree = ts.createSourceFile(file, code(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const out: Array<{ className: string; attrs: string[]; says: string }> = [];
  const visit = (node: ts.Node): void => {
    if (ts.isJsxElement(node) && node.openingElement.tagName.getText() === 'button') {
      const attrs = node.openingElement.attributes.properties.filter(ts.isJsxAttribute);
      const named = attrs.find((a) => a.name.getText() === 'className');
      const className = named !== undefined && named.initializer !== undefined && ts.isStringLiteral(named.initializer) ? named.initializer.text : '';
      out.push({ className, attrs: attrs.map((a) => a.name.getText()), says: node.children.map((c) => c.getText()).join('').trim() });
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return out;
}

test('U5 THE BUTTON (RENDERED) — on a live move: the question, then “undo this move” in the panel’s own purple button class and “keep it” in its bordered one, and no refusal; while it is sending both stand down; a refusal is printed in red; the handlers are the two handed in', async () => {
  const world = worldOf();
  const moveId = await postMove(world, CALLER, KILN, GLAZE, 21_300, 'made-up memo — the wrong shelf');
  const live = wireOf(entryOf(world, moveId));
  assert.deepEqual(live, { source_type: 'reclass', is_reversal: false, reversed_by_entry_id: null });

  const html = lineOf(live, false, null);
  assert.equal(wordsIn(html), `${RECLASS_UNDO_WORDS.ask}${RECLASS_UNDO_WORDS.undo}${RECLASS_UNDO_WORDS.keep}`, 'the question, the two buttons, and not a word more');
  assert.equal(wordsIn(html), 'Undo this move? Both entries leave every statement, and each account\'s balance goes back.undo this movekeep it');
  assert.equal(count(html, '<button '), 2);
  tagWith(html, 'data-reclass-undo');
  assert.equal(count(html, 'role="alert"'), 0, 'no refusal is drawn before one comes');

  // The panel's own classes, read off the panel: its purple posting button and its bordered one — the undo's two wear them, typed the same.
  const buttons = buttonsOf(ENGINE);
  const only = (found: typeof buttons, what: string) => { assert.equal(found.length, 1, what); return found[0]; };
  const purple = only(buttons.filter((b) => b.says.includes('Post Entry')), 'the panel’s posting button');
  const bordered = only(buttons.filter((b) => b.says === 'Save as Draft'), 'the panel’s bordered button');
  const sendButton = only(buttons.filter((b) => b.attrs.includes('data-reclass-undo-send')), 'the undo’s button');
  const keepButton = only(buttons.filter((b) => b.attrs.includes('data-reclass-undo-keep')), 'the keep button');
  assert.match(purple.className, /(^| )bg-brand-purple( |$)/);
  assert.match(bordered.className, /(^| )border( |$)/);
  assert.equal(sendButton.className, purple.className, 'the panel’s own purple button class');
  assert.equal(keepButton.className, bordered.className, 'the panel’s own bordered button class');
  assert.equal(sendButton.says, '{RECLASS_UNDO_WORDS.undo}');
  assert.equal(keepButton.says, '{RECLASS_UNDO_WORDS.keep}');
  const sendTag = tagWith(html, 'data-reclass-undo-send');
  const keepTag = tagWith(html, 'data-reclass-undo-keep');
  assert.ok(sendTag.includes(`class="${purple.className}"`) && sendTag.includes('type="button"') && !standsDown(sendTag));
  assert.ok(keepTag.includes(`class="${bordered.className}"`) && keepTag.includes('type="button"') && !standsDown(keepTag));
  assert.ok(html.indexOf(RECLASS_UNDO_WORDS.undo) < html.indexOf(RECLASS_UNDO_WORDS.keep), 'undo, then keep');

  // While the undo is on its way, both buttons stand down.
  const sending = lineOf(live, true, null);
  assert.ok(standsDown(tagWith(sending, 'data-reclass-undo-send')), 'the undo button stands down');
  assert.ok(standsDown(tagWith(sending, 'data-reclass-undo-keep')), 'the keep button stands down');

  // A refusal: the words it came with, in red, said to a screen reader — under the two buttons, which stand again.
  const refused = lineOf(live, false, RECLASS_UNDO_WORDS.alreadyUndone);
  assert.ok(tagWith(refused, 'data-reclass-undo-refused').includes('role="alert"'));
  assert.equal(count(refused, `<span class="text-brand-red">${RECLASS_UNDO_WORDS.alreadyUndone}</span>`), 1, 'the house’s red words');
  assert.equal(wordsIn(refused), `${RECLASS_UNDO_WORDS.ask}${RECLASS_UNDO_WORDS.undo}${RECLASS_UNDO_WORDS.keep}${RECLASS_UNDO_WORDS.alreadyUndone}`);
  assert.ok(!standsDown(tagWith(refused, 'data-reclass-undo-send')) && !standsDown(tagWith(refused, 'data-reclass-undo-keep')), 'both stand again');

  // THE HANDLERS, CALLED: each button is handed the one meant for it.
  const pressed: string[] = [];
  const element = ReclassUndoView({ entry: live, sending: false, refused: null, onUndo: () => { pressed.push('undo'); }, onKeep: () => { pressed.push('keep'); } });
  const byAttr = (node: unknown, attr: string): Record<string, unknown>[] => {
    if (Array.isArray(node)) return node.flatMap((one) => byAttr(one, attr));
    if (!React.isValidElement(node)) return [];
    const props = node.props as Record<string, unknown>;
    return [...(attr in props ? [props] : []), ...byAttr(props.children, attr)];
  };
  const one = (attr: string): Record<string, unknown> => { const found = byAttr(element, attr); assert.equal(found.length, 1, attr); return found[0]; };
  (one('data-reclass-undo-keep').onClick as () => void)();
  (one('data-reclass-undo-send').onClick as () => void)();
  assert.deepEqual(pressed, ['keep', 'undo']);
});

test('U5 THE BUTTON (RENDERED) — nothing at all on a bank entry, an entry posted by hand, a reversal or a move already undone — the very entries the route’s undo left behind; nor on a row that does not carry a column', async () => {
  const world = worldOf();
  const moveId = await postMove(world, CALLER, KILN, GLAZE, 21_300, 'made-up memo — the wrong shelf');
  assert.notEqual(lineOf(wireOf(entryOf(world, moveId)), false, null), '', 'the move, while it counts');
  const answer = await undo(world, moveId);
  assert.equal(answer.status, 200);
  const shown = (id: string): UndoFacts => wireOf(entryOf(world, id));
  assert.deepEqual(shown(BANK_ENTRY), { source_type: 'plaid_txn', is_reversal: false, reversed_by_entry_id: null });
  assert.deepEqual(shown(String(answer.body.reversalId)), { source_type: 'reversal', is_reversal: true, reversed_by_entry_id: null });
  assert.deepEqual(shown(moveId), { source_type: 'reclass', is_reversal: false, reversed_by_entry_id: answer.body.reversalId });
  for (const [what, entry] of [
    ['a bank entry', shown(BANK_ENTRY)],
    ['an entry posted by hand', shown(HAND_ENTRY)],
    ['a reversal', shown(String(answer.body.reversalId))],
    ['a move already undone', shown(moveId)],
    ['a row with no source_type', { is_reversal: false, reversed_by_entry_id: null } as UndoFacts],
    ['a row with no is_reversal', { source_type: 'reclass', reversed_by_entry_id: null } as UndoFacts],
    ['a row with no reversed_by_entry_id', { source_type: 'reclass', is_reversal: false } as UndoFacts],
  ] as const) {
    for (const [sending, refused] of [[false, null], [true, null], [false, 'made-up refusal']] as const) {
      assert.equal(lineOf(entry, sending, refused), '', `${what}: nothing is drawn`);
    }
    assert.equal(ReclassUndoView({ entry, sending: false, refused: null, onUndo: nothing, onKeep: nothing }), null, what);
  }
});

test('U5 THE BUTTON — where it stands: once, in the opened entry and under no other condition, right under its lines table; handed the row, the reload and the close; the line it draws is the rule’s one reading; a refusal is shown and only a posted undo reloads', () => {
  const engine = code(ENGINE);
  const tree = ts.createSourceFile(ENGINE, engine, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const mounts: ts.JsxSelfClosingElement[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isJsxSelfClosingElement(node) && node.tagName.getText() === 'ReclassUndo') mounts.push(node);
    ts.forEachChild(node, visit);
  };
  visit(tree);
  assert.equal(mounts.length, 1, 'mounted once');
  const mount = mounts[0];
  assert.equal(mount.getText(), '<ReclassUndo entry={txn} onUndone={onReload} onKeep={() => setExpandedId(null)} />', 'the row; the reload when it is undone; "keep it" closes the entry');
  // Right under the lines: the element before it, in the opened entry's own box, is the lines table.
  const box = mount.parent;
  assert.ok(ts.isJsxElement(box), 'it stands in the opened entry’s box');
  const drawn = box.children.filter((child) => !(ts.isJsxText(child) && child.getText().trim() === '') && !(ts.isJsxExpression(child) && child.expression === undefined));
  const under = drawn[drawn.indexOf(mount) - 1];
  assert.ok(under !== undefined && ts.isJsxElement(under) && under.openingElement.tagName.getText() === 'table', 'under its lines');
  // In the opened entry, and under no condition of its own.
  let node: ts.Node = mount;
  while (!(ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken)) {
    assert.ok(!ts.isConditionalExpression(node) && !ts.isSourceFile(node), 'no condition stands between the undo line and the opened entry');
    node = node.parent;
  }
  assert.equal(node.left.getText(), 'isExpanded', 'drawn in the opened entry');

  // What decides whether it draws: the rule's one reading, and nothing of the screen's own.
  const view = declarationOf(engine, 'export function ReclassUndoView(');
  assert.equal(count(view, 'if (reclassUndoRefusal(entry) !== null) return null;'), 1);
  assert.doesNotMatch(view, /source_type|is_reversal|reversed_by|isReversed|getDerivedStatus/, 'the view reads no column of its own');
  assert.equal(count(engine, 'reversed_by_entry_id: string | null;'), 1, 'the row type carries the wire’s own name');
  // One opened entry's state: a press while sending is no second send; a refusal is shown; only a posted undo reloads.
  const holder = declarationOf(engine, 'function ReclassUndo(');
  let at = 0;
  for (const step of ['if (sending) return;', 'setSending(true);', 'setRefused(null);', 'void sendReclassUndo(entry.id).then((words) => {', 'setSending(false);', 'if (words === null) onUndone();', 'else setRefused(words);',
    'return <ReclassUndoView entry={entry} sending={sending} refused={refused} onUndo={undo} onKeep={onKeep} />;']) {
    assert.equal(count(holder, step), 1, `${step}: once`);
    const i = holder.indexOf(step, at);
    assert.notEqual(i, -1, `${step} stands after the step before it`);
    at = i + step.length;
  }
});

test('U5 THE BUTTON — the send: the move’s id to the undo route, one request a press; posted → null; a refusal → the route’s own words; no reason, no JSON, no answer at all → words that say so — never a blank, never taken for a yes', async () => {
  const real = globalThis.fetch;
  const sent: Array<[unknown, unknown]> = [];
  let next: () => Promise<unknown> = async () => assert.fail('no answer is queued');
  const answers = (status: number, body: unknown) => async (): Promise<unknown> => ({ ok: status >= 200 && status < 300, status, json: async (): Promise<unknown> => body });
  globalThis.fetch = (async (url: unknown, init: unknown): Promise<unknown> => { sent.push([url, init]); return next(); }) as unknown as typeof fetch;
  try {
    next = answers(200, { ok: true, reversalId: 'je-made-up-reversal' });
    assert.equal(await sendReclassUndo('je-made-up-move'), null);
    assert.deepEqual(sent, [[RECLASS_UNDO_ROUTE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ journalEntryId: 'je-made-up-move' }) }]]);

    // The route's refusals, as the route answers them (U3): the rule's words in its envelope; the guard's words; the gate's.
    next = answers(409, refusedWith(RECLASS_UNDO_WORDS.alreadyUndone).body);
    assert.equal(await sendReclassUndo('je-made-up-move'), RECLASS_UNDO_WORDS.alreadyUndone);
    next = answers(409, { error: 'made-up: that month is closed' });
    assert.equal(await sendReclassUndo('je-made-up-move'), 'made-up: that month is closed');
    next = answers(401, { error: 'Unauthorized' });
    assert.equal(await sendReclassUndo('je-made-up-move'), 'Unauthorized');

    // An answer that gives no reason, or is not JSON, or never comes: said by name.
    next = answers(403, {});
    assert.equal(await sendReclassUndo('je-made-up-move'), noReasonWords(RECLASS_UNDO_ROUTE, 403));
    next = answers(500, { error: '' });
    assert.equal(await sendReclassUndo('je-made-up-move'), noReasonWords(RECLASS_UNDO_ROUTE, 500));
    next = async (): Promise<unknown> => ({ ok: false, status: 502, json: async (): Promise<unknown> => { throw new SyntaxError('made-up: not JSON'); } });
    assert.equal(await sendReclassUndo('je-made-up-move'), notJsonWords(RECLASS_UNDO_ROUTE, 502));
    next = async (): Promise<unknown> => { throw new TypeError('made-up: the network is down'); };
    assert.equal(await sendReclassUndo('je-made-up-move'), 'made-up: the network is down');
    assert.equal(sent.length, 8, 'one request a press');
    for (const [url] of sent) assert.equal(url, RECLASS_UNDO_ROUTE);
  } finally {
    globalThis.fetch = real;
  }
});

// ── U6 THE BANK PATH ─────────────────────────────────────────────────────────

test('U6 THE BANK PATH — reversePlaidTransaction keeps every line it has: its file’s text from the function’s first line (:330) to the file’s end is main’s, byte for byte; the undo goes nowhere near it', () => {
  // The whole file, comment and code alike, put back together by the one reader — an exact equality over an artefact.
  const text = rejoin(code(BANK_PATH), comments(BANK_PATH));
  const lines = text.split('\n');
  const first = lines.findIndex((line) => line.startsWith('export async function reversePlaidTransaction('));
  assert.equal(first + 1, 330, 'the function opens where main holds it');
  const tail = lines.slice(first).join('\n');
  assert.equal(tail.length, 4036, 'as long as main’s');
  assert.equal(createHash('sha256').update(tail, 'utf8').digest('hex'), '2d01dd1b351c136133e69cf67236ec96804d79abbc9c97bc5a13f59d7ea18846', 'main’s text from :330 to the end (e4ab2517), byte for byte');
  for (const file of [RULE, ROUTE, ENGINE]) assert.equal(count(code(file), 'reversePlaidTransaction'), 0, `${file} does not call the bank’s reversal`);
});
