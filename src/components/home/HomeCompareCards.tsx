'use client';

/**
 * HomeCompareCards — PERSONAL · HOMEBASE NEXT TO PERSONAL · TRAVEL at the top of /home (COMPARE-01, Alex, 2026-12-11): two
 * cards, each over its own dates, the Fixed rows on both — every cost figure the Time sheet's own, by the Time tab's TOTAL
 * rule. INCOME-01 (Alex, 2026-12-18): the books' income over the same dates stands above the costs, and the net under them.
 *
 * THE DATES of a card are two date boxes, held in the URL (?homeFrom=&homeTo=&travelFrom=&travelTo= — compareCards.ts
 * COMPARE_PARAMS) and in React state; no browser storage and no cookie holds them. The state starts from the URL
 * (useSearchParams), and a changed box is written back with the browser's own replace (window.history.replaceState — no
 * new history entry, no scroll, no request to the server: SectionD_ProjectBacklog.tsx's and ExperiencesSection.tsx's way).
 * A card with neither param starts on the current month — the browser's today, read on mount (localToday), never during
 * the server render; nothing is drawn before it is known. What the dates say — a param that is not a day named by its own
 * name, From after To — is the leaf's (compareDatesOf), and a card whose dates are refused reads nothing.
 *
 * THE READS are TWO a card (INCOME-01 — one a card until then), each on that card's own from and to: readLedger(from, to)
 * — the Time tab's own read, through its own reader (ledgerReads.ts) — and readIncome(from, to) — the books' income,
 * through its reader (incomeReads.ts). No reader and no network call of its own. A card's reads hang on its own from and
 * to alone, so a change to one card's dates re-reads that card's two and not the other card's; each answer is held with
 * the span it answered and handed back only under it. A card is reading until BOTH have answered under its span
 * (LEDGER_LOADING_WORDS, as the Time tab draws it — LedgerSection.tsx). Both ok: the leaf's card of the two. Either one
 * failed: the card is failed and draws each failed read's own words — the Time sheet's first, then the income's; a span
 * the routes refuse included — and nothing of either read: no cost without its income, no income without its cost.
 *
 * THE CARDS are compareCardOf's answers (src/lib/home/compareCards.ts — every figure the sheet's or the books', every word
 * the leaf's), drawn by CompareCardsView, which is pure, in the month cards' own card (HomeMonthCards.tsx MonthCardBody):
 * the dates in the slot under the label; in the slot under the totals, in this order, the no-income line, the line for
 * the accounts whose type the statements do not read, the stay line and the unlocated line. The shell's own component,
 * as the month cards are: no registry row.
 */
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { MonthCardBody } from '@/components/home/HomeMonthCards';
import { readIncome, type IncomeAnswer } from '@/components/home/incomeReads';
import { readLedger, type LedgerAnswer } from '@/components/workbench/operations/ledger/ledgerReads';
import type { Read } from '@/components/workbench/operations/week/weekReads';
import {
  COMPARE_DATES_BETWEEN_WORD, COMPARE_EYEBROW, COMPARE_INTRO, COMPARE_PLACES, COMPARE_TITLE, compareBoxNameOf, compareCardNameOf, compareCardOf,
  compareDatesByPlace, compareParamsOf, compareParamsWith, compareSearchOf, type CompareCard, type CompareDates, type CompareIncome, type CompareParams, type ComparePlace, type CompareRead, type CompareSide,
} from '@/lib/home/compareCards';
import { NOTE_JOIN } from '@/lib/home/monthCards';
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

/** One card as drawn: its dates, and what its read came to. */
export interface CompareCardView {
  readonly dates: CompareDates;
  readonly state: CompareCardState;
}

type OnDate = (place: ComparePlace, side: CompareSide, value: string) => void;

/** A date box — Tailwind utilities only (globals.css holds no rule of the compare cards'). */
const BOX = 'rounded border border-border bg-white px-1.5 py-0.5 font-mono text-xs text-text-primary';
/** A line under the totals: the no-income line, the line for the types the statements do not read, the stay line, the unlocated line. */
const FOOT = 'mt-4 text-xs leading-relaxed text-text-muted';
/** A refusal in words — the Time tab's own failed line (LedgerSection.tsx). */
const REFUSED = 'mt-3 text-xs px-3 py-2 rounded border bg-red-50 border-red-200 text-red-800';

/** A card's dates: its From box, the word between, its To box, then how many days they hold — each box named for a screen reader. */
function CompareDatesRow({ dates, onDate }: { dates: CompareDates; onDate: OnDate }) {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-muted" data-compare-dates={dates.place}>
      <input type="date" value={dates.from} onChange={(e) => onDate(dates.place, 'from', e.target.value)} aria-label={compareBoxNameOf(dates.place, 'from')} className={BOX} data-compare-box="from" />
      <span>{COMPARE_DATES_BETWEEN_WORD}</span>
      <input type="date" value={dates.to} onChange={(e) => onDate(dates.place, 'to', e.target.value)} aria-label={compareBoxNameOf(dates.place, 'to')} className={BOX} data-compare-box="to" />
      {dates.daysWords !== null && (
        <>
          <span aria-hidden="true">{NOTE_JOIN.trim()}</span>
          <span data-compare-days>{dates.daysWords}</span>
        </>
      )}
    </div>
  );
}

