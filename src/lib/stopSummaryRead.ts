/**
 * SUMMARY-02 (Alex, 2026-12-06) — A LIVE STOP'S PUBLISHED SUMMARIES, READ FOR ITS PAGE.
 *
 * readPublishedSummaries(db, ownerId) makes ONE query of trip_stop_summaries — WHERE user_id = the owner AND published_at IS NOT
 * NULL, selecting stop_id, kind, title and text — and answers it by stop id: { why, focus, life }, each null until published. A
 * stop with no published row is absent. A draft never leaves this file: no draft column is selected, and no unpublished row is
 * read. The loader (src/lib/liveStopsLoad.ts) calls it beside readLiveStops, inside its one kept read; the stop-summary route
 * never calls it — it reads its own rows, drafts and all, for the owner alone.
 *
 * A published row the table should never hold — no text, a focus or a life with no title, a kind not one of the three — is
 * refused by name: the page fails loud rather than draw a summary that is not there.
 */
import type { PrismaClient } from '@prisma/client';
import { isSummaryKind } from './stopSummary';

export class StopSummaryReadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StopSummaryReadError';
  }
}

/** The focus or the life, as published: a title and a text. */
export interface PublishedWords {
  title: string;
  text: string;
}

/** One stop's published summaries: the line under its title (the why's text) and its two cards — each null until published. */
export interface PublishedSummary {
  why: string | null;
  focus: PublishedWords | null;
  life: PublishedWords | null;
}

/** The owner's published summaries, by live stop id. */
export type PublishedSummaries = Record<string, PublishedSummary>;

/** The one table this read asks. */
type Db = Pick<PrismaClient, 'trip_stop_summaries'>;

export async function readPublishedSummaries(db: Db, ownerId: string): Promise<PublishedSummaries> {
  const rows = await db.trip_stop_summaries.findMany({
    where: { user_id: ownerId, published_at: { not: null } },
    select: { stop_id: true, kind: true, title: true, text: true },
  });
  const byStop = new Map<string, PublishedSummary>();
  for (const { stop_id: stopId, kind, title, text } of rows) {
    if (!isSummaryKind(kind)) throw new StopSummaryReadError(`readPublishedSummaries: the stop ${stopId} holds a published row of kind ${JSON.stringify(kind)} — not focus, life or why`);
    if (text === null) throw new StopSummaryReadError(`readPublishedSummaries: the stop ${stopId}'s published ${kind} holds no text`);
    let summary = byStop.get(stopId);
    if (summary === undefined) {
      // the stop's first published row opens its entry
      summary = { why: null, focus: null, life: null };
      byStop.set(stopId, summary);
    }
    if (kind === 'why') {
      summary.why = text;
    } else {
      if (title === null) throw new StopSummaryReadError(`readPublishedSummaries: the stop ${stopId}'s published ${kind} holds no title`);
      summary[kind] = { title, text };
    }
  }
  return Object.fromEntries(byStop);
}
