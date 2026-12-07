/**
 * /api/operations/stop-days — DAYS-01 (Alex, 2026-12-07): a live stop's days in its owner's voice — one paragraph for
 * each day that holds a record and a title for each week — written by Claude when the owner asks, kept as a draft,
 * published only by him (src/lib/stopDays.ts).
 *
 * GET   ?stop=<id>             → the draft { days, weeks, at } or null; the published { days, weeks, at } or null; the
 *                                 dates that hold a record now (recorded); and what a write would ask for now (ask:
 *                                 daysAskOf with the published lists). Stored lists are read through storedDaysOf and
 *                                 storedWeeksOf — one they refuse is never answered: the fail-closed 500. Writes nothing.
 *       ?day=YYYY-MM-DD        → DAYS-02 (2026-12-07): the same answer, for the owner's live stop whose days hold that day —
 *                                 the later one when two do (a stop's last day, when a row stands on it, is the next stop's
 *                                 first). Exactly one of ?stop and ?day is asked: both, neither, a day isIsoDay refuses and
 *                                 a day no live stop holds get the same 404. Both answer, beside the rest, the stop's place
 *                                 (titlePlace), its days ({ date, n }) and its weeks ({ n, first, last }).
 * POST  { stop }               → writes the draft. What it asks for first (daysAskOf with the published lists): nothing
 *                                 to ask is a 409, and more days or characters than one write reads a 413
 *                                 (daysInputRefusal) — neither spends anything. Then the AI caps, reserved before the paid
 *                                 call as the stop-summary route reserves them (src/lib/ai/caps.ts aiCaps). Then the row
 *                                 for (user, stop), found or made with no draft, so the call has a target. Then the one
 *                                 call (src/lib/ai/recordUsage.ts: its usage row and its audit row), asking for one form,
 *                                 forced (AIFORM-01, 2026-12-07: src/lib/ai/answerForm.ts formCall — DAYS_FORM). A reply cut
 *                                 at its limit is a 502 before the form is read (REPLY_CUT_WORDS); a reply that does not fill
 *                                 in the form once is a 502 in formAnswerOf's words; and a form parseDays refuses is a 502
 *                                 with the reason. The reply's text is never read. Every way, the draft stays as it was, and
 *                                 the usage row stands, since the call was made.
 *                                 Otherwise the draft's days, weeks, instant and usage row are written and answered; the
 *                                 published lists are untouched.
 * PATCH { stop, days, weeks }  → publishes. dayStoriesOf and weekTitlesOf hold every date and every week to the stop read
 *                                 now — a 400 with the reason — and nothing else is taken from the body. A publish needs no
 *                                 draft. Both lists empty clears what is published; otherwise days, weeks and published_at
 *                                 = now, on the row for (user, stop), made if missing — then one audit row with the
 *                                 published lists before and after (operations_stop_days_published). Answers the published
 *                                 lists, or null.
 *
 * THE GATE opens every handler, copied from the stop-summary route (ownerOf, notFound, liveStopOf, bodyOf), in this
 * order: the verified cookie and the user it names — a 401 when either is missing (ownerOf); the owner (src/lib/admin.ts
 * isAdminUser) — anyone else gets a 404, which does not confirm the feature; the stop, one of the owner's live stops read
 * now (src/lib/liveStopsRead.ts readLiveStops), found by id — or a 404 (a body that is not a JSON object names no stop,
 * and gets the same 404). Every query of trip_stop_days names user_id = user.id.
 *
 * NOT PUBLIC: src/middleware.ts PUBLIC_PATHS (:50–) holds no entry that covers /api/operations — isPublic (:244–245)
 * matches an entry or the entry and a slash — and its two bypasses under /api/operations are the exact suffixes
 * …/audit-ingest (:261) and …/exec-ingest (:270), under /api/operations/projects/. DAYS-02 (2026-12-07): the calendar's day
 * card (src/components/hub/CalendarDayStory.tsx) reads, writes and publishes through this route; the page that reads the
 * published words is DAYS-03 (the stop page's calendar) — "No page reads the table yet (DAYS-02)" until then.
 */
import { NextRequest, NextResponse } from 'next/server';
import { Prisma, type trip_stop_days } from '@prisma/client';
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
import { titlePlace } from '@/lib/wasHereWords';
import { isIsoDay } from '@/lib/budget/days';
import type { LiveStop } from '@/lib/liveStops';
import {
  DAYS_FORM, dayStoriesOf, daysAskOf, daysEntriesOf, daysInputRefusal, daysSystemPrompt, daysUserMessage, parseDays, storedDaysOf, storedWeeksOf, weekTitlesOf,
  type DayStory, type DaysAsk, type WeekTitle,
} from '@/lib/stopDays';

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

