'use client';

/**
 * FRONT-PAGE-01 (Alex, design canvas, 2026-12-28) — THE GUEST HOME PAGE: / for a visitor who is not signed in. The spec is a file, not this
 * note: design-refs/service-pay-01/Front-Page-Reference.html (SERVICE-PAY-01, 2026-12-29) is the page, in every state; its README, and
 * front-page-01's for the rest, say how it behaves. The parts stand here, one file each; their words are src/lib/frontPage.ts's and
 * src/lib/frontServices.ts's; their rules are front-page.css, the reference's own block, byte for byte. Every class opens with fp- and
 * every colour with --fp-, so nothing of this page reaches another.
 *
 * WHAT STANDS HERE: the parts' order; which of its three views the software panel shows, because the foot's Compare plans sets it as the
 * section's own buttons do; and THE OLD LINKS. The 14 steps once stood on this page, and a link to one of them (#deck-01 to #deck-14) still
 * goes on to the page they moved to, with its hash, where the step opens. The hash never reaches the server, so the browser does it.
 *
 * MOUNTED BY src/components/landing/GuestLanding.tsx, which holds the sign-in box. The day and the live trips are handed in: no part
 * fetches, and none reads the clock.
 */

import { useEffect, useRef, useState } from 'react';
import { DECK_STEP_IDS, PIPELINE_PATH } from '@/components/landing/pipelineWords';
import type { FrontDoorLive } from '@/lib/liveStopCards';
import FrontAbout from './FrontAbout';
import FrontBar from './FrontBar';
import FrontFooter from './FrontFooter';
import FrontHero from './FrontHero';
import FrontServices from './FrontServices';
import FrontSoftware, { type FrontPanelView } from './FrontSoftware';
import FrontStory from './FrontStory';
import FrontTravel from './FrontTravel';

export default function FrontPage({ onRequireAuth, onRequireLogin, today, live, fonts }: {
  /** The sign-up box, and the sign-in box. */
  onRequireAuth: () => void;
  onRequireLogin: () => void;
  /** The day the page was handed (YYYY-MM-DD). */
  today: string;
  /** The live trips, or that they could not be read. */
  live: FrontDoorLive;
  /** The classes of the page's two faces (frontFonts.ts). */
  fonts: string;
}) {
  const [view, setView] = useState<FrontPanelView>('sample');
  const panel = useRef<HTMLDivElement>(null);
  // How many times the foot has asked for Compare: each one brings the panel into view, once it shows it.
  const [asked, setAsked] = useState(0);

  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if ((DECK_STEP_IDS as readonly string[]).includes(hash)) window.location.replace(`${PIPELINE_PATH}#${hash}`);
  }, []);
  useEffect(() => {
    if (asked === 0) return;
    if (panel.current === null) throw new Error('FrontPage: the software panel is not on the page, so its Compare view cannot be brought into view');
    const { top, bottom } = panel.current.getBoundingClientRect();
    if (bottom <= 0 || top >= window.innerHeight) panel.current.scrollIntoView();
  }, [asked]);

  return (
    <div className={`fp ${fonts}`}>
      <FrontBar onRequireAuth={onRequireAuth} onRequireLogin={onRequireLogin} />
      <main>
        <FrontHero />
        <div className="fp-plaid" aria-hidden="true" />
        <FrontSoftware view={view} onView={setView} panel={panel} today={today} onRequireAuth={onRequireAuth} />
        <FrontServices today={today} />
        <FrontTravel today={today} onRequireAuth={onRequireAuth} />
        <FrontAbout />
        <FrontStory live={live} />
      </main>
      <FrontFooter onCompare={() => { setView('compare'); setAsked((n) => n + 1); }} />
    </div>
  );
}
