/**
 * DASH-07 (2027-01-01) — THE DASHBOARD'S FINANCIAL STATEMENTS ON ONE CARD, AND TRADING'S OWN.
 *
 * /home draws one card of statements (src/components/home/HomeReport.tsx) where it drew a section for each book: Personal, each Business
 * book and Trading, each with an income statement, a balance sheet and a cash flow, as a whole or by month. The pure leaf
 * src/lib/home/homeReport.ts makes each of them the rows of one table, from what the leaves before it have worked, and holds every bottom
 * line to the figure it came from. The pure leaf src/lib/home/cashActivities.ts works a cash flow in three activities.
 * src/lib/home/balanceSheetCard.ts answers one card more, the Trading books' own accounts; GET /api/statement
 * (src/app/api/statement/route.ts) one cash flow more, theirs; and src/components/home/HomeStatements.tsx hands the card the books, made
 * from the very reads the page has.
 *
 *   D1 THE ROUTE, RUN · D2 WHICH ACTIVITY · D3 THE CASH FLOW, WORKED · D4 THE INCOME STATEMENTS · D5 THE BALANCE SHEETS ·
 *   D6 THE CASH FLOW AS A STATEMENT · D7 WHAT WAITS FOR WHAT · D8 DRAWN · D9 PRESSED · D10 A LINE'S PANEL · D11 THE PAGE
 *
 * Made-up everything: the users, their books, the accounts, the entries, the plan, the days and the cents. Every figure a test expects was
 * worked by hand from the entries below. No database, no browser, no network. It pins this step's own files.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
Object.assign(globalThis, { React }); // the components' JSX reads React as a global under tsx (monthCards01.test.ts's way)
import { code } from '../sourceText';
import * as bankTie from '../books/bankTie';
import { FUNCTIONAL_CURRENCY, functionalMoneyWords } from '../books/functionalCurrency';
import * as statements from '../books/statements';
import * as statementsRead from '../books/statementsRead';
import { shiftDay } from '../budget/reportView';
import * as balanceSheetCard from '../home/balanceSheetCard';
import {
  BalanceSheetCardError, PERSONAL_CARD_KEY, TRADING_CARD_KEY, balanceSheetCardsByMonthOf, balanceSheetCardsOf, balanceSheetDaysOf,
  type BalanceMonthsRead, type BalanceSheetCards, type BalanceSheetDay, type BalanceSheetDays, type BalanceSheetMonthCard, type BalanceSheetMonthCards, type BalanceSheetRead,
} from '../home/balanceSheetCard';
import * as cashActivities from '../home/cashActivities';
import * as dashboardPages from '../home/dashboardPages'; // DASH-09 (2027-01-02): the leaf of the Dashboard's pages, which the card reads its page by
import { CASH_ACTIVITIES, activityOf, cashActivitiesOf, type CashActivities, type CashActivity, type CashOwner } from '../home/cashActivities';
import type { CompareRead } from '../home/compareCards';
import * as hiddenAmounts from '../home/hiddenAmounts';
import * as homeBanner from '../home/homeBanner';
import { homeDatesOf, type HomeSpan } from '../home/homeDates';
import * as homeExport from '../home/homeExport';
import type { ReportDates } from '../home/homeExport';
import * as homeReport from '../home/homeReport';
import {
  HomeReportError, REPORT_STATEMENTS, balanceReportOf, cashReportOf, companyIncomeOf, lineSpanWords, trendPathOf, yourIncomesOf,
  type HomeReportErrorCode, type Report, type ReportFigure, type ReportLine, type ReportStatement, type ReportView,
} from '../home/homeReport';
import * as homeStatements from '../home/homeStatements';
import {
  HomeStatementsError, PERSONAL_DRAWS_CODE, PERSONAL_FLOW_KEY, TRADING_FLOW_KEY, llcProfitAndLossByMonthOf, llcProfitAndLossOf, monthColumnsOf, spanMonthsOf, yourProfitAndLossByMonthOf, yourProfitAndLossOf,
  type BookRef, type CashFlowRead, type CashLineRead, type CashMonthRead, type HomeStatementsErrorCode, type PnlItem, type ProfitAndLoss, type SpanMonthsRead, type SpanStatementsRead, type StatementEntriesRead,
} from '../home/homeStatements';
import { TOP_CARDS } from '../home/homeTop';
import * as monthCards from '../home/monthCards';
import * as statementCard from '../home/statementCard';
import type { StatementLine } from '../home/statementCard';
import { linePathOf } from '../home/worthChart';
import * as ledger from '../operations/ledger';
import { BOOK_WORDS, ONE_TIME_WORDS, PLANNED_WORD, type LedgerPlanRow, type LedgerSheetRow } from '../operations/ledger';
import type { LocationClass } from '../operations/locationClass';
import * as operationsWork from '../operations/work';
import * as shellFrame from '../shellFrame';
import type { Read } from '@/components/workbench/operations/week/weekReads';
import HomeReport, { EntriesView, reportBooksOf, type ReportBookState, type ReportBooks, type ReportReads } from '@/components/home/HomeReport';
import type { CardState } from '@/components/home/HomeStatementCard';
import { HomeStatementsView, homeStatementsByMonthStateOf, homeStatementsStateOf, type HomeStatementsState } from '@/components/home/HomeStatements';
import * as lineEntries from '@/components/home/LineEntries';

const ROUTE = 'src/app/api/statement/route.ts';
const CARD = 'src/components/home/HomeReport.tsx';
const DIALOG = 'src/components/shell/FrameDialog.tsx';
const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const fine = <T,>(value: T): { readonly ok: true; readonly value: T } => ({ ok: true, value });
const lost = (words: string): { readonly ok: false; readonly words: string } => ({ ok: false, words });
const stands = <T,>(value: T): CardState<T> => ({ kind: 'ok', value });
const READING = { kind: 'reading' } as const;
const failedBy = (...words: string[]) => ({ kind: 'failed', words }) as const;

type Props = Readonly<Record<string, unknown>>;
const ownCode = new Map<string, string>();
/** A file's own code, run: compiled as it stands, its imports handed in by name — one it imports that is not handed in fails. */
function load(file: string, modules: Props): Props {
  const held = ownCode.get(file);
  const js = held === undefined ? ts.transpileModule(code(file), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React } }).outputText : held;
  ownCode.set(file, js);
  const exported: Record<string, unknown> = {};
  const hand = (name: string): unknown => (Object.hasOwn(modules, name) ? modules[name] : assert.fail(`${file} imports ${name}, and this test hands it no such thing`));
  new Function('require', 'exports', 'React', js)(hand, exported, React);
  return exported;
}

// ── D1's world: made-up users, their books, and what the database answers ────

const WREN = { id: 'user-wren', email: 'wren@made-up' };
const DOVE = { id: 'user-dove', email: 'dove@made-up' };
const ownBook = (id: string, userId: string, name: string, entity_type: string) => ({ id, userId, name, entity_type });
/** Each user's books, in the order the route asks for: by name. */
const USER_BOOKS = [
  ownBook('own-clay', WREN.id, 'Clay shop', 'sole_prop'), ownBook('own-fern', WREN.id, 'Fern house', 'personal'), ownBook('own-hazel', WREN.id, 'Hazel desk', 'trading'), ownBook('own-larch', WREN.id, 'Larch desk', 'trading'),
  ownBook('own-jade', DOVE.id, 'Jade desk', 'trading'),
];
const chartRow = (id: string, userId: string, entity_id: string, saved: string, name: string, account_type: string) => ({ id, userId, entity_id, code: saved, name, account_type, balance_type: account_type === 'liability' || account_type === 'revenue' ? 'C' : 'D' });
const CHART = [
  chartRow('coa-stray', DOVE.id, 'own-larch', '1010', 'Stray cash', 'asset'), // another user's row on the caller's book and code, met first by a read that does not ask for the caller
  chartRow('coa-clay', WREN.id, 'own-clay', '1010', 'Clay till', 'asset'), // no bank account is tied to it
  chartRow('coa-fern', WREN.id, 'own-fern', '1010', 'Fern checking', 'asset'),
  chartRow('coa-hazel', WREN.id, 'own-hazel', '1010', 'Hazel cash', 'asset'), // a bank account is tied to it
  chartRow('coa-hazel-aside', WREN.id, 'own-hazel', '1020', 'Hazel aside', 'asset'), // and one to this row of the same book
  chartRow('coa-hazel-other', WREN.id, 'own-hazel', '1030', 'Hazel other', 'asset'), // none to this one
  chartRow('coa-larch', WREN.id, 'own-larch', '1010', 'Larch cash', ' Asset '), // none to this one either; its kind as the chart saved it
  chartRow('coa-gains', WREN.id, 'own-larch', '4100', 'Trading gains', 'revenue'),
  chartRow('coa-losses', WREN.id, 'own-hazel', '5100', 'Trading losses', 'expense'),
  chartRow('coa-jade', DOVE.id, 'own-jade', '1010', 'Jade note', 'liability'), // the code of Trading Cash on a row that is no asset
];
const bankAccount = (name: string, accountCode: string, entityType: string) => ({ name, type: 'depository', accountCode, entityType });
/** Each user's linked bank accounts. */
const LINKED = [
  { userId: WREN.id, retired_at: null, accounts: [bankAccount('Fern bank', '1010', 'personal'), bankAccount('Hazel aside bank', '1020', 'trading'), bankAccount('Hazel bank', '1010', 'trading')] },
  { userId: DOVE.id, retired_at: null, accounts: [bankAccount('Jade bank', '1010', 'trading')] },
];
/** Entries of the caller's, each its month and its lines: a chart row's id and its cents — a debit above nothing, a credit below. */
const POSTED: readonly { readonly month: string; readonly lines: readonly (readonly [string, number])[] }[] = [
  { month: '2041-02', lines: [['coa-larch', 24_000], ['coa-gains', -24_000]] },
  { month: '2041-03', lines: [['coa-larch', -5_000], ['coa-hazel', 5_000]] }, // cash to cash
  { month: '2041-03', lines: [['coa-losses', 9_000], ['coa-hazel-aside', -9_000]] },
  { month: '2041-04', lines: [['coa-clay', 700], ['coa-hazel-other', -700]] }, // no cash row of any flow
];

/** What a caller was answered, and everything the database was asked, in order. */
interface Asked { readonly body: Record<string, unknown>; readonly reads: readonly (readonly [string, unknown])[] }
/** One request of the route, its own code run over its imports: the gate's helper and the database stood in; the tie, the statements, the reads and the span rule the real ones. */
async function askRoute(caller: typeof WREN, from: string, through: string): Promise<Asked> {
  const reads: (readonly [string, unknown])[] = [];
  /** As a database reads a where: every key a column, its value that column's, or one of a list. */
  const held = (record: object, where: Props): boolean => Object.entries(where).every(([key, value]) => {
    const own = (record as Props)[key];
    return typeof value === 'object' && value !== null ? (value as { readonly in: readonly unknown[] }).in.includes(own) : own === value;
  });
  /** A table: the records a where holds, each with the columns asked for alone — every column when none is named. */
  const table = (name: string, records: readonly object[]) => {
    const answer = ({ where, select }: { readonly where: Props; readonly select?: Props }): Props[] => {
      reads.push([name, where]);
      return records.filter((record) => held(record, where)).map((record) => (select === undefined ? record as Props : Object.fromEntries(Object.keys(select).map((column) => [column, (record as Props)[column]]))));
    };
    return { findMany: async (asked: Parameters<typeof answer>[0]) => answer(asked), findFirst: async (asked: Parameters<typeof answer>[0]) => { const [first] = answer(asked); return first === undefined ? null : first; } };
  };
  const prisma = {
    users: table('users', [DOVE, WREN]),
    entities: table('books', USER_BOOKS),
    chart_of_accounts: table('chart', CHART),
    plaid_items: table('links', LINKED),
    // The two reads of lines, told apart by their text: a cash flow's months, and a book's own lines — of which these books hold none here.
    $queryRaw: async (text: TemplateStringsArray, ...holes: unknown[]): Promise<unknown> => {
      const { values } = holes[0] as { readonly values: readonly string[] };
      if (!text.join('?').includes('AS month')) { reads.push(['lines', values]); return []; }
      reads.push(['cash', values]);
      const cash = values.slice(3);
      return POSTED.filter(({ lines }) => lines.some(([id]) => cash.includes(id))).flatMap(({ month, lines }) => lines.map(([id, cents]) => {
        const row = CHART.find((one) => one.id === id) as (typeof CHART)[number];
        return { month, row_id: id, book_id: row.entity_id, code: row.code, name: row.name, type: row.account_type, normal: row.balance_type, debits: String(Math.max(cents, 0)), credits: String(Math.max(-cents, 0)) };
      }));
    },
  };
  const { GET } = load(ROUTE, {
    'next/server': { NextResponse: { json: (body: Record<string, unknown>, init: unknown) => ({ body, init }) } },
    '@/lib/http/failClosedResponse': { failClosedResponse: (stage: string, _words: string, error: unknown): never => assert.fail(`${stage}: ${String(error)}`) },
    '@/lib/prisma': { prisma },
    '@/lib/cookie-auth': { getVerifiedEmail: async (): Promise<string> => caller.email },
    '@/lib/books/bankTie': bankTie, '@/lib/books/statements': statements, '@/lib/books/statementsRead': statementsRead, '@/lib/home/homeStatements': homeStatements, '@/lib/operations/ledger': ledger,
  }) as { readonly GET: (request: unknown) => Promise<{ readonly body: Record<string, unknown>; readonly init: unknown }> };
  const { body, init } = await GET({ nextUrl: { searchParams: new URLSearchParams({ from, through }) } });
  assert.equal(init, undefined, 'the route’s own answer, no refusal');
  return { body, reads };
}

// ── The home's world: a Personal, a Business and a Trading book, every read cut from the same entries ──

const CLAY: BookRef = { id: 'book-clay', name: 'Clay shop', type: 'sole_prop' };
const FERN: BookRef = { id: 'book-fern', name: 'Fern house', type: 'personal' };
const LARCH: BookRef = { id: 'book-larch', name: 'Larch desk', type: 'trading' };
/** The books of the home, as most of these tests have them. */
const BOOKS: readonly BookRef[] = [CLAY, FERN, LARCH];
/** One more of each kind, for the tests that say so: a second Personal book, a second Trading one, and a Business one with nothing in it. */
const REED: BookRef = { id: 'book-reed', name: 'Reed cabin', type: 'personal' };
const HAZEL: BookRef = { id: 'book-hazel', name: 'Hazel desk', type: 'trading' };
const WOOL: BookRef = { id: 'book-wool', name: 'Wool shop', type: 'sole_prop' };

