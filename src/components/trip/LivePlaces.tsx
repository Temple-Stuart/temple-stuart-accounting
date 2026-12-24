'use client';

/**
 * LivePlaces (BLOG-01, Alex, 2026-12-20) — THE EVENTS SECTION'S BODY on a stop's page (LiveStopView.tsx draws it inside its PostSection).
 * BLOG-04 (Alex, 2026-12-21): JOIN ME'S CARDS ALONE — the events the stop's owner hosts, past and upcoming. Every word and every figure is handed in, worked out by
 * the leaf (src/lib/livePlaces.ts livePlacesOf) and the view (a card's ink, by typeInkOf); none is typed here, and nothing is added up.
 *   · THE BUBBLES — a button each, aria-pressed (and the open one's class, --on, which the look reads): Join me's, with its count — the one
 *     bubble. A tap opens its row; the row opened first is the leaf's (`opens`). BLOG-02 (Alex, 2026-12-20): and a day's JOIN mark
 *     (data-live-join-mark, LiveStopJournal.tsx), pressed anywhere on the page, opens Join me's row, whichever bubble is open — the way
 *     LiveStopJournal.tsx answers data-live-pick, on its own attribute; the mark's own link still brings the events into view. Which one is
 *     open lives in React state alone: no storage, no cookie, no URL.
 *   · THE ROW — Join me's, in the markup, shown while its bubble is open (carrying hidden otherwise): its cards in a native sideways scroller —
 *     scroll-snap, a previous and a next button (the journal's own arrows, ts-post-step, each with its own class, which a screen with no hover
 *     hides), and the left and right arrow keys.
 *   · A JOIN ME CARD — CARDS-01 (Alex, 2026-12-21): a column, from its top: its TYPE's ink band (plain where its TYPE has no ink); its TYPE;
 *     its name, which opens the journal on its day — and ahead of it, when its row holds a vendor, its map pin (lucide-react's MapPin): a
 *     Google Maps search for that vendor, a plain link out opening a tab of its own, rel noopener noreferrer, named for a screen reader (the
 *     leaf's `map`); when — each on its own line; its lines, what the Join me section drew for an entry; then its FOOT, pinned to its bottom
 *     whatever the card above it holds: its join button (LiveJoinButton.tsx), handed its four facts and nothing else — the line said, the row,
 *     the route's message — or, for an event gone by (its facts none: nothing is left to join), the row with its state's words in its one
 *     cell and no button; then, when its row holds an Instagram tag, the bubble: Instagram's mark (public/logos/instagram.svg, through a mask)
 *     and the tag's @ (instagramTagWords), linking the tag's page (instagramTagHref) in a tab of its own, rel noopener noreferrer. STOPPAGE-01
 *     (Alex, 2026-12-21): when its row's TYPE holds a WhatsApp group link (the leaf's `whatsapp`), the foot's row holds a second cell, its
 *     WhatsApp button — WhatsApp's mark (public/logos/whatsapp.svg, through a mask) and its words, linking the group in a tab of its own, rel
 *     noopener noreferrer — beside the join button (handed to LiveJoinButton as `beside`) or beside the state's words, half and half by the
 *     row's grid; alone, full width, when the row holds no join cell. With no link the row is as it was. UNTIL THEN
 *     one head — its TYPE, its name, when and its mode — then its lines and its button row; one gone by said so where its mode stood, with no
 *     button row. Its hooks are the section's were: data-live-joins on the list, data-live-join on a card, data-live-join-line on a line.
 *
 * BLOG-04 (2026-12-21) — WHAT IT DREW UNTIL THEN: the places on the stop's plan too (BLOG-02, 2026-12-20: been or still ahead — the places I'd
 * been until then), one kind of spending at a time, and Join me's cards.
 *   · THE BUBBLES — Join me first when there is a join, then each TYPE, each with its count.
 *   · THE ROWS — every row is in the markup, the open one shown and the rest carrying hidden. A TYPE's row says its account and its TYPE, its
 *     places counted and its money against the plan; then its cards, in the same sideways scroller.
 *   · A PLACE'S CARD — its TYPE's ink band on top (plain where its TYPE has no ink), its name, its stars, its dates and its visits (a stay:
 *     its nights; BLOG-02, 2026-12-20: none where none of its rows went) and its tag ("Coming up", on a place still ahead — BLOG-02), its money line with its under
 *     or over chip (BLOG-02: or its plan alone, with no chip), and Map ↗, a plain link out in a new tab. Its name is a link that opens the
 *     journal on its first day, as a pick's link did (data-live-pick, which LiveStopJournal.tsx answers); it covers the card.
 * With them went the props `types` (each TYPE's row with its ink — LivePlacesTypeInked) and `map` (the map link's words), and a row's `head`
 * (a TYPE's row's head) and `joins` (whether a row's list was Join me's — data-live-joins; Join me's is the one row now).
 */

