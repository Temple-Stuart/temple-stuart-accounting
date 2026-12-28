'use client';

/**
 * FRONT-PAGE-01 (Alex, design canvas, 2026-12-28) — THE GUEST HOME PAGE'S TRAVEL SECTION: a picture, and the live searches in one card.
 *
 * THE SEARCHES are the ones the site mounts today: src/components/landing/LandingBookingSection.tsx, which holds the open tab, the
 * starting place, the guest's trip and everything that asks for a tab by itself, and hands each search's panel to the box it is given.
 * The box here is the card below; the older one is src/components/landing/TravelBox.tsx. The panels keep their own markup and rules, and
 * the section hands them this page's colours (src/components/front-page/front-page.css).
 *
 * THEY LOAD AFTER THE PAGE, by themselves, in the browser. Until they are in, the card stands as it opens, in the same markup, so nothing
 * moves when they arrive; its presses do nothing yet. Only a type is read from their file here, so the page's first load stays light.
 *
 * FOUR PARTS: the section around the card (FrontTravelView); the card (FrontTravelBox); the card as it opens (FrontTravelAtRest); and the
 * default, which puts the searches, in the card, inside the section.
 */

import dynamic from 'next/dynamic';
import type { ReactNode } from 'react';
import ExperiencesSection from '@/components/landing/ExperiencesSection';
import type { BookingBoxProps } from '@/components/landing/LandingBookingSection';
import { FRONT_IDS, FRONT_TABS, FRONT_TRAVEL, frontTab, type FrontTabKey } from '@/lib/frontPage';
import { FrontPlace } from './FrontHero';

const ICONS: Readonly<Record<FrontTabKey, string>> = {
  events: 'M3.5 5h14v13h-14zM3.5 9h14M7 3v3.5M14 3v3.5M7 12h.01M10.5 12h.01M14 12h.01M7 15h.01M10.5 15h.01M14 15h.01',
  flights: 'm12.5 8.5 5-5c.8-.8 1.5-1 1-.2 0 0-.3 1.2-1 2l-4.5 4 2 7.7-1.5 1.2-3.5-6-3 3 .3 2.3-1.3 1-1.5-3.3L1.5 14l1-1.3 2.3.3 3-3-6-3.5L3 5z',
  hotels: 'M2.5 17v-5.5l1.5-1h13l1.5 1V17M2.5 14.5h16M4.5 10.5V5h12v5.5M10.5 5v5.5',
  transit: 'm3.5 9.5 2-4.5h10l2 4.5M2.5 9.5h16v6h-16zM5 15.5v2M16 15.5v2M5.5 12.5h2M13.5 12.5h2',
  activities: 'M2 10.5a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0zM14 7l-2 5-5 2 2-5z',
  visa: 'M4.5 9V2.5h8l4 4v12h-12v-2M12.5 2.5v4h4M2.5 12.5l2 2 3.5-3.5',
};

export function FrontTravelView({ children }: { children: ReactNode }) {
  const { name, manage, picture, note } = FRONT_TRAVEL;
  return (
    <section className="fp-trav" id={FRONT_IDS.travel} aria-label={name}>
      <div className="fp-wrap">
        <div className="fp-trav__top">
          <h2 className="fp-h2">{name}</h2>
          <a className="fp-link" href={manage.href}>{manage.words}</a>
        </div>
        <div className="fp-trav__pic">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={picture.src} alt={picture.alt} loading="lazy" />
          <FrontPlace>{picture.place}</FrontPlace>
        </div>
        {children}
        <p className="fp-trav__note">{note}</p>
      </div>
    </section>
  );
}

/** The card: a tab for each live search, the open one's words, and its button, which opens that search under it and goes. Every panel is mounted from the start and hidden until its tab is opened, so what is typed in one survives a look at another. */
export function FrontTravelBox({ modes, activeKey, onActiveChange, boxRef, opened, onOpen }: BookingBoxProps) {
  const live = modes.filter((mode) => mode.badge === undefined);
  if (!live.some((mode) => mode.key === activeKey)) throw new Error(`FrontTravelBox: the open tab ${activeKey} is none of the card's tabs (${live.map((mode) => mode.key).join(', ')})`);
  const { title, line, button } = frontTab(activeKey);
  const isOpen = opened.includes(activeKey);
  return (
    <div className="fp-find" ref={boxRef}>
      <div className="fp-find__tabs" role="group" aria-label={FRONT_TRAVEL.tabs}>
        {live.map((mode) => (
          <button key={mode.key} type="button" aria-pressed={mode.key === activeKey} data-tab={mode.key} onClick={() => onActiveChange(mode.key)}>
            <svg viewBox="0 0 21 21" aria-hidden="true"><path d={ICONS[frontTab(mode.key).key]} /></svg>{mode.label}
          </button>
        ))}
      </div>
      <div className="fp-find__body">
        <div><h3>{title}</h3><p>{line}</p></div>
        {!isOpen && <button className="fp-btn" type="button" onClick={() => onOpen(activeKey)}>{button}</button>}
      </div>
      {live.map((mode) => <div key={mode.key} className="fp-live" data-panel={mode.key} hidden={!isOpen || mode.key !== activeKey}>{mode.panel}</div>)}
    </div>
  );
}

const nothing = () => {};

/** The card as it opens, while the searches are on their way: the same tabs, nothing in their panels, and presses that do nothing. */
export function FrontTravelAtRest() {
  const [first] = FRONT_TABS;
  return <FrontTravelBox modes={FRONT_TABS.map(({ key, label }) => ({ key, label, panel: null }))} activeKey={first.key} onActiveChange={nothing} bare={first.key} boxRef={null} opened={[]} onOpen={nothing} />;
}

const LandingBookingSection = dynamic(() => import('@/components/landing/LandingBookingSection'), { ssr: false, loading: () => <FrontTravelAtRest /> });

export default function FrontTravel({ today, onRequireAuth }: { today: string; onRequireAuth: () => void }) {
  return (
    <FrontTravelView>
      <LandingBookingSection onRequireAuth={onRequireAuth} today={today} events={<ExperiencesSection today={today} />} Box={FrontTravelBox} />
    </FrontTravelView>
  );
}
