/**
 * DASH-10 (2027-01-02) — A PAGE FOR YOUR TRAVEL, WITH ITS FOUR NUMBERS.
 *
 * src/lib/home/dashboardPages.ts names a sixth page, your travel's, and the words of its row of the menu; the side menu
 * (src/components/shell/Rail.tsx) draws that row last under the books' name. src/lib/home/travelTop.ts makes the page's numbers from what
 * src/lib/home/homeTop.ts works of your travel (travelTotalsOf, travelDaysOf), its plan said to the dollar (bookTop.ts toTheDollar).
 * src/components/home/HomeTop.tsx draws them over the ring of travel alone, and the fourth number of the Dashboard opens the page. The host
 * (HomeStatements.tsx) draws no card of statements there, which the card's own types hold too (HomeReport.tsx, homeExport.ts), and
 * src/components/shell/frame.css lays out the row the ring stands in.
 *
 *   V1 THE PAGE · V2 THE MENU AND THE NUMBER THAT OPENS IT · V3 THE FOUR NUMBERS · V4 WHAT EACH WAITS FOR · V5 THE PAGE DRAWN ·
 *   V6 HIDDEN, AND THE SHEET
 *
 * Made-up everything: the book, its accounts, its entries, its plan, the days and the cents. Every figure a test expects was worked by hand
 * from what stands below. No database, no browser, no network: the files' own code is run over stand-ins, the leaves the real ones. It pins
 * this step's own files.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import postcss, { type AtRule } from 'postcss';
import * as React from 'react';
import { createElement } from 'react';
import ts from 'typescript';
Object.assign(globalThis, { React }); // the components' JSX reads React as a global under tsx (monthCards01.test.ts's way)
import { code } from '../sourceText';
import * as answers from '../answers';
import { ANSWERS_HOME } from '../answers';
import * as functionalCurrency from '../books/functionalCurrency';
import { functionalMoneyWords } from '../books/functionalCurrency';
import { shiftDay } from '../budget/reportView';
import * as balanceSheetCard from '../home/balanceSheetCard';
import { balanceSheetDaysOf, type BalanceMonthsRead, type BalanceSheetDay, type BalanceSheetRead } from '../home/balanceSheetCard';
import * as bookTop from '../home/bookTop';
import { toTheDollar } from '../home/bookTop';
import * as cashActivities from '../home/cashActivities';
import * as compareCards from '../home/compareCards';
import { NOTHING_IN_DATES_WORDS, dayCentsOf, type CompareRead } from '../home/compareCards';
import * as dashboardPages from '../home/dashboardPages';
import {
  BOOKS_MENU_PAGES, BOOKS_MENU_WORDS, HOME_BOOKS, HOME_PAGES, HOME_PAGE_NAMES, TRAVEL_MENU_WORDS, TRAVEL_PAGE, homeMenuNameOf, homePageOf, homePagePath, homePageWith,
  type HomePage, type StatementsPage,
} from '../home/dashboardPages';
import * as hiddenAmounts from '../home/hiddenAmounts';
import { HIDDEN_WORDS, HIDE_AMOUNTS_WORDS, SHOW_AMOUNTS_WORDS, hiddenCardOf } from '../home/hiddenAmounts';
import * as homeBanner from '../home/homeBanner';
import * as homeBlog from '../home/homeBlog';
import * as homeDates from '../home/homeDates';
import { homeDatesOf, type HomeSpan } from '../home/homeDates';
import * as homeExport from '../home/homeExport';
import { EXPORT_WORDS, bookTakesWords, takenWordsOf } from '../home/homeExport';
import { HOME_NAME } from '../home/homeName';
import * as homeReport from '../home/homeReport';
import * as homeStatements from '../home/homeStatements';
import {
  PERSONAL_FLOW_KEY, TRADING_FLOW_KEY, holdsMonthColumns, spanMonthsOf,
  type BookRef, type CashFlowRead, type CashLineRead, type CashMonthRead, type PnlItem, type PnlRow, type ProfitAndLoss, type SpanMonthsRead, type SpanStatementsRead,
} from '../home/homeStatements';
import * as homeTop from '../home/homeTop';
import {
  HomeTopError, NO_TRAVEL_DAYS_WORDS, SPENDING_TITLE, TOP_CARDS, TOP_KEYS, TOP_NAME, costADayWords, runningOf, travelCardOf,
  travelDaysOf, travelTotalsOf, type TopCard,
} from '../home/homeTop';
import * as monthCards from '../home/monthCards';
import * as statementCard from '../home/statementCard';
import { statementFailedWords, type StatementLine } from '../home/statementCard';
import * as travelTop from '../home/travelTop';
import {
  IN_PERSONAL_BOOKS_WORDS, NO_BUDGET_WORDS, PER_TRAVEL_DAY_WORDS, PLANNED_WORDS, TRAVEL_NUMBERS, TRAVEL_NUMBER_KEYS, ofDaysWords, travelDaysCountOf, travelNumbersOf,
} from '../home/travelTop';
import * as worthChart from '../home/worthChart';
import type { BalanceMove, BalanceMovesRead } from '../home/worthChart';
import * as liveStopWords from '../liveStopWords';
import * as nav from '../nav';
import * as offer from '../offer';
import * as ledger from '../operations/ledger';
import { BOOK_WORDS, ONE_TIME_WORDS, PLANNED_WORD, spanDays, type BookWord, type LedgerCovers, type LedgerPlanRow, type LedgerSheetRow } from '../operations/ledger';
import type { LocationClass } from '../operations/locationClass';
import * as operationsWork from '../operations/work';
import * as shellFrame from '../shellFrame';
import * as tableWords from '../table/words';
import { BLANK } from '../table/words';
import * as toolRegistry from '../toolRegistry';
import type { Read } from '@/components/workbench/operations/week/weekReads';
import * as homeBalanceSheets from '@/components/home/HomeBalanceSheets';
import * as homeStatementCard from '@/components/home/HomeStatementCard';
import type { CardState } from '@/components/home/HomeStatementCard';
import { homeStatementsByMonthStateOf, homeStatementsStateOf, type HomeStatementsState } from '@/components/home/HomeStatements';
import { hiddenTravelTopOf, homeTopStateOf, travelTopStateOf, type StatementsOfTop, type TopInput, type TravelTopState } from '@/components/home/HomeTop';
import * as lineEntries from '@/components/home/LineEntries';

const PAGES_LEAF = 'src/lib/home/dashboardPages.ts';
const TRAVEL_LEAF = 'src/lib/home/travelTop.ts';
const EXPORT_LEAF = 'src/lib/home/homeExport.ts';
const LINK = 'src/components/home/HomePageLink.tsx';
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
const money = (cents: number): string => functionalMoneyWords(cents);
/** What a refusal of the top's leaves is told by: its class, its code, and its words after the class's own opening. */
const refusedBy = (work: () => unknown): readonly [string, string, string] => {
  try {
    work();
  } catch (error) {
    if (error instanceof HomeTopError) return [error.name, error.code, error.message.replace(/^[A-Z ]+: /, '')];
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

// ── THE BOOK: one Personal book, every read cut from the same entries ────────

const LARK: BookRef = { id: 'book-lark', name: 'Lark house', type: 'personal' };

type Kind = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
interface Account { readonly code: string; readonly name: string; readonly kind: Kind }
const account = (saved: string, name: string, kind: Kind): Account => ({ code: saved, name, kind });
const L_CASH = account('1010', 'Lark checking', 'asset');
const L_OPEN = account('3010', 'Lark opening', 'equity');
const L_PAY = account('4010', 'Wages', 'revenue');
const L_RENT = account('6010', 'Rent', 'expense'); // a cost of home
const L_FOOD = account('6110', 'Groceries', 'expense'); // a cost of home, never planned
const L_ROOMS = account('7010', 'Rooms', 'expense'); // a cost of travel
const L_FARES = account('7110', 'Fares', 'expense'); // a cost of travel
const L_MEALS = account('9010', 'Meals out', 'expense'); // a cost of travel, never planned

/** An entry: its day, what it says, and its lines, each an account and its cents — a debit above nothing, a credit below. */
interface Entry { readonly day: string; readonly says: string; readonly lines: readonly (readonly [Account, number])[] }
const entry = (day: string, says: string, ...lines: Entry['lines'][number][]): Entry => {
  assert.equal(lines.reduce((sum, [, cents]) => sum + cents, 0), 0, `${says}: its debits are its credits`);
  return { day, says, lines };
};
const ENTRIES: readonly Entry[] = [
  // before the dates
  entry('2047-01-04', 'Lark opens', [L_CASH, 900_000], [L_OPEN, -900_000]),
  // February
  entry('2047-02-02', 'Wages', [L_CASH, 520_000], [L_PAY, -520_000]),
  entry('2047-02-03', 'Rent', [L_RENT, 170_000], [L_CASH, -170_000]),
  entry('2047-02-11', 'Groceries', [L_FOOD, 21_450], [L_CASH, -21_450]),
  entry('2047-02-20', 'Rooms by the lake', [L_ROOMS, 48_250], [L_CASH, -48_250]),
  // March
  entry('2047-03-05', 'Fares north', [L_FARES, 31_975], [L_CASH, -31_975]),
  entry('2047-03-06', 'Rooms in the hills', [L_ROOMS, 26_500], [L_CASH, -26_500]),
  entry('2047-03-08', 'Meals out', [L_MEALS, 7_380], [L_CASH, -7_380]),
  // April, through today
  entry('2047-04-10', 'Fares south', [L_FARES, 12_000], [L_CASH, -12_000]),
];
/** Before every entry. */
const EVER = '2047-01-01';
const TODAY = '2047-04-18';
/** The dates: four months. The books are read through today, so May is a month they were not read over. */
const BAR: HomeSpan = { from: '2047-02-01', to: '2047-05-31' };
/** The dates as an address holds them. */
const DATES = 'from=2047-02-01&to=2047-05-31';
const BAR_SEARCH = `?${DATES}`;
/** Dates wholly after today, which hold no books day. */
const AHEAD: HomeSpan = { from: '2047-07-01', to: '2047-08-31' };

/** An account's line as its statement signs it: an asset's and a cost's debits, the others' credits. */
const signed = ({ kind }: Account, cents: number): number => (kind === 'asset' || kind === 'expense' ? cents : -cents);
/** What each account of a kind holds over some days, by its code. */
function linesOf(kind: Kind, from: string, through: string): StatementLine[] {
  const sums = new Map<Account, number>();
  for (const { day, lines } of ENTRIES) {
    if (day < from || day > through) continue;
    for (const [own, cents] of lines) {
      if (own.kind !== kind) continue;
      const held = sums.get(own);
      sums.set(own, signed(own, cents) + (held === undefined ? 0 : held));
    }
  }
  return [...sums].map(([{ code: saved, name }, cents]) => ({ code: saved, name, cents })).sort((a, b) => byText(a.code, b.code));
}
const added = (lines: readonly StatementLine[]): number => lines.reduce((sum, { cents }) => sum + cents, 0);
/** The balance sheets over some days, as the route answers them: no bank account is linked. */
const sheetsOver = (days: readonly string[]): BalanceSheetRead => ({
  days: days.map((day): BalanceSheetDay => {
    const [assets, liabilities] = [linesOf('asset', EVER, day), linesOf('liability', EVER, day)];
    return { day, books: [{ ...LARK, assets, liabilities, equity: [], total_assets_cents: added(assets), total_liabilities_cents: added(liabilities), total_equity_cents: added(assets) - added(liabilities), difference_cents: 0 }] };
  }),
  bank: [],
});
/** What every account of the book moved by on each day of a span, as the route answers it. */
const movesOver = (from: string, through: string): BalanceMovesRead => {
  const every: string[] = [];
  for (let day = from; day <= through; day = shiftDay(day, 1)) every.push(day);
  return {
    from, through,
    moves: every.flatMap((day) => (['asset', 'liability'] as const).flatMap((side) =>
      linesOf(side, day, day).filter(({ cents }) => cents !== 0).map(({ code: saved, cents }): BalanceMove => ({ day, book_id: LARK.id, code: saved, side, cents })))),
  };
};
/** One cash flow, as the route answers it: the cash accounts of its books, and month by month every line of the entries that touched them. */
function flowOver(key: string, cash: readonly Account[], from: string, through: string): CashFlowRead {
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
      lines: [...sums].filter(([own]) => !cash.includes(own)).map(([{ code: saved, name, kind }, { debits, credits }]): CashLineRead => ({ book_id: LARK.id, code: saved, name, type: kind, normal: 'D', debits_cents: debits, credits_cents: credits })),
    }];
  });
  return { key, rows: cash.map(({ code: saved, name }) => ({ book_id: LARK.id, code: saved, name })), months };
}

