'use client';

/**
 * LiveShareCard (STOPPAGE-02, Alex, 2026-12-21) — "BUDGET BY CATEGORY" on a stop's page (src/components/trip/LiveStopView.tsx, the costs
 * section, under the ledger): a client piece with ONE state, the mode — 'total' to start — and two buttons that set it. Handed the words
 * leaf's answer (src/lib/liveStopWords.ts liveShareWords: the label, the whole budget, the rate a day and its unit, the two modes' words,
 * the bar's words, each account's row and the foot), each row with its ink worked out by the view (its slotInk, the port's own ink class),
 * it draws them through LiveShareDrawn (below: pure — the mode handed in), top down:
 *   · the head's row: the label left; the two buttons right, Total then Daily, each type="button" and aria-pressed;
 *   · the headline: on Total the whole budget alone; on Daily the rate a day and its unit;
 *   · the bar, each account as wide as its budget, in its ink;
 *   · each account's row: its dot, its name, and its amount — on Total its budget, on Daily its rate a day;
 *   · the foot, the rest, while the stop is coming up.
 * Until then the view drew the card itself, on the rate a day alone, with a note under it and, on each row, its sum and what it spent.
 * Every word is the leaf's and every class the port's or the live block's (src/app/globals.css): none is typed here, and no style attribute
 * but the bar's parts' width, as before. It imports no leaf as a value — its words come in its one prop, as the journal's and the events' do.
 */

import { useState } from 'react';
import type { LiveShareRow, liveShareWords } from '@/lib/liveStopWords';

/** The words leaf's answer for the card. */
type LiveShareWords = NonNullable<ReturnType<typeof liveShareWords>>;
/** The card's two modes: the keys of the leaf's LIVE_SHARE_MODES. */
export type LiveShareMode = keyof LiveShareWords['modes'];
/** The leaf's answer, each row handed its ink — the port's ink class, worked out by the view. */
export type LiveShareInked = Omit<LiveShareWords, 'rows'> & { rows: (LiveShareRow & { ink: string })[] };

/** The modes, in the order their buttons stand: Total first. */
const MODES: readonly LiveShareMode[] = ['total', 'daily'];

/** THE CARD, DRAWN — pure: the words and the mode handed in, and what a button's press calls. */
export function LiveShareDrawn({ share, mode, onMode }: { share: LiveShareInked; mode: LiveShareMode; onMode: (mode: LiveShareMode) => void }) {
  return (
    <div className="ts-post-card ts-post-card--stack">
      <div className="ts-live-share__head">
        <p className="ts-post-card__label">{share.label}</p>
        <div className="ts-live-share__modes">
          {MODES.map((one) => (
            <button key={one} type="button" className={one === mode ? 'ts-live-share__mode ts-live-share__mode--on' : 'ts-live-share__mode'} aria-pressed={one === mode} onClick={() => onMode(one)}>{share.modes[one]}</button>
          ))}
        </div>
      </div>
      {mode === 'total' ? <p className="ts-post-rate">{share.total}</p> : <p className="ts-post-rate">{share.rate} <span className="ts-post-rate__unit">{share.unit}</span></p>}
      <div className="ts-post-bar ts-post-bar--split" role="img" aria-label={share.bar}>
        {share.rows.map((row, i) => <span key={i} className={`ts-post-bar__part ${row.ink}`} style={{ flexGrow: row.budgetCents }} />)}
      </div>
      <div className="ts-post-split">
        {share.rows.map((row, i) => (
          <div key={i} className="ts-post-split__row ts-live-split__row"><span className={`ts-post-dot ts-live-split__dot ${row.ink}`} aria-hidden="true" /><p className="ts-post-split__what"><span className="ts-post-split__name">{row.name}</span></p><p className="ts-post-split__rate">{mode === 'total' ? row.total : row.rate}</p></div>
        ))}
      </div>
      {share.rest !== null && <div className="ts-post-rest ts-post-rest--foot"><p className="ts-post-rest__label">{share.rest.label}</p><p className="ts-post-rest__text">{share.rest.text}</p></div>}
    </div>
  );
}

/** "Budget by category": the card on Total, until a button sets the other mode. */
export default function LiveShareCard({ share }: { share: LiveShareInked }) {
  const [mode, setMode] = useState<LiveShareMode>('total');
  return <LiveShareDrawn share={share} mode={mode} onMode={setMode} />;
}