type Kind = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
interface Account { readonly book: BookRef; readonly code: string; readonly name: string; readonly kind: Kind }
const account = (book: BookRef, saved: string, name: string, kind: Kind): Account => ({ book, code: saved, name, kind });
const F_CASH = account(FERN, '1010', 'Fern checking', 'asset');
const F_HELD = account(FERN, '1150', 'Deposit', 'asset');
const F_SAVE = account(FERN, '1250', 'Fern savings', 'asset');
const F_CARD = account(FERN, '2010', 'Fern card', 'liability');
const F_LOAN = account(FERN, '2310', 'Van loan', 'liability');
const F_OPEN = account(FERN, '3010', 'Fern opening', 'equity');
const F_WAGES = account(FERN, '4010', 'Wages', 'revenue');
const F_DRAWS = account(FERN, PERSONAL_DRAWS_CODE, 'Shop draws', 'revenue');
const F_FEEDS = account(FERN, '5300', 'Price feeds', 'expense'); // a trading cost the Personal book paid
const F_RENT = account(FERN, '6010', 'Rent', 'expense');
const F_FOOD = account(FERN, '6110', 'Groceries', 'expense');
const F_FARES = account(FERN, '7010', 'Train fares', 'expense');
const F_PHONE = account(FERN, '8020', 'Phone', 'expense'); // planned, and never paid
const F_INNS = account(FERN, '9010', 'Inns', 'expense');
const C_CASH = account(CLAY, '1010', 'Clay checking', 'asset');
const C_KILN = account(CLAY, '1500', 'Kiln', 'asset');
const C_LOAN = account(CLAY, '2200', 'Kiln loan', 'liability');
const C_OPEN = account(CLAY, '3010', 'Clay capital', 'equity');
const C_DRAWN = account(CLAY, '3200', 'Clay draws', 'equity');
const C_POTS = account(CLAY, '4150', 'Pots', 'revenue');
const C_CLASS = account(CLAY, '4310', 'Classes', 'revenue');
const C_CLAY = account(CLAY, '5010', 'Clay and glaze', 'expense');
const C_RENT = account(CLAY, '6010', 'Shop rent', 'expense');
const L_CASH = account(LARCH, '1010', 'Larch cash', 'asset');
const L_HELD = account(LARCH, '1100', 'Shares', 'asset');
const L_SOLD = account(LARCH, '2100', 'Options sold', 'liability');
const L_OPEN = account(LARCH, '3010', 'Larch capital', 'equity');
const L_WON = account(LARCH, 'T-4100', 'Trading gains', 'revenue'); // its code as the chart saved it, with its book's letter
const L_LOST = account(LARCH, '5100', 'Trading losses', 'expense');
const L_FEES = account(LARCH, '5200', 'Commissions', 'expense');
// The second books' own.
const R_CASH = account(REED, '1010', 'Reed checking', 'asset');
const R_LOAN = account(REED, '2310', 'Van loan', 'liability'); // the code and the name of one of Fern's, and no one account with it
const R_OPEN = account(REED, '3010', 'Reed opening', 'equity');
const R_WAGES = account(REED, '4010', 'Wages', 'revenue'); // and one that is one line of yours over two books
const H_CASH = account(HAZEL, '1010', 'Hazel cash', 'asset');
const H_OPEN = account(HAZEL, '3010', 'Hazel capital', 'equity');
const H_WON = account(HAZEL, '4100', 'Trading gains', 'revenue');
const H_FEES = account(HAZEL, '5200', 'Commissions', 'expense');
/** Each book's cash account: the one its cash flow is of. */
const CASH: readonly Account[] = [C_CASH, F_CASH, H_CASH, L_CASH, R_CASH];

/** An entry: its day and its lines, each an account and its cents — a debit above nothing, a credit below. */
interface Entry { readonly id: string; readonly day: string; readonly lines: readonly (readonly [Account, number])[] }
const entry = (id: string, day: string, ...lines: Entry['lines'][number][]): Entry => {
  assert.equal(lines.reduce((sum, [, cents]) => sum + cents, 0), 0, `${id}: its debits are its credits`);
  return { id, day, lines };
};
const ENTRIES: readonly Entry[] = [
  // before the dates
  entry('open-fern', '2041-01-10', [F_CASH, 400_000], [F_SAVE, 1_000_000], [F_LOAN, -300_000], [F_OPEN, -1_100_000]),
  entry('open-clay', '2041-01-11', [C_CASH, 250_000], [C_OPEN, -250_000]),
  entry('open-larch', '2041-01-12', [L_CASH, 150_000], [L_OPEN, -150_000]),
  entry('open-reed', '2041-01-13', [R_CASH, 60_000], [R_OPEN, -60_000]),
  entry('open-hazel', '2041-01-14', [H_CASH, 20_000], [H_OPEN, -20_000]),
  // February
  entry('wages', '2041-02-05', [F_CASH, 320_000], [F_WAGES, -320_000]),
  entry('rent', '2041-02-06', [F_RENT, 140_000], [F_CASH, -140_000]),
  entry('food-1', '2041-02-10', [F_FOOD, 30_000], [F_CARD, -30_000]), // on the card: no cash
  entry('pots', '2041-02-12', [C_CASH, 210_000], [C_POTS, -210_000]),
  entry('glaze', '2041-02-13', [C_CLAY, 45_000], [C_CASH, -45_000]),
  entry('drawn', '2041-02-20', [C_DRAWN, 80_000], [C_CASH, -80_000]),
  entry('drawn-in', '2041-02-20', [F_CASH, 80_000], [F_DRAWS, -80_000]),
  entry('won-1', '2041-02-24', [L_CASH, 24_000], [L_WON, -24_000]),
  entry('bought', '2041-02-25', [L_HELD, 60_000], [L_CASH, -60_000]),
  entry('won-2', '2041-02-26', [H_CASH, 5_000], [H_WON, -5_000]),
  // March
  entry('card-paid', '2041-03-03', [F_CARD, 30_000], [F_CASH, -30_000]),
  entry('loan-paid', '2041-03-04', [F_LOAN, 25_000], [F_CASH, -25_000]),
  entry('put-by', '2041-03-05', [F_SAVE, 50_000], [F_CASH, -50_000]),
  entry('deposit', '2041-03-06', [F_HELD, 7_000], [F_CASH, -7_000]),
  entry('fares', '2041-03-08', [F_FARES, 18_000], [F_CASH, -18_000]),
  entry('feeds', '2041-03-09', [F_FEEDS, 2_500], [F_CASH, -2_500]),
  entry('borrowed', '2041-03-10', [C_CASH, 120_000], [C_LOAN, -120_000]),
  entry('kiln', '2041-03-11', [C_KILN, 90_000], [C_CASH, -90_000]),
  entry('shop', '2041-03-12', [C_RENT, 65_000], [C_CASH, -65_000]),
  entry('lost', '2041-03-14', [L_LOST, 9_000], [L_CASH, -9_000]),
  entry('reed-loan', '2041-03-15', [R_LOAN, 5_000], [R_CASH, -5_000]),
  entry('both', '2041-03-18', [L_CASH, 4_000], [L_LOST, 3_000], [L_WON, -7_000]),
  entry('options', '2041-03-20', [L_CASH, 11_000], [L_SOLD, -11_000]),
  entry('deposit-back', '2041-03-27', [F_CASH, 7_000], [F_HELD, -7_000]), // the same month: the deposit moved nothing in any
  // April, through today — and one dated after it
  entry('taken-back', '2041-04-02', [F_CASH, 50_000], [F_SAVE, -50_000]), // another month: the savings moved nothing over them all
  entry('inns', '2041-04-05', [F_INNS, 36_000], [F_CARD, -36_000]),
  entry('class', '2041-04-06', [C_CASH, 55_000], [C_CLASS, -55_000]),
  entry('moved', '2041-04-08', [L_CASH, 100_000], [F_CASH, -100_000]), // one entry over two books
  entry('fee', '2041-04-09', [L_FEES, 1_200], [L_CASH, -1_200]),
  entry('food-2', '2041-04-10', [F_FOOD, 12_000], [F_CASH, -12_000]),
  entry('fares-back', '2041-04-12', [F_CASH, 3_000], [F_FARES, -3_000]),
  entry('reed-wages', '2041-04-14', [R_CASH, 15_000], [R_WAGES, -15_000]),
  entry('hazel-fee', '2041-04-15', [H_FEES, 400], [H_CASH, -400]),
  entry('wages-late', '2041-04-25', [F_CASH, 99_900], [F_WAGES, -99_900]),
];
/** Before every entry. */
const EVER = '2041-01-01';
const TODAY = '2041-04-18';
/** The dates: four months. The books are read through today, so May is a month they were not read over. */
const BAR: HomeSpan = { from: '2041-02-01', to: '2041-05-31' };
/** The days the books are read over. */
const SPAN = { from: '2041-02-01', through: TODAY } as const;
/** One whole month behind today. */
const ONE_MONTH: HomeSpan = { from: '2041-02-01', to: '2041-02-28' };
/** Dates wholly after today: no books day. */
const AHEAD: HomeSpan = { from: '2041-07-01', to: '2041-08-31' };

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
/** The balance sheets over some days. */
const sheetsOver = (days: readonly string[], books: readonly BookRef[]): BalanceSheetRead => ({
  days: days.map((day): BalanceSheetDay => ({
    day,
    books: books.map((book) => {
      const [assets, liabilities] = [linesOf(book, 'asset', EVER, day), linesOf(book, 'liability', EVER, day)];
      return { ...book, assets, liabilities, equity: [], total_assets_cents: added(assets), total_liabilities_cents: added(liabilities), total_equity_cents: added(assets) - added(liabilities), difference_cents: 0 };
    }),
  })),
  bank: [],
});
/** One cash flow, as the route answers it: the cash accounts of its books, and month by month every line of the entries that touched them. */
function flowOver(key: string, owners: readonly BookRef[], from: string, through: string): CashFlowRead {
  const cash = CASH.filter(({ book }) => owners.includes(book));
  const months = spanMonthsOf(from, through).flatMap((month): CashMonthRead[] => {
    const sums = new Map<Account, { debits: number; credits: number }>();
    for (const { day, lines } of ENTRIES) {
      if (day < month.from || day > month.through || !lines.some(([own]) => cash.includes(own))) continue;
      for (const [own, cents] of lines) {
        const held = sums.get(own);
        const sum = held === undefined ? { debits: 0, credits: 0 } : held;
        if (cents > 0) sum.debits += cents; else sum.credits -= cents;
        sums.set(own, sum);
      }
    }
    if (sums.size === 0) return [];
    const moved = [...sums].filter(([own]) => cash.includes(own)).map(([, sum]) => sum);
    return [{
      month: month.month,
      cash_debits_cents: moved.reduce((sum, { debits }) => sum + debits, 0),
      cash_credits_cents: moved.reduce((sum, { credits }) => sum + credits, 0),
      lines: [...sums].filter(([own]) => !cash.includes(own)).map(([{ book, code: saved, name, kind }, { debits, credits }]): CashLineRead => ({ book_id: book.id, code: saved, name, type: kind, normal: 'D', debits_cents: debits, credits_cents: credits })),
    }];
  });
  return { key, rows: cash.map(({ book, code: saved, name }) => ({ book_id: book.id, code: saved, name })), months };
}

const AT = '2041-02-10T09:00:00.000Z';
/** A plan line of the Time tab with no record: its day, its account and its book, its place and its cents. */
const planned = (day: string, { book, code: saved, name }: Account, location: LocationClass | null, cents: number): LedgerPlanRow => {
  const word = book.type === 'personal' ? BOOK_WORDS.personal : book.type === 'trading' ? BOOK_WORDS.trading : BOOK_WORDS.sole_prop;
  return {
    id: null, key: `routine_line:${name} ${day}:${AT}`, address: { kind: 'routine_line', id: `${name} ${day}`, instant: AT }, match: null,
    day, time: '09:00', place: null, book: word, location, segments: null, coa: { account: `${word.charAt(0)}-${saved.slice(-4)}`, name },
    vendor: null, instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: name, rating: null, note: null, plannedItems: null, itemsAt: null, notes: null, what: null,
    cents, outcome: null, actualCents: null, varianceCents: null, plannedMinutes: null, loggedMinutes: null,
    endDay: day, recurring: ONE_TIME_WORDS, frequency: null, covers: null, allDay: false, went: PLANNED_WORD,
  };
};
/** The Time tab's rows over the dates: the budget. No draw, no inn, no class and no trading cost is planned. */
const PLAN: readonly LedgerSheetRow[] = [
  planned('2041-02-05', F_WAGES, null, 300_000),
  planned('2041-02-06', F_RENT, 'homebase', 140_000),
  planned('2041-02-10', F_FOOD, 'homebase', 40_000),
  planned('2041-03-01', F_PHONE, 'homebase', 6_000),
  planned('2041-03-08', F_FARES, 'travel', 10_000),
  planned('2041-02-12', C_POTS, null, 200_000),
  planned('2041-02-13', C_CLAY, null, 50_000),
  planned('2041-03-12', C_RENT, null, 65_000),
  planned('2041-02-24', L_WON, null, 30_000),
];
/** The plan with no row of the Trading books': with two of them, a row that names no book is refused. */
const PLAN_NO_TRADES = PLAN.filter(({ book }) => book !== BOOK_WORDS.trading);

/** Every read of the page over some dates and some books, answered — null those it does not ask with no books day. */
interface Reads {
  readonly bar: HomeSpan;
  readonly books: readonly BookRef[];
  readonly days: BalanceSheetDays;
  readonly time: CompareRead;
  readonly sheets: BalanceSheetRead;
  readonly span: SpanStatementsRead | null;
  readonly months: SpanMonthsRead | null;
  readonly ends: BalanceMonthsRead | null;
}
function readsOver(bar: HomeSpan, books: readonly BookRef[] = BOOKS, plan: readonly LedgerSheetRow[] = PLAN): Reads {
  const days = balanceSheetDaysOf(bar, TODAY);
  const [from, through] = [bar.from, days.second.through];
  const asked = { bar, books, days, time: { from: bar.from, to: bar.to, sheet: plan.filter(({ day }) => bar.from <= day && day <= bar.to) }, sheets: sheetsOver(days.asked, books) };
  if (days.first === null) return { ...asked, span: null, months: null, ends: null };
  const ofKind = (type: string): BookRef[] => books.filter((book) => book.type === type);
  const byMonth = spanMonthsOf(from, through);
  return {
    ...asked,
    span: {
      from, through,
      books: books.map((book) => ({ ...book, revenue: linesOf(book, 'revenue', from, through), expenses: linesOf(book, 'expense', from, through), equity: [], unclassified: [] })),
      cash_flows: [...ofKind('sole_prop').map((book) => flowOver(book.id, [book], from, through)), flowOver(PERSONAL_FLOW_KEY, ofKind('personal'), from, through), flowOver(TRADING_FLOW_KEY, ofKind('trading'), from, through)],
    },
    months: { from, through, books: books.map(({ id, name }, i) => ({ id, name, months: byMonth.map((m) => ({ month: m.month, revenue: linesOf(books[i], 'revenue', m.from, m.through), expenses: linesOf(books[i], 'expense', m.from, m.through) })) })) },
    ends: { from, through, books: books.map(({ id, name }, i) => ({ id, name, months: byMonth.map((m) => ({ month: m.month, through: m.through, assets: linesOf(books[i], 'asset', EVER, m.through), liabilities: linesOf(books[i], 'liability', EVER, m.through) })) })) },
  };
}

// The leaves before this step's, over those reads — by month, or asked for none.
const yoursOf = ({ bar, books, time, span, months }: Reads, byMonth = true): ProfitAndLoss => (byMonth ? yourProfitAndLossByMonthOf({ books, time, span: bar, read: span }, { read: months }) : yourProfitAndLossOf({ books, time, span: bar, read: span }));
const companyOf = ({ bar, books, time, span, months }: Reads, book: BookRef, byMonth = true): ProfitAndLoss => (byMonth ? llcProfitAndLossByMonthOf({ book, books, time, span: bar, read: span }, { read: months }) : llcProfitAndLossOf({ book, books, time, span: bar, read: span }));
const monthCardsOf = ({ bar, sheets, days, ends }: Reads): BalanceSheetMonthCards => (ends === null ? assert.fail('these dates hold no month-end') : balanceSheetCardsByMonthOf(sheets, days, monthColumnsOf(bar), ends));
const dayCardsOf = ({ sheets, days }: Reads): BalanceSheetCards => balanceSheetCardsOf(sheets, days);
const cashOf = ({ books, span, sheets, days }: Reads, key: string): CashActivities => cashActivitiesOf({ key, books, read: span, sheets, days });
/** The dates' month columns, as the page hands them on: none asked for, or no books day. */
const columnsOf = ({ bar, days }: Reads, byMonth = true) => (byMonth && days.first !== null ? monthColumnsOf(bar) : null);

/** What the card's books are made from, every read of it answered — or some of it in another state. */
const handedOf = (reads: Reads, other: Partial<ReportReads> = {}, byMonth = true): ReportReads => ({
  books: reads.books,
  companies: reads.books.filter(({ type }) => type === 'sole_prop').map((book) => ({ book, income: stands(companyOf(reads, book, byMonth)) })),
  yours: stands(yoursOf(reads, byMonth)),
  cards: fine(columnsOf(reads, byMonth) === null ? dayCardsOf(reads) : monthCardsOf(reads)),
  span: fine(reads.span),
  sheets: reads.sheets,
  days: reads.days,
  columns: columnsOf(reads, byMonth),
  ...other,
});

// ── How these tests read a statement ─────────────────────────────────────────

