/**
 * DAYS-03 (2026-12-07) — A LIVE STOP'S PUBLISHED DAYS, READ FOR ITS PAGE. Built as src/lib/stopSummaryRead.ts is.
 *
 * readPublishedDays(db, ownerId) makes ONE query of trip_stop_days — WHERE user_id = the owner AND published_at IS NOT NULL,
 * selecting stop_id, days and weeks — and answers it by stop id: { days, weeks }, the published paragraphs by date and the
 * published week titles by number, each list read through src/lib/stopDays.ts storedDaysOf and storedWeeksOf. A stop with no
 * published row is absent. A draft never leaves this file: no draft column is selected, and no unpublished row is read. The
 * loader (src/lib/liveStopsLoad.ts) calls it beside readLiveStops and readPublishedSummaries, inside its one kept read; the
 * stop-days route never calls it — it reads its own rows, drafts and all, for the owner alone.
 *
 * A published list the readers refuse — not a list, an item that is not { date, story } or { n, title } alone, a date or a
 * number out of order, words past their most — is refused by name: the page fails loud rather than draw a paragraph or a title
 * that is not there.
 */
import type { PrismaClient } from '@prisma/client';
import { storedDaysOf, storedWeeksOf, type DayStory, type WeekTitle } from './stopDays';

export class StopDaysReadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StopDaysReadError';
  }
}

/** One stop's published days: its paragraphs, by date, and its week titles, by the week's number. */
export interface PublishedDays {
  days: DayStory[];
  weeks: WeekTitle[];
}

/** The owner's published days, by live stop id. */
export type PublishedDaysByStop = Record<string, PublishedDays>;

/** The one table this read asks. */
type Db = Pick<PrismaClient, 'trip_stop_days'>;

export async function readPublishedDays(db: Db, ownerId: string): Promise<PublishedDaysByStop> {
  const rows = await db.trip_stop_days.findMany({
    where: { user_id: ownerId, published_at: { not: null } },
    select: { stop_id: true, days: true, weeks: true },
  });
  const byStop = new Map<string, PublishedDays>();
  for (const { stop_id: stopId, days, weeks } of rows) {
    const stories = storedDaysOf(days);
    if (!stories.ok) throw new StopDaysReadError(`readPublishedDays: the stop ${stopId}'s published days are refused — ${stories.why}`);
    const titles = storedWeeksOf(weeks);
    if (!titles.ok) throw new StopDaysReadError(`readPublishedDays: the stop ${stopId}'s published weeks are refused — ${titles.why}`);
    // one row per (user, stop) — the table's UNIQUE key (trip_stop_days_one_per_stop)
    byStop.set(stopId, { days: stories.days, weeks: titles.weeks });
  }
  return Object.fromEntries(byStop);
}
