'use client';

/**
 * HomeStatements — EACH BOOK'S THREE STATEMENTS ON /home (STATEMENTS-02, Alex, 2026-12-20; "AND ONE TRUTH" until TRUTHOFF-01, 2026-12-21): the one component
 * under the Dates bar (HomeDatesBar.tsx). It holds the page's reads and draws the page: a section for each Business book,
 * named by the book's own name, then the Personal section (balanceSheetCard.ts PERSONAL_EYEBROW) — the page's last (One
 * truth after it until TRUTHOFF-01, 2026-12-21). The statements are pure views: the income statement and the cash flow
 * (HomeStatementCard.tsx) and the balance sheet (HomeBalanceSheets.tsx) — One truth's (HomeChecks.tsx) deleted with it by
 * TRUTHOFF-01 — every figure and word the leaves' (src/lib/home/homeStatements.ts, src/lib/home/balanceSheetCard.ts).
 *
 * DASH-01 (Alex, 2026-12-27): A SECTION IS ITS NAME AND ONE CARD. The name is an h2 in the site's serif beside a thin rule.
 * Under it one card holds three buttons — the income statement, the balance sheet, the cash flow, each worded by its
 * statement's own title (STATEMENT_TABS) — over one statement at a time, the card's whole width, the income statement
 * first. Which one shows is the section's one state, React's alone: no storage, no address, no effect. All three are always
 * mounted and the two not picked are hidden, so a line opened on one is still open when its button is pressed again. Until
 * then a section was a chip over a rule and three cards of their own in a grid — two columns from 1024px wide, the left
 * the wider, a Business book's cash flow under its income statement and yours over your balance sheet.
 *
 * THE DATES: the one Dates bar's pair — ?from=&to= (homeDates.ts HOME_DATE_PARAMS), read through useSearchParams by the one
 * rule for the page's dates (homeDatePairOf, homeDatesOf); with neither param, today's month. Today is the browser's, read
 * on mount (localToday) — never during the server render; nothing is drawn before it is known. Dates the rule refuses are
 * said once, by the bar: nothing is read here, and nothing drawn.
 *
 * THE READS are THREE, one each, each held with the span or the days it answered and handed back only under them: the Time
 * tab's (ledgerReads.ts readLedger(from, to)) — the budget; the span statements (statementReads.ts readStatements) from the
 * bar's first day through the balance sheets' second day (homeStatements.ts statementsSpanOf) — not asked when the dates
 * hold no books day; the balance sheets (balanceSheetReads.ts readBalanceSheets) over the cards' own days alone
 * (balanceSheetCard.ts balanceSheetDaysOf, its asked) — ONE read for the cards (TRUTHOFF-01, 2026-12-21: over the two days
 * and today when it was not one of them — checkDaysOf — for the cards and One truth, until then). No reader and no network
 * call of its own. Until the balance sheets have answered: LEDGER_LOADING_WORDS, once — the books they name are the
 * sections; their failure: its own words, once. Then each card draws when the reads it needs have answered — a P&L the
 * Time tab's and the span read; a cash flow the span read and the balance sheets; a balance sheet the balance sheets (One
 * truth all three, until TRUTHOFF-01) — and is reading until then; a failed read is said in its own words in each card it
 * feeds, the Time tab's first: never a
 * zero, never a budget without its actual. A leaf's refusal (HomeStatementsError, BalanceSheetCardError) is said in words in
 * the card it stops — never a thrown render.
 *
 * DASH-04 (2026-12-27): A FOURTH READ, THE MONTHS (statementReads.ts readStatementMonths), asked only when the bar's dates touch
 * two calendar months or more (homeStatements.ts holdsMonthColumns), over the very span the span statements are asked over, and
 * not at all when the dates hold no books day. Then each income statement is drawn by month (homeStatementsByMonthStateOf, over
 * the leaf's two twins) and waits for the months too: reading until they have answered, their failure said in their own words
 * after the Time tab's and the span statements' — never a statement without its months. The cash flows and the balance sheets do
 * not wait for them. Dates inside one calendar month ask three reads, as before, and their income statements are drawn as they
 * were (homeStatementsStateOf).
 *
 * DASH-05 (2026-12-27): A FIFTH READ, THE MONTH-ENDS (balanceSheetReads.ts readBalanceSheetMonths) — every book's balances at the
 * end of each calendar month — asked exactly when the months are, over the very same span. A balance sheet and a cash flow then
 * share the income statement's columns: the dates' own months (homeStatements.ts monthColumnsOf). Each balance sheet is drawn by
 * month (balanceSheetCard.ts balanceSheetCardsByMonthOf) and waits for the month-ends: reading until they have answered, their
 * failure said in their own words, a disagreement with the balance sheets' own read refused in the card — never the two days' card
 * in its place. Each cash flow is drawn by month too (homeStatements.ts cashFlowByMonthOf) and does not wait for them. A span
 * inside one calendar month, and one that holds no books day, ask no month-ends: their balance sheets and cash flows are what they
 * were.
 *
 * DASH-06 (2026-12-31): THE PAGE'S TOP STANDS OVER THE STATEMENTS (HomeTop.tsx): four numbers, net worth day by day, and what was
 * spent. It is drawn here and mounted by no one else, so the page still holds this one component under its dates. It is handed the
 * state worked below, the dates' span, today, the Time tab's read and the balance sheets', and asks two reads of its own; the
 * statements and their reads are what they were. It stands while the balance sheets are read and once the statements stand — not on
 * refused dates, nor over a failure, which is said once. With neither date in the address the page is on today's year now, where
 * the lines above say today's month (homeDates.ts HOME_OPENING_PICK).
 *
 * DASH-07 (2027-01-01): ONE CARD OF FINANCIAL STATEMENTS (HomeReport.tsx) stands under the top, where a section for each book stood. It
 * is handed the three statements of every book as rows (reportBooksOf), made from the very reads, days, month columns and balance
 * sheets' cards the sections are made from, and whether these dates are drawn by month; each income statement is worked once, for the
 * card and for its section. While the balance sheets are read, and when they were not, it is handed that, and says it once. The sections
 * stay in the state, where the page's top reads its numbers.
 * DASH-08 (2027-01-01): and it is handed the dates themselves, for the file and the printed pages it makes: the two that were picked, the day the balance sheets
 * are read through, and the months they touch when the statements are asked for them.
 * DASH-07 (2027-01-01): a section as it was drawn (StatementsSectionView) is drawn by nothing, until a step of its own takes it out.
 *
 * DASH-09 (2027-01-02): ONE COMPONENT ON EVERY PAGE UNDER /home. The Dashboard has four pages under it — the statements, and a page for each
 * book: Personal, Business, Trading (src/lib/home/dashboardPages.ts) — and this is mounted once over them all (src/app/home/layout.tsx), so it
 * stays mounted and holds its reads while a reader walks among them: no read is asked again. The page is the one at the address
 * (usePathname), and the top and the card of statements are handed it: each draws what that page shows. An address that is none of the
 * pages draws nothing. The reads, the dates and the state worked from them are the same on every page.
 *
 * THE LOOK is the live block's in src/app/globals.css (.ts-live-dash and its parts, and the ledger's rules under the card's
 * class): this file types no colour and no size. DASH-01 (2026-12-27): the chips left — white mono capitals on a rounded
 * ground, a Business book's a dark green typed here, Personal's the titles' violet — and the three constants that drew
 * them. No intro, no sub-labels, no explanation. The shell's own component: no registry row.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { BalanceSheetCardView, type BalanceSheetMonthView, type BalanceSheetView } from '@/components/home/HomeBalanceSheets';
import HomeReport, { reportBooksOf, type ReportBooks } from '@/components/home/HomeReport';
import { CashFlowCard, ProfitAndLossCard, type CardState } from '@/components/home/HomeStatementCard';
import HomeTop from '@/components/home/HomeTop';
import { readBalanceSheetMonths, readBalanceSheets } from '@/components/home/balanceSheetReads';
import { readStatementMonths, readStatements } from '@/components/home/statementReads';
import { readLedger, type LedgerAnswer } from '@/components/workbench/operations/ledger/ledgerReads';
import type { Read } from '@/components/workbench/operations/week/weekReads';
import {
  BALANCE_SHEET_TITLE, BalanceSheetCardError, PERSONAL_CARD_KEY, PERSONAL_EYEBROW, balanceSheetCardsByMonthOf, balanceSheetCardsOf, balanceSheetDaysOf,
  type BalanceMonthsRead, type BalanceSheetRead,
} from '@/lib/home/balanceSheetCard';
import type { CompareRead } from '@/lib/home/compareCards';
import { TRAVEL_PAGE, homePageOf, type HomePage } from '@/lib/home/dashboardPages';
import { homeDatePairOf, homeDatesOf, type HomeDates, type HomeSpan } from '@/lib/home/homeDates';
import {
  CASH_FLOW_TITLE, HomeStatementsError, PERSONAL_FLOW_KEY, PNL_TITLE, booksOf, cashFlowByMonthOf, cashFlowOf, holdsMonthColumns, llcProfitAndLossByMonthOf,
  llcProfitAndLossOf, monthColumnsOf, statementsSpanOf, yourProfitAndLossByMonthOf, yourProfitAndLossOf,
  type CashFlow, type CashFlowByMonth, type PnlMonthsInput, type ProfitAndLoss, type SpanMonthsRead, type SpanStatementsRead,
} from '@/lib/home/homeStatements';
import { statementFailedWords } from '@/lib/home/statementCard';
import { localToday } from '@/lib/localToday';

/** A book's section: its name, and its three statements' states. DASH-01 (2026-12-27): the name is drawn as a heading now — the field keeps the name it had when a chip drew it. DASH-05 (2026-12-27): a cash flow and a balance sheet are each of the kind they were, or on the dates' month columns. */
export interface StatementsSection {
  /** A Business book's id, or PERSONAL_FLOW_KEY. */
  readonly key: string;
  readonly kind: 'llc' | 'personal';
  /** The book's own name, or PERSONAL_EYEBROW. */
  readonly chip: string;
  readonly pnl: CardState<ProfitAndLoss>;
  readonly cashFlow: CardState<CashFlow | CashFlowByMonth>;
  readonly balanceSheet: CardState<BalanceSheetView | BalanceSheetMonthView>;
}