/** A statement that holds rows. */
type Rows = Extract<Report, { readonly nothing: null }>;
const rowsOf = (report: Report): Rows => (report.nothing === null ? report : assert.fail(`the statement is words alone: ${report.nothing}`));
/**
 * A statement as lines of text: its heads; each row, by its kind, and under it each line it opens into, set in; its note. A line is its name,
 * its figures under the months, a stroke, and its figures under the places — one that leans with the way it does. Every figure is held to
 * its cents, and every key to be the only one.
 */
function textOf(report: Report): readonly string[] {
  const { months, places, rows, note } = rowsOf(report);
  const figure = ({ cents, text, lean }: ReportFigure, apart: boolean): string => {
    assert.equal(text, cents === null ? '—' : `${apart && cents > 0 ? '+' : ''}${functionalMoneyWords(cents)}`);
    return lean === null ? text : `${text} ${lean}`;
  };
  const line = (mark: string, { name, months: under, places: after }: ReportLine): string => {
    assert.deepEqual([under.length, after.length], [months.length, places.length], `${name}: a figure under every head`);
    return `${mark}${name}: ${under.map((one) => figure(one, false)).join(', ')} | ${after.map((one, i) => figure(one, places[i].kind === 'apart')).join(', ')}`;
  };
  const keys = rows.flatMap((row) => [row.key, ...row.lines.map(({ key }) => `${row.key} ${key}`)]);
  assert.equal(new Set(keys).size, keys.length, 'each row, and each line of a row, by a key of its own');
  for (const { kind, name, lines } of rows) assert.ok(kind === 'group' || lines.length === 0, `${name} opens into nothing`);
  return [`${months.join(', ')} | ${places.map(({ head, kind }) => `${head} ${kind}`).join(', ')}`, ...rows.flatMap((row) => [line(`${row.kind} `, row), ...row.lines.map((one) => line('  ', one))]), note];
}
/** Every row and line of a statement by its name, in order. */
const linesIn = (report: Report): readonly ReportLine[] => rowsOf(report).rows.flatMap((row) => [row, ...row.lines]);
const lineBy = (report: Report, name: string): ReportLine => { const [first] = linesIn(report).filter((line) => line.name === name); return first === undefined ? assert.fail(`no line ${name}`) : first; };
const trendsOf = (report: Report): Readonly<Record<string, readonly number[]>> => Object.fromEntries(linesIn(report).map(({ name, trend }) => [name, trend]));
/** A refusal of the card's leaf, by its code and the whole of its words. */
const refusedBy = (code_: HomeReportErrorCode, words: string) => (error: unknown): boolean => {
  assert.ok(error instanceof HomeReportError, String(error));
  assert.deepEqual([error.code, error.message], [code_, `FINANCIAL STATEMENTS: ${words}`]);
  return true;
};
/** And one of the statements' leaf. */
const stoppedBy = (code_: HomeStatementsErrorCode, words: string) => (error: unknown): boolean => {
  assert.ok(error instanceof HomeStatementsError, String(error));
  assert.deepEqual([error.code, error.message], [code_, `STATEMENTS: ${words}`]);
  return true;
};

// ── D1 · THE ROUTE ───────────────────────────────────────────────────────────

test('D1 THE ROUTE, RUN — the cash flow of every Trading book, after the ones there were: the rows a bank account is tied to in any of them, then each one’s own 1010, by its code and its kind, with no bank account tied to it; one that is tied stands once; a 1010 that is no asset is none, and then no line is read; another kind of book’s 1010, and a row with neither, never; each read by the caller’s id', async () => {
  const { body, reads } = await askRoute(WREN, SPAN.from, SPAN.through);
  const own = (id: string) => CHART.find((row) => row.id === id) as (typeof CHART)[number];
  const cashRow = (id: string) => ({ book_id: own(id).entity_id, code: own(id).code, name: own(id).name });
  const moved = (id: string, debits: number, credits: number) => ({ ...cashRow(id), type: own(id).account_type, normal: own(id).balance_type, debits_cents: debits, credits_cents: credits });
  assert.deepEqual(body.cash_flows, [
    { key: 'own-clay', rows: [], months: [] }, // its till has no bank account, and a company’s 1010 is nobody’s Trading Cash
    { key: 'personal', rows: [cashRow('coa-fern')], months: [] },
    {
      key: 'trading',
      rows: [cashRow('coa-hazel-aside'), cashRow('coa-hazel'), cashRow('coa-larch')],
      months: [
        { month: '2041-02', cash_debits_cents: 24_000, cash_credits_cents: 0, lines: [moved('coa-gains', 0, 24_000)] },
        { month: '2041-03', cash_debits_cents: 5_000, cash_credits_cents: 14_000, lines: [moved('coa-losses', 9_000, 0)] },
      ],
    },
  ]);
  const cash = (asked: Asked) => asked.reads.filter(([name]) => name === 'cash').map(([, values]) => values);
  assert.deepEqual(cash({ body, reads }), [[WREN.id, SPAN.from, SPAN.through, 'coa-fern'], [WREN.id, SPAN.from, SPAN.through, 'coa-hazel-aside', 'coa-hazel', 'coa-larch']], 'one read a cash flow that has a row, by the ids of the very chart rows');
  for (const [name, asked] of reads) {
    if (name === 'users') assert.deepEqual(asked, { email: WREN.email }, 'the caller, by the verified email');
    else assert.equal(Array.isArray(asked) ? asked[0] : (asked as Props).userId, WREN.id, `${name}: by the caller’s id`);
  }
  // A 1010 THAT IS NO ASSET, even with a bank account tied to it: no row, and no line read.
  const dove = await askRoute(DOVE, SPAN.from, SPAN.through);
  assert.deepEqual(dove.body.cash_flows, [{ key: 'personal', rows: [], months: [] }, { key: 'trading', rows: [], months: [] }]);
  assert.deepEqual(cash(dove), []);
});

// ── D2 · WHICH ACTIVITY ──────────────────────────────────────────────────────

/** Whose cash a line moved, for each kind of owner, and a book of theirs. */
const OWNERS: Readonly<Record<CashOwner['kind'], { readonly owner: CashOwner; readonly book: BookRef }>> = {
  llc: { owner: { kind: 'llc', ids: [CLAY.id], name: CLAY.name }, book: CLAY },
  personal: { owner: { kind: 'personal', ids: [FERN.id], name: FERN.name }, book: FERN },
  trading: { owner: { kind: 'trading', ids: [LARCH.id], name: LARCH.name }, book: LARCH },
};
const cashLine = (book: BookRef, saved: string, type: string, name = 'made-up account'): CashLineRead => ({ book_id: book.id, code: saved, name, type, normal: 'D', debits_cents: 0, credits_cents: 0 });

test('D2 WHICH ACTIVITY — an account of the owner’s own by its kind and its code, each bound from both its sides and in a book of each kind: a Personal book’s draws, what a company owes you, what is held, loans, what a company owes its owner, options sold; a loan by its name, at a word’s start and never inside one; a kind as the chart saved it, a code with its book’s letter; another book’s line by that book alone; a book the page does not hold, a code no rule reads and a kind of account that is none of the five, each refused by name', () => {
  const kinds = ['llc', 'personal', 'trading'] as const;
  /** Accounts of an owner’s own, one kind, by their codes: the first letter of each one’s activity. */
  const letters = (owner: CashOwner['kind'], type: string, codes: readonly number[]): string => codes.map((saved) => activityOf(cashLine(OWNERS[owner].book, String(saved), type), OWNERS[owner].owner, BOOKS).charAt(0)).join('');
  const table = (type: string, codes: readonly number[]) => kinds.map((owner) => letters(owner, type, codes));
  assert.deepEqual(table('revenue', [4000, 4699, 4700, 4701, 4999]), ['ooooo', 'oofoo', 'ooooo'], 'a draw is a Personal book’s 4700 alone');
  assert.deepEqual(table('expense', [5000, 6200, 9999]), ['ooo', 'ooo', 'ooo']);
  assert.deepEqual(table('equity', [3000, 3200, 3999]), ['fff', 'fff', 'fff']);
  assert.deepEqual(table('asset', [1000, 1099, 1100, 1101, 1199, 1200, 1999]), ['oooooii', 'oofooii', 'ooiiiii'], 'a company’s and yours from 1200, Trading’s from 1100; what a company owes you is yours alone');
  assert.deepEqual(table('liability', [2000, 2099, 2100, 2109, 2110, 2111, 2199, 2200, 2599, 2600, 2999]), ['oooofooffoo', 'ooiiiiiffoo', 'ooiiiiiffoo'], 'a company’s 2100 to 2199 are its wages and taxes, and its 2110 its owner’s');
  // A LOAN BY ITS NAME, wherever its code stands — and a name that only holds the word is none, nor is an asset of that name.
  const by = (owner: CashOwner['kind'], saved: string, name: string, type = 'liability'): CashActivity => activityOf(cashLine(OWNERS[owner].book, saved, type, name), OWNERS[owner].owner, BOOKS);
  for (const owner of kinds) {
    for (const saved of ['2050', '2150', '2700']) for (const name of ['Van loan', 'HOME MORTGAGE', 'loans to pay', 'Bridge-loan', 'Mortgages']) assert.equal(by(owner, saved, name), 'financing', `${owner} ${saved} ${name}`);
    for (const name of ['Sloane card', 'Remortgaged things', 'Balloans']) assert.equal(by(owner, '2050', name), 'operating', `${owner} ${name}`);
    assert.equal(by(owner, '1050', 'Loan to a neighbour', 'asset'), 'operating');
  }
  // AS THE CHART SAVED IT: spaces and capitals round the kind, and the book’s letter before the code.
  assert.deepEqual([by('personal', 'P-4700', 'made-up', ' Revenue '), by('trading', 'T-1100', 'made-up', 'ASSET'), by('llc', 'B-2110', 'made-up', 'Liability ')], ['financing', 'investing', 'financing']);
  // ANOTHER BOOK’S LINE, whatever its account is, and even one no rule could read: a Trading book’s is invested, any other’s financing.
  const all = [...BOOKS, WOOL, REED, HAZEL];
  for (const [saved, type] of [['4700', 'revenue'], ['5000', 'expense'], ['1010', 'asset'], ['2200', 'liability'], ['3010', 'equity'], ['made-up', 'made-up']]) {
    const over = (owner: CashOwner['kind'], ...others: BookRef[]) => others.map((book) => activityOf(cashLine(book, saved, type), OWNERS[owner].owner, all));
    assert.deepEqual(over('llc', FERN, WOOL, LARCH), ['financing', 'financing', 'investing'], `${saved} ${type}`);
    assert.deepEqual(over('personal', CLAY, LARCH, HAZEL), ['financing', 'investing', 'investing']);
    assert.deepEqual(over('trading', CLAY, FERN, HAZEL), ['financing', 'financing', 'investing'], 'a Trading book that is not among the owner’s');
  }
  // REFUSED BY NAME.
  const { owner } = OWNERS.personal;
  assert.throws(() => activityOf(cashLine(HAZEL, '1010', 'asset'), owner, BOOKS), stoppedBy('no-book', 'Fern house\'s cash flow: 1010 made-up account is in a book the balance sheets do not hold'));
  assert.throws(() => activityOf(cashLine(FERN, '1010', 'memo'), owner, BOOKS), stoppedBy('no-group', 'Fern house\'s cash flow: 1010 made-up account is "memo", which is no kind of account a cash flow knows'));
  assert.throws(() => activityOf(cashLine(FERN, '99', 'asset'), owner, BOOKS), (error: unknown) => error instanceof HomeStatementsError && error.code === 'not-a-code' && error.message.startsWith('STATEMENTS: Fern house\'s cash flow: the line "made-up account" has the code "99" is not a Personal account'));
});

// ── D3 · THE CASH FLOW, WORKED ───────────────────────────────────────────────

/** A cash flow that was worked — not words alone. */
type Worked = Extract<CashActivities, { readonly nothing: null }>;
const workedOf = (reads: Reads, key: string): Worked => { const cash = cashOf(reads, key); return cash.nothing === null ? cash : assert.fail(cash.nothing); };
/** Its lines under each activity: a name, what came in by it in each month — below nothing, what went out — and over them all. */
const movesOf = ({ lines }: Worked) => Object.fromEntries(CASH_ACTIVITIES.map(({ key }) => [key, lines[key].map(({ name, months, total }) => [name, ...months, total])]));
/** The reads with one of their cash flows changed. */
const withFlow = (reads: Reads, key: string, change: (flow: CashFlowRead) => CashFlowRead): Reads => {
  const span = reads.span === null ? assert.fail('these dates hold no books day') : reads.span;
  return { ...reads, span: { ...span, cash_flows: span.cash_flows.map((flow) => (flow.key === key ? change(flow) : flow)) } };
};
/** A month after the days the books were read over, with nothing in it. */
const LATE_MONTH: CashMonthRead = { month: '2041-06', cash_debits_cents: 0, cash_credits_cents: 0, lines: [] };
/** A cash flow whose cash moved by some cents more in a month than its lines say. */
const moreCash = (month: string, cents: number) => (flow: CashFlowRead): CashFlowRead => ({ ...flow, months: flow.months.map((held) => (held.month === month ? { ...held, cash_debits_cents: held.cash_debits_cents + cents } : held)) });

