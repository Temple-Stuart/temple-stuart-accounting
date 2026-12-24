/**
 * ONELIST-02 (Alex, 2026-12-22): THE CLEAN LIST GOES IN — PREVIEW SHOWS EVERY MOVE, GO MAKES THEM. One pasted sheet says, of every
 * account, subcategory and item, whether it stays, merges, retires or waits. The reader (cleanList.ts readCleanList) reads the text;
 * the plan (planCleanList) places each row in the caller's books and gives it its fate in words and the calls the Go will make; one
 * new route answers the plan and writes nothing; the Chart of accounts page shows it under the sets' panel; the Go (cleanListGo.ts
 * runCleanListGo) makes the calls through the routes the app already has, each phase from a fresh preview.
 *   C1 THE READER · C2 THE PLAN · C3 THE ROUTE · C4 THE PAGE · C5 THE GO
 * The reader and the plan run pure; the route RUNS on a stand-in prisma (its code transpiled, every import handed in — this step's
 * rules as they are); the panel is RENDERED (renderToStaticMarkup) and its handlers CALLED; the Go runs on a stand-in send that keeps
 * a made-up world and answers each route as that route answers. Every file is read through the one reader (src/lib/sourceText.ts).
 * It pins this step's own files alone (PINS-01). No database, no browser, no network, no clock. Every book, account, subcategory,
 * item, plan, bank row, entry, day, amount, user and id here is made up.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { code, comments } from '../sourceText';
import { ValidationError } from '../errors/ValidationError';
import * as cleanListRule from '../coa/cleanList';
import {
  CLEAN_LIST_MAX_CHARS, CLEAN_LIST_TEXT_WORDS, cleanDayWords, cleanMonthWords, planCleanList, readCleanList, tooLongWords,
  type CleanListPlan, type CleanPlanRow, type CleanWorld, type WorldAccount, type WorldBankRow, type WorldBook, type WorldClosedMonth, type WorldEntry,
  type WorldItem, type WorldSub,
} from '../coa/cleanList';
import {
  ADD_WORDS, CLEAN_LIST_HEADS, CLEAN_LIST_PANEL_WORDS, FATE_CLASS, ITEMS_ROUTE, LEFT_WAITING_WORDS, NO_SUBCATEGORY_YET_WORDS, PLANS_WORDS, PREVIEW_ROUTE,
  RETIRE_WORDS, SUBCATEGORIES_ROUTE, accountRouteOf, afterPreview, doneWords, goEnabled, notDoneWords, previewAnswerFrom, previewCleanList, runCleanListGo, stoppedWords,
  wrongCodeWords, type CleanListShown, type GoMethod, type GoSend,
} from '../coa/cleanListGo';
import * as chartItemBinding from '../coa/prismaChartItemDb';
import { plansOfAccount, type DatedBookPlans, type DatedPlan, type UseLine } from '../coa/chartItems';
import { SUB_CODES_USED_UP_WORDS as USED_UP, nextSubCode } from '../coa/subAccounts';
import * as stopRecord from '../operations/stopRecord';
import { NOTHING_PASTED_WORDS, NO_ROW_WORDS, UNCLOSED_QUOTE_WORDS } from '../operations/pasteRows';
import { COMMIT_ROUTE, COMMIT_WORDS, UNCOMMIT_ROUTE, UNCOMMIT_WORDS, noReasonWords, notAllAnsweredWords, notJsonWords, runningWords } from '../books/rowsInSlices';
import { REVERSAL_SLICE } from '../books/postingsWithNoBankRow';
import { BLANK } from '../table/words';
import { exportedMethods, handlerIdentity, writeSites } from '../security/ownershipLaw';
import { CleanListView } from '@/components/bookkeeping/COAManagementTable';

Object.assign(globalThis, { React });

const READER = 'src/lib/coa/cleanList.ts';
const GO = 'src/lib/coa/cleanListGo.ts';
const ROUTE = 'src/app/api/chart-of-accounts/clean-list/preview/route.ts';
const TABLE = 'src/components/bookkeeping/COAManagementTable.tsx';
const ITEM_RULE = 'src/lib/coa/chartItems.ts';
const ITEM_BINDING = 'src/lib/coa/prismaChartItemDb.ts';

// ── A MADE-UP WORLD ──────────────────────────────────────────────────────────────────────────────────────────────

const HOME = 'book-made-up-home';
const SHOP = 'book-made-up-shop';
const DOCK = { name: 'Dock Checking', accountCode: '1210', entityType: 'personal' };
/** A mutable world: the plan reads it, and C5's stand-in routes write it. */
interface Made {
  books: (Omit<WorldBook, 'plans'> & { plans: { entityType: string; routines: DatedPlan[]; lines: UseLine[]; vendors: never[] } })[];
  accounts: (Omit<WorldAccount, 'retired'> & { retired: boolean })[];
  subs: (Omit<WorldSub, 'retired'> & { retired: boolean })[];
  items: (Omit<WorldItem, 'retired'> & { retired: boolean })[];
  entries: (Omit<WorldEntry, 'reversedById'> & { reversedById: string | null })[];
  bankRows: (Omit<WorldBankRow, 'status' | 'subAccount' | 'bank'> & { status: string; subAccount: string | null; bank: WorldBankRow['bank'] })[];
  closed: WorldClosedMonth[];
  n: number;
}
const acct = (id: string, bookId: string, accountCode: string, name: string, retired = false) => ({ id, bookId, code: accountCode, name, retired });
/** Two books — a personal one and a business one — and the personal book's accounts: the bank's own, and six of its expenses. */
function made(): Made {
  return {
    books: [
      { id: HOME, name: 'Harbor Home', entityType: 'personal', plans: { entityType: 'personal', routines: [], lines: [], vendors: [] } },
      { id: SHOP, name: 'Kite Works', entityType: 'sole_prop', plans: { entityType: 'sole_prop', routines: [], lines: [], vendors: [] } },
    ],
    accounts: [
      acct('acct-bank', HOME, '1210', 'Dock Checking'),
      acct('acct-suppers', HOME, '7310', 'Tide Suppers'),
      acct('acct-lunches', HOME, '7320', 'Salt Lunches'),
      acct('acct-tolls', HOME, '7330', 'Reef Tolls'),
      acct('acct-nets', HOME, '7340', 'Old Nets', true),
      acct('acct-ferry', HOME, '7350', 'Night Ferry'),
      acct('acct-kelp', HOME, '7360', 'Kelp Beds'),
      acct('acct-cloth', SHOP, '6100', 'Kite Cloth'),
    ],
    subs: [], items: [], entries: [], bankRows: [], closed: [], n: 0,
  };
}
const stamp = (n: number): string => new Date(Date.UTC(2031, 0, 1, 0, 0, n)).toISOString();
const monthOf = (day: string) => ({ year: Number(day.slice(0, 4)), month: Number(day.slice(5, 7)) });
/** A bank charge committed to an account on its day: its bank row, and its live entry — the account debited, the bank's own credited (money left); `cents` below zero is money that came back, the two sides swapped. Its bank row's id back. */
function charge(w: Made, on: string, day: string, cents: number, subAccount: string | null = null): string {
  w.n += 1;
  const id = `row-${w.n}`;
  const amount = BigInt(Math.abs(cents));
  w.bankRows.push({ id, transactionId: `txn-${w.n}`, day, period: monthOf(day), status: 'committed', subAccount, bank: DOCK });
  w.entries.push({
    id: `entry-${w.n}`, day, source: 'plaid_txn', sourceId: `txn-${w.n}`, isReversal: false, reversedById: null, createdAt: stamp(w.n),
    lines: cents >= 0 ? [{ accountId: on, type: 'D', cents: amount }, { accountId: 'acct-bank', type: 'C', cents: amount }] : [{ accountId: 'acct-bank', type: 'D', cents: amount }, { accountId: on, type: 'C', cents: amount }],
  });
  return id;
}
/** The live bank-charge entry of a bank row taken off on a day, as an uncommit leaves it: the entry reversed, its reversal made, the row waiting. */
function takeOff(w: Made, rowId: string, takenOff: string): void {
  const row = w.bankRows.find((r) => r.id === rowId) ?? assert.fail(`no bank row ${rowId}`);
  const entry = w.entries.find((e) => e.source === 'plaid_txn' && e.sourceId === row.transactionId && !e.isReversal && e.reversedById === null) ?? assert.fail(`no live entry of ${rowId}`);
  w.n += 1;
  const reversal = `entry-${w.n}-reversal`;
  entry.reversedById = reversal;
  w.entries.push({
    id: reversal, day: takenOff, source: 'reversal', sourceId: null, isReversal: true, reversedById: null, createdAt: stamp(w.n),
    lines: entry.lines.map((line) => ({ accountId: line.accountId, type: line.type === 'D' ? 'C' : 'D', cents: line.cents })),
  });
  row.status = 'pending_review';
}
/** A waiting charge: committed to an account on its day, then taken off. */
function waiting(w: Made, on: string, day: string, cents: number, takenOff: string, subAccount: string | null = null): string {
  const id = charge(w, on, day, cents, subAccount);
  takeOff(w, id, takenOff);
  return id;
}
/** An entry that is not a bank charge's — its source as stored — with a line on an account and its other side on the bank's own. */
function other(w: Made, source: string, on: string, day: string, cents: number): void {
  w.n += 1;
  w.entries.push({ id: `entry-${w.n}`, day, source, sourceId: null, isReversal: false, reversedById: null, createdAt: stamp(w.n), lines: [{ accountId: on, type: 'D', cents: BigInt(cents) }, { accountId: 'acct-bank', type: 'C', cents: BigInt(cents) }] });
}
const date = (day: string | null): Date | null => (day === null ? null : new Date(`${day}T00:00:00.000Z`));
/** A plan of a book on a code, with its first and last day. */
function planOn(w: Made, bookId: string, name: string, coa: string | null, start: string | null = null, end: string | null = null): string {
  const book = w.books.find((b) => b.id === bookId) ?? assert.fail(bookId);
  const id = `plan-${book.plans.routines.length + 1}-${bookId}`;
  book.plans.routines.push({ id, name, coa_code: coa, start_date: date(start), end_date: date(end) });
  return id;
}
/** A line of a plan: its Subcategory words, its items, its own code. */
function lineOn(w: Made, bookId: string, planId: string, activity: string, coa: string | null, items: string | null = null, active = true): void {
  const book = w.books.find((b) => b.id === bookId) ?? assert.fail(bookId);
  book.plans.lines.push({ id: `line-${book.plans.lines.length + 1}-${bookId}`, routine_id: planId, activity, items, coa_code: coa, is_active: active });
}
const sub = (w: Made, id: string, accountId: string, subCode: string, name: string, retired = false): void => { w.subs.push({ id, accountId, code: subCode, name, retired }); };
const item = (w: Made, id: string, subId: string, itemCode: string, name: string, retired = false): void => { w.items.push({ id, subId, code: itemCode, name, retired }); };

const HEAD = ['Entity', 'Category', 'Subcategory', 'Item / Service', 'Code', 'Decision', 'Goes to'];
/** A sheet as it is copied: the header row, then the rows — Entity, Category, Subcategory, Item / Service, Code, Decision, Goes to. */
const sheet = (...rows: string[][]): string => [HEAD, ...rows].map((row) => row.join('\t')).join('\n');
const P = (category: string, accountCode: string, decision: string, goesTo = ''): string[] => ['Personal', category, '', '', accountCode, decision, goesTo];
const PS = (category: string, accountCode: string, subcategory: string, decision: string, goesTo = ''): string[] => ['Personal', category, subcategory, '', accountCode, decision, goesTo];
const PI = (category: string, accountCode: string, subcategory: string, itemName: string, decision: string, goesTo = ''): string[] => ['Personal', category, subcategory, itemName, accountCode, decision, goesTo];
function listOf(...rows: string[][]) {
  const read = readCleanList(sheet(...rows));
  if (!read.ok) assert.fail(`the made-up sheet was refused: ${read.words}`);
  return read;
}
const planOf = (w: Made, ...rows: string[][]): CleanListPlan => planCleanList(listOf(...rows), w as CleanWorld);
/** A row's fate as it reads: each part with its tone. */
const fateOf = (row: CleanPlanRow): string => row.fate.map((part) => `[${part.tone}] ${part.words}`).join(' · ');
const NO_CALLS = { adds: [], commits: [], moves: [], plans: null, retire: null };
/** The one row of a plan numbered as the sheet numbers it. */
const rowAt = (plan: CleanListPlan, n: number): CleanPlanRow => plan.rows.find((row) => row.row === n) ?? assert.fail(`no row ${n}`);
const D = '2031-02-09';

// ── C1 · THE READER ──────────────────────────────────────────────────────────────────────────────────────────────

test('C1 THE READER — the header: each of the seven heads once, else refused naming what is missing or twice, other heads passed over; nothing pasted, an unclosed quote and a header with no row in their words; the cap refused BEFORE anything is split', () => {
  const refused = (text: string) => { const read = readCleanList(text); assert.equal(read.ok, false, text.slice(0, 60)); return read.ok ? assert.fail('read') : read; };
  // Missing: named, in the heads' own order.
  assert.deepEqual(refused(['Entity', 'Category', 'Subcategory', 'Item / Service', 'Code'].join('\t') + '\nPersonal\tTide Suppers\t\t\t7310'),
    { ok: false, status: 400, words: 'the first row must be the list\'s header row — it has no "Decision", "Goes to"' });
  // Twice.
  assert.deepEqual(refused([...HEAD, 'Code'].join('\t') + '\nPersonal\tTide Suppers\t\t\t7310\tKEEP\t\t7310'), { ok: false, status: 400, words: 'the header row has "Code" twice' });
  // Other heads are passed over — wherever they stand — and a head is read whatever its case.
  const withOthers = readCleanList(['Note', 'entity', 'Category', 'Owner', 'Subcategory', 'Item / Service', 'CODE', 'Decision', 'Goes to', 'Checked'].join('\t')
    + '\nmade-up note\tPersonal\tTide Suppers\tsomeone\tNight Boats\tDeck Seat\tP-7310\tKEEP\t\tyes');
  assert.ok(withOthers.ok);
  assert.deepEqual(withOthers.rows.map((r) => [r.row, r.entity, r.category, r.subcategory, r.item, r.code, r.decision, r.level, r.refusal]),
    [[2, 'Personal', 'Tide Suppers', 'Night Boats', 'Deck Seat', 'P-7310', 'KEEP', 'item', null]]);
  // Their own words.
  assert.deepEqual(refused(''), { ok: false, status: 400, words: NOTHING_PASTED_WORDS });
  assert.deepEqual(refused(' \n\t\t\n'), { ok: false, status: 400, words: NOTHING_PASTED_WORDS });
  assert.deepEqual(refused(sheet(['Personal', '"Tide Suppers', '', '', '7310', 'KEEP', ''])), { ok: false, status: 400, words: UNCLOSED_QUOTE_WORDS });
  assert.deepEqual(refused(HEAD.join('\t')), { ok: false, status: 400, words: NO_ROW_WORDS });
  assert.deepEqual(refused(`${HEAD.join('\t')}\n\n\t\t\n`), { ok: false, status: 400, words: NO_ROW_WORDS });

  // THE CAP — typed once, a million; a text of exactly that length is read, one character more is refused 413 in words.
  assert.equal(CLEAN_LIST_MAX_CHARS, 1_000_000);
  assert.match(comments(READER), /THE CAP\. A clean list is a few hundred rows/, 'the cap\'s comment says why');
  const row = P('Tide Suppers', '7310', 'KEEP').join('\t');
  const head = [...HEAD, 'Note'].join('\t');
  const atCap = `${head}\n${row}\t${'x'.repeat(CLEAN_LIST_MAX_CHARS - head.length - row.length - 2)}`;
  assert.equal(atCap.length, CLEAN_LIST_MAX_CHARS);
  const read = readCleanList(atCap);
  assert.ok(read.ok && read.rows.length === 1 && read.rows[0].refusal === null, 'a text of the cap\'s own length is read');
  assert.deepEqual(refused(`${atCap}x`), { ok: false, status: 413, words: 'the paste is 1,000,001 characters — a clean list holds at most 1,000,000' });
  assert.equal(tooLongWords(1_000_001), 'the paste is 1,000,001 characters — a clean list holds at most 1,000,000');
  // BEFORE ANYTHING IS SPLIT: a text over the cap that the split itself would refuse (an unclosed quote), or that has no header at all, is answered with the cap's words.
  assert.equal(refused(`"${'x'.repeat(CLEAN_LIST_MAX_CHARS)}`).status, 413);
  assert.equal(refused('y'.repeat(CLEAN_LIST_MAX_CHARS + 1)).status, 413);
  const body = code(READER);
  const reader = body.slice(body.indexOf('export function readCleanList('));
  assert.ok(reader.indexOf('text.length > CLEAN_LIST_MAX_CHARS') !== -1 && reader.indexOf('text.length > CLEAN_LIST_MAX_CHARS') < reader.indexOf('splitPaste('), 'the cap is tested before the split is called');
});

test('C1 THE READER — a row: its number as the sheet numbers it (the header is 1, a blank row counted); its level; its Entity word; a Category and its Code, one without the other refused, neither → off the chart whatever its decision; the Decision exactly', () => {
  const read = readCleanList([
    HEAD.join('\t'),
    P('Tide Suppers', '7310', 'KEEP').join('\t'),
    '',
    PS('Tide Suppers', 'P-7310', 'Night Boats', 'KEEP').join('\t'),
    PI('Tide Suppers', '7310', 'Night Boats', 'Deck Seat', 'RETIRE').join('\t'),
    ['Personal', 'Tide Suppers', '', 'Deck Seat', '7310', 'KEEP', ''].join('\t'),
    ['Household', 'Salt Lunches', '', '', '7320', 'KEEP', ''].join('\t'),
    ['', 'Salt Lunches', '', '', '7320', 'KEEP', ''].join('\t'),
    ['business', 'Kite Cloth', '', '', '6100', 'YOUR CALL', 'whatever is typed here'].join('\t'),
    ['Personal', 'Salt Lunches', '', '', '', 'KEEP', ''].join('\t'),
    ['Personal', '', '', '', '7320', 'KEEP', ''].join('\t'),
    ['Personal', '', 'Loose Plan', '', '', 'MAYBE', 'nowhere'].join('\t'),
    ['', '', '', 'Looser Still', '', '', ''].join('\t'),
    P('Reef Tolls', '7330', 'keep').join('\t'),
    P('Reef Tolls', '7330', '').join('\t'),
    P('Reef Tolls', '7330', 'YOUR  CALL').join('\t'),
    'Personal\tReef Tolls',
  ].join('\r\n'));
  assert.ok(read.ok);
  assert.deepEqual(read.rows.map((r) => [r.row, r.level, r.off, r.entityType, r.decision, r.refusal]), [
    [2, 'category', false, 'personal', 'KEEP', null],
    [4, 'subcategory', false, 'personal', 'KEEP', null],
    [5, 'item', false, 'personal', 'RETIRE', null],
    [6, 'item', false, 'personal', 'KEEP', 'an Item / Service needs its Subcategory'],
    [7, 'category', false, null, 'KEEP', '"Household" is not a book — Personal, Business or Trading'],
    [8, 'category', false, null, 'KEEP', 'no Entity — Personal, Business or Trading'],
    // A book word is read whatever its case; a YOUR CALL row's Goes to is passed over, whatever it holds.
    [9, 'category', false, 'sole_prop', 'YOUR CALL', null],
    [10, 'category', false, 'personal', 'KEEP', 'a Category needs its Code'],
    [11, 'category', false, 'personal', 'KEEP', 'a Code needs its Category'],
    // No Category and no Code: a plan with no Category — off the chart, whatever else its cells hold.
    [12, 'subcategory', true, null, null, null],
    [13, 'item', true, null, null, null],
    [14, 'category', false, 'personal', null, 'the Decision is "keep" — KEEP, MERGE, RETIRE or YOUR CALL, exactly'],
    [15, 'category', false, 'personal', null, 'the Decision is blank — KEEP, MERGE, RETIRE or YOUR CALL, exactly'],
    // A cell is read trimmed, its inner whitespace one space.
    [16, 'category', false, 'personal', 'YOUR CALL', null],
    // A row shorter than the header ends in blank cells.
    [17, 'category', false, 'personal', null, 'a Category needs its Code'],
  ]);
  assert.equal(read.rows[6].goesTo, null);
  // In the plan: the off rows stay off the chart, grey, with no code; every unreadable row is KEPT with its words, red, and sends nothing.
  const plan = planCleanList(read, made() as CleanWorld);
  assert.equal(plan.read, 'Read 15 rows — 10 accounts, 2 subcategories, 3 items.');
  for (const n of [12, 13]) assert.deepEqual([rowAt(plan, n).code, rowAt(plan, n).kind, fateOf(rowAt(plan, n))], [BLANK, 'stay', '[stay] no Category — stays off the chart']);
  assert.equal(rowAt(plan, 12).path, 'Loose Plan');
  assert.equal(rowAt(plan, 12).decision, 'MAYBE');
  for (const r of read.rows.filter((one) => one.refusal !== null)) {
    assert.deepEqual([rowAt(plan, r.row).kind, fateOf(rowAt(plan, r.row)), rowAt(plan, r.row).calls], ['refused', `[no] ${r.refusal}`, NO_CALLS], `row ${r.row}`);
  }
  assert.equal(rowAt(plan, 15).decision, BLANK);
});

test('C1 THE READER — the book and the account: one book of the Entity\'s type, else refused; the Code with and without the letter reads the one account, another book\'s letter none, two accounts reading as one refused; a Category that is not the code\'s account; the same thing listed twice', () => {
  const w = made();
  sub(w, 'sub-boats', 'acct-suppers', '10', 'Night Boats');
  item(w, 'item-seat', 'sub-boats', '10', 'Deck Seat');
  const plan = planOf(w,
    P('Tide Suppers', '7310', 'KEEP'),                       // 2
    P('Salt Lunches', 'P-7320', 'KEEP'),                     // 3 — the letter
    P('reef  tolls', 'p-7330', 'KEEP'),                      // 4 — a name by the one key, a letter whatever its case
    P('Night Ferry', 'B-7350', 'KEEP'),                      // 5 — another book's letter
    P('Night Ferry', '9999', 'KEEP'),                        // 6 — no such account
    P('Kelp Bed', '7360', 'KEEP'),                           // 7 — not the code's account
    ['Trading', 'Wind Trades', '', '', '5100', 'KEEP', ''],  // 8 — a type the caller has no book of
    ['Business', 'Kite Cloth', '', '', 'B-6100', 'KEEP', ''], // 9
    P('Tide Suppers', 'P-7310', 'RETIRE'),                   // 10 — row 2's account again
    PS('Tide Suppers', '7310', 'Night Boats', 'KEEP'),       // 11
    PS('Tide Suppers', '7310', 'night boats', 'KEEP'),       // 12 — row 11's subcategory again
    PI('Tide Suppers', '7310', 'Night Boats', 'Deck Seat', 'KEEP'),  // 13
    PI('Tide Suppers', '7310', 'Night Boats', 'Deck  Seat', 'RETIRE'), // 14 — row 13's item again
    PS('Salt Lunches', '7320', 'Night Boats', 'KEEP'),       // 15 — the same name under another account is another subcategory
  );
  const said = (n: number) => [rowAt(plan, n).code, rowAt(plan, n).kind, fateOf(rowAt(plan, n))];
  assert.deepEqual(said(2), ['P-7310', 'stay', '[stay] stays']);
  assert.deepEqual(said(3), ['P-7320', 'stay', '[stay] stays']);
  assert.deepEqual(said(4), ['P-7330', 'stay', '[stay] stays']);
  assert.deepEqual(said(5), ['B-7350', 'refused', '[no] no account of Harbor Home reads as B-7350']);
  assert.deepEqual(said(6), ['9999', 'refused', '[no] no account of Harbor Home reads as 9999']);
  assert.deepEqual(said(7), ['7360', 'refused', '[no] the code and the name are different accounts']);
  assert.deepEqual(said(8), ['5100', 'refused', '[no] you have no Trading book']);
  assert.deepEqual(said(9), ['B-6100', 'stay', '[stay] stays']);
  assert.deepEqual(said(10), ['P-7310', 'refused', '[no] row 2 lists it']);
  assert.deepEqual(said(11), ['P-7310-10', 'stay', '[stay] on the chart · [stay] 0 plans']);
  assert.deepEqual(said(12), ['P-7310-10', 'refused', '[no] row 11 lists it']);
  assert.deepEqual(said(13), ['P-7310-10-10', 'stay', '[stay] on the chart · [stay] 0 plans']);
  assert.deepEqual(said(14), ['P-7310-10-10', 'refused', '[no] row 13 lists it']);
  assert.deepEqual(said(15), ['P-7320-10', 'stay', '[go] added to the chart · [stay] 0 plans']);
  // The later row holds nothing: the account stays as row 2 says, not retired as row 10 does.
  assert.deepEqual(rowAt(plan, 10).calls, NO_CALLS);

  // Two books of one type: a row reads into one, so it reads into neither.
  const two = made();
  two.books.push({ id: 'book-made-up-cabin', name: 'Cliff Cabin', entityType: 'personal', plans: { entityType: 'personal', routines: [], lines: [], vendors: [] } });
  assert.equal(fateOf(rowAt(planOf(two, P('Tide Suppers', '7310', 'KEEP')), 2)), '[no] you have more than one Personal book — a row reads into one');
  // Two accounts of one book whose stored codes read as one.
  const twice = made();
  twice.accounts.push(acct('acct-suppers-lettered', HOME, 'P-7310', 'Tide Suppers'));
  assert.equal(fateOf(rowAt(planOf(twice, P('Tide Suppers', '7310', 'KEEP')), 2)), '[no] two accounts of Harbor Home read as 7310');
});

