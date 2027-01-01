/**
 * cashActivities — THE CASH FLOW IN THREE ACTIVITIES, PURE (DASH-07, 2027-01-01): what moved the cash of a company, of the Personal books
 * or of the Trading books, month by month, as operating, investing or financing. src/lib/home/homeReport.ts draws it as a statement's rows.
 *
 * WHAT IT IS WORKED FROM is the cash flow's own read (homeStatements.ts CashFlowRead, GET /api/statement): the cash rows, what they were
 * debited and credited in each month, and every other line of the entries that touched them. A line is the other side of the cash: its
 * credits less its debits are what came in by it — below nothing, what went out.
 *
 * WHICH ACTIVITY (activityOf) a line is of hangs on the account it is on, and on whose cash it is:
 *   · AN ACCOUNT OF ANOTHER BOOK: what goes to a Trading book, or comes back from one, is invested; between any other two books it is the
 *     owner's money put in or taken out — financing.
 *   · REVENUE is operating, save the draws a Personal book receives (PERSONAL_DRAWS_CODE): they are paid out of a company's equity, not
 *     earned. A COST is operating. EQUITY is financing.
 *   · AN ASSET that is held — what stands from HELD_FROM up, and on a Trading book its shares and positions — is investing; money owed to the
 *     owner by a company is financing; any other is operating.
 *   · WHAT IS OWED is financing when it is a loan, by its place in the chart or by its name, and when it is what a company owes its owner;
 *     investing when it is an option sold and still open; operating when it is anything else, a card or a bill to pay.
 *   · A KIND OF ACCOUNT THAT IS NONE OF THE FIVE refuses the cash flow by name: it is never put under an activity it may not be of.
 *
 * THE WORKING (cashActivitiesOf). The months are the calendar months the books were read over. The first opens with what the cash rows hold
 * on the balance sheets' first column, and each closes with what the rows themselves were debited and credited — so the cash is the
 * balance sheet's, whatever the lines add to. What was earned is one line and what was paid by cost accounts another, both first and in that
 * order; every other account is a line by its own name, the owner's before another book's. One that came to nothing in every month is
 * left out. Where a month's lines do not add to what its cash moved by, the difference is a line of its own (UNBALANCED_WORDS), never spread
 * over the others and never left unsaid.
 *
 * THIS FILE IS PURE: no database, no network, no clock, no environment, no React. Every figure is integer cents; every refusal is a
 * HomeStatementsError with its code.
 */
import { NOTHING_IN_DATES_WORDS } from '@/lib/home/compareCards';
import {
  COSTS_OUT_WORDS, HomeStatementsError, NO_CASH_ROW_WORDS, PERSONAL_DRAWS_CODE, REVENUE_IN_WORDS, TRADING_FLOW_KEY, cashOnSheet, codeOf, flowBooksOf, flowOf, sameBooks, sheetOn, spanMonthsOf,
  type BookRef, type CashFlowInput, type CashLineRead, type FlowBooks,
} from '@/lib/home/homeStatements';
import { NOTE_JOIN } from '@/lib/home/monthCards';
import type { StatementBook } from '@/lib/home/statementCard';

/** The three activities, in their order. */
export const CASH_ACTIVITIES = [
  { key: 'operating', name: 'Operating activities' },
  { key: 'investing', name: 'Investing activities' },
  { key: 'financing', name: 'Financing activities' },
] as const;
export type CashActivity = (typeof CASH_ACTIVITIES)[number]['key'];

/** Whose cash it is: a company's, or that of every Personal or every Trading book — the kind, the books' ids, and their names joined. */
export interface CashOwner extends Omit<FlowBooks, 'kind'> {
  readonly kind: FlowBooks['kind'] | 'trading';
}

// ── THE WORDS ───────────────────────────────────────────────────────────────

/** What each owner's first two lines are named: what was earned, and what was paid by cost accounts. */
export const EARNED_WORDS: Readonly<Record<CashOwner['kind'], string>> = { llc: REVENUE_IN_WORDS, personal: 'Income in', trading: 'Gains in' };
export const PAID_WORDS: Readonly<Record<CashOwner['kind'], string>> = { llc: COSTS_OUT_WORDS, personal: COSTS_OUT_WORDS, trading: 'Losses and fees out' };
/** What a month's cash moved by that its lines do not say. */
export const UNBALANCED_WORDS = 'Entries that do not balance';

// ── WHICH ACTIVITY ──────────────────────────────────────────────────────────

/** The kind of book each owner's codes are read as. */
const BOOK_OF: Readonly<Record<CashOwner['kind'], StatementBook>> = { llc: 'sole_prop', personal: 'personal', trading: 'trading' };

