'use client';

/**
 * FRONT-PAGE-01 (Alex, design canvas, 2026-12-28) — THE GUEST HOME PAGE'S HERO: three slides, one every six and a half seconds, each a
 * picture, a line of the company's three and a door, with nothing between them (FRONT-DASH-01, Alex, design canvas, 2027-01-02: two
 * lines stood there until then). The three marks pick a slide and stop the show; the last button pauses it and plays it. A visitor who
 * asks for less motion gets a still page from the first moment: no slide moves until one is pressed.
 * The words and the pictures are src/lib/frontPage.ts's.
 */

import { useEffect, useState, type ReactNode } from 'react';
import { FRONT_BRAND, FRONT_HERO, FRONT_SLIDES } from '@/lib/frontPage';

const TURN_MS = 6500;
const PAUSE = 'M1 1h3.5v13H1zM8.5 1H12v13H8.5z';
const PLAY = 'M1 0l11.5 7.5L1 15z';

/** Where a picture was taken, with its pin: the hero's and the travel section's. */
export function FrontPlace({ children }: { children: ReactNode }) {
  return (
    <span className="fp-place">
      <svg viewBox="0 0 15 18" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
        <path d="M7.5 17C4 12.8 1 9.9 1 7a6.5 6.5 0 0 1 13 0c0 2.9-3 5.8-6.5 10Z" />
        <circle cx="7.5" cy="7" r="2.3" />
      </svg>
      {children}
    </span>
  );
}

export function FrontHeroView({ slide, playing, onSlide, onPlay }: { slide: number; playing: boolean; onSlide: (slide: number) => void; onPlay: () => void }) {
  const { start, last, door, place, where } = FRONT_SLIDES[slide];
  return (
    <section className="fp-hero" aria-label={FRONT_BRAND.name}>
      {FRONT_SLIDES.map(({ picture }, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={picture.src} className={i === slide ? 'fp-hero__pic fp-on' : 'fp-hero__pic'} src={picture.src} alt={picture.alt} aria-hidden={i !== slide} loading={i === 0 ? 'eager' : 'lazy'} style={{ objectPosition: picture.position }} />
      ))}
      <div className="fp-wrap fp-hero__in">
        <div>
          <h1>{start}<em>{last}</em></h1>
          <a className="fp-btn fp-btn-light" href={door.href}>{door.words}</a>
        </div>
        <div className="fp-hero__foot">
          <div className="fp-slides">
            {FRONT_SLIDES.map((held, i) => <button key={held.place} type="button" data-slide={i} aria-label={held.place} aria-current={i === slide} onClick={() => onSlide(i)} />)}
            <button type="button" className="fp-play" aria-label={playing ? FRONT_HERO.pause : FRONT_HERO.play} onClick={onPlay}>
              <svg viewBox="0 0 13 15" aria-hidden="true"><path d={playing ? PAUSE : PLAY} /></svg>
            </button>
          </div>
          <FrontPlace><span>{place}<span className="fp-long">{where}</span></span></FrontPlace>
        </div>
      </div>
    </section>
  );
}

export default function FrontHero() {
  const [slide, setSlide] = useState(0);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPlaying(false);
  }, []);
  useEffect(() => {
    if (!playing) return;
    const turn = window.setInterval(() => setSlide((now) => (now + 1) % FRONT_SLIDES.length), TURN_MS);
    return () => window.clearInterval(turn);
  }, [playing]);
  return <FrontHeroView slide={slide} playing={playing} onSlide={(picked) => { setPlaying(false); setSlide(picked); }} onPlay={() => setPlaying((was) => !was)} />;
}
