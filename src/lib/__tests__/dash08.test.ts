/**
 * DASH-08 (2027-01-01) — /HOME WITH NO AMOUNT ON IT, ITS STATEMENTS TAKEN AWAY, AND WHAT A PART OF ITS RING OPENS INTO.
 *
 * src/components/home/homePicks.ts holds what is picked on /home beside its dates, for its band and for the page under it alike: whether amounts are
 * drawn, the statements' view, and the Export panel. src/components/home/HomeBandButtons.tsx draws the band's two buttons. The pure leaf
 * src/lib/home/hiddenAmounts.ts takes what the page holds to the same shape with no amount in it; the pure leaf src/lib/home/homeExport.ts writes
 * the statements as one CSV. src/lib/home/homeTop.ts says which accounts are behind a part of what was spent, and src/lib/home/homeReport.ts makes
 * one of them a line by itself. HomeTop.tsx, WorthChart.tsx and HomeReport.tsx draw by all of it, HomeStatements.tsx hands the card its dates, and
 * src/components/shell/frame.css prints the statements alone.
 *
 *   E1 THE PICKS · E2 HIDDEN · E3 WHAT A PART OPENS INTO · E4 THE FILE · E5 THE PAGE, HIDDEN · E6 A PART OPENED · E7 THE EXPORT PANEL ·
 *   E8 THE PAGE'S STATE AND THE SHEET
 *
 * Made-up everything: the books, the accounts, the entries, the plan, the days and the cents. Every figure a test expects was worked by hand from
 * the entries below. No database, no browser, no network: the files' own code is run over stand-ins. It pins this step's own files.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import postcss, { type AtRule } from 'postcss';
import * as React from 'react';
import { createElement } from 'react';
import ts from 'typescript';
Object.assign(globalThis, { React }); // the components' JSX reads React as a global under tsx (monthCards01.test.ts's way)
import { code } from '../sourceText';
import * as functionalCurrency from '../books/functionalCurrency';
import { FUNCTIONAL_CURRENCY, functionalMoneyWords } from '../books/functionalCurrency';
import { shiftDay } from '../budget/reportView';
import * as balanceSheetCard from '../home/balanceSheetCard';
import { balanceSheetDaysOf, type BalanceMonthsRead, type BalanceSheetDay, type BalanceSheetRead, type BankAccountRead } from '../home/balanceSheetCard';
import * as bookTop from '../home/bookTop'; // DASH-09 (2027-01-02): the leaf of a book's four numbers, which the top reads
import * as travelTop from '../home/travelTop'; // DASH-10 (2027-01-02): the leaf of the travel page's four numbers, which the top reads
import * as cashActivities from '../home/cashActivities';
import * as dashboardPages from '../home/dashboardPages'; // DASH-09 (2027-01-02): the leaf of the Dashboard's pages
import * as compareCards from '../home/compareCards';
import type { CompareRead } from '../home/compareCards';
import * as hiddenAmounts from '../home/hiddenAmounts';
import { HIDDEN_WORDS, hiddenCardOf, hiddenEntryOf, hiddenIn, hiddenLineOf, hiddenReportOf, hiddenSpendingOf, hiddenStateOf } from '../home/hiddenAmounts';
import * as homeBanner from '../home/homeBanner';
import * as homeDates from '../home/homeDates';
import { homeDatesOf, type HomeSpan } from '../home/homeDates';
import * as homeExport from '../home/homeExport';
import { exportCsvOf, exportFileName, statementNameOf, type ReportDates, type TakenBook, type TakenStatement } from '../home/homeExport';
import * as homeReport from '../home/homeReport';
import { HomeReportError, INCOME_PLACES, accountLineOf, type Report, type ReportFigure, type ReportLine, type ReportPlace, type ReportRow } from '../home/homeReport';
import * as homeStatements from '../home/homeStatements';
import {
  PERSONAL_FLOW_KEY, TRADING_FLOW_KEY, holdsMonthColumns, spanMonthsOf,
  type BookRef, type CashFlowRead, type CashLineRead, type CashMonthRead, type PnlRow, type ProfitAndLoss, type SpanMonthsRead, type SpanStatementsRead, type StatementEntriesRead,
} from '../home/homeStatements';
import * as homeTop from '../home/homeTop';
import { ringArcsOf, spendingOf, spentBehind, type Spending, type TopCard } from '../home/homeTop';
import * as monthCards from '../home/monthCards';
import * as statementCard from '../home/statementCard';
import type { StatementLine } from '../home/statementCard';
import * as worthChart from '../home/worthChart';
import type { BalanceMove, BalanceMovesRead } from '../home/worthChart';
import * as ledger from '../operations/ledger';
import { BOOK_WORDS, LEDGER_LOADING_WORDS, ONE_TIME_WORDS, PLANNED_WORD, type LedgerPlanRow, type LedgerSheetRow } from '../operations/ledger';
import type { LocationClass } from '../operations/locationClass';
import * as operationsWork from '../operations/work';
import * as shellFrame from '../shellFrame';
import * as tableWords from '../table/words';
import type { Read } from '@/components/workbench/operations/week/weekReads';
import type { ReportBookState, ReportBooks } from '@/components/home/HomeReport';
import type { CardState } from '@/components/home/HomeStatementCard';
import { homeStatementsByMonthStateOf, homeStatementsStateOf, type HomeStatementsState } from '@/components/home/HomeStatements';
import { homeTopStateOf, tradesAskedOf, type HomeTopState, type StatementsOfTop, type TradeEntries } from '@/components/home/HomeTop';
import * as lineEntries from '@/components/home/LineEntries';

const PICKS = 'src/components/home/homePicks.ts';
const BAND = 'src/components/home/HomeBandButtons.tsx';
const BANNER = 'src/components/home/HomeBanner.tsx';
const TOP = 'src/components/home/HomeTop.tsx';
const CHART = 'src/components/home/WorthChart.tsx';
const REPORT = 'src/components/home/HomeReport.tsx';
const HOST = 'src/components/home/HomeStatements.tsx';
const DIALOG = 'src/components/shell/FrameDialog.tsx';
const FRAME = 'src/components/shell/frame.css';
/** The names the browser keeps the two picks under. */
const [AMOUNTS, VIEW] = ['ts-dashboard-amounts', 'ts-dashboard-view'];
const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const fine = <T,>(value: T): { readonly ok: true; readonly value: T } => ({ ok: true, value });
const lost = (words: string): { readonly ok: false; readonly words: string } => ({ ok: false, words });
const stands = <T,>(value: T): { readonly kind: 'ok'; readonly value: T } => ({ kind: 'ok', value });
const failedBy = (...words: string[]) => ({ kind: 'failed', words }) as const;
const READING = { kind: 'reading' } as const;
const okOf = <T,>(state: CardState<T>): T => (state.kind === 'ok' ? state.value : assert.fail(`it is ${JSON.stringify(state)}`));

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

// ── THE BOOKS: a Personal, a Business and a Trading one, every read cut from the same entries ──

const KELP: BookRef = { id: 'book-kelp', name: 'Kelp press', type: 'sole_prop' };
const MOSS: BookRef = { id: 'book-moss', name: 'Moss flat', type: 'personal' };
const TERN: BookRef = { id: 'book-tern', name: 'Tern desk', type: 'trading' };
const BOOKS: readonly BookRef[] = [KELP, MOSS, TERN];

type Kind = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
interface Account { readonly book: BookRef; readonly code: string; readonly name: string; readonly kind: Kind }
const account = (book: BookRef, saved: string, name: string, kind: Kind): Account => ({ book, code: saved, name, kind });
const M_CASH = account(MOSS, '1010', 'Moss checking', 'asset');
const M_CARD = account(MOSS, '2010', 'Moss card', 'liability');
const M_OPEN = account(MOSS, '3010', 'Moss opening', 'equity');
const M_PAY = account(MOSS, '4010', 'Salary', 'revenue');
const M_RENT = account(MOSS, '6010', 'Rent', 'expense');
const M_FOOD = account(MOSS, '6110', 'Groceries', 'expense');
const M_POWER = account(MOSS, '6120', 'Power', 'expense');
const M_FERRY = account(MOSS, '7010', 'Ferries', 'expense');
const M_GYM = account(MOSS, '8010', 'Gym', 'expense'); // planned, and never paid
const M_INNS = account(MOSS, '9010', 'Inns', 'expense');
const K_CASH = account(KELP, '1010', 'Kelp checking', 'asset');
const K_OPEN = account(KELP, '3010', 'Kelp capital', 'equity');
const K_SALES = account(KELP, '4150', 'Prints', 'revenue');
const K_INK = account(KELP, '5010', 'Ink', 'expense');
const K_RENT = account(KELP, '6010', 'Workshop', 'expense');
const T_CASH = account(TERN, '1010', 'Tern cash', 'asset');
const T_OPEN = account(TERN, '3010', 'Tern capital', 'equity');
const T_WON = account(TERN, '4100', 'Trading gains', 'revenue');
const T_LOST = account(TERN, '5100', 'Trading losses', 'expense');
const T_FEES = account(TERN, '5200', 'Commissions', 'expense');
/** Each book's cash account: the one its cash flow is of. */
const CASH: readonly Account[] = [K_CASH, M_CASH, T_CASH];

