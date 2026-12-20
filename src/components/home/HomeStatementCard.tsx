'use client';

/**
 * HomeStatementCard — THE BUSINESS BOOK'S PROFIT AND LOSS on /home (STATEMENTS-01, Alex, 2026-12-20): one card, under the
 * compare cards, in the place of the Business month card (HomeMonthCards.tsx's default component — the month of the day
 * card's day, from the Budget report's year answer, until then).
 *
 * THE DATES: the one Dates bar's pair (HomeDatesBar.tsx) — ?from=&to= (homeDates.ts HOME_DATE_PARAMS), read here through
 * useSearchParams by the one rule for the page's dates (homeDatePairOf, homeDatesOf), as the compare cards read it. The card
 * draws no date box and writes no address. With neither param it reads today's month — the browser's today, read on mount
 * (localToday), never during the server render; nothing is drawn before it is known. Dates the rule refuses are said once,
 * in words, under the bar; the card then draws the book's word alone and reads nothing — never a figure.
 *
 * THE READS are TWO, on the one from and to: readLedger(from, to) — the Time tab's own read, through its own reader
 * (ledgerReads.ts) — and readStatement('sole_prop', from, to) — the Business book's income statement, through its reader
 * (statementReads.ts). No reader and no network call of its own. Each answer is held with the span it answered and handed
 * back only under it. The card is reading until BOTH have answered under its span (LEDGER_LOADING_WORDS, as the Time tab
 * draws it — LedgerSection.tsx). Both ok: the leaf's card of the two. Either one failed: the card draws each failed read's
 * own words — the Time sheet's first, then the books'; a span the routes refuse included — and nothing of either read: no
 * budget without its actual, no actual without its budget, never a zero.
 *
 * THE CARD is statementCardOf's answer (src/lib/home/statementCard.ts — every figure the Time tab's or the books', every word
 * the leaf's), drawn by StatementCardView, which is pure, in the month cards' costs-card markup: the book's word as the
 * eyebrow, "Profit and loss." as the title, then the intro; in the card, its name, the three heads (Budget · Actual · vs
 * Budget), each group with its lines and its total row, then Gross margin and Profit — and under them the line for the
 * accounts whose type the statements do not read. Every figure is the leaf's words of it: functionalMoneyWords, a blank as
 * BLANK — the formatter the month cards use. The rows are the trip page's ledger rows (globals.css .ts-live-ledger__row,
 * which holds two money columns), each given a third column of the same width on the row itself — globals.css holds no
 * rule of the card's. The shell's own component, as the cards are: no registry row.
 */
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { readStatement, type StatementAnswer } from '@/components/home/statementReads';
import { readLedger, type LedgerAnswer } from '@/components/workbench/operations/ledger/ledgerReads';
import type { Read } from '@/components/workbench/operations/week/weekReads';
import type { CompareRead } from '@/lib/home/compareCards';
import { homeDatePairOf, homeDatesOf, type HomeDates } from '@/lib/home/homeDates';
import type { MonthCardAmount } from '@/lib/home/monthCards';
import {
  STATEMENT_BOOK, STATEMENT_EYEBROW, STATEMENT_HEADS, STATEMENT_INTRO, STATEMENT_TITLE, statementCardNameOf, statementCardOf,
  type StatementCard, type StatementCardRow, type StatementRead,
} from '@/lib/home/statementCard';
import { localToday } from '@/lib/localToday';
import { LEDGER_LOADING_WORDS } from '@/lib/operations/ledger';

/** What the card's two reads came to: its dates refused (nothing read), still reading, failed — in the own words of each read that failed, the Time sheet's first — or its card. */
export type StatementCardState =
  | { readonly kind: 'refused' }
  | { readonly kind: 'reading'; readonly from: string; readonly to: string }
  | { readonly kind: 'failed'; readonly from: string; readonly to: string; readonly words: readonly string[] }
  | { readonly kind: 'ok'; readonly card: StatementCard };

