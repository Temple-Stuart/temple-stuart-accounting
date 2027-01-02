/**
 * DASH-09 (2027-01-02) — FOUR PAGES UNDER /HOME IN ONE HOST: THE STATEMENTS, AND ONE FOR EACH BOOK.
 *
 * src/lib/home/dashboardPages.ts names the Dashboard's five pages and where each stands; src/components/home/HomePageLink.tsx is the one link to
 * one of them, and carries the page's dates along. src/app/home/layout.tsx mounts the page's client once, over src/app/home/page.tsx and
 * src/app/home/[page]/page.tsx. The side menu (src/components/shell/Rail.tsx) has a row for each page, the band (HomeBanner.tsx) is titled by the
 * page, the blog box (HomeBlog.tsx) is the Dashboard's alone, and the host (HomeStatements.tsx) hands its page on. src/lib/home/bookTop.ts works
 * the four numbers of a book's page, homeTop.ts what its closed trades came to, and worthChart.ts a chart for each page; HomeTop.tsx and
 * WorthChart.tsx draw them. homeReport.ts and homePicks.ts say what a number opens; HomeReport.tsx is the card on each page, and its Export panel
 * takes what the page shows (homeExport.ts). balanceSheetCard.ts says whose a line of two Trading books is, and src/lib/table/csv.ts keeps a
 * field of words as words.
 *
 *   P1 THE ADDRESSES · P2 THE LINK · P3 THE PAGES · P4 THE FOUR NUMBERS · P5 THE CHART OF EACH BOOK · P6 A NUMBER PRESSED ·
 *   P7 THE CARD ON EACH PAGE · P8 WHAT IS TAKEN · P9 HIDDEN, THE FILES AND THE SHEET
 *
 * Made-up everything: the books, the accounts, the entries, the plan, the days and the cents. Every figure a test expects was worked by hand from
 * the entries below. No database, no browser, no network: the files' own code is run over stand-ins. It pins this step's own files.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import postcss, { type AtRule } from 'postcss';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
Object.assign(globalThis, { React }); // the components' JSX reads React as a global under tsx (monthCards01.test.ts's way)
import { code } from '../sourceText';
import * as answers from '../answers';
import { ANSWERS_HOME } from '../answers';
import * as functionalCurrency from '../books/functionalCurrency';
import { FUNCTIONAL_CURRENCY } from '../books/functionalCurrency';
import { shiftDay } from '../budget/reportView';
import * as balanceSheetCard from '../home/balanceSheetCard';
import { balanceSheetCardsOf, balanceSheetDaysOf, type BalanceMonthsRead, type BalanceSheetDay, type BalanceSheetDays, type BalanceSheetRead, type BankAccountRead } from '../home/balanceSheetCard';
import * as bookTop from '../home/bookTop';
import * as travelTop from '../home/travelTop'; // DASH-10 (2027-01-02): the leaf of the travel page's four numbers, which the top reads
import {
  BOOK_NUMBERS, BOOK_SIDES, CLOSING_BALANCE_WORDS, MOST_LINE_POINTS, NET_OF_MARGIN_WORDS, NO_LIVE_PRICES_WORDS, NO_PLAN_WORDS, ON_PLAN_WORDS, OPEN_CARD, OVER_PLAN_WORDS, UNDER_PLAN_WORDS,
  VS_PLAN_WORDS, cashCardOf, equityCardOf, sideCardOf,
} from '../home/bookTop';
import * as cashActivities from '../home/cashActivities';
import * as compareCards from '../home/compareCards';
import { NOTHING_IN_DATES_WORDS, type CompareRead } from '../home/compareCards';
import * as dashboardPages from '../home/dashboardPages';
import { BOOKS_MENU_WORDS, DATE_PARAMS, HOME_BOOKS, HOME_PAGES, HOME_PAGE_NAMES, homeMenuNameOf, homePageOf, homePagePath, homePageWith, type HomeBook, type HomePage } from '../home/dashboardPages'; // DASH-10 (2027-01-02): and the leaf's words for a row of the menu
import * as hiddenAmounts from '../home/hiddenAmounts';
import { HIDDEN_WORDS } from '../home/hiddenAmounts';
import * as homeBanner from '../home/homeBanner';
import * as homeBlog from '../home/homeBlog';
import * as homeDates from '../home/homeDates';
import { HOME_DATE_PARAMS, homeDatesOf, type HomeSpan } from '../home/homeDates';
import * as homeExport from '../home/homeExport';
import {
  DOWNLOAD_WORDS, EXPORT_TAKES_WORDS, EXPORT_TITLE, EXPORT_WORDS, FILE_AMOUNTS_WORDS, PRINT_WORDS, bookTakesWords, exportCsvOf, exportFileName, notReadWords, statementNameOf,
  takenWordsOf, type ReportDates, type TakenBook, type TakenStatement,
} from '../home/homeExport';
import { HOME_NAME } from '../home/homeName';
import * as homeReport from '../home/homeReport';
import {
  BOOK_GONE_WORDS, EXPORT_STATEMENT_WORDS, FULL_STATEMENTS_WORDS, HomeReportError, NO_BUSINESS_BOOK_WORDS, NO_TRADING_BOOK_WORDS, REPORT_ASKS, REPORT_TITLE, askedGroupsOf, askedStatementOf,
  bookTitleOf, type Report, type ReportFigure, type ReportPlace, type ReportRow, type ReportStatement,
} from '../home/homeReport';
import * as homeStatements from '../home/homeStatements';
import {
  PERSONAL_FLOW_KEY, TRADING_CASH_CODE, TRADING_FLOW_KEY, holdsMonthColumns, spanMonthsOf,
  type BookRef, type CashFlowRead, type CashLineRead, type CashMonthRead, type ProfitAndLoss, type SpanMonthsRead, type SpanStatementsRead, type StatementEntriesRead,
} from '../home/homeStatements';
import * as homeTop from '../home/homeTop';
import {
  HomeTopError, NO_CLOSED_TRADES_WORDS, READING_TRADES_WORDS, REALIZED_WORDS, TOP_CARDS, TOP_NAME, TRADES_NOT_READ_WORDS, closedTradesWords,
  realizedCardOf, wordsAlone, type TopCard,
} from '../home/homeTop';
import * as monthCards from '../home/monthCards';
import { NOTE_JOIN } from '../home/monthCards';
import * as statementCard from '../home/statementCard';
import { statementFailedWords, type StatementLine } from '../home/statementCard';
import * as worthChart from '../home/worthChart';
import {
  BOOK_WORD_OF, NO_BANK_LINKED_WORDS, NO_LINKED_CASH_WORDS, WORTH_MEASURES, WORTH_SCOPES, WorthChartError, bookDaysOf, daysTieWords, worthDaysOf, worthMeasureOf,
  type BalanceMove, type BalanceMovesRead, type WorthDay,
} from '../home/worthChart';
import * as liveStopWords from '../liveStopWords';
import * as nav from '../nav';
import * as offer from '../offer';
import * as ledger from '../operations/ledger';
import { BOOK_WORDS, LEDGER_LOADING_WORDS, ONE_TIME_WORDS, PLANNED_WORD, type LedgerPlanRow, type LedgerSheetRow } from '../operations/ledger';
import type { LocationClass } from '../operations/locationClass';
import * as operationsWork from '../operations/work';
import * as shellFrame from '../shellFrame';
import type { TableColumn } from '../table/columns';
import { csvField, csvMoney, csvText, tableCsv } from '../table/csv';
import * as tableWords from '../table/words';
import { BLANK } from '../table/words';
import * as toolRegistry from '../toolRegistry';
import type { Read } from '@/components/workbench/operations/week/weekReads';
import * as homeBalanceSheets from '@/components/home/HomeBalanceSheets';
import * as homeReportCard from '@/components/home/HomeReport';
import type { ReportBookState, ReportBooks } from '@/components/home/HomeReport';
import * as homeStatementCard from '@/components/home/HomeStatementCard';
import type { CardState } from '@/components/home/HomeStatementCard';
import { homeStatementsByMonthStateOf, homeStatementsStateOf, type HomeStatementsState } from '@/components/home/HomeStatements';
import { bookTopStateOf, hiddenBookTopOf, homeTopStateOf, tradesAskedOf, type BookTopState, type StatementsOfTop, type TopInput, type TradeEntries } from '@/components/home/HomeTop';
import * as lineEntries from '@/components/home/LineEntries';

const PAGES_LEAF = 'src/lib/home/dashboardPages.ts';
const BOOK_TOP_LEAF = 'src/lib/home/bookTop.ts';
const LINK = 'src/components/home/HomePageLink.tsx';
const LAYOUT = 'src/app/home/layout.tsx';
const HOME_PAGE = 'src/app/home/page.tsx';
const UNDER_PAGE = 'src/app/home/[page]/page.tsx';
const RAIL = 'src/components/shell/Rail.tsx';
const PICKS = 'src/components/home/homePicks.ts';
const BAND = 'src/components/home/HomeBandButtons.tsx';
const BANNER = 'src/components/home/HomeBanner.tsx';
const BLOG = 'src/components/home/HomeBlog.tsx';
const TOP = 'src/components/home/HomeTop.tsx';
const CHART = 'src/components/home/WorthChart.tsx';
const REPORT = 'src/components/home/HomeReport.tsx';
const HOST = 'src/components/home/HomeStatements.tsx';
const DIALOG = 'src/components/shell/FrameDialog.tsx';
const FRAME = 'src/components/shell/frame.css';
/** The name the browser keeps the page's amounts under. */
const AMOUNTS = 'ts-dashboard-amounts';
const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const count = (text: string, piece: string): number => text.split(piece).length - 1;
const fine = <T,>(value: T): { readonly ok: true; readonly value: T } => ({ ok: true, value });
const lost = (words: string): { readonly ok: false; readonly words: string } => ({ ok: false, words });
const stands = <T,>(value: T): { readonly kind: 'ok'; readonly value: T } => ({ kind: 'ok', value });
const failedBy = (...words: string[]) => ({ kind: 'failed', words }) as const;
const READING = { kind: 'reading' } as const;
const okOf = <T,>(state: CardState<T>): T => (state.kind === 'ok' ? state.value : assert.fail(`it is ${JSON.stringify(state)}`));
/** What a refusal is told by: its class, its code, and its words after the class's own opening. */
const refusedBy = (work: () => unknown): readonly [string, string, string] => {
  try {
    work();
  } catch (error) {
    if (error instanceof HomeTopError || error instanceof WorthChartError || error instanceof HomeReportError) return [error.name, error.code, error.message.replace(/^[A-Z ]+: /, '')];
    throw error;
  }
  return assert.fail('it is refused');
};

type Props = Readonly<Record<string, unknown>>;
const ownCode = new Map<string, string>();
/** A file's own code, run: compiled as it stands, its imports and what it asks of a browser handed in by name — one it imports that is not handed in fails. */
function load(file: string, modules: Props, globals: Props): Props {
  const held = ownCode.get(file);
  const js = held === undefined ? ts.transpileModule(code(file), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React } }).outputText : held;
  ownCode.set(file, js);
  const exported: Record<string, unknown> = {};
  const hand = (name: string): unknown => (Object.hasOwn(modules, name) ? modules[name] : assert.fail(`${file} imports ${name}, and this test hands it no such thing`));
  new Function('require', 'exports', 'React', ...Object.keys(globals), js)(hand, exported, React, ...Object.values(globals));
  return exported;
}

// ── THE BOOKS: two Business ones, a Personal one and two Trading ones, every read cut from the same entries ──

const OTTER: BookRef = { id: 'book-otter', name: 'Otter works', type: 'sole_prop' };
const HERON: BookRef = { id: 'book-heron', name: 'Heron yard', type: 'sole_prop' };
const WREN: BookRef = { id: 'book-wren', name: 'Wren cottage', type: 'personal' };
const PIKE: BookRef = { id: 'book-pike', name: 'Pike desk', type: 'trading' };
const ROOK: BookRef = { id: 'book-rook', name: 'Rook desk', type: 'trading' };
/** A Trading book that holds shares bought on margin, and no line on its cash account. */
const SWIFT: BookRef = { id: 'book-swift', name: 'Swift desk', type: 'trading' };

type Kind = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
interface Account { readonly book: BookRef; readonly code: string; readonly name: string; readonly kind: Kind }
const account = (book: BookRef, saved: string, name: string, kind: Kind): Account => ({ book, code: saved, name, kind });
const W_CASH = account(WREN, '1010', 'Wren checking', 'asset');
const W_CARD = account(WREN, '2010', 'Wren card', 'liability');
const W_OPEN = account(WREN, '3010', 'Wren opening', 'equity');
const W_PAY = account(WREN, '4010', 'Wages', 'revenue');
const W_DATA = account(WREN, '5300', 'Market data', 'expense'); // a trading cost the Personal book paid
const W_RENT = account(WREN, '6010', 'Rent', 'expense');
const W_FOOD = account(WREN, '6110', 'Groceries', 'expense');
const W_RAIL = account(WREN, '7010', 'Trains', 'expense'); // never planned
const O_CASH = account(OTTER, '1010', 'Otter checking', 'asset');
const O_OPEN = account(OTTER, '3010', 'Otter capital', 'equity');
const O_POTS = account(OTTER, '4150', 'Pots', 'revenue');
const O_CLAY = account(OTTER, '5010', 'Clay', 'expense');
const O_RENT = account(OTTER, '6010', 'Studio', 'expense');
const H_CASH = account(HERON, '1010', 'Heron checking', 'asset');
const H_OPEN = account(HERON, '3010', 'Heron capital', 'equity');
const H_WORK = account(HERON, '4150', 'Repairs', 'revenue');
const H_TOOLS = account(HERON, '6010', 'Tools', 'expense');
const P_CASH = account(PIKE, TRADING_CASH_CODE, 'Pike cash', 'asset');
const P_OPEN = account(PIKE, '3010', 'Pike capital', 'equity');
const P_WON = account(PIKE, '4100', 'Trading gains', 'revenue');
const P_LOST = account(PIKE, '5100', 'Trading losses', 'expense');
const P_FEES = account(PIKE, '5200', 'Commissions', 'expense');
const R_CASH = account(ROOK, TRADING_CASH_CODE, 'Rook cash', 'asset');
const R_HELD = account(ROOK, '1100', 'Shares', 'asset');
const R_LENT = account(ROOK, '2100', 'Margin loan', 'liability');
const R_OPEN = account(ROOK, '3010', 'Rook capital', 'equity');
const R_WON = account(ROOK, '4100', 'Trading gains', 'revenue');
const R_FEES = account(ROOK, '5200', 'Commissions', 'expense');
const S_HELD = account(SWIFT, '1100', 'Shares', 'asset');
const S_LENT = account(SWIFT, '2100', 'Margin loan', 'liability');
const S_OPEN = account(SWIFT, '3010', 'Swift capital', 'equity');
const S_FEES = account(SWIFT, '5200', 'Commissions', 'expense');
/** Each book's cash account: the one its cash flow is of. The Swift desk has none. */
const CASH: readonly Account[] = [O_CASH, H_CASH, W_CASH, P_CASH, R_CASH];

/** An entry: its day, what it says, and its lines, each an account and its cents — a debit above nothing, a credit below. Each is of one book. */
interface Entry { readonly day: string; readonly says: string; readonly lines: readonly (readonly [Account, number])[] }
const entry = (day: string, says: string, ...lines: Entry['lines'][number][]): Entry => {
  assert.equal(lines.reduce((sum, [, cents]) => sum + cents, 0), 0, `${says}: its debits are its credits`);
  assert.equal(new Set(lines.map(([own]) => own.book)).size, 1, `${says}: one book`);
  return { day, says, lines };
};
const ENTRIES: readonly Entry[] = [
  // before the dates
  entry('2046-01-05', 'Wren opens', [W_CASH, 600_000], [W_CARD, -50_000], [W_OPEN, -550_000]),
  entry('2046-01-06', 'Otter opens', [O_CASH, 300_000], [O_OPEN, -300_000]),
  entry('2046-01-07', 'Heron opens', [H_CASH, 120_000], [H_OPEN, -120_000]),
  entry('2046-01-08', 'Pike opens', [P_CASH, 400_000], [P_OPEN, -400_000]),
  entry('2046-01-09', 'Rook opens', [R_CASH, 50_000], [R_HELD, 40_000], [R_LENT, -30_000], [R_OPEN, -60_000]),
  entry('2046-01-10', 'Swift opens', [S_HELD, 75_000], [S_LENT, -25_000], [S_OPEN, -50_000]),
  // February
  entry('2046-02-02', 'Wages', [W_CASH, 500_000], [W_PAY, -500_000]),
  entry('2046-02-03', 'Rent', [W_RENT, 180_000], [W_CASH, -180_000]),
  entry('2046-02-10', 'Groceries, on the card', [W_FOOD, 23_000], [W_CARD, -23_000]),
  entry('2046-02-12', 'Pots sold', [O_CASH, 240_000], [O_POTS, -240_000]),
  entry('2046-02-13', 'Clay', [O_CLAY, 60_000], [O_CASH, -60_000]),
  entry('2046-02-14', 'Repairs done', [H_CASH, 90_000], [H_WORK, -90_000]),
  entry('2046-02-18', 'Pike closes above', [P_CASH, 70_000], [P_WON, -70_000]),
  entry('2046-02-19', 'Market data', [W_DATA, 4_000], [W_CASH, -4_000]),
  // March
  entry('2046-03-04', 'Trains', [W_RAIL, 15_000], [W_CASH, -15_000]),
  entry('2046-03-09', 'Studio', [O_RENT, 80_000], [O_CASH, -80_000]),
  entry('2046-03-11', 'Tools', [H_TOOLS, 35_000], [H_CASH, -35_000]),
  entry('2046-03-12', 'Pike closes below', [P_LOST, 20_000], [P_CASH, -20_000]),
  entry('2046-03-13', 'Commission', [P_FEES, 500], [P_CASH, -500]),
  entry('2046-03-16', 'Rook closes above', [R_CASH, 10_000], [R_WON, -10_000]),
  entry('2046-03-20', 'Swift buys on margin', [S_HELD, 20_000], [S_LENT, -20_000]),
  entry('2046-03-21', 'Swift is charged on its margin', [S_FEES, 700], [S_LENT, -700]),
  // April, through today
  entry('2046-04-07', 'More groceries', [W_FOOD, 12_000], [W_CASH, -12_000]),
  entry('2046-04-09', 'More pots', [O_CASH, 30_000], [O_POTS, -30_000]),
  entry('2046-04-15', 'Rook is charged on its margin', [R_FEES, 1_500], [R_LENT, -1_500]),
];
/** Before every entry. */
const EVER = '2046-01-01';
const TODAY = '2046-04-20';
/** The dates: four months. The books are read through today, so May is a month they were not read over. */
const BAR: HomeSpan = { from: '2046-02-01', to: '2046-05-31' };
/** The dates as an address holds them. */
const BAR_SEARCH = '?from=2046-02-01&to=2046-05-31';
/** Dates wholly after today, which hold no books day. */
const AHEAD: HomeSpan = { from: '2046-07-01', to: '2046-08-31' };

/** The books a reader keeps: every one of them; one of each kind; yours alone; and yours with the desk that holds no cash. */
const FULL: readonly BookRef[] = [OTTER, HERON, WREN, PIKE, ROOK];
const PLAIN: readonly BookRef[] = [OTTER, WREN, PIKE];
const ALONE: readonly BookRef[] = [WREN];
const NO_CASH: readonly BookRef[] = [WREN, SWIFT];

/** An account's line as its statement signs it: an asset's and a cost's debits, the others' credits. */
const signed = ({ kind }: Account, cents: number): number => (kind === 'asset' || kind === 'expense' ? cents : -cents);
/** What each account of a kind holds over some days, by its code. */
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
/** A bank account tied to a row of the books. */
const tiedTo = (name: string, { book, code: saved, name: row, kind }: Account): BankAccountRead => ({ name, mask: null, type: 'depository', currency: FUNCTIONAL_CURRENCY, saved_cents: null, tie: { book_id: book.id, code: saved, name: row, type: kind } });
/** The two bank accounts that are linked: the Personal book's checking, and the first Business book's. The Heron yard's checking is tied to none. */
const LINKED: readonly BankAccountRead[] = [tiedTo('Wren everyday', W_CASH), tiedTo('Otter till', O_CASH)];
const sheetsOver = (days: readonly string[], books: readonly BookRef[], bank: readonly BankAccountRead[]): BalanceSheetRead => ({
  days: days.map((day): BalanceSheetDay => ({
    day,
    books: books.map((book) => {
      const [assets, liabilities] = [linesOf(book, 'asset', EVER, day), linesOf(book, 'liability', EVER, day)];
      return { ...book, assets, liabilities, equity: [], total_assets_cents: added(assets), total_liabilities_cents: added(liabilities), total_equity_cents: added(assets) - added(liabilities), difference_cents: 0 };
    }),
  })),
  bank: bank.filter(({ tie }) => !('refused' in tie) && books.some(({ id }) => id === tie.book_id)),
});
/** What every account of some books moved by on each day of a span, as the route answers it. */
const movesOver = (books: readonly BookRef[], from: string, through: string): BalanceMovesRead => {
  const every: string[] = [];
  for (let day = from; day <= through; day = shiftDay(day, 1)) every.push(day);
  return {
    from, through,
    moves: every.flatMap((day) => books.flatMap((book) => (['asset', 'liability'] as const).flatMap((side) =>
      linesOf(book, side, day, day).filter(({ cents }) => cents !== 0).map(({ code: saved, cents }): BalanceMove => ({ day, book_id: book.id, code: saved, side, cents }))))),
  };
};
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

const AT = '2046-01-20T09:00:00.000Z';
/** A plan line of the Time tab with no record: its day, its account, its place and its cents. */
const planned = (day: string, { book, code: saved, name }: Account, location: LocationClass | null, cents: number): LedgerPlanRow => {
  const word = book.type === 'personal' ? BOOK_WORDS.personal : book.type === 'trading' ? BOOK_WORDS.trading : BOOK_WORDS.sole_prop;
  return {
    id: null, key: `routine_line:${name} ${day}:${AT}`, address: { kind: 'routine_line', id: `${name} ${day}`, instant: AT }, match: null,
    day, time: '09:00', place: null, book: word, location, segments: null, coa: { account: `${word.charAt(0)}-${saved}`, name },
    vendor: null, instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: name, rating: null, note: null, plannedItems: null, itemsAt: null, notes: null, what: null,
    cents, outcome: null, actualCents: null, varianceCents: null, plannedMinutes: null, loggedMinutes: null,
    endDay: day, recurring: ONE_TIME_WORDS, frequency: null, covers: null, allDay: false, went: PLANNED_WORD,
  };
};
/** Your own plan: the wages, the rent and the groceries. The trains are not planned, nor is the market data. */
const YOUR_PLAN: readonly LedgerSheetRow[] = [
  planned('2046-02-02', W_PAY, null, 450_000),
  planned('2046-02-03', W_RENT, 'homebase', 180_000),
  planned('2046-02-10', W_FOOD, 'homebase', 30_000),
];
/** And a plan for the Otter works, which a reader with one Business book can keep: a row of the Time tab names no book. */
const ONE_COMPANY_PLAN: readonly LedgerSheetRow[] = [
  ...YOUR_PLAN,
  planned('2046-02-12', O_POTS, null, 200_000),
  planned('2046-02-13', O_CLAY, null, 50_000),
  planned('2046-03-09', O_RENT, null, 95_000),
];