/** Stored paragraphs, read back through storedDaysOf. A value it refuses is never answered: it throws, and the handler answers the fail-closed 500. */
function storedDays(value: unknown): DayStory[] {
  const read = storedDaysOf(value);
  if (!read.ok) throw new Error(`trip_stop_days holds days storedDaysOf refuses: ${read.why}`);
  return read.days;
}

/** Stored titles, read back through storedWeeksOf. A value it refuses is never answered: it throws, and the handler answers the fail-closed 500. */
function storedWeeks(value: unknown): WeekTitle[] {
  const read = storedWeeksOf(value);
  if (!read.ok) throw new Error(`trip_stop_days holds weeks storedWeeksOf refuses: ${read.why}`);
  return read.weeks;
}

/** A row's draft, read back — null when it holds none. */
function draftOf(row: trip_stop_days | null): { days: DayStory[]; weeks: WeekTitle[]; at: Date } | null {
  return row === null || row.draft_at === null ? null : { days: storedDays(row.draft_days), weeks: storedWeeks(row.draft_weeks), at: row.draft_at };
}

/** A row's published lists, read back — null when nothing is published. */
function publishedOf(row: trip_stop_days | null): { days: DayStory[]; weeks: WeekTitle[]; at: Date } | null {
  return row === null || row.published_at === null ? null : { days: storedDays(row.days), weeks: storedWeeks(row.weeks), at: row.published_at };
}

/** What a write asks for now, by the lists published — none published, none told and none titled. */
function askOf(stop: LiveStop, published: { days: DayStory[]; weeks: WeekTitle[] } | null): DaysAsk {
  return published === null ? daysAskOf(stop, [], []) : daysAskOf(stop, published.days, published.weeks);
}

/**
 * DAYS-02 (2026-12-07): the gate's third step for GET ?day= — the owner's live stop whose days hold that day, read as liveStopOf
 * reads the stops; the later one when two do — or null: a day isIsoDay refuses, or one no live stop holds.
 */
async function liveStopOnDay(day: string): Promise<LiveStop | null> {
  if (!isIsoDay(day)) return null;
  const { stops } = await readLiveStops(prisma, adminUserId(), new Date());
  const holding = stops.filter((s) => s.days.some((d) => d.date === day));
  return holding.length === 0 ? null : holding[holding.length - 1];
}

/** DAYS-02 (2026-12-07): the stop GET is asked for — by exactly one of ?stop and ?day; both, or neither, name none, and get the same 404. */
async function askedStopOf(params: URLSearchParams): Promise<LiveStop | null> {
  const id = params.get('stop');
  const day = params.get('day');
  if (id !== null && day === null) return liveStopOf(id);
  if (day !== null && id === null) return liveStopOnDay(day);
  return null;
}

