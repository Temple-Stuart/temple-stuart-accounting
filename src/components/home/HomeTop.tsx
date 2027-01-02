'use client';

/**
 * HomeTop — THE TOP OF THE DASHBOARD (DASH-06, 2026-12-31): over the statements of /home, four numbers for its dates, then the
 * chart of net worth day by day (WorthChart.tsx) beside the ring of what was spent. HomeStatements.tsx mounts it and hands it the
 * statements it has worked, its dates, today, and the two of its own reads this needs. Every figure and word is a leaf's —
 * src/lib/home/homeTop.ts, src/lib/home/worthChart.ts.
 *
 * WHAT WAITS FOR WHAT (homeTopStateOf, pure). Each number, and each pick of the ring, waits for the income statements it is a row
 * of and for nothing else: Business for every company's, the others for yours — and Travel spend for the Time tab too, whose days
 * it is said over. The chart waits for the balance sheets and for what they moved by, day by day, and for no statement. So one
 * that is still being read, or could not be, leaves the others standing. Dates that hold no books day have no chart, and nothing
 * here waits for them: the statements read nothing over no day, and so do the numbers.
 *
 * ITS OWN TWO READS, each held with what it was asked and handed back only under it, as HomeStatements.tsx holds its own: new
 * dates are never handed an old answer.
 *   · THE MOVES (balanceSheetReads.ts readBalanceMoves), over the very span the statements are read over (statementsSpanOf).
 *   · THE TRADES (statementReads.ts readStatementEntries): the entries behind each line of your income statement that holds closed
 *     trades (tradesAskedOf) — known once that statement is worked out, one question a line of the books, and one that fails is
 *     the read's own failure: a win rate over some of the trades would be a wrong one.
 * With no books day neither is asked; with no such line the entries are not.
 *
 * WHAT CANNOT BE SAID IS NOT DRAWN AS A NUMBER: one still being read, and one that was not read, is the long dash, with words
 * under it — never nothing in cents. A leaf's refusal (HomeTopError, WorthChartError) is said in words where it stops; any other
 * error is the code's own, and is thrown. The look is the frame's stylesheet (src/components/shell/frame.css): no color and no
 * size is typed here.
 *
 * DASH-08 (2027-01-01): A PART OF THE RING OPENS. Its name is a button, as wide as its row, and a panel beside the page says what the part is made of: an account,
 * by the very panel a statement's line opens (HomeReport.tsx LinePanel), with its days, its plan, its actual and its entries; or the accounts
 * that were added up as one, each of which opens in its turn. Nothing is asked before an account is opened.
 * DASH-08 (2027-01-01): WITH ITS AMOUNTS HIDDEN (homePicks.ts useAmounts) the top is drawn from the same state with none in it (hiddenTopOf). With no arc to draw, the
 * ring is one quiet round; its names, its pick and its panels stay.
 *
 * DASH-09 (2027-01-02): A TOP FOR EACH PAGE. The Dashboard has four pages under it (src/lib/home/dashboardPages.ts), and this is told which it is on.
 *   · THE DASHBOARD'S is what it was, and three of its numbers open now: the three that are a book's own each open that book's
 *     page, the dates going along (HomePageLink.tsx). The fourth, of travel, is no link: there is no page for it.
 *   · A BOOK'S PAGE has a top of its own (bookTopStateOf, BookTopView): four numbers of that book alone (src/lib/home/bookTop.ts), its chart
 *     (worthChart.ts bookDaysOf), and the ring of that book alone, with no pick. Each number is a row of the statement under it, or the day the
 *     chart ends on, so a press on it asks the card of statements for what it stands on (homePicks.ts useReportAsked). One that stands on
 *     nothing is pressed by nothing.
 *   · THE STATEMENTS' PAGE has no top.
 * Both tops are worked from the same things (workingsOf), so a figure of the one is the other's, and the two reads this makes are made before
 * anything is drawn or not: they are asked once, whichever page a reader opens first, and held while they walk among them. A book that is not
 * there is said in words where its figures would stand, and so are dates that hold no books day.
 *
 * DASH-10 (2027-01-02): A TOP FOR YOUR TRAVEL. The Dashboard has a fifth page under it, and the fourth of the Dashboard's numbers opens it as the
 * other three open their books': there is a page for it now, which the lines of DASH-09 above say there is not.
 *   · THE TRAVEL PAGE has a top of its own (travelTopStateOf, TravelTopView): four numbers (src/lib/home/travelTop.ts), worked from what the
 *     Dashboard's own number of travel is worked from, and under them the ring of travel alone, with no pick, over the whole width. It has no
 *     chart. None of its numbers opens anything: the page holds no statement for one to be a row of.
 *   · WHAT WAITS FOR WHAT: what was spent and what is left of its plan wait for your income statement alone; what a day cost and how many
 *     days there were wait for the Time tab too, whose days they are said over.
 */
