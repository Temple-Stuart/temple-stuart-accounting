'use client';

/**
 * HomeDatesBar — ONE DATES BAR, FIRST ON /home (DATES-01, Alex, 2026-12-20): a From box, the word between, a To box — each
 * named for a screen reader — the days they hold, then the four picks of homeDates.ts (HOME_DATE_PICKS), the one the
 * dates read lit, or CUSTOM_WORDS lit when they read no pick's span (buttons and a framed word until DASH-03, 2026-12-27:
 * one list now, and the boxes drawn only when they are needed — the note under this one). Both Personal cards read its one pair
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
 * DASH-03 (Alex, 2026-12-27) — THE DATES ARE ONE LIST: the four picks and Custom are the options of one dropdown at the
 * bar's right, showing the one the dates are on — the four buttons and the dashed word Custom are gone. The two date boxes,
 * the word between and the days words are drawn only while the dates are custom, while they read nothing (so a param that is
 * not a day can be mended; the list then shows its own name, which cannot be chosen), or while the viewer chose Custom in the
 * list. Choosing Custom opens the boxes and writes nothing: the address changes when a box does. Choosing a pick writes its
 * span and shuts them. Whether Custom was chosen is the bar's one more state (`custom`) — it is no date: the dates stay in
 * the address alone. The list is the browser's own select, its arrow replaced by a drawn one that takes no press.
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
type OnCustom = () => void;

/** The list's value for Custom — and what the dates light when they read a span that is no pick's. */
const CUSTOM_VALUE: HomeDatesLit = 'custom';
/** The list's value when the dates read nothing: its own name is shown, and cannot be chosen. */
const NO_PICK = '';
/** A date box (DASH-03, 2026-12-27: the Dashboard card's ground, line and navy, 44px tall; the cards' own small box until then). */
const BOX = 'h-11 rounded-md border border-[color:var(--ts-dash-line)] bg-[var(--ts-dash-card)] px-3 text-sm text-[color:rgb(var(--ts-castle-navy))]';
/** The list (DASH-03, 2026-12-27): the box's look, the browser's own arrow taken off, room at its right for the drawn one. */
const LIST = 'h-11 cursor-pointer appearance-none rounded-md border border-[color:var(--ts-dash-line)] bg-[var(--ts-dash-card)] pl-4 pr-10 text-sm text-[color:rgb(var(--ts-castle-navy))]';
/** The list's arrow, drawn over its right edge: it takes no press, so a press on it opens the list. */
const ARROW = 'pointer-events-none absolute right-[15px] h-3 w-3 text-[color:rgb(var(--ts-castle-navy))]';
/** A refusal in words — the cards' own refused line until DATES-01 (the Time tab's failed line, LedgerSection.tsx). */
const REFUSED = 'mt-2 text-xs px-3 py-2 rounded border bg-red-50 border-red-200 text-red-800';

/**
 * The bar, drawn (DASH-03, 2026-12-27): while the dates are custom, read nothing, or the viewer chose Custom — the From box,
 * the word between, the To box and the days they hold; then the one list of the four picks and Custom, showing the one the
 * dates are on (`lit`; null shows the list's own name, which cannot be chosen) or Custom when the viewer chose it (`custom`);
 * then each refusal in its own words under the bar. Pure: no state, no read.
 */
export function HomeDatesBarView({ dates, lit, custom, onBox, onPick, onCustom }: { dates: HomeDates; lit: HomeDatesLit | null; custom: boolean; onBox: OnBox; onPick: OnPick; onCustom: OnCustom }) {
  const boxes = custom || lit === CUSTOM_VALUE || lit === null;
  const shown = custom ? CUSTOM_VALUE : lit === null ? NO_PICK : lit;
  return (
    <section aria-label={HOME_DATES_NAME} data-home-dates>
      <div className="flex flex-wrap items-center justify-end gap-x-2 gap-y-2 text-sm text-text-muted">
        {boxes && (
          <>
            <input type="date" value={dates.from} onChange={(e) => onBox('from', e.target.value)} aria-label={HOME_DATE_BOX_NAMES.from} className={BOX} data-home-date-box="from" />
            <span>{HOME_DATES_BETWEEN_WORD}</span>
            <input type="date" value={dates.to} onChange={(e) => onBox('to', e.target.value)} aria-label={HOME_DATE_BOX_NAMES.to} className={BOX} data-home-date-box="to" />
            {dates.daysWords !== null && (
              <>
                <span aria-hidden="true">{NOTE_JOIN.trim()}</span>
                <span data-home-days>{dates.daysWords}</span>
              </>
            )}
          </>
        )}
        <span className="relative inline-flex items-center sm:ml-1">
          <select value={shown} onChange={(e) => (e.target.value === CUSTOM_VALUE ? onCustom() : onPick(e.target.value as HomeDatePick))} aria-label={HOME_DATES_NAME} className={LIST} data-home-date-list={shown}>
            {lit === null && !custom && <option value={NO_PICK} disabled>{HOME_DATES_NAME}</option>}
            {HOME_DATE_PICKS.map(({ key, words }) => (
              <option key={key} value={key} data-home-date-pick={key}>{words}</option>
            ))}
            <option value={CUSTOM_VALUE} data-home-date-custom>{CUSTOM_WORDS}</option>
          </select>
          <svg className={ARROW} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 6l4.5 4.5L12.5 6" /></svg>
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
  // DASH-03 (2026-12-27): whether the viewer chose Custom in the list. It is no date — the dates stay in the address alone.
  const [custom, setCustom] = useState(false);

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
      custom={custom}
      onBox={(side, value) => writeDates(homePairWith(pair, side, value, today))}
      onPick={(pick) => { setCustom(false); writeDates(homePickSpanOf(pick, today)); }}
      onCustom={() => setCustom(true)}
    />
  );
}
