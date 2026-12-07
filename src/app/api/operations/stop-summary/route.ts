/**
 * /api/operations/stop-summary — SUMMARY-01 (Alex, 2026-12-06): a live stop's three summaries — The focus, The life and
 * its why (the owner's ruling, 2026-12-06: the whole stop's why, with no title) — written by Claude when the owner asks,
 * kept as a draft, published only by him (src/lib/stopSummary.ts).
 *
 * GET   ?stop=<id>                 → for each of the three kinds: the draft { title, text, entries, at } or null, the
 *                                     published words { title, text, at } or null — a why's title is null — and how many
 *                                     entries the stop holds now. Writes nothing.
 * POST  { stop, kind }             → writes the draft. The entries first (summaryEntriesOf): none is a 409 and more than
 *                                     SUMMARY_MAX_INPUT characters a 413, and neither spends anything. Then the AI caps,
 *                                     reserved before the paid call as src/app/api/ai/cart-plan/route.ts reserves them
 *                                     (src/lib/ai/caps.ts aiCaps), a refusal answered as cart-plan answers it. Then the row
 *                                     for (user, stop, kind), found or made with no draft, so the call has a target. Then
 *                                     the one call (src/lib/ai/recordUsage.ts: its usage row and its audit row), asking
 *                                     for one form, forced (AIFORM-01, 2026-12-07: src/lib/ai/answerForm.ts formCall —
 *                                     summaryFormOf(kind)). A reply cut at its limit is a 502 before the form is read
 *                                     (REPLY_CUT_WORDS); a reply that does not fill in the form once is a 502 in
 *                                     formAnswerOf's words. Then parseSummary, held to the kind's own shape: a form it
 *                                     refuses is a 502 with the reason. The reply's text is never read. Every way, the draft
 *                                     stays as it was — the usage row stands, since the call was made. Otherwise the draft
 *                                     is written (a why's title null) and answered; the
 *                                     published words are untouched.
 * PATCH { stop, kind, title, text } → publishes: the words held to parseSummary's limits for the kind (summaryWordsOf — a
 *                                     400; a why takes { stop, kind, text } alone, and a title sent with it is refused),
 *                                     then title, text and published_at = now on the row for (user, stop, kind), made if
 *                                     missing, and one audit row with the old words and the new
 *                                     (operations_stop_summary_published — the owner's ruling, 2026-12-06). Answers the
 *                                     published words.
 *
 * THE GATE opens every handler, in this order: the verified cookie and the user it names — a 401 when either is missing
 * (ownerOf); the owner (src/lib/admin.ts isAdminUser) — anyone else gets a 404, which does not confirm the feature; the
 * stop, one of the owner's live stops read now (src/lib/liveStopsRead.ts readLiveStops), found by id — or a 404 (a body
 * that is not a JSON object names no stop, and gets the same 404). Then the kind, 'focus', 'life' or 'why', or a 400. Every
 * query of trip_stop_summaries names user_id = user.id.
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
import { REPLY_CUT_WORDS, formAnswerOf, formCall } from '@/lib/ai/answerForm';
import { MODEL_SONNET_4 } from '@/lib/ai/client';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import type { LiveStop } from '@/lib/liveStops';
import { SUMMARY_KINDS, isSummaryKind, parseSummary, summaryEntriesOf, summaryFormOf, summaryInputRefusal, summarySystemPrompt, summaryUserMessage, summaryWordsOf } from '@/lib/stopSummary';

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

const KIND_REFUSED = { error: 'Validation', field: 'kind', message: "kind is 'focus', 'life' or 'why'" } as const;

export async function GET(request: NextRequest) {
  try {
    const owner = await ownerOf();
    if (!owner.ok) return owner.response;
    const { user } = owner;
    const stop = await liveStopOf(request.nextUrl.searchParams.get('stop'));
    if (stop === null) return notFound();

    const rows = await prisma.trip_stop_summaries.findMany({ where: { user_id: user.id, stop_id: stop.id } });
    const kinds = SUMMARY_KINDS.map((kind) => {
      const row = rows.find((r) => r.kind === kind);
      return [kind, {
        draft: row === undefined || row.draft_text === null ? null : { title: row.draft_title, text: row.draft_text, entries: row.draft_entries, at: row.draft_at },
        published: row === undefined || row.text === null ? null : { title: row.title, text: row.text, at: row.published_at },
        entries: summaryEntriesOf(stop, kind).length,
      }] as const;
    });
    return NextResponse.json({ stop: stop.id, ...Object.fromEntries(kinds) });
  } catch (error) {
    return failClosedResponse('Stop summary GET', 'Failed to read the stop summaries', error);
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
    const kind = body.kind;
    if (!isSummaryKind(kind)) return NextResponse.json(KIND_REFUSED, { status: 400 });

    // The entries — none, or too many characters for one write, is answered here and spends nothing.
    const entries = summaryEntriesOf(stop, kind);
    if (entries.length === 0) return NextResponse.json({ error: 'Conflict', message: `nothing is typed for ${kind} on this stop yet` }, { status: 409 });
    const tooMuch = summaryInputRefusal(entries);
    if (tooMuch !== null) return NextResponse.json({ error: 'Payload Too Large', message: tooMuch }, { status: 413 });

    // The AI caps — the hourly volume cap, then the daily cap — reserved before the paid call; declared when hit.
    const capped = await aiCaps({ hourly: aiHourlyCap, reserveDaily: requireRoutineBudget }, user.id);
    if (capped) return NextResponse.json(capped.body, { status: capped.status, headers: capped.headers });

    // The row the call is for: found, or made with no draft.
    const row = await prisma.trip_stop_summaries.upsert({
      where: { user_id_stop_id_kind: { user_id: user.id, stop_id: stop.id, kind } },
      create: { user_id: user.id, stop_id: stop.id, kind },
      update: {},
    });

    const summaryForm = summaryFormOf(kind);
    const result = await recordUsage({
      userId: user.id,
      userEmail,
      model: MODEL_SONNET_4,
      systemPrompt: summarySystemPrompt(kind),
      userMessage: summaryUserMessage(stop, kind, entries),
      maxTokens: 400,
      temperature: 0.4,
      purpose: 'trip_stop_summary',
      targetTable: 'trip_stop_summaries',
      targetId: row.id,
      inputsSummary: `stop ${stop.id} · ${kind} · ${entries.length} entries`,
      auditDescription: `Wrote a draft of the ${kind} summary of the stop ${stop.id}`,
      ...formCall(summaryForm),
    });

    // AIFORM-01 (2026-12-07): a reply cut at its limit (a part of a form), one that does not fill in its form once, or a form the parser refuses —
    // not the kind's own shape — leaves the draft as it was; the usage row stands. The reply's text is never read.
    if (result.stopReason === 'max_tokens') return NextResponse.json({ error: 'Bad Gateway', message: REPLY_CUT_WORDS }, { status: 502 });
    const form = formAnswerOf(result.toolUses, summaryForm);
    if (!form.ok) return NextResponse.json({ error: 'Bad Gateway', message: form.why }, { status: 502 });
    const parsed = parseSummary(form.value, kind);
    if (!parsed.ok) return NextResponse.json({ error: 'Bad Gateway', message: parsed.why }, { status: 502 });

    const written = await prisma.trip_stop_summaries.update({
      where: { user_id_stop_id_kind: { user_id: user.id, stop_id: stop.id, kind } },
      data: { draft_title: parsed.title, draft_text: parsed.text, draft_entries: entries.length, draft_at: new Date(), draft_usage_id: result.usageId },
    });
    return NextResponse.json({ draft: { title: written.draft_title, text: written.draft_text, entries: written.draft_entries, at: written.draft_at } });
  } catch (error) {
    return failClosedResponse('Stop summary POST', 'Failed to write the stop summary', error);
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
    const kind = body.kind;
    if (!isSummaryKind(kind)) return NextResponse.json(KIND_REFUSED, { status: 400 });

    const words = summaryWordsOf(kind, body.title, body.text);
    if (!words.ok) return NextResponse.json({ error: 'Validation', message: words.why }, { status: 400 });

    const before = await prisma.trip_stop_summaries.findFirst({ where: { user_id: user.id, stop_id: stop.id, kind } });
    const publishedAt = new Date();
    const after = await prisma.trip_stop_summaries.upsert({
      where: { user_id_stop_id_kind: { user_id: user.id, stop_id: stop.id, kind } },
      create: { user_id: user.id, stop_id: stop.id, kind, title: words.title, text: words.text, published_at: publishedAt },
      update: { title: words.title, text: words.text, published_at: publishedAt },
    });

    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'operations_stop_summary_published', description: `Published the ${kind} summary of the stop ${stop.id}` },
      target: { table: 'trip_stop_summaries', id: after.id },
      payload: {
        before: before === null || before.text === null ? null : { title: before.title, text: before.text, published_at: before.published_at },
        after: { title: after.title, text: after.text, published_at: after.published_at },
      },
    });

    return NextResponse.json({ published: { title: after.title, text: after.text, at: after.published_at } });
  } catch (error) {
    return failClosedResponse('Stop summary PATCH', 'Failed to publish the stop summary', error);
  }
}
