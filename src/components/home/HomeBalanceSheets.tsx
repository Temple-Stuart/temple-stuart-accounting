'use client';

/**
 * HomeBalanceSheets — THE BALANCE SHEETS ON /home, FROM THE BOOKS (WORTH-01, Alex, 2026-12-20): under the Business book's
 * profit and loss (HomeStatementCard.tsx), the LLC's balance sheet — one card per Business book — and the owner's, side by
 * side; one column on a phone (the month cards' grid, globals.css .ts-post-costs).
 *
 * THE DATES: the one Dates bar's pair (HomeDatesBar.tsx) — ?from=&to= (homeDates.ts HOME_DATE_PARAMS), read here through
 * useSearchParams by the one rule for the page's dates (homeDatePairOf, homeDatesOf), as the statement card reads it; with
 * neither param, today's month. Today is the browser's, read on mount (localToday) — never during the server render; nothing
 * is drawn before it is known. Dates the rule refuses: the section says the rule's own words and reads nothing — never a
 * figure.
 *
 * THE READ is ONE: readBalanceSheets over the two days (balanceSheetCard.ts balanceSheetDaysOf — the books through the day
 * before the bar's first day, and through its last day or today, whichever comes first), through its reader
 * (balanceSheetReads.ts). No reader and no network call of its own. The answer is held with the days it answered and handed
 * back only under them; until then the section is reading (LEDGER_LOADING_WORDS, as the statement card draws it). A failed
 * read — or an answer the leaf refuses by name — is said in its own words: never a zero.
 *
 * THE CARDS are balanceSheetCardsOf's (src/lib/home/balanceSheetCard.ts — every figure the books', every word the leaf's),
 * drawn by BalanceSheetsView, which is pure, in the statement card's classes: each card its eyebrow and its title, then in
 * the card the two heads, each group with its rows and — with two rows or more — its Total, and the card's last row (Your
 * equity, or Net worth). The shell's own component, as the statement card is: no registry row.
 */
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { readBalanceSheets } from '@/components/home/balanceSheetReads';
import type { Read } from '@/components/workbench/operations/week/weekReads';
import {
  BALANCE_SHEET_TITLE, BalanceSheetCardError, balanceSheetCardsOf, balanceSheetDaysOf,
  type BalanceSheetCard, type BalanceSheetCardRow, type BalanceSheetCards, type BalanceSheetRead,
} from '@/lib/home/balanceSheetCard';
import { homeDatePairOf, homeDatesOf, type HomeDates } from '@/lib/home/homeDates';
import type { MonthCardAmount } from '@/lib/home/monthCards';
import { statementFailedWords } from '@/lib/home/statementCard';
import { localToday } from '@/lib/localToday';
import { LEDGER_LOADING_WORDS } from '@/lib/operations/ledger';

/** What the section's one read came to: its dates refused (nothing read, the rule's words), still reading, failed in words, or its cards. */
export type BalanceSheetsState =
  | { readonly kind: 'refused'; readonly words: readonly string[] }
  | { readonly kind: 'reading' }
  | { readonly kind: 'failed'; readonly words: readonly string[] }
  | { readonly kind: 'ok'; readonly cards: BalanceSheetCards };

/** A failed read in words — the statement card's own box (HomeStatementCard.tsx REFUSED). */
const REFUSED = 'mt-3 text-xs px-3 py-2 rounded border bg-red-50 border-red-200 text-red-800';

/** A figure, named by its column for a screen reader (the head row is hidden from one). */
function SheetAmount({ head, amount }: { head: string; amount: MonthCardAmount }) {
  return <p className="ts-live-ledger__amount" aria-label={`${head} ${amount.text}`}>{amount.text}</p>;
}

/** One row: its name and its two figures — an account or a book's line, or (`whole`) a total or the card's last row. */
function SheetRow({ row, heads, whole }: { row: BalanceSheetCardRow; heads: BalanceSheetCards['heads']; whole: boolean }) {
  return (
    <div className={whole ? 'ts-live-ledger__row ts-live-ledger__row--whole' : 'ts-live-ledger__row'} data-balance-sheet-row={row.name}>
      <p className="ts-live-ledger__type">{row.name}</p>
      <SheetAmount head={heads.first} amount={row.first} />
      <SheetAmount head={heads.second} amount={row.second} />
    </div>
  );
}