const AT = '2047-01-15T09:00:00.000Z';
/** A plan line of the Time tab with no record: its day, its account, its place, its cents, and the days its booking covers. `book` is the word of the book it is of — yours, unless another is named. */
const planned = (day: string, { code: saved, name }: Account, location: LocationClass | null, cents: number, covers: LedgerCovers | null = null, book: BookWord = BOOK_WORDS.personal): LedgerPlanRow => ({
  id: null, key: `routine_line:${name} ${day}:${AT}`, address: { kind: 'routine_line', id: `${name} ${day}`, instant: AT }, match: null,
  day, time: '09:00', place: null, book, location, segments: null, coa: { account: `${book.charAt(0)}-${saved}`, name },
  vendor: null, instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: name, rating: null, note: null, plannedItems: null, itemsAt: null, notes: null, what: null,
  cents, outcome: null, actualCents: null, varianceCents: null, plannedMinutes: null, loggedMinutes: null,
  endDay: day, recurring: ONE_TIME_WORDS, frequency: null, covers, allDay: false, went: PLANNED_WORD,
});
/**
 * The plan: the wages, the rent, and five lines of travel. The rooms are planned three times and the fares twice; the groceries and the meals
 * out are not planned at all. Its travel rows put nine days of the books on the road: three nights by the lake; the fares' day and four
 * nights in the hills, whose own row stands inside them; and two nights of a stay that goes on past today. The fares of May are after today.
 */
const PLAN: readonly LedgerSheetRow[] = [
  planned('2047-02-02', L_PAY, null, 500_000),
  planned('2047-02-03', L_RENT, 'homebase', 170_000),
  planned('2047-02-20', L_ROOMS, 'travel', 60_000, { from: '2047-02-20', to: '2047-02-23' }),
  planned('2047-03-05', L_FARES, 'travel', 45_000),
  planned('2047-03-06', L_ROOMS, 'travel', 30_000, { from: '2047-03-05', to: '2047-03-09' }),
  planned('2047-04-17', L_ROOMS, 'travel', 25_000, { from: '2047-04-17', to: '2047-04-21' }),
  planned('2047-05-10', L_FARES, 'travel', 15_000),
  // after the dates: a stay of July, which the dates ahead hold
  planned('2047-07-04', L_ROOMS, 'travel', 80_000, { from: '2047-07-04', to: '2047-07-09' }),
];

/** Every read of the page over some dates, answered — null those it does not ask with no books day. */
interface Reads {
  readonly bar: HomeSpan;
  readonly time: CompareRead;
  readonly sheets: BalanceSheetRead;
  readonly span: SpanStatementsRead | null;
  readonly months: SpanMonthsRead | null;
  readonly ends: BalanceMonthsRead | null;
  readonly moves: BalanceMovesRead | null;
}
function readsOver(bar: HomeSpan = BAR, plan: readonly LedgerSheetRow[] = PLAN): Reads {
  const days = balanceSheetDaysOf(bar, TODAY);
  const [from, through] = [bar.from, days.second.through];
  const asked = { bar, time: { from: bar.from, to: bar.to, sheet: plan.filter(({ day }) => bar.from <= day && day <= bar.to) }, sheets: sheetsOver(days.asked) };
  if (days.first === null) return { ...asked, span: null, months: null, ends: null, moves: null };
  const byMonth = spanMonthsOf(from, through);
  return {
    ...asked,
    span: {
      from, through,
      books: [{ ...LARK, revenue: linesOf('revenue', from, through), expenses: linesOf('expense', from, through), equity: [], unclassified: [] }],
      cash_flows: [flowOver(PERSONAL_FLOW_KEY, [L_CASH], from, through), flowOver(TRADING_FLOW_KEY, [], from, through)],
    },
    months: { from, through, books: [{ id: LARK.id, name: LARK.name, months: byMonth.map((m) => ({ month: m.month, revenue: linesOf('revenue', m.from, m.through), expenses: linesOf('expense', m.from, m.through) })) }] },
    ends: { from, through, books: [{ id: LARK.id, name: LARK.name, months: byMonth.map((m) => ({ month: m.month, through: m.through, assets: linesOf('asset', EVER, m.through), liabilities: linesOf('liability', EVER, m.through) })) }] },
    moves: movesOver(from, through),
  };
}
const readOf = <T,>(value: T | null): Read<T> | null => (value === null ? null : fine(value));
/** The page's state over some reads, as the page works it (HomeStatements.tsx): by month for dates that touch two or more. */
function stateOver({ bar, time, sheets, span, months, ends }: Reads): HomeStatementsState {
  const asked = { dates: homeDatesOf(bar, TODAY), today: TODAY, time: fine(time), span: readOf(span), sheets: fine(sheets) };
  return holdsMonthColumns(bar) ? homeStatementsByMonthStateOf(asked, readOf(months), readOf(ends)) : homeStatementsStateOf(asked);
}
/** The page's statements as its top is handed them — they stand. */
const statementsOver = (reads: Reads): Extract<StatementsOfTop, { readonly kind: 'ok' }> => { const state = stateOver(reads); return state.kind === 'ok' ? state : assert.fail(JSON.stringify(state)); };
/** What a top is worked from over some reads, every read of it answered — or some of it another way. No line of these books holds a trade, so no entry is asked for. */
const inputOver = (reads: Reads, other: Partial<TopInput> = {}): TopInput =>
  ({ statements: statementsOver(reads), span: reads.bar, today: TODAY, time: fine(reads.time), sheets: fine(reads.sheets), moves: readOf(reads.moves), entries: null, ...other });
/** Your income statement over some reads. */
const yoursOver = (reads: Reads): ProfitAndLoss => { const [yours] = statementsOver(reads).sections.filter(({ kind }) => kind === 'personal').map(({ pnl }) => okOf(pnl)); return yours; };
/** The statements with your income statement in another state: still read, or not read. */
const withYours = (reads: Reads, pnl: CardState<ProfitAndLoss>): StatementsOfTop => { const state = statementsOver(reads); return { ...state, sections: state.sections.map((section) => (section.kind === 'personal' ? { ...section, pnl } : section)) }; };

// ── A STATEMENT MADE BY HAND, for what the entries above do not come to ──────

/** A figure of a made-up statement: its cents — null, none — and words that say it is made up. */
const figure = (cents: number | null): { readonly cents: number | null; readonly text: string } => ({ cents, text: cents === null ? BLANK : `made-up ${cents}` });
/** A line of one: its name, what it came to, its plan — null, none — and what it came to in each month column, null where it holds none. */
const lineOf = (name: string, actual: number, budget: number | null, months: readonly (number | null)[]): PnlRow =>
  ({ key: `made-up\u0000${name}`, name, budget: figure(budget), actual: figure(actual), versus: figure(null), months: months.map(figure), opens: [], books: [] });
/** Which of four month columns the books were read over: the first three. */
const READ_OVER = [true, true, true, false] as const;
/**
 * Your income statement, made by hand: what came in, the costs of home, the costs of travel — each group under its heading, as the leaf draws
 * them, and a group of none not at all — and the bottom line, whose months say which of them the books were read over.
 */
function statementOf({ home, travel }: { readonly home: readonly PnlRow[]; readonly travel: readonly PnlRow[] }): ProfitAndLoss {
  const pay = lineOf('Pay', 400_000, null, [150_000, 150_000, 100_000, null]);
  const group = (key: string, lines: readonly PnlRow[]): PnlItem[] => (lines.length === 0 ? [] : [{ kind: 'label', key, name: `Made-up ${key}` }, ...lines.map((row): PnlItem => ({ kind: 'line', row }))]);
  const costs = [...home, ...travel];
  /** What some lines come to in a month column: those that hold a figure there, added. */
  const inMonth = (rows: readonly PnlRow[], at: number): number => rows.flatMap((row) => { const { cents } = row.months[at]; return cents === null ? [] : [cents]; }).reduce((sum, cents) => sum + cents, 0);
  const cameTo = (row: PnlRow): number => (row.actual.cents === null ? assert.fail(`${row.name} holds no figure`) : row.actual.cents);
  const bottom = lineOf('Made-up bottom line', cameTo(pay) - costs.reduce((sum, row) => sum + cameTo(row), 0), null, READ_OVER.map((read, at) => (read ? inMonth([pay], at) - inMonth(costs, at) : null)));
  return {
    key: PERSONAL_FLOW_KEY,
    items: [...group('income', [pay]), ...group('homebase', home), ...group('travel', travel), { kind: 'total', row: { ...bottom, key: 'net income' } }],
    months: ['Made-up first', 'Made-up second', 'Made-up third', 'Made-up fourth'],
    span: { from: '2047-02-01', through: '2047-04-18' },
  };
}
/** The costs of home of the made-up statement: 1,023.45 in all. */
const HOME_LINES = [lineOf('Hearth', 90_000, 90_000, [30_000, 30_000, 30_000, null]), lineOf('Pantry', 12_345, null, [5_000, null, 7_345, null])];
/**
 * Its costs of travel: 300.50 + 125.00 + 49.99 = 475.49. By month 120.49, 135.00 and 220.00, so their running total is 0, 120.49, 255.49,
 * 475.49. Two of the three are planned, 250.00 and 180.50: 430.50 in all, which is 44.99 under what was spent.
 */
