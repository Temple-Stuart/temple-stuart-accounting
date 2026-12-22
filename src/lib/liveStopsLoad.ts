/**
 * BLOG-LIVE-01 (Alex, 2026-12-04) — THE LOADER: the one read (src/lib/liveStopsRead.ts), for the one account, kept a minute.
 *
 *   WHOSE ROWS   adminUserId() (src/lib/admin.ts) — the one account. loadLiveStops takes nothing: no part of a request reaches
 *                the read.
 *   HOW OFTEN    the whole read stands inside next/cache's unstable_cache under ONE fixed key, which holds nothing of any
 *                request, and is kept LIVE_STOPS_SECONDS — so no traffic and no made-up path makes the database work harder
 *                than once a minute.
 *   SUMMARY-02 (Alex, 2026-12-06): the same kept read also reads the owner's PUBLISHED summaries (src/lib/stopSummaryRead.ts
 *   readPublishedSummaries) — the answer is the live stops plus `summaries`, by stop id. A draft never reaches it. DAYS-03 (2026-12-07): and the owner's PUBLISHED days (src/lib/stopDaysRead.ts readPublishedDays) — `days`, by stop id; no draft reaches it either. REELS-01 (2026-12-22): and the owner's reel series (src/lib/stopReelsRead.ts readStopReels) — `reels`, by stop id.
 *   The database is the app's own client (src/lib/prisma.ts); the clock is read once, here. A throw is not kept and not caught:
 *   the page fails loud.
 */

import { unstable_cache } from 'next/cache';
import { prisma } from './prisma';
import { adminUserId } from './admin';
import { readLiveStops } from './liveStopsRead';
import { readPublishedSummaries, type PublishedSummaries } from './stopSummaryRead'; import { readPublishedDays, type PublishedDaysByStop } from './stopDaysRead'; // DAYS-03 (2026-12-07): the published days, read beside the summaries — on this line, so no line below moves
import type { LiveStopsAnswer } from './liveStops'; import { readStopReels, type StopReelsByStop } from './stopReelsRead'; // REELS-01 (2026-12-22): the reel series, read beside the days — on this line, so no line below moves

/** How long one read is kept, in seconds. The page's own `revalidate` is this number, typed there as a literal — a segment config must be one. */
export const LIVE_STOPS_SECONDS = 60;

/** The one key the read is kept under — change it whenever the answer's shape changes. BLOG-FORMAT-01 (2026-12-05): 'live-stops' until a stop gained its four figures; an answer kept under the old key holds none. DAYNOTES-01 (2026-12-05): 'live-stops-2' until a row handed its notes and its what; an answer kept under that key holds neither. HOME-LIVE-02 (2026-12-06): 'live-stops-3' until a cost row gained what it paid; an answer kept under that key holds none. SUMMARY-02 (2026-12-06): 'live-stops-4' until the answer carried the owner's published summaries; an answer kept under that key holds none. DAYS-03 (2026-12-07): 'live-stops-5' until the answer carried the owner's published days; an answer kept under that key holds none. 'live-stops-6' until a stop carried its hours, its places picked and its ledger by account and TYPE (ACCTYPE-01, 2026-12-08); an answer kept under that key holds none. 'live-stops-7' until a stop's types carried their share of its hours and its fixed bookings their daily amount (MYTIME-01, 2026-12-08); an answer kept under that key holds neither. 'live-stops-8' until the answer meant every trip — no seam, the typed log's ids kept (PASTLIVE-01, 2026-12-08); an answer kept under that key holds only the stops after the seam. 'live-stops-9' until a row handed its hosted event while it is still ahead (HOST-04, 2026-12-18); an answer kept under that key hands no event. 'live-stops-10' until a row's hosted event carried its id and its guests counted (HOST-05a, 2026-12-19); an answer kept under that key holds neither. 'live-stops-11' until a stop carried the places he has been in the places picked's stead, and its day rows' count as `dayRows` (BLOG-01, 2026-12-20, Alex's rulings); an answer kept under that key holds neither. 'live-stops-12' until a stop's places took every place on its plan, been or still ahead, each with its plan where it holds no money (BLOG-02, 2026-12-20); an answer kept under that key holds the places been alone. 'live-stops-13' until a stop's places left out every row marked Skipped, and a place's plan its budget (ITIN-01, 2026-12-20); an answer kept under that key holds a place for a vendor all of whose rows were skipped, and a skipped row's budget in a plan. 'live-stops-14' until a row's hosted event was handed past as well as ahead — a row recorded Went too, never one recorded Skipped — with `past`, the eleventh of its facts (BLOG-04, 2026-12-21, Alex's ruling); an answer kept under that key holds no past event and no `past`. 'live-stops-15' until each of a stop's four figures held its budget, what it paid and its rows' paid less their budgets (`budgetCents`, `paidCents`, `varianceCents`), and a row's hosted event its TYPE's WhatsApp group link (`whatsapp`, the twelfth of its facts) (STOPPAGE-01, 2026-12-21); an answer kept under that key holds neither. 'live-stops-16' until the answer carried the owner's reel series, `reels` by stop id (REELS-01, 2026-12-22); an answer kept under that key holds none. */
const LIVE_STOPS_KEY = 'live-stops-17';

/** What the kept read answers (SUMMARY-02): the live stops, and the owner's published summaries by stop id. DAYS-03 (2026-12-07): and the owner's published days by stop id. REELS-01 (2026-12-22): and the owner's reel series by stop id. */
export type LiveStopsLoaded = LiveStopsAnswer & { summaries: PublishedSummaries; days: PublishedDaysByStop; reels: StopReelsByStop };

const kept = unstable_cache(async (): Promise<LiveStopsLoaded> => {
  const ownerId = adminUserId();
  const [live, summaries, days, reels] = await Promise.all([readLiveStops(prisma, ownerId, new Date()), readPublishedSummaries(prisma, ownerId), readPublishedDays(prisma, ownerId), readStopReels(prisma, ownerId)]);
  return { ...live, summaries, days, reels };
}, [LIVE_STOPS_KEY], { revalidate: LIVE_STOPS_SECONDS });

/** The live stops of the owner's sheet and their published summaries — read at most once a minute. */
export function loadLiveStops(): Promise<LiveStopsLoaded> {
  return kept();
}
