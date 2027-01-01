'use client';

/**
 * HomeStatementCard — A BOOK'S P&L AND ITS CASH FLOW, DRAWN (STATEMENTS-02, Alex, 2026-12-20): two pure views the one
 * statements component draws (HomeStatements.tsx) — in each Business book's section and in the Personal section, each a
 * pane of the section's one card since DASH-01 (2026-12-27). They read nothing: every figure and every word is the leaf's
 * (src/lib/home/homeStatements.ts). Until STATEMENTS-02 this file was the Business book's profit and loss card
 * (STATEMENTS-01, Alex, 2026-12-20): its section's eyebrow, title and intro, the card's two reads (the Time tab's and the
 * Business book's income statement) and its own boundary on /home; its leaf (statementCard.ts statementCardOf) stays, drawn
 * nowhere.
 *
 * DASH-01 (Alex, 2026-12-27): A STATEMENT IS A PANE OF ITS BOOK'S ONE CARD (HomeStatements.tsx, globals.css .ts-live-dash) —
 * no box and no title of its own: its title stands on its button, in the card. Until then each was a card of its own
 * (the statement card's card, globals.css .ts-post-card) under an h3 title. A pane holds the trip page's ledger rows
 * (.ts-live-ledger__row) in the card's dress, each statement's first column headed Account (statementCard.ts
 * ACCOUNT_HEAD_WORDS). Reading: LEDGER_LOADING_WORDS, as the Time tab draws it (LedgerSection.tsx); failed: one box for
 * each read that failed, in its own words — never a figure; a pane that holds words alone is the words' pane, padded as a
 * row is. No intro, no sub-labels.
 * THE P&L: its four heads (Account, then statementCard.ts STATEMENT_HEADS — Budget · Actual · Variance, vs Budget until
 *   DASH-01); a variance wears its sign — above nothing it helps (--up), below nothing it hurts (--down), at nothing and
 *   blank neither — and one line under the statement says how it reads (VARIANCE_NOTE_WORDS); each heading (a family,
 *   "Costs", a group of yours) as the statement card drew a group's name; each line; each total and bottom line whole. A
 *   line that opens — a cost group, a Trading book — draws › beside its name: a click opens it into its accounts and closes
 *   it again (React state only: no storage, no URL). LINEDRILL-01 (Alex, 2026-12-22): so does a line that carries the books
 *   lines behind its Actual (PnlRow.books) on a statement that holds a span (ProfitAndLoss.span) — opened, it mounts
 *   LineEntries (LineEntries.tsx) under itself, which reads the entries that make its Actual and draws them set in; an
 *   account under a cost group or a Trading book opens the same way, its entries set in once more. This file still reads
 *   nothing.
 * THE P&L BY MONTH (DASH-04, 2026-12-27): a statement that holds months (ProfitAndLoss.months) is drawn on ONE sheet, as the
 *   cash flow is (ProfitAndLossSheet) — in the cash flow's own scroll box, the columns set once, on the sheet (pnlColumnsOf):
 *   the name at least NAME_MIN wide, with four shares of the room to spare, then a column for each month and for Budget,
 *   Actual and Variance, one share each, none narrower than the widest figure it holds. Its rows type no columns: each is the
 *   sheet's subgrid, its months' figures between its name and its Budget. A card wide enough holds the whole sheet; in a
 *   narrower one it is the sheet that moves, sideways in its scroll box. The line on how the Variance reads stands under that
 *   box, not in it. A statement of no month is drawn as it was, each row on its own four columns.
 * THE CASH FLOW: its heads (Account, a month's three letters, then Total), then its rows — Cash at the start, the month's
 *   money (in + and out −, each wearing its tone's class as before — tailwind.config.ts brand — and naming its tone,
 *   data-cash-tone), Cash at the end whole; the line of other money in and out opens as a cost line does. DASH-01
 *   (2026-12-27): its rows stand on ONE sheet of columns (cashFlowColumnsOf, set once, on the sheet — no row holds a
 *   style): the name at least 160px, then a column for each head, never narrower than the widest figure it holds, all
 *   of them growing together where there is room to spare — so every month of the dates shows at once where the card
 *   has the room, and the sheet scrolls sideways inside the card, never the page, where it has not. Until then a month
 *   was 96px whatever it held, the name at least 140px, and every row typed the columns for itself.
 * THE CASH FLOW BY MONTH (DASH-05, 2026-12-27): one that holds the dates' month columns (homeStatements.ts CashFlowByMonth) is
 *   drawn on the P&L's own sheet (CashFlowSheet) — PNL_SHEET with pnlColumnsOf's columns, exported since, for the balance sheet
 *   by month stands on it as well (HomeBalanceSheets.tsx): a name, a month and each of the last three columns fall at the same
 *   place in a book's three statements. Its rows hold a figure under every month — a blank, in the ledger's class for one, in a
 *   month the books were not read over — and their total in the second of the last three columns, with nothing in the first and
 *   the third. A line opens as it does on the cash flow of its own heads, which is drawn as it was.
 * DASH-07 (2027-01-01): the panes of this file are drawn by nothing, until a step of its own takes them out (the page draws HomeReport.tsx).
 * The shell's own component, as the statement card was: no registry row.
 */