/** The entries behind one books line over a span, as the route answers them. */
function entriesOver(book: string, saved: string, from: string, through: string): StatementEntriesRead {
  const isIt = ([own]: Entry['lines'][number]): boolean => own.book.id === book && own.code === saved;
  const held = ENTRIES.filter(({ day, lines }) => from <= day && day <= through && lines.some(isIt));
  const entries = held.map(({ day, says, lines }, i) => ({ id: `${saved}-${i}`, day, description: says, cents: lines.filter(isIt).reduce((sum, [own, cents]) => sum + signed(own, cents), 0) }));
  const [own] = held[0].lines.filter(isIt)[0];
  return { book, code: saved, name: own.name, type: own.kind, from, through, cents: entries.reduce((sum, { cents }) => sum + cents, 0), entries };
}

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
  readonly moves: BalanceMovesRead | null;
}
function readsOver(books: readonly BookRef[], { bar = BAR, plan = YOUR_PLAN, bank = LINKED }: { readonly bar?: HomeSpan; readonly plan?: readonly LedgerSheetRow[]; readonly bank?: readonly BankAccountRead[] } = {}): Reads {
  const days = balanceSheetDaysOf(bar, TODAY);
  const [from, through] = [bar.from, days.second.through];
  const asked = { bar, books, days, time: { from: bar.from, to: bar.to, sheet: plan.filter(({ day }) => bar.from <= day && day <= bar.to) }, sheets: sheetsOver(days.asked, books, bank) };
  if (days.first === null) return { ...asked, span: null, months: null, ends: null, moves: null };
  const ofKind = (type: string): BookRef[] => books.filter((book) => book.type === type);
  const byMonth = spanMonthsOf(from, through);
  return {
    ...asked,
    span: {
      from, through,
      books: books.map((book) => ({ ...book, revenue: linesOf(book, 'revenue', from, through), expenses: linesOf(book, 'expense', from, through), equity: [], unclassified: [] })),
      cash_flows: [...ofKind('sole_prop').map((book) => flowOver(book.id, [book], from, through)), flowOver(PERSONAL_FLOW_KEY, ofKind('personal'), from, through), flowOver(TRADING_FLOW_KEY, ofKind('trading'), from, through)],
    },
    months: { from, through, books: books.map((book) => ({ id: book.id, name: book.name, months: byMonth.map((m) => ({ month: m.month, revenue: linesOf(book, 'revenue', m.from, m.through), expenses: linesOf(book, 'expense', m.from, m.through) })) })) },
    ends: { from, through, books: books.map((book) => ({ id: book.id, name: book.name, months: byMonth.map((m) => ({ month: m.month, through: m.through, assets: linesOf(book, 'asset', EVER, m.through), liabilities: linesOf(book, 'liability', EVER, m.through) })) })) },
    moves: movesOver(books, from, through),
  };
}
const readOf = <T,>(value: T | null): Read<T> | null => (value === null ? null : fine(value));
/** The page's state over some reads, as the page works it (HomeStatements.tsx): by month for dates that touch two or more. */
function stateOver({ bar, time, sheets, span, months, ends }: Reads): HomeStatementsState {
  const asked = { dates: homeDatesOf(bar, TODAY), today: TODAY, time: fine(time), span: readOf(span), sheets: fine(sheets) };
  return holdsMonthColumns(bar) ? homeStatementsByMonthStateOf(asked, readOf(months), readOf(ends)) : homeStatementsStateOf(asked);
}
/** What the page's card draws over some reads. */
const reportOver = (reads: Reads): ReportBooks => { const state = stateOver(reads); return state.kind === 'ok' ? state.report : assert.fail(JSON.stringify(state)); };
/** The trades' entries a top asks for over some reads, answered — null when it asks for none. */
function tradesOver(reads: Reads): Read<TradeEntries> | null {
  const asked = tradesAskedOf(stateOver(reads) as StatementsOfTop);
  return asked === null ? null : fine(asked.lines.map(({ books }) => books.map(({ book, code: saved }) => entriesOver(book, saved, asked.span.from, asked.span.through))));
}
/** What a top is worked from over some reads, every read of it answered — or some of it another way. */
const inputOver = (reads: Reads, other: Partial<TopInput> = {}): TopInput =>
  ({ statements: stateOver(reads) as StatementsOfTop, span: reads.bar, today: TODAY, time: fine(reads.time), sheets: fine(reads.sheets), moves: readOf(reads.moves), entries: tradesOver(reads), ...other });
/** The top of a book's page over some reads. */
const bookTopOver = (book: HomeBook, reads: Reads, other: Partial<TopInput> = {}): BookTopState => bookTopStateOf(book, inputOver(reads, other));
/** Your income statement, and each company's, over some reads. */
function statementsOver(reads: Reads): { readonly yours: ProfitAndLoss; readonly companies: readonly ProfitAndLoss[] } {
  const state = stateOver(reads);
  if (state.kind !== 'ok') return assert.fail(JSON.stringify(state));
  const [yours] = state.sections.filter(({ kind }) => kind === 'personal').map(({ pnl }) => okOf(pnl));
  return { yours, companies: state.sections.filter(({ kind }) => kind === 'llc').map(({ pnl }) => okOf(pnl)) };
}
/** One book of the card's, by the word on its button. */
const bookOf = (report: ReportBooks, word: string): ReportBookState => { const found = report.books.filter((book) => book.word === word); assert.equal(found.length, 1, `one book ${word}`); return found[0]; };
/** A statement of the card's that holds rows. */
const rowsOf = (state: CardState<Report>): Extract<Report, { readonly nothing: null }> => { const report = okOf(state); return report.nothing === null ? report : assert.fail(`it says ${report.nothing}`); };

// ── THE BROWSER, stood in: its address, what it keeps, its events, whether motion is reduced, its printer and the files it saves ──

/** A browser, as far as this step asks anything of one. `kept` is what it holds already. */
function browserWith(kept: Readonly<Record<string, string>> = {}) {
  const storage = new Map(Object.entries(kept));
  const heard = new Map<string, Set<(event: unknown) => void>>();
  const listening = (name: string): Set<(event: unknown) => void> => { const held = heard.get(name); if (held !== undefined) return held; const none = new Set<(event: unknown) => void>(); heard.set(name, none); return none; };
  const urls = new Map<string, MadeUpBlob>();
  const made: string[] = [];
  class MadeUpBlob { constructor(readonly parts: readonly string[], readonly as: { readonly type: string }) {} }
  const notes = {
    storage,
    /** The query of its address, as the page's code reads it, and how often that was read. */
    search: '',
    searched: 0,
    /** Whether its reader asked for less motion, and every question it was asked of that. */
    reduced: false,
    media: [] as string[],
    /** Every address it was asked for, and what came back to it. */
    fetched: [] as string[],
    /** Every file saved: its name, its type and its text. */
    saved: [] as { readonly name: string; readonly type: string; readonly text: string }[],
    printed: 0,
    /** Something happens to its window, told to whoever listens for it. */
    happens: (name: string, event: unknown = {}): void => { for (const hear of [...listening(name)]) hear(event); },
  };
  const window = {
    get localStorage() {
      return {
        getItem: (name: string): string | null => { const word = storage.get(name); return word === undefined ? null : word; },
        setItem: (name: string, word: string): void => { storage.set(name, word); },
      };
    },
    location: { get search(): string { notes.searched += 1; return notes.search; } },
    matchMedia: (query: string): { readonly matches: boolean } => { notes.media.push(query); return { matches: notes.reduced }; },
    addEventListener: (name: string, hear: (event: unknown) => void): void => { listening(name).add(hear); },
    removeEventListener: (name: string, hear: (event: unknown) => void): void => { listening(name).delete(hear); },
    print: (): void => { notes.printed += 1; },
  };
  const URL = {
    createObjectURL: (blob: MadeUpBlob): string => { const at = `blob:made-up/${made.length + 1}`; made.push(at); urls.set(at, blob); return at; },
    revokeObjectURL: (at: string): void => { urls.delete(at); },
  };
  const document = {
    activeElement: null,
    addEventListener: (name: string, hear: (event: unknown) => void): void => { listening(`document ${name}`).add(hear); },
    removeEventListener: (name: string, hear: (event: unknown) => void): void => { listening(`document ${name}`).delete(hear); },
    /** The one element a page's code makes by hand here: a link, which saves what its address holds when it is pressed. */
    createElement: (tag: string) => {
      assert.equal(tag, 'a');
      return {
        href: '', download: '',
        click(): void { const blob = urls.get(this.href); if (blob === undefined) assert.fail('the link leads to nothing'); notes.saved.push({ name: this.download, type: blob.as.type, text: blob.parts.join('') }); },
      };
    },
  };
  /** The blog box's route, which answers that the owner has no stop. */
  const fetch = async (address: string): Promise<unknown> => { notes.fetched.push(address); return { status: 200, json: async (): Promise<unknown> => ({ stops: [] }) }; };
  const console = { error: (...words: unknown[]): void => { assert.fail(`the console is told ${words.join(' ')}`); } };
  return { notes, globals: { window, document, URL, Blob: MadeUpBlob, console, fetch } };
}
type Browser = ReturnType<typeof browserWith>;

// ── THE STAGE: the pages' own code, run as a browser runs it, as far as these need ──

type Kid = Drawn | string;
/** An element of a drawn page: its tag, what it carries and what stands in it — and what a browser lets a page's code ask of it. */
class Drawn {
  props: Props = {};
  kids: readonly Kid[] = [];
  /** A dialog's own: whether it is shown. */
  open = false;
  /** What it was asked to do, in order: to take the focus, and to be scrolled to — each with how. */
  readonly moved: (readonly [string, unknown])[] = [];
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
  focus(how?: unknown): void { this.moved.push(['focus', how]); }
  scrollIntoView(how?: unknown): void { this.moved.push(['scroll', how]); }
}
/** Each picture a file draws, an element of its own name. */
const pictures = (...names: string[]): Props => Object.fromEntries(names.map((name) => [name, name]));
/** The pictures an element holds, by their names: the elements whose tag opens with a capital letter. */
const picturesIn = (within: Drawn): string[] => within.inside.filter(({ tag }) => /^[A-Z]/.test(tag)).map(({ tag }) => tag);

interface Slot { readonly cells: unknown[]; readonly setters: ((next: unknown) => void)[]; readonly effects: { deps: readonly unknown[]; cleanup: unknown }[] }
/**
 * A page, stood in (dash08.test.ts's way): React's states, refs, effects and stores held for each component by where it stands and by its key, and
 * lost when it leaves; a draw's effects run after it, a child's before its parent's; a state that was set, or a store that told of another word,
 * draws again.
 */
function stage(browser: Browser) {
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
  const useSyncExternalStore = (listen: (tell: () => void) => () => void, word: () => unknown): unknown => {
    useEffect(() => listen(() => { dirty = true; }), [listen]);
    return word();
  };

  const page = new Drawn('page');
  let shown: React.ReactNode = null;
  /** What a piece of the page draws at its place: a component is run, and an element is kept while it stands there under its key. */
  function expand(piece: unknown, path: string, standing: Set<string>, due: (() => void)[]): Kid[] {
    if (piece === null || piece === undefined || typeof piece === 'boolean') return [];
    if (typeof piece === 'string' || typeof piece === 'number') return [String(piece)];
    if (Array.isArray(piece)) return piece.flatMap((kid: unknown, i) => expand(kid, `${path}.${i}`, standing, due));
    const { type, props, ref, key } = piece as { readonly type: unknown; readonly props: Props; readonly ref: { current: unknown } | null; readonly key: string | null };
    if (type === React.Fragment) return expand(props.children, `${path}.`, standing, due);
    const at = `${path}/${typeof type === 'function' ? type.name : String(type)}${typeof key === 'string' ? `#${key}` : ''}`;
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
    constructor(private readonly told: (entries: readonly unknown[]) => void) {}
    observe(): void { watched.push(this.told); }
    disconnect(): void { watched.splice(watched.indexOf(this.told), 1); }
  }
  return {
    page, draw,
    react: { Fragment: React.Fragment, useState, useRef, useEffect, useSyncExternalStore },
    /** A file's own code over this page's React and its browser, and what else it is handed. */
    load: (file: string, modules: Props): Props => load(file, { react: { Fragment: React.Fragment, useState, useRef, useEffect, useSyncExternalStore }, ...modules }, { ...browser.globals, ResizeObserver }),
    show: (what: React.ReactNode): void => { shown = what; draw(); },
    /** Something that happened to an element, told to it as React tells it, and the page drawn again. */
    tell: (at: Drawn, name: string, event: Props = {}): void => { (at.props[name] as (event: unknown) => void)({ target: at, currentTarget: at, ...event }); draw(); },
    /** The size of every room that is watched. */
    size: (width: number, height: number): void => { for (const told of [...watched]) told([{ contentRect: { width, height } }]); draw(); },
  };
}
/** Let every pending answer land. */
const settled = async (): Promise<void> => { for (let i = 0; i < 25; i += 1) await new Promise<void>((resolve) => { setImmediate(resolve); }); };

/** A button's name, or a link's, as a browser says it. */
const nameOf = (button: Drawn): string => (typeof button.props['aria-label'] === 'string' ? button.props['aria-label'] : button.words);
/** The link to a page, stood in for next/link: an anchor that carries what it is handed. */
const NEXT_LINK = { default: 'a' } as const;
/** The leaves the pages' code reads: the real ones. */
const LEAVES: Props = {
  '@/lib/answers': answers, '@/lib/books/functionalCurrency': functionalCurrency, '@/lib/home/balanceSheetCard': balanceSheetCard, '@/lib/home/bookTop': bookTop, '@/lib/home/cashActivities': cashActivities, '@/lib/home/travelTop': travelTop, // DASH-10 (2027-01-02): re-pointed — and the leaf of the travel page's four numbers, which the top reads
  '@/lib/home/compareCards': compareCards, '@/lib/home/dashboardPages': dashboardPages, '@/lib/home/hiddenAmounts': hiddenAmounts, '@/lib/home/homeBanner': homeBanner, '@/lib/home/homeDates': homeDates,
  '@/lib/home/homeExport': homeExport, '@/lib/home/homeReport': homeReport, '@/lib/home/homeStatements': homeStatements, '@/lib/home/homeTop': homeTop, '@/lib/home/monthCards': monthCards,
  '@/lib/home/statementCard': statementCard, '@/lib/home/worthChart': worthChart, '@/lib/operations/ledger': ledger, '@/lib/operations/work': operationsWork, '@/lib/shellFrame': shellFrame, '@/lib/table/words': tableWords,
  '@/lib/localToday': { localToday: (): string => TODAY },
};

/**
 * THE PAGES ON ONE STAGE, as the layout's client mounts them (src/components/answers/AnswersClient.tsx): the band's two buttons, the top and the
 * card of statements — every file's own code over ONE file of picks and ONE link to a page, their leaves the real ones, and the three readers the
 * test's. The top is the page's own (HomeTop.tsx's default), told its page as the host tells it; so is the card. Then how these tests walk it
 * and press it.
 */
function homeOn(reads: Reads, kept: Readonly<Record<string, string>> = {}) {
  const browser = browserWith(kept);
  const set = stage(browser);
  let address: string | null = ANSWERS_HOME;
  const asked = { entries: [] as string[], moves: [] as string[] };
  const readStatementEntries = async (book: string, saved: string, from: string, through: string): Promise<Read<StatementEntriesRead>> => {
    asked.entries.push(`${book} ${saved} ${from} ${through}`);
    return fine(entriesOver(book, saved, from, through));
  };
  const readBalanceMoves = async (from: string, through: string): Promise<Read<BalanceMovesRead>> => {
    asked.moves.push(`${from} ${through}`);
    return reads.moves === null ? assert.fail('no day is asked for on dates that hold none') : fine(reads.moves);
  };
  const navigation = { usePathname: (): string | null => address };
  const link = set.load(LINK, { 'next/link': NEXT_LINK, 'next/navigation': navigation, ...LEAVES });
  const around: Props = {
    ...LEAVES, '@/components/home/HomePageLink': link, '@/components/home/LineEntries': lineEntries,
    '@/components/home/statementReads': { readStatementEntries }, '@/components/home/balanceSheetReads': { readBalanceMoves },
    'lucide-react': pictures('ArrowDownRight', 'ArrowUpRight', 'Banknote', 'BriefcaseBusiness', 'CalendarDays', 'ChartCandlestick', 'ChartColumnBig', 'ChartLine', 'ChevronDown', 'ChevronRight', 'Download', 'Eye', 'EyeOff', 'Info', 'Maximize2', 'PiggyBank', 'Plane', 'Printer', 'ReceiptText', 'Rows3', 'Scale', 'Search', 'UserRound', 'Wallet', 'X'), // DASH-10 (2027-01-02): re-pointed — and the picture of the travel page's days
  };
  const picks = set.load(PICKS, around);
  const shared: Props = { ...around, '@/components/home/homePicks': picks, '@/components/shell/FrameDialog': set.load(DIALOG, around) };
  const band = set.load(BAND, shared);
  const report = set.load(REPORT, shared);
  const top = set.load(TOP, { ...shared, '@/components/home/HomeReport': report, '@/components/home/WorthChart': set.load(CHART, shared) });
  const piece = (of: Props, name: string, key: string, props: Props = {}): React.ReactElement => createElement(of[name] as React.ComponentType<Props>, { key, ...props });
  /** What a number asks the card for, as the one file of picks holds it now. */
  function Asked(): React.ReactElement { const [word] = (picks.useReportAsked as () => readonly [string, unknown])(); return createElement('i', { 'data-asked': word }); }

  const { page, tell, draw } = set;
  const one = (selector: string, within: Drawn = page): Drawn => { const found = within.all(selector); assert.equal(found.length, 1, `one ${selector} there`); return found[0]; };
  const button = (name: string, within: Drawn = page): Drawn => { const found = within.all('button').filter((each) => nameOf(each) === name); assert.equal(found.length, 1, `one button ${name} there`); return found[0]; };
  const panel = (name: string): Drawn => { const [found, ...more] = page.all('dialog').filter(({ props }) => props['data-frame-dialog'] === name); assert.deepEqual([found !== undefined, more], [true, []], `one panel ${name}`); return found; };
  const statements = stateOver(reads);
  let drawnCard: CardState<ReportBooks> = statements.kind === 'ok' ? stands(statements.report) : assert.fail(JSON.stringify(statements));
  const answered = async (): Promise<void> => { await settled(); draw(); };
  /** The page at an address, drawn: the band's buttons, the top and the card, each told the page — and every answer landed. */
  const go = async (to: HomePage, search = BAR_SEARCH): Promise<void> => {
    address = homePagePath(to);
    browser.notes.search = search;
    set.show([
      piece(band, 'HideAmounts', 'eye'), piece(band, 'ExportReport', 'export'), createElement(Asked, { key: 'asked' }),
      piece(top, 'default', 'top', { page: to, statements, span: reads.bar, today: TODAY, time: fine(reads.time), sheets: fine(reads.sheets) }),
      piece(report, 'default', 'report', { state: drawnCard, page: to }),
    ]);
    await answered();
  };
  return {
    browser: browser.notes, page, asked, one, button, panel, draw, tell, go, answered, size: set.size,
    /** The card is handed other statements than the reads', from the next page on. */
    hand: (state: CardState<ReportBooks>): void => { drawnCard = state; },
    press: (name: string, within: Drawn = page): void => { const found = button(name, within); assert.ok(found.props.disabled !== true, `${name} can be pressed`); tell(found, 'onClick'); },
    turn: (select: string, value: string): void => { const found = page.all('select').filter(({ props }) => props['aria-label'] === select); assert.equal(found.length, 1, `one ${select} to pick`); tell(found[0], 'onChange', { target: { value } }); },
    opened: (): unknown[] => page.all('dialog').filter(({ open }) => open).map(({ props }) => props['data-frame-dialog']),
    /** The card of statements, and where it is: its book, its statement, and its title. */
    card: (): Drawn => one('[data-report]'),
    on: (): readonly unknown[] => { const card = one('[data-report]'); return [card.props['data-report-book'], card.props['data-report'], one('h2', one('.fr-report__head', card)).words]; },
    /** The books its switch offers — none, with no switch — and the pressed one. */
    offered: (): readonly string[] => page.all('.fr-switch').flatMap((group) => group.all('button').map(({ words, props }) => (props['aria-pressed'] === true ? `[${words}]` : words))),
    /** What a number asks the card for now. */
    asking: (): unknown => one('[data-asked]').props['data-asked'],
  };
}
type Home = ReturnType<typeof homeOn>;
const wordsIn = (within: Drawn, selector: string): string[] => within.all(selector).map(({ words }) => words);
/** The rows of the tables in a place: each its name — one that opens, after whether it is open — and its figures. */
const rowsIn = (within: Drawn): string[] => within.all('[data-report-row]').map((row) => {
  const [head, ...cells] = row.kids as readonly Drawn[];
  const expanded = head.all('[aria-expanded]').map(({ props }) => (props['aria-expanded'] === true ? 'open ' : 'shut '));
  return `${expanded.join('')}${head.words}: ${cells.filter(({ props }) => props.className !== 'fr-ledger__trend').map((cell) => cell.own).join(', ')}`;
});
/** The groups of the card's table, each after whether it is open. */
const groupsIn = (within: Drawn): string[] => within.all('[aria-expanded]').map(({ props, words }) => `${props['aria-expanded'] === true ? 'open' : 'shut'} ${words}`);
/** The top's numbers as their cards say them: the key, the name, the value and what stands under it. */
const numbersIn = (home: Home): string[] => home.page.all('[data-top-card]').map((card) => [card.props['data-top-card'], ...wordsIn(card, '.fr-stat__name'), ...wordsIn(card, '.fr-stat__value'), ...card.all('.fr-stat__under').flatMap((under) => wordsIn(under, 'p'))].join(' | '));

