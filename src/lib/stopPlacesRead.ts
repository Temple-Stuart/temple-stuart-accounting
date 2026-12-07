/**
 * PLACES-02 (Alex, 2026-12-07) — A LIVE STOP'S PUBLISHED PLACES, READ FOR ITS PAGE.
 *
 * readPublishedPlaces(db, ownerId) makes ONE query of trip_stop_places — WHERE user_id = the owner AND published_at IS NOT NULL,
 * selecting stop_id and lines — and answers it by stop id: each stop's published lines, in their order. A stop with no published
 * lines is absent. A draft never leaves this file: no draft column is selected, and no unpublished row is read. The loader
 * (src/lib/liveStopsLoad.ts) calls it beside readLiveStops and readPublishedSummaries, inside its one kept read; the stop-places
 * route never calls it — it reads its own row, draft and all, for the owner alone.
 *
 * Published lines the table should never hold — lines placeLinesOf (src/lib/stopPlaces.ts) refuses — are refused by name: the page
 * fails loud rather than draw a place that is not there.
 */
import type { PrismaClient } from '@prisma/client';
import { placeLinesOf, type PlaceLine } from './stopPlaces';

export class StopPlacesReadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StopPlacesReadError';
  }
}

/** The owner's published places, by live stop id: each stop's lines, in their order. */
export type PublishedPlaces = Record<string, PlaceLine[]>;

/** The one table this read asks. */
type Db = Pick<PrismaClient, 'trip_stop_places'>;

export async function readPublishedPlaces(db: Db, ownerId: string): Promise<PublishedPlaces> {
  const rows = await db.trip_stop_places.findMany({
    where: { user_id: ownerId, published_at: { not: null } },
    select: { stop_id: true, lines: true },
  });
  const byStop = new Map<string, PlaceLine[]>();
  for (const { stop_id: stopId, lines } of rows) {
    const read = placeLinesOf(lines);
    if (!read.ok) throw new StopPlacesReadError(`readPublishedPlaces: the stop ${stopId}'s published lines are refused — ${read.why}`);
    byStop.set(stopId, read.lines);
  }
  return Object.fromEntries(byStop);
}