test('C1 THE READER — Goes to, one grammar: a full target with its subcategory and its item; a category\'s split on one day; a subcategory\'s and an item\'s own forms; what each decision takes; another book\'s account; a bad day; and every refusal in its words', () => {
  const goes = (row: string[]) => { const read = listOf(row).rows[0]; return read.refusal ?? read.goesTo; };
  const full = (accountCode: string, account: string, subcategory: string | null = null, itemName: string | null = null) => ({ code: accountCode, account, subcategory, item: itemName });
  // A category row's: one full target…
  assert.deepEqual(goes(P('Salt Lunches', '7320', 'MERGE', '7310 Tide Suppers')), { kind: 'one', target: full('7310', 'Tide Suppers') });
  assert.deepEqual(goes(P('Salt Lunches', '7320', 'MERGE', 'P-7310 Tide Suppers › Night Boats')), { kind: 'one', target: full('P-7310', 'Tide Suppers', 'Night Boats') });
  assert.deepEqual(goes(P('Salt Lunches', '7320', 'RETIRE', '  P-7310  Tide Suppers ›Night Boats  ›  Deck Seat ')), { kind: 'one', target: full('P-7310', 'Tide Suppers', 'Night Boats', 'Deck Seat') });
  // …or two joined by " · ", the first ending " before <day>", the second " from <the same day>".
  assert.deepEqual(goes(P('Salt Lunches', '7320', 'KEEP', '7320 Salt Lunches before Feb 9 2031 · 7350 Night Ferry › Deck Seats from Feb 9 2031')),
    { kind: 'split', day: D, before: full('7320', 'Salt Lunches'), from: full('7350', 'Night Ferry', 'Deck Seats') });
  assert.deepEqual(goes(P('Salt Lunches', '7320', 'MERGE', '7310 Tide Suppers before Feb 9 2031 · 7350 Night Ferry from Feb 9 2031')),
    { kind: 'split', day: D, before: full('7310', 'Tide Suppers'), from: full('7350', 'Night Ferry') });
  // A subcategory row's: "<subcategory>[ › <item>]" in its own category, or a full target.
  const rel = (subcategory: string | null, itemName: string | null) => ({ code: null, account: null, subcategory, item: itemName });
  assert.deepEqual(goes(PS('Tide Suppers', '7310', 'Day Boats', 'MERGE', 'Night Boats')), { kind: 'one', target: rel('Night Boats', null) });
  assert.deepEqual(goes(PS('Tide Suppers', '7310', 'Day Boats', 'MERGE', 'Night Boats › Deck Seat')), { kind: 'one', target: rel('Night Boats', 'Deck Seat') });
  assert.deepEqual(goes(PS('Tide Suppers', '7310', 'Day Boats', 'RETIRE', '7320 Salt Lunches › Night Boats')), { kind: 'one', target: full('7320', 'Salt Lunches', 'Night Boats') });
  // An item row's: "<item>" in its own subcategory, "<subcategory> › <item>" in its own category, or a full target.
  assert.deepEqual(goes(PI('Tide Suppers', '7310', 'Night Boats', 'Oar Hire', 'MERGE', 'Deck Seat')), { kind: 'one', target: rel(null, 'Deck Seat') });
  assert.deepEqual(goes(PI('Tide Suppers', '7310', 'Night Boats', 'Oar Hire', 'MERGE', 'Day Boats › Deck Seat')), { kind: 'one', target: rel('Day Boats', 'Deck Seat') });
  assert.deepEqual(goes(PI('Tide Suppers', '7310', 'Night Boats', 'Oar Hire', 'MERGE', 'P-7320 Salt Lunches › Day Boats › Deck Seat')), { kind: 'one', target: full('P-7320', 'Salt Lunches', 'Day Boats', 'Deck Seat') });

  // What each decision takes: KEEP a split alone; MERGE needs one; RETIRE may have one; YOUR CALL's is passed over.
  assert.equal(goes(P('Salt Lunches', '7320', 'KEEP', '7310 Tide Suppers')), 'KEEP takes a Goes to only as a split one side of which is itself');
  assert.equal(goes(PS('Tide Suppers', '7310', 'Day Boats', 'KEEP', 'Night Boats')), 'KEEP takes a Goes to only as a split one side of which is itself');
  assert.equal(goes(P('Salt Lunches', '7320', 'KEEP')), null);
  assert.equal(goes(P('Salt Lunches', '7320', 'MERGE')), 'MERGE needs a Goes to');
  assert.equal(goes(P('Salt Lunches', '7320', 'RETIRE')), null);
  assert.equal(goes(P('Salt Lunches', '7320', 'YOUR CALL', 'not › a › target › at · all')), null);
  // The refusals of the grammar.
  assert.equal(goes(P('Salt Lunches', '7320', 'MERGE', 'Tide Suppers')), 'a category goes to an account — its code, then its name');
  assert.equal(goes(P('Salt Lunches', '7320', 'MERGE', '7310')), '"7310" names no account after its code');
  assert.equal(goes(P('Salt Lunches', '7320', 'MERGE', '7310 Tide Suppers › a › b › c')), 'a Goes to names an account, a subcategory and an item at most');
  assert.equal(goes(PS('Tide Suppers', '7310', 'Day Boats', 'MERGE', 'a › b › c')), 'a Goes to names an account, a subcategory and an item at most');
  assert.equal(goes(P('Salt Lunches', '7320', 'MERGE', '7310 Tide Suppers › › Deck Seat')), 'a Goes to has a blank name beside a ›');
  const SPLIT = 'a split is two targets joined by " · " — the first ending " before <day>", the second " from <the same day>"';
  assert.equal(goes(P('Salt Lunches', '7320', 'MERGE', '7310 Tide Suppers · 7350 Night Ferry')), SPLIT);
  assert.equal(goes(P('Salt Lunches', '7320', 'MERGE', '7310 Tide Suppers from Feb 9 2031 · 7350 Night Ferry before Feb 9 2031')), SPLIT);
  assert.equal(goes(P('Salt Lunches', '7320', 'MERGE', '7310 A before Feb 9 2031 · 7350 B from Feb 9 2031 · 7360 C from Feb 9 2031')), SPLIT);
  // A bad day: the month's three letters, the day and the year — and a day that is one.
  assert.equal(goes(P('Salt Lunches', '7320', 'MERGE', '7310 Tide Suppers before Feb 30 2031 · 7350 Night Ferry from Feb 30 2031')), '"Feb 30 2031" is not a day — the month\'s three letters, the day and the year');
  assert.equal(goes(P('Salt Lunches', '7320', 'MERGE', '7310 Tide Suppers before Feb 9 2031 · 7350 Night Ferry from 2/9/31')), '"2/9/31" is not a day — the month\'s three letters, the day and the year');
  assert.equal(goes(P('Salt Lunches', '7320', 'MERGE', '7310 Tide Suppers before February 9 2031 · 7350 Night Ferry from Feb 9 2031')), '"February 9 2031" is not a day — the month\'s three letters, the day and the year');
  assert.equal(goes(P('Salt Lunches', '7320', 'MERGE', '7310 Tide Suppers before Feb 9 2031 · 7350 Night Ferry from Feb 10 2031')), 'a split is on one day — this one names Feb 9 2031 and Feb 10 2031');
  assert.equal(cleanDayWords('2031-02-09'), 'Feb 9 2031');
  assert.equal(cleanMonthWords({ year: 2031, month: 12 }), 'Dec 2031');

  // In the caller's books: the target's code read in the row's OWN book; another book's account is not this step's.
  const w = made();
  w.accounts.push(acct('acct-wax', SHOP, '7999', 'Deck Wax'));
  const fate = (row: string[]) => fateOf(rowAt(planOf(w, row), 2));
  assert.equal(fate(P('Salt Lunches', '7320', 'MERGE', 'B-6100 Kite Cloth')), '[no] moves between books are not this step\'s');
  assert.equal(fate(P('Salt Lunches', '7320', 'MERGE', '6100 Kite Cloth')), '[no] moves between books are not this step\'s');
  assert.equal(fate(P('Salt Lunches', '7320', 'MERGE', '7999 Deck Wax')), '[no] moves between books are not this step\'s');
  assert.equal(fate(P('Salt Lunches', '7320', 'MERGE', '7999 Deck Varnish')), '[no] goes to 7999, which no account of Harbor Home reads as');
  assert.equal(fate(P('Salt Lunches', '7320', 'MERGE', '7310 Tide Lunches')), '[no] goes to 7310 Tide Lunches — the code and the name are different accounts');
  assert.equal(fate(P('Salt Lunches', '7320', 'MERGE', 'P-7320 Salt Lunches')), '[no] goes to itself');
  assert.equal(fate(P('Salt Lunches', '7320', 'RETIRE', '7320 Salt Lunches › Night Boats')), '[no] goes to itself');
  assert.equal(fate(P('Salt Lunches', '7320', 'MERGE', '7310 Tide Suppers before Feb 9 2031 · P-7310 tide suppers from Feb 9 2031')), '[no] a split\'s two sides are one account');
  // KEEP's split: one side itself — the account alone — and the other another account.
  assert.equal(fate(P('Salt Lunches', '7320', 'KEEP', '7310 Tide Suppers before Feb 9 2031 · 7350 Night Ferry from Feb 9 2031')), '[no] KEEP takes a Goes to only as a split one side of which is itself');
  assert.equal(fate(P('Salt Lunches', '7320', 'KEEP', '7320 Salt Lunches before Feb 9 2031 · 7320 Salt Lunches from Feb 9 2031')), '[no] KEEP takes a Goes to only as a split one side of which is itself');
  assert.equal(fate(P('Salt Lunches', '7320', 'KEEP', '7320 Salt Lunches before Feb 9 2031 · 7320 Salt Lunches › Night Boats from Feb 9 2031')), '[no] goes to itself');
  assert.equal(fate(P('Salt Lunches', '7320', 'KEEP', '7320 Salt Lunches before Feb 9 2031 · 7350 Night Ferry from Feb 9 2031')), '[stay] before Feb 9 2031: stays · [stay] from Feb 9 2031: no line and no waiting charge');
  assert.equal(fate(P('Salt Lunches', '7320', 'KEEP', '7350 Night Ferry before Feb 9 2031 · 7320 Salt Lunches from Feb 9 2031')), '[stay] before Feb 9 2031: no line and no waiting charge · [stay] from Feb 9 2031: stays');
  // A subcategory's and an item's, to themselves.
  assert.equal(fate(PS('Tide Suppers', '7310', 'Day Boats', 'MERGE', 'day boats')), '[no] goes to itself');
  assert.equal(fate(PI('Tide Suppers', '7310', 'Day Boats', 'Oar Hire', 'MERGE', 'Oar  Hire')), '[no] goes to itself');
});

// ── C2 · THE PLAN ────────────────────────────────────────────────────────────────────────────────────────────────

const HOME_SUPPERS = 'P-7310 Tide Suppers';
const HOME_FERRY = 'P-7350 Night Ferry';

test('C2 THE PLAN — a category row that stays: KEEP "stays", its waiting charges commit back to it at their own dates with the bank row\'s own Sub-account, each day taken off with its count when more than one; YOUR CALL waits, its waiting charges with it; dollars are debits less credits', () => {
  const w = made();
  charge(w, 'acct-suppers', '2031-02-03', 1250);
  const w1 = waiting(w, 'acct-suppers', '2031-02-05', 700, '2031-03-01', 'Night Boats');
  const w2 = waiting(w, 'acct-suppers', '2031-02-06', 300, '2031-03-01');
  // Money that came back: the account credited — its dollars are debits less credits.
  charge(w, 'acct-lunches', '2031-02-04', 4000);
  charge(w, 'acct-lunches', '2031-02-14', -500);
  waiting(w, 'acct-tolls', '2031-02-12', 700, '2031-03-02');
  waiting(w, 'acct-tolls', '2031-02-13', -200, '2031-03-02');
  const plan = planOf(w, P('Tide Suppers', '7310', 'KEEP'), P('Salt Lunches', '7320', 'KEEP'), P('Reef Tolls', '7330', 'YOUR CALL', '7310 Tide Suppers'), P('Night Ferry', '7350', 'YOUR CALL'));
  assert.deepEqual([rowAt(plan, 2).code, rowAt(plan, 2).path, rowAt(plan, 2).decision, rowAt(plan, 2).kind, rowAt(plan, 2).lines], ['P-7310', 'Tide Suppers', 'KEEP', 'stay', '1 line ($12.50)']);
  assert.equal(fateOf(rowAt(plan, 2)), '[stay] stays · [go] 2 waiting charges ($10.00) commit back to it at their own dates');
  assert.deepEqual(rowAt(plan, 2).calls, {
    adds: [], moves: [], plans: null, retire: null,
    commits: [
      { id: w1, entityId: HOME, accountCode: '7310', subAccount: 'Night Boats', words: `Feb 5 2031 $7.00 to ${HOME_SUPPERS}` },
      { id: w2, entityId: HOME, accountCode: '7310', subAccount: null, words: `Feb 6 2031 $3.00 to ${HOME_SUPPERS}` },
    ],
  });
  assert.deepEqual([fateOf(rowAt(plan, 3)), rowAt(plan, 3).lines, rowAt(plan, 3).calls], ['[stay] stays', '2 lines ($35.00)', NO_CALLS]);
  assert.deepEqual([rowAt(plan, 4).kind, fateOf(rowAt(plan, 4)), rowAt(plan, 4).calls], ['wait', '[wait] waiting on you · [wait] 2 waiting charges ($5.00) wait with it', NO_CALLS]);
  assert.deepEqual([rowAt(plan, 5).kind, fateOf(rowAt(plan, 5)), rowAt(plan, 5).lines], ['wait', '[wait] waiting on you', BLANK]);

  // Taken off on more than one day: each day with its count, in order.
  const days = made();
  waiting(days, 'acct-suppers', '2031-02-05', 700, '2031-03-02');
  waiting(days, 'acct-suppers', '2031-02-06', 300, '2031-03-01');
  waiting(days, 'acct-suppers', '2031-02-07', 100, '2031-03-02');
  assert.equal(fateOf(rowAt(planOf(days, P('Tide Suppers', '7310', 'KEEP')), 2)), '[stay] stays · [go] 3 waiting charges ($11.00) commit back to it at their own dates — taken off Mar 1 2031 (1), Mar 2 2031 (2)');
  // One: the singular.
  const one = made();
  waiting(one, 'acct-suppers', '2031-02-05', 700, '2031-03-02');
  assert.equal(fateOf(rowAt(planOf(one, P('Tide Suppers', '7310', 'KEEP')), 2)), '[stay] stays · [go] 1 waiting charge ($7.00) commits back to it at its own date');
  // A retired account kept: its waiting charges cannot commit back to it.
  const retired = made();
  waiting(retired, 'acct-nets', '2031-02-05', 700, '2031-03-02');
  assert.deepEqual([rowAt(planOf(retired, P('Old Nets', '7340', 'KEEP')), 2).kind, fateOf(rowAt(planOf(retired, P('Old Nets', '7340', 'KEEP')), 2))], ['refused', '[no] P-7340 Old Nets is retired — restore it before its waiting charges commit back']);
});

test('C2 THE PLAN — a WAITING CHARGE is a bank row waiting in Books whose LATEST bank-charge entry was reversed, and it is that entry\'s account\'s — never an earlier entry\'s, never a row that is not waiting, never one with a live entry; a LIVE LINE is not a reversal\'s and not a reversed entry\'s', () => {
  const w = made();
  // Committed to Tide Suppers, taken off, committed to Salt Lunches, taken off: it is Salt Lunches' — its latest entry's.
  const moved = charge(w, 'acct-suppers', '2031-02-05', 700);
  takeOff(w, moved, '2031-03-01');
  const row = w.bankRows.find((r) => r.id === moved) ?? assert.fail();
  w.n += 1;
  w.entries.push({ id: 'entry-latest', day: '2031-02-05', source: 'plaid_txn', sourceId: row.transactionId, isReversal: false, reversedById: null, createdAt: stamp(w.n), lines: [{ accountId: 'acct-lunches', type: 'D', cents: BigInt(700) }, { accountId: 'acct-bank', type: 'C', cents: BigInt(700) }] });
  row.status = 'committed';
  takeOff(w, moved, '2031-03-04');
  // A row whose entry was reversed but which is not waiting; a waiting row never committed; a waiting row whose entry is live.
  const notWaiting = waiting(w, 'acct-tolls', '2031-02-06', 300, '2031-03-01');
  (w.bankRows.find((r) => r.id === notWaiting) ?? assert.fail()).status = 'committed';
  w.n += 1;
  w.bankRows.push({ id: `row-${w.n}`, transactionId: `txn-${w.n}`, day: '2031-02-07', period: monthOf('2031-02-07'), status: 'pending_review', subAccount: null, bank: DOCK });
  const liveYetWaiting = charge(w, 'acct-ferry', '2031-02-08', 900);
  (w.bankRows.find((r) => r.id === liveYetWaiting) ?? assert.fail()).status = 'pending_review';
  const plan = planOf(w, P('Tide Suppers', '7310', 'KEEP'), P('Salt Lunches', '7320', 'KEEP'), P('Reef Tolls', '7330', 'KEEP'), P('Night Ferry', '7350', 'KEEP'));
  assert.deepEqual([fateOf(rowAt(plan, 2)), rowAt(plan, 2).lines], ['[stay] stays', BLANK], 'the earlier entry\'s account holds neither the charge nor a line of it');
  assert.equal(fateOf(rowAt(plan, 3)), '[stay] stays · [go] 1 waiting charge ($7.00) commits back to it at its own date');
  assert.deepEqual(rowAt(plan, 3).calls.commits.map((c) => c.id), [moved]);
  assert.deepEqual([fateOf(rowAt(plan, 4)), rowAt(plan, 4).lines], ['[stay] stays', BLANK]);
  assert.deepEqual([fateOf(rowAt(plan, 5)), rowAt(plan, 5).lines], ['[stay] stays', '1 line ($9.00)']);
  assert.equal(plan.counts[9], '0 waiting charges wait ($0.00)', 'the one waiting charge there is commits back');
  // The bank's own account holds the other side of every live line.
  assert.deepEqual(plan.others.filter((o) => o.code === 'P-1210').map((o) => [o.path, o.lines, fateOf(o)]), [['Dock Checking', '1 line (-$9.00)', '[stay] not in your list — stays as it is']]);

  // A waiting charge whose entry has no one line off the bank's own account is placed on no account — and said.
  const odd = made();
  const lost = waiting(odd, 'acct-suppers', '2031-02-05', 700, '2031-03-01');
  (odd.bankRows.find((r) => r.id === lost) ?? assert.fail()).bank = { name: 'Unmapped Card', accountCode: null, entityType: 'personal' };
  const said = planOf(odd, P('Tide Suppers', '7310', 'KEEP'));
  assert.equal(fateOf(rowAt(said, 2)), '[stay] stays');
  assert.equal(said.counts[said.counts.length - 1], '1 waiting charge not placed — its entry has no one line off the bank\'s own account');
});

test('C2 THE PLAN — MERGE, and RETIRE with a Goes to: its lines move, its waiting charges commit and its plans move to the target — each with its count, its dollars and its dates — "then it retires"; holding nothing it retires now; RETIRE with no Goes to retires only when it holds nothing', () => {
  const w = made();
  const l1 = charge(w, 'acct-tolls', '2031-02-03', 1250, 'Bridge');
  const l2 = charge(w, 'acct-tolls', '2031-02-11', 4000);
  const c1 = waiting(w, 'acct-tolls', '2031-02-12', 700, '2031-03-01');
  const toll = planOn(w, HOME, 'Toll Pass', 'P-7330', '2031-01-05');
  planOn(w, HOME, 'Supper Club', '7310');
  planOn(w, SHOP, 'Cloth Run', '7330');
  const plan = planOf(w,
    P('Reef Tolls', '7330', 'MERGE', '7310 Tide Suppers'),  // 2
    P('Tide Suppers', '7310', 'KEEP'),                       // 3
    P('Night Ferry', '7350', 'MERGE', 'P-7310 Tide Suppers'), // 4 — holds nothing
    P('Old Nets', '7340', 'RETIRE', '7310 Tide Suppers'),    // 5 — holds nothing, already retired
    P('Kelp Beds', '7360', 'RETIRE'),                        // 6 — holds nothing
    P('Salt Lunches', '7320', 'RETIRE'),                     // 7 — holds nothing either
  );
  assert.deepEqual([rowAt(plan, 2).kind, rowAt(plan, 2).lines], ['merge', '2 lines ($52.50)']);
  assert.equal(fateOf(rowAt(plan, 2)), `[go] 2 lines ($52.50) move to ${HOME_SUPPERS} at their own dates · [go] 1 waiting charge ($7.00) commits to ${HOME_SUPPERS} at its own date · [go] 1 plan moves to ${HOME_SUPPERS} · [go] then it retires`);
  assert.deepEqual(rowAt(plan, 2).calls, {
    adds: [],
    commits: [{ id: c1, entityId: HOME, accountCode: '7310', subAccount: null, words: `Feb 12 2031 $7.00 to ${HOME_SUPPERS}` }],
    moves: [
      { id: l1, entityId: HOME, accountCode: '7310', subAccount: 'Bridge', words: `Feb 3 2031 $12.50 to ${HOME_SUPPERS}` },
      { id: l2, entityId: HOME, accountCode: '7310', subAccount: null, words: `Feb 11 2031 $40.00 to ${HOME_SUPPERS}` },
    ],
    plans: { accountId: 'acct-tolls', movePlansTo: '7310', plans: 1, words: 'P-7330 Reef Tolls' },
    // It retires THEN — once it holds nothing; no retire is planned while it holds a line, a charge or a plan.
    retire: null,
  });
  assert.deepEqual(plansOfAccount(w.books[0].plans as DatedBookPlans, '7330').plans.map((p) => p.id), [toll], 'the other book\'s plan on the same digits is not this account\'s');
  assert.deepEqual([rowAt(plan, 4).kind, fateOf(rowAt(plan, 4)), rowAt(plan, 4).calls], ['merge', '[go] holds nothing — it retires', { ...NO_CALLS, retire: { level: 'category', id: 'acct-ferry', words: HOME_FERRY } }]);
  assert.deepEqual([rowAt(plan, 5).kind, fateOf(rowAt(plan, 5)), rowAt(plan, 5).calls], ['retire', '[stay] holds nothing — already retired', NO_CALLS]);
  assert.deepEqual([rowAt(plan, 6).kind, fateOf(rowAt(plan, 6)), rowAt(plan, 6).calls], ['retire', '[go] retires', { ...NO_CALLS, retire: { level: 'category', id: 'acct-kelp', words: 'P-7360 Kelp Beds' } }]);
  assert.deepEqual([rowAt(plan, 7).kind, fateOf(rowAt(plan, 7))], ['retire', '[go] retires']);

  // RETIRE with no Goes to, holding something: refused — a line, a waiting charge or a plan each enough.
  const holds = (build: (m: Made) => void): string => { const m = made(); build(m); const row = rowAt(planOf(m, P('Salt Lunches', '7320', 'RETIRE')), 2); assert.deepEqual([row.kind, row.calls], ['refused', NO_CALLS]); return fateOf(row); };
  assert.equal(holds((m) => { charge(m, 'acct-lunches', '2031-02-03', 100); charge(m, 'acct-lunches', '2031-02-04', 100); waiting(m, 'acct-lunches', '2031-02-05', 100, '2031-03-01'); planOn(m, HOME, 'Lunch Club', '7320'); }),
    '[no] holds 2 lines, 1 waiting charge and 1 plan — give it a Goes to');
  assert.equal(holds((m) => { charge(m, 'acct-lunches', '2031-02-03', 100); }), '[no] holds 1 line, 0 waiting charges and 0 plans — give it a Goes to');
  assert.equal(holds((m) => { waiting(m, 'acct-lunches', '2031-02-05', 100, '2031-03-01'); }), '[no] holds 0 lines, 1 waiting charge and 0 plans — give it a Goes to');
  assert.equal(holds((m) => { planOn(m, HOME, 'Lunch Club', 'P-7320'); planOn(m, HOME, 'Lunch Hour', '7320'); }), '[no] holds 0 lines, 0 waiting charges and 2 plans — give it a Goes to');
  // Already retired, holding nothing.
  assert.deepEqual([fateOf(rowAt(planOf(made(), P('Old Nets', '7340', 'RETIRE')), 2)), rowAt(planOf(made(), P('Old Nets', '7340', 'RETIRE')), 2).calls], ['[stay] already retired', NO_CALLS]);
  // One line: the singular.
  const single = made();
  charge(single, 'acct-tolls', '2031-02-03', 1250);
  assert.equal(fateOf(rowAt(planOf(single, P('Reef Tolls', '7330', 'RETIRE', '7310 Tide Suppers')), 2)), `[go] 1 line ($12.50) moves to ${HOME_SUPPERS} at its own date · [go] then it retires`);
  // An account's plans: an active line by its own code, else its plan's; a plan with no active line by its own code; each plan once.
  const lined = made();
  const mixed = planOn(lined, HOME, 'Mixed Week', '7310');
  lineOn(lined, HOME, mixed, 'Tolls', '7330');
  lineOn(lined, HOME, mixed, 'More Tolls', 'P-7330');
  lineOn(lined, HOME, mixed, 'Gone Tolls', '7360', null, false);
  const plain = planOn(lined, HOME, 'Plain Week', '7330');
  lineOn(lined, HOME, plain, 'Elsewhere', '7310');
  lineOn(lined, HOME, plain, 'Removed', null, null, false);
  const inherits = planOn(lined, HOME, 'Inherits', '7330');
  lineOn(lined, HOME, inherits, 'Its plan\'s code', null);
  const books = lined.books[0].plans as DatedBookPlans;
  assert.deepEqual([plansOfAccount(books, '7330'), plansOfAccount(books, 'P-7310').count, plansOfAccount(books, '7360').count],
    [{ plans: [books.routines[0], books.routines[2]], count: 2 }, 1, 0]);
  assert.equal(fateOf(rowAt(planOf(lined, P('Reef Tolls', '7330', 'MERGE', '7350 Night Ferry')), 2)), `[go] 2 plans move to ${HOME_FERRY} · [go] then it retires`);
  assert.throws(() => plansOfAccount(books, 'B-7330'), /cannot be read in its own book \(personal\)/);
  assert.throws(() => plansOfAccount({ ...books, lines: [{ id: 'line-stray', routine_id: 'plan-not-read', activity: 'x', items: null, coa_code: '7330', is_active: true }] }, '7330'), /is of plan plan-not-read, which was not read/);
});

