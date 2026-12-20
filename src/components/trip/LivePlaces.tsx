'use client';

/**
 * LivePlaces (BLOG-01, Alex, 2026-12-20) — THE EVENTS SECTION'S BODY on a stop's page (LiveStopView.tsx draws it inside its PostSection): the
 * places on the stop's plan (BLOG-02, 2026-12-20: been or still ahead — the places I'd been until then), one kind of spending at a time, and Join me's cards. Every word and every figure is handed in, worked out by the leaf
 * (src/lib/livePlaces.ts livePlacesOf) and the view (a row's ink, by typeInkOf); none is typed here, and nothing is added up.
 *   · THE BUBBLES — a button each, aria-pressed (and the open one's class, --on, which the look reads): Join me first when there is a join,
 *     then each TYPE, each with its count. A tap opens its row; the row opened first is the leaf's (`opens`). BLOG-02 (Alex, 2026-12-20): and a day's
 *     JOIN mark (data-live-join-mark, LiveStopJournal.tsx), pressed anywhere on the page, opens Join me's row, whichever bubble is open — the
 *     way LiveStopJournal.tsx answers data-live-pick, on its own attribute; the mark's own link still brings the events into view. Which one is open lives in React state alone: no storage, no cookie, no URL.
 *   · THE ROWS — every row is in the markup, the open one shown and the rest carrying hidden. A TYPE's row says its account and its TYPE, its
 *     places counted and its money against the plan; then its cards, in a native sideways scroller — scroll-snap, a previous and a next
 *     button (the journal's own arrows, ts-post-step, each with its own class, which a screen with no hover hides), and the left and right arrow keys.
 *   · A PLACE'S CARD — its TYPE's ink band on top (plain where its TYPE has no ink), its name, its stars, its dates and its visits (a stay:
 *     its nights; BLOG-02, 2026-12-20: none where none of its rows went) and its tag ("Coming up", on a place still ahead — BLOG-02), its money line with its under
 *     or over chip (BLOG-02: or its plan alone, with no chip), and Map ↗, a plain link out in a new tab. Its name is a link that opens the
 *     journal on its first day, as a pick's link did (data-live-pick, which LiveStopJournal.tsx answers); it covers the card.
 *   · A JOIN ME CARD — its TYPE's ink band, then what the Join me section drew for an entry — its TYPE, its name (a link to its day), when,
 *     its mode, its lines — and its join button (LiveJoinButton.tsx). Its hooks are the section's were: data-live-joins on the list,
 *     data-live-join on a card, data-live-join-line on a line.
 */

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'; // BLOG-02 (2026-12-20): and useEffect — the JOIN mark's press, answered
import type { LivePlacesBubble, LivePlacesJoin, LivePlacesType } from '@/lib/livePlaces';
import LiveJoinButton from './LiveJoinButton';

/** A TYPE's row and a Join me card, each with its ink — the port's class, or null: its TYPE holds no ink, and its band is plain. */
export type LivePlacesTypeInked = LivePlacesType & { ink: string | null };
export type LivePlacesJoinInked = LivePlacesJoin & { ink: string | null };

/** A card's band: its TYPE's ink, or plain. */
const bandClass = (ink: string | null): string => (ink === null ? 'ts-live-events__band ts-live-events__band--plain' : `ts-live-events__band ${ink}`);

