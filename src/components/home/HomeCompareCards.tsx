'use client';

/**
 * HomeCompareCards — PERSONAL · HOMEBASE NEXT TO PERSONAL · TRAVEL at the top of /home (COMPARE-01, Alex, 2026-12-11): two
 * cards over the same dates — both cards read the one Dates bar at the top of Home (DATES-01, Alex, 2026-12-20; each over its
 * own dates until then) — the Fixed rows on both, every cost figure the Time sheet's own, by the Time tab's TOTAL rule.
 * INCOME-01 (Alex, 2026-12-18): the books' income over the same dates stands above the costs, and the net under them.
 *
 * THE DATES (DATES-01, Alex, 2026-12-20): both cards read the one Dates bar at the top of Home (HomeDatesBar.tsx) — the
 * page's one pair, held in the URL (?from=&to= — homeDates.ts HOME_DATE_PARAMS) and read here through useSearchParams by the
 * one rule for the page's dates (homeDatesOf). The cards draw no date box and write no address: the bar holds the boxes, the
 * picks and the browser's own replace (window.history.replaceState), and Next's useSearchParams follows that replace at
 * once, so both cards read the new pair as the bar does. Until then each card held two date boxes and a pair of its own
 * (?homeFrom=&homeTo=&travelFrom=&travelTo=) in React state and the URL, and wrote it back from here; those four params read
 * nothing now. With neither param both cards read today's month — the browser's today, read on mount (localToday), never
 * during the server render; nothing is drawn before it is known. Dates the rule refuses are said once, under the bar; each
 * card then draws its name alone and reads nothing.
 *
 * THE READS are TWO a card (INCOME-01 — one a card until then), each on the page's one from and to (DATES-01 — each card's
 * own until then): readLedger(from, to) — the Time tab's own read, through its own reader (ledgerReads.ts) — and
 * readIncome(from, to) — the books' income, through its reader (incomeReads.ts). No reader and no network call of its own.
 * A card's reads hang on the one from and to alone; each answer is held with the span it answered and handed back only
 * under it. A card is reading until BOTH have answered under its span
 * (LEDGER_LOADING_WORDS, as the Time tab draws it — LedgerSection.tsx). Both ok: the leaf's card of the two. Either one
 * failed: the card is failed and draws each failed read's own words — the Time sheet's first, then the income's; a span
 * the routes refuse included — and nothing of either read: no cost without its income, no income without its cost.
 *
 * THE CARDS are compareCardOf's answers (src/lib/home/compareCards.ts — every figure the sheet's or the books', every word
 * the leaf's), drawn by CompareCardsView, which is pure, in the month cards' own card (HomeMonthCards.tsx MonthCardBody):
 * in the slot under the totals, in this order, the no-income line, the line for the accounts whose type the statements do
 * not read, the stay line and the unlocated line. Nothing stands in the slot under the label (DATES-01: a card's dates stood
 * there until then — the bar holds them now). The shell's own component, as the month cards are: no registry row.
 */
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { MonthCardBody } from '@/components/home/HomeMonthCards';
import { readIncome, type IncomeAnswer } from '@/components/home/incomeReads';
import { readLedger, type LedgerAnswer } from '@/components/workbench/operations/ledger/ledgerReads';
import type { Read } from '@/components/workbench/operations/week/weekReads';
import {
  COMPARE_EYEBROW, COMPARE_INTRO, COMPARE_PLACES, COMPARE_TITLE, compareCardNameOf, compareCardOf,
  type CompareCard, type CompareIncome, type ComparePlace, type CompareRead,
} from '@/lib/home/compareCards';
import { homeDatePairOf, homeDatesOf, type HomeDates } from '@/lib/home/homeDates';
import { localToday } from '@/lib/localToday';
import { LEDGER_LOADING_WORDS } from '@/lib/operations/ledger';
import { LIVE_COST_HEADS } from '@/lib/wasHereWords';

/**
 * What a card's two reads came to: its dates refused (nothing read), still reading, failed — in the own words of each read
 * that failed, the Time sheet's first (INCOME-01, Alex, 2026-12-18: a list; one read's one sentence until then) — or its card.
 */
export type CompareCardState =
  | { readonly kind: 'refused' }
  | { readonly kind: 'reading' }
  | { readonly kind: 'failed'; readonly words: readonly string[] }
  | { readonly kind: 'ok'; readonly card: CompareCard };

/** One card as drawn: its place, and what its reads came to — DATES-01 (Alex, 2026-12-20): its place in place of its dates, which are the bar's. */
export interface CompareCardView {
  readonly place: ComparePlace;
  readonly state: CompareCardState;
}

// DATES-01 (Alex, 2026-12-20): a card's date row (CompareDatesRow), its box class and its handler (OnDate) stood here — the
// one Dates bar holds the boxes now (HomeDatesBar.tsx), and the cards draw none. Tailwind utilities only, as before.
/** A line under the totals: the no-income line, the line for the types the statements do not read, the stay line, the unlocated line. */
const FOOT = 'mt-4 text-xs leading-relaxed text-text-muted';
/** A refusal in words — the Time tab's own failed line (LedgerSection.tsx). */
const REFUSED = 'mt-3 text-xs px-3 py-2 rounded border bg-red-50 border-red-200 text-red-800';

/**
 * The section, drawn: its eyebrow, title and intro in the month cards' heading classes, then the Homebase card and the
 * Travel card in the month cards' own grid. A card that read draws MonthCardBody — under the totals, its no-income line,
 * its line for the types the statements do not read, its stay line and its unlocated line, in that order (INCOME-01: the
 * first two are new); a card reading or failed draws the card's name and that state's words — a failed card one box for
 * each read that failed; a card whose dates are refused draws its name alone — the refusal is said once, under the bar.
 * DATES-01 (Alex, 2026-12-20): no card draws dates — its dates row stood under the label until then. Pure: no state, no read.
 */
