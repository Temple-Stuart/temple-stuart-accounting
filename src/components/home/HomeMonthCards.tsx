'use client';

/**
 * HomeMonthCards — THE MONTH on /home (MONTHCARDS-01, Alex, 2026-12-10): budget against the books for the month of the day
 * card's day, in the trip page's costs-card markup. COMPARE-01 (Alex, 2026-12-11): the Business card alone — the Personal
 * card moved to the compare cards above it (HomeCompareCards.tsx: Personal · Homebase next to Personal · Travel, from the
 * Time sheet); one card per book, Personal then Business, until then. The host names the letter it draws: ['B'].
 *
 * THE DAY is the day card's, by HomeMonth.tsx's own expression: the browser's today, read on mount (localToday); ?date=
 * when it is a day (isIsoDay), else today — the very day HomeMonth.tsx reads, so the two never disagree on the month. The
 * year is the day's first four characters; asOf is that today.
 *
 * THE READ is ONE GET of the Budget report's YEAR answer — /api/budget/report with reportQuery(year, asOf) — through
 * BudgetReport.tsx's own reader (readBudget), and every state but ok in its own words (ReadWords, 'the month'): no reader
 * and no network call of its own. The read is keyed by its query, so a new year's read starts at loading: one year's
 * report is never drawn under another year's day.
 *
 * THE CARDS are monthCardsOf's answer (src/lib/home/monthCards.ts — every figure the report's, every word the leaf's),
 * drawn by MonthCardsView, which is pure. The shell's own component, as the day card's tables are: no registry row.
 * A CARD'S INSIDE is MonthCardBody — exported (COMPARE-01), so the compare cards draw the same card.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { ReadWords, readBudget, type Read } from '@/components/budget/BudgetReport';
import { isIsoDay } from '@/lib/budget/days';
import type { BudgetReportResponse } from '@/lib/budget/reportInputs';
import { reportQuery } from '@/lib/budget/reportView';
import { monthCardsOf, type MonthCardAmount, type MonthCardPart, type MonthCardRow, type MonthCardTotal, type MonthCards } from '@/lib/home/monthCards';
import { localToday } from '@/lib/localToday';

/** A ledger figure, named by its column for a screen reader (the head row is hidden from one) — the trip page's own (LiveStopView.tsx ledgerAmount). */
function LedgerAmount({ head, column, amount }: { head: string; column: 'budget' | 'actual'; amount: MonthCardAmount }) {
  return (
    <p className={amount.cents === null ? `ts-live-ledger__amount ts-live-ledger__amount--${column} ts-live-ledger__amount--none` : `ts-live-ledger__amount ts-live-ledger__amount--${column}`} aria-label={`${head} ${amount.text}`}>{amount.text}</p>
  );
}

/** What MonthCardBody draws of a card: a month card is one (monthCards.ts MonthCard), and so is a compare card (src/lib/home/compareCards.ts CompareCard). */
export interface MonthCardBodyCard {
  readonly label: string;
  readonly big: string;
  readonly unit: string | null;
  readonly note: string;
  readonly parts: readonly MonthCardPart[];
  readonly groups: readonly { readonly key: string; readonly name: string; readonly rows: readonly MonthCardRow[] }[];
  readonly totals: readonly MonthCardTotal[];
  readonly nothing: string | null;
}

/**
 * COMPARE-01 (Alex, 2026-12-11) — A CARD'S INSIDE, from its label to its totals rows: lifted out of MonthCardsView, every
 * element as it was, so the compare cards (HomeCompareCards.tsx) draw the same card. Its name, the headline and its unit,
 * the line under it, the bar of its budgeted rows (drawn when it has a part), then the ledger: the heads, each group and
 * its rows (a dot in its part's ink), the totals rows — or, with no drawn row, the card's words in place of the ledger.
 * Two slots: `underLabel` (the compare cards' dates) and `underTotals` (their stay and unlocated lines). MonthCardsView
 * fills neither, so its HTML is what it was. Pure: no state, no read.
 */