test('C2 THE PLAN — a SPLIT on a day: what falls before the day and what falls on or after it, each side counted on its own — a line by its entry\'s day, a waiting charge by its own, a plan by its days; a plan across the day and one with no start date wait, named; plans move only whole', () => {
  const build = (): { w: Made; ids: Record<string, string> } => {
    const w = made();
    const ids: Record<string, string> = {};
    ids.l1 = charge(w, 'acct-lunches', '2031-02-08', 1000);
    ids.l2 = charge(w, 'acct-lunches', D, 2000);
    ids.l3 = charge(w, 'acct-lunches', '2031-02-20', 3000);
    ids.c1 = waiting(w, 'acct-lunches', '2031-02-01', 400, '2031-03-01');
    ids.c2 = waiting(w, 'acct-lunches', D, 500, '2031-03-01');
    return { w, ids };
  };
  const KEEP_SPLIT = P('Salt Lunches', '7320', 'KEEP', '7320 Salt Lunches before Feb 9 2031 · 7350 Night Ferry from Feb 9 2031');
  const { w, ids } = build();
  planOn(w, HOME, 'Kelp Club', '7320', '2031-01-05', '2031-02-08');
  planOn(w, HOME, 'Reef Walk', '7320', D);
  planOn(w, HOME, 'Shell Hour', '7320', '2031-01-10');
  planOn(w, HOME, 'Drift Day', '7320');
  planOn(w, HOME, 'Gull Run', '7320', '2031-01-10', D);
  const row = rowAt(planOf(w, KEEP_SPLIT), 2);
  assert.deepEqual([row.kind, row.lines], ['stay', '3 lines ($60.00)']);
  assert.deepEqual(row.fate, [
    { tone: 'stay', words: 'before Feb 9 2031: stays' },
    { tone: 'go', words: '1 waiting charge ($4.00) commits back to it at its own date' },
    { tone: 'go', words: `from Feb 9 2031: 2 lines ($50.00) move to ${HOME_FERRY} at their own dates` },
    { tone: 'go', words: `1 waiting charge ($5.00) commits to ${HOME_FERRY} at its own date` },
    // Starts before the day and has no end, or ends ON it or after: on neither side.
    { tone: 'wait', words: '"Shell Hour" and "Gull Run" start before Feb 9 2031 and do not end before it — they wait on you' },
    { tone: 'wait', words: '"Drift Day" has no start date — it waits on you' },
    { tone: 'wait', words: '1 plan would move — plans move only whole, all of an account\'s to one account, so it waits on you' },
  ]);
  assert.deepEqual(row.calls, {
    adds: [], plans: null, retire: null,
    commits: [
      { id: ids.c1, entityId: HOME, accountCode: '7320', subAccount: null, words: 'Feb 1 2031 $4.00 to P-7320 Salt Lunches' },
      { id: ids.c2, entityId: HOME, accountCode: '7350', subAccount: null, words: `Feb 9 2031 $5.00 to ${HOME_FERRY}` },
    ],
    // The line of the day before stays; the line ON the day moves.
    moves: [
      { id: ids.l2, entityId: HOME, accountCode: '7350', subAccount: null, words: `Feb 9 2031 $20.00 to ${HOME_FERRY}` },
      { id: ids.l3, entityId: HOME, accountCode: '7350', subAccount: null, words: `Feb 20 2031 $30.00 to ${HOME_FERRY}` },
    ],
  });

  // Every plan on the side that moves: they move whole. One that ends the day before is on the staying side — then they are not whole.
  const whole = build();
  planOn(whole.w, HOME, 'Reef Walk', '7320', D);
  planOn(whole.w, HOME, 'Late Tide', 'P-7320', '2031-03-01', '2031-04-01');
  const moving = rowAt(planOf(whole.w, KEEP_SPLIT), 2);
  assert.deepEqual(moving.fate.slice(4), [{ tone: 'go', words: `2 plans move to ${HOME_FERRY}` }]);
  assert.deepEqual(moving.calls.plans, { accountId: 'acct-lunches', movePlansTo: '7350', plans: 2, words: 'P-7320 Salt Lunches' });
  planOn(whole.w, HOME, 'Kelp Club', '7320', '2031-01-05', '2031-02-08');
  const parted = rowAt(planOf(whole.w, KEEP_SPLIT), 2);
  assert.deepEqual(parted.fate.slice(4), [{ tone: 'wait', words: '2 plans would move — plans move only whole, all of an account\'s to one account, so they wait on you' }]);
  assert.equal(parted.calls.plans, null);
  // Every plan on the side that stays: nothing is said of them and nothing moves.
  const staying = build();
  planOn(staying.w, HOME, 'Kelp Club', '7320', '2031-01-05', '2031-02-08');
  assert.deepEqual([rowAt(planOf(staying.w, KEEP_SPLIT), 2).fate.length, rowAt(planOf(staying.w, KEEP_SPLIT), 2).calls.plans], [4, null]);

  // The other way round: itself from the day, the other account before it.
  const turned = build();
  const before = rowAt(planOf(turned.w, P('Salt Lunches', '7320', 'KEEP', '7350 Night Ferry before Feb 9 2031 · 7320 Salt Lunches from Feb 9 2031')), 2);
  assert.equal(fateOf(before), `[go] before Feb 9 2031: 1 line ($10.00) moves to ${HOME_FERRY} at its own date · [go] 1 waiting charge ($4.00) commits to ${HOME_FERRY} at its own date · [stay] from Feb 9 2031: stays · [go] 1 waiting charge ($5.00) commits back to it at its own date`);
  assert.deepEqual([before.calls.moves.map((c) => c.id), before.calls.commits.map((c) => [c.id, c.accountCode])], [[turned.ids.l1], [[turned.ids.c1, '7350'], [turned.ids.c2, '7320']]]);

  // MERGE split in two: each side counted on its own, to its own account; nothing stays, so it retires.
  const two = build();
  const merged = rowAt(planOf(two.w, P('Salt Lunches', '7320', 'MERGE', '7310 Tide Suppers before Feb 9 2031 · 7350 Night Ferry from Feb 9 2031')), 2);
  assert.equal(fateOf(merged), `[go] before Feb 9 2031: 1 line ($10.00) moves to ${HOME_SUPPERS} at its own date · [go] 1 waiting charge ($4.00) commits to ${HOME_SUPPERS} at its own date · [go] from Feb 9 2031: 2 lines ($50.00) move to ${HOME_FERRY} at their own dates · [go] 1 waiting charge ($5.00) commits to ${HOME_FERRY} at its own date · [go] then it retires`);
  assert.deepEqual(merged.calls.moves.map((c) => [c.id, c.accountCode]), [[two.ids.l1, '7310'], [two.ids.l2, '7350'], [two.ids.l3, '7350']]);
  // Its plans on both sides: not whole — they wait, and it does not retire.
  planOn(two.w, HOME, 'Kelp Club', '7320', '2031-01-05', '2031-02-08');
  planOn(two.w, HOME, 'Reef Walk', '7320', D);
  const both = rowAt(planOf(two.w, P('Salt Lunches', '7320', 'MERGE', '7310 Tide Suppers before Feb 9 2031 · 7350 Night Ferry from Feb 9 2031')), 2);
  assert.deepEqual(both.fate.slice(4), [{ tone: 'wait', words: '2 plans would move — plans move only whole, all of an account\'s to one account, so they wait on you' }]);
  assert.equal(both.calls.plans, null);
});

test('C2 THE PLAN — REFUSED WHATEVER THE DECISION: a line that would move and is not a bank charge\'s, by its source as stored and its day, the plural in kind — and never a line that stays; a line or a charge in a closed month is named, stays where it is and is in no call', () => {
  const build = (sources: [string, string][]): Made => {
    const w = made();
    charge(w, 'acct-tolls', '2031-02-03', 1250);
    for (const [source, day] of sources) other(w, source, 'acct-tolls', day, 500);
    return w;
  };
  const MERGE = P('Reef Tolls', '7330', 'MERGE', '7310 Tide Suppers');
  const one = build([['reclass', D]]);
  charge(one, 'acct-tolls', '2031-02-04', 100);
  assert.deepEqual([rowAt(planOf(one, MERGE), 2).kind, fateOf(rowAt(planOf(one, MERGE), 2)), rowAt(planOf(one, MERGE), 2).calls],
    ['refused', '[no] 1 of its 3 lines is a reclass entry of Feb 9 2031, not a bank charge — undo it first', NO_CALLS]);
  assert.equal(fateOf(rowAt(planOf(build([['reclass', D], ['reclass', '2031-02-10']]), MERGE), 2)), '[no] 2 of its 3 lines are reclass entries of Feb 9 2031 and Feb 10 2031, not bank charges — undo them first');
  assert.equal(fateOf(rowAt(planOf(build([['reclass', D], ['manual', '2031-02-10']]), MERGE), 2)), '[no] 2 of its 3 lines are a reclass entry of Feb 9 2031 and a manual entry of Feb 10 2031, not bank charges — undo them first');
  assert.equal(fateOf(rowAt(planOf(build([['reclass', '2031-02-01'], ['reclass', '2031-02-02'], ['reclass', '2031-02-03'], ['reclass', '2031-02-04'], ['reclass', '2031-02-04']]), MERGE), 2)),
    '[no] 5 of its 6 lines are reclass entries of Feb 1 2031, Feb 2 2031, Feb 3 2031 and 1 more day, not bank charges — undo them first');
  assert.equal(fateOf(rowAt(planOf(build([['reclass', D]]), P('Reef Tolls', '7330', 'RETIRE', '7310 Tide Suppers')), 2)), '[no] 1 of its 2 lines is a reclass entry of Feb 9 2031, not a bank charge — undo it first');
  // KEEP lines never move, so they are never refused for this — and a split refuses only for a line on its moving side.
  assert.equal(fateOf(rowAt(planOf(build([['reclass', D]]), P('Reef Tolls', '7330', 'KEEP')), 2)), '[stay] stays');
  const SPLIT = (day: string) => P('Reef Tolls', '7330', 'KEEP', `7330 Reef Tolls before ${day} · 7350 Night Ferry from ${day}`);
  assert.equal(fateOf(rowAt(planOf(build([['reclass', D]]), SPLIT('Feb 10 2031')), 2)), '[stay] before Feb 10 2031: stays · [stay] from Feb 10 2031: no line and no waiting charge');
  assert.equal(fateOf(rowAt(planOf(build([['reclass', D]]), SPLIT('Feb 9 2031')), 2)), '[no] 1 of its 2 lines is a reclass entry of Feb 9 2031, not a bank charge — undo it first');
  // A bank's own side of a charge does not move here.
  const bank = made();
  charge(bank, 'acct-suppers', '2031-02-03', 1250);
  assert.equal(fateOf(rowAt(planOf(bank, P('Dock Checking', '1210', 'MERGE', '7310 Tide Suppers')), 2)), '[no] 1 of its 1 line is not the category side of a bank charge — a bank\'s own account does not move here');

  // A CLOSED MONTH of the book: named, each month once, and kept out of the calls.
  const closed = made();
  closed.closed.push({ bookId: HOME, year: 2031, month: 1 }, { bookId: HOME, year: 2030, month: 12 }, { bookId: SHOP, year: 2031, month: 2 });
  const jan = charge(closed, 'acct-tolls', '2031-01-20', 1000);
  const dec = charge(closed, 'acct-tolls', '2030-12-30', 2000);
  const feb = charge(closed, 'acct-tolls', '2031-02-03', 4000);
  const shut = waiting(closed, 'acct-tolls', '2031-01-25', 700, '2031-03-01');
  const open = waiting(closed, 'acct-suppers', '2031-02-25', 300, '2031-03-01');
  const stuck = waiting(closed, 'acct-suppers', '2031-01-26', 900, '2031-03-01');
  const plan = planOf(closed, MERGE, P('Tide Suppers', '7310', 'KEEP'));
  assert.deepEqual(rowAt(plan, 2).fate, [
    { tone: 'go', words: `3 lines ($70.00) move to ${HOME_SUPPERS} at their own dates` },
    { tone: 'stay', words: '2 of them fall in a closed month (Dec 2030, Jan 2031) — they stay where they are' },
    { tone: 'stay', words: `1 waiting charge ($7.00) commits to ${HOME_SUPPERS} at its own date` },
    { tone: 'stay', words: '1 of them falls in a closed month (Jan 2031) — it stays where it is' },
  ], 'what stays behind keeps it from retiring');
  assert.deepEqual([rowAt(plan, 2).calls.moves.map((c) => c.id), rowAt(plan, 2).calls.commits, rowAt(plan, 2).calls.retire], [[feb], [], null]);
  assert.equal(fateOf(rowAt(plan, 3)), '[stay] stays · [go] 2 waiting charges ($12.00) commit back to it at their own dates · [stay] 1 of them falls in a closed month (Jan 2031) — it stays where it is');
  assert.deepEqual(rowAt(plan, 3).calls.commits.map((c) => c.id), [open]);
  const sent = plan.rows.flatMap((r) => [...r.calls.commits, ...r.calls.moves].map((c) => c.id));
  for (const id of [jan, dec, shut, stuck]) assert.ok(!sent.includes(id), `${id} falls in a closed month and is in no call`);
  // The counts say what goes, with its dollars: 1 line, 1 charge; the two charges that stay wait.
  assert.deepEqual(plan.counts.slice(7, 10), ['1 line to move ($40.00)', '1 waiting charge to commit ($3.00)', '2 waiting charges wait ($16.00)']);
});

test('C2 THE PLAN — WHERE IT GOES: a target retired on the chart, or one the list merges or retires, refused by name; one the list splits refused only when something of the row falls on the part it gives away; one a YOUR CALL row holds, or whose row cannot be read, waits — and a target subcategory and item the same', () => {
  const tolls = (build: (m: Made) => void = () => undefined): Made => { const m = made(); charge(m, 'acct-tolls', '2031-02-03', 1250); build(m); return m; };
  const to = (goesTo: string, decision = 'MERGE') => P('Reef Tolls', '7330', decision, goesTo);
  const said = (w: Made, ...rows: string[][]) => { const row = rowAt(planOf(w, ...rows), 2); if (row.kind === 'refused' || row.kind === 'wait') assert.deepEqual(row.calls, NO_CALLS); return [row.kind, fateOf(row)]; };
  // Retired on the chart.
  assert.deepEqual(said(tolls(), to('7340 Old Nets')), ['refused', '[no] goes to P-7340 Old Nets, retired — restore it first']);
  assert.deepEqual(said(tolls(), to('7340 Old Nets', 'RETIRE')), ['refused', '[no] goes to P-7340 Old Nets, retired — restore it first']);
  // The list merges or retires it — whatever this row holds.
  assert.deepEqual(said(tolls(), to('7320 Salt Lunches'), P('Salt Lunches', '7320', 'MERGE', '7310 Tide Suppers')), ['refused', '[no] goes to P-7320 Salt Lunches, which the list merges — row 3']);
  assert.deepEqual(said(tolls(), to('7320 Salt Lunches'), P('Tide Suppers', '7310', 'KEEP'), P('Salt Lunches', '7320', 'RETIRE')), ['refused', '[no] goes to P-7320 Salt Lunches, which the list retires — row 4']);
  assert.deepEqual(said(made(), to('7320 Salt Lunches'), P('Salt Lunches', '7320', 'RETIRE')), ['refused', '[no] goes to P-7320 Salt Lunches, which the list retires — row 3']);
  // A YOUR CALL row holds it: this row waits. Its row cannot be read: it waits too.
  assert.deepEqual(said(tolls(), to('7320 Salt Lunches'), P('Salt Lunches', '7320', 'YOUR CALL')), ['wait', '[wait] goes to P-7320 Salt Lunches, which waits on you']);
  assert.deepEqual(said(tolls(), to('7320 Salt Lunches'), P('Salt Lunches', '7320', 'keep')), ['wait', '[wait] goes to P-7320 Salt Lunches, whose row 3 cannot be read']);
  // A KEEP row holds it: it goes.
  assert.deepEqual(said(tolls(), to('7320 Salt Lunches'), P('Salt Lunches', '7320', 'KEEP')), ['merge', '[go] 1 line ($12.50) moves to P-7320 Salt Lunches at its own date · [go] then it retires']);
  // A split of two sides: one refused, the other waiting — the row is refused.
  assert.deepEqual(said(tolls(), to('7340 Old Nets before Feb 9 2031 · 7320 Salt Lunches from Feb 9 2031'), P('Salt Lunches', '7320', 'YOUR CALL')), ['refused', '[no] goes to P-7340 Old Nets, retired — restore it first']);
  assert.deepEqual(said(tolls(), to('7320 Salt Lunches before Feb 9 2031 · 7340 Old Nets from Feb 9 2031'), P('Salt Lunches', '7320', 'YOUR CALL')), ['refused', '[no] goes to P-7340 Old Nets, retired — restore it first']);

  // THE LIST SPLITS THE TARGET on a day: Salt Lunches keeps what falls before Feb 9 2031 and gives Night Ferry what falls from it.
  const SPLIT = P('Salt Lunches', '7320', 'KEEP', '7320 Salt Lunches before Feb 9 2031 · 7350 Night Ferry from Feb 9 2031');
  const before = made();
  charge(before, 'acct-tolls', '2031-02-08', 1250);
  waiting(before, 'acct-tolls', '2031-02-01', 700, '2031-03-01');
  planOn(before, HOME, 'Toll Pass', '7330', '2031-01-05', '2031-02-08');
  assert.deepEqual(said(before, to('7320 Salt Lunches'), SPLIT),
    ['merge', '[go] 1 line ($12.50) moves to P-7320 Salt Lunches at its own date · [go] 1 waiting charge ($7.00) commits to P-7320 Salt Lunches at its own date · [go] 1 plan moves to P-7320 Salt Lunches · [go] then it retires']);
  const WORDS = (n: number) => `[no] P-7320 goes to ${HOME_FERRY} from Feb 9 2031: ${n} of these ${n === 1 ? 'falls' : 'fall'} on or after it — split this row the same way`;
  const onDay = made(); charge(onDay, 'acct-tolls', '2031-02-08', 1250); charge(onDay, 'acct-tolls', D, 100);
  assert.deepEqual(said(onDay, to('7320 Salt Lunches'), SPLIT), ['refused', WORDS(1)]);
  const charged = made(); charge(charged, 'acct-tolls', '2031-02-08', 1250); waiting(charged, 'acct-tolls', '2031-02-10', 700, '2031-03-01'); charge(charged, 'acct-tolls', '2031-02-12', 100);
  assert.deepEqual(said(charged, to('7320 Salt Lunches'), SPLIT), ['refused', WORDS(2)]);
  // A plan falls on or after the day when it starts there, has no end, ends there — or has no start at all.
  for (const [start, end] of [[D, null], ['2031-01-05', null], ['2031-01-05', D], [null, null]] as const) {
    const planned = made(); planOn(planned, HOME, 'Toll Pass', '7330', start, end);
    assert.deepEqual(said(planned, to('7320 Salt Lunches'), SPLIT), ['refused', WORDS(1)], `${start} to ${end}`);
  }
  // The target keeps the other part: what falls BEFORE its day is what it gives away.
  const TURNED = P('Salt Lunches', '7320', 'KEEP', '7350 Night Ferry before Feb 9 2031 · 7320 Salt Lunches from Feb 9 2031');
  assert.deepEqual(said(onDay, to('7320 Salt Lunches'), TURNED), ['refused', `[no] P-7320 goes to ${HOME_FERRY} before Feb 9 2031: 1 of these falls before it — split this row the same way`]);
  const after = made(); charge(after, 'acct-tolls', D, 1250);
  assert.deepEqual(said(after, to('7320 Salt Lunches'), TURNED), ['merge', '[go] 1 line ($12.50) moves to P-7320 Salt Lunches at its own date · [go] then it retires']);
  // This row split the same way: each side asked on its own — the side that ends before the day has nothing on or after it.
  assert.deepEqual(said(charged, to('7320 Salt Lunches before Feb 9 2031 · 7350 Night Ferry from Feb 9 2031'), SPLIT),
    ['merge', `[go] before Feb 9 2031: 1 line ($12.50) moves to P-7320 Salt Lunches at its own date · [go] from Feb 9 2031: 1 line ($1.00) moves to ${HOME_FERRY} at its own date · [go] 1 waiting charge ($7.00) commits to ${HOME_FERRY} at its own date · [go] then it retires`]);

  // A TARGET SUBCATEGORY AND ITEM.
  const lower = (build: (m: Made) => void = () => undefined): Made => tolls((m) => { sub(m, 'sub-boats', 'acct-suppers', '10', 'Night Boats'); sub(m, 'sub-old', 'acct-suppers', '20', 'Old Boats', true); item(m, 'item-seat', 'sub-boats', '10', 'Deck Seat'); item(m, 'item-bench', 'sub-boats', '20', 'Bench', true); build(m); });
  assert.deepEqual(said(lower(), to('7310 Tide Suppers › Old Boats')), ['refused', '[no] goes to Old Boats, retired — restore it first']);
  assert.deepEqual(said(lower(), to('7310 Tide Suppers › Night Boats › bench')), ['refused', '[no] goes to Bench, retired — restore it first']);
  assert.deepEqual(said(lower(), to('7310 Tide Suppers › Night Boats'), PS('Tide Suppers', '7310', 'Night Boats', 'MERGE', 'Day Boats')), ['refused', '[no] goes to Night Boats, which the list merges — row 3']);
  assert.deepEqual(said(lower(), to('7310 Tide Suppers › Night Boats › Deck Seat'), PI('Tide Suppers', '7310', 'Night Boats', 'Deck Seat', 'RETIRE')), ['refused', '[no] goes to Deck Seat, which the list retires — row 3']);
  assert.deepEqual(said(lower(), to('7310 Tide Suppers › Night Boats'), PS('Tide Suppers', '7310', 'Night Boats', 'YOUR CALL')), ['wait', '[wait] goes to Night Boats, which waits on you']);
  assert.deepEqual(said(lower(), to('7310 Tide Suppers › Night Boats › Deck Seat'), PI('Tide Suppers', '7310', 'Night Boats', 'Deck Seat', 'YOUR CALL')), ['wait', '[wait] goes to Deck Seat, which waits on you']);
  // On the chart and active: it goes there, the bank row's Sub-account the target's subcategory.
  const there = planOf(lower(), to('7310 Tide Suppers › night boats › Deck Seat'));
  assert.equal(fateOf(rowAt(there, 2)), '[go] 1 line ($12.50) moves to P-7310 Tide Suppers › Night Boats › Deck Seat at its own date · [go] then it retires');
  assert.deepEqual(rowAt(there, 2).calls.moves.map((c) => [c.accountCode, c.subAccount]), [['7310', 'Night Boats']]);
  // A subcategory's and an item's own Goes to is asked the same things.
  assert.deepEqual(said(lower(), PS('Tide Suppers', '7310', 'Day Boats', 'MERGE', 'Old Boats')), ['refused', '[no] goes to Old Boats, retired — restore it first']);
  assert.deepEqual(said(lower(), PS('Tide Suppers', '7310', 'Day Boats', 'MERGE', '7340 Old Nets › Night Boats')), ['refused', '[no] goes to P-7340 Old Nets, retired — restore it first']);
  assert.deepEqual(said(lower(), PI('Tide Suppers', '7310', 'Night Boats', 'Cushion', 'MERGE', 'Bench')), ['refused', '[no] goes to Bench, retired — restore it first']);
  assert.deepEqual(said(lower(), PI('Tide Suppers', '7310', 'Night Boats', 'Cushion', 'MERGE', 'Deck Seat'), PI('Tide Suppers', '7310', 'Night Boats', 'Deck Seat', 'YOUR CALL')), ['wait', '[wait] goes to Deck Seat, which waits on you']);
});