export function CompareCardsView({ cards }: { cards: readonly CompareCardView[] }) {
  return (
    <section aria-label={COMPARE_TITLE} data-home-compare-cards>
      <p className="ts-post-section__eyebrow">{COMPARE_EYEBROW}</p>
      <h2 className="ts-post-section__title">{COMPARE_TITLE}</h2>
      <p className="ts-post-section__intro">{COMPARE_INTRO}</p>
      <div className="ts-live">
        <div className="ts-post-costs">
          {cards.map(({ place, state }) => (
            <div key={place} className="ts-post-card ts-post-card--stack" data-compare-card={place} data-compare-state={state.kind}>
              {state.kind === 'ok' ? (
                <MonthCardBody
                  card={state.card}
                  heads={LIVE_COST_HEADS}
                  underTotals={(
                    <>
                      {state.card.noIncome !== null && <p className={FOOT} data-compare-no-income>{state.card.noIncome}</p>}
                      {state.card.unclassified !== null && <p className={FOOT} data-compare-unclassified>{state.card.unclassified}</p>}
                      {state.card.stay !== null && <p className={FOOT} data-compare-stay>{state.card.stay}</p>}
                      {state.card.unlocated !== null && <p className={FOOT} data-compare-unlocated>{state.card.unlocated}</p>}
                    </>
                  )}
                />
              ) : (
                <>
                  <p className="ts-post-card__label">{compareCardNameOf(place)}</p>
                  {state.kind === 'reading' && <div className="mt-3 text-xs text-text-muted" data-compare-reading>{LEDGER_LOADING_WORDS}</div>}
                  {state.kind === 'failed' && state.words.map((words) => <div key={words} className={REFUSED} data-compare-failed>{words}</div>)}
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * What a card's two reads came to, for the page's dates (INCOME-01, Alex, 2026-12-18: the income read beside the Time sheet's;
 * DATES-01, Alex, 2026-12-20: the one Dates bar's dates, and the card's place handed beside them): refused dates read
 * nothing; until BOTH have answered under this span the card is reading; both ok, its card — the leaf's, of the two
 * answers; otherwise failed, holding the own words of each read that failed, the Time sheet's first, and nothing of either
 * read. It asks of each answer what the leaf does (CompareRead, CompareIncome) — the Time sheet's answer and the income
 * read's are each one.
 */
export function compareStateOf(place: ComparePlace, dates: HomeDates, read: Read<CompareRead> | null, income: Read<CompareIncome> | null): CompareCardState {
  if (dates.read === null) return { kind: 'refused' };
  if (read === null || income === null) return { kind: 'reading' };
  if (read.ok && income.ok) return { kind: 'ok', card: compareCardOf(read.value, place, income.value) };
  const words: string[] = [];
  if (!read.ok) words.push(read.words);
  if (!income.ok) words.push(income.words);
  return { kind: 'failed', words };
}

/** ONE CARD'S READ OF THE TIME SHEET. It hangs on the page's one from and to alone (DATES-01 — that card's own until then); an answer is held with the span it answered, and handed back only under it. */
function useCompareRead(span: HomeDates['read']): Read<LedgerAnswer> | null {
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

/** INCOME-01 (Alex, 2026-12-18) — ONE CARD'S READ OF THE BOOKS' INCOME, held as the Time sheet's is: it hangs on the page's one from and to alone (DATES-01 — that card's own until then); an answer is held with the span it answered, and handed back only under it. */
function useIncomeRead(span: HomeDates['read']): Read<IncomeAnswer> | null {
  const from = span === null ? null : span.from;
  const to = span === null ? null : span.to;
  const [held, setHeld] = useState<{ readonly from: string; readonly to: string; readonly read: Read<IncomeAnswer> } | null>(null);

  useEffect(() => {
    if (from === null || to === null) return;
    let live = true;
    (async () => {
      const read = await readIncome(from, to);
      if (live) setHeld({ from, to, read });
    })();
    return () => { live = false; };
  }, [from, to]);

  return held !== null && held.from === from && held.to === to ? held.read : null;
}

export default function HomeCompareCards() {
  const search = useSearchParams();
  const [today, setToday] = useState<string | null>(null);

  // The browser's today, read on mount — never during the server render (the month cards' own rule — HomeMonthCards.tsx held it until STATEMENTS-01, 2026-12-20, took them off /home).
  useEffect(() => {
    setToday(localToday());
  }, []);

  // DATES-01 (Alex, 2026-12-20): the page's one pair, as the address holds it now — the Dates bar writes it (HomeDatesBar.tsx);
  // the cards keep no copy and write nothing. Each card held its own pair, in React state, until then.
  const dates = today === null ? null : homeDatesOf(homeDatePairOf(search), today);
  const span = dates === null ? null : dates.read;
  // Two reads a card — the Time sheet, then the books' income (INCOME-01) — both cards on the one Dates bar's dates.
  const homebase = useCompareRead(span);
  const travel = useCompareRead(span);
  const homebaseIncome = useIncomeRead(span);
  const travelIncome = useIncomeRead(span);

  // Nothing is drawn before the day is known: the server render does not guess the browser's today.
  if (today === null || dates === null) return null;

  const reads = { homebase, travel };
  const incomes = { homebase: homebaseIncome, travel: travelIncome };
  return <CompareCardsView cards={COMPARE_PLACES.map((place) => ({ place, state: compareStateOf(place, dates, reads[place], incomes[place]) }))} />;
}