const TRAVEL_LINES = [
  lineOf('Berths', 30_050, 25_000, [10_050, null, 20_000, null]),
  lineOf('Ferries', 12_500, null, [null, 12_500, null, null]),
  lineOf('Suppers', 4_999, 18_050, [1_999, 1_000, 2_000, null]),
];
const MADE = statementOf({ home: HOME_LINES, travel: TRAVEL_LINES });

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
 * A page, stood in (dash09.test.ts's way): React's states, refs, effects and stores held for each component by where it stands and by its key, and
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
  '@/lib/answers': answers, '@/lib/books/functionalCurrency': functionalCurrency, '@/lib/home/balanceSheetCard': balanceSheetCard, '@/lib/home/bookTop': bookTop, '@/lib/home/cashActivities': cashActivities,
  '@/lib/home/compareCards': compareCards, '@/lib/home/dashboardPages': dashboardPages, '@/lib/home/hiddenAmounts': hiddenAmounts, '@/lib/home/homeBanner': homeBanner, '@/lib/home/homeDates': homeDates,
  '@/lib/home/homeExport': homeExport, '@/lib/home/homeReport': homeReport, '@/lib/home/homeStatements': homeStatements, '@/lib/home/homeTop': homeTop, '@/lib/home/monthCards': monthCards,
  '@/lib/home/statementCard': statementCard, '@/lib/home/travelTop': travelTop, '@/lib/home/worthChart': worthChart, '@/lib/operations/ledger': ledger, '@/lib/operations/work': operationsWork,
  '@/lib/shellFrame': shellFrame, '@/lib/table/words': tableWords, '@/lib/localToday': { localToday: (): string => TODAY },
};
/** Every picture the page's files draw. */
const PAGE_PICTURES = pictures(
  'ArrowDownRight', 'ArrowUpRight', 'Banknote', 'BriefcaseBusiness', 'CalendarDays', 'ChartCandlestick', 'ChartColumnBig', 'ChartLine', 'ChevronDown', 'ChevronRight', 'Download', 'Eye', 'EyeOff', 'Info',
  'Maximize2', 'PiggyBank', 'Plane', 'Printer', 'ReceiptText', 'Rows3', 'Scale', 'Search', 'UserRound', 'Wallet', 'X',
);

/**
 * THE PAGE ON ONE STAGE, as the layout's client mounts it (src/components/answers/AnswersClient.tsx): the band's two buttons, and the host
 * under them. The host's own code (HomeStatements.tsx) runs over the top's, the card's, the chart's, the picks' and the link's own, their
 * leaves the real ones. Every reader is the test's: it notes what it is asked, and answers the reads. The address is the test's to move, and
 * the query the browser holds is the dates' own with one thing more, which is no date.
 */
function homeOn(reads: Reads, kept: Readonly<Record<string, string>> = {}) {
  const browser = browserWith(kept);
  const dates = `?from=${reads.bar.from}&to=${reads.bar.to}`;
  browser.notes.search = `${dates}&view=months`;
  const set = stage(browser);
  let address: string | null = ANSWERS_HOME;
  const asked: string[] = [];
  const answering = <T,>(name: string, value: T | null) => async (...by: readonly unknown[]): Promise<Read<T>> => {
    asked.push([name, ...by.flat()].join(' '));
    return value === null ? assert.fail(`${name} is not asked on these dates`) : fine(value);
  };
  const navigation = { usePathname: (): string | null => address, useSearchParams: (): URLSearchParams => new URLSearchParams(dates) };
  const around: Props = {
    ...LEAVES, 'next/navigation': navigation, 'lucide-react': PAGE_PICTURES,
    '@/components/home/HomePageLink': set.load(LINK, { 'next/link': NEXT_LINK, 'next/navigation': navigation, ...LEAVES }),
    '@/components/home/LineEntries': lineEntries, '@/components/home/HomeBalanceSheets': homeBalanceSheets, '@/components/home/HomeStatementCard': homeStatementCard,
    '@/components/home/statementReads': {
      readStatements: answering('statements', reads.span), readStatementMonths: answering('months', reads.months),
      readStatementEntries: async (): Promise<never> => assert.fail('no line of these books is opened, and none holds a trade'),
    },
    '@/components/home/balanceSheetReads': { readBalanceSheets: answering('sheets', reads.sheets), readBalanceSheetMonths: answering('month-ends', reads.ends), readBalanceMoves: answering('moves', reads.moves) },
    '@/components/workbench/operations/ledger/ledgerReads': { readLedger: answering('time', reads.time) },
  };
  const picks = set.load(PICKS, around);
  const shared: Props = { ...around, '@/components/home/homePicks': picks, '@/components/shell/FrameDialog': set.load(DIALOG, around) };
  const band = set.load(BAND, shared);
  const report = set.load(REPORT, shared);
  const top = set.load(TOP, { ...shared, '@/components/home/HomeReport': report, '@/components/home/WorthChart': set.load(CHART, shared) });
  const host = set.load(HOST, { ...shared, '@/components/home/HomeReport': report, '@/components/home/HomeTop': top });
  const piece = (of: Props, name: string, key: string): React.ReactElement => createElement(of[name] as React.ComponentType<Props>, { key });
  set.show([piece(band, 'HideAmounts', 'eye'), piece(band, 'ExportReport', 'export'), piece(host, 'default', 'host')]);

  const { page, tell } = set;
  const one = (selector: string, within: Drawn = page): Drawn => { const found = within.all(selector); assert.equal(found.length, 1, `one ${selector} there`); return found[0]; };
  const button = (name: string, within: Drawn = page): Drawn => { const found = within.all('button').filter((each) => nameOf(each) === name); assert.equal(found.length, 1, `one button ${name} there`); return found[0]; };
  return {
    browser: browser.notes, page, asked, one, button, tell,
    /** The page at an address, drawn, every answer landed. */
    at: async (next: string | null): Promise<void> => {
      address = next;
      for (let turn = 0; turn < 4; turn += 1) { set.draw(); await settled(); }
      set.draw();
    },
    press: (name: string): void => { const found = button(name); assert.ok(found.props.disabled !== true, `${name} can be pressed`); tell(found, 'onClick'); },
  };
}
type Home = ReturnType<typeof homeOn>;
const go = (home: Home, page: HomePage): Promise<void> => home.at(homePagePath(page));
const wordsIn = (within: Drawn, selector: string): string[] => within.all(selector).map(({ words }) => words);
/** What stands at one place of a page, by tag: an element's, or the words themselves. */
const tagsOf = (kids: readonly Kid[]): string[] => kids.map((kid) => (typeof kid === 'string' ? kid : kid.tag));
/** The top's numbers as their cards say them: the key, the name, the value and what stands under it. */
const numbersIn = (home: Home): string[] => home.page.all('[data-top-card]').map((card) => [card.props['data-top-card'], ...wordsIn(card, '.fr-stat__name'), ...wordsIn(card, '.fr-stat__value'), ...card.all('.fr-stat__under').flatMap((under) => wordsIn(under, 'p'))].join(' | '));
/** One number's card, by its key. */
const numberOn = (home: Home, key: string): Drawn => { const found = home.page.all('[data-top-card]').filter(({ props }) => props['data-top-card'] === key); assert.equal(found.length, 1, `one number ${key}`); return found[0]; };

/** The one link to a page, its own code at an address over a browser whose address holds a query. */
function linkAt(address: string | null, search: string) {
  const browser = browserWith();
  browser.notes.search = search;
  const set = stage(browser);
  const link = set.load(LINK, { 'next/link': NEXT_LINK, 'next/navigation': { usePathname: (): string | null => address }, '@/lib/home/dashboardPages': dashboardPages });
  /** It is drawn with some props, holding some words. */
  const show = (props: Props): Drawn => {
    set.show(createElement(link.default as React.ComponentType<Props>, props, 'its words'));
    assert.deepEqual(tagsOf(set.page.kids), ['a'], 'one link, and nothing else');
    return set.page.kids[0] as Drawn;
  };
  return { browser: browser.notes, show, tell: set.tell };
}
/** The side menu's own code at an address, folded or wide, its rows of these pages the one link's own code at the same address. */
function menuAt(address: string | null, open: boolean, search = '') {
  const browser = browserWith();
  browser.notes.search = search;
  const set = stage(browser);
  const navigation = { usePathname: (): string | null => address };
  const rail = set.load(RAIL, {
    'next/link': NEXT_LINK, 'next/navigation': navigation,
    'lucide-react': pictures('BriefcaseBusiness', 'CalendarDays', 'ChartCandlestick', 'Clock3', 'ExternalLink', 'FileChartColumn', 'Globe', 'LayoutDashboard', 'PanelLeftClose', 'PanelLeftOpen', 'Plane', 'Search', 'SquareCheck', 'UserRound', 'X'),
    '@/lib/home/dashboardPages': dashboardPages, '@/components/home/HomePageLink': set.load(LINK, { 'next/link': NEXT_LINK, 'next/navigation': navigation, '@/lib/home/dashboardPages': dashboardPages }),
    '@/lib/offer': offer, '@/lib/nav': nav, '@/lib/shellFrame': shellFrame, '@/lib/toolRegistry': toolRegistry,
    '@/components/shell/AllTools': { default: 'all-tools' }, '@/components/shell/ShellBrand': { default: 'shell-brand' },
    '@/components/shell/RailState': { useRailState: () => ({ open, drawer: false, panel: null, setOpen: (): void => {}, setDrawer: (): void => {}, setPanel: (): void => {} }) },
  });
  set.show(createElement(rail.default as React.ComponentType<Props>, {}));
  return { menu: set.page, rows: set.page.all('[data-home-page-link]'), tell: set.tell };
}
/** What a link carries that a reader is told or a browser reads: everything but what it hears and what it holds. */
const carriedBy = ({ props }: Drawn): Props => Object.fromEntries(Object.entries(props).filter(([name, held]) => name !== 'children' && typeof held !== 'function' && held !== undefined));

/** What a page that is not there throws: Next's notFound, stood in. */
const NOT_FOUND = new Error('made-up: no such page');

// ── V1 · THE PAGE ────────────────────────────────────────────────────────────