/** A row's four columns: the name, then three money columns of the trip page's width (globals.css gives the row two). */
const ROW_COLUMNS = { gridTemplateColumns: 'minmax(0, 1fr) 96px 96px 96px' } as const;
/** The line under the totals — the accounts whose type the statements do not read (the compare cards' FOOT). */
const FOOT = 'mt-4 text-xs leading-relaxed text-text-muted';
/** A failed read in words — the Time tab's own failed line (LedgerSection.tsx), as the compare cards draw it. */
const REFUSED = 'mt-3 text-xs px-3 py-2 rounded border bg-red-50 border-red-200 text-red-800';

/** A ledger figure, named by its column for a screen reader (the head row is hidden from one) — the month cards' LedgerAmount, with vs Budget beside Budget and Actual. */
function StatementAmount({ head, column, amount }: { head: string; column: 'budget' | 'actual' | 'versus'; amount: MonthCardAmount }) {
  const base = column === 'versus' ? 'ts-live-ledger__amount' : `ts-live-ledger__amount ts-live-ledger__amount--${column}`;
  return <p className={amount.cents === null ? `${base} ts-live-ledger__amount--none` : base} aria-label={`${head} ${amount.text}`}>{amount.text}</p>;
}

/** One row: its name and its three figures — a line, or (`whole`) a total. */
function StatementRow({ row, whole }: { row: StatementCardRow; whole: boolean }) {
  return (
    <div className={whole ? 'ts-live-ledger__row ts-live-ledger__row--whole' : 'ts-live-ledger__row'} style={ROW_COLUMNS}>
      <p className="ts-live-ledger__type">{row.name}</p>
      <StatementAmount head={STATEMENT_HEADS.budget} column="budget" amount={row.budget} />
      <StatementAmount head={STATEMENT_HEADS.actual} column="actual" amount={row.actual} />
      <StatementAmount head={STATEMENT_HEADS.versus} column="versus" amount={row.versus} />
    </div>
  );
}

/** A card's inside: its name, then the heads, each group with its lines and its total, Gross margin and Profit — or, with no line, the card's words in place of the ledger — then the line for the types the statements do not read. */
function StatementCardBody({ card }: { card: StatementCard }) {
  return (
    <>
      <p className="ts-post-card__label">{card.label}</p>
      {card.nothing !== null ? (
        <p className="ts-post-card__text">{card.nothing}</p>
      ) : (
        <>
          <div className="ts-live-ledger__row ts-live-ledger__row--head" style={ROW_COLUMNS} aria-hidden="true">
            <p className="ts-live-ledger__col ts-live-ledger__col--budget">{STATEMENT_HEADS.budget}</p>
            <p className="ts-live-ledger__col">{STATEMENT_HEADS.actual}</p>
            <p className="ts-live-ledger__col">{STATEMENT_HEADS.versus}</p>
          </div>
          {card.groups.map((group, g) => (
            <div key={group.key} data-statement-group={group.key}>
              <p className={g === 0 ? 'ts-post-card__label ts-live-ledger__label ts-live-ledger__label--first' : 'ts-post-card__label ts-live-ledger__label'}>{group.name}</p>
              {group.lines.map((line) => <StatementRow key={line.account} row={line} whole={false} />)}
              <StatementRow row={group.total} whole />
            </div>
          ))}
          <StatementRow row={card.grossMargin} whole />
          <StatementRow row={card.profit} whole />
        </>
      )}
      {card.unclassified !== null && <p className={FOOT} data-statement-unclassified>{card.unclassified}</p>}
    </>
  );
}

/**
 * The section, drawn: its eyebrow, title and intro in the month cards' heading classes, then the one card in the month cards'
 * own grid. A card that read draws its inside; a card reading or failed draws its name and that state's words — a failed card
 * one box for each read that failed; a card whose dates are refused draws the book's word alone — the refusal is said once,
 * under the bar. Pure: no state, no read.
 */