// ── P1 · THE ADDRESSES ───────────────────────────────────────────────────────

test('P1 THE ADDRESSES — each page’s address, and the page at it; an address with a slash more, one in capitals, one of no page and no address at all are none of them; the two dates are carried to a page, each alone too, in their own order and still written as an address writes them, and nothing else of an address goes along; the books’ words are the books’ own and the two params the dates’ own; and the leaf imports two things', () => {
  // THE PAGES, AND WHERE EACH STANDS.
  assert.deepEqual([[...HOME_BOOKS], [...HOME_PAGES]], [['personal', 'business', 'trading'], ['dashboard', 'statements', 'personal', 'business', 'trading', 'travel']]); // DASH-10 (2027-01-02): re-pointed — a sixth page, of your travel, after the books; five until then
  assert.deepEqual(HOME_PAGES.map(homePagePath), ['/home', '/home/statements', '/home/personal', '/home/business', '/home/trading', '/home/travel']); // DASH-10 (2027-01-02): re-pointed — and its address
  assert.equal(homePagePath('dashboard'), ANSWERS_HOME);
  assert.deepEqual(HOME_PAGES.map((page) => homePageOf(homePagePath(page))), [...HOME_PAGES], 'the page at each address');

  // NONE OF THEM: read whole, and as it is written.
  const none = [
    '/home/', '/home/personal/', '/home//personal', // a slash more
    '/Home', '/HOME', '/home/Personal', '/home/STATEMENTS', '/home/tradinG', // capitals
    '/home/made-up', '/home/dashboard', '/home/personal/made-up', '/homes', '/home-personal', '/personal', '/made-up/home/personal', '/', '', 'home', ' /home', '/home ', '/home?from=2046-02-01',
  ];
  assert.deepEqual(none.filter((address) => homePageOf(address) !== null), [], 'an address of no page');
  assert.equal(homePageOf(null), null, 'no address');

  // THE NAMES: the Dashboard's own, and the three books' as the books say them.
  assert.deepEqual([HOME_PAGE_NAMES, BOOKS_MENU_WORDS], [{ dashboard: HOME_NAME, statements: 'Statements', personal: 'Personal', business: 'Business', trading: 'Trading', travel: 'Travel' }, 'Books']); // DASH-10 (2027-01-02): re-pointed — and the name of the sixth
  assert.deepEqual(HOME_BOOKS.map((book) => HOME_PAGE_NAMES[book]), [BOOK_WORDS.personal, BOOK_WORDS.sole_prop, BOOK_WORDS.trading], 'held to the books’ words');
  assert.deepEqual([[...DATE_PARAMS], Object.keys(HOME_DATE_PARAMS)], [[HOME_DATE_PARAMS.from, HOME_DATE_PARAMS.to], ['from', 'to']], 'held to the dates’ params');

  // THE DATES, CARRIED.
  assert.deepEqual(HOME_PAGES.map((page) => homePageWith(page, BAR_SEARCH)), ['/home', '/home/statements', '/home/personal', '/home/business', '/home/trading', '/home/travel'].map((path) => `${path}?from=2046-02-01&to=2046-05-31`)); // DASH-10 (2027-01-02): re-pointed — the dates are carried to the sixth as to the others
  assert.deepEqual(
    ['?from=2046-02-01', '?to=2046-05-31', 'to=2046-05-31&from=2046-02-01', '', '?', '?from=', '?view=months'].map((search) => homePageWith('business', search)),
    ['/home/business?from=2046-02-01', '/home/business?to=2046-05-31', '/home/business?from=2046-02-01&to=2046-05-31', '/home/business', '/home/business', '/home/business?from=', '/home/business'],
    'each alone, in the params’ own order, and a bare address with neither',
  );
  // Nothing else of an address: no other param, no second one of a name, and nothing written so as to be read as another.
  assert.equal(homePageWith('trading', '?view=months&to=2046-05-31&tab=made-up&from=2046-02-01&from=2046-03-03&homepage=1'), '/home/trading?from=2046-02-01&to=2046-05-31');
  assert.equal(homePageWith('personal', '?from=2046-02-01%26view%3Dmonths&to=a%20b%23c'), '/home/personal?from=2046-02-01%26view%3Dmonths&to=a+b%23c');
  assert.equal(homePageWith('dashboard', '?FROM=2046-02-01&To=2046-05-31'), '/home', 'a param is read by its own name');

  // THE LEAF: the menu reads it on every page of the app, so it brings two things with it and no more.
  const imports = code(PAGES_LEAF).split('\n').filter((line) => /\bimport\b|\brequire\b/.test(line));
  assert.deepEqual(imports, ['import { ANSWERS_HOME } from \'@/lib/answers\';', 'import { HOME_NAME } from \'@/lib/home/homeName\';']);
});

// ── P2 · THE LINK ────────────────────────────────────────────────────────────

/** The one link to a page, its own code at an address over a browser whose address holds a query. */
function linkAt(address: string | null, search: string) {
  const browser = browserWith();
  browser.notes.search = search;
  const set = stage(browser);
  const link = set.load(LINK, { 'next/link': NEXT_LINK, 'next/navigation': { usePathname: (): string | null => address }, '@/lib/home/dashboardPages': dashboardPages });
  /** It is drawn with some props, holding some words. */
  const show = (props: Props): Drawn => {
    set.show(createElement(link.default as React.ComponentType<Props>, props, 'its words'));
    assert.deepEqual(set.page.kids.map((kid) => (typeof kid === 'string' ? kid : kid.tag)), ['a'], 'one link, and nothing else');
    return set.page.kids[0] as Drawn;
  };
  return { browser: browser.notes, show, tell: set.tell };
}
/** The side menu's own code at an address, folded or wide, its rows of these pages the one link's own code at the same address. What it tells the shell is noted. */
function menuAt(address: string | null, open: boolean, search = '') {
  const browser = browserWith();
  browser.notes.search = search;
  const set = stage(browser);
  const told: string[] = [];
  const navigation = { usePathname: (): string | null => address };
  const rail = set.load(RAIL, {
    'next/link': NEXT_LINK, 'next/navigation': navigation,
    'lucide-react': pictures('BriefcaseBusiness', 'CalendarDays', 'ChartCandlestick', 'Clock3', 'ExternalLink', 'FileChartColumn', 'Globe', 'LayoutDashboard', 'PanelLeftClose', 'PanelLeftOpen', 'Plane', 'Search', 'SquareCheck', 'UserRound', 'X'), // DASH-10 (2027-01-02): re-pointed — and the picture of the row of your travel
    '@/lib/home/dashboardPages': dashboardPages, '@/components/home/HomePageLink': set.load(LINK, { 'next/link': NEXT_LINK, 'next/navigation': navigation, '@/lib/home/dashboardPages': dashboardPages }),
    '@/lib/offer': offer, '@/lib/nav': nav, '@/lib/shellFrame': shellFrame, '@/lib/toolRegistry': toolRegistry,
    '@/components/shell/AllTools': { default: 'all-tools' }, '@/components/shell/ShellBrand': { default: 'shell-brand' },
    '@/components/shell/RailState': { useRailState: () => ({ open, drawer: false, panel: null, setOpen: (): void => { told.push('open'); }, setDrawer: (next: unknown): void => { told.push(`drawer ${String(next)}`); }, setPanel: (): void => { told.push('panel'); } }) },
  });
  set.show(createElement(rail.default as React.ComponentType<Props>, {}));
  return { menu: set.page, rows: set.page.all('[data-home-page-link]'), told, tell: set.tell };
}
/** What a link carries that a reader is told or a browser reads: everything but what it hears and what it holds. */
const carriedBy = ({ props }: Drawn): Props => Object.fromEntries(Object.entries(props).filter(([name, held]) => name !== 'children' && typeof held !== 'function' && held !== undefined));

test('P2 THE LINK — drawn, it goes to its page with no dates and has not read the address; when a pointer comes to it, when one goes down on it and when it takes the focus it reads the address then, and carries its two dates and nothing else; the dates it carries are those the address holds at that moment; from another page of the app, and from no address, it carries none and reads none; in the menu it is a row, and says it is the page the reader is on there alone; out of it it is neither; the menu’s six rows are it (DASH-10, 2027-01-02: re-pointed — the row of your travel is the sixth, by words of its own; five until then), each its own picture and then its name, its title its name while the menu is folded; and neither it nor the menu asks Next for the query or for its router', () => {
  const DATES = 'from=2046-02-01&to=2046-05-31';
  const COMES = ['onPointerEnter', 'onPointerDown', 'onFocus'] as const;

  // NO DATES UNTIL A READER COMES TO IT — and then the address's.
  for (const comes of COMES) {
    const at = linkAt('/home', `?${DATES}&view=months`);
    const link = at.show({ page: 'business' });
    assert.deepEqual([link.props.href, at.browser.searched], ['/home/business', 0], `${comes}: drawn, it has read nothing`);
    at.tell(link, comes);
    assert.deepEqual([link.props.href, at.browser.searched, link.words], [`/home/business?${DATES}`, 1, 'its words'], comes);
  }
  // The address as it stands when the reader comes: other dates since, then none.
  const moving = linkAt('/home/personal', `?${DATES}`);
  const link = moving.show({ page: 'statements' });
  moving.tell(link, 'onPointerEnter');
  moving.browser.search = '?from=2046-03-01&to=2046-03-31';
  assert.equal(link.props.href, `/home/statements?${DATES}`, 'not until the reader comes again');
  moving.tell(link, 'onFocus');
  assert.equal(link.props.href, '/home/statements?from=2046-03-01&to=2046-03-31');
  moving.browser.search = '';
  moving.tell(link, 'onPointerDown');
  assert.equal(link.props.href, '/home/statements');

  // FROM ANOTHER PAGE OF THE APP: whatever its own address holds under those names, none of it is a date of these pages.
  for (const elsewhere of ['/made-up', '/home/made-up', '/', null]) {
    const at = linkAt(elsewhere, `?${DATES}`);
    const other = at.show({ page: 'dashboard' });
    for (const comes of COMES) at.tell(other, comes);
    assert.deepEqual([other.props.href, at.browser.searched], ['/home', 0], String(elsewhere));
  }

  // IN THE MENU: a row, which says it is this page on its own page alone, and does what a press is to do.
  const pressed: string[] = [];
  const inMenu = { page: 'statements', inMenu: true, className: 'fr-rail__row', title: 'Statements', onPress: (): void => { pressed.push('pressed'); } };
  const onIt = linkAt('/home/statements', '');
  const row = onIt.show(inMenu);
  assert.deepEqual(carriedBy(row), { href: '/home/statements', 'aria-current': 'page', title: 'Statements', className: 'fr-rail__row', 'data-menu-row': true, 'data-home-page-link': 'statements' });
  onIt.tell(row, 'onClick');
  assert.deepEqual(pressed, ['pressed']);
  assert.deepEqual(['/home', '/home/personal', '/made-up', null].map((address) => carriedBy(linkAt(address, '').show(inMenu))['aria-current']), [undefined, undefined, undefined, undefined], 'on no other page');
  assert.deepEqual(carriedBy(linkAt('/home', '').show({ page: 'dashboard', inMenu: true })), { href: '/home', 'aria-current': 'page', 'data-menu-row': true, 'data-home-page-link': 'dashboard' });

  // OUT OF IT: no row and no page said, on its own page too — and its name for a screen reader.
  const out = linkAt('/home/statements', '').show({ page: 'statements', className: 'fr-report__open', label: 'Made-up label', title: 'Made-up title' });
  assert.deepEqual(carriedBy(out), { href: '/home/statements', 'aria-label': 'Made-up label', title: 'Made-up title', className: 'fr-report__open', 'data-home-page-link': 'statements' });
  assert.equal(out.props.onClick, undefined, 'a press does nothing beside going there');
  assert.deepEqual(carriedBy(linkAt('/home', '').show({ page: 'trading' })), { href: '/home/trading', 'data-home-page-link': 'trading' });

  // DASH-10 (2027-01-02): re-pointed — a sixth row, of your travel, the fourth under the books' name: its own picture, and the leaf's words for its row (homeMenuNameOf),
  // which are not its page's name; every other row is named by its page's, as it was.
  // THE MENU'S OWN ROWS: the Dashboard and the Statements in its first group, then the three books under their name. Each is the one link, a row of
  // the menu, its own picture and then its name; folded, the picture is all that is drawn of it, and its name is its title.
  const PICTURED = ['dashboard LayoutDashboard Dashboard', 'statements FileChartColumn Statements', 'personal UserRound Personal', 'business BriefcaseBusiness Business', 'trading ChartCandlestick Trading', 'travel Plane Travel report'];
  const rowsOf = ({ rows }: ReturnType<typeof menuAt>): string[] => rows.map((each) => [each.props['data-home-page-link'], ...picturesIn(each), ...wordsIn(each, 'span')].join(' '));
  const folded = menuAt('/home/business', false);
  assert.deepEqual([rowsOf(folded), HOME_PAGES.map((page) => `${page} ${homeMenuNameOf(page)}`)], [PICTURED, PICTURED.map((row) => row.split(' ').filter((_, i) => i !== 1).join(' '))]);
  assert.equal(new Set(folded.rows.flatMap(picturesIn)).size, 6, 'no two pages under one picture');
  assert.deepEqual(folded.rows.map((each) => carriedBy(each)), [
    { href: '/home', title: 'Dashboard', className: 'fr-rail__row', 'data-menu-row': true, 'data-home-page-link': 'dashboard' },
    { href: '/home/statements', title: 'Statements', className: 'fr-rail__row', 'data-menu-row': true, 'data-home-page-link': 'statements' },
    { href: '/home/personal', title: 'Personal', className: 'fr-rail__row', 'data-menu-row': true, 'data-home-page-link': 'personal' },
    { href: '/home/business', 'aria-current': 'page', title: 'Business', className: 'fr-rail__row', 'data-menu-row': true, 'data-home-page-link': 'business' },
    { href: '/home/trading', title: 'Trading', className: 'fr-rail__row', 'data-menu-row': true, 'data-home-page-link': 'trading' },
    { href: '/home/travel', title: 'Travel report', className: 'fr-rail__row', 'data-menu-row': true, 'data-home-page-link': 'travel' },
  ]);
  for (const each of folded.rows) assert.deepEqual(each.kids.map((kid) => (typeof kid === 'string' ? kid : kid.tag)), [picturesIn(each)[0], 'span'], 'its picture, then its name');
  // Wide, a row's name is drawn, and it has no title to say it twice.
  const wide = menuAt('/home', true);
  assert.deepEqual([rowsOf(wide), wide.rows.map(({ props }) => props.title), wide.rows.map(({ props }) => props['aria-current'])], [PICTURED, [undefined, undefined, undefined, undefined, undefined, undefined], ['page', undefined, undefined, undefined, undefined, undefined]]);
  // The two groups: the first a list of two, the second named for the books.
  const first = wide.menu.all('[data-rail-home]');
  const books = wide.menu.all('.fr-rail__group').filter(({ props }) => props['aria-label'] === BOOKS_MENU_WORDS);
  assert.deepEqual([first.map(({ tag }) => tag), first.flatMap((group) => group.all('li').map((item) => item.all('[data-home-page-link]').map(({ props }) => props['data-home-page-link']).join()))], [['ul'], ['dashboard', 'statements']]);
  assert.deepEqual(books.map((group) => [group.props.role, wordsIn(group, 'h2'), group.all('[data-home-page-link]').map(({ props }) => props['data-home-page-link'])]), [['group', ['Books'], ['personal', 'business', 'trading', 'travel']]]); // DASH-10 (2027-01-02): re-pointed — the books' group holds four: your travel's after the books'
  // Pressed, a row sends the drawer back; come to from a page of these, it carries that page's dates, and from another page none.
  wide.tell(wide.rows[3], 'onClick');
  assert.deepEqual(wide.told, ['drawer false']);
  const dated = menuAt('/home/personal', true, `?${DATES}&view=months`);
  dated.tell(dated.rows[4], 'onPointerEnter');
  dated.tell(dated.rows[0], 'onFocus');
  assert.deepEqual(dated.rows.map(({ props }) => props.href), [`/home?${DATES}`, '/home/statements', '/home/personal', '/home/business', `/home/trading?${DATES}`, '/home/travel']);
  const away = menuAt('/made-up', true, `?${DATES}`);
  for (const each of away.rows) away.tell(each, 'onPointerDown');
  assert.deepEqual([away.rows.map(({ props }) => props.href), away.rows.map(({ props }) => props['aria-current'])], [['/home', '/home/statements', '/home/personal', '/home/business', '/home/trading', '/home/travel'], [undefined, undefined, undefined, undefined, undefined, undefined]]);

  // THE MENU IS DRAWN ON PAGES THAT ARE BUILT AHEAD: neither file asks Next for the query, nor for its router.
  for (const file of [LINK, RAIL]) assert.deepEqual(['useSearchParams', 'useRouter'].map((hook) => count(code(file), hook)), [0, 0], file);
  assert.deepEqual([count(code(LINK), 'usePathname'), count(code(LINK), 'window.location.search'), count(code(LINK), 'homePageWith(page, search)')], [2, 1, 1]);
});

// ── P3 · THE PAGES ───────────────────────────────────────────────────────────

/** What a page that is not there throws: Next's notFound, stood in. */
const NOT_FOUND = new Error('made-up: no such page');
/** The client the layout mounts, stood in: an element of its name. */
const CLIENT = { default: 'answers-client' } as const;

/** The band's own code at an address, drawn over the dates: its band — an element of its name — or nothing. */
function bandAt(address: string | null): Drawn {
  const set = stage(browserWith());
  const banner = set.load(BANNER, {
    'next/navigation': { usePathname: (): string | null => address, useSearchParams: (): URLSearchParams => new URLSearchParams(BAR_SEARCH) },
    '@/components/home/HomeBandButtons': { HideAmounts: 'hide-amounts', ExportReport: 'export-report' }, '@/components/shell/PageBand': { default: 'page-band' }, ...LEAVES,
  });
  set.show(createElement(banner.default as React.ComponentType<Props>, null, 'what the band is handed'));
  return set.page;
}

/** The blog box's own code at an address: what it asked its route for, and whether it drew anything. */
async function blogAt(address: string | null): Promise<{ readonly fetched: readonly string[]; readonly drawn: number; readonly route: unknown }> {
  const browser = browserWith();
  const set = stage(browser);
  const blog = set.load(BLOG, {
    'next/navigation': { usePathname: (): string | null => address }, '@/lib/home/dashboardPages': dashboardPages, '@/lib/home/homeBlog': homeBlog, '@/lib/liveStopWords': liveStopWords,
    '@/components/trip/StopSummaryPanel': { default: 'stop-summary' },
  });
  set.show(createElement(blog.default as React.ComponentType<Props>));
  await settled();
  set.draw();
  return { fetched: browser.notes.fetched, drawn: set.page.kids.length, route: blog.HOME_BLOG_ROUTE };
}

/**
 * The host's own code (HomeStatements.tsx) at an address the test moves, over the page's dates: its five readers stand-ins that note what they
 * are asked and answer some reads; its top and its card elements of their names, each carrying the page it was told.
 */
function hostOn(reads: Reads) {
  const set = stage(browserWith());
  let address: string | null = ANSWERS_HOME;
  const asked: string[] = [];
  const answers = <T,>(name: string, value: T | null) => async (...by: readonly unknown[]): Promise<Read<T>> => {
    asked.push([name, ...by.flat()].join(' '));
    return value === null ? assert.fail(`${name} is not asked on these dates`) : fine(value);
  };
  function HomeTop({ page }: Props): React.ReactElement { return createElement('top-of-the-page', { 'data-page': page }); }
  function HomeReport({ page, state }: Props): React.ReactElement { return createElement('card-of-the-page', { 'data-page': page, 'data-state': (state as { readonly kind: string }).kind }); }
  const host = set.load(HOST, {
    'next/navigation': { usePathname: (): string | null => address, useSearchParams: (): URLSearchParams => new URLSearchParams(BAR_SEARCH) },
    '@/components/home/HomeBalanceSheets': homeBalanceSheets, '@/components/home/HomeStatementCard': homeStatementCard,
    '@/components/home/HomeReport': { default: HomeReport, reportBooksOf: homeReportCard.reportBooksOf }, '@/components/home/HomeTop': { default: HomeTop },
    '@/components/home/balanceSheetReads': { readBalanceSheets: answers('sheets', reads.sheets), readBalanceSheetMonths: answers('month-ends', reads.ends) },
    '@/components/home/statementReads': { readStatements: answers('statements', reads.span), readStatementMonths: answers('months', reads.months) },
    '@/components/workbench/operations/ledger/ledgerReads': { readLedger: answers('time', reads.time) },
    ...LEAVES,
  });
  set.show(createElement(host.default as React.ComponentType<Props>));
  /** The host at an address, every answer landed: the page its top and its card were told, and the card's state — or nothing drawn. */
  const at = async (next: string | null): Promise<readonly unknown[]> => {
    address = next;
    for (let turn = 0; turn < 3; turn += 1) { set.draw(); await settled(); }
    set.draw();
    return set.page.inside.filter(({ tag }) => tag !== 'div').map(({ tag, props }) => [tag, props['data-page'], props['data-state']].filter((held) => held !== undefined).join(' '));
  };
  return { asked, at, page: set.page };
}