test('D3 THE CASH FLOW, WORKED — a Personal, a Business and a Trading book’s, month by month: the first month opens with the balance sheets’ cash and each after it where the last one closed; what was earned and what was paid by cost accounts first, a line each, then every other account, the owner’s own by code and then another book’s with that book’s name; a line that came to nothing in each month left out, one that came to nothing over them all kept; entries that do not balance a line of their own, even when they come to nothing over the dates; two Personal books as one owner, and two Trading ones, each account with its book; its words with no books day and with no cash row; a month outside the span, other books than the page’s and a sum past whole cents refused', () => {
  const reads = readsOver(BAR);
  const months = ['2041-02', '2041-03', '2041-04'];
  const fern = workedOf(reads, PERSONAL_FLOW_KEY);
  assert.deepEqual([fern.months, fern.opens, fern.closes, fern.unbalanced], [months, [400_000, 660_000, 534_500], [660_000, 534_500, 475_500], null]);
  assert.deepEqual(movesOf(fern), {
    operating: [['Income in', 320_000, 0, 0, 320_000], ['Costs out', -140_000, -20_500, -9_000, -169_500], ['Fern card', 0, -30_000, 0, -30_000]],
    investing: [['Fern savings', 0, -50_000, 50_000, 0], ['Larch cash · Larch desk', 0, 0, -100_000, -100_000]],
    financing: [['Van loan', 0, -25_000, 0, -25_000], ['Shop draws', 80_000, 0, 0, 80_000]],
  });
  // The deposit, given and had back in one month, is in the read and in no line.
  const held = reads.span === null ? assert.fail('the books were read') : reads.span.cash_flows.flatMap((flow) => flow.months.flatMap(({ lines }) => lines)).filter(({ name }) => name === 'Deposit');
  assert.deepEqual(held.map(({ debits_cents, credits_cents }) => [debits_cents, credits_cents]), [[7_000, 7_000]]);

  const clay = workedOf(reads, CLAY.id);
  assert.deepEqual([clay.months, clay.opens, clay.closes, clay.unbalanced], [months, [250_000, 335_000, 300_000], [335_000, 300_000, 355_000], null]);
  assert.deepEqual(movesOf(clay), {
    operating: [['Revenue in', 210_000, 0, 55_000, 265_000], ['Costs out', -45_000, -65_000, 0, -110_000]],
    investing: [['Kiln', 0, -90_000, 0, -90_000]],
    financing: [['Kiln loan', 0, 120_000, 0, 120_000], ['Clay draws', -80_000, 0, 0, -80_000]],
  });
  const larch = workedOf(reads, TRADING_FLOW_KEY);
  assert.deepEqual([larch.months, larch.opens, larch.closes, larch.unbalanced], [months, [150_000, 114_000, 120_000], [114_000, 120_000, 218_800], null]);
  assert.deepEqual(movesOf(larch), {
    operating: [['Gains in', 24_000, 7_000, 0, 31_000], ['Losses and fees out', 0, -12_000, -1_200, -13_200]],
    investing: [['Shares', -60_000, 0, 0, -60_000], ['Options sold', 0, 11_000, 0, 11_000]],
    financing: [['Fern checking · Fern house', 0, 0, 100_000, 100_000]],
  });
  for (const { lines } of [fern, clay, larch]) for (const { key } of CASH_ACTIVITIES) assert.equal(new Set(lines[key].map((line) => line.key)).size, lines[key].length, 'each line of an activity by a key of its own');

  // ENTRIES THAT DO NOT BALANCE: March’s cash moved 10.00 more than its lines say, and April’s 10.00 less.
  const odd = workedOf(withFlow(withFlow(reads, CLAY.id, moreCash('2041-03', 1_000)), CLAY.id, moreCash('2041-04', -1_000)), CLAY.id);
  assert.deepEqual(odd.unbalanced, { key: 'unbalanced', name: 'Entries that do not balance', months: [0, 1_000, -1_000], total: 0 });
  assert.deepEqual([odd.closes, movesOf(odd)], [[335_000, 301_000, 355_000], movesOf(clay)], 'the cash is what the cash moved by, and no line is made to fit it');

  // TWO PERSONAL BOOKS, and two Trading ones: one owner, its accounts told apart by their books.
  const two = workedOf(readsOver(BAR, [CLAY, FERN, LARCH, REED]), PERSONAL_FLOW_KEY);
  assert.deepEqual([two.opens, two.closes, two.unbalanced], [[460_000, 720_000, 589_500], [720_000, 589_500, 545_500], null]);
  assert.deepEqual(movesOf(two), {
    operating: [['Income in', 320_000, 0, 15_000, 335_000], ['Costs out', -140_000, -20_500, -9_000, -169_500], ['Fern card · Fern house', 0, -30_000, 0, -30_000]],
    investing: [['Fern savings · Fern house', 0, -50_000, 50_000, 0], ['Larch cash · Larch desk', 0, 0, -100_000, -100_000]],
    financing: [['Van loan · Fern house', 0, -25_000, 0, -25_000], ['Van loan · Reed cabin', 0, -5_000, 0, -5_000], ['Shop draws · Fern house', 80_000, 0, 0, 80_000]],
  });
  const desks = workedOf(readsOver(BAR, [CLAY, FERN, HAZEL, LARCH], PLAN_NO_TRADES), TRADING_FLOW_KEY);
  assert.deepEqual([desks.opens, desks.closes, desks.unbalanced], [[170_000, 139_000, 145_000], [139_000, 145_000, 243_400], null]);
  assert.deepEqual(movesOf(desks), {
    operating: [['Gains in', 29_000, 7_000, 0, 36_000], ['Losses and fees out', 0, -12_000, -1_600, -13_600]],
    investing: [['Shares · Larch desk', -60_000, 0, 0, -60_000], ['Options sold · Larch desk', 0, 11_000, 0, 11_000]],
    financing: [['Fern checking · Fern house', 0, 0, 100_000, 100_000]],
  });

  // ITS WORDS; and what is refused: a month outside the days the books were read over, books the page does not have, a sum past whole cents.
  const noRow = withFlow(reads, CLAY.id, (flow) => ({ ...flow, rows: [], months: [] }));
  assert.deepEqual([cashOf({ ...reads, span: null }, CLAY.id), cashOf({ ...reads, days: balanceSheetDaysOf(AHEAD, TODAY) }, CLAY.id), cashOf(noRow, CLAY.id)], [{ nothing: 'Nothing in these dates' }, { nothing: 'Nothing in these dates' }, { nothing: 'No bank account is tied to this book' }]);
  const late = withFlow(reads, PERSONAL_FLOW_KEY, (flow) => ({ ...flow, months: [...flow.months, LATE_MONTH] }));
  assert.throws(() => cashOf(late, PERSONAL_FLOW_KEY), stoppedBy('bad-span', 'Fern house\'s cash flow: 2041-06 is a month outside the 2041-02-01 to 2041-04-18 your books were read over'));
  assert.throws(() => cashOf({ ...reads, books: [CLAY, FERN] }, CLAY.id), stoppedBy('no-book', 'the book "Larch desk" is in the statements and not on the balance sheets'));
  assert.throws(() => cashOf(withFlow(reads, CLAY.id, moreCash('2041-03', Number.MAX_SAFE_INTEGER)), CLAY.id), (error: unknown) => error instanceof HomeStatementsError && error.code === 'not-cents');
});

// ── D4 · THE INCOME STATEMENTS ───────────────────────────────────────────────

/** The same lines as the statement is drawn when it is asked for no month: no month’s head, and no figure under one. */
const asAWhole = (lines: readonly string[]): readonly string[] => lines.map((line) => {
  const at = line.indexOf(' | ');
  return at === -1 ? line : `${line.includes(': ') ? line.slice(0, line.indexOf(': ') + 2) : ''}${line.slice(at)}`;
});
/** A statement whose last row reads some other actual — or is not there. */
const withBottom = (statement: ProfitAndLoss, key: string, cents: number | null): ProfitAndLoss => ({
  ...statement,
  items: statement.items.flatMap((item): PnlItem[] => (item.kind !== 'total' || item.row.key !== key ? [item] : cents === null ? [] : [{ kind: 'total', row: { ...item.row, actual: { cents, text: functionalMoneyWords(cents) } } }])),
});
const INCOME_HEADS = 'Feb, Mar, Apr, May | Budget plan, Actual main, Variance apart';
const PERSONAL_INCOME = [
  INCOME_HEADS,
  'group From Clay shop: $800.00, $0.00, $0.00, — | —, $800.00, —',
  '  Shop draws: $800.00, —, —, — | —, $800.00, —',
  'group Income: $3,200.00, $0.00, $0.00, — | $3,000.00, $3,200.00, +$200.00 up',
  '  Wages: $3,200.00, —, —, — | $3,000.00, $3,200.00, +$200.00 up',
  'total Total income: $4,000.00, $0.00, $0.00, — | $3,000.00, $4,000.00, +$200.00 up',
  'group Life · Homebase: $1,700.00, $0.00, $120.00, — | $1,860.00, $1,820.00, +$40.00 up',
  '  Rent: $1,400.00, —, —, — | $1,400.00, $1,400.00, $0.00',
  '  Groceries: $300.00, —, $120.00, — | $400.00, $420.00, -$20.00 down',
  '  Phone: —, —, —, — | $60.00, $0.00, +$60.00 up',
  'group Life · Travel: $0.00, $180.00, $330.00, — | $100.00, $510.00, -$50.00 down',
  '  Train fares: —, $180.00, -$30.00, — | $100.00, $150.00, -$50.00 down',
  '  Inns: —, —, $360.00, — | —, $360.00, —',
  'total Total expenses: $1,700.00, $180.00, $450.00, — | $1,960.00, $2,330.00, -$10.00 down',
  'final Net savings: $2,300.00, -$180.00, -$450.00, — | $1,040.00, $1,670.00, +$190.00 up',
  'Positive variance is favorable.',
];
const TRADING_INCOME = [
  INCOME_HEADS,
  'group Trading income: $240.00, $70.00, $0.00, — | $300.00, $310.00, +$10.00 up',
  '  Trading gains: $240.00, $70.00, —, — | $300.00, $310.00, +$10.00 up',
  'total Total trading income: $240.00, $70.00, $0.00, — | $300.00, $310.00, +$10.00 up',
  'group Losses & fees: $0.00, $145.00, $12.00, — | —, $157.00, —',
  '  Trading losses: —, $120.00, —, — | —, $120.00, —',
  '  Commissions: —, —, $12.00, — | —, $12.00, —',
  '  Price feeds · Personal: —, $25.00, —, — | —, $25.00, —',
  'total Total losses & fees: $0.00, $145.00, $12.00, — | —, $157.00, —',
  'final Net trading P&L: $240.00, -$75.00, -$12.00, — | —, $153.00, —', // one side planned: the bottom line is not
  'Positive variance is favorable.',
];
const COMPANY_INCOME = [
  INCOME_HEADS,
  'group Revenue: $2,100.00, $0.00, $550.00, — | $2,000.00, $2,650.00, +$100.00 up',
  '  Pots: $2,100.00, —, —, — | $2,000.00, $2,100.00, +$100.00 up',
  '  Classes: —, —, $550.00, — | —, $550.00, —',
  'total Total revenue: $2,100.00, $0.00, $550.00, — | $2,000.00, $2,650.00, +$100.00 up',
  'group Cost of revenue: $450.00, $0.00, $0.00, — | $500.00, $450.00, +$50.00 up',
  '  Clay and glaze: $450.00, —, —, — | $500.00, $450.00, +$50.00 up',
  'group Operating costs: $0.00, $650.00, $0.00, — | $650.00, $650.00, $0.00',
  '  Shop rent: —, $650.00, —, — | $650.00, $650.00, $0.00',
  'total Total expenses: $450.00, $650.00, $0.00, — | $1,150.00, $1,100.00, +$50.00 up',
  'final Net profit: $1,650.00, -$650.00, $550.00, — | $850.00, $1,550.00, +$150.00 up',
  'Positive variance is favorable.',
];

test('D4 THE INCOME STATEMENTS — yours cut in two, Personal’s and Trading’s, and a company’s, whole, by month and asked for none: each group and total of its accounts, a bottom line planned only when both sides are; a month that was not read the long dash in every row, one that was and holds no line nothing in cents; a variance above nothing with a plus and leaning up, whether it is earned or paid, and below it down; the trend of the months read; what a line is asked by, as the books saved it, and nothing for an account that is only planned; two Trading books’ accounts told apart; a company with nothing in it; and both bottom lines held to the ones they were cut from, or refused by name, as a statement without one is', () => {
  const reads = readsOver(BAR);
  const halves = yourIncomesOf(yoursOf(reads));
  const company = companyIncomeOf(companyOf(reads, CLAY));
  assert.deepEqual(textOf(halves.personal), PERSONAL_INCOME);
  assert.deepEqual(textOf(halves.trading), TRADING_INCOME);
  assert.deepEqual(textOf(company), COMPANY_INCOME);
  // ASKED FOR NO MONTH: the same figures, and no trend.
  const plain = yourIncomesOf(yoursOf(reads, false));
  const whole = [plain.personal, plain.trading, companyIncomeOf(companyOf(reads, CLAY, false))];
  assert.deepEqual(whole.map(textOf), [PERSONAL_INCOME, TRADING_INCOME, COMPANY_INCOME].map(asAWhole));
  assert.ok(whole.flatMap(linesIn).every(({ trend }) => trend.length === 0));

  // THE TREND: a figure for each month that was read, 0 where the books hold no line; May is none of them.
  const trends = trendsOf(halves.personal);
  assert.deepEqual([trends.Wages, trends.Phone, trends['Life · Travel'], trends['Net savings']], [[320_000, 0, 0], [0, 0, 0], [0, 18_000, 33_000], [230_000, -18_000, -45_000]]);
  assert.deepEqual(trendsOf(halves.trading)['Trading gains'], [24_000, 7_000, 0]);

  // WHAT A LINE IS ASKED BY: its own row, its books’ codes as they are saved, over the days that were read — no other row by anything.
  const asksOf = (report: Report) => linesIn(report).flatMap(({ name, ask, places }) => {
    if (ask === null) return [];
    assert.deepEqual([ask.span, ask.row.actual.cents], [SPAN, places[1].cents], name);
    return [[name, ...ask.row.books.map(({ book, code: saved }) => `${book} ${saved}`)]];
  });
  assert.deepEqual(asksOf(halves.personal), [['Shop draws', 'book-fern 4700'], ['Wages', 'book-fern 4010'], ['Rent', 'book-fern 6010'], ['Groceries', 'book-fern 6110'], ['Train fares', 'book-fern 7010'], ['Inns', 'book-fern 9010']]); // the phone is planned, and the books hold no line of it
  assert.deepEqual(asksOf(halves.trading), [['Trading gains', 'book-larch T-4100'], ['Trading losses', 'book-larch 5100'], ['Commissions', 'book-larch 5200'], ['Price feeds · Personal', 'book-fern 5300']]);
  assert.deepEqual(asksOf(company), [['Pots', 'book-clay 4150'], ['Classes', 'book-clay 4310'], ['Clay and glaze', 'book-clay 5010'], ['Shop rent', 'book-clay 6010']]);

  // TWO TRADING BOOKS: each account says whose it is.
  const two = yourIncomesOf(yoursOf(readsOver(BAR, [CLAY, FERN, HAZEL, LARCH], PLAN_NO_TRADES)));
  assert.deepEqual(linesIn(two.trading).map(({ name, places }) => [name, places[1].text]), [
    ['Trading income', '$360.00'], ['Trading gains · Hazel desk', '$50.00'], ['Trading gains · Larch desk', '$310.00'], ['Total trading income', '$360.00'],
    ['Losses & fees', '$161.00'], ['Commissions · Hazel desk', '$4.00'], ['Trading losses · Larch desk', '$120.00'], ['Commissions · Larch desk', '$12.00'], ['Price feeds · Personal', '$25.00'], ['Total losses & fees', '$161.00'],
    ['Net trading P&L', '$199.00'],
  ]);
  assert.deepEqual(textOf(two.personal), PERSONAL_INCOME);

  // A COMPANY WITH NOTHING IN IT: its totals and its last row, each nothing in cents where it was read, and no plan.
  const wool = companyIncomeOf(companyOf(readsOver(BAR, [CLAY, FERN, LARCH, WOOL], PLAN.filter(({ book }) => book !== BOOK_WORDS.sole_prop)), WOOL));
  assert.deepEqual(textOf(wool), [INCOME_HEADS, ...['total Total revenue', 'total Total expenses', 'final Net profit'].map((name) => `${name}: $0.00, $0.00, $0.00, — | —, $0.00, —`), 'Positive variance is favorable.']);

  // THE TIES, and a statement with no last row.
  assert.throws(() => yourIncomesOf(withBottom(yoursOf(reads), 'net income', 182_301)), refusedBy('not-tied', 'Net savings of $1,670.00 and Net trading P&L of $153.00 do not add to Your net income, which reads $1,823.01'));
  assert.throws(() => companyIncomeOf(withBottom(companyOf(reads, CLAY), 'llc profit', 154_999)), refusedBy('not-tied', 'Net profit of $1,550.00 is not LLC profit, which reads $1,549.99'));
  assert.throws(() => yourIncomesOf(withBottom(yoursOf(reads), 'net income', null)), refusedBy('no-row', 'the income statement holds no net income'));
  assert.throws(() => companyIncomeOf(withBottom(companyOf(reads, CLAY), 'llc profit', null)), refusedBy('no-row', 'the income statement holds no llc profit'));
});

// ── D5 · THE BALANCE SHEETS ──────────────────────────────────────────────────