/** What the page's reads came to: its dates refused (nothing read, nothing drawn — the bar says it), the balance sheets still reading, their failure in words, or the sections (and One truth, until TRUTHOFF-01, 2026-12-21). DASH-07 (2027-01-01): and, beside the sections, what the page's one card draws of the same books. */
export type HomeStatementsState =
  | { readonly kind: 'refused' }
  | { readonly kind: 'reading' }
  | { readonly kind: 'failed'; readonly words: readonly string[] }
  | { readonly kind: 'ok'; readonly sections: readonly StatementsSection[]; readonly report: ReportBooks };

/** The work of a card, or a leaf's refusal of it said in words — any other error is the code's, and is thrown. */
function refusedOf<T>(work: () => T): Read<T> {
  try {
    return { ok: true, value: work() };
  } catch (error) {
    if (error instanceof HomeStatementsError || error instanceof BalanceSheetCardError) return { ok: false, words: statementFailedWords(error.message) };
    throw error;
  }
}

const cardOf = <T,>(read: Read<T>): CardState<T> => (read.ok ? { kind: 'ok', value: read.value } : { kind: 'failed', words: [read.words] });

/** A balance sheet: its card of the balance sheets' cards, by its key, with their heads — or, when they were not worked out, or hold no such card, that in words. DASH-05 (2026-12-27): the one way to a card, of two days or by month. */
function sheetCardOf<Heads, Card extends { readonly key: string }>(cards: Read<{ readonly heads: Heads; readonly cards: readonly Card[] }>, key: string): CardState<{ readonly heads: Heads; readonly card: Card }> {
  if (!cards.ok) return { kind: 'failed', words: [cards.words] };
  const card = cards.value.cards.find((c) => c.key === key);
  if (card === undefined) return { kind: 'failed', words: [statementFailedWords(`the balance sheets hold no card for ${JSON.stringify(key)}`)] };
  return { kind: 'ok', value: { heads: cards.value.heads, card } };
}

