/**
 * /modules/[pillar] (FD-1d) — the nine shareable module info pages (eight since WORKLOG-01b, 2026-12-22: /modules/projects answers not found): the
 * pillar's deck STANDALONE (no app chrome, no live tool stacks) + the honest
 * access block, between the shared Bloomberg header/footer.
 *
 * SERVER component — the only place this route touches STRIPE_*_PRICE_ID env
 * vars: it computes the per-key availability booleans exactly as the front
 * door (app/page.tsx:83-85) does and passes the map down. force-dynamic
 * mirrors it (no generateStaticParams precedent exists in this repo, and live
 * availability truth beats static generation — the FD-1d determination).
 *
 * An unknown pillar id → notFound() (404) — never a guessed page.
 *
 * FOOTER-03 (Alex, 2026-12-09): and the front door's one read, once (loadFrontDoorLive — the owner's rows through the one loader, kept 60 seconds, the cards' facts alone), handed down as `live` for the footer's Our Story.
 */

import { notFound } from 'next/navigation';
import ModulePageClient from './ModulePageClient';
// MOD-1: PILLARS from the server-safe leaf — importing it from the 'use
// client' file made it a client reference here, and .find() threw at request
// time (every /modules URL 500ed; the MOD-0 diagnosis).
import { PILLARS } from '@/lib/modulePillars';
// SELL-02: the offer's price-id presence map, the same read the front door makes.
import { offerAvailabilityFromEnv } from '@/lib/offer';
import { loadFrontDoorLive } from '@/lib/liveStopsFrontDoor'; // FOOTER-03 (2026-12-09): the front door's one read, for the footer's Our Story

export const dynamic = 'force-dynamic';

export default async function ModulePage({ params }: { params: Promise<{ pillar: string }> }) {
  const { pillar } = await params;
  const def = PILLARS.find((p) => p.id === pillar);
  if (!def) notFound();

  const availability = offerAvailabilityFromEnv(process.env);
  const live = await loadFrontDoorLive(); // FOOTER-03 (2026-12-09): the front door's one read, once — a known pillar's alone (an unknown one 404s above with no read) — handed to the client page for its footer's Our Story
  return <ModulePageClient pillar={def} availability={availability} live={live} />;
}