test('V1 THE PAGE — the page of your travel is the last of the Dashboard’s pages, after the books; it stands at its own address, and is the page read there; an address in capitals, one with a slash more and one a letter longer are no page; its name is the band’s, and its row of the menu has words of its own, while every other row is named as its page; the pages under the books’ name are the three books and then this one; the leaf still imports two things; the file that serves every page under the Dashboard answers its mark for it, and not found for a name beside it; and the card of statements cannot be handed it, which the type check holds', async () => {
  // THE SIXTH PAGE, after the books.
  assert.deepEqual([TRAVEL_PAGE, HOME_PAGES.length, HOME_PAGES.indexOf(TRAVEL_PAGE), [...HOME_PAGES.slice(-4)]], ['travel', 6, 5, [...HOME_BOOKS, 'travel']]);
  assert.deepEqual([homePagePath(TRAVEL_PAGE), homePageOf('/home/travel'), homePageOf(homePagePath(TRAVEL_PAGE))], ['/home/travel', 'travel', 'travel']);
  // NO PAGE: read whole, and as it is written.
  const none = [
    '/home/Travel', '/home/TRAVEL', '/Home/travel', '/HOME/TRAVEL', '/home/traveL', // capitals
    '/home/travel/', '/home//travel', '//home/travel', '/home/travel/report', // a slash more
    '/home/travels', '/home/travell', '/home/ttravel', '/home/trave', '/home/travel-report', // a letter longer, or shorter, and the words of its row
    '/travel', 'home/travel', ' /home/travel', '/home/travel ', '/home/travel?from=2047-02-01', '/home/travel#top',
  ];
  assert.deepEqual(none.filter((address) => homePageOf(address) !== null), [], 'an address that only looks like it');

  // ITS NAME, AND ITS ROW'S WORDS — which are not its name. Every other row is named as its page.
  assert.deepEqual([HOME_PAGE_NAMES.travel, TRAVEL_MENU_WORDS, homeMenuNameOf(TRAVEL_PAGE)], ['Travel', 'Travel report', 'Travel report']);
  const others = HOME_PAGES.filter((page) => page !== TRAVEL_PAGE);
  assert.deepEqual([others.map(homeMenuNameOf), others.map((page) => HOME_PAGE_NAMES[page])], [[HOME_NAME, 'Statements', 'Personal', 'Business', 'Trading'], [HOME_NAME, 'Statements', 'Personal', 'Business', 'Trading']]);
  assert.equal(new Set(HOME_PAGES.map(homeMenuNameOf)).size, 6, 'no two rows under one name');
  // UNDER THE BOOKS' NAME: each book's page, then this one.
  assert.deepEqual([[...BOOKS_MENU_PAGES], BOOKS_MENU_WORDS], [['personal', 'business', 'trading', 'travel'], 'Books']);
  // The dates go to it as to any page of these: the two params, and nothing else of an address.
  assert.deepEqual([`${BAR_SEARCH}&view=months`, '?to=2047-05-31', ''].map((search) => homePageWith(TRAVEL_PAGE, search)), [`/home/travel?${DATES}`, '/home/travel?to=2047-05-31', '/home/travel']);

  // THE LEAF: the menu reads it on every page of the app, so it still brings two things with it and no more.
  const imports = code(PAGES_LEAF).split('\n').filter((line) => /\bimport\b|\brequire\b/.test(line));
  assert.deepEqual(imports, ['import { ANSWERS_HOME } from \'@/lib/answers\';', 'import { HOME_NAME } from \'@/lib/home/homeName\';']);

  // THE PAGE'S FILE names no page of its own: it answers this one's mark, and not found for a name beside it.
  const under = load(UNDER_PAGE, { 'next/navigation': { notFound: (): never => { throw NOT_FOUND; } }, '@/lib/answers': answers, '@/lib/home/dashboardPages': dashboardPages }, {});
  const pageAt = (name: string): Promise<React.ReactNode> => (under.default as (props: Props) => Promise<React.ReactNode>)({ params: Promise.resolve({ page: name }) });
  const marks = stage(browserWith());
  marks.show(await pageAt('travel'));
  assert.deepEqual(marks.page.inside.map(({ tag, props, kids }) => [tag, props, kids]), [['div', { 'data-home-page': 'travel' }, []]]);
  for (const name of ['Travel', 'TRAVEL', 'travels', 'trave', 'travel ', ' travel', 'travel-report', 'travel%2F', 'travel/report']) await assert.rejects(() => pageAt(name), (error) => error === NOT_FOUND, JSON.stringify(name));

  // THE CARD CANNOT BE HANDED IT. A page that holds the card is every page but this one — and the type check, which reads this file, holds that
  // what is taken from a page is never asked of this one: it would be named as a book's.
  const holding: readonly StatementsPage[] = HOME_PAGES.filter((page): page is StatementsPage => page !== TRAVEL_PAGE);
  assert.deepEqual(holding, ['dashboard', 'statements', 'personal', 'business', 'trading']);
  // @ts-expect-error — the page of your travel is none the card is handed, so what is taken from a page cannot be asked of it (tsc --noEmit reads this file).
  const ofTravel = (): unknown => takenWordsOf(TRAVEL_PAGE, null, 'income');
  assert.equal(typeof ofTravel, 'function');
  assert.deepEqual(holding.filter((page) => page !== 'dashboard' && page !== 'statements').map((page) => takenWordsOf(page, null, 'income')), HOME_BOOKS.map((book) => ({ words: bookTakesWords(HOME_PAGE_NAMES[book]), named: [HOME_PAGE_NAMES[book]] })));
  // In the two files' own code the card's page is typed by that name alone: the link's own name is another word.
  const named = (file: string, type: string): number => code(file).split(new RegExp(`\\b${type}\\b`)).length - 1;
  assert.deepEqual([EXPORT_LEAF, REPORT].map((file) => [named(file, 'HomePage'), named(file, 'StatementsPage')]), [[0, 2], [0, 9]]);
});

// ── V2 · THE MENU AND THE NUMBER THAT OPENS IT ───────────────────────────────

test('V2 THE MENU AND THE NUMBER THAT OPENS IT — the group under the books’ name holds four rows in their order, and the fourth is your travel’s: its own picture and then its words, its words its title while the menu is folded, and it says it is the page the reader is on at its own address alone; each of the Dashboard’s numbers is a link to the page of its own key, an arrow after its name, and none is a button; a reader who comes to one from a page of these carries that page’s two dates and nothing else, and one who comes from another page of the app carries none', async () => {
  const rowsOf = ({ rows }: ReturnType<typeof menuAt>): string[] => rows.map((each) => [each.props['data-home-page-link'], ...picturesIn(each), ...wordsIn(each, 'span')].join(' '));
  const booksOf = ({ menu }: ReturnType<typeof menuAt>): readonly Drawn[] => menu.all('.fr-rail__group').filter(({ props }) => props['aria-label'] === BOOKS_MENU_WORDS);

  // THE BOOKS' GROUP: four rows, the three books and then your travel — and the menu's first two rows are where they were.
  const folded = menuAt('/home/travel', false);
  assert.deepEqual(booksOf(folded).map((group) => [group.props.role, wordsIn(group, 'h2'), group.all('[data-home-page-link]').map(({ props }) => props['data-home-page-link'])]), [['group', ['Books'], ['personal', 'business', 'trading', 'travel']]]);
  assert.deepEqual(rowsOf(folded), ['dashboard LayoutDashboard Dashboard', 'statements FileChartColumn Statements', 'personal UserRound Personal', 'business BriefcaseBusiness Business', 'trading ChartCandlestick Trading', 'travel Plane Travel report']);
  assert.equal(new Set(folded.rows.flatMap(picturesIn)).size, 6, 'no two pages under one picture');

  // THE FOURTH: the one link, a row of the menu; its picture, then its words; folded, the picture is all that is drawn of it, and its words are its title.
  const fourth = folded.rows[5];
  assert.deepEqual(carriedBy(fourth), { href: '/home/travel', 'aria-current': 'page', title: 'Travel report', className: 'fr-rail__row', 'data-menu-row': true, 'data-home-page-link': 'travel' });
  assert.deepEqual([tagsOf(fourth.kids), folded.rows.map((each) => tagsOf(each.kids)).filter(([picture, name, ...more]) => /^[A-Z]/.test(picture) && name === 'span' && more.length === 0).length], [['Plane', 'span'], 6], 'its picture, then its name — on every row');
  // Wide, its words are drawn, and it has no title to say them twice.
  const wide = menuAt('/home/travel', true);
  assert.deepEqual([rowsOf(wide), carriedBy(wide.rows[5])], [rowsOf(folded), { href: '/home/travel', 'aria-current': 'page', className: 'fr-rail__row', 'data-menu-row': true, 'data-home-page-link': 'travel' }]);
  // SAID OPEN AT ITS OWN ADDRESS ALONE: on every page of these one row says it, that page's own; at an address of none, no row does.
  const openAt = (address: string | null): unknown[] => menuAt(address, true).rows.filter(({ props }) => props['aria-current'] !== undefined).map(({ props }) => [props['data-home-page-link'], props['aria-current']]);
  assert.deepEqual(HOME_PAGES.map((page) => openAt(homePagePath(page))), HOME_PAGES.map((page) => [[page, 'page']]));
  assert.deepEqual(['/home/Travel', '/home/travel/', '/home/travels', '/made-up', null].map(openAt), [[], [], [], [], []]);

  // THE DASHBOARD'S FOUR NUMBERS each open the page of their own key, by the one link to a page; the fourth opens your travel's.
  const home = homeOn(readsOver());
  await go(home, 'dashboard');
  assert.deepEqual([...TOP_KEYS], ['personal', 'business', 'trading', 'travel']);
  const links = home.page.all('[data-top-card]').map((card) => card.all('a').map(({ props, words }) => `${props.className} ${props['data-home-page-link']} ${props.href} ${words}`).join());
  assert.deepEqual(links, ['fr-stat__open personal /home/personal Personal savings', 'fr-stat__open business /home/business Business profit', 'fr-stat__open trading /home/trading Trading P&L', 'fr-stat__open travel /home/travel Travel spend']);
  assert.deepEqual(home.page.all('[data-top-card]').map((card) => [card.all('button').length, picturesIn(card).join(' ')]), [[0, 'UserRound ChevronRight'], [0, 'BriefcaseBusiness ChevronRight'], [0, 'ChartCandlestick ChevronRight'], [0, 'Plane ChevronRight']]);
  // The link stands in the number's name, which is all the card says of it, and is in no menu.
  const toTravel = home.one('a', numberOn(home, 'travel'));
  assert.deepEqual([carriedBy(toTravel), wordsIn(numberOn(home, 'travel'), '.fr-stat__name')], [{ href: '/home/travel', className: 'fr-stat__open', 'data-home-page-link': 'travel' }, ['Travel spend']]);

  // THE DATES GO ALONG once a reader comes to it: the two of the address, and not what else it holds.
  assert.deepEqual([home.browser.search, home.browser.searched], [`${BAR_SEARCH}&view=months`, 0], 'drawn, it has read nothing of the address');
  for (const comes of ['onPointerEnter', 'onPointerDown', 'onFocus'] as const) {
    const fresh = homeOn(readsOver());
    await go(fresh, 'dashboard');
    const link = fresh.one('a', numberOn(fresh, 'travel'));
    fresh.tell(link, comes);
    assert.deepEqual([link.props.href, fresh.browser.searched, fresh.one('a', numberOn(fresh, 'personal')).props.href], [`/home/travel?${DATES}`, 1, '/home/personal'], comes);
  }
  // The menu's row carries them the same way, from a page of these.
  const dated = menuAt('/home/personal', true, `${BAR_SEARCH}&view=months`);
  dated.tell(dated.rows[5], 'onPointerEnter');
  assert.deepEqual(dated.rows.map(({ props }) => props.href), ['/home', '/home/statements', '/home/personal', '/home/business', '/home/trading', `/home/travel?${DATES}`]);
  // FROM ANOTHER PAGE OF THE APP none is carried, whatever its own address holds under those names: by the menu's row, and by the link alone.
  const away = menuAt('/made-up', true, BAR_SEARCH);
  for (const each of away.rows) away.tell(each, 'onPointerDown');
  assert.deepEqual(away.rows.map(({ props }) => props.href).slice(-1), ['/home/travel']);
  for (const elsewhere of ['/made-up', '/home/made-up', '/home/travels', '/', null]) {
    const at = linkAt(elsewhere, BAR_SEARCH);
    const link = at.show({ page: 'travel' });
    for (const comes of ['onPointerEnter', 'onPointerDown', 'onFocus'] as const) at.tell(link, comes);
    assert.deepEqual([link.props.href, at.browser.searched], ['/home/travel', 0], String(elsewhere));
  }
});