import { useEffect, useState, type ReactNode } from 'react';
import {
  Banknote, BriefcaseBusiness, CalendarDays, ChartCandlestick, ChartColumnBig, ChartLine, ChevronDown, ChevronRight, PiggyBank, Plane, ReceiptText, Scale, UserRound, Wallet, type LucideIcon,
} from 'lucide-react';
import type { CardState } from '@/components/home/HomeStatementCard';
import type { HomeStatementsState } from '@/components/home/HomeStatements';
import HomePageLink from '@/components/home/HomePageLink';
import { LinePanel } from '@/components/home/HomeReport';
import WorthChart from '@/components/home/WorthChart';
import { readBalanceMoves } from '@/components/home/balanceSheetReads';
import { useAmounts, useReportAsked } from '@/components/home/homePicks';
import { readStatementEntries } from '@/components/home/statementReads';
import FrameDialog from '@/components/shell/FrameDialog';
import type { Read } from '@/components/workbench/operations/week/weekReads';
import type { IsoDay } from '@/lib/budget/report';
import { balanceSheetDaysOf, type BalanceSheetDays, type BalanceSheetRead } from '@/lib/home/balanceSheetCard';
import { BOOK_NUMBERS, OPEN_CARD, cashCardOf, equityCardOf, sideCardOf, type BookKeyOf, type BookNumber, type BookNumberKey, type ChartDays } from '@/lib/home/bookTop';
import { NOTHING_IN_DATES_WORDS, type CompareRead } from '@/lib/home/compareCards';
import { TRAVEL_PAGE, type HomeBook, type HomePage } from '@/lib/home/dashboardPages';
import { hiddenCardOf, hiddenSpendingOf, hiddenStateOf } from '@/lib/home/hiddenAmounts';
import { homePickSpanOf, type HomeSpan } from '@/lib/home/homeDates';
import {
  HomeReportError, INCOME_PLACES, NO_BUSINESS_BOOK_WORDS, NO_ENTRIES_WORDS, NO_TRADING_BOOK_WORDS, accountLineOf, companyIncomeOf, yourIncomesOf, type Report,
} from '@/lib/home/homeReport';
import { statementsSpanOf, type BooksSpan, type ProfitAndLoss, type StatementEntriesRead } from '@/lib/home/homeStatements';
import {
  HomeTopError, NUMBER_NOT_READ_WORDS, OTHER_PART_WORDS, READING_BOOKS_WORDS, RING, RING_ROUND, TOP_CARDS, TOP_KEYS, TOP_LINE, TOP_NAME,
  businessCardOf, closedTradesOf, personalCardOf, realizedCardOf, ringArcsOf, spendingOf, spendingTitleOf, spentBehind, topLineOf, tradeLinesOf, tradingCardOf, travelCardOf,
  travelDaysOf, travelTotalsOf,
  type ClosedTrades, type Spending, type SpentAccount, type TopCard, type TopKey, type TradeLine,
} from '@/lib/home/homeTop';
import { TOTAL_WORD, statementFailedWords } from '@/lib/home/statementCard';
import { TRAVEL_NUMBERS, TRAVEL_NUMBER_KEYS, travelDaysCountOf, travelNumbersOf, type TravelNumberKey } from '@/lib/home/travelTop';
import { WorthChartError, bookDaysOf, worthDaysOf, type BalanceMovesRead, type WorthDay } from '@/lib/home/worthChart';
import { LEDGER_LOADING_WORDS } from '@/lib/operations/ledger';
import { BLANK } from '@/lib/table/words';

/** The page's statements, as this is handed them: still being read, or its sections. */
export type StatementsOfTop = Extract<HomeStatementsState, { readonly kind: 'reading' | 'ok' }>;

/** What the entries' read came to: for each line it was asked for, in order, one answer for each of its books lines. */
export type TradeEntries = readonly (readonly StatementEntriesRead[])[];

/** What the top draws: the four numbers, the ring's four picks, the chart — null for dates that hold no books day — and whether those dates are this year. */
export interface HomeTopState {
  readonly cards: Readonly<Record<TopKey, CardState<TopCard>>>;
  readonly spending: Readonly<Record<TopKey, CardState<Spending>>>;
  readonly chart: CardState<readonly WorthDay[] | null>;
  readonly thisYear: boolean;
}

/** DASH-09 (2027-01-02): what a top is worked from — what the page has worked and read. `entries` is the trades' read and `moves` the days', each null until it has answered. */
export interface TopInput {
  readonly statements: StatementsOfTop;
  readonly span: HomeSpan;
  readonly today: IsoDay;
  readonly time: Read<CompareRead> | null;
  readonly sheets: Read<BalanceSheetRead> | null;
  readonly moves: Read<BalanceMovesRead> | null;
  readonly entries: Read<TradeEntries> | null;
}

/** DASH-09 (2027-01-02): one number of a book's page, by its key: the number it is (bookTop.ts BOOK_NUMBERS), and its card. */
export interface BookCard {
  readonly number: BookNumber;
  readonly state: CardState<TopCard>;
}

/**
 * DASH-09 (2027-01-02): what the top of a book's page draws: its numbers' cards by their keys, in the numbers' order; that book's pick of what was
 * spent; its chart — null for dates that hold no books day, and with no book of its kind; the words said in place of what is not there; and
 * whether the dates are this year.
 */
export interface BookTopState {
  readonly cards: readonly BookCard[];
  readonly spending: CardState<Spending>;
  readonly chart: CardState<readonly WorthDay[] | null>;
  readonly none: string;
  readonly thisYear: boolean;
}

