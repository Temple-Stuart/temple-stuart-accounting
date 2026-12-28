/**
 * FRONT-PAGE-01 (Alex, design canvas, 2026-12-28) — THE GUEST HOME PAGE'S ABOUT ME: a quote, two paragraphs and one door, to the page that
 * holds the whole story. It has no state. The words are src/lib/frontPage.ts's.
 */

import { FRONT_ABOUT, FRONT_IDS } from '@/lib/frontPage';

export default function FrontAbout() {
  const { name, quote, paragraphs, door } = FRONT_ABOUT;
  return (
    <section className="fp-about" id={FRONT_IDS.about} aria-label={name}>
      <div className="fp-wrap fp-about__in">
        <h2>{name}</h2>
        <div>
          <blockquote>{quote}</blockquote>
          {paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          <a className="fp-link" href={door.href}>{door.words}</a>
        </div>
      </div>
    </section>
  );
}