/** What a company owes its owner, on the Personal book: money lent to the company, or given back. */
const DUE_FROM_COMPANY = 1100;
/** What is held, from here up: brokerage and retirement accounts, equipment. Under it stand cash and what customers still owe. */
const HELD_FROM = 1200;
/** What a Trading book holds, from here up: its shares, then its positions. */
const TRADING_HELD_FROM = 1100;
/** Loans and mortgages, the first code and the last. */
const LOANS = { from: 2200, to: 2599 } as const;
/** A loan whose code stands elsewhere, known by its name: one of the two words, at the start of a word. */
const LOAN_NAME = /\b(?:loan|mortgage)/i;
/** What a company owes its owner, on the company's own book. */
const DUE_TO_OWNER = 2110;
/** Options sold and still open, the first code and the last — on a Personal or a Trading book; a company's are wages and taxes to pay. */
const SOLD_OPTIONS = { from: 2100, to: 2199 } as const;

const within = (n: number, { from, to }: { readonly from: number; readonly to: number }): boolean => from <= n && n <= to;

/** The book of a line — one the page does not hold is refused by name. */
function bookOf(line: CashLineRead, owner: CashOwner, books: readonly BookRef[]): BookRef {
  const book = books.find(({ id }) => id === line.book_id);
  if (book === undefined) throw new HomeStatementsError('no-book', `${owner.name}'s cash flow: ${line.code} ${line.name} is in a book the balance sheets do not hold`);
  return book;
}

const isOwn = (line: CashLineRead, owner: CashOwner): boolean => owner.ids.includes(line.book_id);
/** The four digits of an account of the owner's own, read as every saved code is — one no rule reads is refused by name. */
const ownCodeOf = (line: CashLineRead, owner: CashOwner): string => codeOf(line.code, `${owner.name}'s cash flow: the line ${JSON.stringify(line.name)} has the code`, BOOK_OF[owner.kind]);

/** WHICH ACTIVITY moved the cash, by the account on its other side. */
export function activityOf(line: CashLineRead, owner: CashOwner, books: readonly BookRef[]): CashActivity {
  if (!isOwn(line, owner)) return bookOf(line, owner, books).type === 'trading' ? 'investing' : 'financing';
  const code = ownCodeOf(line, owner);
  const n = Number(code);
  switch (line.type.trim().toLowerCase()) {
    case 'revenue':
      return owner.kind === 'personal' && code === PERSONAL_DRAWS_CODE ? 'financing' : 'operating';
    case 'expense':
      return 'operating';
    case 'equity':
      return 'financing';
    case 'asset':
      if (owner.kind === 'personal' && n === DUE_FROM_COMPANY) return 'financing';
      return n >= (owner.kind === 'trading' ? TRADING_HELD_FROM : HELD_FROM) ? 'investing' : 'operating';
    case 'liability':
      if (within(n, LOANS) || LOAN_NAME.test(line.name) || (owner.kind === 'llc' && n === DUE_TO_OWNER)) return 'financing';
      return owner.kind !== 'llc' && within(n, SOLD_OPTIONS) ? 'investing' : 'operating';
    default:
      throw new HomeStatementsError('no-group', `${owner.name}'s cash flow: ${code} ${line.name} is ${JSON.stringify(line.type)}, which is no kind of account a cash flow knows`);
  }
}

// ── THE WORKING ─────────────────────────────────────────────────────────────

/** One line of an activity: what came in by it in each month read, and over them all — below nothing, what went out. */
export interface CashActivityLine {
  readonly key: string;
  readonly name: string;
  readonly months: readonly number[];
  readonly total: number;
}

/** A cash flow in three activities — or the words that stand in its place, with no books day or no cash row. */
export type CashActivities =
  | { readonly nothing: string }
  | {
    readonly nothing: null;
    /** The calendar months read, 'YYYY-MM', first to last. */
    readonly months: readonly string[];
    /** The cash at the start of each, and at its end. */
    readonly opens: readonly number[];
    readonly closes: readonly number[];
    readonly lines: Readonly<Record<CashActivity, readonly CashActivityLine[]>>;
    /** How far each month's lines are from what its cash moved by — null when they are not. */
    readonly unbalanced: CashActivityLine | null;
  };

/** Where a line stands in its activity: what was earned, what was paid by cost accounts, the owner's other accounts, then another book's. */
const EARNED = 0;
const PAID = 1;
const OWN_ACCOUNT = 2;
const OTHER_BOOK = 3;

/** A line being added up: its activity and its place there, its account's code and its name, and its cents in each month. */
interface LineHeld {
  readonly activity: CashActivity;
  readonly place: number;
  readonly code: string;
  readonly key: string;
  readonly name: string;
  readonly months: number[];
}

const whole = (cents: number, what: string): number => {
  if (!Number.isSafeInteger(cents)) throw new HomeStatementsError('not-cents', `${what} came to ${String(cents)}, not whole cents`);
  return cents;
};
const sumOf = (figures: readonly number[], what: string): number => whole(figures.reduce((sum, cents) => sum + cents, 0), what);