test('C2 THE PLAN — ADDED, AND THEIR CODES: a Goes to\'s subcategory or item on neither the chart nor the list is added only when something goes to it, named in that row\'s fate; codes by the one rule — the list\'s own KEEP rows first, in the list\'s order, then what the Goes to cells add', () => {
  const build = (holds: (m: Made) => void): Made => {
    const m = made();
    sub(m, 'sub-boats', 'acct-suppers', '10', 'Night Boats');
    item(m, 'item-seat', 'sub-boats', '10', 'Deck Seat');
    holds(m);
    return m;
  };
  const ROWS = [
    P('Reef Tolls', '7330', 'MERGE', '7310 Tide Suppers › Night Ferry › Deck Seat'),   // 2
    P('Tide Suppers', '7310', 'KEEP'),                                                 // 3
    PS('Tide Suppers', '7310', 'Night Boats', 'KEEP'),                                 // 4
    PS('Tide Suppers', '7310', 'Day Boats', 'KEEP'),                                   // 5
    PI('Tide Suppers', '7310', 'Day Boats', 'Oar Hire', 'KEEP'),                       // 6
    PI('Tide Suppers', '7310', 'Night Boats', 'Rope Coil', 'KEEP'),                    // 7
    PS('Tide Suppers', '7310', 'Dawn Boats', 'KEEP'),                                  // 8
    P('Salt Lunches', '7320', 'RETIRE', 'P-7310 Tide Suppers › night ferry'),          // 9 — the same new subcategory again
  ];
  const w = build((m) => { charge(m, 'acct-tolls', '2031-02-03', 1250); charge(m, 'acct-lunches', '2031-02-04', 300); });
  const plan = planOf(w, ...ROWS);
  // The list's own rows take their codes first — Day Boats 20, Dawn Boats 30 — though row 2 stands above them; then row 2's Night Ferry, 40.
  assert.deepEqual(plan.rows.map((r) => [r.row, r.code]), [[2, 'P-7330'], [3, 'P-7310'], [4, 'P-7310-10'], [5, 'P-7310-20'], [6, 'P-7310-20-10'], [7, 'P-7310-10-20'], [8, 'P-7310-30'], [9, 'P-7320']]);
  assert.equal(fateOf(rowAt(plan, 2)), '[go] adds Night Ferry as P-7310-40 · [go] adds Deck Seat as P-7310-40-10 · [go] 1 line ($12.50) moves to P-7310 Tide Suppers › Night Ferry › Deck Seat at its own date · [go] then it retires');
  assert.deepEqual(rowAt(plan, 2).calls.adds, [
    { level: 'subcategory', accountId: 'acct-suppers', subAccountId: null, name: 'Night Ferry', code: '40', order: 5, words: 'P-7310-40 Night Ferry' },
    // An item under a subcategory this plan still adds: its subcategory's id is not known until it is on the chart.
    { level: 'item', accountId: 'acct-suppers', subAccountId: null, name: 'Deck Seat', code: '10', order: 6, words: 'P-7310-40-10 Deck Seat' },
  ]);
  assert.deepEqual(rowAt(plan, 2).calls.moves.map((c) => [c.accountCode, c.subAccount, c.words]), [['7310', 'Night Ferry', 'Feb 3 2031 $12.50 to P-7310 Tide Suppers › Night Ferry › Deck Seat']]);
  assert.equal(fateOf(rowAt(plan, 5)), '[go] added to the chart · [stay] 0 plans');
  assert.deepEqual(rowAt(plan, 5).calls.adds, [{ level: 'subcategory', accountId: 'acct-suppers', subAccountId: null, name: 'Day Boats', code: '20', order: 1, words: 'P-7310-20 Day Boats' }]);
  assert.deepEqual(rowAt(plan, 8).calls.adds, [{ level: 'subcategory', accountId: 'acct-suppers', subAccountId: null, name: 'Dawn Boats', code: '30', order: 2, words: 'P-7310-30 Dawn Boats' }]);
  assert.deepEqual(rowAt(plan, 6).calls.adds, [{ level: 'item', accountId: 'acct-suppers', subAccountId: null, name: 'Oar Hire', code: '10', order: 3, words: 'P-7310-20-10 Oar Hire' }]);
  assert.deepEqual(rowAt(plan, 7).calls.adds, [{ level: 'item', accountId: 'acct-suppers', subAccountId: 'sub-boats', name: 'Rope Coil', code: '20', order: 4, words: 'P-7310-10-20 Rope Coil' }]);
  // The second row that goes to the same new subcategory adds nothing: it is added once.
  assert.equal(fateOf(rowAt(plan, 9)), '[go] 1 line ($3.00) moves to P-7310 Tide Suppers › Night Ferry at its own date · [go] then it retires');
  assert.deepEqual([rowAt(plan, 9).calls.adds, rowAt(plan, 9).calls.moves.map((c) => c.subAccount)], [[], ['Night Ferry']]);
  assert.equal(plan.counts[5], '3 subcategories and 3 items to add');

  // NOTHING GOES TO IT — the row holds nothing, or all it holds is in a closed month: nothing is added, and the codes are the list's own alone.
  const empty = planOf(build(() => undefined), ...ROWS.slice(0, 7));
  assert.deepEqual([fateOf(rowAt(empty, 2)), rowAt(empty, 2).calls.adds], ['[go] holds nothing — it retires', []]);
  assert.equal(empty.counts[5], '2 subcategories and 2 items to add');
  const shut = build((m) => { charge(m, 'acct-tolls', '2031-01-20', 1250); m.closed.push({ bookId: HOME, year: 2031, month: 1 }); });
  const closed = planOf(shut, ...ROWS.slice(0, 7));
  assert.deepEqual([fateOf(rowAt(closed, 2)), rowAt(closed, 2).calls.adds, rowAt(closed, 2).calls.moves],
    ['[stay] 1 line ($12.50) moves to P-7310 Tide Suppers › Night Ferry › Deck Seat at its own date · [stay] 1 of them falls in a closed month (Jan 2031) — it stays where it is', [], []]);
  // A PLAN goes to it: that is something.
  const planned = planOf(build((m) => { planOn(m, HOME, 'Toll Pass', '7330'); }), ...ROWS.slice(0, 1));
  assert.equal(fateOf(rowAt(planned, 2)), `[go] adds Night Ferry as P-7310-20 · [go] adds Deck Seat as P-7310-20-10 · [go] 1 plan moves to ${HOME_SUPPERS} · [go] then it retires`);
  // A row that is refused, or waits, adds nothing and takes no code.
  const waits = planOf(build((m) => { charge(m, 'acct-tolls', '2031-02-03', 1250); }), ROWS[0], P('Tide Suppers', '7310', 'YOUR CALL'), PS('Tide Suppers', '7310', 'Day Boats', 'KEEP'));
  assert.deepEqual(waits.rows.map((r) => [r.code, r.kind, fateOf(r), r.calls.adds.length]), [
    ['P-7330', 'wait', `[wait] goes to ${HOME_SUPPERS}, which waits on you`, 0],
    ['P-7310', 'wait', '[wait] waiting on you', 0],
    ['P-7310', 'wait', '[wait] its category waits on you', 0],
  ]);
  // A Goes to that names a subcategory the list's own row adds: that row adds it, this one goes to it.
  const listed = planOf(build((m) => { charge(m, 'acct-tolls', '2031-02-03', 1250); }), P('Reef Tolls', '7330', 'MERGE', '7310 Tide Suppers › day boats'), PS('Tide Suppers', '7310', 'Day Boats', 'KEEP'));
  assert.deepEqual([rowAt(listed, 2).calls.adds, rowAt(listed, 2).calls.moves.map((c) => c.subAccount), rowAt(listed, 3).calls.adds.map((a) => a.words)], [[], ['Day Boats'], ['P-7310-20 Day Boats']]);
  assert.equal(fateOf(rowAt(listed, 2)), '[go] 1 line ($12.50) moves to P-7310 Tide Suppers › Day Boats at its own date · [go] then it retires');

  // Two rows name one new subcategory in two spellings: it is added once, by the first row that has something to send there, under the FIRST spelling.
  const spelled = planOf(build((m) => { charge(m, 'acct-lunches', '2031-02-04', 300); }), P('Reef Tolls', '7330', 'MERGE', '7310 Tide Suppers › Night Ferry'), P('Salt Lunches', '7320', 'MERGE', '7310 Tide Suppers › NIGHT  FERRY'));
  assert.deepEqual([fateOf(rowAt(spelled, 2)), rowAt(spelled, 2).calls.adds], ['[go] holds nothing — it retires', []]);
  assert.equal(fateOf(rowAt(spelled, 3)), '[go] adds Night Ferry as P-7310-20 · [go] 1 line ($3.00) moves to P-7310 Tide Suppers › Night Ferry at its own date · [go] then it retires');
  assert.deepEqual([rowAt(spelled, 3).calls.adds.map((a) => a.name), rowAt(spelled, 3).calls.moves.map((c) => c.subAccount)], [['Night Ferry'], ['Night Ferry']]);

  // PAST THE TENS: the one code rule's own order — 90, then the lowest free code — and the plan's order keeps it.
  const high = made();
  sub(high, 'sub-eighty', 'acct-suppers', '80', 'Eighty');
  const past = planOf(high, PS('Tide Suppers', '7310', 'First Added', 'KEEP'), PS('Tide Suppers', '7310', 'Second Added', 'KEEP'));
  assert.deepEqual(past.rows.map((r) => r.calls.adds.map((a) => [a.code, a.order])), [[['90', 1]], [['01', 2]]]);
  // No code left under it: refused in the code rule's own words.
  const full = made();
  for (let n = 1; n <= 99; n += 1) sub(full, `sub-${n}`, 'acct-suppers', String(n).padStart(2, '0'), `Made Up ${n}`);
  assert.deepEqual([rowAt(planOf(full, PS('Tide Suppers', '7310', 'One Too Many', 'KEEP')), 2).kind, fateOf(rowAt(planOf(full, PS('Tide Suppers', '7310', 'One Too Many', 'KEEP')), 2))],
    ['refused', `[no] ${USED_UP('P-7310 Tide Suppers')}`]);
  // A REFUSED ROW TAKES NOTHING: one side of its split had taken a code before the other found none left — that code is free again, and
  // the next row that goes there adds the subcategory itself, first in the order.
  charge(full, 'acct-lunches', '2031-02-05', 400);
  charge(full, 'acct-lunches', '2031-02-10', 600);
  charge(full, 'acct-tolls', '2031-02-06', 500);
  const givenBack = planOf(full,
    P('Salt Lunches', '7320', 'MERGE', '7350 Night Ferry › Dawn Boats before Feb 9 2031 · 7310 Tide Suppers › One Too Many from Feb 9 2031'),
    P('Reef Tolls', '7330', 'MERGE', '7350 Night Ferry › Dawn Boats'));
  assert.deepEqual([rowAt(givenBack, 2).kind, fateOf(rowAt(givenBack, 2)), rowAt(givenBack, 2).calls], ['refused', `[no] ${USED_UP('P-7310 Tide Suppers')}`, NO_CALLS]);
  assert.equal(fateOf(rowAt(givenBack, 3)), '[go] adds Dawn Boats as P-7350-10 · [go] 1 line ($5.00) moves to P-7350 Night Ferry › Dawn Boats at its own date · [go] then it retires');
  assert.deepEqual(rowAt(givenBack, 3).calls.adds.map((a) => [a.name, a.code, a.order]), [['Dawn Boats', '10', 1]]);
});

test('C2 THE PLAN — SUBCATEGORY AND ITEM ROWS: KEEP on the chart, on the chart retired, or added with the code it will get, then its plans; MERGE named for ONELIST-03 (amber); RETIRE when no plan uses it, else refused; YOUR CALL; and a row under a parent that waits, or that the list merges or retires', () => {
  const build = (): Made => {
    const m = made();
    sub(m, 'sub-boats', 'acct-suppers', '10', 'Night Boats');
    sub(m, 'sub-old', 'acct-suppers', '20', 'Old Boats', true);
    item(m, 'item-seat', 'sub-boats', '10', 'Deck Seat');
    item(m, 'item-bench', 'sub-boats', '20', 'Bench', true);
    sub(m, 'sub-noon', 'acct-lunches', '10', 'Noon Tables');
    sub(m, 'sub-quay', 'acct-lunches', '20', 'Quay Tables');
    sub(m, 'sub-gone', 'acct-lunches', '30', 'Gone Tables', true);
    sub(m, 'sub-deck', 'acct-lunches', '40', 'Deck Tables');
    item(m, 'item-plate', 'sub-deck', '10', 'Plate');
    item(m, 'item-bowl', 'sub-deck', '20', 'Bowl');
    // One plan, two lines on Night Boats — counted once; one of them names the item. A plan with no line uses a subcategory by its own name.
    const week = planOn(m, HOME, 'Boat Week', '7310');
    lineOn(m, HOME, week, 'Night Boats', null, 'Deck Seat');
    lineOn(m, HOME, week, 'night  boats', 'P-7310');
    planOn(m, HOME, 'Old Boats', 'P-7310');
    planOn(m, HOME, 'Quay Tables', '7320');
    planOn(m, HOME, 'Noon Tables', 'P-7320');
    const bowls = planOn(m, HOME, 'Bowl Days', '7320');
    lineOn(m, HOME, bowls, 'Deck Tables', null, 'Bowl');
    const shore = planOn(m, HOME, 'Shore Days', '7310');
    lineOn(m, HOME, shore, 'Shore Boats', null);
    planOn(m, HOME, 'Shore Boats', '7310');
    return m;
  };
  const plan = planOf(build(),
    PS('Tide Suppers', '7310', 'Night Boats', 'KEEP'),                          // 2
    PS('Tide Suppers', '7310', 'Old Boats', 'KEEP'),                            // 3
    PS('Tide Suppers', '7310', 'Day Boats', 'KEEP'),                            // 4
    PI('Tide Suppers', '7310', 'Night Boats', 'Deck Seat', 'KEEP'),             // 5
    PI('Tide Suppers', '7310', 'Night Boats', 'Bench', 'KEEP'),                 // 6
    PI('Tide Suppers', '7310', 'Night Boats', 'Rope Coil', 'KEEP'),             // 7
    PS('Tide Suppers', '7310', 'Shore Boats', 'MERGE', 'Night Boats'),          // 8
    PI('Tide Suppers', '7310', 'Night Boats', 'Cushion', 'MERGE', 'Deck Seat'), // 9
    PS('Salt Lunches', '7320', 'Noon Tables', 'RETIRE'),                        // 10 — a plan uses it
    PS('Salt Lunches', '7320', 'Quay Tables', 'RETIRE', '7310 Tide Suppers › Night Boats'), // 11 — a plan uses it, and it has a Goes to
    PS('Salt Lunches', '7320', 'Gone Tables', 'RETIRE'),                        // 12 — retired already
    PS('Salt Lunches', '7320', 'Never Tables', 'RETIRE'),                       // 13 — not on the chart
    PI('Salt Lunches', '7320', 'Deck Tables', 'Plate', 'RETIRE'),               // 14 — no plan uses it
    PI('Salt Lunches', '7320', 'Deck Tables', 'Bowl', 'RETIRE'),                // 15 — a plan uses it
    PS('Reef Tolls', '7330', 'Bridge', 'YOUR CALL'),                            // 16
    PI('Tide Suppers', '7310', 'Old Boats', 'Tiller', 'KEEP'),                  // 17 — under a retired subcategory
    PI('Tide Suppers', '7310', 'Lost Boats', 'Tiller', 'KEEP'),                 // 18 — under a subcategory nothing adds
    PS('Old Nets', '7340', 'Mending', 'KEEP'),                                  // 19 — under a retired account
    PI('Tide Suppers', '7310', 'Day Boats', 'Oar Hire', 'RETIRE', 'Paddle Hire'), // 20 — no plan uses it, and it is not on the chart
  );
  const said = (n: number) => [rowAt(plan, n).code, rowAt(plan, n).kind, fateOf(rowAt(plan, n)), rowAt(plan, n).lines];
  assert.deepEqual(said(2), ['P-7310-10', 'stay', '[stay] on the chart · [stay] 1 plan', BLANK]);
  assert.deepEqual(said(3), ['P-7310-20', 'stay', '[stay] on the chart, retired · [stay] 1 plan', BLANK]);
  assert.deepEqual(said(4), ['P-7310-30', 'stay', '[go] added to the chart · [stay] 0 plans', BLANK]);
  assert.deepEqual(said(5), ['P-7310-10-10', 'stay', '[stay] on the chart · [stay] 1 plan', BLANK]);
  assert.deepEqual(said(6), ['P-7310-10-20', 'stay', '[stay] on the chart, retired · [stay] 0 plans', BLANK]);
  assert.deepEqual(said(7), ['P-7310-10-30', 'stay', '[go] added to the chart · [stay] 0 plans', BLANK]);
  // MERGE: no route the app has re-points a plan's Subcategory or Item yet — amber, and nothing is sent.
  assert.deepEqual(said(8), ['P-7310', 'wait', '[wait] 2 plans re-point to P-7310 Tide Suppers › Night Boats — ONELIST-03 moves them', BLANK]);
  assert.deepEqual(said(9), ['P-7310-10', 'wait', '[wait] 0 plans re-point to P-7310 Tide Suppers › Night Boats › Deck Seat — ONELIST-03 moves them', BLANK]);
  assert.deepEqual(said(10), ['P-7320-10', 'refused', '[no] 1 plan uses it — give it a Goes to', BLANK]);
  assert.deepEqual(said(11), ['P-7320-20', 'wait', '[wait] 1 plan re-points to P-7310 Tide Suppers › Night Boats — ONELIST-03 moves them', BLANK]);
  assert.deepEqual(said(12), ['P-7320-30', 'retire', '[stay] already retired', BLANK]);
  assert.deepEqual(said(13), ['P-7320', 'retire', '[stay] not on the chart — nothing to retire', BLANK]);
  assert.deepEqual(said(14), ['P-7320-40-10', 'retire', '[go] retires', BLANK]);
  assert.deepEqual(said(15), ['P-7320-40-20', 'refused', '[no] 1 plan uses it — give it a Goes to', BLANK]);
  assert.deepEqual(said(16), ['P-7330', 'wait', '[wait] waiting on you · [wait] 0 plans', BLANK]);
  assert.deepEqual(said(17), ['P-7310-20', 'refused', '[no] its subcategory Old Boats is retired — restore it first', BLANK]);
  assert.deepEqual(said(18), ['P-7310', 'refused', '[no] its subcategory Lost Boats is not on the chart and no row adds it', BLANK]);
  assert.deepEqual(said(19), ['P-7340', 'refused', '[no] its category P-7340 Old Nets is retired — restore it first', BLANK]);
  assert.deepEqual(said(20), ['P-7310-30', 'retire', '[stay] not on the chart — nothing to retire', BLANK]);
  // Every row's calls: two adds, one retire, and nothing else.
  assert.deepEqual(plan.rows.flatMap((r) => (r.row === 4 || r.row === 7 || r.row === 14 ? [] : [r.calls])), plan.rows.filter((r) => ![4, 7, 14].includes(r.row as number)).map(() => NO_CALLS));
  assert.deepEqual(rowAt(plan, 4).calls, { ...NO_CALLS, adds: [{ level: 'subcategory', accountId: 'acct-suppers', subAccountId: null, name: 'Day Boats', code: '30', order: 1, words: 'P-7310-30 Day Boats' }] });
  assert.deepEqual(rowAt(plan, 7).calls, { ...NO_CALLS, adds: [{ level: 'item', accountId: 'acct-suppers', subAccountId: 'sub-boats', name: 'Rope Coil', code: '30', order: 2, words: 'P-7310-10-30 Rope Coil' }] });
  assert.deepEqual(rowAt(plan, 14).calls, { ...NO_CALLS, retire: { level: 'item', id: 'item-plate', words: 'P-7320 Salt Lunches › Deck Tables › Plate' } });
  // A subcategory no plan uses retires — its own id, its own words.
  const bare = build();
  bare.books[0].plans.routines = [];
  bare.books[0].plans.lines = [];
  const retiring = rowAt(planOf(bare, PS('Salt Lunches', '7320', 'noon tables', 'RETIRE')), 2);
  assert.deepEqual([retiring.kind, fateOf(retiring), retiring.calls], ['retire', '[go] retires', { ...NO_CALLS, retire: { level: 'subcategory', id: 'sub-noon', words: 'P-7320 Salt Lunches › Noon Tables' } }]);
  // With a Goes to and no plan: it retires too — there is nothing to re-point.
  assert.equal(fateOf(rowAt(planOf(bare, PS('Salt Lunches', '7320', 'Noon Tables', 'RETIRE', 'Quay Tables')), 2)), '[go] retires');
  assert.equal(fateOf(rowAt(planOf(bare, PS('Salt Lunches', '7320', 'Noon Tables', 'YOUR CALL', 'Quay Tables')), 2)), '[wait] waiting on you · [wait] 0 plans');

  // UNDER ITS PARENTS: its category first, then — an item's — its subcategory.
  const under = (parents: string[][], row: string[]) => { const planned = planOf(build(), ...parents, row); const last = planned.rows[planned.rows.length - 1]; if (last.kind !== 'stay') assert.deepEqual(last.calls, NO_CALLS); return [last.kind, fateOf(last)]; };
  const SUB = PS('Tide Suppers', '7310', 'Day Boats', 'KEEP');
  const ITEM = PI('Tide Suppers', '7310', 'Night Boats', 'Rope Coil', 'KEEP');
  assert.deepEqual(under([P('Tide Suppers', '7310', 'YOUR CALL')], SUB), ['wait', '[wait] its category waits on you']);
  assert.deepEqual(under([P('Tide Suppers', '7310', 'YOUR CALL')], ITEM), ['wait', '[wait] its category waits on you']);
  assert.deepEqual(under([P('Tide Suppers', '7310', 'MERGE', '7330 Reef Tolls')], SUB), ['refused', '[no] its category goes to P-7330 Reef Tolls — list it under that one']);
  assert.deepEqual(under([P('Tide Suppers', '7310', 'RETIRE', '7330 Reef Tolls › Bridge')], ITEM), ['refused', '[no] its category goes to P-7330 Reef Tolls › Bridge — list it under that one']);
  assert.deepEqual(under([P('Tide Suppers', '7310', 'MERGE', '7330 Reef Tolls before Feb 9 2031 · 7350 Night Ferry from Feb 9 2031')], SUB), ['refused', `[no] its category goes to P-7330 Reef Tolls before Feb 9 2031 · ${HOME_FERRY} from Feb 9 2031 — list it under that one`]);
  assert.deepEqual(under([P('Tide Suppers', '7310', 'RETIRE')], SUB), ['refused', '[no] its category retires — list it under one that stays']);
  // A row under a parent the list merges or retires is refused whatever its own decision — one that retires too.
  assert.deepEqual(under([P('Tide Suppers', '7310', 'RETIRE')], PS('Tide Suppers', '7310', 'Day Boats', 'RETIRE')), ['refused', '[no] its category retires — list it under one that stays']);
  assert.deepEqual(under([P('Tide Suppers', '7310', 'MERGE', '7330 Reef Tolls')], PS('Tide Suppers', '7310', 'Night Boats', 'RETIRE')), ['refused', '[no] its category goes to P-7330 Reef Tolls — list it under that one']);
  assert.deepEqual(under([P('Tide Suppers', '7310', 'keep')], SUB), ['wait', '[wait] its category\'s row 2 cannot be read']);
  assert.deepEqual(under([PS('Tide Suppers', '7310', 'Night Boats', 'YOUR CALL')], ITEM), ['wait', '[wait] its subcategory waits on you']);
  assert.deepEqual(under([PS('Tide Suppers', '7310', 'Night Boats', 'MERGE', 'Day Boats')], ITEM), ['refused', '[no] its subcategory goes to P-7310 Tide Suppers › Day Boats — list it under that one']);
  assert.deepEqual(under([PS('Tide Suppers', '7310', 'Night Boats', 'RETIRE')], ITEM), ['refused', '[no] its subcategory retires — list it under one that stays']);
  assert.deepEqual(under([P('Tide Suppers', '7310', 'YOUR CALL'), PS('Tide Suppers', '7310', 'Night Boats', 'MERGE', 'Day Boats')], ITEM), ['wait', '[wait] its category waits on you'], 'its category is asked before its subcategory');
  // A parent that stays — kept, or kept and split — says nothing of what is under it.
  assert.deepEqual(under([P('Tide Suppers', '7310', 'KEEP')], SUB), ['stay', '[go] added to the chart · [stay] 0 plans']);
  assert.deepEqual(under([P('Tide Suppers', '7310', 'KEEP', '7310 Tide Suppers before Feb 9 2031 · 7350 Night Ferry from Feb 9 2031'), PS('Tide Suppers', '7310', 'Night Boats', 'KEEP')], ITEM), ['stay', '[go] added to the chart · [stay] 0 plans']);
  // An item of a subcategory its own row adds is added under it.
  assert.deepEqual(under([SUB], PI('Tide Suppers', '7310', 'Day Boats', 'Oar Hire', 'KEEP')), ['stay', '[go] added to the chart · [stay] 0 plans']);
});

test('C2 THE PLAN — NOT IN YOUR LIST, THE COUNTS, AND EVERY ROW\'S CALLS: what the list does not name stays as it is, after the list, with its Books lines; the counts say what a Go would do, with its dollars; the plan is words and numbers alone', () => {
  const w = made();
  sub(w, 'sub-boats', 'acct-suppers', '10', 'Night Boats');
  item(w, 'item-seat', 'sub-boats', '10', 'Deck Seat');
  sub(w, 'sub-bolts', 'acct-cloth', '10', 'Bolts');
  charge(w, 'acct-suppers', '2031-02-03', 1250);
  const back = waiting(w, 'acct-suppers', '2031-02-05', 700, '2031-03-01');
  const m1 = charge(w, 'acct-lunches', '2031-02-08', 1000);
  const m2 = charge(w, 'acct-lunches', '2031-02-20', 3000, 'Old Sub');
  waiting(w, 'acct-tolls', '2031-02-06', 300, '2031-03-01');
  charge(w, 'acct-kelp', '2031-02-10', 600);
  waiting(w, 'acct-kelp', '2031-02-11', 200, '2031-03-01');
  const plan = planOf(w,
    P('Tide Suppers', '7310', 'KEEP'),                                            // 2
    P('Salt Lunches', '7320', 'MERGE', '7310 Tide Suppers › Night Boats'),        // 3
    P('Reef Tolls', '7330', 'YOUR CALL'),                                         // 4
    P('Night Ferry', '7350', 'RETIRE'),                                           // 5
    PS('Tide Suppers', '7310', 'Night Boats', 'KEEP'),                            // 6
    PS('Tide Suppers', '7310', 'Day Boats', 'KEEP'),                              // 7
    PI('Tide Suppers', '7310', 'Day Boats', 'Oar Hire', 'KEEP'),                  // 8
    P('Night Ferry', '7350', 'KEEP'),                                             // 9 — row 5 lists it
    ['Personal', '', 'Loose Plan', '', '', 'KEEP', ''],                           // 10 — off the chart
  );
  assert.equal(plan.read, 'Read 9 rows — 5 accounts, 3 subcategories, 1 item.');
  assert.deepEqual(plan.counts, [
    '5 stay', '1 merges', '1 retires', '1 waits on you', '1 refused',
    '1 subcategory and 1 item to add', '0 plans to move', '2 lines to move ($40.00)', '1 waiting charge to commit ($7.00)', '2 waiting charges wait ($5.00)',
    '6 not in your list',
  ]);
  assert.deepEqual(plan.rows.map((r) => [r.row, r.code, r.path, r.decision, r.kind, fateOf(r), r.lines]), [
    [2, 'P-7310', 'Tide Suppers', 'KEEP', 'stay', '[stay] stays · [go] 1 waiting charge ($7.00) commits back to it at its own date', '1 line ($12.50)'],
    [3, 'P-7320', 'Salt Lunches', 'MERGE', 'merge', '[go] 2 lines ($40.00) move to P-7310 Tide Suppers › Night Boats at their own dates · [go] then it retires', '2 lines ($40.00)'],
    [4, 'P-7330', 'Reef Tolls', 'YOUR CALL', 'wait', '[wait] waiting on you · [wait] 1 waiting charge ($3.00) waits with it', BLANK],
    [5, 'P-7350', 'Night Ferry', 'RETIRE', 'retire', '[go] retires', BLANK],
    [6, 'P-7310-10', 'Tide Suppers › Night Boats', 'KEEP', 'stay', '[stay] on the chart · [stay] 0 plans', BLANK],
    [7, 'P-7310-20', 'Tide Suppers › Day Boats', 'KEEP', 'stay', '[go] added to the chart · [stay] 0 plans', BLANK],
    [8, 'P-7310-20-10', 'Tide Suppers › Day Boats › Oar Hire', 'KEEP', 'stay', '[go] added to the chart · [stay] 0 plans', BLANK],
    [9, 'P-7350', 'Night Ferry', 'KEEP', 'refused', '[no] row 5 lists it', BLANK],
    [10, BLANK, 'Loose Plan', 'KEEP', 'stay', '[stay] no Category — stays off the chart', BLANK],
  ]);
  // EVERY ROW'S CALLS.
  assert.deepEqual(plan.rows.map((r) => r.calls), [
    { ...NO_CALLS, commits: [{ id: back, entityId: HOME, accountCode: '7310', subAccount: null, words: `Feb 5 2031 $7.00 to ${HOME_SUPPERS}` }] },
    // The target's subcategory when the Goes to names one — whatever the bank row's own was.
    { ...NO_CALLS, moves: [
      { id: m1, entityId: HOME, accountCode: '7310', subAccount: 'Night Boats', words: 'Feb 8 2031 $10.00 to P-7310 Tide Suppers › Night Boats' },
      { id: m2, entityId: HOME, accountCode: '7310', subAccount: 'Night Boats', words: 'Feb 20 2031 $30.00 to P-7310 Tide Suppers › Night Boats' },
    ] },
    NO_CALLS,
    { ...NO_CALLS, retire: { level: 'category', id: 'acct-ferry', words: HOME_FERRY } },
    NO_CALLS,
    { ...NO_CALLS, adds: [{ level: 'subcategory', accountId: 'acct-suppers', subAccountId: null, name: 'Day Boats', code: '20', order: 1, words: 'P-7310-20 Day Boats' }] },
    { ...NO_CALLS, adds: [{ level: 'item', accountId: 'acct-suppers', subAccountId: null, name: 'Oar Hire', code: '10', order: 2, words: 'P-7310-20-10 Oar Hire' }] },
    NO_CALLS,
    NO_CALLS,
  ]);
  assert.equal(plan.calls, 6, 'one commit, two moves, one retire, two adds');
  // NOT IN YOUR LIST — after the list, by book and code: an account with its Books lines; a subcategory and an item under theirs.
  assert.deepEqual(plan.others.map((o) => [o.row, o.code, o.path, o.decision, o.kind, fateOf(o), o.lines, o.calls]), [
    [null, 'P-1210', 'Dock Checking', BLANK, 'other', '[stay] not in your list — stays as it is', '4 lines (-$58.50)', NO_CALLS],
    [null, 'P-7310-10-10', 'Tide Suppers › Night Boats › Deck Seat', BLANK, 'other', '[stay] not in your list — stays as it is', BLANK, NO_CALLS],
    [null, 'P-7340', 'Old Nets', BLANK, 'other', '[stay] not in your list — stays as it is', BLANK, NO_CALLS],
    [null, 'P-7360', 'Kelp Beds', BLANK, 'other', '[stay] not in your list — stays as it is', '1 line ($6.00)', NO_CALLS],
    [null, 'B-6100', 'Kite Cloth', BLANK, 'other', '[stay] not in your list — stays as it is', BLANK, NO_CALLS],
    [null, 'B-6100-10', 'Kite Cloth › Bolts', BLANK, 'other', '[stay] not in your list — stays as it is', BLANK, NO_CALLS],
  ]);
  // The plan goes on the wire as it is: words and numbers alone.
  assert.deepEqual(JSON.parse(JSON.stringify(plan)), plan);

  // The counts in the singular and the plural, and a plan with nothing to make.
  const none = planOf(made(), P('Tide Suppers', '7310', 'KEEP'));
  assert.deepEqual([none.counts, none.calls], [['1 stays', '0 merge', '0 retire', '0 wait on you', '0 refused', '0 subcategories and 0 items to add', '0 plans to move', '0 lines to move ($0.00)', '0 waiting charges to commit ($0.00)', '0 waiting charges wait ($0.00)', '7 not in your list'], 0]);
  assert.equal(none.read, 'Read 1 row — 1 account, 0 subcategories, 0 items.');
  const twoWait = planOf(made(), P('Tide Suppers', '7310', 'YOUR CALL'), P('Salt Lunches', '7320', 'YOUR CALL'), P('Reef Tolls', '7330', 'MERGE', '7350 Night Ferry'), P('Kelp Beds', '7360', 'MERGE', '7350 Night Ferry'));
  assert.deepEqual(twoWait.counts.slice(0, 5), ['0 stay', '2 merge', '0 retire', '2 wait on you', '0 refused']);

  // A FAULT IS THROWN BY NAME: a row the reader refuses (no Code), handed to the plan unrefused, is never placed under other words.
  const read = listOf(P('Tide Suppers', '7310', 'KEEP'), P('Salt Lunches', '7320', 'KEEP'));
  const unrefused = { ...read, rows: read.rows.map((row) => (row.row === 3 ? { ...row, code: '' } : row)) };
  assert.equal(unrefused.rows[1].refusal, null);
  assert.throws(() => planCleanList(unrefused, made() as CleanWorld), { message: 'cleanList: row 3 has no book, no Code or no Category and was not refused — the reader refuses each' });
});