test('P3 THE PAGES — the layout draws its children and then the client, once, and no page mounts it; the Dashboard’s page is one mark, and so is each page under it; an address under it that is none of the pages is not found, the Dashboard’s own name and a name in capitals among them; the band is titled by the page at the address, over the same dates, and there is none at an address of no page; the blog box is drawn on the Dashboard and asks its route once, and on no other page is it drawn or anything asked for it; and the host is one component on every page: it tells its top and its card the page, asks each of its five reads once however the pages are walked, and draws nothing at an address that is none of them', async () => {
  // THE LAYOUT: its children first, then the client — once.
  const layout = load(LAYOUT, { '@/components/answers/AnswersClient': CLIENT }, {});
  const over = stage(browserWith());
  over.show(createElement(layout.default as React.ComponentType<Props>, null, createElement('a-page-of-these', { key: 'page' })));
  assert.deepEqual([layout.dynamic, over.page.inside.map(({ tag }) => tag)], ['force-dynamic', ['a-page-of-these', 'answers-client']]);
  assert.deepEqual([LAYOUT, HOME_PAGE, UNDER_PAGE].map((file) => [count(code(file), '<AnswersClient />'), count(code(file), 'AnswersClient')]), [[1, 3], [0, 0], [0, 0]], 'mounted once by the layout, and named by no page');

  // THE PAGES: each one mark. Neither is handed the client, so one that mounted it would not run.
  const marks = stage(browserWith());
  const home = load(HOME_PAGE, {}, {});
  marks.show((home.default as () => React.ReactNode)());
  assert.deepEqual([home.dynamic, marks.page.inside.map(({ tag, props, kids }) => [tag, props, kids])], ['force-dynamic', [['div', { 'data-home-page': 'dashboard' }, []]]]);
  const under = load(UNDER_PAGE, { 'next/navigation': { notFound: (): never => { throw NOT_FOUND; } }, '@/lib/answers': answers, '@/lib/home/dashboardPages': dashboardPages }, {});
  const pageAt = (name: string): Promise<React.ReactNode> => (under.default as (props: Props) => Promise<React.ReactNode>)({ params: Promise.resolve({ page: name }) });
  assert.equal(under.dynamic, 'force-dynamic');
  for (const name of ['statements', 'personal', 'business', 'trading']) {
    marks.show(await pageAt(name));
    assert.deepEqual(marks.page.inside.map(({ tag, props, kids }) => [tag, props, kids]), [['div', { 'data-home-page': name }, []]], name);
  }
  // NOT FOUND: never the Dashboard, nor the page a name looks most like.
  for (const name of ['made-up', 'dashboard', 'Personal', 'STATEMENTS', 'trading ', 'personal%2F', '']) await assert.rejects(() => pageAt(name), (error) => error === NOT_FOUND, JSON.stringify(name));

  // THE BAND AT EACH: its page's name, over the same dates, holding what it is handed between its two buttons.
  const bands = HOME_PAGES.map((page) => bandAt(homePagePath(page)).inside.filter(({ tag }) => tag === 'page-band'));
  assert.deepEqual(bands.map((found) => found.map(({ props }) => props.title)), [[HOME_NAME], ['Statements'], ['Personal'], ['Business'], ['Trading'], ['Travel']]); // DASH-10 (2027-01-02): re-pointed — and the band of the page of your travel, by its page's name
  assert.equal(new Set(bands.map(([band]) => band.props.title)).size, 6, 'no two pages under one name');
  for (const [band] of bands) assert.deepEqual([band.props.line, band.kids.map((kid) => (typeof kid === 'string' ? kid : kid.tag))], [homeBanner.homeBannerLine(BAR), ['hide-amounts', 'what the band is handed', 'export-report']]);
  assert.deepEqual(['/home/made-up', '/home/', '/home/Business', '/made-up', null].map((address) => bandAt(address).inside.length), [0, 0, 0, 0, 0], 'no band at an address of no page');

  // THE BLOG BOX: the Dashboard's alone — and one that is not drawn asks for nothing.
  const onDashboard = await blogAt('/home');
  assert.deepEqual([onDashboard.fetched, onDashboard.drawn, onDashboard.route], [['/api/operations/stop-reels'], 1, '/api/operations/stop-reels']);
  for (const address of ['/home/statements', '/home/personal', '/home/business', '/home/trading', '/home/made-up', '/made-up', null]) {
    const { fetched, drawn } = await blogAt(address);
    assert.deepEqual([fetched, drawn], [[], 0], String(address));
  }

  // THE HOST: one component, told its page by the address; its reads asked once, however the pages are walked.
  const reads = readsOver(FULL);
  const host = hostOn(reads);
  const walked: unknown[] = [];
  for (const page of [...HOME_PAGES, 'business', 'dashboard', 'trading', 'statements', 'personal'] as const) walked.push(await host.at(homePagePath(page)));
  // DASH-10 (2027-01-02): re-pointed — the page of your travel is walked too, the sixth: the host draws its top there, and no card of statements — that page holds none.
  assert.deepEqual(walked, ['dashboard', 'statements', 'personal', 'business', 'trading', 'travel', 'business', 'dashboard', 'trading', 'statements', 'personal'].map((page) => (page === 'travel' ? [`top-of-the-page ${page}`] : [`top-of-the-page ${page}`, `card-of-the-page ${page} ok`])));
  assert.deepEqual([...host.asked].sort(byText), ['month-ends 2046-02-01 2046-04-20', 'months 2046-02-01 2046-04-20', 'sheets 2046-01-31 2046-04-20', 'statements 2046-02-01 2046-04-20', 'time 2046-02-01 2046-05-31']);
  // AN ADDRESS OF NONE: nothing — never another page in its place — and the page it came from is drawn again when the reader is back.
  for (const address of ['/home/made-up', '/home/', '/home/Personal', null]) assert.deepEqual([await host.at(address), host.page.inside.length], [[], 0], String(address));
  assert.deepEqual([await host.at('/home/trading'), host.asked.length], [['top-of-the-page trading', 'card-of-the-page trading ok'], 5]);
});

// ── P4 · THE FOUR NUMBERS ────────────────────────────────────────────────────

/** A row of a statement the card draws, by its name: its figure in the place of one kind — the main one, unless another is named. */
function figureOf(state: CardState<Report>, name: string, kind: ReportPlace['kind'] = 'main'): ReportFigure {
  const report = rowsOf(state);
  const found = report.rows.flatMap((row) => [row, ...row.lines]).filter((row) => row.name === name);
  assert.equal(found.length, 1, `one row ${name}`);
  return found[0].places[report.places.findIndex((place) => place.kind === kind)];
}
/** What a figure of the statements holds in cents — one that holds none fails. */
const centsOf = ({ cents, text }: ReportFigure): number => (cents === null ? assert.fail(`${text} holds no cents`) : cents);
const money = (cents: number): string => functionalCurrency.functionalMoneyWords(cents);
/** A top's numbers as they are said: each its key, its value, and what stands under it — the figure first, when there is one. */
const saidBy = ({ cards }: BookTopState): string[] => cards.map(({ number, state }) => {
  const { value, under } = okOf(state);
  return `${number.key} ${value} · ${under.figure === null ? '' : `${under.figure} `}${under.words}`;
});
/** One card of a top, by its number's key. */
const cardOf = ({ cards }: BookTopState, key: string): TopCard => { const found = cards.filter(({ number }) => number.key === key); assert.equal(found.length, 1, `one number ${key}`); return okOf(found[0].state); };
/** The days of a top's chart. */
const daysOf = ({ chart }: BookTopState): readonly WorthDay[] => { const days = okOf(chart); return days === null ? assert.fail('the chart holds no day') : days; };

/** A made-up figure, a made-up total of a statement, and a made-up income statement of some totals over two months. */
const madeUp = (cents: number | null): ReportFigure => ({ cents, text: cents === null ? BLANK : `made-up ${cents}`, lean: null });
const MADE_UP_PLACES: readonly ReportPlace[] = [{ head: 'Made-up plan', kind: 'plan' }, { head: 'Made-up actual', kind: 'main' }, { head: 'Made-up variance', kind: 'apart' }];
const totalOf = (name: string, months: readonly (number | null)[], actual: number | null, variance: number | null): ReportRow =>
  ({ kind: 'total', key: name, name, months: months.map(madeUp), places: [madeUp(null), madeUp(actual), madeUp(variance)], trend: [], ask: null, lines: [] });
const statementOf = (...rows: ReportRow[]): Report => ({ nothing: null, months: rows.length === 0 ? [] : rows[0].months.map((_, i) => `Made-up month ${i + 1}`), places: MADE_UP_PLACES, rows, note: 'Made-up note' });
/** What stands under one side of a made-up statement whose total is that far from its plan; the other side's is far from it. */
const underOf = (side: 'in' | 'out', variance: number | null): string => {
  const { figure, lean, words } = sideCardOf(side, [statementOf(totalOf('Made-up in', [1, 2], 3, side === 'in' ? variance : 77_700), totalOf('Made-up out', [4, 5], 9, side === 'out' ? variance : 77_700))], 'Made-up none').under;
  assert.equal(lean, null, 'the amount leans no way');
  return `${figure === null ? '' : `${figure} `}${words}`;
};

test('P4 THE FOUR NUMBERS — each book’s four, by name and in order, and what each opens; every value is its statement’s own row, or the last day of its page’s chart; what is under what came in and what went out: over, under and on its plan and with none, to the dollar at 49 and at 50 cents, and with its cents under a dollar; two business books are added, and a statement with one total or three is refused by name; what was realized is what was won less what was lost, costs left out, and does not wait for its trades, which are said read, still being read, not read and none; with no book of a kind its page says so in words; dates with no books day say that; Open P&L is never an amount; and each small line runs from its first figure to its last, through 49 at most', () => {
  // THE NUMBERS, BY NAME.
  assert.deepEqual(HOME_BOOKS.map((book) => BOOK_NUMBERS[book].map(({ key, name, opens }) => `${key} · ${name} · ${opens}`)), [
    ['in · Income · came in', 'out · Spending · went out', 'left · Net savings · income', 'cash · Cash on hand · balance'],
    ['in · Revenue · came in', 'out · Expenses · went out', 'left · Net profit · income', 'cash · Cash on hand · balance'],
    ['equity · Account equity · balance', 'realized · Realized P&L · income', 'open · Open P&L · nothing', 'left · Net trading P&L · income'],
  ]);
  for (const book of HOME_BOOKS) {
    for (const { key, rule, opens } of BOOK_NUMBERS[book]) assert.ok(rule.endsWith('.') && rule.length > 40 && (REPORT_ASKS as readonly string[]).includes(opens), `${book} ${key}`);
    assert.equal(BOOK_NUMBERS[book].filter(({ key }) => key === 'left')[0].rule, TOP_CARDS[book].rule, 'what is left is worked as the Dashboard works it');
  }
  assert.deepEqual([[...BOOK_SIDES], REALIZED_WORDS, MOST_LINE_POINTS], [['in', 'out'], 'Realized P&L', 49]);
  assert.deepEqual([NO_PLAN_WORDS, ON_PLAN_WORDS, VS_PLAN_WORDS, OVER_PLAN_WORDS, UNDER_PLAN_WORDS, CLOSING_BALANCE_WORDS, NET_OF_MARGIN_WORDS, NO_LIVE_PRICES_WORDS],
    ['No plan', 'On plan', 'vs plan', 'over plan', 'under plan', 'Closing balance', 'Net of margin', 'No live prices yet']);

  // EVERY BOOK: two Business books, yours, and two Trading ones. Your plan is the wages, the rent and the groceries.
  const full = readsOver(FULL);
  const report = reportOver(full);
  const [yours, otter, heron, desks] = ['Personal', 'Otter works', 'Heron yard', 'Trading'].map((word) => bookOf(report, word).statements);

  // PERSONAL: the totals of your Personal income statement, and your own linked account on the chart's last day.
  const personal = bookTopOver('personal', full);
  assert.deepEqual(saidBy(personal), ['in $5,000.00 · +$500 vs plan', 'out $2,300.00 · $50 over plan', 'left $2,700.00 · 54.0% saved', 'cash $8,890.00 · Closing balance']);
  assert.deepEqual(
    [cardOf(personal, 'in').value, cardOf(personal, 'out').value, cardOf(personal, 'left').value, cardOf(personal, 'cash').value],
    [figureOf(yours.income, 'Total income').text, figureOf(yours.income, 'Total expenses').text, figureOf(yours.income, 'Net savings').text, figureOf(yours.balance, 'Wren checking').text],
    'each its statement’s own row',
  );
  assert.deepEqual([centsOf(figureOf(yours.income, 'Total income', 'apart')), centsOf(figureOf(yours.income, 'Total expenses', 'apart'))], [50_000, -5_000], 'and the variance its row reads');
  // What is under a number is a figure and its words apart: the amount goes when amounts are hidden, and the words stay.
  assert.deepEqual([cardOf(personal, 'in').under, cardOf(personal, 'out').under], [{ figure: '+$500', lean: null, words: 'vs plan' }, { figure: '$50', lean: null, words: 'over plan' }]);
  assert.deepEqual(hiddenBookTopOf(personal).cards.map(({ state }) => okOf(state)).map(({ value, under, line }) => [value, under.figure, under.words, line.length]),
    [[HIDDEN_WORDS, HIDDEN_WORDS, 'vs plan', 0], [HIDDEN_WORDS, HIDDEN_WORDS, 'over plan', 0], [HIDDEN_WORDS, HIDDEN_WORDS, 'saved', 0], [HIDDEN_WORDS, null, 'Closing balance', 0]]);

  // BUSINESS: both books added — the Otter works' 2,700.00 and 1,400.00 and the Heron yard's 900.00 and 350.00 — and the one linked account.
  const business = bookTopOver('business', full);
  assert.deepEqual(saidBy(business), ['in $3,600.00 · No plan', 'out $1,750.00 · No plan', 'left $1,850.00 · 51.4% margin', 'cash $4,300.00 · Closing balance']);
  const both = (name: string): string => money(centsOf(figureOf(otter.income, name)) + centsOf(figureOf(heron.income, name)));
  assert.deepEqual([cardOf(business, 'in').value, cardOf(business, 'out').value, cardOf(business, 'left').value, cardOf(business, 'cash').value],
    [both('Total revenue'), both('Total expenses'), both('Net profit'), figureOf(otter.balance, 'Otter checking').text]);
  assert.deepEqual([figureOf(otter.income, 'Total revenue').text, figureOf(heron.income, 'Total revenue').text, figureOf(otter.income, 'Total expenses').text, figureOf(heron.income, 'Total expenses').text],
    ['$2,700.00', '$900.00', '$1,400.00', '$350.00']);

  // TRADING: the two desks' equity; 700.00 and 100.00 won less 200.00 lost, the 60.00 of costs left out; and no price to stand on.
  const trading = bookTopOver('trading', full);
  assert.deepEqual(saidBy(trading), ['equity $5,180.00 · Net of margin', 'realized +$600.00 · 3 closed trades', 'open — · No live prices yet', 'left +$540.00 · 66.7% win rate, 3 trades']);
  const won = centsOf(figureOf(desks.income, 'Trading gains · Pike desk')) + centsOf(figureOf(desks.income, 'Trading gains · Rook desk'));
  const lostBy = centsOf(figureOf(desks.income, 'Trading losses · Pike desk'));
  assert.deepEqual([won, lostBy, centsOf(figureOf(desks.income, 'Total losses & fees')), centsOf(figureOf(desks.income, 'Net trading P&L'))], [80_000, 20_000, 26_000, 54_000]);
  assert.deepEqual([cardOf(trading, 'equity').value, cardOf(trading, 'realized').value, cardOf(trading, 'left').value],
    [figureOf(desks.balance, 'Total equity').text, `+${money(won - lostBy)}`, `+${figureOf(desks.income, 'Net trading P&L').text}`]);

  // OPEN P&L: the long dash and its words — on every set of books, on dates with nothing in them, and hidden. Never an amount.
  assert.deepEqual(OPEN_CARD, { value: BLANK, under: { figure: null, lean: null, words: 'No live prices yet' }, line: [] });
  const everyOpen = [full, readsOver(PLAIN), readsOver(ALONE), readsOver(NO_CASH), readsOver(FULL, { bar: AHEAD })].map((reads) => cardOf(bookTopOver('trading', reads), 'open'));
  assert.deepEqual(everyOpen, [OPEN_CARD, OPEN_CARD, OPEN_CARD, OPEN_CARD, OPEN_CARD]);
  assert.deepEqual([cardOf(hiddenBookTopOf(trading), 'open'), /\d/.test(JSON.stringify(OPEN_CARD))], [OPEN_CARD, false]);

  // THE PLAN, UNDER WHAT CAME IN AND WHAT WENT OUT. One business book can keep a plan: 2,000.00 of pots, 500.00 of clay, 950.00 of studio.
  const plain = readsOver(PLAIN, { plan: ONE_COMPANY_PLAN });
  assert.deepEqual(saidBy(bookTopOver('business', plain)), ['in $2,700.00 · +$700 vs plan', 'out $1,400.00 · $50 under plan', 'left $1,300.00 · 48.1% margin', 'cash $4,300.00 · Closing balance']);
  assert.deepEqual(saidBy(bookTopOver('trading', plain)), ['equity $4,495.00 · Net of margin', 'realized +$500.00 · 2 closed trades', 'open — · No live prices yet', 'left +$455.00 · 50.0% win rate, 2 trades']);
  // With none and on it; more and less than planned; to the dollar, half up; and under a dollar, its cents.
  assert.deepEqual(
    [null, 0, 50_000, -50_000, 23_349, 23_350, 23_399, 23_400, 100, 149, 150, -149, -150, 99, 50, 49, 1, -1, -49, -50, -99, -100, 123_456_750].map((variance) => underOf('in', variance)),
    ['No plan', 'On plan', '+$500 vs plan', '-$500 vs plan', '+$233 vs plan', '+$234 vs plan', '+$234 vs plan', '+$234 vs plan', '+$1 vs plan', '+$1 vs plan', '+$2 vs plan', '-$1 vs plan', '-$2 vs plan',
      '+$0.99 vs plan', '+$0.50 vs plan', '+$0.49 vs plan', '+$0.01 vs plan', '-$0.01 vs plan', '-$0.49 vs plan', '-$0.50 vs plan', '-$0.99 vs plan', '-$1 vs plan', '+$1,234,568 vs plan'],
  );
  assert.deepEqual(
    [null, 0, 5_000, -5_000, 23_349, 23_350, -23_349, -23_350, 99, 50, 49, -49, -50, -99, 100, -100].map((variance) => underOf('out', variance)),
    ['No plan', 'On plan', '$50 under plan', '$50 over plan', '$233 under plan', '$234 under plan', '$233 over plan', '$234 over plan',
      '$0.99 under plan', '$0.50 under plan', '$0.49 under plan', '$0.49 over plan', '$0.50 over plan', '$0.99 over plan', '$1 under plan', '$1 over plan'],
  );

  // SEVERAL STATEMENTS ARE ADDED, place by place, through what is known: a month one of them did not read, and a plan one of them does not hold.
  const first = statementOf(totalOf('Made-up in', [100, 200], 300, 40), totalOf('Made-up out', [10, 20], 30, null));
  const second = statementOf(totalOf('Made-up in', [1_000, null], 1_000, null), totalOf('Made-up out', [null, null], null, null));
  assert.deepEqual(sideCardOf('in', [first, second], 'Made-up none'), { value: money(1_300), under: { figure: '+$0.40', lean: null, words: 'vs plan' }, line: [0, 1_100, 1_300] });
  assert.deepEqual(sideCardOf('out', [first, second], 'Made-up none'), { value: money(30), under: { figure: null, lean: null, words: 'No plan' }, line: [0, 10, 30] });
  assert.deepEqual(sideCardOf('out', [second], 'Made-up none'), { value: BLANK, under: { figure: null, lean: null, words: 'No plan' }, line: [] }, 'a total that is not known is the long dash, never nothing in cents');
  assert.deepEqual(sideCardOf('in', [first, second, first], 'Made-up none').value, money(1_600));
  // With no statement: the long dash, and the words it is handed.
  for (const side of BOOK_SIDES) assert.deepEqual(sideCardOf(side, [], 'Made-up none'), { value: BLANK, under: { figure: null, lean: null, words: 'Made-up none' }, line: [] });
  // A STATEMENT THAT HOLDS ANY OTHER NUMBER OF TOTALS IS REFUSED, and so is one that is words alone, and months that do not line up.
  const one = totalOf('Made-up in', [1, 2], 3, 4);
  for (const [holds, totals] of [[0, []], [1, [one]], [3, [one, one, one]]] as const) {
    for (const side of BOOK_SIDES) assert.deepEqual(refusedBy(() => sideCardOf(side, [first, statementOf(...totals)], 'Made-up none')), ['HomeTopError', 'no-row', `the income statement holds ${holds} totals, not the two of what came in and what went out`]);
  }
  assert.deepEqual(refusedBy(() => sideCardOf('in', [{ nothing: 'Made-up words alone' }], 'Made-up none')), ['HomeTopError', 'no-row', 'the income statement holds 0 totals, not the two of what came in and what went out']);
  assert.deepEqual(refusedBy(() => sideCardOf('out', [first, statementOf(totalOf('Made-up in', [1, 2, 3], 6, null), totalOf('Made-up out', [1, 2, 3], 6, null))], 'Made-up none')),
    ['HomeTopError', 'no-row', 'one income statement holds 2 months, and another 3']);
  // A refusal is the card's own, in words: the other numbers of the page still stand.
  assert.deepEqual(refusedBy(() => cashCardOf([])), ['HomeTopError', 'no-row', 'the chart holds no day']);
  assert.deepEqual(refusedBy(() => equityCardOf([])), ['HomeTopError', 'no-row', 'the chart holds no day']);

  // WHAT WAS REALIZED DOES NOT WAIT FOR ITS TRADES: they are the words under it — still being read, not read and why, one, and none.
  const waiting = bookTopOver('trading', full, { entries: null });
  assert.deepEqual(saidBy(waiting), ['equity $5,180.00 · Net of margin', 'realized +$600.00 · Reading your trades…', 'open — · No live prices yet', 'left +$540.00 · Reading your trades…']);
  assert.deepEqual([cardOf(waiting, 'realized').under.words, cardOf(waiting, 'realized').line], [READING_TRADES_WORDS, [0, 70_000, 60_000, 60_000]]);
  const notRead = cardOf(bookTopOver('trading', full, { entries: lost('Made-up: the trades were not read') }), 'realized');
  assert.deepEqual(notRead, { value: '+$600.00', under: { figure: null, lean: null, words: TRADES_NOT_READ_WORDS, why: 'Made-up: the trades were not read' }, line: [0, 70_000, 60_000, 60_000] });
  assert.deepEqual([TRADES_NOT_READ_WORDS, NO_CLOSED_TRADES_WORDS, closedTradesWords(1), closedTradesWords(2), closedTradesWords(0)], ['Trades not read', 'No closed trades', '1 closed trade', '2 closed trades', '0 closed trades']);
  // One desk that closed one trade above; one month in which a desk closed one below — no plus before it, and no line within one month.
  assert.deepEqual(saidBy(bookTopOver('trading', readsOver([WREN, ROOK]))), ['equity $685.00 · Net of margin', 'realized +$100.00 · 1 closed trade', 'open — · No live prices yet', 'left +$45.00 · 100.0% win rate, 1 trade']);
  const march = bookTopOver('trading', readsOver(PLAIN, { bar: { from: '2046-03-01', to: '2046-03-31' } }));
  assert.deepEqual(saidBy(march), ['equity $4,495.00 · Net of margin', 'realized -$200.00 · 1 closed trade', 'open — · No live prices yet', 'left -$205.00 · 0.0% win rate, 1 trade']);
  assert.deepEqual([cardOf(march, 'realized').line, cardOf(march, 'equity').line.length, daysOf(march).length], [[], 32, 32], 'and within 49 days the small line is every day');
  // A desk that closed none: it was charged on its margin, and that is a cost.
  const noCash = readsOver(NO_CASH);
  assert.deepEqual(saidBy(bookTopOver('trading', noCash)), ['equity $493.00 · Net of margin', 'realized $0.00 · No closed trades', 'open — · No live prices yet', 'left -$47.00 · No closed trades']);
  // realizedCardOf itself, over your own statement: the words it is handed, and the words of trades that are there to count.
  const { yours: statement } = statementsOver(full);
  assert.deepEqual([null, 'Made-up why', { count: 0, won: 0 }, { count: 1, won: 0 }, { count: 7, won: 7 }].map((trades) => realizedCardOf(statement, trades)).map(({ value, under }) => [value, under.words, under.why]),
    [['+$600.00', 'Reading your trades…', undefined], ['+$600.00', 'Trades not read', 'Made-up why'], ['+$600.00', 'No closed trades', undefined], ['+$600.00', '1 closed trade', undefined], ['+$600.00', '7 closed trades', undefined]]);

  // NO BOOK OF A KIND: said in words, on its own page. Yours alone paid for market data, which is a cost of trading.
  const alone = readsOver(ALONE);
  const [noBusiness, noTrading] = [bookTopOver('business', alone), bookTopOver('trading', alone)];
  assert.deepEqual([noBusiness.none, noTrading.none, bookTopOver('personal', alone).none], [NO_BUSINESS_BOOK_WORDS, NO_TRADING_BOOK_WORDS, NOTHING_IN_DATES_WORDS]);
  assert.deepEqual(saidBy(noBusiness), ['in — · No business book yet', 'out — · No business book yet', 'left — · No business book yet', 'cash — · No business book yet']);
  assert.deepEqual(saidBy(noTrading), ['equity — · No trading book yet', 'realized $0.00 · No closed trades', 'open — · No live prices yet', 'left -$40.00 · No closed trades']);
  assert.deepEqual([okOf(noBusiness.chart), okOf(noTrading.chart), noBusiness.cards.flatMap(({ state }) => okOf(state).line)], [null, null, []]);
  assert.deepEqual(saidBy(bookTopOver('personal', alone)), saidBy(personal), 'your own page stands whatever other books you keep');
  // No bank account linked: the cash of a page whose cash is a linked account says so, and the desks' cash is not one.
  const unlinked = readsOver(FULL, { bank: [] });
  assert.deepEqual([cardOf(bookTopOver('personal', unlinked), 'cash'), cardOf(bookTopOver('business', unlinked), 'cash')].map(({ value, under, line }) => [value, under.words, line]), [[BLANK, NO_BANK_LINKED_WORDS, []], [BLANK, NO_BANK_LINKED_WORDS, []]]);
  assert.deepEqual(saidBy(bookTopOver('trading', unlinked)), saidBy(trading));

  // DATES WITH NO BOOKS DAY: the statements' rows as they are drawn, and in place of a last day the words that nothing is in the dates.
  const ahead = readsOver(FULL, { bar: AHEAD });
  const later = HOME_BOOKS.map((book) => bookTopOver(book, ahead));
  assert.deepEqual(later.map(saidBy), [
    ['in $0.00 · No plan', 'out $0.00 · No plan', 'left $0.00 · No income', 'cash — · Nothing in these dates'],
    ['in $0.00 · No plan', 'out $0.00 · No plan', 'left $0.00 · No revenue', 'cash — · Nothing in these dates'],
    ['equity — · Nothing in these dates', 'realized $0.00 · No closed trades', 'open — · No live prices yet', 'left $0.00 · No closed trades'],
  ]);
  assert.deepEqual(later.map(({ none, chart, cards }) => [none, okOf(chart), cards.flatMap(({ state }) => okOf(state).line)]), [[NOTHING_IN_DATES_WORDS, null, []], [NOTHING_IN_DATES_WORDS, null, []], [NOTHING_IN_DATES_WORDS, null, []]]);
  assert.equal(cardOf(later[0], 'in').value, figureOf(bookOf(reportOver(ahead), 'Personal').statements.income, 'Total income').text);

  // WHILE A READ IS OUT, AND WHEN ONE FAILED: each number waits for what it is read of, and for nothing else.
  const kinds = (top: BookTopState): string => top.cards.map(({ state }) => state.kind).join(' ');
  assert.deepEqual(HOME_BOOKS.map((book) => kinds(bookTopOver(book, full, { statements: { kind: 'reading' } }))), ['reading reading reading ok', 'reading reading reading ok', 'ok reading ok reading']);
  assert.deepEqual(HOME_BOOKS.map((book) => kinds(bookTopOver(book, full, { moves: null }))), ['ok ok ok reading', 'ok ok ok reading', 'reading ok ok ok']);
  assert.deepEqual(HOME_BOOKS.map((book) => kinds(bookTopOver(book, full, { sheets: null }))), ['ok ok ok reading', 'ok ok ok reading', 'reading ok ok ok']);
  const daysLost = bookTopOver('business', full, { moves: lost('Made-up: the days were not read') });
  assert.deepEqual([kinds(daysLost), daysLost.cards[3].state, daysLost.chart], ['ok ok ok failed', failedBy('Made-up: the days were not read'), failedBy('Made-up: the days were not read')]);

  // EACH SMALL LINE. A number of the statements runs from nothing to what it came to, a point for each month that was read: February, March, April.
  const ends = (top: BookTopState, key: string): readonly number[] => { const { line } = cardOf(top, key); return [line.length, line[0], line[line.length - 1]]; };
  assert.deepEqual([cardOf(personal, 'in').line, cardOf(personal, 'out').line, cardOf(personal, 'left').line], [[0, 500_000, 500_000, 500_000], [0, 203_000, 218_000, 230_000], [0, 297_000, 282_000, 270_000]]);
  assert.deepEqual([cardOf(business, 'in').line, cardOf(business, 'out').line, cardOf(business, 'left').line], [[0, 330_000, 330_000, 360_000], [0, 60_000, 175_000, 175_000], [0, 270_000, 155_000, 185_000]]);
  assert.deepEqual([cardOf(trading, 'realized').line, cardOf(trading, 'left').line, cardOf(trading, 'open').line], [[0, 70_000, 60_000, 60_000], [0, 66_000, 55_500, 54_000], []]);
  // A number of the chart's last day runs from the day before the dates to their last: 80 days here, so 49 of them, evenly among them.
  const among = (days: readonly WorthDay[], pick: (day: WorthDay) => number | null): (number | null)[] => Array.from({ length: 49 }, (_, at) => pick(days[Math.round((at * (days.length - 1)) / 48)]));
  for (const [top, key, pick] of [[personal, 'cash', (day: WorthDay) => day.cash], [business, 'cash', (day: WorthDay) => day.cash], [trading, 'equity', (day: WorthDay) => day.worth]] as const) {
    const days = daysOf(top);
    assert.deepEqual([days.length, days[0].day, days[79].day, ends(top, key)], [80, '2046-01-31', '2046-04-20', [49, pick(days[0]), pick(days[79])]], key);
    assert.deepEqual(cardOf(top, key).line, among(days, pick), key);
  }
  assert.deepEqual([ends(personal, 'cash'), ends(business, 'cash'), ends(trading, 'equity')], [[49, 600_000, 889_000], [49, 300_000, 430_000], [49, 460_000, 518_000]]);
  // The second point is the day the wages came, 2 February, and the third the day the rent went: every day is not drawn, and none is made up.
  assert.deepEqual(cardOf(personal, 'cash').line.slice(0, 4), [600_000, 1_100_000, 920_000, 920_000]);
  // cashCardOf and equityCardOf themselves, over made-up days: the last day's figure, every day within 49 and 49 past them.
  const made = (count: number): WorthDay[] => Array.from({ length: count }, (_, i) => ({ day: shiftDay('2046-06-01', i), worth: 1_000 + i, cash: 50 + i, assets: 2_000 + i }));
  assert.deepEqual([1, 2, 48, 49, 50, 51, 97, 400].map((length) => { const { value, line } = cashCardOf(made(length)); return [value, line.length, line[0], line[line.length - 1]]; }),
    [[money(50), 1, 50, 50], [money(51), 2, 50, 51], [money(97), 48, 50, 97], [money(98), 49, 50, 98], [money(99), 49, 50, 99], [money(100), 49, 50, 100], [money(146), 49, 50, 146], [money(449), 49, 50, 449]]);
  assert.deepEqual(equityCardOf(made(97)), { value: money(1_096), under: { figure: null, lean: null, words: 'Net of margin' }, line: Array.from({ length: 49 }, (_, at) => 1_000 + 2 * at) });
  assert.deepEqual(cashCardOf(made(50)).line.slice(0, 26), [50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 75, 76], 'one day of fifty is left out, in the middle');
  // In place of days: null, the words that nothing is in the dates; words, themselves; a day with no cash, that no bank account is linked.
  assert.deepEqual([cashCardOf(null), equityCardOf(null), cashCardOf('Made-up words'), equityCardOf('Made-up words'), cashCardOf(made(3).map((day, i) => (i === 1 ? { ...day, cash: null } : day)))].map(({ value, under, line }) => [value, under, line]),
    [NOTHING_IN_DATES_WORDS, NOTHING_IN_DATES_WORDS, 'Made-up words', 'Made-up words', NO_BANK_LINKED_WORDS].map((words) => [BLANK, wordsAlone(words), []]));

  // The leaf is pure, and says every amount through the books' own words.
  assert.deepEqual(['readFileSync', 'fetch(', 'Date.now', 'new Date', 'Math.random', 'process.env', 'prisma', 'toFixed', 'toLocaleString', 'Intl.'].filter((piece) => code(BOOK_TOP_LEAF).includes(piece)), []);
});