/** An entry: its day, what it says, and its lines, each an account and its cents — a debit above nothing, a credit below. */
interface Entry { readonly day: string; readonly says: string; readonly lines: readonly (readonly [Account, number])[] }
const entry = (day: string, says: string, ...lines: Entry['lines'][number][]): Entry => {
  assert.equal(lines.reduce((sum, [, cents]) => sum + cents, 0), 0, `${says}: its debits are its credits`);
  return { day, says, lines };
};
const ENTRIES: readonly Entry[] = [
  // before the dates
  entry('2043-01-10', 'Moss opens', [M_CASH, 500_000], [M_CARD, -20_000], [M_OPEN, -480_000]),
  entry('2043-01-11', 'Kelp opens', [K_CASH, 200_000], [K_OPEN, -200_000]),
  entry('2043-01-12', 'Tern opens', [T_CASH, 300_000], [T_OPEN, -300_000]),
  // February
  entry('2043-02-03', 'Salary', [M_CASH, 420_000], [M_PAY, -420_000]),
  entry('2043-02-04', 'Rent', [M_RENT, 150_000], [M_CASH, -150_000]),
  entry('2043-02-09', 'Fish market, $260.00 on the card', [M_FOOD, 26_000], [M_CARD, -26_000]), // its own words hold an amount
  entry('2043-02-15', 'Prints sold', [K_CASH, 180_000], [K_SALES, -180_000]),
  entry('2043-02-16', 'Ink', [K_INK, 42_000], [K_CASH, -42_000]),
  entry('2043-02-20', 'Closed above', [T_CASH, 51_000], [T_WON, -51_000]),
  // March
  entry('2043-03-05', 'Power', [M_POWER, 9_000], [M_CASH, -9_000]),
  entry('2043-03-07', 'Ferry', [M_FERRY, 12_500], [M_CASH, -12_500]),
  entry('2043-03-08', 'Harbour inn', [M_INNS, 61_000], [M_CARD, -61_000]),
  entry('2043-03-10', 'Workshop', [K_RENT, 70_000], [K_CASH, -70_000]),
  entry('2043-03-11', 'Closed below', [T_LOST, 8_000], [T_CASH, -8_000]),
  entry('2043-03-12', 'Commission', [T_FEES, 300], [T_CASH, -300]),
  // April, through today
  entry('2043-04-06', 'Bread and milk', [M_FOOD, 14_000], [M_CASH, -14_000]),
  entry('2043-04-08', 'More prints', [K_CASH, 25_000], [K_SALES, -25_000]),
];
/** Before every entry. */
const EVER = '2043-01-01';
const TODAY = '2043-04-17';
/** The dates: four months. The books are read through today, so May is a month they were not read over. */
const BAR: HomeSpan = { from: '2043-02-01', to: '2043-05-31' };
/** The days the books are read over, as a panel says them. */
const DAYS = `Feb 1, 2043 – Apr 17, 2043 · ${FUNCTIONAL_CURRENCY}`;
/** One whole month behind today; and dates wholly after it, which hold no books day. */
const ONE_MONTH: HomeSpan = { from: '2043-02-01', to: '2043-02-28' };
const AHEAD: HomeSpan = { from: '2043-07-01', to: '2043-08-31' };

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
/** The one bank account that is linked: the Personal book's checking. */
const LINKED: readonly BankAccountRead[] = [{ name: 'Moss everyday', mask: null, type: 'depository', currency: FUNCTIONAL_CURRENCY, saved_cents: null, tie: { book_id: MOSS.id, code: M_CASH.code, name: M_CASH.name, type: M_CASH.kind } }];
const sheetsOver = (days: readonly string[], bank: readonly BankAccountRead[]): BalanceSheetRead => ({
  days: days.map((day): BalanceSheetDay => ({
    day,
    books: BOOKS.map((book) => {
      const [assets, liabilities] = [linesOf(book, 'asset', EVER, day), linesOf(book, 'liability', EVER, day)];
      return { ...book, assets, liabilities, equity: [], total_assets_cents: added(assets), total_liabilities_cents: added(liabilities), total_equity_cents: added(assets) - added(liabilities), difference_cents: 0 };
    }),
  })),
  bank,
});
/** One cash flow, as the route answers it: month by month every line of the entries that touched its books' cash. */
function flowOver(key: string, type: string, from: string, through: string): CashFlowRead {
  const cash = CASH.filter(({ book }) => book.type === type);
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

const AT = '2043-01-20T09:00:00.000Z';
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
/** The budget, and one day on the road. The power, the ferries, the workshop and the trading costs are not planned. */
const PLAN: readonly LedgerSheetRow[] = [
  planned('2043-02-03', M_PAY, null, 400_000),
  planned('2043-02-04', M_RENT, 'homebase', 150_000),
  planned('2043-02-09', M_FOOD, 'homebase', 30_000),
  planned('2043-02-16', K_INK, null, 50_000),
  planned('2043-02-20', T_WON, null, 30_000),
  planned('2043-03-02', M_GYM, 'homebase', 4_000),
  planned('2043-03-08', M_INNS, 'travel', 50_000),
];

/** The entries behind one books line over a span, as the route answers them. */
function entriesOver(book: string, saved: string, from: string, through: string): StatementEntriesRead {
  const isIt = ([own]: Entry['lines'][number]): boolean => own.book.id === book && own.code === saved;
  const held = ENTRIES.filter(({ day, lines }) => from <= day && day <= through && lines.some(isIt));
  const entries = held.map(({ day, says, lines }, i) => ({ id: `${saved}-${i}`, day, description: says, cents: lines.filter(isIt).reduce((sum, [own, cents]) => sum + signed(own, cents), 0) }));
  const [own] = held[0].lines.filter(isIt)[0];
  return { book, code: saved, name: own.name, type: own.kind, from, through, cents: entries.reduce((sum, { cents }) => sum + cents, 0), entries };
}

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
function readsOver(bar: HomeSpan, bank: readonly BankAccountRead[] = LINKED): Reads {
  const days = balanceSheetDaysOf(bar, TODAY);
  const [from, through] = [bar.from, days.second.through];
  const asked = { bar, time: { from: bar.from, to: bar.to, sheet: PLAN.filter(({ day }) => bar.from <= day && day <= bar.to) }, sheets: sheetsOver(days.asked, bank) };
  if (days.first === null) return { ...asked, span: null, months: null, ends: null, moves: null };
  const byMonth = spanMonthsOf(from, through);
  const every: string[] = [];
  for (let day = from; day <= through; day = shiftDay(day, 1)) every.push(day);
  return {
    ...asked,
    span: {
      from, through,
      books: BOOKS.map((book) => ({ ...book, revenue: linesOf(book, 'revenue', from, through), expenses: linesOf(book, 'expense', from, through), equity: [], unclassified: [] })),
      cash_flows: [flowOver(KELP.id, 'sole_prop', from, through), flowOver(PERSONAL_FLOW_KEY, 'personal', from, through), flowOver(TRADING_FLOW_KEY, 'trading', from, through)],
    },
    months: { from, through, books: BOOKS.map((book) => ({ id: book.id, name: book.name, months: byMonth.map((m) => ({ month: m.month, revenue: linesOf(book, 'revenue', m.from, m.through), expenses: linesOf(book, 'expense', m.from, m.through) })) })) },
    ends: { from, through, books: BOOKS.map((book) => ({ id: book.id, name: book.name, months: byMonth.map((m) => ({ month: m.month, through: m.through, assets: linesOf(book, 'asset', EVER, m.through), liabilities: linesOf(book, 'liability', EVER, m.through) })) })) },
    moves: {
      from, through,
      moves: every.flatMap((day) => BOOKS.flatMap((book) => (['asset', 'liability'] as const).flatMap((side) =>
        linesOf(book, side, day, day).filter(({ cents }) => cents !== 0).map(({ code: saved, cents }): BalanceMove => ({ day, book_id: book.id, code: saved, side, cents }))))),
    },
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
/** The page's top over some reads, its trades' entries read — or another answer handed in their place. */
function topOver(reads: Reads, other?: Read<TradeEntries>): HomeTopState {
  const statements = stateOver(reads) as StatementsOfTop;
  const asked = tradesAskedOf(statements);
  const entries = asked === null ? null : fine(asked.lines.map(({ books }) => books.map(({ book, code: saved }) => entriesOver(book, saved, asked.span.from, asked.span.through))));
  return homeTopStateOf({ statements, span: reads.bar, today: TODAY, time: fine(reads.time), sheets: fine(reads.sheets), moves: readOf(reads.moves), entries: other === undefined ? entries : other });
}
/** Your income statement, and the company's, over some reads. */
function statementsOver(reads: Reads): { readonly yours: ProfitAndLoss; readonly company: ProfitAndLoss } {
  const state = stateOver(reads);
  const [company, yours] = state.kind === 'ok' ? state.sections.map(({ pnl }) => okOf(pnl)) : assert.fail(JSON.stringify(state));
  return { yours, company };
}

// ── THE BROWSER, stood in: what it keeps, its events, its console, its printer and the files it saves ──

/** What a storage that is shut throws. */
const SHUT = new Error('made-up: the storage is shut');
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
    shut: false,
    /** Every name it was asked for, and everything its console was told. */
    asked: [] as string[],
    said: [] as unknown[][],
    /** Every file saved: its name, its type and its text — and every address made for one, still open or let go. */
    saved: [] as { readonly name: string; readonly type: string; readonly text: string }[],
    made, open: (): readonly string[] => [...urls.keys()],
    /** What a print notes, when it is called — the test's to say — and what each one noted. */
    atPrint: (): unknown => null,
    printed: [] as unknown[],
    /** Something happens to its window, told to whoever listens for it; and how many do. */
    happens: (name: string, event: unknown = {}): void => { for (const hear of [...listening(name)]) hear(event); },
    hearers: (name: string): number => listening(name).size,
  };
  const window = {
    /** Shut, it throws at the first touch, as a browser told to keep nothing does. */
    get localStorage() {
      if (notes.shut) throw SHUT;
      return {
        getItem: (name: string): string | null => { notes.asked.push(name); const word = storage.get(name); return word === undefined ? null : word; },
        setItem: (name: string, word: string): void => { storage.set(name, word); },
      };
    },
    addEventListener: (name: string, hear: (event: unknown) => void): void => { listening(name).add(hear); },
    removeEventListener: (name: string, hear: (event: unknown) => void): void => { listening(name).delete(hear); },
    print: (): void => { notes.printed.push(notes.atPrint()); },
  };
  const URL = {
    createObjectURL: (blob: MadeUpBlob): string => { const at = `blob:made-up/${made.length + 1}`; made.push(at); urls.set(at, blob); return at; },
    revokeObjectURL: (at: string): void => { urls.delete(at); },
  };
  /** The one element a page's code makes by hand here: a link, which saves what its address holds when it is pressed. */
  const document = {
    createElement: (tag: string) => {
      assert.equal(tag, 'a');
      return {
        href: '', download: '',
        click(): void { const blob = urls.get(this.href); if (blob === undefined) assert.fail('the link leads to nothing'); notes.saved.push({ name: this.download, type: blob.as.type, text: blob.parts.join('') }); },
      };
    },
  };
  const console = { error: (...words: unknown[]): void => { notes.said.push(words); } };
  return { ...notes, notes, globals: { window, document, URL, Blob: MadeUpBlob, console } };
}
type Browser = ReturnType<typeof browserWith>;

// ── THE STAGE: the page's own code, run as a browser runs it, as far as these need ──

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
 * A page, stood in (dash07.test.ts's way): React's states, refs, effects and stores held for each component by where it stands, and lost when it
 * leaves; a draw's effects run after it, a child's before its parent's; a state that was set, or a store that told of another word, draws again.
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
    constructor(private readonly told: (entries: readonly unknown[]) => void) {}
    observe(): void { watched.push(this.told); }
    disconnect(): void { watched.splice(watched.indexOf(this.told), 1); }
  }
  return {
    page, draw,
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

/** A button's name, as a browser says it. */
const nameOf = (button: Drawn): string => (typeof button.props['aria-label'] === 'string' ? button.props['aria-label'] : button.words);
/** /HOME ON ONE STAGE, as the page mounts it (src/components/answers/AnswersClient.tsx): the band's two buttons, and apart from them the top and the card of statements — every file's own code over ONE file of picks, their leaves the real ones, and the reader of entries the test's. Then how these tests press it. */
function homeOn(kept: Readonly<Record<string, string>> = {}) {
  const browser = browserWith(kept);
  const set = stage(browser);
  const asked: string[] = [];
  const readStatementEntries = async (book: string, saved: string, from: string, through: string): Promise<Read<StatementEntriesRead>> => {
    asked.push(`${book} ${saved} ${from} ${through}`);
    return saved === M_INNS.code ? lost('made-up: $610.00 of inns would not come') : fine(entriesOver(book, saved, from, through));
  };
  const leaves: Props = {
    '@/lib/books/functionalCurrency': functionalCurrency, '@/lib/home/balanceSheetCard': balanceSheetCard, '@/lib/home/bookTop': bookTop, '@/lib/home/cashActivities': cashActivities, '@/lib/home/compareCards': compareCards, '@/lib/home/dashboardPages': dashboardPages, '@/lib/home/travelTop': travelTop, // DASH-09 (2027-01-02): re-pointed — and the two leaves the top and the card read since: a book's four numbers, and the Dashboard's pages // DASH-10 (2027-01-02): re-pointed — and the leaf of the travel page's four numbers, which the top reads
    '@/lib/home/hiddenAmounts': hiddenAmounts, '@/lib/home/homeBanner': homeBanner, '@/lib/home/homeDates': homeDates, '@/lib/home/homeExport': homeExport, '@/lib/home/homeReport': homeReport,
    '@/lib/home/homeStatements': homeStatements, '@/lib/home/homeTop': homeTop, '@/lib/home/monthCards': monthCards, '@/lib/home/statementCard': statementCard, '@/lib/home/worthChart': worthChart,
    '@/lib/operations/ledger': ledger, '@/lib/operations/work': operationsWork, '@/lib/shellFrame': shellFrame, '@/lib/table/words': tableWords,
    '@/components/home/LineEntries': lineEntries, '@/components/home/statementReads': { readStatementEntries }, '@/components/home/balanceSheetReads': { readBalanceMoves: null },
    'lucide-react': pictures('ArrowDownRight', 'ArrowUpRight', 'Banknote', 'BriefcaseBusiness', 'CalendarDays', 'ChartCandlestick', 'ChartColumnBig', 'ChartLine', 'ChevronDown', 'ChevronRight', 'Download', 'Eye', 'EyeOff', 'Info', 'Maximize2', 'PiggyBank', 'Plane', 'Printer', 'ReceiptText', 'Rows3', 'Scale', 'Search', 'UserRound', 'Wallet', 'X'), '@/components/home/HomePageLink': { default: 'home-page-link' }, // DASH-09 (2027-01-02): re-pointed — the pictures of a book's numbers and of the link to the full statements, and the one link to a page stood in // DASH-10 (2027-01-02): re-pointed — and the picture of the travel page's days
  };
  const shared: Props = { ...leaves, '@/components/home/homePicks': set.load(PICKS, leaves), '@/components/shell/FrameDialog': set.load(DIALOG, leaves) };
  const band = set.load(BAND, shared);
  const report = set.load(REPORT, shared);
  const top = set.load(TOP, { ...shared, '@/components/home/HomeReport': report, '@/components/home/WorthChart': set.load(CHART, shared) });
  const piece = (of: Props, name: string, key: string, props: Props = {}): React.ReactElement => createElement(of[name] as React.ComponentType<Props>, { key, ...props });

  const { page, tell, draw } = set;
  const one = (selector: string, within: Drawn = page): Drawn => { const found = within.all(selector); assert.equal(found.length, 1, `one ${selector} there`); return found[0]; };
  const button = (name: string, within: Drawn = page): Drawn => { const found = within.all('button').filter((each) => nameOf(each) === name); assert.equal(found.length, 1, `one button ${name} there`); return found[0]; };
  /** A panel by its key, which is one on the page; and the key of each that is open. */
  const panel = (name: string): Drawn => { const [found, ...more] = page.all('dialog').filter(({ props }) => props['data-frame-dialog'] === name); assert.deepEqual([found !== undefined, more], [true, []], `one panel ${name}`); return found; };
  return {
    browser, page, asked, one, button, panel, draw, tell, size: set.size,
    /** The page over a top and what its card draws; neither, as on dates that are refused, the band alone. */
    show: (topState: HomeTopState | null, reportState: CardState<ReportBooks> | null): void => set.show([
      piece(band, 'HideAmounts', 'eye'), piece(band, 'ExportReport', 'export'),
      topState === null ? null : piece(top, 'HomeTopView', 'top', { state: topState }),
      reportState === null ? null : piece(report, 'default', 'report', { state: reportState }),
    ]),
    press: (name: string, within: Drawn = page): void => { const found = button(name, within); assert.ok(found.props.disabled !== true, `${name} can be pressed`); tell(found, 'onClick'); },
    /** Another tab of the page kept a word under a name, or took it away. */
    elsewhere: (key: string | null, newValue: string | null): void => { browser.happens('storage', { key, newValue }); draw(); },
    turn: (select: string, value: string): void => { const found = page.all('select').filter(({ props }) => props['aria-label'] === select); assert.equal(found.length, 1, `one ${select} to pick`); tell(found[0], 'onChange', { target: { value } }); },
    answered: async (): Promise<void> => { await settled(); draw(); },
    opened: (): unknown[] => page.all('dialog').filter(({ open }) => open).map(({ props }) => props['data-frame-dialog']),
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
/** What a panel of entries says: its heading, its days, its boxes — the class of a figure after it — its entries, and the words in their place. */
const entriesIn = (dialog: Drawn) => {
  const figures = dialog.all('dd');
  return {
    title: wordsIn(dialog, 'h2'), days: wordsIn(dialog, '.fr-said'),
    boxes: dialog.all('dt').map(({ words }, i) => [words, figures[i].words, figures[i].props.className].filter((part) => part !== undefined).join(' ')),
    entries: dialog.all('.fr-entry').map((each) => [each.all('p')[0].own, ...['small', 'b'].map((tag) => each.all(tag)[0].words)].join(' · ')),
    said: wordsIn(dialog, '.fr-none'),
  };
};

// ── E1 · THE PICKS ───────────────────────────────────────────────────────────

test('E1 THE PICKS — each on its first word, or on the one the browser kept, asked of it once; what one part of the page picks, the other is told, and the browser keeps it as one word under its own name; the Export panel kept nowhere; another tab followed, its word taken away the first again, and an event under another name or none changing nothing; a word that is none of a pick’s, nothing kept; a storage that is shut said in the console with its error, asked and told, and the pick held all the same; with nobody drawing by it the window is listened to no longer, and the next to come asks the browser again; the server’s word the first, the browser never asked', () => {
  /** The file's own code over a browser, and a React that hands out what its store was given: how to listen, the word now, and the server's. */
  interface Store { readonly listen: (tell: () => void) => () => void; readonly now: () => string; readonly server: () => string }
  type Name = 'useAmounts' | 'useReportView' | 'useExportPanel';
  const picksOver = (kept: Readonly<Record<string, string>> = {}) => {
    const browser = browserWith(kept);
    const stores: Store[] = [];
    const useSyncExternalStore = (listen: Store['listen'], now: Store['now'], server: Store['server']): string => { stores.push({ listen, now, server }); return now(); };
    const own = load(PICKS, { react: { useSyncExternalStore }, '@/lib/home/homeReport': homeReport }, browser.globals);
    /** One part of the page drawing by a pick: the word, the way to pick — and its store, when it is drawn in a browser. */
    const draw = (name: Name): readonly [string, (word: string) => void] => (own[name] as () => readonly [string, (word: string) => void])();
    const drawBy = (name: Name) => { const [, pick] = draw(name); const { listen, now } = stores[stores.length - 1]; const told: string[] = []; const leave = listen(() => { told.push(now()); }); return { pick, now, told, leave }; };
    const server = (name: Name): string => { draw(name); return stores[stores.length - 1].server(); };
    return { ...browser, draw, drawBy, server };
  };
  const words = ({ draw }: ReturnType<typeof picksOver>): string[] => (['useAmounts', 'useReportView', 'useExportPanel'] as const).map((name) => draw(name)[0]);

  // AT FIRST, AND AS KEPT: the browser asked once for each of two, however often they are drawn.
  const first = picksOver();
  assert.deepEqual([words(first), words(first), first.asked], [['shown', 'summary', 'off'], ['shown', 'summary', 'off'], [AMOUNTS, VIEW]]);
  assert.deepEqual(words(picksOver({ [AMOUNTS]: 'hidden', [VIEW]: 'months', 'ts-dashboard-export': 'open' })), ['hidden', 'months', 'off']);
  assert.deepEqual(words(picksOver({ [AMOUNTS]: 'HIDDEN', [VIEW]: '' })), ['shown', 'summary', 'off'], 'words that are none of theirs');

  // TOLD, AND KEPT.
  const held = picksOver();
  const [eye, page, view, panel] = [held.drawBy('useAmounts'), held.drawBy('useAmounts'), held.drawBy('useReportView'), held.drawBy('useExportPanel')];
  assert.equal(held.hearers('storage'), 2, 'one for each name that is kept');
  eye.pick('hidden');
  assert.deepEqual([eye.told, page.told, view.told, panel.told, page.now(), [...held.storage]], [['hidden'], ['hidden'], [], [], 'hidden', [[AMOUNTS, 'hidden']]]);
  view.pick('months');
  panel.pick('open');
  assert.deepEqual([view.told, panel.told, [...held.storage]], [['months'], ['open'], [[AMOUNTS, 'hidden'], [VIEW, 'months']]], 'the panel is kept nowhere');
  // ANOTHER TAB: its word; its word taken away; one that is no word of the pick's; and events of other names, or none.
  const elsewhere = (key: string | null, newValue: string | null): void => held.happens('storage', { key, newValue });
  elsewhere(AMOUNTS, 'shown');
  elsewhere(AMOUNTS, 'hidden');
  elsewhere(AMOUNTS, null);
  elsewhere(VIEW, 'by the week');
  assert.deepEqual([page.told.splice(0), eye.told.splice(0).length, view.told.splice(0), page.now(), view.now()], [['hidden', 'shown', 'hidden', 'shown'], 4, ['months', 'summary'], 'shown', 'summary']);
  panel.told.splice(0);
  for (const [name, word] of [[null, null], [null, 'hidden'], ['another-page', 'hidden']] as const) elsewhere(name, word);
  assert.deepEqual([page.told, view.told, panel.told, [page, view, panel].map(({ now }) => now())], [[], [], [], ['shown', 'summary', 'open']], 'an event under no name, or another');
  assert.deepEqual([...held.storage], [[AMOUNTS, 'hidden'], [VIEW, 'months']], 'and nothing followed is kept again');

  // EACH IS TOLD UNTIL IT LEAVES; the last to leave takes the listening with it, and what was held: the next asks again.
  eye.leave();
  page.pick('hidden');
  assert.deepEqual([eye.told, page.told, held.hearers('storage')], [[], ['hidden'], 2]);
  page.leave();
  assert.equal(held.hearers('storage'), 1, 'the view’s alone');
  held.storage.set(AMOUNTS, 'shown');
  held.asked.splice(0);
  assert.deepEqual([held.draw('useAmounts')[0], held.asked], ['shown', [AMOUNTS]]);
  view.leave();
  panel.leave();
  assert.deepEqual([held.hearers('storage'), held.draw('useExportPanel')[0]], [0, 'off']);

  // A STORAGE THAT IS SHUT: both said, with the error; the pick held, and told.
  const shut = picksOver({ [AMOUNTS]: 'hidden' });
  shut.notes.shut = true;
  const alone = shut.drawBy('useAmounts');
  assert.deepEqual([alone.now(), shut.said.splice(0)], ['shown', [[`This browser will not say what it keeps under ${AMOUNTS}.`, SHUT]]]);
  alone.pick('hidden');
  assert.deepEqual([alone.now(), alone.told, shut.said, [...shut.storage]], ['hidden', ['hidden'], [[`This browser will not keep ${AMOUNTS}.`, SHUT]], [[AMOUNTS, 'hidden']]]);
  assert.equal(shut.draw('useAmounts')[0], 'hidden', 'for as long as the page stands');

  // THE SERVER: the first word, whatever a browser keeps, and no browser asked.
  const served = picksOver({ [AMOUNTS]: 'hidden', [VIEW]: 'months' });
  assert.deepEqual((['useAmounts', 'useReportView', 'useExportPanel'] as const).map(served.server), ['shown', 'summary', 'off']);
  assert.deepEqual(served.asked, [AMOUNTS, VIEW], 'asked by the drawing alone');
});

// ── E2 · HIDDEN ──────────────────────────────────────────────────────────────

/** A figure of a made-up statement: its cents, the way it leans, and a plus before it when it is a variance. */
const figure = (cents: number | null, lean: ReportFigure['lean'] = null): ReportFigure => ({ cents, text: cents === null ? '—' : `${lean === 'up' ? '+' : ''}${functionalMoneyWords(cents)}`, lean });
const HID: ReportFigure = { cents: null, text: '••••', lean: null };
const UNKNOWN: ReportFigure = { cents: null, text: '—', lean: null };

test('E2 HIDDEN — four dots for each amount in a sentence, of either sign, its sign with it, and every other word and figure left: days, counts, shares, a number of no currency; whatever the books’ formatter writes, dots alone; a number of the top with no amount, no share, no lean and no line, and why it was not read; a pick of what was spent with no part that has an arc, its accounts with it; each row of a statement and each line under it, by month too, with no lean and no trend; an entry, its own words too; what is not known still the long dash; what was still read as it was, and what failed in its words; and what opens asked by the very row it was', () => {
  assert.equal(hiddenIn('Opening cash of $1,250.00, a change of -$75.25 and +$4.00 more come to €1,178.75.'), 'Opening cash of ••••, a change of •••• and •••• more come to ••••.');
  for (const cents of [0, 7, -99, 100_000, -123_456_789, 999_999_999]) assert.equal(hiddenIn(functionalMoneyWords(cents)), HIDDEN_WORDS);
  const plain = 'On Jan 3, 2043, 12 trades of 1,250.00 shares, 59.7% won, 3.50 hours, $5 a day and $1.005 a mile — not read';
  assert.equal(hiddenIn(plain), plain, 'no amount as the books write one');

  // A NUMBER OF THE TOP.
  const number: TopCard = { value: '+$1,470.00', under: { figure: '48.2%', lean: 'up', words: '$18.86 / day', why: 'made-up: $5.00 is not -$6.00' }, line: [0, 700, 1_470] };
  assert.deepEqual(hiddenCardOf(number), { value: '••••', under: { figure: '••••', lean: null, words: '•••• / day', why: 'made-up: •••• is not ••••' }, line: [] });
  assert.deepEqual(hiddenCardOf({ value: '—', under: { figure: null, lean: null, words: 'No revenue' }, line: [] }), { value: '—', under: { figure: null, lean: null, words: 'No revenue' }, line: [] });

  // WHAT WAS SPENT: no arc, and every account of it where it was.
  const { yours } = statementsOver(readsOver(BAR));
  const spent = spendingOf('personal', yours, []);
  const hidden = hiddenSpendingOf(spent);
  assert.deepEqual([hidden.parts.map(({ name, amount, share }) => [name, amount, share]), hidden.total, hidden.title, hidden.none], [['Rent', 'Inns', 'Groceries', 'Other'].map((name) => [name, '••••', '••••']), '••••', 'Spending', null]);
  assert.deepEqual([ringArcsOf(spent.parts).filter((arc) => arc !== null).length, ringArcsOf(hidden.parts)], [4, [null, null, null, null]]);
  assert.deepEqual(spentBehind(hidden, 'other').map(({ name, amount }) => [name, amount]), [['Ferries', '••••'], ['Power', '••••']]);
  assert.ok(hidden.accounts.every(({ row, span, key }, i) => row === spent.accounts[i].row && span === spent.accounts[i].span && key === spent.accounts[i].key), 'what each opens by');

  // A STATEMENT.
  const row: PnlRow = spent.accounts[0].row;
  const ask = { row, span: { from: '2043-02-01', through: TODAY } };
  const line: ReportLine = { key: 'rent', name: 'Rent', months: [figure(100), UNKNOWN], places: [figure(null), figure(-250), figure(50, 'up')], trend: [1, 2], ask };
  const report: Report = { nothing: null, months: ['Feb', 'Mar'], places: INCOME_PLACES, note: 'made-up note', rows: [{ ...line, kind: 'group', name: 'Living', ask: null, lines: [line, { ...line, key: 'down', places: [figure(5), figure(6), figure(-1, 'down')] }] }, { ...line, kind: 'final', name: 'Left', ask: null, lines: [] }] };
  const hid: ReportLine = { ...line, months: [HID, UNKNOWN], places: [UNKNOWN, HID, HID], trend: [] };
  assert.deepEqual(hiddenLineOf(line), hid);
  assert.deepEqual(hiddenReportOf(report), { ...report, rows: [{ ...hid, kind: 'group', name: 'Living', ask: null, lines: [hid, { ...hid, key: 'down', places: [HID, HID, HID] }] }, { ...hid, kind: 'final', name: 'Left', ask: null, lines: [] }] });
  const [opened] = (hiddenReportOf(report) as Extract<Report, { readonly nothing: null }>).rows[0].lines;
  assert.equal(opened.ask, ask, 'asked by what it was');
  assert.deepEqual([hiddenReportOf({ nothing: 'Nothing in these dates' }), hiddenReportOf({ nothing: 'made-up words of $5.00' })], [{ nothing: 'Nothing in these dates' }, { nothing: 'made-up words of ••••' }]);

  // AN ENTRY; and a state of any of them.
  assert.deepEqual(hiddenEntryOf({ key: 'fish', day: '2043-02-09', description: 'Fish market, $260.00 on the card', amount: { cents: 26_000, text: '$260.00' } }), { key: 'fish', day: '2043-02-09', description: 'Fish market, •••• on the card', amount: { cents: null, text: '••••' } });
  assert.equal(hiddenStateOf<TopCard>(READING, hiddenCardOf), READING);
  assert.deepEqual(hiddenStateOf<TopCard>(failedBy('made-up: $1.00', 'two'), hiddenCardOf), { kind: 'failed', words: ['made-up: ••••', 'two'] });
  assert.deepEqual(hiddenStateOf<TopCard>(stands(number), hiddenCardOf), stands(hiddenCardOf(number)));
});

// ── E3 · WHAT A PART OPENS INTO ──────────────────────────────────────────────

test('E3 WHAT A PART OPENS INTO — every account behind a pick, the largest first and then by name, each with its figure, its very row of its own statement and the days that statement was read over, and none that came to nothing; an account’s key, that account, a part of its own or not; the rest, all past the third, in their order, and no rest with four; a key that is none, none; two companies, each account over its own company’s days; and an account as a line by itself: its plan, its actual and its variance as its statement draws them, no month and no trend, asked by its row and its days — and by nothing when the books hold no line of it or there are no such days', () => {
  const reads = readsOver(BAR);
  const { yours, company } = statementsOver(reads);
  const names = (accounts: Spending['accounts']): string[] => accounts.map(({ name, amount }) => `${name} ${amount}`);
  /** A statement's own row of an account, wherever it stands in it. */
  const rowIn = (statement: ProfitAndLoss, name: string): PnlRow => { const found = statement.items.flatMap((item) => (item.kind === 'line' ? [item.row, ...item.row.opens] : [])).filter((row) => row.name === name); assert.equal(found.length, 1, name); return found[0]; };
  const personal = spendingOf('personal', yours, []);
  assert.deepEqual(names(personal.accounts), ['Rent $1,500.00', 'Inns $610.00', 'Groceries $400.00', 'Ferries $125.00', 'Power $90.00'], 'and not the gym, which came to nothing');
  assert.deepEqual(personal.accounts.map(({ cents }) => cents), [150_000, 61_000, 40_000, 12_500, 9_000]);
  for (const { name, key, row, span } of personal.accounts) assert.deepEqual([row === rowIn(yours, name), key === row.key, span], [true, true, { from: BAR.from, through: TODAY }], name);
  assert.deepEqual([spendingOf('travel', yours, []), spendingOf('trading', yours, []), spendingOf('business', null, [company])].map(({ accounts }) => names(accounts)), [['Inns $610.00', 'Ferries $125.00'], ['Trading losses $80.00', 'Commissions $3.00'], ['Workshop $700.00', 'Ink $420.00']]);
  // BEHIND A PART: the rest together, an account of its own, one of the rest, and no such part.
  const other = personal.parts[3];
  const keyOf = (name: string): string => personal.accounts.filter((account) => account.name === name)[0].key;
  assert.deepEqual([other.name, other.amount, names(spentBehind(personal, other.key))], ['Other', '$215.00', ['Ferries $125.00', 'Power $90.00']]);
  assert.deepEqual([keyOf('Rent'), keyOf('Power'), 'no part of these'].map((key) => names(spentBehind(personal, key))), [['Rent $1,500.00'], ['Power $90.00'], []]);
  // FOUR ACCOUNTS: each a part, and no rest.
  const four = spendingOf('personal', { ...yours, items: yours.items.filter((item) => item.kind !== 'line' || item.row.name !== 'Power') }, []);
  assert.deepEqual([four.parts.map(({ name }) => name), names(spentBehind(four, other.key))], [['Rent', 'Inns', 'Groceries', 'Ferries'], []]);
  // TWO COMPANIES, and two of one figure: by name.
  const second: ProfitAndLoss = { ...company, key: 'book-sorrel', span: { from: '2043-03-01', through: '2043-03-31' }, items: company.items.map((item) => (item.kind === 'line' ? { ...item, row: { ...item.row, opens: item.row.opens.map((row) => ({ ...row, key: `sorrel ${row.key}`, name: `Sorrel ${row.name.toLowerCase()}` })) } } : item)) };
  assert.deepEqual(spendingOf('business', null, [second, company]).accounts.map(({ name, span }) => [name, span]), [
    ['Sorrel workshop', second.span], ['Workshop', company.span], ['Ink', company.span], ['Sorrel ink', second.span],
  ]);

  // AN ACCOUNT BY ITSELF: what its statement says of it, and no month.
  const groceries = rowIn(yours, 'Groceries');
  const span = { from: BAR.from, through: TODAY };
  assert.deepEqual(accountLineOf(groceries, span), { key: groceries.key, name: 'Groceries', months: [], places: [figure(30_000), figure(40_000), figure(-10_000, 'down')], trend: [], ask: { row: groceries, span } });
  assert.deepEqual(accountLineOf(rowIn(yours, 'Salary'), span).places, [figure(400_000), figure(420_000), figure(20_000, 'up')]);
  const drawn = homeReport.yourIncomesOf(yours).personal as Extract<Report, { readonly nothing: null }>;
  const [again] = drawn.rows.flatMap(({ lines }) => lines).filter(({ name }) => name === 'Groceries');
  assert.deepEqual({ ...again, months: [], trend: [] }, accountLineOf(groceries, yours.span), 'the statement’s own line of it, but for its months');
  const gym = rowIn(yours, 'Gym');
  assert.deepEqual([accountLineOf(gym, span).ask, accountLineOf(gym, span).places[1], accountLineOf(groceries, null).ask], [null, figure(0), null]);
});

// ── E4 · THE FILE ────────────────────────────────────────────────────────────

/** Some lines as a file holds them: the mark of UTF-8, then each of them ended as a spreadsheet ends one. */
const fileOf = (...lines: readonly string[]): string => `\uFEFF${lines.map((line) => `${line}\r\n`).join('')}`;
const ROW_HEADS = 'Book,Statement,Group,Account,Row type,From,To,Books through';
const PLACE_HEADS = `Budget or opening ${FUNCTIONAL_CURRENCY},Actual or closing ${FUNCTIONAL_CURRENCY},Favorable variance or change ${FUNCTIONAL_CURRENCY}`;

test('E4 THE FILE — the whole of it for three books, byte for byte: the mark of UTF-8, the heads, each month with its year, then the books in their order, the statements of each and the rows of each, a group with every line under it; each figure in plain digits under the head of its month and of its kind, one not known and a place a statement has not both empty; a name with a comma in quotes; words alone, and why one was not read, each a row of its own; a statement of no month over dates of two; dates inside one month, with no month’s head; months that are not the dates’ refused; and its name', () => {
  type Cents = readonly (number | null)[];
  const held = (cents: number | null): ReportFigure => ({ cents, text: 'as the screen says it', lean: null });
  const line = (name: string, months: Cents, places: Cents): ReportLine => ({ key: name, name, months: months.map(held), places: places.map(held), trend: [1, 2], ask: null });
  const row = (kind: ReportRow['kind'], name: string, months: Cents, places: Cents, ...lines: ReportLine[]): ReportRow => ({ ...line(name, months, places), kind, lines });
  const statement = (months: readonly string[], kinds: readonly ReportPlace['kind'][], ...rows: ReportRow[]): TakenStatement => stands({ nothing: null, months, places: kinds.map((kind) => ({ kind, head: `a made-up ${kind}` })), rows, note: 'a made-up note' });

  const winter: ReportDates = { from: '2043-12-01', to: '2044-01-31', through: '2044-01-20', months: ['2043-12', '2044-01'] };
  const heads = ['December', 'January'];
  const books: readonly TakenBook[] = [
    {
      word: 'Personal',
      statements: {
        income: statement(heads, ['plan', 'main', 'apart'],
          row('group', 'Living · all of it', [125_000, null], [100_000, 125_000, -25_000], line('Rent, and water', [125_000, null], [100_000, 125_000, -25_000]), line('Power', [0, null], [null, 0, null])),
          row('total', 'Total expenses', [125_000, null], [100_000, 125_000, -25_000]),
          row('final', 'Net savings', [-125_000, null], [-100_000, -125_000, -25_000])),
        balance: statement(heads, ['plan', 'main', 'apart'], row('group', 'Assets', [50_000, 123_456_789], [7, 123_456_789, null], line('Checking', [50_000, 123_456_789], [7, 123_456_789, null]))),
        cash: statement(heads, ['main'], row('final', 'Net change in cash', [-7, 100], [93])),
      },
    },
    { word: 'Business', statements: { income: stands({ nothing: 'No company yet, nor one on its way' }), balance: failedBy('made-up: no sheet came.', 'Ask again, later.'), cash: statement([], ['main'], row('total', 'Closing cash', [], [-99])) } },
    { word: 'Trading', statements: { income: stands({ nothing: 'Nothing' }), balance: statement(heads, ['main'], row('group', 'Assets', [null, 1], [1])), cash: failedBy('made-up: no') } },
  ];
  const of = '2043-12-01,2044-01-31,2044-01-20';
  assert.equal(exportCsvOf(books, winter), fileOf(
    `${ROW_HEADS},Dec 2043 ${FUNCTIONAL_CURRENCY},Jan 2044 ${FUNCTIONAL_CURRENCY},${PLACE_HEADS}`,
    `Personal,Income statement,Living · all of it,,Group,${of},1250.00,,1000.00,1250.00,-250.00`,
    `Personal,Income statement,Living · all of it,"Rent, and water",Account,${of},1250.00,,1000.00,1250.00,-250.00`,
    `Personal,Income statement,Living · all of it,Power,Account,${of},0.00,,,0.00,`,
    `Personal,Income statement,,Total expenses,Total,${of},1250.00,,1000.00,1250.00,-250.00`,
    `Personal,Income statement,,Net savings,Result,${of},-1250.00,,-1000.00,-1250.00,-250.00`,
    `Personal,Balance sheet,Assets,,Group,${of},500.00,1234567.89,0.07,1234567.89,`,
    `Personal,Balance sheet,Assets,Checking,Account,${of},500.00,1234567.89,0.07,1234567.89,`,
    `Personal,Cash flow,,Net change in cash,Result,${of},-0.07,1.00,,0.93,`,
    `Business,Income statement,,"No company yet, nor one on its way",Note,${of},,,,,`,
    `Business,Balance sheet,,"made-up: no sheet came. Ask again, later.",Not read,${of},,,,,`,
    `Business,Cash flow,,Closing cash,Total,${of},,,,-0.99,`,
    `Trading,Income statement,,Nothing,Note,${of},,,,,`,
    `Trading,Balance sheet,Assets,,Group,${of},,0.01,,0.01,`,
    `Trading,Cash flow,,made-up: no,Not read,${of},,,,,`,
  ));

  // DATES INSIDE ONE MONTH: no month's head, and no month's figure.
  const inside: ReportDates = { from: '2044-01-03', to: '2044-01-28', through: '2044-01-20', months: [] };
  const one: TakenBook = { word: 'Moss', statements: { income: statement([], ['plan', 'main', 'apart'], row('final', 'Net savings', [], [1, 2, 3])), balance: failedBy('no'), cash: stands({ nothing: 'None' }) } };
  assert.equal(exportCsvOf([one], inside), fileOf(
    `${ROW_HEADS},${PLACE_HEADS}`,
    'Moss,Income statement,,Net savings,Result,2044-01-03,2044-01-28,2044-01-20,0.01,0.02,0.03',
    'Moss,Balance sheet,,no,Not read,2044-01-03,2044-01-28,2044-01-20,,,',
    'Moss,Cash flow,,None,Note,2044-01-03,2044-01-28,2044-01-20,,,',
  ));
  assert.equal(exportCsvOf([], inside), fileOf(`${ROW_HEADS},${PLACE_HEADS}`));

  // MONTHS THAT ARE NOT THE DATES': by name, and no file.
  const refused = (given: readonly TakenBook[], dates: ReportDates, words: string): void => {
    assert.throws(() => exportCsvOf(given, dates), (error) => error instanceof HomeReportError && error.code === 'no-figure' && error.message === `FINANCIAL STATEMENTS: ${words}`, words);
  };
  refused(books, { ...winter, months: ['2043-12'] }, 'Personal · Income statement holds 2 months, and its dates touch 1');
  refused([{ ...one, statements: { ...one.statements, cash: statement(['January'], ['main'], row('final', 'Net change in cash', [1], [1])) } }], inside, 'Moss · Cash flow holds 1 months, and its dates touch 0');
  assert.deepEqual([exportFileName(winter, []), exportFileName(inside, []), statementNameOf('Moss flat', 'balance')], ['financial-statements-2043-12-01-to-2044-01-31.csv', 'financial-statements-2044-01-03-to-2044-01-28.csv', 'Moss flat · Balance sheet']); // DASH-09 (2027-01-02): re-pointed — the file's name is handed what it is named by, nothing here, as the Dashboard hands it; its dates alone until then
});

// ── E5 · THE PAGE, HIDDEN ────────────────────────────────────────────────────

/** An amount however it is written, a share, or a sign left standing before the dots. */
const AMOUNT_THERE = /\p{Sc}|\d%|[-+]•/u;
/** Some words with each amount and each share gone, worked here and not by the leaf. */
const asHidden = (words: string): string => words.replace(/[-+]?\p{Sc}[\d,]+\.\d{2}/gu, HIDDEN_WORDS).replace(/[\d.]+%/g, HIDDEN_WORDS);
/** Every word that stands in a place, and every word an element in it carries. */
const allIn = (within: Drawn): readonly string[] => within.inside.flatMap(({ props, kids }) => [...Object.entries(props).flatMap(([name, held]) => (typeof held === 'string' ? [`${name}: ${held}`] : [])), ...kids.filter((kid) => typeof kid === 'string')]);
/** The words that stand in a place, in their order — but for the small lines' head, and the variance a phone is shown under the actual: neither is drawn while the amounts are hidden. */
const textsIn = (within: Drawn): readonly string[] => within.kids.flatMap((kid) => (typeof kid === 'string' ? [kid] : kid.props.className === 'fr-ledger__trend' || (within.tag === 'td' && kid.tag === 'small') ? [] : textsIn(kid)));

/** What an amount draws without a word: a number's small line, a row's, the chart, an arc of the ring, and a figure that leans — each by what it wears. */
const drawnIn = (within: Drawn): readonly string[] => within.inside
  .filter(({ props }) => props['data-top-line'] !== undefined || props.strokeDasharray !== undefined || (props.role !== 'alert' && /(?:^| )fr-(?:ledger__trend|plot|up|down)(?: |$)/.test(String(props.className))))
  .map(({ tag, props }) => `${tag} ${String(props.className)}`);

/** What was seen from a place: all the page held, all an amount drew on it, and the words of the place itself. */
interface Seen { readonly page: readonly string[]; readonly drawn: readonly string[]; readonly words: readonly string[] }
const BOOK_WORDS_SHOWN = ['Personal', 'Business', 'Trading'] as const;
const STATEMENTS_SHOWN = ['Income statement', 'Balance sheet', 'Cash flow'] as const;
/** EVERY PLACE OF THE PAGE, opened as a reader opens it and shut again: the four numbers; each pick of what was spent, each part of it, and an account of the rest; each measure of the chart and its rule; each statement of each book, as a whole and by month, its groups open; each line's entries, and a search of them that finds some. It ends as it began. */
async function everywhere(home: Home): Promise<ReadonlyMap<string, Seen>> {
  const seen = new Map<string, Seen>();
  const see = (place: string, within: Drawn): void => { assert.ok(!seen.has(place), place); seen.set(place, { page: allIn(home.page), drawn: drawnIn(home.page), words: textsIn(within) }); };
  const [spending, chart, card] = ['[data-spending]', '[data-worth-chart]', '[data-report]'].map((selector) => home.one(selector));
  const turn = (within: Drawn, value: string): void => home.tell(home.one('.fr-graph__head', within).all('select')[0], 'onChange', { target: { value } });
  const shut = (name: string): void => { home.press('Close', home.panel(name)); assert.deepEqual(home.opened(), []); };
  home.size(480, 230);
  see('the four numbers', home.one('.fr-stats'));
  for (const pick of homeTop.TOP_KEYS) {
    turn(spending, pick);
    see(`spent, ${pick}`, spending);
    for (const name of spending.all('.fr-ring__parts').flatMap((list) => wordsIn(list, 'button'))) {
      home.press(name, home.one('.fr-ring__parts', spending));
      await home.answered();
      see(`spent, ${pick}: ${name}`, home.panel('spending'));
      for (const row of home.panel('spending').all('.fr-list__row').slice(0, 1)) { home.tell(row, 'onClick'); await home.answered(); see(`spent, ${pick}: ${name}, the first of it`, home.panel('spending')); }
      shut('spending');
    }
  }
  turn(spending, 'personal');
  for (const measure of worthChart.WORTH_KEYS) {
    turn(chart, measure);
    home.press('How this is worked out', chart);
    see(`the chart, ${measure}`, home.panel('worth-rule'));
    shut('worth-rule');
  }
  turn(chart, 'worth');
  for (const view of homeReport.REPORT_VIEW_KEYS) {
    home.turn('View', view);
    for (const book of BOOK_WORDS_SHOWN) {
      for (const statement of STATEMENTS_SHOWN) {
        home.press(book, home.one('.fr-switch'));
        home.press(statement, home.one('.fr-tabs'));
        for (const all of card.all('button').filter(({ words }) => words === 'Expand all')) home.tell(all, 'onClick');
        see(`${view}, ${book}: ${statement}`, card);
        if (view === 'months') continue;
        for (const name of card.all('.fr-ledger__line').filter((row) => row.all('button').length > 0).map(({ props }) => String(props['data-report-row']))) {
          home.press(name, home.one('table', card));
          await home.answered();
          see(`${book}: ${name}`, home.panel('line'));
          for (const box of home.panel('line').all('input')) { home.tell(box, 'onChange', { target: { value: '2043' } }); see(`${book}: ${name}, searched`, home.panel('line')); }
          shut('line');
        }
      }
    }
  }
  home.turn('View', 'summary');
  home.press('Personal', home.one('.fr-switch'));
  home.press('Income statement', home.one('.fr-tabs'));
  return seen;
}

test('E5 THE PAGE, HIDDEN — the eye pressed once, and in no word of the page and in nothing an element of it carries is there an amount, a share or a sign of one, nor anything drawn by one: the four numbers and why one was not read, every pick of what was spent and a pick that failed, every statement of every book as a whole and by month, one that failed, the entries of every line and of every part, what stopped those of one, and a search of them; every other word there as it was, the long dash too, and every panel opening on what it asked before; the browser keeping one word; one gray round for a ring; in the chart’s place the one button, over cash that no bank is linked to as well, and none over a chart that is read, that failed or that has no day; and all shown again from that button, every word as it was', async () => {
  const reads = readsOver(BAR);
  const held = topOver(reads, lost('made-up: the trades behind $510.00 would not come'));
  const failed = failedBy('made-up: $1,120.00 would not add up', 'nor would -$0.50');
  const top: HomeTopState = { ...held, cards: { ...held.cards, business: failed }, spending: { ...held.spending, business: failed } };
  const whole = reportOver(reads);
  const report: ReportBooks = { ...whole, books: whole.books.map((book) => (book.word === 'Personal' ? { ...book, statements: { ...book.statements, cash: failedBy('made-up: $12.00 is not -$3.50', 'twice') } } : book)) };
  const home = homeOn();
  home.show(top, stands(report));
  const eye = (): readonly unknown[] => { const { props, kids } = home.one('[data-home-amounts]'); return [props['data-home-amounts'], props['aria-label'], props.title, props.className, (kids[0] as Drawn).tag]; };
  const [spending, chart, card] = ['[data-spending]', '[data-worth-chart]', '[data-report]'].map((selector) => home.one(selector));
  /** What the ring's rounds wear, by each pick that has any. */
  const rounds = (): string[] => ['trading', 'travel', 'personal'].map((value) => { home.tell(spending.all('select')[0], 'onChange', { target: { value } }); return spending.all('circle').map(({ props }) => props.className).join(' '); });
  /** What stands in the chart's place: its button, whether it has a total, a window and a plot, and its words. */
  const inChart = (): unknown[] => [chart.all('.fr-graph__show').map(({ props, kids }) => [props.className, ...kids.map((kid) => (typeof kid === 'string' ? kid : kid.tag))]), ['[data-worth-total]', '[data-worth-window]', '.fr-plot'].map((drawn) => chart.all(drawn).length > 0), wordsIn(chart, '.fr-none')];
  const [NOT_DRAWN, DRAWN] = [[false, false, false], [true, true, true]];
  const SHOW = [['fr-btn fr-btn--line fr-graph__show', 'Eye', 'Show amounts']];
  const [SHOWN, HIDDEN] = [['shown', 'Hide amounts', 'Hide amounts', 'fr-btn fr-btn--glass fr-btn--square', 'Eye'], ['hidden', 'Show amounts', 'Show amounts', 'fr-btn fr-btn--glass fr-btn--square', 'EyeOff']];
  /** The entries of the groceries that a search finds. */
  const found = async (search: string): Promise<string[]> => {
    for (const all of card.all('button').filter(({ words }) => words === 'Expand all')) home.tell(all, 'onClick');
    home.press('Groceries', home.one('table', card));
    await home.answered();
    home.tell(home.one('input', home.panel('line')), 'onChange', { target: { value: search } });
    const { entries, said } = entriesIn(home.panel('line'));
    home.press('Close', home.panel('line'));
    home.press('Collapse all', card);
    return [...entries, ...said];
  };

  const shown = await everywhere(home);
  const asked = home.asked.splice(0);
  assert.deepEqual([eye(), rounds(), inChart()], [SHOWN, ['fr-part--first fr-part--second', 'fr-part--first fr-part--second', 'fr-part--first fr-part--second fr-part--third fr-part--fourth'], [[], DRAWN, []]]);
  assert.ok([...shown.values()].every(({ page, drawn }) => page.some((words) => AMOUNT_THERE.test(words)) && drawn.length > 0), 'this can see an amount, and what one draws');

  // ONE PRESS.
  home.press('Hide amounts');
  assert.deepEqual([eye(), home.browser.storage.get(AMOUNTS)], [HIDDEN, 'hidden']);
  const hidden = await everywhere(home);
  assert.deepEqual([[...hidden.keys()], home.asked.splice(0)], [[...shown.keys()], asked], 'every place opens as it did, by what it did');
  for (const [place, { page, drawn, words }] of hidden) {
    assert.deepEqual([page.filter((said) => AMOUNT_THERE.test(said)), drawn], [[], []], place);
    assert.deepEqual(words, shown.get(place)?.words.map(asHidden), place);
  }
  assert.deepEqual(['the four numbers', 'spent, personal: Other', 'spent, personal: Inns', 'Personal: Groceries'].map((place) => hidden.get(place)?.words), [
    ['Personal savings', '••••', '••••', ' ', 'saved', 'Business profit', '—', 'Not read. See the statements below.', 'Trading P&L', '••••', 'Win rate not read', 'Travel spend', '••••', '•••• / day'],
    ['Other', 'Ferries', '••••', 'Power', '••••'],
    ['Inns', DAYS, 'Budget', '••••', 'Actual', '••••', 'Variance', '••••', 'Account activity', 'made-up: •••• of inns would not come'],
    ['Groceries', DAYS, 'Budget', '••••', 'Actual', '••••', 'Variance', '••••', 'Account activity', 'Bread and milk', 'Apr 6, 2043', '••••', 'Fish market, •••• on the card', 'Feb 9, 2043', '••••'],
  ]);
  // The round, by the ring's own measures; the chart's place; and a search that cannot find by an amount what it does not show.
  assert.deepEqual([rounds(), inChart()], [['fr-ring__bare', 'fr-ring__bare', 'fr-ring__bare'], [SHOW, NOT_DRAWN, []]]);
  const { box, round, wide } = homeTop.RING;
  assert.deepEqual(home.one('.fr-ring__bare', spending).props, { className: 'fr-ring__bare', cx: box / 2, cy: box / 2, r: round, fill: 'none', strokeWidth: wide });
  assert.deepEqual([await found('fish'), await found('260')], [['Fish market, •••• on the card · Feb 9, 2043 · ••••'], ['No entries found.']]);

  // THE CHART'S PLACE, over other days: cash that no bank is linked to; still read, failed, and no books day.
  const over = (next: Partial<HomeTopState>): void => home.show({ ...top, ...next }, stands(report));
  const measured = (value: string): void => home.tell(chart.all('select')[0], 'onChange', { target: { value } });
  measured('cash');
  over({ chart: topOver(readsOver(BAR, [])).chart });
  const unlinked = inChart();
  measured('worth');
  const others = [READING, failedBy('made-up: $12,632.00 is not your worth'), stands(null)].map((state) => { over({ chart: state }); return inChart(); });
  assert.deepEqual([unlinked, others], [[SHOW, NOT_DRAWN, []], [[[], NOT_DRAWN, [LEDGER_LOADING_WORDS]], [[], NOT_DRAWN, ['made-up: •••• is not your worth']], [[], NOT_DRAWN, ['Nothing in these dates']]]]);

  // SHOWN AGAIN, from the chart's place: the whole page, and every word as it was.
  over({});
  home.press('Show amounts', chart);
  assert.deepEqual([eye(), home.browser.storage.get(AMOUNTS)], [SHOWN, 'shown']);
  assert.deepEqual(await everywhere(home), shown);
  assert.deepEqual(await found('260'), ['Fish market, $260.00 on the card · Feb 9, 2043 · $260.00']);
  measured('cash');
  over({ chart: topOver(readsOver(BAR, [])).chart });
  assert.deepEqual(inChart(), [[], NOT_DRAWN, ['No bank account is linked to your books']], 'and only then does it say so');
  // A ring of refunds alone has no arc either.
  const refund: Spending = { ...okOf(held.spending.travel), parts: [{ key: 'back', name: 'Given back', cents: -500, amount: '-$5.00', share: '—' }], total: '-$5.00' };
  over({ spending: { ...top.spending, travel: stands(refund) } });
  assert.equal(rounds()[1], 'fr-ring__bare');
});

// ── E6 · A PART OPENED ───────────────────────────────────────────────────────

test('E6 A PART OPENED — nothing asked until an account is opened; then its days, its three figures as its statement says them and its entries, the newest first, asked once by its own book and its own statement’s days, however often the page is drawn; the rest, a list with each account’s figure, for which nothing is asked, and one of it opened in the same panel; a company’s account and a trading one; shut by its button, by the browser and by a press on the ground round it, and by another pick; over other dates asked for those, and gone with an account they do not hold; and an account with nothing to ask for, said to have no entry', async () => {
  const reads = readsOver(BAR);
  const home = homeOn();
  home.show(topOver(reads), stands(reportOver(reads)));
  const spending = home.one('[data-spending]');
  const panel = (): Drawn => home.panel('spending');
  const open = (name: string): void => home.press(name, home.one('.fr-ring__parts', spending));
  const turn = (value: string): void => home.tell(spending.all('select')[0], 'onChange', { target: { value } });
  const askedNow = (): string[] => home.asked.splice(0);
  const over = `${BAR.from} ${TODAY}`;
  assert.deepEqual([home.opened(), askedNow(), panel().props.className], [[], [], 'fr-dialog fr-dialog--side']);
  assert.deepEqual(home.one('.fr-ring__parts', spending).all('button').map(({ words, props }) => [words, props['aria-haspopup']]), ['Rent', 'Inns', 'Groceries', 'Other'].map((name) => [name, 'dialog']));

  // AN ACCOUNT.
  open('Groceries');
  assert.deepEqual([home.opened(), entriesIn(panel()).said, askedNow()], [['spending'], [LEDGER_LOADING_WORDS], [`${MOSS.id} 6110 ${over}`]]);
  await home.answered();
  const groceries = {
    title: ['Groceries'], days: [DAYS], boxes: ['Budget $300.00', 'Actual $400.00', 'Variance -$100.00 fr-down'],
    entries: ['Bread and milk · Apr 6, 2043 · $140.00', 'Fish market, $260.00 on the card · Feb 9, 2043 · $260.00'], said: [],
  };
  assert.deepEqual([entriesIn(panel()), panel().props['aria-label']], [groceries, 'Groceries']);
  home.draw();
  await home.answered();
  assert.deepEqual([entriesIn(panel()), askedNow()], [groceries, []], 'asked once');
  home.press('Close', panel());
  assert.deepEqual([home.opened(), panel().kids], [[], []]);

  // THE REST: a list, and nothing asked — then one of it, in the same panel.
  open('Other');
  await home.answered();
  assert.deepEqual([home.opened(), wordsIn(panel(), 'h2'), panel().all('.fr-list__row').map(({ tag, kids }) => [tag, ...kids.map((kid) => (typeof kid === 'string' ? kid : kid.words))]), askedNow()], [['spending'], ['Other'], [['button', 'Ferries', '$125.00'], ['button', 'Power', '$90.00']], []]);
  home.tell(panel().all('.fr-list__row')[1], 'onClick');
  await home.answered();
  assert.deepEqual([home.opened(), entriesIn(panel()), askedNow()], [['spending'], { title: ['Power'], days: [DAYS], boxes: ['Budget —', 'Actual $90.00', 'Variance —'], entries: ['Power · Mar 5, 2043 · $90.00'], said: [] }, [`${MOSS.id} 6120 ${over}`]]);
  home.tell(panel(), 'onClose');
  assert.deepEqual([home.opened(), panel().props['aria-label']], [[], 'Other'], 'shut by the browser');

  // ANOTHER PICK'S: a company's account, asked of the company's book; then a trading one. Another pick shuts what was open.
  turn('business');
  open('Workshop');
  await home.answered();
  assert.deepEqual([entriesIn(panel()).entries, askedNow()], [['Workshop · Mar 10, 2043 · $700.00'], [`${KELP.id} 6010 ${over}`]]);
  turn('trading');
  assert.deepEqual([home.opened(), panel().kids, askedNow()], [[], [], []]);
  open('Commissions');
  await home.answered();
  assert.deepEqual([entriesIn(panel()).entries, askedNow()], [['Commission · Mar 12, 2043 · $3.00'], [`${TERN.id} 5200 ${over}`]]);
  home.tell(panel(), 'onClick');
  assert.deepEqual(home.opened(), [], 'a press on the ground');

  // OVER OTHER DATES, with a part open: asked for those; and gone with an account they do not hold.
  turn('personal');
  open('Groceries');
  await home.answered();
  askedNow();
  const month = readsOver(ONE_MONTH);
  home.show(topOver(month), stands(reportOver(month)));
  await home.answered();
  assert.deepEqual([entriesIn(panel()).days, entriesIn(panel()).entries, askedNow()], [[`Feb 1, 2043 – Feb 28, 2043 · ${FUNCTIONAL_CURRENCY}`], ['Fish market, $260.00 on the card · Feb 9, 2043 · $260.00'], [`${MOSS.id} 6110 ${ONE_MONTH.from} ${ONE_MONTH.to}`]]);
  const march = readsOver({ from: '2043-03-01', to: '2043-03-31' });
  home.show(topOver(march), stands(reportOver(march)));
  await home.answered();
  home.show(topOver(month), stands(reportOver(month)));
  assert.deepEqual([home.opened(), askedNow()], [[], []], 'and not open again when they hold it');

  // NOTHING TO ASK FOR.
  const held = topOver(reads);
  const spent = okOf(held.spending.personal);
  home.show({ ...held, spending: { ...held.spending, personal: stands({ ...spent, accounts: spent.accounts.map((account) => ({ ...account, span: null })) }) } }, stands(reportOver(reads)));
  open('Rent');
  await home.answered();
  assert.deepEqual([home.opened(), entriesIn(panel()), askedNow()], [['spending'], { title: ['Rent'], days: [], boxes: [], entries: [], said: ['No entries found.'] }, []]);
});

// ── E7 · THE EXPORT PANEL ────────────────────────────────────────────────────

test('E7 THE EXPORT PANEL — with no statements on the page, no panel, and a button of its own name that cannot be pressed; with them, what is taken, over which dates, which statement was not read, and that the file holds every amount; the file whole though the screen shows none, by its name and its type, its link let go and the panel shut; the printed pages drawn, the panel shut, and only then printed, once: each statement under its name and its dates, its groups open, as the card draws it, with no amount when the card has none; let go when it is done; by month on a wide page, as the view is kept and as another tab keeps it; dates inside one month as a whole; nothing taken before each of the nine has answered, nor before the page’s own read has, nor when that failed, and each said; and a panel left open shut when the statements stand again', async () => {
  const reads = readsOver(BAR);
  const top = topOver(reads);
  const whole = reportOver(reads);
  const but = (word: string, key: keyof ReportBookState['statements'], state: ReportBookState['statements']['income']): ReportBooks => ({ ...whole, books: whole.books.map((book) => (book.word === word ? { ...book, statements: { ...book.statements, [key]: state } } : book)) });
  const report = but('Business', 'balance', failedBy('made-up: a sheet of $5.00 would not come', 'ask again'));
  const home = homeOn();
  const { storage, saved, printed, notes } = home.browser;
  const card = (): Drawn => home.one('[data-report]');
  /** The band's eye, pressed by what it says it does; and the band's Export: its name apart from its word, which a phone does not draw. */
  const eye = (name: 'Hide amounts' | 'Show amounts'): void => { const button = home.one('[data-home-amounts]'); assert.equal(nameOf(button), name); home.tell(button, 'onClick'); };
  const band = (): unknown[] => { const { props, words } = home.one('[data-home-export]'); return [props['aria-label'], words, props.disabled, props['aria-haspopup']]; };
  /** What a button wears, and its picture. */
  const look = (button: Drawn): unknown[] => [button.props.className, ...button.kids.flatMap((kid) => (typeof kid === 'string' ? [] : [kid.tag]))];
  const panel = (): Drawn => home.panel('export');
  const said = (): unknown[] => panel().all('.fr-said').map(({ words, props }) => (props.role === undefined ? words : [props.role, props.className, words]));
  const ways = (): unknown[] => home.one('.fr-ways', panel()).all('button').map(({ words, props }) => [words, props.disabled]);
  const [BOTH, NEITHER] = [[['Download CSV', false], ['Print view', false]], [['Download CSV', true], ['Print view', true]]];
  const TAKES = 'Each book’s income statement, balance sheet and cash flow.';
  const FILE = 'The file will include all amounts, even when they’re hidden on screen.';
  const DATES = `Feb 1 – May 31, 2043 · ${FUNCTIONAL_CURRENCY}`;
  const NOT_READ = ['alert', 'fr-said fr-down', 'Business · Balance sheet was not read. The file says so in its place.'];

  // NO STATEMENTS; then the page's.
  home.show(null, null);
  assert.deepEqual([band(), home.page.all('dialog')], [['Export', 'Export', true, 'dialog'], []]);
  home.show(top, stands(report));
  assert.deepEqual([band(), home.opened()], [['Export', 'Export', false, 'dialog'], []]);
  home.press('Export');
  assert.deepEqual([home.opened(), wordsIn(panel(), 'h2'), said(), ways()], [['export'], ['Export report'], [TAKES, DATES, NOT_READ, FILE], BOTH]);
  assert.deepEqual([home.one('[data-home-export]'), ...home.one('.fr-ways', panel()).all('button')].map(look), [['fr-btn fr-btn--pale', 'Download', 'span'], ['fr-btn fr-btn--navy', 'Download'], ['fr-btn fr-btn--line', 'Printer']]);

  // THE FILE, whole though the screen shows no amount.
  eye('Hide amounts');
  assert.deepEqual(said(), [TAKES, DATES, NOT_READ, `${FILE} Print view keeps them hidden.`]);
  home.press('Download CSV', panel());
  const text = exportCsvOf(report.books as readonly TakenBook[], report.dates);
  assert.deepEqual([saved.splice(0), home.browser.made.length, home.browser.open(), home.opened()], [[{ name: 'financial-statements-2043-02-01-to-2043-05-31.csv', type: 'text/csv;charset=utf-8;', text }], 1, [], []]);
  const of = `${BAR.from},${BAR.to},${TODAY}`;
  for (const row of [
    `Personal,Income statement,Life · Homebase,Groceries,Account,${of},260.00,,140.00,,300.00,400.00,-100.00`,
    `Personal,Balance sheet,,Total assets,Total,${of},14590.00,13592.00,13702.00,,10000.00,13702.00,3702.00`,
    `Business,Balance sheet,,made-up: a sheet of $5.00 would not come ask again,Not read,${of},,,,,,,`,
    `Trading,Cash flow,,Closing cash,Result,${of},3510.00,3427.00,3427.00,,,3427.00,`,
  ]) assert.ok(text.split('\r\n').includes(row), row);

  // THE PRINTED PAGES. What stands on the page when it is told to print, and what the card draws of each statement with its groups open.
  const pages = (): { readonly as: unknown; readonly view: unknown; readonly pages: readonly (readonly [string, readonly string[], readonly string[], readonly string[]])[] }[] =>
    home.page.all('[data-report-print]').map((print) => ({ as: print.props.className, view: print.props['data-report-print'], pages: print.all('section').map((page) => [wordsIn(page, 'h2').join(), wordsIn(page, 'p'), page.all('thead').flatMap((head) => wordsIn(head, 'th')), rowsIn(page)]) }));
  notes.atPrint = () => ({ opened: home.opened(), inCard: card().all('[data-report-print]').length + card().all('dialog').filter(({ props }) => props['data-frame-dialog'] === 'export').length, pages: pages() });
  const print = (): void => { home.press('Export'); home.press('Print view', panel()); };
  const done = (): void => { home.browser.happens('afterprint'); home.draw(); assert.deepEqual([pages(), home.browser.hearers('afterprint')], [[], 0], 'let go'); };
  const onCard = (): string[][] => BOOK_WORDS_SHOWN.flatMap((book) => STATEMENTS_SHOWN.map((statement) => {
    home.press(book, home.one('.fr-switch'));
    home.press(statement, home.one('.fr-tabs'));
    for (const all of card().all('button').filter(({ words }) => words === 'Expand all')) home.tell(all, 'onClick');
    return rowsIn(card());
  }));
  const NAMES = BOOK_WORDS_SHOWN.flatMap((book) => STATEMENTS_SHOWN.map((statement) => `${book} · ${statement}`));
  const [NOTE, FAILED] = [`Positive variance is favorable. Totals are in ${FUNCTIONAL_CURRENCY}.`, NAMES.indexOf('Business · Balance sheet')];

  print();
  home.draw();
  const [hidden, ...again] = printed.splice(0) as { readonly opened: unknown[]; readonly inCard: number; readonly pages: ReturnType<typeof pages> }[];
  assert.deepEqual([hidden.opened, again, hidden.pages.length, hidden.pages[0].as, hidden.pages[0].view], [[], [], 1, 'fr-print', 'summary'], 'printed once, over pages that stood there, with no panel over them');
  assert.equal(hidden.inCard, 0, 'the card holds neither: on paper it is left out');
  assert.deepEqual(hidden.pages[0].pages.map(([name]) => name), NAMES);
  assert.deepEqual(hidden.pages[0].pages[0].slice(1), [
    [DATES, NOTE], ['Account', 'Budget', 'Actual', 'Variance'],
    [
      'open Income: ••••, ••••, ••••', 'Salary: ••••, ••••, ••••', 'Total income: ••••, ••••, ••••',
      'open Life · Homebase: ••••, ••••, ••••', 'Rent: ••••, ••••, ••••', 'Groceries: ••••, ••••, ••••', 'Power: —, ••••, —', 'Gym: ••••, ••••, ••••',
      'open Life · Travel: ••••, ••••, ••••', 'Ferries: —, ••••, —', 'Inns: ••••, ••••, ••••', 'Total expenses: ••••, ••••, ••••', 'Net savings: ••••, ••••, ••••',
    ],
  ]);
  assert.deepEqual(hidden.pages[0].pages[FAILED].slice(1), [[DATES, 'made-up: a sheet of •••• would not come', 'ask again'], [], []]);
  assert.deepEqual(pages(), hidden.pages, 'there until it is done');
  done();
  eye('Show amounts');
  print();
  const [drawn] = printed.splice(0) as (typeof hidden)[];
  done();
  const rows = onCard();
  assert.deepEqual(drawn.pages[0].pages.map(([, , , each]) => each), rows, 'each as the card draws it');
  assert.ok(rows[0].includes('Groceries: $300.00, $400.00, -$100.00') && rows[FAILED].length === 0);

  // BY MONTH, on a wide page: as the reader picked it, and the browser keeps it; then as another tab did.
  home.turn('View', 'months');
  assert.deepEqual([storage.get(VIEW), card().props['data-report-view']], ['months', 'months']);
  print();
  const [wide] = printed.splice(0) as (typeof hidden)[];
  done();
  assert.deepEqual([wide.pages[0].as, wide.pages[0].view, wide.pages[0].pages[0][2]], ['fr-print fr-print--wide', 'months', ['Account', 'Feb', 'Mar', 'Apr', 'May', 'Budget', 'Actual', 'Variance']]);
  assert.deepEqual(wide.pages[0].pages.map(([, , , each]) => each), onCard());
  assert.ok(wide.pages[0].pages[0][3].includes('Groceries: $260.00, —, $140.00, —, $300.00, $400.00, -$100.00'));
  home.elsewhere(VIEW, 'summary');
  assert.equal(card().props['data-report-view'], 'summary');
  home.elsewhere(VIEW, 'months');
  // DATES INSIDE ONE MONTH: as a whole, whatever view is kept.
  const month = readsOver(ONE_MONTH);
  home.show(topOver(month), stands(reportOver(month)));
  home.press('Export');
  assert.deepEqual(said(), [TAKES, `Feb 1 – Feb 28, 2043 · ${FUNCTIONAL_CURRENCY}`, FILE]);
  home.press('Print view', panel());
  const [short] = printed.splice(0) as (typeof hidden)[];
  done();
  assert.deepEqual([short.pages[0].as, short.pages[0].view, short.pages[0].pages[0][2], storage.get(VIEW)], ['fr-print', 'summary', ['Account', 'Budget', 'Actual', 'Variance'], 'months']);

  // WAITING: for any one of the nine; for one, though another was not read; then for the page's own read; then not read at all.
  home.press('Export');
  for (const { word, statements } of whole.books) {
    for (const key of Object.keys(statements) as (keyof typeof statements)[]) {
      home.show(top, stands(but(word, key, READING)));
      assert.deepEqual([said(), ways()], [[TAKES, DATES, LEDGER_LOADING_WORDS, FILE], NEITHER], `${word} ${key}`);
    }
  }
  home.tell(panel(), 'onClose');
  home.show(top, stands({ ...report, books: report.books.map((book) => (book.word === 'Trading' ? { ...book, statements: { ...book.statements, cash: READING } } : book)) }));
  home.press('Export');
  assert.deepEqual([said(), ways()], [[TAKES, DATES, LEDGER_LOADING_WORDS, NOT_READ, FILE], NEITHER]);
  home.show(top, READING);
  assert.deepEqual([said(), ways()], [[TAKES, LEDGER_LOADING_WORDS, FILE], NEITHER]);
  home.show(top, failedBy('made-up: $9.00 was not read', 'nor the rest'));
  const why = (words: string): string[] => ['alert', 'fr-said fr-down', words];
  assert.deepEqual([said(), ways()], [[TAKES, why('made-up: $9.00 was not read'), why('nor the rest'), FILE], NEITHER]);
  eye('Hide amounts');
  assert.deepEqual([said()[1], wordsIn(card(), '.fr-none')], [why('made-up: •••• was not read'), ['made-up: •••• was not read', 'nor the rest']], 'in the panel, and on the card');
  eye('Show amounts');
  home.show(top, stands(whole));
  assert.deepEqual([home.opened(), said(), ways()], [['export'], [TAKES, DATES, FILE], BOTH], 'and then both');
  // LEFT OPEN when the statements go: shut when they stand again.
  home.show(null, null);
  assert.deepEqual(band(), ['Export', 'Export', true, 'dialog']);
  home.show(top, stands(whole));
  assert.deepEqual([band(), home.opened(), [saved, printed]], [['Export', 'Export', false, 'dialog'], [], [[], []]]);
  home.press('Export');
  home.tell(panel(), 'onClose');
  assert.deepEqual([home.opened(), [...storage.keys()].sort()], [[], [AMOUNTS, VIEW]], 'two words kept, and nothing of the panel');
});

// ── E8 · THE PAGE'S STATE AND THE SHEET ──────────────────────────────────────

test('E8 THE PAGE’S STATE AND THE SHEET — the dates handed to the card: the two that were picked and not the books’ own, the day the books were read through, and every month they touch, those wholly ahead too, and none for dates inside one; on the screen no printed page is drawn, and on paper nothing beside them while a page holds them, each statement on a page of its own; the sheet’s one named page a wide one, worn by the months’ alone; in the page’s own files no color and no size typed, and every class new to them a rule of the sheet; and one file of them that asks the browser what it keeps', () => {
  assert.deepEqual([BAR, { from: '2043-02-20', to: '2043-03-09' }, ONE_MONTH, { from: '2043-04-02', to: '2043-04-30' }, AHEAD].map((bar) => reportOver(readsOver(bar)).dates), [
    { from: '2043-02-01', to: '2043-05-31', through: TODAY, months: ['2043-02', '2043-03', '2043-04', '2043-05'] },
    { from: '2043-02-20', to: '2043-03-09', through: '2043-03-09', months: ['2043-02', '2043-03'] },
    { from: '2043-02-01', to: '2043-02-28', through: '2043-02-28', months: [] },
    { from: '2043-04-02', to: '2043-04-30', through: TODAY, months: [] },
    { from: '2043-07-01', to: '2043-08-31', through: TODAY, months: ['2043-07', '2043-08'] },
  ]);

  // THE SHEET: what one selector says, on paper or off it.
  const sheet = postcss.parse(code(FRAME));
  const saysOf = (paper: boolean, selector: string): Record<string, string> => {
    const said: Record<string, string> = {};
    sheet.walkRules((rule) => {
      const on = rule.parent?.type === 'atrule' ? (rule.parent as AtRule).params : null;
      if (rule.selector === selector && on === (paper ? 'print' : null)) rule.walkDecls(({ prop, value }) => { said[prop] = value; });
    });
    return said;
  };
  assert.deepEqual([saysOf(false, '.fr-print'), saysOf(true, '.fr-print').display], [{ display: 'none' }, 'block'], 'drawn on paper alone');
  assert.deepEqual(saysOf(true, '.fr:has(.fr-print) :not(:has(.fr-print), .fr-print, .fr-print *)'), { display: 'none' }, 'and nothing beside them, while a page holds them');
  assert.deepEqual([saysOf(true, '.fr-print section + section'), saysOf(true, '.fr-print--wide')], [{ 'break-before': 'page' }, { page: 'fr-wide' }]);
  const named: string[][] = [];
  sheet.walkAtRules('page', ({ params, nodes }) => { named.push([params, ...(nodes === undefined ? [] : nodes.map(String))]); });
  assert.deepEqual(named, [['fr-wide', 'size: landscape']]);

  // THE FILES.
  const files = [PICKS, BAND, BANNER, TOP, CHART, REPORT, HOST];
  for (const file of files.filter((one) => one !== HOST)) assert.doesNotMatch(code(file), /#[0-9a-f]{3,8}\b|rgba?\(|hsl|\d(?:px|rem|em)\b|text-\[|(?:text|bg|border)-(?:brand|green|red|white|black)/i, file);
  for (const worn of ['fr-btn--glass', 'fr-btn--square', 'fr-btn--pale', 'fr-btn--navy', 'fr-btn--line', 'fr-ring__bare', 'fr-graph__show', 'fr-list__row', 'fr-entry__more', 'fr-ways', 'fr-print', 'fr-print--wide']) {
    assert.ok([BAND, TOP, CHART, REPORT].some((file) => new RegExp(`['" ]${worn}['" ]`).test(code(file))), `${worn} is worn`);
    let ruled = false;
    sheet.walkRules(({ selector }) => { ruled = ruled || new RegExp(`\\.${worn}(?![\\w-])`).test(selector); });
    assert.ok(ruled, `${worn} has a rule`);
  }
  assert.match(code(REPORT), /className="fr-btn fr-btn--line fr-entry__more" onClick=\{[^}]*\}>\{SHOW_MORE_WORDS\}/, 'the rest of a line’s entries');
  assert.deepEqual(files.filter((file) => /localStorage|sessionStorage|document\.cookie|indexedDB/.test(code(file))), [PICKS]);
  const names = [...code(PICKS).matchAll(/pickOf\('([^']+)'/g)].map(([, name]) => name);
  assert.deepEqual(names, [AMOUNTS, VIEW]);
});
