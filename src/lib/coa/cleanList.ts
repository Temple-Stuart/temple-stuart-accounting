/**
 * ONELIST-02 (Alex, 2026-12-22) — THE CLEAN LIST: one pasted sheet that says, of every account, subcategory and item of the caller's
 * charts, whether it stays, merges, retires or waits on him. This file READS it (1) and PLANS it (2): what each row's move does, in
 * words typed once here, and the calls the Go will make for it (cleanListGo.ts) through the routes the app already has.
 *
 * 1 · THE READER, in two steps.
 *   readCleanList(text) reads what the text alone says: the cap, the split (pasteRows.ts splitPaste), the header — Entity, Category,
 *   Subcategory, Item / Service, Code, Decision and Goes to, each once — and each row: its number as the sheet numbers it (the header
 *   is 1), its level, its Entity word (ledger.ts BOOK_WORDS), its Decision — KEEP, MERGE, RETIRE or YOUR CALL, exactly — and its Goes
 *   to by the one grammar. A row that cannot be read is KEPT with its words; the others are read.
 *   planCleanList places each row in the caller's books before it plans it: the ONE book of its Entity's type; its CATEGORY's account,
 *   the one whose stored code reads as the row's Code does (planMoney.ts readsAs — '5100' and 'B-5100' alike) and whose name is the
 *   row's Category (subAccounts.ts subAccountNameKey); its Goes to's accounts the same way, in its own book. The same account,
 *   subcategory or item listed twice: the later row is refused. The route answers a text it cannot read before it reads any table.
 *
 * 2 · THE PLAN — planCleanList(list, world), `world` what the preview route reads. An account HOLDS its live lines (an entry of the
 *   caller's that is not a reversal and not reversed — statementsRead.ts), its waiting charges (a bank row waiting in Books whose
 *   latest bank-charge entry was reversed: the entry's line not on the bank's own account says whose it was) and its plans
 *   (chartItems.ts plansOfAccount). Dollars are debits less credits, said as the chart page says money (functionalCurrency.ts
 *   functionalMoneyWords). A line moves as the Books screen moves one — uncommitted, then committed to its target at the charge's own
 *   date — so only a bank charge's category line moves; a waiting charge is committed; an account's plans move whole, all to one
 *   account. A row that is refused or waits sends nothing; a line or a charge in a closed month stays where it is.
 *
 * THIS FILE IS PURE: no Prisma, no fetch, no React, no clock. It writes nothing and asks nothing.
 */
import { isIsoDay } from '@/lib/budget/days';
import { bankSideOf } from '@/lib/books/bankSide';
import { functionalMoneyWords } from '@/lib/books/functionalCurrency';
import { itemCodeOf, plansOfAccount, plansUsing, type DatedBookPlans } from '@/lib/coa/chartItems';
import { renderCode } from '@/lib/coa/scheme';
import { SUB_CODES_USED_UP_WORDS, nextSubCode, subAccountNameKey } from '@/lib/coa/subAccounts';
import { BOOK_WORDS } from '@/lib/operations/ledger';
import { NOTHING_PASTED_WORDS, NO_ROW_WORDS, splitPaste } from '@/lib/operations/pasteRows';
import { readsAs } from '@/lib/operations/planMoney';
import { MONTH_WORDS } from '@/lib/operations/rruleHelpers';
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

/** A 'YYYY-MM-DD' day as the list writes one: "Feb 9 2031" — the month's three letters (rruleHelpers.ts MONTH_WORDS), the day, the year. */
export const cleanDayWords = (day: string): string => `${MONTH_WORDS[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))} ${day.slice(0, 4)}`;
/** A month as a closed one is named: "Feb 2031". */
export const cleanMonthWords = (month: { readonly year: number; readonly month: number }): string => `${MONTH_WORDS[month.month - 1]} ${month.year}`;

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
export const CLEAN_HEADS = ['Entity', 'Category', 'Subcategory', 'Item / Service', 'Code', 'Decision', 'Goes to'] as const;
export type CleanHead = (typeof CLEAN_HEADS)[number];
export const cleanHeadTwiceWords = (head: CleanHead): string => `the header row has "${head}" twice`;
export const cleanHeadsMissingWords = (heads: readonly CleanHead[]): string => `the first row must be the list's header row — it has no ${heads.map((head) => `"${head}"`).join(', ')}`;

export const CLEAN_DECISIONS = ['KEEP', 'MERGE', 'RETIRE', 'YOUR CALL'] as const;
export type CleanDecision = (typeof CLEAN_DECISIONS)[number];
export type CleanLevel = 'category' | 'subcategory' | 'item';

/** The Entity words, in the books' own order (ledger.ts BOOK_WORDS). */
const BOOK_WORD_LIST: readonly string[] = Object.values(BOOK_WORDS);
/** The book type an Entity word names, or null. */
const entityTypeOf = (word: string): string | null => {
  const found = Object.entries(BOOK_WORDS).find(([, bookWord]) => wordKey(bookWord) === wordKey(word));
  return found === undefined ? null : found[0];
};

export const OFF_CHART_WORDS = 'no Category — stays off the chart';
export const notABookWords = (word: string): string => (word === '' ? `no Entity — ${orList(BOOK_WORD_LIST)}` : `"${word}" is not a book — ${orList(BOOK_WORD_LIST)}`);
export const ITEM_NEEDS_SUBCATEGORY_WORDS = 'an Item / Service needs its Subcategory';
export const CATEGORY_NEEDS_CODE_WORDS = 'a Category needs its Code';
export const CODE_NEEDS_CATEGORY_WORDS = 'a Code needs its Category';
export const notADecisionWords = (cell: string): string => `the Decision is ${cell === '' ? 'blank' : `"${cell}"`} — ${orList(CLEAN_DECISIONS)}, exactly`;
export const MERGE_NEEDS_GOES_TO_WORDS = 'MERGE needs a Goes to';
export const KEEP_GOES_TO_WORDS = 'KEEP takes a Goes to only as a split one side of which is itself';
/** The two marks of the grammar: between the levels of a target, and between the two sides of a split. */
export const LEVEL_MARK = '›';
export const SPLIT_MARK = '·';
export const SPLIT_WORDS = `a split is two targets joined by " ${SPLIT_MARK} " — the first ending " before <day>", the second " from <the same day>"`;
export const notADayWords = (typed: string): string => `"${typed}" is not a day — the month's three letters, the day and the year`;
export const splitDaysWords = (before: string, from: string): string => `a split is on one day — this one names ${before} and ${from}`;
export const CATEGORY_TARGET_WORDS = 'a category goes to an account — its code, then its name';
export const targetNoNameWords = (code: string): string => `"${code}" names no account after its code`;
export const TARGET_TOO_DEEP_WORDS = 'a Goes to names an account, a subcategory and an item at most';
export const TARGET_BLANK_PART_WORDS = `a Goes to has a blank name beside a ${LEVEL_MARK}`;

/** One target as typed: a FULL one opens with a code and its account's name; a relative one names a subcategory, an item, or both. */
export interface CleanTarget {
  readonly code: string | null;
  readonly account: string | null;
  readonly subcategory: string | null;
  readonly item: string | null;
}
export type CleanGoesTo =
  | { readonly kind: 'one'; readonly target: CleanTarget }
  | { readonly kind: 'split'; readonly day: string; readonly before: CleanTarget; readonly from: CleanTarget };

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
  readonly goesToCell: string;
  /** Item when Item / Service is filled, else subcategory when Subcategory is, else category. */
  readonly level: CleanLevel;
  /** No Category and no Code: a plan with no Category — it stays off the chart, whatever its decision. */
  readonly off: boolean;
  readonly entityType: string | null;
  readonly decision: CleanDecision | null;
  /** Null: none typed, or a YOUR CALL row's, which is passed over. */
  readonly goesTo: CleanGoesTo | null;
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