import { useState, type CSSProperties } from 'react';
import { LineEntries } from '@/components/home/LineEntries';
import type {
  BooksSpan, CashFlow, CashFlowByMonth, CashFlowMonthFigure, CashFlowMonthRow, CashFlowRow, PnlRow, ProfitAndLoss,
} from '@/lib/home/homeStatements';
import type { MonthCardAmount } from '@/lib/home/monthCards';
import { ACCOUNT_HEAD_WORDS, STATEMENT_HEADS, TOTAL_WORD, VARIANCE_NOTE_WORDS } from '@/lib/home/statementCard';
import { LEDGER_LOADING_WORDS } from '@/lib/operations/ledger';

/** What the reads a card needs came to: still reading, failed — in the own words of each read that failed, in order — or what it draws. */
export type CardState<T> =
  | { readonly kind: 'reading' }
  | { readonly kind: 'failed'; readonly words: readonly string[] }
  | { readonly kind: 'ok'; readonly value: T };

/** A failed read in words — the Time tab's own failed line (LedgerSection.tsx), as the statement card drew it. */
export const REFUSED = 'mt-3 text-xs px-3 py-2 rounded border bg-red-50 border-red-200 text-red-800';
/** The reading line, as the statement card drew it. */
export const READING = 'mt-3 text-xs text-text-muted';

/** A P&L row's four columns: the name, then three money columns of the trip page's width (globals.css gives the row two). Exported (LINEDRILL-01, 2026-12-22): a line's entries are drawn on them (LineEntries.tsx). */
export const PNL_COLUMNS: CSSProperties = { gridTemplateColumns: 'minmax(0, 1fr) 96px 96px 96px' };
/** A cash flow's name column is at least this wide, in px (DASH-01, 2026-12-27: 140 until then). */
const NAME_MIN = 160;
/**
 * A cash flow's columns, for its count of heads (DASH-01, Alex, 2026-12-27): the name, at least NAME_MIN wide, then one column for each
 * head — never narrower than the widest figure it holds (max-content), and growing with the others where there is room to spare. Set once,
 * on the sheet (globals.css .ts-live-dash__sheet); every row is the sheet's subgrid, so a figure stands under its head in every row. Until
 * then a month was 96px wide whatever it held, and a least width for the whole was worked out beside it (MONEY_WIDTH, COLUMN_GAP — both gone).
 */
export const cashFlowColumnsOf = (heads: number): CSSProperties => ({ gridTemplateColumns: `minmax(${NAME_MIN}px, 1fr) repeat(${heads}, minmax(max-content, 1fr))` });