export function StatementCardView({ state }: { state: StatementCardState }) {
  return (
    <section aria-label={STATEMENT_TITLE} data-home-statement-card>
      <p className="ts-post-section__eyebrow">{STATEMENT_EYEBROW}</p>
      <h2 className="ts-post-section__title">{STATEMENT_TITLE}</h2>
      <p className="ts-post-section__intro">{STATEMENT_INTRO}</p>
      <div className="ts-live">
        <div className="ts-post-costs">
          <div className="ts-post-card ts-post-card--stack" data-statement-card={STATEMENT_BOOK} data-statement-state={state.kind}>
            {state.kind === 'ok' ? (
              <StatementCardBody card={state.card} />
            ) : (
              <>
                <p className="ts-post-card__label">{state.kind === 'refused' ? STATEMENT_EYEBROW : statementCardNameOf(state.from, state.to)}</p>
                {state.kind === 'reading' && <div className="mt-3 text-xs text-text-muted" data-statement-reading>{LEDGER_LOADING_WORDS}</div>}
                {state.kind === 'failed' && state.words.map((words) => <div key={words} className={REFUSED} data-statement-failed>{words}</div>)}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * What the card's two reads came to, for the page's dates: refused dates read nothing; until BOTH have answered under this
 * span the card is reading; both ok, its card — the leaf's, of the two answers; otherwise failed, holding the own words of
 * each read that failed, the Time sheet's first, and nothing of either read. It asks of each answer what the leaf does
 * (CompareRead, StatementRead) — the Time sheet's answer and the statement read's are each one.
 */
export function statementStateOf(dates: HomeDates, read: Read<CompareRead> | null, statement: Read<StatementRead> | null): StatementCardState {
  const span = dates.read;
  if (span === null) return { kind: 'refused' };
  if (read === null || statement === null) return { kind: 'reading', from: span.from, to: span.to };
  if (read.ok && statement.ok) return { kind: 'ok', card: statementCardOf(read.value, statement.value) };
  const words: string[] = [];
  if (!read.ok) words.push(read.words);
  if (!statement.ok) words.push(statement.words);
  return { kind: 'failed', from: span.from, to: span.to, words };
}

/** THE CARD'S READ OF THE TIME SHEET. It hangs on the page's one from and to alone; an answer is held with the span it answered, and handed back only under it. */
function useLedgerRead(span: HomeDates['read']): Read<LedgerAnswer> | null {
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

/** THE CARD'S READ OF THE BOOKS — the Business book's income statement, held as the Time sheet's is: it hangs on the page's one from and to alone; an answer is held with the span it answered, and handed back only under it. */
function useStatementRead(span: HomeDates['read']): Read<StatementAnswer> | null {
  const from = span === null ? null : span.from;
  const to = span === null ? null : span.to;
  const [held, setHeld] = useState<{ readonly from: string; readonly to: string; readonly read: Read<StatementAnswer> } | null>(null);

  useEffect(() => {
    if (from === null || to === null) return;
    let live = true;
    (async () => {
      const read = await readStatement(STATEMENT_BOOK, from, to);
      if (live) setHeld({ from, to, read });
    })();
    return () => { live = false; };
  }, [from, to]);

  return held !== null && held.from === from && held.to === to ? held.read : null;
}

export default function HomeStatementCard() {
  const search = useSearchParams();
  const [today, setToday] = useState<string | null>(null);

  // The browser's today, read on mount — never during the server render (the compare cards' own rule, HomeCompareCards.tsx).
  useEffect(() => {
    setToday(localToday());
  }, []);

  // The page's one pair, as the address holds it — the Dates bar writes it (HomeDatesBar.tsx); the card keeps no copy and writes nothing.
  const dates = today === null ? null : homeDatesOf(homeDatePairOf(search), today);
  const span = dates === null ? null : dates.read;
  // Two reads — the Time sheet, then the Business book's statement — on the one Dates bar's dates.
  const time = useLedgerRead(span);
  const statement = useStatementRead(span);

  // Nothing is drawn before the day is known: the server render does not guess the browser's today.
  if (today === null || dates === null) return null;
  return <StatementCardView state={statementStateOf(dates, time, statement)} />;
}