/** DASH-10 (2027-01-02): what the top of the travel page draws: its four numbers by their keys, what was spent on travel, and whether the dates are this year. */
export interface TravelTopState {
  readonly cards: Readonly<Record<TravelNumberKey, CardState<TopCard>>>;
  readonly spending: CardState<Spending>;
  readonly thisYear: boolean;
}

// ── THE STATE ───────────────────────────────────────────────────────────────

/** A leaf's work, or its refusal said in words — any other error is the code's own, and is thrown. DASH-09 (2027-01-02): a statement's refusal with them (HomeReportError): a book's page reads its numbers of the statements as they are drawn. */
function refusedOf<T>(work: () => T): Read<T> {
  try {
    return { ok: true, value: work() };
  } catch (error) {
    if (error instanceof HomeTopError || error instanceof WorthChartError || error instanceof HomeReportError) return { ok: false, words: statementFailedWords(error.message) };
    throw error;
  }
}

const cardOf = <T,>(read: Read<T>): CardState<T> => (read.ok ? { kind: 'ok', value: read.value } : { kind: 'failed', words: [read.words] });

/** Something worked from another card's value: it reads while that reads, and fails in that one's words. */
const over = <A, B>(state: CardState<A>, work: (value: A) => B): CardState<B> => (state.kind === 'ok' ? cardOf(refusedOf(() => work(state.value))) : state);

/** Your income statement, among the page's. */
function yoursOf(statements: StatementsOfTop): CardState<ProfitAndLoss> {
  if (statements.kind === 'reading') return { kind: 'reading' };
  const yours = statements.sections.find((section) => section.kind === 'personal');
  return yours === undefined ? { kind: 'failed', words: [statementFailedWords('the page holds no income statement of yours')] } : yours.pnl;
}

/** Every company's income statement, together: read when each one is, failed when one is not. */
function companiesOf(statements: StatementsOfTop): CardState<readonly ProfitAndLoss[]> {
  if (statements.kind === 'reading') return { kind: 'reading' };
  const states = statements.sections.filter((section) => section.kind === 'llc').map((section) => section.pnl);
  if (states.some((state) => state.kind === 'reading')) return { kind: 'reading' };
  const words = states.flatMap((state) => (state.kind === 'failed' ? state.words : []));
  return words.length > 0 ? { kind: 'failed', words } : { kind: 'ok', value: states.flatMap((state) => (state.kind === 'ok' ? [state.value] : [])) };
}

/** What the trades' entries are asked by: the lines that hold them, and the span they were read over — null until your income statement is worked out, and when it holds no such line. */
export function tradesAskedOf(statements: StatementsOfTop): { readonly lines: readonly TradeLine[]; readonly span: BooksSpan } | null {
  const yours = yoursOf(statements);
  if (yours.kind !== 'ok' || yours.value.span === null) return null;
  // A line whose code no rule reads is refused here and again by the number, which says it.
  const lines = refusedOf(() => tradeLinesOf(yours.value));
  return lines.ok && lines.value.length > 0 ? { lines: lines.value, span: yours.value.span } : null;
}

/**
 * WHAT BOTH TOPS ARE WORKED FROM (DASH-09, 2027-01-02): the days and the span of the books, your income statement and every company's, the
 * closed trades, what is left of each book, what was spent of a pick, and a chart's days by whoever works them. The Dashboard's top was
 * worked from these very lines, in its own function, until then.
 */
function workingsOf({ statements, span, today, sheets, moves, entries }: TopInput) {
  const days = balanceSheetDaysOf(span, today);
  const books = statementsSpanOf(span, days);
  const yours = yoursOf(statements);
  const companies = companiesOf(statements);

  /** The closed trades behind your Trading lines: none with no line of them; null while their entries are read; the words of a read that failed, or of entries that do not add to their line. */
  const tradesOf = (statement: ProfitAndLoss): ClosedTrades | string | null => {
    const lines = tradeLinesOf(statement);
    if (lines.length === 0) return closedTradesOf([], []);
    if (entries === null) return null;
    if (!entries.ok) return entries.words;
    const { value } = entries;
    const closed = refusedOf(() => closedTradesOf(lines, value));
    return closed.ok ? closed.value : closed.words;
  };
  /** A chart: the balance sheets and their moves, and no statement — its days worked by whoever is handed them. */
  const chartOver = (daysOf: (moved: BalanceMovesRead, held: BalanceSheetRead, over: BalanceSheetDays) => readonly WorthDay[] | null): CardState<readonly WorthDay[] | null> => {
    if (books === null) return { kind: 'ok', value: null };
    if (sheets === null || moves === null) return { kind: 'reading' };
    if (!sheets.ok || !moves.ok) return { kind: 'failed', words: [...(sheets.ok ? [] : [sheets.words]), ...(moves.ok ? [] : [moves.words])] };
    const [held, moved] = [sheets.value, moves.value];
    return cardOf(refusedOf(() => daysOf(moved, held, days)));
  };
  /** What is left of each book: the Dashboard's number of it, and the third or the last of its own page. */
  const left: Readonly<Record<HomeBook, () => CardState<TopCard>>> = {
    personal: () => over(yours, personalCardOf),
    business: () => over(companies, businessCardOf),
    trading: () => over(yours, (statement) => tradingCardOf(statement, tradesOf(statement))),
  };
  /** What was spent of a pick: every company's for Business, and yours for the others. */
  const spentOf = (pick: TopKey): CardState<Spending> => (pick === 'business' ? over(companies, (all) => spendingOf('business', null, all)) : over(yours, (statement) => spendingOf(pick, statement, [])));

  const year = homePickSpanOf('this-year', today);
  return { books, yours, companies, tradesOf, chartOver, left, spentOf, thisYear: span.from === year.from && span.to === year.to };
}

