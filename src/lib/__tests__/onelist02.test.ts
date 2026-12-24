/**
 * ONELIST-02 (Alex, 2026-12-22): THE CLEAN LIST GOES IN — PREVIEW SHOWS EVERY MOVE, GO MAKES THEM. One pasted sheet says, of every
 * account, subcategory and item, whether it stays, retires or waits. The reader (cleanList.ts readCleanList) reads the text; the plan
 * (planCleanList) places each row in the caller's books and gives it its fate in words and the calls the Go will make; one new route
 * answers the plan and writes nothing; the Chart of accounts page shows it under the sets' panel; the Go (cleanListGo.ts
 * runCleanListGo) makes the calls through the routes the app already has, each phase from a fresh preview.
 *   C1 THE READER · C2 THE PLAN · C3 THE ROUTE · C4 THE PAGE · C5 THE GO
 * The reader and the plan run pure; the route RUNS on a stand-in prisma (its code transpiled, every import handed in — this step's
 * rules as they are); the panel is RENDERED (renderToStaticMarkup) and its handlers CALLED; the Go runs on a stand-in send that keeps
 * a made-up world and answers each route as that route answers. Every file is read through the one reader (src/lib/sourceText.ts).
 * It pins this step's own files alone (PINS-01). No database, no browser, no network, no clock. Every book, account, subcategory,
 * item, plan, bank row, entry, amount, user and id here is made up.
 * ONELIST-02c (Alex, 2026-12-24): asked, in place, of what stands now — the list cleans the chart only. The Go runs two phases, ADD
 * and RETIRE; a Goes to is a column the list passes over, and the made-up sheet keeps it; MERGE reads as RETIRE. Five tests held
 * nothing but what went: each is removed, one dated line where it stood. The made-up world holds no closed month and no day.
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
  CLEAN_LIST_MAX_CHARS, CLEAN_LIST_TEXT_WORDS, planCleanList, readCleanList, tooLongWords,
  type CleanListPlan, type CleanPlanRow, type CleanWorld, type WorldAccount, type WorldBankRow, type WorldBook, type WorldEntry,
  type WorldItem, type WorldSub,
} from '../coa/cleanList';
import {
  ADD_WORDS, CLEAN_LIST_HEADS, CLEAN_LIST_PANEL_WORDS, FATE_CLASS, ITEMS_ROUTE, NO_SUBCATEGORY_YET_WORDS, PREVIEW_ROUTE,
  RETIRE_WORDS, SUBCATEGORIES_ROUTE, accountRouteOf, afterPreview, doneWords, goEnabled, notDoneWords, previewAnswerFrom, previewCleanList, runCleanListGo, stoppedWords,
  wrongCodeWords, type CleanListShown, type GoMethod, type GoSend,
} from '../coa/cleanListGo';
import * as chartItemBinding from '../coa/prismaChartItemDb';
import { plansOfAccount, type BookPlans, type UseLine, type UsePlan } from '../coa/chartItems';
import { SUB_CODES_USED_UP_WORDS as USED_UP, nextSubCode } from '../coa/subAccounts';
import * as stopRecord from '../operations/stopRecord';
import { NOTHING_PASTED_WORDS, NO_ROW_WORDS, UNCLOSED_QUOTE_WORDS } from '../operations/pasteRows';
import { noReasonWords, notJsonWords, runningWords } from '../books/rowsInSlices';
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
/** A mutable world: the plan reads it, and C5's stand-in routes write its chart. */
interface Made {
  books: (Omit<WorldBook, 'plans'> & { plans: { entityType: string; routines: UsePlan[]; lines: UseLine[]; vendors: never[] } })[];
  accounts: (Omit<WorldAccount, 'retired'> & { retired: boolean })[];
  subs: (Omit<WorldSub, 'retired'> & { retired: boolean })[];
  items: (Omit<WorldItem, 'retired'> & { retired: boolean })[];
  entries: (Omit<WorldEntry, 'reversedById'> & { reversedById: string | null })[];
  bankRows: (Omit<WorldBankRow, 'status' | 'bank'> & { status: string; bank: WorldBankRow['bank'] })[];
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
    subs: [], items: [], entries: [], bankRows: [], n: 0,
  };
}
const stamp = (n: number): string => new Date(Date.UTC(2031, 0, 1, 0, 0, n)).toISOString();
/** A bank charge committed to an account: its bank row, and its live entry — the account debited, the bank's own credited (money left); `cents` below zero is money that came back, the two sides swapped. The bank's id for its row back. */
function charge(w: Made, on: string, cents: number): string {
  w.n += 1;
  const id = `txn-${w.n}`;
  const amount = BigInt(Math.abs(cents));
  w.bankRows.push({ transactionId: id, status: 'committed', bank: DOCK });
  w.entries.push({
    id: `entry-${w.n}`, source: 'plaid_txn', sourceId: id, isReversal: false, reversedById: null, createdAt: stamp(w.n),
    lines: cents >= 0 ? [{ accountId: on, type: 'D', cents: amount }, { accountId: 'acct-bank', type: 'C', cents: amount }] : [{ accountId: 'acct-bank', type: 'D', cents: amount }, { accountId: on, type: 'C', cents: amount }],
  });
  return id;
}
const bankRowOf = (w: Made, id: string): Made['bankRows'][number] => w.bankRows.find((r) => r.transactionId === id) ?? assert.fail(`no bank row ${id}`);
/** The live bank-charge entry of a bank row taken off, as an uncommit leaves it: the entry reversed, its reversal made, the row waiting. */
function takeOff(w: Made, id: string): void {
  const entry = w.entries.find((e) => e.source === 'plaid_txn' && e.sourceId === id && !e.isReversal && e.reversedById === null) ?? assert.fail(`no live entry of ${id}`);
  w.n += 1;
  const reversal = `entry-${w.n}-reversal`;
  entry.reversedById = reversal;
  w.entries.push({
    id: reversal, source: 'reversal', sourceId: null, isReversal: true, reversedById: null, createdAt: stamp(w.n),
    lines: entry.lines.map((line) => ({ accountId: line.accountId, type: line.type === 'D' ? 'C' : 'D', cents: line.cents })),
  });
  bankRowOf(w, id).status = 'pending_review';
}
/** A waiting charge: committed to an account, then taken off. */
function waiting(w: Made, on: string, cents: number): string {
  const id = charge(w, on, cents);
  takeOff(w, id);
  return id;
}
/** An entry that is not a bank charge's — its source as stored — with a line on an account and its other side on the bank's own. */
function other(w: Made, source: string, on: string, cents: number): void {
  w.n += 1;
  w.entries.push({ id: `entry-${w.n}`, source, sourceId: null, isReversal: false, reversedById: null, createdAt: stamp(w.n), lines: [{ accountId: on, type: 'D', cents: BigInt(cents) }, { accountId: 'acct-bank', type: 'C', cents: BigInt(cents) }] });
}
/** A plan of a book on a code. */
function planOn(w: Made, bookId: string, name: string, coa: string | null): string {
  const book = w.books.find((b) => b.id === bookId) ?? assert.fail(bookId);
  const id = `plan-${book.plans.routines.length + 1}-${bookId}`;
  book.plans.routines.push({ id, name, coa_code: coa });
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
/** A sheet as it is copied: the header row, then the rows — Entity, Category, Subcategory, Item / Service, Code, Decision, and a Goes to, a column the list passes over. */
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
const NO_CALLS = { adds: [], retire: null };
/** The one row of a plan numbered as the sheet numbers it. */
const rowAt = (plan: CleanListPlan, n: number): CleanPlanRow => plan.rows.find((row) => row.row === n) ?? assert.fail(`no row ${n}`);

// ── C1 · THE READER ──────────────────────────────────────────────────────────────────────────────────────────────

test('C1 THE READER — the header: each of the six heads once, else refused naming what is missing or twice, other heads passed over — a Goes to among them; nothing pasted, an unclosed quote and a header with no row in their words; the cap refused BEFORE anything is split', () => {
  const refused = (text: string) => { const read = readCleanList(text); assert.equal(read.ok, false, text.slice(0, 60)); return read.ok ? assert.fail('read') : read; };
  // Missing: named, in the heads' own order.
  assert.deepEqual(refused(['Entity', 'Category', 'Subcategory', 'Item / Service'].join('\t') + '\nPersonal\tTide Suppers\t\t'),
    { ok: false, status: 400, words: 'the first row must be the list\'s header row — it has no "Code", "Decision"' });
  // The six alone are a whole header.
  const six = readCleanList(['Entity', 'Category', 'Subcategory', 'Item / Service', 'Code', 'Decision'].join('\t') + '\nPersonal\tTide Suppers\t\t\t7310\tKEEP');
  assert.ok(six.ok && six.rows.length === 1 && six.rows[0].refusal === null, 'a list of the six heads and no other is read');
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
    // A book word is read whatever its case; the list passes its Goes to over, whatever that holds.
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

// ONELIST-02c (2026-12-24): C1 THE READER — Goes to, one grammar, removed: it held nothing but what a Goes to could say, and the list passes that column over now.

// ── C2 · THE PLAN ────────────────────────────────────────────────────────────────────────────────────────────────

const HOME_FERRY = 'P-7350 Night Ferry';

test('C2 THE PLAN — a category row that stays: KEEP "stays" and nothing more, whatever it holds, retired or not; YOUR CALL "waiting on you" and nothing more; its live lines counted with their dollars, debits less credits', () => {
  const w = made();
  charge(w, 'acct-suppers', 1250);
  waiting(w, 'acct-suppers', 700);
  waiting(w, 'acct-suppers', 300);
  planOn(w, HOME, 'Supper Club', '7310');
  // Money that came back: the account credited — its dollars are debits less credits.
  charge(w, 'acct-lunches', 4000);
  charge(w, 'acct-lunches', -500);
  charge(w, 'acct-tolls', 200);
  waiting(w, 'acct-tolls', 700);
  planOn(w, HOME, 'Toll Pass', '7330');
  // Retired already, and it still holds a line, a waiting charge and a plan.
  charge(w, 'acct-nets', 900);
  waiting(w, 'acct-nets', 100);
  planOn(w, HOME, 'Net Mending', '7340');
  const plan = planOf(w, P('Tide Suppers', '7310', 'KEEP'), P('Salt Lunches', '7320', 'KEEP'), P('Reef Tolls', '7330', 'YOUR CALL', '7310 Tide Suppers'), P('Night Ferry', '7350', 'YOUR CALL'), P('Old Nets', '7340', 'KEEP'));
  assert.deepEqual([rowAt(plan, 2).code, rowAt(plan, 2).path, rowAt(plan, 2).decision], ['P-7310', 'Tide Suppers', 'KEEP']);
  assert.deepEqual(plan.rows.map((r) => [r.row, r.kind, fateOf(r), r.lines, r.calls]), [
    [2, 'stay', '[stay] stays', '1 line ($12.50)', NO_CALLS],
    [3, 'stay', '[stay] stays', '2 lines ($35.00)', NO_CALLS],
    [4, 'wait', '[wait] waiting on you', '1 line ($2.00)', NO_CALLS],
    [5, 'wait', '[wait] waiting on you', BLANK, NO_CALLS],
    [6, 'stay', '[stay] stays', '1 line ($9.00)', NO_CALLS],
  ]);
  assert.equal(plan.calls, 0);
});

test('C2 THE PLAN — a WAITING CHARGE is a bank row waiting in Books whose LATEST bank-charge entry was reversed, and it is that entry\'s account\'s — never an earlier entry\'s, never a row that is not waiting, never one with a live entry; a LIVE LINE is not a reversal\'s and not a reversed entry\'s — each asked through what a RETIRE row says it holds', () => {
  const w = made();
  // Committed to Tide Suppers, taken off, committed to Salt Lunches, taken off: it is Salt Lunches' — its latest entry's.
  const moved = charge(w, 'acct-suppers', 700);
  takeOff(w, moved);
  w.n += 1;
  w.entries.push({ id: 'entry-latest', source: 'plaid_txn', sourceId: moved, isReversal: false, reversedById: null, createdAt: stamp(w.n), lines: [{ accountId: 'acct-lunches', type: 'D', cents: BigInt(700) }, { accountId: 'acct-bank', type: 'C', cents: BigInt(700) }] });
  bankRowOf(w, moved).status = 'committed';
  takeOff(w, moved);
  // A row whose entry was reversed but which is not waiting; a waiting row never committed; a waiting row whose entry is live.
  bankRowOf(w, waiting(w, 'acct-tolls', 300)).status = 'committed';
  w.n += 1;
  w.bankRows.push({ transactionId: `txn-${w.n}`, status: 'pending_review', bank: DOCK });
  bankRowOf(w, charge(w, 'acct-ferry', 900)).status = 'pending_review';
  // And a waiting row whose later entry was reversed while an earlier one is live.
  const both = charge(w, 'acct-kelp', 400);
  w.n += 1;
  w.entries.push({ id: 'entry-later', source: 'plaid_txn', sourceId: both, isReversal: false, reversedById: 'entry-later-reversal', createdAt: stamp(w.n), lines: [{ accountId: 'acct-kelp', type: 'D', cents: BigInt(400) }, { accountId: 'acct-bank', type: 'C', cents: BigInt(400) }] });
  bankRowOf(w, both).status = 'pending_review';
  const plan = planOf(w, P('Tide Suppers', '7310', 'RETIRE'), P('Salt Lunches', '7320', 'RETIRE'), P('Reef Tolls', '7330', 'RETIRE'), P('Night Ferry', '7350', 'RETIRE'), P('Kelp Beds', '7360', 'RETIRE'));
  assert.deepEqual(plan.rows.map((r) => [r.row, r.kind, fateOf(r), r.lines]), [
    // The earlier entry's account holds neither the charge nor a line of it.
    [2, 'retire', '[go] retires', BLANK],
    [3, 'wait', '[wait] holds 1 waiting charge — it retires once it holds none', BLANK],
    [4, 'retire', '[go] retires', BLANK],
    // An entry of its is live: a line, and no waiting charge beside it.
    [5, 'wait', '[wait] holds 1 line — it retires once it holds none', '1 line ($9.00)'],
    [6, 'wait', '[wait] holds 1 line — it retires once it holds none', '1 line ($4.00)'],
  ]);
  // The bank's own account holds the other side of every live line.
  assert.deepEqual(plan.others.filter((o) => o.code === 'P-1210').map((o) => [o.path, o.lines, fateOf(o)]), [['Dock Checking', '2 lines (-$13.00)', '[stay] not in your list — stays as it is']]);

  // A waiting charge whose entry has no one line off the bank's own account is placed on no account — and said.
  const odd = made();
  bankRowOf(odd, waiting(odd, 'acct-suppers', 700)).bank = { name: 'Unmapped Card', accountCode: null, entityType: 'personal' };
  const said = planOf(odd, P('Tide Suppers', '7310', 'RETIRE'));
  assert.equal(fateOf(rowAt(said, 2)), '[go] retires');
  assert.equal(said.counts[said.counts.length - 1], '1 waiting charge not placed — its entry has no one line off the bank\'s own account');
});

test('C2 THE PLAN — RETIRE, and MERGE, which reads as it: an account that holds nothing retires, its one call; one retired already is said so; one that holds a live line, a waiting charge or a plan waits, amber, with no call, and says what it holds; and which plans an account holds', () => {
  const w = made();
  charge(w, 'acct-tolls', 1250);
  charge(w, 'acct-tolls', 4000);
  waiting(w, 'acct-tolls', 700);
  const toll = planOn(w, HOME, 'Toll Pass', 'P-7330');
  planOn(w, HOME, 'Supper Club', '7310');
  planOn(w, SHOP, 'Cloth Run', '7330');
  const plan = planOf(w,
    P('Reef Tolls', '7330', 'MERGE', '7310 Tide Suppers'),    // 2
    P('Tide Suppers', '7310', 'KEEP'),                         // 3
    P('Night Ferry', '7350', 'MERGE', 'P-7310 Tide Suppers'),  // 4 — holds nothing
    P('Old Nets', '7340', 'RETIRE', '7310 Tide Suppers'),      // 5 — holds nothing, already retired
    P('Kelp Beds', '7360', 'RETIRE'),                          // 6 — holds nothing
    P('Salt Lunches', '7320', 'MERGE'),                        // 7 — holds nothing either
  );
  assert.deepEqual([rowAt(plan, 2).kind, rowAt(plan, 2).decision, rowAt(plan, 2).lines, rowAt(plan, 2).calls], ['wait', 'MERGE', '2 lines ($52.50)', NO_CALLS]);
  assert.equal(fateOf(rowAt(plan, 2)), '[wait] holds 2 lines, 1 waiting charge and 1 plan — it retires once it holds none');
  assert.deepEqual(plansOfAccount(w.books[0].plans, '7330').plans.map((p) => p.id), [toll], 'the other book\'s plan on the same digits is not this account\'s');
  assert.deepEqual([rowAt(plan, 4).kind, fateOf(rowAt(plan, 4)), rowAt(plan, 4).calls], ['retire', '[go] retires', { ...NO_CALLS, retire: { level: 'category', id: 'acct-ferry', words: HOME_FERRY } }]);
  assert.deepEqual([rowAt(plan, 5).kind, fateOf(rowAt(plan, 5)), rowAt(plan, 5).calls], ['retire', '[stay] already retired', NO_CALLS]);
  assert.deepEqual([rowAt(plan, 6).kind, fateOf(rowAt(plan, 6)), rowAt(plan, 6).calls], ['retire', '[go] retires', { ...NO_CALLS, retire: { level: 'category', id: 'acct-kelp', words: 'P-7360 Kelp Beds' } }]);
  assert.deepEqual([rowAt(plan, 7).kind, fateOf(rowAt(plan, 7)), rowAt(plan, 7).calls], ['retire', '[go] retires', { ...NO_CALLS, retire: { level: 'category', id: 'acct-lunches', words: 'P-7320 Salt Lunches' } }]);

  // HOLDING SOMETHING — a line, whatever made its entry; a waiting charge; a plan; each enough, and only what is there is said.
  const holds = (build: (m: Made) => void): string => {
    const [retire, merge] = ['RETIRE', 'MERGE'].map((decision) => {
      const m = made();
      build(m);
      const row = rowAt(planOf(m, P('Salt Lunches', '7320', decision)), 2);
      assert.deepEqual([row.kind, row.calls], ['wait', NO_CALLS], decision);
      return fateOf(row);
    });
    assert.equal(merge, retire, 'MERGE reads as RETIRE');
    return retire;
  };
  assert.equal(holds((m) => { charge(m, 'acct-lunches', 100); other(m, 'manual', 'acct-lunches', 100); waiting(m, 'acct-lunches', 100); planOn(m, HOME, 'Lunch Club', '7320'); }),
    '[wait] holds 2 lines, 1 waiting charge and 1 plan — it retires once it holds none');
  assert.equal(holds((m) => { charge(m, 'acct-lunches', 100); }), '[wait] holds 1 line — it retires once it holds none');
  assert.equal(holds((m) => { other(m, 'reclass', 'acct-lunches', 100); }), '[wait] holds 1 line — it retires once it holds none');
  assert.equal(holds((m) => { waiting(m, 'acct-lunches', 100); }), '[wait] holds 1 waiting charge — it retires once it holds none');
  assert.equal(holds((m) => { planOn(m, HOME, 'Lunch Club', 'P-7320'); planOn(m, HOME, 'Lunch Hour', '7320'); }), '[wait] holds 2 plans — it retires once it holds none');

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
  const books: BookPlans = lined.books[0].plans;
  assert.deepEqual([plansOfAccount(books, '7330'), plansOfAccount(books, 'P-7310').count, plansOfAccount(books, '7360').count],
    [{ plans: [books.routines[0], books.routines[2]], count: 2 }, 1, 0]);
  assert.equal(fateOf(rowAt(planOf(lined, P('Reef Tolls', '7330', 'MERGE', '7350 Night Ferry')), 2)), '[wait] holds 2 plans — it retires once it holds none');
  assert.throws(() => plansOfAccount(books, 'B-7330'), /cannot be read in its own book \(personal\)/);
  assert.throws(() => plansOfAccount({ ...books, lines: [{ id: 'line-stray', routine_id: 'plan-not-read', activity: 'x', items: null, coa_code: '7330', is_active: true }] }, '7330'), /is of plan plan-not-read, which was not read/);
});

// ONELIST-02c (2026-12-24): C2 THE PLAN — a SPLIT on a day, removed: it held nothing but which side of a day each line, charge and plan went to, and a row names no place to go now.
// ONELIST-02c (2026-12-24): C2 THE PLAN — REFUSED WHATEVER THE DECISION, removed: it held nothing but the lines that are no bank charge's and the closed months, and no line or charge is moved now.
// ONELIST-02c (2026-12-24): C2 THE PLAN — WHERE IT GOES, removed: it held nothing but what the chart and the list say of a target, and a row has none now.

test('C2 THE PLAN — ADDED, AND THEIR CODES: the list\'s own KEEP rows alone — the subcategories, then the items, each in the list\'s order — by the one code rule; a row that waits or is refused takes no code; past the tens the lowest free code; with none left, the code rule\'s own words', () => {
  const build = (): Made => {
    const m = made();
    sub(m, 'sub-boats', 'acct-suppers', '10', 'Night Boats');
    item(m, 'item-seat', 'sub-boats', '10', 'Deck Seat');
    return m;
  };
  const w = build();
  charge(w, 'acct-tolls', 1250);
  const plan = planOf(w,
    P('Reef Tolls', '7330', 'MERGE', '7310 Tide Suppers › Night Ferry › Deck Seat'),   // 2 — what its Goes to names is on neither the chart nor the list, and nothing adds it
    P('Tide Suppers', '7310', 'KEEP'),                                                 // 3
    PS('Tide Suppers', '7310', 'Night Boats', 'KEEP'),                                 // 4
    PI('Tide Suppers', '7310', 'Day Boats', 'Oar Hire', 'KEEP'),                       // 5 — above its own subcategory's row
    PS('Tide Suppers', '7310', 'Day Boats', 'KEEP'),                                   // 6
    PI('Tide Suppers', '7310', 'Night Boats', 'Rope Coil', 'KEEP'),                    // 7
    PS('Tide Suppers', '7310', 'Dawn Boats', 'KEEP'),                                  // 8
    P('Salt Lunches', '7320', 'RETIRE', 'P-7310 Tide Suppers › night ferry'),          // 9
  );
  assert.deepEqual(plan.rows.map((r) => [r.row, r.code]), [[2, 'P-7330'], [3, 'P-7310'], [4, 'P-7310-10'], [5, 'P-7310-20-10'], [6, 'P-7310-20'], [7, 'P-7310-10-20'], [8, 'P-7310-30'], [9, 'P-7320']]);
  assert.equal(fateOf(rowAt(plan, 6)), '[go] added to the chart · [stay] 0 plans');
  assert.deepEqual(rowAt(plan, 6).calls.adds, [{ level: 'subcategory', accountId: 'acct-suppers', subAccountId: null, name: 'Day Boats', code: '20', order: 1, words: 'P-7310-20 Day Boats' }]);
  assert.deepEqual(rowAt(plan, 8).calls.adds, [{ level: 'subcategory', accountId: 'acct-suppers', subAccountId: null, name: 'Dawn Boats', code: '30', order: 2, words: 'P-7310-30 Dawn Boats' }]);
  // An item under a subcategory this plan still adds: its subcategory's id is not known until it is on the chart.
  assert.deepEqual(rowAt(plan, 5).calls.adds, [{ level: 'item', accountId: 'acct-suppers', subAccountId: null, name: 'Oar Hire', code: '10', order: 3, words: 'P-7310-20-10 Oar Hire' }]);
  assert.deepEqual(rowAt(plan, 7).calls.adds, [{ level: 'item', accountId: 'acct-suppers', subAccountId: 'sub-boats', name: 'Rope Coil', code: '20', order: 4, words: 'P-7310-10-20 Rope Coil' }]);
  assert.deepEqual([2, 3, 4, 9].map((n) => rowAt(plan, n).calls.adds), [[], [], [], []]);
  assert.equal(plan.counts[4], '2 subcategories and 2 items to add');

  // A row that waits, or is refused, adds nothing and takes no code: the next one takes it.
  const waits = planOf(build(), P('Tide Suppers', '7310', 'YOUR CALL'), PS('Tide Suppers', '7310', 'Day Boats', 'KEEP'), PI('Tide Suppers', '7310', 'Day Boats', 'Oar Hire', 'KEEP'));
  assert.deepEqual(waits.rows.map((r) => [r.code, r.kind, fateOf(r), r.calls.adds.length]), [
    ['P-7310', 'wait', '[wait] waiting on you', 0],
    ['P-7310', 'wait', '[wait] its category waits on you', 0],
    ['P-7310', 'wait', '[wait] its category waits on you', 0],
  ]);
  const twice = planOf(build(), PS('Tide Suppers', '7310', 'Day Boats', 'KEEP'), PS('Tide Suppers', '7310', 'day  boats', 'KEEP'), PS('Tide Suppers', '7310', 'Dawn Boats', 'KEEP'));
  assert.deepEqual(twice.rows.map((r) => [r.kind, r.calls.adds.map((a) => [a.name, a.code, a.order])]), [['stay', [['Day Boats', '20', 1]]], ['refused', []], ['stay', [['Dawn Boats', '30', 2]]]]);

  // PAST THE TENS: the one code rule's own order — 90, then the lowest free code — and the plan's order keeps it.
  const high = made();
  sub(high, 'sub-eighty', 'acct-suppers', '80', 'Eighty');
  const past = planOf(high, PS('Tide Suppers', '7310', 'First Added', 'KEEP'), PS('Tide Suppers', '7310', 'Second Added', 'KEEP'));
  assert.deepEqual(past.rows.map((r) => r.calls.adds.map((a) => [a.code, a.order])), [[['90', 1]], [['01', 2]]]);
  // No code left under it: refused in the code rule's own words — and an item under it with it. The next add is the first of the order.
  const full = made();
  for (let n = 1; n <= 99; n += 1) sub(full, `sub-${n}`, 'acct-suppers', String(n).padStart(2, '0'), `Made Up ${n}`);
  const over = planOf(full, PS('Tide Suppers', '7310', 'One Too Many', 'KEEP'), PI('Tide Suppers', '7310', 'One Too Many', 'Oar Hire', 'KEEP'), PS('Night Ferry', '7350', 'Dawn Boats', 'KEEP'));
  assert.deepEqual(over.rows.map((r) => [r.kind, fateOf(r), r.calls.adds.map((a) => [a.name, a.code, a.order])]), [
    ['refused', `[no] ${USED_UP('P-7310 Tide Suppers')}`, []],
    ['refused', '[no] its subcategory One Too Many is not on the chart and no row adds it', []],
    ['stay', '[go] added to the chart · [stay] 0 plans', [['Dawn Boats', '10', 1]]],
  ]);
  for (let n = 1; n <= 99; n += 1) item(full, `item-${n}`, 'sub-1', String(n).padStart(2, '0'), `Made Up Item ${n}`);
  assert.deepEqual([rowAt(planOf(full, PI('Tide Suppers', '7310', 'Made Up 1', 'One Too Many', 'KEEP')), 2).kind, fateOf(rowAt(planOf(full, PI('Tide Suppers', '7310', 'Made Up 1', 'One Too Many', 'KEEP')), 2))],
    ['refused', `[no] ${USED_UP('P-7310-01 Made Up 1')}`]);
});

test('C2 THE PLAN — SUBCATEGORY AND ITEM ROWS: KEEP on the chart, on the chart retired, or added with the code it will get, then its plans; RETIRE and MERGE — not on the chart, already retired, waiting while a plan uses it, else retired; YOUR CALL; and a row under a parent that waits, that cannot be read, or that the list retires', () => {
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
    planOn(m, HOME, 'Quay Tables', 'P-7320');
    planOn(m, HOME, 'Noon Tables', 'P-7320');
    planOn(m, HOME, 'Gone Tables', '7320');
    const bowls = planOn(m, HOME, 'Bowl Days', '7320');
    lineOn(m, HOME, bowls, 'Deck Tables', null, 'Bowl');
    const shore = planOn(m, HOME, 'Shore Days', '7310');
    lineOn(m, HOME, shore, 'Shore Boats', null);
    return m;
  };
  const plan = planOf(build(),
    PS('Tide Suppers', '7310', 'Night Boats', 'KEEP'),                          // 2
    PS('Tide Suppers', '7310', 'Old Boats', 'KEEP'),                            // 3
    PS('Tide Suppers', '7310', 'Day Boats', 'KEEP'),                            // 4
    PI('Tide Suppers', '7310', 'Night Boats', 'Deck Seat', 'KEEP'),             // 5
    PI('Tide Suppers', '7310', 'Night Boats', 'Bench', 'KEEP'),                 // 6
    PI('Tide Suppers', '7310', 'Night Boats', 'Rope Coil', 'KEEP'),             // 7
    PS('Tide Suppers', '7310', 'Shore Boats', 'MERGE', 'Night Boats'),          // 8 — a plan's line says it, and it is not on the chart
    PI('Tide Suppers', '7310', 'Night Boats', 'Cushion', 'MERGE', 'Deck Seat'), // 9 — not on the chart
    PS('Salt Lunches', '7320', 'Noon Tables', 'RETIRE'),                        // 10 — a plan uses it
    PS('Salt Lunches', '7320', 'Quay Tables', 'MERGE', '7310 Tide Suppers › Night Boats'), // 11 — two plans use it
    PS('Salt Lunches', '7320', 'Gone Tables', 'RETIRE'),                        // 12 — retired already, and a plan uses it
    PS('Salt Lunches', '7320', 'Never Tables', 'RETIRE'),                       // 13 — not on the chart
    PI('Salt Lunches', '7320', 'Deck Tables', 'Plate', 'RETIRE'),               // 14 — no plan uses it
    PI('Salt Lunches', '7320', 'Deck Tables', 'Bowl', 'RETIRE'),                // 15 — a plan uses it
    PS('Reef Tolls', '7330', 'Bridge', 'YOUR CALL'),                            // 16
    PI('Tide Suppers', '7310', 'Old Boats', 'Tiller', 'KEEP'),                  // 17 — under a retired subcategory
    PI('Tide Suppers', '7310', 'Lost Boats', 'Tiller', 'KEEP'),                 // 18 — under a subcategory nothing adds
    PS('Old Nets', '7340', 'Mending', 'KEEP'),                                  // 19 — under a retired account
    PI('Tide Suppers', '7310', 'Day Boats', 'Oar Hire', 'RETIRE', 'Paddle Hire'), // 20 — not on the chart
  );
  const said = (n: number) => [rowAt(plan, n).code, rowAt(plan, n).kind, fateOf(rowAt(plan, n)), rowAt(plan, n).lines];
  assert.deepEqual(said(2), ['P-7310-10', 'stay', '[stay] on the chart · [stay] 1 plan', BLANK]);
  assert.deepEqual(said(3), ['P-7310-20', 'stay', '[stay] on the chart, retired · [stay] 1 plan', BLANK]);
  assert.deepEqual(said(4), ['P-7310-30', 'stay', '[go] added to the chart · [stay] 0 plans', BLANK]);
  assert.deepEqual(said(5), ['P-7310-10-10', 'stay', '[stay] on the chart · [stay] 1 plan', BLANK]);
  assert.deepEqual(said(6), ['P-7310-10-20', 'stay', '[stay] on the chart, retired · [stay] 0 plans', BLANK]);
  assert.deepEqual(said(7), ['P-7310-10-30', 'stay', '[go] added to the chart · [stay] 0 plans', BLANK]);
  // RETIRE and MERGE, one rule: not on the chart, or retired already, is said so whatever uses it; one a plan uses waits, amber.
  assert.deepEqual(said(8), ['P-7310', 'retire', '[stay] not on the chart — nothing to retire', BLANK]);
  assert.deepEqual(said(9), ['P-7310-10', 'retire', '[stay] not on the chart — nothing to retire', BLANK]);
  assert.deepEqual(said(10), ['P-7320-10', 'wait', '[wait] 1 plan uses it — it retires once none does', BLANK]);
  assert.deepEqual(said(11), ['P-7320-20', 'wait', '[wait] 2 plans use it — it retires once none does', BLANK]);
  assert.deepEqual(said(12), ['P-7320-30', 'retire', '[stay] already retired', BLANK]);
  assert.deepEqual(said(13), ['P-7320', 'retire', '[stay] not on the chart — nothing to retire', BLANK]);
  assert.deepEqual(said(14), ['P-7320-40-10', 'retire', '[go] retires', BLANK]);
  assert.deepEqual(said(15), ['P-7320-40-20', 'wait', '[wait] 1 plan uses it — it retires once none does', BLANK]);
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
  // A subcategory no plan uses retires — its own id, its own words; by MERGE, and whatever its Goes to holds, the same.
  const free = build();
  free.books[0].plans.routines = [];
  free.books[0].plans.lines = [];
  for (const row of [PS('Salt Lunches', '7320', 'noon tables', 'RETIRE'), PS('Salt Lunches', '7320', 'Noon Tables', 'MERGE'), PS('Salt Lunches', '7320', 'Noon Tables', 'RETIRE', 'Quay Tables')]) {
    const retiring = rowAt(planOf(free, row), 2);
    assert.deepEqual([retiring.kind, fateOf(retiring), retiring.calls], ['retire', '[go] retires', { ...NO_CALLS, retire: { level: 'subcategory', id: 'sub-noon', words: 'P-7320 Salt Lunches › Noon Tables' } }], row.join(' '));
  }
  assert.equal(fateOf(rowAt(planOf(free, PS('Salt Lunches', '7320', 'Noon Tables', 'YOUR CALL', 'Quay Tables')), 2)), '[wait] waiting on you · [wait] 0 plans');

  // UNDER ITS PARENTS: its category first, then — an item's — its subcategory.
  const under = (parents: string[][], row: string[], hold: (m: Made) => void = () => undefined) => {
    const m = build();
    hold(m);
    const planned = planOf(m, ...parents, row);
    const last = planned.rows[planned.rows.length - 1];
    if (last.kind !== 'stay') assert.deepEqual(last.calls, NO_CALLS);
    return [last.kind, fateOf(last)];
  };
  const SUB = PS('Tide Suppers', '7310', 'Day Boats', 'KEEP');
  const ITEM = PI('Tide Suppers', '7310', 'Night Boats', 'Rope Coil', 'KEEP');
  const RETIRES = ['refused', '[no] its category retires — list it under one that stays'];
  assert.deepEqual(under([P('Tide Suppers', '7310', 'YOUR CALL')], SUB), ['wait', '[wait] its category waits on you']);
  assert.deepEqual(under([P('Tide Suppers', '7310', 'YOUR CALL')], ITEM), ['wait', '[wait] its category waits on you']);
  assert.deepEqual(under([P('Tide Suppers', '7310', 'RETIRE')], SUB), RETIRES);
  assert.deepEqual(under([P('Tide Suppers', '7310', 'MERGE', '7330 Reef Tolls')], SUB), RETIRES);
  assert.deepEqual(under([P('Tide Suppers', '7310', 'RETIRE', '7330 Reef Tolls › Bridge')], ITEM), RETIRES);
  // A row under a parent the list retires is refused whatever its own decision — one that retires too — and whatever its parent still holds.
  assert.deepEqual(under([P('Tide Suppers', '7310', 'RETIRE')], PS('Tide Suppers', '7310', 'Day Boats', 'RETIRE')), RETIRES);
  assert.deepEqual(under([P('Tide Suppers', '7310', 'MERGE', '7330 Reef Tolls')], PS('Tide Suppers', '7310', 'Night Boats', 'RETIRE')), RETIRES);
  assert.deepEqual(under([P('Tide Suppers', '7310', 'RETIRE')], SUB, (m) => { charge(m, 'acct-suppers', 100); }), RETIRES);
  assert.deepEqual(under([P('Tide Suppers', '7310', 'keep')], SUB), ['wait', '[wait] its category\'s row 2 cannot be read']);
  assert.deepEqual(under([PS('Tide Suppers', '7310', 'Night Boats', 'YOUR CALL')], ITEM), ['wait', '[wait] its subcategory waits on you']);
  assert.deepEqual(under([PS('Tide Suppers', '7310', 'Night Boats', 'keep')], ITEM), ['wait', '[wait] its subcategory\'s row 2 cannot be read']);
  assert.deepEqual(under([PS('Tide Suppers', '7310', 'Night Boats', 'MERGE', 'Day Boats')], ITEM), ['refused', '[no] its subcategory retires — list it under one that stays']);
  assert.deepEqual(under([PS('Tide Suppers', '7310', 'Night Boats', 'RETIRE')], ITEM), ['refused', '[no] its subcategory retires — list it under one that stays']);
  assert.deepEqual(under([P('Tide Suppers', '7310', 'YOUR CALL'), PS('Tide Suppers', '7310', 'Night Boats', 'RETIRE')], ITEM), ['wait', '[wait] its category waits on you'], 'its category is asked before its subcategory');
  // A parent that stays says nothing of what is under it.
  assert.deepEqual(under([P('Tide Suppers', '7310', 'KEEP')], SUB), ['stay', '[go] added to the chart · [stay] 0 plans']);
  assert.deepEqual(under([P('Tide Suppers', '7310', 'KEEP', '7350 Night Ferry'), PS('Tide Suppers', '7310', 'Night Boats', 'KEEP')], ITEM), ['stay', '[go] added to the chart · [stay] 0 plans']);
  // An item of a subcategory its own row adds is added under it.
  assert.deepEqual(under([SUB], PI('Tide Suppers', '7310', 'Day Boats', 'Oar Hire', 'KEEP')), ['stay', '[go] added to the chart · [stay] 0 plans']);
});

test('C2 THE PLAN — NOT IN YOUR LIST, THE COUNTS, AND EVERY ROW\'S CALLS: what the list does not name stays as it is, after the list, with its Books lines; the counts say what a Go would do; the plan is words and numbers alone', () => {
  const w = made();
  sub(w, 'sub-boats', 'acct-suppers', '10', 'Night Boats');
  item(w, 'item-seat', 'sub-boats', '10', 'Deck Seat');
  sub(w, 'sub-bolts', 'acct-cloth', '10', 'Bolts');
  charge(w, 'acct-suppers', 1250);
  waiting(w, 'acct-suppers', 700);
  charge(w, 'acct-lunches', 1000);
  charge(w, 'acct-lunches', 3000);
  waiting(w, 'acct-tolls', 300);
  charge(w, 'acct-kelp', 600);
  waiting(w, 'acct-kelp', 200);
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
  assert.deepEqual(plan.counts, ['5 stay', '1 retires', '2 wait on you', '1 refused', '1 subcategory and 1 item to add', '6 not in your list']);
  assert.deepEqual(plan.rows.map((r) => [r.row, r.code, r.path, r.decision, r.kind, fateOf(r), r.lines]), [
    [2, 'P-7310', 'Tide Suppers', 'KEEP', 'stay', '[stay] stays', '1 line ($12.50)'],
    [3, 'P-7320', 'Salt Lunches', 'MERGE', 'wait', '[wait] holds 2 lines — it retires once it holds none', '2 lines ($40.00)'],
    [4, 'P-7330', 'Reef Tolls', 'YOUR CALL', 'wait', '[wait] waiting on you', BLANK],
    [5, 'P-7350', 'Night Ferry', 'RETIRE', 'retire', '[go] retires', BLANK],
    [6, 'P-7310-10', 'Tide Suppers › Night Boats', 'KEEP', 'stay', '[stay] on the chart · [stay] 0 plans', BLANK],
    [7, 'P-7310-20', 'Tide Suppers › Day Boats', 'KEEP', 'stay', '[go] added to the chart · [stay] 0 plans', BLANK],
    [8, 'P-7310-20-10', 'Tide Suppers › Day Boats › Oar Hire', 'KEEP', 'stay', '[go] added to the chart · [stay] 0 plans', BLANK],
    [9, 'P-7350', 'Night Ferry', 'KEEP', 'refused', '[no] row 5 lists it', BLANK],
    [10, BLANK, 'Loose Plan', 'KEEP', 'stay', '[stay] no Category — stays off the chart', BLANK],
  ]);
  // EVERY ROW'S CALLS.
  assert.deepEqual(plan.rows.map((r) => r.calls), [
    NO_CALLS,
    NO_CALLS,
    NO_CALLS,
    { ...NO_CALLS, retire: { level: 'category', id: 'acct-ferry', words: HOME_FERRY } },
    NO_CALLS,
    { ...NO_CALLS, adds: [{ level: 'subcategory', accountId: 'acct-suppers', subAccountId: null, name: 'Day Boats', code: '20', order: 1, words: 'P-7310-20 Day Boats' }] },
    { ...NO_CALLS, adds: [{ level: 'item', accountId: 'acct-suppers', subAccountId: null, name: 'Oar Hire', code: '10', order: 2, words: 'P-7310-20-10 Oar Hire' }] },
    NO_CALLS,
    NO_CALLS,
  ]);
  assert.equal(plan.calls, 3, 'one retire, two adds');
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
  assert.deepEqual([none.counts, none.calls], [['1 stays', '0 retire', '0 wait on you', '0 refused', '0 subcategories and 0 items to add', '7 not in your list'], 0]);
  assert.equal(none.read, 'Read 1 row — 1 account, 0 subcategories, 0 items.');
  const twoWait = planOf(made(), P('Tide Suppers', '7310', 'YOUR CALL'), P('Salt Lunches', '7320', 'YOUR CALL'), P('Reef Tolls', '7330', 'MERGE', '7350 Night Ferry'), P('Kelp Beds', '7360', 'RETIRE'));
  assert.deepEqual([twoWait.counts.slice(0, 4), twoWait.calls], [['0 stay', '2 retire', '2 wait on you', '0 refused'], 2]);
  const oneWaits = planOf(made(), P('Tide Suppers', '7310', 'YOUR CALL'));
  assert.deepEqual(oneWaits.counts.slice(0, 3), ['0 stay', '0 retire', '1 waits on you']);

  // A FAULT IS THROWN BY NAME: a row the reader refuses (no Code), handed to the plan unrefused, is never placed under other words.
  const read = listOf(P('Tide Suppers', '7310', 'KEEP'), P('Salt Lunches', '7320', 'KEEP'));
  const unrefused = { ...read, rows: read.rows.map((row) => (row.row === 3 ? { ...row, code: '' } : row)) };
  assert.equal(unrefused.rows[1].refusal, null);
  assert.throws(() => planCleanList(unrefused, made() as CleanWorld), { message: 'cleanList: row 3 has no book, no Code or no Category and was not refused — the reader refuses each' });
});

// ── A STORY: one made-up world and one made-up list, used by the route, the page and the Go ─────────────────────────

/** Every way a row can end, in one list: stays; waits, holding lines, a waiting charge and a plan; waits on the caller; retires; adds of both lower levels; a retire below; refused, under a category that retires; off the chart. */
function story(): { w: Made; rows: string[][] } {
  const w = made();
  w.accounts.push(acct('acct-quay', HOME, '7370', 'Quay Fees'));
  sub(w, 'sub-boats', 'acct-suppers', '10', 'Night Boats');
  sub(w, 'sub-deck', 'acct-suppers', '20', 'Old Deck');
  item(w, 'item-seat', 'sub-boats', '10', 'Deck Seat');
  charge(w, 'acct-suppers', 1250);
  waiting(w, 'acct-suppers', 700);
  charge(w, 'acct-lunches', 1000);
  charge(w, 'acct-lunches', 3000);
  waiting(w, 'acct-lunches', 450);
  waiting(w, 'acct-tolls', 300);
  charge(w, 'acct-kelp', 600);
  planOn(w, HOME, 'Lunch Club', '7320');
  planOn(w, HOME, 'Supper Club', '7310');
  const rows = [
    P('Tide Suppers', '7310', 'KEEP'),                                              // 2
    P('Salt Lunches', '7320', 'MERGE', '7310 Tide Suppers › Night Ferry'),          // 3 — holds two lines, a waiting charge and a plan
    P('Reef Tolls', '7330', 'YOUR CALL'),                                           // 4
    P('Night Ferry', '7350', 'RETIRE'),                                             // 5
    P('Kelp Beds', '7360', 'RETIRE'),                                               // 6 — holds one line
    P('Quay Fees', '7370', 'MERGE', 'P-7310 Tide Suppers'),                         // 7 — holds nothing
    PS('Tide Suppers', '7310', 'Night Boats', 'KEEP'),                              // 8
    PS('Tide Suppers', '7310', 'Day Boats', 'KEEP'),                                // 9
    PI('Tide Suppers', '7310', 'Day Boats', 'Oar Hire', 'KEEP'),                    // 10
    PS('Tide Suppers', '7310', 'Old Deck', 'RETIRE'),                               // 11
    PS('Night Ferry', '7350', 'Car Deck', 'KEEP'),                                  // 12 — its category retires
    ['Personal', '', 'Loose Plan', '', '', 'KEEP', ''],                             // 13
  ];
  return { w, rows };
}

// ── C3 · THE ROUTE ───────────────────────────────────────────────────────────────────────────────────────────────

type Row = Record<string, unknown>;
type Answer = { status: number; body: Row; thrown?: unknown };
const CALLER = { id: 'user-made-up-caller', email: 'caller@made-up.example', bookkeeping_initialized: true };
const OTHER = { id: 'user-made-up-other', email: 'other@made-up.example', bookkeeping_initialized: true };
const TABLES = ['entities', 'chart_of_accounts', 'chart_of_sub_accounts', 'chart_of_items', 'journal_entries', 'transactions', 'operations_routines', 'operations_routine_steps', 'planned_item_vendors'] as const;
type Table = (typeof TABLES)[number];
interface Db {
  email: string | null; tab: Answer | null; setup: Answer | null;
  rows: Record<Table, Row[]>;
  calls: string[]; asked: [string, Row][]; written: string[];
}
/** The stand-in's tables, from a made-up world as the CALLER's — and, beside every one of them, a row of ANOTHER user's that would change the plan if a read did not name the caller. */
function dbOf(w: Made): Db {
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
          id: e.id, userId: CALLER.id, source_type: e.source, source_id: e.sourceId, is_reversal: e.isReversal, reversed_by_entry_id: e.reversedById,
          created_at: new Date(e.createdAt), ledger_entries: e.lines.map((l) => ({ account_id: l.accountId, entry_type: l.type, amount: l.cents })),
        })),
        // Another user's entry with a line on the caller's account: read, it would be a line of it.
        { id: 'entry-planted', userId: OTHER.id, source_type: 'manual', source_id: null, is_reversal: false, reversed_by_entry_id: null, created_at: new Date(stamp(999)), ledger_entries: [{ account_id: 'acct-suppers', entry_type: 'D', amount: BigInt(999) }] },
      ],
      transactions: [
        ...w.bankRows.map((r) => ({ transactionId: r.transactionId, review_status: r.status, accounts: { userId: CALLER.id, name: r.bank.name, accountCode: r.bank.accountCode, entityType: r.bank.entityType } })),
        // Another user's bank row that carries the bank's id of one of the caller's that waits: read, it would be a waiting charge beside it.
        ...w.bankRows.filter((r) => r.status === 'pending_review').slice(0, 1).map((r) => ({ transactionId: r.transactionId, review_status: 'pending_review', accounts: { userId: OTHER.id, name: 'Other Card', accountCode: null, entityType: 'personal' } })),
      ],
      operations_routines: [
        ...w.books.flatMap((b) => b.plans.routines.map((r) => ({ ...r, user_id: CALLER.id, entity_id: b.id }))),
        // Another user's plan on the code of an account the story's list retires: read, that account would hold a plan.
        { id: 'plan-planted', user_id: OTHER.id, entity_id: HOME, name: 'Planted Plan', coa_code: '7350' },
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
  for (const [pasted, words] of [['', NOTHING_PASTED_WORDS], [HEAD.join('\t'), NO_ROW_WORDS], ['Entity\tCategory\nPersonal\tTide Suppers', 'the first row must be the list\'s header row — it has no "Subcategory", "Item / Service", "Code", "Decision"'], [`${HEAD.join('\t')}\n"open`, UNCLOSED_QUOTE_WORDS]] as const) {
    const refused = await post(bodyOf({ text: pasted }));
    assert.deepEqual([refused.answer, refused.db.calls], [{ status: 400, body: { error: words, field: 'text' } }, GATE], words);
  }
  // A fault is the fixed line, never the fault's own text.
  const broken = dbOf(w);
  broken.rows.transactions.push({ accounts: { userId: CALLER.id } });
  const fault = await routeOf(broken).POST(bodyOf({ text }));
  assert.deepEqual([fault.status, fault.body], [500, { error: 'Failed to preview the clean list', label: 'COA clean list preview' }]);
  assert.match(String(fault.thrown), /the stand-in holds no transactionId/);
});

