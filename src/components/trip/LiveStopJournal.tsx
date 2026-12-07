'use client';

/**
 * LiveStopJournal (BLOG-LIVE-01, Alex, 2026-12-04) — the days of a live stop's page, modelled on TripPostJournal.tsx, which is not
 * changed: the stay as a calendar, seven across from the weekday of its first day; the open day, with its two arrows; the weeks.
 * Every day is in the markup — one shown, the rest carrying hidden. A day's seat, a week (it opens its first day) and the arrows open
 * a day; the week holding the open day is lit; at an end an arrow says so (aria-disabled), fades and does nothing when pressed.
 *
 * DAYS-03 (2026-12-07): an open day is drawn in the typed post's entry markup (TripPostJournal.tsx): its name and its place among the
 * days; its week's line and, when the week is titled, the join and its published title; its published paragraph, only when there is
 * one; its chips — the places marked went, each under its part of the day — only when it has some. A week's button says its title
 * after its when, only when titled. Until then an open day said its week's line and its chips, then its rows as cards — or the line
 * that said it had none — drawn on the server, in LiveStopView.tsx, and handed in, one per day.
 * A link that carries data-live-pick, anywhere on the page, opens that day and brings the days into view — the way TripPostJournal
 * listens for data-trip-post-pick, on its own attribute. The press is this component's to answer, so nothing is written to the address.
 *
 * Its one state is the open day, in React state alone: nothing stored, nothing in the address, no clock. The day it opens on is
 * worked out on the server and handed in. It imports no leaf as a value: every word and every figure reaches it as a prop. Which week
 * holds a day, and whether an arrow is at its end, are TripPostJournal's own two pure functions, imported.
 */

import { useEffect, useRef, useState } from 'react';
import type { CalendarSeat } from '@/lib/tripFigures';
import { arrowEnds, weekOfDay } from './TripPostJournal';

/** A chip of a day: its part of the day's label, then the place (DAYS-03, 2026-12-07 — the row's label, then its vendor, until then). */
export interface LiveJournalChip {
  kind: string;
  value: string;
}

/** A day of the stay, in the words it is drawn in. */
export interface LiveJournalDay {
  date: string;
  /** The day's name — its seat's, and the open day's first line. */
  label: string;
  /** Its seat's words: the date's own two digits. */
  seat: string;
  /** Its place among the days. */
  place: string;
  /** Its week's line. */
  week: string;
  /** DAYS-03 (2026-12-07): its week's published title — null while the week has none: then no join and no title are drawn. */
  weekTitle: string | null;
  /** DAYS-03 (2026-12-07): its published paragraph — null while it has none: then none is drawn. */
  story: string | null;
  chips: LiveJournalChip[];
}

/** A week: its number, its line, its published title (DAYS-03, 2026-12-07: null while it has none — then none is drawn) and its first day. */
export interface LiveJournalWeek {
  n: number;
  when: string;
  title: string | null;
  first: string;
}

export default function LiveStopJournal({ span, count, weekdays, seats, days, weeks, earlier, later, join, opens }: {
  span: string;
  count: string;
  weekdays: readonly string[];
  seats: readonly CalendarSeat[];
  days: readonly LiveJournalDay[];
  weeks: readonly LiveJournalWeek[];
  earlier: string;
  later: string;
  join: string;
  /** The day it opens on — its place among the days, from 0. */
  opens: number;
}) {
  if (!Number.isInteger(opens) || opens < 0 || opens >= days.length) throw new Error(`LiveStopJournal: it opens on day ${opens}, no day of ${days.length}`);
  const [open, setOpen] = useState(opens);
  const box = useRef<HTMLDivElement>(null);
  const weekStarts = weeks.map((week) => days.findIndex((day) => day.date === week.first));
  if (weekStarts.some((start) => start === -1)) throw new Error('LiveStopJournal: a week whose first day is no day of the stay');
  const openWeek = weekOfDay(weekStarts, open);
  const ends = arrowEnds(open, days.length);

  // a link that names a day, anywhere on the page: a press opens that day and brings the days into view
  useEffect(() => {
    const dates = days.map((day) => day.date);
    const onPress = (event: MouseEvent): void => {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest('a[data-live-pick]');
      if (link === null) return;
      const pick = link.getAttribute('data-live-pick');
      if (pick === null) return;
      const day = dates.indexOf(pick);
      if (day === -1) return;
      event.preventDefault();
      setOpen(day);
      if (box.current !== null) box.current.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    };
    document.addEventListener('click', onPress);
    return () => document.removeEventListener('click', onPress);
  }, [days]);

  return (
    <div className="ts-post-journal">
      <div className="ts-post-cal">
        <div className="ts-post-cal__head"><p className="ts-post-cal__span">{span}</p><p className="ts-post-cal__count">{count}</p></div>
        <div className="ts-post-cal__weekdays" aria-hidden="true">{weekdays.map((weekday, i) => <span key={i}>{weekday}</span>)}</div>
        <div className="ts-post-cal__grid">
          {seats.map((seat) => {
            const entry = seat.entry;
            if (entry === null) return <span key={seat.date} className="ts-post-day ts-post-day--none" aria-hidden="true" />;
            return (
              <button key={seat.date} type="button" className={entry === open ? 'ts-post-day ts-post-day--on' : 'ts-post-day'} aria-label={days[entry].label} aria-pressed={entry === open} data-live-pick={seat.date} onClick={() => setOpen(entry)}>
                {days[entry].seat}
              </button>
            );
          })}
        </div>
      </div>
      <div className="ts-post-entries ts-live-days" ref={box}>
        <div className="ts-post-steps">
          <button type="button" className={ends.earlier ? 'ts-post-step ts-post-step--off' : 'ts-post-step'} aria-label={earlier} aria-disabled={ends.earlier} onClick={() => { if (!ends.earlier) setOpen(open - 1); }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 3L5 8l5 5" /></svg>
          </button>
          <button type="button" className={ends.later ? 'ts-post-step ts-post-step--off' : 'ts-post-step'} aria-label={later} aria-disabled={ends.later} onClick={() => { if (!ends.later) setOpen(open + 1); }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3l5 5-5 5" /></svg>
          </button>
        </div>
        {days.map((day, i) => (
          <div key={day.date} className="ts-post-entry" data-live-day={day.date} hidden={i !== open}>
            <p className="ts-post-entry__day"><span>{day.label}</span>{join}{day.place}</p>
            <p className="ts-post-entry__week">{day.week}{day.weekTitle !== null && <>{join}<span>{day.weekTitle}</span></>}</p>
            {day.story !== null && <p className="ts-post-entry__story">{day.story}</p>}
            {day.chips.length > 0 && (
              <div className="ts-post-entry__chips">
                {day.chips.map((chip, c) => <span key={c} className="ts-post-chip"><span className="ts-post-chip__kind">{chip.kind}</span><span>{chip.value}</span></span>)}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="ts-post-weeks">
        {weeks.map((week, w) => (
          <button key={week.n} type="button" className={w === openWeek ? 'ts-post-week ts-post-week--on' : 'ts-post-week'} aria-pressed={w === openWeek} data-live-pick={week.first} onClick={() => setOpen(weekStarts[w])}>
            <span className="ts-post-week__when">{week.when}</span>{week.title !== null && <span className="ts-post-week__title">{week.title}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