/** THE TOP'S STATE, from what the page has worked and read. DASH-09 (2027-01-02): worked from what both tops are (workingsOf); no figure of it changed. */
export function homeTopStateOf(input: TopInput): HomeTopState {
  const { books, yours, chartOver, left, spentOf, thisYear } = workingsOf(input);
  const { time } = input;

  /** Travel spend: yours, over the days the Time tab puts you on the road. */
  const travelOf = (): CardState<TopCard> => {
    if (yours.kind !== 'ok') return yours;
    if (time === null) return { kind: 'reading' };
    if (!time.ok) return { kind: 'failed', words: [time.words] };
    const { sheet } = time.value;
    return over(yours, (statement) => travelCardOf(statement, books === null ? 0 : travelDaysOf(sheet, books.from, books.through).length));
  };

  return {
    cards: { personal: left.personal(), business: left.business(), trading: left.trading(), travel: travelOf() },
    spending: { personal: spentOf('personal'), business: spentOf('business'), trading: spentOf('trading'), travel: spentOf('travel') },
    chart: chartOver(worthDaysOf),
    thisYear,
  };
}

/** DASH-09 (2027-01-02): the words for a page with no book of its kind. Your own page has none: it stands whatever books you keep, and its chart counts them all. */
const NO_BOOK_WORDS: Readonly<Record<Exclude<HomeBook, 'personal'>, string>> = { business: NO_BUSINESS_BOOK_WORDS, trading: NO_TRADING_BOOK_WORDS };

/**
 * THE STATE OF A BOOK'S TOP (DASH-09, 2027-01-02), from what the page has worked and read. Its numbers are bookTop.ts's (BOOK_NUMBERS), and each
 * waits for what it is read of and for nothing else: what came in and what went out for the income statements they are the totals of — yours,
 * cut to the Personal half, or every company's; what is left and what was realized for what the Dashboard's own numbers wait for; cash and
 * equity for the page's chart, whose last day they are. `none` is said in place of what is not there: that nothing is in the dates, when they
 * hold no books day, and otherwise that there is no book of the page's kind.
 */
export function bookTopStateOf(book: HomeBook, input: TopInput): BookTopState {
  const { books, yours, companies, tradesOf, chartOver, left, spentOf, thisYear } = workingsOf(input);
  const none = books === null || book === 'personal' ? NOTHING_IN_DATES_WORDS : NO_BOOK_WORDS[book];
  const chart = chartOver((moved, held, days) => bookDaysOf(book, moved, held, days));
  /** A number of the chart's last day — with no days, the long dash and why. */
  const closing = (cardOver: (days: ChartDays) => TopCard): CardState<TopCard> => over(chart, (days) => cardOver(days === null ? none : days));

  /** The numbers of a book that earns and spends: its two sides are the totals of its own income statements. */
  const earning = (incomes: CardState<readonly Report[]>) => (key: BookKeyOf<'personal' | 'business'>): CardState<TopCard> => {
    switch (key) {
      case 'in':
      case 'out':
        return over(incomes, (reports) => sideCardOf(key, reports, none));
      case 'left':
        return left[book]();
      case 'cash':
        return closing(cashCardOf);
    }
  };
  /** The numbers of your trading. What was realized does not wait for the trades: they are the words under it. */
  const trading = (key: BookKeyOf<'trading'>): CardState<TopCard> => {
    switch (key) {
      case 'equity':
        return closing(equityCardOf);
      case 'realized':
        return over(yours, (statement) => realizedCardOf(statement, tradesOf(statement)));
      case 'open':
        return { kind: 'ok', value: OPEN_CARD };
      case 'left':
        return left[book]();
    }
  };
  const cardsOf = (): readonly BookCard[] => {
    switch (book) {
      case 'personal': {
        const card = earning(over(yours, (statement) => [yourIncomesOf(statement).personal]));
        return BOOK_NUMBERS.personal.map((number) => ({ number, state: card(number.key) }));
      }
      case 'business': {
        const card = earning(over(companies, (all) => all.map(companyIncomeOf)));
        return BOOK_NUMBERS.business.map((number) => ({ number, state: card(number.key) }));
      }
      case 'trading':
        return BOOK_NUMBERS.trading.map((number) => ({ number, state: trading(number.key) }));
    }
  };

  return { cards: cardsOf(), spending: spentOf(book), chart, none, thisYear };
}

/** THE SAME TOP WITH NO AMOUNT IN IT (DASH-08, 2027-01-01): its four numbers, its four picks of what was spent, and the words of a chart that failed. The chart's days are as they are: its card draws none of them while the amounts are hidden. */
export const hiddenTopOf = ({ cards, spending, chart, thisYear }: HomeTopState): HomeTopState => ({
  cards: {
    personal: hiddenStateOf(cards.personal, hiddenCardOf), business: hiddenStateOf(cards.business, hiddenCardOf),
    trading: hiddenStateOf(cards.trading, hiddenCardOf), travel: hiddenStateOf(cards.travel, hiddenCardOf),
  },
  spending: {
    personal: hiddenStateOf(spending.personal, hiddenSpendingOf), business: hiddenStateOf(spending.business, hiddenSpendingOf),
    trading: hiddenStateOf(spending.trading, hiddenSpendingOf), travel: hiddenStateOf(spending.travel, hiddenSpendingOf),
  },
  chart: hiddenStateOf(chart, (days) => days),
  thisYear,
});

