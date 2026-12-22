'use client';

/**
 * HomeStatementCard — A BOOK'S P&L AND ITS CASH FLOW, DRAWN (STATEMENTS-02, Alex, 2026-12-20): two pure views the one
 * statements component draws (HomeStatements.tsx) — in each Business book's section its P&L, then its cash flow; in the
 * Personal section your P&L, and your cash flow beside it. They read nothing: every figure and every word is the leaf's
 * (src/lib/home/homeStatements.ts). Until STATEMENTS-02 this file was the Business book's profit and loss card
 * (STATEMENTS-01, Alex, 2026-12-20): its section's eyebrow, title and intro, the card's two reads (the Time tab's and the
 * Business book's income statement) and its own boundary on /home; its leaf (statementCard.ts statementCardOf) stays, drawn
 * nowhere.
 *
 * A CARD is the statement card's card (globals.css .ts-post-card), its title in the card at its top (PNL_TITLE,
 * CASH_FLOW_TITLE), then the trip page's ledger rows (.ts-live-ledger__row, which holds two money columns — each row here
 * sets its own: three on a P&L, one per head on a cash flow). Reading: LEDGER_LOADING_WORDS, as the Time tab draws it
 * (LedgerSection.tsx); failed: one box for each read that failed, in its own words — never a figure. No intro, no
 * sub-labels, no notes.
 * THE P&L: its three heads (statementCard.ts STATEMENT_HEADS — Budget · Actual · vs Budget); each heading (a family,
 *   "Costs", a group of yours) as the statement card drew a group's name; each line; each total and bottom line whole. A
 *   line that opens — a cost group, a Trading book — draws › beside its name: a click opens it into its accounts and closes
 *   it again (React state only: no storage, no URL). LINEDRILL-01 (Alex, 2026-12-22): so does a line that carries the books
 *   lines behind its Actual (PnlRow.books) on a statement that holds a span (ProfitAndLoss.span) — opened, it mounts
 *   LineEntries (LineEntries.tsx) under itself, which reads the entries that make its Actual and draws them set in; an
 *   account under a cost group or a Trading book opens the same way, its entries set in once more. This file still reads
 *   nothing.
 * THE CASH FLOW: its heads (a month's three letters, then Total), then its rows — Cash at the start, the month's money (in
 *   + in the house's green, out − in its red: tailwind.config.ts brand), Cash at the end whole; "Other in and out" opens as
 *   a cost line does. Many months scroll sideways inside the card, never the page.
 * The shell's own component, as the statement card was: no registry row.
 */
import { useState, type CSSProperties } from 'react';
import { LineEntries } from '@/components/home/LineEntries';
import {
  CASH_FLOW_TITLE, PNL_TITLE,
  type BooksSpan, type CashFlow, type CashFlowFigure, type CashFlowRow, type PnlRow, type ProfitAndLoss,
} from '@/lib/home/homeStatements';
import type { MonthCardAmount } from '@/lib/home/monthCards';
import { STATEMENT_HEADS } from '@/lib/home/statementCard';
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
/** A cash flow's columns: the name, at least NAME_MIN wide, then one money column per head of the trip page's width — with the row's gap (globals.css .ts-live-ledger__row column-gap) what one column takes. */
const NAME_MIN = 140;
const MONEY_WIDTH = 96;
const COLUMN_GAP = 14;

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