test('C3 THE ROUTE (RUN on a stand-in prisma) — 200 { plan }: the plan of the caller\'s own books, charts, plans, lines and bank rows — every read names the caller, each table read once per Preview and never once per row — and NOTHING is written', async () => {
  const { w, rows } = story();
  const text = sheet(...rows);
  const db = dbOf(w);
  const answer = await routeOf(db).POST(bodyOf({ text }));
  assert.equal(answer.status, 200);
  assert.deepEqual(Object.keys(answer.body), ['plan']);
  // The route's plan IS the plan of the caller's world: not one planted row of another user's changed it.
  assert.deepEqual(answer.body.plan, planOf(w, ...rows));
  const plan = answer.body.plan as CleanListPlan;
  assert.deepEqual([fateOf(rowAt(plan, 2)), rowAt(plan, 2).lines], ['[stay] stays', '1 line ($12.50)']);
  assert.equal(fateOf(rowAt(plan, 3)), '[wait] holds 2 lines, 1 waiting charge and 1 plan — it retires once it holds none');
  assert.equal(fateOf(rowAt(plan, 5)), '[go] retires');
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
    ['operations_routines', { user_id: CALLER.id, entity_id: HOME }],
    ['operations_routine_steps', { user_id: CALLER.id, routine_id: { in: planIds(HOME) } }],
    ['planned_item_vendors', { user_id: CALLER.id, OR: [{ routine_id: { in: planIds(HOME) } }, { step_id: { in: [] } }] }],
    ['operations_routines', { user_id: CALLER.id, entity_id: SHOP }],
    ['operations_routine_steps', { user_id: CALLER.id, routine_id: { in: [] } }],
    ['planned_item_vendors', { user_id: CALLER.id, OR: [{ routine_id: { in: [] } }, { step_id: { in: [] } }] }],
  ]);
  // EACH TABLE ONCE PER PREVIEW — the plans' three once per book — whatever the list holds: one row or twelve, the same reads.
  const READS = [...GATE, 'entities.findMany', 'chart_of_accounts.findMany', 'chart_of_sub_accounts.findMany', 'chart_of_items.findMany', 'journal_entries.findMany', 'transactions.findMany',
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
    ['entities.findMany', 'chart_of_accounts.findMany', 'chart_of_sub_accounts.findMany', 'chart_of_items.findMany', 'journal_entries.findMany', 'transactions.findMany', 'users.findFirst'], 'every prisma call the route makes, by name');
  // A plan is read by its id, its name and its code alone, through readBookPlans' one select; an account's plans are found among them.
  assert.match(code(ITEM_BINDING), /select: \{ id: true, name: true, coa_code: true \}/);
  assert.match(code(ITEM_RULE), /export function plansOfAccount\(book: BookPlans, accountCode: string\)/);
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
  // The Go file is pure: it imports the slices' words and the plan's TYPES, and nothing else.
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
    'Preview — nothing written. 5 stay · 3 retire · 3 wait on you · 1 refused · 1 subcategory and 1 item to add · 4 not in your list');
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
    ['stay', 'P-7310', 'Tide Suppers', 'KEEP', 'stays', '1 line ($12.50)'],
    ['wait', 'P-7320', 'Salt Lunches', 'MERGE', 'holds 2 lines, 1 waiting charge and 1 plan — it retires once it holds none', '2 lines ($40.00)'],
    ['wait', 'P-7330', 'Reef Tolls', 'YOUR CALL', 'waiting on you', BLANK],
  ]);
  assert.deepEqual([drawn.length, drawn[11], drawn[12], drawn[13]], [17,
    ['stay', BLANK, 'Loose Plan', 'KEEP', 'no Category — stays off the chart', BLANK],
    ['others', 'Not in your list'],
    ['other', 'P-1210', 'Dock Checking', BLANK, 'not in your list — stays as it is', '4 lines (-$58.50)']]);
  // EACH FATE IN ITS COLOR — every part of every row: adds and retires emerald, stays and on the chart muted, waits amber, refused red.
  const colored = [...html.matchAll(/<span class="([^"]*)" data-clean-list-fate="(\w+)">(.*?)<\/span>/g)].map((m) => [m[2], m[1], wordsIn(m[3])]);
  const COLOR: Record<string, string> = { go: 'text-emerald-700', stay: 'text-text-muted', wait: 'text-amber-700', no: 'text-red-600' };
  assert.deepEqual(colored, [...plan.rows, ...plan.others].flatMap((row) => row.fate.map((part) => [part.tone, COLOR[part.tone], part.words])));
  assert.deepEqual({ ...FATE_CLASS }, COLOR);
  const colorOf = (words: string): string => (colored.find((c) => c[2] === words) ?? assert.fail(words))[1];
  assert.deepEqual(['added to the chart', 'retires'].map(colorOf), Array(2).fill('text-emerald-700'));
  assert.deepEqual(['stays', 'on the chart', '0 plans', 'no Category — stays off the chart', 'not in your list — stays as it is'].map(colorOf), Array(5).fill('text-text-muted'));
  assert.deepEqual(['waiting on you', 'holds 2 lines, 1 waiting charge and 1 plan — it retires once it holds none', 'holds 1 line — it retires once it holds none'].map(colorOf), Array(3).fill('text-amber-700'));
  assert.deepEqual(['its category retires — list it under one that stays'].map(colorOf), ['text-red-600']);
  assert.deepEqual([...new Set(colored.map((c) => c[0]))].sort(), ['go', 'no', 'stay', 'wait'], 'the story holds every tone');

  // THE GO: there to press — this preview is of the text in the box and has calls to make.
  const goTag = tagWith(html, 'data-clean-list-go');
  assert.ok(!goTag.includes(' disabled=""') && goTag.includes(` title="${W.goTitle}"`), goTag);
  assert.equal(plan.calls, 5);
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
  const running = view({ text, shown, busy: true, progress: runningWords(RETIRE_WORDS, 1, 3) });
  assert.ok(tagWith(running, 'data-clean-list-box').includes(' disabled=""') && tagWith(running, 'data-clean-list-preview').includes(' disabled=""') && tagWith(running, 'data-clean-list-go').includes(' disabled=""'));
  assert.equal(wordsIn(inside(running, 'span', 'data-clean-list-progress')), runningWords(RETIRE_WORDS, 1, 3));
  assert.equal(inside(running, 'button', 'data-clean-list-preview'), '…');
  // AT THE END: the end line, every not-done row named, then the fresh preview.
  const NOT_DONE = ['P-7310-30-10 Oar Hire — not added: made-up refusal <one>', 'P-7350 Night Ferry — not retired: made-up refusal & two'];
  const ended = view({ text, shown, end: { line: doneWords({ added: 3, retired: 2 }, 2), notDone: NOT_DONE } });
  assert.equal(wordsIn(inside(ended, 'div', 'data-clean-list-end')), `Done — 3 added, 2 retired; 2 not done${NOT_DONE.join('')}`);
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
/** May answer in a route's place (or throw, as a lost connection does); undefined lets the route answer. `answer` is the route's own answer. */
type Hook = (method: GoMethod, route: string, body: Body, sim: Sim, answer: () => Reply) => Reply | undefined;
const bare = (stored: string): string => stored.replace(/^[A-Z]-/, '');
const keysOf = (body: Body): string => Object.keys(body).sort().join(',');
const holdsLine = (w: Made, accountId: string): boolean => w.entries.some((e) => !e.isReversal && e.reversedById === null && e.lines.some((line) => line.accountId === accountId));
/** An account's waiting charge: a bank row waiting in Books whose latest bank-charge entry, reversed, has a line on it. */
const holdsCharge = (w: Made, accountId: string): boolean => w.bankRows.some((row) => {
  const last = w.entries.filter((e) => e.source === 'plaid_txn' && e.sourceId === row.transactionId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return row.status === 'pending_review' && last !== undefined && last.reversedById !== null && last.lines.some((line) => line.accountId === accountId);
});
/** The entries, the bank rows and the plans of a made-up world, as they stand — what no request of the Go may change. */
const booksOf = (w: Made) => structuredClone({ entries: w.entries, bankRows: w.bankRows, plans: w.books.map((book) => book.plans) });
/**
 * THE ROUTES OF (l), STOOD IN: each reads and writes the made-up world as its route does and answers in that route's shape — the
 * preview with the real plan of the world as it stands. A body with a key its route does not take, a retire of an account that
 * still holds something, and any route or method not among them — a commit, an uncommit and a plans move with them — are recorded
 * as FLAWS.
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
    const accountId = /^\/api\/chart-of-accounts\/([^/]+)$/.exec(route)?.[1];
    if (method === 'PATCH' && accountId !== undefined) {
      const account = w.accounts.find((a) => a.id === decodeURIComponent(accountId));
      if (account === undefined) return { status: 404, body: { error: 'Account not found' } };
      const book = w.books.find((b) => b.id === account.bookId) ?? assert.fail();
      const names = (stored: string | null): boolean => stored !== null && bare(stored) === bare(account.code);
      takes(body, 'archived', 'a retire');
      if (body.archived !== true) return { status: 400, body: { error: 'made-up: archived must be true' } };
      if (book.plans.routines.some((r) => names(r.coa_code)) || book.plans.lines.some((l) => names(l.coa_code))) return { status: 409, body: { error: 'made-up: plans name it — move them first' } };
      if (holdsLine(w, account.id)) sim.flaws.push(`${account.name} was retired while it held a line`);
      if (holdsCharge(w, account.id)) sim.flaws.push(`${account.name} was retired while it held a waiting charge`);
      account.retired = true;
      return { status: 200, body: { success: true, account: { id: account.id, code: account.code, is_archived: true } } };
    }
    sim.flaws.push(`${method} ${route} — no route of the Go's`);
    return { status: 404, body: { error: 'made-up: no such route' } };
  };
  sim.send = async (method, route, body) => {
    sim.calls.push([method, route, JSON.parse(JSON.stringify(body))]);
    const sent = body as Body;
    const reply = hook(method, route, sent, sim, () => answerTo(method, route, sent)) ?? answerTo(method, route, sent);
    const text = reply.text ?? JSON.stringify(reply.body);
    return { status: reply.status, text: async () => text };
  };
  return sim;
}
const goOf = (sim: Sim, text: string, keepGoing: () => boolean = () => true) => runCleanListGo({ text, send: sim.send, keepGoing, onProgress: (words) => { sim.progress.push(words); } });
/** A run's requests without its previews; and where its previews stood. */
const madeCalls = (sim: Sim): Sent[] => sim.calls.filter((call) => call[1] !== PREVIEW_ROUTE);
const previewsAt = (sim: Sim): number[] => sim.calls.flatMap((call, i) => (call[1] === PREVIEW_ROUTE ? [i] : []));
const ROUTES_OF_L = (route: string): boolean => [PREVIEW_ROUTE, SUBCATEGORIES_ROUTE, ITEMS_ROUTE].includes(route) || /^\/api\/chart-of-accounts\/acct-[a-z]+$/.test(route);
const ZERO = { added: 0, retired: 0 };

test('C5 THE GO (RUN on a stand-in send) — THE TWO PHASES IN ORDER, each from a FRESH preview of the same text: ADD the subcategories then the items, no code sent; RETIRE what the fresh preview shows empty; then the last preview, four in all; the entries, the bank rows and the plans end as they were — and a second Go finds nothing left', async () => {
  const { w, rows } = story();
  const text = sheet(...rows);
  const before = booksOf(w);
  const sim = simOf(w);
  const out = await goOf(sim, text);
  const PREVIEW: Sent = ['POST', PREVIEW_ROUTE, { text }];
  const dayBoats = w.subs.find((s) => s.name === 'Day Boats') ?? assert.fail('Day Boats was not added');
  assert.deepEqual(sim.calls, [
    PREVIEW,
    // ADD — the subcategories, each with its account and its name and NOTHING else.
    ['POST', SUBCATEGORIES_ROUTE, { accountId: 'acct-suppers', name: 'Day Boats' }],
    PREVIEW,
    // — then the items, under the subcategory the fresh preview shows on the chart.
    ['POST', ITEMS_ROUTE, { subAccountId: dayBoats.id, name: 'Oar Hire' }],
    PREVIEW,
    // RETIRE — in the list's order: the two accounts that hold nothing, and the subcategory no plan uses.
    ['PATCH', '/api/chart-of-accounts/acct-ferry', { archived: true }],
    ['PATCH', '/api/chart-of-accounts/acct-quay', { archived: true }],
    ['PATCH', SUBCATEGORIES_ROUTE, { id: 'sub-deck', archived: true }],
    PREVIEW,
  ]);
  assert.deepEqual(previewsAt(sim), [0, 2, 4, 8], 'a fresh preview before the subcategories, before the items and before the retires, and one at the end');
  assert.deepEqual(sim.flaws, []);
  assert.ok(sim.calls.every((call) => ROUTES_OF_L(call[1])), 'no route but the preview and those the page already calls');
  assert.deepEqual([accountRouteOf('acct-ferry'), accountRouteOf('made up/id')], ['/api/chart-of-accounts/acct-ferry', '/api/chart-of-accounts/made%20up%2Fid']);
  assert.deepEqual([SUBCATEGORIES_ROUTE, ITEMS_ROUTE], ['/api/chart-of-accounts/sub-accounts', '/api/chart-of-accounts/items']);

  // THE END: the line, nothing not done, and the fresh preview — the plan of the world as it now stands.
  assert.deepEqual([out.tally, out.notDone, out.stopped], [{ added: 2, retired: 3 }, [], null]);
  assert.equal(out.line, 'Done — 2 added, 3 retired; 0 not done');
  assert.deepEqual(out.plan, planOf(w, ...rows));
  const after = out.plan ?? assert.fail();
  assert.equal(after.calls, 0, 'nothing is left to make');
  assert.deepEqual(after.rows.map((r) => [r.row, r.code, r.kind, fateOf(r), r.lines]), [
    [2, 'P-7310', 'stay', '[stay] stays', '1 line ($12.50)'],
    [3, 'P-7320', 'wait', '[wait] holds 2 lines, 1 waiting charge and 1 plan — it retires once it holds none', '2 lines ($40.00)'],
    [4, 'P-7330', 'wait', '[wait] waiting on you', BLANK],
    [5, 'P-7350', 'retire', '[stay] already retired', BLANK],
    [6, 'P-7360', 'wait', '[wait] holds 1 line — it retires once it holds none', '1 line ($6.00)'],
    [7, 'P-7370', 'retire', '[stay] already retired', BLANK],
    [8, 'P-7310-10', 'stay', '[stay] on the chart · [stay] 0 plans', BLANK],
    [9, 'P-7310-30', 'stay', '[stay] on the chart · [stay] 0 plans', BLANK],
    [10, 'P-7310-30-10', 'stay', '[stay] on the chart · [stay] 0 plans', BLANK],
    [11, 'P-7310-20', 'retire', '[stay] already retired', BLANK],
    [12, 'P-7350', 'refused', '[no] its category retires — list it under one that stays', BLANK],
    [13, BLANK, 'stay', '[stay] no Category — stays off the chart', BLANK],
  ]);
  // WHAT IT SAID WHILE IT RAN — its two phases' words, each typed once.
  assert.deepEqual(sim.progress, [
    runningWords(ADD_WORDS, 0, 1), runningWords(ADD_WORDS, 0, 1),
    runningWords(RETIRE_WORDS, 0, 3), runningWords(RETIRE_WORDS, 1, 3), runningWords(RETIRE_WORDS, 2, 3),
  ]);
  assert.deepEqual([ADD_WORDS, RETIRE_WORDS], [{ running: 'Adding', done: 'Added', notDone: 'not added' }, { running: 'Retiring', done: 'Retired', notDone: 'not retired' }]);
  const go = code(GO);
  for (const typed of ['\'Adding\'', '\'Retiring\'']) assert.equal(go.split(typed).length - 1, 1, `${typed} is typed once`);

  // THE CHART AFTER: what was added, with the codes the preview showed; what retired; and nothing else of it.
  assert.deepEqual(w.subs.map((s) => [s.accountId, s.code, s.name, s.retired]), [['acct-suppers', '10', 'Night Boats', false], ['acct-suppers', '20', 'Old Deck', true], ['acct-suppers', '30', 'Day Boats', false]]);
  assert.deepEqual(w.items.map((i) => [i.subId, i.code, i.name, i.retired]), [['sub-boats', '10', 'Deck Seat', false], [dayBoats.id, '10', 'Oar Hire', false]]);
  assert.deepEqual(w.accounts.filter((a) => a.retired).map((a) => a.id), ['acct-nets', 'acct-ferry', 'acct-quay']);
  // THE BOOKS AFTER, AS THEY WERE: every entry, every bank row, every plan.
  assert.deepEqual(booksOf(w), before);
  assert.ok(madeCalls(sim).every((call) => !/acct-(lunches|kelp|tolls|nets)$/.test(call[1])), 'no call for an account that waits or is retired already');

  // PRESSING GO AGAIN does only what is left — here nothing: four previews and not one call.
  const again = simOf(w);
  const second = await goOf(again, text);
  assert.deepEqual([madeCalls(again), previewsAt(again), second.tally, second.line, again.flaws], [[], [0, 1, 2, 3], ZERO, 'Done — 0 added, 0 retired; 0 not done', []]);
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
    assert.equal(out.line, `Stopped — ${REASON}. Before that: 1 added, 0 retired; 0 not done. Press Preview to see where it stands.`);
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
    assert.deepEqual([out.stopped, out.tally], ['P-7310-30-10 Oar Hire was added with code 20 — the preview showed 10; nothing more was sent', { ...ZERO, added: 2 }]);
    assert.deepEqual(sim.calls.map((call) => call[1]), [PREVIEW_ROUTE, SUBCATEGORIES_ROUTE, PREVIEW_ROUTE, ITEMS_ROUTE]);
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
    assert.deepEqual([out.stopped, out.line], [null, 'Done — 0 added, 0 retired; 2 not done']);
    assert.deepEqual(madeCalls(sim), [['POST', SUBCATEGORIES_ROUTE, { accountId: 'acct-suppers', name: 'Day Boats' }]], 'the item was never sent: it has no subcategory to go under');
    assert.equal(previewsAt(sim).length, 4, 'the run went on to its end');
    assert.equal(out.plan?.calls, 2, 'the fresh preview still lists both');
    assert.deepEqual([notDoneWords('P-7310-10 Day Boats', ADD_WORDS, 'made-up words'), NO_SUBCATEGORY_YET_WORDS], ['P-7310-10 Day Boats — not added: made-up words', 'its subcategory is not on the chart yet']);
    // PRESSING GO AGAIN adds what is left: the subcategory, then — from the fresh preview that shows it — its item.
    const again = simOf(w);
    const second = await goOf(again, text);
    const added = w.subs.find((s) => s.name === 'Day Boats') ?? assert.fail();
    assert.deepEqual(madeCalls(again), [['POST', SUBCATEGORIES_ROUTE, { accountId: 'acct-suppers', name: 'Day Boats' }], ['POST', ITEMS_ROUTE, { subAccountId: added.id, name: 'Oar Hire' }]]);
    assert.deepEqual([second.line, second.plan?.calls, again.flaws], ['Done — 2 added, 0 retired; 0 not done', 0, []]);
  }
  // THE ORDER: the order the plan took the codes in — past the tens, 90 and then 01 — so each is answered the code the preview showed.
  {
    // — wherever their rows stand in the answer: as the plan gives them, and turned round.
    for (const turned of [false, true]) {
      const w = made();
      sub(w, 'sub-eighty', 'acct-suppers', '80', 'Eighty');
      const sim = simOf(w, (_method, route, _body, _sim, answer) => {
        if (route !== PREVIEW_ROUTE || !turned) return undefined;
        const { plan } = answer().body as { plan: CleanListPlan };
        return { status: 200, body: { plan: { ...plan, rows: [...plan.rows].reverse() } } };
      });
      const out = await goOf(sim, sheet(PS('Tide Suppers', '7310', 'First Added', 'KEEP'), PS('Tide Suppers', '7310', 'Second Added', 'KEEP')));
      assert.deepEqual(madeCalls(sim).map((call) => (call[2] as Body).name), ['First Added', 'Second Added']);
      assert.deepEqual([out.stopped, out.tally.added, w.subs.map((s) => [s.code, s.name])], [null, 2, [['80', 'Eighty'], ['90', 'First Added'], ['01', 'Second Added']]]);
    }
  }
});