/** A P&L's money columns after its months (DASH-04, 2026-12-27): Budget, Actual and Variance. */
const PNL_PLACES = 3;
/** The shares of the room to spare that a P&L by month gives its names — each column of money takes one. */
const PNL_NAME_SHARE = 4;
/** The columns of a P&L by month, for its count of months: the name, at least NAME_MIN wide, then one for each month and for each of the three — never narrower than the widest figure it holds. Set once, on the sheet. */
export const pnlColumnsOf = (months: number): CSSProperties => ({ gridTemplateColumns: `minmax(${NAME_MIN}px, ${PNL_NAME_SHARE}fr) repeat(${months + PNL_PLACES}, minmax(max-content, 1fr))` });
/** The sheet's column of Budget (1), Actual (2) or Variance (3), after the name's and the months'. Exported: a line's entries stand in them (LineEntries.tsx). */
export const pnlPlaceColumn = (months: number, place: 1 | 2 | 3): number => 1 + months + place;
/**
 * The sheet of a P&L by month: the cash flow's (globals.css .ts-live-dash__sheet), its columns and each row's 10px apart, not 14 — a year is
 * fifteen columns of money, and at the card's own gap a year of four-digit months is wider than the card at its widest. Both gaps carry
 * Tailwind's important mark, as ShellBar.tsx's LAYER does: the stylesheet's own two rules outrank a plain utility. What is no row of the
 * sheet — a heading, a line's reading or its refusal — runs across all of it; a row's name is balanced over its lines.
 * Exported (DASH-05, 2026-12-27): with pnlColumnsOf and pnlPlaceColumn it is the three statements' one sheet — a cash flow by month
 * (CashFlowSheet, below) and a balance sheet by month (HomeBalanceSheets.tsx) stand on it, their own last columns in two of its three places.
 */
export const PNL_SHEET = 'ts-live-dash__sheet !gap-x-[10px] [&>div]:!gap-x-[10px] [&>p]:col-span-full [&>[data-line-entries]]:col-span-full [&>div>:first-child]:text-balance';

/** A card not drawn yet: reading, its one line; failed, one box for each read that failed. */
export function CardWords({ state, card }: { state: Exclude<CardState<unknown>, { readonly kind: 'ok' }>; card: string }) {
  if (state.kind === 'reading') return <div className={READING} data-card-reading={card}>{LEDGER_LOADING_WORDS}</div>;
  // DASH-04 (2026-12-27): keyed by its place too — the statements' read and the months' can fail in the same words.
  return <>{state.words.map((words, i) => <div key={`${i} ${words}`} className={REFUSED} data-card-failed={card}>{words}</div>)}</>;
}

/** A row's name: a line that opens draws › beside it, and a click opens and closes it; an account it opens into is set in. */
function RowName({ name, opens, open, onToggle, inner }: { name: string; opens: boolean; open: boolean; onToggle: () => void; inner: boolean }) {
  if (!opens) return <p className={inner ? 'ts-live-ledger__type pl-4' : 'ts-live-ledger__type'}>{name}</p>;
  return (
    // LINEDRILL-01 (2026-12-22): an account set in that opens (into its entries) stays set in — pl-4, as when it did not open.
    <button type="button" className={inner ? 'ts-live-ledger__type text-left pl-4' : 'ts-live-ledger__type text-left'} aria-expanded={open} onClick={onToggle} data-row-opens={open ? 'open' : 'closed'}>
      {name} <span aria-hidden="true" className={open ? 'inline-block rotate-90' : 'inline-block'}>›</span>
    </button>
  );
}

/**
 * A P&L figure, named by its column for a screen reader (the head row is hidden from one) — the statement card's StatementAmount.
 * DASH-01 (Alex, 2026-12-27): on the variance's column alone a figure wears its sign, by its cents — above nothing --up (it helps), below
 * nothing --down (it hurts), at nothing neither; Budget and Actual wear their own column's class whatever their sign; a blank wears --none.
 * DASH-04 (2026-12-27): a month's figure wears the amount's class alone — no column's, no sign's — and is named by its month's head.
 */
function PnlAmount({ head, column, amount }: { head: string; column: 'month' | 'budget' | 'actual' | 'versus'; amount: MonthCardAmount }) {
  const sign = amount.cents === null ? '' : amount.cents > 0 ? ' ts-live-ledger__amount--up' : amount.cents < 0 ? ' ts-live-ledger__amount--down' : '';
  const base = column === 'versus' ? `ts-live-ledger__amount${sign}` : column === 'month' ? 'ts-live-ledger__amount' : `ts-live-ledger__amount ts-live-ledger__amount--${column}`;
  return <p className={amount.cents === null ? `${base} ts-live-ledger__amount--none` : base} aria-label={`${head} ${amount.text}`}>{amount.text}</p>;
}