/**
 * What the page's three reads came to, for its dates and today. `span` is the span statements' read — not asked, and not
 * looked at, when the dates hold no books day (the leaves then take the books as holding nothing over no day).
 * DASH-04 (2026-12-27): its income statements hold no month — nor, DASH-05 (2026-12-27), does any of its statements.
 */
export function homeStatementsStateOf(input: {
  readonly dates: HomeDates;
  readonly today: string;
  readonly time: Read<CompareRead> | null;
  readonly span: Read<SpanStatementsRead> | null;
  readonly sheets: Read<BalanceSheetRead> | null;
}): HomeStatementsState {
  return statementsStateOf(input, null);
}

/** The same, with each income statement by month (DASH-04, 2026-12-27) and each balance sheet and cash flow beside it (DASH-05, 2026-12-27): `months` is the months' read, `ends` the month-ends' — each null until it has answered. */
export function homeStatementsByMonthStateOf(input: Parameters<typeof homeStatementsStateOf>[0], months: Read<SpanMonthsRead> | null, ends: Read<BalanceMonthsRead> | null): HomeStatementsState {
  return statementsStateOf(input, { months, ends });
}

/** The one working of the page's state (DASH-04: homeStatementsStateOf's own, until 2026-12-27) — `byMonth` null: the statements are asked for no month. */
function statementsStateOf(input: Parameters<typeof homeStatementsStateOf>[0], byMonth: { readonly months: Read<SpanMonthsRead> | null; readonly ends: Read<BalanceMonthsRead> | null } | null): HomeStatementsState {
  const { dates, today, time, sheets } = input;
  const bar = dates.read;
  if (bar === null) return { kind: 'refused' };
  if (sheets === null) return { kind: 'reading' };
  if (!sheets.ok) return { kind: 'failed', words: [sheets.words] };
  const books = refusedOf(() => ({ days: balanceSheetDaysOf(bar, today), books: booksOf(sheets.value) }));
  if (!books.ok) return { kind: 'failed', words: [books.words] };
  const { days } = books.value;
  const all = books.value.books;
  // The span read: asked only when the dates hold a books day — with none, it is read as no read (null) by the leaves.
  const span: Read<SpanStatementsRead | null> | null = statementsSpanOf(bar, days) === null ? { ok: true, value: null } : input.span;
  // DASH-04 (2026-12-27): what an income statement is handed for its months — null, asked for none; no read, with no books day (the months' read is not looked at); else nothing until the months' read has answered, then its value, or its failure.
  const months: Read<PnlMonthsInput | null> | null = byMonth === null ? { ok: true, value: null }
    : statementsSpanOf(bar, days) === null ? { ok: true, value: { read: null } }
      : byMonth.months === null ? null
        : byMonth.months.ok ? { ok: true, value: { read: byMonth.months.value } } : byMonth.months;
  // DASH-05 (2026-12-27): the month columns the balance sheets and the cash flows stand on — null when the page is asked for no month, or its dates hold no books day: both are then worked as they were, and the month-ends are not looked at.
  const columns = byMonth === null || statementsSpanOf(bar, days) === null ? null : monthColumnsOf(bar);
  const ends = byMonth === null ? null : byMonth.ends;
  // The balance sheets' cards, worked once for every section: with no month columns, over their two days; on the month columns, nothing until the month-ends have answered, then their failure — or the cards by month.
  const cards = columns === null ? refusedOf(() => balanceSheetCardsOf(sheets.value, days)) : null;
  const monthCards = columns === null || ends === null ? null : ends.ok ? refusedOf(() => balanceSheetCardsByMonthOf(sheets.value, days, columns, ends.value)) : ends;

  /** A P&L: the Time tab's read, the span read and — asked for its months, DASH-04 (2026-12-27) — the months': reading until each has answered; each failed read's words, the Time tab's first, the months' last. */
  const pnlOf = (work: (time: CompareRead, read: SpanStatementsRead | null, months: PnlMonthsInput | null) => ProfitAndLoss): CardState<ProfitAndLoss> => {
    if (time === null || span === null || months === null) return { kind: 'reading' };
    if (!time.ok || !span.ok || !months.ok) return { kind: 'failed', words: [...(time.ok ? [] : [time.words]), ...(span.ok ? [] : [span.words]), ...(months.ok ? [] : [months.words])] };
    const sheet = time.value;
    const read = span.value;
    const asked = months.value;
    return cardOf(refusedOf(() => work(sheet, read, asked)));
  };
  /** A cash flow: the span read (the balance sheets have answered) — on the month columns when there are any (DASH-05, 2026-12-27), and it does not wait for the month-ends. */
  const cashFlowStateOf = (key: string): StatementsSection['cashFlow'] => {
    if (span === null) return { kind: 'reading' };
    if (!span.ok) return { kind: 'failed', words: [span.words] };
    const from = { key, books: all, read: span.value, sheets: sheets.value, days };
    return cardOf(refusedOf(() => (columns === null ? cashFlowOf(from) : cashFlowByMonthOf(from, columns))));
  };
  /** A balance sheet: its card of the balance sheets' cards — on the month columns (DASH-05, 2026-12-27) reading until the month-ends have answered. */
  const balanceSheetOf = (key: string): StatementsSection['balanceSheet'] => {
    if (cards !== null) return sheetCardOf(cards, key);
    return monthCards === null ? { kind: 'reading' } : sheetCardOf(monthCards, key);
  };

  // DASH-07 (2027-01-01): each Business book's income statement, and yours, worked once — the sections hold them, and the page's card is made from them.
  const companies = all.filter((book) => book.type === 'sole_prop').map((book) => ({
    book,
    income: pnlOf((sheet, read, asked) => {
      const from = { book, books: all, time: sheet, span: bar, read };
      return asked === null ? llcProfitAndLossOf(from) : llcProfitAndLossByMonthOf(from, asked);
    }),
  }));
  const yours = pnlOf((sheet, read, asked) => {
    const from = { books: all, time: sheet, span: bar, read };
    return asked === null ? yourProfitAndLossOf(from) : yourProfitAndLossByMonthOf(from, asked);
  });
  const sections: StatementsSection[] = [
    ...companies.map(({ book, income }): StatementsSection => ({
      key: book.id,
      kind: 'llc',
      chip: book.name,
      pnl: income,
      cashFlow: cashFlowStateOf(book.id),
      balanceSheet: balanceSheetOf(book.id),
    })),
    {
      key: PERSONAL_FLOW_KEY,
      kind: 'personal',
      chip: PERSONAL_EYEBROW,
      pnl: yours,
      cashFlow: cashFlowStateOf(PERSONAL_FLOW_KEY),
      balanceSheet: balanceSheetOf(PERSONAL_CARD_KEY),
    },
  ];

  // TRUTHOFF-01 (2026-12-21): One truth's card was worked out here — all three reads: the four ties (only over a books day),
  // then WORTH-01's lines — from STATEMENTS-02 until then, and left with it.
  return {
    kind: 'ok',
    sections,
    report: {
      books: reportBooksOf({ books: all, companies, yours, cards: cards === null ? monthCards : cards, span, sheets: sheets.value, days, columns }),
      byMonth: byMonth !== null,
      dates: { from: bar.from, to: bar.to, through: days.second.through, months: byMonth === null ? [] : monthColumnsOf(bar).map(({ month }) => month) }, // DASH-08 (2027-01-01)
    },
  };
}