/** One card: its eyebrow and its title, then in the card the two heads, each group with its rows and its Total, and its last row. */
function SheetCard({ card, heads }: { card: BalanceSheetCard; heads: BalanceSheetCards['heads'] }) {
  return (
    <div data-balance-sheet-card={card.key}>
      <p className="ts-post-section__eyebrow">{card.eyebrow}</p>
      <h2 className="ts-post-section__title">{card.title}</h2>
      <div className="ts-post-card ts-post-card--stack">
        <div className="ts-live-ledger__row ts-live-ledger__row--head" aria-hidden="true">
          <p className="ts-live-ledger__col ts-live-ledger__col--budget">{heads.first}</p>
          <p className="ts-live-ledger__col">{heads.second}</p>
        </div>
        {card.groups.map((group, g) => (
          <div key={group.name} data-balance-sheet-group={group.name}>
            <p className={g === 0 ? 'ts-post-card__label ts-live-ledger__label ts-live-ledger__label--first' : 'ts-post-card__label ts-live-ledger__label'}>{group.name}</p>
            {group.rows.map((row) => <SheetRow key={row.key} row={row} heads={heads} whole={false} />)}
            {group.total !== null && <SheetRow row={group.total} heads={heads} whole />}
          </div>
        ))}
        <SheetRow row={card.bottom} heads={heads} whole />
      </div>
    </div>
  );
}

/**
 * The section, drawn: its cards side by side in the month cards' grid — or, reading, refused or failed, one box under the
 * title with that state's words. Pure: no state, no read.
 */
export function BalanceSheetsView({ state }: { state: BalanceSheetsState }) {
  return (
    <section aria-label={BALANCE_SHEET_TITLE} data-home-balance-sheets data-balance-sheets-state={state.kind}>
      <div className="ts-live">
        <div className="ts-post-costs">
          {state.kind === 'ok' ? (
            state.cards.cards.map((card) => <SheetCard key={card.key} card={card} heads={state.cards.heads} />)
          ) : (
            <div>
              <h2 className="ts-post-section__title">{BALANCE_SHEET_TITLE}</h2>
              <div className="ts-post-card ts-post-card--stack">
                {state.kind === 'reading' && <div className="mt-3 text-xs text-text-muted" data-balance-sheets-reading>{LEDGER_LOADING_WORDS}</div>}
                {state.kind !== 'reading' && state.words.map((words) => <div key={words} className={REFUSED} data-balance-sheets-failed>{words}</div>)}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * What the section's read came to, for the page's dates and today: refused dates read nothing and are said in the rule's own
 * words; until the read has answered under its days the section is reading; a failed read, in its own words; otherwise the
 * leaf's cards — an answer the leaf refuses by name (BalanceSheetCardError) is said in those words, never drawn.
 */
export function balanceSheetsStateOf(dates: HomeDates, today: string, read: Read<BalanceSheetRead> | null): BalanceSheetsState {
  const span = dates.read;
  if (span === null) return { kind: 'refused', words: dates.refusals };
  if (read === null) return { kind: 'reading' };
  if (!read.ok) return { kind: 'failed', words: [read.words] };
  try {
    return { kind: 'ok', cards: balanceSheetCardsOf(read.value, balanceSheetDaysOf(span, today)) };
  } catch (error) {
    if (error instanceof BalanceSheetCardError) return { kind: 'failed', words: [statementFailedWords(error.message)] };
    throw error;
  }
}

/** THE READ OF THE BOOKS over a list of days. It hangs on the days alone; an answer is held with the days it answered, and handed back only under them. The checks read through it too (HomeChecks.tsx). */
export function useBalanceSheetsRead(days: readonly string[] | null): Read<BalanceSheetRead> | null {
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

export default function HomeBalanceSheets() {
  const search = useSearchParams();
  const [today, setToday] = useState<string | null>(null);

  // The browser's today, read on mount — never during the server render (the statement card's own rule, HomeStatementCard.tsx).
  useEffect(() => {
    setToday(localToday());
  }, []);

  // The page's one pair, as the address holds it — the Dates bar writes it (HomeDatesBar.tsx); the section keeps no copy and writes nothing.
  const dates = today === null ? null : homeDatesOf(homeDatePairOf(search), today);
  const span = dates === null ? null : dates.read;
  // One read — the books through the two days.
  const read = useBalanceSheetsRead(today === null || span === null ? null : balanceSheetDaysOf(span, today).asked);

  // Nothing is drawn before the day is known: the server render does not guess the browser's today.
  if (today === null || dates === null) return null;
  return <BalanceSheetsView state={balanceSheetsStateOf(dates, today, read)} />;
}