// ── V3 · THE FOUR NUMBERS ────────────────────────────────────────────────────

/** Words with no figure before them, as a card holds them. */
const alone = (words: string): TopCard['under'] => ({ figure: null, lean: null, words });
/** A card as a reader is told it: its value, the figure that leads what stands under it — null, none — and the words there. */
const saidBy = ({ value, under }: TopCard): readonly (string | null)[] => [value, under.figure, under.words];
/** The first figure of a small line, and its last. */
const endsOf = (line: readonly number[]): readonly number[] => [line[0], line[line.length - 1]];

/**
 * Rows of the Time tab for the days to be counted over, each of one cent. Over the 1st of February through the 18th of April, seven days are on
 * the road: the 1st and the 2nd of February, of a stay that began in January; the 20th, the 21st and the 22nd, three nights whose stay ends on
 * the morning of the 23rd, with a second row inside them; and the 17th and the 18th of April, of a stay that goes on past the books' last day.
 */
const ROWS: readonly LedgerSheetRow[] = [
  planned('2047-02-20', L_ROOMS, 'travel', 1, { from: '2047-02-20', to: '2047-02-23' }),
  planned('2047-02-21', L_FARES, 'travel', 1),
  planned('2047-02-01', L_ROOMS, 'travel', 1, { from: '2047-01-29', to: '2047-02-03' }),
  planned('2047-04-17', L_ROOMS, 'travel', 1, { from: '2047-04-17', to: '2047-04-21' }),
  planned('2047-05-10', L_FARES, 'travel', 1), // after the books' last day
  planned('2047-03-03', L_RENT, 'homebase', 1, { from: '2047-03-03', to: '2047-03-06' }), // at home
  planned('2047-03-12', L_FARES, null, 1), // of no place
  planned('2047-03-20', L_FARES, 'travel', 1, { from: '2047-03-20', to: '2047-03-24' }, BOOK_WORDS.sole_prop), // on the road, and another book's
];
const BOOKS_SPAN = { from: '2047-02-01', through: '2047-04-18' } as const;

test('V3 THE FOUR NUMBERS — their names in their order, and how each is worked; over a statement made by hand and rows of the Time tab: what was spent is the lines under travel, to the cent, with neither a cost of home nor one line alone, and it is the very figure of the Dashboard’s own number; what a day cost is that over the days on the road, half up — half a cent goes up, and 49 hundredths of one does not — and the figure under the Dashboard’s number; one day costs all of it; with no day on the road no cost is said, and the count is nothing of the days there are; with no books day neither is said, and each says why; a day is counted once where a row stands inside a stay, a stay that began before the dates is counted from their first day, and one that ends after the books’ last through that day, never the morning it ends; the plan is the plans of the lines that hold one, and a line the books hold with none adds nothing to it; with no plan nothing is left to say, and a plan of nothing is a plan; more spent than planned is said below nothing, with its minus; a plan under a dollar is said with its cents; and each small line runs from nothing to what was spent, or from the plan to what is left of it', () => {
  // THE NAMES, in their order, and how each is worked: its card's title.
  assert.deepEqual([...TRAVEL_NUMBER_KEYS], ['spent', 'daily', 'days', 'left']);
  assert.deepEqual(TRAVEL_NUMBERS, {
    spent: { name: 'Total spend', rule: 'Your Travel costs, from your Personal income statement: the Dashboard’s Travel spend.' },
    daily: { name: 'Daily cost', rule: 'Total spend over your travel days.' },
    days: { name: 'Travel days', rule: 'The days of these dates, up to your books’ last, with a Personal row of your Time tab whose place is Travel: its own day, and each night its booking covers.' },
    left: { name: 'Budget remaining', rule: 'What your Time tab plans for Travel over these dates, less Total spend.' },
  });
  assert.deepEqual([IN_PERSONAL_BOOKS_WORDS, PER_TRAVEL_DAY_WORDS, PLANNED_WORDS, NO_BUDGET_WORDS, [0, 1, 2, 77].map(ofDaysWords)], ['In personal books', 'Per travel day', 'planned', 'No budget set', ['of 0 days', 'of 1 day', 'of 2 days', 'of 77 days']]);

  // THE TOTALS of the statement: the three lines under travel — 300.50, 125.00 and 49.99 — month by month where the books were read, and
  // the plans of the two that hold one, 250.00 and 180.50.
  const totals = travelTotalsOf(MADE);
  assert.deepEqual(totals, { spent: { cents: 47_549, months: [12_049, 13_500, 22_000, null] }, planned: 43_050 });

  // TOTAL SPEND: to the cent — the Dashboard's own figure, and its small line. The costs of home are not in it (they would make 1,498.94),
  // nor is it its first line alone (300.50).
  const numbers = travelNumbersOf(totals, { on: 2, of: 77 });
  const onDashboard = travelCardOf(MADE, 2);
  assert.deepEqual(numbers.spent, { value: '$475.49', under: alone('In personal books'), line: [0, 12_049, 25_549, 47_549] });
  assert.deepEqual([numbers.spent.value, numbers.spent.line], [onDashboard.value, onDashboard.line]);

  // DAILY COST: half up. 475.49 over two days is 237.745, and half a cent goes up; over a hundred days it is 4.7549, and 49 hundredths of a
  // cent do not. It is the figure under the Dashboard's number, over the same days.
  assert.deepEqual(numbers.daily, { value: '$237.75', under: alone('Per travel day'), line: [] });
  assert.deepEqual([onDashboard.under, costADayWords(23_775)], [alone(`${numbers.daily.value} / day`), '$237.75 / day']);
  assert.deepEqual(saidBy(travelNumbersOf(totals, { on: 100, of: 120 }).daily), ['$4.75', null, 'Per travel day']);
  for (const on of [1, 2, 3, 7, 9, 77, 100]) {
    const { daily } = travelNumbersOf(totals, { on, of: 120 });
    assert.deepEqual([daily.value, travelCardOf(MADE, on).under.words], [money(dayCentsOf(47_549, on)), `${daily.value} / day`], `${on} days`);
  }
  // Never over every day of the dates: seven days on the road of seventy-seven are 67.93 a day, not 6.18.
  assert.deepEqual(saidBy(travelNumbersOf(totals, { on: 7, of: 77 }).daily), ['$67.93', null, 'Per travel day']);

  // ONE DAY: it cost all that was spent, and is one day of one.
  const oneDay = travelNumbersOf(totals, { on: 1, of: 1 });
  assert.deepEqual([saidBy(oneDay.daily), saidBy(oneDay.days)], [['$475.49', null, 'Per travel day'], ['1', null, 'of 1 day']]);
  // NO DAY ON THE ROAD: no cost of a day is said — never the whole of what was spent — and the count is nothing, of the days there are.
  const noDay = travelNumbersOf(totals, { on: 0, of: 77 });
  assert.deepEqual([noDay.daily, noDay.days], [{ value: BLANK, under: alone('No travel days'), line: [] }, { value: '0', under: alone('of 77 days'), line: [] }]);
  assert.deepEqual([NO_TRAVEL_DAYS_WORDS, travelCardOf(MADE, 0).under], ['No travel days', alone('No travel days')]);
  // NO BOOKS DAY: neither is said, and each says why — nothing is no count. What reads no day is as it was.
  const noBooks = travelNumbersOf(totals, null);
  assert.deepEqual([noBooks.daily, noBooks.days], [{ value: BLANK, under: alone('Nothing in these dates'), line: [] }, { value: BLANK, under: alone('Nothing in these dates'), line: [] }]);
  assert.deepEqual([NOTHING_IN_DATES_WORDS, noBooks.spent, noBooks.left], ['Nothing in these dates', numbers.spent, numbers.left]);

  // TRAVEL DAYS, counted over the rows: each day once, in order.
  assert.deepEqual(travelDaysOf(ROWS, BOOKS_SPAN.from, BOOKS_SPAN.through), ['2047-02-01', '2047-02-02', '2047-02-20', '2047-02-21', '2047-02-22', '2047-04-17', '2047-04-18']);
  assert.deepEqual([travelDaysCountOf(ROWS, BOOKS_SPAN), spanDays(BOOKS_SPAN.from, BOOKS_SPAN.through)], [{ on: 7, of: 77 }, 77]);
  // With no span of the books there is nothing to count over — whatever the rows hold.
  assert.deepEqual([travelDaysCountOf(ROWS, null), travelDaysCountOf([], null)], [null, null]);
  // The morning a stay ends is no night of it; the last night is; and a span of one day holds one.
  assert.deepEqual(
    [{ from: '2047-02-23', through: '2047-02-28' }, { from: '2047-02-22', through: '2047-02-22' }, { from: '2047-02-03', through: '2047-02-19' }, { from: '2047-04-18', through: '2047-04-25' }].map((span) => travelDaysCountOf(ROWS, span)),
    [{ on: 0, of: 6 }, { on: 1, of: 1 }, { on: 0, of: 17 }, { on: 3, of: 8 }],
  );
  assert.deepEqual(travelDaysCountOf([], BOOKS_SPAN), { on: 0, of: 77 });
  const counted = travelNumbersOf(totals, travelDaysCountOf(ROWS, BOOKS_SPAN));
  assert.deepEqual([saidBy(counted.daily), counted.days], [['$67.93', null, 'Per travel day'], { value: '7', under: alone('of 77 days'), line: [] }]);

  // BUDGET REMAINING: the plan less what was spent. 430.50 planned and 475.49 spent: 44.99 below nothing, with its minus. Under it the plan, to
  // the dollar and half up, a figure that leans no way; and its small line is the plan less the running total.
  assert.deepEqual(numbers.left, { value: '-$44.99', under: { figure: '$431', lean: null, words: 'planned' }, line: [43_050, 31_001, 17_501, -4_499] });
  assert.deepEqual([toTheDollar(43_050), toTheDollar(43_049)], ['$431', '$430']);
  // THE PLAN IS THE PLANS OF THE LINES THAT HOLD ONE. The line with none adds nothing to it, and what it came to is still spent.
  const planOf = (...travel: PnlRow[]): number | null => travelTotalsOf(statementOf({ home: HOME_LINES, travel })).planned;
  const [berths, ferries, suppers] = TRAVEL_LINES;
  assert.deepEqual([planOf(berths, ferries, suppers), planOf(berths, suppers), planOf(suppers, ferries, berths), planOf(berths), planOf(suppers), planOf(ferries), planOf()], [43_050, 43_050, 43_050, 25_000, 18_050, null, null]);
  // Under the plan: what is left is above nothing, and says no sign.
  const under = travelNumbersOf(travelTotalsOf(statementOf({ home: HOME_LINES, travel: [berths, lineOf('Suppers', 4_999, 38_050, [1_999, 1_000, 2_000, null])] })), null).left;
  assert.deepEqual(under, { value: '$280.01', under: { figure: '$631', lean: null, words: 'planned' }, line: [63_050, 51_001, 50_001, 28_001] });
  // NO PLAN: nothing is left to say — never what was spent, below nothing — and there is no line. The plan of the costs of home is none of travel's.
  const unplanned = travelTotalsOf(statementOf({ home: HOME_LINES, travel: TRAVEL_LINES.map((row) => ({ ...row, budget: figure(null) })) }));
  assert.deepEqual([unplanned, travelNumbersOf(unplanned, { on: 2, of: 77 }).left], [{ spent: totals.spent, planned: null }, { value: BLANK, under: alone('No budget set'), line: [] }]);
  // A PLAN OF NOTHING IS A PLAN: all that was spent is over it.
  const ofNothing = travelTotalsOf(statementOf({ home: HOME_LINES, travel: [{ ...berths, budget: figure(0) }, ferries] }));
  assert.deepEqual([ofNothing.planned, travelNumbersOf(ofNothing, null).left], [0, { value: '-$425.50', under: { figure: '$0.00', lean: null, words: 'planned' }, line: [0, -10_050, -22_550, -42_550] }]);
  // UNDER A DOLLAR the plan is said with its cents.
  const small = travelNumbersOf(travelTotalsOf(statementOf({ home: [], travel: [lineOf('Tolls', 20, 45, [20, null, null, null])] })), { on: 1, of: 77 });
  assert.deepEqual([saidBy(small.spent), saidBy(small.daily), small.left], [['$0.20', null, 'In personal books'], ['$0.20', null, 'Per travel day'], { value: '$0.25', under: { figure: '$0.45', lean: null, words: 'planned' }, line: [45, 25, 25, 25] }]);
  // NO LINE UNDER TRAVEL: nothing was spent, over the months that were read, and there is no plan.
  const bare = travelTotalsOf(statementOf({ home: HOME_LINES, travel: [] }));
  assert.deepEqual([bare, saidBy(travelNumbersOf(bare, { on: 3, of: 77 }).spent), saidBy(travelNumbersOf(bare, { on: 3, of: 77 }).daily)], [{ spent: { cents: 0, months: [0, 0, 0, null] }, planned: null }, ['$0.00', null, 'In personal books'], ['$0.00', null, 'Per travel day']]);
  // A plan that is not whole cents is refused by name, and so is what would be left of one.
  assert.deepEqual(refusedBy(() => planOf({ ...berths, budget: figure(0.5) })), ['HomeTopError', 'not-cents', 'the plan of Travel spend comes to 0.5, which is not a whole number of cents']);
  assert.deepEqual(refusedBy(() => travelNumbersOf({ spent: totals.spent, planned: 43_050.5 }, null)), ['HomeTopError', 'not-cents', 'Budget remaining comes to -4498.5, which is not a whole number of cents']);

  // EACH SMALL LINE'S ENDS: from nothing to what was spent; from the plan to what is left of it. The other two have none.
  assert.deepEqual([endsOf(numbers.spent.line), endsOf(numbers.left.line), numbers.daily.line, numbers.days.line, runningOf(totals.spent.months)], [[0, 47_549], [43_050, -4_499], [], [], numbers.spent.line]);
});

