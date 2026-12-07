import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import LandingHeader from '@/components/landing/LandingHeader';
import LandingFooter from '@/components/landing/LandingFooter';
import TripPostView from '@/components/trip/TripPostView';
import LiveStopView from '@/components/trip/LiveStopView';
import { WAS_HERE, type WasHereRow } from '@/lib/wasHere'; import { LIVE_STOP_IMAGES, type WasHereImage } from '@/lib/wasHere'; // HOME-LIVE-01 (2026-12-05): a live stop's photo, typed beside the trip log — on this line, so no line below moves
import { postOf, type TripPost } from '@/lib/tripPosts';
import { costsOf, motoDaysOf, type TripCosts } from '@/lib/tripCosts';
import { EXPERIENCES, type Experience } from '@/lib/experiences';
import { stopHeading, stopNumber } from '@/lib/tripPostWords'; import { stopsAround, type StopAround } from '@/lib/tripPostPageWords';
import type { LiveStop } from '@/lib/liveStops'; import type { PublishedSummary } from '@/lib/stopSummaryRead'; import type { PublishedDays } from '@/lib/stopDaysRead'; // DAYS-03 (2026-12-07): and its published days, on the same line // SUMMARY-02 (2026-12-06): a live stop's published summaries — on this line, so no line below moves
import { liveMetadataWords, liveStopsAround } from '@/lib/liveStopWords';

/**
 * /my-trip/<stop id> (TRIPPOST-01, Alex, 2026-11-05) — one stop's page, opened from that stop's
 * card on the front door (WasHereSection.tsx). TRIPCARDS-01 (2026-11-05): EVERY stop on the trip
 * log has one — written up (its post) or not yet (the stop's facts and a line saying so) — and it
 * holds everything about the stop that its card does not.
 * A public server page (middleware PUBLIC_PATHS '/my-trip'). A TYPED stop — a stop of the trip log —
 * is fixed words from pure leaves (src/lib/wasHere.ts, src/lib/tripCosts.ts, src/lib/tripPosts.ts,
 * src/lib/experiences.ts): zero fetch, zero authed reads, zero paid calls, zero env reads, zero
 * database reads, as it has been since TRIPPOST-01.
 *
 * BLOG-LIVE-01 (Alex, 2026-12-04) — THE STATIC RULING CHANGED. Until then generateStaticParams listed
 * every stop the log holds and dynamicParams was false, so every other id 404'd at the router. Now
 * the typed stops stay prerendered from the leaves, with no read, exactly as before; an id that is
 * no typed stop is rendered ON DEMAND as a LIVE stop — a stop after the log's last, worked out from
 * the owner's own Time sheet rows (src/lib/liveStops.ts) and drawn by LiveStopView — and kept at most
 * a minute (`revalidate`); anything else is a 404, never a guessed page.
 * THE ONE READ is src/lib/liveStopsLoad.ts, reached by ONE dynamic import inside liveEntryOf, so a
 * typed stop never loads it: the one account, the sheet's own two functions, kept 60 seconds under
 * one fixed key. The path's id is only COMPARED with the ids the reader worked out — it never reaches
 * a query, a where, a cache key or a file path — and an id that could be no live stop's is a 404 with
 * no read. This file names no database client. It writes nothing and calls no paid service.
 */

export const dynamicParams = true;
/** How long an on-demand page is kept, in seconds — src/lib/liveStopsLoad.ts LIVE_STOPS_SECONDS, typed here as a literal: a segment config must be one. */
export const revalidate = 60;

export function generateStaticParams(): Array<{ id: string }> {
  return WAS_HERE.map((row) => ({ id: row.id }));
}

/** The stop, its costs, its post (or null — not written up yet) and the event it was around (or null). An id that is not a stop → null (404). */
function entryOf(id: string): { row: WasHereRow; costs: TripCosts; post: TripPost | null; event: Experience | null } | null {
  const row = WAS_HERE.find((r) => r.id === id);
  if (row === undefined) return null;
  const costs = costsOf(id);
  // A stop with no costs row fails loud — never a 404 that hides it (the build law holds a row for every stop).
  if (costs === null) throw new Error(`my trip: stop "${id}" has no costs row (src/lib/tripCosts.ts)`);
  const event = row.experienceId === null ? null : EXPERIENCES.find((e) => e.id === row.experienceId);
  // A stale event id fails loud, never a page without its block (the build law checks every experienceId).
  if (event === undefined) throw new Error(`my trip: stop "${id}" names experienceId "${row.experienceId}", which is not an EXPERIENCES id`);
  return { row, costs, post: postOf(id), event };
}

