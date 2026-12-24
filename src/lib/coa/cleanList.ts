/**
 * ONELIST-02 (Alex, 2026-12-22) — THE CLEAN LIST: one pasted sheet that says, of every account, subcategory and item of the caller's
 * charts, whether it stays, retires or waits on the caller. This file READS it (1) and PLANS it (2): what becomes of each row, in
 * words typed once here, and the calls the Go will make for it (cleanListGo.ts) through the routes the app already has.
 *
 * 1 · THE READER, in two steps.
 *   readCleanList(text) reads what the text alone says: the cap, the split (pasteRows.ts splitPaste), the header — Entity, Category,
 *   Subcategory, Item / Service, Code and Decision, each once, every other column passed over — and each row: its number as the sheet
 *   numbers it (the header is 1), its level, its Entity word (ledger.ts BOOK_WORDS) and its Decision — KEEP, MERGE, RETIRE or YOUR
 *   CALL, exactly; MERGE reads as RETIRE. A row that cannot be read is KEPT with its words; the others are read.
 *   planCleanList places each row in the caller's books before it plans it: the ONE book of its Entity's type, and its CATEGORY's
 *   account — the one whose stored code reads as the row's Code does (planMoney.ts readsAs — '5100' and 'B-5100' alike) and whose name
 *   is the row's Category (subAccounts.ts subAccountNameKey). The same account, subcategory or item listed twice: the later row is
 *   refused. The route answers a text it cannot read before it reads any table.
 *
 * 2 · THE PLAN — planCleanList(list, world), `world` what the preview route reads. An account HOLDS its live lines (an entry of the
 *   caller's that is not a reversal and not reversed — statementsRead.ts), its waiting charges (a bank row waiting in Books whose
 *   latest bank-charge entry was reversed: the entry's line not on the bank's own account says whose it was) and its plans
 *   (chartItems.ts plansOfAccount). Dollars are debits less credits, said as the chart page says money (functionalCurrency.ts
 *   functionalMoneyWords). A row that stays adds itself when it is a subcategory or an item the chart does not hold. A row that
 *   retires waits while its account holds anything, or while a plan uses its subcategory or its item, and says what. A row that is
 *   refused or waits sends nothing.
 *
 * ONELIST-02c (Alex, 2026-12-24): it cleans the chart only — no call here is for a charge, a line or a plan. Until then a row could
 * name where it goes, in a seventh column the list now passes over.
 *
 * THIS FILE IS PURE: no Prisma, no fetch, no React, no clock. It writes nothing and asks nothing.
 */
import { bankSideOf } from '@/lib/books/bankSide';
import { functionalMoneyWords } from '@/lib/books/functionalCurrency';
import { itemCodeOf, plansOfAccount, plansUsing, type BookPlans } from '@/lib/coa/chartItems';
import { renderCode } from '@/lib/coa/scheme';
import { SUB_CODES_USED_UP_WORDS, nextSubCode, subAccountNameKey } from '@/lib/coa/subAccounts';
import { BOOK_WORDS } from '@/lib/operations/ledger';
import { NOTHING_PASTED_WORDS, NO_ROW_WORDS, splitPaste } from '@/lib/operations/pasteRows';
import { readsAs } from '@/lib/operations/planMoney';
import { BLANK } from '@/lib/table/words';

// ── THE SMALL WORDS ──────────────────────────────────────────────────────────