// ── P5 · THE CHART OF EACH BOOK ──────────────────────────────────────────────

/** What some accounts hold at the end of a day, worked straight from the entries: every line of theirs through that day, signed as its statement signs it. */
const heldOn = (day: string, counts: (own: Account) => boolean): number =>
  ENTRIES.filter((each) => each.day <= day).flatMap(({ lines }) => lines).filter(([own]) => counts(own)).reduce((sum, [own, cents]) => sum + signed(own, cents), 0);
/** Every day from one through another. */
const everyDay = (from: string, through: string): string[] => { const days: string[] = []; for (let day = from; day <= through; day = shiftDay(day, 1)) days.push(day); return days; };
/**
 * A chart's days, the second way: for each day from the one before the dates through today, what the counted books of some own less what they
 * owe, what they own, and what the accounts that are cash hold — null with no cash to say.
 */
const secondWay = (books: readonly BookRef[], counted: (book: BookRef) => boolean, cash: readonly Account[] | null): WorthDay[] => everyDay('2046-01-31', TODAY).map((day) => {
  const of = (kind: Kind): number => heldOn(day, (own) => books.includes(own.book) && counted(own.book) && own.kind === kind);
  return { day, worth: of('asset') - of('liability'), cash: cash === null ? null : heldOn(day, (own) => cash.includes(own)), assets: of('asset') };
});
const everyBook = (): boolean => true;
const ofType = (type: string) => (book: BookRef): boolean => book.type === type;
/** A chart's first day and its last, as three figures each: worth, cash, what is owned. */
const endsOf = (days: readonly WorthDay[] | null): unknown => (days === null ? null : [days[0], days[days.length - 1]].map(({ day, worth, cash, assets }) => [day, worth, cash, assets]));
/** The chart a page draws: its name, what its list offers, and what it says — its figure and its change, or the words in their place. */
function chartOn(home: Home): { readonly name: unknown; readonly offers: readonly string[]; readonly says: readonly string[]; readonly pick: (measure: string) => void; readonly rule: () => string[] } {
  const chart = (): Drawn => home.one('[data-worth-chart]');
  return {
    name: chart().props['aria-label'],
    offers: wordsIn(chart(), 'option'),
    says: [...chart().all('[data-worth-total]').flatMap((total) => [total.own, ...wordsIn(total, '[data-worth-change]')]), ...wordsIn(chart(), '.fr-none')],
    pick: (measure) => home.tell(home.one('select', chart()), 'onChange', { target: { value: measure } }),
    /** How it is worked, as its panel says it: opened, read and shut. */
    rule: () => {
      home.press('How this is worked out', chart());
      const said = wordsIn(home.panel('worth-rule'), '.fr-said');
      home.press('Close', home.panel('worth-rule'));
      return said;
    },
  };
}

test('P5 THE CHART OF EACH BOOK — every day of each book’s chart is what the entries themselves come to through that day, worked a second way; Personal’s worth is every book’s and its cash its own book’s; Business counts its books alone, and of their cash the linked account; Trading counts both desks, and its cash is their Trading Cash accounts, tied to no bank; a desk with no line on that account has nothing in it, said in cents and never as no bank account; a book whose days do not come to its balance sheet is refused by the account’s name, and the chart of a book that does not count it is still drawn; a page with no book of its kind says so where the chart would stand; and the Dashboard’s days are what they were', async () => {
  // WHAT EACH CHART COUNTS, AND WHAT IT OFFERS.
  assert.deepEqual(BOOK_WORD_OF, { personal: 'Personal', business: 'Business', trading: 'Trading' });
  assert.deepEqual((['dashboard', ...HOME_BOOKS] as const).map((owner) => { const { worth, cash, cashIs, noCash, measures } = WORTH_SCOPES[owner]; return [worth, cash, cashIs, noCash, measures.map(({ key, name }) => `${key} ${name}`)]; }), [
    [null, null, 'linked', NO_LINKED_CASH_WORDS, ['worth Net worth', 'cash Cash on hand', 'assets Total assets']],
    [null, 'Personal', 'linked', 'No bank account linked', ['worth Net worth', 'cash Cash balance']],
    ['Business', 'Business', 'linked', 'No bank account linked', ['worth Business equity', 'cash Cash balance']],
    ['Trading', 'Trading', 'trading cash', null, ['worth Trading equity', 'cash Cash balance']],
  ]);
  assert.equal(NO_BANK_LINKED_WORDS, 'No bank account linked');
  assert.deepEqual(WORTH_SCOPES.dashboard.measures, (['worth', 'cash', 'assets'] as const).map((key) => ({ key, ...WORTH_MEASURES[key] })), 'the Dashboard’s three, as they were');
  for (const book of HOME_BOOKS) for (const { key, rule } of WORTH_SCOPES[book].measures) assert.deepEqual([worthMeasureOf(book, key).rule, rule.endsWith(' at the end of each day. The change is from the day before these dates.')], [rule, true], `${book} ${key}`);
  assert.deepEqual(HOME_BOOKS.map((book) => refusedBy(() => worthMeasureOf(book, 'assets'))), HOME_BOOKS.map((book) => ['WorthChartError', 'no-measure', `the chart of ${book} offers no assets`]));

  // EVERY DAY, THE SECOND WAY. Eighty of them: the day before the dates, then 1 February through today.
  const full = readsOver(FULL);
  const moves = full.moves === null ? assert.fail('the days were read') : full.moves;
  const chartOf = (book: HomeBook, reads: Reads = full, moved: BalanceMovesRead | null = reads.moves): readonly WorthDay[] | null => bookDaysOf(book, moved === null ? assert.fail('the days were read') : moved, reads.sheets, reads.days);
  const [personal, business, trading] = HOME_BOOKS.map((book) => chartOf(book));
  assert.deepEqual([personal, business, trading].map((days) => (days === null ? 0 : days.length)), [80, 80, 80]);
  assert.deepEqual(personal, secondWay(FULL, everyBook, [W_CASH]), 'Personal: every book owned and owed, and the cash of its own linked account');
  assert.deepEqual(business, secondWay(FULL, ofType('sole_prop'), [O_CASH]), 'Business: its two books, and the one linked account among them');
  assert.deepEqual(trading, secondWay(FULL, ofType('trading'), [P_CASH, R_CASH]), 'Trading: both desks, and their two Trading Cash accounts');
  // And by hand, the day before the dates and the last of them.
  assert.deepEqual([personal, business, trading].map(endsOf), [
    [['2046-01-31', 1_430_000, 600_000, 1_510_000], ['2046-04-20', 1_939_000, 889_000, 2_043_500]],
    [['2046-01-31', 420_000, 300_000, 420_000], ['2046-04-20', 605_000, 430_000, 605_000]],
    [['2046-01-31', 460_000, 450_000, 490_000], ['2046-04-20', 518_000, 509_500, 549_500]],
  ]);
  // A day in the middle: 12 March, when the Pike desk closed a trade below and the Otter works had paid for its studio.
  const onDay = (days: readonly WorthDay[] | null, day: string): unknown => (days === null ? null : days.filter((each) => each.day === day).map(({ worth, cash, assets }) => [worth, cash, assets]));
  assert.deepEqual([personal, business, trading].map((days) => onDay(days, '2046-03-12')), [[[1_913_000, 901_000, 2_016_000]], [[575_000, 400_000, 575_000]], [[510_000, 500_000, 540_000]]]);

  // THE DASHBOARD'S DAYS, AS THEY WERE: every book, and every linked account.
  const dashboard = worthDaysOf(moves, full.sheets, full.days);
  assert.deepEqual(dashboard, secondWay(FULL, everyBook, [W_CASH, O_CASH]));
  assert.deepEqual(endsOf(dashboard), [['2046-01-31', 1_430_000, 900_000, 1_510_000], ['2046-04-20', 1_939_000, 1_319_000, 2_043_500]]);
  assert.deepEqual(okOf(homeTopStateOf(inputOver(full)).chart), dashboard);
  // Personal's worth is the Dashboard's on every day, and ends on its balance sheet; its cash is not the Dashboard's.
  const report = reportOver(full);
  assert.deepEqual(personal === null ? null : personal.map(({ worth, assets }) => [worth, assets]), dashboard.map(({ worth, assets }) => [worth, assets]));
  assert.deepEqual([money(1_939_000), money(518_000)], [figureOf(bookOf(report, 'Personal').statements.balance, 'Total net worth').text, figureOf(bookOf(report, 'Trading').statements.balance, 'Total equity').text]);
  assert.equal(money(605_000), money(centsOf(figureOf(bookOf(report, 'Otter works').statements.balance, 'Total equity')) + centsOf(figureOf(bookOf(report, 'Heron yard').statements.balance, 'Total equity'))));
  assert.equal(money(509_500), figureOf(bookOf(report, 'Trading').statements.cash, 'Closing cash').text, 'and the desks’ cash is what their cash flow closes on');

  // FEWER BOOKS: one of each kind; yours alone, which has no book of the other two kinds.
  const plain = readsOver(PLAIN);
  assert.deepEqual(HOME_BOOKS.map((book) => chartOf(book, plain)), [secondWay(PLAIN, everyBook, [W_CASH]), secondWay(PLAIN, ofType('sole_prop'), [O_CASH]), secondWay(PLAIN, ofType('trading'), [P_CASH])]);
  const alone = readsOver(ALONE);
  assert.deepEqual([chartOf('personal', alone), chartOf('business', alone), chartOf('trading', alone)], [secondWay(ALONE, everyBook, [W_CASH]), null, null]);
  // No bank account linked: no cash to say where cash is a linked account — and the desks' cash stands on no link.
  const unlinked = readsOver(FULL, { bank: [] });
  assert.deepEqual(HOME_BOOKS.map((book) => chartOf(book, unlinked)), [secondWay(FULL, everyBook, null), secondWay(FULL, ofType('sole_prop'), null), secondWay(FULL, ofType('trading'), [P_CASH, R_CASH])]);

  // A TRADING CASH ACCOUNT WITH NO LINE ON IT: the Swift desk holds shares on margin and was never paid in cash. Nothing, in cents, on every day.
  const noCash = readsOver(NO_CASH);
  const swift = chartOf('trading', noCash);
  assert.deepEqual(swift, secondWay(NO_CASH, ofType('trading'), []));
  assert.deepEqual([endsOf(swift), swift === null ? null : [...new Set(swift.map(({ cash }) => cash))]], [[['2046-01-31', 50_000, 0, 75_000], ['2046-04-20', 49_300, 0, 95_000]], [0]]);

  // A BOOK THAT DOES NOT COME TO ITS BALANCE SHEET. The Pike desk's loss of 12 March is missing from the days: they carry 4,695.00 to a sheet of 4,495.00.
  const short: BalanceMovesRead = { ...moves, moves: moves.moves.filter(({ day, book_id }) => !(day === '2046-03-12' && book_id === PIKE.id)) };
  assert.equal(moves.moves.length - short.moves.length, 1, 'one move is missing');
  const untied = ['WorthChartError', 'not-tied', daysTieWords('1010 (Pike cash)', full.days.second.dayWords, '$4,695.00', '$4,495.00')];
  assert.deepEqual(refusedBy(() => chartOf('trading', full, short)), untied, 'the desks’ chart is refused, by the account’s name');
  assert.deepEqual(refusedBy(() => chartOf('personal', full, short)), untied, 'and so is Personal’s, which counts every book');
  assert.deepEqual(refusedBy(() => worthDaysOf(short, full.sheets, full.days)), untied, 'and the Dashboard’s');
  assert.deepEqual(chartOf('business', full, short), business, 'the business books’ chart counts none of it, and is drawn');
  // On the page: the number that is the chart's last day fails with it, in the same words; the other numbers stand.
  const words = statementFailedWords(`WORTH CHART: ${untied[2]}`);
  const broken = bookTopOver('trading', full, { moves: fine(short) });
  assert.deepEqual([broken.chart, broken.cards.map(({ state }) => state.kind), broken.cards[0].state], [failedBy(words), ['failed', 'ok', 'ok', 'ok'], failedBy(words)]);
  const standing = bookTopOver('business', full, { moves: fine(short) });
  assert.deepEqual([okOf(standing.chart), saidBy(standing)], [business, ['in $3,600.00 · No plan', 'out $1,750.00 · No plan', 'left $1,850.00 · 51.4% margin', 'cash $4,300.00 · Closing balance']]);
  // A move the Heron yard never made breaks the business chart, and the desks' is drawn.
  const more: BalanceMovesRead = { ...moves, moves: [...moves.moves, { day: '2046-03-30', book_id: HERON.id, code: '1010', side: 'asset', cents: 700 }] };
  assert.deepEqual(refusedBy(() => chartOf('business', full, more)), ['WorthChartError', 'not-tied', daysTieWords('1010 (Heron checking)', full.days.second.dayWords, '$1,757.00', '$1,750.00')]);
  assert.deepEqual(chartOf('trading', full, more), trading);
  // The other refusals, by name: days of another span, and a move in a book the balance sheets do not hold.
  assert.deepEqual(refusedBy(() => chartOf('business', full, { ...moves, from: '2046-02-02' })), ['WorthChartError', 'bad-span', 'the days came for 2046-02-02 → 2046-04-20, not the 2046-02-01 → 2046-04-20 between the two balance sheets']);
  assert.deepEqual(refusedBy(() => chartOf('trading', plain, moves)), ['WorthChartError', 'no-book', `the days hold 1010 of the book ${JSON.stringify(HERON.id)}, which the balance sheets do not hold`]);

  // ON THE PAGES. Each book's chart is named and offered by its own scope, ends on its last day, and says how it is worked.
  const home = homeOn(full);
  await home.go('personal');
  assert.deepEqual([chartOn(home).name, chartOn(home).offers, chartOn(home).says], ['Net worth', ['Net worth', 'Cash balance'], ['$19,390.00', '$5,090.00 (35.6%)']]);
  chartOn(home).pick('cash');
  assert.deepEqual([chartOn(home).name, chartOn(home).says, chartOn(home).rule()[0]], ['Cash balance', ['$8,890.00', '$2,890.00 (48.2%)'], WORTH_SCOPES.personal.measures[1].rule]);
  await home.go('business');
  assert.deepEqual([chartOn(home).name, chartOn(home).offers, chartOn(home).says], ['Business equity', ['Business equity', 'Cash balance'], ['$6,050.00', '$1,850.00 (44.0%)']], 'another page’s chart opens on its own first measure');
  chartOn(home).pick('cash');
  assert.deepEqual([chartOn(home).name, chartOn(home).says], ['Cash balance', ['$4,300.00', '$1,300.00 (43.3%)']]);
  await home.go('trading');
  assert.deepEqual([chartOn(home).name, chartOn(home).offers, chartOn(home).says, chartOn(home).rule()[0]], ['Trading equity', ['Trading equity', 'Cash balance'], ['$5,180.00', '$580.00 (12.6%)'], WORTH_SCOPES.trading.measures[0].rule]);
  chartOn(home).pick('cash');
  assert.deepEqual([chartOn(home).name, chartOn(home).says], ['Cash balance', ['$5,095.00', '$595.00 (13.2%)']]);
  await home.go('dashboard');
  assert.deepEqual([chartOn(home).name, chartOn(home).offers, chartOn(home).says], ['Net worth', ['Net worth', 'Cash on hand', 'Total assets'], ['$19,390.00', '$5,090.00 (35.6%)']]);
  assert.deepEqual(home.asked.moves, ['2046-02-01 2046-04-20'], 'and the days were asked for once, whichever page was open');

  // The desk with no cash: its chart of cash draws nothing in cents — the figure, and no words in its place.
  const desk = homeOn(noCash);
  await desk.go('trading');
  chartOn(desk).pick('cash');
  assert.deepEqual([chartOn(desk).name, chartOn(desk).says, numbersIn(desk)[0]], ['Cash balance', ['$0.00', '$0.00'], 'equity | Account equity | $493.00 | Net of margin']);
  // No linked account: Personal's chart of cash says so, in a book's own words.
  const bare = homeOn(unlinked);
  await bare.go('personal');
  chartOn(bare).pick('cash');
  assert.deepEqual([chartOn(bare).says, numbersIn(bare)[3]], [['No bank account linked'], 'cash | Cash on hand | — | No bank account linked']);
  // NO BOOK OF THE PAGE'S KIND: said where the chart would stand, and under each number that is read of such a book.
  const single = homeOn(alone);
  await single.go('business');
  assert.deepEqual([chartOn(single).name, chartOn(single).says, numbersIn(single)], ['Business equity', ['No business book yet'], ['in | Revenue | — | No business book yet', 'out | Expenses | — | No business book yet', 'left | Net profit | — | No business book yet', 'cash | Cash on hand | — | No business book yet']]);
  await single.go('trading');
  assert.deepEqual([chartOn(single).says, numbersIn(single)], [['No trading book yet'], ['equity | Account equity | — | No trading book yet', 'realized | Realized P&L | $0.00 | No closed trades', 'open | Open P&L | — | No live prices yet', 'left | Net trading P&L | -$40.00 | No closed trades']]);
  // Dates with no books day: that nothing is in them — on a page with no book of its kind too, since no book was read.
  const later = homeOn(readsOver(ALONE, { bar: AHEAD }));
  await later.go('business', '?from=2046-07-01&to=2046-08-31');
  assert.deepEqual([chartOn(later).says, numbersIn(later)[3], later.asked.moves], [['Nothing in these dates'], 'cash | Cash on hand | — | Nothing in these dates', []]);
});