/** DASH-01 (Alex, 2026-12-27): the three statements of a book's card, by key. */
export type StatementTab = 'pnl' | 'balance-sheet' | 'cash-flow';
/** The card's three buttons, in their order, each worded by its statement's own title — the leaves' (homeStatements.ts, balanceSheetCard.ts). The panes follow the same list, so a button and its statement stand in one order. */
export const STATEMENT_TABS: readonly { readonly key: StatementTab; readonly title: string }[] = [
  { key: 'pnl', title: PNL_TITLE },
  { key: 'balance-sheet', title: BALANCE_SHEET_TITLE },
  { key: 'cash-flow', title: CASH_FLOW_TITLE },
];
/** What a screen reader calls the row of three buttons. */
export const STATEMENT_TABS_LABEL = 'Statements';

/**
 * A book's section (DASH-01, Alex, 2026-12-27): its name beside a thin rule, then ONE card — three buttons over one statement
 * at a time. Its one state is the statement picked, the income statement at first: no storage, no address, no effect. The
 * picked button wears a class of its own (the sheet rules no attribute) and says it is pressed. All three statements are
 * always mounted — the two not picked are hidden, not undrawn — so a line opened on one is still open when its button is
 * pressed again. Exported for its own test (dash01.test.ts), which presses the buttons.
 */
