'use client';

/**
 * HomeBalanceSheets — A BOOK'S BALANCE SHEET, DRAWN (WORTH-01, Alex, 2026-12-20; STATEMENTS-02, Alex, 2026-12-20): one pure
 * view the one statements component draws (HomeStatements.tsx) in each book's section — on the right of a Business book's,
 * under your cash flow in the Personal section. It reads nothing: every figure and every word is the leaf's
 * (src/lib/home/balanceSheetCard.ts balanceSheetCardsOf). Until STATEMENTS-02 this file was the section of the balance
 * sheets under the statement card — the cards side by side, each with its book's name as its eyebrow — with its own
 * boundary on /home and its one read of the books over the two days (readBalanceSheets, through useBalanceSheetsRead,
 * which the checks read through too); the one component holds that read now, once, for the cards and One truth.
 *
 * THE CARD: the statement cards' card (HomeStatementCard.tsx), BALANCE_SHEET_TITLE its title in the card at its top — no
 * eyebrow: the section's chip names the book. Then its heads — two (the first column's day, then the second's), or the
 * second alone when the first column's day is not before the second's (a wholly future span); each group with its rows
 * and, with two rows or more, its Total; then its last row (Your equity, or Net worth). Reading or failed: the statement
 * cards' words (CardWords). The shell's own component: no registry row.
 */
import type { CSSProperties } from 'react';
import { CardWords, type CardState } from '@/components/home/HomeStatementCard';
import { BALANCE_SHEET_TITLE, type BalanceSheetCard, type BalanceSheetCardRow, type BalanceSheetCards } from '@/lib/home/balanceSheetCard';
import type { MonthCardAmount } from '@/lib/home/monthCards';

/** What a balance sheet card draws: the cards' heads (the first null with one column) and its card. */
export interface BalanceSheetView {
  readonly heads: BalanceSheetCards['heads'];
  readonly card: BalanceSheetCard;
}

/** A row with one money column (the trip page's width) — globals.css gives the row two, which a card of two columns keeps. */
const ONE_COLUMN: CSSProperties = { gridTemplateColumns: 'minmax(0, 1fr) 96px' };

/** A figure, named by its column for a screen reader (the head row is hidden from one). */
function SheetAmount({ head, amount }: { head: string; amount: MonthCardAmount }) {
  return <p className="ts-live-ledger__amount" aria-label={`${head} ${amount.text}`}>{amount.text}</p>;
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

/** A balance sheet: its title in the card, then its heads, each group with its rows and its Total, and its last row. Pure: no state, no read. */
export function BalanceSheetCardView({ state }: { state: CardState<BalanceSheetView> }) {
  return (
    <div className="ts-post-card ts-post-card--stack" data-statement-card="balance-sheet" data-card-state={state.kind} data-balance-sheet-card={state.kind === 'ok' ? state.value.card.key : undefined}>
      <h3 className="ts-post-card__title">{BALANCE_SHEET_TITLE}</h3>
      {state.kind !== 'ok' ? (
        <CardWords state={state} card="balance-sheet" />
      ) : (
        <>
          <div className="ts-live-ledger__row ts-live-ledger__row--head" style={state.value.heads.first === null ? ONE_COLUMN : undefined} aria-hidden="true">
            {state.value.heads.first !== null && <p className="ts-live-ledger__col ts-live-ledger__col--budget">{state.value.heads.first}</p>}
            <p className={state.value.heads.first === null ? 'ts-live-ledger__col ts-live-ledger__col--budget' : 'ts-live-ledger__col'}>{state.value.heads.second}</p>
          </div>
          {state.value.card.groups.map((group, g) => (
            <div key={group.name} data-balance-sheet-group={group.name}>
              <p className={g === 0 ? 'ts-post-card__label ts-live-ledger__label ts-live-ledger__label--first' : 'ts-post-card__label ts-live-ledger__label'}>{group.name}</p>
              {group.rows.map((row) => <SheetRow key={row.key} row={row} heads={state.value.heads} whole={false} />)}
              {group.total !== null && <SheetRow row={group.total} heads={state.value.heads} whole />}
            </div>
          ))}
          <SheetRow row={state.value.card.bottom} heads={state.value.heads} whole />
        </>
      )}
    </div>
  );
}