// ── P6 · A NUMBER PRESSED ────────────────────────────────────────────────────

/** A number's card on the page, by its key. */
const numberOn = (home: Home, key: string): Drawn => { const found = home.page.all('[data-top-card]').filter(({ props }) => props['data-top-card'] === key); assert.equal(found.length, 1, `one number ${key}`); return found[0]; };
/** A press on a number: on what is spread over its whole card. */
const pressNumber = (home: Home, key: string): void => home.tell(home.one('.fr-stat__open', numberOn(home, key)), 'onClick');
/** How the card was moved to: asked to take the focus, and to be scrolled to, each with how — in the order it was asked. */
const movedTo = (home: Home): readonly (readonly [string, unknown])[] => home.card().moved;
const FOCUSED = ['focus', { preventScroll: true }] as const;
const scrolled = (behavior: string) => ['scroll', { block: 'start', behavior }] as const;

test('P6 A NUMBER PRESSED — the top and the card stand on one stage over the one file of picks, as the page mounts them; a number that is pressed opens the statement its figure is a row of, of the book that is picked: what came in opens the groups before the first total and shuts the others, what went out those after it, what is left and a balance every group; the line’s panel is shut; the pick is back at nothing, so the same number pressed again opens its groups again; the card takes the focus without scrolling and is then scrolled to its start, smoothly, and at once where motion is reduced; and Open P&L stands on nothing, so there is nothing to press', async () => {
  const home = homeOn(readsOver(FULL));
  await home.go('personal');
  // Before any press: your income statement with every group shut, nothing asked, and the card not moved to.
  const SHUT = ['shut Income', 'shut Life · Homebase', 'shut Life · Travel'];
  assert.deepEqual([home.on(), groupsIn(home.card()), home.asking(), movedTo(home), home.browser.media], [['personal', 'income', REPORT_TITLE], SHUT, 'nothing', [], []]);
  assert.equal(home.card().props.tabIndex, -1, 'the card can take the focus, and is no stop of the Tab key');

  // WHAT CAME IN: the groups before the first total — and the pick is back at nothing once the card has answered it.
  pressNumber(home, 'in');
  assert.deepEqual([home.on(), groupsIn(home.card()), home.asking()], [['personal', 'income', REPORT_TITLE], ['open Income', 'shut Life · Homebase', 'shut Life · Travel'], 'nothing']);
  assert.deepEqual(rowsIn(home.card()).slice(0, 3), ['open Income: $4,500.00, $5,000.00, +$500.00', 'Wages: $4,500.00, $5,000.00, +$500.00', 'Total income: $4,500.00, $5,000.00, +$500.00']);
  // The focus first, and it scrolls nothing; then the scroll, to the card's start.
  assert.deepEqual([movedTo(home), home.browser.media], [[FOCUSED, scrolled('smooth')], ['(prefers-reduced-motion: reduce)']]);

  // THE SAME NUMBER AGAIN, its group shut by hand in between: it is open again, and the card is moved to again.
  home.press('Income', home.card());
  assert.deepEqual([groupsIn(home.card()), home.asking(), movedTo(home).length], [SHUT, 'nothing', 2], 'a group that was opened by a number can be shut');
  pressNumber(home, 'in');
  assert.deepEqual([groupsIn(home.card()), home.asking(), movedTo(home)], [['open Income', 'shut Life · Homebase', 'shut Life · Travel'], 'nothing', [FOCUSED, scrolled('smooth'), FOCUSED, scrolled('smooth')]]);

  // WHAT WENT OUT: the groups after the first total, and what came in is shut.
  pressNumber(home, 'out');
  assert.deepEqual([home.on(), groupsIn(home.card()), home.asking()], [['personal', 'income', REPORT_TITLE], ['shut Income', 'open Life · Homebase', 'open Life · Travel'], 'nothing']);
  // WHAT IS LEFT: the statement whole.
  pressNumber(home, 'left');
  assert.deepEqual([home.on(), groupsIn(home.card())], [['personal', 'income', REPORT_TITLE], ['open Income', 'open Life · Homebase', 'open Life · Travel']]);

  // A LINE'S PANEL IS SHUT BY A NUMBER. The wages are opened, and their entry read; then a balance is pressed.
  home.press('Wages', home.card());
  await home.answered();
  assert.deepEqual([home.opened(), wordsIn(home.panel('line'), '.fr-dialog__title')], [['line'], ['Wages']]);
  // WHERE MOTION IS REDUCED the card is scrolled to at once.
  home.browser.reduced = true;
  pressNumber(home, 'cash');
  assert.deepEqual([home.on(), groupsIn(home.card()), home.opened(), home.asking()], [['personal', 'balance', REPORT_TITLE], ['open Assets', 'open Liabilities', 'open Net worth'], [], 'nothing']);
  assert.deepEqual([movedTo(home).slice(-2), home.browser.media.length, new Set(home.browser.media).size], [[FOCUSED, scrolled('auto')], 5, 1]);
  assert.deepEqual(rowsIn(home.card()).filter((row) => row.startsWith('Wren checking')), ['Wren checking: $6,000.00, $8,890.00, +$2,890.00'], 'the row Cash on hand stands on');
  home.browser.reduced = false;
  // From the balance sheet, what came in is the income statement again — and the balance sheet's groups are not open on it.
  pressNumber(home, 'in');
  assert.deepEqual([home.on(), groupsIn(home.card()), movedTo(home).slice(-1)], [['personal', 'income', REPORT_TITLE], ['open Income', 'shut Life · Homebase', 'shut Life · Travel'], [scrolled('smooth')]]);

  // OF THE BOOK THAT IS PICKED. On the business page the Heron yard is turned to: its numbers' statements are its own.
  await home.go('business');
  assert.deepEqual([home.on(), home.offered(), groupsIn(home.card())], [['business', 'income', REPORT_TITLE], ['[Otter works]', 'Heron yard'], ['shut Revenue', 'shut Cost of revenue', 'shut Operating costs']]);
  pressNumber(home, 'out');
  assert.deepEqual([home.on(), groupsIn(home.card())], [['business', 'income', REPORT_TITLE], ['shut Revenue', 'open Cost of revenue', 'open Operating costs']]);
  home.press('Heron yard', home.card());
  assert.deepEqual([home.on(), groupsIn(home.card())], [['book-heron', 'income', REPORT_TITLE], ['shut Revenue', 'shut Operating costs']]);
  pressNumber(home, 'in');
  assert.deepEqual([home.on(), groupsIn(home.card()), rowsIn(home.card()).slice(0, 2)], [['book-heron', 'income', REPORT_TITLE], ['open Revenue', 'shut Operating costs'], ['open Revenue: —, $900.00, —', 'Repairs: —, $900.00, —']]);
  pressNumber(home, 'cash');
  assert.deepEqual([home.on(), groupsIn(home.card())], [['book-heron', 'balance', REPORT_TITLE], ['open Assets', 'open Equity']]);

  // TRADING: equity stands on the balance sheet, what was realized and what is left on the income statement — and OPEN P&L ON NOTHING.
  await home.go('trading');
  pressNumber(home, 'equity');
  assert.deepEqual([home.on(), groupsIn(home.card())], [['trading', 'balance', REPORT_TITLE], ['open Assets', 'open Liabilities', 'open Equity']]);
  pressNumber(home, 'realized');
  assert.deepEqual([home.on(), groupsIn(home.card())], [['trading', 'income', REPORT_TITLE], ['open Trading income', 'open Losses & fees']]);
  const open = numberOn(home, 'open');
  assert.deepEqual([open.all('button').length, open.all('a').length, open.all('.fr-stat__open').length, picturesIn(open), wordsIn(open, '.fr-stat__name'), wordsIn(open, '.fr-stat__value')], [0, 0, 0, ['ChartLine'], ['Open P&L'], [BLANK]]);
  assert.equal(open.props.title, 'What your open trades would make or lose at today’s prices. Your books hold no live prices.');

  // EVERY NUMBER OF A BOOK'S PAGE: a button over its card but that one, its own picture, an arrow after its name, and how it is worked as its title.
  const drawnNumbers = async (page: HomeBook): Promise<string[]> => {
    await home.go(page);
    return home.page.all('[data-top-card]').map((card) => `${card.props['data-top-card']}: ${card.all('button').map(({ props }) => `${props.type} ${props.className}`).join()} · ${picturesIn(card).join(' ')}`);
  };
  assert.deepEqual(await drawnNumbers('personal'), ['in: button fr-stat__open · Banknote ChevronRight', 'out: button fr-stat__open · ReceiptText ChevronRight', 'left: button fr-stat__open · PiggyBank ChevronRight', 'cash: button fr-stat__open · Wallet ChevronRight']);
  assert.deepEqual(await drawnNumbers('business'), ['in: button fr-stat__open · Banknote ChevronRight', 'out: button fr-stat__open · ReceiptText ChevronRight', 'left: button fr-stat__open · ChartColumnBig ChevronRight', 'cash: button fr-stat__open · Wallet ChevronRight']);
  assert.deepEqual(await drawnNumbers('trading'), ['equity: button fr-stat__open · Wallet ChevronRight', 'realized: button fr-stat__open · Scale ChevronRight', 'open:  · ChartLine', 'left: button fr-stat__open · ChartCandlestick ChevronRight']);
  for (const book of HOME_BOOKS) {
    await home.go(book);
    assert.deepEqual([home.one('[data-home-top]').props['data-home-top'], home.one('[data-home-top]').props['aria-label'], home.page.all('[data-top-card]').map(({ props }) => props.title)], [book, TOP_NAME, BOOK_NUMBERS[book].map(({ rule }) => rule)]);
    // The ring is of that book alone: its word stands where the Dashboard's list does, and there is nothing to pick.
    const ring = home.one('[data-spending]');
    assert.deepEqual([ring.props['data-spending'], wordsIn(ring, '.fr-graph__of'), ring.all('select').length], [book, [TOP_CARDS[book].pick], 0]);
  }

  // ON THE DASHBOARD three numbers open their book's page, by the one link to a page; the fourth, of travel, is no link; and no number there asks the card for anything.
  // DASH-10 (2027-01-02): re-pointed — the fourth opens the page of your travel, as the three open their books', with its arrow after its name; it was no link until then.
  await home.go('dashboard');
  const links = home.page.all('[data-top-card]').map((card) => card.all('a').map(({ props }) => `${props.className} ${props['data-home-page-link']} ${props.href}`).join());
  assert.deepEqual(links, ['fr-stat__open personal /home/personal', 'fr-stat__open business /home/business', 'fr-stat__open trading /home/trading', 'fr-stat__open travel /home/travel']);
  assert.deepEqual(home.page.all('[data-top-card]').map((card) => [card.all('button').length, picturesIn(card).join(' ')]), [[0, 'UserRound ChevronRight'], [0, 'BriefcaseBusiness ChevronRight'], [0, 'ChartCandlestick ChevronRight'], [0, 'Plane ChevronRight']]);
  // The dates go along once a reader comes to one of them.
  const toBusiness = home.one('a', numberOn(home, 'business'));
  home.tell(toBusiness, 'onPointerEnter');
  assert.deepEqual([toBusiness.props.href, home.one('a', numberOn(home, 'trading')).props.href], ['/home/business?from=2046-02-01&to=2046-05-31', '/home/trading']);
  assert.deepEqual([home.one('[data-home-top]').props['data-home-top'], home.asking(), home.one('[data-spending]').all('select').length], [true, 'nothing', 1]);

  // THE ONE FILE OF PICKS holds what is asked for, over its five words, and keeps it nowhere.
  assert.deepEqual([[...REPORT_ASKS], (['came in', 'went out', 'income', 'balance'] as const).map(askedStatementOf)], [['nothing', 'came in', 'went out', 'income', 'balance'], ['income', 'income', 'income', 'balance']]);
  assert.deepEqual([count(code(PICKS), 'export const useReportAsked = pickOf(null, REPORT_ASKS);'), [...home.browser.storage.keys()]], [1, []]);
  // What a number opens, of a made-up statement: rows that open into lines, before and after its first total; and none of words alone.
  const line = { key: 'made-up line', name: 'Made-up line', months: [], places: [], trend: [], ask: null };
  const row = (kind: ReportRow['kind'], key: string, lines: number): ReportRow => ({ kind, key, name: key, months: [], places: [], trend: [], ask: null, lines: Array.from({ length: lines }, () => line) });
  const statement: Report = { nothing: null, months: [], places: [], note: '', rows: [row('group', 'a', 1), row('group', 'b', 0), row('group', 'c', 2), row('total', 't1', 0), row('group', 'd', 1), row('group', 'e', 0), row('total', 't2', 0), row('group', 'f', 3), row('final', 'z', 0)] };
  assert.deepEqual((['came in', 'went out', 'income', 'balance'] as const).map((asked) => askedGroupsOf(statement, asked)), [['a', 'c'], ['d', 'f'], ['a', 'c', 'd', 'f'], ['a', 'c', 'd', 'f']]);
  assert.deepEqual((['came in', 'went out', 'income', 'balance'] as const).map((asked) => askedGroupsOf({ nothing: 'Made-up words alone' }, asked)), [[], [], [], []]);
});

// ── P7 · THE CARD ON EACH PAGE ───────────────────────────────────────────────

/** The card's own way to the other page of statements, or to their file: what ends its head. */
const headEnd = (home: Home): Drawn => home.one('.fr-report__open', home.card());

