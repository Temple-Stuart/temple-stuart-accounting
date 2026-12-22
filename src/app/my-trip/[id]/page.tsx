import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import LandingHeader from '@/components/landing/LandingHeader';
import LandingFooter from '@/components/landing/LandingFooter'; import { frontDoorLiveOf } from '@/lib/liveStopsFrontDoor'; import type { FrontDoorLive } from '@/lib/liveStopCards'; // FOOTER-03 (2026-12-09): the footer's Our Story, the front door's cards over this page's own read — on this line, so no line below moves
// PASTLIVE-01 (2026-12-08): TripPostView's default, a typed stop's render, was imported on this line until then — one kind of trip page now
import LiveStopView, { type LiveStopOwn } from '@/components/trip/LiveStopView';
import { WAS_HERE } from '@/lib/wasHere'; import { LIVE_STOP_IMAGES, stopImagesOf, type WasHereImage } from '@/lib/wasHere'; // HOME-LIVE-01 (2026-12-05): a live stop's photo, typed beside the trip log — on this line, so no line below moves · PASTLIVE-01 (2026-12-08): and stopImagesOf, every stop's photo by its id — WasHereRow, entryOf's type, left the line
// PASTLIVE-01 (2026-12-08): postOf and TripPost (src/lib/tripPosts.ts), a typed stop's written post, were imported on this line until then
// PASTLIVE-01 (2026-12-08): costsOf, motoDaysOf and TripCosts (src/lib/tripCosts.ts), a typed stop's costs and its rental's days, were imported on this line until then
import { EXPERIENCES } from '@/lib/experiences'; // PASTLIVE-01 (2026-12-08): a typed stop's event, for its own parts — Experience, entryOf's type, left the line
import type { StopAround } from '@/lib/tripPostPageWords'; // PASTLIVE-01 (2026-12-08): stopHeading and stopNumber (src/lib/tripPostWords.ts), a typed stop's title and number, and stopsAround, the stops around it, were imported on this line until then
import type { LiveStop } from '@/lib/liveStops'; import type { PublishedSummary } from '@/lib/stopSummaryRead'; // MYWORDS-01 (2026-12-08): PublishedDays (src/lib/stopDaysRead.ts) left this line — the page hands the view no published days // DAYS-03 (2026-12-07): and its published days, on the same line // SUMMARY-02 (2026-12-06): a live stop's published summaries — on this line, so no line below moves
import { liveMetadataWords, liveStopsAround } from '@/lib/liveStopWords'; import type { StopReel } from '@/lib/stopReels'; // REELS-01 (2026-12-22): a stop's reel series, handed to the view — on this line, so no line below moves

/**
 * /my-trip/<stop id> (TRIPPOST-01, Alex, 2026-11-05) — one stop's page, opened from that stop's
 * card on the front door (WasHereSection.tsx). TRIPCARDS-01 (2026-11-05): EVERY stop on the trip
 * log has one — PASTLIVE-01 (2026-12-08): every stop the Time sheet's rows hold has one, and a typed stop with no stay row there has none until the row exists (written up — its post — or not yet, the stop's facts and a line saying so, until then) — and it
 * holds everything about the stop that its card does not.
 * A public server page (middleware PUBLIC_PATHS '/my-trip'). PASTLIVE-01 (Alex, 2026-12-08) — ONE KIND OF TRIP PAGE. Until then a TYPED stop — a stop of the trip log —
 * was fixed words from pure leaves (src/lib/wasHere.ts, src/lib/tripCosts.ts, src/lib/tripPosts.ts,
 * src/lib/experiences.ts), with zero fetch, zero authed reads, zero paid calls, zero env reads and zero database reads; now every id is a trip of the one read, drawn by LiveStopView,
 * and the typed log keeps its ids (src/lib/liveStops.ts), its photos (src/lib/wasHere.ts stopImagesOf) and its own parts — its line, its event, what he did and what he learned (`own`).
 *
 * BLOG-LIVE-01 (Alex, 2026-12-04) — THE STATIC RULING CHANGED. Until then generateStaticParams listed
 * every stop the log holds and dynamicParams was false, so every other id 404'd at the router. Then
 * the typed stops stayed prerendered from the leaves, with no read, and an id that was no typed stop was rendered ON DEMAND as a LIVE stop — PASTLIVE-01 (2026-12-08): every id is
 * rendered on demand now (generateStaticParams went), a stop worked out from
 * the owner's own Time sheet rows (src/lib/liveStops.ts) and drawn by LiveStopView — and kept at most
 * a minute (`revalidate`); anything else is a 404, never a guessed page.
 * THE ONE READ is src/lib/liveStopsLoad.ts, reached by ONE dynamic import inside liveEntryOf — PASTLIVE-01 (2026-12-08): for every id (so a
 * typed stop never loaded it, until then): the one account, the sheet's own two functions, kept 60 seconds under
 * one fixed key. The path's id is only COMPARED with the ids the reader worked out — it never reaches
 * a query, a where, a cache key or a file path — and an id that could be no stop's is a 404 with
 * no read. This file names no database client. It writes nothing and calls no paid service. A read that throws is not caught: the page fails loud. FOOTER-03 (Alex, 2026-12-09): the footer's Our Story is drawn from the same read — frontDoorLiveOf (src/lib/liveStopsFrontDoor.ts) over it — never a second read.
 */

export const dynamicParams = true;
/** How long an on-demand page is kept, in seconds — src/lib/liveStopsLoad.ts LIVE_STOPS_SECONDS, typed here as a literal: a segment config must be one. */
export const revalidate = 60;