// ONELIST-02c (2026-12-24): C5 THE GO — COMMIT and MOVE go THROUGH sendRowsInSlices, removed: it held nothing but the two phases that went and the sender they used.

test('C5 THE GO — A ROW A ROUTE ANSWERS AS NOT DONE is named with its words and the run GOES ON; an account that still holds something is NOT retired; and pressing Go again does only what is left', async () => {
  const { w, rows } = story();
  const text = sheet(...rows);
  const refusing: Hook = (method, route, body) => {
    if (method === 'POST' && route === ITEMS_ROUTE) return { status: 400, body: { error: 'made-up: no item can be added today', field: 'name' } };
    if (method === 'PATCH' && route.endsWith('/acct-ferry')) return { status: 409, body: { error: 'made-up: Night Ferry is in use' } };
    if (method === 'PATCH' && body.id === 'sub-deck') return { status: 409, body: { error: 'made-up: Old Deck is in use' } };
    return undefined;
  };
  const sim = simOf(w, refusing);
  const out = await goOf(sim, text);
  assert.deepEqual(out.notDone, [
    'P-7310-30-10 Oar Hire — not added: made-up: no item can be added today',
    'P-7350 Night Ferry — not retired: made-up: Night Ferry is in use',
    'P-7310 Tide Suppers › Old Deck — not retired: made-up: Old Deck is in use',
  ]);
  assert.deepEqual([out.stopped, out.line], [null, 'Done — 1 added, 1 retired; 3 not done']);
  const dayBoats = w.subs.find((s) => s.name === 'Day Boats') ?? assert.fail('Day Boats was not added');
  // THE RUN WENT ON after each of them. Salt Lunches and Kelp Beds still hold a line: the fresh preview does not show them empty, so neither is sent.
  assert.deepEqual(madeCalls(sim), [
    ['POST', SUBCATEGORIES_ROUTE, { accountId: 'acct-suppers', name: 'Day Boats' }],
    ['POST', ITEMS_ROUTE, { subAccountId: dayBoats.id, name: 'Oar Hire' }],
    ['PATCH', '/api/chart-of-accounts/acct-ferry', { archived: true }],
    ['PATCH', '/api/chart-of-accounts/acct-quay', { archived: true }],
    ['PATCH', SUBCATEGORIES_ROUTE, { id: 'sub-deck', archived: true }],
  ]);
  assert.equal(previewsAt(sim).length, 4);
  assert.deepEqual(sim.flaws, []);
  assert.deepEqual(w.accounts.filter((a) => a.retired).map((a) => a.id), ['acct-nets', 'acct-quay']);
  // The fresh preview at the end shows what is left.
  const left = out.plan ?? assert.fail();
  assert.deepEqual([5, 6, 7, 10, 11].map((n) => fateOf(rowAt(left, n))), ['[go] retires', '[wait] holds 1 line — it retires once it holds none', '[stay] already retired', '[go] added to the chart · [stay] 0 plans', '[go] retires']);
  assert.equal(left.calls, 3);

  // PRESSING GO AGAIN — the one add and the two retires that are left.
  const again = simOf(w);
  const second = await goOf(again, text);
  assert.deepEqual(madeCalls(again), [
    ['POST', ITEMS_ROUTE, { subAccountId: dayBoats.id, name: 'Oar Hire' }],
    ['PATCH', '/api/chart-of-accounts/acct-ferry', { archived: true }],
    ['PATCH', SUBCATEGORIES_ROUTE, { id: 'sub-deck', archived: true }],
  ]);
  assert.deepEqual([second.line, second.notDone, second.plan?.calls, again.flaws], ['Done — 1 added, 2 retired; 0 not done', [], 0, []]);
});