test('P7 THE CARD ON EACH PAGE — the Dashboard and the statements’ page open on your own income statement and offer every book; the page of a book starts on its own book’s income statement, the first of several, and offers the books of its kind alone, with no switch when there is one; what is picked goes along to the Dashboard and to the statements’ page, and the page of a book starts on its own whatever was picked; the statements’ page is titled by its book, and the others by the card’s own name; every page but that one ends its head with the link to the full statements, and that one with the button that opens the Export panel, which cannot be pressed while the panel is off; and the groups that are open are open on the book and the statement they were opened on, and on no other', async () => {
  const full = readsOver(FULL);
  const EVERY_BOOK = ['Personal', 'Otter works', 'Heron yard', 'Trading'];
  const pressedOn = (word: string): string[] => EVERY_BOOK.map((each) => (each === word ? `[${each}]` : each));

  // WHAT EACH PAGE OPENS ON, come to first: the book, the statement, the title — and the books its switch offers.
  const opensOn = async (page: HomePage, reads: Reads = full): Promise<unknown> => { const home = homeOn(reads); await home.go(page); return [home.on(), home.offered()]; };
  assert.deepEqual(await opensOn('dashboard'), [['personal', 'income', REPORT_TITLE], ['[Personal]', 'Otter works', 'Heron yard', 'Trading']]);
  assert.deepEqual(await opensOn('statements'), [['personal', 'income', 'Personal book'], ['[Personal]', 'Otter works', 'Heron yard', 'Trading']]);
  assert.deepEqual(await opensOn('personal'), [['personal', 'income', REPORT_TITLE], []]);
  assert.deepEqual(await opensOn('business'), [['business', 'income', REPORT_TITLE], ['[Otter works]', 'Heron yard']], 'the first of several');
  assert.deepEqual(await opensOn('trading'), [['trading', 'income', REPORT_TITLE], []]);
  // One business book: its page has nothing to turn to, and draws no switch. The other pages offer it by the kind's own word.
  const plain = readsOver(PLAIN);
  assert.deepEqual(await opensOn('business', plain), [['business', 'income', REPORT_TITLE], []]);
  assert.deepEqual(await opensOn('dashboard', plain), [['personal', 'income', REPORT_TITLE], ['[Personal]', 'Business', 'Trading']]);
  assert.deepEqual(await opensOn('statements', plain), [['personal', 'income', 'Personal book'], ['[Personal]', 'Business', 'Trading']]);
  // No book of the page's kind: the card says so, on that book's own statements.
  const alone = readsOver(ALONE);
  const single = homeOn(alone);
  await single.go('business');
  assert.deepEqual([single.on(), single.offered(), wordsIn(single.card(), '.fr-none')], [['business', 'income', REPORT_TITLE], [], [NO_BUSINESS_BOOK_WORDS]]);
  await single.go('trading');
  single.press('Balance sheet', single.card());
  assert.deepEqual([single.on(), single.offered(), wordsIn(single.card(), '.fr-none')], [['trading', 'balance', REPORT_TITLE], [], [NO_TRADING_BOOK_WORDS]]);

  // THE PICK GOES ALONG to the statements' page and to the Dashboard. The Heron yard's balance sheet is picked on the Dashboard.
  const home = homeOn(full);
  await home.go('dashboard');
  home.press('Heron yard', home.card());
  home.press('Balance sheet', home.card());
  assert.deepEqual([home.on(), home.offered()], [['book-heron', 'balance', REPORT_TITLE], pressedOn('Heron yard')]);
  await home.go('statements');
  assert.deepEqual([home.on(), home.offered()], [['book-heron', 'balance', 'Heron yard book'], pressedOn('Heron yard')]);
  // THE PAGE OF A BOOK STARTS ON ITS OWN, whatever was picked: no other book's statement is drawn on it.
  await home.go('personal');
  assert.deepEqual([home.on(), home.offered()], [['personal', 'income', REPORT_TITLE], []]);
  await home.go('trading');
  assert.deepEqual([home.on(), home.offered()], [['trading', 'income', REPORT_TITLE], []]);
  // And what a book's page stands on goes along from it: the desks' cash flow, to the statements' page and back to the Dashboard.
  home.press('Cash flow', home.card());
  await home.go('statements');
  assert.deepEqual([home.on(), home.offered()], [['trading', 'cash', 'Trading book'], pressedOn('Trading')]);
  await home.go('dashboard');
  assert.deepEqual([home.on(), home.offered()], [['trading', 'cash', REPORT_TITLE], pressedOn('Trading')], 'the Dashboard is not put back on your own');
  // The business page starts on the first business book, though the second was picked before and the desks are picked now.
  await home.go('business');
  assert.deepEqual([home.on(), home.offered()], [['business', 'income', REPORT_TITLE], ['[Otter works]', 'Heron yard']]);
  home.press('Heron yard', home.card());
  home.press('Cash flow', home.card());
  await home.go('dashboard');
  assert.deepEqual([home.on(), home.offered()], [['book-heron', 'cash', REPORT_TITLE], pressedOn('Heron yard')]);
  await home.go('business');
  assert.deepEqual(home.on(), ['business', 'income', REPORT_TITLE], 'and on it again when the page is come back to');

  // THE TITLE: the book's, on the statements' page — each book's in turn; the card's own name everywhere else.
  await home.go('statements');
  const titled = EVERY_BOOK.map((word) => { home.press(word, home.card()); return home.on()[2]; });
  assert.deepEqual([titled, EVERY_BOOK.map(bookTitleOf), bookTitleOf('Business')], [['Personal book', 'Otter works book', 'Heron yard book', 'Trading book'], titled, 'Business book']);
  assert.equal(REPORT_TITLE, 'Financial statements');
  assert.deepEqual([home.card().props['aria-label'], home.card().props.tabIndex], [REPORT_TITLE, -1], 'its name for a screen reader is the card’s, on every page');

  // THE END OF THE HEAD, ON THE STATEMENTS' PAGE: the button that opens the Export panel.
  const exports = headEnd(home);
  assert.deepEqual([exports.tag, carriedBy(exports), picturesIn(exports), home.card().all('a').length],
    ['button', { type: 'button', className: 'fr-report__open', 'aria-label': 'Export statement', title: 'Export statement', 'aria-haspopup': 'dialog', disabled: false }, ['Download'], 0]);
  assert.deepEqual([EXPORT_STATEMENT_WORDS, FULL_STATEMENTS_WORDS, home.opened()], ['Export statement', 'Open full statements', []]);
  home.press('Export statement', home.card());
  assert.deepEqual([home.opened(), wordsIn(home.panel('export'), '.fr-dialog__title')], [['export'], [EXPORT_TITLE]]);
  home.press('Close', home.panel('export'));
  // While the panel is off — before the page's effects have run — it cannot be pressed: the card's own markup, as a server writes it.
  const written = renderToStaticMarkup(createElement(homeReportCard.default, { state: stands(reportOver(full)), page: 'statements' }));
  assert.equal(count(written, '<button type="button" class="fr-report__open" aria-label="Export statement" title="Export statement" aria-haspopup="dialog" disabled=""><svg'), 1);
  assert.deepEqual([count(written, 'fr-report__open'), count(written, 'data-home-page-link'), count(written, '<h2 class="fr-graph__title">Personal book</h2>')], [1, 0, 1]);

  // ON EVERY OTHER PAGE: the link to the full statements, which carries the dates once a reader comes to it.
  for (const page of ['dashboard', 'personal', 'business', 'trading'] as const) {
    await home.go(page);
    const link = headEnd(home);
    // It is one link, mounted when the statements' page is left: on the first of these it has read no date yet.
    if (page === 'dashboard') assert.equal(link.props.href, '/home/statements');
    home.tell(link, 'onFocus');
    assert.deepEqual([link.tag, carriedBy(link), picturesIn(link), home.card().all('.fr-report__open').length],
      ['a', { href: '/home/statements?from=2046-02-01&to=2046-05-31', 'aria-label': 'Open full statements', title: 'Open full statements', className: 'fr-report__open', 'data-home-page-link': 'statements' }, ['Maximize2'], 1], page);
    assert.equal(home.card().all('button').filter((button) => nameOf(button) === 'Export statement').length, 0, page);
  }

  // THE GROUPS THAT ARE OPEN are open on the book and the statement they were opened on. Both business books hold a group of revenue.
  const walk = homeOn(full);
  await walk.go('dashboard');
  walk.press('Heron yard', walk.card());
  walk.press('Revenue', walk.card());
  assert.deepEqual([walk.on(), groupsIn(walk.card())], [['book-heron', 'income', REPORT_TITLE], ['open Revenue', 'shut Operating costs']]);
  // The statements' page stands on the same book and statement: the group is open there too.
  await walk.go('statements');
  assert.deepEqual([walk.on(), groupsIn(walk.card())], [['book-heron', 'income', 'Heron yard book'], ['open Revenue', 'shut Operating costs']]);
  // The business page starts on the Otter works: its revenue was never opened.
  await walk.go('business');
  assert.deepEqual([walk.on(), groupsIn(walk.card())], [['business', 'income', REPORT_TITLE], ['shut Revenue', 'shut Cost of revenue', 'shut Operating costs']]);
  // Back on the Dashboard the Otter works goes along, still shut.
  await walk.go('dashboard');
  assert.deepEqual([walk.on(), groupsIn(walk.card())], [['business', 'income', REPORT_TITLE], ['shut Revenue', 'shut Cost of revenue', 'shut Operating costs']]);
  // Turned to by hand: another statement, and the first again, have none open; so has another book.
  walk.press('Expand all', walk.card());
  assert.deepEqual(groupsIn(walk.card()), ['open Revenue', 'open Cost of revenue', 'open Operating costs']);
  walk.press('Balance sheet', walk.card());
  assert.deepEqual(groupsIn(walk.card()), ['shut Assets', 'shut Equity']);
  walk.press('Income statement', walk.card());
  assert.deepEqual(groupsIn(walk.card()), ['shut Revenue', 'shut Cost of revenue', 'shut Operating costs']);
  walk.press('Revenue', walk.card());
  walk.press('Heron yard', walk.card());
  assert.deepEqual([walk.on(), groupsIn(walk.card())], [['book-heron', 'income', REPORT_TITLE], ['shut Revenue', 'shut Operating costs']]);
  // A number's groups, opened on your own page, are not open on the desks' income statement, nor on your own balance sheet.
  await walk.go('personal');
  pressNumber(walk, 'left');
  assert.deepEqual(groupsIn(walk.card()), ['open Income', 'open Life · Homebase', 'open Life · Travel']);
  await walk.go('trading');
  assert.deepEqual([walk.on(), groupsIn(walk.card())], [['trading', 'income', REPORT_TITLE], ['shut Trading income', 'shut Losses & fees']]);
  await walk.go('personal');
  assert.deepEqual([walk.on(), groupsIn(walk.card())], [['personal', 'income', REPORT_TITLE], ['open Income', 'open Life · Homebase', 'open Life · Travel']], 'and are still open where they were opened');
  walk.press('Balance sheet', walk.card());
  assert.deepEqual(groupsIn(walk.card()), ['shut Assets', 'shut Liabilities', 'shut Net worth']);
});

// ── P8 · WHAT IS TAKEN ───────────────────────────────────────────────────────

/** The Export panel of the page that stands, opened by the band's button and shut again: what it says, and its two ways — each marked when it cannot be pressed. */
function panelOn(home: Home): { readonly said: readonly string[]; readonly ways: readonly string[] } {
  home.press(EXPORT_WORDS);
  const panel = home.panel('export');
  const found = { said: wordsIn(panel, '.fr-said'), ways: panel.all('.fr-ways').flatMap((ways) => ways.all('button').map((button) => `${button.words}${button.props.disabled === true ? ' (off)' : ''}`)) };
  home.press('Close', panel);
  return found;
}
/** The file the page that stands hands over: saved once, and the panel shut. */
function fileFrom(home: Home): { readonly name: string; readonly type: string; readonly text: string } {
  const before = home.browser.saved.length;
  home.press(EXPORT_WORDS);
  home.press(DOWNLOAD_WORDS, home.panel('export'));
  assert.deepEqual([home.browser.saved.length - before, home.opened()], [1, []]);
  return home.browser.saved[before];
}
/** What the page that stands prints: the name over each section — the printer told once, and the pages gone when it is done. */
function printedFrom(home: Home): readonly string[] {
  const before = home.browser.printed;
  home.press(EXPORT_WORDS);
  home.press(PRINT_WORDS, home.panel('export'));
  const names = home.one('[data-report-print]').all('section').map((section) => wordsIn(section, 'h2').join());
  assert.deepEqual([home.browser.printed - before, home.opened()], [1, []]);
  home.browser.happens('afterprint');
  home.draw();
  assert.equal(home.page.all('[data-report-print]').length, 0);
  return names;
}
/** The statements a file holds rows of: each book and statement once, in the file's order. */
const heldBy = (text: string): string[] => [...new Set(text.split('\r\n').slice(1, -1).map((line) => line.split(',').slice(0, 2).join(NOTE_JOIN)))];
/** A statement as it is taken: one that was read, or the words of why it was not. */
const takenAs = (state: CardState<Report>): TakenStatement => (state.kind === 'reading' ? assert.fail('it is still being read') : state);
/** The card's books with one statement of one book another way. */
const withStatement = (report: ReportBooks, key: string, statement: ReportStatement, state: CardState<Report>): ReportBooks =>
  ({ ...report, books: report.books.map((book) => (book.key === key ? { ...book, statements: { ...book.statements, [statement]: state } } : book)) });

const FILE_TYPE = 'text/csv;charset=utf-8;';
/** The Heron yard's income statement over the four months, as its file holds it: typed by hand, byte for byte. May was not read, and it holds no plan. */
const HERON_INCOME_FILE = [
  '\uFEFFBook,Statement,Group,Account,Row type,From,To,Books through,Feb 2046 USD,Mar 2046 USD,Apr 2046 USD,May 2046 USD,Budget or opening USD,Actual or closing USD,Favorable variance or change USD',
  'Heron yard,Income statement,Revenue,,Group,2046-02-01,2046-05-31,2046-04-20,900.00,0.00,0.00,,,900.00,',
  'Heron yard,Income statement,Revenue,Repairs,Account,2046-02-01,2046-05-31,2046-04-20,900.00,,,,,900.00,',
  'Heron yard,Income statement,,Total revenue,Total,2046-02-01,2046-05-31,2046-04-20,900.00,0.00,0.00,,,900.00,',
  'Heron yard,Income statement,Operating costs,,Group,2046-02-01,2046-05-31,2046-04-20,0.00,350.00,0.00,,,350.00,',
  'Heron yard,Income statement,Operating costs,Tools,Account,2046-02-01,2046-05-31,2046-04-20,,350.00,,,,350.00,',
  'Heron yard,Income statement,,Total expenses,Total,2046-02-01,2046-05-31,2046-04-20,0.00,350.00,0.00,,,350.00,',
  'Heron yard,Income statement,,Net profit,Result,2046-02-01,2046-05-31,2046-04-20,900.00,-350.00,0.00,,,550.00,',
  '',
].join('\r\n');

test('P8 WHAT IS TAKEN — the Export panel takes what the page shows: from the Dashboard every statement of every book, under the file’s old name; from a book’s page the three statements of each book it offers, by the page’s name; from the statements’ page the one statement that is open, by its book and its own title — its file byte for byte; the printed pages are those same statements; the panel waits for a statement the page shows and for no other; it names a statement that was not read when the page shows it, and no other; and a book that is not among the books is said in words, and nothing of it is taken', async () => {
  const full = readsOver(FULL);
  const report = reportOver(full);
  const dates = report.dates;
  assert.deepEqual(dates, { from: '2046-02-01', to: '2046-05-31', through: '2046-04-20', months: ['2046-02', '2046-03', '2046-04', '2046-05'] });
  const DATES = homeBanner.homeBannerLine(BAR).join(NOTE_JOIN);
  const READY = ['Download CSV', 'Print view'];
  const WAITS = ['Download CSV (off)', 'Print view (off)'];
  const EVERY_STATEMENT: readonly ReportStatement[] = ['income', 'balance', 'cash'];
  /** A book with some of its statements, as the test itself takes them from the card's books. */
  const bookWith = (of: ReportBooks, word: string, keys: readonly ReportStatement[] = EVERY_STATEMENT): TakenBook =>
    ({ word, statements: Object.fromEntries(keys.map((key) => [key, takenAs(bookOf(of, word).statements[key])])) });
  const namesOf = (words: readonly string[], keys: readonly ReportStatement[] = EVERY_STATEMENT): string[] => words.flatMap((word) => keys.map((key) => statementNameOf(word, key)));

  // THE WORDS AND THE NAME, by the leaf: nothing named from the Dashboard; a book's page by its name; the statements' page by both.
  assert.deepEqual([takenWordsOf('dashboard', 'Made-up book', 'cash'), takenWordsOf('dashboard', null, 'income')], [{ words: EXPORT_TAKES_WORDS, named: [] }, { words: EXPORT_TAKES_WORDS, named: [] }]);
  assert.deepEqual(HOME_BOOKS.map((book) => takenWordsOf(book, null, 'balance')), [
    { words: 'The Personal income statement, balance sheet and cash flow.', named: ['Personal'] },
    { words: 'The Business income statement, balance sheet and cash flow.', named: ['Business'] },
    { words: 'The Trading income statement, balance sheet and cash flow.', named: ['Trading'] },
  ]);
  assert.deepEqual(EVERY_STATEMENT.map((key) => takenWordsOf('statements', 'Heron yard', key)), [
    { words: 'Heron yard · Income statement.', named: ['Heron yard', 'Income statement'] },
    { words: 'Heron yard · Balance sheet.', named: ['Heron yard', 'Balance sheet'] },
    { words: 'Heron yard · Cash flow.', named: ['Heron yard', 'Cash flow'] },
  ]);
  assert.deepEqual([takenWordsOf('statements', null, 'income'), bookTakesWords('Made-up'), statementNameOf('Made-up', 'cash')], [null, 'The Made-up income statement, balance sheet and cash flow.', 'Made-up · Cash flow']);
  const year: ReportDates = { from: '2044-01-01', to: '2044-12-31', through: '2044-12-31', months: [] };
  assert.deepEqual(
    [[], ['Business', 'Balance sheet'], ['Otter & Sons, Ltd.', 'Cash flow'], ['—', 'Income statement'], ['  Made-Up  9 '], ['', '·', 'x']].map((named) => exportFileName(year, named)),
    ['financial-statements-2044-01-01-to-2044-12-31.csv', 'financial-statements-business-balance-sheet-2044-01-01-to-2044-12-31.csv', 'financial-statements-otter-sons-ltd-cash-flow-2044-01-01-to-2044-12-31.csv',
      'financial-statements-income-statement-2044-01-01-to-2044-12-31.csv', 'financial-statements-made-up-9-2044-01-01-to-2044-12-31.csv', 'financial-statements-x-2044-01-01-to-2044-12-31.csv'],
  );

  // FROM EACH PAGE. The Dashboard: every statement of every book, and the name the file had.
  const home = homeOn(full);
  await home.go('dashboard');
  const EVERY_BOOK = ['Personal', 'Otter works', 'Heron yard', 'Trading'];
  assert.deepEqual(panelOn(home), { said: [EXPORT_TAKES_WORDS, DATES, FILE_AMOUNTS_WORDS], ways: READY });
  const whole = fileFrom(home);
  assert.deepEqual([whole.name, whole.type, heldBy(whole.text)], ['financial-statements-2046-02-01-to-2046-05-31.csv', FILE_TYPE, namesOf(EVERY_BOOK)]);
  assert.equal(whole.text, exportCsvOf(EVERY_BOOK.map((word) => bookWith(report, word)), dates));
  assert.deepEqual(printedFrom(home), namesOf(EVERY_BOOK));

  // Your own page: your three statements.
  await home.go('personal');
  assert.deepEqual(panelOn(home), { said: ['The Personal income statement, balance sheet and cash flow.', DATES, FILE_AMOUNTS_WORDS], ways: READY });
  const mine = fileFrom(home);
  assert.deepEqual([mine.name, mine.type, heldBy(mine.text)], ['financial-statements-personal-2046-02-01-to-2046-05-31.csv', FILE_TYPE, ['Personal · Income statement', 'Personal · Balance sheet', 'Personal · Cash flow']]);
  assert.equal(mine.text, exportCsvOf([bookWith(report, 'Personal')], dates));
  assert.deepEqual(printedFrom(home), ['Personal · Income statement', 'Personal · Balance sheet', 'Personal · Cash flow']);

  // The business page: the three of each business book, whichever of them is open.
  await home.go('business');
  home.press('Heron yard', home.card());
  assert.deepEqual(panelOn(home), { said: ['The Business income statement, balance sheet and cash flow.', DATES, FILE_AMOUNTS_WORDS], ways: READY });
  const companies = fileFrom(home);
  assert.deepEqual([companies.name, heldBy(companies.text)], ['financial-statements-business-2046-02-01-to-2046-05-31.csv', namesOf(['Otter works', 'Heron yard'])]);
  assert.equal(companies.text, exportCsvOf([bookWith(report, 'Otter works'), bookWith(report, 'Heron yard')], dates));
  assert.deepEqual(printedFrom(home), namesOf(['Otter works', 'Heron yard']));

  // The desks' page.
  await home.go('trading');
  assert.deepEqual(panelOn(home), { said: ['The Trading income statement, balance sheet and cash flow.', DATES, FILE_AMOUNTS_WORDS], ways: READY });
  const desks = fileFrom(home);
  assert.deepEqual([desks.name, heldBy(desks.text)], ['financial-statements-trading-2046-02-01-to-2046-05-31.csv', namesOf(['Trading'])]);
  assert.equal(desks.text, exportCsvOf([bookWith(report, 'Trading')], dates));
  assert.deepEqual(printedFrom(home), namesOf(['Trading']));

  // THE STATEMENTS' PAGE: the one statement that is open, and no other. The Heron yard's income statement, BYTE FOR BYTE.
  await home.go('statements');
  home.press('Heron yard', home.card());
  assert.deepEqual([home.on(), panelOn(home)], [['book-heron', 'income', 'Heron yard book'], { said: ['Heron yard · Income statement.', DATES, FILE_AMOUNTS_WORDS], ways: READY }]);
  const one = fileFrom(home);
  assert.deepEqual([one.name, one.type, one.text], ['financial-statements-heron-yard-income-statement-2046-02-01-to-2046-05-31.csv', FILE_TYPE, HERON_INCOME_FILE]);
  assert.equal(one.text, exportCsvOf([bookWith(report, 'Heron yard', ['income'])], dates));
  assert.deepEqual(printedFrom(home), ['Heron yard · Income statement']);
  // Its own button opens the same panel; another statement of it, and another book, are taken in their turn.
  home.press('Cash flow', home.card());
  home.press('Export statement', home.card());
  assert.deepEqual([home.opened(), wordsIn(home.panel('export'), '.fr-said')], [['export'], ['Heron yard · Cash flow.', DATES, FILE_AMOUNTS_WORDS]]);
  home.press('Close', home.panel('export'));
  const flow = fileFrom(home);
  assert.deepEqual([flow.name, heldBy(flow.text), flow.text], ['financial-statements-heron-yard-cash-flow-2046-02-01-to-2046-05-31.csv', ['Heron yard · Cash flow'], exportCsvOf([bookWith(report, 'Heron yard', ['cash'])], dates)]);
  home.press('Trading', home.card());
  home.press('Balance sheet', home.card());
  const sheet = fileFrom(home);
  assert.deepEqual([sheet.name, heldBy(sheet.text), printedFrom(home)], ['financial-statements-trading-balance-sheet-2046-02-01-to-2046-05-31.csv', ['Trading · Balance sheet'], ['Trading · Balance sheet']]);
  assert.deepEqual([home.browser.saved.length, home.browser.printed], [7, 6]);
  // exportCsvOf writes no row of a statement it is not handed: a book with none has no row at all.
  assert.deepEqual([heldBy(exportCsvOf([{ word: 'Made-up book', statements: {} }, bookWith(report, 'Heron yard', ['balance'])], dates)), exportCsvOf([{ word: 'Made-up book', statements: {} }], dates).split('\r\n').length], [['Heron yard · Balance sheet'], 2]);

  // WHAT IS WAITED FOR. The desks' balance sheet is still being read: a page that shows it waits, and a page that does not is ready.
  const late = homeOn(full);
  late.hand(stands(withStatement(report, 'trading', 'balance', READING)));
  await late.go('personal');
  assert.deepEqual(panelOn(late), { said: ['The Personal income statement, balance sheet and cash flow.', DATES, FILE_AMOUNTS_WORDS], ways: READY });
  assert.equal(fileFrom(late).text, mine.text);
  await late.go('business');
  assert.deepEqual([panelOn(late).ways, fileFrom(late).text === companies.text], [READY, true]);
  await late.go('dashboard');
  assert.deepEqual(panelOn(late), { said: [EXPORT_TAKES_WORDS, DATES, LEDGER_LOADING_WORDS, FILE_AMOUNTS_WORDS], ways: WAITS });
  await late.go('trading');
  assert.deepEqual(panelOn(late), { said: ['The Trading income statement, balance sheet and cash flow.', DATES, LEDGER_LOADING_WORDS, FILE_AMOUNTS_WORDS], ways: WAITS });
  // On the statements' page the desks' income statement is open, and it was read; their balance sheet was not yet.
  await late.go('statements');
  assert.deepEqual([late.on(), panelOn(late)], [['trading', 'income', 'Trading book'], { said: ['Trading · Income statement.', DATES, FILE_AMOUNTS_WORDS], ways: READY }]);
  assert.equal(fileFrom(late).text, exportCsvOf([bookWith(report, 'Trading', ['income'])], dates));
  late.press('Balance sheet', late.card());
  assert.deepEqual(panelOn(late), { said: ['Trading · Balance sheet.', DATES, LEDGER_LOADING_WORDS, FILE_AMOUNTS_WORDS], ways: WAITS });
  assert.equal(late.browser.saved.length, 3, 'nothing was taken while a page waited');

  // WHAT WAS NOT READ IS NAMED ALONE: by a page that shows it. The Heron yard's cash flow and the desks' income statement were not read.
  const HERON_WHY = 'Made-up: the cash flow was not read';
  const holed = withStatement(withStatement(report, 'book-heron', 'cash', failedBy(HERON_WHY)), 'trading', 'income', failedBy('Made-up: the trades were not added'));
  const torn = homeOn(full);
  torn.hand(stands(holed));
  await torn.go('dashboard');
  assert.deepEqual(panelOn(torn), { said: [EXPORT_TAKES_WORDS, DATES, notReadWords('Heron yard · Cash flow'), notReadWords('Trading · Income statement'), FILE_AMOUNTS_WORDS], ways: READY });
  await torn.go('personal');
  assert.deepEqual(panelOn(torn), { said: ['The Personal income statement, balance sheet and cash flow.', DATES, FILE_AMOUNTS_WORDS], ways: READY });
  await torn.go('trading');
  assert.deepEqual(panelOn(torn).said, ['The Trading income statement, balance sheet and cash flow.', DATES, notReadWords('Trading · Income statement'), FILE_AMOUNTS_WORDS]);
  await torn.go('business');
  assert.deepEqual(panelOn(torn), { said: ['The Business income statement, balance sheet and cash flow.', DATES, 'Heron yard · Cash flow was not read. The file says so in its place.', FILE_AMOUNTS_WORDS], ways: READY });
  // Its file says so in that statement's place, in one row, and holds no row of the desks.
  const notRead = fileFrom(torn).text.split('\r\n').filter((line) => line.startsWith('Heron yard,Cash flow,'));
  assert.deepEqual(notRead, [`Heron yard,Cash flow,,${HERON_WHY},Not read,2046-02-01,2046-05-31,2046-04-20,,,,,,,`]);
  assert.deepEqual(heldBy(torn.browser.saved[0].text), namesOf(['Otter works', 'Heron yard']));
  await torn.go('statements');
  torn.press('Heron yard', torn.card());
  assert.deepEqual([torn.on(), panelOn(torn).said], [['book-heron', 'income', 'Heron yard book'], ['Heron yard · Income statement.', DATES, FILE_AMOUNTS_WORDS]]);
  torn.press('Cash flow', torn.card());
  assert.deepEqual([panelOn(torn), wordsIn(torn.card(), '.fr-none')], [{ said: ['Heron yard · Cash flow.', DATES, notReadWords('Heron yard · Cash flow'), FILE_AMOUNTS_WORDS], ways: READY }, [HERON_WHY]]);

  // A BOOK THAT IS NOT AMONG THE BOOKS ANY MORE: the Heron yard is open on the statements' page, and the books are read again without it.
  const fewer = reportOver(readsOver(PLAIN));
  torn.hand(stands(fewer));
  await torn.go('statements');
  assert.deepEqual([torn.on(), torn.offered(), wordsIn(torn.card(), '.fr-none')], [['book-heron', 'cash', REPORT_TITLE], ['Personal', 'Business', 'Trading'], [BOOK_GONE_WORDS]]);
  assert.deepEqual(panelOn(torn), { said: [BOOK_GONE_WORDS, DATES, FILE_AMOUNTS_WORDS], ways: WAITS }, 'it is said in words, and nothing of it is taken');
  // Another book is turned to, and its statement is taken; and a book's page was never on the book that is gone.
  torn.press('Business', torn.card());
  assert.deepEqual([torn.on(), panelOn(torn)], [['business', 'cash', 'Business book'], { said: ['Business · Cash flow.', DATES, FILE_AMOUNTS_WORDS], ways: READY }]);
  assert.equal(fileFrom(torn).name, 'financial-statements-business-cash-flow-2046-02-01-to-2046-05-31.csv');
  await torn.go('business');
  assert.deepEqual([torn.on(), panelOn(torn).ways, heldBy(fileFrom(torn).text)], [['business', 'income', REPORT_TITLE], READY, namesOf(['Business'])]);

  // While the books are read, and when they were not: the page's own words, and nothing to take.
  const early = homeOn(full);
  early.hand(READING);
  await early.go('business');
  assert.deepEqual(panelOn(early), { said: ['The Business income statement, balance sheet and cash flow.', LEDGER_LOADING_WORDS, FILE_AMOUNTS_WORDS], ways: WAITS });
  early.hand(failedBy('Made-up: the books were not read'));
  await early.go('statements');
  assert.deepEqual(panelOn(early), { said: ['Business · Income statement.', 'Made-up: the books were not read', FILE_AMOUNTS_WORDS], ways: WAITS });
});