/** A cell as it is read: trimmed, inner whitespace one space (pasteRows.ts reads a cell the same way). */
const clean = (cell: string): string => cell.trim().replace(/\s+/g, ' ');
/** Two head words, or two book words, are one when cleaned and lower-cased they are equal. */
const wordKey = (text: string): string => clean(text).toLowerCase();
/** A count with thousands separators. */
const counted = (n: number): string => n.toLocaleString('en-US');
/** "1 line" · "3 lines". */
const some = (n: number, one: string, many: string): string => `${counted(n)} ${n === 1 ? one : many}`;
/** "A" · "A or B" · "A, B or C". */
const orList = (words: readonly string[]): string => (words.length <= 1 ? words.join('') : `${words.slice(0, -1).join(', ')} or ${words[words.length - 1]}`);
/** "A" · "A and B" · "A, B and C". */
const andList = (words: readonly string[]): string => (words.length <= 1 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`);

// ── 1 · THE READER ───────────────────────────────────────────────────────────

/**
 * THE CAP. A clean list is a few hundred rows — tens of thousands of characters. The text is split cell by cell and every row read
 * and planned in ONE request, so its length bounds that request's work and its answer; a million characters is far more than any
 * chart's list, and a paste longer than that is not one. It is refused before anything is split.
 */
export const CLEAN_LIST_MAX_CHARS = 1_000_000;
export const tooLongWords = (chars: number): string => `the paste is ${counted(chars)} characters — a clean list holds at most ${counted(CLEAN_LIST_MAX_CHARS)}`;
/** What the route says of a body whose text is not a string. */
export const CLEAN_LIST_TEXT_WORDS = 'text must be the pasted list';

/** The heads the list is read by — each once; any other head is passed over. */
export const CLEAN_HEADS = ['Entity', 'Category', 'Subcategory', 'Item / Service', 'Code', 'Decision'] as const;
export type CleanHead = (typeof CLEAN_HEADS)[number];
export const cleanHeadTwiceWords = (head: CleanHead): string => `the header row has "${head}" twice`;
export const cleanHeadsMissingWords = (heads: readonly CleanHead[]): string => `the first row must be the list's header row — it has no ${heads.map((head) => `"${head}"`).join(', ')}`;

/** The words a Decision cell may hold, exactly. */
export const CLEAN_DECISIONS = ['KEEP', 'MERGE', 'RETIRE', 'YOUR CALL'] as const;
/** What a Decision reads as: MERGE reads as RETIRE. */
export type CleanDecision = Exclude<(typeof CLEAN_DECISIONS)[number], 'MERGE'>;
export type CleanLevel = 'category' | 'subcategory' | 'item';

/** The Entity words, in the books' own order (ledger.ts BOOK_WORDS). */
const BOOK_WORD_LIST: readonly string[] = Object.values(BOOK_WORDS);
/** The book type an Entity word names, or null. */
const entityTypeOf = (word: string): string | null => {
  const found = Object.entries(BOOK_WORDS).find(([, bookWord]) => wordKey(bookWord) === wordKey(word));
  return found === undefined ? null : found[0];
};
/** The decision a Decision cell reads as, or null: not one of the four words. */
const decisionOf = (cell: string): CleanDecision | null => {
  const word = CLEAN_DECISIONS.find((one) => one === cell);
  if (word === undefined) return null;
  return word === 'MERGE' ? 'RETIRE' : word;
};

export const OFF_CHART_WORDS = 'no Category — stays off the chart';
export const notABookWords = (word: string): string => (word === '' ? `no Entity — ${orList(BOOK_WORD_LIST)}` : `"${word}" is not a book — ${orList(BOOK_WORD_LIST)}`);
export const ITEM_NEEDS_SUBCATEGORY_WORDS = 'an Item / Service needs its Subcategory';
export const CATEGORY_NEEDS_CODE_WORDS = 'a Category needs its Code';
export const CODE_NEEDS_CATEGORY_WORDS = 'a Code needs its Category';
export const notADecisionWords = (cell: string): string => `the Decision is ${cell === '' ? 'blank' : `"${cell}"`} — ${orList(CLEAN_DECISIONS)}, exactly`;
/** The mark between the levels of a path. */
export const LEVEL_MARK = '›';

/** One row of the list as its text reads. `refusal` is why it cannot be read, in words; null when it can. */
export interface CleanRow {
  /** Its number as the sheet numbers it — the header is 1. */
  readonly row: number;
  readonly entity: string;
  readonly category: string;
  readonly subcategory: string;
  readonly item: string;
  readonly code: string;
  readonly decisionCell: string;
  /** Item when Item / Service is filled, else subcategory when Subcategory is, else category. */
  readonly level: CleanLevel;
  /** No Category and no Code: a plan with no Category — it stays off the chart, whatever its decision. */
  readonly off: boolean;
  readonly entityType: string | null;
  readonly decision: CleanDecision | null;
  readonly refusal: string | null;
}
export interface CleanList {
  readonly rows: readonly CleanRow[];
}
export type CleanListRead =
  | ({ readonly ok: true } & CleanList)
  | { readonly ok: false; readonly status: 400 | 413; readonly words: string };

type Read<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly words: string };
const no = (words: string): { readonly ok: false; readonly words: string } => ({ ok: false, words });

type Cells = Pick<CleanRow, 'entity' | 'category' | 'subcategory' | 'item' | 'code' | 'decisionCell'>;

/** One row, read from its cells alone — its first refusal, in the order the rule gives them. */
function readRow(row: number, cells: Cells): CleanRow {
  const level: CleanLevel = cells.item !== '' ? 'item' : cells.subcategory !== '' ? 'subcategory' : 'category';
  if (cells.category === '' && cells.code === '') return { row, ...cells, level, off: true, entityType: null, decision: null, refusal: null };
  const entityType = entityTypeOf(cells.entity);
  const decision = decisionOf(cells.decisionCell);
  let refusal: string | null = null;
  if (entityType === null) refusal = notABookWords(cells.entity);
  else if (cells.item !== '' && cells.subcategory === '') refusal = ITEM_NEEDS_SUBCATEGORY_WORDS;
  else if (cells.code === '') refusal = CATEGORY_NEEDS_CODE_WORDS;
  else if (cells.category === '') refusal = CODE_NEEDS_CATEGORY_WORDS;
  else if (decision === null) refusal = notADecisionWords(cells.decisionCell);
  return { row, ...cells, level, off: false, entityType, decision, refusal };
}

/**
 * THE READER, of the text alone. More than CLEAN_LIST_MAX_CHARS: refused (413) before anything is split. Then the split; nothing
 * pasted, an unclosed quote, a header that lacks one of the heads or holds one twice, a header with no row under it: refused (400)
 * in their words. Else every row under the header that holds anything under those heads, each with its number and — where it cannot
 * be read — its words.
 */
export function readCleanList(text: string): CleanListRead {
  if (text.length > CLEAN_LIST_MAX_CHARS) return { ok: false, status: 413, words: tooLongWords(text.length) };
  const refuse = (words: string): CleanListRead => ({ ok: false, status: 400, words });
  const split = splitPaste(text);
  if (!split.ok) return refuse(split.words);
  const rows = split.rows.map((cells) => cells.map(clean));
  const headerAt = rows.findIndex((cells) => cells.some((cell) => cell !== ''));
  if (headerAt === -1) return refuse(NOTHING_PASTED_WORDS);
  const header = rows[headerAt].map(wordKey);
  const at = new Map<CleanHead, number>();
  const missing: CleanHead[] = [];
  for (const head of CLEAN_HEADS) {
    const found = header.flatMap((cell, i) => (cell === wordKey(head) ? [i] : []));
    if (found.length > 1) return refuse(cleanHeadTwiceWords(head));
    if (found.length === 0) missing.push(head); else at.set(head, found[0]);
  }
  if (missing.length > 0) return refuse(cleanHeadsMissingWords(missing));
  const out: CleanRow[] = [];
  for (let i = headerAt + 1; i < rows.length; i += 1) {
    const cells = rows[i];
    // A row shorter than the header ends in blank cells.
    const cell = (head: CleanHead): string => cells[at.get(head) as number] ?? '';
    // Blank under every head the list is read by: no row, whatever the columns passed over hold.
    if (CLEAN_HEADS.every((head) => cell(head) === '')) continue;
    out.push(readRow(i - headerAt + 1, {
      entity: cell('Entity'), category: cell('Category'), subcategory: cell('Subcategory'), item: cell('Item / Service'),
      code: cell('Code'), decisionCell: cell('Decision'),
    }));
  }
  if (out.length === 0) return refuse(NO_ROW_WORDS);
  return { ok: true, rows: out };
}

