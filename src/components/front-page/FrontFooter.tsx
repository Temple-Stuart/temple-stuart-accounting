'use client';

/**
 * FRONT-PAGE-01 (Alex, design canvas, 2026-12-28) — THE GUEST HOME PAGE'S FOOT: the page's own sections, the company's and the social links,
 * the notice, and one last row. Compare plans opens the panel's Compare view (FrontPage.tsx holds it, and brings the panel into view if it
 * is off the screen). Image credits opens one paragraph under the last row: three of the pictures are shared alike, so it names their
 * makers, links the licence and says they were resized, and it stays on the page as long as they do.
 */

import { useState } from 'react';
import { FRONT_BRAND, FRONT_FOOT, type FrontLink } from '@/lib/frontPage';
import { FrontBrand } from './FrontBar';

const CREDITS = 'fp-credits';

/** A link of the foot: one that leaves the site opens in a new tab. */
function Door({ words, href, leaves }: FrontLink) {
  return leaves ? <a href={href} target="_blank" rel="noopener noreferrer">{words}</a> : <a href={href}>{words}</a>;
}
const doors = (links: readonly FrontLink[]) => links.map((link) => <Door key={link.href} {...link} />);

export function FrontFooterView({ credits, onCredits, onCompare }: { credits: boolean; onCredits: () => void; onCompare: () => void }) {
  const { products, company, social, law, owner, links, credits: creditsWords, pictures, resized } = FRONT_FOOT;
  return (
    <footer className="fp-foot">
      <div className="fp-wrap fp-foot__in">
        <div className="fp-foot__cols">
          <FrontBrand crest={FRONT_BRAND.goldCrest} />
          <div>
            <h3>{products.name}</h3>
            {doors(products.links)}
            <button type="button" onClick={onCompare}>{products.compare}</button>
          </div>
          <div>
            <h3>{company.name}</h3>
            {doors(company.links)}
          </div>
          <div className="fp-foot__social">
            <h3>{social.name}</h3>
            {doors(social.links)}
          </div>
        </div>
        <p className="fp-foot__law">{law}</p>
        <div className="fp-foot__end">
          <span>{owner}</span>
          <div>
            {doors(links)}
            <button type="button" aria-expanded={credits} aria-controls={CREDITS} onClick={onCredits}>{creditsWords}</button>
          </div>
        </div>
        <p className="fp-credits" id={CREDITS} hidden={!credits}>
          {pictures.map(({ maker, licence }) => (
            <span key={maker}>{maker}{licence !== null && <>, <Door {...licence} />, {resized}</>}. </span>
          ))}
        </p>
      </div>
    </footer>
  );
}

export default function FrontFooter({ onCompare }: { onCompare: () => void }) {
  const [credits, setCredits] = useState(false);
  return <FrontFooterView credits={credits} onCredits={() => setCredits((was) => !was)} onCompare={onCompare} />;
}
