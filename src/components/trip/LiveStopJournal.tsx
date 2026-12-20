'use client';

/**
 * LiveStopJournal (BLOG-LIVE-01, Alex, 2026-12-04) — the days of a live stop's page, modelled on TripPostJournal.tsx, which is not
 * changed: the stay as a calendar, seven across from the weekday of its first day; the open day, with its two arrows; the weeks.
 * Every day is in the markup — one shown, the rest carrying hidden. A day's seat, a week (it opens its first day) and the arrows open
 * a day; the week holding the open day is lit; at an end an arrow says so (aria-disabled), fades and does nothing when pressed.
 *
 * MYWORDS-01 (Alex, 2026-12-08): an open day is drawn in the typed post's entry markup (TripPostJournal.tsx): its name and its place
 * among the days; its week's line alone; then, only when it has some, its items — DAYCAL-01 (2026-12-19): as bars on the day's hours, in the same list: first a line an hour (aria-hidden: a line says nothing an item does not), then each item at the rows and the columns handed in, wearing its shape's class and its ink's, or the plain one where its TYPE has none; one under another, in a list, until then — each its TYPE, its name, its clock and its
 * state when it has them, then (DAYCAL-01, 2026-12-19) its mark where its row hands a hosted event — a link in the page's own chip that opens the join section (BLOG-02, 2026-12-20: the events on Join me — the mark carries data-live-join-mark, which LivePlaces.tsx answers) — then its own words, each line its label and its text as typed; every word a text child, nothing set as HTML.
 * A week's button says its when alone. DAYS-03 (2026-12-07) until then: the week's published title, the day's published paragraph and
 * its chips; until DAYS-03 its week's line and its chips, then its rows as cards, drawn on the server in LiveStopView.tsx, one per day.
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

/** MYWORDS-01 (2026-12-08): a line of an item's own words — which of the three it is, its label and its text, as typed. */
export interface LiveJournalLine { key: 'why' | 'notes' | 'what'; label: string; text: string }

/** MYWORDS-01 (2026-12-08): an item of a day — SHOWALL-01 (2026-12-09): any, recorded or not (a recorded one until then) — its TYPE, its name, its clock in words and its state (null when it went, else the skipped word or the planned word; null but on a skipped row until then), and its lines. A chip — its part of the day's label, then the place (DAYS-03, 2026-12-07) — until then. */
export interface LiveJournalItem { kind: string; name: string; when: string | null; state: string | null; lines: LiveJournalLine[]; at: { rowFrom: number; rowTo: number; colFrom: number; colSpan: number }; shape: 'top' | 'bar' | 'mark'; ink: string | null; host: { label: string; href: string } | null } // DAYCAL-01 (2026-12-19): and its place on the day's grid (its rows and its columns, each a grid line counted from 1), its shape — on top: no extent · a bar: an exact extent · a mark: the calendar's marker — its ink's class (null: its TYPE has none) and its mark's words with the section they open (null: its row hands no hosted event); `when` holds both clocks where its extent is exact. Each is worked out on the server (src/lib/liveDayBars.ts) and handed in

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
  /** MYWORDS-01 (2026-12-08): its items in clock order — SHOWALL-01 (2026-12-09): every row of the day, each with its state (each a row of the day that holds a record until then) — an empty list draws none. Its week's published title, its published paragraph and its chips (DAYS-03, 2026-12-07) until then. */
  items: LiveJournalItem[]; hours: { label: string; rowFrom: number; rowTo: number }[]; columns: number; // DAYCAL-01 (2026-12-19): and its hour lines, each its label and its rows — none when no item has an extent — and how many equal columns stand after the hours'
}

/** A week: its number, its line and its first day — MYWORDS-01 (2026-12-08); and its published title (DAYS-03, 2026-12-07: null while it had none) until then. */
export interface LiveJournalWeek {
  n: number;
  when: string;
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
            <p className="ts-post-entry__week">{day.week}</p>
            {day.items.length > 0 && (
              <ol className="ts-live-words ts-live-bars" style={{ gridTemplateColumns: `var(--ts-live-hours) repeat(${day.columns}, minmax(0, 1fr))` }}>
                {day.hours.map((hour, at) => <li key={at} className="ts-live-bars__hour" aria-hidden="true" style={{ gridRow: `${hour.rowFrom} / ${hour.rowTo}` }}><span>{hour.label}</span></li>)}{day.items.map((item, at) => (
                  <li key={at} className={`ts-live-words__item ts-live-bars__bar${item.shape === 'bar' ? '' : ` ts-live-bars__bar--${item.shape}`} ${item.ink === null ? 'ts-live-bars__ink--plain' : item.ink}`} data-live-word style={{ gridRow: `${item.at.rowFrom} / ${item.at.rowTo}`, gridColumn: `${item.at.colFrom} / span ${item.at.colSpan}` }}>
                    <p className="ts-live-words__head"><span className="ts-post-chip__kind">{item.kind}</span><span className="ts-live-words__name">{item.name}</span>{item.when !== null && <span className="ts-live-words__when">{item.when}</span>}{item.state !== null && <span className="ts-live-words__state">{item.state}</span>}{item.host !== null && <a href={item.host.href} className="ts-post-chip" data-live-join-mark>{item.host.label}</a>}</p>
                    {item.lines.map((line) => <div key={line.key} data-live-word-line={line.key}><p className="ts-live-words__label">{line.label}</p><p className="ts-live-words__text">{line.text}</p></div>)}
                  </li>
                ))}
              </ol>
            )}
          </div>
        ))}
      </div>
      <div className="ts-post-weeks">
        {weeks.map((week, w) => (
          <button key={week.n} type="button" className={w === openWeek ? 'ts-post-week ts-post-week--on' : 'ts-post-week'} aria-pressed={w === openWeek} data-live-pick={week.first} onClick={() => setOpen(weekStarts[w])}>
            <span className="ts-post-week__when">{week.when}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