export function StatementsSectionView({ section }: { section: StatementsSection }) {
  const [tab, setTab] = useState<StatementTab>('pnl');
  const panes: Readonly<Record<StatementTab, ReactNode>> = {
    pnl: <ProfitAndLossCard state={section.pnl} />,
    'balance-sheet': <BalanceSheetCardView state={section.balanceSheet} />,
    'cash-flow': <CashFlowCard state={section.cashFlow} />,
  };
  return (
    <section aria-label={section.chip} className="mb-8 sm:mb-10" data-statements-section={section.kind}>
      <div className="ts-live-dash__heading">
        <h2 className="ts-live-dash__name" data-statements-chip={section.kind}>{section.chip}</h2>
        <span className="ts-live-dash__rule" aria-hidden="true" />
      </div>
      <div className="ts-live-dash" data-statements-card={tab}>
        <div className="ts-live-dash__tabs" role="group" aria-label={STATEMENT_TABS_LABEL}>
          {STATEMENT_TABS.map(({ key, title }) => (
            <button key={key} type="button" className={key === tab ? 'ts-live-dash__tab ts-live-dash__tab--on' : 'ts-live-dash__tab'} aria-pressed={key === tab} onClick={() => setTab(key)} data-statements-tab={key}>{title}</button>
          ))}
        </div>
        {STATEMENT_TABS.map(({ key }) => <div key={key} hidden={tab !== key} data-statements-pane={key}>{panes[key]}</div>)}
      </div>
    </section>
  );
}