// PASTLIVE-01 (2026-12-08): generateStaticParams stood here — the typed log's ids, each prerendered from the leaves with no read; every trip page is read on
// demand now, from the one read, and kept `revalidate` seconds, as the live pages were.

/**
 * PASTLIVE-01 (2026-12-08): a typed stop's own parts — its row's line, the event it was around, what he did and what he learned — for an id that is a typed-log
 * row's; null for any other. entryOf stood here until then: the typed stop, its costs, its post and its event, or null (a 404).
 */
function ownOf(id: string): LiveStopOwn | null {
  const row = WAS_HERE.find((r) => r.id === id);
  if (row === undefined) return null;
  const event = row.experienceId === null ? null : EXPERIENCES.find((e) => e.id === row.experienceId);
  // A stale event id fails loud, never a page without its block (the build law checks every experienceId).
  if (event === undefined) throw new Error(`my trip: stop "${id}" names experienceId "${row.experienceId}", which is not an EXPERIENCES id`);
  return { line: row.line, event, did: row.did, learned: row.learned };
}

/** An id a live stop could hold: a–z, 0–9 and single '-' between them, 80 characters at most. */
const LIVE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LIVE_ID_MAX = 80;

/**
 * BLOG-LIVE-01 (Alex, 2026-12-04): the live stop whose id this is, when the sheet was read, and the stop before it and after it. An id
 * that could be no live stop's → 404 with no read. Otherwise the one read (src/lib/liveStopsLoad.ts — imported HERE, on demand) and the stop whose id it is; none → 404. The id is compared, and nothing more. PASTLIVE-01 (2026-12-08): for every id — a typed stop's too, whose id the reader keeps (so a
 * typed stop never loaded it, until then). HOME-LIVE-01 (2026-12-05): where the stop is found, its photo is resolved too — PASTLIVE-01 (2026-12-08): the entry stopImagesOf (src/lib/wasHere.ts) holds under the FOUND stop's own id, a typed row's photo or a LIVE_STOP_IMAGES entry (the LIVE_STOP_IMAGES entry alone until then) (an id the reader worked out, never the path's), or null: then the page draws no figure. SUMMARY-02 (2026-12-06): and its published summaries — the entry the one read's `summaries` holds under the FOUND stop's own id, or all three null: then nothing of them is drawn. MYWORDS-01 (2026-12-08): the one read's `days` — the published days DAYS-03 (2026-12-07) handed the view, the entry under the FOUND stop's own id or two empty lists — are read and handed nowhere: the days draw the rows' own words. PASTLIVE-01 (2026-12-08): and its own parts — ownOf, by the FOUND stop's own id: a typed stop's, or null. REELS-01 (2026-12-22): and its reel series — the one read's `reels` under the FOUND stop's own id, or an empty list: a required prop.
 */
async function liveEntryOf(id: string): Promise<{ stop: LiveStop; readAt: string; around: { before: StopAround | null; after: StopAround | null }; image: WasHereImage | null; summary: PublishedSummary; own: LiveStopOwn | null; reels: StopReel[]; footer: FrontDoorLive }> {
  if (id.length > LIVE_ID_MAX || !LIVE_ID.test(id)) notFound();
  const { loadLiveStops } = await import('@/lib/liveStopsLoad');
  const read = await loadLiveStops();
  const at = read.stops.findIndex((stop) => stop.id === id);
  if (at === -1) notFound();
  const stop = read.stops[at]; const images = stopImagesOf(WAS_HERE, LIVE_STOP_IMAGES); return { stop, readAt: read.readAt, around: liveStopsAround(WAS_HERE, read.stops, at), image: Object.keys(images).includes(stop.id) ? images[stop.id] : null, summary: Object.keys(read.summaries).includes(stop.id) ? read.summaries[stop.id] : { why: null, focus: null, life: null }, own: ownOf(stop.id), reels: Object.keys(read.reels).includes(stop.id) ? read.reels[stop.id] : [], footer: await frontDoorLiveOf(async () => read) };
}

/** PASTLIVE-01 (2026-12-08): every id's browser title and description are its stop's (liveMetadataWords) — a typed stop's were its post's, or its heading and its number, until then. */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const live = liveMetadataWords((await liveEntryOf(id)).stop);
  return { title: live.title, description: live.description, openGraph: { title: live.title, description: live.description, type: 'article' } };
}

/**
 * PASTLIVE-01 (Alex, 2026-12-08) — ONE KIND OF TRIP PAGE: every id is a stop of the one read (liveEntryOf) or a 404, drawn by LiveStopView in the
 * one frame — the top bar, the same <main>, the footer. Until then a typed stop came first, drawn by TripPostView with its costs, its post, its
 * event, its number, its rental's days and the stops around it from the footer's own list (TRIPPOST-02, Alex, 2026-11-23; ruling c), and an id
 * that was no typed stop was a live stop's (BLOG-LIVE-01, Alex, 2026-12-04).
 */
export default async function TripPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const live = await liveEntryOf(id);
  return (
    <div className="min-h-screen bg-bg-terminal text-text-primary">
      <LandingHeader />
      <main data-trip-post-page>
        <LiveStopView stop={live.stop} readAt={live.readAt} around={live.around} image={live.image} summary={live.summary} own={live.own} reels={live.reels} />
      </main>
      <LandingFooter live={live.footer} />
    </div>
  );
}
