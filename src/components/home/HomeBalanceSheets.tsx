'use client';

/**
 * HomeBalanceSheets — A BOOK'S BALANCE SHEET, DRAWN (WORTH-01, Alex, 2026-12-20; STATEMENTS-02, Alex, 2026-12-20): one pure
 * view the one statements component draws (HomeStatements.tsx) in each book's section — the second pane of the section's
 * one card since DASH-01 (2026-12-27); on the right of a Business book's section and under your cash flow in the Personal
 * one, until then. It reads nothing: every figure and every word is the leaf's
 * (src/lib/home/balanceSheetCard.ts balanceSheetCardsOf). Until STATEMENTS-02 this file was the section of the balance
 * sheets under the statement card — the cards side by side, each with its book's name as its eyebrow — with its own
 * boundary on /home and its one read of the books over the two days (readBalanceSheets, through useBalanceSheetsRead,
 * which the checks read through too); the one component holds that read now, once, for the cards and One truth.
 *
 * THE PANE (DASH-01, Alex, 2026-12-27): no box and no h3 of its own — its title, BALANCE_SHEET_TITLE, stands on its button
 * in the card, and the section's heading names the book; a card of its own (the statement cards' card) under that title
 * until then. Its heads — Account over the names (statementCard.ts ACCOUNT_HEAD_WORDS, new with DASH-01), then two (the
 * first column's day, then the second's), or the second alone when the first column's day is not before the second's (a
 * wholly future span); each group with its rows and, with two rows or more, its Total; then its last row (Your equity, or
 * Net worth). Reading or failed: the statements' words (CardWords), alone in the words' pane. The shell's own component:
 * no registry row.
 *
 * THE BALANCE SHEET BY MONTH (DASH-05, 2026-12-27): one that holds the dates' month columns (balanceSheetCard.ts
 * balanceSheetCardsByMonthOf) is drawn on the three statements' one sheet (BalanceSheetByMonth; HomeStatementCard.tsx PNL_SHEET,
 * pnlColumnsOf, pnlPlaceColumn), in the cash flow's own scroll box: a figure under each month's head, the books' through its last
 * day — a blank, in the ledger's class for one, in a month the books were not read over — then Start and Change in the first two
 * of the last three columns, and nothing in the third. A group's name is a line of the sheet, across all of it, and nothing stands
 * around its rows: a row is the sheet's subgrid only as the sheet's own child. The card of two days, or of one, is drawn as it was.
 * DASH-07 (2027-01-01): the pane of this file is drawn by nothing, until a step of its own takes it out (the page draws HomeReport.tsx).
 */
import { Fragment, type CSSProperties } from 'react';
import { CardWords, PNL_SHEET, pnlColumnsOf, pnlPlaceColumn, type CardState } from '@/components/home/HomeStatementCard';
import {
  CHANGE_WORD, START_WORD, type BalanceSheetCard, type BalanceSheetCardRow, type BalanceSheetCards, type BalanceSheetMonthCard, type BalanceSheetMonthCards, type BalanceSheetMonthRow,
} from '@/lib/home/balanceSheetCard';
import type { MonthCardAmount } from '@/lib/home/monthCards';
import { ACCOUNT_HEAD_WORDS } from '@/lib/home/statementCard';

/** What a balance sheet card draws: the cards' heads (the first null with one column) and its card. */
export interface BalanceSheetView {
  readonly heads: BalanceSheetCards['heads'];
  readonly card: BalanceSheetCard;
}

/** What a balance sheet by month draws (DASH-05, 2026-12-27): the month columns' heads and its card. */
export interface BalanceSheetMonthView {
  readonly heads: BalanceSheetMonthCards['heads'];
  readonly card: BalanceSheetMonthCard;
}

/** Whether a balance sheet is one by month: its heads are the month columns'. */
const isByMonth = (view: BalanceSheetView | BalanceSheetMonthView): view is BalanceSheetMonthView => 'months' in view.heads;

/** A row with one money column (the trip page's width) — globals.css gives the row two, which a card of two columns keeps. */
const ONE_COLUMN: CSSProperties = { gridTemplateColumns: 'minmax(0, 1fr) 96px' };

/** A figure, named by its column for a screen reader (the head row is hidden from one). DASH-05 (2026-12-27): a blank — a month the books were not read over — wears --none. */
function SheetAmount({ head, amount }: { head: string; amount: MonthCardAmount }) {
  return <p className={amount.cents === null ? 'ts-live-ledger__amount ts-live-ledger__amount--none' : 'ts-live-ledger__amount'} aria-label={`${head} ${amount.text}`}>{amount.text}</p>;
}

/** One row: its name and its figures — an account or a book's line, or (`whole`) a total or the card's last row. */
function SheetRow({ row, heads, whole }: { row: BalanceSheetCardRow; heads: BalanceSheetCards['heads']; whole: boolean }) {
  return (
    <div className={whole ? 'ts-live-ledger__row ts-live-ledger__row--whole' : 'ts-live-ledger__row'} style={heads.first === null ? ONE_COLUMN : undefined} data-balance-sheet-row={row.name}>
      <p className="ts-live-ledger__type">{row.name}</p>
      {heads.first !== null && row.first !== null && <SheetAmount head={heads.first} amount={row.first} />}
      <SheetAmount head={heads.second} amount={row.second} />
    </div>
  );
}