/** One P&L row — a line, or (`whole`) a total or the bottom line — and, opened, the accounts it opens into, or (LINEDRILL-01) the entries that make its Actual. DASH-04 (2026-12-27): `months` is its statement's heads — with none the row types its own four columns, as it did; with some it is the sheet's subgrid, its figure under each head between its name and its Budget. */
function PnlLine({ row, whole, inner, span, months }: { row: PnlRow; whole: boolean; inner: boolean; span: BooksSpan | null; months: readonly string[] }) {
  const [open, setOpen] = useState(false);
  const opens = row.opens.length > 0;
  // LINEDRILL-01 (2026-12-22): a line that carries the books lines behind its Actual, on a statement that holds a span, opens into their entries.
  const drills = row.books.length > 0 && span !== null;
  return (
    <>
      <div className={whole ? 'ts-live-ledger__row ts-live-ledger__row--whole' : 'ts-live-ledger__row'} style={months.length === 0 ? PNL_COLUMNS : undefined} data-pnl-row={row.name}>
        <RowName name={row.name} opens={opens || drills} open={open} onToggle={() => setOpen((was) => !was)} inner={inner} />
        {months.map((head, i) => <PnlAmount key={`${i} ${head}`} head={head} column="month" amount={row.months[i]} />)}
        <PnlAmount head={STATEMENT_HEADS.budget} column="budget" amount={row.budget} />
        <PnlAmount head={STATEMENT_HEADS.actual} column="actual" amount={row.actual} />
        <PnlAmount head={STATEMENT_HEADS.versus} column="versus" amount={row.versus} />
      </div>
      {opens && open && row.opens.map((account) => <PnlLine key={account.key} row={account} whole={false} inner span={span} months={months} />)}
      {!opens && drills && open && span !== null && <LineEntries row={row} span={span} inner={inner} />}
    </>
  );
}

/**
 * A P&L, a pane of its book's card (DASH-01, 2026-12-27: no box and no h3 of its own — its title is its button's): its four heads, the
 * first over the names; its headings, lines and totals in the leaf's order; then the one line that says how its Variance reads. Reading or
 * failed, the words' pane holds its words alone. Pure: its one state is which lines are open.
 * DASH-04 (2026-12-27): a statement that holds months is drawn on its sheet, below; one that holds none, as it was.
 */
export function ProfitAndLossCard({ state }: { state: CardState<ProfitAndLoss> }) {
  if (state.kind === 'ok' && state.value.months.length > 0) return <ProfitAndLossSheet statement={state.value} />;
  return (
    <div className={state.kind === 'ok' ? 'ts-live-dash__pane' : 'ts-live-dash__pane ts-live-dash__pane--words'} data-statement-card="pnl" data-card-state={state.kind}>
      {state.kind !== 'ok' ? (
        <CardWords state={state} card="pnl" />
      ) : (
        <>
          <div className="ts-live-ledger__row ts-live-ledger__row--head" style={PNL_COLUMNS} aria-hidden="true">
            <p className="ts-live-ledger__col ts-live-ledger__col--name">{ACCOUNT_HEAD_WORDS}</p>
            <p className="ts-live-ledger__col ts-live-ledger__col--budget">{STATEMENT_HEADS.budget}</p>
            <p className="ts-live-ledger__col">{STATEMENT_HEADS.actual}</p>
            <p className="ts-live-ledger__col ts-live-ledger__col--versus">{STATEMENT_HEADS.versus}</p>
          </div>
          {state.value.items.map((item, i) =>
            item.kind === 'label' ? (
              <p key={`label ${item.key}`} className={i === 0 ? 'ts-post-card__label ts-live-ledger__label ts-live-ledger__label--first' : 'ts-post-card__label ts-live-ledger__label'} data-pnl-label={item.name}>{item.name}</p>
            ) : (
              <PnlLine key={`row ${item.row.key}`} row={item.row} whole={item.kind === 'total'} inner={false} span={state.value.span} months={state.value.months} />
            ),
          )}
          <p className="ts-live-dash__note" data-pnl-note>{VARIANCE_NOTE_WORDS}</p>
        </>
      )}
    </div>
  );
}

/**
 * A P&L by month, a pane of its book's card (DASH-04, 2026-12-27): its scroll box, and in it ONE sheet — the columns set once, on it — holding
 * the head row (Account, each month over its own column, then Budget, Actual and Variance over theirs) and the statement's headings, lines and
 * totals, drawn as the card draws them; then, under the box, the one line that says how its Variance reads.
 */
