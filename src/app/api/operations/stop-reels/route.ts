/**
 * /api/operations/stop-reels — REELS-01 (Alex, 2026-12-22): a live stop's reel series — Day 1's reel, Day 2's and so on — kept
 * by the owner from the box on Home (src/components/home/HomeBlog.tsx) and drawn at the end of the stop's post
 * (src/components/trip/LiveReels.tsx). Every rule — a reel's address, the series, the box's text — is src/lib/stopReels.ts's.
 *
 * GET                → { stops }: the owner's live stops in the page's order (src/lib/liveStopsRead.ts readLiveStops, read now),
 *                      each { id, place, dates, days, text, reels }: its place and its dates in the words the page's head prints
 *                      (livePlaceLine, liveDatesWords), its number of days (the days its journal shows, stop.days), its saved
 *                      series as the box's text (reelSeriesText) and its saved reels by day, for the box's links. Writes nothing.
 * PUT { stop, text } → keeps the stop's whole series. The text is read by reelSeriesOf against the stop's days: a refusal is a
 *                      400 holding every line's words, in line order ({ error, field: 'text', refusals }); a text too long, a 413
 *                      ({ error: 'Payload Too Large', message, refusals }) — and nothing is written. Then ONE transaction: the
 *                      stop's rows of this owner deleted and the new ones written (deleteMany and createMany, both naming
 *                      user_id and stop_id), so a text of no reel leaves the stop with none. Then ONE audit row (system_other,
 *                      trip_stop_reels: the stop, and how many days held a reel before and after). Answers { stop }, the stop
 *                      as GET answers it — its series the one the transaction wrote.
 *
 * THE GATE — the stop-summary route's (src/app/api/operations/stop-summary/route.ts ownerOf, notFound, liveStopOf), step for
 * step, opens both handlers: the verified cookie and the user it names — a 401 when either is missing; the owner
 * (src/lib/admin.ts isAdminUser) — anyone else gets a 404, which confirms nothing. For PUT then the body: not JSON a 400
 * (BODY_NOT_JSON_WORDS), `stop` and `text` each a string or a 400 naming its field; then the stop — one of the owner's live
 * stops, read now, found by id — or a 404. Every query names the owner. No paid call and no rate limit: the owner keeps the
 * owner's own rows, as the stop-summary route's publish does.
 *
 * NOT PUBLIC: src/middleware.ts PUBLIC_PATHS holds no entry that covers /api/operations (the stop-summary route's header cites
 * where), so the middleware asks for the cookie before this file is reached.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { adminUserId, isAdminUser } from '@/lib/admin';
import { readLiveStops } from '@/lib/liveStopsRead';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { BODY_NOT_JSON_WORDS } from '@/lib/operations/stopRecord';
import { liveDatesWords, livePlaceLine } from '@/lib/liveStopWords';
import { reelSeriesOf, reelSeriesText, type StopReel } from '@/lib/stopReels';
import { readStopReels } from '@/lib/stopReelsRead';
import type { LiveStop } from '@/lib/liveStops';

/** The gate's first two steps: the verified cookie and the user it names (a 401 when either is missing), then the owner (a 404 for anyone else). */
async function ownerOf(): Promise<{ ok: true; user: { id: string }; userEmail: string } | { ok: false; response: NextResponse }> {
  const userEmail = await getVerifiedEmail();
  if (!userEmail) return { ok: false, response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });
  if (!user) return { ok: false, response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  if (!isAdminUser(user.id)) return { ok: false, response: notFound() };
  return { ok: true, user, userEmail };
}

/** The answer for a stop that is not one of the owner's live stops, and for anyone not the owner: it confirms nothing. */
function notFound(): NextResponse {
  return NextResponse.json({ error: 'Not found' }, { status: 404 });
}