// ── 2 · THE WORLD — what the preview route reads, each table once ─────────────

/** A book of the caller's, with its plans as the plans rules read them (prismaChartItemDb.ts readBookPlans). */
export interface WorldBook {
  readonly id: string;
  readonly name: string;
  readonly entityType: string;
  readonly plans: BookPlans;
}
/** An account, a subcategory and an item of the caller's charts — retired ones too. */
export interface WorldAccount {
  readonly id: string;
  readonly bookId: string;
  readonly code: string;
  readonly name: string;
  readonly retired: boolean;
}
export interface WorldSub {
  readonly id: string;
  readonly accountId: string;
  readonly code: string;
  readonly name: string;
  readonly retired: boolean;
}
export interface WorldItem {
  readonly id: string;
  readonly subId: string;
  readonly code: string;
  readonly name: string;
  readonly retired: boolean;
}
/** A ledger line: its account, D or C, its cents. */
export interface WorldLine {
  readonly accountId: string;
  readonly type: string;
  readonly cents: bigint;
}
/** A journal entry of the caller's with its lines: its source as stored, what reversed it, when it was made. */
export interface WorldEntry {
  readonly id: string;
  readonly source: string;
  readonly sourceId: string | null;
  readonly isReversal: boolean;
  readonly reversedById: string | null;
  readonly createdAt: string;
  readonly lines: readonly WorldLine[];
}
/** A bank row of the caller's: the bank's id for it (what an entry's source_id holds), its status, and its linked account as the bank's side is resolved from it (bankSide.ts). */
export interface WorldBankRow {
  readonly transactionId: string;
  readonly status: string;
  readonly bank: { readonly name: string; readonly accountCode: string | null; readonly entityType: string | null };
}
export interface CleanWorld {
  readonly books: readonly WorldBook[];
  readonly accounts: readonly WorldAccount[];
  readonly subs: readonly WorldSub[];
  readonly items: readonly WorldItem[];
  readonly entries: readonly WorldEntry[];
  readonly bankRows: readonly WorldBankRow[];
}

/** A bank charge's entry, as the commit writes one (journal-entry-service.ts commitPlaidTransaction: source_type, source_id the bank's id for the row). */
export const BANK_CHARGE_SOURCE = 'plaid_txn';
/** A bank row waiting in Books — what a reversal leaves it as (journal-entry-service.ts reversePlaidTransaction). */
export const WAITING_STATUS = 'pending_review';

// ── WHAT THE PLAN ANSWERS ────────────────────────────────────────────────────

/** How one part of a fate is shown: it adds or retires (emerald), it stays (muted), it waits (amber), it is refused (red). */
export type FateTone = 'go' | 'stay' | 'wait' | 'no';
export interface FatePart {
  readonly tone: FateTone;
  readonly words: string;
}
/** What a row counts as: one that stays, retires or waits, a refused row, or a row the list does not name. */
export type RowKind = 'stay' | 'retire' | 'wait' | 'refused' | 'other';

/** ADD: a subcategory under an account, or an item under a subcategory — its name, the code the rule gives it, and both in words. */
export interface AddCall {
  readonly level: 'subcategory' | 'item';
  readonly accountId: string;
  /** An item's subcategory: its id once it is on the chart; null while this plan still adds it. */
  readonly subAccountId: string | null;
  readonly name: string;
  readonly code: string;
  /** Its place in the order the plan took codes in — the Go adds in this order, so the one code rule answers each its own. */
  readonly order: number;
  readonly words: string;
}
/** RETIRE: an account, a subcategory or an item that holds nothing. */
export interface RetireCall {
  readonly level: CleanLevel;
  readonly id: string;
  readonly words: string;
}
export interface RowCalls {
  readonly adds: readonly AddCall[];
  readonly retire: RetireCall | null;
}
/** One row of the preview: a row of the list (its number), or one the list does not name (null). Words and counts alone — it goes on the wire as it is. */
export interface CleanPlanRow {
  readonly row: number | null;
  readonly code: string;
  readonly path: string;
  readonly decision: string;
  readonly kind: RowKind;
  readonly fate: readonly FatePart[];
  readonly lines: string;
  readonly calls: RowCalls;
}
export interface CleanListPlan {
  readonly read: string;
  readonly counts: readonly string[];
  readonly rows: readonly CleanPlanRow[];
  readonly others: readonly CleanPlanRow[];
  /** How many calls the Go has to make — none, and there is nothing to press. */
  readonly calls: number;
}

// ── THE WORDS OF THE PLAN — each typed once ──────────────────────────────────

export const noBookWords = (word: string): string => `you have no ${word} book`;
export const twoBooksWords = (word: string): string => `you have more than one ${word} book — a row reads into one`;
export const noAccountWords = (code: string, book: string): string => `no account of ${book} reads as ${code}`;
export const twoAccountsWords = (code: string, book: string): string => `two accounts of ${book} read as ${code}`;
export const CODE_NAME_WORDS = 'the code and the name are different accounts';
export const listedTwiceWords = (row: number): string => `row ${counted(row)} lists it`;

