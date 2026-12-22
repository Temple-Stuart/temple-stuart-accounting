/**
 * REELS-01 (Alex, 2026-12-22) — A LIVE STOP'S REEL SERIES, READ. Built as src/lib/stopSummaryRead.ts and src/lib/stopDaysRead.ts are.
 *
 * readStopReels(db, ownerId) makes ONE query of trip_stop_reels — WHERE user_id = the owner, selecting stop_id, day and url, in
 * the order of the stop and then the day — and answers it by stop id: each stop's reels, its days in order ({ day, url }). A
 * stop with no reel is absent. The loader (src/lib/liveStopsLoad.ts) calls it beside readLiveStops, readPublishedSummaries and
 * readPublishedDays, inside its one kept read; the stop-reels route (src/app/api/operations/stop-reels/route.ts) calls it for
 * the box on Home (its GET; its PUT answers the series it wrote, never a second read).
 *
 * A row the rules refuse — an address not in the kept form (src/lib/stopReels.ts REEL_KEPT_SHAPE, the CHECK's own pattern), a
 * day not a whole number from 1, two rows on one day — is refused by name: the page fails loud rather than draw a reel that is
 * not there.
 */
import type { PrismaClient } from '@prisma/client';
import { REEL_KEPT_SHAPE, type StopReel } from './stopReels';

export class StopReelsReadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StopReelsReadError';
  }
}

/** The owner's reels, by live stop id — each stop's days in order. */
export type StopReelsByStop = Record<string, StopReel[]>;

/** The one table this read asks. */
type Db = Pick<PrismaClient, 'trip_stop_reels'>;

export async function readStopReels(db: Db, ownerId: string): Promise<StopReelsByStop> {
  const rows = await db.trip_stop_reels.findMany({
    where: { user_id: ownerId },
    select: { stop_id: true, day: true, url: true },
    orderBy: [{ stop_id: 'asc' }, { day: 'asc' }],
  });
  const byStop = new Map<string, StopReel[]>();
  for (const { stop_id: stopId, day, url } of rows) {
    if (!Number.isInteger(day) || day < 1) throw new StopReelsReadError(`readStopReels: the stop ${stopId} holds a reel on day ${day}`);
    if (!REEL_KEPT_SHAPE.test(url)) throw new StopReelsReadError(`readStopReels: the stop ${stopId}'s day ${day} holds ${JSON.stringify(url)}, not a kept reel's address`);
    const reels = byStop.get(stopId);
    if (reels === undefined) {
      byStop.set(stopId, [{ day, url }]);
      continue;
    }
    // the rows come in day order; a day at or before the last one read is two rows on one day (the table's trip_stop_reels_one_per_day holds it)
    if (day <= reels[reels.length - 1].day) throw new StopReelsReadError(`readStopReels: the stop ${stopId}'s day ${day} is read twice, or out of order`);
    reels.push({ day, url });
  }
  return Object.fromEntries(byStop);
}