// ── V4 · WHAT EACH WAITS FOR ─────────────────────────────────────────────────

/** The four numbers of a state, each as a reader is told it: its key, then its card — or that it is read, or the words it failed in. */
const saidOf = ({ cards }: TravelTopState): readonly (readonly (string | null)[])[] => TRAVEL_NUMBER_KEYS.map((key) => {
  const card = cards[key];
  return card.kind === 'ok' ? [key, ...saidBy(card.value)] : card.kind === 'failed' ? [key, 'failed', ...card.words] : [key, 'reading'];
});

test('V4 WHAT EACH WAITS FOR — with every read answered the four are what the entries and the plan come to, over the statement the leaf made of them; while the Time tab is read, what was spent and what is left of its plan stand, and the two that are said over its days are read; when it failed, those two say its words and the other two stand; when your income statement was not read all four say its words, whatever the Time tab answered, and all four are read while it is; a refusal of the leaf is said the same way; dates that hold no books day say so where a day would be counted; and the ring is the Dashboard’s own pick of travel, figure for figure, its total the first number', () => {
  const reads = readsOver();
  const input = inputOver(reads);

  // THE STATEMENT THE LEAF MADE of the entries: three lines under travel. Rooms 482.50 + 265.00, Fares 319.75 + 120.00 and Meals out 73.80 are
  // 1,261.05; by month 482.50, 658.55 and 120.00, and May was not read. The rooms are planned at 600 + 300 + 250 and the fares at 450 + 150:
  // 1,750.00, which leaves 488.95. Nine days are on the road, so a day cost 140.1166…: 140.12.
  assert.deepEqual(travelTotalsOf(yoursOver(reads)), { spent: { cents: 126_105, months: [48_250, 65_855, 12_000, null] }, planned: 175_000 });
  const all = travelTopStateOf(input);
  const SPENT = ['spent', '$1,261.05', null, 'In personal books'];
  const LEFT = ['left', '$488.95', '$1,750', 'planned'];
  assert.deepEqual(saidOf(all), [SPENT, ['daily', '$140.12', null, 'Per travel day'], ['days', '9', null, 'of 77 days'], LEFT]);
  assert.deepEqual(TRAVEL_NUMBER_KEYS.map((key) => okOf(all.cards[key]).line), [[0, 48_250, 114_105, 126_105], [], [], [175_000, 126_750, 60_895, 48_895]]);
  assert.deepEqual(travelDaysOf(reads.time.sheet, BOOKS_SPAN.from, BOOKS_SPAN.through), ['2047-02-20', '2047-02-21', '2047-02-22', '2047-03-05', '2047-03-06', '2047-03-07', '2047-03-08', '2047-04-17', '2047-04-18']);

  // THE TIME TAB STILL READ: the two numbers of the statement alone stand, and the two said over its days are read.
  assert.deepEqual(saidOf(travelTopStateOf({ ...input, time: null })), [SPENT, ['daily', 'reading'], ['days', 'reading'], LEFT]);
  // THE TIME TAB NOT READ: those two say its words, and the other two stand.
  const TIME_FAILED = 'Made-up words: the Time tab did not answer.';
  assert.deepEqual(saidOf(travelTopStateOf({ ...input, time: lost(TIME_FAILED) })), [SPENT, ['daily', 'failed', TIME_FAILED], ['days', 'failed', TIME_FAILED], LEFT]);

  // YOUR INCOME STATEMENT NOT READ: all four say its words, whatever the Time tab answered — and so does the ring. While it is read, all are read.
  const BOOKS_FAILED = 'Made-up words: your income statement was not read.';
  for (const time of [fine(reads.time), null, lost(TIME_FAILED)]) {
    const none = travelTopStateOf({ ...input, time, statements: withYours(reads, failedBy(BOOKS_FAILED)) });
    assert.deepEqual([saidOf(none), none.spending], [TRAVEL_NUMBER_KEYS.map((key) => [key, 'failed', BOOKS_FAILED]), failedBy(BOOKS_FAILED)]);
    for (const statements of [withYours(reads, READING), READING]) {
      const waiting = travelTopStateOf({ ...input, time, statements });
      assert.deepEqual([saidOf(waiting), waiting.spending], [TRAVEL_NUMBER_KEYS.map((key) => [key, 'reading']), READING]);
    }
  }
  // A REFUSAL OF THE LEAF is said in words on all four: a plan that is not whole cents.
  const refused = travelTopStateOf({ ...input, statements: withYours(reads, stands(statementOf({ home: HOME_LINES, travel: [{ ...TRAVEL_LINES[0], budget: figure(0.5) }] }))) });
  const REFUSED = statementFailedWords('DASHBOARD: the plan of Travel spend comes to 0.5, which is not a whole number of cents');
  assert.deepEqual([saidOf(refused), REFUSED], [TRAVEL_NUMBER_KEYS.map((key) => [key, 'failed', REFUSED]), 'Your books could not be read — DASHBOARD: the plan of Travel spend comes to 0.5, which is not a whole number of cents']);

  // DATES THAT HOLD NO BOOKS DAY: nothing was spent over no day; no day is counted, and each of the two says so — though the Time tab holds a
  // stay in them, whose plan is all that is left of it.
  const ahead = readsOver(AHEAD);
  const none = travelTopStateOf(inputOver(ahead));
  assert.deepEqual([ahead.span, ahead.time.sheet.length, saidOf(none)], [null, 1, [['spent', '$0.00', null, 'In personal books'], ['daily', BLANK, null, 'Nothing in these dates'], ['days', BLANK, null, 'Nothing in these dates'], ['left', '$800.00', '$800', 'planned']]]);

  // THE RING is the Dashboard's own pick of travel — the same figures — and its total is the first number. The Dashboard's number of travel
  // says the first of these, and under it the second.
  const dashboard = homeTopStateOf(input);
  const ring = okOf(all.spending);
  assert.deepEqual([all.spending, all.thisYear], [dashboard.spending.travel, dashboard.thisYear]);
  assert.deepEqual([ring.title, ring.total, ring.none, ring.parts.map(({ name, amount, share }) => `${name} ${amount} ${share}`)], ['Spending', '$1,261.05', null, ['Rooms $747.50 59%', 'Fares $439.75 35%', 'Meals out $73.80 6%']]);
  assert.deepEqual([ring.total, saidBy(okOf(dashboard.cards.travel)), SPENDING_TITLE], [okOf(all.cards.spent).value, ['$1,261.05', null, '$140.12 / day'], 'Spending']);
});