const PERSONAL_SHEET = [
  'Feb, Mar, Apr, May | Feb 1 plan, Today main, Change apart',
  'group Assets: $21,690.00, $20,235.00, $20,683.00, — | $18,000.00, $20,683.00, +$2,683.00',
  '  Fern checking: $6,600.00, $5,345.00, $4,755.00, — | $4,000.00, $4,755.00, +$755.00',
  '  Fern savings: $10,000.00, $10,500.00, $10,000.00, — | $10,000.00, $10,000.00, $0.00',
  '  Clay shop: $3,350.00, $2,700.00, $3,250.00, — | $2,500.00, $3,250.00, +$750.00',
  '  Larch desk: $1,740.00, $1,690.00, $2,678.00, — | $1,500.00, $2,678.00, +$1,178.00',
  'total Total assets: $21,690.00, $20,235.00, $20,683.00, — | $18,000.00, $20,683.00, +$2,683.00',
  'group Liabilities: $3,300.00, $2,750.00, $3,110.00, — | $3,000.00, $3,110.00, +$110.00',
  '  Fern card: $300.00, $0.00, $360.00, — | $0.00, $360.00, +$360.00',
  '  Van loan: $3,000.00, $2,750.00, $2,750.00, — | $3,000.00, $2,750.00, -$250.00',
  'group Net worth: $18,390.00, $17,485.00, $17,573.00, — | $15,000.00, $17,573.00, +$2,573.00',
  '  Opening · Feb 1, 2041: $15,000.00, $15,000.00, $15,000.00, — | $15,000.00, $15,000.00, $0.00',
  '  Change since then: $3,390.00, $2,485.00, $2,573.00, — | $0.00, $2,573.00, +$2,573.00',
  'total Total net worth: $18,390.00, $17,485.00, $17,573.00, — | $15,000.00, $17,573.00, +$2,573.00',
  'final Liabilities & net worth: $21,690.00, $20,235.00, $20,683.00, — | $18,000.00, $20,683.00, +$2,683.00',
  'Closing balances as of Apr 18, 2041.',
];
const TRADING_SHEET = [
  'Feb, Mar, Apr, May | Feb 1 plan, Today main, Change apart',
  'group Assets: $1,740.00, $1,800.00, $2,788.00, — | $1,500.00, $2,788.00, +$1,288.00',
  '  Larch cash: $1,140.00, $1,200.00, $2,188.00, — | $1,500.00, $2,188.00, +$688.00',
  '  Shares: $600.00, $600.00, $600.00, — | $0.00, $600.00, +$600.00',
  'total Total assets: $1,740.00, $1,800.00, $2,788.00, — | $1,500.00, $2,788.00, +$1,288.00',
  'group Liabilities: $0.00, $110.00, $110.00, — | $0.00, $110.00, +$110.00',
  '  Options sold: $0.00, $110.00, $110.00, — | $0.00, $110.00, +$110.00',
  'group Equity: $1,740.00, $1,690.00, $2,678.00, — | $1,500.00, $2,678.00, +$1,178.00',
  '  Opening · Feb 1, 2041: $1,500.00, $1,500.00, $1,500.00, — | $1,500.00, $1,500.00, $0.00',
  '  Change since then: $240.00, $190.00, $1,178.00, — | $0.00, $1,178.00, +$1,178.00',
  'total Total equity: $1,740.00, $1,690.00, $2,678.00, — | $1,500.00, $2,678.00, +$1,178.00',
  'final Liabilities & equity: $1,740.00, $1,800.00, $2,788.00, — | $1,500.00, $2,788.00, +$1,288.00',
  'Closing balances as of Apr 18, 2041.',
];

test('D5 THE BALANCE SHEETS — Personal’s and Trading’s, whole, by month and over the two days alone, the same figures: what is owned, what is owed, and what is left, opened into the first day’s and how far it has moved since; the cards are the ones there were, a Trading book one line on yours, and the Trading card beside them, every Trading book’s own accounts by code; a group with no account at nothing in cents; dates wholly ahead one column, and no opening; what is owed and what is left held to what is owned in every column, the first and a month as the last; and a card of other columns than the dates’, or with a row that has no figure, refused', () => {
  const reads = readsOver(BAR);
  const columns = columnsOf(reads);
  const cards = monthCardsOf(reads);
  assert.deepEqual([cards.cards.map(({ key }) => key), cards.trading.key], [[CLAY.id, PERSONAL_CARD_KEY], TRADING_CARD_KEY], 'a company’s and yours, and no third');
  const [, mine] = cards.cards;
  assert.deepEqual(textOf(balanceReportOf('personal', mine, reads.days, columns)), PERSONAL_SHEET);
  assert.deepEqual(textOf(balanceReportOf('trading', cards.trading, reads.days, columns)), TRADING_SHEET);
  assert.deepEqual(trendsOf(balanceReportOf('personal', mine, reads.days, columns))['Net worth'], [1_839_000, 1_748_500, 1_757_300], 'the months that were read');
  // THE TWO DAYS ALONE.
  const two = dayCardsOf(reads);
  assert.deepEqual([two.cards.map(({ key }) => key), two.trading.key], [[CLAY.id, PERSONAL_CARD_KEY], TRADING_CARD_KEY]);
  assert.deepEqual(textOf(balanceReportOf('personal', two.cards[1], reads.days, null)), asAWhole(PERSONAL_SHEET));
  assert.deepEqual(textOf(balanceReportOf('trading', two.trading, reads.days, null)), asAWhole(TRADING_SHEET));
  assert.ok(linesIn(balanceReportOf('trading', two.trading, reads.days, null)).every(({ trend, ask }) => trend.length === 0 && ask === null), 'no month, and no line that is asked for');
  // EVERY TRADING BOOK'S in the one card, by code whatever their books' order, and what both are worth.
  const both = readsOver(BAR, [CLAY, FERN, LARCH, HAZEL]);
  const pair = balanceReportOf('trading', monthCardsOf(both).trading, both.days, columns);
  assert.deepEqual(linesIn(pair).slice(0, 4).map(({ name, places }) => [name, places[1].text]), [['Assets', '$3,034.00'], [`Hazel cash · ${HAZEL.name}`, '$246.00'], [`Larch cash · ${LARCH.name}`, '$2,188.00'], [`Shares · ${LARCH.name}`, '$600.00']]); // DASH-09 (2027-01-02): re-pointed — with two Trading books each line says whose it is, after its own name; its own name alone until then, so that two books' lines of one name read as one
  assert.equal(lineBy(pair, 'Total equity').places[1].text, '$2,924.00');

  // A GROUP WITH NO ACCOUNT, over one month whose last day is behind today.
  const february = readsOver(ONE_MONTH);
  assert.deepEqual(textOf(balanceReportOf('business', dayCardsOf(february).cards[0], february.days, null)), [
    ' | Feb 1 plan, Feb 28 main, Change apart',
    'group Assets:  | $2,500.00, $3,350.00, +$850.00',
    '  Clay checking:  | $2,500.00, $3,350.00, +$850.00',
    'total Total assets:  | $2,500.00, $3,350.00, +$850.00',
    'group Liabilities:  | $0.00, $0.00, $0.00',
    'group Equity:  | $2,500.00, $3,350.00, +$850.00',
    '  Opening · Feb 1, 2041:  | $2,500.00, $2,500.00, $0.00',
    '  Change since then:  | $0.00, $850.00, +$850.00',
    'total Total equity:  | $2,500.00, $3,350.00, +$850.00',
    'final Liabilities & equity:  | $2,500.00, $3,350.00, +$850.00',
    'Closing balances as of Feb 28, 2041.',
  ]);
  // DATES WHOLLY AHEAD: today’s figures alone.
  const ahead = readsOver(AHEAD);
  assert.deepEqual(textOf(balanceReportOf('personal', dayCardsOf(ahead).cards[1], ahead.days, null)), [
    ' | Today main',
    'group Assets:  | $20,683.00', '  Fern checking:  | $4,755.00', '  Fern savings:  | $10,000.00', '  Clay shop:  | $3,250.00', '  Larch desk:  | $2,678.00',
    'total Total assets:  | $20,683.00',
    'group Liabilities:  | $3,110.00', '  Fern card:  | $360.00', '  Van loan:  | $2,750.00',
    'total Total net worth:  | $17,573.00',
    'final Liabilities & net worth:  | $20,683.00',
    'Closing balances as of Apr 18, 2041.',
  ]);

  // THE TIE, in each column by itself: a cent more at the start alone, in March alone, at the end alone.
  const amount = (cents: number) => ({ cents, text: functionalMoneyWords(cents) });
  const bottom = (change: Partial<BalanceSheetMonthCard['bottom']>): BalanceSheetMonthCard => ({ ...mine, bottom: { ...mine.bottom, ...change } });
  const drawn = (card: BalanceSheetMonthCard) => () => balanceReportOf('personal', card, reads.days, columns);
  assert.throws(drawn(bottom({ start: amount(1_500_001), change: amount(257_299) })), refusedBy('not-tied', 'under Feb 1, Liabilities of $3,000.00 and Net worth of $15,000.01 do not add to Assets, which read $18,000.00'));
  assert.throws(drawn(bottom({ months: mine.bottom.months.map((month, i) => (i === 1 ? amount(1_748_501) : month)) })), refusedBy('not-tied', 'under Mar, Liabilities of $2,750.00 and Net worth of $17,485.01 do not add to Assets, which read $20,235.00'));
  assert.throws(drawn(bottom({ change: amount(257_301) })), refusedBy('not-tied', 'under Today, Liabilities of $3,110.00 and Net worth of $17,573.01 do not add to Assets, which read $20,683.00'));
  assert.throws(() => balanceReportOf('personal', mine, reads.days, monthColumnsOf(ONE_MONTH)), refusedBy('no-row', 'the balance sheet holds 6 columns, and these dates 3'));
  assert.throws(drawn(bottom({ start: { cents: null, text: '—' } })), refusedBy('no-figure', 'the start of Net worth has no figure'));
});

// ── D6 · THE CASH FLOW AS A STATEMENT ────────────────────────────────────────

const PERSONAL_CASH = [
  'Feb, Mar, Apr, May | Total main',
  'total Opening cash: $4,000.00, $6,600.00, $5,345.00, — | $4,000.00',
  'group Operating activities: $1,800.00, -$505.00, -$90.00, — | $1,205.00',
  '  Income in: $3,200.00, $0.00, $0.00, — | $3,200.00',
  '  Costs out: -$1,400.00, -$205.00, -$90.00, — | -$1,695.00',
  '  Fern card: $0.00, -$300.00, $0.00, — | -$300.00',
  'group Investing activities: $0.00, -$500.00, -$500.00, — | -$1,000.00',
  '  Fern savings: $0.00, -$500.00, $500.00, — | $0.00',
  '  Larch cash · Larch desk: $0.00, $0.00, -$1,000.00, — | -$1,000.00',
  'group Financing activities: $800.00, -$250.00, $0.00, — | $550.00',
  '  Van loan: $0.00, -$250.00, $0.00, — | -$250.00',
  '  Shop draws: $800.00, $0.00, $0.00, — | $800.00',
  'total Net change in cash: $2,600.00, -$1,255.00, -$590.00, — | $755.00',
  'final Closing cash: $6,600.00, $5,345.00, $4,755.00, — | $4,755.00',
  'Cash is what your linked bank accounts hold.',
];

test('D6 THE CASH FLOW AS A STATEMENT — by month and as a whole: the opening cash, the three activities with their lines, what they come to, and the closing cash; over the dates the first month’s opening and the last one’s closing; an activity nothing moved by drawn at nothing in cents, and opening into nothing; entries that do not balance a row of their own, counted in the change; the opening and the change held to the closing, in a month and over the dates, or refused; a month read that the columns do not hold, and a sum past whole cents, refused; words alone as they are; Trading’s own note; and a row’s small line: its room, its points, one figure all along, and none under two months', () => {
  const reads = readsOver(BAR);
  const columns = columnsOf(reads);
  const fern = workedOf(reads, PERSONAL_FLOW_KEY);
  assert.deepEqual(textOf(cashReportOf('personal', fern, columns)), PERSONAL_CASH);
  const whole = cashReportOf('personal', fern, null);
  assert.deepEqual(textOf(whole), asAWhole(PERSONAL_CASH));
  assert.deepEqual([trendsOf(whole)['Fern savings'], trendsOf(whole)['Closing cash']], [[0, -50_000, 50_000], [660_000, 534_500, 475_500]], 'as a whole, a row still holds its months');
  // AN ACTIVITY NOTHING MOVED BY: the shop’s February, before the kiln.
  const february = rowsOf(cashReportOf('business', workedOf(readsOver(ONE_MONTH), CLAY.id), null)).rows;
  assert.deepEqual(february.map(({ name, places, lines }) => [name, places[0].text, lines.length]), [['Opening cash', '$2,500.00', 0], ['Operating activities', '$1,650.00', 2], ['Investing activities', '$0.00', 0], ['Financing activities', '-$800.00', 1], ['Net change in cash', '$850.00', 0], ['Closing cash', '$3,350.00', 0]]);
  // ENTRIES THAT DO NOT BALANCE, after the activities and counted in the change.
  const odd = textOf(cashReportOf('business', workedOf(withFlow(reads, CLAY.id, moreCash('2041-03', 1_000)), CLAY.id), columns));
  assert.deepEqual(odd.slice(-4), [
    'group Entries that do not balance: $0.00, $10.00, $0.00, — | $10.00',
    'total Net change in cash: $850.00, -$340.00, $550.00, — | $1,060.00',
    'final Closing cash: $3,350.00, $3,010.00, $3,560.00, — | $3,560.00',
    'Cash is what your linked bank accounts hold.',
  ]);
  assert.equal(rowsOf(cashReportOf('trading', cashOf(reads, TRADING_FLOW_KEY), null)).note, 'Cash is your Trading Cash account, where each closed trade is posted.');
  assert.deepEqual(cashReportOf('business', { nothing: 'made-up words' }, columns), { nothing: 'made-up words' });

  // THE TIE, in one month and over the dates; and a month with no column.
  assert.throws(() => cashReportOf('personal', { ...fern, closes: [660_000, 534_501, 475_500] }, columns), refusedBy('not-tied', 'in 2041-03, Opening cash of $6,600.00 and Net change in cash of -$1,255.00 do not come to Closing cash, which reads $5,345.01'));
  const [first, ...others] = fern.lines.operating;
  assert.throws(() => cashReportOf('personal', { ...fern, lines: { ...fern.lines, operating: [{ ...first, total: first.total + 1 }, ...others] } }, null), refusedBy('not-tied', 'over these dates, Opening cash of $4,000.00 and Net change in cash of $755.01 do not come to Closing cash, which reads $4,755.00'));
  assert.throws(() => cashReportOf('personal', fern, monthColumnsOf({ from: '2041-02-01', to: '2041-03-31' })), refusedBy('no-row', 'the cash flow was read over 2041-04, a month the dates hold no column for'));
  assert.throws(() => cashReportOf('personal', { ...fern, lines: { ...fern.lines, operating: [first, { ...first, total: Number.MAX_SAFE_INTEGER }] } }, null), (error: unknown) => error instanceof HomeReportError && error.code === 'not-cents');

  // THE SMALL LINE, in a room 82 by 24, 2 in from each edge, the largest figure at the top.
  const through = (...points: readonly (readonly [number, number])[]) => linePathOf(points.map(([x, y]) => ({ x, y })));
  assert.equal(trendPathOf([0, 100, 50]), through([2, 22], [41, 2], [80, 12]));
  assert.equal(trendPathOf([-300, -100]), through([2, 22], [80, 2]), 'below nothing as above it');
  assert.equal(trendPathOf([700, 700, 700]), through([2, 12], [41, 12], [80, 12]), 'one figure all along, in the middle');
  assert.deepEqual([trendPathOf([700]), trendPathOf([])], [null, null]);
});

// ── D7 · WHAT WAITS FOR WHAT ─────────────────────────────────────────────────

/** What a statement's state comes to, in a word: its rows; the words in their place; that it is being read; or why it was not. */
const standingOf = (state: CardState<Report>): string => (state.kind === 'reading' ? 'reading' : state.kind === 'failed' ? state.words.join(' / ') : state.value.nothing === null ? 'rows' : state.value.nothing);
/** The card's books: each its key, its word, and how its three statements stand, in their order. */
const standingsOf = (books: readonly ReportBookState[]): readonly (readonly string[])[] => books.map(({ key, word, statements: three }) => [key, word, ...REPORT_STATEMENTS.map((one) => standingOf(three[one.key]))]);
/** One statement of one book that holds rows. */
const reportIn = (books: readonly ReportBookState[], book: string, statement: ReportStatement): Report => {
  const state = books.filter(({ key }) => key === book).map(({ statements: three }) => three[statement])[0];
  return state !== undefined && state.kind === 'ok' ? state.value : assert.fail(`${book} ${statement}: ${JSON.stringify(state)}`);
};
/** A book's three statements that all hold rows. */
const ROWS = ['rows', 'rows', 'rows'];
/** The plan with no row of the Business books'. */
const PLAN_NO_SHOP = PLAN.filter(({ book }) => book !== BOOK_WORDS.sole_prop);

