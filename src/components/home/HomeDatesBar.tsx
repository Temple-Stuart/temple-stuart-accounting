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
 *
 * FRAME-01 (Alex, 2026-12-29) — THE DATES ARE ONE BUTTON AND A PANEL. The list, the boxes beside it and the view that drew
 * them left. The bar is a button in the Dashboard's band (HomeBanner.tsx), whose words are the pick the dates light, Custom,
 * or the dates' own name when they read nothing (homeDatesWordsOf) — which is said, never mended. When the address's own dates
 * are refused, the refusals stand in the band beside it, in their own words. The button opens a panel of the frame's
 * (src/components/shell/FrameDialog.tsx) with the seven picks, each with the days it means today, and under them the two boxes.
 *
 * WHAT WRITES THE ADDRESS. A pick does, at once, and shuts the panel. A box does not: what is typed is held in the bar's one
 * more state, `typed` — the pair the boxes hold, which begins as the address's own when the panel opens and is null while it is
 * shut — and Apply writes it and shuts the panel. While the two boxes read nothing Apply cannot be pressed. Shutting the panel
 * in any other way writes nothing, and what was typed is gone with it. (Until this step a changed box wrote at once, and the
 * state beside it, `custom`, said whether the viewer had opened the boxes.) The write itself is the one it was: the browser's
 * own replace, every other param, the path and the anchor kept.
 */
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CalendarDays, ChevronDown } from 'lucide-react';
import FrameDialog from '@/components/shell/FrameDialog';
import type { IsoDay } from '@/lib/budget/report';
import { homeSpanWords } from '@/lib/home/homeBanner';
import {
  APPLY_DATES_WORDS, CUSTOM_DATES_WORDS, CUSTOM_WORDS, FROM_AFTER_TO_WORDS, HOME_DATES_NAME, HOME_DATES_TITLE,
  HOME_DATE_BOX_NAMES, HOME_DATE_PICKS, HOME_DATE_SIDES,
  homeDatePairOf, homeDatesOf, homePairWith, homePickOf, homePickSpanOf, homeSearchOf,
  type HomeDatePair, type HomeDatePick, type HomeDateSide, type HomeDates, type HomeDatesLit,
} from '@/lib/home/homeDates';
import { localToday } from '@/lib/localToday';

/** What the button says: the pick the dates light, Custom when they read a span that is no pick's, the dates' own name when they read nothing. */
export function homeDatesWordsOf(lit: HomeDatesLit | null): string {
  if (lit === null) return HOME_DATES_NAME;
  const pick = HOME_DATE_PICKS.find(({ key }) => key === lit);
  return pick === undefined ? CUSTOM_WORDS : pick.words;
}

/**
 * The inside of the panel, drawn: the picks, each with the days it means today and the one the address is on said to be pressed;
 * then the two boxes with the days they hold, the words when From is past Through, and Apply, which cannot be pressed while the
 * boxes read nothing. `typed` is what the two boxes read (homeDatesOf). Pure: no state, no read.
 */
export function HomeDatesPanel({ lit, typed, today, onPick, onBox, onApply }: {
  lit: HomeDatesLit | null;
  typed: HomeDates;
  today: IsoDay;
  onPick: (pick: HomeDatePick) => void;
  onBox: (side: HomeDateSide, value: string) => void;
  onApply: () => void;
}) {
  return (
    <>
      <ul>
        {HOME_DATE_PICKS.map(({ key, words }) => (
          <li key={key}>
            <button type="button" onClick={() => onPick(key)} aria-pressed={lit === key} className="fr-list__row" data-home-date-pick={key}>
              {words}
              <span>{homeSpanWords(homePickSpanOf(key, today))}</span>
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={(e) => { e.preventDefault(); onApply(); }} className="fr-custom">
        <h3>
          {CUSTOM_DATES_WORDS}
          {typed.daysWords !== null && <small data-home-days>{typed.daysWords}</small>}
        </h3>
        <div className="fr-custom__pair">
          {HOME_DATE_SIDES.map((side) => (
            <label key={side}>
              {HOME_DATE_BOX_NAMES[side]}
              <input type="date" value={typed[side]} onChange={(e) => onBox(side, e.target.value)} data-home-date-box={side} />
            </label>
          ))}
        </div>
        {typed.refusals.includes(FROM_AFTER_TO_WORDS) && <p role="alert" className="fr-list__failed">{FROM_AFTER_TO_WORDS}</p>}
        <button type="submit" className="fr-btn fr-btn--navy" disabled={typed.read === null} data-home-dates-apply>{APPLY_DATES_WORDS}</button>
      </form>
    </>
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
  // FRAME-01 (2026-12-29): the pair the panel's boxes hold; null while the panel is shut. The dates themselves stay in the address alone.
  const [typed, setTyped] = useState<HomeDatePair | null>(null);

  // The browser's today, read on mount — never during the server render (the month cards' own rule — HomeMonthCards.tsx held it until STATEMENTS-01, 2026-12-20, took them off /home).
  useEffect(() => {
    setToday(localToday());
  }, []);

  // Nothing is drawn before the day is known: the server render does not guess the browser's today.
  if (today === null) return null;

  // The one pair, as the address holds it now — the bar keeps no copy of it but what is being typed over.
  const pair = homeDatePairOf(search);
  const dates = homeDatesOf(pair, today);
  const lit = homePickOf(dates, today);
  const writeAndShut = (next: HomeDatePair) => { writeDates(next); setTyped(null); };
  return (
    <>
      <button type="button" onClick={() => setTyped(pair)} aria-haspopup="dialog" className="fr-btn fr-btn--glass" data-home-dates={lit ?? 'none'}>
        <CalendarDays aria-hidden="true" />
        {homeDatesWordsOf(lit)}
        <ChevronDown aria-hidden="true" />
      </button>
      {dates.refusals.length > 0 && <p role="alert" className="fr-band__refused" data-home-dates-refused>{`${dates.refusals.join('. ')}.`}</p>}
      <FrameDialog name="dates" title={HOME_DATES_TITLE} open={typed !== null} onClose={() => setTyped(null)}>
        {typed !== null && (
          <HomeDatesPanel
            lit={lit}
            typed={homeDatesOf(typed, today)}
            today={today}
            onPick={(pick) => writeAndShut(homePickSpanOf(pick, today))}
            onBox={(side, value) => setTyped(homePairWith(typed, side, value, today))}
            onApply={() => writeAndShut(typed)}
          />
        )}
      </FrameDialog>
    </>
  );
}