export const STAYS_WORDS = 'stays';
export const RETIRES_WORDS = 'retires';
export const ALREADY_RETIRED_WORDS = 'already retired';
export const NOT_ON_CHART_WORDS = 'not on the chart — nothing to retire';
export const WAITING_ON_YOU_WORDS = 'waiting on you';
export const ON_CHART_WORDS = 'on the chart';
export const ON_CHART_RETIRED_WORDS = 'on the chart, retired';
export const ADDED_WORDS = 'added to the chart';
export const NOT_IN_LIST_WORDS = 'not in your list — stays as it is';

const linesCount = (n: number): string => some(n, 'line', 'lines');
const chargesCount = (n: number): string => some(n, 'waiting charge', 'waiting charges');
const plansCount = (n: number): string => some(n, 'plan', 'plans');

export const linesWords = (n: number, money: string): string => (n === 0 ? BLANK : `${linesCount(n)} (${money})`);
export const plansCountWords = (n: number): string => plansCount(n);
/** What an account that retires still holds — the parts that are not zero. */
export const holdsWords = (lines: number, charges: number, plans: number): string => {
  const held = [...(lines === 0 ? [] : [linesCount(lines)]), ...(charges === 0 ? [] : [chargesCount(charges)]), ...(plans === 0 ? [] : [plansCount(plans)])];
  return `holds ${andList(held)} — it retires once it holds none`;
};
export const plansUseItWords = (n: number): string => `${plansCount(n)} ${n === 1 ? 'uses' : 'use'} it — it retires once none does`;
export const parentWaitsWords = (level: 'category' | 'subcategory'): string => `its ${level} waits on you`;
export const parentUnreadWords = (level: 'category' | 'subcategory', row: number): string => `its ${level}'s row ${counted(row)} cannot be read`;
export const parentRetiresWords = (level: 'category' | 'subcategory'): string => `its ${level} retires — list it under one that stays`;
export const parentRetiredWords = (level: 'category' | 'subcategory', name: string): string => `its ${level} ${name} is retired — restore it first`;
export const noSubcategoryWords = (name: string): string => `its subcategory ${name} is not on the chart and no row adds it`;

export const readWords = (rows: number, accounts: number, subcategories: number, items: number): string =>
  `Read ${some(rows, 'row', 'rows')} — ${some(accounts, 'account', 'accounts')}, ${some(subcategories, 'subcategory', 'subcategories')}, ${some(items, 'item', 'items')}.`;
export const unplacedWords = (n: number): string => `${chargesCount(n)} not placed — ${n === 1 ? 'its' : 'their'} entry has no one line off the bank's own account`;

// ── THE CHART, AS THE PLAN LOOKS THINGS UP ───────────────────────────────────

function groupBy<T>(rows: readonly T[], keyOf: (row: T) => string): Map<string, T[]> {
  const out = new Map<string, T[]>();
  for (const row of rows) {
    const key = keyOf(row);
    const held = out.get(key);
    if (held === undefined) out.set(key, [row]); else held.push(row);
  }
  return out;
}

/** A name as a row gives it, its key, and what the chart holds under that key — or null. */
interface SubRef { readonly name: string; readonly key: string; readonly on: WorldSub | null }
interface ItemRef { readonly name: string; readonly key: string; readonly on: WorldItem | null }
/** What a row names: its book, its category's account, and its own subcategory and item. */
interface Spot { readonly book: WorldBook; readonly account: WorldAccount; readonly sub: SubRef | null; readonly item: ItemRef | null }
/** A row placed in the caller's books — or not: `refusal` is the reader's, the placing's, or "row N lists it". */
interface Placed {
  readonly read: CleanRow;
  readonly spot: Spot | null;
  readonly refusal: string | null;
  /** A later row of what an earlier row lists: it holds nothing in the plan's index. */
  readonly twice: boolean;
}

const SEP = '\u0000';
const subKeyOf = (account: WorldAccount, sub: { readonly key: string }): string => `${account.id}${SEP}${sub.key}`;
const itemKeyOf = (account: WorldAccount, sub: { readonly key: string }, item: { readonly key: string }): string => `${account.id}${SEP}${sub.key}${SEP}${item.key}`;

interface Chart {
  readonly booksOfType: (entityType: string) => readonly WorldBook[];
  readonly accountsOf: (bookId: string) => readonly WorldAccount[];
  readonly subsOf: (accountId: string) => readonly WorldSub[];
  readonly itemsOf: (subId: string) => readonly WorldItem[];
  readonly subRef: (account: WorldAccount, name: string) => SubRef;
  readonly itemRef: (sub: SubRef, name: string) => ItemRef;
}

function chartOf(world: CleanWorld): Chart {
  const books = groupBy(world.books, (book) => book.entityType);
  const accounts = groupBy(world.accounts, (account) => account.bookId);
  const subs = groupBy(world.subs, (sub) => sub.accountId);
  const items = groupBy(world.items, (item) => item.subId);
  const subsOf = (accountId: string): readonly WorldSub[] => subs.get(accountId) ?? [];
  const itemsOf = (subId: string): readonly WorldItem[] => items.get(subId) ?? [];
  return {
    booksOfType: (entityType) => books.get(entityType) ?? [],
    accountsOf: (bookId) => accounts.get(bookId) ?? [],
    subsOf,
    itemsOf,
    subRef: (account, name) => {
      const key = subAccountNameKey(name);
      return { name, key, on: subsOf(account.id).find((sub) => subAccountNameKey(sub.name) === key) ?? null };
    },
    itemRef: (sub, name) => {
      const key = subAccountNameKey(name);
      return { name, key, on: sub.on === null ? null : itemsOf(sub.on.id).find((item) => subAccountNameKey(item.name) === key) ?? null };
    },
  };
}