/** A P&L figure, named by its column for a screen reader (the head row is hidden from one) — the statement card's StatementAmount. */
function PnlAmount({ head, column, amount }: { head: string; column: 'budget' | 'actual' | 'versus'; amount: MonthCardAmount }) {
  const base = column === 'versus' ? 'ts-live-ledger__amount' : `ts-live-ledger__amount ts-live-ledger__amount--${column}`;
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

/** A P&L: its title in the card, then its three heads, its headings, lines and totals in the leaf's order. Pure: its one state is which lines are open. */
export function ProfitAndLossCard({ state }: { state: CardState<ProfitAndLoss> }) {
  return (
    <div className="ts-post-card ts-post-card--stack" data-statement-card="pnl" data-card-state={state.kind}>
      <h3 className="ts-post-card__title">{PNL_TITLE}</h3>
      {state.kind !== 'ok' ? (
        <CardWords state={state} card="pnl" />
      ) : (
        <>
          <div className="ts-live-ledger__row ts-live-ledger__row--head" style={PNL_COLUMNS} aria-hidden="true">
            <p className="ts-live-ledger__col ts-live-ledger__col--budget">{STATEMENT_HEADS.budget}</p>
            <p className="ts-live-ledger__col">{STATEMENT_HEADS.actual}</p>
            <p className="ts-live-ledger__col">{STATEMENT_HEADS.versus}</p>
          </div>
          {state.value.items.map((item, i) =>
            item.kind === 'label' ? (
              <p key={`label ${item.key}`} className={i === 0 ? 'ts-post-card__label ts-live-ledger__label ts-live-ledger__label--first' : 'ts-post-card__label ts-live-ledger__label'} data-pnl-label={item.name}>{item.name}</p>
            ) : (
              <PnlLine key={`row ${item.row.key}`} row={item.row} whole={item.kind === 'total'} inner={false} span={state.value.span} />
            ),
          )}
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

/** One cash flow row and, opened, the accounts it opens into. */
function CashFlowLine({ row, heads, columns, inner }: { row: CashFlowRow; heads: readonly string[]; columns: CSSProperties; inner: boolean }) {
  const [open, setOpen] = useState(false);
  const opens = row.opens.length > 0;
  return (
    <>
      <div className={row.whole ? 'ts-live-ledger__row ts-live-ledger__row--whole' : 'ts-live-ledger__row'} style={columns} data-cash-flow-row={row.name}>
        <RowName name={row.name} opens={opens} open={open} onToggle={() => setOpen((was) => !was)} inner={inner} />
        {row.figures.map((figure, i) => <CashAmount key={`${i} ${heads[i]}`} head={heads[i]} figure={figure} />)}
      </div>
      {opens && open && row.opens.map((account) => <CashFlowLine key={account.key} row={account} heads={heads} columns={columns} inner />)}
    </>
  );
}

/** A cash flow: its title in the card, then its heads and its rows — or, with no cash row or no books day, the leaf's words alone. Its months scroll sideways inside the card. */
export function CashFlowCard({ state }: { state: CardState<CashFlow> }) {
  const flow = state.kind === 'ok' ? state.value : null;
  const columns: CSSProperties | null = flow === null ? null : { gridTemplateColumns: `minmax(${NAME_MIN}px, 1fr) repeat(${flow.heads.length}, ${MONEY_WIDTH}px)` };
  return (
    <div className="ts-post-card ts-post-card--stack" data-statement-card="cash-flow" data-card-state={state.kind}>
      <h3 className="ts-post-card__title">{CASH_FLOW_TITLE}</h3>
      {state.kind !== 'ok' && <CardWords state={state} card="cash-flow" />}
      {flow !== null && flow.nothing !== null && <p className="ts-post-card__text" data-cash-flow-nothing>{flow.nothing}</p>}
      {flow !== null && flow.nothing === null && columns !== null && (
        <div className="overflow-x-auto" data-cash-flow-scroll>
          <div style={{ minWidth: NAME_MIN + flow.heads.length * (MONEY_WIDTH + COLUMN_GAP) }}>
            <div className="ts-live-ledger__row ts-live-ledger__row--head" style={columns} aria-hidden="true">
              {flow.heads.map((head, i) => <p key={`${i} ${head}`} className="ts-live-ledger__col" style={{ gridColumn: i + 2 }}>{head}</p>)}
            </div>
            {flow.rows.map((row) => <CashFlowLine key={row.key} row={row} heads={flow.heads} columns={columns} inner={false} />)}
          </div>
        </div>
      )}
    </div>
  );
}