/**
 * The page's statements, drawn: nothing on refused dates (the bar says it). DASH-06 (2026-12-31): over them the page's top, when it is
 * handed one. DASH-07 (2027-01-01): and under it the one card of them, handed the books' statements — or, while the balance sheets are
 * read and when they were not, that state itself; a section for each book was drawn here until then (and One truth's card after them,
 * until TRUTHOFF-01, 2026-12-21). Pure: no read — but the card asks the entries of a line that is opened.
 * DASH-09 (2027-01-02): and it is handed the page, which it hands the card: the Dashboard when it is told none.
 * DASH-10 (2027-01-02): on the page of your travel the top is drawn and no card: that page holds no statement, and is handed no other page's.
 * With no card there, no Export panel stands, so the band's Export stays off on it (HomeBandButtons.tsx).
 */
export function HomeStatementsView({ state, top, page }: { state: HomeStatementsState; top?: ReactNode; page?: HomePage }) {
  if (state.kind === 'refused') return null;
  return (
    <>
      {top}
      {page !== TRAVEL_PAGE && (
        <div data-home-statements={state.kind}>
          <HomeReport state={state.kind === 'ok' ? { kind: 'ok', value: state.report } : state} page={page} />
        </div>
      )}
    </>
  );
}

/** THE READ OF THE TIME SHEET over the bar's span. It hangs on the span alone; an answer is held with the span it answered, and handed back only under it. */
function useLedgerRead(span: HomeSpan | null): Read<LedgerAnswer> | null {
  const from = span === null ? null : span.from;
  const to = span === null ? null : span.to;
  const [held, setHeld] = useState<{ readonly from: string; readonly to: string; readonly read: Read<LedgerAnswer> } | null>(null);

  useEffect(() => {
    if (from === null || to === null) return;
    let live = true;
    (async () => {
      const read = await readLedger(from, to);
      if (live) setHeld({ from, to, read });
    })();
    return () => { live = false; };
  }, [from, to]);

  return held !== null && held.from === from && held.to === to ? held.read : null;
}

/** THE READ OF THE SPAN STATEMENTS — not asked when the dates hold no books day (null). Held as the Time sheet's is: with the span it answered, handed back only under it. */
function useStatementsRead(asked: { readonly from: string; readonly through: string } | null): Read<SpanStatementsRead> | null {
  const from = asked === null ? null : asked.from;
  const through = asked === null ? null : asked.through;
  const [held, setHeld] = useState<{ readonly from: string; readonly through: string; readonly read: Read<SpanStatementsRead> } | null>(null);

  useEffect(() => {
    if (from === null || through === null) return;
    let live = true;
    (async () => {
      const read = await readStatements(from, through);
      if (live) setHeld({ from, through, read });
    })();
    return () => { live = false; };
  }, [from, through]);

  return held !== null && held.from === from && held.through === through ? held.read : null;
}

/** THE READ OF THE MONTHS (DASH-04, 2026-12-27) — not asked (null) for dates inside one calendar month, nor with no books day. Keyed by one text, its span: an answer is held with the span it answered, and handed back only under it. */
function useStatementMonthsRead(asked: { readonly from: string; readonly through: string } | null): Read<SpanMonthsRead> | null {
  const span = asked === null ? null : `${asked.from} ${asked.through}`;
  const [held, setHeld] = useState<{ readonly span: string; readonly read: Read<SpanMonthsRead> } | null>(null);

  useEffect(() => {
    if (span === null) return;
    let live = true;
    (async () => {
      const [from, through] = span.split(' ');
      const read = await readStatementMonths(from, through);
      if (live) setHeld({ span, read });
    })();
    return () => { live = false; };
  }, [span]);

  return held !== null && held.span === span ? held.read : null;
}