/** The accounts of a book whose stored code reads as a typed one does (readsAs) — none when the typed code cannot be read in that book. */
function accountsReading(chart: Chart, book: WorldBook, typed: string): readonly WorldAccount[] {
  const want = readsAs(typed, book.entityType);
  return want === null ? [] : chart.accountsOf(book.id).filter((account) => readsAs(account.code, book.entityType) === want);
}

/** A row's book and its category's account, and its own subcategory and item — or why not. */
function spotOf(read: CleanRow, chart: Chart): Read<Spot> {
  if (read.entityType === null || read.code === '' || read.category === '') {
    // The reader refuses every row with no book, no Code or no Category (readRow): one that comes here unrefused is a fault, thrown by name.
    if (read.refusal === null) throw new Error(`cleanList: row ${read.row} has no book, no Code or no Category and was not refused — the reader refuses each`);
    return no(read.refusal);
  }
  const books = chart.booksOfType(read.entityType);
  if (books.length === 0) return no(noBookWords(read.entity));
  if (books.length > 1) return no(twoBooksWords(read.entity));
  const book = books[0];
  const found = accountsReading(chart, book, read.code);
  if (found.length === 0) return no(noAccountWords(read.code, book.name));
  if (found.length > 1) return no(twoAccountsWords(read.code, book.name));
  const account = found[0];
  if (subAccountNameKey(account.name) !== subAccountNameKey(read.category)) return no(CODE_NAME_WORDS);
  const sub = read.subcategory === '' ? null : chart.subRef(account, read.subcategory);
  const item = read.item === '' || sub === null ? null : chart.itemRef(sub, read.item);
  return { ok: true, value: { book, account, sub, item } };
}

/** What a row is the row OF — its account, its subcategory under it, or its item under that — as one key; null when it names none at its level. */
function identityOf(level: CleanLevel, spot: Spot): string | null {
  if (level === 'category') return `category${SEP}${spot.account.id}`;
  if (spot.sub === null) return null;
  if (level === 'subcategory') return `subcategory${SEP}${subKeyOf(spot.account, spot.sub)}`;
  return spot.item === null ? null : `item${SEP}${itemKeyOf(spot.account, spot.sub, spot.item)}`;
}

/** Every row placed: its spot, and the rules of the reader that need the chart. The same thing listed twice: the later row refused. */
function placeRows(list: CleanList, chart: Chart): Placed[] {
  const seen = new Map<string, number>();
  return list.rows.map((read): Placed => {
    if (read.off) return { read, spot: null, refusal: null, twice: false };
    const spotted = spotOf(read, chart);
    const spot = spotted.ok ? spotted.value : null;
    let refusal = read.refusal ?? (spotted.ok ? null : spotted.words);
    let twice = false;
    const key = spot === null ? null : identityOf(read.level, spot);
    if (key !== null) {
      const first = seen.get(key);
      if (first === undefined) seen.set(key, read.row);
      else { twice = true; if (refusal === null) refusal = listedTwiceWords(first); }
    }
    return { read, spot, refusal, twice };
  });
}

// ── WHAT AN ACCOUNT HOLDS ────────────────────────────────────────────────────

/** What stands on an account: how many live lines, their cents (debits less credits), and how many waiting charges. */
interface Held { lines: number; cents: bigint; charges: number }

/** A line's cents, debits less credits. */
const signedCents = (line: WorldLine): bigint => {
  if (line.type === 'D') return line.cents;
  if (line.type === 'C') return -line.cents;
  throw new Error(`cleanList: a ledger line's type is ${JSON.stringify(line.type)} — a line is a debit (D) or a credit (C)`);
};

/**
 * EVERY ACCOUNT'S LINES AND WAITING CHARGES, in one pass over the entries and one over the bank rows.
 *   · A LIVE LINE: a line of an entry that is not a reversal and not reversed (statementsRead.ts :112–:118).
 *   · THE BANK'S OWN ACCOUNT of a bank row: its linked account's code in the book of its entity type, as the commit resolves it
 *     (bankSide.ts bankSideOf; journal-entry-service.ts :225–:229). A bank charge's CATEGORY LINE is its entry's one line off that
 *     account, when one line is on it; when that cannot be told, the entry has none.
 *   · A WAITING CHARGE: a bank row waiting in Books, with no live bank-charge entry, whose LATEST one (by created_at, then id) is
 *     reversed — held by that entry's category line's account. One whose entry has no category line is counted `unplaced`.
 */