// ── A STORY: one made-up world and one made-up list, used by the route, the page and the Go ─────────────────────────

/** Every way a row can end, in one list: stays and commits back; merges with lines, a charge and a plan to a subcategory the Goes to adds; waits; retires; refused; a closed month; adds of both lower levels; a retire below. */
function story(): { w: Made; rows: string[][]; ids: Record<string, string> } {
  const w = made();
  w.accounts.push(acct('acct-quay', HOME, '7370', 'Quay Fees'));
  sub(w, 'sub-boats', 'acct-suppers', '10', 'Night Boats');
  sub(w, 'sub-deck', 'acct-suppers', '20', 'Old Deck');
  item(w, 'item-seat', 'sub-boats', '10', 'Deck Seat');
  w.closed.push({ bookId: HOME, year: 2031, month: 1 });
  const ids: Record<string, string> = {};
  charge(w, 'acct-suppers', '2031-02-03', 1250);
  ids.back = waiting(w, 'acct-suppers', '2031-02-05', 700, '2031-03-01', 'Night Boats');
  ids.lunch1 = charge(w, 'acct-lunches', '2031-02-08', 1000);
  ids.lunch2 = charge(w, 'acct-lunches', '2031-02-20', 3000, 'Old Sub');
  ids.lunchWaiting = waiting(w, 'acct-lunches', '2031-02-21', 450, '2031-03-02');
  ids.tollWaiting = waiting(w, 'acct-tolls', '2031-02-06', 300, '2031-03-01');
  ids.kelp = charge(w, 'acct-kelp', '2031-02-10', 600);
  ids.quayShut = charge(w, 'acct-quay', '2031-01-20', 900);
  ids.quayOpen = charge(w, 'acct-quay', '2031-02-22', 800, 'Pier Nine');
  planOn(w, HOME, 'Lunch Club', '7320', '2031-01-05');
  planOn(w, HOME, 'Supper Club', '7310');
  const rows = [
    P('Tide Suppers', '7310', 'KEEP'),                                              // 2
    P('Salt Lunches', '7320', 'MERGE', '7310 Tide Suppers › Night Ferry'),          // 3
    P('Reef Tolls', '7330', 'YOUR CALL'),                                           // 4
    P('Night Ferry', '7350', 'RETIRE'),                                             // 5
    P('Kelp Beds', '7360', 'MERGE', '7340 Old Nets'),                               // 6 — its target is retired
    P('Quay Fees', '7370', 'MERGE', 'P-7310 Tide Suppers'),                         // 7 — one line in a closed month
    PS('Tide Suppers', '7310', 'Night Boats', 'KEEP'),                              // 8
    PS('Tide Suppers', '7310', 'Day Boats', 'KEEP'),                                // 9
    PI('Tide Suppers', '7310', 'Day Boats', 'Oar Hire', 'KEEP'),                    // 10
    PS('Tide Suppers', '7310', 'Old Deck', 'RETIRE'),                               // 11
    PS('Tide Suppers', '7310', 'Shore Boats', 'MERGE', 'Night Boats'),              // 12 — ONELIST-03's
    ['Personal', '', 'Loose Plan', '', '', 'KEEP', ''],                             // 13
  ];
  return { w, rows, ids };
}

// ── C3 · THE ROUTE ───────────────────────────────────────────────────────────────────────────────────────────────