test('C5 THE GO — WHAT ENDS THE RUN THERE, SAID: a 401, a 5xx, an answer that is not JSON or gives no reason, and a request that throws — in whichever phase; nothing more is sent, the end line says what was done before it, and no preview is shown for one that no longer stands', async () => {
  const text = (rows: string[][]): string => sheet(...rows);
  /** One run of the story with one request answered in the route's place; the run, and the stand-in. */
  const ending = async (at: (method: GoMethod, route: string, body: Body) => boolean, reply: () => Reply) => {
    const { w, rows } = story();
    let hit = -1;
    const sim = simOf(w, (method, route, body, s) => {
      if (hit !== -1 || !at(method, route, body)) return undefined;
      hit = s.calls.length - 1;
      return reply();
    });
    const out = await goOf(sim, text(rows));
    assert.notEqual(hit, -1, 'the request the case names was sent');
    assert.equal(sim.calls.length, hit + 1, 'nothing was sent after it');
    assert.equal(out.plan, null, 'no preview is shown for one that no longer stands');
    assert.equal(out.line, stoppedWords(out.stopped ?? assert.fail('it did not stop'), out.tally, out.notDone.length));
    assert.deepEqual([sim.flaws, out.notDone], [[], []]);
    return { out, sim };
  };
  const dropped = (): Reply => { throw new Error('made-up: the connection dropped'); };
  const isAdd = (method: GoMethod, route: string): boolean => method === 'POST' && route === SUBCATEGORIES_ROUTE;
  const isItem = (method: GoMethod, route: string): boolean => method === 'POST' && route === ITEMS_ROUTE;
  const isRetire = (method: GoMethod): boolean => method === 'PATCH';
  const retireOf = (id: string) => (method: GoMethod, route: string, body: Body): boolean => method === 'PATCH' && (route === accountRouteOf(id) || body.id === id);

  // A 401 — signed out: at the first request that writes, and in the later phase.
  const signedOut = await ending(isAdd, () => ({ status: 401, body: { error: 'Unauthorized' } }));
  assert.deepEqual([signedOut.out.stopped, signedOut.out.tally], ['Unauthorized', ZERO]);
  assert.equal(signedOut.out.line, 'Stopped — Unauthorized. Before that: 0 added, 0 retired; 0 not done. Press Preview to see where it stands.');
  const signedOutLater = await ending(isRetire, () => ({ status: 401, body: { error: 'Unauthorized' } }));
  assert.deepEqual([signedOutLater.out.stopped, signedOutLater.out.tally], ['Unauthorized', { added: 2, retired: 0 }]);
  // A 5xx — with its words, and with a page that is not JSON.
  const fell = await ending(isItem, () => ({ status: 500, body: { error: 'made-up: the server fell over' } }));
  assert.deepEqual([fell.out.stopped, fell.out.tally], ['made-up: the server fell over', { added: 1, retired: 0 }]);
  const gateway = await ending(isRetire, () => ({ status: 502, text: '<html>made-up gateway page</html>' }));
  assert.deepEqual([gateway.out.stopped, gateway.out.tally], [notJsonWords(accountRouteOf('acct-ferry'), 502), { added: 2, retired: 0 }]);
  const down = await ending(retireOf('acct-quay'), () => ({ status: 503, body: { error: 'made-up: down for a minute' } }));
  assert.deepEqual([down.out.stopped, down.out.tally], ['made-up: down for a minute', { added: 2, retired: 1 }]);
  // A done that is not JSON, and a refusal with no words.
  const page = await ending(isItem, () => ({ status: 200, text: 'made-up: not JSON at all' }));
  assert.equal(page.out.stopped, notJsonWords(ITEMS_ROUTE, 200));
  const wordless = await ending(retireOf('sub-deck'), () => ({ status: 409, body: {} }));
  assert.deepEqual([wordless.out.stopped, wordless.out.tally], [noReasonWords(SUBCATEGORIES_ROUTE, 409), { added: 2, retired: 2 }]);
  // A REQUEST THAT THROWS — a lost connection — in each phase.
  const lostAdd = await ending(isAdd, dropped);
  assert.deepEqual([lostAdd.out.stopped, lostAdd.out.tally], ['made-up: the connection dropped', ZERO]);
  const lostRetire = await ending(retireOf('acct-quay'), dropped);
  assert.equal(lostRetire.out.line, 'Stopped — made-up: the connection dropped. Before that: 2 added, 1 retired; 0 not done. Press Preview to see where it stands.');
  // A FRESH PREVIEW THAT CANNOT BE READ ends it too — no phase runs from the one before; and the last one, once everything is made.
  const previewNumber = (n: number) => { let seen = 0; return (_method: GoMethod, route: string): boolean => { if (route !== PREVIEW_ROUTE) return false; seen += 1; return seen === n; }; };
  const blind = await ending(previewNumber(3), () => ({ status: 500, body: { error: 'made-up: the preview broke' } }));
  assert.deepEqual([blind.out.stopped, blind.out.tally, madeCalls(blind.sim).some((call) => call[0] === 'PATCH')], ['made-up: the preview broke', { added: 2, retired: 0 }, false]);
  const blindAtTheEnd = await ending(previewNumber(4), () => ({ status: 200, body: {} }));
  assert.deepEqual([blindAtTheEnd.out.stopped, blindAtTheEnd.out.tally], [`${PREVIEW_ROUTE} answered 200 without a plan`, { added: 2, retired: 3 }]);
  // A ROW NOT DONE BEFORE IT ENDED stays named, and is counted in the line.
  {
    const { w, rows } = story();
    const sim = simOf(w, (method, route, body) => (isItem(method, route) ? { status: 400, body: { error: 'made-up: no item can be added today' } } : retireOf('acct-quay')(method, route, body) ? dropped() : undefined));
    const out = await goOf(sim, text(rows));
    assert.deepEqual([out.notDone, out.line, out.plan], [
      ['P-7310-30-10 Oar Hire — not added: made-up: no item can be added today'],
      'Stopped — made-up: the connection dropped. Before that: 1 added, 1 retired; 1 not done. Press Preview to see where it stands.',
      null,
    ]);
  }

  // THE SCREEN IS GONE (keepGoing): nothing is sent, and nothing is said — there is no one to say it to.
  const { w, rows } = story();
  const gone = simOf(w);
  assert.deepEqual([await goOf(gone, text(rows), () => false), gone.calls], [{ tally: ZERO, notDone: [], stopped: null, line: '', plan: null }, []]);
  const leaving = simOf(w);
  const left = await goOf(leaving, text(rows), () => leaving.calls.length < 6);
  assert.deepEqual([leaving.calls.length, left.stopped, left.line, left.plan, left.tally], [6, null, '', null, { added: 2, retired: 1 }]);
});