/** Whose cash a key names: every Trading book's together, or a company's or the Personal books' (homeStatements.ts flowBooksOf). */
function ownerOf(key: string, books: readonly BookRef[]): CashOwner {
  if (key !== TRADING_FLOW_KEY) return flowBooksOf(key, books);
  const trading = books.filter((book) => book.type === 'trading');
  return { kind: 'trading', ids: trading.map(({ id }) => id), name: trading.map(({ name }) => name).join(NOTE_JOIN) };
}

/** Where a line of the read is added, and by what name: what was earned and what was paid are one line each, every other account its own. */
function placeOf(line: CashLineRead, owner: CashOwner, books: readonly BookRef[]): Omit<LineHeld, 'months'> {
  const activity = activityOf(line, owner, books);
  const own = isOwn(line, owner);
  const kind = line.type.trim().toLowerCase();
  if (own && activity === 'operating') {
    if (kind === 'revenue') return { activity, place: EARNED, code: '', key: 'earned', name: EARNED_WORDS[owner.kind] };
    if (kind === 'expense') return { activity, place: PAID, code: '', key: 'paid', name: PAID_WORDS[owner.kind] };
  }
  return {
    activity,
    place: own ? OWN_ACCOUNT : OTHER_BOOK,
    code: own ? ownCodeOf(line, owner) : line.code,
    key: [line.book_id, line.code, line.name].join('\u0000'),
    name: own && owner.ids.length === 1 ? line.name : `${line.name}${NOTE_JOIN}${bookOf(line, owner, books).name}`,
  };
}

const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** THE CASH FLOW of a company, by its book's id; of every Personal book (PERSONAL_FLOW_KEY); or of every Trading one (TRADING_FLOW_KEY). */
export function cashActivitiesOf({ key, books, read, sheets, days }: CashFlowInput): CashActivities {
  if (read === null || days.first === null) return { nothing: NOTHING_IN_DATES_WORDS };
  sameBooks(read, books);
  const owner = ownerOf(key, books);
  const flow = flowOf(read, key, owner.name);
  if (flow.rows.length === 0) return { nothing: NO_CASH_ROW_WORDS };
  const what = `${owner.name}'s cash flow`;
  const months = spanMonthsOf(read.from, read.through).map(({ month }) => month);

  // What the cash moved by in each month, and every line's cents there.
  const moved = months.map(() => 0);
  const held = new Map<string, LineHeld>();
  for (const { month, cash_debits_cents: debits, cash_credits_cents: credits, lines } of flow.months) {
    const at = months.indexOf(month);
    if (at === -1) throw new HomeStatementsError('bad-span', `${what}: ${month} is a month outside the ${read.from} to ${read.through} your books were read over`);
    moved[at] = whole(moved[at] + debits - credits, `${what}: the cash in ${month}`);
    for (const line of lines) {
      const place = placeOf(line, owner, books);
      const id = `${place.activity}\u0000${place.key}`;
      const known = held.get(id);
      const into = known === undefined ? { ...place, months: months.map(() => 0) } : known;
      into.months[at] = whole(into.months[at] + line.credits_cents - line.debits_cents, `${what}: ${place.name} in ${month}`);
      held.set(id, into);
    }
  }

  const lineOf = (lineKey: string, name: string, cents: readonly number[]): CashActivityLine => ({ key: lineKey, name, months: cents, total: sumOf(cents, `${what}: ${name}`) });
  const drawn = [...held.values()]
    .filter((line) => line.months.some((cents) => cents !== 0))
    .sort((a, b) => a.place - b.place || byText(a.code, b.code) || byText(a.name, b.name));
  const linesOf = (activity: CashActivity): CashActivityLine[] => drawn.filter((line) => line.activity === activity).map((line) => lineOf(line.key, line.name, line.months));
  const apart = months.map((month, at) => whole(moved[at] - sumOf(drawn.map((line) => line.months[at]), `${what}: the lines of ${month}`), `${what}: the lines of ${month} from its cash`));

  // The first month opens with the cash of the balance sheets' first column, and each after it with the close of the one before.
  const opens: number[] = [];
  const closes: number[] = [];
  let cash = cashOnSheet(flow.rows, sheetOn(sheets, days.first.through), what);
  for (const [at, month] of months.entries()) {
    opens.push(cash);
    cash = whole(cash + moved[at], `${what}: the cash at the end of ${month}`);
    closes.push(cash);
  }

  return {
    nothing: null,
    months,
    opens,
    closes,
    lines: { operating: linesOf('operating'), investing: linesOf('investing'), financing: linesOf('financing') },
    unbalanced: apart.every((cents) => cents === 0) ? null : lineOf('unbalanced', UNBALANCED_WORDS, apart),
  };
}
