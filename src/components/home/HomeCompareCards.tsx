'use client';

/**
 * HomeCompareCards — PERSONAL · HOMEBASE NEXT TO PERSONAL · TRAVEL at the top of /home (COMPARE-01, Alex, 2026-12-11): two
 * cards, each over its own dates, the Fixed rows on both — every figure the Time sheet's own, by the Time tab's TOTAL rule.
 *
 * THE DATES of a card are two date boxes, held in the URL (?homeFrom=&homeTo=&travelFrom=&travelTo= — compareCards.ts
 * COMPARE_PARAMS) and in React state; no browser storage and no cookie holds them. The state starts from the URL
 * (useSearchParams), and a changed box is written back with the browser's own replace (window.history.replaceState — no
 * new history entry, no scroll, no request to the server: SectionD_ProjectBacklog.tsx's and ExperiencesSection.tsx's way).
 * A card with neither param starts on the current month — the browser's today, read on mount (localToday), never during
 * the server render; nothing is drawn before it is known. What the dates say — a param that is not a day named by its own
 * name, From after To — is the leaf's (compareDatesOf), and a card whose dates are refused reads nothing.
 *
 * THE READS are ONE readLedger(from, to) a card — the Time tab's own read, through its own reader (ledgerReads.ts): no
 * reader and no network call of its own. A card's read hangs on its own from and to alone, so a change to one card's dates
 * re-reads that card and not the other; an answer is drawn only under the span it answered. Every state but ok is drawn as
 * the Time tab draws it (LedgerSection.tsx): LEDGER_LOADING_WORDS while reading, the read's own words when it fails — a
 * span the route refuses included.
 *
 * THE CARDS are compareCardOf's answers (src/lib/home/compareCards.ts — every figure the sheet's, every word the leaf's),
 * drawn by CompareCardsView, which is pure, in the month cards' own card (HomeMonthCards.tsx MonthCardBody): the dates in
 * the slot under the label, the stay and unlocated lines in the slot under the totals. The shell's own component, as the
 * month cards are: no registry row.
 */
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { MonthCardBody } from '@/components/home/HomeMonthCards';
import { readLedger, type LedgerAnswer } from '@/components/workbench/operations/ledger/ledgerReads';
import type { Read } from '@/components/workbench/operations/week/weekReads';
import {
  COMPARE_DATES_BETWEEN_WORD, COMPARE_EYEBROW, COMPARE_INTRO, COMPARE_PLACES, COMPARE_TITLE, compareBoxNameOf, compareCardNameOf, compareCardOf,
  compareDatesByPlace, compareParamsOf, compareParamsWith, compareSearchOf, type CompareCard, type CompareDates, type CompareParams, type ComparePlace, type CompareRead, type CompareSide,
} from '@/lib/home/compareCards';
import { NOTE_JOIN } from '@/lib/home/monthCards';
import { localToday } from '@/lib/localToday';
import { LEDGER_LOADING_WORDS } from '@/lib/operations/ledger';
import { LIVE_COST_HEADS } from '@/lib/wasHereWords';

/** What a card's read came to: its dates refused (nothing read), still reading, failed in the read's own words, or its card. */
export type CompareCardState =
  | { readonly kind: 'refused' }
  | { readonly kind: 'reading' }
  | { readonly kind: 'failed'; readonly words: string }
  | { readonly kind: 'ok'; readonly card: CompareCard };

/** One card as drawn: its dates, and what its read came to. */
export interface CompareCardView {
  readonly dates: CompareDates;
  readonly state: CompareCardState;
}

type OnDate = (place: ComparePlace, side: CompareSide, value: string) => void;

/** A date box — Tailwind utilities only (globals.css holds no rule of the compare cards'). */
const BOX = 'rounded border border-border bg-white px-1.5 py-0.5 font-mono text-xs text-text-primary';
/** A line under the totals: the stay line, the unlocated line. */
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
 * Travel card in the month cards' own grid. A card that read draws MonthCardBody — its dates under the label, its stay and
 * unlocated lines under the totals; any other state draws the card's name, its dates, and that state's words. Pure: no
 * state, no read.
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
                  {state.kind === 'failed' && <div className={REFUSED} data-compare-failed>{state.words}</div>}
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
 * What a card's read came to, for its dates: refused dates read nothing; no answer under this span yet is reading; then the
 * read's own words, or its card. It asks of an answer what the leaf does (CompareRead) — the Time sheet's answer is one.
 */
export function compareStateOf(dates: CompareDates, read: Read<CompareRead> | null): CompareCardState {
  if (dates.read === null) return { kind: 'refused' };
  if (read === null) return { kind: 'reading' };
  return read.ok ? { kind: 'ok', card: compareCardOf(read.value, dates.place) } : { kind: 'failed', words: read.words };
}

/** ONE CARD'S READ. It hangs on that card's own from and to alone; an answer is held with the span it answered, and handed back only under it. */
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
  // One read a card, each on its own dates alone.
  const homebase = useCompareRead(dates === null ? null : dates.homebase.read);
  const travel = useCompareRead(dates === null ? null : dates.travel.read);

  // Nothing is drawn before the day is known: the server render does not guess the browser's today.
  if (today === null || dates === null) return null;

  const onDate: OnDate = (place, side, value) => {
    const next = compareParamsWith(params, place, side, value, today);
    setParams(next);
    const query = compareSearchOf(window.location.search, next);
    window.history.replaceState(null, '', `${window.location.pathname}${query === '' ? '' : `?${query}`}${window.location.hash}`);
  };
  const reads = { homebase, travel };
  return <CompareCardsView cards={COMPARE_PLACES.map((place) => ({ dates: dates[place], state: compareStateOf(dates[place], reads[place]) }))} onDate={onDate} />;
}