function ProfitAndLossSheet({ statement }: { statement: ProfitAndLoss }) {
  const months = statement.months;
  return (
    <div className="ts-live-dash__pane" data-statement-card="pnl" data-card-state="ok">
      <div className="ts-live-dash__scroll" data-pnl-scroll>
        <div className={PNL_SHEET} style={pnlColumnsOf(months.length)} data-pnl-sheet={months.length}>
          <div className="ts-live-ledger__row ts-live-ledger__row--head" aria-hidden="true">
            <p className="ts-live-ledger__col ts-live-ledger__col--name">{ACCOUNT_HEAD_WORDS}</p>
            {months.map((head, i) => <p key={`${i} ${head}`} className="ts-live-ledger__col" style={{ gridColumn: i + 2 }} data-pnl-month={head}>{head}</p>)}
            <p className="ts-live-ledger__col" style={{ gridColumn: pnlPlaceColumn(months.length, 1) }}>{STATEMENT_HEADS.budget}</p>
            <p className="ts-live-ledger__col" style={{ gridColumn: pnlPlaceColumn(months.length, 2) }}>{STATEMENT_HEADS.actual}</p>
            <p className="ts-live-ledger__col ts-live-ledger__col--versus" style={{ gridColumn: pnlPlaceColumn(months.length, 3) }}>{STATEMENT_HEADS.versus}</p>
          </div>
          {statement.items.map((item, i) =>
            item.kind === 'label' ? (
              <p key={`label ${item.key}`} className={i === 0 ? 'ts-post-card__label ts-live-ledger__label ts-live-ledger__label--first' : 'ts-post-card__label ts-live-ledger__label'} data-pnl-label={item.name}>{item.name}</p>
            ) : (
              <PnlLine key={`row ${item.row.key}`} row={item.row} whole={item.kind === 'total'} inner={false} span={statement.span} months={months} />
            ),
          )}
        </div>
      </div>
      <p className="ts-live-dash__note" data-pnl-note>{VARIANCE_NOTE_WORDS}</p>
    </div>
  );
}

/**
 * A cash flow figure, named by its column for a screen reader: in in the house's green, out in its red, the start and the end unmarked.
 * DASH-05 (2026-12-27): a blank — a month the books were not read over — wears --none, as the P&L's blanks do; `column` is the sheet's column
 * a total by month stands in, and a figure handed none stands in the next one, as every figure did.
 */
function CashAmount({ head, figure, column }: { head: string; figure: CashFlowMonthFigure; column?: number }) {
  const tone = figure.tone === 'in' ? ' text-brand-green' : figure.tone === 'out' ? ' text-brand-red' : '';
  const blank = figure.cents === null ? ' ts-live-ledger__amount--none' : '';
  return <p className={`ts-live-ledger__amount${tone}${blank}`} style={column === undefined ? undefined : { gridColumn: column }} aria-label={`${head} ${figure.text}`} data-cash-tone={figure.tone === null ? 'none' : figure.tone}>{figure.text}</p>;
}

/** One cash flow row and, opened, the accounts it opens into. DASH-01 (2026-12-27): a row holds no style and is handed no columns — it is its sheet's subgrid (globals.css). */
function CashFlowLine({ row, heads, inner }: { row: CashFlowRow; heads: readonly string[]; inner: boolean }) {
  const [open, setOpen] = useState(false);
  const opens = row.opens.length > 0;
  return (
    <>
      <div className={row.whole ? 'ts-live-ledger__row ts-live-ledger__row--whole' : 'ts-live-ledger__row'} data-cash-flow-row={row.name}>
        <RowName name={row.name} opens={opens} open={open} onToggle={() => setOpen((was) => !was)} inner={inner} />
        {row.figures.map((figure, i) => <CashAmount key={`${i} ${heads[i]}`} head={heads[i]} figure={figure} />)}
      </div>
      {opens && open && row.opens.map((account) => <CashFlowLine key={account.key} row={account} heads={heads} inner />)}
    </>
  );
}

