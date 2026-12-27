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
 * THE CASH FLOW: its heads (Account, a month's three letters, then Total), then its rows — Cash at the start, the month's
 *   money (in + and out −, each wearing its tone's class as before — tailwind.config.ts brand — and naming its tone,
 *   data-cash-tone), Cash at the end whole; the line of other money in and out opens as a cost line does. DASH-01
 *   (2026-12-27): its rows stand on ONE sheet of columns (cashFlowColumnsOf, set once, on the sheet — no row holds a
 *   style): the name at least 160px, then a column for each head, never narrower than the widest figure it holds, all
 *   of them growing together where there is room to spare — so every month of the dates shows at once where the card
 *   has the room, and the sheet scrolls sideways inside the card, never the page, where it has not. Until then a month
 *   was 96px whatever it held, the name at least 140px, and every row typed the columns for itself.
 * The shell's own component, as the statement card was: no registry row.
 */
import { useState, type CSSProperties } from 'react';
import { LineEntries } from '@/components/home/LineEntries';
import type { BooksSpan, CashFlow, CashFlowFigure, CashFlowRow, PnlRow, ProfitAndLoss } from '@/lib/home/homeStatements';
import type { MonthCardAmount } from '@/lib/home/monthCards';
import { ACCOUNT_HEAD_WORDS, STATEMENT_HEADS, VARIANCE_NOTE_WORDS } from '@/lib/home/statementCard';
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

/** A card not drawn yet: reading, its one line; failed, one box for each read that failed. */
export function CardWords({ state, card }: { state: Exclude<CardState<unknown>, { readonly kind: 'ok' }>; card: string }) {
  if (state.kind === 'reading') return <div className={READING} data-card-reading={card}>{LEDGER_LOADING_WORDS}</div>;
  return <>{state.words.map((words) => <div key={words} className={REFUSED} data-card-failed={card}>{words}</div>)}</>;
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
 */
function PnlAmount({ head, column, amount }: { head: string; column: 'budget' | 'actual' | 'versus'; amount: MonthCardAmount }) {
  const sign = amount.cents === null ? '' : amount.cents > 0 ? ' ts-live-ledger__amount--up' : amount.cents < 0 ? ' ts-live-ledger__amount--down' : '';
  const base = column === 'versus' ? `ts-live-ledger__amount${sign}` : `ts-live-ledger__amount ts-live-ledger__amount--${column}`;
  return <p className={amount.cents === null ? `${base} ts-live-ledger__amount--none` : base} aria-label={`${head} ${amount.text}`}>{amount.text}</p>;
}

/** One P&L row — a line, or (`whole`) a total or the bottom line — and, opened, the accounts it opens into, or (LINEDRILL-01) the entries that make its Actual. */
function PnlLine({ row, whole, inner, span }: { row: PnlRow; whole: boolean; inner: boolean; span: BooksSpan | null }) {
  const [open, setOpen] = useState(false);
  const opens = row.opens.length > 0;
  // LINEDRILL-01 (2026-12-22): a line that carries the books lines behind its Actual, on a statement that holds a span, opens into their entries.
  const drills = row.books.length > 0 && span !== null;
  return (
    <>
      <div className={whole ? 'ts-live-ledger__row ts-live-ledger__row--whole' : 'ts-live-ledger__row'} style={PNL_COLUMNS} data-pnl-row={row.name}>
        <RowName name={row.name} opens={opens || drills} open={open} onToggle={() => setOpen((was) => !was)} inner={inner} />
        <PnlAmount head={STATEMENT_HEADS.budget} column="budget" amount={row.budget} />
        <PnlAmount head={STATEMENT_HEADS.actual} column="actual" amount={row.actual} />
        <PnlAmount head={STATEMENT_HEADS.versus} column="versus" amount={row.versus} />
      </div>
      {opens && open && row.opens.map((account) => <PnlLine key={account.key} row={account} whole={false} inner span={span} />)}
      {!opens && drills && open && span !== null && <LineEntries row={row} span={span} inner={inner} />}
    </>
  );
}

/**
 * A P&L, a pane of its book's card (DASH-01, 2026-12-27: no box and no h3 of its own — its title is its button's): its four heads, the
 * first over the names; its headings, lines and totals in the leaf's order; then the one line that says how its Variance reads. Reading or
 * failed, the words' pane holds its words alone. Pure: its one state is which lines are open.
 */
export function ProfitAndLossCard({ state }: { state: CardState<ProfitAndLoss> }) {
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
              <PnlLine key={`row ${item.row.key}`} row={item.row} whole={item.kind === 'total'} inner={false} span={state.value.span} />
            ),
          )}
          <p className="ts-live-dash__note" data-pnl-note>{VARIANCE_NOTE_WORDS}</p>
        </>
      )}
    </div>
  );
}

/** A cash flow figure, named by its column for a screen reader: in in the house's green, out in its red, the start and the end unmarked. */
function CashAmount({ head, figure }: { head: string; figure: CashFlowFigure }) {
  const tone = figure.tone === 'in' ? ' text-brand-green' : figure.tone === 'out' ? ' text-brand-red' : '';
  return <p className={`ts-live-ledger__amount${tone}`} aria-label={`${head} ${figure.text}`} data-cash-tone={figure.tone === null ? 'none' : figure.tone}>{figure.text}</p>;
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

/**
 * A cash flow, a pane of its book's card (DASH-01, 2026-12-27: no box and no h3 of its own — its title is its button's): its scroll box,
 * and in it ONE sheet — the columns set once, on it — holding the head row (Account, then each head over its own column) and the rows. With
 * no cash row or no books day, the leaf's words alone; reading or failed, its words alone — each in the words' pane, and no sheet drawn.
 */
export function CashFlowCard({ state }: { state: CardState<CashFlow> }) {
  const flow = state.kind === 'ok' ? state.value : null;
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