test('C5 THE GO — EACH PHASE DOES ONLY WHAT ITS OWN FRESH PREVIEW STILL LISTS: a chart and books that change under the run are read again before every phase; and a red row and an amber row carry no call, so none is ever sent', async () => {
  /** The story run with something done in another tab as its subcategory, or its item, goes in — after the preview that add is made from. */
  const meanwhile = async (as: string, change: (w: Made) => void) => {
    const { w, rows } = story();
    let changed = false;
    const sim = simOf(w, (method, route, _body, _sim, answer) => {
      if (changed || method !== 'POST' || route !== as) return undefined;
      changed = true;
      const reply = answer();
      change(w);
      return reply;
    });
    const out = await goOf(sim, sheet(...rows));
    assert.deepEqual([changed, out.notDone, out.stopped, sim.flaws], [true, [], null, []]);
    return { line: out.line, left: out.plan ?? assert.fail(), adds: madeCalls(sim).filter((call) => call[0] === 'POST').map((call) => (call[2] as Body).name), retires: madeCalls(sim).filter((call) => call[0] === 'PATCH') };
  };
  const DECK: Sent = ['PATCH', SUBCATEGORIES_ROUTE, { id: 'sub-deck', archived: true }];
  const [FERRY, KELP, QUAY] = ['acct-ferry', 'acct-kelp', 'acct-quay'].map((id): Sent => ['PATCH', `/api/chart-of-accounts/${id}`, { archived: true }]);
  // The item is added in another tab as its subcategory goes in: the preview the items are added from shows it on the chart, and it is not sent.
  const there = await meanwhile(SUBCATEGORIES_ROUTE, (w) => { item(w, 'item-elsewhere', (w.subs.find((s) => s.name === 'Day Boats') ?? assert.fail()).id, '10', 'Oar Hire'); });
  assert.deepEqual([there.line, there.adds, there.retires], ['Done — 1 added, 3 retired; 0 not done', ['Day Boats'], [FERRY, QUAY, DECK]]);
  // A plan is put on one account the list retires, and a charge of the other's waits: neither is empty any more, and neither is sent.
  const filled = await meanwhile(ITEMS_ROUTE, (w) => { planOn(w, HOME, 'Late Ferry', '7350'); waiting(w, 'acct-quay', 1100); });
  assert.deepEqual([filled.line, filled.retires], ['Done — 2 added, 1 retired; 0 not done', [DECK]]);
  assert.deepEqual([5, 7].map((n) => fateOf(rowAt(filled.left, n))), ['[wait] holds 1 plan — it retires once it holds none', '[wait] holds 1 waiting charge — it retires once it holds none']);
  // The one line of an account that waits is taken off and committed to another: it is empty now, and the same run retires it.
  const emptied = await meanwhile(ITEMS_ROUTE, (w) => {
    const id = w.entries.find((e) => e.lines.some((line) => line.accountId === 'acct-kelp'))?.sourceId ?? assert.fail('Kelp Beds holds no charge');
    takeOff(w, id);
    w.n += 1;
    w.entries.push({ id: `entry-${w.n}`, source: 'plaid_txn', sourceId: id, isReversal: false, reversedById: null, createdAt: stamp(w.n), lines: [{ accountId: 'acct-suppers', type: 'D', cents: BigInt(600) }, { accountId: 'acct-bank', type: 'C', cents: BigInt(600) }] });
    bankRowOf(w, id).status = 'committed';
  });
  assert.deepEqual([emptied.line, emptied.retires], ['Done — 2 added, 4 retired; 0 not done', [FERRY, KELP, QUAY, DECK]]);
  // The Go's own code: the plan it works from is read again before the subcategories, the items and the retires — and once more at the end.
  const go = code(GO);
  const run = go.slice(go.indexOf('export async function runCleanListGo('));
  assert.equal(run.split('await fresh()').length - 1, 4);
  assert.deepEqual([...run.matchAll(/^\s+(let now|now|plan) = await fresh\(\);$/gm)].map((m) => m[1]), ['let now', 'now', 'now', 'plan']);

  // NEVER SENT — a world of rows that each stay, wait or are refused: four previews and not one call.
  const w = made();
  sub(w, 'sub-noon', 'acct-lunches', '10', 'Noon Tables');
  waiting(w, 'acct-suppers', 600);
  charge(w, 'acct-lunches', 500);
  waiting(w, 'acct-kelp', 700);
  planOn(w, HOME, 'Ferry Club', '7350');
  const text = sheet(
    P('Tide Suppers', '7310', 'KEEP'),                         // stays, and its waiting charge waits on
    P('Salt Lunches', '7320', 'MERGE', '7310 Tide Suppers'),   // amber: it holds a line
    P('Kelp Beds', '7360', 'RETIRE'),                          // amber: it holds a waiting charge
    P('Night Ferry', '7350', 'RETIRE'),                        // amber: it holds a plan
    P('Reef Tolls', '7330', 'YOUR CALL'),                      // amber
    PS('Reef Tolls', '7330', 'Bridge', 'KEEP'),                // amber: its category waits
    PS('Salt Lunches', '7320', 'Noon Tables', 'RETIRE'),       // red: its category retires
    P('Deck Wax', '7999', 'RETIRE'),                           // red: no such account
  );
  const plan = planOf(w, ...text.split('\n').slice(1).map((line) => line.split('\t')));
  assert.deepEqual(plan.rows.map((r) => [r.kind, r.fate.map((part) => part.tone).join(' ')]), [['stay', 'stay'], ['wait', 'wait'], ['wait', 'wait'], ['wait', 'wait'], ['wait', 'wait'], ['wait', 'wait'], ['refused', 'no'], ['refused', 'no']]);
  assert.deepEqual([plan.calls, plan.rows.map((r) => r.calls)], [0, plan.rows.map(() => NO_CALLS)]);
  const before = structuredClone(w);
  const sim = simOf(w);
  const out = await goOf(sim, text);
  assert.deepEqual([madeCalls(sim), previewsAt(sim).length, out.line, sim.flaws], [[], 4, 'Done — 0 added, 0 retired; 0 not done', []]);
  assert.deepEqual(w, before, 'the chart and the books are as they were');
  // And the Go is not there to press on such a preview at all.
  assert.equal(goEnabled({ text, plan }, text, false), false);
});