/** One row by month (DASH-05, 2026-12-27): its name, its balance under each month's head, then its start and its change — the sheet's subgrid, with no style of its own. */
function MonthsRow({ row, months, whole }: { row: BalanceSheetMonthRow; months: readonly string[]; whole: boolean }) {
  return (
    <div className={whole ? 'ts-live-ledger__row ts-live-ledger__row--whole' : 'ts-live-ledger__row'} data-balance-sheet-row={row.name}>
      <p className="ts-live-ledger__type">{row.name}</p>
      {months.map((head, i) => <SheetAmount key={`${i} ${head}`} head={head} amount={row.months[i]} />)}
      <SheetAmount head={START_WORD} amount={row.start} />
      <SheetAmount head={CHANGE_WORD} amount={row.change} />
    </div>
  );
}

/**
 * A balance sheet by month, a pane of its book's card (DASH-05, 2026-12-27): its scroll box, and in it the P&L's one sheet — the columns set
 * once, on it — holding the head row (Account, each month over its own column, then Start and Change over the first two of the last three),
 * each group's name, rows and Total, and the last row.
 */
function BalanceSheetByMonth({ view }: { view: BalanceSheetMonthView }) {
  const { heads: { months }, card } = view;
  return (
    <div className="ts-live-dash__pane" data-statement-card="balance-sheet" data-card-state="ok" data-balance-sheet-card={card.key}>
      <div className="ts-live-dash__scroll" data-balance-sheet-scroll>
        <div className={PNL_SHEET} style={pnlColumnsOf(months.length)} data-balance-sheet-months={months.length}>
          <div className="ts-live-ledger__row ts-live-ledger__row--head" aria-hidden="true">
            <p className="ts-live-ledger__col ts-live-ledger__col--name">{ACCOUNT_HEAD_WORDS}</p>
            {months.map((head, i) => <p key={`${i} ${head}`} className="ts-live-ledger__col" style={{ gridColumn: i + 2 }}>{head}</p>)}
            <p className="ts-live-ledger__col" style={{ gridColumn: pnlPlaceColumn(months.length, 1) }}>{START_WORD}</p>
            <p className="ts-live-ledger__col" style={{ gridColumn: pnlPlaceColumn(months.length, 2) }}>{CHANGE_WORD}</p>
          </div>
          {card.groups.map((group, g) => (
            <Fragment key={group.name}>
              <p className={g === 0 ? 'ts-post-card__label ts-live-ledger__label ts-live-ledger__label--first' : 'ts-post-card__label ts-live-ledger__label'} data-balance-sheet-group={group.name}>{group.name}</p>
              {group.rows.map((row) => <MonthsRow key={row.key} row={row} months={months} whole={false} />)}
              {group.total !== null && <MonthsRow row={group.total} months={months} whole />}
            </Fragment>
          ))}
          <MonthsRow row={card.bottom} months={months} whole />
        </div>
      </div>
    </div>
  );
}

/** A balance sheet, a pane of its book's card (DASH-01, 2026-12-27: no box and no h3 of its own): its heads, the first over the names; each group with its rows and its Total; and its last row. Reading or failed, the words' pane holds its words alone. Pure: no state, no read. DASH-05 (2026-12-27): one by month is drawn on its sheet, above; one of two days or of one, as it was. */
export function BalanceSheetCardView({ state }: { state: CardState<BalanceSheetView | BalanceSheetMonthView> }) {
  const view = state.kind === 'ok' ? state.value : null;
  if (view !== null && isByMonth(view)) return <BalanceSheetByMonth view={view} />;
  return (
    <div className={view !== null ? 'ts-live-dash__pane' : 'ts-live-dash__pane ts-live-dash__pane--words'} data-statement-card="balance-sheet" data-card-state={state.kind} data-balance-sheet-card={view !== null ? view.card.key : undefined}>
      {state.kind !== 'ok' && <CardWords state={state} card="balance-sheet" />}
      {view !== null && (
        <>
          <div className="ts-live-ledger__row ts-live-ledger__row--head" style={view.heads.first === null ? ONE_COLUMN : undefined} aria-hidden="true">
            <p className="ts-live-ledger__col ts-live-ledger__col--name">{ACCOUNT_HEAD_WORDS}</p>
            {view.heads.first !== null && <p className="ts-live-ledger__col ts-live-ledger__col--budget">{view.heads.first}</p>}
            <p className={view.heads.first === null ? 'ts-live-ledger__col ts-live-ledger__col--budget' : 'ts-live-ledger__col'}>{view.heads.second}</p>
          </div>
          {view.card.groups.map((group, g) => (
            <div key={group.name} data-balance-sheet-group={group.name}>
              <p className={g === 0 ? 'ts-post-card__label ts-live-ledger__label ts-live-ledger__label--first' : 'ts-post-card__label ts-live-ledger__label'}>{group.name}</p>
              {group.rows.map((row) => <SheetRow key={row.key} row={row} heads={view.heads} whole={false} />)}
              {group.total !== null && <SheetRow row={group.total} heads={view.heads} whole />}
            </div>
          ))}
          <SheetRow row={view.card.bottom} heads={view.heads} whole />
        </>
      )}
    </div>
  );
}