/**
 * The section, drawn: its eyebrow, title and intro in the month cards' heading classes, then the Homebase card and the
 * Travel card in the month cards' own grid. A card that read draws MonthCardBody — its dates under the label and, under the
 * totals, its no-income line, its line for the types the statements do not read, its stay line and its unlocated line, in
 * that order (INCOME-01: the first two are new); any other state draws the card's name, its dates, and that state's words —
 * a failed card one box for each read that failed. Pure: no state, no read.
 */
export function CompareCardsView({ cards, onDate }: { cards: readonly CompareCardView[]; onDate: OnDate }) {
  return (
    <section aria-label={COMPARE_TITLE} data-home-compare-cards>
      <p className="ts-post-section__eyebrow">{COMPARE_EYEBROW}</p>
      <h2 className="ts-post-section__title">{COMPARE_TITLE}</h2>
      <p className="ts-post-section__intro">{COMPARE_INTRO}</p>
      <div className="ts-live">
        <div className="ts-post-costs">
          {cards.map(({ dates, state }) => (
            <div key={dates.place} className="ts-post-card ts-post-card--stack" data-compare-card={dates.place} data-compare-state={state.kind}>
              {state.kind === 'ok' ? (
                <MonthCardBody
                  card={state.card}
                  heads={LIVE_COST_HEADS}
                  underLabel={<CompareDatesRow dates={dates} onDate={onDate} />}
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
                  <p className="ts-post-card__label">{compareCardNameOf(dates.place)}</p>
                  <CompareDatesRow dates={dates} onDate={onDate} />
                  {state.kind === 'reading' && <div className="mt-3 text-xs text-text-muted" data-compare-reading>{LEDGER_LOADING_WORDS}</div>}
                  {state.kind === 'failed' && state.words.map((words) => <div key={words} className={REFUSED} data-compare-failed>{words}</div>)}
                  {state.kind === 'refused' && dates.refusals.map((words) => <div key={words} className={REFUSED} data-compare-refused>{words}</div>)}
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
 * What a card's two reads came to, for its dates (INCOME-01, Alex, 2026-12-18: the income read beside the Time sheet's):
 * refused dates read nothing; until BOTH have answered under this span the card is reading; both ok, its card — the leaf's,
 * of the two answers; otherwise failed, holding the own words of each read that failed, the Time sheet's first, and
 * nothing of either read. It asks of each answer what the leaf does (CompareRead, CompareIncome) — the Time sheet's
 * answer and the income read's are each one.
 */
export function compareStateOf(dates: CompareDates, read: Read<CompareRead> | null, income: Read<CompareIncome> | null): CompareCardState {
  if (dates.read === null) return { kind: 'refused' };
  if (read === null || income === null) return { kind: 'reading' };
  if (read.ok && income.ok) return { kind: 'ok', card: compareCardOf(read.value, dates.place, income.value) };
  const words: string[] = [];
  if (!read.ok) words.push(read.words);
  if (!income.ok) words.push(income.words);
  return { kind: 'failed', words };
}

/** ONE CARD'S READ OF THE TIME SHEET. It hangs on that card's own from and to alone; an answer is held with the span it answered, and handed back only under it. */
function useCompareRead(span: CompareDates['read']): Read<LedgerAnswer> | null {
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

/** INCOME-01 (Alex, 2026-12-18) — ONE CARD'S READ OF THE BOOKS' INCOME, held as the Time sheet's is: it hangs on that card's own from and to alone; an answer is held with the span it answered, and handed back only under it. */
function useIncomeRead(span: CompareDates['read']): Read<IncomeAnswer> | null {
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
  // The four params as the URL held them when the page opened; a changed box is held here and written back to the URL.
  const [params, setParams] = useState<CompareParams>(() => compareParamsOf(search));

  // The browser's today, read on mount — never during the server render (the month cards' own rule, HomeMonthCards.tsx).
  useEffect(() => {
    setToday(localToday());
  }, []);

  const dates = today === null ? null : compareDatesByPlace(params, today);
  // Two reads a card — the Time sheet, then the books' income (INCOME-01) — each on that card's own dates alone.
  const homebase = useCompareRead(dates === null ? null : dates.homebase.read);
  const travel = useCompareRead(dates === null ? null : dates.travel.read);
  const homebaseIncome = useIncomeRead(dates === null ? null : dates.homebase.read);
  const travelIncome = useIncomeRead(dates === null ? null : dates.travel.read);

  // Nothing is drawn before the day is known: the server render does not guess the browser's today.
  if (today === null || dates === null) return null;

  const onDate: OnDate = (place, side, value) => {
    const next = compareParamsWith(params, place, side, value, today);
    setParams(next);
    const query = compareSearchOf(window.location.search, next);
    window.history.replaceState(null, '', `${window.location.pathname}${query === '' ? '' : `?${query}`}${window.location.hash}`);
  };
  const reads = { homebase, travel };
  const incomes = { homebase: homebaseIncome, travel: travelIncome };
  return <CompareCardsView cards={COMPARE_PLACES.map((place) => ({ dates: dates[place], state: compareStateOf(dates[place], reads[place], incomes[place]) }))} onDate={onDate} />;
}