import { useEffect, useReducer, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'; // BLOG-02 (2026-12-20): and useEffect — the JOIN mark's press, answered // EVENTGUESTS-01 (2026-12-24): and useReducer — each event's answers, counted
import type { LivePlacesBubble, LivePlacesJoin } from '@/lib/livePlaces'; // BLOG-04 (2026-12-21): and LivePlacesType, a TYPE's row, until then
import LiveJoinButton from './LiveJoinButton'; import LivePeople from './LivePeople'; // EVENTGUESTS-01 (2026-12-24): and a card's going line, with who is going under it
import { MapPin } from 'lucide-react'; // CARDS-01 (2026-12-21): a Join me card's map pin — the app's own pin (src/components/trips/PublicActivitySearch.tsx, PublicTransferSearch.tsx)
import { instagramTagHref, instagramTagWords } from '@/lib/operations/planVendor'; // CARDS-01 (2026-12-21): a tag's @ and its page — the one rule for each

/** A Join me card with its ink — the port's class, or null: its TYPE holds no ink, and its band is plain. BLOG-04 (2026-12-21): and a TYPE's row with its ink (LivePlacesTypeInked) until then. */
export type LivePlacesJoinInked = LivePlacesJoin & { ink: string | null };

/** A card's band: its TYPE's ink, or plain. */
const bandClass = (ink: string | null): string => (ink === null ? 'ts-live-events__band ts-live-events__band--plain' : `ts-live-events__band ${ink}`);

/** STOPPAGE-01 (Alex, 2026-12-21): a Join me card's WhatsApp button — WhatsApp's mark, then its words — the group its row's TYPE holds, opened in a tab of its own, rel noopener noreferrer: a cell of the card's foot row. Exported, pure, so its markup is read as drawn beside every act of the join button (stopPage01.test.ts W6). */
export function WhatsAppCell({ href, words }: { href: string; words: string }) {
  return <a href={href} className="ts-live-events__whatsapp" target="_blank" rel="noopener noreferrer"><span className="ts-live-events__whatsapp-mark" aria-hidden="true" /><span className="ts-live-events__whatsapp-words">{words}</span></a>;
}

/** Join me's row of cards: the cards in a sideways scroller between its two arrows. BLOG-04 (2026-12-21): a row of cards, its head first, Join me's or a TYPE's (`joins`, `head`), until then. REELS-01 (2026-12-22): exported — the reel series' row (LiveReels.tsx) is drawn in this one, never in a copy of it. */
export function Row({ label, hidden, earlier, later, children }: { label: string; hidden: boolean; earlier: string; later: string; children: ReactNode }) {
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
      <div className="ts-live-events__rail">
        <button type="button" className="ts-post-step ts-live-events__step" aria-label={earlier} onClick={() => step(-1)}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 3L5 8l5 5" /></svg>
        </button>
        <ul ref={list} className="ts-live-events__cards" tabIndex={0} aria-label={label} onKeyDown={onKey} data-live-joins>
          {children}
        </ul>
        <button type="button" className="ts-post-step ts-live-events__step" aria-label={later} onClick={() => step(1)}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3l5 5-5 5" /></svg>
        </button>
      </div>
    </div>
  );
}
/** EVENTGUESTS-01 (Alex, 2026-12-24): how many times each event's join button has held the visitor's own answer, by the event's id — the count one more answer makes of it. Pure; on the blank line that stood here. */ const answersAfter = (held: Readonly<Record<string, number>>, eventId: string): Readonly<Record<string, number>> => ({ ...held, [eventId]: (held[eventId] ?? 0) + 1 });
export default function LivePlaces({ bubbles, joinKey, opens, joins, journal, earlier, later }: { // BLOG-04 (2026-12-21): and `types` and `map`, the TYPES' rows and a place's map link's words, until then
  bubbles: LivePlacesBubble[];
  /** Join me's bubble's key (src/lib/livePlaces.ts LIVE_PLACES_JOIN_KEY, handed in: this piece imports the leaf's types alone). */
  joinKey: string;
  /** The bubble opened first (livePlacesOf). */
  opens: string;
  joins: LivePlacesJoinInked[];
  /** The journal's href — a card's link opens it on its day. */
  journal: string;
  /** The two arrows, named for a screen reader. */
  earlier: string;
  later: string;
}) {
  const [open, setOpen] = useState(opens); const [answers, onMine] = useReducer(answersAfter, {}); // EVENTGUESTS-01 (2026-12-24): and each event's answers, counted — `onMine` is the reducer's own dispatch, one function at every draw, so a button's effect runs for its answer and never for a redraw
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
        <Row label={joinBubble.label} hidden={open !== joinBubble.key} earlier={earlier} later={later}>
          {joins.map((join, at) => (
            <li key={at} className="ts-live-events__card" data-live-join={join.item.date}>
              <span className={bandClass(join.ink)} aria-hidden="true" />
              <p className="ts-post-chip__kind">{join.item.kind}</p>
              <p className="ts-live-events__title">{join.map !== null && <a href={join.map.href} className="ts-live-events__pin" target="_blank" rel="noopener noreferrer" aria-label={join.map.label}><MapPin size={16} aria-hidden="true" /></a>}<a href={journal} className="ts-live-words__name" data-live-pick={join.item.date}>{join.item.name}</a></p>
              <p className="ts-live-words__when">{join.item.when}</p>
              {/* CARDS-01 (2026-12-21): its TYPE, its name and when, each its own line — one head until then, `<p className="ts-live-words__head">` holding the four: the TYPE, the name, when and the mode (ts-live-words__state) */}
              {join.item.lines.map((line) => <div key={line.key} data-live-join-line={line.key}><p className="ts-live-words__label">{line.label}</p>{line.key === 'going' && join.facts !== null ? <LivePeople eventId={join.facts.eventId} text={line.text} answers={answers[join.facts.eventId] ?? 0} /> : <p className="ts-live-words__text">{line.text}</p>}</div>)}{/* EVENTGUESTS-01 (2026-12-24): the going line of an event ahead is LivePeople's — the same words, and who is going under them once the visitor's own answer is held; every line as it is on the others, and on an event gone by */}
              <div className="ts-live-events__foot">
                {join.facts !== null ? <LiveJoinButton {...join.facts} onMine={onMine} beside={join.whatsapp === null ? null : <WhatsAppCell {...join.whatsapp} />} /> : <div className="ts-live-events__buttons"><p className="ts-live-events__gone">{join.item.mode}</p>{join.whatsapp !== null && <WhatsAppCell {...join.whatsapp} />}</div>}
                {join.tag !== null && <a href={instagramTagHref(join.tag)} className="ts-live-events__instagram" target="_blank" rel="noopener noreferrer"><span className="ts-live-events__instagram-mark" aria-hidden="true" /><span className="ts-live-events__instagram-tag">{instagramTagWords(join.tag)}</span></a>}
              </div>
              {/* CARDS-01 (2026-12-21): the foot — the join button, or the row with the state's words; then the bubble — `{join.facts !== null && <LiveJoinButton {...join.facts} />}` alone until then (BLOG-04, 2026-12-21: no button row on a card of an event that already happened; every card's button until then) */}
              {/* STOPPAGE-01 (2026-12-21): and in the foot's row, when its TYPE holds a link, the WhatsApp button second — `<LiveJoinButton {...join.facts} />` and the state's words alone in their row until then */}
            </li>
          ))}
        </Row>
      )}
      {/* BLOG-04 (2026-12-21): a TYPE's row after Join me's, each its head (its account, its TYPE, its places counted, its money against the plan) and a card a place (its name, a link to its first day; its stars; its dates, visits and tag; its money and chip; Map ↗), until then */}
    </div>
  );
}