function holdingsOf(world: CleanWorld): { readonly of: (accountId: string) => Readonly<Held>; readonly unplaced: number } {
  const bankBooks = world.books.map((book) => ({ id: book.id, entity_type: book.entityType }));
  const accountAt = new Map(world.accounts.map((account) => [`${account.bookId}${SEP}${account.code}`, account.id]));
  const held = new Map<string, Held>();
  const of = (accountId: string): Held => {
    let one = held.get(accountId);
    if (one === undefined) { one = { lines: 0, cents: BigInt(0), charges: 0 }; held.set(accountId, one); }
    return one;
  };
  const categoryLineOf = (entry: WorldEntry, row: WorldBankRow): WorldLine | null => {
    const side = bankSideOf(row.bank, bankBooks);
    const bankAccount = side.ok ? accountAt.get(`${side.entityId}${SEP}${side.accountCode}`) : undefined;
    if (bankAccount === undefined) return null;
    const off = entry.lines.filter((line) => line.accountId !== bankAccount);
    return off.length === 1 && entry.lines.length === 2 ? off[0] : null;
  };
  const live = (entry: WorldEntry): boolean => !entry.isReversal && entry.reversedById === null;
  const chargesOf = new Map<string, WorldEntry[]>();
  for (const entry of world.entries) {
    if (entry.source === BANK_CHARGE_SOURCE && entry.sourceId !== null) {
      const of = chargesOf.get(entry.sourceId);
      if (of === undefined) chargesOf.set(entry.sourceId, [entry]); else of.push(entry);
    }
    if (!live(entry)) continue;
    for (const line of entry.lines) {
      const on = of(line.accountId);
      on.lines += 1;
      on.cents += signedCents(line);
    }
  }
  let unplaced = 0;
  for (const row of world.bankRows) {
    if (row.status !== WAITING_STATUS) continue;
    const entries = chargesOf.get(row.transactionId) ?? [];
    if (entries.length === 0 || entries.some(live)) continue;
    const latest = entries.reduce((a, b) => (b.createdAt > a.createdAt || (b.createdAt === a.createdAt && b.id > a.id) ? b : a));
    if (latest.reversedById === null) continue;
    const line = categoryLineOf(latest, row);
    if (line === null) { unplaced += 1; continue; }
    of(line.accountId).charges += 1;
  }
  return { of, unplaced };
}

// ── THE PLAN ─────────────────────────────────────────────────────────────────

/** A row's plan while it is made. */
interface Draft {
  kind: RowKind;
  fate: FatePart[];
  retire: RetireCall | null;
  adds: AddCall[];
  /** A KEEP row of a subcategory or an item the chart does not hold: the row adds itself. */
  addsItself: boolean;
}
const part = (tone: FateTone, words: string): FatePart => ({ tone, words });
const draftOf = (kind: RowKind, fate: FatePart[]): Draft => ({ kind, fate, retire: null, adds: [], addsItself: false });
const refusedDraft = (words: string): Draft => draftOf('refused', [part('no', words)]);
const waitDraft = (words: string): Draft => draftOf('wait', [part('wait', words)]);

const byCode = (a: { readonly code: string }, b: { readonly code: string }): number => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0);
const byName = (a: { readonly name: string }, b: { readonly name: string }): number => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);

/**
 * THE PLAN. Every row of the list gets its fate, in words, and the calls the Go will make for it; then the rows the list does not
 * name; then the counts. Nothing here is written anywhere: the plan is what a Preview answers.
 */