type Row = Record<string, unknown>;
type Answer = { status: number; body: Row; thrown?: unknown };
const CALLER = { id: 'user-made-up-caller', email: 'caller@made-up.example', bookkeeping_initialized: true };
const OTHER = { id: 'user-made-up-other', email: 'other@made-up.example', bookkeeping_initialized: true };
const TABLES = ['entities', 'chart_of_accounts', 'chart_of_sub_accounts', 'chart_of_items', 'journal_entries', 'transactions', 'closing_periods', 'operations_routines', 'operations_routine_steps', 'planned_item_vendors'] as const;
type Table = (typeof TABLES)[number];
interface Db {
  email: string | null; tab: Answer | null; setup: Answer | null;
  rows: Record<Table, Row[]>;
  calls: string[]; asked: [string, Row][]; written: string[];
}
/** The stand-in's tables, from a made-up world as the CALLER's — and, beside every one of them, a row of ANOTHER user's that would change the plan if a read did not name the caller. */
function dbOf(w: Made): Db {
  const noon = (day: string): Date => new Date(`${day}T12:00:00.000Z`);
  const midnight = (day: string): Date => new Date(`${day}T00:00:00.000Z`);
  const ownBook = { userId: CALLER.id };
  const accountOf = (id: string) => ({ userId: CALLER.id, entity: ownBook, id });
  return {
    email: CALLER.email, tab: null, setup: null, calls: [], asked: [], written: [],
    rows: {
      entities: [
        ...w.books.map((b) => ({ id: b.id, userId: CALLER.id, name: b.name, entity_type: b.entityType })),
        // Another user's personal book: read, the caller would have two.
        { id: 'book-made-up-other', userId: OTHER.id, name: 'Other Harbor', entity_type: 'personal' },
      ],
      chart_of_accounts: [
        ...w.accounts.map((a) => ({ id: a.id, userId: CALLER.id, entity_id: a.bookId, code: a.code, name: a.name, is_archived: a.retired, entity: ownBook })),
        // Planted in the caller's own book under another user, and under the caller in another user's book: each would make two accounts read as 7310.
        { id: 'acct-planted-1', userId: OTHER.id, entity_id: HOME, code: 'P-7310', name: 'Tide Suppers', is_archived: false, entity: ownBook },
        { id: 'acct-planted-2', userId: CALLER.id, entity_id: HOME, code: 'P-7310', name: 'Tide Suppers', is_archived: false, entity: { userId: OTHER.id } },
      ],
      chart_of_sub_accounts: [
        ...w.subs.map((s) => ({ id: s.id, userId: CALLER.id, account_id: s.accountId, code: s.code, name: s.name, is_archived: s.retired, account: accountOf(s.accountId) })),
        { id: 'sub-planted-1', userId: OTHER.id, account_id: 'acct-suppers', code: '30', name: 'Day Boats', is_archived: false, account: accountOf('acct-suppers') },
        { id: 'sub-planted-2', userId: CALLER.id, account_id: 'acct-suppers', code: '40', name: 'Day Boats', is_archived: false, account: { userId: OTHER.id, entity: ownBook, id: 'acct-suppers' } },
        { id: 'sub-planted-3', userId: CALLER.id, account_id: 'acct-suppers', code: '50', name: 'Day Boats', is_archived: false, account: { userId: CALLER.id, entity: { userId: OTHER.id }, id: 'acct-suppers' } },
      ],
      chart_of_items: [
        ...w.items.map((i) => ({ id: i.id, userId: CALLER.id, sub_account_id: i.subId, code: i.code, name: i.name, is_archived: i.retired })),
        { id: 'item-planted-1', userId: OTHER.id, sub_account_id: 'sub-boats', code: '20', name: 'Rope Coil', is_archived: false },
        // The caller's own row under a subcategory that is not the caller's: never read.
        { id: 'item-planted-2', userId: CALLER.id, sub_account_id: 'sub-planted-1', code: '10', name: 'Oar Hire', is_archived: false },
      ],
      journal_entries: [
        ...w.entries.map((e) => ({
          id: e.id, userId: CALLER.id, date: midnight(e.day), source_type: e.source, source_id: e.sourceId, is_reversal: e.isReversal, reversed_by_entry_id: e.reversedById,
          created_at: new Date(e.createdAt), ledger_entries: e.lines.map((l) => ({ account_id: l.accountId, entry_type: l.type, amount: l.cents })),
        })),
        // Another user's entry with a line on the caller's account: read, it would be a line of it.
        { id: 'entry-planted', userId: OTHER.id, date: midnight('2031-02-02'), source_type: 'manual', source_id: null, is_reversal: false, reversed_by_entry_id: null, created_at: new Date(stamp(999)), ledger_entries: [{ account_id: 'acct-suppers', entry_type: 'D', amount: BigInt(999) }] },
      ],
      transactions: [
        ...w.bankRows.map((r) => ({ id: r.id, transactionId: r.transactionId, date: noon(r.day), subAccount: r.subAccount, review_status: r.status, accounts: { userId: CALLER.id, name: r.bank.name, accountCode: r.bank.accountCode, entityType: r.bank.entityType } })),
        // Another user's bank row that carries the bank's id of one of the caller's: read, it would stand in for it.
        ...w.bankRows.slice(0, 1).map((r) => ({ id: 'row-planted', transactionId: r.transactionId, date: noon('2031-01-02'), subAccount: 'Planted', review_status: 'pending_review', accounts: { userId: OTHER.id, name: 'Other Card', accountCode: null, entityType: 'personal' } })),
      ],
      closing_periods: [
        ...w.closed.map((c) => ({ userId: CALLER.id, entity_id: c.bookId, year: c.year, month: c.month, status: 'closed' })),
        // Another user's closed February, and the caller's own February that is not closed: read as closed, each would keep February's rows where they are.
        { userId: OTHER.id, entity_id: HOME, year: 2031, month: 2, status: 'closed' },
        { userId: CALLER.id, entity_id: HOME, year: 2031, month: 2, status: 'open' },
      ],
      operations_routines: [
        ...w.books.flatMap((b) => b.plans.routines.map((r) => ({ ...r, user_id: CALLER.id, entity_id: b.id }))),
        { id: 'plan-planted', user_id: OTHER.id, entity_id: HOME, name: 'Planted Plan', coa_code: '7330', start_date: null, end_date: null },
      ],
      operations_routine_steps: [
        ...w.books.flatMap((b) => b.plans.lines.map((l) => ({ ...l, user_id: CALLER.id }))),
        ...w.books[0].plans.routines.slice(0, 1).map((r) => ({ id: 'line-planted', user_id: OTHER.id, routine_id: r.id, activity: 'Night Boats', items: null, coa_code: '7310', is_active: true })),
      ],
      planned_item_vendors: [{ user_id: OTHER.id, routine_id: 'plan-planted', step_id: null, items: 'Deck Seat' }],
    },
  };
}
/** A where as Prisma reads it, for the shapes this route sends: a key sent filters; `in`, OR, and a relation's own where. */
function matches(row: Row, where: Row): boolean {
  return Object.entries(where).every(([key, want]) => {
    if (key === 'OR') return (want as Row[]).some((one) => matches(row, one));
    const have = row[key];
    if (want !== null && typeof want === 'object' && !Array.isArray(want)) {
      if ('in' in (want as Row)) return ((want as { in: unknown[] }).in).includes(have);
      return have !== null && typeof have === 'object' && matches(have as Row, want as Row);
    }
    return have === want;
  });
}
/** A row as a select reads it — every field it names and nothing else, a relation by its own select; a field the stand-in does not hold is the test's error. */
function pick(row: Row, select: Row): Row {
  return Object.fromEntries(Object.entries(select).map(([key, want]) => {
    if (!(key in row)) throw new Error(`onelist02: the stand-in holds no ${key}`);
    if (want === true) return [key, row[key]];
    const inner = (want as { select: Row }).select;
    return [key, Array.isArray(row[key]) ? (row[key] as Row[]).map((one) => pick(one, inner)) : pick(row[key] as Row, inner)];
  }));
}
/** The route, its code transpiled and run with every import handed in — this step's rules as they are — over a stand-in prisma that honours every where, records every read, and REFUSES everything that is not a read. */
function routeOf(db: Db) {
  const table = (name: Table) => new Proxy({}, {
    get: (_target, method: string) => {
      if (method === 'findMany') {
        return async ({ where, select }: { where: Row; select: Row }) => {
          db.calls.push(`${name}.findMany`);
          db.asked.push([name, where]);
          return db.rows[name].filter((row) => matches(row, where)).map((row) => pick(row, select));
        };
      }
      return () => { db.written.push(`${name}.${method}`); throw new Error(`onelist02: the preview route called ${name}.${method} — it reads with findMany and does nothing else`); };
    },
  });
  const prisma = new Proxy({
    users: { findFirst: async ({ where }: { where: { email: string } }) => { db.calls.push('users.findFirst'); return [CALLER, OTHER].find((u) => u.email === where.email) ?? null; } }, // LOOKUP-EXACT-01 (2026-12-24): the stand-in finds the row whose email IS the address handed in (read as { equals, mode } and matched in any case until then)
  } as Record<string, unknown>, {
    get: (target, name: string) => {
      if (name in target) return target[name];
      if ((TABLES as readonly string[]).includes(name)) return table(name as Table);
      return () => { db.written.push(name); throw new Error(`onelist02: the preview route reached for prisma.${name}`); };
    },
  });
  const hand = (name: string): unknown => {
    switch (name) {
      case 'next/server': return { NextResponse: { json: (body: Row, init?: { status?: number }): Answer => ({ status: init?.status ?? 200, body }) } };
      case '@/lib/prisma': return { prisma };
      case '@/lib/cookie-auth': return { getVerifiedEmail: async (): Promise<string | null> => { db.calls.push('getVerifiedEmail'); return db.email; } };
      case '@/lib/ensure-bookkeeping': return { requireEntitySetup: async (): Promise<Answer | null> => { db.calls.push('entity setup'); return db.setup; } };
      case '@/lib/auth-helpers': return { requireTabAccess: async (userId: string, tab: string): Promise<Answer | null> => { db.calls.push(`tab ${tab} for ${userId}`); return db.tab; } };
      case '@/lib/http/failClosedResponse': return { failClosedResponse: (label: string, message: string, error: unknown): Answer => (error instanceof ValidationError ? { status: error.status, body: { error: error.message } } : { status: 500, body: { error: message, label }, thrown: error }) };
      case '@/lib/coa/cleanList': return cleanListRule;
      case '@/lib/coa/prismaChartItemDb': return chartItemBinding;
      case '@/lib/operations/stopRecord': return stopRecord;
      default: throw new Error(`onelist02: ${ROUTE} imports ${name} — not one it is handed`);
    }
  };
  const js = ts.transpileModule(code(ROUTE), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const exported: Record<string, unknown> = {};
  new Function('require', 'exports', js)(hand, exported);
  assert.deepEqual(Object.keys(exported).filter((k) => k !== '__esModule'), ['POST'], 'the route answers POST and nothing else');
  return exported as { POST: (request: unknown) => Promise<Answer> };
}
const bodyOf = (body: unknown) => ({ json: async (): Promise<unknown> => body });
const notJson = { json: async (): Promise<unknown> => { throw new SyntaxError('made-up: Unexpected token'); } };
const GATE = ['getVerifiedEmail', 'users.findFirst', `tab tab:books for ${CALLER.id}`, 'entity setup'];

test('C3 THE ROUTE (RUN on a stand-in prisma) — the sub-accounts route\'s gate in its order: 401 and 404 before any read, tab:books, then entity setup; then the body: not JSON 400, text not a string 400, over the cap 413 before anything is split, a header that cannot be read 400 — each before any table of the books is read', async () => {
  const { w, rows } = story();
  const text = sheet(...rows);
  const post = async (body: unknown, change: (db: Db) => void = () => undefined) => { const db = dbOf(w); change(db); const answer = await routeOf(db).POST(body); assert.deepEqual(db.written, [], 'nothing written'); return { answer, db }; };
  // 401: no verified email — nothing read. 404: no user of that email — nothing more read.
  const noEmail = await post(bodyOf({ text }), (db) => { db.email = null; });
  assert.deepEqual([noEmail.answer, noEmail.db.calls], [{ status: 401, body: { error: 'Unauthorized' } }, ['getVerifiedEmail']]);
  const noUser = await post(bodyOf({ text }), (db) => { db.email = 'nobody@made-up.example'; });
  assert.deepEqual([noUser.answer, noUser.db.calls], [{ status: 404, body: { error: 'User not found' } }, ['getVerifiedEmail', 'users.findFirst']]);
  // tab:books, then entity setup — each answered as it answers, nothing read after it.
  const noTab = await post(bodyOf({ text }), (db) => { db.tab = { status: 403, body: { error: 'made-up: no Books tab' } }; });
  assert.deepEqual([noTab.answer, noTab.db.calls], [{ status: 403, body: { error: 'made-up: no Books tab' } }, GATE.slice(0, 3)]);
  const noBook = await post(bodyOf({ text }), (db) => { db.setup = { status: 412, body: { error: 'made-up: set up a book first' } }; });
  assert.deepEqual([noBook.answer, noBook.db.calls], [{ status: 412, body: { error: 'made-up: set up a book first' } }, GATE]);
  // The body.
  const bad = await post(notJson);
  assert.deepEqual([bad.answer, bad.db.calls], [{ status: 400, body: { error: stopRecord.BODY_NOT_JSON_WORDS } }, GATE]);
  for (const body of [{}, { text: 5 }, { text: null }, { text: ['a'] }, null, 'a body that is a string', [text]]) {
    const refused = await post(bodyOf(body));
    assert.deepEqual([refused.answer, refused.db.calls], [{ status: 400, body: { error: CLEAN_LIST_TEXT_WORDS, field: 'text' } }, GATE], JSON.stringify(body).slice(0, 40));
  }
  assert.equal(CLEAN_LIST_TEXT_WORDS, 'text must be the pasted list');
  // 413 as stop-days answers one — before anything is split, and before any table of the books is read.
  const long = await post(bodyOf({ text: `"${'x'.repeat(CLEAN_LIST_MAX_CHARS)}` }));
  assert.deepEqual([long.answer, long.db.calls], [{ status: 413, body: { error: 'Payload Too Large', message: tooLongWords(CLEAN_LIST_MAX_CHARS + 1) } }, GATE]);
  // The header's refusals, in their words.
  for (const [pasted, words] of [['', NOTHING_PASTED_WORDS], [HEAD.join('\t'), NO_ROW_WORDS], ['Entity\tCategory\nPersonal\tTide Suppers', 'the first row must be the list\'s header row — it has no "Subcategory", "Item / Service", "Code", "Decision", "Goes to"'], [`${HEAD.join('\t')}\n"open`, UNCLOSED_QUOTE_WORDS]] as const) {
    const refused = await post(bodyOf({ text: pasted }));
    assert.deepEqual([refused.answer, refused.db.calls], [{ status: 400, body: { error: words, field: 'text' } }, GATE], words);
  }
  // A fault is the fixed line, never the fault's own text.
  const broken = dbOf(w);
  broken.rows.transactions.push({ id: 'row-broken', accounts: { userId: CALLER.id } });
  const fault = await routeOf(broken).POST(bodyOf({ text }));
  assert.deepEqual([fault.status, fault.body], [500, { error: 'Failed to preview the clean list', label: 'COA clean list preview' }]);
  assert.match(String(fault.thrown), /the stand-in holds no transactionId/);
});

test('C3 THE ROUTE (RUN on a stand-in prisma) — 200 { plan }: the plan of the caller\'s own books, charts, plans, lines, bank rows and closed months — every read names the caller, each table read once per Preview and never once per row — and NOTHING is written', async () => {
  const { w, rows } = story();
  const text = sheet(...rows);
  const db = dbOf(w);
  const answer = await routeOf(db).POST(bodyOf({ text }));
  assert.equal(answer.status, 200);
  assert.deepEqual(Object.keys(answer.body), ['plan']);
  // The route's plan IS the plan of the caller's world: not one planted row of another user's changed it.
  assert.deepEqual(answer.body.plan, planOf(w, ...rows));
  const plan = answer.body.plan as CleanListPlan;
  assert.equal(fateOf(rowAt(plan, 2)), '[stay] stays · [go] 1 waiting charge ($7.00) commits back to it at its own date');
  assert.equal(fateOf(rowAt(plan, 7)), `[go] 2 lines ($17.00) move to ${HOME_SUPPERS} at their own dates · [stay] 1 of them falls in a closed month (Jan 2031) — it stays where it is`);
  assert.equal(rowAt(plan, 9).code, 'P-7310-30', 'Day Boats takes the next code of the CALLER\'s own subcategories — 10 and 20 — not one past a planted row');
  // The plan goes on the wire as it is.
  assert.deepEqual(JSON.parse(JSON.stringify(answer.body)), answer.body);

  // EVERY READ NAMES THE CALLER — the where of each, as sent.
  const subIds = w.subs.map((s) => s.id);
  const planIds = (bookId: string) => (w.books.find((b) => b.id === bookId) ?? assert.fail()).plans.routines.map((r) => r.id);
  assert.deepEqual(db.asked, [
    ['entities', { userId: CALLER.id }],
    ['chart_of_accounts', { userId: CALLER.id, entity: { userId: CALLER.id } }],
    ['chart_of_sub_accounts', { userId: CALLER.id, account: { userId: CALLER.id, entity: { userId: CALLER.id } } }],
    ['chart_of_items', { userId: CALLER.id, sub_account_id: { in: subIds } }],
    ['journal_entries', { userId: CALLER.id }],
    ['transactions', { accounts: { userId: CALLER.id } }],
    ['closing_periods', { userId: CALLER.id, status: 'closed' }],
    ['operations_routines', { user_id: CALLER.id, entity_id: HOME }],
    ['operations_routine_steps', { user_id: CALLER.id, routine_id: { in: planIds(HOME) } }],
    ['planned_item_vendors', { user_id: CALLER.id, OR: [{ routine_id: { in: planIds(HOME) } }, { step_id: { in: [] } }] }],
    ['operations_routines', { user_id: CALLER.id, entity_id: SHOP }],
    ['operations_routine_steps', { user_id: CALLER.id, routine_id: { in: [] } }],
    ['planned_item_vendors', { user_id: CALLER.id, OR: [{ routine_id: { in: [] } }, { step_id: { in: [] } }] }],
  ]);
  // EACH TABLE ONCE PER PREVIEW — the plans' three once per book — whatever the list holds: one row or twelve, the same reads.
  const READS = [...GATE, 'entities.findMany', 'chart_of_accounts.findMany', 'chart_of_sub_accounts.findMany', 'chart_of_items.findMany', 'journal_entries.findMany', 'transactions.findMany', 'closing_periods.findMany',
    'operations_routines.findMany', 'operations_routine_steps.findMany', 'planned_item_vendors.findMany', 'operations_routines.findMany', 'operations_routine_steps.findMany', 'planned_item_vendors.findMany'];
  assert.deepEqual(db.calls, READS);
  const small = dbOf(w);
  assert.equal((await routeOf(small).POST(bodyOf({ text: sheet(rows[0]) }))).status, 200);
  assert.deepEqual(small.calls, READS);
  // NOTHING WRITTEN — the stand-in refuses and records anything that is not a findMany; and the route's own code holds no write.
  assert.deepEqual([db.written, small.written], [[], []]);
  const body = code(ROUTE);
  assert.deepEqual(writeSites(body), [], 'no create, update, upsert, delete or *Many write');
  assert.doesNotMatch(body, /\$executeRaw|\$queryRaw|\$transaction|writeAuditLog|\.(?:create|createMany|createManyAndReturn|update|updateMany|upsert|delete|deleteMany)\(/, 'no raw write, no transaction, no audit row');
  assert.deepEqual(exportedMethods(body).map((m) => m.method), ['POST']);
  assert.deepEqual(handlerIdentity(body).map((h) => [h.method, h.identityAt !== null, h.firstWriteAt]), [['POST', true, null]], 'the caller is known before anything, and there is no write to come before');
  assert.deepEqual([...body.matchAll(/prisma\.(\w+)\.(\w+)\(/g)].map((m) => `${m[1]}.${m[2]}`),
    ['entities.findMany', 'chart_of_accounts.findMany', 'chart_of_sub_accounts.findMany', 'chart_of_items.findMany', 'journal_entries.findMany', 'transactions.findMany', 'closing_periods.findMany', 'users.findFirst'], 'every prisma call the route makes, by name');
  // The month a commit of a bank row is checked in is read as the period guard reads one.
  assert.match(body, /period: \{ year: row\.date\.getFullYear\(\), month: row\.date\.getMonth\(\) \+ 1 \}/);
  // The plans' dates ride readBookPlans' one select — this step's line of it.
  assert.match(code(ITEM_BINDING), /select: \{ id: true, name: true, coa_code: true, start_date: true, end_date: true \}/);
  assert.match(code(ITEM_RULE), /export function plansOfAccount\(book: DatedBookPlans, accountCode: string\)/);
});

// ── C4 · THE PAGE ────────────────────────────────────────────────────────────────────────────────────────────────

const W = CLEAN_LIST_PANEL_WORDS;
type ViewProps = Parameters<typeof CleanListView>[0];
const nothing = (): void => undefined;
const viewProps = (over: Partial<ViewProps> = {}): ViewProps => ({ text: '', shown: null, busy: false, error: null, progress: null, end: null, onText: nothing, onPreview: nothing, onGo: nothing, ...over });
const view = (over: Partial<ViewProps> = {}): string => renderToStaticMarkup(React.createElement(CleanListView, viewProps(over)));
/** Markup as it reads: no tags, React's escapes turned back. */
const wordsIn = (html: string): string => html.replace(/<[^>]+>/g, '').replace(/&#x27;/g, '\'').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
/** The one opening tag that carries an attribute. */
const tagWith = (html: string, attr: string): string => {
  const found = html.match(new RegExp(`<[a-z]+(?: [^<>]*)? ${attr}(?:="[^"]*")?(?: [^<>]*)?/?>`, 'g')) ?? [];
  assert.equal(found.length, 1, `${attr}: ${found.length} in the markup`);
  return found[0];
};
const has = (html: string, attr: string): boolean => new RegExp(` ${attr}(?:="[^"]*")?[ />]`).test(html);
/** The one element that carries an attribute, with what is in it. */
const inside = (html: string, tag: string, attr: string): string => (new RegExp(`<${tag}(?: [^<>]*)? ${attr}(?:="[^"]*")?(?: [^<>]*)?>(.*?)</${tag}>`, 's').exec(html) ?? assert.fail(`no <${tag} ${attr}>`))[1];

test('C4 THE PAGE — WHERE THE PANEL STANDS (the file\'s own syntax tree): once, on the Chart of accounts table, AFTER the standard sets\' panel and OUTSIDE its condition — its sibling, under no condition of its own; made, the chart is read again', () => {
  const tree = ts.createSourceFile(TABLE, code(TABLE), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const mounts: ts.JsxSelfClosingElement[] = [];
  const opened: string[] = [];
  const seeds: ts.JsxOpeningElement[] = [];
  const walk = (node: ts.Node): void => {
    if (ts.isJsxSelfClosingElement(node) && node.tagName.getText() === 'CleanListPanel') mounts.push(node);
    if (ts.isJsxOpeningElement(node)) {
      opened.push(node.tagName.getText());
      if (node.attributes.properties.some((a) => ts.isJsxAttribute(a) && a.name.getText() === 'data-seed-panel')) seeds.push(node);
    }
    ts.forEachChild(node, walk);
  };
  walk(tree);
  assert.equal(mounts.length, 1, 'the panel is mounted once');
  assert.ok(!opened.includes('CleanListPanel'), 'and never with children');
  assert.equal(seeds.length, 1, 'the sets\' panel is there');
  const mount = mounts[0];
  // The sets' panel is drawn under ITS condition — the one { … } it stands in, whatever that condition is.
  let condition: ts.Node = seeds[0];
  while (!ts.isJsxExpression(condition)) condition = condition.parent ?? assert.fail('the sets\' panel stands under no condition');
  assert.ok(condition.expression !== undefined && !ts.isJsxElement(condition.expression), 'the sets\' panel is the outcome of an expression');
  // OUTSIDE it, and AFTER it: the two are children of one element, the panel later — nothing between them but the space where its comment stood.
  const parent = condition.parent;
  assert.ok(ts.isJsxElement(parent) && mount.parent === parent, 'the panel and the sets\' condition are children of the same element');
  assert.ok(mount.getStart() > condition.getEnd(), 'the panel stands after the sets\' panel');
  assert.ok(!(mount.getStart() >= condition.getStart() && mount.getEnd() <= condition.getEnd()), 'and not inside its condition');
  const between = parent.children.slice(parent.children.indexOf(condition) + 1, parent.children.indexOf(mount));
  assert.ok(between.every((child) => (ts.isJsxText(child) && child.getText().trim() === '') || (ts.isJsxExpression(child) && child.expression === undefined)), 'nothing stands between them');
  // UNDER NO CONDITION OF ITS OWN: from the panel up to the table's own return there is nothing but elements — no { … }, no choice, no loop.
  const above: ts.SyntaxKind[] = [];
  let at: ts.Node = mount.parent;
  while (!ts.isReturnStatement(at)) { above.push(at.kind); at = at.parent ?? assert.fail('the panel is in no return'); }
  assert.ok(above.every((kind) => kind === ts.SyntaxKind.JsxElement || kind === ts.SyntaxKind.JsxFragment || kind === ts.SyntaxKind.ParenthesizedExpression), above.map((kind) => ts.SyntaxKind[kind]).join(' › '));
  const body = at.parent;
  assert.ok(ts.isBlock(body) && ts.isFunctionDeclaration(body.parent) && body.parent.name?.getText() === 'COAManagementTable', 'the return is the table\'s own, at its top level');
  // MADE, THE CHART IS READ AGAIN: the accounts, the whole chart, the subcategories and the items — awaited, in that order.
  assert.deepEqual(mount.attributes.properties.map((a) => a.getText()), ['onMade={async () => { await fetchAccounts(); await fetchAllCoa(); await fetchTypes(); await fetchItems(); }}']);

  // THE PANEL'S OWN WIRING — the three calls it makes, each the Go file's: one Preview read by afterPreview; one Go; and the one way it sends.
  const source = code(TABLE);
  const panel = source.slice(source.indexOf('export function CleanListPanel('));
  assert.match(panel, /const next = afterPreview\(await previewCleanList\(browserSend, pasted\), pasted\);\s+if \(!here\.current\) return;\s+setShown\(next\.shown\);\s+setError\(next\.error\);/);
  assert.match(panel, /const made = await runCleanListGo\(\{ text: pasted, send: browserSend, keepGoing: \(\) => here\.current, onProgress: setProgress \}\);\s+if \(!here\.current\) return;\s+setEnd\(\{ line: made\.line, notDone: made\.notDone \}\);\s+setShown\(made\.plan === null \? null : \{ text: pasted, plan: made\.plan \}\);\s+await onMade\(\);/);
  assert.match(panel, /catch \(err\) \{\s+setError\(messageOf\(err\)\);/, 'a Go that throws is said');
  assert.match(source, /const browserSend: GoSend = \(method, route, body\) => fetch\(route, \{ method, headers: \{ 'Content-Type': 'application\/json' \}, body: JSON\.stringify\(body\) \}\);/);
  assert.equal([...source.matchAll(/browserSend/g)].length, 3, 'the one sender: defined once, handed to the Preview and to the Go');
  // The panel keeps what it shows in React state alone.
  assert.doesNotMatch(panel, /localStorage|sessionStorage|document\.cookie/);
  // The Go file is pure: it imports the slices' sender and the plan's TYPES, and nothing else.
  const go = code(GO);
  assert.deepEqual([...go.matchAll(/^import (type )?[^;]*? from '([^']+)';/gm)].map((m) => [m[2], m[1] !== undefined]), [['@/lib/books/rowsInSlices', false], ['@/lib/coa/cleanList', true]]);
  assert.doesNotMatch(go, /\bfetch\(|\bprisma\b|from 'react'|Date\.now|new Date\(/);
  // The reader and the plan are pure too.
  const rule = code(READER);
  assert.doesNotMatch(rule, /\bfetch\(|\bprisma\b|from 'react'|Date\.now|new Date\(\)/);
});

test('C4 THE PAGE (RENDERED) — "Your clean list", the paste box, Preview and Go; the answer: the read line, then "Preview — nothing written." and the counts; the five columns; one row per list row in the list\'s order, then the rows not in the list; each fate in its color; Go there to press only for the shown preview of the text now in the box, with calls to make', () => {
  const { w, rows } = story();
  const text = sheet(...rows);
  const plan = planOf(w, ...rows);
  const shown: CleanListShown = { text, plan };

  // NOTHING YET: the title, the box, the two buttons — both off, the Go saying why — and no answer.
  const empty = view();
  assert.equal(wordsIn(empty), `${W.title}${W.preview}${W.go}`);
  assert.equal(W.title, 'Your clean list');
  assert.equal(tagWith(empty, 'data-clean-list-panel'), '<div class="border border-gray-200/50 rounded-lg p-3 bg-white space-y-2" data-clean-list-panel="true">');
  const box = tagWith(empty, 'data-clean-list-box');
  assert.ok(box.startsWith('<textarea ') && box.includes(` placeholder="${W.box}"`) && box.includes(` aria-label="${W.title}"`) && !box.includes(' disabled=""'), box);
  assert.equal(inside(empty, 'textarea', 'data-clean-list-box'), '');
  assert.ok(tagWith(empty, 'data-clean-list-preview').includes(' disabled=""'), 'no text: nothing to preview');
  assert.ok(tagWith(empty, 'data-clean-list-go').includes(' disabled=""') && tagWith(empty, 'data-clean-list-go').includes(` title="${W.previewFirst}"`));
  for (const attr of ['data-clean-list-plan', 'data-clean-list-error', 'data-clean-list-end', 'data-clean-list-stale', 'data-clean-list-progress', 'role']) assert.ok(!has(empty, attr), attr);
  // Text in the box: Preview is there to press; the Go is not — nothing is previewed yet.
  const typed = view({ text });
  assert.equal(wordsIn(inside(typed, 'textarea', 'data-clean-list-box')), text);
  assert.ok(!tagWith(typed, 'data-clean-list-preview').includes(' disabled=""') && tagWith(typed, 'data-clean-list-go').includes(' disabled=""'));
  assert.ok(tagWith(view({ text: ' \n\t ' }), 'data-clean-list-preview').includes(' disabled=""'), 'blank text is no text');
  // The two buttons' look: Preview the plain bordered button, Go the gold one.
  assert.ok(tagWith(typed, 'data-clean-list-preview').includes(' class="px-3 py-1.5 text-xs font-medium border border-gray-200 text-text-secondary rounded hover:bg-bg-row disabled:opacity-50"'));
  assert.ok(tagWith(typed, 'data-clean-list-go').includes(' class="px-3 py-1.5 text-xs font-semibold bg-brand-gold text-white rounded hover:bg-brand-gold/90 disabled:opacity-50"'));
  assert.deepEqual([inside(typed, 'button', 'data-clean-list-preview'), inside(typed, 'button', 'data-clean-list-go')], ['Preview', 'Go']);

  // THE ANSWER.
  const html = view({ text, shown });
  assert.equal(wordsIn(inside(html, 'p', 'data-clean-list-read')), 'Read 12 rows — 6 accounts, 5 subcategories, 1 item.');
  assert.equal(wordsIn(inside(html, 'p', 'data-clean-list-counts')),
    'Preview — nothing written. 5 stay · 2 merge · 2 retire · 2 wait on you · 1 refused · 2 subcategories and 1 item to add · 1 plan to move · 3 lines to move ($48.00) · 2 waiting charges to commit ($11.50) · 1 waiting charge waits ($3.00) · 4 not in your list');
  assert.ok(html.indexOf('data-clean-list-read') < html.indexOf('data-clean-list-counts') && html.indexOf('data-clean-list-counts') < html.indexOf('<table'), 'the read line, then the counts, then the rows');
  assert.equal(W.nothingWritten, 'Preview — nothing written.');
  // THE COLUMNS.
  assert.deepEqual([...html.matchAll(/<th[^>]*>(.*?)<\/th>/g)].map((m) => wordsIn(m[1])), ['Code', 'Category › Subcategory › Item', 'Decision', 'What the move does', 'Books lines']);
  assert.deepEqual([...CLEAN_LIST_HEADS], ['Code', 'Category › Subcategory › Item', 'Decision', 'What the move does', 'Books lines']);
  // ONE ROW PER LIST ROW, in the list's order — then "Not in your list" and those rows.
  const drawn = [...html.matchAll(/<tr[^>]*? data-clean-list-(row="(\w+)"|others="true")[^>]*>(.*?)<\/tr>/g)].map((m) => (m[2] === undefined
    ? ['others', wordsIn(m[3])]
    : [m[2], ...[...m[3].matchAll(/<td[^>]*>(.*?)<\/td>/g)].map((cell) => wordsIn(cell[1]))]));
  const cellsOf = (row: CleanPlanRow): string[] => [row.kind, row.code, row.path, row.decision, row.fate.map((part) => part.words).join(' · '), row.lines];
  assert.deepEqual(drawn, [...plan.rows.map(cellsOf), ['others', W.notInList], ...plan.others.map(cellsOf)]);
  assert.deepEqual(drawn.slice(0, 3), [
    ['stay', 'P-7310', 'Tide Suppers', 'KEEP', 'stays · 1 waiting charge ($7.00) commits back to it at its own date', '1 line ($12.50)'],
    ['merge', 'P-7320', 'Salt Lunches', 'MERGE', 'adds Night Ferry as P-7310-40 · 2 lines ($40.00) move to P-7310 Tide Suppers › Night Ferry at their own dates · 1 waiting charge ($4.50) commits to P-7310 Tide Suppers › Night Ferry at its own date · 1 plan moves to P-7310 Tide Suppers · then it retires', '2 lines ($40.00)'],
    ['wait', 'P-7330', 'Reef Tolls', 'YOUR CALL', 'waiting on you · 1 waiting charge ($3.00) waits with it', BLANK],
  ]);
  assert.deepEqual([drawn.length, drawn[11], drawn[12], drawn[13]], [17,
    ['stay', BLANK, 'Loose Plan', 'KEEP', 'no Category — stays off the chart', BLANK],
    ['others', 'Not in your list'],
    ['other', 'P-1210', 'Dock Checking', BLANK, 'not in your list — stays as it is', '6 lines (-$75.50)']]);
  // EACH FATE IN ITS COLOR — every part of every row: adds and moves emerald, stays and on the chart muted, waits amber, refused red.
  const colored = [...html.matchAll(/<span class="([^"]*)" data-clean-list-fate="(\w+)">(.*?)<\/span>/g)].map((m) => [m[2], m[1], wordsIn(m[3])]);
  const COLOR: Record<string, string> = { go: 'text-emerald-700', stay: 'text-text-muted', wait: 'text-amber-700', no: 'text-red-600' };
  assert.deepEqual(colored, [...plan.rows, ...plan.others].flatMap((row) => row.fate.map((part) => [part.tone, COLOR[part.tone], part.words])));
  assert.deepEqual({ ...FATE_CLASS }, COLOR);
  const colorOf = (words: string): string => (colored.find((c) => c[2] === words) ?? assert.fail(words))[1];
  assert.deepEqual(['adds Night Ferry as P-7310-40', '2 lines ($40.00) move to P-7310 Tide Suppers › Night Ferry at their own dates', 'added to the chart', 'retires', 'then it retires'].map(colorOf), Array(5).fill('text-emerald-700'));
  assert.deepEqual(['stays', 'on the chart', '0 plans', 'no Category — stays off the chart', 'not in your list — stays as it is', '1 of them falls in a closed month (Jan 2031) — it stays where it is'].map(colorOf), Array(6).fill('text-text-muted'));
  assert.deepEqual(['waiting on you', '1 waiting charge ($3.00) waits with it', '0 plans re-point to P-7310 Tide Suppers › Night Boats — ONELIST-03 moves them'].map(colorOf), Array(3).fill('text-amber-700'));
  assert.deepEqual(['goes to P-7340 Old Nets, retired — restore it first'].map(colorOf), ['text-red-600']);
  assert.deepEqual([...new Set(colored.map((c) => c[0]))].sort(), ['go', 'no', 'stay', 'wait'], 'the story holds every tone');

  // THE GO: there to press — this preview is of the text in the box and has calls to make.
  const goTag = tagWith(html, 'data-clean-list-go');
  assert.ok(!goTag.includes(' disabled=""') && goTag.includes(` title="${W.goTitle}"`), goTag);
  assert.equal(plan.calls, 11);
  // The text changed since: the preview is no longer this text's — the Go is off, and the panel says to preview again.
  const stale = view({ text: `${text}\n`, shown });
  assert.ok(tagWith(stale, 'data-clean-list-go').includes(' disabled=""') && tagWith(stale, 'data-clean-list-go').includes(` title="${W.previewFirst}"`));
  assert.equal(wordsIn(inside(stale, 'p', 'data-clean-list-stale')), 'The text changed — press Preview again.');
  assert.ok(!has(html, 'data-clean-list-stale'));
  // NOTHING TO DO: a preview with no call to make — the Go is off and says so.
  const idle = planOf(made(), P('Tide Suppers', '7310', 'KEEP'), P('Reef Tolls', '7330', 'YOUR CALL'));
  assert.equal(idle.calls, 0);
  const idleText = sheet(P('Tide Suppers', '7310', 'KEEP'), P('Reef Tolls', '7330', 'YOUR CALL'));
  const idleTag = tagWith(view({ text: idleText, shown: { text: idleText, plan: idle } }), 'data-clean-list-go');
  assert.ok(idleTag.includes(' disabled=""') && idleTag.includes(` title="${wordsIn(W.nothingToDo)}"`), idleTag);
  // The one rule of it, in every case.
  assert.deepEqual([goEnabled(shown, text, false), goEnabled(shown, text, true), goEnabled(shown, `${text} `, false), goEnabled(null, text, false), goEnabled({ text: idleText, plan: idle }, idleText, false), goEnabled({ text, plan: { ...plan, calls: 1 } }, text, false)],
    [true, false, false, false, false, true]);
  // WHILE IT RUNS: the box and both buttons off; what it is doing, said.
  const running = view({ text, shown, busy: true, progress: runningWords(COMMIT_WORDS, 25, 60) });
  assert.ok(tagWith(running, 'data-clean-list-box').includes(' disabled=""') && tagWith(running, 'data-clean-list-preview').includes(' disabled=""') && tagWith(running, 'data-clean-list-go').includes(' disabled=""'));
  assert.equal(wordsIn(inside(running, 'span', 'data-clean-list-progress')), runningWords(COMMIT_WORDS, 25, 60));
  assert.equal(inside(running, 'button', 'data-clean-list-preview'), '…');
  // AT THE END: the end line, every not-done row named, then the fresh preview.
  const NOT_DONE = ['Feb 8 2031 $10.00 to P-7310 Tide Suppers › Night Ferry — not committed: made-up refusal <one>', 'P-7350 Night Ferry — not retired: made-up refusal & two'];
  const ended = view({ text, shown, end: { line: doneWords({ added: 3, committed: 2, moved: 1, plansMoved: 1, retired: 2 }, 2), notDone: NOT_DONE } });
  assert.equal(wordsIn(inside(ended, 'div', 'data-clean-list-end')), `Done — 3 added, 2 committed, 1 moved, 1 plan moved, 2 retired; 2 not done${NOT_DONE.join('')}`);
  assert.deepEqual([...ended.matchAll(/<p class="text-\[11px\] text-red-600" data-clean-list-not-done="true">(.*?)<\/p>/g)].map((m) => wordsIn(m[1])), NOT_DONE);
  assert.ok(ended.indexOf('data-clean-list-end') < ended.indexOf('data-clean-list-plan'), 'the end line, then the fresh preview');

  // THE HANDLERS, CALLED: the box hands its text on; Preview and Go are the two handed in.
  const calls: string[] = [];
  const element = CleanListView(viewProps({ text, shown, onText: (value) => { calls.push(`text ${value}`); }, onPreview: () => { calls.push('preview'); }, onGo: () => { calls.push('go'); } }));
  const byAttr = (node: unknown, attr: string): Record<string, unknown>[] => {
    if (Array.isArray(node)) return node.flatMap((one) => byAttr(one, attr));
    if (!React.isValidElement(node)) return [];
    const props = node.props as Record<string, unknown>;
    return [...(attr in props ? [props] : []), ...byAttr(props.children, attr)];
  };
  const one = (attr: string): Record<string, unknown> => { const found = byAttr(element, attr); assert.equal(found.length, 1, attr); return found[0]; };
  (one('data-clean-list-box').onChange as (e: unknown) => void)({ target: { value: 'made-up typing' } });
  (one('data-clean-list-preview').onClick as () => void)();
  (one('data-clean-list-go').onClick as () => void)();
  assert.deepEqual(calls, ['text made-up typing', 'preview', 'go']);
});

test('C4 THE PAGE — A FAILED CALL IS SAID IN THE PANEL, NEVER AN EMPTY PREVIEW: the preview route\'s answer read (a refusal in its words, a 413\'s message, an answer that is not JSON, a 200 with no plan, a request that throws); the preview that stood is taken down with it', async () => {
  const { w, rows } = story();
  const text = sheet(...rows);
  const plan = planOf(w, ...rows);
  const sent: unknown[][] = [];
  const answering = (status: number, body: string): GoSend => async (method, route, sentBody) => { sent.push([method, route, sentBody]); return { status, text: async () => body }; };
  // 200 with its plan: the plan as the route answered it — and the one request it took.
  const good = await previewCleanList(answering(200, JSON.stringify({ plan })), text);
  assert.deepEqual(good, { ok: true, plan });
  assert.deepEqual(sent, [['POST', '/api/chart-of-accounts/clean-list/preview', { text }]]);
  assert.equal(PREVIEW_ROUTE, '/api/chart-of-accounts/clean-list/preview');
  assert.deepEqual(afterPreview(good, text), { shown: { text, plan }, error: null });
  // Every way it fails, in words.
  const failed = async (send: GoSend) => { const answer = await previewCleanList(send, text); assert.equal(answer.ok, false); return answer.ok ? assert.fail() : answer.words; };
  assert.equal(await failed(answering(400, JSON.stringify({ error: 'the header row has "Code" twice', field: 'text' }))), 'the header row has "Code" twice');
  assert.equal(await failed(answering(413, JSON.stringify({ error: 'Payload Too Large', message: tooLongWords(1_000_001) }))), 'the paste is 1,000,001 characters — a clean list holds at most 1,000,000');
  assert.equal(await failed(answering(401, JSON.stringify({ error: 'Unauthorized' }))), 'Unauthorized');
  assert.equal(await failed(answering(500, JSON.stringify({ ok: false, stage: 'COA clean list preview', error: 'internal_error', message: 'Failed to preview the clean list' }))), 'Failed to preview the clean list');
  assert.equal(await failed(answering(502, '<html>made-up gateway page</html>')), notJsonWords(PREVIEW_ROUTE, 502));
  assert.equal(await failed(answering(200, '')), notJsonWords(PREVIEW_ROUTE, 200));
  assert.equal(await failed(answering(403, JSON.stringify({}))), noReasonWords(PREVIEW_ROUTE, 403));
  assert.equal(await failed(answering(404, JSON.stringify({ error: '' }))), noReasonWords(PREVIEW_ROUTE, 404));
  // 200 that carries no plan — or one that is not a plan — is never shown as an empty one.
  for (const body of [{}, { plan: null }, { plan: {} }, { plan: { read: 'made-up', counts: [], rows: [] } }, { plan: { ...plan, calls: 'eleven' } }, { rows: [] }, null, []]) {
    assert.equal(await failed(answering(200, JSON.stringify(body))), `${PREVIEW_ROUTE} answered 200 without a plan`, JSON.stringify(body).slice(0, 40));
  }
  assert.equal(await failed(async () => { throw new Error('made-up: the connection dropped'); }), 'made-up: the connection dropped');
  assert.equal(await failed(async () => ({ status: 200, text: async () => { throw new Error('made-up: the body broke off'); } })), 'made-up: the body broke off');
  assert.deepEqual(previewAnswerFrom(409, JSON.stringify({ error: 'made-up error', message: 'made-up message' })), { ok: false, words: 'made-up message' });

  // SAID IN THE PANEL — and the preview that stood is taken down: the words in an alert, and no answer under them.
  const next = afterPreview({ ok: false, words: 'the header row has "Code" twice' }, text);
  assert.deepEqual(next, { shown: null, error: 'the header row has "Code" twice' });
  const html = view({ text, shown: next.shown, error: next.error });
  assert.equal(tagWith(html, 'data-clean-list-error'), '<div class="text-xs text-red-500" role="alert" data-clean-list-error="true">');
  assert.equal(wordsIn(inside(html, 'div', 'data-clean-list-error')), 'the header row has "Code" twice');
  for (const attr of ['data-clean-list-plan', 'data-clean-list-read', 'data-clean-list-counts', 'data-clean-list-row', 'data-clean-list-others']) assert.ok(!has(html, attr), attr);
  assert.doesNotMatch(html, /<table|Preview — nothing written\./);
  assert.ok(tagWith(html, 'data-clean-list-go').includes(' disabled=""'), 'and nothing to press Go on');
});

// ── C5 · THE GO ──────────────────────────────────────────────────────────────────────────────────────────────────

type Sent = [GoMethod, string, unknown];
type Reply = { status: number; body?: unknown; text?: string };
type Body = Record<string, unknown>;
/** The stand-in: the made-up world, every request it was sent in order, the words said while it ran, and anything it was asked that the books may not come to. */
interface Sim { w: Made; calls: Sent[]; progress: string[]; flaws: string[]; send: GoSend }
/** May answer in a route's place (or throw, as a lost connection does); undefined lets the route answer. `answer` is the route's own answer — to the body sent, or to another. */
type Hook = (method: GoMethod, route: string, body: Body, sim: Sim, answer: (other?: Body) => Reply) => Reply | undefined;
/** The made-up day an uncommit's reversal is dated. */
const TODAY = '2031-03-15';
const bare = (stored: string): string => stored.replace(/^[A-Z]-/, '');
const keysOf = (body: Body): string => Object.keys(body).sort().join(',');
const liveEntryOf = (w: Made, row: Made['bankRows'][number]) => w.entries.find((e) => e.source === 'plaid_txn' && e.sourceId === row.transactionId && !e.isReversal && e.reversedById === null);
const holdsLine = (w: Made, accountId: string): boolean => w.entries.some((e) => !e.isReversal && e.reversedById === null && e.lines.some((line) => line.accountId === accountId));
/** One bank row committed to an account, as the commit route leaves it: a new live bank-charge entry on the row's OWN day, of its own amount and direction; the row committed, its Sub-account the one sent. */
function commitRow(w: Made, row: Made['bankRows'][number], accountId: string, subAccount: string | null): string {
  const last = [...w.entries].filter((e) => e.source === 'plaid_txn' && e.sourceId === row.transactionId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? assert.fail(`no entry of ${row.id}`);
  w.n += 1;
  const id = `entry-${w.n}`;
  w.entries.push({ id, day: row.day, source: 'plaid_txn', sourceId: row.transactionId, isReversal: false, reversedById: null, createdAt: stamp(w.n), lines: last.lines.map((line) => ({ ...line, accountId: line.accountId === 'acct-bank' ? 'acct-bank' : accountId })) });
  row.status = 'committed';
  row.subAccount = subAccount;
  return id;
}
/**
 * THE ROUTES OF (l), STOOD IN: each reads and writes the made-up world as its route does and answers in that route's shape — the
 * preview with the real plan of the world as it stands. A body with a key its route does not take, a row in a closed month, a
 * retire of an account that still holds something, and any route or method not among them, are recorded as FLAWS.
 */
function simOf(w: Made, hook: Hook = () => undefined): Sim {
  const sim: Sim = { w, calls: [], progress: [], flaws: [], send: async () => assert.fail('not built') };
  const takes = (body: Body, keys: string, what: string): void => { if (keysOf(body) !== keys) sim.flaws.push(`${what} carried ${keysOf(body)} — it takes ${keys}`); };
  const answerTo = (method: GoMethod, route: string, body: Body): Reply => {
    if (method === 'POST' && route === PREVIEW_ROUTE) {
      takes(body, 'text', 'a preview');
      const read = readCleanList(body.text as string);
      return read.ok ? { status: 200, body: { plan: planCleanList(read, w as CleanWorld) } } : { status: read.status, body: { error: read.words, field: 'text' } };
    }
    if (method === 'POST' && route === SUBCATEGORIES_ROUTE) {
      takes(body, 'accountId,name', 'a subcategory add');
      const account = w.accounts.find((a) => a.id === body.accountId);
      if (account === undefined) return { status: 404, body: { error: 'Account not found' } };
      const under = w.subs.filter((s) => s.accountId === account.id);
      if (under.some((s) => s.name.toLowerCase() === String(body.name).toLowerCase())) return { status: 409, body: { error: `made-up: ${String(body.name)} is under it already`, field: 'name' } };
      const next = nextSubCode(under.map((s) => s.code)) ?? assert.fail('no code left');
      w.n += 1;
      w.subs.push({ id: `sub-added-${w.n}`, accountId: account.id, code: next, name: String(body.name), retired: false });
      return { status: 201, body: { success: true, subAccount: { id: `sub-added-${w.n}`, accountId: account.id, accountCode: account.code, code: next, name: body.name, is_archived: false } } };
    }
    if (method === 'POST' && route === ITEMS_ROUTE) {
      takes(body, 'name,subAccountId', 'an item add');
      const parent = w.subs.find((s) => s.id === body.subAccountId);
      if (parent === undefined) return { status: 404, body: { error: 'Sub-account not found' } };
      const under = w.items.filter((i) => i.subId === parent.id);
      if (under.some((i) => i.name.toLowerCase() === String(body.name).toLowerCase())) return { status: 409, body: { error: `made-up: ${String(body.name)} is under it already`, field: 'name' } };
      const next = nextSubCode(under.map((i) => i.code)) ?? assert.fail('no code left');
      w.n += 1;
      w.items.push({ id: `item-added-${w.n}`, subId: parent.id, code: next, name: String(body.name), retired: false });
      return { status: 201, body: { success: true, item: { id: `item-added-${w.n}`, subAccountId: parent.id, code: next, name: body.name, is_archived: false } } };
    }
    if (method === 'PATCH' && (route === SUBCATEGORIES_ROUTE || route === ITEMS_ROUTE)) {
      takes(body, 'archived,id', 'a retire below the account');
      const held = route === SUBCATEGORIES_ROUTE ? w.subs.find((s) => s.id === body.id) : w.items.find((i) => i.id === body.id);
      if (held === undefined || body.archived !== true) return { status: 404, body: { error: 'made-up: not found' } };
      held.retired = true;
      return { status: 200, body: route === SUBCATEGORIES_ROUTE ? { subAccount: { id: held.id, is_archived: true } } : { item: { id: held.id, is_archived: true } } };
    }
    if (method === 'POST' && route === COMMIT_ROUTE) {
      takes(body, 'accountCode,entityId,subAccount,transactionIds', 'a commit');
      const idsSent = body.transactionIds as string[];
      if (!Array.isArray(idsSent) || idsSent.length < 1 || idsSent.length > REVERSAL_SLICE || new Set(idsSent).size !== idsSent.length) { sim.flaws.push(`a commit carried ${Array.isArray(idsSent) ? idsSent.length : 'no'} rows`); return { status: 400, body: { error: 'made-up: transactionIds out of bound' } }; }
      const account = w.accounts.find((a) => a.bookId === body.entityId && bare(a.code) === body.accountCode);
      const sentRows = idsSent.map((id) => w.bankRows.find((r) => r.id === id));
      if (account === undefined || sentRows.some((r) => r === undefined)) return { status: 403, body: { error: 'made-up: not every row is yours' } };
      const closed = (r: Made['bankRows'][number]): boolean => w.closed.some((c) => c.bookId === body.entityId && c.year === r.period.year && c.month === r.period.month);
      if (sentRows.some((r) => r !== undefined && closed(r))) { sim.flaws.push('a commit carried a row in a closed month'); return { status: 409, body: { error: 'made-up: that month is closed' } }; }
      const results: Body[] = [];
      const errors: Body[] = [];
      for (const row of sentRows) {
        if (row === undefined) continue;
        if (liveEntryOf(w, row) !== undefined) errors.push({ txnId: row.id, error: 'made-up: already committed' });
        else results.push({ txnId: row.id, journalEntryId: commitRow(w, row, account.id, (body.subAccount as string | null) || null) });
      }
      return { status: results.length === 0 ? 409 : 200, body: { success: results.length > 0, committed: results.length, errorCount: errors.length, results, errors } };
    }
    if (method === 'POST' && route === UNCOMMIT_ROUTE) {
      takes(body, 'transactionIds', 'an uncommit');
      const results: Body[] = [];
      const errors: Body[] = [];
      for (const id of body.transactionIds as string[]) {
        const row = w.bankRows.find((r) => r.id === id);
        if (row === undefined) return { status: 403, body: { error: 'made-up: not every row is yours' } };
        if (liveEntryOf(w, row) === undefined) errors.push({ txnId: id, error: 'No committed journal entry found for this transaction' });
        else { takeOff(w, id, TODAY); results.push({ txnId: id }); }
      }
      return { status: 200, body: { results, errors } };
    }
    const accountId = /^\/api\/chart-of-accounts\/([^/]+)$/.exec(route)?.[1];
    if (method === 'PATCH' && accountId !== undefined) {
      const account = w.accounts.find((a) => a.id === decodeURIComponent(accountId));
      if (account === undefined) return { status: 404, body: { error: 'Account not found' } };
      const book = w.books.find((b) => b.id === account.bookId) ?? assert.fail();
      const names = (stored: string | null): boolean => stored !== null && bare(stored) === bare(account.code);
      if ('movePlansTo' in body) {
        takes(body, 'movePlansTo', 'a plans move');
        const target = w.accounts.find((a) => a.bookId === account.bookId && bare(a.code) === body.movePlansTo);
        if (target === undefined || target.retired) return { status: 400, body: { error: 'made-up: no such account to move them to', field: 'movePlansTo' } };
        const moved = { plans: book.plans.routines.filter((r) => names(r.coa_code)).length, lines: book.plans.lines.filter((l) => names(l.coa_code)).length };
        book.plans.routines = book.plans.routines.map((r) => (names(r.coa_code) ? { ...r, coa_code: target.code } : r));
        book.plans.lines = book.plans.lines.map((l) => (names(l.coa_code) ? { ...l, coa_code: target.code } : l));
        return { status: 200, body: { success: true, moved, words: 'made-up words' } };
      }
      takes(body, 'archived', 'a retire');
      if (body.archived !== true) return { status: 400, body: { error: 'made-up: archived must be true' } };
      if (book.plans.routines.some((r) => names(r.coa_code)) || book.plans.lines.some((l) => names(l.coa_code))) return { status: 409, body: { error: 'made-up: plans name it — move them first' } };
      if (holdsLine(w, account.id)) sim.flaws.push(`${account.name} was retired while it held a line`);
      account.retired = true;
      return { status: 200, body: { success: true, account: { id: account.id, code: account.code, is_archived: true } } };
    }
    sim.flaws.push(`${method} ${route} — no route of the Go's`);
    return { status: 404, body: { error: 'made-up: no such route' } };
  };
  sim.send = async (method, route, body) => {
    sim.calls.push([method, route, JSON.parse(JSON.stringify(body))]);
    const sent = body as Body;
    const reply = hook(method, route, sent, sim, (other) => answerTo(method, route, other ?? sent)) ?? answerTo(method, route, sent);
    const text = reply.text ?? JSON.stringify(reply.body);
    return { status: reply.status, text: async () => text };
  };
  return sim;
}
const goOf = (sim: Sim, text: string, keepGoing: () => boolean = () => true) => runCleanListGo({ text, send: sim.send, keepGoing, onProgress: (words) => { sim.progress.push(words); } });
/** A run's requests without its previews; and where its previews stood. */
const madeCalls = (sim: Sim): Sent[] => sim.calls.filter((call) => call[1] !== PREVIEW_ROUTE);
const previewsAt = (sim: Sim): number[] => sim.calls.flatMap((call, i) => (call[1] === PREVIEW_ROUTE ? [i] : []));
/** Every bank row a run sent, to either route. */
const rowsSent = (sim: Sim): string[] => sim.calls.flatMap((call) => ((call[2] as Body).transactionIds as string[] | undefined) ?? []);
const ROUTES_OF_L = (route: string): boolean => [PREVIEW_ROUTE, SUBCATEGORIES_ROUTE, ITEMS_ROUTE, COMMIT_ROUTE, UNCOMMIT_ROUTE].includes(route) || /^\/api\/chart-of-accounts\/acct-[a-z]+$/.test(route);
const ZERO = { added: 0, committed: 0, moved: 0, plansMoved: 0, retired: 0 };

test('C5 THE GO (RUN on a stand-in send) — THE PHASES IN ORDER, each from a FRESH preview of the same text: ADD the subcategories then the items, no code sent; COMMIT the waiting charges, grouped; MOVE — uncommit, then commit; PLANS; RETIRE what the fresh preview shows empty; then the fresh preview — and a second Go finds nothing left', async () => {
  const { w, rows, ids } = story();
  const text = sheet(...rows);
  const sim = simOf(w);
  const out = await goOf(sim, text);
  const PREVIEW: Sent = ['POST', PREVIEW_ROUTE, { text }];
  const dayBoats = w.subs.find((s) => s.name === 'Day Boats') ?? assert.fail('Day Boats was not added');
  assert.deepEqual(sim.calls, [
    PREVIEW,
    // ADD — the subcategories in the order the plan took their codes in, each with its account and its name and NOTHING else.
    ['POST', SUBCATEGORIES_ROUTE, { accountId: 'acct-suppers', name: 'Day Boats' }],
    ['POST', SUBCATEGORIES_ROUTE, { accountId: 'acct-suppers', name: 'Night Ferry' }],
    PREVIEW,
    // — then the items, under the subcategory the fresh preview shows on the chart.
    ['POST', ITEMS_ROUTE, { subAccountId: dayBoats.id, name: 'Oar Hire' }],
    PREVIEW,
    // COMMIT — grouped by book, account and Sub-account: the bank row's own when the row stays, the target's subcategory when the Goes to names one.
    ['POST', COMMIT_ROUTE, { transactionIds: [ids.back], accountCode: '7310', entityId: HOME, subAccount: 'Night Boats' }],
    ['POST', COMMIT_ROUTE, { transactionIds: [ids.lunchWaiting], accountCode: '7310', entityId: HOME, subAccount: 'Night Ferry' }],
    PREVIEW,
    // MOVE — every line that moves is uncommitted BEFORE it is committed to where it goes.
    ['POST', UNCOMMIT_ROUTE, { transactionIds: [ids.lunch1, ids.lunch2, ids.quayOpen] }],
    ['POST', COMMIT_ROUTE, { transactionIds: [ids.lunch1, ids.lunch2], accountCode: '7310', entityId: HOME, subAccount: 'Night Ferry' }],
    ['POST', COMMIT_ROUTE, { transactionIds: [ids.quayOpen], accountCode: '7310', entityId: HOME, subAccount: 'Pier Nine' }],
    PREVIEW,
    // PLANS — the account whose plans all go to one account.
    ['PATCH', '/api/chart-of-accounts/acct-lunches', { movePlansTo: '7310' }],
    PREVIEW,
    // RETIRE — Salt Lunches only now: the fresh preview shows it holding nothing.
    ['PATCH', '/api/chart-of-accounts/acct-lunches', { archived: true }],
    ['PATCH', '/api/chart-of-accounts/acct-ferry', { archived: true }],
    ['PATCH', SUBCATEGORIES_ROUTE, { id: 'sub-deck', archived: true }],
    PREVIEW,
  ]);
  assert.deepEqual(previewsAt(sim), [0, 3, 5, 8, 12, 14, 18], 'a fresh preview before every phase, and one at the end');
  assert.deepEqual(sim.flaws, []);
  assert.ok(sim.calls.every((call) => ROUTES_OF_L(call[1])), 'no route but the preview and those the page and Books already call');
  assert.deepEqual([accountRouteOf('acct-lunches'), accountRouteOf('made up/id')], ['/api/chart-of-accounts/acct-lunches', '/api/chart-of-accounts/made%20up%2Fid']);
  assert.deepEqual([SUBCATEGORIES_ROUTE, ITEMS_ROUTE], ['/api/chart-of-accounts/sub-accounts', '/api/chart-of-accounts/items']);

  // THE END: the line, nothing not done, and the fresh preview — the plan of the world as it now stands.
  assert.deepEqual([out.tally, out.notDone, out.stopped], [{ added: 3, committed: 2, moved: 3, plansMoved: 1, retired: 3 }, [], null]);
  assert.equal(out.line, 'Done — 3 added, 2 committed, 3 moved, 1 plan moved, 3 retired; 0 not done');
  assert.deepEqual(out.plan, planOf(w, ...rows));
  const after = out.plan ?? assert.fail();
  assert.equal(after.calls, 0, 'nothing is left to make');
  assert.deepEqual(after.rows.map((r) => [r.row, r.code, r.kind, fateOf(r), r.lines]), [
    [2, 'P-7310', 'stay', '[stay] stays', '6 lines ($72.00)'],
    [3, 'P-7320', 'merge', '[stay] holds nothing — already retired', BLANK],
    [4, 'P-7330', 'wait', '[wait] waiting on you · [wait] 1 waiting charge ($3.00) waits with it', BLANK],
    [5, 'P-7350', 'retire', '[stay] already retired', BLANK],
    [6, 'P-7360', 'refused', '[no] goes to P-7340 Old Nets, retired — restore it first', '1 line ($6.00)'],
    [7, 'P-7370', 'merge', `[stay] 1 line ($9.00) moves to ${HOME_SUPPERS} at its own date · [stay] 1 of them falls in a closed month (Jan 2031) — it stays where it is`, '1 line ($9.00)'],
    [8, 'P-7310-10', 'stay', '[stay] on the chart · [stay] 0 plans', BLANK],
    [9, 'P-7310-30', 'stay', '[stay] on the chart · [stay] 0 plans', BLANK],
    [10, 'P-7310-30-10', 'stay', '[stay] on the chart · [stay] 0 plans', BLANK],
    [11, 'P-7310-20', 'retire', '[stay] already retired', BLANK],
    [12, 'P-7310', 'wait', '[wait] 0 plans re-point to P-7310 Tide Suppers › Night Boats — ONELIST-03 moves them', BLANK],
    [13, BLANK, 'stay', '[stay] no Category — stays off the chart', BLANK],
  ]);
  // WHAT IT SAID WHILE IT RAN — the slices' own words for the rows, and its three typed once.
  assert.deepEqual(sim.progress, [
    runningWords(ADD_WORDS, 0, 2), runningWords(ADD_WORDS, 1, 2), runningWords(ADD_WORDS, 0, 1),
    runningWords(COMMIT_WORDS, 1, 2), runningWords(COMMIT_WORDS, 2, 2),
    runningWords(UNCOMMIT_WORDS, 3, 3), runningWords(COMMIT_WORDS, 2, 3), runningWords(COMMIT_WORDS, 3, 3),
    runningWords(PLANS_WORDS, 0, 1),
    runningWords(RETIRE_WORDS, 0, 3), runningWords(RETIRE_WORDS, 1, 3), runningWords(RETIRE_WORDS, 2, 3),
  ]);
  assert.deepEqual([ADD_WORDS, PLANS_WORDS, RETIRE_WORDS], [
    { running: 'Adding', done: 'Added', notDone: 'not added' }, { running: 'Moving plans', done: 'Moved plans', notDone: 'plans not moved' }, { running: 'Retiring', done: 'Retired', notDone: 'not retired' },
  ]);
  const go = code(GO);
  for (const typed of ['\'Adding\'', '\'Moving plans\'', '\'Retiring\'']) assert.equal(go.split(typed).length - 1, 1, `${typed} is typed once`);
  assert.doesNotMatch(go, /'Committing'|'Uncommitting'/, 'the slices\' words are the slices\' own');

  // THE BOOKS AFTER: what was added, with the codes the preview showed; every moved row on its OWN day; the plan; what retired.
  assert.deepEqual(w.subs.filter((s) => s.accountId === 'acct-suppers').map((s) => [s.code, s.name, s.retired]), [['10', 'Night Boats', false], ['20', 'Old Deck', true], ['30', 'Day Boats', false], ['40', 'Night Ferry', false]]);
  assert.deepEqual(w.items.filter((i) => i.subId === dayBoats.id).map((i) => [i.code, i.name]), [['10', 'Oar Hire']]);
  const standing = (id: string) => {
    const row = w.bankRows.find((r) => r.id === id) ?? assert.fail(id);
    const entry = liveEntryOf(w, row);
    return [row.status, row.subAccount, entry?.day ?? null, entry?.lines.find((line) => line.accountId !== 'acct-bank')?.accountId ?? null];
  };
  assert.deepEqual(standing(ids.back), ['committed', 'Night Boats', '2031-02-05', 'acct-suppers']);
  assert.deepEqual(standing(ids.lunchWaiting), ['committed', 'Night Ferry', '2031-02-21', 'acct-suppers']);
  assert.deepEqual(standing(ids.lunch1), ['committed', 'Night Ferry', '2031-02-08', 'acct-suppers']);
  assert.deepEqual(standing(ids.lunch2), ['committed', 'Night Ferry', '2031-02-20', 'acct-suppers']);
  assert.deepEqual(standing(ids.quayOpen), ['committed', 'Pier Nine', '2031-02-22', 'acct-suppers']);
  // NEVER SENT: the line in a closed month, the red row's line, the amber row's waiting charge — each as it stood.
  assert.deepEqual(standing(ids.quayShut), ['committed', null, '2031-01-20', 'acct-quay']);
  assert.deepEqual(standing(ids.kelp), ['committed', null, '2031-02-10', 'acct-kelp']);
  assert.deepEqual(standing(ids.tollWaiting), ['pending_review', null, null, null]);
  assert.deepEqual([ids.quayShut, ids.kelp, ids.tollWaiting].filter((id) => rowsSent(sim).includes(id)), []);
  assert.ok(madeCalls(sim).every((call) => !/acct-(kelp|tolls|quay|nets)$/.test(call[1])), 'no call for an account that is refused, waits, or still holds its closed month');
  assert.deepEqual(w.books[0].plans.routines.map((r) => [r.name, r.coa_code]), [['Lunch Club', '7310'], ['Supper Club', '7310']]);
  assert.deepEqual(w.accounts.filter((a) => a.retired).map((a) => a.id), ['acct-lunches', 'acct-nets', 'acct-ferry']);
  assert.ok(!holdsLine(w, 'acct-lunches') && holdsLine(w, 'acct-quay'));

  // PRESSING GO AGAIN does only what is left — here nothing: seven previews and not one call.
  const again = simOf(w);
  const second = await goOf(again, text);
  assert.deepEqual([madeCalls(again), previewsAt(again), second.tally, second.line, again.flaws], [[], [0, 1, 2, 3, 4, 5, 6], ZERO, 'Done — 0 added, 0 committed, 0 moved, 0 plans moved, 0 retired; 0 not done', []]);
  assert.deepEqual(second.plan, out.plan);
});

test('C5 THE GO — ADD: no code is sent, and the adds go in the order the plan took their codes in; an answered code that is not the plan\'s STOPS the Go, said, with nothing more sent; an add a route refuses is named and the run goes on; an item whose subcategory is not on the chart yet is named — and the next Go adds what is left', async () => {
  // A WRONG ANSWERED CODE — on a subcategory: the add is counted (it was made), the Go stops there.
  {
    const { w, rows } = story();
    const sim = simOf(w, (method, route) => (method === 'POST' && route === SUBCATEGORIES_ROUTE ? { status: 201, body: { success: true, subAccount: { id: 'sub-made-elsewhere', code: '90' } } } : undefined));
    const out = await goOf(sim, sheet(...rows));
    const REASON = 'P-7310-30 Day Boats was added with code 90 — the preview showed 30; nothing more was sent';
    assert.deepEqual([out.stopped, out.tally, out.notDone, out.plan], [REASON, { ...ZERO, added: 1 }, [], null]);
    assert.equal(out.line, `Stopped — ${REASON}. Before that: 1 added, 0 committed, 0 moved, 0 plans moved, 0 retired; 0 not done. Press Preview to see where it stands.`);
    assert.deepEqual(sim.calls.map((call) => call[1]), [PREVIEW_ROUTE, SUBCATEGORIES_ROUTE], 'nothing more was sent');
    assert.deepEqual([wrongCodeWords('P-7310-30 Day Boats', '30', '90'), stoppedWords(REASON, { ...ZERO, added: 1 }, 0)], [REASON, out.line]);
  }
  // — on an item.
  {
    const { w, rows } = story();
    const sim = simOf(w, (method, route, _body, _sim, answer) => {
      if (method !== 'POST' || route !== ITEMS_ROUTE) return undefined;
      const made_ = answer();
      return { status: 201, body: { success: true, item: { ...((made_.body as { item: Body }).item), code: '20' } } };
    });
    const out = await goOf(sim, sheet(...rows));
    assert.deepEqual([out.stopped, out.tally], ['P-7310-30-10 Oar Hire was added with code 20 — the preview showed 10; nothing more was sent', { ...ZERO, added: 3 }]);
    assert.deepEqual(sim.calls.map((call) => call[1]), [PREVIEW_ROUTE, SUBCATEGORIES_ROUTE, SUBCATEGORIES_ROUTE, PREVIEW_ROUTE, ITEMS_ROUTE]);
  }
  // An add answered done WITHOUT its code: nothing is taken for granted — it stops, said, and counts nothing.
  {
    const { w, rows } = story();
    const sim = simOf(w, (method, route) => (method === 'POST' && route === SUBCATEGORIES_ROUTE ? { status: 201, body: { success: true } } : undefined));
    const out = await goOf(sim, sheet(...rows));
    assert.deepEqual([out.stopped, out.tally, sim.calls.length], ['/api/chart-of-accounts/sub-accounts answered 201 for P-7310-30 Day Boats without its code', ZERO, 2]);
  }
  // REFUSED by its route: named with the route's words, and the run goes on — its item, whose subcategory is not on the chart yet, named too.
  {
    const w = made();
    const text = sheet(PS('Tide Suppers', '7310', 'Day Boats', 'KEEP'), PI('Tide Suppers', '7310', 'Day Boats', 'Oar Hire', 'KEEP'));
    const sim = simOf(w, (method, route) => (method === 'POST' && route === SUBCATEGORIES_ROUTE ? { status: 409, body: { error: 'made-up: not while the chart is being edited', field: 'name' } } : undefined));
    const out = await goOf(sim, text);
    assert.deepEqual(out.notDone, ['P-7310-10 Day Boats — not added: made-up: not while the chart is being edited', 'P-7310-10-10 Oar Hire — not added: its subcategory is not on the chart yet']);
    assert.deepEqual([out.stopped, out.line], [null, 'Done — 0 added, 0 committed, 0 moved, 0 plans moved, 0 retired; 2 not done']);
    assert.deepEqual(madeCalls(sim), [['POST', SUBCATEGORIES_ROUTE, { accountId: 'acct-suppers', name: 'Day Boats' }]], 'the item was never sent: it has no subcategory to go under');
    assert.equal(previewsAt(sim).length, 7, 'the run went on to its end');
    assert.equal(out.plan?.calls, 2, 'the fresh preview still lists both');
    assert.deepEqual([notDoneWords('P-7310-10 Day Boats', ADD_WORDS, 'made-up words'), NO_SUBCATEGORY_YET_WORDS], ['P-7310-10 Day Boats — not added: made-up words', 'its subcategory is not on the chart yet']);
    // PRESSING GO AGAIN adds what is left: the subcategory, then — from the fresh preview that shows it — its item.
    const again = simOf(w);
    const second = await goOf(again, text);
    const added = w.subs.find((s) => s.name === 'Day Boats') ?? assert.fail();
    assert.deepEqual(madeCalls(again), [['POST', SUBCATEGORIES_ROUTE, { accountId: 'acct-suppers', name: 'Day Boats' }], ['POST', ITEMS_ROUTE, { subAccountId: added.id, name: 'Oar Hire' }]]);
    assert.deepEqual([second.line, second.plan?.calls, again.flaws], ['Done — 2 added, 0 committed, 0 moved, 0 plans moved, 0 retired; 0 not done', 0, []]);
  }
  // THE ORDER: the order the plan took the codes in — past the tens, 90 and then 01 — so each is answered the code the preview showed.
  {
    const w = made();
    sub(w, 'sub-eighty', 'acct-suppers', '80', 'Eighty');
    const sim = simOf(w);
    const out = await goOf(sim, sheet(PS('Tide Suppers', '7310', 'First Added', 'KEEP'), PS('Tide Suppers', '7310', 'Second Added', 'KEEP')));
    assert.deepEqual(madeCalls(sim).map((call) => (call[2] as Body).name), ['First Added', 'Second Added']);
    assert.deepEqual([out.stopped, out.tally.added, w.subs.map((s) => [s.code, s.name])], [null, 2, [['80', 'Eighty'], ['90', 'First Added'], ['01', 'Second Added']]]);
  }
});

test('C5 THE GO — COMMIT and MOVE go THROUGH sendRowsInSlices: one request per slice of REVERSAL_SLICE rows, a group at a time — book, account and Sub-account — each awaited before the next, the count said across the groups; an uncommit before its recommit', async () => {
  const w = made();
  const plain: string[] = [];
  const boats: string[] = [];
  const moving: string[] = [];
  // One slice and five more that go back with no Sub-account; three that carry their own; one slice and two more that move.
  const SLICE = REVERSAL_SLICE;
  for (let n = 0; n < SLICE + 5; n += 1) plain.push(waiting(w, 'acct-suppers', '2031-02-03', 100 + n, '2031-03-01'));
  for (let n = 0; n < 3; n += 1) boats.push(waiting(w, 'acct-suppers', '2031-02-04', 200 + n, '2031-03-01', 'Night Boats'));
  for (let n = 0; n < SLICE + 2; n += 1) moving.push(charge(w, 'acct-lunches', '2031-02-05', 300 + n));
  const text = sheet(P('Tide Suppers', '7310', 'KEEP'), P('Salt Lunches', '7320', 'MERGE', '7310 Tide Suppers'));
  const sim = simOf(w);
  const out = await goOf(sim, text);
  const to = (ids: string[], subAccount: string | null): Sent => ['POST', COMMIT_ROUTE, { transactionIds: ids, accountCode: '7310', entityId: HOME, subAccount }];
  assert.deepEqual(madeCalls(sim), [
    // COMMIT — those that go back with no Sub-account: one slice, then the five more; then the three that carry their own.
    to(plain.slice(0, SLICE), null), to(plain.slice(SLICE), null), to(boats, 'Night Boats'),
    // MOVE — uncommitted, one slice then the two more — and only then committed where they go, one slice then the two more.
    ['POST', UNCOMMIT_ROUTE, { transactionIds: moving.slice(0, SLICE) }], ['POST', UNCOMMIT_ROUTE, { transactionIds: moving.slice(SLICE) }],
    to(moving.slice(0, SLICE), null), to(moving.slice(SLICE), null),
    ['PATCH', '/api/chart-of-accounts/acct-lunches', { archived: true }],
  ]);
  assert.ok(madeCalls(sim).every((call) => ((call[2] as Body).transactionIds as string[] | undefined ?? []).length <= SLICE), 'no request carries more than a slice');
  // The count is said across a phase's groups and slices: of all the rows asked, the rows answered so far.
  const all = plain.length + boats.length;
  assert.deepEqual(sim.progress, [
    runningWords(COMMIT_WORDS, SLICE, all), runningWords(COMMIT_WORDS, plain.length, all), runningWords(COMMIT_WORDS, all, all),
    runningWords(UNCOMMIT_WORDS, SLICE, moving.length), runningWords(UNCOMMIT_WORDS, moving.length, moving.length),
    runningWords(COMMIT_WORDS, SLICE, moving.length), runningWords(COMMIT_WORDS, moving.length, moving.length),
    runningWords(RETIRE_WORDS, 0, 1),
  ]);
  assert.deepEqual([out.tally, out.notDone, sim.flaws], [{ added: 0, committed: all, moved: moving.length, plansMoved: 0, retired: 1 }, [], []]);
  assert.equal(out.line, doneWords(out.tally, 0));
  // Every moved row stands on its own day under the account it went to; its reversal is dated the day it was taken off.
  for (const id of moving) {
    const row = w.bankRows.find((r) => r.id === id) ?? assert.fail(id);
    const mine = w.entries.filter((e) => e.sourceId === row.transactionId || e.id === w.entries.find((x) => x.sourceId === row.transactionId && x.reversedById !== null)?.reversedById);
    assert.deepEqual(mine.map((e) => [e.source, e.day, e.isReversal, e.reversedById !== null, e.lines.find((line) => line.accountId !== 'acct-bank')?.accountId]), [
      ['plaid_txn', '2031-02-05', false, true, 'acct-lunches'], ['reversal', TODAY, true, false, 'acct-lunches'], ['plaid_txn', '2031-02-05', false, false, 'acct-suppers'],
    ]);
  }
  // THROUGH sendRowsInSlices, and through nothing else: the Go's code sends in two places — one request of its own, and the post it hands the slices' sender — and the two Books routes are only ever handed to it.
  const go = code(GO);
  assert.equal(go.split('await sendRowsInSlices({').length - 1, 1);
  assert.equal(go.split('run.send(').length - 1, 2);
  assert.match(go, /post: \(to, body\) => run\.send\('POST', to, body\),/);
  assert.deepEqual([...go.matchAll(/(\w+)\((UNCOMMIT_ROUTE|COMMIT_ROUTE),/g)].map((m) => `${m[1]}(${m[2]}`), ['rows(COMMIT_ROUTE', 'rows(UNCOMMIT_ROUTE']);
  // THE ROUTES IT MAY NAME: the preview, the two below the account, the account's own — and the two it imports from the slices.
  assert.deepEqual([...go.matchAll(/['`](\/api\/[^'`]*)['`]/g)].map((m) => m[1]), ['/api/chart-of-accounts/clean-list/preview', '/api/chart-of-accounts/sub-accounts', '/api/chart-of-accounts/items', '/api/chart-of-accounts/${encodeURIComponent(id)}']);
});

test('C5 THE GO — A ROW A ROUTE ANSWERS AS NOT DONE is named with its words and the run GOES ON; what was not uncommitted is never committed; an account that still holds something is NOT retired; and pressing Go again does only what is left', async () => {
  const { w, rows, ids } = story();
  const text = sheet(...rows);
  const refusing: Hook = (method, route, body, _sim, answer) => {
    const sentIds = (body.transactionIds as string[] | undefined) ?? [];
    // The commit route answers one row as not done — 409, every row of that request having failed.
    if (route === COMMIT_ROUTE && sentIds.includes(ids.back)) return { status: 409, body: { success: false, committed: 0, errorCount: 1, results: [], errors: [{ txnId: ids.back, error: 'made-up: the bank still holds it as pending' }] } };
    // The uncommit route does two rows and answers the third as not done.
    if (route === UNCOMMIT_ROUTE) {
      const did = answer({ transactionIds: sentIds.filter((id) => id !== ids.lunch2) }).body as { results: Body[]; errors: Body[] };
      return { status: 200, body: { results: did.results, errors: [...did.errors, { txnId: ids.lunch2, error: 'made-up: its entry is locked' }] } };
    }
    if (method === 'PATCH' && 'movePlansTo' in body) return { status: 400, body: { error: 'made-up: the plans cannot move today', field: 'movePlansTo' } };
    if (method === 'PATCH' && route.endsWith('/acct-ferry')) return { status: 409, body: { error: 'made-up: Night Ferry is in use' } };
    return undefined;
  };
  const sim = simOf(w, refusing);
  const out = await goOf(sim, text);
  assert.deepEqual(out.notDone, [
    'Feb 5 2031 $7.00 to P-7310 Tide Suppers — not committed: made-up: the bank still holds it as pending',
    'Feb 20 2031 $30.00 to P-7310 Tide Suppers › Night Ferry — not uncommitted: made-up: its entry is locked',
    'P-7320 Salt Lunches — plans not moved: made-up: the plans cannot move today',
    'P-7350 Night Ferry — not retired: made-up: Night Ferry is in use',
  ]);
  assert.deepEqual([out.stopped, out.line], [null, 'Done — 3 added, 1 committed, 2 moved, 0 plans moved, 1 retired; 4 not done']);
  // THE RUN WENT ON after each of them — every later phase was asked.
  assert.deepEqual(madeCalls(sim).slice(3), [
    ['POST', COMMIT_ROUTE, { transactionIds: [ids.back], accountCode: '7310', entityId: HOME, subAccount: 'Night Boats' }],
    ['POST', COMMIT_ROUTE, { transactionIds: [ids.lunchWaiting], accountCode: '7310', entityId: HOME, subAccount: 'Night Ferry' }],
    ['POST', UNCOMMIT_ROUTE, { transactionIds: [ids.lunch1, ids.lunch2, ids.quayOpen] }],
    // Only what the uncommit DID is committed: the row it left is never sent on.
    ['POST', COMMIT_ROUTE, { transactionIds: [ids.lunch1], accountCode: '7310', entityId: HOME, subAccount: 'Night Ferry' }],
    ['POST', COMMIT_ROUTE, { transactionIds: [ids.quayOpen], accountCode: '7310', entityId: HOME, subAccount: 'Pier Nine' }],
    ['PATCH', '/api/chart-of-accounts/acct-lunches', { movePlansTo: '7310' }],
    // RETIRE: Salt Lunches still holds a line and a plan — the fresh preview does not show it empty, so it is not sent.
    ['PATCH', '/api/chart-of-accounts/acct-ferry', { archived: true }],
    ['PATCH', SUBCATEGORIES_ROUTE, { id: 'sub-deck', archived: true }],
  ]);
  assert.equal(previewsAt(sim).length, 7);
  assert.deepEqual(sim.flaws, []);
  assert.ok(!(w.accounts.find((a) => a.id === 'acct-lunches') ?? assert.fail()).retired && holdsLine(w, 'acct-lunches'));
  // The fresh preview at the end shows what is left.
  const left = out.plan ?? assert.fail();
  assert.equal(fateOf(rowAt(left, 2)), '[stay] stays · [go] 1 waiting charge ($7.00) commits back to it at its own date');
  assert.equal(fateOf(rowAt(left, 3)), `[go] 1 line ($30.00) moves to P-7310 Tide Suppers › Night Ferry at its own date · [go] 1 plan moves to ${HOME_SUPPERS} · [go] then it retires`);
  assert.equal(fateOf(rowAt(left, 5)), '[go] retires');
  assert.equal(left.calls, 4);

  // PRESSING GO AGAIN — no add, the one commit, the one move, the plans, and the two retires that are now there to make.
  const again = simOf(w);
  const second = await goOf(again, text);
  assert.deepEqual(madeCalls(again), [
    ['POST', COMMIT_ROUTE, { transactionIds: [ids.back], accountCode: '7310', entityId: HOME, subAccount: 'Night Boats' }],
    ['POST', UNCOMMIT_ROUTE, { transactionIds: [ids.lunch2] }],
    ['POST', COMMIT_ROUTE, { transactionIds: [ids.lunch2], accountCode: '7310', entityId: HOME, subAccount: 'Night Ferry' }],
    ['PATCH', '/api/chart-of-accounts/acct-lunches', { movePlansTo: '7310' }],
    ['PATCH', '/api/chart-of-accounts/acct-lunches', { archived: true }],
    ['PATCH', '/api/chart-of-accounts/acct-ferry', { archived: true }],
  ]);
  assert.deepEqual([second.line, second.notDone, second.plan?.calls, again.flaws], ['Done — 0 added, 1 committed, 1 moved, 1 plan moved, 2 retired; 0 not done', [], 0, []]);
});

test('C5 THE GO — WHAT ENDS THE RUN THERE, SAID: a 401, a 5xx, an answer that is not a row answer, and a request that throws — in whichever phase; nothing more is sent, the end line says what was done before it, and no preview is shown for one that no longer stands; a row uncommitted and not yet committed is named, and the next Go commits it', async () => {
  const text = (rows: string[][]): string => sheet(...rows);
  /** One run of the story with one request answered in the route's place; the run, and the stand-in. */
  const ending = async (at: (method: GoMethod, route: string, body: Body, sim: Sim) => boolean, reply: () => Reply) => {
    const { w, rows, ids } = story();
    let hit = -1;
    const sim = simOf(w, (method, route, body, s) => {
      if (hit !== -1 || !at(method, route, body, s)) return undefined;
      hit = s.calls.length - 1;
      return reply();
    });
    const out = await goOf(sim, text(rows));
    assert.notEqual(hit, -1, 'the request the case names was sent');
    assert.equal(sim.calls.length, hit + 1, 'nothing was sent after it');
    assert.equal(out.plan, null, 'no preview is shown for one that no longer stands');
    assert.equal(out.line, stoppedWords(out.stopped ?? assert.fail('it did not stop'), out.tally, out.notDone.length));
    assert.deepEqual(sim.flaws, []);
    return { out, sim, w, rows, ids };
  };
  const dropped = (): Reply => { throw new Error('made-up: the connection dropped'); };
  const isAdd = (method: GoMethod, route: string): boolean => method === 'POST' && route === SUBCATEGORIES_ROUTE;
  const isItem = (method: GoMethod, route: string): boolean => method === 'POST' && route === ITEMS_ROUTE;
  const isCommit = (_m: GoMethod, route: string): boolean => route === COMMIT_ROUTE;
  const isUncommit = (_m: GoMethod, route: string): boolean => route === UNCOMMIT_ROUTE;
  const isPlans = (method: GoMethod, _r: string, body: Body): boolean => method === 'PATCH' && 'movePlansTo' in body;
  const isRetire = (method: GoMethod, _r: string, body: Body): boolean => method === 'PATCH' && body.archived === true;

  // A 401 — signed out: the first request of the run, and the first of the slices' sender.
  const signedOut = await ending(isAdd, () => ({ status: 401, body: { error: 'Unauthorized' } }));
  assert.deepEqual([signedOut.out.stopped, signedOut.out.tally, signedOut.out.notDone], ['Unauthorized', ZERO, []]);
  assert.equal(signedOut.out.line, 'Stopped — Unauthorized. Before that: 0 added, 0 committed, 0 moved, 0 plans moved, 0 retired; 0 not done. Press Preview to see where it stands.');
  const signedOutLater = await ending(isUncommit, () => ({ status: 401, body: { error: 'Unauthorized' } }));
  assert.deepEqual([signedOutLater.out.stopped, signedOutLater.out.tally, signedOutLater.out.notDone], ['Unauthorized', { ...ZERO, added: 3, committed: 2 }, []]);
  // A 5xx — with its words, and with a page that is not JSON.
  const fell = await ending(isItem, () => ({ status: 500, body: { error: 'made-up: the server fell over' } }));
  assert.deepEqual([fell.out.stopped, fell.out.tally], ['made-up: the server fell over', { ...ZERO, added: 2 }]);
  const gateway = await ending(isCommit, () => ({ status: 502, text: '<html>made-up gateway page</html>' }));
  assert.deepEqual([gateway.out.stopped, gateway.out.tally], [notJsonWords(COMMIT_ROUTE, 502), { ...ZERO, added: 3 }]);
  const down = await ending(isRetire, () => ({ status: 503, body: { error: 'made-up: down for a minute' } }));
  assert.deepEqual([down.out.stopped, down.out.tally], ['made-up: down for a minute', { added: 3, committed: 2, moved: 3, plansMoved: 1, retired: 0 }]);
  const page = await ending(isPlans, () => ({ status: 200, text: 'made-up: not JSON at all' }));
  assert.equal(page.out.stopped, notJsonWords(accountRouteOf('acct-lunches'), 200));
  // AN ANSWER THAT IS NOT A ROW ANSWER: a refusal with no words; a whole request refused (a month closed since); an answer that names other rows than were sent; a done with no count.
  const wordless = await ending(isRetire, () => ({ status: 409, body: {} }));
  assert.equal(wordless.out.stopped, noReasonWords(accountRouteOf('acct-lunches'), 409));
  const shut = await ending(isCommit, () => ({ status: 409, body: { error: 'made-up: February closed a moment ago' } }));
  assert.deepEqual([shut.out.stopped, shut.out.tally.committed], ['made-up: February closed a moment ago', 0]);
  const others = await ending(isCommit, () => ({ status: 200, body: { success: true, results: [{ txnId: 'row-of-another' }], errors: [] } }));
  assert.equal(others.out.stopped, notAllAnsweredWords(COMMIT_ROUTE, 0, 1));
  const uncounted = await ending(isPlans, () => ({ status: 200, body: { success: true } }));
  assert.deepEqual([uncounted.out.stopped, uncounted.out.tally.plansMoved], ['/api/chart-of-accounts/acct-lunches answered 200 for P-7320 Salt Lunches without the plans it moved', 0]);
  // A REQUEST THAT THROWS — a lost connection — in a request of its own, and in the slices' sender.
  const lostPlans = await ending(isPlans, dropped);
  assert.equal(lostPlans.out.stopped, 'made-up: the connection dropped');
  const lostUncommit = await ending(isUncommit, dropped);
  assert.deepEqual([lostUncommit.out.stopped, lostUncommit.out.notDone, lostUncommit.out.tally.moved], ['made-up: the connection dropped', [], 0]);
  // A FRESH PREVIEW THAT CANNOT BE READ ends it too — no phase runs from the one before.
  let previews = 0;
  const blind = await ending((_m, route) => { if (route !== PREVIEW_ROUTE) return false; previews += 1; return previews === 4; }, () => ({ status: 500, body: { error: 'made-up: the preview broke' } }));
  assert.deepEqual([blind.out.stopped, blind.out.tally, madeCalls(blind.sim).some((call) => call[1] === UNCOMMIT_ROUTE)], ['made-up: the preview broke', { ...ZERO, added: 3, committed: 2 }, false]);

  // IT ENDS BETWEEN A ROW'S UNCOMMIT AND ITS COMMIT: every such row is named — it waits in Books.
  let commits = 0;
  const between = await ending((_m, route) => { if (route !== COMMIT_ROUTE) return false; commits += 1; return commits === 3; }, dropped);
  assert.deepEqual(between.out.notDone, [
    'Feb 8 2031 $10.00 to P-7310 Tide Suppers › Night Ferry — not committed: uncommitted — it waits in Books; Go again commits it',
    'Feb 20 2031 $30.00 to P-7310 Tide Suppers › Night Ferry — not committed: uncommitted — it waits in Books; Go again commits it',
    'Feb 22 2031 $8.00 to P-7310 Tide Suppers — not committed: uncommitted — it waits in Books; Go again commits it',
  ]);
  assert.deepEqual([between.out.stopped, between.out.tally], ['made-up: the connection dropped', { ...ZERO, added: 3, committed: 2 }]);
  assert.equal(between.out.line, 'Stopped — made-up: the connection dropped. Before that: 3 added, 2 committed, 0 moved, 0 plans moved, 0 retired; 3 not done. Press Preview to see where it stands.');
  assert.equal(LEFT_WAITING_WORDS, 'uncommitted — it waits in Books; Go again commits it');
  assert.deepEqual([between.ids.lunch1, between.ids.lunch2, between.ids.quayOpen].map((id) => (between.w.bankRows.find((r) => r.id === id) ?? assert.fail()).status), ['pending_review', 'pending_review', 'pending_review']);
  // — after the first group was committed: its rows moved, and only the row still waiting is named.
  commits = 0;
  const half = await ending((_m, route) => { if (route !== COMMIT_ROUTE) return false; commits += 1; return commits === 4; }, dropped);
  assert.deepEqual([half.out.notDone, half.out.tally.moved], [['Feb 22 2031 $8.00 to P-7310 Tide Suppers — not committed: uncommitted — it waits in Books; Go again commits it'], 2]);
  // THE NEXT GO commits them — as the waiting charges they now are, each to where its row goes — and does the rest.
  const again = simOf(between.w);
  const second = await goOf(again, text(between.rows));
  assert.deepEqual(madeCalls(again), [
    ['POST', COMMIT_ROUTE, { transactionIds: [between.ids.lunch1, between.ids.lunch2], accountCode: '7310', entityId: HOME, subAccount: 'Night Ferry' }],
    ['POST', COMMIT_ROUTE, { transactionIds: [between.ids.quayOpen], accountCode: '7310', entityId: HOME, subAccount: 'Pier Nine' }],
    ['PATCH', '/api/chart-of-accounts/acct-lunches', { movePlansTo: '7310' }],
    ['PATCH', '/api/chart-of-accounts/acct-lunches', { archived: true }],
    ['PATCH', '/api/chart-of-accounts/acct-ferry', { archived: true }],
    ['PATCH', SUBCATEGORIES_ROUTE, { id: 'sub-deck', archived: true }],
  ]);
  assert.deepEqual([second.line, second.plan?.calls, again.flaws], ['Done — 0 added, 3 committed, 0 moved, 1 plan moved, 3 retired; 0 not done', 0, []]);

  // THE SCREEN IS GONE (keepGoing): nothing is sent, and nothing is said — there is no one to say it to.
  const { w, rows } = story();
  const gone = simOf(w);
  assert.deepEqual([await goOf(gone, text(rows), () => false), gone.calls], [{ tally: ZERO, notDone: [], stopped: null, line: '', plan: null }, []]);
  const leaving = simOf(w);
  const left = await goOf(leaving, text(rows), () => leaving.calls.length < 9);
  assert.deepEqual([leaving.calls.length, left.stopped, left.line, left.plan, left.tally], [9, null, '', null, { ...ZERO, added: 3, committed: 2 }]);
});

test('C5 THE GO — EACH PHASE DOES ONLY WHAT ITS OWN FRESH PREVIEW STILL LISTS: books that change under the run are read again before every phase; plans move only whole; and a red row, an amber row and a row in a closed month carry no call, so none is ever sent', async () => {
  // THE BOOKS CHANGE WHILE ADD RUNS — in another tab a waiting charge is committed by hand, and a plan is put on the account the list retires.
  {
    const { w, rows, ids } = story();
    let changed = false;
    const sim = simOf(w, (method, route) => {
      if (changed || method !== 'POST' || route !== SUBCATEGORIES_ROUTE) return undefined;
      changed = true;
      commitRow(w, w.bankRows.find((r) => r.id === ids.back) ?? assert.fail(), 'acct-suppers', 'Night Boats');
      planOn(w, HOME, 'Late Ferry', '7350');
      return undefined;
    });
    const out = await goOf(sim, sheet(...rows));
    // COMMIT read the books again: the charge committed by hand is not sent. RETIRE read them again: Night Ferry holds a plan now, so it is not sent.
    assert.ok(!rowsSent(sim).includes(ids.back), 'a charge the fresh preview no longer lists is not sent');
    assert.ok(madeCalls(sim).every((call) => call[1] !== '/api/chart-of-accounts/acct-ferry'), 'an account the fresh preview no longer shows empty is not retired');
    assert.deepEqual([out.notDone, out.stopped, out.line, sim.flaws], [[], null, 'Done — 3 added, 1 committed, 3 moved, 1 plan moved, 2 retired; 0 not done', []]);
    assert.equal(fateOf(rowAt(out.plan ?? assert.fail(), 5)), '[no] holds 0 lines, 0 waiting charges and 1 plan — give it a Goes to');
  }
  // THE BOOKS CHANGE WHILE MOVE RUNS — a new charge lands on the account that merges: PLANS still moves its plans, RETIRE does not retire it.
  {
    const { w, rows } = story();
    let changed = false;
    const sim = simOf(w, (_method, route) => {
      if (changed || route !== UNCOMMIT_ROUTE) return undefined;
      changed = true;
      charge(w, 'acct-lunches', '2031-02-25', 1100);
      return undefined;
    });
    const out = await goOf(sim, sheet(...rows));
    assert.deepEqual(madeCalls(sim).filter((call) => call[1].endsWith('/acct-lunches')), [['PATCH', '/api/chart-of-accounts/acct-lunches', { movePlansTo: '7310' }]]);
    assert.deepEqual([out.line, sim.flaws], ['Done — 3 added, 2 committed, 3 moved, 1 plan moved, 2 retired; 0 not done', []]);
    assert.equal(fateOf(rowAt(out.plan ?? assert.fail(), 3)), '[go] 1 line ($11.00) moves to P-7310 Tide Suppers › Night Ferry at its own date · [go] then it retires');
  }
  // The Go's own code: before each phase the plan it works from is read again — six times, and once more at the end.
  const go = code(GO);
  const run = go.slice(go.indexOf('export async function runCleanListGo('));
  assert.equal(run.split('await fresh()').length - 1, 7);
  assert.deepEqual([...run.matchAll(/^\s+(let now|now|plan) = await fresh\(\);$/gm)].map((m) => m[1]), ['let now', 'now', 'now', 'now', 'now', 'now', 'plan']);

  // PLANS MOVE ONLY WHOLE. A split with plans on both sides: its lines and charges go, each side to its own account — its plans are not sent, and it is not retired.
  const build = (): { w: Made; ids: Record<string, string> } => {
    const w = made();
    const ids: Record<string, string> = {};
    ids.l1 = charge(w, 'acct-lunches', '2031-02-08', 1000);
    ids.l2 = charge(w, 'acct-lunches', D, 2000);
    ids.l3 = charge(w, 'acct-lunches', '2031-02-20', 3000);
    ids.c1 = waiting(w, 'acct-lunches', '2031-02-01', 400, '2031-03-01');
    ids.c2 = waiting(w, 'acct-lunches', D, 500, '2031-03-01');
    return { w, ids };
  };
  {
    const { w, ids } = build();
    planOn(w, HOME, 'Kelp Club', '7320', '2031-01-05', '2031-02-08');
    planOn(w, HOME, 'Reef Walk', '7320', D);
    const sim = simOf(w);
    const out = await goOf(sim, sheet(P('Salt Lunches', '7320', 'MERGE', '7310 Tide Suppers before Feb 9 2031 · 7350 Night Ferry from Feb 9 2031')));
    const to = (sent: string[], accountCode: string): Sent => ['POST', COMMIT_ROUTE, { transactionIds: sent, accountCode, entityId: HOME, subAccount: null }];
    assert.deepEqual(madeCalls(sim), [
      to([ids.c1], '7310'), to([ids.c2], '7350'),
      ['POST', UNCOMMIT_ROUTE, { transactionIds: [ids.l1, ids.l2, ids.l3] }],
      to([ids.l1], '7310'), to([ids.l2, ids.l3], '7350'),
    ]);
    assert.deepEqual([out.line, sim.flaws], ['Done — 0 added, 2 committed, 3 moved, 0 plans moved, 0 retired; 0 not done', []]);
    assert.deepEqual(w.books[0].plans.routines.map((r) => r.coa_code), ['7320', '7320'], 'not one plan moved');
    assert.equal(fateOf(rowAt(out.plan ?? assert.fail(), 2)), '[stay] before Feb 9 2031: no line and no waiting charge · [stay] from Feb 9 2031: no line and no waiting charge · [wait] 2 plans would move — plans move only whole, all of an account\'s to one account, so they wait on you');
  }
  // Every plan on the one side that moves: they move whole — one request, counted as the route answers it.
  {
    const { w } = build();
    planOn(w, HOME, 'Reef Walk', '7320', D);
    planOn(w, HOME, 'Late Tide', 'P-7320', '2031-03-01', '2031-04-01');
    const sim = simOf(w);
    const out = await goOf(sim, sheet(P('Salt Lunches', '7320', 'KEEP', '7320 Salt Lunches before Feb 9 2031 · 7350 Night Ferry from Feb 9 2031')));
    assert.deepEqual(madeCalls(sim).filter((call) => call[0] === 'PATCH'), [['PATCH', '/api/chart-of-accounts/acct-lunches', { movePlansTo: '7350' }]]);
    assert.deepEqual([out.tally, out.line], [{ added: 0, committed: 2, moved: 2, plansMoved: 2, retired: 0 }, 'Done — 0 added, 2 committed, 2 moved, 2 plans moved, 0 retired; 0 not done']);
    assert.deepEqual(w.books[0].plans.routines.map((r) => r.coa_code), ['7350', '7350']);
    assert.deepEqual([sim.flaws, (w.accounts.find((a) => a.id === 'acct-lunches') ?? assert.fail()).retired], [[], false]);
  }

  // NEVER SENT — a world of rows that are each red, amber or in a closed month: seven previews and not one call.
  {
    const w = made();
    w.closed.push({ bookId: HOME, year: 2031, month: 1 });
    const shut = charge(w, 'acct-lunches', '2031-01-12', 500);
    const shutWaiting = waiting(w, 'acct-suppers', '2031-01-15', 600, '2031-03-01');
    const red = charge(w, 'acct-kelp', '2031-02-10', 700);
    other(w, 'reclass', 'acct-ferry', D, 800);
    const amber = waiting(w, 'acct-tolls', '2031-02-06', 300, '2031-03-01');
    planOn(w, HOME, 'Toll Pass', '7330');
    const text = sheet(
      P('Tide Suppers', '7310', 'KEEP'),                          // its waiting charge is in a closed month
      P('Salt Lunches', '7320', 'MERGE', '7310 Tide Suppers'),    // its one line is in a closed month
      P('Kelp Beds', '7360', 'MERGE', '7340 Old Nets'),           // red: its target is retired
      P('Night Ferry', '7350', 'MERGE', '7310 Tide Suppers'),     // red: its line is a reclass entry's
      P('Reef Tolls', '7330', 'YOUR CALL'),                       // amber
      PS('Tide Suppers', '7310', 'Shore Boats', 'MERGE', 'Day Boats'), // amber: ONELIST-03's
    );
    const plan = planOf(w, ...text.split('\n').slice(1).map((line) => line.split('\t')));
    assert.deepEqual(plan.rows.map((r) => [r.kind, r.fate.map((part) => part.tone).join(' ')]), [['stay', 'stay stay stay'], ['merge', 'stay stay'], ['refused', 'no'], ['refused', 'no'], ['wait', 'wait wait'], ['wait', 'wait']]);
    assert.equal(fateOf(rowAt(plan, 5)), '[no] 1 of its 1 line is a reclass entry of Feb 9 2031, not a bank charge — undo it first');
    assert.deepEqual([plan.calls, plan.rows.map((r) => r.calls)], [0, plan.rows.map(() => NO_CALLS)]);
    const sim = simOf(w);
    const out = await goOf(sim, text);
    assert.deepEqual([madeCalls(sim), previewsAt(sim).length, out.line, sim.flaws], [[], 7, 'Done — 0 added, 0 committed, 0 moved, 0 plans moved, 0 retired; 0 not done', []]);
    assert.deepEqual([shut, shutWaiting, red, amber].filter((id) => rowsSent(sim).includes(id)), []);
    // And the Go is not there to press on such a preview at all.
    assert.equal(goEnabled({ text, plan }, text, false), false);
  }
});