/** One row of a cash flow by month and, opened, the accounts it opens into (DASH-05, 2026-12-27): the same line on the P&L's sheet — a figure under each month, then its total in the second place after them, the first left empty. */
function CashFlowMonthLine({ row, months, inner }: { row: CashFlowMonthRow; months: readonly string[]; inner: boolean }) {
  const [open, setOpen] = useState(false);
  const opens = row.opens.length > 0;
  return (
    <>
      <div className={row.whole ? 'ts-live-ledger__row ts-live-ledger__row--whole' : 'ts-live-ledger__row'} data-cash-flow-row={row.name}>
        <RowName name={row.name} opens={opens} open={open} onToggle={() => setOpen((was) => !was)} inner={inner} />
        {months.map((head, i) => <CashAmount key={`${i} ${head}`} head={head} figure={row.months[i]} />)}
        <CashAmount head={TOTAL_WORD} figure={row.total} column={pnlPlaceColumn(months.length, 2)} />
      </div>
      {opens && open && row.opens.map((account) => <CashFlowMonthLine key={account.key} row={account} months={months} inner />)}
    </>
  );
}

/**
 * A cash flow, a pane of its book's card (DASH-01, 2026-12-27: no box and no h3 of its own — its title is its button's): its scroll box,
 * and in it ONE sheet — the columns set once, on it — holding the head row (Account, then each head over its own column) and the rows. With
 * no cash row or no books day, the leaf's words alone; reading or failed, its words alone — each in the words' pane, and no sheet drawn.
 * DASH-05 (2026-12-27): one that holds the dates' month columns is drawn on its sheet by month, below; every other, as it was.
 */
export function CashFlowCard({ state }: { state: CardState<CashFlow | CashFlowByMonth> }) {
  if (state.kind === 'ok' && 'months' in state.value) return <CashFlowSheet flow={state.value} />;
  const flow = state.kind === 'ok' && !('months' in state.value) ? state.value : null;
  const sheet = flow !== null && flow.nothing === null;
  return (
    <div className={sheet ? 'ts-live-dash__pane' : 'ts-live-dash__pane ts-live-dash__pane--words'} data-statement-card="cash-flow" data-card-state={state.kind}>
      {state.kind !== 'ok' && <CardWords state={state} card="cash-flow" />}
      {flow !== null && flow.nothing !== null && <p className="ts-post-card__text" data-cash-flow-nothing>{flow.nothing}</p>}
      {flow !== null && flow.nothing === null && (
        <div className="ts-live-dash__scroll" data-cash-flow-scroll>
          <div className="ts-live-dash__sheet" style={cashFlowColumnsOf(flow.heads.length)} data-cash-flow-sheet={flow.heads.length}>
            <div className="ts-live-ledger__row ts-live-ledger__row--head" aria-hidden="true">
              <p className="ts-live-ledger__col ts-live-ledger__col--name">{ACCOUNT_HEAD_WORDS}</p>
              {flow.heads.map((head, i) => <p key={`${i} ${head}`} className="ts-live-ledger__col" style={{ gridColumn: i + 2 }}>{head}</p>)}
            </div>
            {flow.rows.map((row) => <CashFlowLine key={row.key} row={row} heads={flow.heads} inner={false} />)}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * A cash flow by month, a pane of its book's card (DASH-05, 2026-12-27): its scroll box, and in it the P&L's one sheet — the columns set once,
 * on it — holding the head row (Account, each month over its own column, then Total over the second of the last three) and the rows.
 */
function CashFlowSheet({ flow }: { flow: CashFlowByMonth }) {
  const months = flow.months;
  return (
    <div className="ts-live-dash__pane" data-statement-card="cash-flow" data-card-state="ok">
      <div className="ts-live-dash__scroll" data-cash-flow-scroll>
        <div className={PNL_SHEET} style={pnlColumnsOf(months.length)} data-cash-flow-months={months.length}>
          <div className="ts-live-ledger__row ts-live-ledger__row--head" aria-hidden="true">
            <p className="ts-live-ledger__col ts-live-ledger__col--name">{ACCOUNT_HEAD_WORDS}</p>
            {months.map((head, i) => <p key={`${i} ${head}`} className="ts-live-ledger__col" style={{ gridColumn: i + 2 }}>{head}</p>)}
            <p className="ts-live-ledger__col" style={{ gridColumn: pnlPlaceColumn(months.length, 2) }}>{TOTAL_WORD}</p>
          </div>
          {flow.rows.map((row) => <CashFlowMonthLine key={row.key} row={row} months={months} inner={false} />)}
        </div>
      </div>
    </div>
  );
}