test('D7 WHAT WAITS FOR WHAT — each statement of each book waits for the reads it is made from and for no other, a read that is missing and one that failed in turn, and what stands beside it; a leaf’s refusal said in the one statement it stops, in the words every failure of the books is said in; any other error thrown; no Business book: its button, and that there is none three times; no Trading book the same, save an income statement with the trading costs the Personal book paid; two Business books by their names, the first under the one key', () => {
  const reads = readsOver(BAR);
  const standings = (other: Partial<ReportReads>) => standingsOf(reportBooksOf(handedOf(reads, other)));
  const card = (personal: readonly string[], business: readonly string[], trading: readonly string[]) => [['personal', 'Personal', ...personal], ['business', 'Business', ...business], ['trading', 'Trading', ...trading]];
  assert.deepEqual(standings({}), card(ROWS, ROWS, ROWS));
  // EACH READ IN TURN: still out, and failed.
  const shop = (income: CardState<ProfitAndLoss>): Partial<ReportReads> => ({ companies: [{ book: CLAY, income }] });
  const [words, both] = ['made-up: it would not come', failedBy('made-up: one', 'made-up: two')];
  const turns: readonly (readonly [Partial<ReportReads>, Partial<ReportReads>, string, (said: string) => readonly (readonly string[])[]])[] = [
    [shop(READING), shop(both), 'made-up: one / made-up: two', (said) => card(ROWS, [said, 'rows', 'rows'], ROWS)],
    [{ yours: READING }, { yours: both }, 'made-up: one / made-up: two', (said) => card([said, 'rows', 'rows'], ROWS, [said, 'rows', 'rows'])],
    [{ cards: null }, { cards: lost(words) }, words, (said) => card(['rows', said, 'rows'], ['rows', said, 'rows'], ['rows', said, 'rows'])],
    [{ span: null }, { span: lost(words) }, words, (said) => card(['rows', 'rows', said], ['rows', 'rows', said], ['rows', 'rows', said])],
  ];
  for (const [out, failed, said, stand] of turns) assert.deepEqual([standings(out), standings(failed)], [stand('reading'), stand(said)]);

  // A LEAF'S REFUSAL, each leaf's: in the statement it stops.
  const refused = statementCard.statementFailedWords;
  const headless = refused('FINANCIAL STATEMENTS: the income statement holds no net income');
  assert.deepEqual(standings({ yours: stands(withBottom(yoursOf(reads), 'net income', null)) }), card([headless, 'rows', 'rows'], ROWS, [headless, 'rows', 'rows']));
  const late = withFlow(reads, CLAY.id, (flow) => ({ ...flow, months: [...flow.months, LATE_MONTH] }));
  assert.deepEqual(standings({ span: fine(late.span) }), card(ROWS, ['rows', 'rows', refused('STATEMENTS: Clay shop\'s cash flow: 2041-06 is a month outside the 2041-02-01 to 2041-04-18 your books were read over')], ROWS));
  const cards = monthCardsOf(reads);
  const throwing = (error: Error): Partial<ReportReads> => ({ cards: fine({ ...cards, get trading(): never { throw error; } }) });
  assert.deepEqual(standings(throwing(new BalanceSheetCardError('no-book', 'made-up'))), card(ROWS, ROWS, ['rows', refused('BALANCE SHEETS: made-up'), 'rows']));
  assert.deepEqual(standings({ cards: fine({ ...cards, cards: cards.cards.slice(1) }) }), card(ROWS, ['rows', refused('FINANCIAL STATEMENTS: the balance sheets hold no card for "book-clay"'), 'rows'], ROWS));
  // ANY OTHER ERROR is the code's own.
  assert.throws(() => standings(throwing(new TypeError('made-up'))), TypeError);

  // NO BUSINESS BOOK, and none of its figures under it; NO TRADING BOOK, its costs on the Personal book and then none; TWO BUSINESS BOOKS.
  const [noShop, noDesk] = [Array<string>(3).fill('No business book yet'), 'No trading book yet'];
  assert.deepEqual(standingsOf(reportBooksOf(handedOf(readsOver(BAR, [FERN, LARCH], PLAN_NO_SHOP)))), card(ROWS, noShop, ROWS));
  const costs = reportBooksOf(handedOf(readsOver({ from: '2041-02-01', to: '2041-03-31' }, [CLAY, FERN], PLAN_NO_TRADES)));
  assert.deepEqual(standingsOf(costs), card(ROWS, ROWS, ['rows', noDesk, noDesk]));
  assert.deepEqual(textOf(reportIn(costs, 'trading', 'income')), [
    'Feb, Mar | Budget plan, Actual main, Variance apart',
    'total Total trading income: $0.00, $0.00 | —, $0.00, —',
    'group Losses & fees: $0.00, $25.00 | —, $25.00, —',
    '  Price feeds · Personal: —, $25.00 | —, $25.00, —',
    'total Total losses & fees: $0.00, $25.00 | —, $25.00, —',
    'final Net trading P&L: $0.00, -$25.00 | —, -$25.00, —',
    'Positive variance is favorable.',
  ]);
  assert.deepEqual(standingsOf(reportBooksOf(handedOf(readsOver(ONE_MONTH, [CLAY, FERN], PLAN_NO_TRADES), {}, false))), card(ROWS, ROWS, [noDesk, noDesk, noDesk]));
  assert.deepEqual(standingsOf(reportBooksOf(handedOf(readsOver(BAR, [CLAY, FERN, LARCH, WOOL], PLAN_NO_SHOP)))), [
    ['personal', 'Personal', ...ROWS], ['business', 'Clay shop', ...ROWS], ['book-wool', 'Wool shop', 'rows', 'rows', 'No bank account is tied to this book'], ['trading', 'Trading', ...ROWS],
  ]);
});

// ── D8 · DRAWN ───────────────────────────────────────────────────────────────

/** DASH-08 (2027-01-01): the dates the card is handed with its books — the two picked, the day the books are read through, and the months they touch, when the page is asked for them. */
const datesOver = ({ bar, days }: Reads, byMonth: boolean): ReportDates => ({ ...bar, through: days.second.through, months: byMonth ? monthColumnsOf(bar).map(({ month }) => month) : [] });
/** What the card is handed over some reads: its books, and whether the dates are drawn by month too. DASH-08 (2027-01-01): re-pointed — and the dates. */
const booksOver = (reads: Reads, byMonth = true): CardState<ReportBooks> => stands({ books: reportBooksOf(handedOf(reads, {}, byMonth)), byMonth, dates: datesOver(reads, byMonth) });
/** Some markup with each picture of the set as its name in braces, and a row's small line as the word for it. */
const bare = (html: string): string => html.replace(/<svg [^>]*class="lucide lucide-([a-z0-9-]+)[^"]*"[^>]*>.*?<\/svg>/g, '{$1}').replace(/<svg viewBox="0 0 82 24" aria-hidden="true"><path d="M[^"]+" fill="none" stroke="currentColor" stroke-width="1.6"><\/path><\/svg>/g, '{line}');
const drawnCard = (state: CardState<ReportBooks>): string => bare(renderToStaticMarkup(createElement(HomeReport, { state })));
const escape = (words: string): string => words.replace(/&/g, '&amp;');
/** The markup the card has to be on its first statement: how it stands, its books' words, whether a view is offered, and what stands under them. DASH-08 (2027-01-01): re-pointed — and after it the Export panel, shut and empty. */
const firstCard = (kind: string, words: readonly string[], offered: boolean, inside: string): string => [
  `<section aria-label="Financial statements" class="fr-block fr-report" data-report="income" data-report-book="personal" data-report-view="summary" data-report-state="${kind}" tabindex="-1">`, // DASH-09 (2027-01-02): re-pointed — the card can take the focus, which a pressed number of a book's page gives it; it could not until then
  '<div class="fr-report__head"><h2 class="fr-graph__title">Financial statements</h2><div class="fr-switch" role="group" aria-label="Book">',
  ...words.map((word, i) => `<button type="button" aria-pressed="${i === 0}">${word}</button>`),
  `</div><a aria-label="${homeReport.FULL_STATEMENTS_WORDS}" title="${homeReport.FULL_STATEMENTS_WORDS}" class="fr-report__open" data-home-page-link="statements" href="${dashboardPages.homePagePath('statements')}">{maximize2}</a></div><div class="fr-report__tools"><div class="fr-tabs" role="group" aria-label="Statement">`, // DASH-09 (2027-01-02): re-pointed — the head ends with the link to the page of the full statements; with the books' switch until then
  '<button type="button" aria-pressed="true">Income statement</button><button type="button" aria-pressed="false">Balance sheet</button><button type="button" aria-pressed="false">Cash flow</button></div>',
  offered ? '<label class="fr-drop fr-drop--bare">{rows3}<span>Summary</span>{chevron-down}<select aria-label="View"><option value="summary" selected="">Summary</option><option value="months">By month</option></select></label>' : '',
  '</div>',
  inside,
  '<dialog aria-label="Account activity" class="fr-dialog fr-dialog--side" data-frame-dialog="line"></dialog></section>', // the panel: shut, and nothing in it
  '<dialog aria-label="Export report" class="fr-dialog" data-frame-dialog="export"></dialog>',
].join('');
/** A row of an income statement drawn shut: its class, its name, its small line when the table holds any, its three figures, and the way the last one leans. */
const shutRow = (kind: 'group' | 'total' | 'final', name: string, line: string | null, plan: string, main: string, apart: string, lean: 'up' | 'down' | null): string => [
  `<tr class="fr-ledger__${kind}" data-report-row="${escape(name)}"><th scope="row">${kind === 'group' ? `<button type="button" aria-expanded="false">{chevron-right}${escape(name)}</button>` : escape(name)}</th>`,
  line === null ? '' : `<td class="fr-ledger__trend">${line}</td>`,
  `<td class="fr-ledger__plan">${plan}</td><td class="fr-ledger__main">${main}${apart === '—' ? '' : `<small>${apart}</small>`}</td><td class="fr-ledger__apart${lean === null ? '' : ` fr-${lean}`}">${apart}</td></tr>`,
].join('');
/** The table of an income statement as a whole, and what stands under it. */
const incomeTable = (trends: boolean, ...rows: readonly string[]): string => [
  '<div class="fr-report__scroll"><table class="fr-ledger"><thead><tr><th scope="col">Account</th>',
  trends ? '<th scope="col" class="fr-ledger__trend">Trend</th>' : '',
  '<th scope="col" class="fr-ledger__plan">Budget</th><th scope="col" class="fr-ledger__main">Actual</th><th scope="col" class="fr-ledger__apart">Variance</th></tr></thead><tbody>',
  ...rows,
  `</tbody></table></div><div class="fr-report__note"><p>Positive variance is favorable. Totals are in ${FUNCTIONAL_CURRENCY}.</p><button type="button">Expand all</button></div>`,
].join('');

test('D8 DRAWN — the card whole on its first statement: its name, its books and its statements, each button saying whether it is pressed, the view over its two; a real table, a group shut with a button to open it, every cell by its class, the variance again under the actual, for a narrow page, only where there is one, and a small line in each row; its note, its currency and the button for every group; the panel shut and empty, no entry asked for (DASH-08, 2027-01-01: and after the card the Export panel, as shut and as empty); words alone, being read, and not read in every word, in the table’s place; dates inside one month with no view and no small line, and one month read of several with no head over none', () => {
  const words = ['Personal', 'Business', 'Trading'];
  const html = drawnCard(booksOver(readsOver(BAR)));
  assert.equal(html, firstCard('ok', words, true, incomeTable(true,
    shutRow('group', 'From Clay shop', '{line}', '—', '$800.00', '—', null),
    shutRow('group', 'Income', '{line}', '$3,000.00', '$3,200.00', '+$200.00', 'up'),
    shutRow('total', 'Total income', '{line}', '$3,000.00', '$4,000.00', '+$200.00', 'up'),
    shutRow('group', 'Life · Homebase', '{line}', '$1,860.00', '$1,820.00', '+$40.00', 'up'),
    shutRow('group', 'Life · Travel', '{line}', '$100.00', '$510.00', '-$50.00', 'down'),
    shutRow('total', 'Total expenses', '{line}', '$1,960.00', '$2,330.00', '-$10.00', 'down'),
    shutRow('final', 'Net savings', '{line}', '$1,040.00', '$1,670.00', '+$190.00', 'up'),
  )));
  const lines = [...renderToStaticMarkup(createElement(HomeReport, { state: booksOver(readsOver(BAR)) })).matchAll(/<path d="([^"]+)" fill="none" stroke="currentColor" stroke-width="1.6">/g)].map(([, path]) => path);
  assert.deepEqual([lines.length, lines[1], lines[4]], [7, trendPathOf([320_000, 0, 0]), trendPathOf([0, 18_000, 33_000])], 'a row’s own months, those that were read');

  // IN THE TABLE'S PLACE: words alone; being read; not read, and every reason of it.
  const alone: ReportBooks = { books: [{ key: 'personal', word: 'Personal', statements: { income: stands({ nothing: 'made-up words' }), balance: READING, cash: READING } }], byMonth: false, dates: datesOver(readsOver(ONE_MONTH), false) }; // DASH-08 (2027-01-01): re-pointed — and its dates
  assert.equal(drawnCard(stands(alone)), firstCard('ok', ['Personal'], false, '<p class="fr-none">made-up words</p>'));
  assert.equal(drawnCard(READING), firstCard('reading', words, true, '<p class="fr-none">reading the ledger…</p>'));
  assert.equal(drawnCard(failedBy('made-up: one', 'made-up: two')), firstCard('failed', words, false, '<p class="fr-none fr-down" role="alert">made-up: one</p><p class="fr-none fr-down" role="alert">made-up: two</p>'));

  // DATES INSIDE ONE MONTH: no view to pick, and no small line, nor a head for one.
  assert.equal(drawnCard(booksOver(readsOver(ONE_MONTH), false)), firstCard('ok', words, false, incomeTable(false,
    shutRow('group', 'From Clay shop', null, '—', '$800.00', '—', null),
    shutRow('group', 'Income', null, '$3,000.00', '$3,200.00', '+$200.00', 'up'),
    shutRow('total', 'Total income', null, '$3,000.00', '$4,000.00', '+$200.00', 'up'),
    shutRow('group', 'Life · Homebase', null, '$1,800.00', '$1,700.00', '+$100.00', 'up'),
    shutRow('total', 'Total expenses', null, '$1,800.00', '$1,700.00', '+$100.00', 'up'),
    shutRow('final', 'Net savings', null, '$1,200.00', '$2,300.00', '+$300.00', 'up'),
  )));
  // ONE MONTH READ OF SEVERAL: a view to pick, and still no small line — one month is no line.
  const oneRead = drawnCard(booksOver(readsOver({ from: '2041-04-01', to: '2041-06-30' })));
  assert.equal(oneRead, firstCard('ok', words, true, incomeTable(false,
    shutRow('total', 'Total income', null, '—', '$0.00', '—', null),
    shutRow('group', 'Life · Homebase', null, '—', '$120.00', '—', null),
    shutRow('group', 'Life · Travel', null, '—', '$330.00', '—', null),
    shutRow('total', 'Total expenses', null, '—', '$450.00', '—', null),
    shutRow('final', 'Net savings', null, '—', '-$450.00', '—', null),
  )));
});

// ── THE STAGE: the card's own code, run as a browser runs it, as far as these need ──

type Kid = Drawn | string;
/** An element of a drawn page: its tag, what it carries and what stands in it — and what a browser lets a page's code ask of it. */
class Drawn {
  props: Props = {};
  kids: readonly Kid[] = [];
  /** A dialog's own: whether it is shown. */
  open = false;
  constructor(readonly tag: string) {}
  /** Every element inside, in the page's order. */
  get inside(): readonly Drawn[] { return this.kids.flatMap((kid) => (typeof kid === 'string' ? [] : [kid, ...kid.inside])); }
  /** Its words, those of what stands in it among them — and its own alone. */
  get words(): string { return this.kids.map((kid) => (typeof kid === 'string' ? kid : kid.words)).join(''); }
  get own(): string { return this.kids.filter((kid) => typeof kid === 'string').join(''); }
  /** By one attribute, one class or a tag: [data-report-row], .fr-entry, dialog. */
  all(selector: string): readonly Drawn[] {
    return this.inside.filter((one) => (selector.startsWith('[') ? one.props[selector.slice(1, -1)] !== undefined : selector.startsWith('.') ? String(one.props.className).split(' ').includes(selector.slice(1)) : one.tag === selector));
  }
  querySelector(selector: string): Drawn | null { const [first] = this.all(selector); return first === undefined ? null : first; }
  showModal(): void { this.open = true; }
  close(): void { this.open = false; }
}
/** Each picture a file draws, an element of its own name. */
const pictures = (...names: string[]): Props => Object.fromEntries(names.map((name) => [name, name]));