/** "Feb 9 2031" → '2031-02-09', or null: not that form, or no such day. */
function readDay(typed: string): string | null {
  const m = /^([A-Za-z]{3}) (\d{1,2}) (\d{4})$/.exec(typed);
  if (m === null) return null;
  const month = MONTH_WORDS.indexOf(m[1]);
  if (month === -1) return null;
  const day = `${m[3]}-${String(month + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
  return isIsoDay(day) ? day : null;
}

/** A code as a target opens with one: four digits, or a letter, a dash and four digits — then a space and the account's name. A name that opens so is read as a full target. */
const FULL_TARGET = /^((?:[A-Za-z]-)?\d{4})(?: (.+))?$/;

/** One target, by the row's level. */
function readTarget(level: CleanLevel, typed: string): Read<CleanTarget> {
  const parts = typed.split(LEVEL_MARK).map(clean);
  if (parts.some((part) => part === '')) return no(TARGET_BLANK_PART_WORDS);
  const full = FULL_TARGET.exec(parts[0]);
  if (full !== null) {
    if (full[2] === undefined) return no(targetNoNameWords(full[1]));
    if (parts.length > 3) return no(TARGET_TOO_DEEP_WORDS);
    return { ok: true, value: { code: full[1], account: full[2], subcategory: parts[1] ?? null, item: parts[2] ?? null } };
  }
  if (level === 'category') return no(CATEGORY_TARGET_WORDS);
  if (parts.length > 2) return no(TARGET_TOO_DEEP_WORDS);
  if (level === 'subcategory') return { ok: true, value: { code: null, account: null, subcategory: parts[0], item: parts[1] ?? null } };
  // An item's: "<item>" in its own subcategory, or "<subcategory> › <item>" in its own category.
  return { ok: true, value: parts.length === 1 ? { code: null, account: null, subcategory: null, item: parts[0] } : { code: null, account: null, subcategory: parts[0], item: parts[1] } };
}

/** A row's Goes to, by its level and its decision. */
function readGoesTo(level: CleanLevel, decision: CleanDecision, cell: string): Read<CleanGoesTo | null> {
  if (decision === 'YOUR CALL') return { ok: true, value: null };
  if (cell === '') return decision === 'MERGE' ? no(MERGE_NEEDS_GOES_TO_WORDS) : { ok: true, value: null };
  // A split is a category row's alone; a lower row's cell is one target, whatever it holds.
  const sides = level === 'category' ? cell.split(SPLIT_MARK).map(clean) : [cell];
  if (decision === 'KEEP' && sides.length !== 2) return no(KEEP_GOES_TO_WORDS);
  if (sides.length === 1) {
    const target = readTarget(level, sides[0]);
    return target.ok ? { ok: true, value: { kind: 'one', target: target.value } } : target;
  }
  if (sides.length !== 2) return no(SPLIT_WORDS);
  const before = /^(.+) before (.+)$/.exec(sides[0]);
  const from = /^(.+) from (.+)$/.exec(sides[1]);
  if (before === null || from === null) return no(SPLIT_WORDS);
  const beforeDay = readDay(before[2]);
  if (beforeDay === null) return no(notADayWords(before[2]));
  const fromDay = readDay(from[2]);
  if (fromDay === null) return no(notADayWords(from[2]));
  if (beforeDay !== fromDay) return no(splitDaysWords(cleanDayWords(beforeDay), cleanDayWords(fromDay)));
  const first = readTarget(level, before[1]);
  if (!first.ok) return first;
  const second = readTarget(level, from[1]);
  if (!second.ok) return second;
  return { ok: true, value: { kind: 'split', day: beforeDay, before: first.value, from: second.value } };
}

type Cells = Pick<CleanRow, 'entity' | 'category' | 'subcategory' | 'item' | 'code' | 'decisionCell' | 'goesToCell'>;

/** One row, read from its cells alone — its first refusal, in the order the rule gives them. */
function readRow(row: number, cells: Cells): CleanRow {
  const level: CleanLevel = cells.item !== '' ? 'item' : cells.subcategory !== '' ? 'subcategory' : 'category';
  if (cells.category === '' && cells.code === '') return { row, ...cells, level, off: true, entityType: null, decision: null, goesTo: null, refusal: null };
  const entityType = entityTypeOf(cells.entity);
  const decision = CLEAN_DECISIONS.find((word) => word === cells.decisionCell) ?? null;
  let goesTo: CleanGoesTo | null = null;
  let refusal: string | null = null;
  if (entityType === null) refusal = notABookWords(cells.entity);
  else if (cells.item !== '' && cells.subcategory === '') refusal = ITEM_NEEDS_SUBCATEGORY_WORDS;
  else if (cells.code === '') refusal = CATEGORY_NEEDS_CODE_WORDS;
  else if (cells.category === '') refusal = CODE_NEEDS_CATEGORY_WORDS;
  else if (decision === null) refusal = notADecisionWords(cells.decisionCell);
  else {
    const read = readGoesTo(level, decision, cells.goesToCell);
    if (read.ok) goesTo = read.value; else refusal = read.words;
  }
  return { row, ...cells, level, off: false, entityType, decision, goesTo, refusal };
}

/**
 * THE READER, of the text alone. More than CLEAN_LIST_MAX_CHARS: refused (413) before anything is split. Then the split; nothing
 * pasted, an unclosed quote, a header that lacks one of the heads or holds one twice, a header with no row under it: refused (400)
 * in their words. Else every row under the header that holds anything, each with its number and — where it cannot be read — its words.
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
    if (cells.every((cell) => cell === '')) continue;
    // A row shorter than the header ends in blank cells.
    const cell = (head: CleanHead): string => cells[at.get(head) as number] ?? '';
    out.push(readRow(i - headerAt + 1, {
      entity: cell('Entity'), category: cell('Category'), subcategory: cell('Subcategory'), item: cell('Item / Service'),
      code: cell('Code'), decisionCell: cell('Decision'), goesToCell: cell('Goes to'),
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
  readonly plans: DatedBookPlans;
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
/** A journal entry of the caller's with its lines: its day, its source as stored, what reversed it, when it was made. */
export interface WorldEntry {
  readonly id: string;
  readonly day: string;
  readonly source: string;
  readonly sourceId: string | null;
  readonly isReversal: boolean;
  readonly reversedById: string | null;
  readonly createdAt: string;
  readonly lines: readonly WorldLine[];
}
/**
 * A bank row of the caller's: its own id (what the commit and uncommit routes take), the bank's id for it (what an entry's
 * source_id holds), the charge's day, the month the period guard reads that day in (period-close-guard.ts), its status, its
 * Sub-account as the row stands, and its linked account as the bank's side is resolved from it (bankSide.ts).
 */
export interface WorldBankRow {
  readonly id: string;
  readonly transactionId: string;
  readonly day: string;
  readonly period: { readonly year: number; readonly month: number };
  readonly status: string;
  readonly subAccount: string | null;
  readonly bank: { readonly name: string; readonly accountCode: string | null; readonly entityType: string | null };
}
/** A closed month of a book (closing_periods, status 'closed'). */
export interface WorldClosedMonth {
  readonly bookId: string;
  readonly year: number;
  readonly month: number;
}
export interface CleanWorld {
  readonly books: readonly WorldBook[];
  readonly accounts: readonly WorldAccount[];
  readonly subs: readonly WorldSub[];
  readonly items: readonly WorldItem[];
  readonly entries: readonly WorldEntry[];
  readonly bankRows: readonly WorldBankRow[];
  readonly closed: readonly WorldClosedMonth[];
}

/** A bank charge's entry, as the commit writes one (journal-entry-service.ts commitPlaidTransaction: source_type, source_id the bank's id for the row). */
export const BANK_CHARGE_SOURCE = 'plaid_txn';
/** A bank row waiting in Books — what a reversal leaves it as (journal-entry-service.ts reversePlaidTransaction). */
export const WAITING_STATUS = 'pending_review';

// ── WHAT THE PLAN ANSWERS ────────────────────────────────────────────────────

/** How one part of a fate is shown: it adds or moves (emerald), it stays (muted), it waits (amber), it is refused (red). */
export type FateTone = 'go' | 'stay' | 'wait' | 'no';
export interface FatePart {
  readonly tone: FateTone;
  readonly words: string;
}
/** What a row counts as: the list's four ways, a refused row, or a row the list does not name. */
export type RowKind = 'stay' | 'merge' | 'retire' | 'wait' | 'refused' | 'other';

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
/** COMMIT or MOVE: one bank row, and what its commit is sent with — the book, the account's stored code, the Sub-account. */
export interface ChargeCall {
  readonly id: string;
  readonly entityId: string;
  readonly accountCode: string;
  readonly subAccount: string | null;
  /** The charge in words: its day, its dollars and where it goes. */
  readonly words: string;
}
/** PLANS: every plan of one account to one account — its stored code. */
export interface PlansCall {
  readonly accountId: string;
  readonly movePlansTo: string;
  readonly plans: number;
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
  readonly commits: readonly ChargeCall[];
  readonly moves: readonly ChargeCall[];
  readonly plans: PlansCall | null;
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
export const MOVES_BETWEEN_BOOKS_WORDS = "moves between books are not this step's";
export const goesToNoAccountWords = (code: string, book: string): string => `goes to ${code}, which no account of ${book} reads as`;
export const goesToTwoAccountsWords = (code: string, book: string): string => `goes to ${code}, which two accounts of ${book} read as`;
export const goesToCodeNameWords = (code: string, name: string): string => `goes to ${code} ${name} — ${CODE_NAME_WORDS}`;
export const GOES_TO_ITSELF_WORDS = 'goes to itself';
export const SPLIT_SAME_WORDS = "a split's two sides are one account";
export const listedTwiceWords = (row: number): string => `row ${counted(row)} lists it`;

export const STAYS_WORDS = 'stays';
export const RETIRES_WORDS = 'retires';
export const THEN_RETIRES_WORDS = 'then it retires';
export const HOLDS_NOTHING_WORDS = 'holds nothing — it retires';
/** A side of a split with no line and no waiting charge on it. */
export const NOTHING_TO_MOVE_WORDS = 'no line and no waiting charge';
export const HOLDS_NOTHING_RETIRED_WORDS = 'holds nothing — already retired';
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
const ownDates = (n: number): string => (n === 1 ? 'its own date' : 'their own dates');

export const linesWords = (n: number, money: string): string => (n === 0 ? BLANK : `${linesCount(n)} (${money})`);
export const linesMoveWords = (n: number, money: string, target: string): string => `${linesCount(n)} (${money}) ${n === 1 ? 'moves' : 'move'} to ${target} at ${ownDates(n)}`;
export const chargesCommitWords = (n: number, money: string, target: string): string => `${chargesCount(n)} (${money}) ${n === 1 ? 'commits' : 'commit'} to ${target} at ${ownDates(n)}`;
export const chargesBackWords = (n: number, money: string): string => `${chargesCount(n)} (${money}) ${n === 1 ? 'commits' : 'commit'} back to it at ${ownDates(n)}`;
export const chargesWaitWords = (n: number, money: string): string => `${chargesCount(n)} (${money}) ${n === 1 ? 'waits' : 'wait'} with it`;
export const plansMoveWords = (n: number, target: string): string => `${plansCount(n)} ${n === 1 ? 'moves' : 'move'} to ${target}`;
export const plansCountWords = (n: number): string => plansCount(n);
export const holdsWords = (lines: number, charges: number, plans: number): string => `holds ${linesCount(lines)}, ${chargesCount(charges)} and ${plansCount(plans)} — give it a Goes to`;
export const closedWords = (n: number, months: readonly string[]): string =>
  `${counted(n)} of them ${n === 1 ? 'falls' : 'fall'} in a closed month (${months.join(', ')}) — ${n === 1 ? 'it stays where it is' : 'they stay where they are'}`;
/** The days waiting charges were taken off, each with its count — said only when there is more than one day. */
export const takenOffWords = (days: readonly { readonly day: string; readonly count: number }[]): string =>
  (days.length < 2 ? '' : ` — taken off ${days.map((d) => `${cleanDayWords(d.day)} (${counted(d.count)})`).join(', ')}`);
/** How many of a list of days are said before "and N more". */
export const DAYS_SAID = 3;
const daysSaid = (days: readonly string[]): string => {
  const said = days.slice(0, DAYS_SAID).map(cleanDayWords);
  return days.length > DAYS_SAID ? `${said.join(', ')} and ${some(days.length - DAYS_SAID, 'more day', 'more days')}` : andList(said);
};
/**
 * A line that would move and is not a bank charge's: "1 of its 3 lines is a reclass entry of Feb 9 2031, not a bank charge — undo it
 * first". Its source as stored; the plural in kind; each source with its days.
 */
export function notBankChargeWords(lines: readonly { readonly source: string; readonly day: string }[], of: number): string {
  const one = lines.length === 1;
  const sources = [...new Set(lines.map((line) => line.source))];
  const kinds = sources.map((source) => {
    const days = [...new Set(lines.filter((line) => line.source === source).map((line) => line.day))].sort();
    const many = lines.filter((line) => line.source === source).length > 1;
    return `${many ? '' : 'a '}${source} ${many ? 'entries' : 'entry'} of ${daysSaid(days)}`;
  });
  return `${counted(lines.length)} of its ${linesCount(of)} ${one ? 'is' : 'are'} ${andList(kinds)}, not ${one ? 'a bank charge' : 'bank charges'} — undo ${one ? 'it' : 'them'} first`;
}
export const noBankRowWords = (n: number, of: number): string =>
  `${counted(n)} of its ${linesCount(of)} ${n === 1 ? 'is a posting' : 'are postings'} with no bank row — reverse ${n === 1 ? 'it' : 'them'} in Books first`;
export const notCategoryWords = (n: number, of: number): string =>
  `${counted(n)} of its ${linesCount(of)} ${n === 1 ? 'is' : 'are'} not the category side of ${n === 1 ? 'a bank charge' : 'bank charges'} — a bank's own account does not move here`;
export const retiredCommitBackWords = (name: string): string => `${name} is retired — restore it before its waiting charges commit back`;
export const goesToRetiredWords = (name: string): string => `goes to ${name}, retired — restore it first`;
export const goesToLeavingWords = (name: string, decision: CleanDecision, row: number): string => `goes to ${name}, which the list ${decision === 'MERGE' ? 'merges' : 'retires'} — row ${counted(row)}`;
export const goesToWaitingWords = (name: string): string => `goes to ${name}, which waits on you`;
export const goesToUnreadWords = (name: string, row: number): string => `goes to ${name}, whose row ${counted(row)} cannot be read`;
export const goesToSplitWords = (code: string, other: string, part: 'before' | 'from', day: string, n: number): string =>
  `${code} goes to ${other} ${part} ${day}: ${counted(n)} of these ${n === 1 ? 'falls' : 'fall'} ${part === 'from' ? 'on or after' : 'before'} it — split this row the same way`;
const quoted = (names: readonly string[]): string => andList(names.map((name) => `"${name}"`));
export const plansAcrossWords = (names: readonly string[], day: string): string =>
  `${quoted(names)} ${names.length === 1 ? 'starts' : 'start'} before ${day} and ${names.length === 1 ? 'does' : 'do'} not end before it — ${names.length === 1 ? 'it waits' : 'they wait'} on you`;
export const plansUndatedWords = (names: readonly string[]): string => `${quoted(names)} ${names.length === 1 ? 'has' : 'have'} no start date — ${names.length === 1 ? 'it waits' : 'they wait'} on you`;
export const plansNotWholeWords = (n: number): string => `${plansCount(n)} would move — plans move only whole, all of an account's to one account, so ${n === 1 ? 'it waits' : 'they wait'} on you`;
export const repointWords = (n: number, target: string): string => `${plansCount(n)} ${n === 1 ? 're-points' : 're-point'} to ${target} — ONELIST-03 moves them`;
export const plansUseItWords = (n: number): string => `${plansCount(n)} ${n === 1 ? 'uses' : 'use'} it — give it a Goes to`;
export const parentWaitsWords = (level: 'category' | 'subcategory'): string => `its ${level} waits on you`;
export const parentUnreadWords = (level: 'category' | 'subcategory', row: number): string => `its ${level}'s row ${counted(row)} cannot be read`;
export const parentLeavesWords = (level: 'category' | 'subcategory', target: string): string => `its ${level} goes to ${target} — list it under that one`;
export const parentRetiresWords = (level: 'category' | 'subcategory'): string => `its ${level} retires — list it under one that stays`;
export const parentRetiredWords = (level: 'category' | 'subcategory', name: string): string => `its ${level} ${name} is retired — restore it first`;
export const noSubcategoryWords = (name: string): string => `its subcategory ${name} is not on the chart and no row adds it`;
export const addsWords = (name: string, code: string): string => `adds ${name} as ${code}`;
/** One charge as the Go names it: its day, its dollars, where it goes. */
export const chargeWords = (day: string, money: string, target: string): string => `${day} ${money} to ${target}`;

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

/** A name as a row or a Goes to gives it, its key, and what the chart holds under that key — or null. */
interface SubRef { readonly name: string; readonly key: string; readonly on: WorldSub | null }
interface ItemRef { readonly name: string; readonly key: string; readonly on: WorldItem | null }
/** Where something goes: an account of the row's own book, and under it a subcategory and an item when the Goes to names them. */
interface Target { readonly account: WorldAccount; readonly sub: SubRef | null; readonly item: ItemRef | null }
/** One side of a row's Goes to: the whole of it (when null), or what falls before, or from, the split's day. */
interface Side { readonly when: 'before' | 'from' | null; readonly itself: boolean; readonly target: Target }
/** What a row names: its book, its category's account, and its own subcategory and item. */
interface Spot { readonly book: WorldBook; readonly account: WorldAccount; readonly sub: SubRef | null; readonly item: ItemRef | null }
/** A row placed in the caller's books — or not: `refusal` is the reader's, the placing's, or "row N lists it". */
interface Placed {
  readonly read: CleanRow;
  readonly spot: Spot | null;
  readonly sides: readonly Side[] | null;
  readonly day: string | null;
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

/** One target of a row's Goes to, in the row's own book. */
function targetOf(typed: CleanTarget, read: CleanRow, spot: Spot, world: CleanWorld, chart: Chart): Read<Target> {
  let account = spot.account;
  if (typed.code !== null && typed.account !== null) {
    const { book } = spot;
    const nameKey = subAccountNameKey(typed.account);
    const found = accountsReading(chart, book, typed.code);
    if (found.length === 0) {
      // Another book's account: a code that carries another book's letter, or one that another book of the caller's holds under that name.
      const otherLetter = readsAs(typed.code, book.entityType) === null && Object.keys(BOOK_WORDS).some((type) => type !== book.entityType && readsAs(typed.code as string, type) !== null);
      const otherBook = world.books.some((other) => other.id !== book.id && accountsReading(chart, other, typed.code as string).some((a) => subAccountNameKey(a.name) === nameKey));
      return no(otherLetter || otherBook ? MOVES_BETWEEN_BOOKS_WORDS : goesToNoAccountWords(typed.code, book.name));
    }
    if (found.length > 1) return no(goesToTwoAccountsWords(typed.code, book.name));
    if (subAccountNameKey(found[0].name) !== nameKey) return no(goesToCodeNameWords(typed.code, typed.account));
    account = found[0];
  }
  // A relative target: in the row's own category; an item's bare "<item>", in its own subcategory.
  const sub = typed.subcategory !== null ? chart.subRef(account, typed.subcategory)
    : typed.code === null && read.level === 'item' ? spot.sub
      : null;
  const item = typed.item === null || sub === null ? null : chart.itemRef(sub, typed.item);
  return { ok: true, value: { account, sub, item } };
}

const sameTarget = (a: Target, b: Target): boolean =>
  a.account.id === b.account.id && (a.sub === null ? null : a.sub.key) === (b.sub === null ? null : b.sub.key) && (a.item === null ? null : a.item.key) === (b.item === null ? null : b.item.key);

/** What a row is the row OF — its account, its subcategory under it, or its item under that — as one key; null when it names none at its level. */
function identityOf(level: CleanLevel, spot: Spot): string | null {
  if (level === 'category') return `category${SEP}${spot.account.id}`;
  if (spot.sub === null) return null;
  if (level === 'subcategory') return `subcategory${SEP}${subKeyOf(spot.account, spot.sub)}`;
  return spot.item === null ? null : `item${SEP}${itemKeyOf(spot.account, spot.sub, spot.item)}`;
}

/** Every row placed: its spot; its Goes to's sides; and the rules of the reader that need the chart. The same thing listed twice: the later row refused. */
function placeRows(list: CleanList, world: CleanWorld, chart: Chart): Placed[] {
  const seen = new Map<string, number>();
  return list.rows.map((read): Placed => {
    if (read.off) return { read, spot: null, sides: null, day: null, refusal: null, twice: false };
    const spotted = spotOf(read, chart);
    const spot = spotted.ok ? spotted.value : null;
    let refusal = read.refusal ?? (spotted.ok ? null : spotted.words);
    let sides: Side[] | null = null;
    let day: string | null = null;
    if (refusal === null && spot !== null && read.goesTo !== null) {
      const own: Target = { account: spot.account, sub: spot.sub, item: spot.item };
      const typed = read.goesTo.kind === 'one' ? [{ when: null, target: read.goesTo.target }] as const : [{ when: 'before', target: read.goesTo.before }, { when: 'from', target: read.goesTo.from }] as const;
      const made: Side[] = [];
      for (const side of typed) {
        const target = targetOf(side.target, read, spot, world, chart);
        if (!target.ok) { refusal = target.words; break; }
        made.push({ when: side.when, itself: sameTarget(target.value, own), target: target.value });
      }
      if (refusal === null) {
        const itself = made.filter((side) => side.itself).length;
        if (read.decision === 'KEEP') {
          // KEEP's Goes to is a split, one side of it itself — and the other another account.
          if (itself !== 1) refusal = KEEP_GOES_TO_WORDS;
          else if (made.every((side) => side.target.account.id === spot.account.id)) refusal = GOES_TO_ITSELF_WORDS;
        } else if (itself > 0 || (read.level === 'category' && made.some((side) => side.target.account.id === spot.account.id))) refusal = GOES_TO_ITSELF_WORDS;
        else if (made.length === 2 && sameTarget(made[0].target, made[1].target)) refusal = SPLIT_SAME_WORDS;
      }
      if (refusal === null) {
        sides = made;
        day = read.goesTo.kind === 'split' ? read.goesTo.day : null;
      }
    }
    let twice = false;
    const key = spot === null ? null : identityOf(read.level, spot);
    if (key !== null) {
      const first = seen.get(key);
      if (first === undefined) seen.set(key, read.row);
      else { twice = true; if (refusal === null) refusal = listedTwiceWords(first); }
    }
    return { read, spot, sides: refusal === null ? sides : null, day: refusal === null ? day : null, refusal, twice };
  });
}

// ── WHAT AN ACCOUNT HOLDS ────────────────────────────────────────────────────

/** A live line on an account: its entry's day and source, its cents (debits less credits), its bank row when its entry is a bank charge's, and whether it is that charge's category side. */
interface HeldLine { readonly day: string; readonly source: string; readonly cents: bigint; readonly bank: WorldBankRow | null; readonly category: boolean }
/** A waiting charge: its bank row, its cents (its category line's), and the day it was taken off (its reversal's). */
interface HeldCharge { readonly bank: WorldBankRow; readonly cents: bigint; readonly takenOff: string }
/** A plan: its name and its first and last day, or none. */
interface HeldPlan { readonly name: string; readonly start: string | null; readonly end: string | null }
interface Held { readonly lines: HeldLine[]; readonly charges: HeldCharge[] }

/** A line's cents, debits less credits. */
const signedCents = (line: WorldLine): bigint => {
  if (line.type === 'D') return line.cents;
  if (line.type === 'C') return -line.cents;
  throw new Error(`cleanList: a ledger line's type is ${JSON.stringify(line.type)} — a line is a debit (D) or a credit (C)`);
};
const centsOf = (held: readonly { readonly cents: bigint }[]): bigint => held.reduce((sum, one) => sum + one.cents, BigInt(0));
const moneyOf = (held: readonly { readonly cents: bigint }[]): string => functionalMoneyWords(centsOf(held));
/** A @db.Date as Prisma hands it, as its 'YYYY-MM-DD' day. */
const dayOfDate = (date: Date | null): string | null => (date === null ? null : date.toISOString().slice(0, 10));

/**
 * EVERY ACCOUNT'S LINES AND WAITING CHARGES, in one pass over the entries and one over the bank rows.
 *   · A LIVE LINE: a line of an entry that is not a reversal and not reversed (statementsRead.ts :112–:118).
 *   · THE BANK'S OWN ACCOUNT of a bank row: its linked account's code in the book of its entity type, as the commit resolves it
 *     (bankSide.ts bankSideOf; journal-entry-service.ts :225–:229). A bank charge's CATEGORY LINE is its entry's one line off that
 *     account, when one line is on it; when that cannot be told, the entry has none.
 *   · A WAITING CHARGE: a bank row waiting in Books, with no live bank-charge entry, whose LATEST one (by created_at, then id) is
 *     reversed — held by that entry's category line's account. One whose entry has no category line is counted `unplaced`.
 */
function holdingsOf(world: CleanWorld): { readonly of: (accountId: string) => Held; readonly all: () => readonly Held[]; readonly unplaced: number } {
  const bankBooks = world.books.map((book) => ({ id: book.id, entity_type: book.entityType }));
  const accountAt = new Map(world.accounts.map((account) => [`${account.bookId}${SEP}${account.code}`, account.id]));
  const held = new Map<string, Held>();
  const of = (accountId: string): Held => {
    let one = held.get(accountId);
    if (one === undefined) { one = { lines: [], charges: [] }; held.set(accountId, one); }
    return one;
  };
  const categoryLineOf = (entry: WorldEntry, row: WorldBankRow): WorldLine | null => {
    const side = bankSideOf(row.bank, bankBooks);
    const bankAccount = side.ok ? accountAt.get(`${side.entityId}${SEP}${side.accountCode}`) : undefined;
    if (bankAccount === undefined) return null;
    const off = entry.lines.filter((line) => line.accountId !== bankAccount);
    return off.length === 1 && entry.lines.length === 2 ? off[0] : null;
  };
  const bankRowOf = new Map(world.bankRows.map((row) => [row.transactionId, row]));
  const entryOf = new Map(world.entries.map((entry) => [entry.id, entry]));
  const live = (entry: WorldEntry): boolean => !entry.isReversal && entry.reversedById === null;
  const chargesOf = new Map<string, WorldEntry[]>();
  for (const entry of world.entries) {
    const row = entry.source === BANK_CHARGE_SOURCE && entry.sourceId !== null ? bankRowOf.get(entry.sourceId) ?? null : null;
    if (entry.source === BANK_CHARGE_SOURCE && entry.sourceId !== null) {
      const of = chargesOf.get(entry.sourceId);
      if (of === undefined) chargesOf.set(entry.sourceId, [entry]); else of.push(entry);
    }
    if (!live(entry)) continue;
    const categoryLine = row === null ? null : categoryLineOf(entry, row);
    for (const line of entry.lines) of(line.accountId).lines.push({ day: entry.day, source: entry.source, cents: signedCents(line), bank: row, category: line === categoryLine });
  }
  let unplaced = 0;
  for (const row of world.bankRows) {
    if (row.status !== WAITING_STATUS) continue;
    const entries = chargesOf.get(row.transactionId) ?? [];
    if (entries.length === 0 || entries.some(live)) continue;
    const latest = entries.reduce((a, b) => (b.createdAt > a.createdAt || (b.createdAt === a.createdAt && b.id > a.id) ? b : a));
    if (latest.reversedById === null) continue;
    const reversal = entryOf.get(latest.reversedById);
    if (reversal === undefined) throw new Error(`cleanList: entry ${latest.id} is reversed by ${latest.reversedById}, which was not read — an entry's reversal is read with it`);
    const line = categoryLineOf(latest, row);
    if (line === null) { unplaced += 1; continue; }
    of(line.accountId).charges.push({ bank: row, cents: signedCents(line), takenOff: reversal.day });
  }
  return { of, all: () => [...held.values()], unplaced };
}

// ── THE PLAN ─────────────────────────────────────────────────────────────────

/** A row's plan while it is made. */
interface Draft {
  kind: RowKind;
  fate: FatePart[];
  commits: ChargeCall[];
  moves: ChargeCall[];
  plans: PlansCall | null;
  retire: RetireCall | null;
  adds: AddCall[];
  /** A KEEP row of a subcategory or an item the chart does not hold: the row adds itself. */
  addsItself: boolean;
  /** The targets something of this row goes to — a line, a charge or a plan — in the order of its sides. */
  wants: Target[];
  movedCents: bigint;
  committedCents: bigint;
}
const part = (tone: FateTone, words: string): FatePart => ({ tone, words });
const draftOf = (kind: RowKind, fate: FatePart[] = []): Draft =>
  ({ kind, fate, commits: [], moves: [], plans: null, retire: null, adds: [], addsItself: false, wants: [], movedCents: BigInt(0), committedCents: BigInt(0) });
const refusedDraft = (words: string): Draft => draftOf('refused', [part('no', words)]);
const waitDraft = (words: string): Draft => draftOf('wait', [part('wait', words)]);

/** What the list says of an account, a subcategory or an item — as a row that goes to it, or sits under it, reads it. */
type State = 'keep' | 'split' | 'leaves' | 'waits' | 'unread';
const stateOf = (p: Placed): State =>
  (p.refusal !== null ? 'unread' : p.read.decision === 'YOUR CALL' ? 'waits' : p.read.decision === 'KEEP' ? (p.sides === null ? 'keep' : 'split') : 'leaves');

type Problem = { readonly tone: 'no' | 'wait'; readonly words: string };

/** The closed months some bank rows fall in, each once, in order — in words. */
const monthsOf = (rows: readonly WorldBankRow[]): string[] =>
  [...new Map(rows.map((row) => [row.period.year * 100 + row.period.month, row.period] as const)).entries()].sort((a, b) => a[0] - b[0]).map(([, month]) => cleanMonthWords(month));
/** The days some waiting charges were taken off, each with its count, in order. */
const daysOff = (charges: readonly HeldCharge[]): { readonly day: string; readonly count: number }[] =>
  [...groupBy(charges, (charge) => charge.takenOff).entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([day, of]) => ({ day, count: of.length }));
const byCode = (a: { readonly code: string }, b: { readonly code: string }): number => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0);
const byName = (a: { readonly name: string }, b: { readonly name: string }): number => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);

