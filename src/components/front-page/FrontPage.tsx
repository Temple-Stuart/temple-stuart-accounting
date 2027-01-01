'use client';

/**
 * FRONT-PAGE-01 (Alex, design canvas, 2026-12-28) — THE GUEST HOME PAGE: / for a visitor who is not signed in. The spec is a file, not this
 * note: design-refs/front-dash-01/Front-Page-Reference.html (FRONT-DASH-01, Alex, design canvas, 2027-01-02; service-pay-01's until then)
 * is the page, in every state. Its README says how the hero and the software section behave, service-pay-01's how the services do, and
 * front-page-01's how the rest does. The parts stand here, one file each; their words are src/lib/frontPage.ts's and
 * src/lib/frontServices.ts's; their rules are front-page.css, the reference's own block, byte for byte. Every class opens with fp- and
 * every colour with --fp-, so nothing of this page reaches another.
 *
 * WHAT STANDS HERE: the parts' order; which of its three views the software section's window shows; and THE OLD LINKS. The 14 steps once
 * stood on this page, and a link to one of them (#deck-01 to #deck-14) still goes on to the page they moved to, with its hash, where the
 * step opens. The hash never reaches the server, so the browser does it.
 *
 * THE PLAN IS ASKED FOR THROUGH ONE FUNCTION (FRONT-DASH-01, 2027-01-02; the foot's Compare plans alone brought a panel into view until
 * then, and only when it was wholly off the screen): Build your plan, Compare plans and the foot's Compare plans. After each the window is
 * brought into view when its top is above the screen, or when fewer than WINDOW_LEAST pixels of it would show. A tab or the cross inside
 * the window never moves the page. It matters on a phone, where the two buttons stand under the window.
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
import FrontSoftware, { type FrontPlanView, type FrontWindowView } from './FrontSoftware';
import FrontStory from './FrontStory';
import FrontTravel from './FrontTravel';

/** The least of the window that must show, in pixels, for the page to stay where it is when the plan is asked for. */
const WINDOW_LEAST = 260;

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
  const [view, setView] = useState<FrontWindowView>('dashboard');
  const win = useRef<HTMLDivElement>(null);
  // How many times the plan has been asked for: each one brings the window into view, once it shows the plan.
  const [asked, setAsked] = useState(0);
  /** The one way the plan is asked for, from the section's two buttons and from the foot. */
  const ask = (plan: FrontPlanView): void => { setView(plan); setAsked((n) => n + 1); };

  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if ((DECK_STEP_IDS as readonly string[]).includes(hash)) window.location.replace(`${PIPELINE_PATH}#${hash}`);
  }, []);
  useEffect(() => {
    if (asked === 0) return;
    if (win.current === null) throw new Error('FrontPage: the software window is not on the page, so the plan cannot be brought into view');
    const { top, bottom } = win.current.getBoundingClientRect();
    if (top < 0 || Math.min(bottom, window.innerHeight) - top < WINDOW_LEAST) win.current.scrollIntoView();
  }, [asked]);

  return (
    <div className={`fp ${fonts}`}>
      <FrontBar onRequireAuth={onRequireAuth} onRequireLogin={onRequireLogin} />
      <main>
        <FrontHero />
        <div className="fp-plaid" aria-hidden="true" />
        <FrontSoftware view={view} onView={setView} onAsk={ask} win={win} today={today} onRequireAuth={onRequireAuth} />
        <FrontServices today={today} />
        <FrontTravel today={today} onRequireAuth={onRequireAuth} />
        <FrontAbout />
        <FrontStory live={live} />
      </main>
      <FrontFooter onCompare={() => ask('compare')} />
    </div>
  );
}
