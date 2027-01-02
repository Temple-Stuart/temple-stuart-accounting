/**
 * DASH-06 (2026-12-31) — THE TOP OF THE DASHBOARD: four numbers, net worth day by day, and what was spent.
 *
 * GET /api/balance-sheet/days (src/app/api/balance-sheet/days/route.ts), behind the balance sheets route's own gate — the
 * verified cookie, then the users row, 401 and 404 before any other read — answers what each asset and liability account of the
 * caller's books moved by on each day of a span, over one new query (src/lib/books/ownAccountDays.ts readOwnAccountDayRows);
 * src/components/home/balanceSheetReads.ts readBalanceMoves checks the answer whole. The pure leaf src/lib/home/worthChart.ts
 * carries the balance sheets' first column forward by it to their second, holds the two to one figure, and works the chart. The
 * pure leaf src/lib/home/homeTop.ts reads the four numbers and the ring from the income statements' own rows.
 * src/components/home/WorthChart.tsx and src/components/home/HomeTop.tsx draw both and work nothing;
 * src/components/home/HomeStatements.tsx mounts them over the statements; and with no dates in the address the page is on this
 * year (src/lib/home/homeDates.ts HOME_OPENING_PICK).
 *
 *   T1 THE ROUTE, BY CONTENT · T1 THE ROUTE, RUN · T2 THE READS · T3 THE DAYS · T3 REFUSED BY NAME · T4 WHAT IS SHOWN ·
 *   T4 THE PLOT · T5 THE FOUR NUMBERS · T6 CLOSED TRADES, DAYS ON THE ROAD · T7 THE RING · T8 THE TOP'S STATE ·
 *   T8 ITS OWN CODE, RUN · T9 DRAWN · T9 PRESSED
 *
 * Made-up everything: the users, their books, the accounts, the entries, the days, the cents and the key the cookie is signed
 * under. No database, no browser, no network. It pins this step's own files; middleware.ts is read by name only.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
Object.assign(globalThis, { React }); // the views' JSX reads React as a global under tsx (monthCards01.test.ts's way)
import { code, functionBody } from '../sourceText';
import { signCookie, verifyCookie } from '../cookie-auth';
import * as functionalCurrency from '../books/functionalCurrency';
import { FUNCTIONAL_CURRENCY, functionalMoneyWords } from '../books/functionalCurrency';
import * as ownAccountDays from '../books/ownAccountDays';
import { NO_DAYS_BOOK_ASKED_WORDS, readOwnAccountDayRows } from '../books/ownAccountDays';
import * as statements from '../books/statements';
import { shiftDay } from '../budget/reportView';
import * as balanceSheetCard from '../home/balanceSheetCard';
import * as bookTop from '../home/bookTop'; // DASH-09 (2027-01-02): the leaf of a book's four numbers, which the top reads
import * as travelTop from '../home/travelTop'; // DASH-10 (2027-01-02): the leaf of the travel page's four numbers, which the top reads
import * as dashboardPages from '../home/dashboardPages'; // DASH-09 (2027-01-02): the leaf of the Dashboard's pages
import { balanceSheetDaysOf, type BalanceMonthsRead, type BalanceSheetDay, type BalanceSheetRead, type BankAccountRead, type BankTie } from '../home/balanceSheetCard';
import * as compareCards from '../home/compareCards';
import type { CompareRead } from '../home/compareCards';
import * as hiddenAmounts from '../home/hiddenAmounts';
import * as homeDates from '../home/homeDates';
import { HOME_OPENING_PICK, homeDatesOf, type HomeSpan } from '../home/homeDates';
import * as homeReport from '../home/homeReport';
import * as homeStatements from '../home/homeStatements';
import {
  PERSONAL_DRAWS_CODE, PERSONAL_FLOW_KEY, holdsMonthColumns, lineTieWords, spanMonthsOf,
  type BookRef, type PnlItem, type PnlRow, type ProfitAndLoss, type SpanMonthsRead, type SpanStatementsRead, type StatementEntriesRead,
} from '../home/homeStatements';
import * as homeTop from '../home/homeTop';
import {
  HomeTopError, TOP_CARDS, TOP_KEYS, businessCardOf, closedTradesOf, personalCardOf, ringArcsOf, runningOf, spendingOf, topLineOf, tradeLinesOf, tradingCardOf, travelCardOf, travelDaysOf,
  type HomeTopErrorCode, type Spending, type SpendingPart, type TopCard, type TopKey, type TopUnder, type TradeLine,
} from '../home/homeTop';
import * as statementCard from '../home/statementCard';
import { statementFailedWords, type StatementLine } from '../home/statementCard';
import * as worthChart from '../home/worthChart';
import {
  WORTH_KEYS, WORTH_MEASURES, WorthChartError, chartDayWords, dayBoxOf, daysTieWords, linePathOf, markWords, nearestOf, pointWords, shareWords, shownDaysWords, walkBoxOf, worthDaysOf, worthPlotOf, worthViewOf, worthWindowsOf,
  type BalanceMove, type BalanceMovesRead, type PlotPoint, type WorthChartErrorCode, type WorthDay, type WorthKey, type WorthPoint, type WorthWindowKey,
} from '../home/worthChart';
import * as ledger from '../operations/ledger';
import { BOOK_WORDS, LEDGER_LOADING_WORDS, ONE_TIME_WORDS, PLANNED_WORD, type LedgerCovers, type LedgerPlanRow, type LedgerSheetRow } from '../operations/ledger';
import type { LocationClass } from '../operations/locationClass';
import * as shellFrame from '../shellFrame';
import * as tableWords from '../table/words';
import { SIGNED_OUT_WORDS, type Read } from '@/components/workbench/operations/week/weekReads';
import { balanceMovesAnswerOf, readBalanceMoves } from '@/components/home/balanceSheetReads';
import { reportBooksOf } from '@/components/home/HomeReport';
import type { CardState } from '@/components/home/HomeStatementCard';
import { homeStatementsByMonthStateOf, homeStatementsStateOf, type HomeStatementsState, type StatementsSection } from '@/components/home/HomeStatements';
import { HomeTopView, SpendingRing, homeTopStateOf, tradesAskedOf, type HomeTopState, type StatementsOfTop, type TradeEntries } from '@/components/home/HomeTop';
import WorthChart, { WorthPlotView } from '@/components/home/WorthChart';

const ROUTE = 'src/app/api/balance-sheet/days/route.ts';
const TOP = 'src/components/home/HomeTop.tsx';
const CHART = 'src/components/home/WorthChart.tsx';
const HOST = 'src/components/home/HomeStatements.tsx';
const DIALOG = 'src/components/shell/FrameDialog.tsx';
const MIDDLEWARE = 'src/middleware.ts';
const count = (text: string, piece: string): number => text.split(piece).length - 1;
const squash = (text: string): string => text.replace(/\s+/g, ' ').trim();
const unescape = (html: string): string => html.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const fine = <T,>(value: T): Read<T> => ({ ok: true, value });
const lost = (words: string): { readonly ok: false; readonly words: string } => ({ ok: false, words });
process.env.JWT_SECRET = 'dash06 made-up key'; // the cookie's key for this run, made up — set outright, never defaulted

type Props = Readonly<Record<string, unknown>>;
const compiled = (source: string): string => ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React } }).outputText;
const ownCode = new Map<string, string>();
/** A file's own code, run: compiled as it stands, its imports handed in by name — one it imports that is not handed in fails. */
function load(file: string, modules: Props, globals: Props = {}): Props {
  const held = ownCode.get(file);
  const js = held === undefined ? compiled(code(file)) : held;
  ownCode.set(file, js);
  const exported: Record<string, unknown> = {};
  const hand = (name: string): unknown => (Object.hasOwn(modules, name) ? modules[name] : assert.fail(`${file} imports ${name}, and this test hands it no such thing`));
  new Function('require', 'exports', 'React', ...Object.keys(globals), js)(hand, exported, React, ...Object.values(globals));
  return exported;
}

// ── T1's world: made-up users, their books, and what the one query answers ───

interface User { readonly id: string; readonly email: string }
const TANSY: User = { id: 'user-tansy', email: 'tansy@made-up' };
const ROOK: User = { id: 'user-rook', email: 'rook@made-up' };
/** A user with no book. */
const LINNET: User = { id: 'user-linnet', email: 'linnet@made-up' };
const USERS: readonly User[] = [ROOK, TANSY, LINNET];

interface OwnBook { readonly id: string; readonly userId: string }
const COVE: OwnBook = { id: 'book-cove', userId: TANSY.id };
const MILL: OwnBook = { id: 'book-mill', userId: TANSY.id };
/** Another user's book. */
const QUARRY: OwnBook = { id: 'book-quarry', userId: ROOK.id };
const USER_BOOKS: readonly OwnBook[] = [MILL, QUARRY, COVE];

/** A row as the database answers it: one account's lines of one day, summed, its sums as text. */
interface DayRow { readonly day: string; readonly book: OwnBook; readonly code: string; readonly name: string; readonly type: string; readonly debits: string; readonly credits: string }
const dayRow = (day: string, book: OwnBook, saved: string, name: string, type: string, debits: number, credits: number): DayRow => ({ day, book, code: saved, name, type, debits: String(debits), credits: String(credits) });
const FROM = '2036-02-28';
const THROUGH = '2036-03-02';
const DAY_ROWS: readonly DayRow[] = [
  dayRow('2036-02-27', COVE, '1010', 'Cove checking', 'asset', 999, 0), // the day before the span: never answered
  dayRow('2036-02-28', COVE, '1010', 'Cove checking', 'asset', 90_000, 12_500),
  dayRow('2036-02-28', COVE, '2010', 'Cove card', 'liability', 5_000, 7_500),
  dayRow('2036-02-28', COVE, '4010', 'Wages', 'revenue', 0, 90_000), // income: no move of the balance sheet's own accounts
  dayRow('2036-02-28', COVE, '6110', 'Groceries', 'expense', 7_500, 0),
  dayRow('2036-02-28', MILL, '1010', 'Mill checking', 'asset', 0, 4_000), // the same day and the same code, in another book
  dayRow('2036-02-28', MILL, '3010', 'Mill capital', 'equity', 4_000, 0), // equity: none either
  dayRow('2036-02-28', QUARRY, '1010', 'Quarry checking', 'asset', 66_600, 0), // another user's
  dayRow('2036-02-29', MILL, '1010', 'Mill checking', 'asset', 3_000, 3_000), // in and out in one day: no move
  dayRow('2036-02-29', MILL, '2200', 'Mill loan', 'liability', 8_000, 0), // paid down: below nothing
  dayRow('2036-03-02', COVE, '1010', 'Cove checking', ' Asset ', 0, 250), // the span's last day; its type as the chart saved it
  dayRow('2036-03-03', COVE, '1010', 'Cove checking', 'asset', 888, 0), // the day after it
];
/** What the route must answer the caller over the span, whole. */
const MOVED: readonly BalanceMove[] = [
  { day: '2036-02-28', book_id: COVE.id, code: '1010', side: 'asset', cents: 77_500 },
  { day: '2036-02-28', book_id: COVE.id, code: '2010', side: 'liability', cents: 2_500 },
  { day: '2036-02-28', book_id: MILL.id, code: '1010', side: 'asset', cents: -4_000 },
  { day: '2036-02-29', book_id: MILL.id, code: '2200', side: 'liability', cents: -8_000 },
  { day: '2036-03-02', book_id: COVE.id, code: '1010', side: 'asset', cents: -250 },
];

interface World {
  /** The cookie the request carries; null — none. */
  readonly cookie: string | null;
  /** When set, the one query fails with it. */
  readonly lost: Error | null;
  /** Every read, in order: the cookie, then each query by its name — and what each query was asked. */
  readonly calls: string[];
  readonly asked: unknown[];
  /** Each fault the route answered through failClosedResponse. */
  readonly faults: unknown[];
}
const worldOf = (cookie: string | null, lostTo: Error | null = null): World => ({ cookie, lost: lostTo, calls: [], asked: [], faults: [] });

/** A database that holds the made-up world — the users row, the books and the one query, and nothing else: another query is a failure. Which entries the query sums is T2's to pin; this answers its rows for the values it was asked. */
function prismaOf(world: World) {
  const note = (call: string, args: unknown): void => { world.calls.push(call); world.asked.push(args); };
  return {
    users: {
      findFirst: async (args: { readonly where: { readonly email: string } }): Promise<User | null> => {
        note('users.findFirst', args);
        const found = USERS.find((user) => user.email === args.where.email);
        return found === undefined ? null : found;
      },
    },
    entities: {
      findMany: async (args: { readonly where: Props; readonly select: Props }) => {
        note('entities.findMany', args);
        // As the database reads a where: every key a column, every value that column's; none, every book.
        return USER_BOOKS.filter((book) => Object.entries(args.where).every(([key, value]) => (book as unknown as Props)[key] === value)).map((book) => Object.fromEntries(Object.keys(args.select).map((key) => [key, (book as unknown as Props)[key]])));
      },
    },
    $queryRaw: async (_text: TemplateStringsArray, ...holes: unknown[]): Promise<unknown> => {
      const { values } = holes[0] as { readonly values: readonly string[] };
      note('$queryRaw', values);
      if (world.lost !== null) throw world.lost;
      const [user, ...rest] = values;
      const [from, through] = rest.slice(-2);
      const books = rest.slice(0, -2);
      return DAY_ROWS.filter((row) => row.book.userId === user && books.includes(row.book.id) && from <= row.day && row.day <= through)
        .map(({ book, ...row }) => ({ ...row, book_id: book.id }));
    },
  };
}

interface Answer { readonly status: number; readonly body: Record<string, unknown> }
/** The route's seven imports, whole and in order. */
const IMPORTS = [
  "import { NextRequest, NextResponse } from 'next/server';",
  "import { failClosedResponse } from '@/lib/http/failClosedResponse';",
  "import { prisma } from '@/lib/prisma';",
  "import { getVerifiedEmail } from '@/lib/cookie-auth';",
  "import { readOwnAccountDayRows, type OwnAccountDayRow } from '@/lib/books/ownAccountDays';",
  "import { balanceSheetOf } from '@/lib/books/statements';",
  "import { spanInput } from '@/lib/operations/ledger';",
];
/** One request of the route, its own code run over its imports: the database and the gate's helper stood in; the read, the statements function and the span rule the real ones. */
function ask(world: World, query: Readonly<Record<string, string>>): Promise<Answer> {
  const { GET } = load(ROUTE, {
    'next/server': { NextResponse: { json: (body: Record<string, unknown>, init: { readonly status: number } | undefined): Answer => ({ status: init === undefined ? 200 : init.status, body }) } },
    '@/lib/http/failClosedResponse': { failClosedResponse: (stage: string, message: string, error: unknown): Answer => { world.faults.push(error); return { status: 500, body: { error: message, stage } }; } },
    '@/lib/prisma': { prisma: prismaOf(world) },
    // The cookie as the gate reads it: none, or its signature checked by the real verifyCookie under the run's key.
    '@/lib/cookie-auth': { getVerifiedEmail: async (): Promise<string | null> => { world.calls.push('cookie'); return world.cookie === null ? null : verifyCookie(world.cookie); } },
    '@/lib/books/ownAccountDays': ownAccountDays,
    '@/lib/books/statements': statements,
    '@/lib/operations/ledger': ledger,
  }) as { GET: (request: unknown) => Promise<Answer> };
  return GET({ nextUrl: { searchParams: new URLSearchParams(query) } });
}