/** THE READ OF THE MONTH-ENDS (DASH-05, 2026-12-27) — asked when the months are and over the span they are, and not asked (null) when they are not. Keyed as theirs is, by one text, its span: an answer is held with the span it answered, and handed back only under it. */
function useBalanceSheetMonthsRead(asked: { readonly from: string; readonly through: string } | null): Read<BalanceMonthsRead> | null {
  const over = asked === null ? null : `${asked.from} ${asked.through}`;
  const [held, setHeld] = useState<{ readonly over: string; readonly read: Read<BalanceMonthsRead> } | null>(null);

  useEffect(() => {
    if (over === null) return;
    let live = true;
    (async () => {
      const [from, through] = over.split(' ');
      const read = await readBalanceSheetMonths(from, through);
      if (live) setHeld({ over, read });
    })();
    return () => { live = false; };
  }, [over]);

  return held !== null && held.over === over ? held.read : null;
}

/** THE READ OF THE BALANCE SHEETS over a list of days — one, for the cards (and One truth, until TRUTHOFF-01, 2026-12-21). Held with the days it answered, handed back only under them. */
function useBalanceSheetsRead(days: readonly string[] | null): Read<BalanceSheetRead> | null {
  const key = days === null ? null : days.join(' ');
  const [held, setHeld] = useState<{ readonly key: string; readonly read: Read<BalanceSheetRead> } | null>(null);

  useEffect(() => {
    if (key === null) return;
    let live = true;
    (async () => {
      const read = await readBalanceSheets(key.split(' '));
      if (live) setHeld({ key, read });
    })();
    return () => { live = false; };
  }, [key]);

  return held !== null && held.key === key ? held.read : null;
}

export default function HomeStatements() {
  // DASH-09 (2027-01-02): the page at the address — one of the Dashboard's five, or none.
  const page = homePageOf(usePathname());
  const search = useSearchParams();
  const [today, setToday] = useState<string | null>(null);

  // The browser's today, read on mount — never during the server render (the Dates bar's own rule, HomeDatesBar.tsx).
  useEffect(() => {
    setToday(localToday());
  }, []);

  // The page's one pair, as the address holds it — the Dates bar writes it (HomeDatesBar.tsx); this keeps no copy and writes nothing.
  const dates = today === null ? null : homeDatesOf(homeDatePairOf(search), today);
  const span = dates === null ? null : dates.read;
  const days = today === null || span === null ? null : balanceSheetDaysOf(span, today);
  // Three reads, one each: the Time sheet over the bar's span; the books over the books' dates (none with no books day); the balance sheets over the cards' days (and today, for One truth, until TRUTHOFF-01, 2026-12-21).
  const time = useLedgerRead(span);
  const statements = useStatementsRead(span === null || days === null ? null : statementsSpanOf(span, days));
  // DASH-04 (2026-12-27): and the books by month, over the statements' own span — asked only for dates that touch two calendar months or more, whose income statements are drawn by month.
  const byMonth = span !== null && holdsMonthColumns(span);
  // DASH-05 (2026-12-27): and the balances at the end of each of those months, over the one span both are asked over.
  const monthsSpan = span === null || days === null || !byMonth ? null : statementsSpanOf(span, days);
  const months = useStatementMonthsRead(monthsSpan);
  const ends = useBalanceSheetMonthsRead(monthsSpan);
  const sheets = useBalanceSheetsRead(today === null || days === null ? null : days.asked);

  // Nothing is drawn before the day is known: the server render does not guess the browser's today.
  if (today === null || dates === null) return null;
  // DASH-09 (2027-01-02): nor at an address that is none of the pages — never another page in its place.
  if (page === null) return null;
  const reads = { dates, today, time, span: statements, sheets };
  const state = byMonth ? homeStatementsByMonthStateOf(reads, months, ends) : homeStatementsStateOf(reads);
  // DASH-06 (2026-12-31): the page's top — while the balance sheets are read, and once the statements stand.
  const top = span !== null && (state.kind === 'reading' || state.kind === 'ok') ? <HomeTop page={page} statements={state} span={span} today={today} time={time} sheets={sheets} /> : null;
  return <HomeStatementsView state={state} top={top} page={page} />;
}