interface Slot { readonly cells: unknown[]; readonly setters: ((next: unknown) => void)[]; readonly effects: { deps: readonly unknown[]; cleanup: unknown }[] }
/**
 * A page, stood in (dash06.test.ts's way): React's states, refs and effects held for each component by where it stands, and lost when it
 * leaves; a draw's effects run after it; a state that was set draws again. What is asked of the network is the test's to answer.
 */
function stage() {
  const slots = new Map<string, Slot>();
  const nodes = new Map<string, Drawn>();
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
  const leave = (effect: Slot['effects'][number] | undefined): void => { if (effect !== undefined && typeof effect.cleanup === 'function') effect.cleanup(); };
  const useEffect = (run: () => unknown, deps: readonly unknown[]): void => {
    const here = own();
    const { effects } = here.slot;
    const at = here.effect;
    here.effect += 1;
    const held = effects[at];
    if (held !== undefined && held.deps.length === deps.length && held.deps.every((dep, i) => Object.is(dep, deps[i]))) return;
    here.due.push(() => { leave(held); effects[at] = { deps, cleanup: run() }; });
  };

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
  const all = (selector: string): readonly Drawn[] => page.all(selector);
  return {
    /** A file's own code over this page's React, and what else it is handed. */
    load: (file: string, modules: Props): Props => load(file, { react: { Fragment: React.Fragment, useState, useRef, useEffect }, ...modules }),
    show: (what: React.ReactNode): void => { shown = what; draw(); },
    draw, all,
    one: (selector: string): Drawn => { const found = all(selector); assert.equal(found.length, 1, `one ${selector} on the page`); return found[0]; },
    /** Something that happened to an element, told to it as React tells it, and the page drawn again. */
    tell: (at: Drawn, name: string, event: Props = {}): void => { (at.props[name] as (event: unknown) => void)({ target: at, currentTarget: at, ...event }); draw(); },
  };
}
/** Let every pending answer land. */
const settled = async (): Promise<void> => { for (let i = 0; i < 25; i += 1) await new Promise<void>((resolve) => { setImmediate(resolve); }); };

/** DASH-08 (2027-01-01): what the card draws by besides what it is handed — the amounts shown, a view held for as long as the stage stands, and no Export panel open. What a browser keeps, and the panel, are dash08.test.ts's. */
function picksStoodIn(): Props {
  let view: ReportView = 'summary';
  const turn = (next: ReportView): void => { view = next; };
  const still = (): void => {};
  return { useAmounts: () => ['shown', still], useReportView: () => [view, turn], useExportPanel: () => ['shut', still], useReportAsked: () => ['nothing', still] }; // DASH-09 (2027-01-02): re-pointed — and no number pressed: the card answers one of a book's page (dash09.test.ts presses them)
}
/** THE CARD ON A STAGE: its own code, and the panel's own among it; its leaves the real ones, and the reader of entries the test's. Then how these tests press it, and how they read it. */
function cardStage(readStatementEntries: (book: string, saved: string, from: string, through: string) => Promise<Read<StatementEntriesRead>>) {
  const set = stage();
  const Card = set.load(CARD, {
    'lucide-react': pictures('ChevronDown', 'ChevronRight', 'Download', 'Maximize2', 'Printer', 'Rows3', 'Search'), '@/components/home/HomePageLink': { default: 'home-page-link' }, '@/lib/home/dashboardPages': dashboardPages, // DASH-09 (2027-01-02): re-pointed — the picture of the link to the full statements, that link stood in, and the leaf of the Dashboard's pages
    '@/components/home/homePicks': picksStoodIn(), '@/lib/home/hiddenAmounts': hiddenAmounts, '@/lib/home/homeBanner': homeBanner, '@/lib/home/homeExport': homeExport, '@/lib/home/monthCards': monthCards, // DASH-08 (2027-01-01)
    '@/components/home/LineEntries': lineEntries,
    '@/components/home/statementReads': { readStatementEntries },
    '@/components/shell/FrameDialog': set.load(DIALOG, { 'lucide-react': pictures('X'), '@/lib/shellFrame': shellFrame }),
    '@/lib/home/balanceSheetCard': balanceSheetCard, '@/lib/home/cashActivities': cashActivities, '@/lib/home/homeReport': homeReport, '@/lib/home/homeStatements': homeStatements,
    '@/lib/home/statementCard': statementCard, '@/lib/operations/ledger': ledger, '@/lib/operations/work': operationsWork,
  }).default as React.ComponentType<{ readonly state: CardState<ReportBooks> }>;
  const { all, one, tell } = set;
  const press = (words: string): void => { const found = all('button').filter((button) => button.words === words); assert.equal(found.length, 1, `one button ${words}`); tell(found[0], 'onClick'); };
  /** The rows on the page: each its name — one that opens, after whether it is open — and its figures. */
  const rows = (): string[] => all('[data-report-row]').map((row) => {
    const [head, ...cells] = row.kids as readonly Drawn[];
    const expanded = head.all('[aria-expanded]').map(({ props }) => (props['aria-expanded'] === true ? 'open ' : 'shut '));
    return `${expanded.join('')}${head.words}: ${cells.filter(({ props }) => props.className !== 'fr-ledger__trend').map((cell) => cell.own).join(', ')}`;
  });
  return {
    ...set, press, rows,
    show: (state: CardState<ReportBooks>): void => set.show(createElement(Card, { state })),
    turnView: (view: string): void => tell(one('select'), 'onChange', { target: { value: view } }),
    names: (): string[] => rows().map((row) => row.slice(0, row.indexOf(': '))),
    heads: (): string[] => all('[scope]').filter(({ props }) => props.scope === 'col').map(({ words }) => words),
    /** What is picked: every button that says it is pressed, then the view's words — none when it is not offered. */
    picked: (): string[] => [...all('[aria-pressed]').filter(({ props }) => props['aria-pressed'] === true), ...all('.fr-drop').flatMap((drop) => drop.all('span'))].map(({ words }) => words),
    /** The words in the table's place. */
    said: (): string[] => all('.fr-none').map(({ words }) => words),
  };
}

// ── D9 · PRESSED ─────────────────────────────────────────────────────────────

test('D9 PRESSED — a group opened into its lines and shut again; all of them, and one shut by itself; another statement, and another book, with every group shut; by month, its months in their columns, kept from book to book and from statement to statement; new dates read under it, its picks and its open groups standing, and a book pressed meanwhile; dates inside one month drawn as a whole with no view to pick, and by month again after them; the page’s books not read; a book that is gone said to be, and no other one’s figures in its place', () => {
  const card = cardStage(async () => lost('made-up: no entry is asked for here'));
  const held = booksOver(readsOver(BAR));
  card.show(held);
  const SHUT = ['shut From Clay shop', 'shut Income', 'Total income', 'shut Life · Homebase', 'shut Life · Travel', 'Total expenses', 'Net savings'];
  assert.deepEqual([card.picked(), card.names()], [['Personal', 'Income statement', 'Summary'], SHUT]);
  // A GROUP, AND ALL OF THEM.
  card.press('Income');
  assert.deepEqual(card.rows().slice(0, 4), ['shut From Clay shop: —, $800.00, —', 'open Income: $3,000.00, $3,200.00, +$200.00', 'Wages: $3,000.00, $3,200.00, +$200.00', 'Total income: $3,000.00, $4,000.00, +$200.00']);
  card.press('Income');
  assert.deepEqual(card.names(), SHUT);
  const OPEN = ['open From Clay shop', 'Shop draws', 'open Income', 'Wages', 'Total income', 'open Life · Homebase', 'Rent', 'Groceries', 'Phone', 'open Life · Travel', 'Train fares', 'Inns', 'Total expenses', 'Net savings'];
  card.press('Expand all');
  assert.deepEqual(card.names(), OPEN);
  /** A row's own markup: its class, and what its name stands in — a button, with what the button says it does and its parts, or nothing. */
  const shape = (name: string): readonly unknown[] => {
    const [{ kids, props }] = card.all('[data-report-row]').filter((row) => row.props['data-report-row'] === name);
    const [head] = kids as readonly Drawn[];
    return [props.className, ...head.kids.map((kid) => (typeof kid === 'string' ? kid : [kid.tag, kid.props['aria-expanded'], kid.props['aria-haspopup'], ...kid.kids.map((part) => (typeof part === 'string' ? part : part.tag))]))];
  };
  assert.deepEqual(['Income', 'Wages', 'Phone', 'Total income', 'Net savings'].map(shape), [
    ['fr-ledger__group', ['button', true, undefined, 'ChevronRight', 'Income']], ['fr-ledger__line', ['button', undefined, 'dialog', 'Wages', 'ChevronRight']],
    ['fr-ledger__line', 'Phone'], ['fr-ledger__total', 'Total income'], ['fr-ledger__final', 'Net savings'], // the phone is only planned: it opens on nothing
  ]);
  card.press('Income');
  assert.deepEqual(card.names(), OPEN.flatMap((name) => (name === 'open Income' ? ['shut Income'] : name === 'Wages' ? [] : [name])));
  card.press('Expand all'); // one is shut: there is one to open
  assert.deepEqual(card.names(), OPEN);
  card.press('Collapse all');
  assert.deepEqual(card.names(), SHUT);
  // ANOTHER STATEMENT, and the one that stands pressed again.
  card.press('Income');
  card.press('Income statement');
  card.press('Personal');
  assert.ok(card.names().includes('open Income'), 'what is picked already is no other');
  card.press('Balance sheet');
  assert.deepEqual([card.picked(), card.names()], [['Personal', 'Balance sheet', 'Summary'], ['shut Assets', 'Total assets', 'shut Liabilities', 'shut Net worth', 'Total net worth', 'Liabilities & net worth']]);
  card.press('Assets');
  assert.deepEqual(card.rows().slice(0, 6), [
    'open Assets: $18,000.00, $20,683.00, +$2,683.00', 'Fern checking: $4,000.00, $4,755.00, +$755.00', 'Fern savings: $10,000.00, $10,000.00, $0.00', 'Clay shop: $2,500.00, $3,250.00, +$750.00', 'Larch desk: $1,500.00, $2,678.00, +$1,178.00',
    'Total assets: $18,000.00, $20,683.00, +$2,683.00',
  ]);
  card.press('Income statement');
  assert.deepEqual(card.names(), SHUT, 'the groups of the one before are shut');
  // ANOTHER BOOK.
  card.press('Income');
  card.press('Trading');
  assert.deepEqual([card.picked(), card.names()], [['Trading', 'Income statement', 'Summary'], ['shut Trading income', 'Total trading income', 'shut Losses & fees', 'Total losses & fees', 'Net trading P&L']]);
  card.press('Personal');
  assert.deepEqual(card.names(), SHUT);

  // BY MONTH, and kept.
  const look = () => [card.one('.fr-report').props['data-report-view'], card.one('table').props.className, card.heads()];
  assert.deepEqual(look(), ['summary', 'fr-ledger', ['Account', 'Trend', 'Budget', 'Actual', 'Variance']]);
  card.turnView('months');
  assert.deepEqual(look(), ['months', 'fr-ledger fr-ledger--months', ['Account', 'Feb', 'Mar', 'Apr', 'May', 'Budget', 'Actual', 'Variance']]);
  assert.equal(card.rows()[1], 'shut Income: $3,200.00, $0.00, $0.00, —, $3,000.00, $3,200.00, +$200.00');
  card.press('Business');
  card.press('Cash flow');
  assert.deepEqual([card.picked(), look()], [['Business', 'Cash flow', 'By month'], ['months', 'fr-ledger fr-ledger--months', ['Account', 'Feb', 'Mar', 'Apr', 'May', 'Total']]]);
  const CASH_ROWS = [
    'Opening cash: $2,500.00, $3,350.00, $3,000.00, —, $2,500.00',
    'shut Operating activities: $1,650.00, -$650.00, $550.00, —, $1,550.00',
    'shut Investing activities: $0.00, -$900.00, $0.00, —, -$900.00',
    'shut Financing activities: -$800.00, $1,200.00, $0.00, —, $400.00',
    'Net change in cash: $850.00, -$350.00, $550.00, —, $1,050.00',
    'Closing cash: $3,350.00, $3,000.00, $3,550.00, —, $3,550.00',
  ];
  assert.deepEqual(card.rows(), CASH_ROWS);

  // NEW DATES READ UNDER IT: what is picked stands, and so does a group that is open.
  card.press('Financing activities');
  card.show(READING);
  assert.deepEqual([card.picked(), card.said(), card.all('table').length], [['Business', 'Cash flow', 'By month'], ['reading the ledger…'], 0]);
  card.show(booksOver(readsOver({ from: '2041-03-01', to: '2041-04-30' })));
  assert.deepEqual([card.picked(), card.heads()], [['Business', 'Cash flow', 'By month'], ['Account', 'Mar', 'Apr', 'Total']]);
  assert.deepEqual(card.names(), ['Opening cash', 'shut Operating activities', 'shut Investing activities', 'open Financing activities', 'Kiln loan', 'Net change in cash', 'Closing cash']);
  card.show(READING);
  card.press('Trading');
  assert.deepEqual([card.picked(), card.said()], [['Trading', 'Cash flow', 'By month'], ['reading the ledger…']], 'a book pressed while they are read');
  card.press('Business');
  card.show(held);
  assert.deepEqual([card.picked(), card.rows()], [['Business', 'Cash flow', 'By month'], CASH_ROWS], 'the first company, by the one key');
  // DATES INSIDE ONE MONTH, and then the ones before.
  card.show(booksOver(readsOver(ONE_MONTH), false));
  assert.deepEqual([card.picked(), look()], [['Business', 'Cash flow'], ['summary', 'fr-ledger', ['Account', 'Total']]]);
  card.show(held);
  assert.deepEqual([card.picked(), card.rows()], [['Business', 'Cash flow', 'By month'], CASH_ROWS]);

  // THE PAGE'S BOOKS NOT READ: why, in the table's place, under the picks.
  card.show(failedBy('made-up: the books would not come'));
  assert.deepEqual([card.picked(), card.said(), card.all('table').length, card.one('.fr-none').props.role], [['Business', 'Cash flow'], ['made-up: the books would not come'], 0, 'alert']);
  // A BOOK THAT IS GONE.
  const two = booksOver(readsOver(BAR, [CLAY, FERN, LARCH, WOOL], PLAN_NO_SHOP));
  card.show(two);
  card.press('Wool shop');
  assert.deepEqual([card.picked(), card.said()], [['Wool shop', 'Cash flow', 'By month'], ['No bank account is tied to this book']]);
  card.show(held);
  assert.deepEqual([card.picked(), card.said(), card.all('table').length], [['Cash flow', 'By month'], ['That book is not among your books. Pick another.'], 0]);
  card.show(two);
  assert.deepEqual(card.picked(), ['Wool shop', 'Cash flow', 'By month'], 'and it is back with its books');
  card.show(held);
  card.press('Personal');
  assert.deepEqual([card.picked(), card.rows()[0]], [['Personal', 'Cash flow', 'By month'], 'Opening cash: $4,000.00, $6,600.00, $5,345.00, —, $4,000.00']);
});

// ── D10 · A LINE'S PANEL ─────────────────────────────────────────────────────