/** THE SAME TOP OF A BOOK'S PAGE WITH NO AMOUNT IN IT (DASH-09, 2027-01-02), as hiddenTopOf: its numbers, what was spent of it, and the words of a chart that failed. */
export const hiddenBookTopOf = ({ cards, spending, chart, none, thisYear }: BookTopState): BookTopState => ({
  cards: cards.map(({ number, state }) => ({ number, state: hiddenStateOf(state, hiddenCardOf) })),
  spending: hiddenStateOf(spending, hiddenSpendingOf),
  chart: hiddenStateOf(chart, (days) => days),
  none,
  thisYear,
});

/**
 * THE STATE OF THE TRAVEL PAGE'S TOP (DASH-10, 2027-01-02), from what the page has worked and read. Its numbers are travelTop.ts's, over the
 * totals of your travel (homeTop.ts travelTotalsOf), and each waits for what it is read of and for nothing else: what was spent and what is
 * left of its plan for your income statement alone; what a day cost and how many days there were for the Time tab too — read while it is
 * read, and failed in its words. What was spent is the Dashboard's own pick of travel.
 */
export function travelTopStateOf(input: TopInput): TravelTopState {
  const { books, yours, spentOf, thisYear } = workingsOf(input);
  const { time } = input;
  const totals = over(yours, travelTotalsOf);
  /** The two numbers that read no day: the statement's alone. */
  const alone = over(totals, (held) => travelNumbersOf(held, null));
  /** The two that are said over the Time tab's days. */
  const byDays = (): typeof alone => {
    if (totals.kind !== 'ok') return totals;
    if (time === null) return { kind: 'reading' };
    if (!time.ok) return { kind: 'failed', words: [time.words] };
    const { sheet } = time.value;
    return over(totals, (held) => travelNumbersOf(held, travelDaysCountOf(sheet, books)));
  };
  const counted = byDays();
  return {
    cards: { spent: over(alone, (numbers) => numbers.spent), daily: over(counted, (numbers) => numbers.daily), days: over(counted, (numbers) => numbers.days), left: over(alone, (numbers) => numbers.left) },
    spending: spentOf('travel'),
    thisYear,
  };
}

/** THE SAME TOP OF THE TRAVEL PAGE WITH NO AMOUNT IN IT (DASH-10, 2027-01-02), as hiddenBookTopOf: its numbers, and what was spent. How many days is no amount, and is as it was. */
export const hiddenTravelTopOf = ({ cards, spending, thisYear }: TravelTopState): TravelTopState => ({
  cards: {
    spent: hiddenStateOf(cards.spent, hiddenCardOf), daily: hiddenStateOf(cards.daily, hiddenCardOf),
    days: hiddenStateOf(cards.days, hiddenCardOf), left: hiddenStateOf(cards.left, hiddenCardOf),
  },
  spending: hiddenStateOf(spending, hiddenSpendingOf),
  thisYear,
});

// ── THE FOUR NUMBERS ────────────────────────────────────────────────────────

const PICTURES: Readonly<Record<TopKey, LucideIcon>> = { personal: UserRound, business: BriefcaseBusiness, trading: ChartCandlestick, travel: Plane };
/** DASH-09 (2027-01-02): the picture of each number of a book's page — and, of what is left, each book's own. */
const NUMBER_PICTURES: Readonly<Record<Exclude<BookNumberKey, 'left'>, LucideIcon>> = { in: Banknote, out: ReceiptText, cash: Wallet, equity: Wallet, realized: Scale, open: ChartLine };
const LEFT_PICTURES: Readonly<Record<HomeBook, LucideIcon>> = { personal: PiggyBank, business: ChartColumnBig, trading: ChartCandlestick };
const numberPictureOf = (book: HomeBook, key: BookNumberKey): LucideIcon => (key === 'left' ? LEFT_PICTURES[book] : NUMBER_PICTURES[key]);
/** DASH-10 (2027-01-02): the picture of each number of the travel page. */
const TRAVEL_PICTURES: Readonly<Record<TravelNumberKey, LucideIcon>> = { spent: Plane, daily: Wallet, days: CalendarDays, left: Scale };

/** What a card draws: its number; or, still being read or not read, the long dash and the words for that. */
function drawnOf(state: CardState<TopCard>): TopCard {
  switch (state.kind) {
    case 'reading':
      return { value: BLANK, under: { figure: null, lean: null, words: READING_BOOKS_WORDS }, line: [] };
    case 'failed':
      return { value: BLANK, under: { figure: null, lean: null, words: NUMBER_NOT_READ_WORDS, why: state.words.join(' ') }, line: [] };
    case 'ok':
      return state.value;
  }
}

const LEANS = { up: 'fr-up', down: 'fr-down' } as const;

