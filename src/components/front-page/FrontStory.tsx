'use client';

/**
 * FRONT-PAGE-01 (Alex, design canvas, 2026-12-28) — THE GUEST HOME PAGE'S MY STORY: the live trips the page already reads (src/lib/liveStopCards.ts,
 * handed in), newest first, one card each. The words and the figures are the homes' the older cards read: the dates, the place, the page's
 * address, the three cost lines and Budget and Actual.
 *
 * THE ROW moves by one card at a press of an arrow, and each arrow goes quiet at its end. View all posts lays every card out in a grid, and
 * then goes. Trip costs opens that card's table and shuts the one before. A trip still to come says See the plan.
 *
 * WHEN THE READ FAILED, one line says so and no card is drawn.
 */

import { useCallback, useEffect, useRef, useState, type Ref } from 'react';
import { FRONT_IDS, FRONT_STORY } from '@/lib/frontPage';
import type { FrontDoorLive, LiveStopCard } from '@/lib/liveStopCards';
import { liveStopCostRows, tripPostHref } from '@/lib/tripPostWords';
import { LIVE_COST_HEADS, LIVE_STOPS_UNREAD, stayWords, titlePlace } from '@/lib/wasHereWords';

/** Where the row stands: at its first card, at its last, or between them. */
export interface FrontRowEnds {
  readonly start: boolean;
  readonly end: boolean;
}
/** As the page opens: at its first card. */
export const FRONT_ROW_START: FrontRowEnds = { start: true, end: false };
/** A row's edge, give or take a pixel: a browser may rest between two. */
const SLACK = 1;

function Arrow({ words, quiet, path, onPress }: { words: string; quiet: boolean; path: string; onPress: () => void }) {
  return <button className="fp-step" type="button" aria-label={words} disabled={quiet} onClick={onPress}><svg viewBox="0 0 9 15" aria-hidden="true"><path d={path} /></svg></button>;
}

export function FrontPost({ card, open, onCosts }: { card: LiveStopCard; open: boolean; onCosts: () => void }) {
  const { id, image, from, to, place, state } = card;
  const costs = `fp-costs-${id}`;
  return (
    <article className="fp-post" data-stop={id}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {image !== null && <img src={image.src} alt={image.alt} loading="lazy" />}
      <time dateTime={from}>{stayWords({ start: from, end: to })}</time>
      <h3>{titlePlace(place)}</h3>
      {place.country !== null && <p>{place.country}</p>}
      <div className="fp-post__acts">
        <a className="fp-link" href={tripPostHref(id)}>{state === 'next' ? FRONT_STORY.plan : FRONT_STORY.post}</a>
        <button className="fp-costs" type="button" aria-expanded={open} aria-controls={costs} onClick={onCosts}>
          {FRONT_STORY.costs} <svg viewBox="0 0 11 7" aria-hidden="true"><path d="m1 1 4.5 4.5L10 1" /></svg>
        </button>
      </div>
      <table id={costs} hidden={!open}>
        <thead><tr><th scope="col">{FRONT_STORY.currency}</th><th scope="col">{LIVE_COST_HEADS.budget}</th><th scope="col">{LIVE_COST_HEADS.actual}</th></tr></thead>
        <tbody>
          {liveStopCostRows(card).map(({ what, budget, actual }) => <tr key={what}><th scope="row">{what}</th><td>{budget.text}</td><td>{actual.text}</td></tr>)}
        </tbody>
      </table>
    </article>
  );
}

export function FrontStoryView({ live, ends, onStep, row, onScroll, costs, onCosts, all, onAll }: {
  live: FrontDoorLive;
  ends: FrontRowEnds;
  /** One card back, or one card on. */
  onStep: (way: -1 | 1) => void;
  row?: Ref<HTMLDivElement>;
  onScroll: () => void;
  /** The trip whose costs are open. */
  costs: string | null;
  onCosts: (id: string) => void;
  all: boolean;
  onAll: () => void;
}) {
  return (
    <section className="fp-story" id={FRONT_IDS.story} aria-label={FRONT_STORY.name}>
      <div className="fp-wrap">
        <div className="fp-story__top">
          <h2 className="fp-h2">{FRONT_STORY.name}</h2>
          <div>
            <Arrow words={FRONT_STORY.newer} quiet={ends.start} path="M8 1 1.5 7.5 8 14" onPress={() => onStep(-1)} />
            <Arrow words={FRONT_STORY.older} quiet={ends.end} path="m1 1 6.5 6.5L1 14" onPress={() => onStep(1)} />
          </div>
        </div>
        <p className="fp-lede">{FRONT_STORY.lede}</p>
        {live.read ? (
          <div className={all ? 'fp-posts fp-all' : 'fp-posts'} ref={row} onScroll={onScroll}>
            {[...live.cards].sort((a, b) => (a.from < b.from ? 1 : a.from > b.from ? -1 : b.number - a.number)).map((card) => <FrontPost key={card.id} card={card} open={costs === card.id} onCosts={() => onCosts(card.id)} />)}
          </div>
        ) : <p className="fp-lede" role="status">{LIVE_STOPS_UNREAD}</p>}
        {live.read && !all && <div className="fp-story__all"><button className="fp-link" type="button" onClick={onAll}>{FRONT_STORY.all}</button></div>}
      </div>
    </section>
  );
}

export default function FrontStory({ live }: { live: FrontDoorLive }) {
  const row = useRef<HTMLDivElement>(null);
  const [ends, setEnds] = useState(FRONT_ROW_START);
  const [costs, setCosts] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  // No row is drawn when the read failed, so there is nothing to measure or to move then.
  const measure = useCallback(() => {
    if (row.current === null) return;
    const { scrollLeft, clientWidth, scrollWidth } = row.current;
    const now: FrontRowEnds = { start: scrollLeft <= SLACK, end: scrollLeft + clientWidth >= scrollWidth - SLACK };
    setEnds((was) => (was.start === now.start && was.end === now.end ? was : now));
  }, []);
  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure, all]);
  const step = (way: -1 | 1) => {
    const card = row.current?.firstElementChild;
    if (row.current === null || !card) return;
    const gap = parseFloat(getComputedStyle(row.current).columnGap);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    row.current.scrollBy({ left: way * (card.getBoundingClientRect().width + gap), behavior: still ? 'auto' : 'smooth' });
  };
  return (
    <FrontStoryView
      live={live}
      ends={ends}
      onStep={step}
      row={row}
      onScroll={measure}
      costs={costs}
      onCosts={(id) => setCosts((was) => (was === id ? null : id))}
      all={all}
      onAll={() => setAll(true)}
    />
  );
}
