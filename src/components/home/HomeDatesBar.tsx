'use client';

/**
 * HomeDatesBar — ONE DATES BAR, FIRST ON /home (DATES-01, Alex, 2026-12-20): a From box, the word between, a To box — each
 * named for a screen reader — the days they hold, then the four picks of homeDates.ts (HOME_DATE_PICKS), the one the
 * dates read lit, or CUSTOM_WORDS lit when they read no pick's span. Both Personal cards read its one pair
 * (HomeCompareCards.tsx), which hold no date box of their own, and so does the Business card under them since STATEMENTS-01
 * (Alex, 2026-12-20 — HomeStatementCard.tsx); the Business month card kept its own ?date= until then (HomeMonthCards.tsx).
 *
 * THE DATES are held in the URL alone (?from=&to= — homeDates.ts HOME_DATE_PARAMS); no React state, no browser storage
 * and no cookie holds them. The bar reads them through useSearchParams, and a changed box or a
 * pick is written back with the browser's own replace (window.history.replaceState — no new history entry, no scroll, no
 * request to the server: SectionD_ProjectBacklog.tsx's and ExperiencesSection.tsx's way; /home is force-dynamic, so
 * router.replace would be a round trip, and a box would show its old dates until the server answered). Next's
 * useSearchParams follows the browser's replace at once, so the bar and both cards read the new pair together. The writer
 * moved here from HomeCompareCards.tsx, which keeps none. Every other param is kept as it is (homeSearchOf), and so are the
 * path and the anchor. With neither param the page is on today's month — the browser's today, read on mount (localToday),
 * never during the server render; nothing is drawn before it is known. What the dates say — a param that is not a day named
 * by its own name, From after To — is the leaf's (homeDatesOf), said once in words under the bar; then nothing is read, no
 * days are counted and no pick is lit, Custom included.
 *
 * The shell's own component, as the cards are: no registry row. Tailwind utilities only — globals.css holds no rule of the bar's.
 */
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  CUSTOM_WORDS, HOME_DATES_BETWEEN_WORD, HOME_DATES_NAME, HOME_DATE_BOX_NAMES, HOME_DATE_PICKS,
  homeDatePairOf, homeDatesOf, homePairWith, homePickOf, homePickSpanOf, homeSearchOf,
  type HomeDatePair, type HomeDatePick, type HomeDateSide, type HomeDates, type HomeDatesLit,
} from '@/lib/home/homeDates';
import { NOTE_JOIN } from '@/lib/home/monthCards';
import { localToday } from '@/lib/localToday';

type OnBox = (side: HomeDateSide, value: string) => void;
type OnPick = (pick: HomeDatePick) => void;

/** A date box — the cards' own until DATES-01 (HomeCompareCards.tsx BOX). */
const BOX = 'rounded border border-border bg-white px-1.5 py-0.5 font-mono text-xs text-text-primary';
/** A pick, and a pick lit — the Time tab's own chips (RecordForm.tsx chip and chipOn). */
const PICK = 'px-2 py-0.5 border border-border rounded hover:bg-bg-row text-xs';
const PICK_ON = 'px-2 py-0.5 border border-brand-purple bg-brand-purple text-white rounded text-xs';
/** Custom, not lit: words in a dashed frame, not a button — it is no pick, only the name of dates that are no pick's. */
const CUSTOM = 'px-2 py-0.5 border border-dashed border-border rounded text-xs text-text-faint';
/** A refusal in words — the cards' own refused line until DATES-01 (the Time tab's failed line, LedgerSection.tsx). */
const REFUSED = 'mt-2 text-xs px-3 py-2 rounded border bg-red-50 border-red-200 text-red-800';

/**
 * The bar, drawn: the From box, the word between, the To box, the days they hold, the four picks and Custom — the one the
 * dates read lit (`lit`; null lights none) — then each refusal in its own words under the bar. Pure: no state, no read.
 */
export function HomeDatesBarView({ dates, lit, onBox, onPick }: { dates: HomeDates; lit: HomeDatesLit | null; onBox: OnBox; onPick: OnPick }) {
  return (
    <section aria-label={HOME_DATES_NAME} data-home-dates>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2 text-xs text-text-muted">
        <input type="date" value={dates.from} onChange={(e) => onBox('from', e.target.value)} aria-label={HOME_DATE_BOX_NAMES.from} className={BOX} data-home-date-box="from" />
        <span>{HOME_DATES_BETWEEN_WORD}</span>
        <input type="date" value={dates.to} onChange={(e) => onBox('to', e.target.value)} aria-label={HOME_DATE_BOX_NAMES.to} className={BOX} data-home-date-box="to" />
        {dates.daysWords !== null && (
          <>
            <span aria-hidden="true">{NOTE_JOIN.trim()}</span>
            <span data-home-days>{dates.daysWords}</span>
          </>
        )}
        <span className="flex flex-wrap items-center gap-1.5 sm:ml-3">
          {HOME_DATE_PICKS.map(({ key, words }) => (
            <button key={key} type="button" className={lit === key ? PICK_ON : PICK} aria-pressed={lit === key} onClick={() => onPick(key)} data-home-date-pick={key}>{words}</button>
          ))}
          <span className={lit === 'custom' ? PICK_ON : CUSTOM} aria-current={lit === 'custom' ? 'true' : undefined} data-home-date-custom>{CUSTOM_WORDS}</span>
        </span>
      </div>
      {dates.refusals.length > 0 && (
        <div role="alert" data-home-dates-refused>
          {dates.refusals.map((words) => <p key={words} className={REFUSED}>{words}</p>)}
        </div>
      )}
    </section>
  );
}

/** The pair written into the address with the browser's own replace — every other param, the path and the anchor kept as they are. */
function writeDates(pair: HomeDatePair): void {
  const query = homeSearchOf(window.location.search, pair);
  window.history.replaceState(null, '', `${window.location.pathname}${query === '' ? '' : `?${query}`}${window.location.hash}`);
}

export default function HomeDatesBar() {
  const search = useSearchParams();
  const [today, setToday] = useState<string | null>(null);

  // The browser's today, read on mount — never during the server render (the month cards' own rule — HomeMonthCards.tsx held it until STATEMENTS-01, 2026-12-20, took them off /home).
  useEffect(() => {
    setToday(localToday());
  }, []);

  // Nothing is drawn before the day is known: the server render does not guess the browser's today.
  if (today === null) return null;

  // The one pair, as the address holds it now — the bar keeps no copy.
  const pair = homeDatePairOf(search);
  const dates = homeDatesOf(pair, today);
  return (
    <HomeDatesBarView
      dates={dates}
      lit={homePickOf(dates, today)}
      onBox={(side, value) => writeDates(homePairWith(pair, side, value, today))}
      onPick={(pick) => writeDates(homePickSpanOf(pick, today))}
    />
  );
}