/** A number's running total, drawn small beside it — nothing for one of no month. DASH-09 (2027-01-02): named by any number's key, a book's page's too. */
function TopLine({ name, line }: { readonly name: string; readonly line: readonly number[] }) {
  const drawn = topLineOf(line);
  if (drawn === null) return null;
  const shade = `top-line-${name}`;
  return (
    <svg className="fr-stat__line" viewBox={`0 0 ${TOP_LINE.width} ${TOP_LINE.height}`} preserveAspectRatio="none" aria-hidden="true" data-top-line>
      <defs>
        <linearGradient id={shade} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity={TOP_LINE.fadesFrom} />
          <stop offset="1" stopColor="currentColor" stopOpacity={TOP_LINE.fadesTo} />
        </linearGradient>
      </defs>
      <path d={drawn.area} fill={`url(#${shade})`} />
      <path d={drawn.line} fill="none" stroke="currentColor" strokeWidth={TOP_LINE.stroke} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

interface StatProps {
  /** The number's key: what its card is marked by. */
  readonly name: string;
  readonly title: string;
  /** How it is worked: the card's own title. */
  readonly rule: string;
  readonly Picture: LucideIcon;
  readonly state: CardState<TopCard>;
  /** What a press on the card opens, as what its name stands in — not told: it opens nothing. */
  readonly opens?: (name: ReactNode) => ReactNode;
}

/**
 * One number's card. DASH-09 (2027-01-02): it is handed its title, its rule and its picture, since a book's page has numbers of its own. When a
 * press opens something, the card's name stands in what opens it, an arrow after it, and the stylesheet spreads that over the whole card.
 */
function TopStat({ name, title, rule, Picture, state, opens }: StatProps) {
  const { value, under, line } = drawnOf(state);
  return (
    <li className="fr-block fr-stat" title={rule} data-top-card={name} data-top-state={state.kind}>
      <p className="fr-stat__name">{opens === undefined ? <><Picture aria-hidden="true" />{title}</> : opens(<><Picture aria-hidden="true" />{title}<ChevronRight aria-hidden="true" /></>)}</p>
      <p className="fr-stat__value">{value}</p>
      <div className="fr-stat__under">
        <p title={under.why}>{under.figure !== null && <><b className={under.lean === null ? undefined : LEANS[under.lean]}>{under.figure}</b>{' '}</>}{under.words}</p>
        <TopLine name={name} line={line} />
      </div>
    </li>
  );
}

// ── THE RING ────────────────────────────────────────────────────────────────

/** The parts' colors, in their order — each typed whole: the stylesheet's classes are read from the strings that hold them. */
const PART_CLASSES = ['fr-part--first', 'fr-part--second', 'fr-part--third', 'fr-part--fourth'] as const;

interface RingProps {
  readonly spending: Spending;
  /** The key of the part looked at — null, or one that is no part of these: none. */
  readonly at: string | null;
  readonly onLook: (part: string | null) => void;
  /** DASH-08 (2027-01-01): a part's name was pressed. */
  readonly onOpen: (part: string) => void;
}

/** The ring and its parts: with one looked at the middle says it, and the others are drawn quiet. With no arc at all, one round of no part's color (DASH-08, 2027-01-01). Pure. Exported for its own test. */
export function SpendingRing({ spending: { parts, total }, at, onLook, onOpen }: RingProps) {
  const looked = parts.find(({ key }) => key === at);
  const arcs = ringArcsOf(parts);
  const middle = RING.box / 2;
  /** What a part wears and hears, in the ring and in the list alike. */
  const part = (key: string, i: number) => ({
    className: looked === undefined || looked.key === key ? PART_CLASSES[i] : `${PART_CLASSES[i]} fr-quiet`,
    onMouseEnter: () => onLook(key),
    onMouseLeave: () => onLook(null),
  });
  return (
    <div className="fr-ring">
      <div className="fr-ring__round">
        <svg viewBox={`0 0 ${RING.box} ${RING.box}`} aria-hidden="true">
          {arcs.every((arc) => arc === null) && <circle className="fr-ring__bare" cx={middle} cy={middle} r={RING.round} fill="none" strokeWidth={RING.wide} />}
          {parts.map(({ key }, i) => {
            const arc = arcs[i];
            return arc !== null && (
              <circle key={key} {...part(key, i)} cx={middle} cy={middle} r={RING.round} fill="none" strokeWidth={RING.wide} pathLength={RING_ROUND} strokeDasharray={`${arc.length} ${RING_ROUND}`} strokeDashoffset={-arc.opens} transform={`rotate(-90 ${middle} ${middle})`} />
            );
          })}
        </svg>
        <p className="fr-ring__middle"><small>{looked === undefined ? TOTAL_WORD : looked.name}</small><b>{looked === undefined ? total : looked.amount}</b></p>
      </div>
      <ul className="fr-ring__parts">
        {parts.map(({ key, name, amount, share }, i) => (
          <li key={key} {...part(key, i)} data-spending-part={name}><i aria-hidden="true" /><span><button type="button" aria-haspopup="dialog" onClick={() => onOpen(key)}>{name}</button></span><b>{amount}</b><small>{share}</small></li>
        ))}
      </ul>
    </div>
  );
}

/** What an account's panel holds (DASH-08, 2027-01-01): its line of its income statement, as the card of statements opens it — or that it has no entry, when there is nothing to ask for. */
function SpentPanel({ account: { row, span } }: { readonly account: SpentAccount }) {
  const line = accountLineOf(row, span);
  return line.ask === null ? <p className="fr-none">{NO_ENTRIES_WORDS}</p> : <LinePanel line={line} ask={line.ask} places={INCOME_PLACES} />;
}

/**
 * The ring's card: a pick, and what was spent of it. The pick, the part looked at and the one opened (DASH-08, 2027-01-01) are React's state alone; another pick looks at none.
 * DASH-09 (2027-01-02): it is handed what was spent of a pick (stateOf), and, drawn on the page of a book, the one pick it is of (only): its word stands where the list does, and nothing is picked.
 */
function SpendingCard({ stateOf, only }: { readonly stateOf: (pick: TopKey) => CardState<Spending>; readonly only?: TopKey }) {
  const [chosen, setPick] = useState<TopKey>('personal');
  const [at, setAt] = useState<string | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const pick = only === undefined ? chosen : only;
  const state = stateOf(pick);
  const title = spendingTitleOf(pick);
  // The accounts behind the part opened: a panel never outlives the pick its part stands in.
  const behind = state.kind !== 'ok' || opened === null ? [] : spentBehind(state.value, opened);
  if (opened !== null && behind.length === 0) setOpened(null);
  return (
    <section className="fr-block fr-graph" data-spending={pick}>
      <div className="fr-graph__head fr-graph__head--apart">
        <h2 className="fr-graph__title">{title}</h2>
        {only === undefined ? (
          <label className="fr-drop">
            <span>{TOP_CARDS[pick].pick}</span>
            <ChevronDown aria-hidden="true" />
            <select aria-label={title} value={pick} onChange={(event) => { setPick(event.target.value as TopKey); setAt(null); }}>
              {TOP_KEYS.map((key) => <option key={key} value={key}>{TOP_CARDS[key].pick}</option>)}
            </select>
          </label>
        ) : <p className="fr-graph__of">{TOP_CARDS[only].pick}</p>}
      </div>
      {state.kind === 'reading' && <p className="fr-none">{LEDGER_LOADING_WORDS}</p>}
      {state.kind === 'failed' && state.words.map((words, i) => <p key={i} className="fr-none fr-down" role="alert">{words}</p>)}
      {state.kind === 'ok' && (state.value.none === null ? <SpendingRing spending={state.value} at={at} onLook={setAt} onOpen={setOpened} /> : <p className="fr-none">{state.value.none}</p>)}
      <FrameDialog name="spending" title={behind.length === 1 ? behind[0].name : OTHER_PART_WORDS} open={behind.length > 0} onClose={() => setOpened(null)} side>
        {behind.length === 1 ? <SpentPanel account={behind[0]} /> : (
          <ul>
            {behind.map(({ key, name, amount }) => <li key={key}><button type="button" className="fr-list__row" onClick={() => setOpened(key)}>{name}<span>{amount}</span></button></li>)}
          </ul>
        )}
      </FrameDialog>
    </section>
  );
}

// ── THE TOP ─────────────────────────────────────────────────────────────────

/**
 * The top, drawn from its state — with no amount in it while they are hidden (DASH-08, 2027-01-01). It reads nothing of the books; an account that is opened asks for its entries.
 * DASH-09 (2027-01-02): a number of a book that has a page opens it, by the one link to a page; Travel spend has no page, and opens nothing.
 * DASH-10 (2027-01-02): Travel spend has its page, so each of the four numbers opens the page of its own key.
 */
export function HomeTopView({ state }: { readonly state: HomeTopState }) {
  const [amounts] = useAmounts();
  const { cards, spending, chart, thisYear } = amounts === 'hidden' ? hiddenTopOf(state) : state;
  return (
    <section aria-label={TOP_NAME} className="fr-top" data-home-top>
      <ul className="fr-stats">
        {TOP_KEYS.map((key) => (
          <TopStat
            key={key}
            name={key}
            title={TOP_CARDS[key].name}
            rule={TOP_CARDS[key].rule}
            Picture={PICTURES[key]}
            state={cards[key]}
            opens={(name) => <HomePageLink page={key} className="fr-stat__open">{name}</HomePageLink>}
          />
        ))}
      </ul>
      <div className="fr-graphs">
        <WorthChart state={chart} thisYear={thisYear} />
        <SpendingCard stateOf={(pick) => spending[pick]} />
      </div>
    </section>
  );
}

/**
 * THE TOP OF A BOOK'S PAGE, drawn from its state (DASH-09, 2027-01-02) — with no amount in it while they are hidden. Each number is a button over
 * its whole card that asks the card of statements for what the number stands on; the one that stands on nothing is no button. Then the book's
 * chart, and the ring of that book alone.
 */
export function BookTopView({ book, state }: { readonly book: HomeBook; readonly state: BookTopState }) {
  const [amounts] = useAmounts();
  const [, ask] = useReportAsked();
  const { cards, spending, chart, none, thisYear } = amounts === 'hidden' ? hiddenBookTopOf(state) : state;
  return (
    <section aria-label={TOP_NAME} className="fr-top" data-home-top={book}>
      <ul className="fr-stats">
        {cards.map(({ number: { key, name, rule, opens }, state: card }) => (
          <TopStat
            key={key}
            name={key}
            title={name}
            rule={rule}
            Picture={numberPictureOf(book, key)}
            state={card}
            opens={opens === 'nothing' ? undefined : (held) => <button type="button" className="fr-stat__open" onClick={() => ask(opens)}>{held}</button>}
          />
        ))}
      </ul>
      <div className="fr-graphs">
        <WorthChart state={chart} thisYear={thisYear} owner={book} none={none} />
        <SpendingCard stateOf={() => spending} only={book} />
      </div>
    </section>
  );
}

/**
 * THE TOP OF THE TRAVEL PAGE, drawn from its state (DASH-10, 2027-01-02) — with no amount in it while they are hidden. Its four numbers, none of
 * which opens anything; then the ring of travel alone, in a row of its own. It has no chart.
 */
export function TravelTopView({ state }: { readonly state: TravelTopState }) {
  const [amounts] = useAmounts();
  const { cards, spending } = amounts === 'hidden' ? hiddenTravelTopOf(state) : state;
  return (
    <section aria-label={TOP_NAME} className="fr-top" data-home-top={TRAVEL_PAGE}>
      <ul className="fr-stats">
        {TRAVEL_NUMBER_KEYS.map((key) => (
          <TopStat key={key} name={key} title={TRAVEL_NUMBERS[key].name} rule={TRAVEL_NUMBERS[key].rule} Picture={TRAVEL_PICTURES[key]} state={cards[key]} />
        ))}
      </ul>
      <div className="fr-graphs fr-graphs--one">
        <SpendingCard stateOf={() => spending} only={TRAVEL_PAGE} />
      </div>
    </section>
  );
}

/** THE READ OF THE MOVES over the statements' span — not asked (null) with no books day. Held with the span it answered, and handed back only under it. */
function useMovesRead(asked: { readonly from: string; readonly through: string } | null): Read<BalanceMovesRead> | null {
  const over = asked === null ? null : `${asked.from} ${asked.through}`;
  const [held, setHeld] = useState<{ readonly over: string; readonly read: Read<BalanceMovesRead> } | null>(null);

  useEffect(() => {
    if (over === null) return;
    let live = true;
    (async () => {
      const [from, through] = over.split(' ');
      const read = await readBalanceMoves(from, through);
      if (live) setHeld({ over, read });
    })();
    return () => { live = false; };
  }, [over]);

  return held !== null && held.over === over ? held.read : null;
}

/** The entries behind every books line asked for, one question each — the first that failed is the read's failure. */
async function readTradeEntries(lines: readonly TradeLine['books'][], { from, through }: BooksSpan): Promise<Read<TradeEntries>> {
  const read = await Promise.all(lines.map((books) => Promise.all(books.map(({ book, code }) => readStatementEntries(book, code, from, through)))));
  const answers: StatementEntriesRead[][] = [];
  for (const line of read) {
    const held: StatementEntriesRead[] = [];
    for (const answer of line) {
      if (!answer.ok) return answer;
      held.push(answer.value);
    }
    answers.push(held);
  }
  return { ok: true, value: answers };
}

/** THE READ OF THE TRADES' ENTRIES — not asked (null) until your income statement is worked out, nor with no line of them. Held with the lines and the span it answered, as one text, and handed back only under them. */
function useTradesRead(asked: ReturnType<typeof tradesAskedOf>): Read<TradeEntries> | null {
  const key = asked === null ? null : JSON.stringify({ lines: asked.lines.map((line) => line.books), span: asked.span });
  const [held, setHeld] = useState<{ readonly key: string; readonly read: Read<TradeEntries> } | null>(null);

  useEffect(() => {
    if (key === null) return;
    let live = true;
    (async () => {
      const { lines, span } = JSON.parse(key) as { readonly lines: readonly TradeLine['books'][]; readonly span: BooksSpan };
      const read = await readTradeEntries(lines, span);
      if (live) setHeld({ key, read });
    })();
    return () => { live = false; };
  }, [key]);

  return held !== null && held.key === key ? held.read : null;
}

interface Props {
  /** DASH-09 (2027-01-02): the page it is on. */
  readonly page: HomePage;
  readonly statements: StatementsOfTop;
  /** The page's dates. */
  readonly span: HomeSpan;
  readonly today: IsoDay;
  /** The page's own two reads this needs: the Time tab's, and the balance sheets'. */
  readonly time: Read<CompareRead> | null;
  readonly sheets: Read<BalanceSheetRead> | null;
}

export default function HomeTop({ page, statements, span, today, time, sheets }: Props) {
  // DASH-09 (2027-01-02): both reads stand before anything is drawn or not, so they are asked once and held, whichever page is open.
  const moves = useMovesRead(statementsSpanOf(span, balanceSheetDaysOf(span, today)));
  const entries = useTradesRead(tradesAskedOf(statements));
  if (page === 'statements') return null;
  const input: TopInput = { statements, span, today, time, sheets, moves, entries };
  if (page === 'dashboard') return <HomeTopView state={homeTopStateOf(input)} />;
  // DASH-10 (2027-01-02): the page of your travel has a top of its own.
  if (page === TRAVEL_PAGE) return <TravelTopView state={travelTopStateOf(input)} />;
  // A book's top has its page for its key: what was picked and opened on one book's page does not stand on another's.
  return <BookTopView key={page} book={page} state={bookTopStateOf(page, input)} />;
}