/**
 * THE PLAN. Every row of the list gets its fate, in words, and the calls the Go will make for it; then the rows the list does not
 * name; then the counts. Nothing here is written anywhere: the plan is what a Preview answers.
 */
export function planCleanList(list: CleanList, world: CleanWorld): CleanListPlan {
  const chart = chartOf(world);
  const placed = placeRows(list, world, chart);
  const holdings = holdingsOf(world);
  const closedMonths = new Set(world.closed.map((month) => `${month.bookId}${SEP}${month.year}${SEP}${month.month}`));
  /** A commit of this bank row into this book would be refused: its month is closed there (period-close-guard.ts). */
  const closedFor = (book: WorldBook, row: WorldBankRow): boolean => closedMonths.has(`${book.id}${SEP}${row.period.year}${SEP}${row.period.month}`);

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
  // A subcategory or an item that neither the chart nor a row of its own holds is named as the FIRST Goes to that names it writes
  // it — so every row that goes there says it, and sends it, in one spelling.
  const firstSubName = new Map<string, string>();
  const firstItemName = new Map<string, string>();
  for (const p of placed) {
    for (const side of p.sides ?? []) {
      const { account, sub, item } = side.target;
      if (sub === null) continue;
      if (!firstSubName.has(subKeyOf(account, sub))) firstSubName.set(subKeyOf(account, sub), sub.name);
      if (item !== null && !firstItemName.has(itemKeyOf(account, sub, item))) firstItemName.set(itemKeyOf(account, sub, item), item.name);
    }
  }
  /** A subcategory's name as the chart holds it, else as its own row writes it, else as the first Goes to that names it does — an item's the same. */
  const subNameOf = (account: WorldAccount, sub: SubRef): string =>
    sub.on?.name ?? rowOfSub.get(subKeyOf(account, sub))?.read.subcategory ?? firstSubName.get(subKeyOf(account, sub)) ?? sub.name;
  const itemNameOf = (account: WorldAccount, sub: SubRef, item: ItemRef): string =>
    item.on?.name ?? rowOfItem.get(itemKeyOf(account, sub, item))?.read.item ?? firstItemName.get(itemKeyOf(account, sub, item)) ?? item.name;
  const targetWords = (book: WorldBook, target: Target): string => [
    accountWords(book, target.account),
    ...(target.sub === null ? [] : [subNameOf(target.account, target.sub)]),
    ...(target.sub === null || target.item === null ? [] : [itemNameOf(target.account, target.sub, target.item)]),
  ].join(` ${LEVEL_MARK} `);
  /** A row's whole Goes to, as its targets read in the books. */
  const goesToWords = (book: WorldBook, sides: readonly Side[], day: string | null): string =>
    (sides.length === 2 && day !== null
      ? `${targetWords(book, sides[0].target)} before ${cleanDayWords(day)} ${SPLIT_MARK} ${targetWords(book, sides[1].target)} from ${cleanDayWords(day)}`
      : targetWords(book, sides[0].target));
  const plansHeld = (book: WorldBook, account: WorldAccount): readonly HeldPlan[] =>
    plansOfAccount(book.plans, account.code).plans.map((plan) => ({ name: plan.name, start: dayOfDate(plan.start_date), end: dayOfDate(plan.end_date) }));

  /** What the list's own row of a target says of it. */
  const heldBy = (name: string, holder: Placed | undefined): Problem | null => {
    if (holder === undefined) return null;
    const state = stateOf(holder);
    if (state === 'leaves') return { tone: 'no', words: goesToLeavingWords(name, holder.read.decision as CleanDecision, holder.read.row) };
    if (state === 'waits') return { tone: 'wait', words: goesToWaitingWords(name) };
    if (state === 'unread') return { tone: 'wait', words: goesToUnreadWords(name, holder.read.row) };
    return null;
  };
  /**
   * WHY A ROW CANNOT GO TO ITS TARGET, WHATEVER ITS DECISION — or null. `falls` counts what the row holds on one part of a day
   * the target is itself split on. Refused: a target retired on the chart, one the list merges or retires, one the list splits
   * when something falls on the part it gives away. Waiting: a target a YOUR CALL row holds, or one whose row cannot be read.
   */
  const problemOf = (book: WorldBook, target: Target, falls: (day: string, part: 'before' | 'from') => number): Problem | null => {
    const name = accountWords(book, target.account);
    if (target.account.retired) return { tone: 'no', words: goesToRetiredWords(name) };
    const holder = rowOfAccount.get(target.account.id);
    const held = heldBy(name, holder);
    if (held !== null) return held;
    if (holder !== undefined && holder.sides !== null && holder.sides.length === 2 && holder.day !== null) {
      // The target keeps one side of its own split; what falls on the other part goes where that side goes.
      const gone = holder.sides[0].itself ? holder.sides[1] : holder.sides[0];
      const partGone = gone.when === 'before' ? 'before' : 'from';
      const n = falls(holder.day, partGone);
      if (n > 0) return { tone: 'no', words: goesToSplitWords(renderCode(target.account.code, book.entityType), targetWords(book, gone.target), partGone, cleanDayWords(holder.day), n) };
    }
    if (target.sub === null) return null;
    const subName = subNameOf(target.account, target.sub);
    if (target.sub.on !== null && target.sub.on.retired) return { tone: 'no', words: goesToRetiredWords(subName) };
    const subHeld = heldBy(subName, rowOfSub.get(subKeyOf(target.account, target.sub)));
    if (subHeld !== null) return subHeld;
    if (target.item === null) return null;
    const itemName = itemNameOf(target.account, target.sub, target.item);
    if (target.item.on !== null && target.item.on.retired) return { tone: 'no', words: goesToRetiredWords(itemName) };
    return heldBy(itemName, rowOfItem.get(itemKeyOf(target.account, target.sub, target.item)));
  };

  // ── A CATEGORY ROW ──
  const planCategory = (p: Placed, spot: Spot): Draft => {
    const { book, account } = spot;
    const decision = p.read.decision as CleanDecision;
    const held = holdings.of(account.id);
    const own = accountWords(book, account);
    if (decision === 'YOUR CALL') {
      const waiting = waitDraft(WAITING_ON_YOU_WORDS);
      if (held.charges.length > 0) waiting.fate.push(part('wait', chargesWaitWords(held.charges.length, moneyOf(held.charges))));
      return waiting;
    }
    const plans = plansHeld(book, account);
    const holdsNothing = held.lines.length === 0 && held.charges.length === 0 && plans.length === 0;
    const draft = draftOf(decision === 'KEEP' ? 'stay' : decision === 'MERGE' ? 'merge' : 'retire');
    const retire = (): void => { if (!account.retired) draft.retire = { level: 'category', id: account.id, words: own }; };
    if (decision === 'RETIRE' && p.sides === null) {
      if (!holdsNothing) return refusedDraft(holdsWords(held.lines.length, held.charges.length, plans.length));
      draft.fate.push(account.retired ? part('stay', ALREADY_RETIRED_WORDS) : part('go', RETIRES_WORDS));
      retire();
      return draft;
    }

    // Its sides — KEEP with no Goes to is one side, itself — and what falls on each: a line by its entry's day, a waiting charge
    // by the charge's, a plan by its own days. A plan that starts before the day and does not end before it, or has no start, is on neither.
    const sides: readonly Side[] = p.sides ?? [{ when: null, itself: true, target: { account, sub: null, item: null } }];
    const day = p.day;
    const sideAt = (d: string): Side => (day === null || d < day ? sides[0] : sides[1]);
    const sideOfPlan = (plan: HeldPlan): Side | 'across' | 'undated' => {
      if (day === null) return sides[0];
      if (plan.start === null) return 'undated';
      if (plan.start >= day) return sides[1];
      return plan.end !== null && plan.end < day ? sides[0] : 'across';
    };
    const shares = sides.map((side) => ({
      side,
      lines: held.lines.filter((line) => sideAt(line.day) === side),
      charges: held.charges.filter((charge) => sideAt(charge.bank.day) === side),
      plans: plans.filter((plan) => sideOfPlan(plan) === side),
    }));

    // REFUSED, WHATEVER THE DECISION: a line that would move and cannot move as the Books screen moves one. A line that stays is never asked.
    const movingLines = shares.filter((share) => !share.side.itself).flatMap((share) => share.lines);
    const notCharges = movingLines.filter((line) => line.source !== BANK_CHARGE_SOURCE);
    if (notCharges.length > 0) return refusedDraft(notBankChargeWords(notCharges, held.lines.length));
    const rowless = movingLines.filter((line) => line.bank === null);
    if (rowless.length > 0) return refusedDraft(noBankRowWords(rowless.length, held.lines.length));
    const bankSides = movingLines.filter((line) => !line.category);
    if (bankSides.length > 0) return refusedDraft(notCategoryWords(bankSides.length, held.lines.length));
    if (account.retired && shares.some((share) => share.side.itself && share.charges.length > 0)) return refusedDraft(retiredCommitBackWords(own));
    const problems: Problem[] = [];
    for (const share of shares) {
      if (share.side.itself) continue;
      const falls = (splitDay: string, gone: 'before' | 'from'): number => {
        const there = (d: string): boolean => (gone === 'from' ? d >= splitDay : d < splitDay);
        const planThere = (plan: HeldPlan): boolean => plan.start === null || (gone === 'from' ? plan.start >= splitDay || plan.end === null || plan.end >= splitDay : plan.start < splitDay);
        return share.lines.filter((line) => there(line.day)).length + share.charges.filter((charge) => there(charge.bank.day)).length + share.plans.filter(planThere).length;
      };
      const problem = problemOf(book, share.side.target, falls);
      if (problem !== null) problems.push(problem);
    }
    const problem = problems.find((one) => one.tone === 'no') ?? problems[0];
    if (problem !== undefined) return problem.tone === 'no' ? refusedDraft(problem.words) : waitDraft(problem.words);

    // WHAT EACH SIDE DOES. A line or a charge in a month closed in the book stays where it is — said, and never a call.
    let leftBehind = 0;
    const sent: number[] = [];
    for (const share of shares) {
      const { side } = share;
      const fate: FatePart[] = [];
      const to = targetWords(book, side.target);
      const callOf = (bank: WorldBankRow, cents: bigint): ChargeCall => ({
        id: bank.id,
        entityId: book.id,
        accountCode: side.target.account.code,
        subAccount: side.target.sub === null ? bank.subAccount : subNameOf(side.target.account, side.target.sub),
        words: chargeWords(cleanDayWords(bank.day), functionalMoneyWords(cents), to),
      });
      const open = <T extends { readonly bank: WorldBankRow }>(rows: readonly T[]): T[] => rows.filter((row) => !closedFor(book, row.bank));
      const shutPart = (rows: readonly { readonly bank: WorldBankRow }[]): FatePart[] => {
        const shut = rows.filter((row) => closedFor(book, row.bank));
        return shut.length === 0 ? [] : [part('stay', closedWords(shut.length, monthsOf(shut.map((row) => row.bank))))];
      };
      let goes = 0;
      if (side.itself) {
        fate.push(part('stay', STAYS_WORDS));
        if (share.charges.length > 0) {
          const going = open(share.charges);
          fate.push(part(going.length > 0 ? 'go' : 'stay', chargesBackWords(share.charges.length, moneyOf(share.charges)) + takenOffWords(daysOff(share.charges))), ...shutPart(share.charges));
          draft.commits.push(...going.map((charge) => callOf(charge.bank, charge.cents)));
          draft.committedCents += centsOf(going);
        }
      } else {
        if (share.lines.length > 0) {
          // Every moving line has its bank row — a line without one refused the row above.
          const lines = share.lines.flatMap((line) => (line.bank === null ? [] : [{ bank: line.bank, cents: line.cents }]));
          const going = open(lines);
          fate.push(part(going.length > 0 ? 'go' : 'stay', linesMoveWords(lines.length, moneyOf(lines), to)), ...shutPart(lines));
          draft.moves.push(...going.map((line) => callOf(line.bank, line.cents)));
          draft.movedCents += centsOf(going);
          leftBehind += lines.length - going.length;
          goes += going.length;
        }
        if (share.charges.length > 0) {
          const going = open(share.charges);
          fate.push(part(going.length > 0 ? 'go' : 'stay', chargesCommitWords(share.charges.length, moneyOf(share.charges), to) + takenOffWords(daysOff(share.charges))), ...shutPart(share.charges));
          draft.commits.push(...going.map((charge) => callOf(charge.bank, charge.cents)));
          draft.committedCents += centsOf(going);
          leftBehind += share.charges.length - going.length;
          goes += going.length;
        }
      }
      sent.push(goes);
      // Each side of a split is said on its own — one that holds no line and no charge too.
      const lead = side.when === null || day === null ? '' : `${side.when} ${cleanDayWords(day)}: `;
      if (fate.length === 0 && lead !== '') fate.push(part('stay', NOTHING_TO_MOVE_WORDS));
      if (fate.length > 0) draft.fate.push(part(fate[0].tone, lead + fate[0].words), ...fate.slice(1));
    }

    // ITS PLANS MOVE ONLY WHOLE: all of them to one account. Else the ones that would move wait on him — each plan on neither side named.
    const across = plans.filter((plan) => sideOfPlan(plan) === 'across');
    const undated = plans.filter((plan) => sideOfPlan(plan) === 'undated');
    const withPlans = shares.filter((share) => share.plans.length > 0);
    let plansStay = false;
    if (plans.length > 0) {
      if (across.length === 0 && undated.length === 0 && withPlans.length === 1) {
        const share = withPlans[0];
        if (share.side.itself) plansStay = true;
        else {
          // The plans route moves a plan's ACCOUNT — it is said as far as it goes; the target's subcategory and item are not set on a plan.
          draft.fate.push(part('go', plansMoveWords(share.plans.length, accountWords(book, share.side.target.account))));
          draft.plans = { accountId: account.id, movePlansTo: share.side.target.account.code, plans: share.plans.length, words: own };
          sent[shares.indexOf(share)] += share.plans.length;
        }
      } else {
        plansStay = true;
        if (across.length > 0 && day !== null) draft.fate.push(part('wait', plansAcrossWords(across.map((plan) => plan.name), cleanDayWords(day))));
        if (undated.length > 0) draft.fate.push(part('wait', plansUndatedWords(undated.map((plan) => plan.name))));
        const wouldMove = withPlans.filter((share) => !share.side.itself).reduce((n, share) => n + share.plans.length, 0);
        if (wouldMove > 0) draft.fate.push(part('wait', plansNotWholeWords(wouldMove)));
      }
    }
    // A subcategory or an item a side goes to is added only when something goes to it.
    shares.forEach((share, i) => { if (!share.side.itself && share.side.target.sub !== null && sent[i] > 0) draft.wants.push(share.side.target); });

    if (decision !== 'KEEP') {
      if (holdsNothing) {
        draft.fate.push(account.retired ? part('stay', HOLDS_NOTHING_RETIRED_WORDS) : part('go', HOLDS_NOTHING_WORDS));
        retire();
      } else if (leftBehind === 0 && !plansStay && !account.retired) draft.fate.push(part('go', THEN_RETIRES_WORDS));
    }
    return draft;
  };

  // ── A SUBCATEGORY OR AN ITEM ROW ──
  const drafts = new Map<Placed, Draft>();
  const planLower = (p: Placed, spot: Spot, sub: SubRef): Draft => {
    const { book, account, item } = spot;
    const decision = p.read.decision as CleanDecision;
    // Its parents' rows first: under one that waits, it waits; under one the list merges or retires, it is refused.
    const above: { readonly level: 'category' | 'subcategory'; readonly row: Placed | undefined }[] = [{ level: 'category', row: rowOfAccount.get(account.id) }];
    if (item !== null) above.push({ level: 'subcategory', row: rowOfSub.get(subKeyOf(account, sub)) });
    for (const parent of above) {
      if (parent.row === undefined) continue;
      const state = stateOf(parent.row);
      if (state === 'leaves') return refusedDraft(parent.row.sides === null ? parentRetiresWords(parent.level) : parentLeavesWords(parent.level, goesToWords(book, parent.row.sides, parent.row.day)));
      if (state === 'waits') return waitDraft(parentWaitsWords(parent.level));
      if (state === 'unread') return waitDraft(parentUnreadWords(parent.level, parent.row.read.row));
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
    // MERGE, or RETIRE. With a Goes to: its plans re-point — no route the app has re-points a plan's Subcategory or Item yet.
    if (p.sides !== null) {
      const problem = problemOf(book, p.sides[0].target, () => 0);
      if (problem !== null) return problem.tone === 'no' ? refusedDraft(problem.words) : waitDraft(problem.words);
      if (decision === 'MERGE' || uses > 0) return waitDraft(repointWords(uses, targetWords(book, p.sides[0].target)));
    } else if (uses > 0) return refusedDraft(plansUseItWords(uses));
    const retiring = draftOf('retire');
    if (on === null) retiring.fate.push(part('stay', NOT_ON_CHART_WORDS));
    else if (on.retired) retiring.fate.push(part('stay', ALREADY_RETIRED_WORDS));
    else {
      retiring.fate.push(part('go', RETIRES_WORDS));
      retiring.retire = { level: p.read.level, id: on.id, words: targetWords(book, { account, sub, item }) };
    }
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

  // ── ADDED, AND THEIR CODES ── by the one code rule (nextSubCode) over what the parent holds: first the list's own KEEP rows, in
  // the list's order; then what the Goes to cells add, in the list's order. A row that merges, retires or waits gets no code.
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
  // What each add took — its code, its name's place, its turn — given back, last first, when its row turns out refused: a refused row takes nothing.
  const undo: (() => void)[] = [];
  const subCodeOf = (account: WorldAccount, sub: SubRef): string | null => sub.on?.code ?? newSubs.get(subKeyOf(account, sub)) ?? null;
  const itemCodeFor = (account: WorldAccount, sub: SubRef, item: ItemRef): string | null => item.on?.code ?? newItems.get(itemKeyOf(account, sub, item)) ?? null;
  /** The add of a subcategory under an account, its code taken — or the words of a level with no code left. */
  const addSub = (book: WorldBook, account: WorldAccount, sub: SubRef, name: string): AddCall | string => {
    const codes = codesOf(`account${SEP}${account.id}`, () => chart.subsOf(account.id).map((held) => held.code));
    const code = nextSubCode(codes);
    if (code === null) return SUB_CODES_USED_UP_WORDS(accountWords(book, account));
    codes.push(code);
    newSubs.set(subKeyOf(account, sub), code);
    undo.push(() => { codes.pop(); newSubs.delete(subKeyOf(account, sub)); taken -= 1; });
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
    undo.push(() => { codes.pop(); newItems.delete(itemKeyOf(account, sub, item)); taken -= 1; });
    return { level: 'item', accountId: account.id, subAccountId: sub.on === null ? null : sub.on.id, name, code, order: nextOrder(), words: `${itemCodeOf({ entityType: book.entityType, accountCode: account.code, subCode, itemCode: code })} ${name}` };
  };
  /** The code an add's words open with. */
  const codeWordsOf = (call: AddCall): string => call.words.slice(0, call.words.length - call.name.length - 1);
  for (const level of ['subcategory', 'item'] as const) {
    for (const p of placed) {
      const draft = draftFor(p);
      if (p.read.level !== level || !draft.addsItself || p.spot === null || p.spot.sub === null) continue;
      const { book, account, sub, item } = p.spot;
      const made = item === null ? addSub(book, account, sub, p.read.subcategory) : addItem(book, account, sub, item, p.read.item);
      if (typeof made === 'string') drafts.set(p, refusedDraft(made)); else draft.adds.push(made);
    }
  }
  for (const p of placed) {
    const draft = draftFor(p);
    if (p.spot === null) continue;
    // What a row adds is said first: the Go adds before it commits or moves anything.
    const said: FatePart[] = [];
    const mark = undo.length;
    for (const target of draft.wants) {
      const { book } = p.spot;
      const { account, sub, item } = target;
      if (sub === null) continue;
      const made: (AddCall | string)[] = [];
      if (sub.on === null && !rowOfSub.has(subKeyOf(account, sub)) && !newSubs.has(subKeyOf(account, sub))) made.push(addSub(book, account, sub, subNameOf(account, sub)));
      if (item !== null && item.on === null && !rowOfItem.has(itemKeyOf(account, sub, item)) && !newItems.has(itemKeyOf(account, sub, item))) made.push(addItem(book, account, sub, item, itemNameOf(account, sub, item)));
      const refusal = made.find((one): one is string => typeof one === 'string');
      if (refusal !== undefined) {
        for (const giveBack of undo.splice(mark).reverse()) giveBack();
        drafts.set(p, refusedDraft(refusal));
        break;
      }
      for (const call of made) {
        if (typeof call === 'string') continue;
        draft.adds.push(call);
        said.push(part('go', addsWords(call.name, codeWordsOf(call))));
      }
    }
    draft.fate.unshift(...said);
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
  const linesOf = (accountId: string): string => { const held = holdings.of(accountId).lines; return linesWords(held.length, moneyOf(held)); };
  const NO_CALLS: RowCalls = { adds: [], commits: [], moves: [], plans: null, retire: null };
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
      calls: draft.kind === 'refused' || draft.kind === 'wait' ? NO_CALLS : { adds: draft.adds, commits: draft.commits, moves: draft.moves, plans: draft.plans, retire: draft.retire },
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
  const going = [...drafts.values()].filter((draft) => draft.kind !== 'refused' && draft.kind !== 'wait');
  const kindCount = (kind: RowKind): number => rows.filter((row) => row.kind === kind).length;
  const levelCount = (level: CleanLevel): number => list.rows.filter((row) => row.level === level).length;
  const adds = going.flatMap((draft) => draft.adds);
  const committed = going.reduce((n, draft) => n + draft.commits.length, 0);
  const committedCents = going.reduce((sum, draft) => sum + draft.committedCents, BigInt(0));
  const moved = going.reduce((n, draft) => n + draft.moves.length, 0);
  const movedCents = going.reduce((sum, draft) => sum + draft.movedCents, BigInt(0));
  const allCharges = holdings.all().flatMap((held) => held.charges);
  const money = functionalMoneyWords;
  const stay = kindCount('stay');
  const merge = kindCount('merge');
  const retire = kindCount('retire');
  const wait = kindCount('wait');
  const waiting = allCharges.length - committed;
  const counts = [
    `${counted(stay)} ${stay === 1 ? 'stays' : 'stay'}`,
    `${counted(merge)} ${merge === 1 ? 'merges' : 'merge'}`,
    `${counted(retire)} ${retire === 1 ? 'retires' : 'retire'}`,
    `${counted(wait)} ${wait === 1 ? 'waits' : 'wait'} on you`,
    `${counted(kindCount('refused'))} refused`,
    `${some(adds.filter((call) => call.level === 'subcategory').length, 'subcategory', 'subcategories')} and ${some(adds.filter((call) => call.level === 'item').length, 'item', 'items')} to add`,
    `${plansCount(going.reduce((n, draft) => n + (draft.plans === null ? 0 : draft.plans.plans), 0))} to move`,
    `${linesCount(moved)} to move (${money(movedCents)})`,
    `${chargesCount(committed)} to commit (${money(committedCents)})`,
    `${chargesCount(waiting)} ${waiting === 1 ? 'waits' : 'wait'} (${money(centsOf(allCharges) - committedCents)})`,
    `${counted(others.length)} not in your list`,
    ...(holdings.unplaced > 0 ? [unplacedWords(holdings.unplaced)] : []),
  ];
  return {
    read: readWords(list.rows.length, levelCount('category'), levelCount('subcategory'), levelCount('item')),
    counts,
    rows,
    others,
    calls: rows.reduce((n, row) => n + row.calls.adds.length + row.calls.commits.length + row.calls.moves.length + (row.calls.plans === null ? 0 : 1) + (row.calls.retire === null ? 0 : 1), 0),
  };
}