/** The gate's third step: one of the owner's live stops read now, by its id — or null. */
async function liveStopOf(id: string): Promise<LiveStop | null> {
  const { stops } = await readLiveStops(prisma, adminUserId(), new Date());
  const stop = stops.find((s) => s.id === id);
  return stop === undefined ? null : stop;
}

/** A field of the wrong kind, refused by its name. */
const STOP_REFUSED = { error: "stop is a live stop's id", field: 'stop' } as const;
const TEXT_REFUSED = { error: "text is the series: one line a day, each a reel's address or empty", field: 'text' } as const;

/** One stop as GET answers it, and as PUT answers the stop it kept. */
interface StopReelsEntry {
  id: string;
  place: string;
  dates: string;
  days: number;
  text: string;
  reels: StopReel[];
}

function entryOf(stop: LiveStop, reels: StopReel[]): StopReelsEntry {
  return { id: stop.id, place: livePlaceLine(stop.place), dates: liveDatesWords(stop), days: stop.days.length, text: reelSeriesText(reels), reels };
}

/** A stop's saved reels, out of the owner's read: none is an empty series. */
function reelsOfStop(saved: Record<string, StopReel[]>, stopId: string): StopReel[] {
  return Object.keys(saved).includes(stopId) ? saved[stopId] : [];
}

export async function GET() {
  try {
    const owner = await ownerOf();
    if (!owner.ok) return owner.response;
    const { user } = owner;
    const { stops } = await readLiveStops(prisma, adminUserId(), new Date());
    const saved = await readStopReels(prisma, user.id);
    return NextResponse.json({ stops: stops.map((stop) => entryOf(stop, reelsOfStop(saved, stop.id))) });
  } catch (error) {
    return failClosedResponse('Stop reels GET', 'Failed to read the reel series', error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const owner = await ownerOf();
    if (!owner.ok) return owner.response;
    const { user, userEmail } = owner;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: BODY_NOT_JSON_WORDS }, { status: 400 });
    }
    const sent = typeof body === 'object' && body !== null && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
    // JSON that is not an object holds no field: its stop is the first one missing
    if (sent === null || typeof sent.stop !== 'string') return NextResponse.json(STOP_REFUSED, { status: 400 });
    if (typeof sent.text !== 'string') return NextResponse.json(TEXT_REFUSED, { status: 400 });
    const stop = await liveStopOf(sent.stop);
    if (stop === null) return notFound();

    // The series, read whole against the stop's own days: every refusal answered together, and nothing written.
    const series = reelSeriesOf(sent.text, stop.days.length);
    if (!series.ok) {
      return series.status === 413
        ? NextResponse.json({ error: 'Payload Too Large', message: series.refusals[0], refusals: series.refusals }, { status: 413 })
        : NextResponse.json({ error: series.refusals[0], field: 'text', refusals: series.refusals }, { status: 400 });
    }

    // ONE transaction: the stop's rows of this owner deleted, the new ones written. Its counts are the days before and after.
    const rows = series.reels.map((reel) => ({ user_id: user.id, stop_id: stop.id, day: reel.day, url: reel.url }));
    const kept = await prisma.$transaction(async (tx) => {
      const removed = await tx.trip_stop_reels.deleteMany({ where: { user_id: user.id, stop_id: stop.id } });
      const made = rows.length === 0 ? 0 : (await tx.trip_stop_reels.createMany({ data: rows })).count;
      return { before: removed.count, after: made };
    });

    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'system_other', description: `Kept the reel series of the stop ${stop.id}: ${kept.before} days held a reel before, ${kept.after} now` },
      target: { table: 'trip_stop_reels' },
      payload: { before: { stop: stop.id, days: kept.before }, after: { stop: stop.id, days: kept.after } },
    });

    // the transaction wrote exactly the series read: it is the stop's saved series now
    return NextResponse.json({ stop: entryOf(stop, series.reels) });
  } catch (error) {
    return failClosedResponse('Stop reels PUT', 'Failed to keep the reel series', error);
  }
}