export function MonthCardBody({ card, heads, underLabel, underTotals }: { card: MonthCardBodyCard; heads: Readonly<{ budget: string; actual: string }>; underLabel?: ReactNode; underTotals?: ReactNode }) {
  return (
    <>
      <p className="ts-post-card__label">{card.label}</p>
      {underLabel}
      <p className="ts-post-rate">{card.big}{card.unit !== null && <> <span className="ts-post-rate__unit">{card.unit}</span></>}</p>
      <p className="ts-post-rate__note">{card.note}</p>
      {card.parts.length > 0 && (
        <div className="ts-post-bar ts-post-bar--split" aria-hidden="true">
          {card.parts.map((part) => <span key={part.code} className={`ts-post-bar__part ts-post-ink--${part.ink}`} style={{ flexGrow: part.cents }} />)}
        </div>
      )}
      {card.nothing !== null ? (
        <p className="ts-post-card__text">{card.nothing}</p>
      ) : (
        <>
          <div className="ts-live-ledger__row ts-live-ledger__row--head" aria-hidden="true">
            <p className="ts-live-ledger__col ts-live-ledger__col--budget">{heads.budget}</p>
            <p className="ts-live-ledger__col">{heads.actual}</p>
          </div>
          {card.groups.map((group, g) => (
            <div key={group.key}>
              <p className={g === 0 ? 'ts-post-card__label ts-live-ledger__label ts-live-ledger__label--first' : 'ts-post-card__label ts-live-ledger__label'}>{group.name}</p>
              {group.rows.map((row) => (
                <div key={row.code} className="ts-live-ledger__row">
                  <p className="ts-live-ledger__type">{row.ink !== null && <span aria-hidden="true" className={`ts-post-dot ts-post-ink--${row.ink} mr-2 inline-block`} />}{row.name}</p>
                  <LedgerAmount head={heads.budget} column="budget" amount={row.budget} />
                  <LedgerAmount head={heads.actual} column="actual" amount={row.actual} />
                </div>
              ))}
            </div>
          ))}
          {card.totals.map((total) => (
            <div key={total.name} className="ts-live-ledger__row ts-live-ledger__row--whole">
              <p className="ts-live-ledger__type">{total.name}</p>
              <LedgerAmount head={heads.budget} column="budget" amount={total.budget} />
              <LedgerAmount head={heads.actual} column="actual" amount={total.actual} />
            </div>
          ))}
        </>
      )}
      {underTotals}
    </>
  );
}

/**
 * monthCardsOf's answer, drawn: the section's eyebrow, title and intro, then one stacked card per book in the trip page's
 * cost-card markup (LiveStopView.tsx's costs card), each card's inside MonthCardBody with neither slot filled. Pure: no
 * state, no read.
 */
export function MonthCardsView({ cards }: { cards: MonthCards }) {
  return (
    <section aria-label="The month" data-home-month-cards>
      <p className="ts-post-section__eyebrow">{cards.eyebrow}</p>
      <h2 className="ts-post-section__title">{cards.title}</h2>
      <p className="ts-post-section__intro">{cards.intro}</p>
      <div className="ts-live">
        <div className="ts-post-costs">
          {cards.cards.map((card) => (
            <div key={card.entityId} className="ts-post-card ts-post-card--stack" data-month-card={card.letter}>
              <MonthCardBody card={card} heads={cards.heads} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** The one read, for one query — the host keys it by the query, so a new year's read starts at loading. */
function MonthCardsRead({ query, day }: { query: string; day: string }) {
  const [read, setRead] = useState<Read<BudgetReportResponse>>({ state: 'loading' });

  useEffect(() => {
    let live = true;
    (async () => {
      const next = await readBudget<BudgetReportResponse>(`/api/budget/report?${query}`);
      if (live) setRead(next);
    })();
    return () => { live = false; };
  }, [query]);

  if (read.state !== 'ok') return <ReadWords read={read} what="the month" />;
  // COMPARE-01 (Alex, 2026-12-11): the Business card alone — the leaf draws the letters its caller names.
  return <MonthCardsView cards={monthCardsOf(read.data, day, ['B'])} />;
}

export default function HomeMonthCards() {
  const search = useSearchParams();
  const [today, setToday] = useState<string | null>(null);

  // The browser's today, read on mount — never during the server render (the day card's own rule, as HomeMonth.tsx reads it).
  useEffect(() => {
    setToday(localToday());
  }, []);

  // The card's day, by the card's own expression (HomeMonth.tsx): ?date= when it is a day, else today (a bad ?date= is named by the card).
  const dateParam = search.get('date');
  const day = today === null ? null : dateParam !== null && isIsoDay(dateParam) ? dateParam : today;
  // The card's year — the first four characters of its 'YYYY-MM-DD' day.
  const year = day === null ? null : day.slice(0, 4);

  // Nothing is drawn before the day is known: the server render does not guess the browser's today.
  if (today === null || day === null || year === null) return null;
  const query = reportQuery(year, today);
  return <MonthCardsRead key={query} query={query} day={day} />;
}