// ── V5 · THE PAGE DRAWN ──────────────────────────────────────────────────────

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
async function blogAt(address: string | null): Promise<{ readonly fetched: readonly string[]; readonly drawn: number }> {
  const browser = browserWith();
  const set = stage(browser);
  const blog = set.load(BLOG, {
    'next/navigation': { usePathname: (): string | null => address }, '@/lib/home/dashboardPages': dashboardPages, '@/lib/home/homeBlog': homeBlog, '@/lib/liveStopWords': liveStopWords,
    '@/components/trip/StopSummaryPanel': { default: 'stop-summary' },
  });
  set.show(createElement(blog.default as React.ComponentType<Props>));
  await settled();
  set.draw();
  return { fetched: browser.notes.fetched, drawn: set.page.kids.length };
}

/**
 * The host's own code (HomeStatements.tsx) alone, at an address the test moves: its five readers stand-ins that note what they are asked and
 * answer the reads; its top and its card elements of their names, each carrying the page it was told.
 */
function hostOn(reads: Reads) {
  const set = stage(browserWith());
  let address: string | null = ANSWERS_HOME;
  const asked: string[] = [];
  const answering = <T,>(name: string, value: T | null) => async (...by: readonly unknown[]): Promise<Read<T>> => {
    asked.push([name, ...by.flat()].join(' '));
    return value === null ? assert.fail(`${name} is not asked on these dates`) : fine(value);
  };
  function HomeTop({ page }: Props): React.ReactElement { return createElement('top-of-the-page', { 'data-page': page }); }
  function HomeReport({ page, state }: Props): React.ReactElement { return createElement('card-of-the-page', { 'data-page': page, 'data-state': (state as { readonly kind: string }).kind }); }
  const host = set.load(HOST, {
    'next/navigation': { usePathname: (): string | null => address, useSearchParams: (): URLSearchParams => new URLSearchParams(BAR_SEARCH) },
    '@/components/home/HomeBalanceSheets': homeBalanceSheets, '@/components/home/HomeStatementCard': homeStatementCard,
    '@/components/home/HomeReport': { default: HomeReport, reportBooksOf: set.load(REPORT, { ...LEAVES, 'lucide-react': PAGE_PICTURES, '@/components/home/HomePageLink': { default: 'a' }, '@/components/home/LineEntries': lineEntries, '@/components/home/homePicks': {}, '@/components/home/statementReads': {}, '@/components/shell/FrameDialog': { default: 'dialog' } }).reportBooksOf },
    '@/components/home/HomeTop': { default: HomeTop },
    '@/components/home/balanceSheetReads': { readBalanceSheets: answering('sheets', reads.sheets), readBalanceSheetMonths: answering('month-ends', reads.ends) },
    '@/components/home/statementReads': { readStatements: answering('statements', reads.span), readStatementMonths: answering('months', reads.months) },
    '@/components/workbench/operations/ledger/ledgerReads': { readLedger: answering('time', reads.time) },
    ...LEAVES,
  });
  set.show(createElement(host.default as React.ComponentType<Props>));
  /** The host at an address, every answer landed: what it draws there, each with the page it was told — or nothing drawn. */
  const at = async (next: string | null): Promise<readonly string[]> => {
    address = next;
    for (let turn = 0; turn < 3; turn += 1) { set.draw(); await settled(); }
    set.draw();
    return set.page.inside.map(({ tag, props }) => [tag, props['data-page'], props['data-state'], props['data-home-statements']].filter((held) => held !== undefined).join(' '));
  };
  return { asked, at };
}

/** Everything a reader, a pointer or a screen reader is told in a place: every attribute that is words — its name before it — and every word. What an element holds is its words, said once. */
const allIn = (within: Drawn): string[] => [within, ...within.inside].flatMap(({ props, own }) => [...Object.entries(props).flatMap(([name, held]) => (name !== 'children' && typeof held === 'string' ? [`${name}: ${held}`] : [])), own]);
/** An amount that is there to read: a currency's sign, a share, or a sign left before what is hidden. */
const AMOUNT_THERE = /\p{Sc}|\d%|[-+]•/u;
/** The marks of a page of these: how many tops, charts, rings, cards' own divs and cards stand on it, and the panels by name. */
const marksOf = (home: Home): readonly unknown[] => [...['[data-home-top]', '[data-worth-chart]', '[data-spending]', '[data-home-statements]', '[data-report]'].map((mark) => home.page.all(mark).length), home.page.all('dialog').map(({ props }) => props['data-frame-dialog'])];