/** An id a live stop could hold: a–z, 0–9 and single '-' between them, 80 characters at most. */
const LIVE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LIVE_ID_MAX = 80;

/**
 * BLOG-LIVE-01 (Alex, 2026-12-04): the live stop whose id this is, when the sheet was read, and the stop before it and after it. An id
 * that could be no live stop's → 404 with no read. Otherwise the one read (src/lib/liveStopsLoad.ts — imported HERE, on demand, so a
 * typed stop never loads it) and the stop whose id it is; none → 404. The id is compared, and nothing more. HOME-LIVE-01 (2026-12-05): where the stop is found, its photo is resolved too — the entry src/lib/wasHere.ts LIVE_STOP_IMAGES holds under the FOUND stop's own id (an id the reader worked out, never the path's), or null: then the page draws no figure. SUMMARY-02 (2026-12-06): and its published summaries — the entry the one read's `summaries` holds under the FOUND stop's own id, or all three null: then nothing of them is drawn. DAYS-03 (2026-12-07): and its published days — the entry the one read's `days` holds under the FOUND stop's own id, or two empty lists: then no paragraph and no week title is drawn.
 */
async function liveEntryOf(id: string): Promise<{ stop: LiveStop; readAt: string; around: { before: StopAround | null; after: StopAround | null }; image: WasHereImage | null; summary: PublishedSummary; journal: PublishedDays }> {
  if (id.length > LIVE_ID_MAX || !LIVE_ID.test(id)) notFound();
  const { loadLiveStops } = await import('@/lib/liveStopsLoad');
  const read = await loadLiveStops();
  const at = read.stops.findIndex((stop) => stop.id === id);
  if (at === -1) notFound();
  const stop = read.stops[at]; return { stop, readAt: read.readAt, around: liveStopsAround(WAS_HERE, read.stops, at), image: Object.keys(LIVE_STOP_IMAGES).includes(stop.id) ? LIVE_STOP_IMAGES[stop.id] : null, summary: Object.keys(read.summaries).includes(stop.id) ? read.summaries[stop.id] : { why: null, focus: null, life: null }, journal: Object.keys(read.days).includes(stop.id) ? read.days[stop.id] : { days: [], weeks: [] } };
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const entry = entryOf(id);
  if (entry === null) {
    const live = liveMetadataWords((await liveEntryOf(id)).stop);
    return { title: live.title, description: live.description, openGraph: { title: live.title, description: live.description, type: 'article' } };
  }
  const title = entry.post === null ? `${stopHeading(entry.row)} — my trip — Temple Stuart` : `${entry.post.title} — Temple Stuart`;
  const description = entry.post === null ? `Stop ${stopNumber(WAS_HERE, id)} of my trip: where I stayed and what it cost.` : entry.post.dek;
  return { title, description, openGraph: { title, description, type: 'article' } };
}

/**
 * TRIPPOST-02 (Alex, 2026-11-23; ruling c): the view takes three more, each resolved here as the others are — the rental's days
 * (src/lib/tripCosts.ts, or null), how many stops the log holds (TIMESTOP-01, 2026-12-05: no longer — a typed page's corner says its number alone), and the stop before and the stop after it, from the footer's own
 * list (src/lib/tripPostPageWords.ts stopsAround), so the two never disagree.
 * BLOG-LIVE-01 (Alex, 2026-12-04): a typed stop first, its render as it was; an id that is no typed stop is a live stop's (liveEntryOf) or a
 * 404. Both stand in the one frame — the top bar, the same <main>, the footer.
 */
export default async function TripPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entry = entryOf(id);
  const live = entry === null ? await liveEntryOf(id) : null;
  return (
    <div className="min-h-screen bg-bg-terminal text-text-primary">
      <LandingHeader />
      <main data-trip-post-page>
        {entry !== null && (
        <TripPostView row={entry.row} costs={entry.costs} post={entry.post} event={entry.event} stop={stopNumber(WAS_HERE, id)} motoDays={motoDaysOf(id)} around={stopsAround(WAS_HERE, id)} />
        )}
        {live !== null && <LiveStopView stop={live.stop} readAt={live.readAt} around={live.around} image={live.image} summary={live.summary} journal={live.journal} />}
      </main>
      <LandingFooter />
    </div>
  );
}
