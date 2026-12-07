/**
 * /api/operations/stop-places — PLACES-01 (Alex, 2026-12-07): a live stop's places, one short line each — why I went, how it
 * went, what I got done there — written by Claude when the owner asks, kept as a draft, published only by him
 * (src/lib/stopPlaces.ts).
 *
 * GET   ?stop=<id>             → the draft { lines, at } or null, the published lines { lines, at } or null, and how many
 *                                 places the stop holds now (placesEntriesOf). Stored lines are read through placeLinesOf: a
 *                                 stored value it refuses is never answered — the fail-closed 500. Writes nothing.
 * POST  { stop }               → writes the draft. The places first (placesEntriesOf): none is a 409; more than
 *                                 PLACES_MAX_ENTRIES places, or their blocks over SUMMARY_MAX_INPUT characters, a 413
 *                                 (placesInputRefusal) — and none of these spends anything. Then the AI caps, reserved before
 *                                 the paid call as the stop-summary route reserves them (src/lib/ai/caps.ts aiCaps), a refusal
 *                                 answered as it answers it. Then the row for (user, stop), found or made with no draft, so the
 *                                 call has a target. Then the one call (src/lib/ai/recordUsage.ts: its usage row and its audit
 *                                 row). A reply cut at its limit (stopReason 'max_tokens') is a 502 before the parser, and a
 *                                 reply parsePlaces refuses is a 502 with its reason — either way the draft stays as it was,
 *                                 and the usage row stands, since the call was made. Otherwise the draft is written — each
 *                                 place's facts with its three lines — and answered; the published lines are untouched.
 * PATCH { stop, lines }        → publishes: the row for (user, stop) must hold a draft, or a 409; the lines are held to the
 *                                 parser's limits, one for each of the draft's places (placeTextsOf — a 400); the published
 *                                 lines are the draft's facts, in the draft's order, each with the lines sent — no fact is
 *                                 taken from the body (placeLineOf). Then lines and published_at = now, and one audit row with
 *                                 the published lines before and after (operations_stop_places_published). Answers the
 *                                 published lines.
 *
 * THE GATE opens every handler, in this order, copied from the stop-summary route: the verified cookie and the user it names —
 * a 401 when either is missing (ownerOf); the owner (src/lib/admin.ts isAdminUser) — anyone else gets a 404, which does not
 * confirm the feature; the stop, one of the owner's live stops read now (src/lib/liveStopsRead.ts readLiveStops), found by
 * id — or a 404 (a body that is not a JSON object names no stop, and gets the same 404). Every query of trip_stop_places
 * names user_id = user.id.
 *
 * NOT PUBLIC: src/middleware.ts PUBLIC_PATHS (:50–) holds no entry that covers /api/operations — isPublic (:244–245)
 * matches an entry or the entry and a slash — and its two bypasses under /api/operations are the exact suffixes
 * …/audit-ingest (:261) and …/exec-ingest (:270). No other route changes, and no public page reads the table yet.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { adminUserId, isAdminUser } from '@/lib/admin';
import { readLiveStops } from '@/lib/liveStopsRead';
import { aiCaps } from '@/lib/ai/caps';
import { aiHourlyCap } from '@/lib/ai-rate-limit';
import { requireRoutineBudget } from '@/lib/routineFireBudget';
import { recordUsage } from '@/lib/ai/recordUsage';
import { MODEL_SONNET_4 } from '@/lib/ai/client';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import type { LiveStop } from '@/lib/liveStops';
import { parsePlaces, placeLineOf, placeLinesOf, placeTextsOf, placesEntriesOf, placesInputRefusal, placesSystemPrompt, placesUserMessage, type PlaceLine } from '@/lib/stopPlaces';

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
async function liveStopOf(id: unknown): Promise<LiveStop | null> {
  if (typeof id !== 'string') return null;
  const { stops } = await readLiveStops(prisma, adminUserId(), new Date());
  const stop = stops.find((s) => s.id === id);
  return stop === undefined ? null : stop;
}

/** A request's JSON body, when it is an object; null when it is not one — it then names no stop. */
async function bodyOf(request: NextRequest): Promise<Record<string, unknown> | null> {
  let value: unknown;
  try {
    value = await request.json();
  } catch {
    return null;
  }
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

/** Stored lines, read back through placeLinesOf. A value it refuses is never answered: it throws, and the handler answers the fail-closed 500. */
function storedLines(value: unknown): PlaceLine[] {
  const read = placeLinesOf(value);
  if (!read.ok) throw new Error(`trip_stop_places holds lines placeLinesOf refuses: ${read.why}`);
  return read.lines;
}

export async function GET(request: NextRequest) {
  try {
    const owner = await ownerOf();
    if (!owner.ok) return owner.response;
    const { user } = owner;
    const stop = await liveStopOf(request.nextUrl.searchParams.get('stop'));
    if (stop === null) return notFound();

    const row = await prisma.trip_stop_places.findFirst({ where: { user_id: user.id, stop_id: stop.id } });
    return NextResponse.json({
      stop: stop.id,
      draft: row === null || row.draft_lines === null ? null : { lines: storedLines(row.draft_lines), at: row.draft_at },
      published: row === null || row.lines === null ? null : { lines: storedLines(row.lines), at: row.published_at },
      entries: placesEntriesOf(stop).length,
    });
  } catch (error) {
    return failClosedResponse('Stop places GET', 'Failed to read the stop places', error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const owner = await ownerOf();
    if (!owner.ok) return owner.response;
    const { user, userEmail } = owner;
    const body = await bodyOf(request);
    if (body === null) return notFound();
    const stop = await liveStopOf(body.stop);
    if (stop === null) return notFound();

    // The places — none, or more than one write reads, is answered here and spends nothing.
    const entries = placesEntriesOf(stop);
    if (entries.length === 0) return NextResponse.json({ error: 'Conflict', message: 'no place on this stop is marked went with a vendor yet' }, { status: 409 });
    const tooMuch = placesInputRefusal(entries);
    if (tooMuch !== null) return NextResponse.json({ error: 'Payload Too Large', message: tooMuch }, { status: 413 });

    // The AI caps — the hourly volume cap, then the daily cap — reserved before the paid call; declared when hit.
    const capped = await aiCaps({ hourly: aiHourlyCap, reserveDaily: requireRoutineBudget }, user.id);
    if (capped) return NextResponse.json(capped.body, { status: capped.status, headers: capped.headers });

    // The row the call is for: found, or made with no draft.
    const row = await prisma.trip_stop_places.upsert({
      where: { user_id_stop_id: { user_id: user.id, stop_id: stop.id } },
      create: { user_id: user.id, stop_id: stop.id },
      update: {},
    });

    const result = await recordUsage({
      userId: user.id,
      userEmail,
      model: MODEL_SONNET_4,
      systemPrompt: placesSystemPrompt(),
      userMessage: placesUserMessage(stop, entries),
      maxTokens: 6000,
      temperature: 0.4,
      purpose: 'trip_stop_places',
      targetTable: 'trip_stop_places',
      targetId: row.id,
      inputsSummary: `stop ${stop.id} · ${entries.length} places`,
      auditDescription: `Wrote a draft of the places of the stop ${stop.id}`,
    });

    // A reply cut at its limit, or one the parser refuses, leaves the draft as it was; the usage row stands.
    if (result.stopReason === 'max_tokens') return NextResponse.json({ error: 'Bad Gateway', message: 'the reply was cut at its limit (max_tokens) — nothing is kept' }, { status: 502 });
    const parsed = parsePlaces(result.text, entries);
    if (!parsed.ok) return NextResponse.json({ error: 'Bad Gateway', message: parsed.why }, { status: 502 });

    const lines = entries.map((entry, i) => placeLineOf(entry, parsed.texts[i]));
    const written = await prisma.trip_stop_places.update({
      where: { user_id_stop_id: { user_id: user.id, stop_id: stop.id } },
      data: { draft_lines: lines, draft_at: new Date(), draft_usage_id: result.usageId },
    });
    return NextResponse.json({ draft: { lines: storedLines(written.draft_lines), at: written.draft_at } });
  } catch (error) {
    return failClosedResponse('Stop places POST', 'Failed to write the stop places', error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const owner = await ownerOf();
    if (!owner.ok) return owner.response;
    const { user, userEmail } = owner;
    const body = await bodyOf(request);
    if (body === null) return notFound();
    const stop = await liveStopOf(body.stop);
    if (stop === null) return notFound();

    // The draft first: a publish is the draft's places, each with the lines sent.
    const before = await prisma.trip_stop_places.findFirst({ where: { user_id: user.id, stop_id: stop.id } });
    if (before === null || before.draft_lines === null) return NextResponse.json({ error: 'Conflict', message: 'write the places first: this stop holds no draft' }, { status: 409 });
    const draft = storedLines(before.draft_lines);
    const texts = placeTextsOf(body.lines, draft.length);
    if (!texts.ok) return NextResponse.json({ error: 'Validation', message: texts.why }, { status: 400 });

    // The draft's facts, in the draft's order, each with the lines sent — no fact is taken from the body.
    const lines = draft.map((line, i) => placeLineOf(line, texts.texts[i]));
    const after = await prisma.trip_stop_places.update({
      where: { user_id_stop_id: { user_id: user.id, stop_id: stop.id } },
      data: { lines, published_at: new Date() },
    });

    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'operations_stop_places_published', description: `Published the places of the stop ${stop.id}` },
      target: { table: 'trip_stop_places', id: after.id },
      payload: {
        before: before.lines === null ? null : { lines: before.lines, published_at: before.published_at },
        after: { lines: after.lines, published_at: after.published_at },
      },
    });

    return NextResponse.json({ published: { lines: storedLines(after.lines), at: after.published_at } });
  } catch (error) {
    return failClosedResponse('Stop places PATCH', 'Failed to publish the stop places', error);
  }
}