/** The entries behind one books line over a span. */
function entriesOver(book: string, saved: string, from: string, through: string): StatementEntriesRead {
  const isIt = ([own]: Entry['lines'][number]): boolean => own.book.id === book && own.code === saved;
  const held = ENTRIES.filter(({ day, lines }) => from <= day && day <= through && lines.some(isIt));
  const entries = held.map(({ id, day, lines }) => ({ id, day, description: `made up: ${id}`, cents: lines.filter(isIt).reduce((sum, [own, cents]) => sum + signed(own, cents), 0) }));
  const [own] = held[0].lines.filter(isIt)[0];
  return { book, code: saved, name: own.name, type: own.kind, from, through, cents: entries.reduce((sum, { cents }) => sum + cents, 0), entries };
}
/** The groceries' line bought in eighty baskets, its days through the dates: each of $5.00 and the thirty-first of $25.00, which is what the line came to. */
const BASKETS = Array.from({ length: 80 }, (_, i) => ({ id: `basket-${i + 1}`, day: shiftDay(SPAN.from, Math.floor((i * 76) / 79)), description: `Basket ${String(i + 1).padStart(2, '0')}`, cents: i === 30 ? 2_500 : 500 }));

test('D10 A LINE’S PANEL — asked for when it opens and not before, one question for each of the line’s books, by its code as the books hold it and over the days that were read; at the page’s right edge, under the line’s name: its days, its three figures, and its entries from the newest to the oldest; twenty-five of them, then seventy-five, then all; a search, trimmed and case aside, of the words, the day and the amount, each new one starting again at the first twenty-five; entries that do not add up to the line, and a read that failed, in words and no entry; shut, and another opened on its own entries, whatever lands late; shut by itself when its statement is', async () => {
  const asked: string[] = [];
  const waiting: (() => void)[] = [];
  let slow = false;
  const card = cardStage(async (book, saved, from, through) => {
    asked.push(`${book} ${saved} ${from} ${through}`);
    if (slow) await new Promise<void>((resolve) => { waiting.push(resolve); });
    const read = entriesOver(book, saved, from, through);
    if (saved === F_FOOD.code) return fine({ ...read, entries: BASKETS });
    if (saved === F_RENT.code) return fine({ ...read, entries: read.entries.map((one) => ({ ...one, cents: one.cents + 1 })) });
    return saved === F_INNS.code ? lost('made-up: the inns would not come') : fine(read);
  });
  const answered = async (): Promise<void> => { await settled(); card.draw(); };
  /** The panel: whether it is shown, its heading, its days, its boxes — the class of a figure after it — its entries, the words in their place, and the button for more. */
  const panel = () => {
    const dialog = card.one('.fr-dialog--side'); // DASH-08 (2027-01-01): re-pointed — the one at the page's edge; the stage's only one until then
    const wordsIn = (selector: string): string[] => dialog.all(selector).map(({ words }) => words);
    const [figures, parts] = [dialog.all('dd'), dialog.all('.fr-entry').map((one) => [one.all('p')[0].own, ...['small', 'b'].map((tag) => one.all(tag)[0].words)].join(' · '))];
    return {
      shown: dialog.open, title: wordsIn('h2'), days: wordsIn('.fr-said'),
      boxes: dialog.all('dt').map(({ words }, i) => [words, figures[i].words, figures[i].props.className].filter((part) => part !== undefined).join(' ')),
      entries: parts, said: wordsIn('.fr-none'), more: wordsIn('.fr-entry__more'),
    };
  };
  const NOTHING = { shown: false, title: [], days: [], boxes: [], entries: [], said: [], more: [] };
  const shut = (): void => card.tell(card.one('.fr-dialog__close'), 'onClick');
  const find = (words: string): readonly string[] => { card.tell(card.one('input'), 'onChange', { target: { value: words } }); return panel().entries; };
  const DAYS = `Feb 1, 2041 – Apr 18, 2041 · ${FUNCTIONAL_CURRENCY}`;

  card.show(booksOver(readsOver(BAR)));
  card.press('Expand all');
  await answered();
  const dialogs = card.all('dialog').map(({ props, open }) => [props['data-frame-dialog'], props.className, open]);
  assert.deepEqual([asked, panel(), dialogs], [[], NOTHING, [['line', 'fr-dialog fr-dialog--side', false], ['export', 'fr-dialog', false]]], 'no line is open: nothing is asked'); // DASH-08 (2027-01-01): re-pointed — the line's and the Export panel's, both shut; the line's alone until then
  // OPENED: read, and then drawn.
  card.press('Groceries');
  const groceries = { ...NOTHING, shown: true, title: ['Groceries'], days: [DAYS], boxes: ['Budget $400.00', 'Actual $420.00', 'Variance -$20.00 fr-down'] };
  assert.deepEqual(panel(), { ...groceries, said: ['reading the ledger…'] });
  await answered();
  assert.deepEqual(asked.splice(0), [`book-fern 6110 ${SPAN.from} ${SPAN.through}`]);
  const baskets = (from: number, to: number): string[] => Array.from({ length: from - to + 1 }, (_, i) => `Basket ${String(from - i).padStart(2, '0')}`);
  const drawnBaskets = (): string[] => panel().entries.map((one) => one.slice(0, 9));
  const first = panel();
  assert.deepEqual([{ ...first, entries: [] }, first.entries.slice(0, 2), drawnBaskets()], [{ ...groceries, more: ['Show more'] }, ['Basket 80 · Apr 18, 2041 · $5.00', 'Basket 79 · Apr 17, 2041 · $5.00'], baskets(80, 56)]);
  card.press('Show more');
  assert.deepEqual([drawnBaskets(), panel().more], [baskets(80, 6), ['Show more']]);
  card.press('Show more');
  assert.deepEqual([drawnBaskets(), panel().more], [baskets(80, 1), []]);
  // A SEARCH: of the words, of a day, of an amount; of nothing that is there; and of them all, from the first ones again.
  find('  BASKET 4 ');
  assert.deepEqual([drawnBaskets(), panel().more], [baskets(49, 40), []]);
  assert.deepEqual(find('feb 10, 2041'), ['Basket 11 · Feb 10, 2041 · $5.00']);
  assert.deepEqual(find('$25.00'), ['Basket 31 · Mar 1, 2041 · $25.00']);
  assert.deepEqual([find('made-up basket'), panel().said, panel().more], [[], ['No entries found.'], []]);
  find('basket');
  assert.deepEqual([drawnBaskets(), panel().more], [baskets(80, 56), ['Show more']]);
  card.press('Show more');
  find('');
  assert.deepEqual(drawnBaskets(), baskets(80, 56));

  // SHUT, AND ANOTHER OPENED: its own entries — which here do not add up to it.
  find('basket 4');
  shut();
  assert.deepEqual(panel(), NOTHING);
  card.press('Rent');
  const rent = { ...NOTHING, shown: true, title: ['Rent'], days: [DAYS], boxes: ['Budget $1,400.00', 'Actual $1,400.00', 'Variance $0.00'] };
  assert.deepEqual(panel(), { ...rent, said: ['reading the ledger…'] }, 'not the entries of the one before');
  await answered();
  assert.deepEqual([asked.splice(0), panel(), card.one('.fr-none').props.role], [[`book-fern 6010 ${SPAN.from} ${SPAN.through}`], { ...rent, said: [homeStatements.lineTieWords('$1,400.01', '$1,400.00')] }, 'alert']);
  card.press('Inns'); // with the panel open: not what the line before it came to
  assert.deepEqual([panel().title, panel().said], [['Inns'], ['reading the ledger…']]);
  await answered();
  assert.deepEqual([asked.splice(0), panel().boxes, panel().entries, panel().said, card.one('.fr-none').props.role], [[`book-fern 9010 ${SPAN.from} ${SPAN.through}`], ['Budget —', 'Actual $360.00', 'Variance —'], [], ['made-up: the inns would not come'], 'alert']);
  // ONE THAT LANDS LATE, when another is open.
  slow = true;
  card.press('Train fares');
  slow = false;
  card.press('Wages');
  await answered();
  const WAGES = ['made up: wages · Feb 5, 2041 · $3,200.00'];
  assert.deepEqual([panel().title, panel().entries, panel().boxes], [['Wages'], WAGES, ['Budget $3,000.00', 'Actual $3,200.00', 'Variance +$200.00 fr-up']]);
  for (const go of waiting.splice(0)) go();
  await answered();
  assert.deepEqual([panel().title, panel().entries, asked.splice(0).length], [['Wages'], WAGES, 2]);
  // ITS STATEMENT GOES, and the panel with it: new dates are read, and it stays shut when they stand.
  card.show(READING);
  assert.deepEqual(panel(), NOTHING);
  card.show(booksOver(readsOver(BAR)));
  assert.deepEqual([panel(), asked], [NOTHING, []]);

  // A TRADING COST is asked of the Personal book that paid it, and a line of two books of both.
  card.press('Trading');
  card.press('Losses & fees');
  card.press('Price feeds · Personal');
  await answered();
  assert.deepEqual([asked.splice(0), panel().entries], [[`book-fern 5300 ${SPAN.from} ${SPAN.through}`], ['made up: feeds · Mar 9, 2041 · $25.00']]);
  shut();
  card.show(booksOver(readsOver(BAR, [CLAY, FERN, LARCH, REED])));
  card.press('Personal');
  card.press('Income');
  card.press('Wages');
  await answered();
  assert.deepEqual([asked, panel().entries], [[`book-fern 4010 ${SPAN.from} ${SPAN.through}`, `book-reed 4010 ${SPAN.from} ${SPAN.through}`], ['made up: reed-wages · Apr 14, 2041 · $150.00', ...WAGES]]);

  // THE DAYS, when they are one; and THE ENTRIES DRAWN BY THEMSELVES, in every state.
  assert.equal(lineSpanWords({ from: '2041-02-10', through: '2041-02-10' }), `Feb 10, 2041 · ${FUNCTIONAL_CURRENCY}`);
  const drawn = (state: lineEntries.LineEntriesState): string => bare(renderToStaticMarkup(createElement(EntriesView, { state })));
  assert.equal(drawn(READING), '<p class="fr-none">reading the ledger…</p>');
  for (const kind of ['failed', 'refused'] as const) assert.equal(drawn({ kind, words: 'made-up words' }), '<p class="fr-none fr-down" role="alert">made-up words</p>');
  assert.equal(drawn({ kind: 'ok', entries: [{ key: 'one', day: '2041-02-10', description: 'Basket', amount: { cents: 500, text: '$5.00' } }] }), '<label class="fr-search">{search}<input type="search" aria-label="Search entries" placeholder="Search entries" autoComplete="off" value=""/></label><ul><li class="fr-entry"><p>Basket<small>Feb 10, 2041</small></p><b>$5.00</b></li></ul>');
});

// ── D11 · THE PAGE ───────────────────────────────────────────────────────────

test('D11 THE PAGE — its state holds, beside the sections, what the card draws: the very books the leaves give over the same reads, by month and asked for none, and whether it is by month; the page’s top sending its reader to rows the card draws; each read still out, or failed, where its statements stand and nowhere else, the balance sheets before them all; dates wholly ahead with today’s balances alone, no cash flow and a long dash in every month; and the page’s view in every state: its top, then the card, while the books are read, when they were not and once they stand, and nothing on refused dates', () => {
  const state = (reads: Reads, byMonth: boolean, other: { readonly time?: null; readonly span?: null; readonly sheets?: Read<BalanceSheetRead> | null; readonly months?: Read<SpanMonthsRead> | null; readonly ends?: Read<BalanceMonthsRead> | null } = {}): HomeStatementsState => {
    const read = <T,>(value: T | null): Read<T> | null => (value === null ? null : fine(value));
    const asked = { dates: homeDatesOf(reads.bar, TODAY), today: TODAY, time: fine(reads.time), span: read(reads.span), sheets: fine(reads.sheets), ...other };
    return byMonth ? homeStatementsByMonthStateOf(asked, other.months === undefined ? read(reads.months) : other.months, other.ends === undefined ? read(reads.ends) : other.ends) : homeStatementsStateOf(asked);
  };
  const reportOf = (held: HomeStatementsState): ReportBooks => (held.kind === 'ok' ? held.report : assert.fail(JSON.stringify(held)));
  const reads = readsOver(BAR);
  // THE SAME BOOKS the leaves give, and each book's income in each month as it was worked by hand.
  const byMonth = reportOf(state(reads, true));
  assert.deepEqual(byMonth, { books: reportBooksOf(handedOf(reads)), byMonth: true, dates: datesOver(reads, true) }); // DASH-08 (2027-01-01): re-pointed — and the dates, here and below
  assert.deepEqual([['personal', 'Net savings'], ['business', 'Net profit'], ['trading', 'Net trading P&L']].map(([book, name]) => lineBy(reportIn(byMonth.books, book, 'income'), name).months.map(({ text }) => text)), [
    ['$2,300.00', '-$180.00', '-$450.00', '—'], ['$1,650.00', '-$650.00', '$550.00', '—'], ['$240.00', '-$75.00', '-$12.00', '—'],
  ]);
  // The three numbers over the card that are a last row of it each say which, by the name the card draws it under.
  for (const key of ['personal', 'business', 'trading'] as const) {
    const [last] = rowsOf(reportIn(byMonth.books, key, 'income')).rows.filter(({ kind }) => kind === 'final');
    assert.ok(TOP_CARDS[key].rule.includes(`: ${last.name} on `), `${TOP_CARDS[key].rule} names ${last.name}`);
  }
  const one = readsOver(ONE_MONTH);
  assert.deepEqual(reportOf(state(one, false)), { books: reportBooksOf(handedOf(one, {}, false)), byMonth: false, dates: datesOver(one, false) });

  // WHAT WAITS: by month, each read out in turn; and the balance sheets, which every statement waits for.
  const card = (personal: readonly string[], business: readonly string[], trading: readonly string[]) => [['personal', 'Personal', ...personal], ['business', 'Business', ...business], ['trading', 'Trading', ...trading]];
  const standings = (other: Parameters<typeof state>[2]) => standingsOf(reportOf(state(reads, true, other)).books);
  const every = (...three: readonly string[]) => card(three, three, three);
  assert.deepEqual([standings({}), standings({ time: null }), standings({ months: null }), standings({ ends: null }), standings({ span: null })], [every(...ROWS), every('reading', 'rows', 'rows'), every('reading', 'rows', 'rows'), every('rows', 'reading', 'rows'), every('reading', 'rows', 'reading')]);
  assert.deepEqual([standings({ months: lost('made-up: months') }), standings({ ends: lost('made-up: ends') })], [every('made-up: months', 'rows', 'rows'), every('rows', 'made-up: ends', 'rows')]);
  assert.deepEqual([state(reads, true, { sheets: null }), state(reads, true, { sheets: lost('made-up: sheets') })], [READING, { kind: 'failed', words: ['made-up: sheets'] }]);

  // DATES WHOLLY AHEAD, which touch two months: nothing of the books is asked, and nothing is waited for.
  const ahead = reportOf(state(readsOver(AHEAD), true));
  assert.deepEqual([ahead.byMonth, standingsOf(ahead.books)], [true, every('rows', 'rows', 'Nothing in these dates')]);
  assert.deepEqual(textOf(reportIn(ahead.books, 'personal', 'income')), ['Jul, Aug | Budget plan, Actual main, Variance apart', ...['total Total income', 'total Total expenses', 'final Net savings'].map((name) => `${name}: —, — | —, $0.00, —`), 'Positive variance is favorable.']);
  assert.deepEqual(textOf(reportIn(ahead.books, 'trading', 'balance')).slice(0, 4), [' | Today main', 'group Assets:  | $2,788.00', '  Larch cash:  | $2,188.00', '  Shares:  | $600.00']);

  // THE VIEW, in every state: the top it is handed, then the card alone.
  const drawn = (held: HomeStatementsState): string => bare(renderToStaticMarkup(createElement(HomeStatementsView, { state: held, top: createElement('hr') })));
  for (const held of [READING, failedBy('made-up: sheets')]) assert.equal(drawn(held), `<hr/><div data-home-statements="${held.kind}">${drawnCard(held)}</div>`);
  assert.equal(drawn(state(reads, true)), `<hr/><div data-home-statements="ok">${drawnCard(stands(byMonth))}</div>`);
  assert.equal(drawn(state(reads, true, { sheets: null })), `<hr/><div data-home-statements="reading">${firstCard('reading', ['Personal', 'Business', 'Trading'], true, '<p class="fr-none">reading the ledger…</p>')}</div>`);
  assert.equal(drawn({ kind: 'refused' }), '');
});
