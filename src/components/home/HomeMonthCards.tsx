'use client';

/**
 * HomeMonthCards — THE MONTH on /home (MONTHCARDS-01, Alex, 2026-12-10): budget against the books for the month of the day
 * card's day, in the trip page's costs-card markup. COMPARE-01 (Alex, 2026-12-11): the Business card alone — the Personal
 * card moved to the compare cards above it (HomeCompareCards.tsx: Personal · Homebase next to Personal · Travel, from the
 * Time sheet); one card per book, Personal then Business, until then.
 *
 * STATEMENTS-01 (Alex, 2026-12-20): the Business month card left /home — the Business book's profit and loss over the one
 * Dates bar's dates stands in its place (HomeStatementCard.tsx). With it went this file's default component and its one
 * read: the day by the day card's own expression (?date= when it is a day, else the browser's today, read on mount), and ONE
 * GET of the Budget report's YEAR answer (/api/budget/report with reportQuery(year, asOf)) through BudgetReport.tsx's own
 * reader (readBudget), every state but ok in its own words (ReadWords, 'the month'), drawn by MonthCardsView of
 * monthCardsOf(…, ['B']). Nothing mounts the month cards now.
 *
 * WHAT STAYS, every piece another file imports from here: MonthCardBody — A CARD'S INSIDE, exported (COMPARE-01), so the
 * compare cards draw the same card — with MonthCardBodyCard, the shape it draws; and MonthCardsView, which draws
 * monthCardsOf's answer (src/lib/home/monthCards.ts — every figure the report's, every word the leaf's) and is pure.
 */
import type { ReactNode } from 'react';
import type { MonthCardAmount, MonthCardPart, MonthCardRow, MonthCardTotal, MonthCards } from '@/lib/home/monthCards';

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
 * One slot: `underTotals` (the compare cards' lines under their totals). MonthCardsView fills it not, so its HTML is what
 * it was. STATEMENTS-01 (Alex, 2026-12-20): the slot under the label, `underLabel`, went — the compare cards' dates stood
 * in it until DATES-01, and no card filled it since. Pure: no state, no read.
 */
export function MonthCardBody({ card, heads, underTotals }: { card: MonthCardBodyCard; heads: Readonly<{ budget: string; actual: string }>; underTotals?: ReactNode }) {
  return (
    <>
      <p className="ts-post-card__label">{card.label}</p>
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
 * cost-card markup (LiveStopView.tsx's costs card), each card's inside MonthCardBody with its slot not filled (neither of
 * its two slots until STATEMENTS-01, Alex, 2026-12-20). Pure: no state, no read.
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