/** The network stood in while some work runs: each address asked kept with how it was asked, and answered as given. */
async function withFetch<T>(answer: { readonly status: number; readonly body: unknown }, work: () => Promise<T>): Promise<{ readonly value: T; readonly asked: readonly (readonly [string, unknown])[] }> {
  const asked: [string, unknown][] = [];
  const real = globalThis.fetch;
  globalThis.fetch = (async (url: unknown, init: unknown) => {
    asked.push([String(url), init]);
    return new Response(JSON.stringify(answer.body), { status: answer.status, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  try { return { value: await work(), asked }; } finally { globalThis.fetch = real; }
}

// ── The home's world: two Business books, a Trading and a Personal one, every read cut from the same entries ──

const LATHE: BookRef = { id: 'book-lathe', name: 'Lathe works', type: 'sole_prop' };
const KITE: BookRef = { id: 'book-kite', name: 'Kite repair', type: 'sole_prop' };
const SLATE: BookRef = { id: 'book-slate', name: 'Slate desk', type: 'trading' };
const ALDER: BookRef = { id: 'book-alder', name: 'Alder house', type: 'personal' };
const BOOKS: readonly BookRef[] = [ALDER, KITE, LATHE, SLATE];

type Kind = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
interface Account { readonly book: BookRef; readonly code: string; readonly name: string; readonly kind: Kind }
const account = (book: BookRef, saved: string, name: string, kind: Kind): Account => ({ book, code: saved, name, kind });
// Four books hold a 1010: an account is its book's, never its code's alone.
const A_BANK = account(ALDER, '1010', 'Alder checking', 'asset');
const A_SAVE = account(ALDER, '1020', 'Alder savings', 'asset');
const A_CARD = account(ALDER, '2010', 'Alder card', 'liability');
const A_LOAN = account(ALDER, '2200', 'Alder loan', 'liability');
const A_OPENED = account(ALDER, '3010', 'Alder opening', 'equity');
const A_WAGES = account(ALDER, '4010', 'Wages', 'revenue');
const A_DRAWS = account(ALDER, PERSONAL_DRAWS_CODE, 'Draws', 'revenue');
const A_DATA = account(ALDER, '5300', 'Price data', 'expense'); // a trading cost on the Personal book
const A_RENT = account(ALDER, '6010', 'Rent', 'expense');
const A_FOOD = account(ALDER, '6110', 'Groceries', 'expense');
const A_POWER = account(ALDER, '6200', 'Power', 'expense');
const A_PHONE = account(ALDER, '8020', 'Phone', 'expense');
const A_FLIGHTS = account(ALDER, '7010', 'Flights', 'expense');
const A_BAGS = account(ALDER, '7040', 'Luggage', 'expense');
const A_HOTELS = account(ALDER, '9010', 'Hotels', 'expense');
const L_BANK = account(LATHE, '1010', 'Lathe checking', 'asset');
const L_CAPITAL = account(LATHE, '3010', 'Lathe capital', 'equity');
const L_DRAWN = account(LATHE, '3200', 'Lathe draws', 'equity');
const L_SALES = account(LATHE, '4150', 'Bowl sales', 'revenue');
const L_WOOD = account(LATHE, '5110', 'Wood', 'expense');
const L_SHOP = account(LATHE, '6020', 'Workshop', 'expense');
const K_BANK = account(KITE, '1010', 'Kite checking', 'asset');
const K_CAPITAL = account(KITE, '3010', 'Kite capital', 'equity');
const K_FIXES = account(KITE, '4150', 'Repairs', 'revenue');
const K_CLOTH = account(KITE, '5110', 'Cloth', 'expense');
const S_CASH = account(SLATE, '1010', 'Slate cash', 'asset');
const S_CAPITAL = account(SLATE, '3010', 'Slate capital', 'equity');
const S_GAINS = account(SLATE, 'T-4100', 'Trading gains', 'revenue'); // its code as the chart saved it, with its book's letter
const S_LOSSES = account(SLATE, '5100', 'Trading losses', 'expense');
const S_FEES = account(SLATE, '5200', 'Commissions', 'expense');

/** An entry: its id, its day and its lines, each an account and its cents — a debit above nothing, a credit below. */
interface Entry { readonly id: string; readonly day: string; readonly lines: readonly (readonly [Account, number])[] }
const entry = (id: string, day: string, ...lines: Entry['lines'][number][]): Entry => {
  assert.equal(lines.reduce((sum, [, cents]) => sum + cents, 0), 0, `${id}: its debits are its credits`);
  return { id, day, lines };
};
const ENTRIES: readonly Entry[] = [
  entry('o-lathe', '2036-11-02', [L_BANK, 500_000], [L_CAPITAL, -500_000]),
  entry('o-alder', '2036-11-03', [A_BANK, 120_000], [A_SAVE, 800_000], [A_LOAN, -60_000], [A_OPENED, -860_000]),
  entry('o-slate', '2036-11-04', [S_CASH, 250_000], [S_CAPITAL, -250_000]),
  entry('o-kite', '2036-12-12', [K_BANK, 30_000], [K_CAPITAL, -30_000]),
  entry('o-food', '2036-12-10', [A_FOOD, 4_500], [A_CARD, -4_500]),
  // the year: January
  entry('wages-1', '2037-01-05', [A_BANK, 300_000], [A_WAGES, -300_000]),
  entry('food-1', '2037-01-09', [A_FOOD, 42_000], [A_CARD, -42_000]),
  entry('sale-1', '2037-01-20', [L_BANK, 260_000], [L_SALES, -260_000]),
  entry('wood-1', '2037-01-22', [L_WOOD, 61_000], [L_BANK, -61_000]),
  entry('trade-won', '2037-01-27', [S_CASH, 18_000], [S_GAINS, -18_000]),
  // February
  entry('card-paid', '2037-02-03', [A_CARD, 46_500], [A_BANK, -46_500]),
  entry('flight-1', '2037-02-10', [A_FLIGHTS, 55_000], [A_BANK, -55_000]),
  entry('trade-lost', '2037-02-14', [S_LOSSES, 7_500], [S_CASH, -7_500]),
  entry('drawn', '2037-02-20', [L_DRAWN, 90_000], [L_BANK, -90_000]),
  entry('drawn-in', '2037-02-20', [A_BANK, 90_000], [A_DRAWS, -90_000]),
  // March
  entry('fix-1', '2037-03-02', [K_BANK, 45_000], [K_FIXES, -45_000]),
  entry('cloth-1', '2037-03-04', [K_CLOTH, 52_000], [K_BANK, -52_000]),
  entry('rent-1', '2037-03-10', [A_RENT, 140_000], [A_BANK, -140_000]),
  entry('data-1', '2037-03-11', [A_DATA, 2_500], [A_CARD, -2_500]),
  entry('trade-both', '2037-03-15', [S_CASH, 5_000], [S_LOSSES, 4_000], [S_GAINS, -9_000]), // one trade on both of its accounts
  // April
  entry('hotel-1', '2037-04-01', [A_HOTELS, 30_000], [A_CARD, -30_000]),
  entry('trade-nothing', '2037-04-09', [S_LOSSES, 2_000], [S_GAINS, -2_000]), // a trade that came to nothing
  entry('put-by', '2037-04-20', [A_SAVE, 100_000], [A_BANK, -100_000]),
  entry('fees-1', '2037-04-22', [S_FEES, 1_200], [S_CASH, -1_200]),
  // May
  entry('bag-back', '2037-05-06', [A_BANK, 1_800], [A_BAGS, -1_800]), // a refund
  entry('power-1', '2037-05-12', [A_POWER, 9_000], [A_BANK, -9_000]),
  entry('shop-1', '2037-05-20', [L_SHOP, 45_000], [L_BANK, -45_000]),
  entry('phone-1', '2037-05-21', [A_PHONE, 3_000], [A_BANK, -3_000]),
  // June, through today — and one dated after it
  entry('wages-2', '2037-06-02', [A_BANK, 300_000], [A_WAGES, -300_000]),
  entry('food-2', '2037-06-10', [A_FOOD, 1_000], [A_BANK, -1_000]),
  entry('food-3', '2037-06-20', [A_FOOD, 9_900], [A_BANK, -9_900]),
];
/** Before every entry. */
const EVER = '2036-01-01';
const TODAY = '2037-06-10';
/** The dates: this year. The books are read through today, so July to December are months they were not read over. */
const YEAR: HomeSpan = { from: '2037-01-01', to: '2037-12-31' };
/** Three whole months behind today. */
const SPRING: HomeSpan = { from: '2037-03-01', to: '2037-05-31' };
const monthOf = (name: string, last: string): HomeSpan => ({ from: `${name}-01`, to: `${name}-${last}` });
/** Dates wholly after today: no books day. */
const AHEAD: HomeSpan = { from: '2037-08-03', to: '2037-10-04' };

/** An account's line as its statement signs it: an asset's and a cost's debits, the others' credits. */
const signed = ({ kind }: Account, cents: number): number => (kind === 'asset' || kind === 'expense' ? cents : -cents);
/** What each account of a kind holds over some days, by its code — one whose lines come to nothing a line too. */
function linesOf(book: BookRef, kind: Kind, from: string, through: string): StatementLine[] {
  const sums = new Map<Account, number>();
  for (const { day, lines } of ENTRIES) {
    if (day < from || day > through) continue;
    for (const [own, cents] of lines) {
      if (own.book !== book || own.kind !== kind) continue;
      const held = sums.get(own);
      sums.set(own, signed(own, cents) + (held === undefined ? 0 : held));
    }
  }
  return [...sums].map(([{ code: saved, name }, cents]) => ({ code: saved, name, cents })).sort((a, b) => byText(a.code, b.code));
}
const added = (lines: readonly StatementLine[]): number => lines.reduce((sum, { cents }) => sum + cents, 0);

const bank = (name: string, type: string, tie: BankTie): BankAccountRead => ({ name, mask: null, type, currency: FUNCTIONAL_CURRENCY, saved_cents: null, tie });
const tiedTo = ({ book, code: saved, name, kind }: Account, type: string = kind): BankTie => ({ book_id: book.id, code: saved, name, type });
/** The linked bank accounts: two of cash, one of them twice — and four that are none. */
const BANK: readonly BankAccountRead[] = [
  bank('Alder everyday', 'depository', tiedTo(A_BANK)),
  bank('Alder joint', 'depository', tiedTo(A_BANK)), // a second bank account on one row of the books: its money once
  bank('Lathe everyday', 'depository', tiedTo(L_BANK, ' Asset ')), // its row's type as the chart saved it
  bank('Alder put by', 'depository', { refused: 'made-up: tied to no row of the books' }),
  bank('Alder overdraft', 'depository', tiedTo(A_CARD)), // a row that is no asset
  bank('Alder card', 'credit', tiedTo(A_CARD)),
  bank('Slate broker', 'investment', tiedTo(S_CASH)), // an investment account is no cash
];
/** The balance sheets over some days. */
const sheetsOver = (days: readonly string[], linked: readonly BankAccountRead[] = BANK): BalanceSheetRead => ({
  days: days.map((day): BalanceSheetDay => ({
    day,
    books: BOOKS.map((book) => {
      const [assets, liabilities] = [linesOf(book, 'asset', EVER, day), linesOf(book, 'liability', EVER, day)];
      return { ...book, assets, liabilities, equity: [], total_assets_cents: added(assets), total_liabilities_cents: added(liabilities), total_equity_cents: added(assets) - added(liabilities), difference_cents: 0 };
    }),
  })),
  bank: linked,
});
/** Every day of a span, in order. */
const daysFrom = (from: string, through: string): string[] => { const days: string[] = []; for (let day = from; day <= through; day = shiftDay(day, 1)) days.push(day); return days; };
/** What each asset and liability account moved by on each day of a span, as the route answers it. */
const movesOver = (from: string, through: string): BalanceMovesRead => ({
  from, through,
  moves: daysFrom(from, through).flatMap((day) => BOOKS.flatMap((book) => (['asset', 'liability'] as const).flatMap((side) =>
    linesOf(book, side, day, day).filter(({ cents }) => cents !== 0).map(({ code: saved, cents }): BalanceMove => ({ day, book_id: book.id, code: saved, side, cents }))))),
});
const statementsOver = (from: string, through: string): SpanStatementsRead => ({
  from, through,
  books: BOOKS.map((book) => ({ ...book, revenue: linesOf(book, 'revenue', from, through), expenses: linesOf(book, 'expense', from, through), equity: [], unclassified: [] })),
  cash_flows: [KITE.id, LATHE.id, PERSONAL_FLOW_KEY].map((key) => ({ key, rows: [], months: [] })),
});
const monthsOver = (from: string, through: string): SpanMonthsRead => ({
  from, through,
  books: BOOKS.map((book) => ({ id: book.id, name: book.name, months: spanMonthsOf(from, through).map((m) => ({ month: m.month, revenue: linesOf(book, 'revenue', m.from, m.through), expenses: linesOf(book, 'expense', m.from, m.through) })) })),
});
const endsOver = (from: string, through: string): BalanceMonthsRead => ({
  from, through,
  books: BOOKS.map((book) => ({ id: book.id, name: book.name, months: spanMonthsOf(from, through).map((m) => ({ month: m.month, through: m.through, assets: linesOf(book, 'asset', EVER, m.through), liabilities: linesOf(book, 'liability', EVER, m.through) })) })),
});
/** The entries behind one books line over a span. */
function entriesOver(book: string, saved: string, from: string, through: string): StatementEntriesRead {
  const isIt = ([own]: Entry['lines'][number]): boolean => own.book.id === book && own.code === saved;
  const held = ENTRIES.filter(({ day, lines }) => from <= day && day <= through && lines.some(isIt));
  const entries = held.map(({ id, day, lines }) => ({ id, day, description: `made up: ${id}`, cents: lines.filter(isIt).reduce((sum, [own, cents]) => sum + signed(own, cents), 0) }));
  const [own] = held[0].lines.filter(isIt)[0];
  return { book, code: saved, name: own.name, type: own.kind, from, through, cents: entries.reduce((sum, { cents }) => sum + cents, 0), entries };
}

const AT = '2037-02-10T09:00:00.000Z';
/** A plan line of the Time tab with no record: its day, its account and its book, its place, and the days its booking covers. */
const planned = (day: string, { book, code: saved, name }: Account, location: LocationClass | null, covers: LedgerCovers | null = null): LedgerPlanRow => {
  const word = book.type === 'personal' ? BOOK_WORDS.personal : book.type === 'trading' ? BOOK_WORDS.trading : BOOK_WORDS.sole_prop;
  return {
    id: null, key: `routine_line:${name} ${day}:${AT}`, address: { kind: 'routine_line', id: `${name} ${day}`, instant: AT }, match: null,
    day, time: '09:00', place: null, book: word, location, segments: null, coa: { account: `${word.charAt(0)}-${saved}`, name },
    vendor: null, instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: name, rating: null, note: null, plannedItems: null, itemsAt: null, notes: null, what: null,
    cents: 77_700, outcome: null, actualCents: null, varianceCents: null, plannedMinutes: null, loggedMinutes: null,
    endDay: day, recurring: ONE_TIME_WORDS, frequency: null, covers, allDay: false, went: PLANNED_WORD,
  };
};
/** The Time tab's rows: seven days on the road through today — a flight's day, a booking's four nights with a second row inside it, and two nights of one that goes on past today. */
const TIME_ROWS: readonly LedgerSheetRow[] = [
  planned('2037-02-10', A_FLIGHTS, 'travel'),
  planned('2037-03-10', A_RENT, 'homebase'),
  planned('2037-04-01', A_HOTELS, 'travel', { from: '2037-04-01', to: '2037-04-05' }),
  planned('2037-04-03', A_BAGS, 'travel'),
  planned('2037-06-09', A_HOTELS, 'travel', { from: '2037-06-09', to: '2037-06-14' }),
  planned('2037-06-20', A_FLIGHTS, 'travel'),
];
const timeOver = ({ from, to }: HomeSpan): CompareRead => ({ from, to, sheet: TIME_ROWS.filter(({ day }) => from <= day && day <= to) });

// ── The page's reads, its statements, and its top ────────────────────────────

/** Every read of the page over some dates, each null while it is out. */
interface PageReads {
  readonly bar: HomeSpan;
  readonly time: Read<CompareRead> | null;
  readonly span: Read<SpanStatementsRead> | null;
  readonly months: Read<SpanMonthsRead> | null;
  readonly ends: Read<BalanceMonthsRead> | null;
  readonly sheets: Read<BalanceSheetRead> | null;
  readonly moves: Read<BalanceMovesRead> | null;
  readonly entries: Read<TradeEntries> | null;
}
/** The page's own statements over those reads (HomeStatements.tsx's own two workings). */
function statementsFrom({ bar, time, span, months, ends, sheets }: PageReads): StatementsOfTop {
  const reads = { dates: homeDatesOf(bar, TODAY), today: TODAY, time, span, sheets };
  const state: HomeStatementsState = holdsMonthColumns(bar) ? homeStatementsByMonthStateOf(reads, months, ends) : homeStatementsStateOf(reads);
  return state.kind === 'reading' || state.kind === 'ok' ? state : assert.fail(`the statements are ${JSON.stringify(state)}`);
}
/** Every read of the page over some dates, answered — those it does not ask with no books day, null. */
function everyRead(bar: HomeSpan): PageReads {
  const days = balanceSheetDaysOf(bar, TODAY);
  const through = days.second.through;
  const [time, sheets] = [fine(timeOver(bar)), fine(sheetsOver(days.asked))];
  if (days.first === null) return { bar, time, sheets, span: null, months: null, ends: null, moves: null, entries: null };
  const read: PageReads = { bar, time, sheets, span: fine(statementsOver(bar.from, through)), months: fine(monthsOver(bar.from, through)), ends: fine(endsOver(bar.from, through)), moves: fine(movesOver(bar.from, through)), entries: null };
  const asked = tradesAskedOf(statementsFrom(read));
  return asked === null ? read : { ...read, entries: fine(asked.lines.map((line) => line.books.map((held) => entriesOver(held.book, held.code, asked.span.from, asked.span.through)))) };
}
const topFrom = (reads: PageReads, held: StatementsOfTop = statementsFrom(reads)): HomeTopState =>
  homeTopStateOf({ statements: held, span: reads.bar, today: TODAY, time: reads.time, sheets: reads.sheets, moves: reads.moves, entries: reads.entries });

const okOf = <T,>(card: CardState<T>): T => (card.kind === 'ok' ? card.value : assert.fail(`the card is ${JSON.stringify(card)}`));
const sectionsOf = (state: StatementsOfTop): readonly StatementsSection[] => (state.kind === 'ok' ? state.sections : assert.fail('the statements are being read'));
/** The income statements over some dates, as the page works them: yours, and each company's. */
const pnlsOver = (bar: HomeSpan): { readonly yours: ProfitAndLoss; readonly companies: readonly ProfitAndLoss[] } => {
  const sections = sectionsOf(statementsFrom(everyRead(bar)));
  const [yours] = sections.filter(({ kind }) => kind === 'personal').map(({ pnl }) => okOf(pnl));
  return { yours, companies: sections.filter(({ kind }) => kind === 'llc').map(({ pnl }) => okOf(pnl)) };
};
/** The chart's days over some dates, as the leaf works them from the two reads. */
const worthOver = (bar: HomeSpan, linked: readonly BankAccountRead[] = BANK): readonly WorthDay[] => {
  const days = balanceSheetDaysOf(bar, TODAY);
  return worthDaysOf(movesOver(bar.from, days.second.through), sheetsOver(days.asked, linked), days);
};

// ── T1 · THE ROUTE ───────────────────────────────────────────────────────────

test('T1 THE ROUTE, BY CONTENT — GET alone; its seven imports and no other; the balance sheets route’s own gate opens the handler, nothing before it, then the span, then the caller’s books by the caller’s id; every query names the caller, and one read is asked for all of the books; no tab gate, no write, no call out, nothing made absolute, no raw error; the path is public by no entry of PUBLIC_PATHS, by the middleware’s own rule', () => {
  const route = code(ROUTE);
  const source = ts.createSourceFile(ROUTE, route, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS);
  assert.deepEqual(source.statements.filter(ts.isImportDeclaration).map((statement) => statement.getText()), IMPORTS);
  const exported = source.statements.filter((statement) => ts.canHaveModifiers(statement) && ts.getModifiers(statement)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword));
  assert.deepEqual(exported.map((statement) => (ts.isFunctionDeclaration(statement) && statement.name !== undefined ? statement.name.text : statement.getText())), ['GET'], 'GET, and nothing else exported');
  const handler = functionBody(route, 'GET');
  if (handler === null) return assert.fail('the route holds GET');
  // THE GATE, nothing before it: the verified cookie or 401, the users row by that email or 404.
  const gate = [
    "export async function GET(request: NextRequest) { try { const userEmail = await getVerifiedEmail(); if (!userEmail) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }",
    "const user = await prisma.users.findFirst({ where: { email: userEmail } }); if (!user) { return NextResponse.json({ error: 'User not found' }, { status: 404 }); }",
  ].join(' ');
  const body = squash(handler);
  assert.ok(body.startsWith(gate), `the handler opens: ${body.slice(0, gate.length)}`);
  // THEN the span, the books, the one read for all of them, the answer — in this order, each once.
  const pieces = [
    "const span = spanInput(request.nextUrl.searchParams.get('from'), request.nextUrl.searchParams.get('through'));",
    'const books = await prisma.entities.findMany({ where: { userId: user.id }, select: { id: true } });',
    'const rows = books.length === 0 ? [] : await readOwnAccountDayRows(prisma, { userId: user.id, entityIds: books.map((book) => book.id), from, through });',
    'return NextResponse.json({ from, through, moves });',
    "catch (error) { return failClosedResponse('Balance sheet days GET', ",
  ];
  const rest = body.slice(gate.length);
  const at = pieces.map((piece) => { assert.equal(count(rest, piece), 1, piece); return rest.indexOf(piece); });
  assert.deepEqual(at, [...at].sort((a, b) => a - b), 'in this order');
  // EVERY QUERY NAMES THE CALLER: two through the client, one read handed it — and it reads no more.
  assert.deepEqual([...handler.matchAll(/\bprisma\b(?:\.\w+)*/g)].map((m) => m[0]), ['prisma.users.findFirst', 'prisma.entities.findMany', 'prisma'], 'the users row, the books, and the client handed to the one read');
  assert.equal(count(route, 'readOwnAccountDayRows('), 1, 'one read, whatever the number of books');
  assert.equal(count(route, 'userId: user.id'), 2, 'the books and the read, each by the caller’s id');
  assert.doesNotMatch(route, /requireTabAccess|requireTier|requireAdmin|tab:|cookies\(/, 'no tab gate, and no raw cookie value');
  assert.doesNotMatch(route, /\.(?:create|update|upsert|delete)(?:Many)?\(|\$(?:queryRaw|executeRaw|transaction)|\b(?:INSERT|UPDATE|DELETE|SELECT)\b/, 'no write, and no query text of its own');
  assert.doesNotMatch(route, /\bfetch\(|https?:|plaid|stripe|openai|anthropic/i, 'no call out');
  assert.doesNotMatch(route, /Math\.|toFixed|parseFloat/, 'nothing made absolute, nothing rounded');
  assert.doesNotMatch(route, /error\.|String\(error|console\./, 'no raw error');
  // THE PATH IS NOT PUBLIC: the middleware's own list and its own rule, run.
  const middleware = ts.createSourceFile(MIDDLEWARE, code(MIDDLEWARE), ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS);
  const own = middleware.statements.filter((statement) => (ts.isVariableStatement(statement) && statement.declarationList.declarations.some((d) => d.name.getText() === 'PUBLIC_PATHS')) || (ts.isFunctionDeclaration(statement) && statement.name?.text === 'isPublic'));
  assert.equal(own.length, 2, 'the list and the rule');
  const isPublic = new Function(`${compiled(own.map((statement) => statement.getText()).join('\n'))}\nreturn isPublic;`)() as (path: string) => boolean;
  assert.deepEqual([isPublic('/'), isPublic('/api/balance-sheet/days')], [true, false]);
});

test('T1 THE ROUTE, RUN — no cookie, a cookie whose signature was changed, one signed under another key and one with no signature each answer 401 having read nothing but the cookie; a signed cookie of no user answers 404 having read the users row alone; a span that is no span, upside down or past the longest answers 400 by its field before a book is read; then what each account of the caller’s books and of no other’s moved by on each day, on its own side and signed as its statement signs it, both ends of the span in — an income line, a cost, an equity line and an account that came to nothing that day none; one read for all of the books; a user of no book, no move and no read; a read that fails, 500 with no raw error', async () => {
  const cookie = signCookie(TANSY.email);
  const span = { from: FROM, through: THROUGH };
  // THE GATE: four cookies that are no one's.
  const signature = cookie.slice(TANSY.email.length + 1);
  const cookies: readonly (readonly [string, string | null])[] = [
    ['no cookie', null],
    ['a signature changed', `${TANSY.email}.${signature.slice(0, -1)}${signature.endsWith('0') ? '1' : '0'}`],
    ['signed under another key', `${TANSY.email}.${createHmac('sha256', 'another made-up key').update(TANSY.email).digest('hex')}`],
    ['no signature', TANSY.email],
  ];
  for (const [what, value] of cookies) {
    const world = worldOf(value);
    assert.deepEqual(await ask(world, span), { status: 401, body: { error: 'Unauthorized' } }, what);
    assert.deepEqual(world.calls, ['cookie'], `${what}: nothing read but the cookie`);
  }
  // A SIGNED COOKIE OF NO USER.
  const nobody = worldOf(signCookie('nobody@made-up'));
  assert.deepEqual(await ask(nobody, span), { status: 404, body: { error: 'User not found' } });
  assert.deepEqual(nobody.calls, ['cookie', 'users.findFirst'], 'the users row alone');
  // A SPAN THAT IS NO SPAN: by its field, in the span rule's words, before a book is read.
  const refused: readonly (readonly [Readonly<Record<string, string>>, string, string])[] = [
    [{}, 'from', "from null is not a 'YYYY-MM-DD' day"],
    [{ from: FROM }, 'through', "to null is not a 'YYYY-MM-DD' day"],
    [{ from: '2036-02-30', through: THROUGH }, 'from', "from \"2036-02-30\" is not a 'YYYY-MM-DD' day"],
    [{ from: THROUGH, through: FROM }, 'through', `to ${FROM} is before from ${THROUGH}`],
    [{ from: '2035-01-01', through: '2036-02-05' }, 'through', 'from and to span 401 days — at most 400'],
  ];
  for (const [query, field, message] of refused) {
    const world = worldOf(cookie);
    assert.deepEqual(await ask(world, query), { status: 400, body: { error: 'Validation', field, message } }, JSON.stringify(query));
    assert.deepEqual(world.calls, ['cookie', 'users.findFirst'], `${JSON.stringify(query)}: no book read`);
  }
  // THE ANSWER, whole.
  const world = worldOf(cookie);
  assert.deepEqual(await ask(world, span), { status: 200, body: { ...span, moves: MOVED } });
  assert.deepEqual(world.faults, []);
  // WHAT IT READ: the cookie, the users row by the verified email, the books by the caller's id — then ONE read for the two of them, by that id, those books and the span.
  assert.deepEqual(world.calls, ['cookie', 'users.findFirst', 'entities.findMany', '$queryRaw']);
  assert.deepEqual(world.asked, [{ where: { email: TANSY.email } }, { where: { userId: TANSY.id }, select: { id: true } }, [TANSY.id, MILL.id, COVE.id, FROM, THROUGH]]);
  // ANOTHER CALLER: their own book, and nothing of these.
  const other = worldOf(signCookie(ROOK.email));
  assert.deepEqual(await ask(other, span), { status: 200, body: { ...span, moves: [{ day: FROM, book_id: QUARRY.id, code: '1010', side: 'asset', cents: 66_600 }] } });
  // NO BOOK: no move, and no row read.
  const none = worldOf(signCookie(LINNET.email));
  assert.deepEqual(await ask(none, span), { status: 200, body: { ...span, moves: [] } });
  assert.deepEqual(none.calls, ['cookie', 'users.findFirst', 'entities.findMany']);
  // A READ THAT FAILS: the raw error stays on the server.
  const fault = new Error('made-up: the ledger went away');
  const failing = worldOf(cookie, fault);
  assert.deepEqual(await ask(failing, span), { status: 500, body: { error: 'Failed to load the balance sheet day by day', stage: 'Balance sheet days GET' } });
  assert.deepEqual(failing.faults, [fault]);
});

// ── T2 · THE READS ───────────────────────────────────────────────────────────

test('T2 THE READS — the one query: the caller’s entries, live ones only, on the books’ own accounts, both ends of its span in and closing entries with them, summed by day and account and in that order; asked with no book, or with an id that is no string, refused before it reads; an answer checked whole for the span that was asked: the route’s failure in its own words, another span, no moves, a move with no book or no code, on no day, past the span, before it, out of its order, on neither side and not in whole cents each not ok by name; what an answer carries beyond a move is not carried on; the one request and its address', async () => {
  // THE QUERY, over a client that keeps what it is handed and answers two made-up rows.
  const kept: { readonly text: string; readonly holes: readonly unknown[] }[] = [];
  const rows = [
    { day: FROM, book_id: COVE.id, code: '1010', name: 'Cove checking', type: 'asset', debits: '90000', credits: '12500' },
    { day: THROUGH, book_id: MILL.id, code: '2200', name: 'Mill loan', type: 'liability', debits: '0', credits: '-8000' },
  ];
  const db = { $queryRaw: async (text: TemplateStringsArray, ...holes: unknown[]) => { kept.push({ text: squash(text.join('[where]')), holes }); return rows; } } as unknown as Parameters<typeof readOwnAccountDayRows>[0];
  assert.deepEqual(await readOwnAccountDayRows(db, { userId: TANSY.id, entityIds: [MILL.id, COVE.id], from: FROM, through: THROUGH }), [
    { day: FROM, bookId: COVE.id, code: '1010', name: 'Cove checking', type: 'asset', debits: 90_000, credits: 12_500 },
    { day: THROUGH, bookId: MILL.id, code: '2200', name: 'Mill loan', type: 'liability', debits: 0, credits: -8_000 },
  ]);
  assert.equal(kept.length, 1, 'asked once, for both books');
  const [{ text, holes }] = kept;
  assert.equal(text, squash(`
    SELECT to_char(je.date, 'YYYY-MM-DD') AS day, coa.entity_id AS book_id, coa.code, coa.name, coa.account_type AS type,
      COALESCE(SUM(CASE WHEN le.entry_type = 'D' THEN le.amount ELSE 0 END), 0)::text AS debits,
      COALESCE(SUM(CASE WHEN le.entry_type = 'C' THEN le.amount ELSE 0 END), 0)::text AS credits
    FROM ledger_entries le JOIN journal_entries je ON le.journal_entry_id = je.id JOIN chart_of_accounts coa ON le.account_id = coa.id
    WHERE [where]
    GROUP BY je.date, coa.id, coa.entity_id, coa.code, coa.name, coa.account_type
    ORDER BY je.date ASC, coa.entity_id ASC, coa.code ASC, coa.name ASC`));
  assert.equal(holes.length, 1);
  const where = holes[0] as { readonly sql: string; readonly values: readonly unknown[] };
  assert.equal(where.sql, 'je."userId" = ? AND je.is_reversal = false AND je.reversed_by_entry_id IS NULL AND coa.entity_id IN (?,?) AND je.date >= ?::date AND je.date <= ?::date', 'its filters, whole — and none on closing entries');
  assert.deepEqual(where.values, [TANSY.id, MILL.id, COVE.id, FROM, THROUGH]);
  // REFUSED BEFORE IT READS.
  await assert.rejects(readOwnAccountDayRows(db, { userId: TANSY.id, entityIds: [], from: FROM, through: THROUGH }), { message: NO_DAYS_BOOK_ASKED_WORDS });
  await assert.rejects(readOwnAccountDayRows(db, { userId: TANSY.id, entityIds: [COVE.id, null as unknown as string], from: FROM, through: THROUGH }), { message: 'statements: the accounts of a book day by day were asked for with a book id that is not a string — null' });
  assert.equal(kept.length, 1, 'neither read anything');

  // THE ANSWER, checked whole.
  const [from, last] = ['2035-06-29', '2035-07-02'];
  const moved = (day: string, saved: string, side: BalanceMove['side'], cents: number): BalanceMove => ({ day, book_id: 'book-fern', code: saved, side, cents });
  const whole = { from, through: last, moves: [moved(from, '1010', 'asset', 4_100), moved(from, '2010', 'liability', -300), moved(last, '1010', 'asset', -75)] };
  const readAs = (value: Record<string, unknown>) => balanceMovesAnswerOf({ ok: true, value }, from, last);
  assert.deepEqual(readAs(whole), { ok: true, value: whole });
  assert.deepEqual(readAs({ ...whole, moves: [] }), { ok: true, value: { ...whole, moves: [] } }, 'no move: whole all the same');
  assert.deepEqual(readAs({ ...whole, made: 'up', moves: whole.moves.map((move) => ({ ...move, name: 'Fern checking', amount: 1 })) }), { ok: true, value: whole }, 'nothing else of what came is carried on');
  // NOT OK, BY NAME.
  const second = (change: Props) => ({ ...whole, moves: whole.moves.map((move, i) => (i === 1 ? { ...move, ...change } : move)) });
  const refused: readonly (readonly [Record<string, unknown>, string])[] = [
    [{ ...whole, from: '2035-06-28' }, `the days came back for "2035-06-28" → "${last}", not the ${from} → ${last} that was asked`],
    [{ ...whole, through: '2035-07-03' }, `the days came back for "${from}" → "2035-07-03", not the ${from} → ${last} that was asked`],
    [{ from, through: last }, 'the days came back without their moves'],
    [{ ...whole, moves: { first: whole.moves[0] } }, 'the days came back without their moves'],
    [{ ...whole, moves: [whole.moves[0], null] }, 'the days came back with move 2 of 2 without its book and its code'],
    [second({ book_id: undefined }), 'the days came back with move 2 of 3 without its book and its code'],
    [second({ code: 2010 }), 'the days came back with move 2 of 3 without its book and its code'],
    [second({ day: '2035-06-31' }), 'the days came back with move 2 of 3, of 2010, on "2035-06-31" — not a day'],
    [second({ day: undefined }), 'the days came back with move 2 of 3, of 2010, on undefined — not a day'],
    [second({ day: '2035-07-03' }), `the days came back with move 2 of 3, of 2010, on 2035-07-03 — past ${last}`],
    [{ ...whole, moves: [{ ...whole.moves[0], day: '2035-06-28' }, ...whole.moves.slice(1)] }, `the days came back with move 1 of 3, of 1010, on 2035-06-28 — before ${from}, the day it follows`],
    [{ ...whole, moves: [whole.moves[2], whole.moves[0], whole.moves[1]] }, `the days came back with move 2 of 3, of 1010, on ${from} — before ${last}, the day it follows`],
    [second({ side: 'equity' }), 'the days came back with move 2 of 3, of 2010, on the side "equity" — neither asset nor liability'],
    [second({ cents: 20.5 }), 'the days came back with move 2 of 3, of 2010, not in whole cents'],
    [second({ cents: '300' }), 'the days came back with move 2 of 3, of 2010, not in whole cents'],
  ];
  for (const [value, words] of refused) assert.deepEqual(readAs(value), { ok: false, words: statementFailedWords(words) });
  // THE ROUTE'S FAILURE, in its own words.
  assert.deepEqual(balanceMovesAnswerOf(lost('made-up: the days would not come'), from, last), { ok: false, words: 'Your books could not be read — made-up: the days would not come' });
  // THE ONE REQUEST: its address, and the way every read here is asked.
  const asked = await withFetch({ status: 200, body: whole }, () => readBalanceMoves(from, last));
  assert.deepEqual(asked.value, { ok: true, value: whole });
  assert.deepEqual(asked.asked, [[`/api/balance-sheet/days?from=${from}&through=${last}`, { cache: 'no-store', redirect: 'manual' }]], 'asked once');
  const signedOut = await withFetch({ status: 401, body: { error: 'Unauthorized' } }, () => readBalanceMoves(from, last));
  assert.deepEqual(signedOut.value, { ok: false, words: statementFailedWords(SIGNED_OUT_WORDS) });
});

// ── T3 · THE DAYS ────────────────────────────────────────────────────────────

/** What the four books come to at the end of each day something moved, worked by hand: net worth, cash on hand, total assets. Every day between two of them is the one before it. */
const CLOSED: readonly (readonly [day: string, worth: number, cash: number, assets: number])[] = [
  ['2036-12-31', 1_635_500, 620_000, 1_700_000], // the day before this year
  ['2037-01-05', 1_935_500, 920_000, 2_000_000], // wages: all three up
  ['2037-01-09', 1_893_500, 920_000, 2_000_000], // on the card: owed more, and nothing left
  ['2037-01-20', 2_153_500, 1_180_000, 2_260_000], // a sale of a Business book
  ['2037-01-22', 2_092_500, 1_119_000, 2_199_000],
  ['2037-01-27', 2_110_500, 1_119_000, 2_217_000], // a trade won: no cash of a linked bank account
  ['2037-02-03', 2_110_500, 1_072_500, 2_170_500], // the card paid: less owned, less owed
  ['2037-02-10', 2_055_500, 1_017_500, 2_115_500],
  ['2037-02-14', 2_048_000, 1_017_500, 2_108_000],
  ['2037-02-20', 2_048_000, 1_017_500, 2_108_000], // drawn from one linked account to the other: nothing moved in all
  ['2037-03-02', 2_093_000, 1_017_500, 2_153_000], // into an account no bank account is tied to
  ['2037-03-04', 2_041_000, 1_017_500, 2_101_000],
  ['2037-03-10', 1_901_000, 877_500, 1_961_000],
  ['2037-03-11', 1_898_500, 877_500, 1_961_000],
  ['2037-03-15', 1_903_500, 877_500, 1_966_000],
  ['2037-04-01', 1_873_500, 877_500, 1_966_000],
  ['2037-04-20', 1_873_500, 777_500, 1_966_000], // put by, in an account whose tie was refused: cash alone moved
  ['2037-04-22', 1_872_300, 777_500, 1_964_800],
  ['2037-05-06', 1_874_100, 779_300, 1_966_600],
  ['2037-05-12', 1_865_100, 770_300, 1_957_600],
  ['2037-05-20', 1_820_100, 725_300, 1_912_600],
  ['2037-05-21', 1_817_100, 722_300, 1_909_600],
  ['2037-06-02', 2_117_100, 1_022_300, 2_209_600],
  ['2037-06-10', 2_116_100, 1_021_300, 2_208_600], // today
];
/** Those figures on every day of a span. */
const closedOver = (from: string, through: string): WorthDay[] => daysFrom(from, through).map((day) => {
  const [, worth, cash, assets] = CLOSED.filter(([closed]) => closed <= day).at(-1) as (typeof CLOSED)[number];
  return { day, worth, cash, assets };
});

test('T3 THE DAYS — net worth, cash on hand and total assets at the end of every day over a Personal, a Trading and two Business books, the day before the dates first and today last: a day of wages, one on a card, one that pays the card, one drawn from a book to another, one put by, a trade, and a day nothing moved on; cash is the two accounts a depository is tied to, one of them tied twice and counted once — no card, no investment account, no refused tie; with none linked, null on every day and the others as they were; dates wholly behind today end on their own last day', () => {
  const year = worthOver(YEAR);
  assert.equal(year.length, 162, 'the day before the dates, and the 161 through today');
  assert.deepEqual(year, closedOver('2036-12-31', TODAY));
  assert.deepEqual(worthOver(SPRING), closedOver('2037-02-28', '2037-05-31'));
  // NONE LINKED — no bank account at all, or only those that are no cash.
  const none = year.map((day) => ({ ...day, cash: null }));
  assert.deepEqual(worthOver(YEAR, []), none);
  assert.deepEqual(worthOver(YEAR, BANK.slice(3)), none, 'a refused tie, a tie to what is owed, a card and an investment account are none');
  // ONE LINKED: its own account alone, though the other books hold one of the same code.
  assert.deepEqual(worthOver(YEAR, BANK.slice(2, 3)).map(({ cash }) => cash).filter((cash, i, all) => cash !== all[i - 1]), [500_000, 760_000, 699_000, 609_000, 564_000]);
  // A DAY ALONE: the day before it, and it.
  assert.deepEqual(worthOver({ from: TODAY, to: TODAY }), closedOver('2037-06-09', TODAY));
});

/** Work a leaf refuses by name: its code, and its words. */
const refusesDays = (work: () => unknown, saved: WorthChartErrorCode, words: string): void =>
  assert.throws(work, (error: unknown) => { assert.ok(error instanceof WorthChartError, String(error)); assert.deepEqual([error.code, error.message], [saved, `WORTH CHART: ${words}`]); return true; });

test('T3 REFUSED BY NAME — dates that hold no books day, a day the balance sheets do not hold, moves of another span, a move in a book they do not hold, a figure that is not whole cents; and the tie, account by account, each named with the two figures: one that moved, one that did not, one the balance sheet alone holds, one the moves alone know — by its code, which is all a move says — and one of a code four books hold; an account the moves alone know that came back to nothing is no refusal', () => {
  const days = balanceSheetDaysOf(YEAR, TODAY);
  const sheets = sheetsOver(days.asked);
  const moves = movesOver(YEAR.from, TODAY);
  const withMoves = (change: (all: readonly BalanceMove[]) => readonly BalanceMove[]): BalanceMovesRead => ({ ...moves, moves: change(moves.moves) });
  assert.deepEqual(worthDaysOf(moves, sheets, days), closedOver('2036-12-31', TODAY), 'whole, they are taken');

  refusesDays(() => worthDaysOf(moves, sheets, balanceSheetDaysOf(AHEAD, TODAY)), 'no-day', 'these dates hold no day of your books');
  refusesDays(() => worthDaysOf(moves, { ...sheets, days: sheets.days.slice(1) }, days), 'no-day', 'the balance sheets hold no 2036-12-31');
  refusesDays(() => worthDaysOf(moves, { ...sheets, days: sheets.days.slice(0, 1) }, days), 'no-day', `the balance sheets hold no ${TODAY}`);
  for (const span of [{ from: '2037-01-02', through: TODAY }, { from: YEAR.from, through: '2037-06-09' }]) {
    refusesDays(() => worthDaysOf({ ...moves, ...span }, sheets, days), 'bad-span', `the days came for ${span.from} → ${span.through}, not the ${YEAR.from} → ${TODAY} between the two balance sheets`);
  }
  refusesDays(() => worthDaysOf(withMoves((all) => [...all, { day: TODAY, book_id: QUARRY.id, code: '1010', side: 'asset', cents: 0 }]), sheets, days), 'no-book', 'the days hold 1010 of the book "book-quarry", which the balance sheets do not hold');
  refusesDays(() => worthDaysOf(withMoves(([first, ...rest]) => [{ ...first, cents: 300_000.5 }, ...rest]), sheets, days), 'not-cents', 'what is owned on 2037-01-05 comes to 300000.5, which is not a whole number of cents');

  // THE TIE. The words, whole, once — then by the one place they are typed.
  const apart = (account: string, carried: number, sheet: number): string => daysTieWords(account, 'Jun 10, 2037', functionalMoneyWords(carried), functionalMoneyWords(sheet));
  assert.equal(apart('1010 (Alder checking)', 1, -250), '1010 (Alder checking): day by day it reads $0.01 through Jun 10, 2037; the balance sheet through Jun 10, 2037 reads -$2.50. The two reads of your books disagree — reload the page.');
  /** The last balance sheet with one account of a book reading another figure — or, held by none before, a new one. */
  const lastSheet = ({ book, code: saved, name, kind }: Account, cents: number): BalanceSheetRead => ({
    ...sheets,
    days: sheets.days.map((sheet, i) => (i === 0 ? sheet : {
      ...sheet,
      books: sheet.books.map((held) => {
        if (held.id !== book.id) return held;
        const side = kind === 'asset' ? 'assets' : 'liabilities';
        return { ...held, [side]: [...held[side].filter((line) => line.code !== saved), { code: saved, name, cents }] };
      }),
    })),
  });
  // One that moved: a day's move lost, and a move a cent off.
  refusesDays(() => worthDaysOf(withMoves((all) => all.filter((move) => !(move.book_id === SLATE.id && move.day === '2037-02-14'))), sheets, days), 'not-tied', apart('1010 (Slate cash)', 271_800, 264_300));
  refusesDays(() => worthDaysOf(moves, lastSheet(A_CARD, 32_501), days), 'not-tied', apart('2010 (Alder card)', 32_500, 32_501));
  // One that did not move: carried from the first sheet as it stood, read another way on the last.
  refusesDays(() => worthDaysOf(moves, lastSheet(A_LOAN, 64_000), days), 'not-tied', apart('2200 (Alder loan)', 60_000, 64_000));
  // One the last sheet alone holds: no day carries it.
  refusesDays(() => worthDaysOf(moves, lastSheet(account(KITE, '1090', 'Kite tin', 'asset'), 1_200), days), 'not-tied', apart('1090 (Kite tin)', 0, 1_200));
  // One the moves alone know.
  const till = (day: string, cents: number): BalanceMove => ({ day, book_id: LATHE.id, code: '1080', side: 'asset', cents });
  refusesDays(() => worthDaysOf(withMoves((all) => [...all, till(TODAY, 700)]), sheets, days), 'not-tied', apart('1080', 700, 0));
  // A code four books hold: the book it is of.
  refusesDays(() => worthDaysOf(withMoves((all) => all.map((move) => (move.day === '2037-03-02' ? { ...move, book_id: LATHE.id } : move))), sheets, days), 'not-tied', apart('1010 (Kite checking)', -22_000, 23_000));
  // In and out again, and known to no sheet: it comes to nothing on both, and its days are said.
  const [first, , held] = moves.moves;
  assert.ok(first.day < '2037-01-10' && held.day >= '2037-01-11', 'two days with no other move between');
  const back = worthDaysOf(withMoves(([one, two, ...rest]) => [one, two, till('2037-01-10', 700), till('2037-01-11', -700), ...rest]), sheets, days);
  assert.deepEqual(back.filter(({ day }) => day >= '2037-01-09' && day <= '2037-01-11').map(({ worth }) => worth), [1_893_500, 1_894_200, 1_893_500]);
});

// ── T4 · WHAT IS SHOWN ───────────────────────────────────────────────────────

const viewOf = (days: readonly WorthDay[], measure: WorthKey, shown: WorthWindowKey) => {
  const view = worthViewOf(days, measure, shown);
  return view === null ? assert.fail(`no ${measure} to show`) : view;
};
/** Some days of one figure each, made up from a first day on. */
const daysOf = (first: string, figures: readonly number[]): WorthDay[] => figures.map((cents, i) => ({ day: shiftDay(first, i), worth: cents, cash: cents, assets: cents }));

test('T4 WHAT IS SHOWN — each measure over all of the days and over a window, always with the day before those shown; its last figure, its change from that day and its share of it, falling with its minus; of nothing, and of a figure below nothing, no share; cash with none linked, no figure at all; the windows offered: those shorter than the dates by more than a day, then all of them — said as this year’s only for this year; a day’s words, a point’s, and the days shown with the currency', () => {
  const year = worthOver(YEAR);
  const said = (days: readonly WorthDay[], measure: WorthKey, shown: WorthWindowKey) => {
    const { points, end, change } = viewOf(days, measure, shown);
    return [points.length, points[0].day, end, change.cents, change.text, change.share];
  };
  assert.deepEqual(viewOf(year, 'worth', 'all').points, year.map(({ day, worth }) => ({ day, cents: worth })), 'every day, in order');
  assert.deepEqual(said(year, 'worth', 'all'), [162, '2036-12-31', '$21,161.00', 480_600, '$4,806.00', '29.4%']);
  assert.deepEqual(said(year, 'worth', '1m'), [31, '2037-05-11', '$21,161.00', 242_000, '$2,420.00', '12.9%'], 'thirty days, and the day before them');
  assert.deepEqual(said(year, 'worth', '3m'), [92, '2037-03-11', '$21,161.00', 217_600, '$2,176.00', '11.5%']);
  assert.deepEqual(said(year, 'cash', 'all'), [162, '2036-12-31', '$10,213.00', 401_300, '$4,013.00', '64.7%']);
  assert.deepEqual(said(year, 'cash', '1m'), [31, '2037-05-11', '$10,213.00', 242_000, '$2,420.00', '31.1%']);
  assert.deepEqual(said(year, 'assets', 'all'), [162, '2036-12-31', '$22,086.00', 508_600, '$5,086.00', '29.9%']);
  assert.deepEqual(said(worthOver(SPRING), 'worth', 'all'), [93, '2037-02-28', '$18,171.00', -230_900, '-$2,309.00', '-11.3%'], 'dates over which it fell');
  assert.equal(worthViewOf(worthOver(YEAR, []), 'cash', 'all'), null, 'no bank account is linked: no figure, and no view');
  refusesDays(() => worthViewOf([], 'worth', 'all'), 'no-day', 'the chart was asked for with no day');
  // THE SHARE: of something. None of nothing, nor of a figure below it.
  assert.deepEqual(viewOf(daysOf('2037-01-01', [0, 5_000]), 'worth', 'all').change, { cents: 5_000, text: '$50.00', share: null });
  assert.deepEqual(viewOf(daysOf('2037-01-01', [-2_000, 1_000]), 'worth', 'all').change, { cents: 3_000, text: '$30.00', share: null });
  assert.deepEqual(viewOf(daysOf('2037-01-01', [5_000, 5_000]), 'worth', 'all').change, { cents: 0, text: '$0.00', share: '0.0%' });
  assert.deepEqual([shareWords(1, 3), shareWords(-1, 3), shareWords(3, 2), shareWords(-1, 10_000), shareWords(1_996, 2_000)], ['33.3%', '-33.3%', '150.0%', '0.0%', '99.8%']);
  // THE WINDOWS OFFERED, by how many days the dates hold.
  const offered = (dates: number, thisYear: boolean): string => worthWindowsOf(daysOf('2036-12-31', Array.from({ length: dates + 1 }, () => 1)), thisYear).map(({ words }) => words).join(' ');
  assert.deepEqual(worthWindowsOf(year, true), [{ key: '1m', words: '1M' }, { key: '3m', words: '3M' }, { key: 'all', words: 'YTD' }]);
  assert.deepEqual([1, 28, 30, 31, 32, 91, 92, 93, 184, 185, 365].map((dates) => offered(dates, false)), ['', '', '', '', '1M All', '1M All', '1M All', '1M 3M All', '1M 3M All', '1M 3M 6M All', '1M 3M 6M All']);
  assert.deepEqual([offered(31, true), offered(161, true), offered(365, true)], ['', '1M 3M YTD', '1M 3M 6M YTD']);
  // THE WORDS OF A DAY.
  assert.deepEqual([chartDayWords('2037-03-05', false), chartDayWords('2037-03-05', true)], ['Mar 5', 'Mar 5, 2037']);
  assert.equal(pointWords({ day: '2037-12-25', cents: -4_250 }), 'Dec 25, 2037: -$42.50');
  assert.equal(shownDaysWords(viewOf(year, 'worth', 'all')), 'Jan 1 – Jun 10, 2037 · USD', 'the day before the dates is none of them');
  assert.equal(shownDaysWords(viewOf(year, 'worth', '1m')), 'May 12 – Jun 10, 2037 · USD');
  // THE THREE MEASURES, by name.
  assert.deepEqual(WORTH_KEYS.map((key) => WORTH_MEASURES[key].name), ['Net worth', 'Cash on hand', 'Total assets']);
});

/** A line's curves: where each opens, its two handles, and where it ends. */
function curvesOf(line: string): { readonly from: PlotPoint; readonly leaves: PlotPoint; readonly arrives: PlotPoint; readonly to: PlotPoint }[] {
  const [first, ...rest] = line.split('C').map((piece) => piece.replace('M', '').split(' ').map(Number));
  assert.ok(line.startsWith('M') && first.length === 2 && rest.every((one) => one.length === 6 && one.every(Number.isFinite)), line);
  let from: PlotPoint = { x: first[0], y: first[1] };
  return rest.map(([ax, ay, bx, by, x, y]) => {
    const curve = { from, leaves: { x: ax, y: ay }, arrives: { x: bx, y: by }, to: { x, y } };
    from = curve.to;
    return curve;
  });
}
/** A line held to its points: one curve from each to the next, and every place of a curve between the two figures it joins. */
function holdsItsPoints(line: string, points: readonly PlotPoint[]): void {
  const curves = curvesOf(line);
  assert.deepEqual([curves[0].from, ...curves.map(({ to }) => to)], points, 'through every point, in order');
  for (const { from, leaves, arrives, to } of curves) {
    const [over, under] = [Math.min(from.y, to.y) - 0.02, Math.max(from.y, to.y) + 0.02]; // a place is kept to a hundredth
    for (let i = 0; i <= 20; i += 1) {
      const t = i / 20;
      const y = (1 - t) ** 3 * from.y + 3 * (1 - t) ** 2 * t * leaves.y + 3 * (1 - t) * t ** 2 * arrives.y + t ** 3 * to.y;
      assert.ok(y >= over && y <= under, `from ${from.y} to ${to.y} the line stands at ${y}`);
    }
  }
}

test('T4 THE PLOT — its box, its marks on whole steps with their words, a place for every point, and the words under it: by month, each at the middle of its days, every other one of a long year in a narrow room; by day when the months are few, the first and the last among them, fewer in a narrow room; a figure in thousands with its k, and one under a step of a thousand without; the same figure every day, nothing at all, and figures either side of nothing, three marks at least; the line through every point and never past two points’ figures, a turn flat; the point nearest a place, and where the day’s words and the walking input stand; one day alone, no line', () => {
  const { points } = viewOf(worthOver(YEAR), 'worth', 'all');
  const plot = worthPlotOf(points, 760, 260);
  assert.deepEqual([plot.left, plot.right, plot.top, plot.foot], [51, 749, 14, 228]);
  assert.deepEqual(plot.marks, [{ y: 14, words: '$22.5k' }, { y: 56.8, words: '$21k' }, { y: 99.6, words: '$19.5k' }, { y: 142.4, words: '$18k' }, { y: 185.2, words: '$16.5k' }, { y: 228, words: '$15k' }]);
  assert.equal(plot.points.length, 162);
  assert.deepEqual([plot.points[0], plot.points[20], plot.points[161]], [{ x: 51, y: 189.34 }, { x: 137.71, y: 41.53 }, { x: 749, y: 52.21 }], 'the day before the dates, the highest day, and today');
  holdsItsPoints(plot.line, plot.points);
  assert.equal(plot.area, `${plot.line}L749 228L51 228Z`);
  // THE WORDS, BY MONTH: January is the first point's own next.
  const under = (days: readonly WorthPoint[], width: number): string => worthPlotOf(days, width, 260).words.map(({ words }) => words).join(' ');
  assert.equal(under(points, 760), 'Jan Feb Mar Apr May Jun');
  assert.equal(under(points, 360), 'Jan Feb Mar Apr May Jun');
  for (const [i, x] of [120.37, 248.26, 376.16, 508.39, 640.61, 729.49].entries()) assert.ok(Math.abs(plot.words[i].x - x) < 0.02, `${plot.words[i].words} at ${plot.words[i].x}`);
  const long = viewOf(daysOf('2036-12-31', Array.from({ length: 366 }, (_, i) => 100_000 + i)), 'worth', 'all').points;
  assert.equal(under(long, 545), 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec');
  assert.equal(under(long, 544), 'Jan Mar May Jul Sep Nov');
  // BY DAY.
  const spring = viewOf(worthOver(SPRING), 'worth', 'all').points;
  assert.equal(under(spring, 490), 'Feb 28 Mar 18 Apr 6 Apr 24 May 13 May 31');
  assert.equal(under(spring, 489), 'Feb 28 Mar 31 Apr 30 May 31');
  assert.equal(under(spring.slice(0, 2), 760), 'Feb 28 Mar 1');
  // THE MARKS.
  const plotOf = (width: number, ...figures: number[]) => worthPlotOf(daysOf('2037-01-01', figures).map(({ day, worth }) => ({ day, cents: worth })), width, 260);
  const marks = (...figures: number[]): string => plotOf(760, ...figures).marks.map(({ words }) => words).join(' ');
  assert.equal(marks(50_000, 50_000, 50_000), '$625 $500 $375', 'one figure every day, on a mark: the one over it and the one under');
  assert.equal(marks(45_000, 45_000), '$625 $500 $375');
  assert.equal(marks(42_000, 42_000), '$500 $375 $250', 'one figure between two marks: a third on its own side');
  assert.equal(marks(0, 0), '$1 $0 -$1', 'nothing at all');
  assert.equal(marks(-30_000, 10_000), '$100 $0 -$100 -$200 -$300');
  assert.equal(marks(-450_000, 150_000), '$1.5k $0 -$1.5k -$3k -$4.5k');
  assert.equal(marks(-150_000, 50_000), '$500 $0 -$500 -$1,000 -$1,500');
  const flat = plotOf(760, 50_000, 50_000, 50_000);
  assert.deepEqual(flat.points, [{ x: 51, y: 121 }, { x: 400, y: 121 }, { x: 749, y: 121 }]);
  holdsItsPoints(flat.line, flat.points);
  assert.deepEqual([markWords(125_000_000, 25_000_000), markWords(150_000, 50_000), markWords(0, 25_000_000)], ['$1,250k', '$1,500', '$0']);
  // THE ROOM BEFORE THE BOX, for those words: less in a narrow room, and in any as much as the widest of them needs.
  assert.deepEqual([plotOf(399, 50_000, 50_000).left, plotOf(400, 50_000, 50_000).left, worthPlotOf(points, 399, 260).left, plotOf(400, -150_000, 50_000).left], [44, 51, 51, 58]);
  // THE LINE, over figures that jump: it never swings past one, and is level at a turn.
  const jagged = [90, 10, 12, 12, 95, 60, 61, 5].map((y, i): PlotPoint => ({ x: i * 30, y }));
  holdsItsPoints(linePathOf(jagged), jagged);
  assert.deepEqual(curvesOf(linePathOf(jagged)).slice(0, 2).map(({ arrives, leaves }) => [leaves.y, arrives.y]), [[63.33, 10], [10, 12]], 'down to a turn, and away from it, flat');
  // THE POINT NEAREST, THE WALKING INPUT, AND THE DAY'S WORDS.
  assert.deepEqual([nearestOf(plot, -40), nearestOf(plot, 137), nearestOf(plot, 9_999)], [0, 20, 161]);
  assert.deepEqual(walkBoxOf(plot), { left: 43, width: 714 });
  assert.deepEqual(dayBoxOf(plot, plot.points[0]), { left: 51, top: 119.34 }, 'held inside at the first day');
  assert.deepEqual(dayBoxOf(plot, plot.points[20]), { left: 71.71, top: 55.53 }, 'under its point, where there is no room over it');
  assert.deepEqual(dayBoxOf(plot, plot.points[161]), { left: 617, top: 66.21 }, 'held inside at the last');
  refusesDays(() => worthPlotOf(points.slice(0, 1), 760, 260), 'no-day', 'a line is drawn between two days at least, and 1 came');
});

// ── T5 · THE FOUR NUMBERS ────────────────────────────────────────────────────

const refusesTop = (work: () => unknown, saved: HomeTopErrorCode, words: string): void =>
  assert.throws(work, (error: unknown) => { assert.ok(error instanceof HomeTopError, String(error)); assert.deepEqual([error.code, error.message], [saved, `DASHBOARD: ${words}`]); return true; });
const amount = (cents: number): PnlRow['actual'] => ({ cents, text: functionalMoneyWords(cents) });
/** A statement with one of its rows changed, by the row's key. */
const withRow = (statement: ProfitAndLoss, key: string, change: (row: PnlRow) => PnlRow): ProfitAndLoss => ({
  ...statement, items: statement.items.map((item): PnlItem => (item.kind !== 'label' && item.row.key === key ? { ...item, row: change(item.row) } : item)),
});
const words = (said: string): TopUnder => ({ figure: null, lean: null, words: said });
/** What the made-up year's four numbers are, worked by hand — each its value, what stands under it, and its running total: nothing, then each month through June. */
const YEAR_CARDS: Readonly<Record<TopKey, TopCard>> = {
  // 6,900.00 came in; 1,950.00 went to Homebase and 832.00 to Travel.
  personal: { value: '$4,118.00', under: { figure: '59.7%', lean: 'up', words: 'saved' }, line: [0, 258_000, 293_000, 153_000, 123_000, 112_800, 411_800] },
  // 3,050.00 of revenue over the two books; 1,580.00 of costs.
  business: { value: '$1,470.00', under: { figure: '48.2%', lean: 'up', words: 'margin' }, line: [0, 199_000, 199_000, 192_000, 192_000, 147_000, 147_000] },
  // 143.00 on the Trading book, less 25.00 the Personal book paid for its prices.
  trading: { value: '+$118.00', under: { figure: '66.7%', lean: null, words: 'win rate, 3 trades' }, line: [0, 18_000, 10_500, 13_000, 11_800, 11_800, 11_800] },
  // 832.00 over seven days on the road.
  travel: { value: '$832.00', under: words('$118.86 / day'), line: [0, 0, 55_000, 55_000, 85_000, 83_200, 83_200] },
};

test('T5 THE FOUR NUMBERS — Personal savings, Business profit over both companies, Trading P&L and Travel spend: each value, the words under it, the way it leans and its running total from nothing, a month the books were not read over left out; dates inside one month, no line; a loss leaning down, and of nothing no share but words — no income, no revenue, no business book, no travel days; the trades being read, not read with why, none, one and more; Personal savings and Trading P&L together Your net income to the cent, or both refused with the three figures', () => {
  const { yours, companies } = pnlsOver(YEAR);
  assert.deepEqual(personalCardOf(yours), YEAR_CARDS.personal);
  assert.deepEqual(businessCardOf(companies), YEAR_CARDS.business);
  assert.deepEqual(tradingCardOf(yours, { count: 3, won: 2 }), YEAR_CARDS.trading);
  assert.deepEqual(travelCardOf(yours, 7), YEAR_CARDS.travel);
  // DATES INSIDE ONE MONTH: no month column, no line.
  const march = pnlsOver(monthOf('2037-03', '31'));
  assert.deepEqual(personalCardOf(march.yours), { value: '-$1,400.00', under: words('No income'), line: [] });
  assert.deepEqual(businessCardOf(march.companies), { value: '-$70.00', under: { figure: '-15.6%', lean: 'down', words: 'margin' }, line: [] }, 'a loss on the 450.00 of one of them');
  assert.deepEqual(tradingCardOf(march.yours, { count: 1, won: 1 }), { value: '+$25.00', under: { figure: '100.0%', lean: null, words: 'win rate, 1 trade' }, line: [] });
  assert.deepEqual(travelCardOf(march.yours, 0), { value: '$0.00', under: words('No travel days'), line: [] });
  const february = pnlsOver(monthOf('2037-02', '28'));
  assert.deepEqual(personalCardOf(february.yours), { value: '$350.00', under: { figure: '38.9%', lean: 'up', words: 'saved' }, line: [] }, 'what was drawn came in');
  assert.deepEqual(businessCardOf(february.companies), { value: '$0.00', under: words('No revenue'), line: [] });
  assert.deepEqual(tradingCardOf(february.yours, { count: 1, won: 0 }), { value: '-$75.00', under: { figure: '0.0%', lean: null, words: 'win rate, 1 trade' }, line: [] });
  // NOTHING AT ALL: no plus, no share, no line.
  const before = pnlsOver(monthOf('2036-07', '31'));
  assert.deepEqual([personalCardOf(before.yours), businessCardOf(before.companies), tradingCardOf(before.yours, { count: 0, won: 0 }), travelCardOf(before.yours, 0)].map(({ value, under, line }) => [value, under, line]), [
    ['$0.00', words('No income'), []], ['$0.00', words('No revenue'), []], ['$0.00', words('No closed trades'), []], ['$0.00', words('No travel days'), []],
  ]);
  assert.deepEqual(businessCardOf([]), { value: '—', under: words('No business book yet'), line: [] });
  // THE TRADES, being read and not read: the number stands.
  const { value, line } = YEAR_CARDS.trading;
  assert.deepEqual(tradingCardOf(yours, null), { value, under: words('Reading your trades…'), line });
  assert.deepEqual(tradingCardOf(yours, 'made-up: the trades would not come'), { value, under: { ...words('Win rate not read'), why: 'made-up: the trades would not come' }, line });
  // THE TIE.
  const untied = withRow(yours, 'net income', (row) => ({ ...row, actual: amount(423_601) }));
  for (const work of [() => personalCardOf(untied), () => tradingCardOf(untied, null)]) refusesTop(work, 'not-tied', 'Personal savings of $4,118.00 and Trading P&L of $118.00 do not add to Your net income, which reads $4,236.01');
  assert.deepEqual(travelCardOf(untied, 7), YEAR_CARDS.travel, 'Travel spend is no part of the tie');
  // A ROW THAT IS NOT THERE, and one with no figure.
  refusesTop(() => personalCardOf({ ...yours, items: yours.items.filter((item) => item.kind !== 'total') }), 'no-row', 'the income statement holds no net income');
  refusesTop(() => businessCardOf([{ ...companies[0], items: [] }]), 'no-row', 'the income statement holds no llc profit');
  refusesTop(() => personalCardOf(withRow(yours, 'net income', (row) => ({ ...row, actual: { cents: null, text: '—' } }))), 'not-cents', 'Your net income has no figure');
  // THE RUNNING TOTAL, and the small line drawn of it.
  assert.deepEqual([runningOf([]), runningOf([null, null]), runningOf([5, null, -2]), runningOf([0])], [[], [], [0, 5, 3], [0, 0]]);
  assert.deepEqual([topLineOf([]), topLineOf([0])], [null, null], 'under two points, none');
  assert.deepEqual(topLineOf([0, 100]), { line: 'M0 34C33.33 23.33 66.67 12.67 100 2', area: 'M0 34C33.33 23.33 66.67 12.67 100 2L100 36L0 36Z' });
  assert.deepEqual(topLineOf([0, 0])?.line, 'M0 18C33.33 18 66.67 18 100 18', 'one figure all along stands in the middle');
});

// ── T6 · CLOSED TRADES, DAYS ON THE ROAD ─────────────────────────────────────

/** The entries behind each of some lines, as the route answers them over a span. */
const answersOver = (lines: readonly TradeLine[], from: string, through: string): StatementEntriesRead[][] => lines.map((line) => line.books.map(({ book, code: saved }) => entriesOver(book, saved, from, through)));

test('T6 CLOSED TRADES, DAYS ON THE ROAD — a trade is an entry behind the gains and the losses of your Trading books: one on both accounts once, by what it came to over the two; one that came to nothing not at all; the fees none; the same entry of two books two; entries that do not add to their line, a line whose entries were not handed over and a code no rule reads refused by name; a travel day is a Personal row’s own whose place is Travel, and each night its booking covers — not the morning it ends, not twice; a Homebase row, a business row, a day before the dates and one past the books not counted', () => {
  const { yours } = pnlsOver(YEAR);
  const lines = tradeLinesOf(yours);
  assert.deepEqual(lines, [
    { side: 'gains', actual: amount(29_000), books: [{ book: SLATE.id, code: 'T-4100' }] },
    { side: 'losses', actual: amount(13_500), books: [{ book: SLATE.id, code: '5100' }] },
  ], 'asked by the book and by its code as the chart saved it — the commissions are no trade');
  const answers = answersOver(lines, YEAR.from, TODAY);
  assert.deepEqual(answers.map(([{ entries }]) => entries.map(({ id }) => id)), [['trade-won', 'trade-both', 'trade-nothing'], ['trade-lost', 'trade-both', 'trade-nothing']]);
  assert.deepEqual(closedTradesOf(lines, answers), { count: 3, won: 2 });
  // One month at a time: the trade on both accounts, and the one that came to nothing.
  const over = (month: HomeSpan) => { const held = tradeLinesOf(pnlsOver(month).yours); return [held.length, closedTradesOf(held, answersOver(held, month.from, month.to))]; };
  assert.deepEqual(over(monthOf('2037-03', '31')), [2, { count: 1, won: 1 }]);
  assert.deepEqual(over(monthOf('2037-04', '30')), [2, { count: 0, won: 0 }]);
  assert.deepEqual(over(monthOf('2037-02', '28')), [1, { count: 1, won: 0 }]);
  assert.deepEqual(over(monthOf('2037-05', '31')), [0, { count: 0, won: 0 }], 'no line of trades');
  // THE SAME ENTRY OF TWO BOOKS: two trades.
  const [[gains]] = answers;
  const one = (book: string, cents: number): StatementEntriesRead => ({ ...gains, book, cents, entries: [{ id: 'the-same', day: '2037-01-27', description: 'made up', cents }] });
  assert.deepEqual(closedTradesOf([{ side: 'losses', actual: amount(100), books: [] }], [[one('book-a', 300), one('book-b', -200)]]), { count: 2, won: 1 }, 'a loss given back is one that won');
  // REFUSED BY NAME.
  const short = [[{ ...gains, entries: gains.entries.slice(1) }], answers[1]];
  refusesTop(() => closedTradesOf(lines, short), 'not-tied', lineTieWords('$110.00', '$290.00'));
  refusesTop(() => closedTradesOf(lines, answers.slice(0, 1)), 'no-row', 'the entries behind $135.00 of losses were not handed over');
  const [slate] = yours.items.flatMap((item) => (item.kind === 'line' && item.row.name === SLATE.name ? [item.row] : []));
  assert.throws(() => tradeLinesOf(withRow(yours, slate.key, (row) => ({ ...row, opens: row.opens.map((opened) => ({ ...opened, books: [{ book: SLATE.id, code: 'P-4100' }] })) }))), (error: unknown) => error instanceof HomeTopError && error.code === 'not-a-code' && error.message.startsWith('DASHBOARD: Trading gains: "P-4100" is no account of a Trading book — '));

  // DAYS ON THE ROAD.
  const road = ['2037-02-10', '2037-04-01', '2037-04-02', '2037-04-03', '2037-04-04', '2037-06-09', '2037-06-10'];
  assert.deepEqual(travelDaysOf(TIME_ROWS, YEAR.from, TODAY), road, 'the flight’s day, the booking’s four nights with the row inside it once, and the nights through today of the one that goes on');
  const more = [
    ...TIME_ROWS,
    planned('2037-03-20', L_SHOP, 'travel', { from: '2037-03-20', to: '2037-03-23' }), // a business trip
    planned('2036-12-30', A_HOTELS, 'travel', { from: '2036-12-30', to: '2037-01-02' }), // booked before the dates: its nights from their first day on
    planned('2036-12-20', A_FLIGHTS, 'travel'),
  ];
  assert.deepEqual(travelDaysOf(more, YEAR.from, TODAY), ['2037-01-01', ...road]);
  assert.deepEqual(travelDaysOf(more, '2037-04-02', '2037-04-02'), ['2037-04-02'], 'a night inside a booking, its own row on another day');
  assert.deepEqual(travelDaysOf(more, '2037-05-01', '2037-05-31'), []);
});

// ── T7 · THE RING ────────────────────────────────────────────────────────────

/** What a pick of the ring says: its title, each part's name, figure and share, the total, and its words for none. */
const ringOf = ({ title, parts, total, none }: Spending) => [title, parts.map(({ name, amount: said, share }) => [name, said, share].join(' ')), total, none];
/** Arcs held to the ring: each opens where the one before it ends, a hair left between, and the last a hair before the top. */
function goesRound(parts: readonly SpendingPart[]): void {
  const arcs = ringArcsOf(parts).flatMap((arc) => (arc === null ? [] : [arc]));
  const ends = arcs.map(({ opens, length }) => opens + length + 0.7);
  assert.equal(arcs[0].opens, 0, 'from the top');
  for (const [i, end] of ends.entries()) assert.ok(Math.abs(end - (i === arcs.length - 1 ? 100 : arcs[i + 1].opens)) < 0.002, `arc ${i + 1} ends at ${end}`);
}

test('T7 THE RING — the accounts behind each of the four picks, the largest first: Personal’s Homebase and Travel costs, every business book’s costs with one code of two books two parts, Trading’s losses, fees and trading costs and never its gains, and Travel’s; four at most, past them the largest three and the rest together; each part’s share of those above nothing; a refund its figure, the long dash and no arc; nothing spent, its words; the arcs in order all round, a hair between two, less after one too short to spare it, and one part alone the whole ring', () => {
  const { yours, companies } = pnlsOver(YEAR);
  const personal = spendingOf('personal', yours, []);
  assert.deepEqual(ringOf(personal), ['Spending', ['Rent $1,400.00 50%', 'Flights $550.00 20%', 'Groceries $430.00 15%', 'Other $402.00 14%'], '$2,782.00', null], 'the other three costs, less the refund');
  const business = spendingOf('business', null, companies);
  assert.deepEqual(ringOf(business), ['Spending', ['Wood $610.00 39%', 'Cloth $520.00 33%', 'Workshop $450.00 28%'], '$1,580.00', null], 'your own statement is not asked for');
  const trading = spendingOf('trading', yours, []);
  assert.deepEqual(ringOf(trading), ['Losses & fees', ['Trading losses $135.00 78%', 'Price data $25.00 15%', 'Commissions $12.00 7%'], '$172.00', null]);
  const travel = spendingOf('travel', yours, []);
  assert.deepEqual(ringOf(travel), ['Spending', ['Flights $550.00 65%', 'Hotels $300.00 35%', 'Luggage -$18.00 —'], '$832.00', null]);
  // FOUR ACCOUNTS: each said, and no Other.
  assert.deepEqual(ringOf(spendingOf('personal', pnlsOver({ from: '2037-01-01', to: '2037-04-30' }).yours, [])), ['Spending', ['Rent $1,400.00 52%', 'Flights $550.00 21%', 'Groceries $420.00 16%', 'Hotels $300.00 11%'], '$2,670.00', null]);
  // NOTHING SPENT, one part alone, and a refund alone.
  const june = pnlsOver(monthOf('2037-06', '30'));
  assert.deepEqual(TOP_KEYS.map((key) => ringOf(spendingOf(key, june.yours, june.companies))), [
    ['Spending', ['Groceries $10.00 100%'], '$10.00', null],
    ['Spending', [], '$0.00', 'No spending in these dates'],
    ['Losses & fees', [], '$0.00', 'No losses or fees in these dates'],
    ['Spending', [], '$0.00', 'No spending in these dates'],
  ]);
  assert.deepEqual(ringArcsOf(spendingOf('personal', june.yours, []).parts), [{ opens: 0, length: 100 }], 'the whole ring, with no hair');
  const back = spendingOf('travel', pnlsOver(monthOf('2037-05', '31')).yours, []);
  assert.deepEqual([ringOf(back), ringArcsOf(back.parts)], [['Spending', ['Luggage -$18.00 —'], '-$18.00', null], [null]]);
  refusesTop(() => spendingOf('personal', null, companies), 'no-row', 'Personal was asked for without your income statement');
  // THE ARCS.
  assert.deepEqual(ringArcsOf(personal.parts), [{ opens: 0, length: 49.624 }, { opens: 50.324, length: 19.07 }, { opens: 70.093, length: 14.757 }, { opens: 85.55, length: 13.75 }]);
  assert.deepEqual(ringArcsOf(travel.parts), [{ opens: 0, length: 64.006 }, { opens: 64.706, length: 34.594 }, null]);
  for (const { parts } of [personal, business, trading, travel]) goesRound(parts);
  const part = (cents: number): SpendingPart => ({ key: String(cents), name: 'made up', cents, amount: '', share: '' });
  assert.deepEqual(ringArcsOf([part(99_900), part(100)]), [{ opens: 0, length: 99.2 }, { opens: 99.9, length: 0.05 }], 'too short to spare a hair: half of it is drawn');
});

// ── T8 · THE TOP'S STATE ─────────────────────────────────────────────────────

/** What each number, each pick of the ring and the chart came to, in a word each — in the numbers' own order. */
const kindsOf = ({ cards, spending, chart }: HomeTopState) => [TOP_KEYS.map((key) => cards[key].kind).join(' '), TOP_KEYS.map((key) => spending[key].kind).join(' '), chart.kind];
const wordsOf = (card: CardState<unknown>): readonly string[] => (card.kind === 'failed' ? card.words : assert.fail(`the card is ${card.kind}`));
/** The page's statements with some sections' income statements in another state. DASH-07 (2027-01-01): re-pointed — what the page's card draws goes with them, as it stood: the top reads the sections alone. */
const withPnl = (state: StatementsOfTop, which: (section: StatementsSection) => boolean, pnl: CardState<ProfitAndLoss>): StatementsOfTop =>
  (state.kind === 'ok' ? { ...state, sections: state.sections.map((section) => (which(section) ? { ...section, pnl } : section)) } : assert.fail('the statements are being read'));

test('T8 THE TOP’S STATE — each number and each pick of the ring waits for the income statements it is read from, Travel spend for the Time tab too, the chart for the balance sheets and the moves, and nothing for more: each read missing and failed in turn, and all that stands beside it as it was; a company still being read holds the profit back; the Trading number never waits for its trades, and says they are being read, or were not; a leaf’s refusal said in words, any other error thrown; what the trades’ entries are asked by, and when; dates with no books day hold no chart and wait for nothing', () => {
  const reads = everyRead(YEAR);
  const held = statementsFrom(reads);
  const whole = topFrom(reads);
  assert.deepEqual(TOP_KEYS.map((key) => okOf(whole.cards[key])), TOP_KEYS.map((key) => YEAR_CARDS[key]));
  assert.deepEqual(TOP_KEYS.map((key) => okOf(whole.spending[key]).total), ['$2,782.00', '$1,580.00', '$172.00', '$832.00']);
  assert.deepEqual(okOf(whole.chart), closedOver('2036-12-31', TODAY));
  assert.equal(whole.thisYear, true);
  assert.deepEqual([topFrom(everyRead(SPRING)).thisYear, topFrom(everyRead({ from: YEAR.from, to: TODAY })).thisYear], [false, false], 'this year is its first day through its last');

  /** A state against the whole one: its kinds, and everything that is ok in it as it was. */
  const stands = (state: HomeTopState, kinds: readonly string[], what: string): void => {
    assert.deepEqual(kindsOf(state), kinds, what);
    for (const key of TOP_KEYS) {
      if (state.cards[key].kind === 'ok') assert.deepEqual(state.cards[key], whole.cards[key], `${what}: ${key} stands`);
      if (state.spending[key].kind === 'ok') assert.deepEqual(state.spending[key], whole.spending[key], `${what}: what was spent, ${key}, stands`);
    }
    if (state.chart.kind === 'ok') assert.deepEqual(state.chart, whole.chart, `${what}: the chart stands`);
  };
  const [allOk, allRead, allLost] = ['ok', 'reading', 'failed'].map((kind) => TOP_KEYS.map(() => kind).join(' '));
  // EACH READ MISSING, IN TURN — first those an income statement is worked from, then the rest.
  for (const read of ['time', 'span', 'months'] as const) stands(topFrom({ ...reads, [read]: null }), [allRead, allRead, 'ok'], `${read} being read`);
  stands(topFrom({ ...reads, ends: null }), [allOk, allOk, 'ok'], 'the month-ends, which only a balance sheet waits for');
  stands(topFrom({ ...reads, sheets: null }), [allRead, allRead, 'reading'], 'the balance sheets, which the page itself waits for');
  stands(topFrom({ ...reads, sheets: null }, held), [allOk, allOk, 'reading'], 'the balance sheets alone');
  stands(topFrom({ ...reads, moves: null }), [allOk, allOk, 'reading'], 'the moves');
  stands(topFrom({ ...reads, time: null }, held), ['ok ok ok reading', allOk, 'ok'], 'the Time tab, with your income statement worked out');
  stands(topFrom(reads, { kind: 'reading' }), [allRead, allRead, 'ok'], 'the page being read: the chart waits for no statement');
  // EACH READ FAILED, IN TURN, in its own words.
  const gone = (what: string) => lost(`made-up: ${what} would not come`);
  for (const read of ['time', 'span', 'months'] as const) {
    const state = topFrom({ ...reads, [read]: gone(read) });
    stands(state, [allLost, allLost, 'ok'], `${read} failed`);
    for (const key of TOP_KEYS) assert.ok(wordsOf(state.cards[key]).includes(gone(read).words) && wordsOf(state.spending[key]).includes(gone(read).words), `${key} says why`);
  }
  const noTime = topFrom({ ...reads, time: gone('the Time tab') }, held);
  stands(noTime, ['ok ok ok failed', allOk, 'ok'], 'the Time tab failed, with your income statement worked out');
  assert.deepEqual(wordsOf(noTime.cards.travel), [gone('the Time tab').words]);
  for (const [change, said] of [
    [{ sheets: gone('the sheets') }, [gone('the sheets').words]], [{ moves: gone('the moves') }, [gone('the moves').words]],
    [{ sheets: gone('the sheets'), moves: gone('the moves') }, [gone('the sheets').words, gone('the moves').words]],
  ] as const) {
    const state = topFrom({ ...reads, ...change }, held);
    stands(state, [allOk, allOk, 'failed'], said.join(' '));
    assert.deepEqual(wordsOf(state.chart), said);
  }
  // ONE STATEMENT, AND NOT THE OTHERS.
  const [mine, one] = [(section: StatementsSection) => section.kind === 'personal', (section: StatementsSection) => section.key === KITE.id];
  stands(topFrom(reads, withPnl(held, mine, { kind: 'reading' })), ['reading ok reading reading', 'reading ok reading reading', 'ok'], 'your income statement being read');
  stands(topFrom(reads, withPnl(held, mine, { kind: 'failed', words: ['made-up: yours'] })), ['failed ok failed failed', 'failed ok failed failed', 'ok'], 'your income statement failed');
  stands(topFrom(reads, withPnl(held, one, { kind: 'reading' })), ['ok reading ok ok', 'ok reading ok ok', 'ok'], 'one company being read: no profit of the other alone');
  const lostOne = topFrom(reads, withPnl(held, one, { kind: 'failed', words: ['made-up: Kite repair'] }));
  stands(lostOne, ['ok failed ok ok', 'ok failed ok ok', 'ok'], 'one company failed');
  assert.deepEqual(wordsOf(lostOne.cards.business), ['made-up: Kite repair']);
  // THE TRADES: the number stands, and says what its trades are at.
  const under = (state: HomeTopState): TopUnder => { const { value, under: said } = okOf(state.cards.trading); assert.equal(value, '+$118.00'); return said; };
  assert.deepEqual(under(topFrom({ ...reads, entries: null })), words('Reading your trades…'));
  assert.deepEqual(under(topFrom({ ...reads, entries: gone('the trades') })), { ...words('Win rate not read'), why: gone('the trades').words });
  if (reads.entries === null || !reads.entries.ok) return assert.fail('the trades are read');
  const [gains, losses] = reads.entries.value;
  const apart = topFrom({ ...reads, entries: fine([gains, [{ ...losses[0], entries: losses[0].entries.slice(1) }]]) });
  assert.deepEqual(under(apart), { ...words('Win rate not read'), why: statementFailedWords(`DASHBOARD: ${lineTieWords('$60.00', '$135.00')}`) }, 'entries that do not add to their line');
  // A LEAF'S REFUSAL, said in words where it stops.
  const moves = movesOver(YEAR.from, TODAY);
  const untied = topFrom({ ...reads, moves: fine({ ...moves, moves: moves.moves.slice(1) }) });
  stands(untied, [allOk, allOk, 'failed'], 'the days do not come to the balance sheet');
  assert.deepEqual(wordsOf(untied.chart), [statementFailedWords(`WORTH CHART: ${daysTieWords('1010 (Alder checking)', 'Jun 10, 2037', '$1,573.00', '$4,573.00')}`)]);
  const { yours } = pnlsOver(YEAR);
  const cut = topFrom(reads, withPnl(held, mine, { kind: 'ok', value: withRow(yours, 'net income', (row) => ({ ...row, actual: amount(1) })) }));
  stands(cut, ['failed ok failed ok', allOk, 'ok'], 'savings and trading are not your net income');
  assert.deepEqual(wordsOf(cut.cards.personal), [statementFailedWords('DASHBOARD: Personal savings of $4,118.00 and Trading P&L of $118.00 do not add to Your net income, which reads $0.01')]);
  assert.throws(() => topFrom(reads, withPnl(held, mine, { kind: 'ok', value: { ...yours, items: null as unknown as ProfitAndLoss['items'] } })), TypeError, 'an error of the code’s own is thrown');
  // WHAT THE ENTRIES ARE ASKED BY: your Trading lines, over the span they were read over — once your statement is worked out.
  assert.deepEqual(tradesAskedOf(held), { lines: tradeLinesOf(yours), span: { from: YEAR.from, through: TODAY } });
  assert.deepEqual([{ kind: 'reading' } as const, withPnl(held, mine, { kind: 'reading' }), withPnl(held, mine, { kind: 'failed', words: [] })].map(tradesAskedOf), [null, null, null]);
  const may = everyRead(monthOf('2037-05', '31'));
  assert.equal(tradesAskedOf(statementsFrom(may)), null, 'no line of trades: nothing to ask');
  assert.deepEqual(okOf(topFrom(may).cards.trading).under, words('No closed trades'), 'and nothing to wait for');
  // NO BOOKS DAY: no chart, and nothing read or waited for.
  const ahead = everyRead(AHEAD);
  assert.deepEqual([ahead.span, ahead.months, ahead.ends, ahead.moves, ahead.entries], [null, null, null, null, null]);
  const none = topFrom(ahead);
  assert.deepEqual(kindsOf(none), [allOk, allOk, 'ok']);
  assert.equal(okOf(none.chart), null);
  assert.deepEqual(TOP_KEYS.map((key) => okOf(none.cards[key])), ['No income', 'No revenue', 'No closed trades', 'No travel days'].map((said) => ({ value: '$0.00', under: words(said), line: [] })));
  assert.deepEqual(TOP_KEYS.map((key) => okOf(none.spending[key]).none), ['No spending in these dates', 'No spending in these dates', 'No losses or fees in these dates', 'No spending in these dates']);
  assert.equal(none.thisYear, false);
  assert.equal(tradesAskedOf(statementsFrom(ahead)), null);
});

// ── THE STAGE: a component's own code, run as a browser runs it, as far as these need ──

type Kid = Drawn | string;
/** Where the chart's room stands on the made-up page, from its left edge. */
const ROOM_AT = 300;
/** An element of a drawn page: its tag, what it carries and what stands in it — and what a browser lets a page's code ask of it. */
class Drawn {
  props: Props = {};
  kids: readonly Kid[] = [];
  /** A dialog's own: whether it is shown. */
  open = false;
  constructor(readonly tag: string) {}
  /** Every element inside, in the page's order. */
  get inside(): readonly Drawn[] { return this.kids.flatMap((kid) => (typeof kid === 'string' ? [] : [kid, ...kid.inside])); }
  /** Its words, those of what stands in it among them. */
  get words(): string { return this.kids.map((kid) => (typeof kid === 'string' ? kid : kid.words)).join(''); }
  /** By one attribute, one class or a tag: [data-top-card], .fr-plot, dialog. */
  all(selector: string): readonly Drawn[] {
    return this.inside.filter((one) => (selector.startsWith('[') ? one.props[selector.slice(1, -1)] !== undefined : selector.startsWith('.') ? String(one.props.className).split(' ').includes(selector.slice(1)) : one.tag === selector));
  }
  querySelector(selector: string): Drawn | null { const [first] = this.all(selector); return first === undefined ? null : first; }
  showModal(): void { this.open = true; }
  close(): void { this.open = false; }
  /** The walking input's place on the page: its room's, and its own in that. */
  getBoundingClientRect(): { readonly left: number } { return { left: ROOM_AT + (this.props.style as { readonly left: number }).left }; }
}
/** Each picture a file draws, an element of its own name. */
const pictures = (...names: string[]): Props => Object.fromEntries(names.map((name) => [name, name]));

interface Slot { readonly cells: unknown[]; readonly setters: ((next: unknown) => void)[]; readonly effects: { deps: readonly unknown[]; cleanup: unknown }[] }
/**
 * A page, stood in (frame01.test.ts's way): React's states, refs and effects held for each component by where it stands, and
 * lost when it leaves; a draw's effects run after it; a state that was set draws again. What is asked of the network is the
 * test's to answer, and what an answer sets is drawn by draw.
 */
function stage() {
  const slots = new Map<string, Slot>();
  const nodes = new Map<string, Drawn>();
  const watched: ((entries: readonly unknown[]) => void)[] = [];
  let now: { readonly slot: Slot; cell: number; effect: number; readonly due: (() => void)[] } | null = null;
  let dirty = false;
  const own = () => (now === null ? assert.fail('a hook is called in a component') : now);
  const useState = (first: unknown): readonly [unknown, (next: unknown) => void] => {
    const here = own();
    const { cells, setters } = here.slot;
    const at = here.cell;
    here.cell += 1;
    if (at === cells.length) {
      cells.push(typeof first === 'function' ? (first as () => unknown)() : first);
      setters.push((next) => { cells[at] = typeof next === 'function' ? (next as (was: unknown) => unknown)(cells[at]) : next; dirty = true; });
    }
    return [cells[at], setters[at]];
  };
  const useRef = (first: unknown): unknown => useState(() => ({ current: first }))[0];
  const useEffect = (run: () => unknown, deps: readonly unknown[]): void => {
    const here = own();
    const { effects } = here.slot;
    const at = here.effect;
    here.effect += 1;
    const held = effects[at];
    if (held !== undefined && held.deps.length === deps.length && held.deps.every((dep, i) => Object.is(dep, deps[i]))) return;
    here.due.push(() => { leave(held); effects[at] = { deps, cleanup: run() }; });
  };
  const leave = (effect: Slot['effects'][number] | undefined): void => { if (effect !== undefined && typeof effect.cleanup === 'function') effect.cleanup(); };

  const page = new Drawn('page');
  let shown: React.ReactNode = null;
  /** What a piece of the page draws at its place: a component is run, and an element is kept while it stands there. */
  function expand(piece: unknown, path: string, standing: Set<string>, due: (() => void)[]): Kid[] {
    if (piece === null || piece === undefined || typeof piece === 'boolean') return [];
    if (typeof piece === 'string' || typeof piece === 'number') return [String(piece)];
    if (Array.isArray(piece)) return piece.flatMap((kid: { readonly key?: string | null } | null, i) => expand(kid, `${path}.${typeof kid === 'object' && kid !== null && typeof kid.key === 'string' ? kid.key : i}`, standing, due));
    const { type, props, ref } = piece as { readonly type: unknown; readonly props: Props; readonly ref: { current: unknown } | null };
    if (type === React.Fragment) return expand(props.children, `${path}.`, standing, due);
    const at = `${path}/${typeof type === 'function' ? type.name : String(type)}`;
    standing.add(at);
    if (typeof type === 'function') {
      const held = slots.get(at);
      const slot: Slot = held === undefined ? { cells: [], setters: [], effects: [] } : held;
      slots.set(at, slot);
      const outer = now;
      now = { slot, cell: 0, effect: 0, due: [] };
      const drawn = (type as (props: Props) => unknown)(props);
      const later = now.due;
      now = outer;
      const kids = expand(drawn, at, standing, due);
      due.push(...later);
      return kids;
    }
    const kept = nodes.get(at);
    const node = kept === undefined ? new Drawn(String(type)) : kept;
    nodes.set(at, node);
    node.props = props;
    node.kids = expand(props.children, at, standing, due);
    if (ref !== null && ref !== undefined) ref.current = node;
    return [node];
  }
  function draw(): void {
    for (let turn = 0; turn < 12; turn += 1) {
      dirty = false;
      const standing = new Set<string>();
      const due: (() => void)[] = [];
      page.kids = expand(shown, '', standing, due);
      for (const [at, slot] of slots) if (!standing.has(at)) { slot.effects.forEach(leave); slots.delete(at); }
      for (const at of nodes.keys()) if (!standing.has(at)) nodes.delete(at);
      for (const run of due) run();
      if (!dirty) return;
    }
    assert.fail('the page did not settle');
  }
  /** A room's size, watched: what it is handed is the test's to say. */
  class ResizeObserver {
    constructor(private readonly heard: (entries: readonly unknown[]) => void) {}
    observe(): void { watched.push(this.heard); }
    disconnect(): void { watched.splice(watched.indexOf(this.heard), 1); }
  }
  const all = (selector: string): readonly Drawn[] => page.all(selector);
  return {
    /** A file's own code over this page's React, its watcher of sizes, and what else it is handed. */
    load: (file: string, modules: Props): Props => load(file, { react: { useState, useRef, useEffect }, ...modules }, { ResizeObserver }),
    show: (what: React.ReactNode): void => { shown = what; draw(); },
    draw, all, page,
    one: (selector: string): Drawn => { const found = all(selector); assert.equal(found.length, 1, `one ${selector} on the page`); return found[0]; },
    /** Something that happened to an element, told to it as React tells it, and the page drawn again. */
    tell: (at: Drawn, name: string, event: Props = {}): void => { (at.props[name] as (event: unknown) => void)({ target: at, currentTarget: at, ...event }); draw(); },
    /** The room's size, said to whoever watches it. */
    size: (width: number, height: number): number => { for (const heard of [...watched]) heard([{ contentRect: { width, height } }]); draw(); return watched.length; },
  };
}
type Stage = ReturnType<typeof stage>;
const componentOf = (module: Props, name = 'default'): React.ComponentType<Props> => module[name] as React.ComponentType<Props>;
/** Let every pending answer land. */
const settled = async (): Promise<void> => { for (let i = 0; i < 25; i += 1) await new Promise<void>((resolve) => { setImmediate(resolve); }); };

/** DASH-08 (2027-01-01): what the top and its chart draw by besides what they are handed — the page's amounts, shown. Hidden ones are dash08.test.ts's. */
const AMOUNTS_SHOWN = { useAmounts: () => ['shown', () => assert.fail('no amount is hidden or shown here')], useReportAsked: () => ['nothing', () => assert.fail('no number is pressed here')] }; // DASH-09 (2027-01-02): re-pointed — and no number pressed: a number of a book's page asks the card of statements for what it stands on (dash09.test.ts presses them)
/** FrameDialog.tsx's own code on a stage. */
const dialogOn = (set: Stage): Props => set.load(DIALOG, { 'lucide-react': pictures('X'), '@/lib/shellFrame': shellFrame });
/** HomeTop.tsx's own code on a stage: its two readers and its chart are the test's, its leaves the real ones. DASH-08 (2027-01-01): re-pointed — the amounts shown, the dialog a part opens in, and an account's panel stood in with them. DASH-09 (2027-01-02): re-pointed — the pictures of a book's numbers, the one link to a page stood in, and the three leaves the top reads since: a book's four numbers, the Dashboard's pages, and the words for dates that hold nothing. */
const topOn = (set: Stage, readers: { readonly readBalanceMoves: unknown; readonly readStatementEntries: unknown }): Props => set.load(TOP, {
  '@/components/home/homePicks': AMOUNTS_SHOWN, '@/components/home/HomeReport': { LinePanel: 'line-panel' }, '@/components/shell/FrameDialog': dialogOn(set),
  '@/lib/home/hiddenAmounts': hiddenAmounts, '@/lib/home/homeReport': homeReport,
  'lucide-react': pictures('Banknote', 'BriefcaseBusiness', 'CalendarDays', 'ChartCandlestick', 'ChartColumnBig', 'ChartLine', 'ChevronDown', 'ChevronRight', 'PiggyBank', 'Plane', 'ReceiptText', 'Scale', 'UserRound', 'Wallet'), '@/components/home/HomePageLink': { default: 'home-page-link' }, '@/lib/home/bookTop': bookTop, '@/lib/home/compareCards': compareCards, '@/lib/home/dashboardPages': dashboardPages, '@/lib/home/travelTop': travelTop, // DASH-10 (2027-01-02): re-pointed — the top draws the travel page too: the picture of its days, and the leaf of its four numbers
  '@/components/home/WorthChart': { default: 'worth-chart' },
  '@/components/home/balanceSheetReads': { readBalanceMoves: readers.readBalanceMoves },
  '@/components/home/statementReads': { readStatementEntries: readers.readStatementEntries },
  '@/lib/home/balanceSheetCard': balanceSheetCard, '@/lib/home/homeDates': homeDates, '@/lib/home/homeStatements': homeStatements, '@/lib/home/homeTop': homeTop,
  '@/lib/home/statementCard': statementCard, '@/lib/home/worthChart': worthChart, '@/lib/operations/ledger': ledger, '@/lib/table/words': tableWords,
});

test('T8 ITS OWN CODE, RUN — the moves asked once over the span the statements are read over, and the trades’ entries once a line over the same, when your income statement is worked out; new dates never handed an old answer, even one that lands late; with no line of trades the entries are not asked, and with no books day neither is; one question that fails is the trades’ read failed, and the chart’s its own; and the page: with no dates in the address it is on this year, asks every read over it, and hands its top its statements, its dates, today and two of its reads — over the statements, while they are read and once they stand; none when the balance sheets failed or the dates are refused', async () => {
  // THE TOP: its readers note what they are asked, and answer over the made-up books — when they are let.
  const set = stage();
  const asked = { moves: [] as string[], entries: [] as string[] };
  const waiting: (() => void)[] = [];
  let slow = false;
  const letGo = async (): Promise<void> => { for (const go of waiting.splice(0)) go(); await settled(); set.draw(); };
  const held = async (): Promise<void> => { if (slow) await new Promise<void>((resolve) => { waiting.push(resolve); }); };
  const fails = new Set<string>();
  const Top = componentOf(topOn(set, {
    readBalanceMoves: async (from: string, through: string) => {
      asked.moves.push(`${from} ${through}`);
      await held();
      return fails.has('moves') ? lost('made-up: the days would not come') : fine(movesOver(from, through));
    },
    readStatementEntries: async (book: string, saved: string, from: string, through: string) => {
      asked.entries.push(`${book} ${saved} ${from} ${through}`);
      await held();
      return fails.has(saved) ? lost(`made-up: ${saved} would not come`) : fine(entriesOver(book, saved, from, through));
    },
  }));
  const show = (bar: HomeSpan, statementsHeld?: StatementsOfTop): void => {
    const reads = everyRead(bar);
    set.show(createElement(Top, { page: 'dashboard', statements: statementsHeld === undefined ? statementsFrom(reads) : statementsHeld, span: bar, today: TODAY, time: reads.time, sheets: reads.sheets })); // DASH-09 (2027-01-02): re-pointed — the top is told its page, the Dashboard here; it drew the Dashboard's alone until then
  };
  const answered = async (): Promise<void> => { await settled(); set.draw(); };
  const chart = (): HomeTopState['chart'] => set.one('worth-chart').props.state as HomeTopState['chart'];
  /** The four numbers as they stand: each value and the words under it. */
  const numbers = (): string[] => set.all('.fr-stat').map((card) => ['.fr-stat__value', '.fr-stat__under'].map((part) => card.all(part)[0].words).join(' · '));

  show(YEAR);
  assert.deepEqual(numbers(), ['$4,118.00 · 59.7% saved', '$1,470.00 · 48.2% margin', '+$118.00 · Reading your trades…', '$832.00 · $118.86 / day'], 'no number waits for either read');
  assert.equal(chart().kind, 'reading');
  await answered();
  assert.deepEqual(okOf(chart()), closedOver('2036-12-31', TODAY));
  assert.equal(numbers()[2], '+$118.00 · 66.7% win rate, 3 trades');
  assert.equal(set.one('worth-chart').props.thisYear, true);
  show(YEAR);
  await answered();
  assert.deepEqual(asked.moves.splice(0), [`${YEAR.from} ${TODAY}`], 'asked once, however often it is drawn');
  assert.deepEqual(asked.entries.splice(0), [`${SLATE.id} T-4100 ${YEAR.from} ${TODAY}`, `${SLATE.id} 5100 ${YEAR.from} ${TODAY}`], 'one question a line of the books, once');
  // NEW DATES: neither old answer is handed to them.
  show(SPRING);
  assert.equal(chart().kind, 'reading', 'not the year’s days');
  assert.equal(numbers()[2], '+$13.00 · Reading your trades…', 'nor its trades');
  await answered();
  assert.deepEqual(okOf(chart()), closedOver('2037-02-28', '2037-05-31'));
  assert.equal(numbers()[2], '+$13.00 · 100.0% win rate, 1 trade');
  assert.equal(set.one('worth-chart').props.thisYear, false);
  assert.deepEqual([asked.moves.splice(0), asked.entries.splice(0)], [['2037-03-01 2037-05-31'], [`${SLATE.id} T-4100 2037-03-01 2037-05-31`, `${SLATE.id} 5100 2037-03-01 2037-05-31`]]);
  // AN ANSWER THAT LANDS LATE, after the dates moved on and theirs landed: it is let go by.
  slow = true;
  show(YEAR);
  slow = false;
  show(SPRING);
  await answered();
  assert.deepEqual([asked.moves.splice(0), asked.entries.splice(0).length], [[`${YEAR.from} ${TODAY}`, '2037-03-01 2037-05-31'], 4]);
  await letGo();
  assert.deepEqual(okOf(chart()), closedOver('2037-02-28', '2037-05-31'));
  assert.equal(numbers()[2], '+$13.00 · 100.0% win rate, 1 trade');
  // NO BOOKS DAY: no chart, nothing waited for, and neither read asked.
  show(AHEAD);
  assert.deepEqual([chart(), numbers()], [{ kind: 'ok', value: null }, ['$0.00 · No income', '$0.00 · No revenue', '$0.00 · No closed trades', '$0.00 · No travel days']]);
  await answered();
  assert.deepEqual([asked.moves.splice(0), asked.entries.splice(0)], [[], []]);
  // NO LINE OF TRADES: the days alone.
  show(monthOf('2037-05', '31'));
  await answered();
  assert.deepEqual([asked.moves.splice(0), asked.entries.splice(0), numbers()[2]], [['2037-05-01 2037-05-31'], [], '$0.00 · No closed trades']);
  // YOUR STATEMENT STILL READ: the days are asked, the entries wait for it.
  show(YEAR, { kind: 'reading' });
  await answered();
  assert.deepEqual([asked.moves.splice(0).length, asked.entries.splice(0), chart().kind], [1, [], 'ok']);
  assert.deepEqual(numbers(), ['Reading', 'Reading', 'Reading', 'Reading'].map(() => '— · Reading your books…'));
  // ONE QUESTION THAT FAILS is the whole read's failure; the days' is the chart's.
  fails.add('5100').add('moves');
  show(SPRING);
  await answered();
  assert.equal(numbers()[2], '+$13.00 · Win rate not read');
  assert.equal(set.all('.fr-stat')[2].all('p')[2].props.title, 'made-up: 5100 would not come');
  assert.deepEqual(wordsOf(chart()), ['made-up: the days would not come']);

  // THE PAGE: its own code over its own six readers, with the address the test gives it.
  const pageOf = async (address: string, sheetsLost = false) => {
    const home = stage();
    const reads: Record<string, string[]> = { time: [], statements: [], months: [], ends: [], sheets: [] };
    const reader = <T,>(name: string, answer: (from: string, through: string) => T) => async (from: string, through: string): Promise<Read<T>> => { reads[name].push(`${from} ${through}`); return fine(answer(from, through)); };
    const modules: Props = {
      'next/navigation': { usePathname: () => dashboardPages.homePagePath('dashboard'), useSearchParams: () => new URLSearchParams(address) }, '@/lib/home/dashboardPages': dashboardPages, // DASH-09 (2027-01-02): re-pointed — the page asks which page of the Dashboard its address is: /home here, and the real leaf
      '@/components/home/HomeBalanceSheets': { BalanceSheetCardView: 'balance-sheet-card' },
      '@/components/home/HomeStatementCard': { CashFlowCard: 'cash-flow-card', ProfitAndLossCard: 'income-statement-card', READING: 'reading', REFUSED: 'refused' },
      '@/components/home/HomeTop': { default: 'home-top' },
      '@/components/home/HomeReport': { default: 'home-report', reportBooksOf }, // DASH-07 (2027-01-01): re-pointed — the page's one card of statements, stood in; what it is handed is worked by the real reportBooksOf
      '@/components/home/balanceSheetReads': {
        readBalanceSheetMonths: reader('ends', endsOver),
        readBalanceSheets: async (days: readonly string[]) => { reads.sheets.push(days.join(' ')); return sheetsLost ? lost('made-up: the sheets would not come') : fine(sheetsOver(days)); },
      },
      '@/components/home/statementReads': { readStatementMonths: reader('months', monthsOver), readStatements: reader('statements', statementsOver) },
      '@/components/workbench/operations/ledger/ledgerReads': { readLedger: reader('time', (from, to) => timeOver({ from, to })) },
      '@/lib/home/balanceSheetCard': balanceSheetCard, '@/lib/home/homeDates': homeDates, '@/lib/home/homeStatements': homeStatements, '@/lib/home/statementCard': statementCard,
      '@/lib/localToday': { localToday: () => TODAY }, '@/lib/operations/ledger': ledger,
    };
    home.show(createElement(componentOf(home.load(HOST, modules)), {}));
    /** What stands on the page, in its order. */
    const order = (): string[] => home.page.kids.map((kid) => (typeof kid === 'string' ? kid : kid.tag));
    const first = { order: order(), top: home.all('home-top').map(({ props }) => props) };
    await settled();
    home.draw();
    return { first, order: order(), top: home.all('home-top').map(({ props }) => props), reads, card: home.all('home-report').map(({ props }) => props.state) }; // DASH-07 (2027-01-01): re-pointed — what the page's card is handed; the words on the page until then
  };
  assert.equal(HOME_OPENING_PICK, 'this-year');
  const home = await pageOf('');
  assert.deepEqual(home.first, { order: ['home-top', 'div'], top: [{ page: 'dashboard', statements: { kind: 'reading' }, span: YEAR, today: TODAY, time: null, sheets: null }] }, 'with no dates in the address, on this year — its top drawn over the statements while they are read'); // DASH-09 (2027-01-02): re-pointed — and its page
  assert.deepEqual(home.order, ['home-top', 'div'], 'the top, then the statements');
  const { time, sheets } = everyRead(YEAR);
  assert.deepEqual(home.top, [{ page: 'dashboard', statements: statementsFrom(everyRead(YEAR)), span: YEAR, today: TODAY, time, sheets }]); // DASH-09 (2027-01-02): re-pointed — and its page
  assert.deepEqual(home.reads, { time: [`${YEAR.from} ${YEAR.to}`], statements: [`${YEAR.from} ${TODAY}`], months: [`${YEAR.from} ${TODAY}`], ends: [`${YEAR.from} ${TODAY}`], sheets: [`2036-12-31 ${TODAY}`] }, 'each read once, over this year');
  const spring = await pageOf('from=2037-03-01&to=2037-05-31');
  assert.deepEqual([spring.order, spring.top.map(({ span }) => span)], [['home-top', 'div'], [SPRING]], 'the address’s dates, when it holds some');
  const failed = await pageOf('', true);
  assert.deepEqual([failed.order, failed.card], [['div'], [{ kind: 'failed', words: ['made-up: the sheets would not come'] }]], 'the statements’ own failure, and no top over it'); // DASH-07 (2027-01-01): re-pointed — handed to the page's one card, which says it (dash07.test.ts draws it); said on the page itself until then
  assert.deepEqual((await pageOf('from=2037-05-31&to=2037-03-01')).order, [], 'refused dates: the bar says it, and nothing stands here');
});

// ── T9 · DRAWN ───────────────────────────────────────────────────────────────

const textOf = (html: string): string => unescape(html.replace(/<[^>]*>/g, ''));
/** The pieces of some markup that open with a tag, whole: its attributes, and what stands in it. */
const piecesOf = (html: string, tag: string): { readonly wears: string; readonly holds: string }[] => [...html.matchAll(new RegExp(`<${tag}((?: [^>]*)?)>(.*?)</${tag}>`, 'g'))].map(([, wears, holds]) => ({ wears, holds }));
const attribute = (wears: string, name: string): string | null => { const found = wears.match(new RegExp(` ${name}="([^"]*)"`)); return found === null ? null : unescape(found[1]); };
/** The four cards of a top that was drawn: each its key, its state, its name, its value, the words under it, the class of the figure that leads them, why — and how many curves its small line has. */
const cardsIn = (html: string) => piecesOf(html, 'li').filter(({ wears }) => wears.includes('data-top-card')).map(({ wears, holds }) => {
  const [name, value, under] = piecesOf(holds, 'p');
  const [lead] = piecesOf(under.holds, 'b');
  const line = piecesOf(holds, 'path').find(({ wears: drawnAs }) => attribute(drawnAs, 'vector-effect') !== null); // neither its area nor the card's picture
  return {
    key: attribute(wears, 'data-top-card'), state: attribute(wears, 'data-top-state'), rule: attribute(wears, 'title'),
    name: textOf(name.holds), value: textOf(value.holds), under: textOf(under.holds), leans: lead === undefined ? null : attribute(lead.wears, 'class'), why: attribute(under.wears, 'title'),
    curves: line === undefined ? 0 : curvesOf(attribute(line.wears, 'd') as string).length,
  };
});
const drawnTop = (state: HomeTopState): string => renderToStaticMarkup(createElement(HomeTopView, { state }));

test('T9 DRAWN — the four cards: each its name, its rule for its title, its value, the figure that leads the words leaning by its class, and the small line of its months; one whose statement is being read the long dash and that; one that failed the long dash, where to look and why — never a figure of nothing; the Trading number standing while its trades are read, and when they were not; the chart’s card with its days, up, down and neither, with no share, being read, failed in every word, and of no books day; the ring whole, with a part looked at, with a refund, being read, failed and of nothing; the plot’s marks, words, area and line, the last day marked, and a day looked at said inside the box at both ends; no color and no size typed', () => {
  const reads = everyRead(YEAR);
  const held = statementsFrom(reads);
  const html = drawnTop(topFrom(reads));
  assert.ok(html.startsWith('<section aria-label="At a glance" class="fr-top" data-home-top="true"><ul class="fr-stats">'), html.slice(0, 120));
  const drawn = (key: TopKey, value: string, under: string, leans: string | null, curves: number) => ({ key, state: 'ok', rule: TOP_CARDS[key].rule, name: TOP_CARDS[key].name, value, under, leans, why: null, curves });
  assert.deepEqual(cardsIn(html), [
    drawn('personal', '$4,118.00', '59.7% saved', 'fr-up', 6), // six months read of twelve: six curves
    drawn('business', '$1,470.00', '48.2% margin', 'fr-up', 6),
    drawn('trading', '+$118.00', '66.7% win rate, 3 trades', null, 6),
    drawn('travel', '$832.00', '$118.86 / day', null, 6),
  ]);
  assert.deepEqual(['lucide-user-round', 'lucide-briefcase-business', 'lucide-chart-candlestick', 'lucide-plane'].map((picture) => count(html, picture)), [1, 1, 1, 1]);
  const march = cardsIn(drawnTop(topFrom(everyRead(monthOf('2037-03', '31')))));
  assert.deepEqual(march.map(({ value, under, leans, curves }) => [value, under, leans, curves]), [['-$1,400.00', 'No income', null, 0], ['-$70.00', '-15.6% margin', 'fr-down', 0], ['+$25.00', '100.0% win rate, 1 trade', null, 0], ['$0.00', 'No travel days', null, 0]]);
  // ONE STILL READ, AND ONE FAILED: the long dash, and never a figure.
  const [mine, one] = [(section: StatementsSection) => section.kind === 'personal', (section: StatementsSection) => section.key === KITE.id];
  const other = (state: string, key: TopKey, under: string, why: string | null) => ({ ...drawn(key, '—', under, null, 0), state, why });
  const [standing, , trading, travel] = cardsIn(html);
  assert.deepEqual(cardsIn(drawnTop(topFrom(reads, withPnl(held, one, { kind: 'reading' })))), [standing, other('reading', 'business', 'Reading your books…', null), trading, travel]);
  const brokenOnes = cardsIn(drawnTop(topFrom(reads, withPnl(withPnl(held, one, { kind: 'reading' }), mine, { kind: 'failed', words: ['made-up: one', 'made-up: two'] }))));
  assert.deepEqual(brokenOnes, [
    other('failed', 'personal', 'Not read. See the statements below.', 'made-up: one made-up: two'), other('reading', 'business', 'Reading your books…', null),
    other('failed', 'trading', 'Not read. See the statements below.', 'made-up: one made-up: two'), other('failed', 'travel', 'Not read. See the statements below.', 'made-up: one made-up: two'),
  ]);
  // THE TRADES being read, and not read.
  assert.deepEqual(cardsIn(drawnTop(topFrom({ ...reads, entries: null })))[2], drawn('trading', '+$118.00', 'Reading your trades…', null, 6));
  assert.deepEqual(cardsIn(drawnTop(topFrom({ ...reads, entries: lost('made-up: no trades came') })))[2], { ...drawn('trading', '+$118.00', 'Win rate not read', null, 6), why: 'made-up: no trades came' });

  // THE CHART'S CARD, in each of its states: before its room is known, no line.
  const chartOf = (state: HomeTopState['chart'], thisYear = false) => {
    const card = renderToStaticMarkup(createElement(WorthChart, { state, thisYear }));
    const [change] = piecesOf(card, 'span').filter(({ wears }) => wears.includes('data-worth-change'));
    return {
      card, says: piecesOf(card, 'p').map(({ wears, holds }) => [attribute(wears, 'class'), textOf(holds)]),
      windows: piecesOf(card, 'button').filter(({ wears }) => wears.includes('data-worth-window')).map(({ wears, holds }) => `${holds}${wears.includes('aria-pressed="true"') ? '*' : ''}`).join(' '),
      change: change === undefined ? null : [attribute(change.wears, 'class'), attribute(change.holds, 'aria-label'), textOf(change.holds)],
    };
  };
  const ok = (days: readonly WorthDay[]): HomeTopState['chart'] => ({ kind: 'ok', value: days });
  const year = chartOf(ok(worthOver(YEAR)), true);
  assert.ok(year.card.startsWith('<section aria-label="Net worth" class="fr-block fr-graph" data-worth-chart="ok">'), year.card.slice(0, 120));
  assert.deepEqual(piecesOf(year.card, 'option').map(({ holds }) => holds), ['Net worth', 'Cash on hand', 'Total assets']);
  assert.deepEqual(year.says, [['fr-graph__total', '$21,161.00$4,806.00 (29.4%)']]);
  assert.deepEqual([year.change, year.windows], [['fr-graph__change fr-up', 'up', '$4,806.00 (29.4%)'], '1M 3M YTD*']);
  assert.ok(year.card.includes('<div class="fr-plot"></div>'), 'its place, empty');
  assert.ok(html.includes(year.card), 'the top draws that card, and says whose year it is');
  const spring = chartOf(ok(worthOver(SPRING)));
  assert.deepEqual([spring.change, spring.windows], [['fr-graph__change fr-down', 'down', '-$2,309.00 (-11.3%)'], '1M All*'], 'other dates are never said as this year’s');
  assert.deepEqual(chartOf(ok(daysOf('2037-01-01', [5_000, 5_000]))).change, ['fr-graph__change', null, '$0.00 (0.0%)'], 'no arrow for no change');
  assert.deepEqual(chartOf(ok(daysOf('2037-01-01', [0, 5_000]))).change, ['fr-graph__change fr-up', 'up', '$50.00'], 'no share of nothing');
  const bare = (state: HomeTopState['chart']) => { const { card, says, windows, change } = chartOf(state); assert.ok(card.includes('<span>Net worth</span>') && !card.includes('fr-plot'), 'its name stays, and no line is drawn'); return [says, windows, change]; };
  assert.deepEqual(bare({ kind: 'reading' }), [[['fr-none', LEDGER_LOADING_WORDS]], '', null]);
  assert.deepEqual(bare({ kind: 'failed', words: ['made-up: the sheets', 'made-up: the days'] }), [[['fr-none fr-down', 'made-up: the sheets'], ['fr-none fr-down', 'made-up: the days']], '', null]);
  assert.equal(count(chartOf({ kind: 'failed', words: ['made-up'] }).card, 'role="alert"'), 1);
  assert.deepEqual(bare({ kind: 'ok', value: null }), [[['fr-none', 'Nothing in these dates']], '', null]);

  // THE RING: every part an arc and a row, in one color each; looked at, one, and the others quiet.
  const ring = (pick: TopKey, at: string | null) => {
    const drawnRing = renderToStaticMarkup(createElement(SpendingRing, { spending: okOf(topFrom(reads).spending[pick]), at, onLook: () => {}, onOpen: () => {} })); // DASH-08 (2027-01-01): re-pointed — onOpen too
    for (const { wears } of piecesOf(drawnRing, 'circle')) {
      const placed = ['cx', 'cy', 'r', 'stroke-width', 'pathLength', 'transform'].map((name) => attribute(wears, name));
      assert.deepEqual(placed, ['80', '80', '67', '18', '100', 'rotate(-90 80 80)'], 'round the middle of its box, from the top on');
    }
    assert.ok(drawnRing.includes('viewBox="0 0 160 160"'));
    return {
      middle: textOf(piecesOf(drawnRing, 'p')[0].holds),
      arcs: piecesOf(drawnRing, 'circle').map(({ wears }) => [attribute(wears, 'class'), attribute(wears, 'stroke-dasharray'), attribute(wears, 'stroke-dashoffset')]),
      rows: piecesOf(drawnRing, 'li').map(({ wears, holds }) => [attribute(wears, 'class'), [...piecesOf(holds, 'button'), ...piecesOf(holds, '(?:b|small)')].map((piece) => piece.holds).join(' '), attribute(wears, 'data-spending-part')]), // DASH-08 (2027-01-01): re-pointed — a part's name is read out of its button; out of its span, which the button stands in now, until then
    };
  };
  const spent = okOf(topFrom(reads).spending.personal).parts;
  assert.deepEqual(ring('personal', null), {
    middle: 'Total$2,782.00',
    arcs: [['fr-part--first', '49.624 100', '0'], ['fr-part--second', '19.07 100', '-50.324'], ['fr-part--third', '14.757 100', '-70.093'], ['fr-part--fourth', '13.75 100', '-85.55']],
    rows: [['fr-part--first', 'Rent $1,400.00 50%', 'Rent'], ['fr-part--second', 'Flights $550.00 20%', 'Flights'], ['fr-part--third', 'Groceries $430.00 15%', 'Groceries'], ['fr-part--fourth', 'Other $402.00 14%', 'Other']],
  });
  const looked = ring('personal', spent[2].key);
  const quiet = ['fr-part--first fr-quiet', 'fr-part--second fr-quiet', 'fr-part--third', 'fr-part--fourth fr-quiet'];
  assert.deepEqual([looked.middle, looked.arcs.map(([wears]) => wears), looked.rows.map(([wears]) => wears)], ['Groceries$430.00', quiet, quiet]);
  assert.deepEqual(ring('personal', 'no part of these'), ring('personal', null));
  assert.deepEqual([ring('travel', null).arcs.length, ring('travel', null).rows.at(-1)], [2, ['fr-part--third', 'Luggage -$18.00 —', 'Luggage']], 'a refund is said, and has no arc');
  /** The ring's card of a top: its head, its pick and what stands under them. */
  const ringCard = (state: HomeTopState): string[] => { const card = drawnTop(state).split('<section class="fr-block fr-graph" data-spending="personal">')[1]; return [...piecesOf(card, 'h2'), ...piecesOf(card, 'span').slice(0, 1), ...piecesOf(card, 'option'), ...piecesOf(card, 'p')].map(({ holds }) => textOf(holds)); };
  const head = ['Spending', 'Personal', 'Personal', 'Business', 'Trading', 'Travel'];
  assert.deepEqual(ringCard(topFrom(reads)), [...head, 'Total$2,782.00']);
  assert.deepEqual(ringCard(topFrom(reads, withPnl(held, mine, { kind: 'reading' }))), [...head, LEDGER_LOADING_WORDS]);
  assert.deepEqual(ringCard(topFrom(reads, withPnl(held, mine, { kind: 'failed', words: ['made-up: one', 'made-up: two'] }))), [...head, 'made-up: one', 'made-up: two']);
  assert.deepEqual(ringCard(topFrom(everyRead(AHEAD))), [...head, 'No spending in these dates']);

  // THE PLOT.
  const { points } = viewOf(worthOver(YEAR), 'worth', 'all');
  const plot = worthPlotOf(points, 760, 260);
  const plotAt = (at: number | null): string => renderToStaticMarkup(createElement(WorthPlotView, { points, plot, at, width: 760, height: 260 }));
  const last = plotAt(null);
  const lines = (drawnPlot: string) => piecesOf(drawnPlot, 'line').map(({ wears }) => [attribute(wears, 'class'), ...['x1', 'x2', 'y1', 'y2'].map((name) => Number(attribute(wears, name)))]);
  assert.deepEqual(lines(last), [14, 56.8, 99.6, 142.4, 185.2, 228].map((y) => [y === 228 ? 'fr-plot__mark fr-plot__mark--foot' : 'fr-plot__mark', 51, 749, y, y]));
  assert.equal(piecesOf(last, 'text').map(({ holds }) => holds).join(' '), '$22.5k $21k $19.5k $18k $16.5k $15k Jan Feb Mar Apr May Jun');
  assert.deepEqual(piecesOf(last, 'path').map(({ wears }) => [attribute(wears, 'd'), attribute(wears, 'fill'), attribute(wears, 'class')]), [[plot.area, 'url(#worth-area)', null], [plot.line, null, 'fr-plot__line']]);
  assert.deepEqual([attribute(piecesOf(last, 'linearGradient')[0].wears, 'id'), piecesOf(last, 'stop').map(({ wears }) => attribute(wears, 'class'))], ['worth-area', ['fr-plot__top', 'fr-plot__foot']]);
  const beads = (drawnPlot: string) => piecesOf(drawnPlot, 'circle').map(({ wears }) => [attribute(wears, 'class'), ...['cx', 'cy', 'r'].map((name) => Number(attribute(wears, name)))]);
  assert.deepEqual(beads(last), [['fr-plot__halo', 749, 52.21, 9], ['fr-plot__bead', 749, 52.21, 5]], 'the last day, marked');
  assert.ok(!last.includes('data-worth-day'), 'and no day said');
  // A DAY LOOKED AT: its line, its bead, its words — and those inside the box at either end.
  for (const [at, day, said, x, y] of [[0, '2036-12-31', 'Dec 31, 2036$16,355.00', 51, 189.34], [20, '2037-01-20', 'Jan 20, 2037$21,535.00', 137.71, 41.53], [161, TODAY, 'Jun 10, 2037$21,161.00', 749, 52.21]] as const) {
    const walked = plotAt(at);
    assert.deepEqual(lines(walked).at(-1), ['fr-plot__walk', x, x, 14, 228]);
    assert.deepEqual(beads(walked), [['fr-plot__halo', x, y, 9], ['fr-plot__bead', x, y, 5]]);
    const [box] = piecesOf(walked, 'p');
    assert.deepEqual([attribute(box.wears, 'class'), attribute(box.wears, 'data-worth-day'), textOf(box.holds)], ['fr-plot__day', day, said]);
    const [, left, top] = (attribute(box.wears, 'style') as string).match(/^left:([\d.]+)px;top:([\d.]+)px$/) as RegExpMatchArray;
    assert.ok(Number(left) >= plot.left && Number(left) + 132 <= plot.right && Number(top) >= plot.top && Number(top) + 56 <= plot.foot, `${day}: ${left}, ${top}`);
  }
  // BY SOURCE: no color and no size typed, and no gradient's name taken for a class of the frame's.
  for (const file of [TOP, CHART]) {
    assert.doesNotMatch(code(file), /#[0-9a-f]{3,8}\b|rgba?\(|hsl|\d(?:px|rem|em)\b|text-\[|(?:text|bg|border)-(?:brand|green|red|white|black)/i, file);
    assert.doesNotMatch(code(file), /id="fr-|url\(#fr-/, file);
  }
});

// ── T9 · PRESSED ─────────────────────────────────────────────────────────────

test('T9 PRESSED — the chart’s own code: nothing drawn until its room has a size; a day walked by the arrow keys and by the pointer, by the point nearest, its words and its figure said; a mouse that leaves and an input left go back to the last day, a lifted finger leaves its day said; a window picked shows the last of the days, and a day it does not show is none; new dates open on all of theirs; another measure, with the window as it was; cash with no bank account linked says that, its list still there; the round button opens how it is worked out and the days shown, and shuts; the ring’s own code: a part looked at from the ring and from the list, and another pick, which looks at none', () => {
  const set = stage();
  const Chart = componentOf(set.load(CHART, {
    'lucide-react': pictures('ArrowDownRight', 'ArrowUpRight', 'ChevronDown', 'Eye', 'Info'), '@/components/shell/FrameDialog': dialogOn(set),
    '@/components/home/homePicks': AMOUNTS_SHOWN, '@/lib/home/hiddenAmounts': hiddenAmounts, // DASH-08 (2027-01-01)
    '@/lib/books/functionalCurrency': functionalCurrency, '@/lib/home/compareCards': compareCards, '@/lib/home/worthChart': worthChart, '@/lib/operations/ledger': ledger,
  }));
  const show = (days: readonly WorthDay[], thisYear: boolean): void => set.show(createElement(Chart, { state: { kind: 'ok', value: days }, thisYear }));
  const input = (): Drawn => set.one('input');
  /** The day the plot says, its words with it, and what the input says of itself. */
  const walked = () => {
    const [box] = set.all('[data-worth-day]');
    const { value, max } = input().props;
    return [box === undefined ? null : [box.props['data-worth-day'], box.words], value, max, input().props['aria-valuetext']];
  };
  const windows = (): string => set.all('[data-worth-window]').map((button) => `${button.words}${button.props['aria-pressed'] === true ? '*' : ''}`).join(' ');
  const total = (): string => set.one('[data-worth-total]').words;

  // ITS ROOM.
  show(worthOver(YEAR), true);
  assert.deepEqual([set.one('.fr-plot').kids, set.all('input').length], [[], 0], 'no size, no line');
  assert.equal(set.size(760, 260), 1, 'one watcher');
  assert.equal(set.all('[data-worth-plot]').length, 1);
  set.size(0, 260);
  assert.deepEqual(set.one('.fr-plot').kids, [], 'a room of no width has none');
  set.size(760, 260);
  assert.deepEqual([total(), windows()], ['$21,161.00$4,806.00 (29.4%)', '1M 3M YTD*']);
  const { type, min, step, style } = input().props;
  assert.deepEqual([type, min, step, style, input().props['aria-label']], ['range', 0, 1, { left: 43, width: 714 }, 'Net worth']);
  const lastDay = [null, 161, 161, 'Jun 10, 2037: $21,161.00'];
  assert.deepEqual(walked(), lastDay);
  // BY KEYS: a step back from the last day, and home to the first.
  const key = (by: number): void => { const { value } = input().props; set.tell(input(), 'onChange', { target: { value: String(Number(value) + by) } }); };
  key(-1);
  assert.deepEqual(walked(), [['2037-06-09', 'Jun 9, 2037$21,171.00'], 160, 161, 'Jun 9, 2037: $21,171.00']);
  key(-7);
  assert.deepEqual(walked(), [['2037-06-02', 'Jun 2, 2037$21,171.00'], 153, 161, 'Jun 2, 2037: $21,171.00']);
  key(-153);
  assert.deepEqual(walked(), [['2036-12-31', 'Dec 31, 2036$16,355.00'], 0, 161, 'Dec 31, 2036: $16,355.00'], 'the day before the dates');
  set.tell(input(), 'onBlur');
  assert.deepEqual(walked(), lastDay, 'the input left: the last day again');
  // BY POINTER: the point nearest, wherever the plot stands on the page.
  const pointer = (name: string, x: number, pointerType: string): void => set.tell(input(), name, { clientX: ROOM_AT + x, pointerType });
  const january = [['2037-01-20', 'Jan 20, 2037$21,535.00'], 20, 161, 'Jan 20, 2037: $21,535.00'];
  pointer('onPointerMove', 136, 'mouse');
  assert.deepEqual(walked(), january);
  pointer('onPointerMove', 760, 'mouse');
  assert.deepEqual(walked()[0], [TODAY, 'Jun 10, 2037$21,161.00'], 'past the last day, the last — said');
  pointer('onPointerLeave', 760, 'mouse');
  assert.deepEqual(walked(), lastDay, 'a mouse that leaves');
  // BY FINGER: lifted, its day stays.
  pointer('onPointerDown', 139, 'touch');
  pointer('onPointerLeave', 139, 'touch');
  assert.deepEqual(walked(), january);
  // A WINDOW: the last thirty days, and the day before them. January is none of them.
  const press = (name: string): void => set.tell(set.all('[data-worth-window]').find(({ words: said }) => said === name) as Drawn, 'onClick');
  press('1M');
  assert.deepEqual([windows(), total(), walked()], ['1M* 3M YTD', '$21,161.00$2,420.00 (12.9%)', [null, 30, 30, 'Jun 10, 2037: $21,161.00']]);
  key(-30);
  assert.deepEqual(walked()[0], ['2037-05-11', 'May 11, 2037$18,741.00']);
  set.tell(input(), 'onBlur');
  // ANOTHER MEASURE: the window as it was.
  const measure = (value: string): void => set.tell(set.one('select'), 'onChange', { target: { value } });
  measure('cash');
  assert.deepEqual([windows(), total(), set.one('.fr-drop').all('span')[0].words, input().props['aria-label'], walked()[3]], ['1M* 3M YTD', '$10,213.00$2,420.00 (31.1%)', 'Cash on hand', 'Cash on hand', 'Jun 10, 2037: $10,213.00']);
  measure('assets');
  assert.equal(total(), '$22,086.00$2,420.00 (12.3%)');
  // NEW DATES: all of theirs, whatever was picked on the old.
  show(worthOver(SPRING), false);
  assert.deepEqual([windows(), total(), walked()], ['1M All*', '$19,096.00-$1,984.00 (-9.4%)', [null, 92, 92, 'May 31, 2037: $19,096.00']]);
  // THE ROUND BUTTON: how it is worked out, and the days shown.
  const panel = set.one('dialog');
  assert.deepEqual([panel.open, panel.kids], [false, []]);
  const round = set.one('.fr-graph__rule');
  assert.equal(round.props['aria-label'], 'How this is worked out');
  set.tell(round, 'onClick');
  assert.deepEqual([panel.open, panel.all('h2')[0].words, panel.all('.fr-said').map(({ words: said }) => said)], [true, 'Total assets', [WORTH_MEASURES.assets.rule, 'Mar 1 – May 31, 2037 · USD']]);
  set.tell(panel.all('.fr-dialog__close')[0], 'onClick');
  assert.deepEqual([panel.open, panel.kids], [false, []]);
  // CASH WITH NO BANK ACCOUNT LINKED: said, and another measure still to pick.
  show(worthOver(YEAR, []), true);
  measure('cash');
  assert.deepEqual([set.all('.fr-none').map(({ words: said }) => said), set.all('[data-worth-total]').length, set.all('.fr-plot').length, windows()], [['No bank account is linked to your books'], 0, 0, '']);
  assert.equal(set.size(760, 260), 0, 'and nobody watches a room that left');
  set.tell(round, 'onClick');
  assert.deepEqual(panel.all('.fr-said').map(({ words: said }) => said), [WORTH_MEASURES.cash.rule], 'its rule, and no days: none are shown');
  measure('worth');
  assert.deepEqual([windows(), total()], ['1M* 3M YTD', '$21,161.00$2,420.00 (12.9%)'], 'on the year’s days again: the window that was picked on them');

  // THE RING: its own code, in the top's.
  const top = stage();
  const { HomeTopView: View } = topOn(top, { readBalanceMoves: null, readStatementEntries: null });
  top.show(createElement(View as React.ComponentType<Props>, { state: topFrom(everyRead(YEAR)) }));
  const card = (): Drawn => top.one('[data-spending]');
  const middle = (): string => top.one('.fr-ring__middle').words;
  const parts = (tag: string): string[] => card().all(tag).filter(({ props }) => String(props.className).startsWith('fr-part')).map(({ props }) => String(props.className));
  const row = (name: string): Drawn => card().all('li').find(({ props }) => props['data-spending-part'] === name) as Drawn;
  const every = ['fr-part--first', 'fr-part--second', 'fr-part--third', 'fr-part--fourth'];
  assert.deepEqual([card().props['data-spending'], card().all('h2')[0].words, middle(), parts('li'), parts('circle')], ['personal', 'Spending', 'Total$2,782.00', every, every]);
  top.tell(row('Groceries'), 'onMouseEnter');
  const quiet = ['fr-part--first fr-quiet', 'fr-part--second fr-quiet', 'fr-part--third', 'fr-part--fourth fr-quiet'];
  assert.deepEqual([middle(), parts('li'), parts('circle')], ['Groceries$430.00', quiet, quiet]);
  top.tell(row('Groceries'), 'onMouseLeave');
  assert.deepEqual([middle(), parts('li')], ['Total$2,782.00', every]);
  top.tell(card().all('circle')[1], 'onMouseEnter');
  assert.equal(middle(), 'Flights$550.00', 'from the ring as from the list');
  // ANOTHER PICK, which holds a part of that very key: it looks at none.
  const pick = (value: string): void => top.tell(top.one('select'), 'onChange', { target: { value } });
  pick('travel');
  assert.deepEqual([card().props['data-spending'], card().all('.fr-drop')[0].all('span')[0].words, middle(), parts('li')], ['travel', 'Travel', 'Total$832.00', every.slice(0, 3)]);
  pick('trading');
  assert.deepEqual([card().all('h2')[0].words, middle(), top.one('select').props['aria-label']], ['Losses & fees', 'Total$172.00', 'Losses & fees']);
  pick('business');
  assert.deepEqual([card().all('h2')[0].words, middle(), card().all('li').map(({ props }) => props['data-spending-part'])], ['Spending', 'Total$1,580.00', ['Wood', 'Cloth', 'Workshop']]);
});