// ── P9 · HIDDEN, THE FILES AND THE SHEET ─────────────────────────────────────

/** Everything a reader, a pointer or a screen reader is told in a place: every attribute that is words — its name before it — and every word. */
const allIn = (within: Drawn): string[] => [within, ...within.inside].flatMap(({ props, own }) => [...Object.entries(props).flatMap(([name, held]) => (typeof held === 'string' ? [`${name}: ${held}`] : [])), own]);
/** An amount that is there to read: a currency's sign, a share, or a sign left before what is hidden. */
const AMOUNT_THERE = /\p{Sc}|\d%|[-+]•/u;
/** One field as a table's file writes it, in a line of its own. */
const written = (text: string): string => { const [, line, end, ...more] = csvText(['Made-up head'], [[text]]).split('\r\n'); assert.deepEqual([end, more], ['', []]); return line; };

test('P9 HIDDEN, THE FILES AND THE SHEET — while amounts are hidden no word and no attribute of the three books’ pages holds one, and their names, their words and their rows still stand; a table’s file writes a field that opens with a sign a spreadsheet works from after an apostrophe, quoted when it holds a comma too, so words stay words; an amount below nothing is written bare, with its currency’s three letters or none, and so is a tag alone, but not a tag with more after it; two Trading books’ lines say whose they are, and one’s do not; the stylesheet holds the rules of this step; and no color and no size is typed in the new files', async () => {
  // HIDDEN. The browser keeps the word; each book's page is drawn with it, over every book.
  const full = readsOver(FULL, { plan: YOUR_PLAN });
  const home = homeOn(full, { [AMOUNTS]: 'hidden' });
  const shown = homeOn(full);
  for (const book of HOME_BOOKS) {
    await home.go(book);
    await shown.go(book);
    assert.deepEqual(allIn(home.page).filter((words) => AMOUNT_THERE.test(words)), [], `${book}: no amount is left`);
    assert.ok(allIn(shown.page).filter((words) => AMOUNT_THERE.test(words)).length > 20, `${book}: and shown, the same page holds them`);
    // What is not an amount still stands: the numbers' names and the words under them, the chart's own button, the ring's parts and the card's rows.
    const names = (of: Home): string[] => of.page.all('[data-top-card]').flatMap((card) => wordsIn(card, '.fr-stat__name'));
    assert.deepEqual([names(home), home.page.all('[data-top-card]').map((card) => wordsIn(card, '.fr-stat__value').join())], [names(shown), BOOK_NUMBERS[book].map(({ key }) => (key === 'open' ? BLANK : HIDDEN_WORDS))], book);
    // The chart's end and the numbers' small lines are not drawn; the ring's parts and the card's rows are, with nothing in them.
    const marks = (of: Home): number[] => ['[data-worth-total]', '[data-top-line]', '[data-spending-part]', '[data-report-row]'].map((mark) => of.page.all(mark).length);
    const [parts, rows] = book === 'trading' ? [4, 5] : [3, 6];
    assert.deepEqual([marks(shown), marks(home)], [[1, book === 'trading' ? 3 : 4, parts, rows], [0, 0, parts, rows]], book);
    assert.deepEqual(wordsIn(home.one('[data-worth-chart]'), 'button').filter((words) => words !== ''), ['Show amounts'], book);
    const partsOf = (of: Home): string[] => of.page.all('[data-spending-part]').map(({ props }) => String(props['data-spending-part']));
    const rowNames = (of: Home): string[] => of.card().all('[data-report-row]').map(({ props }) => String(props['data-report-row']));
    assert.deepEqual([partsOf(home), rowNames(home), home.on()], [partsOf(shown), rowNames(shown), shown.on()], book);
  }
  // Under each number the words stand, and the amount that led them does not.
  await home.go('personal');
  assert.deepEqual(numbersIn(home), ['in | Income | •••• | •••• vs plan', 'out | Spending | •••• | •••• over plan', 'left | Net savings | •••• | •••• saved', 'cash | Cash on hand | •••• | Closing balance']);
  await home.go('trading');
  assert.deepEqual(numbersIn(home), ['equity | Account equity | •••• | Net of margin', 'realized | Realized P&L | •••• | 3 closed trades', 'open | Open P&L | — | No live prices yet', 'left | Net trading P&L | •••• | •••• win rate, 3 trades']);
  // A number pressed while they are hidden opens its statement all the same, with nothing in it to read.
  pressNumber(home, 'equity');
  assert.deepEqual([home.on(), groupsIn(home.card()), allIn(home.page).filter((words) => AMOUNT_THERE.test(words))], [['trading', 'balance', REPORT_TITLE], ['open Assets', 'open Liabilities', 'open Equity'], []]);
  // The file still holds them, as its panel says — from a book's page too.
  home.press(EXPORT_WORDS);
  assert.deepEqual(wordsIn(home.panel('export'), '.fr-said').slice(-1), [`${FILE_AMOUNTS_WORDS} Print view keeps them hidden.`]);
  home.press(DOWNLOAD_WORDS, home.panel('export'));
  assert.match(home.browser.saved[0].text, /\r\nTrading,Balance sheet,,Total equity,Total,2046-02-01,2046-05-31,2046-04-20,5300\.00,5195\.00,5180\.00,,4600\.00,5180\.00,580\.00\r\n/);

  // WORDS STAY WORDS. A field that opens with one of the six is written after an apostrophe.
  assert.deepEqual(
    ['=1+1', '+44 made-up', '-made-up', '@made-up and more', '\tmade-up', '=', '+', '-', '@', '\t', '-@', '@-1', '==', '+-12.50'].map(written),
    ['\'=1+1', '\'+44 made-up', '\'-made-up', '\'@made-up and more', '\'\tmade-up', '\'=', '\'+', '\'-', '\'@', '\'\t', '\'-@', '\'@-1', '\'==', '\'+-12.50'],
  );
  // With a comma in it too, a quote, or a line's end: after the apostrophe, and then quoted as every field is.
  assert.deepEqual(['=SUM(A1,B2)', '-made-up, and more', '+1,200.00', '@made,up', '="x"', '-1,200.00'].map(written), ['"\'=SUM(A1,B2)"', '"\'-made-up, and more"', '"\'+1,200.00"', '"\'@made,up"', '"\'=""x"""', '"\'-1,200.00"']);
  assert.equal(csvText(['Made-up head'], [['\rmade-up'], ['=a\nb']]), 'Made-up head\r\n"\'\rmade-up"\r\n"\'=a\nb"\r\n');
  // AN AMOUNT BELOW NOTHING is written bare, as it was: with its currency's three letters, or none.
  assert.deepEqual(['-12.50', '-12', '-0.01', '-1234567.89', '-12.50 USD', '-0.01 EUR', '-7 JPY'].map(written), ['-12.50', '-12', '-0.01', '-1234567.89', '-12.50 USD', '-0.01 EUR', '-7 JPY']);
  // And nothing that only looks like one: small letters, a fourth letter, more after it, two signs, no digit before the point or after it, a gap.
  assert.deepEqual(['-12.50 usd', '-12.50 USDX', '-12.50 USD more', '--12', '-12.', '-.5', '- 12', '-12.50  USD', '-12.5.0', '-12e3', '-$12.50'].map(written),
    ['\'-12.50 usd', '\'-12.50 USDX', '\'-12.50 USD more', '\'--12', '\'-12.', '\'-.5', '\'- 12', '\'-12.50  USD', '\'-12.5.0', '\'-12e3', '\'-$12.50']);
  // A TAG ALONE is written bare; with more after it, or with anything a tag does not hold, it is words after an apostrophe.
  assert.deepEqual(['@made_up.tag9', '@a', '@Made.Up_2'].map(written), ['@made_up.tag9', '@a', '@Made.Up_2']);
  assert.deepEqual(['@made_up and more', '@made-up', '@made up', '@@made', '@made!', '@made_up '].map(written), ['\'@made_up and more', '\'@made-up', '\'@made up', '\'@@made', '\'@made!', '\'@made_up ']);
  // What opens with none of them is as it stands: a sign further in, a gap before one, an amount above nothing.
  assert.deepEqual(['made-up', 'a=b', '12.50', '(12.50)', ' =1+1', '', 'Made-up · words', '$-12.50', '1-2'].map(written), ['made-up', 'a=b', '12.50', '(12.50)', ' =1+1', '', 'Made-up · words', '$-12.50', '1-2']);
  // The heads go the same way, and so does the file of every table: tableCsv writes through csvText.
  assert.equal(csvText(['=Made-up', 'Plain', '-5.00'], [['+a', 'b', '@c']]), '\'=Made-up,Plain,-5.00\r\n\'+a,b,@c\r\n');
  const column: TableColumn<string> = { key: 'made-up', label: '@Made-up head of two', kind: 'value', words: (row) => row, sortKey: (row) => ({ kind: 'text', t: row }), csv: (row) => row };
  assert.equal(tableCsv([column], ['=1+1', '-3.00 USD', 'words']), '\'@Made-up head of two\r\n\'=1+1\r\n-3.00 USD\r\nwords\r\n');
  // csvField and csvMoney are what they were: the one quotes and adds nothing, the other writes a figure.
  assert.deepEqual([csvField('=1+1'), csvField('-x, y'), csvField('@tag'), csvMoney(-150), csvMoney(-5), csvMoney(0), csvMoney(123_456), csvMoney(null)], ['=1+1', '"-x, y"', '@tag', '-1.50', '-0.05', '0.00', '1234.56', '']);
  // In the statements' file: a book and an account a reader named with a sign keep their words, and a figure below nothing is a figure.
  const sums: Report = {
    nothing: null, months: [], note: 'Made-up note',
    places: [{ head: 'Made-up plan', kind: 'plan' }, { head: 'Made-up actual', kind: 'main' }, { head: 'Made-up variance', kind: 'apart' }],
    rows: [{ kind: 'final', key: 'made-up', name: '-Made-up, row', months: [], places: [madeUp(null), madeUp(-350_00), madeUp(0)], trend: [], ask: null, lines: [] }],
  };
  const year: ReportDates = { from: '2046-01-01', to: '2046-12-31', through: '2046-04-20', months: [] };
  assert.equal(exportCsvOf([{ word: '=Made-up book', statements: { income: stands(sums), cash: stands({ nothing: '+made-up words' }), balance: failedBy('@made_up') } }], year).split('\r\n').slice(1).join('\n'), [
    '\'=Made-up book,Income statement,,"\'-Made-up, row",Result,2046-01-01,2046-12-31,2046-04-20,,-350.00,0.00',
    '\'=Made-up book,Balance sheet,,@made_up,Not read,2046-01-01,2046-12-31,2046-04-20,,,',
    '\'=Made-up book,Cash flow,,\'+made-up words,Note,2046-01-01,2046-12-31,2046-04-20,,,',
    '',
  ].join('\n'));

  // TWO TRADING BOOKS' LINES SAY WHOSE THEY ARE. Both desks hold a cash account; the card's own lines, then the statement drawn from them.
  const linesOn = (reads: Reads): string[] => rowsOf(bookOf(reportOver(reads), 'Trading').statements.balance).rows.flatMap((row) => (row.key === 'assets' || row.key === 'liabilities' ? row.lines.map(({ name }) => name) : []));
  assert.deepEqual(linesOn(full), ['Pike cash · Pike desk', 'Rook cash · Rook desk', 'Shares · Rook desk', 'Margin loan · Rook desk']);
  // ONE TRADING BOOK'S DO NOT: there is nobody else's they could be.
  assert.deepEqual([linesOn(readsOver(PLAIN)), linesOn(readsOver([WREN, ROOK])), linesOn(readsOver(NO_CASH))], [['Pike cash'], ['Rook cash', 'Shares', 'Margin loan'], ['Shares', 'Margin loan']]);
  // Three desks, two of them with an account of one name and one code: each line its own book's, by code and then by name.
  assert.deepEqual(linesOn(readsOver([WREN, ROOK, SWIFT, PIKE])), ['Pike cash · Pike desk', 'Rook cash · Rook desk', 'Shares · Rook desk', 'Shares · Swift desk', 'Margin loan · Rook desk', 'Margin loan · Swift desk']);
  // The card itself, by both of its makers: the same names over two days and over the months.
  const cardNames = (reads: Reads): string[] => balanceSheetCardsOf(reads.sheets, reads.days).trading.groups.flatMap((group) => group.rows.map(({ name }) => name));
  assert.deepEqual([cardNames(full), cardNames(readsOver(PLAIN))], [['Pike cash · Pike desk', 'Rook cash · Rook desk', 'Shares · Rook desk', 'Margin loan · Rook desk'], ['Pike cash']]);

  // THE SHEET: the rules of this step, each by its selector — under a width, or under none.
  const sheet = postcss.parse(code(FRAME));
  const saysOf = (selector: string, under: string | null = null): Record<string, string> => {
    const said: Record<string, string> = {};
    sheet.walkRules((rule) => {
      const on = rule.parent?.type === 'atrule' ? (rule.parent as AtRule).params : null;
      if (rule.selector === selector && on === under) rule.walkDecls(({ prop, value }) => { said[prop] = value; });
    });
    return said;
  };
  // A number's small line takes its color from where its card stands, so a book's four numbers wear the Dashboard's four.
  assert.deepEqual([1, 2, 3, 4].map((at) => saysOf(`.fr-stat:nth-child(${at})`)), [{ '--fr-spark': '#204c7d' }, { '--fr-spark': '#187d6e' }, { '--fr-spark': '#a3762e' }, { '--fr-spark': '#7559a7' }]);
  const selectors: string[] = [];
  sheet.walkRules(({ selector }) => { selectors.push(selector); });
  assert.deepEqual(selectors.filter((selector) => selector.includes('data-top-card')), [], 'and no rule names a number by its key');
  // What opens a number covers its whole card, and the card lifts under a pointer.
  assert.deepEqual(saysOf('.fr-stat:has(.fr-stat__open)'), { position: 'relative', transition: 'border-color .18s, box-shadow .18s, transform .18s' });
  assert.deepEqual(saysOf('.fr-stat:has(.fr-stat__open):hover'), { 'border-color': '#b0bfcb', 'box-shadow': '0 4px 9px #0825420b', transform: 'translateY(-2px)' });
  assert.deepEqual(saysOf('.fr-stat__open'), { display: 'flex', 'align-items': 'center', gap: 'inherit', width: '100%', 'text-align': 'left' });
  assert.deepEqual(saysOf('.fr-stat__open::after'), { content: '\'\'', position: 'absolute', inset: '0', 'border-radius': '13px' });
  assert.deepEqual([saysOf('.fr-stat__open:focus-visible'), saysOf('.fr-stat__open:focus-visible::after')], [{ outline: 'none' }, { outline: '2px solid var(--fr-ring)', 'outline-offset': '1px' }]);
  assert.deepEqual(saysOf('.fr-stat__open svg:last-child'), { width: '15px', height: '15px', 'margin-left': 'auto', color: '#8895a5' });
  assert.deepEqual(saysOf('.fr-graph__of'), { 'font-size': '14px', 'font-weight': '505', 'letter-spacing': '-0.015em', color: 'var(--fr-gray)' });
  // The card is scrolled to under the band's gap, and draws no ring of its own when it takes the focus.
  assert.deepEqual([saysOf('.fr-report')['scroll-margin-top'], saysOf('.fr-report:focus'), saysOf('.fr-report__head .fr-switch')], ['var(--fr-gap)', { outline: 'none' }, { 'margin-left': 'auto' }]);
  assert.deepEqual(saysOf('.fr-report__open'), { display: 'grid', flex: 'none', 'place-items': 'center', width: '33px', height: '33px', border: '1px solid var(--fr-line)', 'border-radius': '7px' });
  assert.deepEqual([saysOf('.fr-report__open:hover'), saysOf('.fr-report__open:focus-visible'), saysOf('.fr-report__open:disabled'), saysOf('.fr-report__open svg')],
    [{ background: 'var(--fr-soft)' }, { outline: '2px solid var(--fr-ring)', 'outline-offset': '3px' }, { opacity: '.55' }, { width: '17px', height: '17px', 'stroke-width': '1.72' }]);
  // By width: the arrow after a number's name, the first rule of each block it is said in.
  const ARROW = '.fr-stat__open svg:last-child';
  const firstOf = (under: string): string[] => {
    const first: string[] = [];
    sheet.walkAtRules('media', ({ params, nodes }) => { if (params === under && nodes !== undefined) first.push(...nodes.filter((node) => node.type === 'rule').slice(0, 1).map((node) => (node.type === 'rule' ? node.selector : ''))); });
    return first;
  };
  const WIDTHS = ['(max-width: 1230px)', '(min-width: 941px) and (max-width: 1100px)', '(max-width: 940px)', '(max-width: 760px)', '(max-width: 600px)'];
  assert.deepEqual(WIDTHS.map(firstOf), [[ARROW], [ARROW], [ARROW], [ARROW], [ARROW]]);
  assert.deepEqual(WIDTHS.map((under) => saysOf(ARROW, under)), [{ width: '13px', height: '13px' }, { display: 'none' }, { display: 'none' }, { display: 'block' }, { display: 'none' }]);
  assert.deepEqual([saysOf('.fr-report__head .fr-graph__title', '(max-width: 600px)'), saysOf('.fr-report__head .fr-switch', '(max-width: 600px)')], [{ 'margin-right': 'auto' }, { order: '1', 'margin-left': '0' }]);
  // Where motion is reduced a number's card does not move either: it stands first in that rule's list.
  const still: string[] = [];
  sheet.walkAtRules('media', (media) => { if (media.params === '(prefers-reduced-motion: reduce)') media.walkRules(({ selector }) => { still.push(selector); }); });
  assert.deepEqual([still.length, still.map((selector) => selector.startsWith(':is(.fr-stat, .fr-rail, ')), still.map((selector) => saysOf(selector, '(prefers-reduced-motion: reduce)'))], [1, [true], [{ transition: 'none' }]]);
  // Each class of this step is worn by a file of it, and ruled.
  for (const [worn, files] of [['fr-stat__open', [TOP]], ['fr-graph__of', [TOP]], ['fr-report__open', [REPORT]], ['fr-rail__row', [RAIL]]] as const) {
    for (const file of files) assert.ok(new RegExp(`['" ]${worn}['" ]`).test(code(file)), `${worn} is worn in ${file}`);
    assert.ok(selectors.some((selector) => new RegExp(`\\.${worn}(?![\\w-])`).test(selector)), `${worn} has a rule`);
  }

  // THE NEW FILES type no color and no size: the look is the sheet's, and theirs is a class's name.
  const NEW_FILES = [PAGES_LEAF, BOOK_TOP_LEAF, LINK, LAYOUT, UNDER_PAGE];
  for (const file of [...NEW_FILES, HOME_PAGE]) assert.doesNotMatch(code(file), /#[0-9a-f]{3,8}\b|rgba?\(|hsl|\d(?:px|rem|em)\b|text-\[|(?:text|bg|border)-(?:brand|green|red|white|black)|style=/i, file);
  // And none of them reads a row, a cookie, the environment or what the browser keeps; the two pages and the layout read nothing but an address.
  for (const file of [...NEW_FILES, HOME_PAGE]) assert.doesNotMatch(code(file), /prisma|cookies\(|headers\(|process\.env|localStorage|sessionStorage|document\.cookie|fetch\(/, file);
  assert.deepEqual([LAYOUT, HOME_PAGE, UNDER_PAGE].map((file) => count(code(file), '\'use client\'')), [0, 0, 0], 'the pages and their layout are drawn on the server');
  assert.equal(count(code(LINK), '\'use client\''), 1);
});