test('V5 THE PAGE DRAWN — the top of the page of your travel is one section by the top’s own name, marked by the page: its four numbers in their order, each with its name, its picture, its rule as its title and what stands under it, and then one row that holds the ring alone; no number is a button or a link, and none has an arrow; the ring is of travel alone, with nothing to pick and its word where the list would stand; there is no chart; the host hands the top the page and draws no card of statements there, nor the card’s own place, and draws both on every other page; no read is asked again from page to page; the band is titled by the page’s name and its Export is off there, on again on the page of a book, and off again when the reader is back; and the blog box is not drawn there', async () => {
  const reads = readsOver();
  const home = homeOn(reads);
  await go(home, 'travel');

  // THE TOP: one section, marked by its page; the numbers, and then the ring's row.
  const top = home.one('[data-home-top]');
  assert.deepEqual([top.tag, top.props.className, top.props['aria-label'], TOP_NAME, top.props['data-home-top'], tagsOf(top.kids)], ['section', 'fr-top', 'At a glance', 'At a glance', 'travel', ['ul', 'div']]);
  const [stats, row] = top.kids as readonly Drawn[];
  assert.deepEqual([stats.props.className, tagsOf(stats.kids), row.props.className, tagsOf(row.kids)], ['fr-stats', ['li', 'li', 'li', 'li'], 'fr-graphs fr-graphs--one', ['section']]);
  // THE FOUR NUMBERS, in their order: each its key, its name, its value and what stands under it — worked by hand in V4.
  assert.deepEqual(numbersIn(home), ['spent | Total spend | $1,261.05 | In personal books', 'daily | Daily cost | $140.12 | Per travel day', 'days | Travel days | 9 | of 77 days', 'left | Budget remaining | $488.95 | $1,750 planned']);
  const cards = home.page.all('[data-top-card]');
  assert.deepEqual(cards.map(({ props }) => [props.className, props['data-top-state'], props.title]), TRAVEL_NUMBER_KEYS.map((key) => ['fr-block fr-stat', 'ok', TRAVEL_NUMBERS[key].rule]));
  assert.deepEqual(cards.map(picturesIn), [['Plane'], ['Wallet'], ['CalendarDays'], ['Scale']]);
  // NO NUMBER IS A BUTTON OR A LINK: nothing in a card opens anything, and no arrow says it would.
  assert.deepEqual(cards.map((card) => ['button', 'a', '.fr-stat__open', 'ChevronRight'].map((held) => card.all(held).length)), [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
  // The two that hold a small line draw it; and the plan under what is left is a figure that leans no way.
  const planned = home.one('b', home.one('.fr-stat__under', numberOn(home, 'left')));
  assert.deepEqual([cards.map((card) => card.all('[data-top-line]').length), planned.words, planned.props.className], [[1, 0, 0, 1], '$1,750', undefined]);

  // THE RING, of travel alone: its title, its word where the Dashboard's list stands, and nothing to pick.
  const ring = home.one('[data-spending]');
  assert.deepEqual([ring.props['data-spending'], ring.props.className, wordsIn(ring, '.fr-graph__title'), wordsIn(ring, '.fr-graph__of'), ['select', 'option', '.fr-drop'].map((held) => ring.all(held).length)], ['travel', 'fr-block fr-graph', ['Spending'], ['Travel'], [0, 0, 0]]);
  assert.deepEqual([TOP_CARDS.travel.pick, ring.all('[data-spending-part]').map((part) => [part.props['data-spending-part'], ...wordsIn(part, 'b'), ...wordsIn(part, 'small')].join(' ')), wordsIn(home.one('.fr-ring__middle', ring), 'b')], ['Travel', ['Rooms $747.50 59%', 'Fares $439.75 35%', 'Meals out $73.80 6%'], ['$1,261.05']]);
  // NO CHART, NO CARD OF STATEMENTS, NOT EVEN ITS PLACE, and no panel to take statements by: the ring's own panel is the one that stands.
  assert.deepEqual(marksOf(home), [1, 0, 1, 0, 0, ['spending']]);

  // THE BAND'S EXPORT IS OFF HERE, where no card stands; the eye is not.
  const exportOf = (): readonly unknown[] => { const { props } = home.button(EXPORT_WORDS); return [props.disabled, props['aria-haspopup'], props['data-home-export']]; };
  assert.deepEqual([EXPORT_WORDS, exportOf(), home.button(HIDE_AMOUNTS_WORDS).props.disabled], ['Export', [true, 'dialog', true], undefined]);
  // ON THE PAGE OF A BOOK the card stands, with its panel, and Export can be pressed; back here it is off again, and the card is gone.
  await go(home, 'personal');
  assert.deepEqual([marksOf(home).slice(0, 5), home.page.all('dialog').filter(({ props }) => props['data-frame-dialog'] === 'export').length, exportOf()], [[1, 1, 1, 1, 1], 1, [false, 'dialog', true]]);
  await go(home, 'travel');
  assert.deepEqual([marksOf(home), exportOf(), numbersIn(home).length], [[1, 0, 1, 0, 0, ['spending']], [true, 'dialog', true], 4]);
  // EVERY OTHER PAGE has its card, in its own place, and its Export; the statements' page has no top, and each other a top with its chart.
  const others: unknown[] = [];
  for (const page of ['dashboard', 'statements', 'personal', 'business', 'trading', 'travel', 'statements', 'travel', 'dashboard'] as const) {
    await go(home, page);
    others.push([page, ...marksOf(home).slice(0, 5), exportOf()[0]]);
  }
  assert.deepEqual(others, [
    ['dashboard', 1, 1, 1, 1, 1, false], ['statements', 0, 0, 0, 1, 1, false], ['personal', 1, 1, 1, 1, 1, false], ['business', 1, 1, 1, 1, 1, false], ['trading', 1, 1, 1, 1, 1, false],
    ['travel', 1, 0, 1, 0, 0, true], ['statements', 0, 0, 0, 1, 1, false], ['travel', 1, 0, 1, 0, 0, true], ['dashboard', 1, 1, 1, 1, 1, false],
  ]);
  // NOTHING IS ASKED AGAIN from page to page: the host's five reads and the top's one, each once.
  assert.deepEqual([...home.asked].sort(byText), ['month-ends 2047-02-01 2047-04-18', 'months 2047-02-01 2047-04-18', 'moves 2047-02-01 2047-04-18', 'sheets 2047-01-31 2047-04-18', 'statements 2047-02-01 2047-04-18', 'time 2047-02-01 2047-05-31']);

  // THE HOST ALONE, its top and its card stood in: it hands the top the page, and draws no card on this one — nor the place a card stands in.
  const host = hostOn(reads);
  const walked: unknown[] = [];
  for (const page of [...HOME_PAGES, 'personal', 'travel', 'dashboard', 'travel'] as const) walked.push(await host.at(homePagePath(page)));
  assert.deepEqual(walked, ['dashboard', 'statements', 'personal', 'business', 'trading', 'travel', 'personal', 'travel', 'dashboard', 'travel'].map((page) =>
    (page === 'travel' ? ['top-of-the-page travel'] : [`top-of-the-page ${page}`, 'div ok', `card-of-the-page ${page} ok`])));
  assert.deepEqual([...host.asked].sort(byText), ['month-ends 2047-02-01 2047-04-18', 'months 2047-02-01 2047-04-18', 'sheets 2047-01-31 2047-04-18', 'statements 2047-02-01 2047-04-18', 'time 2047-02-01 2047-05-31']);
  // An address that only looks like this page draws nothing: never this page in its place.
  for (const address of ['/home/Travel', '/home/travel/', '/home/travels']) assert.deepEqual(await host.at(address), [], address);

  // THE BAND over the page is titled by the page's name — not by its row's words — and holds what it is handed between its two buttons.
  const bands = bandAt('/home/travel').inside.filter(({ tag }) => tag === 'page-band');
  assert.deepEqual(bands.map(({ props, kids }) => [props.title, props.line, tagsOf(kids)]), [['Travel', homeBanner.homeBannerLine(BAR), ['hide-amounts', 'what the band is handed', 'export-report']]]);
  assert.deepEqual(['/home/Travel', '/home/travel/', '/home/travels'].map((address) => bandAt(address).inside.length), [0, 0, 0]);
  // THE BLOG BOX is the Dashboard's alone: it is not drawn here, and one that is not drawn asks for nothing.
  assert.deepEqual([await blogAt('/home/travel'), (await blogAt('/home')).drawn], [{ fetched: [], drawn: 0 }, 1]);
});

// ── V6 · HIDDEN, AND THE SHEET ───────────────────────────────────────────────

test('V6 HIDDEN, AND THE SHEET — while amounts are hidden no word and no attribute of the page of your travel holds one: the three numbers that are amounts, the plan under what is left, the ring’s parts and its total; the numbers’ names, the words under them and the parts’ names still stand, and how many days were on the road is said as it was; the eye hides them and shows them again; the state with no amount in it holds none in a failure’s words either; the stylesheet rules the row that holds the ring alone, over the whole width, and from a width on lays the ring beside its parts; the class is worn by the top’s file; and the new leaf types no color, no size and no currency, and reads nothing', async () => {
  const reads = readsOver();
  const shown = homeOn(reads);
  const home = homeOn(reads, { [AMOUNTS]: 'hidden' });
  await go(shown, 'travel');
  await go(home, 'travel');

  // HIDDEN: nothing of the page says an amount. Shown, the same page says these: three numbers, the plan, and the ring's total, parts and shares.
  const amountsOf = (of: Home): string[] => allIn(of.page).filter((words) => AMOUNT_THERE.test(words));
  assert.deepEqual(amountsOf(home), []);
  assert.deepEqual(amountsOf(shown), ['$1,261.05', '$140.12', '$488.95', '$1,750', '$1,261.05', '$747.50', '59%', '$439.75', '35%', '$73.80', '6%']);
  // What is no amount still stands: each number's name and the words under it — and how many days, which is a count.
  const SHOWN = ['spent | Total spend | $1,261.05 | In personal books', 'daily | Daily cost | $140.12 | Per travel day', 'days | Travel days | 9 | of 77 days', 'left | Budget remaining | $488.95 | $1,750 planned'];
  const HIDDEN = ['spent | Total spend | •••• | In personal books', 'daily | Daily cost | •••• | Per travel day', 'days | Travel days | 9 | of 77 days', 'left | Budget remaining | •••• | •••• planned'];
  assert.deepEqual([numbersIn(shown), numbersIn(home), HIDDEN_WORDS], [SHOWN, HIDDEN, '••••']);
  // The small lines are not drawn; the ring's parts are, by name, with nothing in them, and the cards' titles are their rules still.
  const partsOf = (of: Home): string[] => of.page.all('[data-spending-part]').map((part) => [part.props['data-spending-part'], ...wordsIn(part, 'b'), ...wordsIn(part, 'small')].join(' '));
  assert.deepEqual([shown.page.all('[data-top-line]').length, home.page.all('[data-top-line]').length, partsOf(home), wordsIn(home.one('.fr-ring__middle'), 'b')], [2, 0, ['Rooms •••• ••••', 'Fares •••• ••••', 'Meals out •••• ••••'], ['••••']]);
  assert.deepEqual(home.page.all('[data-top-card]').map(({ props }) => props.title), TRAVEL_NUMBER_KEYS.map((key) => TRAVEL_NUMBERS[key].rule));

  // THE EYE hides them on the page that shows them, keeps the word, and shows them again.
  shown.press(HIDE_AMOUNTS_WORDS);
  assert.deepEqual([numbersIn(shown), amountsOf(shown), shown.browser.storage.get(AMOUNTS)], [HIDDEN, [], 'hidden']);
  shown.press(SHOW_AMOUNTS_WORDS);
  assert.deepEqual([numbersIn(shown), shown.browser.storage.get(AMOUNTS)], [SHOWN, 'shown']);

  // THE STATE WITH NO AMOUNT IN IT: the plan goes with the amounts, each small line too, and how many days is the very card it was.
  const state = travelTopStateOf(inputOver(reads));
  const hidden = hiddenTravelTopOf(state);
  assert.deepEqual(saidOf(hidden), [['spent', '••••', null, 'In personal books'], ['daily', '••••', null, 'Per travel day'], ['days', '9', null, 'of 77 days'], ['left', '••••', '••••', 'planned']]);
  assert.deepEqual([hidden.cards.days, TRAVEL_NUMBER_KEYS.map((key) => okOf(hidden.cards[key]).line), okOf(hidden.spending).total, hidden.thisYear], [state.cards.days, [[], [], [], []], '••••', state.thisYear]);
  assert.deepEqual(hidden.cards.left, stands(hiddenCardOf(okOf(state.cards.left))));
  // A failure's words hold none either, on a number and on the ring; what is still read is as it was.
  const FAILED = 'Made-up words: a line reads $1,234.56 and its books -$0.05.';
  const failing: TravelTopState = { cards: { spent: failedBy(FAILED), daily: READING, days: failedBy(FAILED), left: READING }, spending: failedBy(FAILED), thisYear: true };
  assert.deepEqual(hiddenTravelTopOf(failing), { cards: { spent: failedBy('Made-up words: a line reads •••• and its books ••••.'), daily: READING, days: failedBy('Made-up words: a line reads •••• and its books ••••.'), left: READING }, spending: failedBy('Made-up words: a line reads •••• and its books ••••.'), thisYear: true });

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
  // A row that holds the ring alone is one column, over the whole width, and its card is no taller than what it holds.
  assert.deepEqual([saysOf('.fr-graphs.fr-graphs--one'), saysOf('.fr-graphs--one .fr-graph')], [{ 'grid-template-columns': 'minmax(0, 1fr)' }, { 'min-height': '0' }]);
  // From a width on, the ring stands beside its parts.
  const WIDE = '(min-width: 761px)';
  assert.deepEqual([saysOf('.fr-graphs--one .fr-ring', WIDE), saysOf('.fr-graphs--one .fr-ring__round', WIDE), saysOf('.fr-graphs--one .fr-ring__parts', WIDE)],
    [{ 'flex-direction': 'row', 'justify-content': 'flex-start', gap: 'clamp(28px, 5vw, 72px)', 'margin-top': '12px' }, { 'margin-top': '0' }, { 'max-width': '560px' }]);
  // Those five are every rule that names the class, in their order, and they stand right after the rule of a row of two.
  const selectors: string[] = [];
  sheet.walkRules(({ selector }) => { selectors.push(selector); });
  const first = selectors.indexOf('.fr-graphs.fr-graphs--one');
  assert.deepEqual([selectors.filter((selector) => selector.includes('fr-graphs--one')), selectors[first - 1], saysOf('.fr-graphs')['grid-template-columns'] !== undefined],
    [['.fr-graphs.fr-graphs--one', '.fr-graphs--one .fr-graph', '.fr-graphs--one .fr-ring', '.fr-graphs--one .fr-ring__round', '.fr-graphs--one .fr-ring__parts'], '.fr-graphs', true]);
  // The class is worn by the top's file, typed whole, on that one row and no other.
  assert.deepEqual([count(code(TOP), 'className="fr-graphs fr-graphs--one"'), count(code(TOP), 'fr-graphs--one'), count(code(TOP), 'className="fr-graphs"')], [1, 1, 2]);

  // THE NEW LEAF types no color, no size and no currency — the look is the sheet's, and the books' one formatter words every amount.
  assert.doesNotMatch(code(TRAVEL_LEAF), /#[0-9a-f]{3,8}\b|rgba?\(|hsl|\d(?:px|rem|em)\b|text-\[|(?:text|bg|border)-(?:brand|green|red|white|black)|style=/i);
  assert.doesNotMatch(code(TRAVEL_LEAF), /\p{Sc}(?!\{)|\bUSD\b|toFixed|toLocaleString|Intl\./u, 'a currency typed: the one sign it holds opens a place in its own words');
  // And it reads nothing: no row, no cookie, no environment, no clock, nothing the browser keeps, and no React.
  assert.doesNotMatch(code(TRAVEL_LEAF), /prisma|cookies\(|headers\(|process\.env|localStorage|sessionStorage|document\.cookie|fetch\(|new Date|Date\.now|from 'react'|'use client'/);
  assert.deepEqual([count(code(TRAVEL_LEAF), 'functionalMoneyWords('), count(code(TRAVEL_LEAF), 'new HomeTopError(')], [3, 1]);
});