/** A row of cards: its head, then the cards in a sideways scroller between its two arrows. */
function Row({ label, hidden, joins, earlier, later, head, children }: { label: string; hidden: boolean; joins: boolean; earlier: string; later: string; head: ReactNode; children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  // a press of an arrow, or of an arrow key on the row: the row moves by its own width, smoothly unless the reader asks for less motion
  const step = (way: -1 | 1): void => {
    if (list.current !== null) list.current.scrollBy({ left: way * list.current.clientWidth, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const onKey = (event: KeyboardEvent<HTMLUListElement>): void => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    step(event.key === 'ArrowLeft' ? -1 : 1);
  };
  return (
    <div className="ts-live-events__row" hidden={hidden}>
      {head}
      <div className="ts-live-events__rail">
        <button type="button" className="ts-post-step ts-live-events__step" aria-label={earlier} onClick={() => step(-1)}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 3L5 8l5 5" /></svg>
        </button>
        <ul ref={list} className="ts-live-events__cards" tabIndex={0} aria-label={label} onKeyDown={onKey} data-live-joins={joins ? true : undefined}>
          {children}
        </ul>
        <button type="button" className="ts-post-step ts-live-events__step" aria-label={later} onClick={() => step(1)}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3l5 5-5 5" /></svg>
        </button>
      </div>
    </div>
  );
}

export default function LivePlaces({ bubbles, joinKey, opens, types, joins, journal, map, earlier, later }: {
  bubbles: LivePlacesBubble[];
  /** Join me's bubble's key (src/lib/livePlaces.ts LIVE_PLACES_JOIN_KEY, handed in: this piece imports the leaf's types alone). */
  joinKey: string;
  /** The bubble opened first (livePlacesOf). */
  opens: string;
  types: LivePlacesTypeInked[];
  joins: LivePlacesJoinInked[];
  /** The journal's href — a card's link opens it on its day. */
  journal: string;
  /** The map link's words. */
  map: string;
  /** The two arrows, named for a screen reader. */
  earlier: string;
  later: string;
}) {
  const [open, setOpen] = useState(opens);
  const joinBubble = bubbles.find((bubble) => bubble.key === joinKey);
  // BLOG-02 (Alex, 2026-12-20): A DAY'S JOIN MARK, pressed anywhere on the page, opens Join me, whichever bubble is open. Its press is answered
  // here, in React state alone (nothing stored, no cookie, nothing written to the address); the mark's own link still brings the events into view.
  // A section with no join has no mark to answer — a mark is a join's: the day bars mark the very rows liveJoinsOf reads (src/lib/liveStops.ts) —
  // and listens for none.
  const joinOpens = joinBubble !== undefined;
  useEffect(() => {
    if (!joinOpens) return;
    const onPress = (event: MouseEvent): void => {
      if (!(event.target instanceof Element) || event.target.closest('a[data-live-join-mark]') === null) return;
      setOpen(joinKey);
    };
    document.addEventListener('click', onPress);
    return () => document.removeEventListener('click', onPress);
  }, [joinOpens, joinKey]);
  return (
    <div className="ts-live-events">
      <div className="ts-live-events__bubbles">
        {bubbles.map((bubble) => (
          <button key={bubble.key} type="button" className={bubble.key === open ? 'ts-live-events__bubble ts-live-events__bubble--on' : 'ts-live-events__bubble'} aria-pressed={bubble.key === open} onClick={() => setOpen(bubble.key)}>
            {bubble.label}<span className="ts-live-events__count">{bubble.count}</span>
          </button>
        ))}
      </div>
      {joinBubble !== undefined && (
        <Row label={joinBubble.label} hidden={open !== joinBubble.key} joins earlier={earlier} later={later} head={null}>
          {joins.map((join, at) => (
            <li key={at} className="ts-live-events__card" data-live-join={join.item.date}>
              <span className={bandClass(join.ink)} aria-hidden="true" />
              <p className="ts-live-words__head"><span className="ts-post-chip__kind">{join.item.kind}</span><a href={journal} className="ts-live-words__name" data-live-pick={join.item.date}>{join.item.name}</a><span className="ts-live-words__when">{join.item.when}</span><span className="ts-live-words__state">{join.item.mode}</span></p>
              {join.item.lines.map((line) => <div key={line.key} data-live-join-line={line.key}><p className="ts-live-words__label">{line.label}</p><p className="ts-live-words__text">{line.text}</p></div>)}
              <LiveJoinButton {...join.facts} />
            </li>
          ))}
        </Row>
      )}
      {types.map((type) => (
        <Row key={type.key} label={type.kind} hidden={open !== type.key} joins={false} earlier={earlier} later={later} head={(
          <p className="ts-live-events__head"><span className="ts-live-events__account">{type.category}</span><span className="ts-live-events__kind">{type.kind}</span><span className="ts-live-events__said">{type.count}</span>{type.money !== null && <span className="ts-live-events__said">{type.money}</span>}</p>
        )}>
          {type.cards.map((card, at) => (
            <li key={at} className="ts-live-events__card">
              <span className={bandClass(type.ink)} aria-hidden="true" />
              <a href={journal} className="ts-live-events__name" data-live-pick={card.day}>{card.vendor}</a>
              {card.stars !== null && <p className="ts-live-events__stars">{card.stars}</p>}
              <p className="ts-live-events__line"><span>{card.dates}</span>{card.visits !== null && <span>{card.visits}</span>}{card.tag !== null && <span className="ts-live-events__tag">{card.tag}</span>}</p>
              {card.money !== null && <p className="ts-live-events__money"><span>{card.money.line}</span>{card.money.chip !== null && <span className={`ts-live-events__chip ts-live-events__chip--${card.money.chip.sign}`}>{card.money.chip.text}</span>}</p>}
              <a href={card.map} className="ts-live-events__map" target="_blank" rel="noopener noreferrer">{map}</a>
            </li>
          ))}
        </Row>
      ))}
    </div>
  );
}