export function planCleanList(list: CleanList, world: CleanWorld): CleanListPlan {
  const chart = chartOf(world);
  const placed = placeRows(list, chart);
  const holdings = holdingsOf(world);

  // The one row of each account, subcategory and item the list names.
  const rowOfAccount = new Map<string, Placed>();
  const rowOfSub = new Map<string, Placed>();
  const rowOfItem = new Map<string, Placed>();
  for (const p of placed) {
    if (p.spot === null || p.twice) continue;
    if (p.read.level === 'category') rowOfAccount.set(p.spot.account.id, p);
    else if (p.spot.sub !== null && p.read.level === 'subcategory') rowOfSub.set(subKeyOf(p.spot.account, p.spot.sub), p);
    else if (p.spot.sub !== null && p.spot.item !== null) rowOfItem.set(itemKeyOf(p.spot.account, p.spot.sub, p.spot.item), p);
  }

  const accountWords = (book: WorldBook, account: WorldAccount): string => `${renderCode(account.code, book.entityType)} ${account.name}`;
  /** A subcategory's name as the chart holds it, else as its own row writes it, else as the row that names it does. */
  const subNameOf = (account: WorldAccount, sub: SubRef): string => sub.on?.name ?? rowOfSub.get(subKeyOf(account, sub))?.read.subcategory ?? sub.name;

  // ── A CATEGORY ROW ──
  const planCategory = (p: Placed, spot: Spot): Draft => {
    const { book, account } = spot;
    const decision = p.read.decision as CleanDecision;
    if (decision === 'YOUR CALL') return waitDraft(WAITING_ON_YOU_WORDS);
    if (decision === 'KEEP') return draftOf('stay', [part('stay', STAYS_WORDS)]);
    // RETIRE. One retired already is said so, whatever it still holds; else one that holds anything waits, said with what.
    if (account.retired) return draftOf('retire', [part('stay', ALREADY_RETIRED_WORDS)]);
    const held = holdings.of(account.id);
    const plans = plansOfAccount(book.plans, account.code).count;
    if (held.lines > 0 || held.charges > 0 || plans > 0) return waitDraft(holdsWords(held.lines, held.charges, plans));
    const retiring = draftOf('retire', [part('go', RETIRES_WORDS)]);
    retiring.retire = { level: 'category', id: account.id, words: accountWords(book, account) };
    return retiring;
  };

  // ── A SUBCATEGORY OR AN ITEM ROW ──
  const drafts = new Map<Placed, Draft>();
  const planLower = (p: Placed, spot: Spot, sub: SubRef): Draft => {
    const { book, account, item } = spot;
    const decision = p.read.decision as CleanDecision;
    // Its parents' rows first: under one that waits or cannot be read, it waits; under one the list retires, it is refused.
    const above: { readonly level: 'category' | 'subcategory'; readonly row: Placed | undefined }[] = [{ level: 'category', row: rowOfAccount.get(account.id) }];
    if (item !== null) above.push({ level: 'subcategory', row: rowOfSub.get(subKeyOf(account, sub)) });
    for (const { level, row } of above) {
      if (row === undefined) continue;
      if (row.refusal !== null) return waitDraft(parentUnreadWords(level, row.read.row));
      if (row.read.decision === 'RETIRE') return refusedDraft(parentRetiresWords(level));
      if (row.read.decision === 'YOUR CALL') return waitDraft(parentWaitsWords(level));
    }
    const uses = plansUsing(book.plans, { accountCode: account.code, subName: sub.name, itemName: item === null ? null : item.name });
    const on = item === null ? sub.on : item.on;
    if (decision === 'YOUR CALL') {
      const waiting = waitDraft(WAITING_ON_YOU_WORDS);
      waiting.fate.push(part('wait', plansCountWords(uses)));
      return waiting;
    }
    if (decision === 'KEEP') {
      if (on !== null) return draftOf('stay', [part('stay', on.retired ? ON_CHART_RETIRED_WORDS : ON_CHART_WORDS), part('stay', plansCountWords(uses))]);
      // Added — under what the chart holds, active, or under a subcategory its own row adds.
      if (account.retired) return refusedDraft(parentRetiredWords('category', accountWords(book, account)));
      if (item !== null) {
        if (sub.on !== null && sub.on.retired) return refusedDraft(parentRetiredWords('subcategory', sub.on.name));
        const subRow = rowOfSub.get(subKeyOf(account, sub));
        if (sub.on === null && (subRow === undefined || drafts.get(subRow)?.addsItself !== true)) return refusedDraft(noSubcategoryWords(sub.name));
      }
      const adding = draftOf('stay', [part('go', ADDED_WORDS), part('stay', plansCountWords(uses))]);
      adding.addsItself = true;
      return adding;
    }
    // RETIRE: one the chart does not hold, or holds retired, is said so; one a plan uses waits, said with how many.
    if (on === null) return draftOf('retire', [part('stay', NOT_ON_CHART_WORDS)]);
    if (on.retired) return draftOf('retire', [part('stay', ALREADY_RETIRED_WORDS)]);
    if (uses > 0) return waitDraft(plansUseItWords(uses));
    const retiring = draftOf('retire', [part('go', RETIRES_WORDS)]);
    retiring.retire = { level: p.read.level, id: on.id, words: [accountWords(book, account), ...(item === null ? [] : [subNameOf(account, sub)]), on.name].join(` ${LEVEL_MARK} `) };
    return retiring;
  };

  // Categories, then subcategories, then items: an item's row reads what its subcategory's row does.
  const planned = (level: CleanLevel): void => {
    for (const p of placed) {
      if (p.read.level !== level) continue;
      if (p.read.off) drafts.set(p, draftOf('stay', [part('stay', OFF_CHART_WORDS)]));
      else if (p.refusal !== null) drafts.set(p, refusedDraft(p.refusal));
      // A row with no place is refused where it is placed (placeRows): one that comes here unrefused is a fault, thrown by name.
      else if (p.spot === null) throw new Error(`cleanList: row ${p.read.row} has no place and was not refused — a row that cannot be placed is refused`);
      else if (level === 'category') drafts.set(p, planCategory(p, p.spot));
      else if (p.spot.sub === null) drafts.set(p, refusedDraft(ITEM_NEEDS_SUBCATEGORY_WORDS));
      else drafts.set(p, planLower(p, p.spot, p.spot.sub));
    }
  };
  planned('category');
  planned('subcategory');
  planned('item');
  const draftFor = (p: Placed): Draft => {
    const draft = drafts.get(p);
    if (draft === undefined) throw new Error(`cleanList: row ${p.read.row} was not planned — every row of the list is`);
    return draft;
  };

  // ── ADDED, AND THEIR CODES ── by the one code rule (nextSubCode) over what the parent holds: the list's own KEEP rows, the
  // subcategories and then the items, each in the list's order. A row that retires or waits gets no code.
  const codesUnder = new Map<string, string[]>();
  const codesOf = (key: string, held: () => string[]): string[] => {
    let codes = codesUnder.get(key);
    if (codes === undefined) { codes = held(); codesUnder.set(key, codes); }
    return codes;
  };
  const newSubs = new Map<string, string>();
  const newItems = new Map<string, string>();
  let taken = 0;
  const nextOrder = (): number => { taken += 1; return taken; };
  const subCodeOf = (account: WorldAccount, sub: SubRef): string | null => sub.on?.code ?? newSubs.get(subKeyOf(account, sub)) ?? null;
  const itemCodeFor = (account: WorldAccount, sub: SubRef, item: ItemRef): string | null => item.on?.code ?? newItems.get(itemKeyOf(account, sub, item)) ?? null;
  /** The add of a subcategory under an account, its code taken — or the words of a level with no code left. */
  const addSub = (book: WorldBook, account: WorldAccount, sub: SubRef, name: string): AddCall | string => {
    const codes = codesOf(`account${SEP}${account.id}`, () => chart.subsOf(account.id).map((held) => held.code));
    const code = nextSubCode(codes);
    if (code === null) return SUB_CODES_USED_UP_WORDS(accountWords(book, account));
    codes.push(code);
    newSubs.set(subKeyOf(account, sub), code);
    return { level: 'subcategory', accountId: account.id, subAccountId: null, name, code, order: nextOrder(), words: `${renderCode(account.code, book.entityType)}-${code} ${name}` };
  };
  /** The add of an item under a subcategory that has, or will get, its code. */
  const addItem = (book: WorldBook, account: WorldAccount, sub: SubRef, item: ItemRef, name: string): AddCall | string => {
    const subCode = subCodeOf(account, sub);
    if (subCode === null) return noSubcategoryWords(subNameOf(account, sub));
    const codes = sub.on !== null ? codesOf(`sub${SEP}${sub.on.id}`, () => chart.itemsOf((sub.on as WorldSub).id).map((held) => held.code)) : codesOf(`new${SEP}${subKeyOf(account, sub)}`, () => []);
    const code = nextSubCode(codes);
    if (code === null) return SUB_CODES_USED_UP_WORDS(`${renderCode(account.code, book.entityType)}-${subCode} ${subNameOf(account, sub)}`);
    codes.push(code);
    newItems.set(itemKeyOf(account, sub, item), code);
    return { level: 'item', accountId: account.id, subAccountId: sub.on === null ? null : sub.on.id, name, code, order: nextOrder(), words: `${itemCodeOf({ entityType: book.entityType, accountCode: account.code, subCode, itemCode: code })} ${name}` };
  };
  for (const level of ['subcategory', 'item'] as const) {
    for (const p of placed) {
      const draft = draftFor(p);
      if (p.read.level !== level || !draft.addsItself || p.spot === null || p.spot.sub === null) continue;
      const { book, account, sub, item } = p.spot;
      const made = item === null ? addSub(book, account, sub, p.read.subcategory) : addItem(book, account, sub, item, p.read.item);
      if (typeof made === 'string') drafts.set(p, refusedDraft(made)); else draft.adds.push(made);
    }
  }

  // ── THE ROWS ──
  const codeFor = (p: Placed): string => {
    if (p.read.off) return BLANK;
    if (p.spot === null) return p.read.code === '' ? BLANK : p.read.code;
    const { book, account, sub, item } = p.spot;
    const rendered = renderCode(account.code, book.entityType);
    const subCode = sub === null ? null : subCodeOf(account, sub);
    if (sub === null || subCode === null) return rendered;
    const itemCode = item === null ? null : itemCodeFor(account, sub, item);
    return itemCode === null ? `${rendered}-${subCode}` : itemCodeOf({ entityType: book.entityType, accountCode: account.code, subCode, itemCode });
  };
  const pathOf = (read: CleanRow): string => {
    const names = [read.category, read.subcategory, read.item].filter((name) => name !== '');
    return names.length === 0 ? BLANK : names.join(` ${LEVEL_MARK} `);
  };
  const linesOf = (accountId: string): string => { const held = holdings.of(accountId); return linesWords(held.lines, functionalMoneyWords(held.cents)); };
  const NO_CALLS: RowCalls = { adds: [], retire: null };
  const rows = placed.map((p): CleanPlanRow => {
    const draft = draftFor(p);
    return {
      row: p.read.row,
      code: codeFor(p),
      path: pathOf(p.read),
      decision: p.read.decisionCell === '' ? BLANK : p.read.decisionCell,
      kind: draft.kind,
      fate: draft.fate,
      lines: p.spot !== null && p.read.level === 'category' ? linesOf(p.spot.account.id) : BLANK,
      calls: draft.kind === 'refused' || draft.kind === 'wait' ? NO_CALLS : { adds: draft.adds, retire: draft.retire },
    };
  });

  // ── NOT IN YOUR LIST ── every account, subcategory and item of the caller's the list does not name, by book and code.
  const others: CleanPlanRow[] = [];
  const other = (code: string, path: string, lines: string): CleanPlanRow => ({ row: null, code, path, decision: BLANK, kind: 'other', fate: [part('stay', NOT_IN_LIST_WORDS)], lines, calls: NO_CALLS });
  for (const book of [...world.books].sort(byName)) {
    for (const account of [...chart.accountsOf(book.id)].sort(byCode)) {
      const rendered = renderCode(account.code, book.entityType);
      if (!rowOfAccount.has(account.id)) others.push(other(rendered, account.name, linesOf(account.id)));
      for (const sub of [...chart.subsOf(account.id)].sort(byCode)) {
        const subKey = { key: subAccountNameKey(sub.name) };
        if (!rowOfSub.has(subKeyOf(account, subKey))) others.push(other(`${rendered}-${sub.code}`, [account.name, sub.name].join(` ${LEVEL_MARK} `), BLANK));
        for (const item of [...chart.itemsOf(sub.id)].sort(byCode)) {
          if (rowOfItem.has(itemKeyOf(account, subKey, { key: subAccountNameKey(item.name) }))) continue;
          others.push(other(itemCodeOf({ entityType: book.entityType, accountCode: account.code, subCode: sub.code, itemCode: item.code }), [account.name, sub.name, item.name].join(` ${LEVEL_MARK} `), BLANK));
        }
      }
    }
  }

  // ── THE COUNTS ──
  const kindCount = (kind: RowKind): number => rows.filter((row) => row.kind === kind).length;
  const levelCount = (level: CleanLevel): number => list.rows.filter((row) => row.level === level).length;
  const adds = rows.flatMap((row) => row.calls.adds);
  const stay = kindCount('stay');
  const retire = kindCount('retire');
  const wait = kindCount('wait');
  const counts = [
    `${counted(stay)} ${stay === 1 ? 'stays' : 'stay'}`,
    `${counted(retire)} ${retire === 1 ? 'retires' : 'retire'}`,
    `${counted(wait)} ${wait === 1 ? 'waits' : 'wait'} on you`,
    `${counted(kindCount('refused'))} refused`,
    `${some(adds.filter((call) => call.level === 'subcategory').length, 'subcategory', 'subcategories')} and ${some(adds.filter((call) => call.level === 'item').length, 'item', 'items')} to add`,
    `${counted(others.length)} not in your list`,
    ...(holdings.unplaced > 0 ? [unplacedWords(holdings.unplaced)] : []),
  ];
  return {
    read: readWords(list.rows.length, levelCount('category'), levelCount('subcategory'), levelCount('item')),
    counts,
    rows,
    others,
    calls: rows.reduce((n, row) => n + row.calls.adds.length + (row.calls.retire === null ? 0 : 1), 0),
  };
}