export async function GET(request: NextRequest) {
  try {
    const owner = await ownerOf();
    if (!owner.ok) return owner.response;
    const { user } = owner;
    const stop = await askedStopOf(request.nextUrl.searchParams);
    if (stop === null) return notFound();

    const row = await prisma.trip_stop_days.findFirst({ where: { user_id: user.id, stop_id: stop.id } });
    const published = publishedOf(row);
    return NextResponse.json({
      stop: stop.id,
      place: titlePlace(stop.place),
      days: stop.days.map((day) => ({ date: day.date, n: day.n })),
      weeks: stop.weeks.map((week) => ({ n: week.n, first: week.first, last: week.last })),
      draft: draftOf(row),
      published,
      recorded: daysEntriesOf(stop).map((day) => day.date),
      ask: askOf(stop, published),
    });
  } catch (error) {
    return failClosedResponse('Stop days GET', 'Failed to read the stop days', error);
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

    // What the write asks for, by what is published — nothing to ask, or too much for one write, is answered here and spends nothing.
    const before = await prisma.trip_stop_days.findFirst({ where: { user_id: user.id, stop_id: stop.id } });
    const entries = daysEntriesOf(stop);
    const ask = askOf(stop, publishedOf(before));
    if (ask.dates.length === 0 && ask.weeks.length === 0) return NextResponse.json({ error: 'Conflict', message: entries.length === 0 ? 'no day of this stop holds a record yet' : 'every day with a record has its paragraph published, and every week holding one its title' }, { status: 409 });
    const message = daysUserMessage(stop, ask, entries);
    const tooMuch = daysInputRefusal(ask, message);
    if (tooMuch !== null) return NextResponse.json({ error: 'Payload Too Large', message: tooMuch }, { status: 413 });

    // The AI caps — the hourly volume cap, then the daily cap — reserved before the paid call; declared when hit.
    const capped = await aiCaps({ hourly: aiHourlyCap, reserveDaily: requireRoutineBudget }, user.id);
    if (capped) return NextResponse.json(capped.body, { status: capped.status, headers: capped.headers });

    // The row the call is for: found, or made with no draft.
    const row = await prisma.trip_stop_days.upsert({
      where: { user_id_stop_id: { user_id: user.id, stop_id: stop.id } },
      create: { user_id: user.id, stop_id: stop.id },
      update: {},
    });

    const result = await recordUsage({
      userId: user.id,
      userEmail,
      model: MODEL_SONNET_4,
      systemPrompt: daysSystemPrompt(),
      userMessage: message,
      maxTokens: 12000,
      temperature: 0.4,
      purpose: 'trip_stop_days',
      targetTable: 'trip_stop_days',
      targetId: row.id,
      inputsSummary: `stop ${stop.id} · ${ask.dates.length} days · ${ask.weeks.length} weeks`,
      auditDescription: `Wrote a draft of ${ask.dates.length} day paragraphs and ${ask.weeks.length} week titles for the stop ${stop.id}`,
      ...formCall(DAYS_FORM),
    });

    // AIFORM-01 (2026-12-07): a reply cut at its limit, one that does not fill in its form once, or a form the parser refuses, leaves the draft
    // as it was; the usage row stands. The reply's text is never read.
    if (result.stopReason === 'max_tokens') return NextResponse.json({ error: 'Bad Gateway', message: REPLY_CUT_WORDS }, { status: 502 });
    const form = formAnswerOf(result.toolUses, DAYS_FORM);
    if (!form.ok) return NextResponse.json({ error: 'Bad Gateway', message: form.why }, { status: 502 });
    const parsed = parseDays(form.value, ask);
    if (!parsed.ok) return NextResponse.json({ error: 'Bad Gateway', message: parsed.why }, { status: 502 });

    const written = await prisma.trip_stop_days.update({
      where: { user_id_stop_id: { user_id: user.id, stop_id: stop.id } },
      data: { draft_days: parsed.days, draft_weeks: parsed.weeks, draft_at: new Date(), draft_usage_id: result.usageId },
    });
    return NextResponse.json({ draft: draftOf(written) });
  } catch (error) {
    return failClosedResponse('Stop days POST', 'Failed to write the stop days', error);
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

    // Every date and every week, held to the stop read now — nothing else is taken from the body. A publish needs no draft.
    const days = dayStoriesOf(body.days, stop);
    if (!days.ok) return NextResponse.json({ error: 'Validation', message: days.why }, { status: 400 });
    const weeks = weekTitlesOf(body.weeks, stop);
    if (!weeks.ok) return NextResponse.json({ error: 'Validation', message: weeks.why }, { status: 400 });

    // The row for (user, stop), found or made: both lists empty clears what is published.
    const before = await prisma.trip_stop_days.findFirst({ where: { user_id: user.id, stop_id: stop.id } });
    const cleared = days.days.length === 0 && weeks.weeks.length === 0;
    const published = cleared
      ? { days: Prisma.DbNull, weeks: Prisma.DbNull, published_at: null }
      : { days: days.days, weeks: weeks.weeks, published_at: new Date() };
    const after = await prisma.trip_stop_days.upsert({
      where: { user_id_stop_id: { user_id: user.id, stop_id: stop.id } },
      create: { user_id: user.id, stop_id: stop.id, ...published },
      update: published,
    });

    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'operations_stop_days_published', description: cleared ? `Cleared the published days of the stop ${stop.id}` : `Published the days of the stop ${stop.id}` },
      target: { table: 'trip_stop_days', id: after.id },
      payload: {
        before: before === null || before.published_at === null ? null : { days: before.days, weeks: before.weeks, published_at: before.published_at },
        after: after.published_at === null ? null : { days: after.days, weeks: after.weeks, published_at: after.published_at },
      },
    });

    return NextResponse.json({ published: publishedOf(after) });
  } catch (error) {
    return failClosedResponse('Stop days PATCH', 'Failed to publish the stop days', error);
  }
}
